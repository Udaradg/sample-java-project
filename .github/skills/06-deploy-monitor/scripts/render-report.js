#!/usr/bin/env node
/**
 * Renders the stage-06 deliverables from result.json (script facts) + narrative.json (agent):
 *   docs/agent_output/06-deploy/deploy-report_<id>.md
 *   docs/agent_output/06-deploy/rework_<id>.md   (+ handoff.json) when runtime errors were found —
 *     assigned to 03_developer automatically, no human approval; Escalated after max_rework_rounds
 *     (shared with stage 05); Closed when a later diff passes.
 *   docs/agent_output/06-deploy/README.md          (index)
 *
 *   node scripts/render-report.js --story JIRA-001
 */
'use strict';
const fs = require('fs');
const path = require('path');
const d = require('./lib/deploy');

const { ctx } = d;
const TO_ROOT = '../../../';
const SEV = { critical: '🔴 critical', high: '🟠 high', medium: '🟡 medium', low: '🔵 low' };
const cell = (s) => String(s === null || s === undefined ? '—' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const ms = (v) => (v === null || v === undefined ? '—' : `${Math.round(v)} ms`);
const block = (text, n = 1500) => (text ? ['```text', ctx.tail(String(text), n), '```'] : []);
const BADGE = {
  Passed: '✅ Passed', 'Passed with warnings': '⚠️ Passed with warnings', Failed: '❌ Failed', 'Not Run': '⚪ Not Run',
  PROCEED_TO_AUDIT: '✅ PROCEED_TO_AUDIT — continue to 07_audit-and-pr',
  REWORK_RECOMMENDED: '🔁 REWORK_RECOMMENDED',
  ENVIRONMENT_BLOCKED: '🧱 ENVIRONMENT_BLOCKED — a human must fix the local environment, then re-run stage 06',
};

function validateNarrative(narrative, result) {
  if (!narrative) throw new Error(`No ${ctx.rel(d.workFile(result.story_id, 'narrative'))} — write it per templates/narrative.schema.json.`);
  const errors = ctx.validateSchema(narrative, ctx.readJson(d.NARRATIVE_SCHEMA));
  if (narrative.fingerprint !== result.fingerprint) errors.push(`narrative fingerprint ${narrative.fingerprint} does not match the run (${result.fingerprint}).`);
  const ids = new Set([...result.issues.map((i) => i.id), ...result.warnings.map((w) => w.id)]);
  [...narrative.findings, ...narrative.suggestions].flatMap((x) => x.refs || []).filter((r) => !ids.has(r)).forEach((r) => errors.push(`ref ${r} is not an issue or warning in result.json.`));
  if (result.next_step === 'REWORK_RECOMMENDED') {
    const covered = new Set(narrative.suggestions.flatMap((x) => x.refs));
    result.issues.filter((i) => !covered.has(i.id)).forEach((i) => errors.push(`${i.id} has no suggestion — the developer hand-off needs one per issue.`));
  }
  if (errors.length) throw new Error(`narrative.json is invalid:\n  - ${errors.join('\n  - ')}`);
}

const suggestionsFor = (issue, narrative) => narrative.suggestions.filter((x) => x.refs.includes(issue.id)).map((x) => x.action);

// ---------------------------------------------------------------------------
// Developer hand-off
// ---------------------------------------------------------------------------

function syncHandoff(result, narrative) {
  const id = result.story_id;
  const existing = d.readDeployRework(id);
  const previous = ctx.readJson(d.workFile(id, 'handoff'));
  const now = new Date().toISOString();

  if (result.next_step !== 'REWORK_RECOMMENDED') {
    if (result.next_step === 'PROCEED_TO_AUDIT' && existing && existing.status !== 'Closed' && existing.fingerprint !== result.fingerprint) {
      const note = `On ${now.slice(0, 10)}, diff \`${result.fingerprint}\` deployed cleanly and passed the load test — this hand-off (raised against diff \`${existing.fingerprint}\`) is closed and the story proceeds to 07_audit-and-pr.`;
      const text = ctx.normalizeEol(ctx.readText(d.reworkPathFor(id)) || '')
        .replace(/\|\s*\*\*Status\*\*\s*\|[^|\n]*\|/, '| **Status** | Closed |')
        .replace(/\n> \[!(IMPORTANT|WARNING|NOTE)\]\n> [^\n]*\n/, `\n> [!NOTE]\n> **Closed.** ${note}\n`);
      ctx.writeText(d.reworkPathFor(id), text);
      if (previous) ctx.writeJson(d.workFile(id, 'handoff'), { ...previous, status: 'Closed', closedAt: now, closedBy: result.fingerprint });
      return { status: 'Closed', round: existing.round };
    }
    return existing && existing.fingerprint === result.fingerprint ? existing : null;
  }

  const testRework = ctx.readRework(id);
  let status = 'Assigned';
  let assignedAt = now;
  let round = Math.max(testRework ? testRework.round || 0 : 0, existing ? existing.round || 0 : 0) + 1;
  let history = '';
  if (existing && existing.fingerprint === result.fingerprint) {
    round = existing.round || 1;
    if (['Assigned', 'Escalated', 'Accepted'].includes(existing.status)) status = existing.status;
    if (previous && previous.fingerprint === result.fingerprint && previous.assignedAt) assignedAt = previous.assignedAt;
  } else if (round > result.max_rework_rounds) {
    status = 'Escalated';
    history = `Round ${round} would exceed the maximum of ${result.max_rework_rounds} automatic rework rounds (shared by stages 05 and 06).`;
  }
  const state = { status, round, assignedAt, history };
  const analysis = ctx.readAnalysisContext(id);
  const story = ctx.readStory(id);
  ctx.writeText(d.reworkPathFor(id), renderHandoff(result, narrative, analysis, story, state));
  ctx.writeJson(d.workFile(id, 'handoff'), {
    story_id: id,
    status,
    round,
    assignedTo: '03_developer',
    assignedBy: '06_deploy-and-monitor',
    humanApproval: false,
    assignedAt,
    fingerprint: result.fingerprint,
    issues: result.issues.map((i) => ({ ...i, suggestions: suggestionsFor(i, narrative) })),
    suggestions: narrative.suggestions,
    plan: analysis.plan.json || null,
    verification: { acceptance: analysis.acceptance && analysis.acceptance.verdict, edgecase: analysis.edgecase && analysis.edgecase.verdict, behavior: analysis.behavior && analysis.behavior.verdict },
    acceptance_criteria: story ? story.acceptanceCriteria : [],
    report: ctx.rel(d.reportPathFor(id)),
    handoff_doc: ctx.rel(d.reworkPathFor(id)),
  });
  return state;
}

function renderHandoff(result, narrative, analysis, story, state) {
  const id = result.story_id;
  const plan = analysis.plan.json || {};
  const testGate = ctx.reviewGateFor(id);
  const o = [];
  o.push(`# 📨 Developer Hand-off (deployment) — ${id} (round ${state.round})`, '');
  if (state.status === 'Escalated') {
    o.push('> [!WARNING]', `> **Escalated to a human.** ${state.history} It is no longer assigned automatically. A human decides: revise the plan with **02_story-analyst**, set **Status** to \`Assigned\` to give 03_developer another round, or set it to \`Accepted\` to let the story continue to 07 as it is (07 will still block it on the deployment hard gate).`, '');
  } else if (state.status === 'Accepted') {
    o.push('> [!NOTE]', '> **Accepted as it is by a human.** The story continues to 07_audit-and-pr, which applies its deployment hard gate.', '');
  } else {
    o.push('> [!IMPORTANT]', `> **Assigned to 03_developer automatically — no human approval needed.** 06_deploy-and-monitor deployed the change to local Docker (PostgreSQL) and found ${result.issues.length} runtime issue(s). Fix them within the approved plan; then 04, 05 (same tests) and 06 re-run.`, '');
  }
  o.push('| Field | Value |', '|---|---|');
  o.push(`| **Status** | ${state.status} |`);
  o.push(`| **Round** | ${state.round} |`);
  o.push(`| **Maximum rounds** | ${result.max_rework_rounds} (shared with stage 05) |`);
  o.push('| **Assigned to** | 03_developer |');
  o.push(`| **Assigned by** | 06_deploy-and-monitor — automatically on ${state.assignedAt.slice(0, 10)} (no human approval) |`);
  o.push(`| **Issues to fix** | ${result.issues.length} |`);
  o.push(`| **Deployment** | ${BADGE[result.deployment]} |`);
  o.push(`| **Load Test** | ${BADGE[result.load_test]} |`);
  o.push(`| **Diff fingerprint** | \`${result.fingerprint}\` |`);
  o.push(`| **Deployment report** | [deploy-report_${id}.md](deploy-report_${id}.md) |`);
  o.push(`| **Development report** | [dev_${id}.md](../03-development/dev_${id}.md) |`);
  if (analysis.plan.file) o.push(`| **Plan (02)** | [${path.basename(analysis.plan.file)}](${TO_ROOT}${analysis.plan.file}) |`);
  o.push('');
  o.push('_Status values: `Assigned` (03_developer works on it — set automatically), `Escalated` (automatic loop stopped — a human decides), `Accepted` (a human lets the story continue as it is), `Closed` (a later diff deployed cleanly)._', '');

  o.push('## 1. Issues to fix', '');
  for (const i of result.issues) {
    o.push(`### ${i.id} · ${SEV[i.severity] || i.severity} — ${i.title}`, '');
    o.push(`- **Found in:** ${i.phase}${i.flow ? ` (flow \`${i.flow}\`)` : ''} · \`${i.code}\``);
    const sugg = suggestionsFor(i, narrative);
    o.push(`- **Suggested fix:** ${sugg.length ? sugg.join(' · ') : '_see section 2_'}`);
    if (i.evidence) o.push('- **Evidence:**', '', ...block(i.evidence));
    o.push('');
  }
  o.push('## 2. Assessment from 06_deploy-and-monitor', '', narrative.summary, '');
  if (narrative.suggestions.length) {
    o.push('| Priority | Suggested action | Resolves |', '|---|---|---|');
    narrative.suggestions.forEach((x) => o.push(`| ${x.priority} | ${cell(x.action)} | ${x.refs.join(', ')} |`));
    o.push('');
  }
  o.push('## 3. Context from 02_story-analyst — the approved plan', '');
  o.push('Fix the issues **inside this plan**. If an issue cannot be fixed without going beyond it, stop and report that instead of widening the scope.', '');
  if (plan.approach) o.push(`**Approach:** ${plan.approach}`, '', `**Affected files:** ${(plan.affectedFiles || []).map((f) => `\`${f}\``).join(', ') || '—'}`, '');
  (plan.risks || []).forEach((r) => o.push(`- Risk: ${r}`));
  o.push('');
  o.push('## 4. Context from 04 and 05', '');
  o.push('| Check | Verdict |', '|---|---|');
  o.push(`| Acceptance-check (04) | ${analysis.acceptance ? analysis.acceptance.verdict : '—'} |`);
  o.push(`| Edge-case review (04) | ${analysis.edgecase ? analysis.edgecase.verdict : '—'} |`);
  o.push(`| Behavior guard (04) | ${analysis.behavior ? analysis.behavior.verdict : '—'} |`);
  o.push(`| Story tests (05) | ${testGate.state} — completion ${testGate.storyCompletion || '—'}, overall ${testGate.overall || '—'} ([report](../05-test-gate/test-report_${id}.md)) |`);
  o.push('');
  o.push('## 5. The target — the story\'s acceptance criteria', '');
  ((story && story.acceptanceCriteria) || []).forEach((ac, n) => o.push(`- AC${n + 1}: ${ac}`));
  o.push('');
  o.push('## 6. Rules and next steps', '');
  o.push('- These failures happened on the **deployed** application (Docker, PostgreSQL, concurrent load) — they may not reproduce on H2 or in unit tests. Read the evidence and the log sample first.');
  o.push('- Record each issue in `dev-notes.json` → `reworkItemsAddressed` (`DEP-01`, …): fixed or not, and how. Do not write new unit tests.');
  o.push(`- Next: **03_developer** \`create-worktree.js --story ${id} --rework\` → fix → finalize → **04** → **05** (same locked tests) → **06** redeploys. Clean run → this hand-off closes; still failing → the next round, up to ${result.max_rework_rounds} in total.`, '');
  o.push('---', '', `_Rendered by 06-deploy-monitor. Machine-readable copy: \`${ctx.rel(d.workFile(id, 'handoff'))}\`._`, '');
  return o.join('\n');
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function renderReport(result, narrative, handoff, title) {
  const id = result.story_id;
  const b = result.budgets;
  const o = [];
  o.push(`# 🚀 Deployment & Load Test Report — ${id}`, '', `## ${id} — ${title}`, '');
  if (result.next_step === 'PROCEED_TO_AUDIT') o.push('> [!TIP]', '> **Deployed, healthy and error-free under load.** The story proceeds to 07_audit-and-pr.', '');
  else if (result.next_step === 'ENVIRONMENT_BLOCKED') o.push('> [!CAUTION]', `> **The local environment blocked this run — the code was not judged.** ${result.environment_error ? result.environment_error.message : 'The load test could not run.'} Nothing was handed to the developer.`, '');
  else if (handoff && handoff.status === 'Escalated') o.push('> [!WARNING]', `> Runtime issues found, and the shared rework loop is exhausted — **escalated to a human**. See [rework_${id}.md](rework_${id}.md).`, '');
  else o.push('> [!IMPORTANT]', `> **${result.issues.length} runtime issue(s) were passed to 03_developer automatically — no human approval** (round ${handoff ? handoff.round : '?'}). See [rework_${id}.md](rework_${id}.md).`, '');

  o.push('| | |', '|---|---|');
  o.push(`| **Deployment** | ${BADGE[result.deployment]} |`);
  o.push(`| **Health** | ${result.health} |`);
  o.push(`| **Load Test** | ${BADGE[result.load_test]} |`);
  o.push(`| **Next Step** | ${BADGE[result.next_step]} |`);
  o.push(`| **Developer Hand-off** | ${handoff && handoff.status !== 'Closed' ? `${handoff.status} (round ${handoff.round}) — [rework_${id}.md](rework_${id}.md)` : handoff ? `Closed — [rework_${id}.md](rework_${id}.md)` : '➖ Not needed'} |`);
  o.push(`| **Issues / Warnings** | ${result.issues.length} / ${result.warnings.length} |`);
  o.push(`| **Diff fingerprint** | \`${result.fingerprint}\` |`);
  o.push(`| **Run** | \`${result.run_id}\` — ${result.started_at} → ${result.finished_at} |`);
  o.push('');

  o.push('## 1. Summary', '', narrative.summary, '');
  narrative.findings.forEach((f) => o.push(`- ${f.text}${f.refs.length ? ` _(${f.refs.join(', ')})_` : ''}`));
  o.push('');

  o.push('## 2. Deployment', '');
  o.push('| Stage | Result |', '|---|---|');
  Object.entries(result.stages).forEach(([k, v]) => o.push(`| ${k} | ${v ? '✅' : '❌'} |`));
  if (result.seconds_to_healthy !== null) o.push(`| time to healthy | ${result.seconds_to_healthy}s |`);
  o.push('');
  if (result.environment_error) o.push(`**Environment error (${result.environment_error.stage}):** ${result.environment_error.message}`, '', ...block(result.environment_error.output), '');

  if (result.smoke) {
    o.push(`## 3. Smoke check — ${result.smoke.passed}/${result.smoke.total} step(s) as expected`, '');
    o.push('| Flow / step | Request | Status | Expected | Time |', '|---|---|---|---|---|');
    result.smoke.results.forEach((r) => o.push(`| ${r.ok ? '✅' : '❌'} ${r.flow}/${r.step} | \`${r.method} ${cell(r.path)}\` | ${r.status || cell(r.error)} | ${r.expected.join('/')} | ${ms(r.ms)} |`));
    o.push('');
  }

  if (result.load) {
    const l = result.load;
    const mark = (ok) => (ok ? '✅' : '⚠️');
    o.push('## 4. Load test', '');
    o.push(`${l.requests} requests from up to ${l.vus_max || '?'} virtual users. Peak container CPU ${result.resources.peak_cpu || '—'}, memory ${result.resources.peak_mem || '—'}.`, '');
    o.push('| Metric | Measured | Budget | Kind |', '|---|---|---|---|');
    o.push(`| Server errors (5xx) | ${l.server_errors} | ≤ ${b.max_server_errors} | ${l.server_errors > b.max_server_errors ? '❌' : '✅'} error → developer |`);
    o.push(`| Transport errors | ${l.transport_errors} | ≤ ${b.max_transport_errors} | ${l.transport_errors > b.max_transport_errors ? '❌' : '✅'} error → developer |`);
    o.push(`| Unexpected status rate | ${(l.unexpected_status_rate * 100).toFixed(2)}% | ≤ ${b.max_unexpected_status_rate * 100}% | ${l.unexpected_status_rate > b.max_unexpected_status_rate ? '❌' : '✅'} error → developer |`);
    o.push(`| p95 latency | ${ms(l.p95_ms)} | < ${b.p95_ms} ms | ${mark(l.p95_ms < b.p95_ms)} warning → 07 score |`);
    o.push(`| p99 latency | ${ms(l.p99_ms)} | < ${b.p99_ms} ms | ${mark(l.p99_ms < b.p99_ms)} warning → 07 score |`);
    o.push(`| Throughput | ${l.rps.toFixed(1)} req/s | ≥ ${b.min_rps} req/s | ${mark(l.rps >= b.min_rps)} warning → 07 score |`);
    o.push('');
    o.push('| Flow | Requests | p95 | p99 | 5xx | Unexpected status |', '|---|---|---|---|---|---|');
    l.flows.forEach((f) => o.push(`| ${f.flow} | ${f.requests} | ${ms(f.p95_ms)} | ${ms(f.p99_ms)} | ${f.server_errors} | ${(f.unexpected_status_rate * 100).toFixed(2)}% |`));
    o.push('');
  } else {
    o.push('## 4. Load test', '', '_Not run — the load test only starts after a healthy deployment and a clean smoke check._', '');
  }

  o.push(`## 5. Issues — passed to 03_developer (${result.issues.length})`, '');
  if (!result.issues.length) o.push('_None._', '');
  result.issues.forEach((i) => o.push(`- **${i.id}** ${SEV[i.severity] || i.severity} \`${i.code}\` (${i.phase}) — ${i.title}`));
  o.push('');
  o.push(`## 6. Warnings — fed into the 07 score only (${result.warnings.length})`, '');
  if (!result.warnings.length) o.push('_None._', '');
  result.warnings.forEach((w) => o.push(`- **${w.id}** \`${w.code}\` — ${w.title}`));
  o.push('');

  o.push('## 7. Logs, data and teardown', '');
  if (result.logs) o.push(`- Log events scanned: ${result.logs.events}; error signatures: ${result.logs.signatures} — \`${result.logs.file}\``);
  if (result.cleanup) o.push(`- Load-test rows (prefix \`${result.cleanup.prefix}\`) in the reused database: ${result.cleanup.entries.map((e) => `${e.table}.${e.column} matched ${e.matched}, left ${e.leftover}`).join('; ')} — ${result.cleanup.ok ? '✅ removed' : '⚠️ incomplete'}`);
  if (result.teardown) o.push(`- Teardown: ${result.teardown.ok ? '✅ containers removed' : '⚠️ failed'}, volume \`${result.teardown.volume_kept}\` kept`);
  o.push('');
  if (narrative.residual_risks.length) { o.push('## 8. What this run cannot show', ''); narrative.residual_risks.forEach((r) => o.push(`- ${r}`)); o.push(''); }
  o.push('---', '', '_Every status, number and issue above is measured by `run-deploy.js` and classified by `compute-result.js` against `deploy.json`; the summary, findings and suggestions are the judgement of 06_deploy-and-monitor._', '');
  return o.join('\n');
}

