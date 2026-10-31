#!/usr/bin/env node
/**
 * Grader for the story-analysis tasks (harness2 `check`).
 *
 * Runs inside a fresh git worktree that holds the agent's result (the patch applied on top of
 * the task's `ref`). It checks the 02-story-analyst output against the rules in
 * .github/skills/02-story-analyst/SKILL.md, plus a few facts about the story that only the
 * grader knows (check/expected.json, which the agent never sees).
 *
 * Prints one line per criterion, then {"n_passed": X, "n_criteria": Y} as the last line
 * (harness2 reads that as partial credit). Exits 0 only when every criterion passes.
 *
 * Used from a task's check/run.js:
 *   require(<this file>).main(require('./expected.json'))
 * Or by hand, from the repository root, to try it on an existing plan:
 *   node .harness2/checks/plan-check.js .harness2/tasks/plan-jira-003/check/expected.json
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = process.cwd();
const ANALYSIS = '.github/.pipeline-context/analysis';
const REPORTS = 'docs/agent_output/02-story-analysis';
const STORIES = 'docs/agent_output/00-jira-stories';
const REGISTER = '.github/skills/00-jira-story-register/scripts/lib/register.js';
const ARTIFACTS = '.github/.pipeline-context/artifacts.json';
// The analyst must never touch these (it plans; 03-developer writes code).
const PROTECTED = ['src', 'pom.xml', 'Dockerfile', 'docker-compose.yml', STORIES];

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function existsAtRef(rel) {
  try {
    git(['cat-file', '-e', `HEAD:${rel}`]);
    return true;
  } catch {
    return false;
  }
}

function isTreeAtRef(rel) {
  try {
    return git(['cat-file', '-t', `HEAD:${rel}`]).trim() === 'tree';
  } catch {
    return false;
  }
}

const nonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const stringArray = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const norm = (p) => String(p).trim().replace(/\\/g, '/').replace(/^\.\//, '');

function grade(expected) {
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

  // Facts every criterion below can use.
  const register = require(path.join(ROOT, REGISTER));
  const story = register.readStory(path.join(ROOT, STORIES), id, (p) => path.relative(ROOT, p));
  if (!story) throw new Error(`story ${id} not found in ${STORIES}`);
  const planRel = `${ANALYSIS}/${id}.plan.json`;
  let plan = null;
  const types = new Map();
  for (const t of readJson(ARTIFACTS).types || []) {
    const members = new Set([...(t.methods || []).map((m) => m.name), ...(t.fields || []).map((f) => f.name)]);
    types.set(t.name, members);
  }

  check('plan.json written', () => {
    if (!fs.existsSync(path.join(ROOT, planRel))) return `missing ${planRel}`;
    plan = readJson(planRel);
    return true;
  });

  check('plan.json follows templates/plan.schema.json', () => {
    if (!plan) return 'no plan';
    const problems = [];
    if (!nonEmptyString(plan.approach)) problems.push('approach must be a non-empty string');
    if (!stringArray(plan.affectedFiles) || plan.affectedFiles.length === 0) problems.push('affectedFiles must list files');
    if (plan.affectedSymbols !== undefined && !stringArray(plan.affectedSymbols)) problems.push('affectedSymbols must be strings');
    const acp = plan.acceptanceCriteriaPlan;
    if (!Array.isArray(acp) || acp.length === 0) problems.push('acceptanceCriteriaPlan must be a non-empty array');
    else if (!acp.every((e) => e && nonEmptyString(e.criterion) && nonEmptyString(e.change))) problems.push('every acceptanceCriteriaPlan entry needs criterion and change');
    if (!stringArray(plan.risks)) problems.push('risks must be an array of strings');
    if (!stringArray(plan.testHints) || plan.testHints.length === 0) problems.push('testHints must list at least one hint');
    if (plan.openQuestions !== undefined && !stringArray(plan.openQuestions)) problems.push('openQuestions must be strings');
    return problems.length ? problems.join('; ') : true;
  });

  check('one plan entry per acceptance criterion', () => {
    if (!plan || !Array.isArray(plan.acceptanceCriteriaPlan)) return 'no plan';
    const want = story.acceptanceCriteria.length;
    const got = plan.acceptanceCriteriaPlan.length;
    return got === want ? true : `story has ${want} criteria, plan has ${got} entries`;
  });

  check('affected files are real (or new files in a real package)', () => {
    if (!plan || !stringArray(plan.affectedFiles)) return 'no plan';
    const bad = plan.affectedFiles.map(norm).filter((f) => {
      if (existsAtRef(f)) return false;
      const isNewSource = f.startsWith('src/') && isTreeAtRef(path.posix.dirname(f));
      return !isNewSource;
    });
    return bad.length ? `invented paths: ${bad.join(', ')}` : true;
  });

  check('affected symbols are grounded in artifacts.json', () => {
    if (!plan) return 'no plan';
    const bad = (plan.affectedSymbols || []).filter((s) => {
      const [type, member] = norm(s).replace('#', '.').replace(/\(.*\)$/, '').split('.');
      if (!types.has(type)) return true;
      return member !== undefined && member !== '' && !types.get(type).has(member);
    });
    return bad.length ? `not in artifacts.json: ${bad.join(', ')}` : true;
  });

  check("covers the story's key files and methods", () => {
    if (!plan || !stringArray(plan.affectedFiles)) return 'no plan';
    const files = new Set(plan.affectedFiles.map(norm));
    const text = [plan.approach, ...(plan.affectedSymbols || []), ...(plan.acceptanceCriteriaPlan || []).map((e) => `${e.criterion} ${e.change}`)].join('\n');
    const missingFiles = (expected.requiredFiles || []).filter((f) => !files.has(f));
    const missingMentions = (expected.requiredMentions || []).filter((m) => !text.includes(m));
    const problems = [];
    if (missingFiles.length) problems.push(`files not listed: ${missingFiles.join(', ')}`);
    if (missingMentions.length) problems.push(`not addressed: ${missingMentions.join(', ')}`);
    return problems.length ? problems.join('; ') : true;
  });

  check('rendered plan report with Status Proposed', () => {
    const rel = `${REPORTS}/plan_${id}.md`;
    if (!fs.existsSync(path.join(ROOT, rel))) return `missing ${rel}`;
    const md = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const m = md.match(/\|\s*\*\*Status\*\*\s*\|\s*([^|]+?)\s*\|/);
    if (!m) return 'no Status row';
    return m[1] === 'Proposed' ? true : `Status is ${m[1]}, a new plan must start as Proposed`;
  });

  check('facts briefing collected (collect-analysis.js ran)', () => {
    const rel = `${ANALYSIS}/${id}.facts.json`;
    return fs.existsSync(path.join(ROOT, rel)) ? true : `missing ${rel}`;
  });

  check('no application code or story file changed', () => {
    const changed = git(['status', '--porcelain', '--untracked-files=all', '--', ...PROTECTED])
      .split('\n')
      .filter(Boolean);
    return changed.length ? `changed: ${changed.map((l) => l.slice(3)).join(', ')}` : true;
  });

  return results;
}

function main(expected) {
  let results;
  try {
    results = grade(expected);
  } catch (err) {
    console.log(`FAIL  grader setup: ${err.message}`);
    console.log(JSON.stringify({ n_passed: 0, n_criteria: 1 }));
    process.exit(1);
  }
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
  const passed = results.filter((r) => r.ok).length;
  console.log(JSON.stringify({ n_passed: passed, n_criteria: results.length }));
  process.exit(passed === results.length ? 0 : 1);
}

module.exports = { main, grade };

if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node .harness2/checks/plan-check.js <expected.json>');
    process.exit(2);
  }
  main(JSON.parse(fs.readFileSync(file, 'utf8')));
}
