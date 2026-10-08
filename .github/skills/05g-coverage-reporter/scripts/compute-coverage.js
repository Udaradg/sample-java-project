#!/usr/bin/env node
/**
 * Coverage Reporter — Deterministic Scoring
 *
 * Turns the matrix (what each test is meant to prove) and the executor's results (what actually
 * happened on the old and the new code) into:
 *   - a result per test case          VERIFIED | WEAK | FAILED | SKIPPED | NOT_RUN
 *   - a status per acceptance criterion VERIFIED | PARTIAL | FAILED | NOT_VERIFIED
 *   - JIRA story completion %         mean acceptance-criterion credit (100% only when every AC is VERIFIED)
 *   - six category scores and the weighted overall %
 *   - the decision: PROCEED_TO_AUDIT, or REWORK_RECOMMENDED (overall below threshold or a hard rule)
 * Every weight, threshold and rule comes from ../scoring.json. Writes test-exec/<id>/coverage.json.
 * The agent reads this file; it never recomputes or restates a different number.
 *
 * Usage:
 *   node scripts/compute-coverage.js --story JIRA-001
 *   node scripts/compute-coverage.js --all
 */
'use strict';
const fs = require('fs');
const ctx = require('../../05a-test-scope-planner/scripts/lib/test-context');

const CATEGORY_META = {
  story_acceptance: { label: 'Story acceptance (JIRA ACs)', icon: '🎯' },
  regression_build: { label: 'Regression & build', icon: '🧱' },
  security: { label: 'Security', icon: '🔐' },
  performance: { label: 'Performance', icon: '⚡' },
  reliability: { label: 'Reliability & compatibility', icon: '🛡️' },
  changed_code_coverage: { label: 'Changed-code coverage', icon: '🧬' },
};

const round1 = (n) => Math.round(n * 10) / 10;
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const BAD = new Set(['FAIL', 'ERROR', 'COMPILE_ERROR']);
const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];

function usage() {
  console.log(`Coverage Reporter — Deterministic Scoring

  node scripts/compute-coverage.js --story <ID> --triage   (decide whether story tests are needed at all)
  node scripts/compute-coverage.js --story <ID>            (score the executed story tests)
  node scripts/compute-coverage.js --all`);
}

function shortTest(key) {
  const hash = key.lastIndexOf('#');
  return `${key.slice(0, hash).split('.').pop()}#${key.slice(hash + 1)}`;
}

/** Numbers the issues ISS-01, ISS-02, … most severe first — the developer's fix list. */
function numberIssues(list) {
  return list
    .map((x, i) => ({ ...x, order: i }))
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || a.order - b.order)
    .map(({ order, ...x }, i) => ({ id: `ISS-${String(i + 1).padStart(2, '0')}`, ...x }));
}

function regressionIssues(rows, expectedBreaking) {
  const out = [];
  for (const r of rows) {
    if (r.outcome === 'regression') {
      const declared = expectedBreaking ? expectedBreaking.get(r.test) : null;
      out.push(declared
        ? { area: 'regression', severity: 'medium', source: '05 regression check (existing suite, old vs new code)', title: `Stale test ${shortTest(r.test)} still asserts the old contract — update it to the story's new behaviour`, evidence: `${r.message || 'fails on the new code'} — expected break: ${declared}`, refs: [r.test] }
        : { area: 'regression', severity: 'high', source: '05 regression check (existing suite, old vs new code)', title: `Existing test ${shortTest(r.test)} passed on the old code and fails on the new code`, evidence: r.message || 'fails on the new code', refs: [r.test], note: 'Fix the code. Only if the story/plan intentionally changed what this test asserts, update the test instead.' });
    }
    if (r.outcome === 'removed') out.push({ area: 'regression', severity: 'medium', source: '05 regression check', title: `Existing test ${shortTest(r.test)} no longer runs`, evidence: 'present on the old code, absent on the new code', refs: [r.test] });
  }
  return out;
}

/**
 * TRIAGE decision — before any story test is written. Applies scoring.json triage policy to the
 * existing-suite run (05b --triage) and the 04 verification verdicts. When the developed code is
 * already broken, no story tests are written: coverage.json (mode "triage") carries the issues and
 * the story is handed to 03_developer.
 */
