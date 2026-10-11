#!/usr/bin/env node
/**
 * Classifies one stage-06 run deterministically (deploy.json budgets): development issues that go to
 * 03_developer, warnings that only lower the stage-07 score, or an environment block for a human.
 * Reads run.json, writes result.json. The agent never re-classifies anything written here.
 *
 *   node scripts/compute-result.js --story JIRA-001
 */
'use strict';
const d = require('./lib/deploy');

const { ctx } = d;
const round = (n) => (n === null || n === undefined ? null : Math.round(n * 10) / 10);
const LOAD_PHASES = ['load'];

function classify(run, config) {
  const s = run.stages;
  const b = config.budgets;
  const issues = [];
  const warnings = [];
  const add = (list, prefix, item) => list.push({ id: `${prefix}-${String(list.length + 1).padStart(2, '0')}`, ...item });
  const issue = (item) => add(issues, 'DEP', item);
  const warn = (item) => add(warnings, 'W', item);
  const logFindings = (s.logs && s.logs.findings) || [];
  const startupLogs = logFindings.filter((f) => f.phases.includes('startup'));

  if (s.package && !s.package.ok) {
    issue({ code: 'BUILD_FAILED', severity: 'critical', phase: 'package', title: '`mvn package` failed on the patched code', evidence: s.package.output });
  }
  // A prerequisite missing before the diff is an environment block (run.json), not a developer issue.
  for (const p of (s.prerequisites || []).filter((x) => !x.present && x.diff_touches_pom)) {
    issue({ code: 'PREREQUISITE_MISSING', severity: 'critical', phase: 'package', title: `Packaged application is missing ${p.id}`, evidence: `${p.why} The diff changes pom.xml and the built ${p.jar || 'jar'} does not contain it.` });
  }
  if (s.image && !s.image.ok) {
    issue({ code: 'IMAGE_BUILD_FAILED', severity: 'critical', phase: 'image', title: '`docker build` failed for the patched code', evidence: s.image.output });
  }
  if (s.start && !s.start.ok) {
    const why = s.start.crashed
      ? `the app container exited (exit code ${s.start.container ? s.start.container.exit_code : '?'}${s.start.container && s.start.container.oom_killed ? ', OOM-killed' : ''})`
      : `health did not report UP within ${config.timeouts.startup_seconds}s (last: ${s.start.last_health ? (s.start.last_health.body || s.start.last_health.error || s.start.last_health.status) : 'no response'})`;
    issue({
      code: s.start.crashed ? 'STARTUP_CRASH' : 'STARTUP_TIMEOUT', severity: 'critical', phase: 'startup',
      title: `Application did not start on PostgreSQL — ${why}`,
      evidence: startupLogs.length ? startupLogs.map((f) => f.sample).join('\n---\n') : (s.start.compose_output || null),
    });
  }

  for (const r of ((s.smoke && s.smoke.results) || []).filter((x) => !x.ok)) {
    issue({
      code: 'SMOKE_FAILED', severity: r.status === 0 || r.status >= 500 ? 'critical' : 'high', phase: 'smoke', flow: r.flow,
      title: r.capture_failed
        ? `${r.method} ${r.path} (${r.flow}/${r.step}) returned ${r.status} but ${r.capture_failed} was not in the response`
        : `${r.method} ${r.path} (${r.flow}/${r.step}) returned ${r.status || r.error}, expected ${r.expected.join('/')}`,
      evidence: r.body || r.error,
    });
  }

  const samples = (s.monitor && s.monitor.samples) || [];
  for (const phase of ['monitor', 'load']) {
    const bad = samples.filter((x) => x.phase === phase && x.health !== 'UP');
    if (bad.length) {
      issue({ code: 'UNHEALTHY', severity: 'high', phase, title: `Health was not UP in ${bad.length} of ${samples.filter((x) => x.phase === phase).length} sample(s) during the ${phase} phase`, evidence: bad.slice(0, 5).map((x) => `${x.at} ${x.health}`).join('\n') });
    }
  }
  if (s.container && s.start && s.start.ok && (s.container.status !== 'running' || s.container.oom_killed || s.container.restart_count > 0)) {
    issue({ code: 'CONTAINER_DIED', severity: 'critical', phase: s.load ? 'load' : 'monitor', title: `App container ended ${s.container.status}${s.container.oom_killed ? ' (OOM-killed)' : ''}, exit code ${s.container.exit_code}, restarts ${s.container.restart_count}`, evidence: s.container.error });
  }

  const load = s.load && s.load.summary;
  const failuresFor = (flow) => ((s.load && s.load.failures) || []).filter((f) => !flow || f.flow === flow).slice(0, 3).map((f) => `${f.method} ${f.path} -> ${f.status || f.error} (expected ${f.expected.join('/')}): ${f.body || ''}`.slice(0, 400)).join('\n') || null;
  if (load) {
    for (const f of load.flows) {
      if (f.server_errors > b.max_server_errors) {
        issue({ code: 'SERVER_ERRORS_UNDER_LOAD', severity: 'critical', phase: 'load', flow: f.flow, title: `${f.server_errors} server error(s) (5xx) in flow ${f.flow} under load`, evidence: failuresFor(f.flow) });
      }
      if (f.unexpected_status_rate > b.max_unexpected_status_rate && !(f.server_errors > b.max_server_errors)) {
        issue({ code: 'UNEXPECTED_STATUS_UNDER_LOAD', severity: 'high', phase: 'load', flow: f.flow, title: `${round(f.unexpected_status_rate * 100)}% of requests in flow ${f.flow} returned an unexpected status under load (budget ${b.max_unexpected_status_rate * 100}%)`, evidence: failuresFor(f.flow) });
      }
    }
    if (load.transport_errors > b.max_transport_errors) {
      issue({ code: 'TRANSPORT_ERRORS_UNDER_LOAD', severity: 'high', phase: 'load', title: `${load.transport_errors} request(s) got no response under load (connection reset/refused/timeout)`, evidence: failuresFor(null) });
    }
  }

  const startFailed = s.start && !s.start.ok;
  for (const f of logFindings) {
    if (startFailed && f.phases.every((p) => p === 'startup')) continue;
    issue({ code: 'ERROR_LOG', severity: f.severity, phase: f.phases.join(', '), title: `${f.count}× ${f.signature}`.slice(0, 260), evidence: f.sample });
  }

  if (load) {
    if (load.p95_ms !== null && load.p95_ms >= b.p95_ms) warn({ code: 'LATENCY_P95', title: `Overall p95 latency ${round(load.p95_ms)} ms is over the ${b.p95_ms} ms budget`, value: round(load.p95_ms), budget: b.p95_ms });
    if (load.p99_ms !== null && load.p99_ms >= b.p99_ms) warn({ code: 'LATENCY_P99', title: `Overall p99 latency ${round(load.p99_ms)} ms is over the ${b.p99_ms} ms budget`, value: round(load.p99_ms), budget: b.p99_ms });
    if (load.rps < b.min_rps) warn({ code: 'THROUGHPUT_LOW', title: `Throughput ${round(load.rps)} req/s is under the ${b.min_rps} req/s budget`, value: round(load.rps), budget: b.min_rps });
    for (const f of load.flows) {
      if (f.p95_ms !== null && f.p95_ms >= b.p95_ms) warn({ code: 'LATENCY_P95_FLOW', title: `Flow ${f.flow}: p95 ${round(f.p95_ms)} ms is over the ${b.p95_ms} ms budget`, value: round(f.p95_ms), budget: b.p95_ms });
    }
  }
  if (s.cleanup && !s.cleanup.ok) warn({ code: 'CLEANUP_INCOMPLETE', title: `Load-test rows with prefix ${s.cleanup.prefix} were not fully removed from the reused database`, value: null, budget: null });
  if (s.teardown && !s.teardown.ok) warn({ code: 'TEARDOWN_FAILED', title: `docker compose down failed for ${run.project} — remove it by hand`, value: null, budget: null });

  return { issues, warnings };
}

