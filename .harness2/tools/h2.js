#!/usr/bin/env node
/**
 * Runs a harness2 command and keeps the run's Markdown report up to date.
 *
 *   node .harness2/tools/h2.js run --split train --only-domains development --name claude-dev-k1
 *   node .harness2/tools/h2.js judge claude-dev-k1
 *   node .harness2/tools/h2.js eval claude-dev-k1 --split test --only-tasks implement-jira-006 --repeat 3
 *   node .harness2/tools/h2.js report [run]        # just rebuild the report
 *   node .harness2/tools/h2.js watch  [run]        # rebuild every 30 s until the run ends (for --detach)
 *
 * Arguments are passed to harness2 unchanged. During `run` the report is rebuilt every 30 seconds
 * (so it fills in while the run is going), and once more when any command that changes a run
 * (run, judge, eval, stop) finishes. Reports go to .harness2/harness2_output/<run>.md.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { generate, latestRun, RUNS } = require('./h2-report.js');

const EVERY_MS = 30000;
const args = process.argv.slice(2);
const SUBS = new Set(['run', 'judge', 'eval', 'stop', 'status', 'report', 'diff', 'apply', 'doctor', 'init', 'task', 'runs', 'config', 'login', 'chat', 'guide', 'demo', 'bridge']);
const subIndex = args.findIndex((a) => SUBS.has(a) || a === 'watch');
const sub = subIndex >= 0 ? args[subIndex] : null;

function positionalName() {
  for (let i = subIndex + 1; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('-')) {
      if (!a.includes('=') && ['--split', '--only-tasks', '--repeat', '--mode', '--name', '--only-domains', '--k', '--seed', '--max-calls', '--budget-usd', '--workers', '--steer', '--suite', '--executor', '--max-tasks', '--split-file', '--selector', '--branch'].includes(a)) i++;
      continue;
    }
    return a;
  }
  return null;
}
const named = () => {
  const i = args.indexOf('--name');
  return i >= 0 ? args[i + 1] : null;
};

function refresh(name, quiet) {
  const run = name || latestRun();
  if (!run || !fs.existsSync(path.join(RUNS, run))) return;
  try {
    const out = generate(run);
    if (!quiet) console.log(`\n📘 Report updated: ${path.relative(process.cwd(), out)}`);
  } catch (err) {
    console.error(`\n⚠️  Report not updated: ${err.message}`);
  }
}

function watch(name) {
  const run = name || latestRun();
  console.log(`📘 Watching ${run}: the report refreshes every ${EVERY_MS / 1000} s until the run ends (Ctrl+C to stop).`);
  const tick = () => {
    refresh(run, true);
    const ev = path.join(RUNS, run, 'events.jsonl');
    const text = fs.existsSync(ev) ? fs.readFileSync(ev, 'utf8') : '';
    if (/"kind": ?"run_end"/.test(text.trim().split('\n').pop() || '')) {
      refresh(run);
      process.exit(0);
    }
  };
  tick();
  setInterval(tick, EVERY_MS);
}

if (sub === 'report') {
  refresh(positionalName());
} else if (sub === 'watch') {
  watch(positionalName());
} else {
  const started = Date.now();
  const child = spawn('harness2', args, { stdio: 'inherit', shell: false });
  const isRun = sub === 'run' && !args.includes('--dry-run');
  // The run folder may not exist yet when we start: find it by name, or as the newest run touched
  // after we started.
  const runName = () => {
    if (sub === 'run') {
      if (named()) return named();
      const n = latestRun();
      const ev = n && path.join(RUNS, n, 'events.jsonl');
      return ev && fs.existsSync(ev) && fs.statSync(ev).mtimeMs >= started - 5000 ? n : null;
    }
    return positionalName();
  };
  let timer = null;
  if (isRun) timer = setInterval(() => refresh(runName(), true), EVERY_MS);
  process.on('SIGINT', () => {}); // let harness2 handle Ctrl+C, then refresh once
  child.on('exit', (code) => {
    if (timer) clearInterval(timer);
    if ((isRun || ['judge', 'eval', 'stop'].includes(sub)) && !args.includes('--help')) {
      refresh(runName());
      if (isRun && args.includes('--detach')) console.log('Run detached: `node .harness2/tools/h2.js watch` keeps the report live.');
    }
    process.exit(code ?? 0);
  });
  child.on('error', (err) => {
    console.error(`Could not start harness2: ${err.message}`);
    process.exit(1);
  });
}
