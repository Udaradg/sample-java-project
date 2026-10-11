#!/usr/bin/env node
/**
 * Stage-06 workload — every captured change, whether stage 05 let it through, and where it stands
 * in stage 06: scope -> load plan valid -> deployed + load-tested -> result -> report -> gate.
 * Read-only.
 *
 *   node scripts/list-workload.js [--json]
 */
'use strict';
const fs = require('fs');
const d = require('./lib/deploy');

const { ctx } = d;

function stepState(id, key, fingerprint) {
  const file = d.workFile(id, key);
  if (!fs.existsSync(file)) return '—';
  const data = ctx.readJson(file);
  if (data.fingerprint !== fingerprint) return 'stale';
  if (key === 'planCheck') return data.valid ? 'valid' : `INVALID (${data.errors.length})`;
  if (key === 'run') return data.environment_error ? 'env error' : 'done';
  if (key === 'result') return data.next_step;
  return 'done';
}

function main() {
  const asJson = process.argv.includes('--json');
  const rows = d.listWorkload().map((c) => {
    const fp = ctx.diffFingerprint(c);
    if (!c.testGate.ready) return { id: c.id, waiting: `stage 05: ${c.testGate.state}` };
    const gate = d.deployGateFor(c.id);
    return {
      id: c.id,
      scope: stepState(c.id, 'scope', fp),
      plan: fs.existsSync(d.workFile(c.id, 'plan')) ? stepState(c.id, 'planCheck', fp) : '—',
      run: stepState(c.id, 'run', fp),
      result: stepState(c.id, 'result', fp),
      narrative: fs.existsSync(d.workFile(c.id, 'narrative')) ? 'written' : '—',
      gate: gate.state,
      reason: gate.reason,
    };
  });
  if (asJson) { console.log(JSON.stringify(rows, null, 2)); return; }
  if (!rows.length) { console.log('No captured changes yet. Run 03_developer first.'); return; }
  const P = ctx.pad;
  console.log(`${P('STORY', 10)}${P('SCOPE', 7)}${P('LOAD PLAN', 14)}${P('RUN', 11)}${P('RESULT', 22)}${P('NARRATIVE', 10)}GATE`);
  for (const r of rows) {
    if (r.waiting) { console.log(`${P(r.id, 10)}waiting on ${r.waiting}`); continue; }
    console.log(`${P(r.id, 10)}${P(r.scope, 7)}${P(r.plan, 14)}${P(r.run, 11)}${P(r.result, 22)}${P(r.narrative, 10)}${r.gate}`);
  }
  console.log('\nGATE: NO_REPORT | STALE | ENVIRONMENT_BLOCKED (human) | REWORK_ASSIGNED (auto, 03 fixing) | ESCALATED (human) | ACCEPTED_AS_IS | PROCEED');
}

try { main(); } catch (err) { console.error('Listing failed:', err.message); process.exit(1); }
