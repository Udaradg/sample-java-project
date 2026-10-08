#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..');
const failures = [];

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function requireText(relativePath, text) {
  if (!read(relativePath).includes(text)) failures.push(`${relativePath}: missing ${JSON.stringify(text)}`);
}

function forbidText(relativePath, text) {
  if (read(relativePath).includes(text)) failures.push(`${relativePath}: contains stale ${JSON.stringify(text)}`);
}

const requiredDirectories = [
  'docs/agent_output/01-architecture',
  'docs/agent_output/02-story-analysis',
  'docs/agent_output/03-development',
  'docs/agent_output/04-verify',
  'docs/agent_output/05-test-gate',
  'docs/agent_output/06-ship',
];

for (const directory of requiredDirectories) {
  if (!fs.existsSync(path.join(repoRoot, directory))) failures.push(`missing output directory ${directory}`);
}

for (const name of [
  '01_architect',
  '02_story-analyst',
  '03_developer',
  '04_existing-app-test-agent',
  '05_additional-test-execution',
  '06_audit-and-pr',
]) {
  requireText(`.github/agents/${name}.agent.md`, 'agents: []');
}

forbidText('.github/agents/01_architect.agent.md', ' web,');
requireText('.github/agents/01_architect.agent.md', 'npm run all');
requireText('.github/agents/03_developer.agent.md', 'refuse plainly and stop');
requireText('.github/agents/05_additional-test-execution.agent.md', '`Compiled` or `Compile Failed`');
requireText('.github/agents/05_additional-test-execution.agent.md', 'DO NOT change the `Status` of `rework_<id>.md`');
requireText('.github/agents/05_additional-test-execution.agent.md', 'no human approval');
requireText('.github/agents/05_additional-test-execution.agent.md', 'TRIAGE: ISSUES FOUND');
requireText('.github/skills/05a-test-scope-planner/scripts/validate-matrix.js', 'locked_tests_fingerprint');
requireText('.github/skills/03-developer/scripts/lib/developer.js', "rework.status !== 'Assigned'");
requireText('.github/agents/06_audit-and-pr.agent.md', "the rendered verdict's Decision is exactly `Cleared`");
requireText('.github/skills/05a-test-scope-planner/scripts/lib/test-context.js', "const STEP_ELIGIBLE_STATUSES = ['Compiled', 'Compile Failed'];");
requireText('.github/skills/06a-merge-arbiter/scripts/lib/arbiter.js', 'testExec.reviewGateFor(id)');
requireText('.github/skills/03-developer/scripts/create-worktree.js', 'pendingRework(plan.id)');
for (const skill of ['05a-test-scope-planner', '05b-test-executor', '05c-functional-tester', '05d-security-tester', '05e-performance-tester', '05f-reliability-tester', '05g-coverage-reporter']) {
  requireText(`.github/skills/${skill}/SKILL.md`, `name: ${skill}`);
  requireText(`.github/skills/${skill}/reference.md`, '#');
  requireText(`.claude/skills/${skill}/SKILL.md`, `name: ${skill}`);
}
for (const stale of ['05a-qa-runner', '05b-build-gatekeeper']) {
  if (fs.existsSync(path.join(repoRoot, '.github', 'skills', stale))) failures.push(`stale skill folder .github/skills/${stale}`);
  forbidText('.github/agents/05_additional-test-execution.agent.md', stale);
  forbidText('.github/README.md', stale);
}
requireText('.github/skills/06a-merge-arbiter/scripts/render-verdict.js', "a.override.decision === 'Blocked'");
requireText('.github/skills/06a-merge-arbiter/scripts/render-verdict.js', "score.computedDecision !== 'Cleared'");
forbidText('docs/agent_output/04-verify/README.md', '../fixes/');
forbidText('docs/agent_output/04-verify/README.md', 'verification-layer');

try {
  JSON.parse(read('.github/skills/06a-merge-arbiter/scoring.json'));
  JSON.parse(read('.github/skills/06a-merge-arbiter/templates/arbitration.schema.json'));
} catch (error) {
  failures.push(`invalid merge-arbiter JSON: ${error.message}`);
}

try {
  const scoring = JSON.parse(read('.github/skills/05g-coverage-reporter/scoring.json'));
  const weightSum = Object.values(scoring.weights).reduce((s, w) => s + w, 0);
  if (weightSum !== 100) failures.push(`05g scoring.json weights sum to ${weightSum}, expected 100`);
  if (typeof scoring.rework_threshold !== 'number') failures.push('05g scoring.json has no numeric rework_threshold');
  for (const file of [
    '.github/skills/05a-test-scope-planner/templates/test-matrix.schema.json',
    '.github/skills/05a-test-scope-planner/templates/test-matrix.example.json',
    '.github/skills/05g-coverage-reporter/templates/narrative.schema.json',
    '.github/skills/05g-coverage-reporter/templates/narrative.example.json',
    '.github/skills/05d-security-tester/rules.json',
  ]) JSON.parse(read(file));
} catch (error) {
  failures.push(`invalid stage-05 JSON: ${error.message}`);
}

if (failures.length) {
  console.error('Pipeline contract lint failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Pipeline contract lint passed.');
