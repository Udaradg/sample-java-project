#!/usr/bin/env node
/**
 * Test Executor — the deterministic half of stage 05.
 *
 * Runs the agent's validated test matrix for real, in three throwaway git worktrees, and records
 * exactly what happened. Nothing here is open to interpretation and no agent edits its output.
 *
 *   1. BASELINE  HEAD as it is            mvn test     -> how every existing test behaves BEFORE the change
 *   2. RED       HEAD + the new tests     mvn test     -> how every new test behaves on the OLD code
 *   3. GREEN     HEAD + change + tests    mvn verify   -> the NEW code: every test, the build, JaCoCo coverage
 *   (+ mvn dependency:tree before and after, to detect dependency drift)
 *
 * Writes .github/.pipeline-context/test-exec/<id>/execution.json. A failing test is recorded as
 * FAIL — it is never retried, softened or skipped to make the numbers look better.
 *
 * TRIAGE (--triage) runs first, before any story test exists: only BASELINE and GREEN with the
 * existing suite, to find out cheaply whether the developed code is already broken (see triageOne).
 *
 * Usage:
 *   node scripts/run-tests.js --story JIRA-001 --triage
 *   node scripts/run-tests.js --story JIRA-001 [--no-coverage] [--keep] [--timeout-min 30]
 *   node scripts/run-tests.js --all
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ctx = require('../../05a-test-scope-planner/scripts/lib/test-context');
const reports = require('./lib/reports');

const JACOCO = 'org.jacoco:jacoco-maven-plugin:0.8.12';

function usage() {
  console.log(`Test Executor — baseline / red / green runs in isolated worktrees

  node scripts/run-tests.js --story <ID> --triage            (existing tests only, before writing tests)
  node scripts/run-tests.js --story <ID> [--no-coverage] [--keep] [--timeout-min 30]
  node scripts/run-tests.js --all

Requires a VALID matrix-check.json for the current diff and unchanged test sources (run
05a validate-matrix.js first). Refuses a change whose development Status is "Refused".`);
}

function clearRunOutputs(dir) {
  for (const sub of ['surefire-reports', 'test-metrics']) {
    fs.rmSync(path.join(dir, 'target', sub), { recursive: true, force: true });
  }
}

function summarizeCompile(output) {
  const testCompile = /maven-compiler-plugin[^\s]*:testCompile/.test(output);
  const mainCompile = /maven-compiler-plugin[^\s]*:compile\b/.test(output);
  return { mainCompileError: mainCompile, testCompileError: testCompile };
}

/** One Maven invocation inside a worktree, with its surefire results and metrics. */
function mavenRun(dir, mvnArgs, timeout) {
  clearRunOutputs(dir);
  const r = ctx.runMaven(['-q', ...mvnArgs], { cwd: dir, timeout });
  const output = `${r.stdout}${r.stderr}${r.error ? `\n[spawn error] ${r.error}` : ''}`;
  const parsed = reports.parseSurefireDir(path.join(dir, 'target', 'surefire-reports'));
  return {
    command: `mvn -q ${mvnArgs.join(' ')}`,
    exitCode: r.status,
    timedOut: r.timedOut,
    durationMs: r.durationMs,
    ...summarizeCompile(output),
    reportFiles: parsed.files,
    results: parsed.results,
    metrics: reports.readMetrics(dir),
    output: ctx.tail(output),
  };
}

function dependencyTree(dir, timeout) {
  const outFile = path.join(dir, 'target', 'pipeline-dependency-tree.txt');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const r = ctx.runMaven(['-q', 'dependency:tree', `-DoutputFile=${outFile}`], { cwd: dir, timeout });
  return { exitCode: r.status, text: fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '' };
}

function removeCopies(dir, files) {
  for (const f of files) fs.rmSync(path.join(dir, f.relPath), { force: true });
}

/** RED: the new tests against the OLD code. Tries all at once; falls back to one class at a time
 * when some of them cannot compile against the old code (expected for tests using new types). */
