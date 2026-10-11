#!/usr/bin/env node
/**
 * Deploys one story's diff to local Docker, monitors it, smoke-tests and load-tests it with k6, then
 * tears everything down. Facts only: every outcome is measured and written to run.json; nothing is
 * judged here (compute-result.js classifies). The real working tree is never touched — the build
 * runs in a throwaway worktree, and the reused PostgreSQL volume only loses this run's own rows.
 *
 *   node scripts/run-deploy.js --story JIRA-001
 */
'use strict';
const fs = require('fs');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');
const d = require('./lib/deploy');

const { ctx } = d;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();
const MAX_LOG_FILE_CHARS = 2 * 1024 * 1024;

class EnvironmentError extends Error {
  constructor(stage, message, output) {
    super(message);
    this.stage = stage;
    this.output = output ? ctx.tail(output, 3000) : null;
  }
}

function execAsync(cmd, args, { timeoutMs, env } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(cmd, args, { cwd: ctx.REPO_ROOT, env: env || process.env, shell: false });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = timeoutMs ? setTimeout(() => { timedOut = true; child.kill(); }, timeoutMs) : null;
    child.stdout.on('data', (b) => { stdout += b; });
    child.stderr.on('data', (b) => { stderr += b; });
    child.on('error', (err) => { if (timer) clearTimeout(timer); resolve({ status: null, stdout, stderr, error: err.message, timedOut, durationMs: Date.now() - started }); });
    child.on('close', (status) => { if (timer) clearTimeout(timer); resolve({ status, stdout, stderr, error: null, timedOut, durationMs: Date.now() - started }); });
  });
}

function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, '127.0.0.1');
  });
}

async function httpGet(url, timeoutMs = 5000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, { signal: ac.signal });
    const body = await res.text();
    return { status: res.status, body: body.slice(0, 2000), ms: Date.now() - started };
  } catch (err) {
    return { status: 0, error: err.message, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

function healthStatus(sample) {
  if (!sample.status) return 'UNREACHABLE';
  try { return JSON.parse(sample.body).status || `HTTP ${sample.status}`; } catch (e) { return `HTTP ${sample.status}`; }
}

const output = (r) => `${r.stdout || ''}\n${r.stderr || ''}${r.error ? `\n${r.error}` : ''}`.trim();

// ---------------------------------------------------------------------------
// Log scanning: one event = a log line that starts with a timestamp plus its continuation lines.
// ---------------------------------------------------------------------------

const DOCKER_TS = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?Z ?(.*)$/;
const APP_HEAD = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/;
const QUIET_LEVEL = /^\S+\s+(TRACE|DEBUG)\s/;

function phaseAt(ms, phases) {
  const order = [['load', phases.load_start, phases.load_end], ['monitor', phases.monitor_start, phases.monitor_end], ['smoke', phases.smoke_start, phases.smoke_end]];
  for (const [name, from, to] of order) if (from && ms >= Date.parse(from) && (!to || ms <= Date.parse(to))) return name;
  if (phases.healthy_at && ms > Date.parse(phases.healthy_at)) return 'idle';
  return 'startup';
}

function signatureOf(ruleId, text) {
  const body = text.replace(APP_HEAD, '').replace(/\[[^\]]*\]/g, '[]').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
  return `${ruleId}: ${body.slice(0, 220)}`;
}

function scanLogs(text, rules, phases) {
  const compiled = rules.map((r) => ({ ...r, re: new RegExp(r.pattern) }));
  const events = [];
  let current = null;
  for (const raw of ctx.normalizeEol(text).split('\n')) {
    if (!raw) continue;
    const m = DOCKER_TS.exec(raw);
    const ms = m ? Date.parse(`${m[1]}${(m[2] || '').slice(0, 4)}Z`) : (current ? current.ms : 0);
    const msg = m ? m[3] : raw;
    if (!current || APP_HEAD.test(msg)) {
      current = { ms, lines: [msg] };
      events.push(current);
    } else {
      current.lines.push(msg);
    }
  }
  const groups = new Map();
  for (const ev of events) {
    if (QUIET_LEVEL.test(ev.lines[0])) continue;
    let hit = null;
    for (const line of ev.lines) {
      hit = compiled.find((r) => r.re.test(line));
      if (hit) { hit = { rule: hit, line }; break; }
    }
    if (!hit) continue;
    const signature = signatureOf(hit.rule.id, hit.line);
    const phase = phaseAt(ev.ms, phases);
    const g = groups.get(signature) || {
      rule: hit.rule.id, severity: hit.rule.severity, signature, count: 0, phases: [],
      first_at: new Date(ev.ms).toISOString(), sample: ev.lines.slice(0, 25).join('\n').slice(0, 4000),
    };
    g.count += 1;
    if (!g.phases.includes(phase)) g.phases.push(phase);
    groups.set(signature, g);
  }
  return { events: events.length, findings: [...groups.values()] };
}

// ---------------------------------------------------------------------------
// k6
// ---------------------------------------------------------------------------

function k6Lines(r) {
  const out = [];
  for (const line of ctx.normalizeEol(`${r.stdout}\n${r.stderr}`).split('\n')) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    try { out.push(JSON.parse(t)); } catch (e) { /* not a k6 log line */ }
  }
  return out;
}

