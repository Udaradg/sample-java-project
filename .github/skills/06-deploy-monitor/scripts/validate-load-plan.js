#!/usr/bin/env node
/**
 * Validates the agent-authored load plan before anything is deployed: schema, diff fingerprint,
 * coverage of every changed endpoint, and data safety on the reused database (mutations only on rows
 * the flow created, every POST cleanable). Writes plan-check.json; run-deploy.js refuses an invalid
 * or since-edited plan.
 *
 *   node scripts/validate-load-plan.js --story JIRA-001
 */
'use strict';
const d = require('./lib/deploy');

const { ctx } = d;
const PLACEHOLDER = /\{\{(\w+)\}\}/g;
const BUILTIN_VARS = new Set(['run', 'uniq']);

const normalizePath = (p) => p.split('?')[0].replace(/\{\{\w+\}\}|\{\w+\}/g, '{}').replace(/\/+$/, '');
const snakeToCamel = (s) => s.replace(/_([a-z0-9])/g, (m, c) => c.toUpperCase());

function placeholders(value, out = []) {
  if (typeof value === 'string') for (const m of value.matchAll(PLACEHOLDER)) out.push(m[1]);
  else if (Array.isArray(value)) value.forEach((v) => placeholders(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => placeholders(v, out));
  return out;
}

function validate(id) {
  const errors = [];
  const warnings = [];
  const change = ctx.resolveChange(id);
  const fingerprint = ctx.diffFingerprint(change);
  const plan = ctx.readJson(d.workFile(id, 'plan'));
  if (!plan) throw new Error(`No ${ctx.rel(d.workFile(id, 'plan'))} — write it per templates/load-plan.schema.json.`);
  const scope = ctx.readJson(d.workFile(id, 'scope'));
  if (!scope || scope.fingerprint !== fingerprint) errors.push('scope.json is missing or stale — run collect-deploy-scope.js first.');

  errors.push(...ctx.validateSchema(plan, ctx.readJson(d.PLAN_SCHEMA)));
  if (plan.story_id !== id) errors.push(`story_id is ${plan.story_id}, expected ${id}.`);
  if (plan.fingerprint !== fingerprint) errors.push(`fingerprint ${plan.fingerprint} does not match the current diff ${fingerprint}.`);

  const flows = Array.isArray(plan.flows) ? plan.flows : [];
  const flowNames = new Set();
  const postFields = new Map();
  const exercised = new Set();
  for (const flow of flows) {
    if (flowNames.has(flow.name)) errors.push(`flow name "${flow.name}" is used twice.`);
    flowNames.add(flow.name);
    const stepNames = new Set();
    const captured = new Set();
    const createdVars = new Set();
    for (const step of flow.steps || []) {
      const at = `${flow.name}/${step.name}`;
      if (stepNames.has(step.name)) errors.push(`${at}: step name used twice in the flow.`);
      stepNames.add(step.name);
      if (typeof step.path === 'string' && (/^\/\//.test(step.path) || /:\/\//.test(step.path) || step.path.includes('..'))) {
        errors.push(`${at}: path must be a plain path on the deployed app (no scheme, host or "..").`);
      }
      for (const name of placeholders([step.path, step.query, step.body])) {
        if (!BUILTIN_VARS.has(name) && !captured.has(name)) errors.push(`${at}: {{${name}}} is not run, uniq or a variable captured by an earlier step.`);
      }
      if (step.method === 'POST' && step.body) {
        const uniqFields = Object.entries(step.body).filter(([, v]) => typeof v === 'string' && v.startsWith('{{uniq}}')).map(([k]) => k);
        if (!uniqFields.length) errors.push(`${at}: a POST body needs at least one value starting with {{uniq}} so its rows can be cleaned up.`);
        uniqFields.forEach((f) => postFields.set(f, at));
      }
      if (['PUT', 'PATCH', 'DELETE'].includes(step.method)) {
        const used = placeholders(step.path);
        if (!used.some((v) => createdVars.has(v))) {
          errors.push(`${at}: ${step.method} may only target a row this flow created — its path must use a variable captured from an earlier POST in the same flow.`);
        }
      }
      for (const name of Object.keys(step.capture || {})) {
        captured.add(name);
        if (step.method === 'POST') createdVars.add(name);
      }
      if (step.method && step.path) exercised.add(`${step.method} ${normalizePath(step.path)}`);
    }
  }

  const cleanup = Array.isArray(plan.cleanup) ? plan.cleanup : [];
  if (postFields.size && !cleanup.length) errors.push('the plan creates rows (POST) but has no cleanup entries — the database volume is reused.');
  for (const c of cleanup) {
    if (!postFields.has(snakeToCamel(c.column))) {
      errors.push(`cleanup ${c.table}.${c.column}: no POST body sets "${snakeToCamel(c.column)}" to a {{uniq}}-prefixed value, so this column cannot identify this run's rows.`);
    }
  }

  const excluded = new Set((plan.not_load_tested || []).map((n) => {
    const [verb, ...rest] = n.endpoint.split(' ');
    return `${verb} ${normalizePath(rest.join(' '))}`;
  }));
  const coverage = [];
  for (const e of (scope && scope.endpoints) || []) {
    if (!e.changed && !e.isNew) continue;
    const key = `${e.verb} ${normalizePath(e.path)}`;
    const state = exercised.has(key) ? 'load-tested' : excluded.has(key) ? 'excluded' : 'missing';
    coverage.push({ endpoint: `${e.verb} ${e.path}`, state });
    if (state === 'missing') errors.push(`changed endpoint ${e.verb} ${e.path} is neither exercised by a step nor listed in not_load_tested.`);
  }
  if (scope && !scope.endpoints.length) warnings.push('no endpoint facts from stage 05 — changed-endpoint coverage could not be checked.');

  return {
    generatedAt: new Date().toISOString(),
    story_id: id,
    fingerprint,
    plan_fingerprint: d.fileFingerprint(d.workFile(id, 'plan')),
    valid: errors.length === 0,
    errors,
    warnings,
    coverage,
  };
}

function main() {
  const args = ctx.parseArgs(process.argv.slice(2));
  if (args.help || !args.story) { console.log('node scripts/validate-load-plan.js --story <ID>'); return; }
  const check = validate(ctx.resolveChange(args.story).id);
  ctx.writeJson(d.workFile(check.story_id, 'planCheck'), check);
  console.log(`${check.story_id} — load plan ${check.valid ? 'VALID' : 'INVALID'}`);
  check.coverage.forEach((c) => console.log(`  ${c.state.padEnd(12)} ${c.endpoint}`));
  check.errors.forEach((e) => console.log(`  ERROR   ${e}`));
  check.warnings.forEach((w) => console.log(`  warning ${w}`));
  if (!check.valid) process.exitCode = 1;
}

try { main(); } catch (err) { console.error('Validation failed:', err.message); process.exit(1); }
