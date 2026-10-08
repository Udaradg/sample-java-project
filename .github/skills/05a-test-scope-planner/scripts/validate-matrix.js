#!/usr/bin/env node
/**
 * Test Scope Planner — Matrix Validator (the planned-coverage gate)
 *
 * Checks the agent's test-matrix.json against scope.json BEFORE anything executes:
 *   - schema-valid, and for this story's current diff
 *   - every acceptance criterion has >= 1 test case                       (100% planned AC coverage)
 *   - every 04 edge-case gap has a test case or a reasoned not_applicable entry
 *   - security, performance and reliability each have >= 1 case or a reasoned not_applicable entry
 *   - every test_ref resolves to a real test method (new file under tests/ or an existing test)
 *   - new test files live under src/test/java, match their package, and never overwrite an existing file
 * Writes test-exec/<id>/matrix-check.json. Exit code 1 when any error remains — 05b refuses to run
 * an invalid matrix.
 *
 * Usage:
 *   node scripts/validate-matrix.js --story JIRA-001
 *   node scripts/validate-matrix.js --all
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ctx = require('./lib/test-context');

const SCHEMA_FILE = path.resolve(__dirname, '..', 'templates', 'test-matrix.schema.json');
const CHECKLIST_CATEGORIES = ['security', 'performance', 'reliability'];

function usage() {
  console.log(`Test Scope Planner — Matrix Validator

  node scripts/validate-matrix.js --story <ID>
  node scripts/validate-matrix.js --all
  node scripts/validate-matrix.js --story <ID> --allow-test-changes "<why the test itself was wrong>"`);
}

function validateOne(change, args = { flags: new Set() }) {
  const id = change.id;
  const errors = [];
  const warnings = [];
  const scope = ctx.readJson(ctx.workFile(id, 'scope'));
  if (!scope) throw new Error(`${id}: no scope.json — run collect-scope.js --story ${id} first.`);
  const matrix = ctx.readJson(ctx.workFile(id, 'matrix'));
  if (!matrix) throw new Error(`${id}: no ${ctx.rel(ctx.workFile(id, 'matrix'))} — the agent writes it after reading scope.facts.md.`);

  const currentFingerprint = ctx.diffFingerprint(change);
  if (scope.dev.fingerprint !== currentFingerprint) errors.push(`scope.json was collected for diff ${scope.dev.fingerprint}, but the current diff is ${currentFingerprint} — re-run collect-scope.js.`);

  const schema = JSON.parse(fs.readFileSync(SCHEMA_FILE, 'utf8'));
  ctx.validateSchema(matrix, schema).forEach((e) => errors.push(`schema ${e}`));
  if (matrix.story_id && matrix.story_id !== id) errors.push(`story_id is "${matrix.story_id}", expected "${id}".`);

  const cases = Array.isArray(matrix.test_cases) ? matrix.test_cases : [];
  const handoffForLock = ctx.readJson(ctx.workFile(id, 'handoff'));
  const lockedHandoff = handoffForLock && handoffForLock.locked_tests_fingerprint && handoffForLock.status !== 'Closed' ? handoffForLock : null;
  const notApplicable = Array.isArray(matrix.not_applicable) ? matrix.not_applicable : [];
  const naItems = new Set(notApplicable.map((n) => String(n.item).trim().toLowerCase()));
  const acIds = scope.acceptance_criteria.map((a) => a.id);
  const gapIds = scope.edge_case_gaps.map((g) => g.id);
  const uncertainIds = (scope.uncertain_vectors || []).map((u) => u.id);

  // Unique ids.
  const seen = new Set();
  for (const c of cases) {
    if (seen.has(c.id)) errors.push(`duplicate test case id ${c.id}.`);
    seen.add(c.id);
  }

  // Coverage references.
  for (const c of cases) {
    for (const ac of c.covers || []) if (!acIds.includes(ac)) errors.push(`${c.id} covers ${ac}, but the story only has ${acIds.join(', ')}.`);
    for (const g of c.gap_refs || []) {
      if ([...gapIds, ...uncertainIds].includes(g)) continue;
      // In a locked re-verification round 04's gap numbering may have moved on; the case stays as it was.
      if (lockedHandoff) warnings.push(`${c.id} references ${g}, which 04 no longer reports for this diff (kept from the round-${lockedHandoff.round} matrix).`);
      else errors.push(`${c.id} references ${g}, which is not an edge-case gap or uncertain vector in scope.json.`);
    }
    if (c.source === 'edge-case-gap' && !(c.gap_refs || []).length) errors.push(`${c.id} has source "edge-case-gap" but no gap_refs.`);
  }

  // 100% planned AC coverage.
  const acCoverage = acIds.map((ac) => {
    const covering = cases.filter((c) => (c.covers || []).includes(ac));
    return { ac, cases: covering.map((c) => c.id), kinds: [...new Set(covering.map((c) => c.kind))] };
  });
  for (const row of acCoverage) {
    if (!row.cases.length) errors.push(`${row.ac} has no test case — every acceptance criterion needs at least one.`);
    else if (row.cases.length === 1 && !['unchanged'].includes(row.kinds[0])) warnings.push(`${row.ac} has a single test case — consider a negative or boundary case too.`);
  }

  // Edge-case gaps.
  for (const g of gapIds) {
    const covered = cases.some((c) => (c.gap_refs || []).includes(g));
    if (covered || naItems.has(g.toLowerCase())) continue;
    if (lockedHandoff) warnings.push(`${g} (04 edge-case gap, new in this round) has no test case — the matrix is locked for re-verification, so it is reported as NOT TESTED and passed to the developer as context.`);
    else errors.push(`${g} (04 edge-case gap) has no test case and no not_applicable entry.`);
  }

  // Checklist categories.
  for (const cat of CHECKLIST_CATEGORIES) {
    const has = cases.some((c) => c.category === cat);
    if (!has && !naItems.has(cat)) errors.push(`no ${cat} test case and no not_applicable entry for "${cat}".`);
  }
  if (!cases.some((c) => c.category === 'functional')) errors.push('no functional test case.');
  const changedEndpoints = scope.change.endpoints.filter((e) => e.changed);
  if (changedEndpoints.length && !cases.some((c) => c.category === 'security' && /auth/i.test(`${c.subcategory || ''} ${c.title}`))) {
    warnings.push('endpoints changed but no security case is tagged "auth" — unauthenticated access should be checked.');
  }

  // New test files.
  const newFiles = ctx.listNewTestFiles(id);
  const existing = ctx.listExistingTestClasses();
  const existingByFqcn = new Map(existing.map((t) => [t.fqcn, t]));
  const newByFqcn = new Map();
  for (const f of newFiles) {
    if (!f.relPath.startsWith('src/test/java/')) errors.push(`tests/${f.relPath} must live under tests/src/test/java/.`);
    const expectedPkg = path.posix.dirname(f.relPath.replace(/^src\/test\/java\//, '')).replace(/\//g, '.');
    if (f.pkg !== expectedPkg) errors.push(`tests/${f.relPath} declares package "${f.pkg}" but its path implies "${expectedPkg}".`);
    if (fs.existsSync(path.join(ctx.REPO_ROOT, f.relPath))) errors.push(`tests/${f.relPath} would overwrite an existing repository file — new tests must use new paths.`);
    if (!f.methods.length) warnings.push(`tests/${f.relPath} declares no @Test methods.`);
    newByFqcn.set(f.fqcn, f);
  }
  if (!newFiles.length) warnings.push(`no new test files under ${ctx.rel(ctx.testsDirFor(id))}/ — every case relies on existing tests.`);

  // test_ref resolution.
  const refsUsed = new Set();
  for (const c of cases) {
    const ref = ctx.parseTestRef(c.test_ref);
    if (!ref) continue; // schema already reported
    const source = newByFqcn.get(ref.fqcn) || existingByFqcn.get(ref.fqcn);
    if (!source) { errors.push(`${c.id} test_ref ${c.test_ref}: class not found in tests/ or in src/test/java.`); continue; }
    if (!source.methods.includes(ref.method)) errors.push(`${c.id} test_ref ${c.test_ref}: no @Test method "${ref.method}" in ${source.relPath}.`);
    if (refsUsed.has(c.test_ref)) warnings.push(`${c.test_ref} is referenced by more than one case — prefer one case per test method.`);
    refsUsed.add(c.test_ref);
  }
  for (const f of newFiles) {
    for (const m of f.methods) if (!refsUsed.has(`${f.fqcn}#${m}`)) warnings.push(`${f.className}#${m} is not referenced by any test case — it will run, but nothing in the report explains it.`);
  }

  for (const b of matrix.expected_breaking_tests || []) {
    const ref = ctx.parseTestRef(b.test_ref);
    if (!ref) continue;
    const source = existingByFqcn.get(ref.fqcn);
    if (!source) errors.push(`expected_breaking_tests ${b.test_ref}: not an existing repository test.`);
    else if (!source.methods.includes(ref.method)) errors.push(`expected_breaking_tests ${b.test_ref}: no such @Test method.`);
  }

  // Re-verification lock: once stage 05 has handed a story to 03_developer after running its tests,
  // the next rounds re-run exactly those tests — no new test cases. A test that is itself wrong may
  // be changed only with an explicit, reported reason (--allow-test-changes "<reason>").
  let lockedByHandoff = null;
  let testChangesAllowed = null;
  const handoff = ctx.readJson(ctx.workFile(id, 'handoff'));
  if (handoff && handoff.locked_tests_fingerprint && handoff.status !== 'Closed') {
    lockedByHandoff = handoff.round;
    const changed = [];
    if (ctx.testsFingerprint(id) !== handoff.locked_tests_fingerprint) changed.push('test sources');
    if (ctx.matrixFingerprint(matrix) !== handoff.locked_matrix_fingerprint) changed.push('test cases in test-matrix.json');
    if (changed.length && args.allowTestChanges) {
      testChangesAllowed = args.allowTestChanges;
      warnings.push(`the ${changed.join(' and ')} changed after the round-${handoff.round} hand-off — allowed: "${args.allowTestChanges}" (shown in the report).`);
    } else if (changed.length) {
      errors.push(`the ${changed.join(' and ')} changed after the round-${handoff.round} developer hand-off. Re-verification must reuse the same tests — do not add new test cases. Only if a test itself is wrong (not the code), re-run with --allow-test-changes "<reason>".`);
    }
  }

  const covered = acCoverage.filter((r) => r.cases.length).length;
  const byCategory = {};
  for (const c of cases) byCategory[c.category] = (byCategory[c.category] || 0) + 1;

  const check = {
    generatedAt: new Date().toISOString(),
    story_id: id,
    fingerprint: currentFingerprint,
    tests_fingerprint: ctx.testsFingerprint(id),
    locked_by_handoff_round: lockedByHandoff,
    test_changes_allowed: testChangesAllowed,
    valid: errors.length === 0,
    errors,
    warnings,
    planned_ac_coverage: { covered, total: acIds.length, percent: acIds.length ? Math.round((covered / acIds.length) * 1000) / 10 : 0, rows: acCoverage },
    by_category: byCategory,
    new_test_files: newFiles.map((f) => ({ file: f.relPath, fqcn: f.fqcn, methods: f.methods.length })),
    test_cases: cases.length,
  };
  ctx.writeJson(ctx.workFile(id, 'matrixCheck'), check);
  return check;
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  const targets = ctx.resolveTargets(args).filter((c) => !args.all || fs.existsSync(ctx.workFile(c.id, 'matrix')));
  if (!targets.length) { console.log('No test matrices to validate.'); return; }

  let failed = 0;
  for (const change of targets) {
    if (!change.eligible) { console.log(`${change.id} — REFUSED: development Status is "${change.status}".`); failed += 1; continue; }
    try {
      const c = validateOne(change, args);
      const cov = c.planned_ac_coverage;
      console.log(`\n${c.story_id} — ${c.valid ? 'VALID' : 'INVALID'}  planned AC coverage ${cov.covered}/${cov.total} (${cov.percent}%)  ${c.test_cases} case(s)  ${JSON.stringify(c.by_category)}`);
      c.errors.forEach((e) => console.log(`  ERROR   ${e}`));
      c.warnings.forEach((w) => console.log(`  warning ${w}`));
      if (!c.valid) failed += 1;
    } catch (err) {
      failed += 1;
      console.error(`${change.id} — FAILED: ${err.message}`);
    }
  }
  console.log(failed ? '\nFix the errors above, then re-run.' : '\nNext: node ../05b-test-executor/scripts/run-tests.js --story <ID>');
  if (failed) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Matrix validation failed:', err.message); process.exit(1); }