function redRuns(dir, newTests, timeout) {
  const out = { mode: 'none', runs: [], results: {}, metrics: [], compileErrors: {} };
  if (!newTests.length) return out;
  const testArg = (files) => `-Dtest=${files.map((f) => f.fqcn).join(',')}`;
  const common = ['-Dsurefire.failIfNoSpecifiedTests=false', '-Dmaven.test.failure.ignore=true'];

  ctx.copyIntoWorktree(newTests, dir);
  const together = mavenRun(dir, ['test', testArg(newTests), ...common], timeout);
  out.runs.push({ classes: newTests.map((f) => f.fqcn), ...strip(together) });
  if (!together.testCompileError && !together.mainCompileError && !together.timedOut) {
    out.mode = 'together';
    out.results = together.results;
    out.metrics = together.metrics;
    removeCopies(dir, newTests);
    return out;
  }

  out.mode = 'per-class';
  removeCopies(dir, newTests);
  for (const f of newTests) {
    ctx.copyIntoWorktree([f], dir);
    const single = mavenRun(dir, ['test', testArg([f]), ...common], timeout);
    out.runs.push({ classes: [f.fqcn], ...strip(single) });
    if (single.testCompileError) {
      out.compileErrors[f.fqcn] = 'does not compile against the old code';
    } else {
      Object.assign(out.results, single.results);
      out.metrics.push(...single.metrics);
    }
    removeCopies(dir, [f]);
  }
  return out;
}

/** Drops the bulky per-test maps from a run before it is stored as a run summary. */
function strip(run) {
  const { results, metrics, ...rest } = run;
  return { ...rest, testsRecorded: Object.keys(results || {}).length };
}

/** GREEN: the NEW code plus the new tests, full `mvn verify`, JaCoCo when available. */
function greenRun(dir, withCoverage, timeout) {
  const common = ['-Dmaven.test.failure.ignore=true'];
  if (withCoverage) {
    const run = mavenRun(dir, [`${JACOCO}:prepare-agent`, 'verify', `${JACOCO}:report`, ...common], timeout);
    const pluginProblem = run.exitCode !== 0 && /jacoco/i.test(run.output)
      && /(could not be resolved|No plugin found|Failed to execute goal org\.jacoco|Unable to resolve)/i.test(run.output);
    if (!pluginProblem) return { run, coverage: run.exitCode === 0 ? 'collected' : 'unavailable (build failed)' };
    const plain = mavenRun(dir, ['verify', ...common], timeout);
    return { run: plain, coverage: 'unavailable (JaCoCo plugin could not run — see green output)' };
  }
  return { run: mavenRun(dir, ['verify', ...common], timeout), coverage: 'disabled (--no-coverage)' };
}

// ---------------------------------------------------------------------------
// Mapping raw results onto the matrix and the existing suite
// ---------------------------------------------------------------------------

function mapCases(matrix, newFqcns, record, env) {
  const baseline = record.runs.baseline;
  const red = record.runs.red;
  const green = record.runs.green;
  const greenUsable = green && green.ok;
  return matrix.test_cases.map((c) => {
    const ref = ctx.parseTestRef(c.test_ref);
    const isNew = newFqcns.has(ref.fqcn);
    let old;
    if (isNew && red.compileErrors[ref.fqcn]) old = { status: 'COMPILE_ERROR', message: red.compileErrors[ref.fqcn] };
    else old = reports.lookupResult(isNew ? red.results : baseline.results, ref.fqcn, ref.method) || { status: 'NOT_RUN', message: 'no result recorded on the old code' };

    let now;
    if (!greenUsable) now = { status: 'NOT_RUN', message: `the new code was not testable: ${green ? green.stage : 'green run missing'}` };
    else now = reports.lookupResult(green.results, ref.fqcn, ref.method) || { status: 'NOT_RUN', message: 'no result recorded on the new code' };

    const needsDocker = (c.requires || []).includes('docker');
    if (needsDocker && !env.dockerAvailable && now.status !== 'PASS') now = { status: 'SKIPPED', message: 'requires docker, which is unavailable here' };
    return { id: c.id, test_ref: c.test_ref, isNew, old, new: now };
  });
}

