#!/usr/bin/env node
/**
 * Stage-05 workload — every change and where it stands in the story-test pipeline:
 * scope collected -> matrix valid -> tests executed -> security scanned -> scored -> report -> review.
 * A step done for an older diff shows as "stale". Read-only.
 *
 *   node scripts/list-workload.js [--json]
 */
'use strict';
const fs = require('fs');
const ctx = require('./lib/test-context');

function stepState(id, key, fingerprint) {
  const file = ctx.workFile(id, key);
  if (!fs.existsSync(file)) return '—';
  const data = ctx.readJson(file);
  const fp = key === 'scope' ? data.dev && data.dev.fingerprint : data.fingerprint;
  if (fp !== fingerprint) return 'stale';
  if (key === 'matrixCheck') return data.valid ? `valid ${data.planned_ac_coverage.percent}%` : `INVALID (${data.errors.length})`;
  if (key === 'execution') return data.authoringError ? 'test error' : 'done';
  if (key === 'coverage') return data.overall.percent === null ? 'triage' : `${data.overall.percent}%`;
  return 'done';
}

function main() {
  const asJson = process.argv.includes('--json');
  const rows = ctx.listChanges().map((c) => {
    if (!c.eligible) return { id: c.id, dev: c.status, note: 'out of scope (no diff)' };
    const fp = ctx.diffFingerprint(c);
    const gate = ctx.reviewGateFor(c.id);
    return {
      id: c.id,
      dev: c.status,
      scope: stepState(c.id, 'scope', fp),
      tests: `${ctx.listNewTestFiles(c.id).length} file(s)`,
      matrix: fs.existsSync(ctx.workFile(c.id, 'matrix')) ? stepState(c.id, 'matrixCheck', fp) : '—',
      executed: stepState(c.id, 'execution', fp),
      security: stepState(c.id, 'securityScan', fp),
      scored: stepState(c.id, 'coverage', fp),
      narrative: fs.existsSync(ctx.workFile(c.id, 'narrative')) ? 'written' : '—',
      gate: gate.state,
      reason: gate.reason,
    };
  });
  if (asJson) { console.log(JSON.stringify(rows, null, 2)); return; }
  if (!rows.length) { console.log('No development reports yet. Run 03_developer first.'); return; }
  const P = ctx.pad;
  console.log(`${P('STORY', 10)}${P('DEV', 15)}${P('SCOPE', 7)}${P('TESTS', 10)}${P('MATRIX', 14)}${P('EXECUTED', 11)}${P('SECURITY', 9)}${P('SCORE', 8)}${P('NARRATIVE', 10)}GATE`);
  for (const r of rows) {
    if (r.note) { console.log(`${P(r.id, 10)}${P(r.dev, 15)}${r.note}`); continue; }
    console.log(`${P(r.id, 10)}${P(r.dev, 15)}${P(r.scope, 7)}${P(r.tests, 10)}${P(r.matrix, 14)}${P(r.executed, 11)}${P(r.security, 9)}${P(r.scored, 8)}${P(r.narrative, 10)}${r.gate}`);
  }
  console.log('\nGATE: NO_REPORT | STALE | REWORK_ASSIGNED (auto, 03 fixing) | ESCALATED (human) | ACCEPTED_AS_IS | PROCEED');
}

try { main(); } catch (err) { console.error('Listing failed:', err.message); process.exit(1); }