function markers(lines, kind) {
  return lines
    .map((l) => (typeof l.msg === 'string' && l.msg.startsWith(`${kind} `) ? l.msg.slice(kind.length + 1) : null))
    .filter(Boolean)
    .map((s) => { try { return JSON.parse(s); } catch (e) { return null; } })
    .filter(Boolean);
}

function metricValues(data, name) {
  const m = data.metrics && data.metrics[name];
  if (!m) return null;
  const values = m.values || m;
  const thresholds = Object.entries(m.thresholds || {}).map(([expr, t]) => ({ expr, ok: typeof t === 'object' ? t.ok !== false : !t }));
  return { values, thresholds };
}

function extractLoadSummary(data, plan) {
  const v = (name, key, dflt = null) => { const m = metricValues(data, name); return m && m.values[key] !== undefined ? m.values[key] : dflt; };
  const flows = plan.flows.map((f) => {
    const dur = metricValues(data, `http_req_duration{scenario:${f.name}}`);
    return {
      flow: f.name,
      requests: v(`http_reqs{scenario:${f.name}}`, 'count', 0),
      p95_ms: dur ? dur.values['p(95)'] : null,
      p99_ms: dur ? dur.values['p(99)'] : null,
      server_errors: v(`server_errors{scenario:${f.name}}`, 'count', 0),
      unexpected_status_rate: v(`unexpected_status{scenario:${f.name}}`, 'rate', 0),
    };
  });
  const thresholds = Object.keys(data.metrics || {}).flatMap((name) => metricValues(data, name).thresholds.map((t) => ({ metric: name, ...t })));
  return {
    requests: v('http_reqs', 'count', 0),
    rps: v('http_reqs', 'rate', 0),
    avg_ms: v('http_req_duration', 'avg'),
    p95_ms: v('http_req_duration', 'p(95)'),
    p99_ms: v('http_req_duration', 'p(99)'),
    max_ms: v('http_req_duration', 'max'),
    server_errors: v('server_errors', 'count', 0),
    transport_errors: v('transport_errors', 'count', 0),
    unexpected_status_rate: v('unexpected_status', 'rate', 0),
    failed_rate: v('http_req_failed', 'rate', 0),
    vus_max: v('vus_max', 'max', v('vus_max', 'value')),
    flows,
    thresholds,
  };
}

