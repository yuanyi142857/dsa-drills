/* The website version has no local server. This file does the work of dsa_drills.py in the browser:
   it runs, traces and checks code through pyworker.js. The answers have the same shape as the server's. */
const LOAD_LIMIT = 3, RUN_LIMIT = 4, TEST_LIMIT = 3, TRACE_LIMIT = 8, TRACE_MAX = 1000;  // seconds, steps
/* Python in a browser is several times slower than on the Mac itself, so speed tests get more time. */
const SPEED_LIMIT = 1.5;
const NO_PYTHON = "Python couldn't load. Check your internet connection, then try again. What you typed is still here.";

let helpers = "", onStatus = () => {}, ready = null, queue = Promise.resolve();

function boot() {
  const w = new Worker("pyworker.js");
  ready = new Promise((ok, no) => {
    w.onmessage = ({ data: m }) => m.kind === "ready" ? ok({ w, version: m.version }) : no(new Error(m.why));
    w.onerror = () => no(new Error("worker"));
  });
  ready.then(r => onStatus(r.version), () => { w.terminate(); ready = null; onStatus(null); });
}

function job(w, spec) {
  return new Promise(done => {
    let phase = "load", clock = null;
    const end = (r, stop) => {
      clearTimeout(clock); w.onmessage = w.onerror = null;
      if (stop) { w.terminate(); boot(); }  // a stopped worker is gone: get the next one ready
      done(r);
    };
    const blank = () => ({ phase, out: "", steps: [] });
    const crashed = () => end({ ...blank(), err: "Python stopped unexpectedly while running your code." }, true);
    w.onerror = crashed;
    w.onmessage = ({ data: m }) => {
      if (m.kind === "timer") {
        phase = m.phase; clearTimeout(clock);
        if (m.seconds) clock = setTimeout(() => end({ ...blank(), timeout: true }, true), m.seconds * 1000);
      } else if (m.kind === "result") { const r = JSON.parse(m.result); end(r, !!r.capped); }
      else crashed();
    };
    w.postMessage(JSON.stringify(spec));
  });
}
/* One job at a time, in order. */
function execute(mode, code, expr, limit, extra) {
  const next = queue.then(async () => {
    if (!ready) boot();
    let py; try { py = await ready; } catch (e) { return { phase: "load", out: "", steps: [], err: NO_PYTHON, offline: true }; }
    return job(py.w, { mode, code, expr, limit, load_limit: LOAD_LIMIT, helpers, max_steps: TRACE_MAX, ...extra });
  });
  queue = next.catch(() => {});
  return next;
}

export const settings = { traceMax: TRACE_MAX, speedLimit: SPEED_LIMIT };
export function start(helperCode, status) { helpers = helperCode; onStatus = status; boot(); }

export async function run(code, expr) {
  const r = await execute("run", code, expr, RUN_LIMIT);
  if (r.timeout) r.err = `Stopped after ${r.phase === "load" ? LOAD_LIMIT : RUN_LIMIT} seconds. This usually means an infinite loop — check that every while loop's condition can become false.`;
  return { out: r.out, val: r.val ?? null, err: r.err ?? null };
}
export async function trace(code, expr) {
  const r = await execute("trace", code, expr, TRACE_LIMIT);
  if (r.timeout) r.err = `Stopped after ${r.phase === "load" ? LOAD_LIMIT : TRACE_LIMIT} seconds — likely an infinite loop.`;
  return { steps: r.steps, out: r.out, ret: r.val ?? null, err: r.err ?? null, capped: !!r.capped };
}
/* Calls onRow with the broken rules, then with one result per test (or one load error). */
export async function check(tests, part, code, onRow) {
  const rules = await execute("rules", code, "", 0, { rules: part.rules });
  if (rules.offline) return onRow({ load_err: NO_PYTHON, offline: true });
  onRow({ rules });
  for (const [i, t] of tests.entries()) {
    const r = await execute("test", code, t.call, t.perf ? SPEED_LIMIT : TEST_LIMIT, { expect: t.expect, cpu: !!t.perf });
    if (r.phase === "load") return onRow({ load_err: r.err || `Your code ran for ${LOAD_LIMIT} seconds before any test started — is there an infinite loop at the top level?`, offline: !!r.offline });
    const res = { ok: !!r.ok };
    if (r.timeout) res.timeout = true;
    else if (r.err) res.err = r.err.replace("(in the Try line)", "(in the test)");
    else res.got = r.val.length > 600 ? r.val.slice(0, 600) + " ..." : r.val;
    onRow({ i, res });
  }
}
