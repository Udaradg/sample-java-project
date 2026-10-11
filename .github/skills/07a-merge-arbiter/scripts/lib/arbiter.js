/**
 * Merge Arbiter — shared path resolution and read-only access to every upstream report.
 * docs/agent_output/03-development/, 04-verify/, 05-test-gate/, 06-deploy/ and 00-jira-stories/ are
 * all READ-ONLY input here. Only .github/.pipeline-context/merge/ and docs/agent_output/07-ship/ are
 * written by this skill.
 */
const fs = require('fs');
const path = require('path');
const register = require('../../../00-jira-story-register/scripts/lib/register');
// Stage 05's review gate is the single source of truth for "may this story leave stage 05?".
const testExec = require('../../../05a-test-scope-planner/scripts/lib/test-context');
// Stage 06's gate is the single source of truth for "may this story leave stage 06?".
const deploy = require('../../../06-deploy-monitor/scripts/lib/deploy');

const SKILL_DIR = path.resolve(__dirname, '..', '..');
const REPO_ROOT = path.resolve(SKILL_DIR, '..', '..', '..');
const DATA_DIR = process.env.PIPELINE_CONTEXT_DATA_DIR
  ? path.resolve(process.env.PIPELINE_CONTEXT_DATA_DIR)
  : path.join(REPO_ROOT, '.github', '.pipeline-context');

const PATHS = {
  SKILL_DIR,
  REPO_ROOT,
  DATA_DIR,
  WORK_DIR: path.join(DATA_DIR, 'merge'),
  CHANGES_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '03-development'),
  VERIFY_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '04-verify'),
  QA_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '05-test-gate'),
  BUILD_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '05-test-gate'),
  DEPLOY_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '06-deploy'),
  STORIES_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '00-jira-stories'),
  OUT_DIR: path.join(REPO_ROOT, 'docs', 'agent_output', '07-ship'),
  OUT_README: path.join(REPO_ROOT, 'docs', 'agent_output', '07-ship', 'README.md'),
  SCORING_FILE: path.join(SKILL_DIR, 'scoring.json'),
};

function rel(target) {
  return path.relative(REPO_ROOT, target).replace(/\\/g, '/');
}

function readIfPresent(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function parseDevReport(text) {
  const title = /^##\s+\S+\s*—\s*(.+)$/m.exec(text);
  const status = /\|\s*\*\*Status\*\*\s*\|\s*([^|]+)\|/.exec(text);
  return {
    title: title ? title[1].trim() : '(untitled)',
    status: status ? status[1].trim() : 'unknown',
  };
}

// Merge arbiter never compiles anything itself — it only aggregates upstream reports. A change
// captured by the Developer as either Compiled or Compile Failed is eligible; only a Refused
// change (no diff captured at all) has nothing to aggregate.
const STEP3_ELIGIBLE_STATUSES = ['Compiled', 'Compile Failed'];

function listStep3Changes() {
  if (!fs.existsSync(PATHS.CHANGES_DIR)) return [];
  return fs
    .readdirSync(PATHS.CHANGES_DIR)
    .filter((f) => /^dev_.+\.md$/i.test(f))
    .map((name) => {
      const file = path.join(PATHS.CHANGES_DIR, name);
      const id = name.replace(/^dev_/i, '').replace(/\.md$/i, '');
      return { id, relativeDevReportFile: rel(file), ...parseDevReport(fs.readFileSync(file, 'utf8')) };
    })
    .filter((c) => STEP3_ELIGIBLE_STATUSES.includes(c.status))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

/** Generic "At a glance" verdict/status extractor shared by every upstream report shape. */
function extractField(text, label) {
  const re = new RegExp(`\\|\\s*\\*\\*${label}\\*\\*\\s*\\|\\s*([^|]+)\\|`);
  const m = re.exec(text);
  return m ? m[1].trim() : null;
}

/**
 * The upstream inputs. `qa` and `build` both come from stage 05's single report
 * (docs/agent_output/05-test-gate/test-report_<id>.md — its Test Gate and Build fields), and count as
 * present only once stage 05 lets the story through: PROCEED, or a human Accepted its hand-off.
 * `deployment` and `load` both come from stage 06's report
 * (docs/agent_output/06-deploy/deploy-report_<id>.md — its Deployment and Load Test fields), present
 * only once stage 06 lets the story through the same way. Anything else keeps the story out of
 * arbitration.
 */
function readUpstream(id) {
  const files = {
    acceptance: path.join(PATHS.VERIFY_DIR, `acceptance_${id}.md`),
    edgecase: path.join(PATHS.VERIFY_DIR, `edgecase_${id}.md`),
    behavior: path.join(PATHS.VERIFY_DIR, `behavior_${id}.md`),
  };
  const out = {};
  for (const [name, file] of Object.entries(files)) {
    const text = readIfPresent(file);
    out[name] = {
      present: Boolean(text),
      file: rel(file),
      verdict: text ? (extractField(text, 'Verdict') || extractField(text, 'Status')) : null,
    };
  }
  const gate = testExec.reviewGateFor(id);
  for (const [name, verdict] of [['qa', gate.testGate], ['build', gate.build]]) {
    out[name] = {
      present: gate.ready,
      file: gate.report,
      verdict: gate.ready ? verdict : null,
      gateState: gate.state,
      reason: gate.ready ? null : gate.reason,
    };
  }
  const deployGate = deploy.deployGateFor(id);
  for (const [name, verdict] of [['deployment', deployGate.deployment], ['load', deployGate.load]]) {
    out[name] = {
      present: deployGate.ready,
      file: deployGate.report,
      verdict: deployGate.ready ? verdict : null,
      gateState: deployGate.state,
      reason: deployGate.ready ? null : deployGate.reason,
    };
  }
  return out;
}

function readStoryPriority(id) {
  const story = register.readStory(PATHS.STORIES_DIR, id, rel);
  return story ? story.priority : null;
}

function loadScoring() {
  return JSON.parse(fs.readFileSync(PATHS.SCORING_FILE, 'utf8'));
}

const scorePathFor = (id) => path.join(PATHS.WORK_DIR, `${id}.score.json`);
const arbitrationPathFor = (id) => path.join(PATHS.WORK_DIR, `${id}.arbitration.json`);
const verdictPathFor = (id) => path.join(PATHS.OUT_DIR, `verdict_${id}.md`);

module.exports = {
  ...PATHS,
  rel,
  readIfPresent,
  parseDevReport,
  STEP3_ELIGIBLE_STATUSES,
  listStep3Changes,
  readUpstream,
  readStoryPriority,
  loadScoring,
  scorePathFor,
  arbitrationPathFor,
  verdictPathFor,
};
