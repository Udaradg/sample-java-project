#!/usr/bin/env node
/**
 * Security Tester — Static Scanner (deterministic)
 *
 * Complements the executed security test cases with a rule-based scan:
 *   - diff rules     run on every line the change ADDED      -> the change's own findings (scored)
 *   - posture rules  run on HEAD configuration/security code -> the application as it was (info only)
 *   - dependencies   every dependency the change added (from 05b execution.json) -> info finding
 * Rules live in ../rules.json. Writes .github/.pipeline-context/test-exec/<id>/security-scan.json.
 *
 * Usage:
 *   node scripts/scan-security.js --story JIRA-001
 *   node scripts/scan-security.js --all
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ctx = require('../../05a-test-scope-planner/scripts/lib/test-context');

const RULES_FILE = path.resolve(__dirname, '..', 'rules.json');
const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];

function usage() {
  console.log(`Security Tester — Static Scanner

  node scripts/scan-security.js --story <ID>
  node scripts/scan-security.js --all`);
}

function compile(rule, flags) {
  return { ...rule, filesRe: new RegExp(rule.files, 'i'), patternRe: new RegExp(rule.pattern, flags) };
}

function trackedFiles() {
  const r = ctx.git(['ls-files']);
  return r.status === 0 ? r.stdout.split(/\r?\n/).filter(Boolean) : [];
}

function scanOne(change) {
  const id = change.id;
  if (!change.eligible) return { id, refused: true, reason: `Development report Status is "${change.status}".` };
  const rules = JSON.parse(fs.readFileSync(RULES_FILE, 'utf8'));
  const diffRules = rules.diff_rules.map((r) => compile(r, 'i'));
  const postureRules = rules.posture_rules.map((r) => compile(r, 'im'));

  const diffText = fs.readFileSync(change.diffFile, 'utf8');
  const diffFiles = ctx.parseUnifiedDiff(diffText);
  const findings = [];
  for (const f of diffFiles) {
    if (f.status === 'deleted') continue;
    for (const rule of diffRules) {
      if (!rule.filesRe.test(f.path)) continue;
      if (rule.exclude && f.path.includes(rule.exclude)) continue;
      for (const a of f.added) {
        if (!rule.patternRe.test(a.text)) continue;
        findings.push({
          rule: rule.id, title: rule.title, severity: rule.severity, file: f.path, line: a.line,
          snippet: a.text.trim().slice(0, 200), message: rule.message, fix: rule.fix,
        });
      }
    }
  }

  const execution = ctx.readJson(ctx.workFile(id, 'execution'));
  if (execution && execution.fingerprint === ctx.diffFingerprint(change) && execution.dependencies) {
    for (const dep of execution.dependencies.added || []) {
      findings.push({
        rule: rules.dependency_rule.id, title: rules.dependency_rule.title, severity: rules.dependency_rule.severity,
        file: 'pom.xml', line: null, snippet: dep, message: rules.dependency_rule.message, fix: 'Run a dependency vulnerability scan for this artifact.',
      });
    }
  }

  const preexisting = [];
  const files = trackedFiles();
  for (const rule of postureRules) {
    for (const file of files.filter((p) => rule.filesRe.test(p))) {
      const text = ctx.headFileText(file);
      if (!text) continue;
      const normalized = ctx.normalizeEol(text);
      const m = rule.patternRe.exec(normalized);
      if (!m) continue;
      const line = normalized.slice(0, m.index).split('\n').length;
      preexisting.push({ rule: rule.id, title: rule.title, severity: rule.severity, file, line, snippet: m[0].trim().replace(/\s+/g, ' ').slice(0, 160), message: rule.message });
    }
  }

  const bySeverity = (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity);
  findings.sort(bySeverity);
  preexisting.sort(bySeverity);
  const counts = {};
  findings.forEach((f) => { counts[f.severity] = (counts[f.severity] || 0) + 1; });

  const record = {
    generatedAt: new Date().toISOString(),
    story_id: id,
    fingerprint: ctx.diffFingerprint(change),
    rules_file: ctx.rel(RULES_FILE),
    rules_applied: { diff: diffRules.length, posture: postureRules.length },
    dependencies_checked: Boolean(execution && execution.dependencies && execution.dependencies.captured),
    new: findings,
    preexisting,
    counts,
  };
  ctx.writeJson(ctx.workFile(id, 'securityScan'), record);
  return record;
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help) return usage();
  const targets = ctx.resolveTargets(args);
  if (!targets.length) { console.log('No changes with a captured diff.'); return; }
  let failed = 0;
  for (const change of targets) {
    try {
      const r = scanOne(change);
      if (r.refused) { console.log(`${r.id} — REFUSED: ${r.reason}`); failed += 1; continue; }
      console.log(`${r.story_id} — ${r.new.length} finding(s) in the change ${JSON.stringify(r.counts)}, ${r.preexisting.length} pre-existing posture note(s) -> ${ctx.rel(ctx.workFile(r.story_id, 'securityScan'))}`);
    } catch (err) {
      failed += 1;
      console.error(`${change.id} — FAILED: ${err.message}`);
    }
  }
  if (failed) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Security scan failed:', err.message); process.exit(1); }
