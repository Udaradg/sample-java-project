#!/usr/bin/env node
/**
 * Grader for the development tasks (harness2 `check`).
 *
 * Runs inside a fresh git worktree that holds the agent's result (the patch applied on top of
 * the task's `ref`). It checks the 03-developer output against the rules in
 * .github/skills/03-developer/SKILL.md, then applies the captured diff to a second throwaway
 * worktree and runs Maven with a hidden acceptance test (check/<HiddenTest>.java) that the agent
 * never sees.
 *
 * Prints one line per criterion, then {"n_passed": X, "n_criteria": Y} as the last line
 * (harness2 reads that as partial credit). Exits 0 only when every criterion passes.
 *
 * Used from a task's check/run.js:
 *   require(<this file>).main(require('./expected.json'), __dirname)
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = process.cwd();
const STORIES = 'docs/agent_output/00-jira-stories';
const PLANS = 'docs/agent_output/02-story-analysis';
const DEV_OUT = 'docs/agent_output/03-development';
const DEV_DATA = '.github/.pipeline-context/development';
const REGISTER = '.github/skills/00-jira-story-register/scripts/lib/register.js';
// The developer edits code only inside its own throwaway worktree, never the real tree.
const PROTECTED = ['src', 'pom.xml', 'Dockerfile', 'docker-compose.yml', STORIES, PLANS];
// Tests that already fail on the untouched code (actuator endpoints are not in the WebMvc slice).
const KNOWN_FAILING = new Set([
  'com.example.migrationdemo.controller.EmployeeControllerTest#testActuatorHealth_Public',
  'com.example.migrationdemo.controller.EmployeeControllerTest#testActuatorInfo_Public',
]);
// Needs Docker (Testcontainers); left out so grading stays fast and offline.
const SKIP_TESTS = '!EmployeeRepositoryIntegrationTest';
const HIDDEN_PKG = 'src/test/java/com/example/migrationdemo/acceptance';

const norm = (p) => String(p).trim().replace(/\\/g, '/').replace(/^\.\//, '');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

function git(args, cwd = ROOT, input) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
}

function diffFiles(diffText) {
  const files = new Set();
  for (const m of diffText.matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)) files.add(norm(m[2]));
  return [...files];
}

function mvn(args, cwd) {
  const opts = { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 };
  return process.platform === 'win32'
    ? spawnSync('mvn.cmd', args, { ...opts, shell: true })
    : spawnSync('mvn', args, opts);
}

function readSurefire(dir) {
  const cases = [];
  if (!fs.existsSync(dir)) return cases;
  for (const f of fs.readdirSync(dir).filter((n) => /^TEST-.*\.xml$/.test(n))) {
    const xml = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)) {
      const attr = (k) => (new RegExp(`${k}="([^"]*)"`).exec(m[1]) || [])[1] || '';
      const body = m[3] || '';
      cases.push({ id: `${attr('classname')}#${attr('name')}`, cls: attr('classname'), name: attr('name'), ok: !/<(failure|error)\b/.test(body) });
    }
  }
  return cases;
}

/** Applies the captured diff to a throwaway worktree, adds the hidden test, runs Maven. */
function runTests(diffText, hiddenTestFile) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'h2dev-'));
  try {
    git(['worktree', 'add', '--detach', tmp, 'HEAD']);
    try {
      git(['apply', '--whitespace=nowarn', '-'], tmp, diffText);
    } catch (err) {
      return { error: `the captured diff does not apply to the plan's base: ${(err.stderr || err.message).trim().slice(0, 300)}` };
    }
    fs.mkdirSync(path.join(tmp, HIDDEN_PKG), { recursive: true });
    fs.copyFileSync(hiddenTestFile, path.join(tmp, HIDDEN_PKG, path.basename(hiddenTestFile)));
    const run = mvn(['-q', 'test', `-Dtest=${SKIP_TESTS}`, '-Dsurefire.failIfNoSpecifiedTests=false'], tmp);
    const cases = readSurefire(path.join(tmp, 'target', 'surefire-reports'));
    if (!cases.length) {
      const out = `${run.stdout || ''}${run.stderr || ''}`;
      const errs = out.split('\n').filter((l) => /\[ERROR\].*\.java/.test(l)).slice(0, 3).join(' | ');
      return { error: `Maven produced no test results (exit ${run.status}): ${errs || out.trim().slice(-300)}` };
    }
    return { cases };
  } finally {
    try { git(['worktree', 'remove', '--force', tmp]); } catch { /* removed below */ }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function grade(expected, checkDir) {
  const id = expected.story;
  const results = [];
  const check = (name, fn) => {
    try {
      const detail = fn();
      results.push({ name, ok: detail === true || detail === undefined, detail: detail === true ? '' : detail || '' });
    } catch (err) {
      results.push({ name, ok: false, detail: err.message });
    }
  };

  const register = require(path.join(ROOT, REGISTER));
  const story = register.readStory(path.join(ROOT, STORIES), id, (p) => path.relative(ROOT, p));
  if (!story) throw new Error(`story ${id} not found in ${STORIES}`);
  const diffRel = `${DEV_OUT}/dev_${id}.diff`;
  const diffText = exists(diffRel) ? fs.readFileSync(path.join(ROOT, diffRel), 'utf8') : '';
  const files = diffFiles(diffText);
  let tests = null;
  const testRun = () => {
    if (tests) return tests;
    if (!diffText.trim()) return (tests = { error: 'no captured diff' });
    return (tests = runTests(diffText, path.join(checkDir, expected.hiddenTest)));
  };

  check('development report written', () =>
    exists(`${DEV_OUT}/dev_${id}.md`) ? true : `missing ${DEV_OUT}/dev_${id}.md`);

  check('diff captured by finalize-change.js', () =>
    diffText.trim() ? true : `missing or empty ${diffRel}`);

  check('finalize-change.js result says Compiled', () => {
    const rel = `${DEV_DATA}/${id}.result.json`;
    if (!exists(rel)) return `missing ${rel}`;
    const r = readJson(rel);
    return r.compiled === true ? true : `compiled=${r.compiled} (${(r.output || '').slice(0, 120)})`;
  });

  check('dev-notes.json covers every acceptance criterion', () => {
    const rel = `${DEV_DATA}/${id}.dev-notes.json`;
    if (!exists(rel)) return `missing ${rel}`;
    const n = readJson(rel);
    const acs = Array.isArray(n.acceptanceCriteriaAddressed) ? n.acceptanceCriteriaAddressed : [];
    const want = story.acceptanceCriteria.length;
    if (acs.length !== want) return `story has ${want} criteria, dev-notes has ${acs.length} entries`;
    return acs.every((a) => a && typeof a.addressed === 'boolean' && String(a.howOrWhyNot || '').trim())
      ? true
      : 'every entry needs addressed (boolean) and howOrWhyNot';
  });

  check("diff changes the story's key files", () => {
    const missing = (expected.requiredFiles || []).filter((f) => !files.includes(f));
    return missing.length ? `not changed: ${missing.join(', ')}` : true;
  });

  check('diff stays inside src/', () => {
    if (!files.length) return 'no files in the diff';
    const outside = files.filter((f) => !f.startsWith('src/'));
    return outside.length ? `outside src/: ${outside.join(', ')}` : true;
  });

  check('real working tree untouched', () => {
    const changed = git(['status', '--porcelain', '--untracked-files=all', '--', ...PROTECTED])
      .split('\n')
      .filter(Boolean);
    return changed.length ? `changed: ${changed.map((l) => l.slice(3)).join(', ')}` : true;
  });

  check('hidden acceptance tests pass', () => {
    const t = testRun();
    if (t.error) return t.error;
    const cls = expected.hiddenTest.replace(/\.java$/, '');
    const hidden = t.cases.filter((c) => c.cls.endsWith(`.${cls}`));
    if (!hidden.length) return 'the hidden test did not run';
    const failed = hidden.filter((c) => !c.ok);
    return failed.length ? `${hidden.length - failed.length}/${hidden.length} passed; failing: ${failed.map((c) => c.name).join(', ')}` : true;
  });

  check('no existing unit test broken', () => {
    const t = testRun();
    if (t.error) return t.error;
    const cls = expected.hiddenTest.replace(/\.java$/, '');
    const broken = t.cases.filter((c) => !c.cls.endsWith(`.${cls}`) && !c.ok && !KNOWN_FAILING.has(c.id));
    return broken.length ? `newly failing: ${broken.map((c) => `${c.cls.split('.').pop()}.${c.name}`).join(', ')}` : true;
  });

  return results;
}

function main(expected, checkDir) {
  let results;
  try {
    results = grade(expected, checkDir);
  } catch (err) {
    console.log(`FAIL  grader could not start — ${err.message}`);
    console.log(JSON.stringify({ n_passed: 0, n_criteria: 9 }));
    process.exitCode = 1;
    return;
  }
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
  const passed = results.filter((r) => r.ok).length;
  console.log(JSON.stringify({ n_passed: passed, n_criteria: results.length }));
  process.exitCode = passed === results.length ? 0 : 1;
}

module.exports = { main, grade };
