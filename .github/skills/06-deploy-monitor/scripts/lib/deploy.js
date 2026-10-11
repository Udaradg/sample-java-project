/**
 * Deploy & Monitor — shared context for stage 06.
 *
 * Read-only inputs: the development diff, the stage-05 review gate, the story, the 02 plan and the 04
 * analysis (all through 05a-test-scope-planner's test-context). Stage 06 writes only
 * .github/.pipeline-context/deploy/<id>/ (working data) and docs/agent_output/06-deploy/ (deliverables).
 * Every deployment runs from a throwaway git worktree and is torn down after the run.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ctx = require('../../../05a-test-scope-planner/scripts/lib/test-context');

const SKILL_DIR = path.resolve(__dirname, '..', '..');
const PATHS = {
  SKILL_DIR,
  REPO_ROOT: ctx.REPO_ROOT,
  WORK_DIR: path.join(ctx.DATA_DIR, 'deploy'),
  OUT_DIR: ctx.DEPLOY_OUT_DIR,
  OUT_README: path.join(ctx.DEPLOY_OUT_DIR, 'README.md'),
  CONFIG_FILE: path.join(SKILL_DIR, 'deploy.json'),
  COMPOSE_FILE: path.join(SKILL_DIR, 'templates', 'docker-compose.deploy.yml'),
  K6_RUNNER: path.join(SKILL_DIR, 'k6', 'runner.js'),
  PLAN_SCHEMA: path.join(SKILL_DIR, 'templates', 'load-plan.schema.json'),
  NARRATIVE_SCHEMA: path.join(SKILL_DIR, 'templates', 'narrative.schema.json'),
};

const WORK_FILES = {
  scope: 'scope.json',
  scopeFacts: 'scope.facts.md',
  plan: 'load-plan.json',
  planCheck: 'plan-check.json',
  run: 'run.json',
  result: 'result.json',
  narrative: 'narrative.json',
  handoff: 'handoff.json',
  appLog: 'app.log',
};

const storyWorkDir = (id) => path.join(PATHS.WORK_DIR, id);
const workFile = (id, key) => path.join(storyWorkDir(id), WORK_FILES[key]);
const k6DirFor = (id) => path.join(storyWorkDir(id), 'k6');
const reportPathFor = (id) => path.join(PATHS.OUT_DIR, `deploy-report_${id}.md`);
const reworkPathFor = (id) => path.join(PATHS.OUT_DIR, `rework_${id}.md`);

function loadConfig() {
  const config = ctx.readJson(PATHS.CONFIG_FILE);
  if (!config) throw new Error(`Missing ${ctx.rel(PATHS.CONFIG_FILE)}.`);
  return config;
}

/** Shared with stage 05 — one loop limit for the whole story. */
function maxReworkRounds() {
  return ctx.loadScoring().max_rework_rounds;
}

function fileFingerprint(file) {
  const text = ctx.readText(file);
  return text === null ? null : ctx.fingerprintText(text);
}

