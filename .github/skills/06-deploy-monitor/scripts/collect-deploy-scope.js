#!/usr/bin/env node
/**
 * Collects the facts stage 06 needs to write a load plan: the story, the diff, the endpoints (and
 * which ones the diff changed, from stage 05's scope), the deployment settings and budgets, and the
 * rework history. Writes scope.json + scope.facts.md under .github/.pipeline-context/deploy/<id>/.
 *
 *   node scripts/collect-deploy-scope.js --story JIRA-001
 */
'use strict';
const fs = require('fs');
const d = require('./lib/deploy');

const { ctx } = d;
const INFRA_FILES = /(^|\/)(pom\.xml|Dockerfile|docker-compose[^/]*\.ya?ml|application[^/]*\.(ya?ml|properties))$/;

function collect(change) {
  const id = change.id;
  const config = d.loadConfig();
  const fingerprint = ctx.diffFingerprint(change);
  const testGate = ctx.reviewGateFor(id);
  const story = ctx.readStory(id);
  const analysis = ctx.readAnalysisContext(id);
  const testScope = ctx.readJson(ctx.workFile(id, 'scope'));
  const files = ctx.parseUnifiedDiff(fs.readFileSync(change.diffFile, 'utf8'));
  const endpoints = testScope && testScope.change ? testScope.change.endpoints || [] : [];
  const rework = d.readDeployRework(id);
  const planJson = analysis.plan.json || {};

  return {
    generatedAt: new Date().toISOString(),
    story_id: id,
    title: change.title,
    fingerprint,
    priority: story ? story.priority : null,
    acceptance_criteria: story ? story.acceptanceCriteria : [],
    stage05_gate: { state: testGate.state, ready: testGate.ready, report: testGate.report },
    plan: { file: analysis.plan.file, approach: planJson.approach || null, affected_files: (planJson.affectedFiles || []).map((f) => (typeof f === 'string' ? f : f.path)) },
    diff: {
      file: ctx.rel(change.diffFile),
      files: files.map((f) => ({ path: f.path, status: f.status, added: f.added.length, removed: f.removed.length })),
      infrastructure_files: files.map((f) => f.path).filter((p) => INFRA_FILES.test(p)),
    },
    endpoints: endpoints.map((e) => ({ verb: e.verb, path: e.path, changed: Boolean(e.changed), isNew: Boolean(e.isNew), params: (e.params || []).map((p) => `${p.source}:${p.name}${p.required ? '' : '?'}`) })),
    endpoints_source: testScope ? ctx.rel(ctx.workFile(id, 'scope')) : null,
    endpoints_stale: Boolean(testScope && testScope.dev && testScope.dev.fingerprint !== fingerprint),
    deployment: {
      base_url_host: `http://localhost:${config.docker.host_port}`,
      health: config.app.health_path,
      postgres_volume: config.docker.postgres.volume,
      auth: `HTTP Basic (${config.app.username}) is sent unless a step sets "auth": false`,
    },
    load: config.load,
    budgets: config.budgets,
    rework: rework ? { round: rework.round, status: rework.status, fingerprint: rework.fingerprint, file: rework.file } : null,
    shared_rounds_used: Math.max(ctx.readRework(id) ? ctx.readRework(id).round || 0 : 0, rework ? rework.round || 0 : 0),
    max_rework_rounds: d.maxReworkRounds(),
  };
}