// ---------------------------------------------------------------------------
// Index
// ---------------------------------------------------------------------------

const INDEX_MARKER = '<!-- AUTO-GENERATED TABLE — regenerated by render-report.js, do not hand-edit below this line -->';

function rewriteIndex() {
  const files = fs.existsSync(d.OUT_DIR) ? fs.readdirSync(d.OUT_DIR).filter((f) => /^deploy-report_.+\.md$/.test(f)).sort() : [];
  const existing = ctx.readText(d.OUT_README) || '# Deploy & Monitor — Stage 06\n';
  const contract = existing.includes('<!-- AUTO-GENERATED TABLE') ? existing.slice(0, existing.indexOf('<!-- AUTO-GENERATED TABLE')) : `${existing.trimEnd()}\n\n`;
  const rows = [INDEX_MARKER, ''];
  if (!files.length) rows.push('_No deployment reports yet._', '');
  else {
    rows.push('| Story | Deployment | Load Test | Gate | Report | Hand-off |', '|---|---|---|---|---|---|');
    for (const f of files) {
      const id = f.replace(/^deploy-report_/, '').replace(/\.md$/, '');
      const gate = d.deployGateFor(id);
      const rework = fs.existsSync(d.reworkPathFor(id)) ? `[rework_${id}.md](rework_${id}.md)` : '—';
      rows.push(`| ${id} | ${gate.deployment || '—'} | ${gate.load || '—'} | ${gate.state} | [${f}](${f}) | ${rework} |`);
    }
    rows.push('');
  }
  ctx.writeText(d.OUT_README, `${contract.trimEnd()}\n\n${rows.join('\n')}`);
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help || !args.story) { console.log('node scripts/render-report.js --story <ID>'); return; }
  const change = ctx.resolveChange(args.story);
  const id = change.id;
  const result = ctx.readJson(d.workFile(id, 'result'));
  if (!result) throw new Error(`No ${ctx.rel(d.workFile(id, 'result'))} — run compute-result.js first.`);
  if (result.fingerprint !== ctx.diffFingerprint(change)) throw new Error(`result.json is for diff ${result.fingerprint}, but the current diff is ${ctx.diffFingerprint(change)} — re-run stage 06.`);
  const narrative = ctx.readJson(d.workFile(id, 'narrative'));
  validateNarrative(narrative, result);

  const handoff = syncHandoff(result, narrative);
  ctx.writeText(d.reportPathFor(id), renderReport(result, narrative, handoff, change.title));
  rewriteIndex();
  const gate = d.deployGateFor(id);
  console.log(`${id} — wrote ${ctx.rel(d.reportPathFor(id))} (${result.next_step}); gate ${gate.state}`);
  if (handoff && handoff.status && handoff.status !== 'Closed') console.log(`  developer hand-off: ${ctx.rel(d.reworkPathFor(id))} (Status ${handoff.status}, round ${handoff.round})`);
}

try { main(); } catch (err) { console.error('Rendering failed:', err.message); process.exit(1); }
