#!/usr/bin/env node
/**
 * Builds a 3-section Markdown report for one Harness² run, straight from the run folder.
 *
 *   1. Inputs and outputs   — what goes into Harness² for this agent and what comes out
 *   2. How Harness² works   — one diagram of the whole loop, the steps, and the commands
 *   3. What changed here    — per story: a diagram, the step table, then for INV and DOM what the
 *                             coach said and the exact lines it added (green = added, red = removed),
 *                             AGG's kept / dropped list and LESSON's ratings, all coloured; then the
 *                             final instructions, JUDGE and EVAL
 *
 * FINAL shows each changed file complete, with every change marked added / removed / revised and
 * the training story it came from: the first story (INV, DOM or AGG) whose instructions held that
 * exact line, else the story with the most similar line ("reworded"), else "written in FINAL".
 *
 * Nothing is shortened: changed lines and the coach's words are shown in full. Scripts (code)
 * and the merged agg1 text sit in click-to-open blocks to keep the page short.
 *
 * Everything is read from .harness2/runs/<run>/ (and the task folders), so the report fills in
 * while a run is still going: steps that have not happened yet show as "pending".
 *
 * Usage (from the repository root):
 *   node .harness2/tools/h2-report.js                 # newest run
 *   node .harness2/tools/h2-report.js claude-dev-k1   # one run
 *   node .harness2/tools/h2-report.js --all           # every run
 * Writes .harness2/harness2_output/<run>.md. `node .harness2/tools/h2.js <harness2 args>` runs a
 * harness2 command and calls this automatically (live while `run` is going).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const H2 = path.join(ROOT, '.harness2');
const RUNS = path.join(H2, 'runs');
const OUT_DIR = path.join(H2, 'harness2_output');
const STORIES = path.join(ROOT, 'docs', 'agent_output', '00-jira-stories');

// Which pipeline agent each task domain trains.
const AGENTS = {
  'story-analysis': { id: '02-story-analyst', name: 'Story Analyst', does: 'reads a JIRA story and writes an implementation plan' },
  development: { id: '03-developer', name: 'Developer', does: 'implements an approved plan as a compiled code change' },
};

// ---------------------------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------------------------
const exists = (p) => fs.existsSync(p);
const readText = (p) => (exists(p) ? fs.readFileSync(p, 'utf8') : null);
function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}
const dirs = (p) => (exists(p) ? fs.readdirSync(p).filter((f) => fs.statSync(path.join(p, f)).isDirectory()) : []);
const rel = (p) => path.relative(OUT_DIR, p).replace(/\\/g, '/');
const repoRel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const usd = (n) => (n == null ? '–' : `$${n.toFixed(2)}`);
const secs = (n) => (n == null ? '–' : `${Math.round(n)} s`);
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const clip = (s, n) => {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
  return (dot > n * 0.5 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '')) + ' …';
};
// Text inside a quoted Mermaid label.
const mm = (s) => String(s).replace(/"/g, '#quot;').replace(/</g, '#lt;').replace(/>/g, '#gt;');
const pretty = (model) => {
  const m = /claude-([a-z]+)-(\d+)-(\d+)/i.exec(model || '');
  return m ? `Claude ${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}.${m[3]}` : model || '?';
};
function clock(iso) {
  const d = new Date(iso);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':');
}
function dur(ms) {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
}
function walk(dir, base = dir, out = []) {
  if (!exists(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, base, out);
    else out.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return out;
}
function parseToml(text) {
  const o = {};
  for (const m of String(text || '').matchAll(/^\s*([\w.]+)\s*=\s*"?([^"\n#]*)"?/gm)) o[m[1]] = m[2].trim();
  return o;
}

// Line diff (LCS on the lines that differ) -> counts and the full list of changed lines.
function lineDiff(aText, bText) {
  const a = (aText || '').replace(/\r\n/g, '\n').split('\n');
  const b = (bText || '').replace(/\r\n/g, '\n').split('\n');
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const A = a.slice(pre, a.length - suf);
  const B = b.slice(pre, b.length - suf);
  let ops = [];
  if (A.length * B.length > 4e6) {
    ops = [...A.map((l) => ['-', l]), ...B.map((l) => ['+', l])];
  } else {
    const L = Array.from({ length: A.length + 1 }, () => new Int32Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < A.length || j < B.length) {
      if (i < A.length && j < B.length && A[i] === B[j]) { ops.push([' ', A[i]]); i++; j++; }
      else if (j < B.length && (i >= A.length || L[i][j + 1] >= L[i + 1][j])) { ops.push(['+', B[j]]); j++; }
      else { ops.push(['-', A[i]]); i++; }
    }
  }
  const added = ops.filter((o) => o[0] === '+').length;
  const removed = ops.filter((o) => o[0] === '-').length;
  // Every changed line, with two unchanged lines before and after for context. Nothing is cut.
  const before = a.slice(Math.max(0, pre - 2), pre).map((l) => [' ', l]);
  const after = a.slice(a.length - suf, a.length - suf + 2).map((l) => [' ', l]);
  const full = [...before, ...ops, ...after]
    .filter(([k, l], i, all) => !(k === ' ' && l === '' && (i === 0 || i === all.length - 1)))
    .map(([k, l]) => `${k}${l}`)
    .join('\n');
  // The whole file, line by line: unchanged lines too.
  const whole = [...a.slice(0, pre).map((l) => [' ', l]), ...ops, ...a.slice(a.length - suf).map((l) => [' ', l])];
  while (whole.length && whole[whole.length - 1][0] === ' ' && whole[whole.length - 1][1] === '') whole.pop();
  return { added, removed, full, whole };
}

function harnessDiff(baseDir, newDir) {
  if (!exists(newDir)) return null;
  const files = [...new Set([...walk(baseDir), ...walk(newDir)])].sort();
  const out = [];
  for (const f of files) {
    const a = readText(path.join(baseDir, f));
    const b = readText(path.join(newDir, f));
    if (a === b) continue;
    out.push({ file: f, status: a == null ? 'new' : b == null ? 'removed' : 'changed', ...lineDiff(a, b), text: b });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// small text helpers for the changes
// ---------------------------------------------------------------------------------------------
const plain = (s) => String(s || '').replace(/\*\*|__|`/g, '').replace(/^\s*[-*>]\s+/, '').replace(/^\s*\d+\.\s+/, '').trim();
const firstSentence = (s) => {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return (/^(.+?[.!?])(\s|$)/.exec(s) || [])[1] || s;
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isCode = (file) => /\.(py|js|cjs|mjs|sh|ps1)$/.test(file);

// First sentence of a script's docstring / header comment.
function docSentence(text) {
  let doc = '';
  let m = /^(?:#![^\n]*\n)?\s*(?:"""|''')([\s\S]*?)(?:"""|''')/.exec(text || '');
  if (m) doc = m[1];
  else if ((m = /^(?:#![^\n]*\n)?\s*\/\*\*?([\s\S]*?)\*\//.exec(text || ''))) doc = m[1].replace(/^\s*\*\s?/gm, '');
  else {
    const lines = [];
    for (const l of String(text || '').split('\n').slice(0, 30)) {
      if (/^#!/.test(l)) continue;
      if (/^\s*(#|\/\/)/.test(l)) lines.push(l.replace(/^\s*(#|\/\/)\s?/, ''));
      else if (lines.length) break;
    }
    doc = lines.join(' ');
  }
  return firstSentence(doc);
}

// A code fence longer than any backtick run inside the text, so instruction files that contain
// their own ``` blocks still show correctly.
function fence(text) {
  const longest = Math.max(2, ...[...String(text).matchAll(/`+/g)].map((m) => m[0].length));
  return '`'.repeat(longest + 1);
}

// Exact name of a changed file for diagrams: "03-developer/SKILL.md (+33)", "test_baseline.py (+120)".
function fileLabel(d) {
  const segs = d.file.split('/');
  const last = segs[segs.length - 1];
  const name = /^(SKILL|AGENT)\.md$/.test(last) ? segs.slice(-2).join('/') : last;
  return `${icon(d.status)} ${name} (+${d.added}${d.removed ? ` −${d.removed}` : ''})`;
}

// Every changed file of a step, with its exact lines in a coloured diff (green = added, red = removed).
// Scripts are code, not instructions: they sit in a click-to-open block.
function exactChanges(diff) {
  if (!diff) return ['⏳ pending', ''];
  if (!diff.length) return ['_No change in this step: the coach kept the old instructions._', ''];
  const L = [];
  for (const d of diff) {
    const what = d.status === 'new' ? `new file · ${d.added} lines` : d.status === 'removed' ? 'file removed' : `${d.added} line${d.added === 1 ? '' : 's'} added${d.removed ? ` · ${d.removed} removed` : ''}`;
    const f = fence(d.full);
    if (isCode(d.file)) {
      const s = docSentence(d.text);
      L.push('<details>', `<summary>${icon(d.status)} <b><code>${esc(d.file)}</code></b> · ${what}${s ? ` · <i>${esc(s)}</i>` : ''} · <b>click to see the code</b></summary>`, '', `${f}diff`, d.full, f, '', '</details>', '');
    } else {
      L.push(`${icon(d.status)} **\`${d.file}\`** · ${what}`, '', `${f}diff`, d.full, f, '');
    }
  }
  return L;
}

// ---------------------------------------------------------------------------------------------
// load one run
// ---------------------------------------------------------------------------------------------
function loadRun(name) {
  const dir = path.join(RUNS, name);
  const run = readJson(path.join(dir, 'run.json')) || {};
  const settings = run.settings || {};
  const events = (readText(path.join(dir, 'events.jsonl')) || '').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const tasksDir = path.join(ROOT, settings['paths.tasks'] || '.harness2/tasks');
  const stream = (run.stream || []).map(([domain, task]) => ({ domain, task }));
  const domain = stream[0]?.domain || 'default';
  const agent = AGENTS[domain] || { id: domain, name: domain, does: 'does the task' };
  const adaptName = dirs(path.join(dir, 'adapt')).find((d) => d.startsWith('tasks-')) || 'tasks-claude-agg1';
  const adapt = path.join(dir, 'adapt', adaptName);

  const taskInfo = (id) => {
    const tdir = path.join(tasksDir, id);
    const toml = parseToml(readText(path.join(tdir, 'task.toml')));
    const expected = readJson(path.join(tdir, 'check', 'expected.json')) || {};
    const num = (/(\d{3})/.exec(id) || [])[1];
    const story = expected.story || (num ? `JIRA-${num}` : id);
    const storyFile = num ? path.join(STORIES, `jira-story-${num}.md`) : null;
    const title = ((/^#\s+\S+\s+[—-]\s+(.+)$/m.exec(readText(storyFile) || '') || [])[1] || '').trim();
    const taskMd = readText(path.join(tdir, 'task.md')) || '';
    const ask = (/^#\s+(.+)$/m.exec(taskMd) || [])[1] || clip(taskMd, 90);
    const checkFiles = exists(path.join(tdir, 'check')) ? fs.readdirSync(path.join(tdir, 'check')) : [];
    return { id, dir: tdir, toml, story, title, storyFile, ask, check: toml.check, checkFiles };
  };

  const rolloutDir = (task, label) => path.join(dir, 'rollouts', `${adaptName}__${task}__${label}`);
  const meta = (p) => readJson(path.join(p, 'meta.json'));
  const judgeRows = (f) => Object.fromEntries(((readJson(path.join(adapt, f)) || {}).rows || []).map((r) => [r.task_id, r]));
  const judged = judgeRows('judged.json');
  const baseJudged = judgeRows('base_judged.json');
  const libDir = dirs(path.join(dir, 'library', 'tasks')).map((d) => path.join(dir, 'library', 'tasks', d, 'agg', domain, 'harnesses')).find(exists);

  const tasks = stream.map(({ task }) => {
    const info = taskInfo(task);
    const tAdapt = path.join(adapt, task);
    const summary = readJson(path.join(tAdapt, 'summary.json'));
    const stages = Object.fromEntries(((summary && summary.modes && summary.modes.agg && summary.modes.agg.stages) || []).map((s) => [s.label, s]));
    const hDir = path.join(tAdapt, 'harnesses');
    const baseH = exists(path.join(hDir, 'base')) ? path.join(hDir, 'base') : path.join(dir, 'base_harness');
    const step = (label) => ({
      meta: meta(rolloutDir(task, label)),
      diff: label === 'base1' ? null : harnessDiff(baseH, path.join(hDir, label)),
      notes: (stages[label] || {}).notes || '',
      usd: (stages[label] || {}).usd,
    });
    const exp = libDir ? readText(path.join(libDir, task, 'EXPERIENCE.md')) : null;
    const done = events.some((e) => e.kind === 'task_done' && e.task === task);
    const started = events.some((e) => e.kind === 'task_start' && e.task === task);
    const hdirs = { inv: path.join(hDir, 'inv1'), dom: path.join(hDir, 'dom1'), agg: path.join(hDir, 'agg1') };
    return { ...info, status: done ? 'done' : started ? 'running' : 'pending', base: step('base1'), inv: step('inv1'), dom: step('dom1'), agg: step('agg1'), hdirs, experience: exp, judged: judged[task], baseJudged: baseJudged[task] };
  });

  // test tasks of the same domain (eval)
  const allTasks = dirs(tasksDir).filter((d) => exists(path.join(tasksDir, d, 'task.toml')));
  const testTasks = allTasks.map(taskInfo).filter((t) => (t.toml.domain || 'default') === domain && t.toml.split === 'test');
  const evalRes = readJson(path.join(dir, 'eval', 'parallel', 'results.json'));
  const evalRuns = {};
  for (const d of dirs(path.join(dir, 'rollouts')).filter((x) => x.startsWith('eval__'))) {
    const [, arm, task, i] = d.split('__');
    (evalRuns[task] ||= { start: [], consolidated: [] })[arm]?.push({ i: Number(i), meta: meta(path.join(dir, 'rollouts', d)), judge: readJson(path.join(dir, 'rollouts', d, 'judge.json')) });
  }

  const finalDir = path.join(dir, 'consolidated', 'parallel', 'harness');
  const final = {
    exists: exists(finalDir),
    dir: finalDir,
    diff: harnessDiff(path.join(dir, 'base_harness'), finalDir),
    notes: readText(path.join(dir, 'consolidated', 'parallel', 'notes.md')),
  };
  const ended = events.find((e) => e.kind === 'run_end' && e.status === 'ok');
  const last = events[events.length - 1];
  return { name, dir, run, settings, events, domain, agent, tasks, testTasks, evalRes, evalRuns, final, ended, last, tasksDir, adaptName, libDir };
}

// ---------------------------------------------------------------------------------------------
// extraction from the coach's notes (shown in full, never cut)
// ---------------------------------------------------------------------------------------------
// AGG's decision lines: "kept -> <what> -> <evidence>", "dropped -> …", "revised -> …".
function decisions(notes) {
  const out = [];
  for (const raw of String(notes || '').split('\n')) {
    const m = /^\s*(kept\|revised|kept(?:\s*\([^)]*\))?|dropped|revised|added|adopted wholesale|adopted|risk accepted)\s*->\s*(.+?)(?:\s*->\s*(.*))?$/i.exec(raw);
    if (!m) continue;
    const verb = m[1].toLowerCase();
    const kind = /no change/.test(verb) ? 'same' : /^dropped/.test(verb) ? 'dropped' : /revised/.test(verb) ? 'revised' : /^risk/.test(verb) ? 'risk' : 'kept';
    out.push({ kind, what: m[2].replace(/`/g, '').trim(), why: (m[3] || '').replace(/`/g, '').replace(/\s+/g, ' ').trim() });
  }
  return out;
}
// Coloured lines for a ```diff block: + green, - red, ! amber, plain = neutral.
const DECISION = { kept: '+ ✅ KEPT      ', revised: '! ✏️ REVISED   ', dropped: '- ❌ DROPPED   ', same: '  ➖ UNCHANGED ', risk: '! ⚠️ RISK      ' };
const VERDICT = [
  [/^helped/, '+ 🟢 helped      '],
  [/^hurt/, '- 🔴 hurt        '],
  [/^confounded/, '! 🟡 confounded  '],
  [/^no observed effect/, '  ⚪ no effect   '],
];

function decisionWord(notes) {
  const t = String(notes || '');
  let m = /(?:Decision|Result)\s*:\s*(MERGE|ADOPT\s+\w+)/i.exec(t);
  if (m) return m[1].toUpperCase().replace(/ADOPT\s+(\w+)/i, (_, x) => `ADOPT ${x.toLowerCase()}`);
  m = /adopted wholesale\s*->\s*(inv1|dom1)/i.exec(t);
  if (m) return `ADOPT ${m[1]}`;
  m = /ADOPT\s+(inv1|dom1)/i.exec(t);
  if (m) return `ADOPT ${m[1]}`;
  return t ? 'MERGE' : '';
}
function lesson(exp) {
  if (!exp) return null;
  const verdicts = [...exp.matchAll(/^verdict:\s*(.+)$/gm)].map((m) => m[1].toLowerCase());
  const count = (re) => verdicts.filter((v) => re.test(v)).length;
  const field = (k) => ((new RegExp(`\\*\\*${k}\\*\\*:\\s*([\\s\\S]*?)(?=\\n- \\*\\*|$)`).exec(exp) || [])[1] || '').trim();
  const comps = [...exp.matchAll(/^component:\s*(.+)$/gm)].map((m) => m[1].replace(/`/g, '').trim());
  return {
    helped: count(/^helped/), hurt: count(/^hurt/), none: count(/^no observed effect/), confounded: count(/^confounded/),
    lesson: field('lesson').replace(/\s+/g, ' '),
    confidence: (/^\s*([a-z-]+(?:-[a-z]+)?)/i.exec(field('confidence')) || [])[1] || '',
    items: comps.map((c, i) => ({ component: c, verdict: verdicts[i] || '' })),
  };
}
function checks(tail) {
  return String(tail || '').split('\n').map((l) => /^(PASS|FAIL)\s+(.+?)(?:\s+—\s+(.*))?$/.exec(l)).filter(Boolean).map((m) => ({ ok: m[1] === 'PASS', name: m[2], detail: m[3] || '' }));
}
// The coach's opening paragraph for a step, in full.
const firstPara = (t) => String(t || '').split(/\n\s*\n/)[0].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const icon = (s) => ({ new: '➕', changed: '✏️', removed: '🗑️' }[s] || '•');
const scoreTxt = (r) => (r ? `${r.n_passed}/${r.n_criteria}` : '–');
const scoreDot = (r) => (!r ? '⏳' : r.n_passed === r.n_criteria ? '🟢' : r.n_passed >= r.n_criteria - 1 ? '🟡' : '🔴');

// ---------------------------------------------------------------------------------------------
// section builders
// ---------------------------------------------------------------------------------------------
function header(R) {
  const doneTasks = R.tasks.filter((t) => t.status === 'done').length;
  const state = R.ended ? '✅ finished' : R.events.length ? '🔄 running' : '⏳ not started';
  const start = R.events.find((e) => e.kind === 'run_start');
  return [
    `# 📘 Harness² report: ${R.agent.name} agent (\`${R.name}\`)`,
    '',
    `> [!NOTE]`,
    `> **Auto-generated** by \`.harness2/tools/h2-report.js\` from [\`.harness2/runs/${R.name}/\`](${rel(R.dir)}) on ${new Date().toLocaleString('en-GB')}.`,
    `> Do not edit by hand: run harness2 through \`node .harness2/tools/h2.js <command>\` and this file refreshes itself.`,
    '',
    '| Run | Agent trained | Status | Progress | Started | Last event |',
    '|---|---|---|---|---|---|',
    `| \`${R.name}\` | \`${R.agent.id}\` | ${state} | ${doneTasks}/${R.tasks.length} training stories${R.final.exists ? ' · final ✅' : ''}${R.evalRes ? ' · eval ✅' : ''} | ${start ? start.t.slice(0, 10) + ' ' + clock(start.t) : '–'} | ${R.last ? `${clock(R.last.t)} ${R.last.kind}${R.last.label ? ' ' + R.last.label : ''}${R.last.task ? ' ' + R.last.task : ''}` : '–'} |`,
    '',
    '**Sections:** [1 · Inputs and outputs](#s1) · [2 · How Harness² works](#s2) · [3 · What changed in this project](#s3)',
    '',
  ].join('\n');
}

function section1(R) {
  const s = R.settings;
  const worker = pretty(s['executor.model']);
  const coach = pretty(s['improver.model']);
  const base = path.join(R.dir, 'base_harness');
  const agentFiles = walk(base).filter((f) => f.includes(`/${R.agent.id}/`) || f.includes(`${R.agent.id}.md`));
  const otherCount = walk(base).length - agentFiles.length;
  const train = R.tasks;
  const test = R.testTasks;
  const storyList = (ts) => ts.map((t) => t.story).join(' · ') || '–';
  const grader = train[0]?.check ? `${train[0].check}` : 'check / rubric';
  const L = [];
  L.push('<a id="s1"></a>', '', '## 1 · 📥 Inputs and 📤 outputs', '');
  L.push(`Harness² trains **our Claude Code ${R.agent.name} agent** (\`${R.agent.id}\`), which ${R.agent.does}. It uses our own JIRA stories as practice tasks and gives back better instructions for the agent. The model itself never changes.`, '');
  L.push('```mermaid', 'flowchart LR');
  L.push('  subgraph IN["📥 INPUTS"]', '    direction TB');
  L.push(`    A["🤖 Our Claude Code agent<br/><b>${mm(R.agent.id)}</b><br/>${agentFiles.length} instruction files"]`);
  L.push(`    J["🎫 Our JIRA tickets<br/>train: ${mm(storyList(train))}<br/>test: ${mm(storyList(test))}"]`);
  L.push(`    T["📝 Tasks<br/>one task.md per ticket"]`);
  L.push(`    G["⚖️ Grader<br/>${mm(grader)}<br/>hidden from the agent"]`);
  L.push(`    S["🧭 steer.md + config.toml"]`);
  L.push('  end');
  L.push('  subgraph H2["⚙️ HARNESS²"]', '    direction TB');
  L.push(`    W["🤖 Worker = our agent<br/>${mm(worker)}<br/>does the task"]`);
  L.push(`    C["🧑‍🏫 Coach<br/>${mm(coach)}<br/>rewrites the instructions"]`);
  L.push('    W -->|"full record of the run"| C');
  L.push('    C -->|"improved instructions"| W');
  L.push('  end');
  L.push('  subgraph OUT["📤 OUTPUTS"]', '    direction TB');
  L.push(`    F["⭐ New instructions<br/>consolidated/parallel/harness"]`);
  L.push(`    LS["🟠 Lessons<br/>EXPERIENCE.md per story"]`);
  L.push(`    SC["📊 Scores<br/>judged.json · eval results.json"]`);
  L.push(`    RP["📘 This report"]`);
  L.push('  end');
  // Stack each column top to bottom, then connect column to column: no crossing arrows.
  L.push('  A ~~~ J ~~~ T ~~~ G ~~~ S', '  F ~~~ LS ~~~ SC ~~~ RP');
  L.push('  IN ==>|"instructions + tickets + grader"| H2', '  H2 ==>|"new instructions + scores"| OUT');
  L.push('  classDef inp fill:#eff6ff,stroke:#2563eb,color:#0f172a', '  classDef core fill:#f5f3ff,stroke:#7c3aed,color:#0f172a', '  classDef out fill:#ecfdf5,stroke:#059669,color:#0f172a');
  L.push('  class A,J,T,G,S inp', '  class W,C core', '  class F,LS,SC,RP out');
  L.push('```', '');

  L.push('### 📥 Inputs', '');
  L.push('| Input | What it is | Where |', '|---|---|---|');
  L.push(`| 🤖 **Our Claude Code agent** | \`${R.agent.id}\`: the instructions Harness² may change (${otherCount} other skill/agent files are editable too) | ${agentFiles.map((f) => `\`${f}\``).join('<br/>') || '–'} |`);
  for (const t of [...train, ...test]) {
    L.push(`| 🎫 **${t.story}** ${train.includes(t) ? '(train)' : '(test, never seen in training)'} | ${cell(t.title)} | [\`${repoRel(t.storyFile || '')}\`](${rel(t.storyFile || ROOT)}) |`);
  }
  for (const t of [...train, ...test]) {
    L.push(`| 📝 **Task** \`${t.id}\` | ${cell(t.ask)} | [\`${repoRel(t.dir)}/task.md\`](${rel(path.join(t.dir, 'task.md'))}) |`);
  }
  L.push(`| ⚖️ **Grader** | \`${cell(grader)}\` in each task's hidden \`check/\` folder: ${cell(train[0]?.checkFiles.join(', ') || '–')} | \`.harness2/tasks/<task>/check/\` |`);
  L.push(`| 🧭 **Guidance** | Worker ${worker} (effort ${s['executor.effort'] || '?'}), coach ${coach} (effort ${s['improver.effort'] || '?'}), k = ${R.run.schedule?.k ?? '?'} | [\`.harness2/steer.md\`](${rel(path.join(H2, 'steer.md'))}) · [\`.harness2/config.toml\`](${rel(path.join(H2, 'config.toml'))}) |`);
  L.push('');
  L.push('### 📤 Outputs', '');
  L.push('| Output | Where | Status |', '|---|---|---|');
  const fin = R.final.exists;
  L.push(`| ⭐ New instructions for \`${R.agent.id}\` | [\`consolidated/parallel/harness/\`](${rel(R.final.dir)}) | ${fin ? '✅ ready (not applied)' : '⏳ pending'} |`);
  L.push(`| 🟠 Lessons, one per story | \`library/…/${R.domain}/harnesses/<task>/EXPERIENCE.md\` | ${R.tasks.filter((t) => t.experience).length}/${R.tasks.length} |`);
  L.push(`| ⚖️ Judge scores (training) | \`adapt/${R.adaptName}/judged.json\` · \`base_judged.json\` | ${R.tasks.some((t) => t.judged) ? '✅' : '⏳ run `harness2 judge`'} |`);
  L.push(`| 🧪 Eval (old vs new on ${storyList(test)}) | [\`eval/parallel/results.json\`](${rel(path.join(R.dir, 'eval', 'parallel', 'results.json'))}) | ${R.evalRes ? '✅' : '⏳ run `harness2 eval`'} |`);
  L.push('');
  return L.join('\n');
}

function section2(R) {
  const test = R.testTasks.map((t) => t.id).join(',') || '<test-task>';
  const stories = R.tasks.map((t) => t.story).join(' → ') || 'each training story';
  const L = [];
  L.push('<a id="s2"></a>', '', '## 2 · ⚙️ How Harness² works', '');
  L.push(`The same loop runs for each training story (${stories}). Each story starts with the lessons of the stories before it. After the last story, one final set of instructions is built and tested.`, '');

  L.push('```mermaid', 'flowchart TB');
  L.push(`  subgraph P1["🔁 1 · For each training story (${mm(stories)})"]`, '    direction LR');
  L.push('    T["🎫 <b>Story</b><br/>one JIRA ticket"]');
  L.push('    B["⚪ <b>BASE</b><br/>our agent tries with<br/>today\'s instructions"]');
  L.push('    ID["🔵 <b>INV</b> + 🟢 <b>DOM</b><br/>coach writes two fixes:<br/>a habit · project knowledge<br/>agent tries each one"]');
  L.push('    A["🟣 <b>AGG</b><br/>coach keeps what helped<br/>agent tries the merge"]');
  L.push('    LE["🟠 <b>LESSON</b><br/>coach rates each change,<br/>note for the next story"]');
  L.push('    T --> B --> ID --> A --> LE');
  L.push('  end');
  L.push('  subgraph P2["🏁 2 · After the last story"]', '    direction LR');
  L.push('    F["⭐ <b>FINAL</b><br/>one instruction set<br/>from all stories"]');
  L.push('    JE["⚖️ <b>JUDGE</b> + 🧪 <b>EVAL</b><br/>grader scores<br/>old vs new"]');
  L.push('    AP["✅ <b>APPLY</b><br/>if better, on a<br/>new git branch"]');
  L.push('    F --> JE --> AP');
  L.push('  end');
  L.push('  P1 ==>|"after the last story"| P2');
  L.push('  classDef base fill:#f1f5f9,stroke:#475569', '  classDef inv fill:#eff6ff,stroke:#2563eb', '  classDef agg fill:#f5f3ff,stroke:#7c3aed', '  classDef les fill:#fffbeb,stroke:#d97706', '  classDef fin fill:#fdf2f8,stroke:#db2777', '  classDef jud fill:#f0fdfa,stroke:#0f766e');
  L.push('  class T,B base', '  class ID inv', '  class A agg', '  class LE les', '  class F fin', '  class JE,AP jud');
  L.push('```', '');

  L.push('| Step | Who | What happens |', '|---|---|---|');
  L.push('| ⚪ **BASE** | 🤖 our agent | Does the task with today\'s instructions. Everything it does is recorded |');
  L.push('| 🔵 **INV** | 🧑‍🏫 coach → 🤖 | Adds a **habit**: a better way of working, useful in any project. The agent tries again with it |');
  L.push('| 🟢 **DOM** | 🧑‍🏫 coach → 🤖 | Adds **project knowledge**: facts about this codebase. The agent tries again with it |');
  L.push('| 🟣 **AGG** | 🧑‍🏫 coach → 🤖 | Compares the three tries, keeps what helped, drops the rest. The agent tries the merge |');
  L.push('| 🟠 **LESSON** | 🧑‍🏫 coach | Rates each change (🟢 helped · 🔴 hurt · ⚪ no effect · 🟡 confounded) and writes a note for the next story |');
  L.push('| ⭐ **FINAL** | 🧑‍🏫 coach | Keeps only what helped across the stories: **one** instruction set |');
  L.push('| ⚖️ **JUDGE** | 📜 grader | Scores each training story, old and new instructions (no AI) |');
  L.push('| 🧪 **EVAL** | 🤖 + 📜 | Runs old and new instructions on a story the training never saw, and scores both |');
  L.push('');

  L.push('### ⌨️ Commands for this run', '');
  L.push('| # | Command | What it does | Model calls |', '|:---:|---|---|:---:|');
  const dom = R.domain;
  [
    ['1', 'harness2 doctor', 'Checks Claude Code, the login, the settings and the tasks', '0'],
    ['2', `harness2 run --split train --only-domains ${dom} --name ${R.name} --dry-run`, 'Shows the tasks and how many model calls the run will make', '0'],
    ['3', `harness2 run --split train --only-domains ${dom} --name ${R.name}`, 'Training: BASE → INV/DOM → AGG → LESSON per story, then FINAL', '~25'],
    ['3', `harness2 status ${R.name} --watch`, 'Live progress, in a second terminal', '0'],
    ['4', `harness2 judge ${R.name}`, 'Scores the final result of each training story', '0'],
    ['4', `harness2 judge ${R.name} --bases`, 'Scores the base results, for comparison', '0'],
    ['5', `harness2 eval ${R.name} --split test --only-tasks ${test} --repeat 3`, 'Old vs new instructions on the unseen story, 3 runs each', '6'],
    ['6', `harness2 diff ${R.name}`, 'Shows the final instructions vs the current ones', '0'],
    ['7', `harness2 apply ${R.name} --branch poc/${R.name}-applied`, 'Writes the final instructions into `.claude/` on a new branch', '0'],
  ].forEach(([n, c, w, m]) => L.push(`| ${n} | \`${c}\` | ${w} | ${m} |`));
  L.push('');
  L.push('> [!TIP]', `> Put \`node .harness2/tools/h2.js\` in front of any of these commands and this report refreshes itself: every 30 seconds during \`run\`, and once after \`judge\` and \`eval\`.`, '');
  return L.join('\n');
}

// Exact files a step changed, one per line, for the step table.
function filesList(diff) {
  if (!diff) return '⏳ pending';
  if (!diff.length) return 'no change';
  return diff.map((d) => `${icon(d.status)} \`${d.file}\` · +${d.added}${d.removed ? ` −${d.removed}` : ''}`).join('<br/>');
}
const timeCost = (x) => (x && x.meta ? `${secs(x.meta.wall_s)} · ${usd(x.meta.cost_usd)}` : '⏳');

// ---------------------------------------------------------------------------------------------
// FINAL: the complete files, and which training story each change came from
// ---------------------------------------------------------------------------------------------
const STEP_ICON = { INV: '🔵', DOM: '🟢', AGG: '🟣' };
const FINAL_SRC = '⭐ written in FINAL';
const sourceName = (s) => (s.story ? `🎫 ${s.story} · ${STEP_ICON[s.step]} ${s.step}` : FINAL_SRC);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const words = (l) => new Set(plain(l).toLowerCase().match(/[a-z0-9_./-]{3,}/g) || []);
const overlap = (a, b) => {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n || 1);
};

// Every line of every instruction file each story produced, in story order (INV, DOM, AGG).
// Built once per run. Text the coach moved from one file to another is still found.
function storySources(R) {
  if (R._sources) return R._sources;
  R._sources = [];
  for (const t of R.tasks) {
    for (const step of ['INV', 'DOM', 'AGG']) {
      const dir = t.hdirs[step.toLowerCase()];
      const lines = walk(dir).flatMap((f) => String(readText(path.join(dir, f)) || '').replace(/\r\n/g, '\n').split('\n')).map((l) => l.trim()).filter(Boolean);
      R._sources.push({ src: sourceName({ story: t.story, step }), exact: new Set(lines), list: lines.map((l) => ({ w: words(l) })) });
    }
  }
  return R._sources;
}

// Where one added line came from: the first story whose instructions had that exact line, or else
// the story with the most similar line (half or more of its words shared: "reworded").
// A line found in no story was written by the coach in FINAL.
function provenance(R) {
  const sources = storySources(R);
  const cache = new Map();
  return (line) => {
    const k = line.trim();
    if (cache.has(k)) return cache.get(k);
    let res = { src: FINAL_SRC, reworded: false };
    const hit = sources.find((s) => s.exact.has(k));
    if (hit) res = { src: hit.src, reworded: false };
    else {
      const w = words(k);
      if (w.size >= 4) {
        let best = null, score = 0;
        for (const s of sources) for (const c of s.list) { const o = overlap(w, c.w); if (o > score + 1e-9) { score = o; best = s.src; } }
        if (best && score >= 0.5) res = { src: best, reworded: true };
      }
    }
    cache.set(k, res);
    return res;
  };
}

// Added lines grouped into paragraphs; neighbouring paragraphs from the same source are merged.
// Blank lines belong to the paragraph they end.
function groupBySource(lines, origin) {
  const paras = [];
  let cur = [];
  for (const l of lines) {
    cur.push(l);
    if (!l.trim()) { paras.push(cur); cur = []; }
  }
  if (cur.length) paras.push(cur);
  // A heading on its own goes with the paragraph under it.
  for (let i = paras.length - 2; i >= 0; i--) {
    const text = paras[i].filter((l) => l.trim());
    if (text.length === 1 && /^#{1,6}\s/.test(text[0].trim())) paras.splice(i, 2, [...paras[i], ...paras[i + 1]]);
  }
  const blocks = [];
  for (const p of paras) {
    const per = new Map();
    for (const l of p) if (l.trim()) { const o = origin(l); per.set(o.src, (per.get(o.src) || 0) + 1); }
    const prev = blocks[blocks.length - 1];
    const main = [...per.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || prev?.src || FINAL_SRC;
    if (prev && prev.src === main) prev.lines.push(...p);
    else blocks.push({ src: main, lines: [...p] });
  }
  return blocks;
}

// Adds one block's lines to the per-source tally (blank lines count for the block's source).
function tallyBlock(tally, lines, mainSrc, origin) {
  for (const l of lines) {
    const o = l.trim() ? origin(l) : { src: mainSrc, reworded: false };
    const t = tally.get(o.src) || { lines: 0, exact: 0, reworded: 0 };
    t.lines++;
    if (l.trim()) o.reworded ? t.reworded++ : t.exact++;
    tally.set(o.src, t);
  }
}
// "from 🎫 JIRA-004 · 🔵 INV · 8 exact, 2 reworded · also 1 line written in FINAL"
function fromText(lines, mainSrc, origin) {
  const t = new Map();
  tallyBlock(t, lines, mainSrc, origin);
  const main = t.get(mainSrc) || { exact: 0, reworded: 0 };
  const how = mainSrc === FINAL_SRC ? '' : main.reworded ? ` · ${main.exact} exact, ${main.reworded} reworded` : ' · exact';
  // Other sources in the same block, summed per story: "also JIRA-005: 7 lines · FINAL: 2 lines".
  const per = new Map();
  const mainStory = parseSource(mainSrc).story;
  for (const [k, v] of t) {
    if (k === mainSrc) continue;
    const p = parseSource(k);
    const name = !p.story ? 'FINAL' : p.story === mainStory ? `${p.story} ${p.step}` : p.story;
    per.set(name, (per.get(name) || 0) + v.lines);
  }
  const others = [...per.entries()].map(([k, n]) => `${k}: ${plural(n, 'line')}`);
  return `from ${mainSrc}${how}${others.length ? ` · also ${others.join(' · ')}` : ''}`;
}

// The complete final file as a coloured diff against today's file. A header line (@@ … @@) sits
// above every change: what it is (added / removed / revised) and where it came from.
function annotatedFile(R, d) {
  const origin = provenance(R);
  const out = [];
  const tally = new Map();
  let removed = 0, revised = 0, added = 0;
  const ops = d.whole || [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i][0] === ' ') { out.push(` ${ops[i][1]}`); i++; continue; }
    const run = [];
    while (i < ops.length && ops[i][0] !== ' ') run.push(ops[i++]);
    const minus = run.filter((o) => o[0] === '-').map((o) => o[1]);
    const plus = run.filter((o) => o[0] === '+').map((o) => o[1]);
    added += plus.length;
    removed += minus.length;
    if (minus.length && plus.length) {
      revised++;
      const main = groupBySource(plus, origin)[0].src;
      tallyBlock(tally, plus, main, origin);
      out.push(`@@ ✏️ REVISED · ${plural(minus.length, 'old line')} → ${plural(plus.length, 'new line')} · new text ${fromText(plus, main, origin)} @@`);
      out.push(...minus.map((l) => `-${l}`), ...plus.map((l) => `+${l}`));
    } else if (minus.length) {
      out.push(`@@ ➖ REMOVED · ${plural(minus.length, 'line')} @@`, ...minus.map((l) => `-${l}`));
    } else {
      for (const b of groupBySource(plus, origin)) {
        tallyBlock(tally, b.lines, b.src, origin);
        out.push(`@@ ➕ ADDED · ${plural(b.lines.length, 'line')} · ${fromText(b.lines, b.src, origin)} @@`, ...b.lines.map((l) => `+${l}`));
      }
    }
  }
  return { text: out.join('\n'), tally, added, removed, revised };
}

// "🎫 JIRA-003 · 🔵 INV" -> { story: 'JIRA-003', step: 'INV' }; FINAL -> { story: null }
const parseSource = (s) => {
  const m = /🎫 (\S+) · \S+ (INV|DOM|AGG)/.exec(s);
  return m ? { story: m[1], step: m[2] } : { story: null, step: 'FINAL' };
};
const tallyText = (v) => `${plural(v.lines, 'line')}${v.reworded ? ` (${v.exact} exact, ${v.reworded} reworded)` : ''}`;

function finalSection(R) {
  const L = [];
  L.push('### ⭐ FINAL · the new instructions', '');
  if (!R.final.exists) {
    L.push('⏳ Pending: the coach builds this after the last training story.', '');
    return L;
  }
  const files = R.final.diff.map((d) => ({ d, ann: annotatedFile(R, d) }));
  L.push('The complete final version of every changed file, compared with what the agent uses today. Every change is marked **added**, **removed** or **revised**, with the training story it came from:', '');
  L.push('- **exact**: the same line first appeared in that story\'s instructions (INV, DOM or AGG);');
  L.push('- **reworded**: the coach edited a line from that story (half or more of the words are the same);');
  L.push('- **written in FINAL**: new text the coach wrote while combining the stories.', '');

  // where the lines came from, as a diagram
  const storyIds = R.tasks.map((t) => t.story);
  L.push('```mermaid', 'flowchart LR');
  L.push('  subgraph SRC["Where the lines came from"]', '    direction TB');
  storyIds.forEach((s, i) => L.push(`    S${i}["🎫 <b>${mm(s)}</b>"]`));
  L.push(`    SF["⭐ <b>FINAL</b><br/>the coach's own wording"]`);
  L.push('  end');
  L.push('  subgraph OUT["⭐ Final instructions"]', '    direction TB');
  files.forEach(({ d }, i) => L.push(`    F${i}["${mm(fileLabel(d))}"]`));
  L.push('  end');
  files.forEach(({ ann }, i) => {
    const per = new Map();
    for (const [src, v] of ann.tally) {
      const p = parseSource(src);
      const key = p.story ? `S${storyIds.indexOf(p.story)}` : 'SF';
      per.set(key, [...(per.get(key) || []), p.story ? `${STEP_ICON[p.step]} ${p.step} ${v.lines}` : `${v.lines} lines`]);
    }
    for (const [key, parts] of per) L.push(`  ${key} -->|"${mm(parts.join(' · '))}"| F${i}`);
  });
  L.push('  classDef story fill:#eff6ff,stroke:#2563eb,color:#0f172a', '  classDef fin fill:#fdf2f8,stroke:#db2777,color:#0f172a', '  classDef file fill:#ecfdf5,stroke:#059669,color:#0f172a');
  if (storyIds.length) L.push(`  class ${storyIds.map((_, i) => `S${i}`).join(',')} story`);
  L.push('  class SF fin');
  if (files.length) L.push(`  class ${files.map((_, i) => `F${i}`).join(',')} file`);
  L.push('```', '');

  if (R.final.notes) L.push('> [!NOTE]', `> 🧑‍🏫 **Coach:** ${firstPara(R.final.notes)}`, '');

  // one summary table
  L.push('| File | Change | ➕ Added | ➖ Removed | ✏️ Revised | Where the added lines came from |', '|---|---|:---:|:---:|:---:|---|');
  for (const { d, ann } of files) {
    const from = [...ann.tally.entries()].sort((a, b) => b[1].lines - a[1].lines).map(([s, v]) => `${s}: ${tallyText(v)}`).join('<br/>') || '–';
    L.push(`| \`${d.file}\` | ${icon(d.status)} ${d.status} | ${ann.added} | ${ann.removed} | ${ann.revised} | ${from} |`);
  }
  L.push('');
  L.push('**How to read the files below:** plain line = unchanged · 🟩 `+` = added · 🟥 `-` = removed · `@@ … @@` = what the next lines are, and where they came from.', '');

  // the complete files
  for (const { d, ann } of files) {
    const f = fence(ann.text);
    const head = `${icon(d.status)} \`${d.file}\` · complete final file · ➕ ${ann.added} added · ➖ ${ann.removed} removed · ✏️ ${ann.revised} revised`;
    if (isCode(d.file)) {
      L.push('<details>', `<summary><b>${esc(head.replace(/`/g, ''))}</b> · click to see the code</summary>`, '', `${f}diff`, ann.text, f, '', '</details>', '');
    } else {
      L.push(`#### ${head}`, '', `${f}diff`, ann.text, f, '');
    }
  }
  L.push('```powershell', `harness2 diff ${R.name}                                  # review`, `harness2 apply ${R.name} --dry-run                        # see what would be written`, `harness2 apply ${R.name} --branch poc/${R.name}-applied   # write it on a new branch`, '```', '');
  return L;
}

function section3(R) {
  const L = [];
  L.push('<a id="s3"></a>', '', '## 3 · 🔍 What changed in this project, story by story', '');
  L.push('For each training story: what the coach added at each step, with the **exact lines** (🟩 green = added, 🟥 red = removed), what the coach said, and what was kept. Then the final instructions and the scores.', '');

  for (const t of R.tasks) {
    const st = t.status === 'done' ? '✅ done' : t.status === 'running' ? '🔄 running' : '⏳ pending';
    L.push(`### 🎫 ${t.story} · ${t.title || t.id} · ${st}`, '');
    const dec = decisions(t.agg.notes);
    const n = (k) => dec.filter((d) => d.kind === k).length;
    const les = lesson(t.experience);
    const sec = (x) => (x && x.meta ? `${Math.round(x.meta.wall_s)} s` : '');
    const files = (diff) => (!diff ? 'pending' : !diff.length ? 'no change' : diff.map((d) => mm(fileLabel(d))).join('<br/>'));

    // 1) the story at a glance
    L.push('```mermaid', 'flowchart LR');
    L.push(`  B["⚪ <b>BASE</b><br/>old instructions<br/>${mm(t.baseJudged ? 'score ' + scoreTxt(t.baseJudged) : '')} · ${sec(t.base)}"]`);
    L.push(`  I["🔵 <b>INV</b> · a habit<br/>${files(t.inv.diff)}"]`);
    L.push(`  D["🟢 <b>DOM</b> · project knowledge<br/>${files(t.dom.diff)}"]`);
    L.push(`  A["🟣 <b>AGG</b> · ${mm(decisionWord(t.agg.notes) || 'pending')}<br/>✅ kept ${n('kept')} · ✏️ revised ${n('revised')} · ❌ dropped ${n('dropped')}<br/>${mm(t.judged ? 'score ' + scoreTxt(t.judged) : '')} · ${sec(t.agg)}"]`);
    L.push(`  LE["🟠 <b>LESSON</b><br/>${les ? `🟢 helped ${les.helped} · 🔴 hurt ${les.hurt}<br/>⚪ no effect ${les.none} · 🟡 confounded ${les.confounded}` : 'pending'}"]`);
    L.push('  B --> I & D', '  I & D --> A', '  A --> LE');
    L.push('  classDef base fill:#f1f5f9,stroke:#475569', '  classDef inv fill:#eff6ff,stroke:#2563eb', '  classDef dom fill:#ecfdf5,stroke:#059669', '  classDef agg fill:#f5f3ff,stroke:#7c3aed', '  classDef les fill:#fffbeb,stroke:#d97706');
    L.push('  class B base', '  class I inv', '  class D dom', '  class A agg', '  class LE les');
    L.push('```', '');

    // 2) the steps in one table
    L.push('| Step | Files changed | Time · cost · score |', '|---|---|---|');
    L.push(`| ⚪ **BASE** | old instructions, unchanged | ${timeCost(t.base)}${t.baseJudged ? ` · ${scoreDot(t.baseJudged)} ${scoreTxt(t.baseJudged)}` : ''} |`);
    L.push(`| 🔵 **INV** | ${filesList(t.inv.diff)} | ${timeCost(t.inv)} |`);
    L.push(`| 🟢 **DOM** | ${filesList(t.dom.diff)} | ${timeCost(t.dom)} |`);
    L.push(`| 🟣 **AGG** | ${filesList(t.agg.diff)} | ${timeCost(t.agg)}${t.judged ? ` · ${scoreDot(t.judged)} ${scoreTxt(t.judged)}` : ''} |`);
    L.push(`| 🟠 **LESSON** | 🟢 helped ${les ? les.helped : '–'} · 🔴 hurt ${les ? les.hurt : '–'} · ⚪ no effect ${les ? les.none : '–'} · 🟡 confounded ${les ? les.confounded : '–'} | ${les ? `confidence **${les.confidence || '?'}**` : '⏳'} |`);
    L.push('');

    // 3) INV and DOM: what the coach said, then the exact lines it added
    for (const [key, head] of [['inv', '🔵 INV · a habit (how the agent works, in any project)'], ['dom', '🟢 DOM · project knowledge (facts about this codebase)']]) {
      L.push(`#### ${head}`, '');
      if (t[key].notes) L.push('> [!NOTE]', `> 🧑‍🏫 **Coach:** ${firstPara(t[key].notes)}`, '');
      L.push(...exactChanges(t[key].diff));
    }

    // 4) AGG: what was kept, coloured
    L.push(`#### 🟣 AGG · ${decisionWord(t.agg.notes) || 'pending'}: what the coach kept`, '');
    if (dec.length) {
      L.push('```diff');
      for (const d of dec) L.push(`${DECISION[d.kind]}${d.what}`, ...(d.why ? [`                 why: ${d.why}`] : []), '');
      L.push('```', '');
    } else L.push(t.agg.diff ? '_The coach left no kept / dropped lines._' : '⏳ pending', '');
    if (t.agg.diff && t.agg.diff.length) {
      L.push('<details>', '<summary>📄 <b>Exact merged instructions (agg1)</b>: the text the agent used on its last try · click to open</summary>', '');
      L.push(...exactChanges(t.agg.diff));
      L.push('</details>', '');
    }

    // 5) LESSON: each change rated, coloured, then the note for the next story
    L.push('#### 🟠 LESSON · how each change was rated', '');
    if (les && les.items.length) {
      L.push('```diff');
      for (const it of les.items) L.push(`${(VERDICT.find(([re]) => re.test(it.verdict)) || [null, '  •             '])[1]}${it.component}`);
      L.push('```', '');
    }
    if (les && les.lesson) L.push('> [!TIP]', `> 🟠 **Note for the next story** (confidence ${les.confidence || '?'}): ${les.lesson}`, '');
    if (!les) L.push('⏳ pending', '');
  }

  // FINAL
  L.push(...finalSection(R));

  // JUDGE
  L.push('### ⚖️ JUDGE · training results', '');
  if (!R.tasks.some((t) => t.judged || t.baseJudged)) {
    L.push(`⏳ Pending: run \`harness2 judge ${R.name}\` and \`harness2 judge ${R.name} --bases\`.`, '');
  } else {
    L.push('| Story | ⚪ Old instructions | ⭐ New instructions |', '|---|:---:|:---:|');
    let bp = 0, bn = 0, fp = 0, fn = 0;
    for (const t of R.tasks) {
      L.push(`| ${t.story} | ${scoreDot(t.baseJudged)} ${scoreTxt(t.baseJudged)} | ${scoreDot(t.judged)} ${scoreTxt(t.judged)} |`);
      if (t.baseJudged) { bp += t.baseJudged.n_passed; bn += t.baseJudged.n_criteria; }
      if (t.judged) { fp += t.judged.n_passed; fn += t.judged.n_criteria; }
    }
    L.push(`| **Average** | **${bn ? ((bp / bn) * 100).toFixed(1) + '%' : '–'}** | **${fn ? ((fp / fn) * 100).toFixed(1) + '%' : '–'}** |`, '');
    const lines = [];
    for (const t of R.tasks) {
      for (const [lab, r] of [['old', t.baseJudged], ['new', t.judged]]) {
        for (const c of checks(r?.raw?.output_tail)) lines.push(`${c.ok ? '+ PASS' : '- FAIL'}  ${t.story} ${lab} · ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
      }
    }
    if (lines.length) L.push('<details>', '<summary>📄 <b>Every grader check</b> (🟩 PASS · 🟥 FAIL) · click to open</summary>', '', '```diff', ...lines, '```', '', '</details>', '');
  }

  // EVAL
  L.push('### 🧪 EVAL · old vs new on the unseen story', '');
  if (!R.evalRes) {
    L.push(`⏳ Pending: run \`harness2 eval ${R.name} --split test --only-tasks ${R.testTasks.map((t) => t.id).join(',') || '<test-task>'} --repeat 3\`.`, '');
  } else {
    L.push('| Task | ⚪ Old instructions | ⭐ New instructions | Old: time · cost | New: time · cost |', '|---|:---:|:---:|:---:|:---:|');
    for (const [task, r] of Object.entries(R.evalRes.tasks || {})) {
      const runs = (arm) => (r[arm]?.runs || []).map((x) => `${x.n_passed}/${x.n_criteria}`).join(' · ');
      const avg = (arm, k) => { const l = (R.evalRuns[task]?.[arm] || []).map((x) => x.meta?.[k]).filter((x) => x != null); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };
      L.push(`| \`${task}\` | **${Math.round((r.start?.mean ?? 0) * 100)}%** (${runs('start')}) | **${Math.round((r.consolidated?.mean ?? 0) * 100)}%** (${runs('consolidated')}) | ${secs(avg('start', 'wall_s'))} · ${usd(avg('start', 'cost_usd'))} | ${secs(avg('consolidated', 'wall_s'))} · ${usd(avg('consolidated', 'cost_usd'))} |`);
    }
    const m0 = R.evalRes.mean?.start, m1 = R.evalRes.mean?.consolidated;
    L.push('');
    const diffPts = m0 != null && m1 != null ? Math.round((m1 - m0) * 100) : null;
    L.push(diffPts == null ? '' : diffPts > 0 ? `> [!TIP]\n> The new instructions scored **${diffPts} points higher** on a story they never saw.` : diffPts < 0 ? `> [!CAUTION]\n> The new instructions scored **${-diffPts} points lower**. Do not apply them as they are.` : `> [!NOTE]\n> **Same score.** The grader cannot see a difference; compare the time and cost above before deciding.`, '');
  }
  return L.join('\n');
}

// ---------------------------------------------------------------------------------------------
function generate(name, outFile) {
  const R = loadRun(name);
  const md = [header(R), section1(R), section2(R), section3(R), ''].join('\n');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const out = outFile || path.join(OUT_DIR, `${name}.md`);
  fs.writeFileSync(out, md.replace(/\n{3,}/g, '\n\n'), 'utf8');
  return out;
}

function latestRun() {
  return dirs(RUNS)
    .filter((d) => exists(path.join(RUNS, d, 'run.json')) || exists(path.join(RUNS, d, 'events.jsonl')))
    .map((d) => {
      const p = exists(path.join(RUNS, d, 'events.jsonl')) ? path.join(RUNS, d, 'events.jsonl') : path.join(RUNS, d, 'run.json');
      return { d, t: fs.statSync(p).mtimeMs };
    })
    .sort((a, b) => b.t - a.t)[0]?.d;
}

module.exports = { generate, latestRun, RUNS };

if (require.main === module) {
  const args = process.argv.slice(2);
  const names = args.includes('--all') ? dirs(RUNS).filter((d) => exists(path.join(RUNS, d, 'run.json'))) : [args.find((a) => !a.startsWith('--')) || latestRun()];
  if (!names[0]) { console.error('No Harness² run found in .harness2/runs/.'); process.exit(1); }
  for (const n of names) console.log(`Report: ${path.relative(ROOT, generate(n))}`);
}