function computeTriage(change, scoring) {
  const id = change.id;
  const fingerprint = ctx.diffFingerprint(change);
  const scope = ctx.readJson(ctx.workFile(id, 'scope'));
  const triage = ctx.readJson(ctx.workFile(id, 'triage'));
  if (!scope || !triage) throw new Error(`${id}: missing scope.json or triage.json — run collect-scope.js and run-tests.js --triage first.`);
  if (triage.fingerprint !== fingerprint) throw new Error(`${id}: triage.json belongs to diff ${triage.fingerprint}, the current diff is ${fingerprint}. Re-run the triage.`);
  const policy = scoring.triage.stop_before_writing_tests_when;
  const analysis = ctx.readAnalysisContext(id);
  const existing = triage.existing || { comparable: false, rows: [] };
  const buildBroken = !triage.build.compiled || !triage.build.testsCompiled || !existing.comparable;
  const raw = [];
  const reasons = [];

  if (buildBroken && policy.build_broken) {
    raw.push({ area: 'build', severity: 'critical', source: '05 triage build (new code)', title: `The change cannot be built and tested (stage \`${triage.build.stage}\`)`, evidence: ctx.tail((triage.runs.green && triage.runs.green.output) || '', 600), refs: [] });
    reasons.push({ rule: 'build_broken', text: `The new code cannot be built and tested (stage ${triage.build.stage}).` });
  }
  const regRows = (existing.rows || []).filter((r) => ['regression', 'removed'].includes(r.outcome));
  if (regRows.length && policy.existing_tests_newly_fail) {
    raw.push(...regressionIssues(regRows, null));
    reasons.push({ rule: 'existing_tests_newly_fail', text: `${regRows.length} existing test(s) pass on the old code but fail or disappear on the new code.` });
  }
  const acc = analysis.acceptance;
  const unmet = acc && acc.verdict === 'NOT_SATISFIED' ? (acc.criteria_results || []).filter((c) => c.met === false) : [];
  if (unmet.length && policy.acceptance_not_satisfied) {
    unmet.forEach((c) => raw.push({ area: 'acceptance', severity: 'critical', source: '04 acceptance-check', title: `Acceptance criterion not met: ${c.criterion}`, evidence: c.reasoning, refs: [] }));
    reasons.push({ rule: 'acceptance_not_satisfied', text: `04 acceptance-check found ${unmet.length} acceptance criterion/criteria not met.` });
  }
  const beh = analysis.behavior;
  const outOfScope = beh && beh.verdict === 'BEHAVIOR_CHANGED' ? (beh.out_of_scope_changes || []) : [];
  if (outOfScope.length && policy.behavior_changed) {
    outOfScope.forEach((c) => raw.push({ area: 'behavior', severity: 'high', source: '04 behavior guard', title: `Behaviour changed outside the plan: ${typeof c === 'string' ? c : c.description || JSON.stringify(c)}`, evidence: 'not explained by the plan', refs: [] }));
    reasons.push({ rule: 'behavior_changed', text: `04 behavior guard found ${outOfScope.length} change(s) outside the plan.` });
  }
  if (scope.edge_case_gaps.length && policy.edge_case_gaps) {
    scope.edge_case_gaps.forEach((g) => raw.push({ area: 'reliability', severity: String(g.severity).toLowerCase() === 'high' ? 'high' : 'medium', source: '04 edge-case review', title: `${g.id}: ${g.description}`, evidence: 'reasoned by 04 (not executed)', refs: [g.id] }));
    reasons.push({ rule: 'edge_case_gaps', text: `04 edge-case review reported ${scope.edge_case_gaps.length} gap(s).` });
  }

  const issues = numberIssues(raw);
  const decision = issues.length ? 'STOP_AND_HAND_OFF' : 'WRITE_TESTS';
  triage.decision = { decision, reasons, issues: issues.length, decidedAt: new Date().toISOString(), policy };
  ctx.writeJson(ctx.workFile(id, 'triage'), triage);
  if (decision === 'WRITE_TESTS') return { id, mode: 'triage', decision, reasons };

  const counts = {};
  (existing.rows || []).forEach((r) => { counts[r.outcome] = (counts[r.outcome] || 0) + 1; });
  const grey = { emoji: '⚪', color: '#6e7781', band: 'not measured' };
  const record = {
    generatedAt: new Date().toISOString(),
    mode: 'triage',
    story_id: id,
    title: scope.title,
    priority: scope.priority,
    fingerprint,
    tests_fingerprint: null,
    matrix_fingerprint: null,
    story_completion: { percent: null, measured: false, verified: 0, total: scope.acceptance_criteria.length, complete: false, ...grey },
    overall: { percent: null, threshold: scoring.rework_threshold, ...grey },
    next_step: 'REWORK_RECOMMENDED',
    test_gate: 'Failed',
    build_gate: buildBroken || regRows.length ? 'Failed' : 'Passed',
    reasons: reasons.map((r) => ({ ...r, text: `Triage: ${r.text}` })),
    issues,
    acceptance_criteria: scope.acceptance_criteria.map((ac) => ({ id: ac.id, text: ac.text, cases: [], status: 'NOT_VERIFIED', credit: 0 })),
    categories: [],
    cases: [],
    case_result_counts: {},
    regression: {
      comparable: existing.comparable,
      counts,
      unexpected: (existing.rows || []).filter((r) => r.outcome === 'regression'),
      stale: [],
      removed: (existing.rows || []).filter((r) => r.outcome === 'removed'),
      preexisting: (existing.rows || []).filter((r) => r.outcome === 'pre-existing-failure'),
      fixed: (existing.rows || []).filter((r) => r.outcome === 'fixed'),
      total_existing: (existing.rows || []).length,
    },
    build: triage.build,
    dependencies: triage.dependencies,
    security: { static_score: null, test_score: null, findings: [], preexisting: [] },
    performance: { test_score: null, metric_score: null, metrics: [], tolerance_percent: scoring.performance.regression_tolerance_percent },
    coverage: { status: 'not measured (stopped at triage)', percent: null, files: [], executable: 0, covered: 0 },
    gaps: scope.edge_case_gaps.map((g) => ({ ...g, cases: [], outcome: 'NOT TESTED', not_applicable_reason: null })),
    not_applicable: [],
    expected_breaking_tests: [],
    strategy: null,
    environment: triage.environment,
    runs: {
      baseline: summarizeRun(triage.runs.baseline),
      red: { mode: 'not run (triage)', runs: 0, compile_errors: [] },
      green: summarizeRun(triage.runs.green),
      durationMs: triage.durationMs,
    },
    max_rework_rounds: scoring.max_rework_rounds,
    test_changes_allowed: null,
  };
  ctx.writeJson(ctx.workFile(id, 'coverage'), record);
  return { id, mode: 'triage', decision, reasons, record };
}

