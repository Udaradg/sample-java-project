/**
 * Test Executor — parsers for the files Maven leaves behind: surefire XML, JaCoCo XML,
 * `mvn dependency:tree` output and the optional test-metrics JSON that performance tests write.
 * Pure functions over text; nothing here decides a verdict.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const RANK = { PASS: 0, SKIPPED: 1, FAIL: 2, ERROR: 3 };

function decodeXml(s) {
  return String(s || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

function attrs(text) {
  const out = {};
  const re = /([\w:-]+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = decodeXml(m[2]);
  return out;
}

/**
 * Every <testcase> in target/surefire-reports/TEST-*.xml, keyed `<classname>#<name>`.
 * A class-level failure (e.g. a container that would not start) has an empty name and is keyed
 * `<classname>#<class>`.
 */
function parseSurefireDir(dir) {
  const results = {};
  if (!fs.existsSync(dir)) return { results, files: 0 };
  const files = fs.readdirSync(dir).filter((f) => /^TEST-.+\.xml$/.test(f));
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const re = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
    let m;
    while ((m = re.exec(text))) {
      const a = attrs(m[1]);
      const body = m[2] || '';
      let status = 'PASS';
      let message = null;
      const failure = /<failure\b([^>]*)/.exec(body);
      const error = /<error\b([^>]*)/.exec(body);
      const skipped = /<skipped\b([^>]*)/.exec(body);
      if (error) { status = 'ERROR'; const e = attrs(error[1]); message = e.message || e.type || 'error'; }
      else if (failure) { status = 'FAIL'; const e = attrs(failure[1]); message = e.message || e.type || 'failure'; }
      else if (skipped) { status = 'SKIPPED'; const e = attrs(skipped[1]); message = e.message || 'skipped'; }
      const key = `${a.classname}#${a.name || '<class>'}`;
      const prev = results[key];
      if (!prev || RANK[status] > RANK[prev.status]) {
        results[key] = { status, message: message ? message.slice(0, 600) : null, time: Number(a.time) || 0 };
      }
    }
  }
  return { results, files: files.length };
}

/**
 * Result of one test method (worst of its parameterized/repeated invocations), or null when it
 * never ran. A class-level error counts against every method of that class.
 */
function lookupResult(results, fqcn, method) {
  const matches = [];
  for (const [key, value] of Object.entries(results || {})) {
    const hash = key.lastIndexOf('#');
    const cls = key.slice(0, hash);
    const name = key.slice(hash + 1);
    if (cls !== fqcn) continue;
    if (name === method || name.startsWith(`${method}(`) || name.startsWith(`${method}[`) || name.startsWith(`${method} `)) matches.push(value);
  }
  const classLevel = results ? results[`${fqcn}#<class>`] : null;
  if (!matches.length) return classLevel ? { status: classLevel.status, message: classLevel.message, time: 0 } : null;
  const worst = matches.reduce((w, r) => (RANK[r.status] > RANK[w.status] ? r : w));
  const allSkipped = matches.every((r) => r.status === 'SKIPPED');
  if (allSkipped) return { status: 'SKIPPED', message: worst.message, time: 0 };
  if (worst.status === 'SKIPPED') return { status: 'PASS', message: null, time: matches.reduce((s, r) => s + r.time, 0) };
  return { status: worst.status, message: worst.message, time: matches.reduce((s, r) => s + r.time, 0) };
}

/** JaCoCo XML -> Map("com/example/Foo.java" -> Map(line -> { mi, ci })). */
function parseJacocoXml(text) {
  const files = new Map();
  if (!text) return files;
  const pkgRe = /<package name="([^"]+)">([\s\S]*?)<\/package>/g;
  let p;
  while ((p = pkgRe.exec(text))) {
    const srcRe = /<sourcefile name="([^"]+)">([\s\S]*?)<\/sourcefile>/g;
    let s;
    while ((s = srcRe.exec(p[2]))) {
      const lines = new Map();
      const lineRe = /<line nr="(\d+)" mi="(\d+)" ci="(\d+)"/g;
      let l;
      while ((l = lineRe.exec(s[2]))) lines.set(Number(l[1]), { mi: Number(l[2]), ci: Number(l[3]) });
      files.set(`${p[1]}/${s[1]}`, lines);
    }
  }
  return files;
}

/** Coverage of the lines the change added to src/main/java, from JaCoCo line data. */
function changedLineCoverage(jacocoFiles, diffFiles) {
  const out = { files: [], executable: 0, covered: 0, percent: null };
  for (const f of diffFiles) {
    if (f.status === 'deleted' || !/^src\/main\/java\/.+\.java$/.test(f.path)) continue;
    const key = f.path.replace(/^src\/main\/java\//, '');
    const lines = jacocoFiles.get(key);
    const row = { path: f.path, executable: 0, covered: 0, uncovered: [] };
    if (lines) {
      for (const a of f.added) {
        const data = lines.get(a.line);
        if (!data) continue;
        row.executable += 1;
        if (data.ci > 0) row.covered += 1;
        else row.uncovered.push(a.line);
      }
    }
    if (row.executable) out.files.push(row);
    out.executable += row.executable;
    out.covered += row.covered;
  }
  out.percent = out.executable ? Math.round((out.covered / out.executable) * 1000) / 10 : null;
  return out;
}

/** `mvn dependency:tree -DoutputFile=...` -> Set of "group:artifact:type:version:scope". */
function parseDependencyTree(text) {
  const set = new Set();
  const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim());
  lines.slice(1).forEach((l) => {
    const coord = l.replace(/^[|+\\\-\s]+/, '').trim();
    if (/^[\w.-]+:[\w.-]+:/.test(coord)) set.add(coord.replace(/\s.*$/, ''));
  });
  return set;
}

function diffDependencySets(before, after) {
  return {
    added: [...after].filter((d) => !before.has(d)).sort(),
    removed: [...before].filter((d) => !after.has(d)).sort(),
  };
}

/** JSON files performance/reliability tests drop into target/test-metrics/ (see 05e reference.md). */
function readMetrics(dir) {
  const metricsDir = path.join(dir, 'target', 'test-metrics');
  if (!fs.existsSync(metricsDir)) return [];
  const out = [];
  for (const f of fs.readdirSync(metricsDir).filter((x) => x.endsWith('.json'))) {
    try {
      const m = JSON.parse(fs.readFileSync(path.join(metricsDir, f), 'utf8'));
      if (m && typeof m.name === 'string' && typeof m.value === 'number') {
        out.push({
          name: m.name,
          value: m.value,
          unit: m.unit || '',
          lowerIsBetter: m.lowerIsBetter !== false,
          budget: typeof m.budget === 'number' ? m.budget : null,
          test: m.test || null,
        });
      }
    } catch (err) {
      out.push({ name: f, value: NaN, unit: '', invalid: err.message });
    }
  }
  return out;
}

module.exports = {
  parseSurefireDir,
  lookupResult,
  parseJacocoXml,
  changedLineCoverage,
  parseDependencyTree,
  diffDependencySets,
  readMetrics,
};
