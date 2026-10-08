#!/usr/bin/env node
/**
 * Test Scope Planner — Scope Collector (facts only)
 *
 * Collects everything the agent needs to design story tests, mechanically:
 *   - the story's acceptance criteria, numbered AC1..ACn, and its Out of Scope list
 *   - the plan (approach, affected files, per-criterion change, risks, test hints)
 *   - the change: changed files by kind, touched REST endpoints and their request parameters,
 *     exception handlers added, repository/entity/security/config/build changes
 *   - the 04 edge-case review gaps, numbered G1..Gn (and uncertain vectors U1..Un)
 *   - existing tests that reference the changed code, and the local toolchain
 * Writes .github/.pipeline-context/test-exec/<id>/scope.json and scope.facts.md. It decides nothing:
 * the agent designs the test matrix from these facts.
 *
 * Usage:
 *   node scripts/collect-scope.js --story JIRA-001
 *   node scripts/collect-scope.js --all
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ctx = require('./lib/test-context');

function usage() {
  console.log(`Test Scope Planner — Scope Collector

  node scripts/collect-scope.js --story <ID>
  node scripts/collect-scope.js --all`);
}

// ---------------------------------------------------------------------------
// Java source heuristics (regex-based, intentionally simple; the agent reads the real code too)
// ---------------------------------------------------------------------------

function joinPath(prefix, sub) {
  const joined = `/${[prefix, sub].filter(Boolean).join('/')}`.replace(/\/+/g, '/');
  return joined.length > 1 ? joined.replace(/\/$/, '') : joined;
}

function parseEndpoints(text) {
  const lines = ctx.normalizeEol(text).split('\n');
  const classIdx = lines.findIndex((l) => /\b(class|interface)\s+\w+/.test(l));
  if (classIdx === -1) return [];
  let prefix = '';
  for (let i = 0; i < classIdx; i += 1) {
    const m = /@RequestMapping\(\s*(?:(?:value|path)\s*=\s*)?\{?\s*"([^"]*)"/.exec(lines[i]);
    if (m) prefix = m[1];
  }
  const mapping = /@(Get|Post|Put|Delete|Patch|Request)Mapping\b(?:\(\s*(?:(?:value|path)\s*=\s*)?\{?\s*"([^"]*)")?/;
  const endpoints = [];
  for (let i = classIdx + 1; i < lines.length; i += 1) {
    const m = mapping.exec(lines[i]);
    if (!m) continue;
    let method = null;
    for (let j = i + 1; j < Math.min(lines.length, i + 10); j += 1) {
      if (lines[j].trim().startsWith('@')) continue;
      const mm = /\s(\w+)\s*\(/.exec(lines[j]);
      if (mm) { method = mm[1]; break; }
    }
    endpoints.push({
      verb: m[1] === 'Request' ? 'ANY' : m[1].toUpperCase(),
      path: joinPath(prefix, m[2] || ''),
      method,
      startLine: i + 1,
    });
  }
  endpoints.forEach((e, k) => { e.endLine = k + 1 < endpoints.length ? endpoints[k + 1].startLine - 1 : lines.length; });
  for (const e of endpoints) {
    const body = lines.slice(e.startLine - 1, e.endLine).join('\n');
    e.params = parseParams(body);
    const ret = /ResponseEntity<(.+?)>\s+\w+\s*\(/.exec(body);
    e.returns = ret ? ret[1] : null;
  }
  return endpoints;
}

function parseParams(body) {
  const params = [];
  const re = /@(RequestParam|PathVariable|RequestBody|RequestHeader)(?:\(([^)]*)\))?\s+(?:@\w+(?:\([^)]*\))?\s+)*(?:final\s+)?([\w<>.?, ]+?)\s+(\w+)\s*[,)]/g;
  let m;
  while ((m = re.exec(body))) {
    const attrs = m[2] || '';
    const def = /defaultValue\s*=\s*"([^"]*)"/.exec(attrs);
    const named = /(?:name|value)\s*=\s*"([^"]*)"/.exec(attrs) || /^\s*"([^"]*)"\s*$/.exec(attrs);
    params.push({
      source: m[1],
      name: named ? named[1] : m[4],
      type: m[3].trim(),
      required: /required\s*=\s*false/.test(attrs) || Boolean(def) ? false : m[1] !== 'RequestHeader',
      defaultValue: def ? def[1] : null,
    });
  }
  return params;
}

function classifyFile(relPath, text) {
  const kinds = [];
  const t = text || '';
  if (relPath.startsWith('src/test/')) kinds.push('test');
  if (/\/controller\//i.test(relPath) || /@(Rest)?Controller\b/.test(t)) kinds.push('controller');
  if (/\/service\//i.test(relPath) || /@Service\b/.test(t)) kinds.push('service');
  if (/\/repository\//i.test(relPath) || /extends\s+\w*Repository</.test(t)) kinds.push('repository');
  if (/\/entity\//i.test(relPath) || /@Entity\b/.test(t)) kinds.push('entity');
  if (/\/dto\//i.test(relPath)) kinds.push('dto');
  if (/\/exception\//i.test(relPath) || /@(Rest)?ControllerAdvice\b/.test(t)) kinds.push('exception');
  if (/security/i.test(relPath) || /SecurityFilterChain|@EnableWebSecurity/.test(t)) kinds.push('security');
  if (/\/config\//i.test(relPath) || /@Configuration\b/.test(t)) kinds.push('config');
  if (/^src\/main\/resources\//.test(relPath)) kinds.push('resources');
  if (/(^|\/)pom\.xml$/.test(relPath)) kinds.push('build');
  if (!kinds.length) kinds.push('other');
  return [...new Set(kinds)];
}

// ---------------------------------------------------------------------------
// Toolchain probe — reported as fact; whether Testcontainers actually works shows up in test results.
// ---------------------------------------------------------------------------

function firstLine(text) {
  return (text || '').split(/\r?\n/).find((l) => l.trim()) || '';
}

function probeEnvironment() {
  const java = ctx.run('java', ['-version']);
  const mvn = ctx.runMaven(['-v']);
  const docker = ctx.run('docker', ['version', '--format', '{{.Server.Version}}']);
  return {
    node: process.version,
    java: java.status === 0 ? firstLine(java.stderr || java.stdout) : 'unavailable',
    maven: mvn.status === 0 ? firstLine(mvn.stdout) : 'unavailable',
    docker: docker.status === 0 ? `server ${docker.stdout.trim()}` : 'unavailable',
    dockerAvailable: docker.status === 0,
    platform: `${process.platform} ${process.arch}`,
  };
}

// ---------------------------------------------------------------------------
// Collection
// ---------------------------------------------------------------------------

function materialize(change, relPaths) {
  const dir = ctx.createWorktree(change.id, 'scope');
  try {
    const applied = ctx.applyPatch(dir, change.diffFile);
    if (!applied.ok) return { applied: false, error: applied.output, files: {} };
    const files = {};
    for (const p of relPaths) {
      const abs = path.join(dir, p);
      files[p] = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
    }
    return { applied: true, files };
  } finally {
    ctx.removeWorktree(dir);
  }
}

function recommendationsFor(scope) {
  const recs = [];
  const f = scope.change.flags;
  const changedEndpoints = scope.change.endpoints.filter((e) => e.changed);
  const add = (category, suggestion, reason) => recs.push({ category, suggestion, reason });

  add('functional', 'At least one executed test per acceptance criterion (positive + negative/boundary where the criterion has rules).', 'The story is only complete when every criterion is proven by a test that ran.');
  if (changedEndpoints.length) {
    add('functional', 'Test the changed endpoints over HTTP with @SpringBootTest + @AutoConfigureMockMvc on the H2 "test" profile.', `${changedEndpoints.length} endpoint(s) changed: ${changedEndpoints.map((e) => `${e.verb} ${e.path}`).join(', ')}`);
    add('security', 'Unauthenticated and wrong-password calls to each changed endpoint return 401.', 'Every changed endpoint sits behind /api/** authentication.');
    const stringParams = changedEndpoints.flatMap((e) => e.params.filter((p) => /String/.test(p.type)).map((p) => `${p.name}`));
    if (stringParams.length) add('security', `Injection probes (SQL meta-characters, very long values) on new text parameters: ${[...new Set(stringParams)].join(', ')}.`, 'User input reaching queries or ORDER BY must be rejected or bound, never interpreted.');
    const numberParams = changedEndpoints.flatMap((e) => e.params.filter((p) => /int|Integer|long|Long/.test(p.type)).map((p) => p.name));
    if (numberParams.length) add('reliability', `Boundary values for numeric parameters: ${[...new Set(numberParams)].join(', ')} (negative, zero, very large, non-numeric).`, 'Numeric inputs need boundary and type-mismatch behaviour checked.');
    add('security', 'Error responses do not leak stack traces, SQL, or class names.', 'Changed endpoints can now produce new error paths.');
  }
  if (scope.change.exceptionHandlersAdded.length) add('reliability', 'Assert the error-response shape (ErrorResponse: status, error, message, path) for each new exception handler.', `New handler(s): ${scope.change.exceptionHandlersAdded.join(', ')}`);
  if (f.repository || f.entity || scope.labels.some((l) => /perf/i.test(l))) {
    add('performance', 'Count SQL statements per request (Hibernate statistics) and assert paging/limits happen in the database (captured SQL).', 'Repository or query code changed, or the story is labelled performance.');
    add('performance', 'Seed a larger data set and record response time and payload size on old and new code.', 'Shows whether the change made the hot path faster or slower.');
  }
  if (f.repository || f.entity) add('reliability', 'Repository behaviour against real Postgres via Testcontainers (requires: docker) when SQL is database-specific.', 'H2 is not Postgres; native queries and constraints can behave differently.');
  if (f.service && scope.change.files.some((x) => x.added.some((l) => /\.save\(|\.delete/.test(l.text)))) {
    add('reliability', 'Data integrity (rejected writes leave no row behind) and concurrency (parallel duplicate writes) checks.', 'The change touches write paths.');
  }
  const existingChanged = changedEndpoints.filter((e) => !e.isNew);
  if (existingChanged.length) add('reliability', 'API compatibility: assert the response shape of every endpoint the story says must stay unchanged.', 'Existing endpoints were modified; untouched siblings must keep their contract.');
  if (scope.related_tests.length) add('regression', `Check whether these existing tests are expected to break because of an intended change (declare them with evidence): ${scope.related_tests.map((t) => t.className).join(', ')}.`, 'They reference the changed code.');
  if (scope.edge_case_gaps.length) add('reliability', `Turn every 04 edge-case gap into an executed test: ${scope.edge_case_gaps.map((g) => g.id).join(', ')}.`, 'A suspected gap becomes a confirmed bug or a disproved one.');
  return recs;
}

function collectOne(change) {
  if (!change.eligible) {
    return { id: change.id, refused: true, reason: `Development report Status is "${change.status}" — no diff to test.` };
  }
  if (!change.diffFile) throw new Error(`${change.id}: no dev_${change.id}.diff found.`);

  const story = ctx.readStory(change.id);
  if (!story) throw new Error(`${change.id}: story not found in the register (${ctx.rel(ctx.STORIES_DIR)}).`);
  const plan = ctx.readPlan(change.id);
  const diffText = fs.readFileSync(change.diffFile, 'utf8');
  const diffFiles = ctx.parseUnifiedDiff(diffText);

  const patched = materialize(change, diffFiles.filter((f) => f.status !== 'deleted').map((f) => f.path));

  const files = diffFiles.map((f) => {
    const text = patched.files[f.path] || ctx.headFileText(f.path) || '';
    return {
      path: f.path,
      status: f.status,
      kinds: classifyFile(f.path, text),
      added: f.added,
      removed: f.removed,
      addedCount: f.added.length,
      removedCount: f.removed.length,
    };
  });

  const endpoints = [];
  for (const f of files.filter((x) => x.kinds.includes('controller') && !x.kinds.includes('test'))) {
    const newText = patched.files[f.path];
    if (!newText) continue;
    const oldText = ctx.headFileText(f.path);
    const oldKeys = new Set(oldText ? parseEndpoints(oldText).map((e) => `${e.verb} ${e.path}`) : []);
    const addedLines = new Set(f.added.map((a) => a.line));
    for (const e of parseEndpoints(newText)) {
      let changed = false;
      for (let n = e.startLine; n <= e.endLine; n += 1) if (addedLines.has(n)) { changed = true; break; }
      endpoints.push({ ...e, file: f.path, changed, isNew: !oldKeys.has(`${e.verb} ${e.path}`) });
    }
  }

  const exceptionHandlersAdded = [];
  for (const f of files) {
    for (const a of f.added) {
      const m = /@ExceptionHandler\(\s*\{?\s*([\w.]+)\.class/.exec(a.text);
      if (m) exceptionHandlersAdded.push(m[1]);
    }
  }

  const flags = {};
  for (const k of ['controller', 'service', 'repository', 'entity', 'dto', 'exception', 'security', 'config', 'resources', 'build', 'test']) {
    flags[k] = files.some((f) => f.kinds.includes(k));
  }

  const changedMainClasses = files
    .filter((f) => f.path.startsWith('src/main/java/') && f.path.endsWith('.java'))
    .map((f) => path.basename(f.path, '.java'));
  const changedPaths = endpoints.filter((e) => e.changed).map((e) => e.path.replace(/\{[^}]+\}.*$/, ''));
  const existingTests = ctx.listExistingTestClasses().map((t) => {
    const references = changedMainClasses.filter((c) => new RegExp(`\\b${c}\\b`).test(t.text));
    const endpointRefs = changedPaths.filter((p) => p && t.text.includes(`"${p}`));
    return { fqcn: t.fqcn, className: t.className, file: t.relPath, methods: t.methods, references, endpointRefs, related: references.length > 0 || endpointRefs.length > 0 };
  });

  const edge = ctx.readEdgecaseVerdict(change.id);
  const gaps = ((edge && edge.gaps_found) || []).map((g, i) => ({ id: `G${i + 1}`, description: g.description, severity: g.severity || 'Unknown' }));
  const uncertain = ((edge && edge.attempted_vectors) || [])
    .filter((v) => v.result === 'uncertain')
    .map((v, i) => ({ id: `U${i + 1}`, vector: v.vector, description: v.description }));

  const scope = {
    generatedAt: new Date().toISOString(),
    story_id: story.id,
    title: story.title,
    type: story.type,
    priority: story.priority,
    labels: story.labels,
    story_file: story.relativeFile,
    dev: {
      status: change.status,
      report: ctx.rel(change.devReportFile),
      diff: ctx.rel(change.diffFile),
      fingerprint: ctx.fingerprintText(diffText),
      materialized: patched.applied,
      materializeError: patched.applied ? null : patched.error,
    },
    acceptance_criteria: story.acceptanceCriteria.map((text, i) => ({ id: `AC${i + 1}`, text })),
    out_of_scope: story.outOfScope,
    plan: {
      file: plan.file,
      status: plan.status,
      approach: plan.json ? plan.json.approach : null,
      affectedFiles: plan.json ? plan.json.affectedFiles : [],
      acceptanceCriteriaPlan: plan.json ? plan.json.acceptanceCriteriaPlan : [],
      risks: plan.json ? plan.json.risks : [],
      testHints: plan.json ? plan.json.testHints : [],
    },
    change: {
      files: files.map(({ added, removed, ...rest }) => ({ ...rest, addedLines: added.map((a) => a.line) })),
      endpoints,
      exceptionHandlersAdded: [...new Set(exceptionHandlersAdded)],
      flags,
    },
    edge_case_gaps: gaps,
    uncertain_vectors: uncertain,
    edge_case_report: edge ? ctx.rel(path.join(ctx.VERIFY_DIR, `edgecase_${change.id}.md`)) : null,
    existing_tests: existingTests,
    related_tests: existingTests.filter((t) => t.related).map(({ fqcn, className, file, methods, references, endpointRefs }) => ({ fqcn, className, file, methods, references, endpointRefs })),
    environment: probeEnvironment(),
  };
  // Keep the added lines available to the recommendation pass without bloating scope.json.
  scope.change.files.forEach((f, i) => { Object.defineProperty(f, 'added', { value: files[i].added, enumerable: false }); });
  scope.recommendations = recommendationsFor(scope);
  scope.matrix_requirements = {
    ac_ids: scope.acceptance_criteria.map((a) => a.id),
    gap_ids: gaps.map((g) => g.id),
    categories_required: ['functional', 'security', 'performance', 'reliability'],
    rule: 'Every AC needs >= 1 test case; every gap needs a test case or a not_applicable entry; security, performance and reliability each need >= 1 test case or a not_applicable entry with a reason.',
  };

  ctx.writeJson(ctx.workFile(change.id, 'scope'), scope);
  ctx.writeText(ctx.workFile(change.id, 'scopeFacts'), renderFacts(scope));
  return { id: change.id, acs: scope.acceptance_criteria.length, endpoints: endpoints.filter((e) => e.changed).length, gaps: gaps.length, facts: ctx.rel(ctx.workFile(change.id, 'scopeFacts')) };
}

// ---------------------------------------------------------------------------
// Briefing for the agent (and any curious human)
// ---------------------------------------------------------------------------

function cell(text) {
  return String(text === null || text === undefined ? '' : text).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function renderFacts(s) {
  const out = [];
  const testsDir = ctx.rel(ctx.testsDirFor(s.story_id));
  out.push(`# Test Scope — ${s.story_id}`, '', `## ${s.title}`, '');
  out.push(`_Facts collected by scripts/collect-scope.js on ${s.generatedAt}. Design the test matrix from these facts — nothing here is a judgement._`, '');
  out.push('| | |', '|---|---|');
  out.push(`| **Priority** | ${cell(s.priority)} |`);
  out.push(`| **Labels** | ${cell(s.labels.join(', '))} |`);
  out.push(`| **Development status** | ${cell(s.dev.status)} |`);
  out.push(`| **Diff** | \`${s.dev.diff}\` (fingerprint \`${s.dev.fingerprint}\`) |`);
  out.push(`| **Plan** | ${cell(s.plan.file)} (Status ${cell(s.plan.status)}) |`, '');

  out.push('## 1. Acceptance criteria — every one needs at least one executed test', '');
  out.push('| ID | Criterion (verbatim from the story) | Planned change |', '|---|---|---|');
  s.acceptance_criteria.forEach((ac, i) => {
    const planned = (s.plan.acceptanceCriteriaPlan || [])[i];
    out.push(`| **${ac.id}** | ${cell(ac.text)} | ${cell(planned ? planned.change : '—')} |`);
  });
  out.push('');
  out.push('## 2. Out of scope — do not test these as requirements', '');
  if (s.out_of_scope.length) s.out_of_scope.forEach((o) => out.push(`- ${o}`));
  else out.push('_None listed._');
  out.push('');

  out.push('## 3. What changed', '');
  out.push('| File | Status | Kinds | +/- |', '|---|---|---|---|');
  s.change.files.forEach((f) => out.push(`| \`${f.path}\` | ${f.status} | ${f.kinds.join(', ')} | +${f.addedCount} / -${f.removedCount} |`));
  out.push('');
  const eps = s.change.endpoints;
  if (eps.length) {
    out.push('### Endpoints in changed controllers', '');
    out.push('| Endpoint | Handler | Changed | New | Parameters | Returns |', '|---|---|---|---|---|---|');
    eps.forEach((e) => out.push(`| \`${e.verb} ${e.path}\` | ${cell(e.method)} | ${e.changed ? '**yes**' : 'no'} | ${e.isNew ? 'yes' : 'no'} | ${cell(e.params.map((p) => `${p.name}:${p.type}${p.defaultValue !== null ? `=${p.defaultValue}` : ''}${p.required ? '' : '?'}`).join(', ') || '—')} | ${cell(e.returns || '—')} |`));
    out.push('');
  }
  if (s.change.exceptionHandlersAdded.length) out.push(`**Exception handlers added:** ${s.change.exceptionHandlersAdded.map((x) => `\`${x}\``).join(', ')}`, '');
  out.push(`**Change flags:** ${Object.entries(s.change.flags).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}`, '');

  out.push('## 4. Edge-case gaps from 04 — each needs a test case or a not_applicable reason', '');
  if (s.edge_case_gaps.length) {
    out.push('| ID | Severity | Gap |', '|---|---|---|');
    s.edge_case_gaps.forEach((g) => out.push(`| **${g.id}** | ${g.severity} | ${cell(g.description)} |`));
  } else out.push('_No gaps reported (or 04 has not run)._');
  out.push('');
  if (s.uncertain_vectors.length) {
    out.push('Uncertain vectors (optional to test):', '');
    s.uncertain_vectors.forEach((u) => out.push(`- **${u.id}** \`${u.vector}\` — ${u.description}`));
    out.push('');
  }

  out.push('## 5. Plan risks and test hints', '');
  (s.plan.risks || []).forEach((r, i) => out.push(`- **Risk ${i + 1}:** ${r}`));
  (s.plan.testHints || []).forEach((h) => out.push(`- _Hint:_ ${h}`));
  out.push('');

  out.push('## 6. Existing tests that reference the changed code', '');
  if (s.related_tests.length) {
    out.push('| Class | Methods | References |', '|---|---|---|');
    s.related_tests.forEach((t) => out.push(`| \`${t.fqcn}\` | ${t.methods.length} | ${cell([...t.references, ...t.endpointRefs].join(', '))} |`));
    out.push('', 'If the story intentionally changes behaviour one of these tests asserts, declare it in `expected_breaking_tests` with evidence from the story or plan. It is still reported — as a stale test the developer must update.');
  } else out.push('_None._');
  out.push('');

  out.push('## 7. Recommended checks (hints, not requirements)', '');
  out.push('| Category | Suggestion | Why |', '|---|---|---|');
  s.recommendations.forEach((r) => out.push(`| ${r.category} | ${cell(r.suggestion)} | ${cell(r.reason)} |`));
  out.push('');

  out.push('## 8. Environment', '');
  out.push('| Tool | Version |', '|---|---|');
  for (const k of ['node', 'java', 'maven', 'docker', 'platform']) out.push(`| ${k} | ${cell(s.environment[k])} |`);
  out.push('');
  out.push('`docker` here only means the Docker CLI answered. Mark Testcontainers cases with `"requires": ["docker"]` and `@Testcontainers(disabledWithoutDocker = true)` so an unusable Docker shows as SKIPPED, not as a failure.', '');

  out.push('## What to write next', '');
  out.push(`1. Write the test sources under \`${testsDir}/\`, mirroring repository paths (for example \`${testsDir}/src/test/java/com/example/.../storytest/${s.story_id.toLowerCase().replace(/[^a-z0-9]/g, '')}/...Test.java\`). Follow the reference.md of 05c (functional), 05d (security), 05e (performance) and 05f (reliability).`);
  out.push(`2. Write \`${ctx.rel(ctx.workFile(s.story_id, 'matrix'))}\` per \`.github/skills/05a-test-scope-planner/templates/test-matrix.schema.json\`.`);
  out.push(`3. Run \`node scripts/validate-matrix.js --story ${s.story_id}\` — it must report 100% planned AC coverage before anything executes.`, '');
  return out.join('\n');
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  const targets = ctx.resolveTargets(args);
  if (!targets.length) { console.log('No changes with a captured diff (Compiled or Compile Failed). Run 03_developer first.'); return; }

  let failed = 0;
  for (const change of targets) {
    try {
      const r = collectOne(change);
      if (r.refused) { console.log(`${r.id.padEnd(10)} REFUSED  ${r.reason}`); failed += 1; continue; }
      console.log(`${r.id.padEnd(10)} ${r.acs} AC(s), ${r.endpoints} changed endpoint(s), ${r.gaps} edge-case gap(s) -> ${r.facts}`);
    } catch (err) {
      failed += 1;
      console.error(`${change.id.padEnd(10)} FAILED   ${err.message}`);
    }
  }
  console.log('\nNext: read scope.facts.md, write the tests + test-matrix.json, then node scripts/validate-matrix.js --story <ID>');
  if (failed) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Scope collection failed:', err.message); process.exit(1); }
