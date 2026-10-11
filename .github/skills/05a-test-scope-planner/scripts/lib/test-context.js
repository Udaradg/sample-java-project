/**
 * Story Test Execution — shared context for every stage-05 skill (05a–05g).
 *
 * Read-only inputs: the JIRA story register, the implementation plan, the development report + diff
 * and the 04 verification verdicts. Nothing here writes to any of them. Everything stage 05 writes
 * lives under .github/.pipeline-context/test-exec/<id>/ (working data) and
 * docs/agent_output/05-test-gate/ (deliverables).
 *
 * Other skills reuse this module the same way 07a reuses 00-jira-story-register: 05b–05g for paths
 * and helpers, 06 and 07a for the review gate (`reviewGateFor`), so "may this story leave stage 05?" has
 * exactly one answer in the whole pipeline.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const register = require('../../../00-jira-story-register/scripts/lib/register');

const SKILLS_DIR = path.resolve(__dirname, '..', '..', '..');
const REPO_ROOT = path.resolve(SKILLS_DIR, '..', '..');
const DATA_DIR = process.env.PIPELINE_CONTEXT_DATA_DIR
  ? path.resolve(process.env.PIPELINE_CONTEXT_DATA_DIR)
  : path.join(REPO_ROOT, '.github', '.pipeline-context');
const DOCS_DIR = path.join(REPO_ROOT, 'docs', 'agent_output');

const PATHS = {
  REPO_ROOT,
  SKILLS_DIR,
  DATA_DIR,
  WORK_DIR: path.join(DATA_DIR, 'test-exec'),
  // Worktrees live outside the repository by default: a short base path keeps Windows' 260-character
  // limit away from deeply nested repository content. Override with TEST_EXEC_WORKTREE_DIR.
  WORKTREE_ROOT: process.env.TEST_EXEC_WORKTREE_DIR
    ? path.resolve(process.env.TEST_EXEC_WORKTREE_DIR)
    : path.join(os.tmpdir(), 'pipeline-test-exec'),
  STORIES_DIR: path.join(DOCS_DIR, '00-jira-stories'),
  PLANS_DIR: path.join(DOCS_DIR, '02-story-analysis'),
  CHANGES_DIR: path.join(DOCS_DIR, '03-development'),
  VERIFY_DIR: path.join(DOCS_DIR, '04-verify'),
  OUT_DIR: path.join(DOCS_DIR, '05-test-gate'),
  CHARTS_DIR: path.join(DOCS_DIR, '05-test-gate', 'charts'),
  OUT_README: path.join(DOCS_DIR, '05-test-gate', 'README.md'),
  DEPLOY_OUT_DIR: path.join(DOCS_DIR, '06-deploy'),
  ANALYSIS_WORK_DIR: path.join(DATA_DIR, 'analysis'),
  VERIFY_WORK_DIR: path.join(DATA_DIR, 'verify'),
  SCORING_FILE: path.join(SKILLS_DIR, '05g-coverage-reporter', 'scoring.json'),
};

// Stage 05 compiles and runs the change itself, so a change the Developer captured as either
// Compiled or Compile Failed is in scope. Only Refused (no diff at all) is not.
const STEP_ELIGIBLE_STATUSES = ['Compiled', 'Compile Failed'];

// ---------------------------------------------------------------------------
// Small file helpers
// ---------------------------------------------------------------------------

function rel(target) {
  return path.relative(REPO_ROOT, target).replace(/\\/g, '/');
}

function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function readJson(file) {
  const text = readText(file);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${rel(file)} is not valid JSON: ${err.message}`);
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** Reads `| **Label** | value |` from a rendered report. */
function extractField(text, label) {
  if (!text) return null;
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`\\|\\s*\\*\\*${escaped}\\*\\*\\s*\\|\\s*([^|\\n]+)\\|`).exec(text);
  return m ? m[1].trim() : null;
}