function renderFacts(s) {
  const o = [];
  o.push(`# Stage-06 scope — ${s.story_id}: ${s.title}`, '');
  o.push(`_Facts only, collected ${s.generatedAt}. Diff fingerprint \`${s.fingerprint}\` — copy it into load-plan.json._`, '');
  o.push('## Gate', '', `- Stage 05: **${s.stage05_gate.state}**${s.stage05_gate.ready ? '' : ' — not ready, stage 06 must not run'} ([report](../../../../${s.stage05_gate.report}))`);
  o.push(`- Rework rounds used so far (05 + 06 share one limit): ${s.shared_rounds_used} of ${s.max_rework_rounds}`);
  if (s.rework) o.push(`- Previous stage-06 hand-off: round ${s.rework.round}, Status ${s.rework.status}, diff \`${s.rework.fingerprint}\``);
  o.push('');
  o.push('## Story', '', `Priority: ${s.priority || 'n/a'}`, '');
  s.acceptance_criteria.forEach((ac, n) => o.push(`- AC${n + 1}: ${ac}`));
  o.push('');
  if (s.plan.approach) o.push('## Plan approach (02)', '', s.plan.approach, '');
  o.push('## Diff', '', `\`${s.diff.file}\``, '');
  s.diff.files.forEach((f) => o.push(`- ${f.status} \`${f.path}\` (+${f.added}/-${f.removed})`));
  if (s.diff.infrastructure_files.length) o.push('', `**Infrastructure files changed:** ${s.diff.infrastructure_files.map((f) => `\`${f}\``).join(', ')} — expect deployment impact.`);
  o.push('');
  o.push('## Endpoints in the patched code', '');
  if (!s.endpoints.length) o.push('_No endpoint facts — stage 05 scope.json is missing. Read the controller in the diff instead._');
  else {
    if (s.endpoints_stale) o.push('> Stage 05 scope was collected for an older diff — verify paths against the diff.', '');
    o.push('| Verb | Path | Changed | Params |', '|---|---|---|---|');
    s.endpoints.forEach((e) => o.push(`| ${e.verb} | \`${e.path}\` | ${e.isNew ? '🆕 new' : e.changed ? '✏️ changed' : '—'} | ${e.params.join(', ') || '—'} |`));
    o.push('', 'Every **changed or new** endpoint must be exercised by a load-plan step, or listed in `not_load_tested` with a reason.');
  }
  o.push('');
  o.push('## Deployment', '');
  o.push(`- App: \`${s.deployment.base_url_host}\` (host) / \`http://app:8080\` (k6 inside the compose network). Health: \`${s.deployment.health}\`.`);
  o.push(`- Database: PostgreSQL, **reused volume \`${s.deployment.postgres_volume}\`** — existing rows must not be changed. Mutating steps may only touch rows the flow created; POST bodies need \`{{uniq}}\`-prefixed unique values, and \`cleanup\` must name the table/columns that hold them.`);
  o.push(`- Auth: ${s.deployment.auth}.`);
  o.push('');
  o.push('## Load profile and budgets (deploy.json — not editable by the agent)', '');
  o.push(`- ${s.load.total_vus} virtual users split by flow weight; ramp ${s.load.ramp_up_seconds}s → steady ${s.load.steady_seconds}s → ramp-down ${s.load.ramp_down_seconds}s.`);
  o.push(`- **Errors → developer:** server errors ≤ ${s.budgets.max_server_errors}, transport errors ≤ ${s.budgets.max_transport_errors}, unexpected status rate ≤ ${s.budgets.max_unexpected_status_rate}, no container restart, no new ERROR/exception log lines.`);
  o.push(`- **Warnings only (07 score):** p95 < ${s.budgets.p95_ms} ms, p99 < ${s.budgets.p99_ms} ms, throughput ≥ ${s.budgets.min_rps} req/s.`);
  o.push('');
  o.push('## Next', '', 'Write `load-plan.json` per `templates/load-plan.schema.json`, then `node scripts/validate-load-plan.js --story ' + s.story_id + '`.', '');
  return o.join('\n');
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) { console.log('node scripts/collect-deploy-scope.js --story <ID>'); return; }
  const change = ctx.resolveChange(args.story);
  if (!change.eligible || !change.diffFile) throw new Error(`${change.id} is ${change.status} — no diff to deploy.`);
  const scope = collect(change);
  ctx.writeJson(d.workFile(change.id, 'scope'), scope);
  ctx.writeText(d.workFile(change.id, 'scopeFacts'), renderFacts(scope));
  console.log(`${change.id} — scope collected (diff ${scope.fingerprint}, stage 05 ${scope.stage05_gate.state})`);
  console.log(`  facts: ${ctx.rel(d.workFile(change.id, 'scopeFacts'))}`);
  if (!scope.stage05_gate.ready) {
    console.log(`  NOT READY: stage 05 gate is ${scope.stage05_gate.state} — do not deploy this diff.`);
    process.exitCode = 1;
  }
}

try { main(); } catch (err) { console.error('Scope collection failed:', err.message); process.exit(1); }