function bandFor(score, scoring) {
  if (score === null || score === undefined) return { label: 'n/a', emoji: '⚪', color: '#6e7781' };
  return scoring.bands.find((b) => score >= b.min) || scoring.bands[scoring.bands.length - 1];
}

/** VERIFIED: passes on the new code AND behaved as predicted on the old code. */
function caseResult(matrixCase, exec) {
  const oldS = exec.old.status;
  const newS = exec.new.status;
  if (newS === 'SKIPPED') return { result: 'SKIPPED', note: exec.new.message || 'skipped' };
  if (newS === 'NOT_RUN') return { result: 'NOT_RUN', note: exec.new.message || 'not run' };
  if (BAD.has(newS)) return { result: 'FAILED', note: exec.new.message || newS };
  // newS === PASS
  if (matrixCase.expect_old === 'ANY') return { result: 'VERIFIED', note: null };
  if (oldS === 'NOT_RUN' || oldS === 'SKIPPED') return { result: 'WEAK', note: 'passes on the new code, but its behaviour on the old code could not be observed' };
  if (matrixCase.expect_old === 'FAIL') {
    return BAD.has(oldS)
      ? { result: 'VERIFIED', note: null }
      : { result: 'WEAK', note: 'expected to fail on the old code but passed there too — it does not prove the change' };
  }
  return oldS === 'PASS'
    ? { result: 'VERIFIED', note: null }
    : { result: 'WEAK', note: 'expected to pass on the old code (unchanged behaviour) but did not' };
}