async function runK6(state, mode) {
  const { config, id, plan, k6Dir } = state;
  const summaryFile = `${mode}-summary.json`;
  const vus = {};
  const totalWeight = plan.flows.reduce((s, f) => s + f.weight, 0);
  plan.flows.forEach((f) => { vus[f.name] = Math.max(1, Math.round((config.load.total_vus * f.weight) / totalWeight)); });
  ctx.writeJson(path.join(k6Dir, 'k6-config.json'), {
    mode,
    base_url: `http://app:${config.docker.app_internal_port}`,
    username: config.app.username,
    password: config.app.password,
    run_prefix: state.runPrefix,
    summary_file: summaryFile,
    vus,
    ramp_up_seconds: config.load.ramp_up_seconds,
    steady_seconds: config.load.steady_seconds,
    ramp_down_seconds: config.load.ramp_down_seconds,
    budgets: config.budgets,
  });
  fs.rmSync(path.join(k6Dir, summaryFile), { force: true });
  const loadSeconds = config.load.ramp_up_seconds + config.load.steady_seconds + config.load.ramp_down_seconds;
  const timeoutMs = ((mode === 'smoke' ? 120 : loadSeconds) + config.timeouts.k6_extra_seconds) * 1000;
  const args = ['run', '--rm', '--network', `${state.project}_default`, '-v', `${k6Dir}:/work`, config.docker.k6_image,
    'run', '--quiet', '--no-usage-report', '--log-format=json', '/work/runner.js'];
  const r = await execAsync('docker', args, { timeoutMs });
  const summary = ctx.readJson(path.join(k6Dir, summaryFile));
  if (!summary) {
    throw new EnvironmentError(`k6-${mode}`, `k6 (${config.docker.k6_image}) did not produce a summary (exit ${r.status}${r.timedOut ? ', timed out' : ''}).`, output(r));
  }
  return { exitCode: r.status, durationMs: r.durationMs, lines: k6Lines(r), summary, id };
}

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

async function waitForHealth(state, appId) {
  const { config } = state;
  const deadline = Date.now() + config.timeouts.startup_seconds * 1000;
  let last = null;
  while (Date.now() < deadline) {
    const inspect = inspectContainer(appId);
    if (inspect && ['exited', 'dead'].includes(inspect.status)) return { healthy: false, crashed: true, container: inspect, last };
    last = await httpGet(state.healthUrl);
    if (healthStatus(last) === 'UP') return { healthy: true, last, container: inspect };
    await sleep(2000);
  }
  return { healthy: false, timeout: true, last, container: inspectContainer(appId) };
}

function inspectContainer(containerId) {
  if (!containerId) return null;
  const r = d.docker(['inspect', containerId]);
  if (r.status !== 0) return null;
  try {
    const info = JSON.parse(r.stdout)[0];
    return { status: info.State.Status, exit_code: info.State.ExitCode, oom_killed: info.State.OOMKilled, restart_count: info.RestartCount, error: info.State.Error || null };
  } catch (e) {
    return null;
  }
}

async function monitor(state, seconds, phase, isDone) {
  const samples = [];
  const stats = [];
  const end = Date.now() + seconds * 1000;
  while (isDone ? !isDone() : Date.now() < end) {
    const h = await httpGet(state.healthUrl);
    samples.push({ at: now(), phase, health: healthStatus(h), status: h.status, ms: h.ms });
    if (state.appId) {
      const s = await execAsync('docker', ['stats', '--no-stream', '--format', '{{json .}}', state.appId], { timeoutMs: 15000 });
      try { const j = JSON.parse(s.stdout.trim()); stats.push({ at: now(), phase, cpu: j.CPUPerc, mem: j.MemUsage }); } catch (e) { /* container gone */ }
    }
    await sleep(state.config.monitor.health_poll_seconds * 1000);
  }
  return { samples, stats };
}

function psql(state, sql) {
  const pg = state.config.docker.postgres;
  const r = state.compose(['exec', '-T', 'postgres', 'psql', '-U', pg.username, '-d', pg.database, '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-c', sql]);
  return { ok: r.status === 0, value: r.stdout.trim(), error: r.status === 0 ? null : output(r) };
}

function countRows(state, table, column) {
  const where = column ? ` WHERE ${column} LIKE '${state.runPrefix}-%'` : '';
  const r = psql(state, `SELECT count(*) FROM ${table}${where}`);
  return r.ok ? Number.parseInt(r.value, 10) : null;
}

function cleanup(state) {
  const tables = [...new Set(state.plan.cleanup.map((c) => c.table))];
  const result = { prefix: state.runPrefix, entries: [], baseline_totals: state.baselineTotals || {}, after_totals: {}, ok: true };
  for (const c of state.plan.cleanup) {
    const matched = countRows(state, c.table, c.column);
    const del = psql(state, `DELETE FROM ${c.table} WHERE ${c.column} LIKE '${state.runPrefix}-%'`);
    const leftover = countRows(state, c.table, c.column);
    result.entries.push({ table: c.table, column: c.column, matched, deleted: del.ok, leftover, error: del.error });
    if (!del.ok || leftover !== 0) result.ok = false;
  }
  tables.forEach((t) => { result.after_totals[t] = countRows(state, t); });
  return result;
}

