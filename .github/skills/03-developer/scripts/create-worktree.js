#!/usr/bin/env node
/**
 * Creates the throwaway git worktree for one Approved plan and prints its path.
 * Refuses outright if the plan's Status is anything other than exactly Approved.
 *
 * With --rework, the worktree starts from the story's CURRENT diff (re-applied on top of HEAD) so
 * the Developer only adds the fixes the developer hand-off lists. Stage 05 (story tests) or stage 06
 * (deployment) assigns that hand-off automatically (no human approval); this refuses unless
 * docs/agent_output/05-test-gate/rework_<id>.md or docs/agent_output/06-deploy/rework_<id>.md has
 * Status exactly Assigned and was raised against the current diff.
 *
 *   node scripts/create-worktree.js --story JIRA-001
 *   node scripts/create-worktree.js --story JIRA-001 --rework
 */
const fs = require('fs');
const {
  WORK_DIR, WORKTREES_DIR, rel, resolvePlan, run, removeWorktreeIfPresent, worktreeDirFor,
  diffPathFor, readRework, pendingRework, readHandoffJson, reworkMarkerPathFor,
} = require('./lib/developer');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--story' || a === '-s') args.story = argv[++i];
    else if (a === '--rework') args.rework = true;
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

function usage() {
  console.log('Create the throwaway worktree for an Approved plan.\n\n  node scripts/create-worktree.js --story <ID> [--rework]');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  const plan = resolvePlan(args.story);

  if (plan.status !== 'Approved') {
    console.error(`${plan.id} — REFUSED: plan Status is "${plan.status}", not "Approved". A human must approve ${rel(plan.planFile)} before implementation can start.`);
    process.exitCode = 1;
    return;
  }

  let rework = null;
  if (args.rework) {
    rework = pendingRework(plan.id);
    if (!rework) {
      const found = readRework(plan.id);
      const why = !found
        ? 'there is no developer hand-off (stage 05 or 06) for this story'
        : (found.status !== 'Assigned'
          ? `its developer hand-off Status is "${found.status}", not "Assigned" (see ${found.relativeFile})`
          : `the developer hand-off was raised against an older diff — ${found.stage} must re-run first`);
      console.error(`${plan.id} — REFUSED: ${why}.`);
      process.exitCode = 1;
      return;
    }
  }

  const worktreeDir = worktreeDirFor(plan.id);
  fs.mkdirSync(WORKTREES_DIR, { recursive: true });
  removeWorktreeIfPresent(worktreeDir);

  const add = run('git', ['-c', 'core.longpaths=true', 'worktree', 'add', '--detach', worktreeDir, 'HEAD']);
  if (add.status !== 0) {
    console.error(`Failed to create worktree: ${add.stderr || add.stdout}`);
    process.exitCode = 1;
    return;
  }

  if (rework) {
    const apply = run('git', ['apply', '--whitespace=nowarn', diffPathFor(plan.id)], { cwd: worktreeDir });
    if (apply.status !== 0) {
      removeWorktreeIfPresent(worktreeDir);
      console.error(`${plan.id} — the current diff no longer applies to HEAD: ${(apply.stderr || apply.stdout).trim()}`);
      process.exitCode = 1;
      return;
    }
    fs.mkdirSync(WORK_DIR, { recursive: true });
    fs.writeFileSync(reworkMarkerPathFor(plan.id), JSON.stringify({
      round: rework.round,
      source: rework.stage,
      request: rework.relativeFile,
      baseFingerprint: rework.fingerprint,
      startedAt: new Date().toISOString(),
    }, null, 2));
    const handoff = readHandoffJson(plan.id, rework.source);
    console.log(`${plan.id} — REWORK round ${rework.round} (assigned by ${rework.stage}): worktree ready at ${worktreeDir}`);
    if (handoff) handoff.issues.forEach((i) => console.log(`  ${i.id} [${i.severity}] ${i.title.slice(0, 110)}`));
    console.log(`The current diff is already applied there. Fix the issues in ${rework.relativeFile} (with its plan context and suggestions), then run:`);
  } else {
    console.log(`${plan.id} — worktree ready at: ${worktreeDir}`);
    console.log('Edit source files inside that path (not the real repository), then run:');
  }
  console.log(`  node scripts/finalize-change.js --story ${plan.id}`);
}

try { main(); } catch (err) { console.error('Worktree creation failed:', err.message); process.exit(1); }