const BAD = new Set(['FAIL', 'ERROR']);

function compareExisting(record, newFqcns, diffTestPaths) {
  const baseline = record.runs.baseline.results || {};
  const green = record.runs.green && record.runs.green.ok ? record.runs.green.results : null;
  const rows = [];
  if (!green) return { comparable: false, reason: record.runs.green ? record.runs.green.stage : 'green run missing', rows };
  const keys = new Set([...Object.keys(baseline), ...Object.keys(green)]);
  for (const key of [...keys].sort()) {
    const fqcn = key.slice(0, key.lastIndexOf('#'));
    if (newFqcns.has(fqcn)) continue;
    const before = baseline[key] ? baseline[key].status : 'ABSENT';
    const after = green[key] ? green[key].status : 'ABSENT';
    const file = `src/test/java/${fqcn.replace(/\./g, '/')}.java`;
    const modifiedByChange = diffTestPaths.has(file);
    let outcome;
    if (after === 'ABSENT') outcome = modifiedByChange ? 'removed-by-change' : 'removed';
    else if (before === 'ABSENT') outcome = BAD.has(after) ? 'regression' : (after === 'SKIPPED' ? 'skipped' : 'added-by-change');
    else if (BAD.has(after)) outcome = BAD.has(before) ? 'pre-existing-failure' : 'regression';
    else if (after === 'SKIPPED') outcome = 'skipped';
    else outcome = BAD.has(before) ? 'fixed' : 'still-passing';
    rows.push({
      test: key,
      before,
      after,
      outcome,
      modifiedByChange,
      message: green[key] && BAD.has(after) ? green[key].message : (baseline[key] && BAD.has(before) ? baseline[key].message : null),
    });
  }
  const counts = {};
  rows.forEach((r) => { counts[r.outcome] = (counts[r.outcome] || 0) + 1; });
  return { comparable: true, counts, rows };
}

// ---------------------------------------------------------------------------