async function deploy(state) {
  const { config, run, change } = state;
  const s = run.stages;

  // Preflight — every failure here is the environment, not the code.
  const info = d.docker(['version', '--format', '{{.Server.Version}}']);
  if (info.status !== 0) throw new EnvironmentError('preflight', 'Docker is not reachable — start Docker Desktop (or the Docker daemon) and re-run stage 06.', output(info));
  const composeVersion = d.docker(['compose', 'version', '--short']);
  if (composeVersion.status !== 0) throw new EnvironmentError('preflight', 'docker compose is not available.', output(composeVersion));
  if (!(await portFree(config.docker.host_port))) throw new EnvironmentError('preflight', `Host port ${config.docker.host_port} is already in use — free it or change docker.host_port in deploy.json.`);
  const volumeUsers = d.docker(['ps', '-q', '--filter', `volume=${config.docker.postgres.volume}`]);
  if (volumeUsers.stdout.trim()) {
    throw new EnvironmentError('preflight', `A running container already uses the PostgreSQL volume ${config.docker.postgres.volume} (two servers on one data directory corrupt it). Stop it first, e.g. "docker compose down" in the repository.`, volumeUsers.stdout);
  }
  s.preflight = { ok: true, docker: info.stdout.trim(), compose: composeVersion.stdout.trim() };

  // Build from a throwaway worktree.
  state.worktree = ctx.createWorktree(change.id, 'deploy');
  const applied = ctx.applyPatch(state.worktree, change.diffFile);
  if (!applied.ok) throw new EnvironmentError('worktree', 'The development diff no longer applies to HEAD — re-run 03_developer (or rebase) before deploying.', applied.output);

  const mvn = ctx.runMaven(['-q', '-DskipTests', 'package'], { cwd: state.worktree, timeout: config.timeouts.maven_package_minutes * 60000 });
  const mvnOut = output(mvn);
  if (mvn.error || /is not recognized as an internal or external command|mvn(\.cmd)?: (command )?not found/i.test(mvnOut)) {
    throw new EnvironmentError('package', 'Maven (mvn) is not available on PATH.', mvnOut);
  }
  s.package = { ok: mvn.status === 0, durationMs: mvn.durationMs, output: mvn.status === 0 ? null : ctx.tail(mvnOut, 4000) };
  if (!s.package.ok) return;

  const targetDir = path.join(state.worktree, 'target');
  const jar = fs.readdirSync(targetDir).find((f) => f.endsWith('.jar') && !f.endsWith('-plain.jar'));
  const touchedPom = ctx.parseUnifiedDiff(fs.readFileSync(change.diffFile, 'utf8')).some((f) => f.path === 'pom.xml');
  const entries = jar ? d.zipEntries(path.join(targetDir, jar)) : [];
  s.prerequisites = config.jar_prerequisites.map((p) => ({
    id: p.id, why: p.why, jar: jar || null, present: entries.some((e) => new RegExp(p.entry_pattern).test(e)), diff_touches_pom: touchedPom,
  }));
  const missing = s.prerequisites.filter((p) => !p.present);
  if (missing.length && !touchedPom) {
    throw new EnvironmentError('prerequisite', `Pre-existing deployment prerequisite missing (not caused by this diff): ${missing.map((p) => `${p.id} — ${p.why}`).join('; ')}`);
  }
  if (missing.length) return;

  const build = d.docker(['build', '-t', state.image, state.worktree], { timeout: config.timeouts.image_build_minutes * 60000 });
  const buildOut = output(build);
  if (build.status !== 0 && d.isEnvironmentError(buildOut, config)) throw new EnvironmentError('image', 'docker build failed for an environment reason.', buildOut);
  s.image = { ok: build.status === 0, tag: state.image, output: build.status === 0 ? null : ctx.tail(buildOut, 4000) };
  if (!s.image.ok) return;

  // Start PostgreSQL (reused volume) and the app.
  run.phases.deploy_started = now();
  const up = state.compose(['up', '-d'], { timeout: config.timeouts.startup_seconds * 1000 });
  const upOut = output(up);
  if (up.status !== 0 && d.isEnvironmentError(upOut, config)) throw new EnvironmentError('start', 'docker compose up failed for an environment reason.', upOut);
  state.appId = state.compose(['ps', '-a', '-q', 'app']).stdout.trim() || null;
  if (!state.appId) throw new EnvironmentError('start', 'docker compose did not create the app container.', upOut);

  const health = await waitForHealth(state, state.appId);
  s.start = { ok: health.healthy, crashed: Boolean(health.crashed), timeout: Boolean(health.timeout), container: health.container, last_health: health.last, compose_output: up.status === 0 ? null : ctx.tail(upOut, 3000) };
  if (!health.healthy) return;
  run.phases.healthy_at = now();
  s.start.seconds_to_healthy = Math.round((Date.parse(run.phases.healthy_at) - Date.parse(run.phases.deploy_started)) / 1000);

  state.baselineTotals = {};
  [...new Set(state.plan.cleanup.map((c) => c.table))].forEach((t) => { state.baselineTotals[t] = countRows(state, t); });

  // Smoke: every flow once.
  run.phases.smoke_start = now();
  const smoke = await runK6(state, 'smoke');
  run.phases.smoke_end = now();
  const results = markers(smoke.lines, 'SMOKE_RESULT');
  s.smoke = { ran: true, exit_code: smoke.exitCode, results, ok: results.length > 0 && results.every((r) => r.ok) };
  if (!results.length) throw new EnvironmentError('k6-smoke', 'k6 ran but reported no smoke results — check the k6 image and runner.', JSON.stringify(smoke.lines.slice(-20)));

  // Monitoring window.
  run.phases.monitor_start = now();
  s.monitor = await monitor(state, config.monitor.window_seconds, 'monitor');
  run.phases.monitor_end = now();
  const containerNow = inspectContainer(state.appId);
  if (!s.smoke.ok || !containerNow || containerNow.status !== 'running') return;

  // Load, with health and resource sampling alongside.
  run.phases.load_start = now();
  let done = false;
  const loadPromise = runK6(state, 'load').finally(() => { done = true; });
  const watch = monitor(state, 0, 'load', () => done);
  let load;
  try { load = await loadPromise; } finally { const w = await watch; s.monitor.samples.push(...w.samples); s.monitor.stats.push(...w.stats); }
  run.phases.load_end = now();
  s.load = { ran: true, exit_code: load.exitCode, durationMs: load.durationMs, summary: extractLoadSummary(load.summary, state.plan), failures: markers(load.lines, 'LOAD_FAILURE').slice(0, 30) };
}