function acStatus(results, credits) {
  if (!results.length) return { status: 'NOT_VERIFIED', credit: 0 };
  if (results.includes('FAILED')) return { status: 'FAILED', credit: 0 };
  if (results.every((r) => r === 'VERIFIED')) return { status: 'VERIFIED', credit: 1 };
  const credit = mean(results.map((r) => credits[r] || 0));
  return { status: credit > 0 ? 'PARTIAL' : 'NOT_VERIFIED', credit };
}

function categoryCaseScore(cases) {
  const credits = cases.map((c) => c.credit);
  return credits.length ? mean(credits) * 100 : null;
}

function computeOne(change, scoring) {
  const id = change.id;
  if (!change.eligible) return { id, refused: true, reason: `Development report Status is "${change.status}".` };
  const fingerprint = ctx.diffFingerprint(change);
  const scope = ctx.readJson(ctx.workFile(id, 'scope'));
  const matrix = ctx.readJson(ctx.workFile(id, 'matrix'));
  const check = ctx.readJson(ctx.workFile(id, 'matrixCheck'));
  const execution = ctx.readJson(ctx.workFile(id, 'execution'));
  const scan = ctx.readJson(ctx.workFile(id, 'securityScan'));
  const missing = [['scope.json', scope], ['test-matrix.json', matrix], ['matrix-check.json', check], ['execution.json', execution], ['security-scan.json', scan]]
    .filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`${id}: missing ${missing.join(', ')} — run the earlier steps first.`);
  for (const [name, data] of [['execution.json', execution], ['security-scan.json', scan], ['matrix-check.json', check]]) {
    if (data.fingerprint !== fingerprint) throw new Error(`${id}: ${name} belongs to diff ${data.fingerprint}, the current diff is ${fingerprint}. Re-run it.`);
  }
  if (execution.tests_fingerprint !== check.tests_fingerprint) throw new Error(`${id}: execution.json ran different test sources than the validated matrix. Re-run 05b.`);
  if (execution.authoringError) throw new Error(`${id}: ${execution.authoringError}`);

  const credits = scoring.case_credit;
  const execById = new Map(execution.cases.map((c) => [c.id, c]));

  // ---- test cases ---------------------------------------------------------
  const cases = matrix.test_cases.map((mc) => {
    const ex = execById.get(mc.id) || { old: { status: 'NOT_RUN' }, new: { status: 'NOT_RUN' } };
    const r = caseResult(mc, ex);
    return {
      id: mc.id,
      category: mc.category,
      subcategory: mc.subcategory || null,
      title: mc.title,
      kind: mc.kind,
      covers: mc.covers || [],
      gap_refs: mc.gap_refs || [],
      test_ref: mc.test_ref,
      severity: mc.severity,
      source: mc.source,
      expect_old: mc.expect_old,
      old: ex.old,
      new: ex.new,
      isNew: Boolean(ex.isNew),
      result: r.result,
      note: r.note,
      credit: credits[r.result] || 0,
    };
  });

  // ---- acceptance criteria -----------------------------------------------
  const acs = scope.acceptance_criteria.map((ac) => {
    const covering = cases.filter((c) => c.covers.includes(ac.id));
    const s = acStatus(covering.map((c) => c.result), credits);
    return { id: ac.id, text: ac.text, cases: covering.map((c) => c.id), status: s.status, credit: round1(s.credit * 100) };
  });
  const verifiedAcs = acs.filter((a) => a.status === 'VERIFIED').length;
  const storyCompletion = round1(mean(acs.map((a) => a.credit)) || 0);

  // ---- regression & build -------------------------------------------------
  const expectedBreaking = new Set((matrix.expected_breaking_tests || []).map((b) => b.test_ref));
  const existing = execution.existing || { comparable: false, rows: [] };
  const regressions = [];
  const stale = [];
  const removed = [];
  for (const row of existing.rows || []) {
    if (row.outcome === 'regression') (expectedBreaking.has(row.test) ? stale : regressions).push(row);
    if (row.outcome === 'removed') removed.push(row);
  }
  const buildBroken = !execution.build.compiled || !execution.build.testsCompiled || !existing.comparable;
  let regressionScore;
  if (buildBroken) regressionScore = scoring.regression_build.score_when_build_broken;
  else {
    const rb = scoring.regression_build;
    regressionScore = Math.max(0, 100 - regressions.length * rb.per_unexpected_regression - stale.length * rb.per_stale_test - removed.length * rb.per_removed_test);
  }
  const buildGate = !buildBroken && regressions.length === 0 && stale.length === 0 && removed.length === 0 ? 'Passed' : 'Failed';

  // ---- security -----------------------------------------------------------
  const secCases = cases.filter((c) => c.category === 'security');
  const penalty = scoring.security.static_penalty;
  const staticScore = Math.max(0, 100 - scan.new.reduce((s, f) => s + (penalty[f.severity] || 0), 0));
  const secTests = categoryCaseScore(secCases);
  const securityScore = secTests === null
    ? staticScore
    : secTests * scoring.security.mix.tests + staticScore * scoring.security.mix.static;

  // ---- performance --------------------------------------------------------
  const perfCases = cases.filter((c) => c.category === 'performance');
  const tol = scoring.performance.regression_tolerance_percent / 100;
  const oldMetrics = new Map(execution.metrics.old.filter((m) => Number.isFinite(m.value)).map((m) => [m.name, m]));
  const metricRows = execution.metrics.new.filter((m) => Number.isFinite(m.value)).map((m) => {
    const before = oldMetrics.get(m.name);
    let verdict = 'new only';
    let changePct = null;
    if (before) {
      changePct = before.value === 0 ? (m.value === 0 ? 0 : 100) : round1(((m.value - before.value) / Math.abs(before.value)) * 100);
      const worse = m.lowerIsBetter ? m.value > before.value * (1 + tol) : m.value < before.value * (1 - tol);
      const better = m.lowerIsBetter ? m.value < before.value * (1 - tol) : m.value > before.value * (1 + tol);
      // A metric with an explicit budget that the new code still meets is an accepted cost, not a regression.
      const withinBudget = m.budget !== null && m.budget !== undefined && (m.lowerIsBetter ? m.value <= m.budget : m.value >= m.budget);
      verdict = worse ? (withinBudget ? 'within budget' : 'regressed') : (better ? 'improved' : 'unchanged');
    }
    return { name: m.name, unit: m.unit, lowerIsBetter: m.lowerIsBetter, budget: m.budget === undefined ? null : m.budget, old: before ? before.value : null, new: m.value, changePct, verdict };
  });
  const perfTests = categoryCaseScore(perfCases);
  const compared = metricRows.filter((r) => r.old !== null);
  const metricScore = compared.length ? Math.max(0, 100 - compared.filter((r) => r.verdict === 'regressed').length * scoring.performance.per_metric_regression) : null;
  let performanceScore = null;
  if (perfTests !== null && metricScore !== null) performanceScore = perfTests * scoring.performance.mix.tests + metricScore * scoring.performance.mix.metrics;
  else performanceScore = perfTests !== null ? perfTests : metricScore;

  // ---- reliability --------------------------------------------------------
  const relCases = cases.filter((c) => c.category === 'reliability');
  const reliabilityScore = categoryCaseScore(relCases);

  // ---- changed-code coverage ---------------------------------------------
  const cov = execution.coverage || { percent: null };
  const coverageScore = cov.percent === null ? null : Math.min(100, (cov.percent / scoring.changed_code_coverage.target_percent) * 100);

  // ---- categories & overall ----------------------------------------------
  const naItems = new Set((matrix.not_applicable || []).map((n) => String(n.item).toLowerCase()));
  const raw = {
    story_acceptance: { score: storyCompletion, detail: `${verifiedAcs} of ${acs.length} acceptance criteria verified` },
    regression_build: { score: regressionScore, detail: buildBroken ? `build not testable (${execution.build.stage})` : `${regressions.length} unexpected regression(s), ${stale.length} stale test(s), ${removed.length} removed test(s)` },
    security: { score: securityScore, detail: `${secCases.length} test case(s); static scan ${scan.new.length} finding(s) in the change` },
    performance: { score: performanceScore, detail: `${perfCases.length} test case(s); ${compared.length} metric(s) compared old vs new`, na: performanceScore === null ? (naItems.has('performance') ? 'declared not applicable' : 'no performance evidence') : null },
    reliability: { score: reliabilityScore, detail: `${relCases.length} test case(s)`, na: reliabilityScore === null ? (naItems.has('reliability') ? 'declared not applicable' : 'no reliability evidence') : null },
    changed_code_coverage: { score: coverageScore, detail: cov.percent === null ? `coverage ${cov.status || 'unavailable'}` : `${cov.covered}/${cov.executable} changed executable line(s) covered (${cov.percent}%), target ${scoring.changed_code_coverage.target_percent}%`, na: coverageScore === null ? (cov.status || 'unavailable') : null },
  };
  const categories = Object.entries(scoring.weights).map(([key, weight]) => {
    const r = raw[key];
    const applicable = r.score !== null && r.score !== undefined;
    const score = applicable ? round1(r.score) : null;
    const band = bandFor(score, scoring);
    return { key, ...CATEGORY_META[key], weight, applicable, score, points: null, detail: r.detail, not_applicable_reason: applicable ? null : r.na, band: band.label, emoji: band.emoji, color: band.color };
  });
  const totalWeight = categories.filter((c) => c.applicable).reduce((s, c) => s + c.weight, 0);
  categories.forEach((c) => { c.points = c.applicable ? round1((c.weight * c.score) / totalWeight) : 0; c.effective_weight = c.applicable ? round1((c.weight / totalWeight) * 100) : 0; });
  const overall = round1(categories.reduce((s, c) => s + c.points, 0));

  // ---- decision -----------------------------------------------------------
  const rules = scoring.hard_rules;
  const reasons = [];
  if (overall < scoring.rework_threshold) reasons.push({ rule: 'threshold', text: `Overall score ${overall}% is below the ${scoring.rework_threshold}% threshold.` });
  const failedAcs = acs.filter((a) => a.status === 'FAILED');
  if (rules.any_acceptance_criterion_failed && failedAcs.length) reasons.push({ rule: 'any_acceptance_criterion_failed', text: `${failedAcs.length} acceptance criterion/criteria failed: ${failedAcs.map((a) => a.id).join(', ')}.` });
  if (rules.build_broken && buildGate === 'Failed') reasons.push({ rule: 'build_broken', text: buildBroken ? `The patched project could not be built and tested (${execution.build.stage}).` : `Existing tests newly fail on the new code (${regressions.length} unexpected regression(s), ${stale.length} stale test(s), ${removed.length} removed).` });
  const seriousFindings = scan.new.filter((f) => ['critical', 'high'].includes(f.severity));
  if (rules.new_critical_or_high_security_finding && seriousFindings.length) reasons.push({ rule: 'new_critical_or_high_security_finding', text: `${seriousFindings.length} critical/high static security finding(s) in the change.` });
  const criticalFailed = cases.filter((c) => c.severity === 'critical' && c.result === 'FAILED');
  if (rules.critical_test_case_failed && criticalFailed.length) reasons.push({ rule: 'critical_test_case_failed', text: `Critical test case(s) failed: ${criticalFailed.map((c) => c.id).join(', ')}.` });
  if (rules.failed_test_case_min_severity) {
    const limit = SEVERITY_ORDER.indexOf(rules.failed_test_case_min_severity);
    const severeFailed = cases.filter((c) => c.result === 'FAILED' && SEVERITY_ORDER.indexOf(c.severity) <= limit && !criticalFailed.includes(c));
    if (severeFailed.length) reasons.push({ rule: 'failed_test_case_min_severity', text: `Story test case(s) failed on the new code: ${severeFailed.map((c) => `${c.id} (${c.severity})`).join(', ')} — issues in the developed code go back to the developer.` });
  }
  const nextStep = reasons.length ? 'REWORK_RECOMMENDED' : 'PROCEED_TO_AUDIT';

  // ---- edge-case gap outcomes --------------------------------------------
  const gaps = scope.edge_case_gaps.map((g) => {
    const gc = cases.filter((c) => c.gap_refs.includes(g.id));
    let outcome = 'NOT TESTED';
    if (gc.some((c) => c.result === 'FAILED')) outcome = 'CONFIRMED';
    else if (gc.length && gc.every((c) => c.result === 'VERIFIED' || c.result === 'WEAK')) outcome = 'NOT REPRODUCED';
    else if (gc.length) outcome = 'UNRESOLVED';
    const na = (matrix.not_applicable || []).find((n) => String(n.item).toLowerCase() === g.id.toLowerCase());
    return { ...g, cases: gc.map((c) => c.id), outcome, not_applicable_reason: na ? na.reason : null };
  });

  const resultCounts = {};
  cases.forEach((c) => { resultCounts[c.result] = (resultCounts[c.result] || 0) + 1; });
  const overallBand = bandFor(overall, scoring);
  const storyBand = bandFor(storyCompletion, scoring);

  // ---- the developer's fix list (only issues in the developed code — never "write new tests") ----
  const issueList = [];
  if (buildBroken) issueList.push({ area: 'build', severity: 'critical', source: '05 build (new code)', title: `The change cannot be built and tested (stage \`${execution.build.stage}\`)`, evidence: ctx.tail((execution.runs.green && execution.runs.green.output) || '', 600), refs: [] });
  const expectedMap = new Map((matrix.expected_breaking_tests || []).map((b) => [b.test_ref, b.evidence]));
  issueList.push(...regressionIssues((existing.rows || []).filter((r) => ['regression', 'removed'].includes(r.outcome)), expectedMap));
  for (const c of cases.filter((x) => x.result === 'FAILED')) {
    issueList.push({
      area: c.covers.length ? 'acceptance' : c.category,
      severity: c.severity,
      source: `05 ${c.category} test (executed on the new code)`,
      title: `${c.id} ${c.title}${c.covers.length ? ` (${c.covers.join(', ')})` : ''}${c.gap_refs.length ? ` — confirms ${c.gap_refs.join(', ')}` : ''}`,
      evidence: c.new.message || c.new.status,
      refs: [c.id, ...c.covers, ...c.gap_refs, c.test_ref],
      test_ref: c.test_ref,
    });
  }
  scan.new.filter((f) => ['critical', 'high', 'medium'].includes(f.severity)).forEach((f) => issueList.push({
    area: 'security', severity: f.severity, source: '05 static security scan', title: `${f.title} — ${f.file}${f.line ? `:${f.line}` : ''}`, evidence: f.message, refs: [f.rule], suggestion: f.fix,
  }));
  metricRows.filter((m) => m.verdict === 'regressed').forEach((m) => issueList.push({
    area: 'performance', severity: 'medium', source: '05 performance metrics (old vs new code)', title: `${m.name} regressed: ${m.old} → ${m.new} ${m.unit}`, evidence: `${m.changePct > 0 ? '+' : ''}${m.changePct}% and over its budget`, refs: [m.name],
  }));
  const issues = nextStep === 'REWORK_RECOMMENDED' || issueList.length ? numberIssues(issueList) : [];

  const record = {
    generatedAt: new Date().toISOString(),
    mode: 'full',
    issues,
    matrix_fingerprint: ctx.matrixFingerprint(matrix),
    test_changes_allowed: check.test_changes_allowed || null,
    story_id: id,
    title: scope.title,
    priority: scope.priority,
    fingerprint,
    tests_fingerprint: execution.tests_fingerprint,
    story_completion: { percent: storyCompletion, verified: verifiedAcs, total: acs.length, complete: verifiedAcs === acs.length, band: storyBand.label, emoji: storyBand.emoji, color: storyBand.color },
    overall: { percent: overall, threshold: scoring.rework_threshold, band: overallBand.label, emoji: overallBand.emoji, color: overallBand.color },
    next_step: nextStep,
    test_gate: nextStep === 'PROCEED_TO_AUDIT' ? 'Passed' : 'Failed',
    build_gate: buildGate,
    reasons,
    acceptance_criteria: acs,
    categories,
    cases,
    case_result_counts: resultCounts,
    regression: {
      comparable: existing.comparable,
      counts: existing.counts || {},
      unexpected: regressions,
      stale: stale.map((r) => ({ ...r, evidence: (matrix.expected_breaking_tests || []).find((b) => b.test_ref === r.test).evidence })),
      removed,
      preexisting: (existing.rows || []).filter((r) => r.outcome === 'pre-existing-failure'),
      fixed: (existing.rows || []).filter((r) => r.outcome === 'fixed'),
      total_existing: (existing.rows || []).length,
    },
    build: execution.build,
    dependencies: execution.dependencies,
    security: { static_score: round1(staticScore), test_score: secTests === null ? null : round1(secTests), findings: scan.new, preexisting: scan.preexisting },
    performance: { test_score: perfTests === null ? null : round1(perfTests), metric_score: metricScore, metrics: metricRows, tolerance_percent: scoring.performance.regression_tolerance_percent },
    coverage: cov,
    gaps,
    not_applicable: matrix.not_applicable || [],
    expected_breaking_tests: matrix.expected_breaking_tests || [],
    strategy: matrix.strategy,
    environment: execution.environment,
    runs: {
      baseline: summarizeRun(execution.runs.baseline),
      red: { mode: execution.runs.red.mode, runs: (execution.runs.red.runs || []).length, compile_errors: Object.keys(execution.runs.red.compileErrors || {}) },
      green: summarizeRun(execution.runs.green),
      durationMs: execution.durationMs,
    },
    max_rework_rounds: scoring.max_rework_rounds,
  };
  ctx.writeJson(ctx.workFile(id, 'coverage'), record);
  return record;
}