function runOne(change, args) {
  const id = change.id;
  if (!change.eligible) return { id, refused: true, reason: `Development report Status is "${change.status}" — no diff to test.` };

  const check = ctx.readJson(ctx.workFile(id, 'matrixCheck'));
  const fingerprint = ctx.diffFingerprint(change);
  if (!check || !check.valid) throw new Error(`${id}: no VALID matrix-check.json — run 05a validate-matrix.js --story ${id} and fix every error first.`);
  if (check.fingerprint !== fingerprint) throw new Error(`${id}: the matrix was validated for diff ${check.fingerprint}, the current diff is ${fingerprint}. Re-run collect-scope + validate-matrix.`);
  const testsFingerprint = ctx.testsFingerprint(id);
  if (check.tests_fingerprint !== testsFingerprint) throw new Error(`${id}: the test sources changed after validation. Re-run validate-matrix.js --story ${id}.`);

  const matrix = ctx.readJson(ctx.workFile(id, 'matrix'));
  const scope = ctx.readJson(ctx.workFile(id, 'scope'));
  const newTests = ctx.listNewTestFiles(id);
  const newFqcns = new Set(newTests.map((f) => f.fqcn));
  const timeout = Math.max(5, Number(args.timeoutMin) || 30) * 60 * 1000;
  const withCoverage = !args.flags.has('no-coverage');
  const keep = args.flags.has('keep');
  const started = Date.now();

  const record = {
    generatedAt: new Date().toISOString(),
    story_id: id,
    fingerprint,
    tests_fingerprint: testsFingerprint,
    environment: scope.environment,
    worktree_root: ctx.WORKTREE_ROOT,
    new_test_files: newTests.map((f) => ({ file: f.relPath, fqcn: f.fqcn, methods: f.methods })),
    runs: {},
  };

  const diffText = fs.readFileSync(change.diffFile, 'utf8');
  const diffFiles = ctx.parseUnifiedDiff(diffText);
  const diffTestPaths = new Set(diffFiles.filter((f) => f.path.startsWith('src/test/')).map((f) => f.path));

  let baseDir = null;
  let greenDir = null;
  let treeBefore = '';
  let treeAfter = '';
  let jacocoText = null;
  try {
    // 1. BASELINE
    process.stdout.write(`${id}: baseline (old code, existing tests)… `);
    baseDir = ctx.createWorktree(id, 'base');
    const baseline = mavenRun(baseDir, ['test', '-Dmaven.test.failure.ignore=true'], timeout);
    record.runs.baseline = { ...strip(baseline), results: baseline.results, ok: !baseline.mainCompileError && !baseline.testCompileError && !baseline.timedOut };
    treeBefore = dependencyTree(baseDir, timeout).text;
    console.log(`${Object.keys(baseline.results).length} test(s) recorded`);

    // 2. RED
    process.stdout.write(`${id}: red (old code + ${newTests.length} new test class(es))… `);
    record.runs.red = redRuns(baseDir, newTests, timeout);
    console.log(`${Object.keys(record.runs.red.results).length} result(s), mode ${record.runs.red.mode}${Object.keys(record.runs.red.compileErrors).length ? `, ${Object.keys(record.runs.red.compileErrors).length} class(es) not compilable on old code` : ''}`);

    // 3. GREEN
    process.stdout.write(`${id}: green (new code + new tests, mvn verify${withCoverage ? ' + JaCoCo' : ''})… `);
    greenDir = ctx.createWorktree(id, 'green');
    const applied = ctx.applyPatch(greenDir, change.diffFile);
    if (!applied.ok) {
      record.runs.green = { ok: false, stage: 'patch-apply', output: applied.output, results: {}, metrics: [] };
      console.log('the change diff did not apply');
    } else {
      ctx.copyIntoWorktree(newTests, greenDir);
      const { run, coverage } = greenRun(greenDir, withCoverage, timeout);
      const newTestCompileFailure = run.testCompileError && newTests.some((f) => run.output.includes(f.className));
      let stage = 'complete';
      if (run.timedOut) stage = 'timeout';
      else if (run.mainCompileError) stage = 'main-compile-error';
      else if (newTestCompileFailure) stage = 'new-tests-do-not-compile';
      else if (run.testCompileError) stage = 'test-compile-error';
      else if (run.exitCode !== 0) stage = 'build-failed';
      record.runs.green = {
        ...strip(run),
        results: run.results,
        metrics: run.metrics,
        ok: ['complete', 'build-failed'].includes(stage) && run.reportFiles > 0,
        stage,
        coverage,
      };
      record.authoringError = newTestCompileFailure
        ? 'One or more NEW test classes do not compile against the patched code. This is a test-authoring problem, not a product failure: fix the test sources, re-validate, re-run.'
        : null;
      const jacocoFile = path.join(greenDir, 'target', 'site', 'jacoco', 'jacoco.xml');
      jacocoText = fs.existsSync(jacocoFile) ? fs.readFileSync(jacocoFile, 'utf8') : null;
      treeAfter = dependencyTree(greenDir, timeout).text;
      console.log(`${Object.keys(run.results).length} test(s) recorded, stage ${stage}`);
    }
  } finally {
    if (!keep) {
      if (baseDir) ctx.removeWorktree(baseDir);
      if (greenDir) ctx.removeWorktree(greenDir);
    } else {
      record.kept = [baseDir, greenDir].filter(Boolean);
    }
  }

  record.cases = mapCases(matrix, newFqcns, record, scope.environment || {});
  record.existing = compareExisting(record, newFqcns, diffTestPaths);
  record.metrics = { old: record.runs.red.metrics || [], new: (record.runs.green && record.runs.green.metrics) || [] };
  record.coverage = jacocoText
    ? { status: 'collected', ...reports.changedLineCoverage(reports.parseJacocoXml(jacocoText), diffFiles) }
    : { status: (record.runs.green && record.runs.green.coverage) || 'unavailable', files: [], executable: 0, covered: 0, percent: null };
  record.dependencies = reports.diffDependencySets(reports.parseDependencyTree(treeBefore), reports.parseDependencyTree(treeAfter));
  record.dependencies.captured = Boolean(treeBefore && treeAfter);
  record.build = buildSummary(record.runs.green);
  record.durationMs = Date.now() - started;

  ctx.writeJson(ctx.workFile(id, 'execution'), record);
  return record;
}