function finish(state) {
  const { run, config } = state;
  const s = run.stages;
  if (state.appId) {
    s.container = inspectContainer(state.appId);
    const logs = d.docker(['logs', '--timestamps', state.appId]);
    const text = `${logs.stdout}${logs.stderr}`;
    const scanned = scanLogs(text, config.log_rules, run.phases);
    s.logs = { events: scanned.events, findings: scanned.findings, file: ctx.rel(d.workFile(run.story_id, 'appLog')) };
    ctx.writeText(d.workFile(run.story_id, 'appLog'), text.length > MAX_LOG_FILE_CHARS ? ctx.tail(text, MAX_LOG_FILE_CHARS) : text);
    if (run.phases.healthy_at && state.plan.cleanup.length) s.cleanup = cleanup(state);
  }
  if (state.composeStarted) {
    const down = state.compose(['down', '--remove-orphans', '--timeout', '20']);
    s.teardown = { ok: down.status === 0, volume_kept: config.docker.postgres.volume, output: down.status === 0 ? null : ctx.tail(output(down), 2000) };
  }
  d.docker(['image', 'rm', '-f', state.image]);
  if (state.worktree) ctx.removeWorktree(state.worktree);
}

async function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help || !args.story) { console.log('node scripts/run-deploy.js --story <ID>'); return; }
  const change = ctx.resolveChange(args.story);
  const id = change.id;
  if (!change.eligible || !change.diffFile) throw new Error(`${id} is ${change.status} — no diff to deploy.`);
  const gate = ctx.reviewGateFor(id);
  if (!gate.ready) throw new Error(`${id} — REFUSED: stage-05 gate is ${gate.state} (${gate.reason}).`);
  const fingerprint = ctx.diffFingerprint(change);
  const check = ctx.readJson(d.workFile(id, 'planCheck'));
  const planFile = d.workFile(id, 'plan');
  if (!check || !check.valid || check.fingerprint !== fingerprint || check.plan_fingerprint !== d.fileFingerprint(planFile)) {
    throw new Error(`${id} — REFUSED: load-plan.json is not validated for this diff (or was edited after validation). Run validate-load-plan.js --story ${id}.`);
  }

  const config = d.loadConfig();
  const runId = d.randomRunId();
  const project = d.projectName(id, config);
  const k6Dir = d.k6DirFor(id);
  fs.rmSync(k6Dir, { recursive: true, force: true });
  fs.mkdirSync(k6Dir, { recursive: true });
  fs.copyFileSync(d.K6_RUNNER, path.join(k6Dir, 'runner.js'));
  fs.copyFileSync(planFile, path.join(k6Dir, 'load-plan.json'));

  const pg = config.docker.postgres;
  const env = {
    ...process.env,
    DEPLOY_PG_IMAGE: pg.image, DEPLOY_PG_DB: pg.database, DEPLOY_PG_USER: pg.username, DEPLOY_PG_PASSWORD: pg.password,
    DEPLOY_PG_VOLUME: pg.volume, DEPLOY_APP_IMAGE: d.imageTag(id, fingerprint, config),
    DEPLOY_HOST_PORT: String(config.docker.host_port), DEPLOY_APP_PORT: String(config.docker.app_internal_port),
  };
  const state = {
    id, change, config, project, k6Dir,
    plan: ctx.readJson(planFile),
    image: d.imageTag(id, fingerprint, config),
    runPrefix: `lt${runId}`,
    healthUrl: `http://localhost:${config.docker.host_port}${config.app.health_path}`,
    composeStarted: false,
    run: {
      story_id: id, fingerprint, plan_fingerprint: check.plan_fingerprint, run_id: runId, project,
      started_at: now(), finished_at: null, environment_error: null,
      config: { host_port: config.docker.host_port, postgres_volume: pg.volume, load: config.load, budgets: config.budgets, k6_image: config.docker.k6_image },
      phases: {}, stages: {},
    },
  };
  state.compose = (composeArgs, options = {}) => {
    if (composeArgs[0] === 'up') state.composeStarted = true;
    return d.docker(['compose', '-p', project, '-f', d.COMPOSE_FILE, ...composeArgs], { env, ...options });
  };

  console.log(`${id} — deploying diff ${fingerprint} as ${project} (run prefix ${state.runPrefix}) …`);
  try {
    await deploy(state);
  } catch (err) {
    if (!(err instanceof EnvironmentError)) throw err;
    state.run.environment_error = { stage: err.stage, message: err.message, output: err.output };
  } finally {
    try { finish(state); } catch (err) { state.run.stages.teardown = { ok: false, output: err.message }; }
    state.run.finished_at = now();
    ctx.writeJson(d.workFile(id, 'run'), state.run);
  }

  const s = state.run.stages;
  if (state.run.environment_error) console.log(`  ENVIRONMENT ERROR (${state.run.environment_error.stage}): ${state.run.environment_error.message}`);
  if (s.start) console.log(`  start: ${s.start.ok ? `healthy in ${s.start.seconds_to_healthy}s` : s.start.crashed ? 'container exited' : 'not healthy before timeout'}`);
  if (s.smoke) console.log(`  smoke: ${s.smoke.results.filter((r) => r.ok).length}/${s.smoke.results.length} step(s) as expected`);
  if (s.load) console.log(`  load: ${s.load.summary.requests} requests, ${Math.round(s.load.summary.rps)} req/s, p95 ${Math.round(s.load.summary.p95_ms)} ms, server errors ${s.load.summary.server_errors}`);
  if (s.logs) console.log(`  logs: ${s.logs.findings.length} error signature(s)`);
  if (s.cleanup) console.log(`  cleanup: ${s.cleanup.ok ? 'complete' : 'INCOMPLETE'} (prefix ${s.cleanup.prefix})`);
  if (s.teardown) console.log(`  teardown: ${s.teardown.ok ? 'done' : 'FAILED'} (volume ${s.teardown.volume_kept} kept)`);
  console.log(`  facts: ${ctx.rel(d.workFile(id, 'run'))}\nNext: node scripts/compute-result.js --story ${id}`);
}

main().catch((err) => { console.error('Deployment run failed:', err.message); process.exit(1); });