function compute(id) {
  const config = d.loadConfig();
  const run = ctx.readJson(d.workFile(id, 'run'));
  if (!run) throw new Error(`No ${ctx.rel(d.workFile(id, 'run'))} — run run-deploy.js --story ${id} first.`);
  const s = run.stages;
  const { issues, warnings } = classify(run, config);

  const deployIssue = issues.some((i) => !LOAD_PHASES.includes(i.phase) && i.code !== 'ERROR_LOG') || issues.some((i) => i.code === 'ERROR_LOG' && !i.phase.includes('load'));
  const loadIssue = issues.some((i) => i.phase.split(', ').some((p) => LOAD_PHASES.includes(p)));
  const samples = (s.monitor && s.monitor.samples) || [];
  const notUp = samples.filter((x) => x.health !== 'UP').length;

  let deployment = 'Not Run';
  if (s.start || (s.package && !run.environment_error)) deployment = deployIssue || !s.start || !s.start.ok ? 'Failed' : 'Passed';
  let loadTest = 'Not Run';
  if (s.load) loadTest = loadIssue ? 'Failed' : (warnings.some((w) => /^LATENCY|^THROUGHPUT/.test(w.code)) ? 'Passed with warnings' : 'Passed');

  let nextStep = issues.length ? 'REWORK_RECOMMENDED' : 'PROCEED_TO_AUDIT';
  if (run.environment_error) nextStep = 'ENVIRONMENT_BLOCKED';
  else if (!issues.length && loadTest === 'Not Run') nextStep = 'ENVIRONMENT_BLOCKED';

  const peak = (key) => {
    const values = ((s.monitor && s.monitor.stats) || []).map((x) => x[key]).filter(Boolean);
    return values.length ? values.reduce((a, v) => (Number.parseFloat(v) > Number.parseFloat(a) ? v : a)) : null;
  };
  return {
    generatedAt: new Date().toISOString(),
    story_id: id,
    fingerprint: run.fingerprint,
    run_id: run.run_id,
    started_at: run.started_at,
    finished_at: run.finished_at,
    environment_error: run.environment_error,
    deployment,
    health: !s.start ? 'NOT REACHED' : !s.start.ok ? 'DOWN' : notUp ? `DEGRADED (${notUp} of ${samples.length} samples not UP)` : `UP (${samples.length} samples)`,
    load_test: loadTest,
    next_step: nextStep,
    issues,
    warnings,
    budgets: config.budgets,
    load: s.load ? s.load.summary : null,
    smoke: s.smoke ? { passed: s.smoke.results.filter((r) => r.ok).length, total: s.smoke.results.length, results: s.smoke.results } : null,
    resources: { peak_cpu: peak('cpu'), peak_mem: peak('mem') },
    seconds_to_healthy: s.start ? s.start.seconds_to_healthy || null : null,
    cleanup: s.cleanup || null,
    teardown: s.teardown || null,
    logs: s.logs ? { events: s.logs.events, signatures: s.logs.findings.length, file: s.logs.file } : null,
    stages: Object.fromEntries(Object.entries(s).filter(([, v]) => v && typeof v === 'object' && 'ok' in v).map(([k, v]) => [k, v.ok])),
    max_rework_rounds: d.maxReworkRounds(),
  };
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help || !args.story) { console.log('node scripts/compute-result.js --story <ID>'); return; }
  const id = ctx.resolveChange(args.story).id;
  const result = compute(id);
  ctx.writeJson(d.workFile(id, 'result'), result);
  console.log(`${id} — Deployment ${result.deployment} · Health ${result.health} · Load Test ${result.load_test} -> ${result.next_step}`);
  if (result.environment_error) console.log(`  environment: ${result.environment_error.message}`);
  result.issues.forEach((i) => console.log(`  ${i.id} [${i.severity}] ${i.title.slice(0, 140)}`));
  result.warnings.forEach((w) => console.log(`  ${w.id} warning: ${w.title}`));
  console.log(`Next: write ${ctx.rel(d.workFile(id, 'narrative'))}, then node scripts/render-report.js --story ${id}`);
}

try { main(); } catch (err) { console.error('Result computation failed:', err.message); process.exit(1); }
