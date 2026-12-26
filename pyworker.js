/* Runs Python in the browser for the website version: Pyodide (real CPython) plus runner.py.
   The page stops this worker when code takes too long, so an infinite loop never freezes the page. */
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";
let runJob;
const start = (async () => {
  importScripts(PYODIDE + "pyodide.js");
  const [py, source] = await Promise.all([
    loadPyodide({ indexURL: PYODIDE }),
    fetch("runner.py").then(r => { if (!r.ok) throw new Error("runner.py: HTTP " + r.status); return r.text(); })]);
  const runner = py.toPy({ __name__: "runner" });
  py.runPython(source, { globals: runner, filename: "runner.py" });
  runJob = runner.get("in_browser");
  postMessage({ kind: "ready", version: py.runPython("import sys; sys.version.split()[0]") });
})().catch(e => postMessage({ kind: "failed", why: String(e) }));
onmessage = async e => {
  await start;
  try {
    runJob(e.data, (kind, a, b) => postMessage(kind === "timer" ? { kind, phase: a, seconds: b } : { kind, result: a }));
  } catch (err) { postMessage({ kind: "crashed" }); }
};
