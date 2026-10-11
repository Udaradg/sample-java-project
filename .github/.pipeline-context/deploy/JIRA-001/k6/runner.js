// Stage-06 k6 runner. Static: it interprets load-plan.json and k6-config.json written by run-deploy.js.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import encoding from 'k6/encoding';
import { Counter, Rate } from 'k6/metrics';

const plan = JSON.parse(open('/work/load-plan.json'));
const cfg = JSON.parse(open('/work/k6-config.json'));

const serverErrors = new Counter('server_errors');
const transportErrors = new Counter('transport_errors');
const unexpectedStatus = new Rate('unexpected_status');
const AUTH = `Basic ${encoding.b64encode(`${cfg.username}:${cfg.password}`)}`;
const MAX_FAILURE_SAMPLES_PER_VU = 3;
let failureSamples = 0;

function buildOptions() {
  const summaryTrendStats = ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'];
  if (cfg.mode === 'smoke') {
    return {
      scenarios: { smoke: { executor: 'per-vu-iterations', vus: 1, iterations: 1, exec: 'smoke', maxDuration: '2m' } },
      summaryTrendStats,
    };
  }
  const b = cfg.budgets;
  const scenarios = {};
  const thresholds = {
    http_req_duration: [`p(95)<${b.p95_ms}`, `p(99)<${b.p99_ms}`],
    http_reqs: [`rate>=${b.min_rps}`],
    server_errors: [`count<=${b.max_server_errors}`],
    transport_errors: [`count<=${b.max_transport_errors}`],
    unexpected_status: [`rate<=${b.max_unexpected_status_rate}`],
  };
  for (const flow of plan.flows) {
    const target = cfg.vus[flow.name];
    scenarios[flow.name] = {
      executor: 'ramping-vus',
      exec: 'load',
      startVUs: 0,
      stages: [
        { duration: `${cfg.ramp_up_seconds}s`, target },
        { duration: `${cfg.steady_seconds}s`, target },
        { duration: `${cfg.ramp_down_seconds}s`, target: 0 },
      ],
      gracefulRampDown: '10s',
    };
    thresholds[`http_req_duration{scenario:${flow.name}}`] = [`p(95)<${b.p95_ms}`, `p(99)<${b.p99_ms}`];
    thresholds[`http_reqs{scenario:${flow.name}}`] = ['count>=0'];
    thresholds[`server_errors{scenario:${flow.name}}`] = [`count<=${b.max_server_errors}`];
    thresholds[`unexpected_status{scenario:${flow.name}}`] = [`rate<=${b.max_unexpected_status_rate}`];
  }
  return { scenarios, thresholds, summaryTrendStats };
}

export const options = buildOptions();

function render(value, vars) {
  if (typeof value === 'string') return value.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  if (Array.isArray(value)) return value.map((v) => render(v, vars));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = render(v, vars);
    return out;
  }
  return value;
}

function queryString(query) {
  const parts = Object.entries(query || {}).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

function report(kind, payload) {
  console.log(`${kind} ${JSON.stringify(payload)}`);
}

function runFlow(flow, phase) {
  const vars = { run: cfg.run_prefix };
  for (let i = 0; i < flow.steps.length; i += 1) {
    const step = flow.steps[i];
    vars.uniq = `${cfg.run_prefix}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}-${i}`;
    const path = render(step.path, vars);
    const url = `${cfg.base_url}${path}${queryString(render(step.query, vars))}`;
    const headers = { Accept: 'application/json' };
    if (step.auth !== false) headers.Authorization = AUTH;
    let body = null;
    if (step.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(render(step.body, vars));
    }
    const tags = { flow: flow.name, step: step.name };
    const res = http.request(step.method, url, body, {
      headers, tags, responseCallback: http.expectedStatuses(...step.expect_status),
    });
    if (res.status === 0) transportErrors.add(1, tags);
    else if (res.status >= 500) serverErrors.add(1, tags);
    const ok = step.expect_status.includes(res.status);
    unexpectedStatus.add(!ok, tags);
    check(res, { [`${flow.name}/${step.name}`]: () => ok });

    const sample = {
      phase, flow: flow.name, step: step.name, method: step.method, path,
      status: res.status, expected: step.expect_status, ms: Math.round(res.timings.duration),
      error: res.error || null, body: res.body ? String(res.body).slice(0, 600) : null,
    };
    if (phase === 'smoke') report('SMOKE_RESULT', { ...sample, ok });
    else if (!ok && failureSamples < MAX_FAILURE_SAMPLES_PER_VU) { failureSamples += 1; report('LOAD_FAILURE', sample); }

    if (!ok) return;
    for (const [name, jsonPath] of Object.entries(step.capture || {})) {
      let value = null;
      try { value = res.json(jsonPath); } catch (e) { value = null; }
      if (value === null || value === undefined) {
        if (phase === 'smoke') report('SMOKE_RESULT', { ...sample, ok: false, capture_failed: `${name} <- ${jsonPath}` });
        return;
      }
      vars[name] = value;
    }
  }
}

export function smoke() {
  for (const flow of plan.flows) runFlow(flow, 'smoke');
}

export function load() {
  const flow = plan.flows.find((f) => f.name === exec.scenario.name);
  if (flow) runFlow(flow, 'load');
}

export function handleSummary(data) {
  return { [`/work/${cfg.summary_file}`]: JSON.stringify(data, null, 1) };
}