function stripTicks(value) {
  return value ? value.replace(/`/g, '').trim() : value;
}

// ---------------------------------------------------------------------------
// Upstream access (read-only)
// ---------------------------------------------------------------------------

function parseDevReport(text) {
  const title = /^##\s+\S+\s*—\s*(.+)$/m.exec(text);
  return {
    title: title ? title[1].trim() : '(untitled)',
    status: extractField(text, 'Status') || 'unknown',
  };
}

/** Every development report, eligible or not. */
function listChanges() {
  if (!fs.existsSync(PATHS.CHANGES_DIR)) return [];
  return fs
    .readdirSync(PATHS.CHANGES_DIR)
    .filter((f) => /^dev_.+\.md$/i.test(f))
    .map((name) => {
      const id = name.replace(/^dev_/i, '').replace(/\.md$/i, '');
      const devReportFile = path.join(PATHS.CHANGES_DIR, name);
      const diffFile = path.join(PATHS.CHANGES_DIR, `dev_${id}.diff`);
      const parsed = parseDevReport(fs.readFileSync(devReportFile, 'utf8'));
      return {
        id,
        ...parsed,
        eligible: STEP_ELIGIBLE_STATUSES.includes(parsed.status),
        devReportFile,
        diffFile: fs.existsSync(diffFile) ? diffFile : null,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

function listEligibleChanges() {
  return listChanges().filter((c) => c.eligible);
}

function resolveChange(id) {
  if (!id) throw new Error('Missing --story. Pass a story id (JIRA-001) or --all.');
  const all = listChanges();
  const match = all.find((c) => c.id.toLowerCase() === String(id).toLowerCase());
  if (!match) {
    throw new Error(`No development report for "${id}" in ${rel(PATHS.CHANGES_DIR)}. Available: ${all.map((c) => c.id).join(', ') || 'none — run 03_developer first'}`);
  }
  return match;
}

/** Resolves --story/--all into eligible targets. A named Refused change is returned so callers can refuse it plainly. */
function resolveTargets(args) {
  if (args.all) return listEligibleChanges();
  if (!args.story) throw new Error('Missing --story <ID> or --all.');
  return [resolveChange(args.story)];
}

function readStory(id) {
  return register.readStory(PATHS.STORIES_DIR, id, rel);
}

function readPlan(id) {
  const file = path.join(PATHS.PLANS_DIR, `plan_${id}.md`);
  const text = readText(file);
  return {
    file: text ? rel(file) : null,
    status: text ? extractField(text, 'Status') : null,
    json: readJson(path.join(PATHS.ANALYSIS_WORK_DIR, `${id}.plan.json`)),
  };
}

function readEdgecaseVerdict(id) {
  return readJson(path.join(PATHS.VERIFY_WORK_DIR, `${id}.edgecase.verdict.json`));
}

/**
 * Everything the earlier analysis stages concluded about a story — the 02 implementation plan and
 * the three 04 verification verdicts. Stage 05 passes this to 03_developer with its own findings.
 */
function readAnalysisContext(id) {
  const verdict = (name) => {
    const data = readJson(path.join(PATHS.VERIFY_WORK_DIR, `${id}.${name}.verdict.json`));
    const report = path.join(PATHS.VERIFY_DIR, `${name}_${id}.md`);
    return data ? { ...data, report: fs.existsSync(report) ? rel(report) : null } : null;
  };
  return {
    plan: readPlan(id),
    acceptance: verdict('acceptance'),
    edgecase: verdict('edgecase'),
    behavior: verdict('behavior'),
  };
}

// ---------------------------------------------------------------------------
// Diff helpers
// ---------------------------------------------------------------------------

function normalizeEol(text) {
  return String(text).replace(/\r\n/g, '\n');
}

/**
 * Identity of one development diff: sha256 of its LF-normalized text, first 12 hex chars.
 * 03-developer computes the same value independently — keep both in sync.
 */
function fingerprintText(text) {
  return crypto.createHash('sha256').update(normalizeEol(text)).digest('hex').slice(0, 12);
}

function diffFingerprint(change) {
  if (!change || !change.diffFile) return null;
  return fingerprintText(fs.readFileSync(change.diffFile, 'utf8'));
}

/**
 * Parses a unified git diff into per-file added/removed lines with real line numbers
 * (new-file numbering for added lines, old-file numbering for removed lines).
 */
function parseUnifiedDiff(text) {
  const files = [];
  let current = null;
  let oldLine = 0;
  let newLine = 0;
  let oldLeft = 0;
  let newLeft = 0;
  for (const raw of normalizeEol(text).split('\n')) {
    const inHunk = current && (oldLeft > 0 || newLeft > 0);
    if (!inHunk) {
      if (raw.startsWith('diff --git ')) {
        const m = /^diff --git a\/(.+?) b\/(.+)$/.exec(raw);
        current = { path: m ? m[2] : null, oldPath: m ? m[1] : null, status: 'modified', added: [], removed: [] };
        files.push(current);
        continue;
      }
      if (!current) continue;
      if (raw.startsWith('new file mode')) { current.status = 'added'; continue; }
      if (raw.startsWith('deleted file mode')) { current.status = 'deleted'; continue; }
      if (raw.startsWith('--- ')) { if (raw === '--- /dev/null') current.status = 'added'; continue; }
      if (raw.startsWith('+++ ')) {
        if (raw === '+++ /dev/null') current.status = 'deleted';
        else current.path = raw.replace(/^\+\+\+ b\//, '');
        continue;
      }
      const h = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(raw);
      if (h) {
        oldLine = Number(h[1]);
        oldLeft = h[2] === undefined ? 1 : Number(h[2]);
        newLine = Number(h[3]);
        newLeft = h[4] === undefined ? 1 : Number(h[4]);
      }
      continue;
    }
    if (raw.startsWith('\\')) continue; // "\ No newline at end of file"
    const sign = raw[0];
    const body = raw.slice(1);
    if (sign === '+') { current.added.push({ line: newLine, text: body }); newLine += 1; newLeft -= 1; }
    else if (sign === '-') { current.removed.push({ line: oldLine, text: body }); oldLine += 1; oldLeft -= 1; }
    else { oldLine += 1; newLine += 1; oldLeft -= 1; newLeft -= 1; }
  }
  return files.filter((f) => f.path);
}

// ---------------------------------------------------------------------------
// Stage-05 working files
// ---------------------------------------------------------------------------

const WORK_FILES = {
  scope: 'scope.json',
  scopeFacts: 'scope.facts.md',
  matrix: 'test-matrix.json',
  matrixCheck: 'matrix-check.json',
  execution: 'execution.json',
  securityScan: 'security-scan.json',
  coverage: 'coverage.json',
  narrative: 'narrative.json',
  triage: 'triage.json',
  handoff: 'handoff.json',
};

const storyWorkDir = (id) => path.join(PATHS.WORK_DIR, id);
const workFile = (id, key) => path.join(storyWorkDir(id), WORK_FILES[key]);
const testsDirFor = (id) => path.join(storyWorkDir(id), 'tests');
const reportPathFor = (id) => path.join(PATHS.OUT_DIR, `test-report_${id}.md`);
const reworkPathFor = (id) => path.join(PATHS.OUT_DIR, `rework_${id}.md`);

// ---------------------------------------------------------------------------
// Java test-source discovery
// ---------------------------------------------------------------------------

const TEST_ANNOTATIONS = /@(?:Test|ParameterizedTest|RepeatedTest|TestFactory|TestTemplate)\b/;

/** Test method names declared in one Java source (annotation followed by `void name(`). */
function javaTestMethods(text) {
  const methods = [];
  const lines = normalizeEol(text).split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (!TEST_ANNOTATIONS.test(lines[i])) continue;
    for (let j = i; j < Math.min(lines.length, i + 12); j += 1) {
      const m = /\bvoid\s+(\w+)\s*\(/.exec(lines[j]);
      if (m) { methods.push(m[1]); break; }
    }
  }
  return [...new Set(methods)];
}

function javaClassInfo(absFile, relPath) {
  const text = fs.readFileSync(absFile, 'utf8');
  const pkg = /^\s*package\s+([\w.]+)\s*;/m.exec(text);
  const className = path.basename(absFile, '.java');
  return {
    relPath,
    abs: absFile,
    className,
    pkg: pkg ? pkg[1] : null,
    fqcn: pkg ? `${pkg[1]}.${className}` : className,
    methods: javaTestMethods(text),
    text,
  };
}

function walkFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

/** The agent-authored test sources for one story, mirrored at repo-relative paths under tests/. */
function listNewTestFiles(id) {
  const base = testsDirFor(id);
  return walkFiles(base, (f) => f.endsWith('.java')).map((abs) => {
    const relPath = path.relative(base, abs).replace(/\\/g, '/');
    return javaClassInfo(abs, relPath);
  });
}

/** Identity of the agent-authored test sources, so 05b can refuse tests edited after validation. */
function testsFingerprint(id) {
  const files = listNewTestFiles(id).sort((a, b) => a.relPath.localeCompare(b.relPath));
  return fingerprintText(files.map((f) => `${f.relPath}\n${f.text}`).join('\n'));
}

/** Identity of the planned test cases (not the strategy prose), used to lock re-verification rounds. */
function matrixFingerprint(matrix) {
  if (!matrix) return null;
  return fingerprintText(JSON.stringify({ cases: matrix.test_cases || [], breaking: matrix.expected_breaking_tests || [] }));
}

/** Test classes that already exist in a checkout (the real repository by default). */
function listExistingTestClasses(rootDir = REPO_ROOT) {
  const testRoot = path.join(rootDir, 'src', 'test', 'java');
  return walkFiles(testRoot, (f) => f.endsWith('.java')).map((abs) => {
    const relPath = path.relative(rootDir, abs).replace(/\\/g, '/');
    return javaClassInfo(abs, relPath);
  });
}

function parseTestRef(ref) {
  const m = /^([\w.$]+)#(\w+)$/.exec(ref || '');
  return m ? { fqcn: m[1], method: m[2], simpleClass: m[1].split('.').pop() } : null;
}

// ---------------------------------------------------------------------------
// Processes: git, Maven, worktrees
// ---------------------------------------------------------------------------

function run(cmd, args, options = {}) {
  const started = Date.now();
  const result = spawnSync(cmd, args, {
    cwd: REPO_ROOT, encoding: 'utf8', shell: false, maxBuffer: 256 * 1024 * 1024, ...options,
  });
  return {
    status: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    error: result.error ? result.error.message : null,
    timedOut: Boolean(result.error && result.error.code === 'ETIMEDOUT'),
    durationMs: Date.now() - started,
  };
}

/** git with core.longpaths on, so deeply nested repository content checks out on Windows. */
function git(args, options) {
  return run('git', ['-c', 'core.longpaths=true', ...args], options);
}

function quoteWinArg(arg) {
  if (/^[\w\-.:/\\@]+$/.test(arg)) return arg;
  return `"${String(arg).replace(/"/g, '""')}"`;
}