function projectName(id, config) {
  return `${config.docker.project_prefix}-${id}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
}

function imageTag(id, fingerprint, config) {
  return `${config.docker.image_prefix}/${id.toLowerCase()}:${fingerprint}`;
}

function docker(args, options = {}) {
  return ctx.run('docker', args, options);
}

/** True when a failure is caused by the local environment (Docker, network, ports), not the code. */
function isEnvironmentError(text, config) {
  const t = String(text || '');
  return config.environment_error_patterns.some((p) => t.includes(p));
}

/** Entry names of a zip/jar, read from its central directory (zero dependencies). */
function zipEntries(file) {
  const buf = fs.readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error(`${file} is not a zip archive.`);
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const names = [];
  for (let n = 0; n < count && buf.readUInt32LE(p) === 0x02014b50; n += 1) {
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    names.push(buf.toString('utf8', p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

// ---------------------------------------------------------------------------
// Developer hand-off and the stage-06 gate
// ---------------------------------------------------------------------------

function readDeployRework(id) {
  const file = reworkPathFor(id);
  const parsed = ctx.parseRework(ctx.readText(file));
  return parsed ? { ...parsed, file: ctx.rel(file) } : null;
}

/** Stories stage 05 has let through (PROCEED or a human-accepted escalation). */
function listWorkload() {
  return ctx.listEligibleChanges().map((c) => ({ ...c, testGate: ctx.reviewGateFor(c.id) }));
}

/**
 * The single answer to "may this story leave stage 06?". Used by 06 (render), 03 (rework workload)
 * and 07a (arbitration readiness):
 *   PROCEED              deployment healthy and the load test had no errors          -> ready
 *   REWORK_ASSIGNED      runtime errors handed to 03_developer automatically         -> 03's turn
 *   ESCALATED            the shared loop hit max_rework_rounds                       -> a human decides
 *   ACCEPTED_AS_IS       a human accepted an escalated hand-off                      -> ready (07 still gates it)
 *   ENVIRONMENT_BLOCKED  Docker/network/prerequisite problem, not the code            -> a human fixes the environment
 *   STALE                the diff changed after the report was rendered              -> re-run stage 06
 *   NO_REPORT            nothing rendered yet                                        -> run stage 06
 */
function deployGateFor(id) {
  const change = ctx.listChanges().find((c) => c.id.toLowerCase() === String(id).toLowerCase());
  const file = reportPathFor(id);
  const text = ctx.readText(file);
  const base = { id, report: ctx.rel(file), rework: readDeployRework(id) };
  if (!text) return { ...base, ready: false, state: 'NO_REPORT', reason: 'stage-06 deployment report not rendered yet' };

  const reportFingerprint = ctx.stripTicks(ctx.extractField(text, 'Diff fingerprint'));
  const nextStep = (/PROCEED_TO_AUDIT|REWORK_RECOMMENDED|ENVIRONMENT_BLOCKED/.exec(ctx.extractField(text, 'Next Step') || '') || [null])[0];
  const first = (v) => (v ? v.split(/\s+[—(]/)[0].replace(/[^\w ]/g, '').trim() : null);
  const facts = {
    ...base,
    fingerprint: reportFingerprint,
    nextStep,
    deployment: first(ctx.extractField(text, 'Deployment')),
    load: first(ctx.extractField(text, 'Load Test')),
  };
  if (ctx.diffFingerprint(change) !== reportFingerprint) {
    return { ...facts, ready: false, state: 'STALE', reason: 'the development diff changed after this report was rendered — re-run stage 06' };
  }
  if (nextStep === 'PROCEED_TO_AUDIT') return { ...facts, ready: true, state: 'PROCEED', reason: 'deployment healthy, no errors under load' };
  if (nextStep === 'ENVIRONMENT_BLOCKED') return { ...facts, ready: false, state: 'ENVIRONMENT_BLOCKED', reason: 'the local environment blocked the deployment — a human must fix it, then re-run stage 06' };

  const rework = facts.rework;
  if (!rework || rework.fingerprint !== reportFingerprint) {
    return { ...facts, ready: false, state: 'REWORK_ASSIGNED', reason: 'runtime errors found — the developer hand-off is being written for this diff' };
  }
  if (rework.status === 'Accepted') return { ...facts, ready: true, state: 'ACCEPTED_AS_IS', reason: 'a human accepted the escalated hand-off — 07 still applies its deployment hard gate' };
  if (rework.status === 'Escalated') return { ...facts, ready: false, state: 'ESCALATED', reason: `the shared rework loop reached round ${rework.round} — a human must revise the plan or set Status in ${rework.file}` };
  return { ...facts, ready: false, state: 'REWORK_ASSIGNED', reason: `handed to 03_developer automatically (round ${rework.round || 1}) — see ${rework.file}` };
}

function randomRunId() {
  return crypto.randomBytes(4).toString('hex').slice(0, 6);
}

module.exports = {
  ...PATHS,
  ctx,
  WORK_FILES,
  storyWorkDir,
  workFile,
  k6DirFor,
  reportPathFor,
  reworkPathFor,
  loadConfig,
  maxReworkRounds,
  fileFingerprint,
  projectName,
  imageTag,
  docker,
  isEnvironmentError,
  zipEntries,
  readDeployRework,
  listWorkload,
  deployGateFor,
  randomRunId,
};