function buildSummary(green) {
  const g = green || {};
  return {
    command: g.command || null,
    exitCode: g.exitCode === undefined ? null : g.exitCode,
    stage: g.stage || 'not-run',
    compiled: Boolean(g.stage) && !['patch-apply', 'main-compile-error', 'timeout'].includes(g.stage),
    testsCompiled: Boolean(g.stage) && !['patch-apply', 'main-compile-error', 'test-compile-error', 'new-tests-do-not-compile', 'timeout'].includes(g.stage),
    packaged: g.exitCode === 0,
  };
}

/**
 * TRIAGE: the quick health check that runs BEFORE any story test is written. Only the existing
 * suite runs — on the old code and on the new code — plus the build and dependency trees. If the
 * developed code is already broken, stage 05 hands it back without writing new test cases.
 * Writes test-exec/<id>/triage.json.
 */
function triageOne(change, args) {
  const id = change.id;
  if (!change.eligible) return { id, refused: true, reason: `Development report Status is "${change.status}" — no diff to test.` };
  const scope = ctx.readJson(ctx.workFile(id, 'scope'));
  if (!scope) throw new Error(`${id}: no scope.json — run 05a collect-scope.js --story ${id} first.`);
  const fingerprint = ctx.diffFingerprint(change);
  if (scope.dev.fingerprint !== fingerprint) throw new Error(`${id}: scope.json belongs to diff ${scope.dev.fingerprint}, the current diff is ${fingerprint}. Re-run collect-scope.js.`);
  const timeout = Math.max(5, Number(args.timeoutMin) || 30) * 60 * 1000;
  const keep = args.flags.has('keep');
  const started = Date.now();
  const record = { generatedAt: new Date().toISOString(), mode: 'triage', story_id: id, fingerprint, environment: scope.environment, runs: {} };
  const diffFiles = ctx.parseUnifiedDiff(fs.readFileSync(change.diffFile, 'utf8'));
  const diffTestPaths = new Set(diffFiles.filter((f) => f.path.startsWith('src/test/')).map((f) => f.path));

  let baseDir = null;
  let greenDir = null;
  let treeBefore = '';
  let treeAfter = '';
  try {
    process.stdout.write(`${id}: triage baseline (old code, existing tests)… `);
    baseDir = ctx.createWorktree(id, 'base');
    const baseline = mavenRun(baseDir, ['test', '-Dmaven.test.failure.ignore=true'], timeout);
    record.runs.baseline = { ...strip(baseline), results: baseline.results };
    treeBefore = dependencyTree(baseDir, timeout).text;
    console.log(`${Object.keys(baseline.results).length} test(s) recorded`);

    process.stdout.write(`${id}: triage green (new code, existing tests, mvn verify)… `);
    greenDir = ctx.createWorktree(id, 'green');
    const applied = ctx.applyPatch(greenDir, change.diffFile);
    if (!applied.ok) {
      record.runs.green = { ok: false, stage: 'patch-apply', output: applied.output, results: {} };
      console.log('the change diff did not apply');
    } else {
      const run = mavenRun(greenDir, ['verify', '-Dmaven.test.failure.ignore=true'], timeout);
      let stage = 'complete';
      if (run.timedOut) stage = 'timeout';
      else if (run.mainCompileError) stage = 'main-compile-error';
      else if (run.testCompileError) stage = 'test-compile-error';
      else if (run.exitCode !== 0) stage = 'build-failed';
      record.runs.green = { ...strip(run), results: run.results, ok: ['complete', 'build-failed'].includes(stage) && run.reportFiles > 0, stage };
      treeAfter = dependencyTree(greenDir, timeout).text;
      console.log(`${Object.keys(run.results).length} test(s) recorded, stage ${stage}`);
    }
  } finally {
    if (!keep) {
      if (baseDir) ctx.removeWorktree(baseDir);
      if (greenDir) ctx.removeWorktree(greenDir);
    }
  }
  record.existing = compareExisting(record, new Set(), diffTestPaths);
  record.build = buildSummary(record.runs.green);
  record.dependencies = reports.diffDependencySets(reports.parseDependencyTree(treeBefore), reports.parseDependencyTree(treeAfter));
  record.dependencies.captured = Boolean(treeBefore && treeAfter);
  record.durationMs = Date.now() - started;
  ctx.writeJson(ctx.workFile(id, 'triage'), record);
  return record;
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  if (args.flags.has('triage')) return mainTriage(args);
  const targets = ctx.resolveTargets(args).filter((c) => !args.all || fs.existsSync(ctx.workFile(c.id, 'matrixCheck')));
  if (!targets.length) { console.log('No validated test matrices to execute.'); return; }

  let failed = 0;
  for (const change of targets) {
    try {
      const r = runOne(change, args);
      if (r.refused) { console.log(`${r.id} — REFUSED: ${r.reason}`); failed += 1; continue; }
      const counts = {};
      r.cases.forEach((c) => { const k = `${c.old.status}->${c.new.status}`; counts[k] = (counts[k] || 0) + 1; });
      console.log(`\n${r.story_id} — executed ${r.cases.length} case(s) in ${Math.round(r.durationMs / 1000)}s. old->new: ${JSON.stringify(counts)}`);
      if (r.existing.comparable) console.log(`  existing tests: ${JSON.stringify(r.existing.counts)}`);
      console.log(`  build: stage ${r.build.stage}, exit ${r.build.exitCode}; changed-line coverage: ${r.coverage.percent === null ? r.coverage.status : `${r.coverage.percent}%`}; dependency changes: +${r.dependencies.added.length}/-${r.dependencies.removed.length}`);
      if (r.authoringError) { console.log(`  AUTHORING ERROR: ${r.authoringError}`); failed += 1; }
      if (r.kept) console.log(`  worktrees kept: ${r.kept.join(', ')}`);
    } catch (err) {
      failed += 1;
      console.error(`${change.id} — FAILED: ${err.message}`);
    }
  }
  console.log('\nNext: node ../05d-security-tester/scripts/scan-security.js --story <ID>, then 05g compute-coverage.js');
  if (failed) process.exitCode = 1;
}

function mainTriage(args) {
  const targets = ctx.resolveTargets(args).filter((c) => !args.all || fs.existsSync(ctx.workFile(c.id, 'scope')));
  if (!targets.length) { console.log('No changes with collected scope to triage.'); return; }
  let failed = 0;
  for (const change of targets) {
    try {
      const r = triageOne(change, args);
      if (r.refused) { console.log(`${r.id} — REFUSED: ${r.reason}`); failed += 1; continue; }
      console.log(`\n${r.story_id} — triage in ${Math.round(r.durationMs / 1000)}s. build: stage ${r.build.stage}; existing tests: ${JSON.stringify(r.existing.counts || {})}`);
    } catch (err) {
      failed += 1;
      console.error(`${change.id} — FAILED: ${err.message}`);
    }
  }
  console.log('\nNext: node ../05g-coverage-reporter/scripts/compute-coverage.js --story <ID> --triage');
  if (failed) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Test execution failed:', err.message); process.exit(1); }