/**
 * Maven on PATH (this repo commits no mvnw wrapper). On Windows `mvn.cmd` must run through cmd.exe;
 * the command line is quoted here rather than via `shell: true`, which does not escape arguments.
 */
function runMaven(mvnArgs, options = {}) {
  const args = ['-B', '-Dstyle.color=never', ...mvnArgs];
  if (process.platform === 'win32') {
    const line = ['mvn.cmd', ...args].map(quoteWinArg).join(' ');
    return run(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"${line}"`], { ...options, windowsVerbatimArguments: true });
  }
  return run('mvn', args, options);
}

function worktreePath(id, kind) {
  return path.join(PATHS.WORKTREE_ROOT, `${id}-${kind}`);
}

function removeWorktree(dir) {
  if (fs.existsSync(dir)) {
    const removed = git(['worktree', 'remove', '--force', dir]);
    if (removed.status !== 0) fs.rmSync(dir, { recursive: true, force: true });
  }
  git(['worktree', 'prune']);
}

/** A throwaway detached checkout of HEAD. The real working tree is never touched. */
function createWorktree(id, kind) {
  const dir = worktreePath(id, kind);
  fs.mkdirSync(PATHS.WORKTREE_ROOT, { recursive: true });
  removeWorktree(dir);
  const added = git(['worktree', 'add', '--detach', dir, 'HEAD']);
  if (added.status !== 0) throw new Error(`git worktree add failed: ${(added.stderr || added.stdout).trim()}`);
  return dir;
}

function applyPatch(dir, patchAbs) {
  const check = git(['apply', '--check', '--whitespace=nowarn', patchAbs], { cwd: dir });
  if (check.status !== 0) return { ok: false, output: (check.stderr || check.stdout).trim() };
  const apply = git(['apply', '--whitespace=nowarn', patchAbs], { cwd: dir });
  return { ok: apply.status === 0, output: (apply.stderr || apply.stdout).trim() };
}

function copyIntoWorktree(files, dir) {
  for (const f of files) {
    const target = path.join(dir, f.relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(f.abs, target);
  }
}

function headFileText(relPath) {
  const shown = git(['show', `HEAD:${relPath}`]);
  return shown.status === 0 ? shown.stdout : null;
}

const TAIL_CHARS = 6000;
function tail(text, n = TAIL_CHARS) {
  if (!text) return '';
  return text.length > n ? `…(truncated)…\n${text.slice(-n)}` : text;
}

// ---------------------------------------------------------------------------
// Minimal JSON-schema validator (the subset the stage-05 templates use) — zero dependencies.
// ---------------------------------------------------------------------------

function typeMatches(value, type) {
  switch (type) {
    case 'string': return typeof value === 'string';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return Number.isInteger(value);
    case 'boolean': return typeof value === 'boolean';
    case 'array': return Array.isArray(value);
    case 'object': return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'null': return value === null;
    default: return true;
  }
}

function validateSchema(value, schema, at = '$', errors = []) {
  if (!schema) return errors;
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(`${at}: expected ${types.join(' | ')}`);
      return errors;
    }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${at}: must be one of ${schema.enum.join(', ')} (got ${JSON.stringify(value)})`);
  if (typeof value === 'string') {
    if (schema.minLength && value.length < schema.minLength) errors.push(`${at}: must be at least ${schema.minLength} characters`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: must match ${schema.pattern} (got ${JSON.stringify(value)})`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${at}: must be >= ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${at}: must be <= ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems && value.length < schema.minItems) errors.push(`${at}: needs at least ${schema.minItems} item(s)`);
    if (schema.items) value.forEach((v, i) => validateSchema(v, schema.items, `${at}[${i}]`, errors));
  }
  if (typeMatches(value, 'object')) {
    for (const key of schema.required || []) if (!(key in value)) errors.push(`${at}: missing required "${key}"`);
    const props = schema.properties || {};
    for (const [key, v] of Object.entries(value)) {
      if (props[key]) validateSchema(v, props[key], `${at}.${key}`, errors);
      else if (schema.additionalProperties === false) errors.push(`${at}: unexpected property "${key}"`);
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Developer hand-off gate (rework_<id>.md)
// ---------------------------------------------------------------------------

// Assigned  — stage 05 handed the story to 03_developer automatically (no human approval)
// Escalated — the automatic loop exceeded max_rework_rounds; a human decides
// Accepted  — a human accepted an escalated story as it is; it continues to 06
// Closed    — a later diff passed stage 05; the hand-off is resolved
const REWORK_STATUSES = ['Assigned', 'Escalated', 'Accepted', 'Closed'];

function parseRework(text) {
  if (!text) return null;
  const round = Number.parseInt(extractField(text, 'Round') || '', 10);
  return {
    status: (extractField(text, 'Status') || '').replace(/[^A-Za-z]/g, '') || null,
    fingerprint: stripTicks(extractField(text, 'Diff fingerprint')),
    round: Number.isFinite(round) ? round : null,
  };
}

function readRework(id) {
  const file = reworkPathFor(id);
  const parsed = parseRework(readText(file));
  return parsed ? { ...parsed, file: rel(file) } : null;
}

/** Round of the stage-06 (deploy) hand-off, 0 if none — both stages share max_rework_rounds. */
function deployReworkRound(id) {
  const parsed = parseRework(readText(path.join(PATHS.DEPLOY_OUT_DIR, `rework_${id}.md`)));
  return parsed && parsed.round ? parsed.round : 0;
}

function normalizeGate(value) {
  if (!value) return null;
  if (/Passed/i.test(value)) return 'Passed';
  if (/Failed/i.test(value)) return 'Failed';
  return value;
}

/**
 * The single answer to "may this story leave stage 05?". Used by 05g (render), 03 (rework workload),
 * 06 (deploy workload) and 07a (arbitration readiness):
 *   PROCEED          report says PROCEED_TO_AUDIT                                 -> ready
 *   REWORK_ASSIGNED  rework needed; hand-off Status Assigned (automatic)           -> 03_developer's turn
 *   ESCALATED        the automatic loop hit max_rework_rounds                      -> a human decides
 *   ACCEPTED_AS_IS   a human set an escalated hand-off to Accepted                 -> ready (proceeds as is)
 *   STALE            the diff changed after the report was rendered                -> re-run stage 05
 *   NO_REPORT        nothing rendered yet                                          -> run stage 05
 */
function reviewGateFor(id) {
  const change = listChanges().find((c) => c.id.toLowerCase() === String(id).toLowerCase());
  const file = reportPathFor(id);
  const text = readText(file);
  const base = { id, report: rel(file), rework: readRework(id) };
  if (!text) return { ...base, ready: false, state: 'NO_REPORT', reason: 'stage-05 test report not rendered yet' };

  const reportFingerprint = stripTicks(extractField(text, 'Diff fingerprint'));
  const currentFingerprint = diffFingerprint(change);
  const nextStepField = extractField(text, 'Next Step') || '';
  const nextStep = (/PROCEED_TO_AUDIT|REWORK_RECOMMENDED/.exec(nextStepField) || [null])[0];
  const facts = {
    ...base,
    fingerprint: reportFingerprint,
    nextStep,
    testGate: normalizeGate(extractField(text, 'Test Gate')),
    build: normalizeGate(extractField(text, 'Build')),
    storyCompletion: extractField(text, 'JIRA Story Completion'),
    overall: extractField(text, 'Overall Score'),
  };

  if (currentFingerprint && reportFingerprint !== currentFingerprint) {
    return { ...facts, ready: false, state: 'STALE', reason: 'the development diff changed after this report was rendered — re-run stage 05' };
  }
  if (nextStep === 'PROCEED_TO_AUDIT') return { ...facts, ready: true, state: 'PROCEED', reason: 'stage 05 recommends proceeding' };

  const rework = facts.rework;
  if (!rework || rework.fingerprint !== reportFingerprint) {
    return { ...facts, ready: false, state: 'REWORK_ASSIGNED', reason: 'rework needed — the developer hand-off is being written for this diff' };
  }
  if (rework.status === 'Accepted') return { ...facts, ready: true, state: 'ACCEPTED_AS_IS', reason: 'a human accepted the escalated story as it is — it proceeds to 06_deploy-and-monitor' };
  if (rework.status === 'Escalated') return { ...facts, ready: false, state: 'ESCALATED', reason: `the automatic rework loop reached round ${rework.round} — a human must revise the plan or set Status in ${rework.file} to Accepted` };
  return { ...facts, ready: false, state: 'REWORK_ASSIGNED', reason: `handed to 03_developer automatically (round ${rework.round || 1}) — see ${rework.file}` };
}

// ---------------------------------------------------------------------------
// CLI helpers
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = { flags: new Set() };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--story' || a === '-s') args.story = argv[++i];
    else if (a === '--all' || a === '-a') args.all = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--timeout-min') args.timeoutMin = Number(argv[++i]);
    else if (a === '--allow-test-changes') args.allowTestChanges = argv[++i];
    else if (a.startsWith('--')) args.flags.add(a.slice(2));
  }
  return args;
}

function pad(value, n) {
  const v = String(value === null || value === undefined ? '' : value);
  return v.length > n ? `${v.slice(0, n - 1)}…` : v.padEnd(n);
}

function loadScoring() {
  const scoring = readJson(PATHS.SCORING_FILE);
  if (!scoring) throw new Error(`Missing ${rel(PATHS.SCORING_FILE)}.`);
  return scoring;
}

module.exports = {
  ...PATHS,
  STEP_ELIGIBLE_STATUSES,
  REWORK_STATUSES,
  WORK_FILES,
  rel,
  readText,
  readJson,
  writeJson,
  writeText,
  extractField,
  stripTicks,
  parseDevReport,
  listChanges,
  listEligibleChanges,
  resolveChange,
  resolveTargets,
  readStory,
  readPlan,
  readEdgecaseVerdict,
  readAnalysisContext,
  normalizeEol,
  fingerprintText,
  diffFingerprint,
  parseUnifiedDiff,
  storyWorkDir,
  workFile,
  testsDirFor,
  reportPathFor,
  reworkPathFor,
  javaTestMethods,
  listNewTestFiles,
  testsFingerprint,
  matrixFingerprint,
  listExistingTestClasses,
  parseTestRef,
  walkFiles,
  run,
  git,
  runMaven,
  worktreePath,
  createWorktree,
  removeWorktree,
  applyPatch,
  copyIntoWorktree,
  headFileText,
  tail,
  validateSchema,
  parseRework,
  readRework,
  deployReworkRound,
  reviewGateFor,
  parseArgs,
  pad,
  loadScoring,
};