function summarizeRun(run) {
  if (!run) return null;
  return { command: run.command || null, exitCode: run.exitCode === undefined ? null : run.exitCode, durationMs: run.durationMs || null, stage: run.stage || null, tests: run.testsRecorded || Object.keys(run.results || {}).length };
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  const scoring = ctx.loadScoring();
  if (args.flags.has('triage')) {
    const triageTargets = ctx.resolveTargets(args).filter((c) => !args.all || fs.existsSync(ctx.workFile(c.id, 'triage')));
    let failedTriage = 0;
    for (const change of triageTargets) {
      try {
        const r = computeTriage(change, scoring);
        if (r.decision === 'WRITE_TESTS') {
          console.log(`\n${r.id} — TRIAGE CLEAN: no blocking issue in the developed code. Next: write the story tests (05c–05f), test-matrix.json, then validate-matrix.js.`);
        } else {
          console.log(`\n${r.id} — TRIAGE: ISSUES FOUND -> no story tests will be written; the story goes back to 03_developer.`);
          r.reasons.forEach((x) => console.log(`  REASON: ${x.text}`));
          r.record.issues.forEach((i) => console.log(`  ${i.id} [${i.severity}] ${i.title}`));
          console.log('  Next: write narrative.json (suggestions for the developer), then render-report.js --story <ID>.');
        }
      } catch (err) {
        failedTriage += 1;
        console.error(`${change.id} — FAILED: ${err.message}`);
      }
    }
    if (failedTriage) process.exitCode = 1;
    return;
  }
  const targets = ctx.resolveTargets(args).filter((c) => !args.all || fs.existsSync(ctx.workFile(c.id, 'execution')));
  if (!targets.length) { console.log('No executed stories to score.'); return; }
  let failed = 0;
  for (const change of targets) {
    try {
      const r = computeOne(change, scoring);
      if (r.refused) { console.log(`${r.id} — REFUSED: ${r.reason}`); failed += 1; continue; }
      console.log(`\n${r.story_id} — JIRA story completion ${r.story_completion.percent}% (${r.story_completion.verified}/${r.story_completion.total} ACs)  overall ${r.overall.percent}% (threshold ${r.overall.threshold}%)  -> ${r.next_step}`);
      r.categories.forEach((c) => console.log(`  ${c.label.padEnd(30)} ${c.applicable ? `${String(c.score).padStart(5)}%  x${c.weight}` : `  n/a  (${c.not_applicable_reason})`}`));
      r.reasons.forEach((x) => console.log(`  REASON: ${x.text}`));
      if (r.next_step === 'REWORK_RECOMMENDED') r.issues.forEach((i) => console.log(`  ${i.id} [${i.severity}] ${i.title}`));
    } catch (err) {
      failed += 1;
      console.error(`${change.id} — FAILED: ${err.message}`);
    }
  }
  console.log('\nNext: write narrative.json (see templates/narrative.schema.json), then node scripts/render-report.js --story <ID>');
  if (failed) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Scoring failed:', err.message); process.exit(1); }
