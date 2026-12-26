/* Web fonts are optional: added from here so a slow or missing connection never holds up the page. */
document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@600;700&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap" }));

/* ---------- the local Python server (dsa_drills.py) ---------- */
const OFFLINE = "Can't reach the local server. Start dsa_drills.py again, then retry — what you typed is still here.";
async function send(path, body, keepalive) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json", "X-DSA-Drills": "1" }, body: JSON.stringify(body), keepalive: !!keepalive });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r;
}
const api = (path, body) => send(path, body).then(r => r.json());
const getJSON = path => fetch(path).then(r => { if (!r.ok) throw new Error(path + ": HTTP " + r.status); return r.json(); });

/* On your Mac, dsa_drills.py answers /api. On a plain website (Vercel) nothing does, so online.js runs
   Python in the browser and progress is kept in this browser only. */
const first = await fetch("/api/state");
if (!first.ok && first.status !== 404) throw new Error("HTTP " + first.status);
const LOCAL = first.ok;
const ONLINE = LOCAL ? null : await import("./online.js");
const [DATA, WHY] = await Promise.all([LOCAL ? api("/api/data") : getJSON("problems.json").then(d => ({ ...d, ...ONLINE.settings })), getJSON("explanations.json")]);
const PROBLEMS = DATA.problems;
const N = PROBLEMS.length;
const NC = DATA.nc;
const LEVELS = ["", "Arrays and Hashing", "Two Pointers and Sliding Window", "Stacks and Queues", "Binary Search", "Linked Lists", "Recursion and Backtracking", "Trees and Heaps", "Graphs", "Dynamic Programming", "Sorting Algorithms", "Intervals and Greedy", "Grids and Strings", "Heaps in Depth", "Tries", "Union-Find", "Weighted Graphs", "Bit Manipulation", "Dynamic Programming in Depth", "Design Challenges", "Arrays and Windows II", "Sorting and Stacks II", "Binary Search II", "Linked Lists II", "Trees II", "Heaps, Tries and Backtracking II", "Graphs II", "Greedy, Intervals and Math II", "Dynamic Programming II"];
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = {}; PROBLEMS.forEach(p => byId[p.id] = p);
const pk = (p, part) => p.id + part.key;
const TOTAL_PARTS = PROBLEMS.reduce((a, p) => a + p.parts.length, 0);

/* ---------- reference tables ---------- */
const HELP = [
  ["Node", "Node(3, next)", "A linked-list node with .val and .next"],
  ["build_list", "build_list([1, 2, 3])", "Makes a linked list and returns its head"],
  ["to_list", "to_list(head)", "Turns a linked list back into a Python list"],
  ["make_cycle", "make_cycle([1, 2, 3], 0)", "A list whose last node points back to position 0"],
  ["node_ids", "node_ids(head)", "The set of node identities — used to check you relinked nodes"],
  ["TreeNode", "TreeNode(8, left, right)", "A tree node with .val, .left and .right"],
  ["build_tree", "build_tree([8, 3, 10, None, 6])", "Builds a tree from level-order values (None = no child)"],
  ["inorder_vals", "inorder_vals(root)", "The tree's values in inorder"],
  ["valid_topo", "valid_topo(order, rules)", "True if an order obeys every (before, after) rule"]];
const SYN = [
  ["List", "nums = [4, 7, 1]", "Items in order; nums[i] reads any position instantly"],
  ["Dictionary", "counts = {}", "Maps a key to a value; lookup is instant on average"],
  ["Dictionary default", "counts.get(x, 0)", "The value for x, or 0 if x isn't a key yet"],
  ["Set", "seen = set()", "Unique items; x in seen is instant"],
  ["Zip", "for n, k in zip(names, needs):", "Walks two lists side by side, one item from each per pass; stops when the shorter list runs out"],
  ["Zip into pairs", "[[n, k] for n, k in zip(names, needs)]", "One list of [name, need] pairs, so each person and their count move together"],
  ["Zip to dictionary", "dict(zip(names, needs))", "Two lists become key → value: {'Ana': 2, 'Ben': 1}"],
  ["Stack", "stack.append(x)  stack.pop()", "Last in, first out"],
  ["Queue", "from collections import deque", "q.append(x) joins the back; q.popleft() leaves the front"],
  ["Heap", "import heapq", "heapq.heappush(h, x) adds; heapq.heappop(h) removes the smallest"],
  ["Two pointers", "l, r = 0, len(a) - 1", "Two indexes that walk toward each other or side by side"],
  ["Binary search", "mid = (lo + hi) // 2", "Halves the search range on every step"],
  ["Recursion", "def f(n): … f(n - 1)", "A function that calls itself; needs a base case"],
  ["Memoization", "memo = {}", "Remembers answers so a call is never repeated"],
  ["Grid neighbours", "for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):", "Up, down, left and right of a cell"],
  ["Bits", "&  |  ^  <<  >>", "And, or, xor and shifts on a number's bits"]];
const BIGO = [["O(1)", "Constant", "a dict lookup, push or pop", "1 step"], ["O(log n)", "Logarithmic", "binary search", "10 steps"], ["O(n)", "Linear", "one pass over the data", "1,000 steps"], ["O(n log n)", "Linearithmic", "a good sort", "10,000 steps"], ["O(n²)", "Quadratic", "a loop inside a loop", "1,000,000 steps"], ["O(2ⁿ)", "Exponential", "trying every subset", "astronomically many"]];
$("#helpRows").innerHTML = HELP.map(r => `<tr><td><code>${esc(r[0])}</code></td><td class="ex">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("");
$("#synRows").innerHTML = SYN.map(r => `<tr><td>${esc(r[0])}</td><td class="ex">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("");
$("#boRows").innerHTML = BIGO.map(r => `<tr><td class="ex">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join("");

/* ---------- state: progress.json through the server, or this browser online ---------- */
const UNSAVED = "dsadrills.unsaved";  // changes the server hasn't confirmed yet, kept in this browser
const HERE = "dsadrills.progress";    // website version: everything, kept in this browser
const stored = () => { try { const s = JSON.parse(localStorage.getItem(HERE)); return { probs: s.probs || {}, meta: s.meta || {} }; } catch (e) { return { probs: {}, meta: {} }; } };
let S = LOCAL ? await first.json() : stored();
S.meta = Object.assign({ cur: 1, view: "problems", redo: {}, t: 0 }, S.meta);
function normMeta() {
  const m = S.meta; m.redo = m.redo || {}; m.nc = m.nc || {}; m.ncFlag = m.ncFlag || {}; m.ncNote = m.ncNote || {}; m.dnote = m.dnote || {}; m.ncTime = m.ncTime || {};
  for (const id of Object.keys(m.redo)) { const r = m.redo[id]; if (r && r.note && !m.dnote[id]) m.dnote[id] = r.note; if (r) delete r.note; }
}
normMeta();
const P = id => S.probs[id] || (S.probs[id] = { code: {}, status: {}, revealed: {}, try: "", t: 0 });
const dirty = new Set();
let saveT = null, saving = false;
function changes() {
  const c = { probs: {} };
  for (const k of dirty) if (k === "meta") c.meta = S.meta; else c.probs[k] = P(k);
  return c;
}
function keepUnsaved() { try { dirty.size ? localStorage.setItem(UNSAVED, JSON.stringify(changes())) : localStorage.removeItem(UNSAVED); } catch (e) {} }
function setSync(s) {
  const m = { saving: ["", "Saving…", LOCAL ? "Saving to progress.json." : "Saving in this browser."], saved: ["ok", "Saved", LOCAL ? "Your code and progress are saved in progress.json on this computer." : "Your code and progress are saved in this browser, on this device only."], error: ["err", "Not saved", LOCAL ? "The local server isn't answering. Your work is kept in this browser and saves once dsa_drills.py is running again." : "This browser isn't letting the page save. Your work will be lost when you close the page."] }[s];
  const el = $("#syncStatus"); el.className = "pill " + m[0]; el.textContent = m[1]; el.title = m[2];
}
function touch(key) {
  if (key === "meta") S.meta.t = Date.now(); else P(key).t = Date.now();
  dirty.add(String(key)); keepUnsaved(); setSync("saving");
  clearTimeout(saveT); saveT = setTimeout(flush, 600);
}
/* Another tab may have saved other drills, so add these changes to what is stored; the newest wins. */
function saveHere(change) {
  const all = stored(), newer = (a, b) => (a.t || 0) >= ((b || {}).t || 0);
  for (const [k, v] of Object.entries(change.probs)) if (newer(v, all.probs[k])) all.probs[k] = v;
  if (change.meta && newer(change.meta, all.meta)) all.meta = change.meta;
  localStorage.setItem(HERE, JSON.stringify(all));
}
async function flush() {
  clearTimeout(saveT);
  if (saving || !dirty.size) return;
  saving = true;
  const body = changes(), keys = [...dirty]; dirty.clear();
  let ok = true;
  try { if (LOCAL) await send("/api/state", body, JSON.stringify(body).length < 20000); else saveHere(body); } catch (e) { ok = false; keys.forEach(k => dirty.add(k)); }
  saving = false; keepUnsaved();
  if (!ok) { setSync("error"); saveT = setTimeout(flush, 5000); }
  else if (dirty.size) flush(); else setSync("saved");
}
try {
  const left = JSON.parse(localStorage.getItem(UNSAVED)) || {};
  for (const [k, v] of Object.entries(left.probs || {})) if (byId[k] && (v.t || 0) > ((S.probs[k] || {}).t || 0)) { S.probs[k] = v; dirty.add(k); }
  if (left.meta && (left.meta.t || 0) > (S.meta.t || 0)) { S.meta = left.meta; normMeta(); dirty.add("meta"); }
} catch (e) {}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

/* ---------- running Python ---------- */
let job = null;
function pyStatus(cls, text, title) { const el = $("#pyStatus"); el.className = "pill " + cls; el.textContent = text; el.title = title || ""; }
if (LOCAL) pyStatus("ok", "Python " + DATA.python);
else {
  pyStatus("", "Python loading…", "Python runs in this browser. The first visit downloads about 10 MB.");
  ONLINE.start(DATA.helpers, v => v ? pyStatus("ok", "Python " + v, "Runs in this browser.") : pyStatus("err", "No Python", "Python couldn't load. Check your connection; Run and Check will try again."));
}
document.querySelectorAll(LOCAL ? ".only-web" : ".only-mac").forEach(el => el.remove());
async function busy(kind, work) {
  job = { kind }; updateButtons();
  try { return await work(); } finally { job = null; updateButtons(); }
}
const runCode = (code, expr) => busy("run", () => (LOCAL ? api("/api/run", { code, expr }) : ONLINE.run(code, expr)).catch(() => ({ out: "", val: null, err: OFFLINE })));
const checkCode = (p, pt, code, onRow) => busy("check", async () => {
  if (!LOCAL) return ONLINE.check(testsFor(p, pt), pt, code, onRow);
  const rd = (await send("/api/check", { id: p.id, part: pt.key, code })).body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { done, value } = await rd.read();
    if (done) return;
    buf += value;
    const lines = buf.split("\n"); buf = lines.pop();
    lines.forEach(l => onRow(JSON.parse(l)));
  }
});

/* ---------- tracer ---------- */
const TRACE_MAX = DATA.traceMax;
async function traceCode(code, expr) {
  try {
    const r = await (LOCAL ? api("/api/trace", { code, expr }) : ONLINE.trace(code, expr));
    r.steps.forEach(s => { s.out = r.out.slice(0, s.o); });
    return r;
  } catch (e) { return { steps: [], out: "", ret: null, err: OFFLINE, capped: false }; }
}
let TR = null;
function traceExpr() { const v = ($("#tryline") || {}).value || ""; if (v.trim()) return v.trim(); const t = testsFor(cur, part).find(x => !x.perf); return t ? t.call : ""; }
async function doTrace() {
  if (job) return;
  const expr = traceExpr();
  const card = $("#traceCard"); card.hidden = false;
  if (!expr) { $("#traceBody").innerHTML = `<p class="lede">Type a call in the Try box first, like <code>${esc((cur.example || "").split("\n")[0])}</code>.</p>`; return; }
  $("#traceBody").innerHTML = `<p class="dim" style="color:var(--muted)">Tracing…</p>`;
  const solOk = !!P(cur.id).status[part.key];
  const p = cur, pt = part, code = codeFor(pt);
  const [mine, sol] = await busy("trace", () => Promise.all([traceCode(code, expr), solOk ? traceCode(pt.solution, expr) : null]));
  if (cur !== p || part !== pt) return;
  const prev = TR && TR.pid === cur.id && TR.pk === part.key ? TR.view : null;
  TR = { pid: cur.id, pk: part.key, expr, code: { mine: code, sol: pt.solution }, res: { mine, sol }, idx: { mine: 0, sol: 0 }, view: sol ? (prev || "mine") : "mine", stale: codeFor(pt) !== code };
  renderTrace();
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function renderTrace() {
  const body = $("#traceBody"); if (!body || !TR) return;
  const solOk = !!TR.res.sol;
  const tabs = [["mine", "Your code"], ["sol", "Solution"], ["both", "Side by side"]];
  body.innerHTML = `<div class="tr-top"><div class="tr-tabs" role="tablist" aria-label="What to trace">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tv="${k}" aria-selected="${TR.view === k}" ${k !== "mine" && !solOk ? `disabled title="Unlocks after your first Check"` : ""}>${l}</button>`).join("")}</div><span class="tr-expr">Tracing <code>${esc(TR.expr)}</code></span></div>
  ${TR.stale ? `<p class="tr-stale">Your code changed since this trace — press Trace again to update it.</p>` : ""}
  <div class="tr-panes ${TR.view === "both" ? "two" : ""}">${(TR.view === "both" ? ["mine", "sol"] : [TR.view]).map(k => `<div class="tpane" data-k="${k}" tabindex="0" aria-label="${k === "mine" ? "Your code" : "Solution"} trace — use the left and right arrow keys to step"></div>`).join("")}</div>`;
  body.querySelectorAll(".tpane").forEach(paintPane);
}
function paintPane(el) {
  const k = el.dataset.k, r = TR.res[k], code = TR.code[k].split("\n");
  const n = r.steps.length, total = n + 1;
  let i = Math.min(TR.idx[k], total - 1); TR.idx[k] = i;
  const fin = i === n, s = fin ? null : r.steps[i], prevS = i > 0 ? r.steps[Math.min(i - 1, n - 1)] : null;
  const seen = new Set(r.steps.slice(0, fin ? n : i).map(x => x.line));
  const pv = new Map(prevS && (!s || prevS.fn === s.fn) ? prevS.vars : []);
  const vars = fin ? (n ? r.steps[n - 1].vars : []) : s.vars;
  const label = fin ? (r.err ? "Stopped with an error" : r.capped ? `Stopped after ${TRACE_MAX} steps` : "Finished") : `Step ${i + 1} of ${n} · about to run line ${s.line}${s.fn ? " in " + esc(s.fn) + "()" : ""}`;
  el.innerHTML = `<div class="tp-head"><b>${k === "mine" ? "Your code" : "Solution"}</b><span>${label}</span></div>
  <div class="tp-ctrl"><button class="btn" type="button" data-st="first" aria-label="First step" ${i === 0 ? "disabled" : ""}>⏮</button><button class="btn" type="button" data-st="prev" aria-label="Previous step" ${i === 0 ? "disabled" : ""}>◀</button><input type="range" min="0" max="${total - 1}" value="${i}" aria-label="Step"><button class="btn" type="button" data-st="next" aria-label="Next step" ${fin ? "disabled" : ""}>▶</button><button class="btn" type="button" data-st="last" aria-label="Last step" ${fin ? "disabled" : ""}>⏭</button></div>
  <pre class="tp-code">${code.map((ln, j) => `<span class="${s && s.line === j + 1 ? "cur" : seen.has(j + 1) ? "ran" : ""}"><i>${j + 1}</i>${esc(ln) || " "}</span>`).join("")}</pre>
  <div class="tp-vars">${vars.length ? `<table><thead><tr><th>Variable</th><th>Value${fin ? " (at the last step)" : " (before this line)"}</th></tr></thead><tbody>${vars.map(([a, b]) => `<tr class="${!fin && prevS && pv.get(a) !== b ? (pv.has(a) ? "chg" : "new") : ""}"><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</tbody></table>` : `<p class="dim">No variables yet.</p>`}</div>
  ${fin ? `<div class="tp-end">${r.err ? `<div class="er">${esc(r.err)}</div>` : r.capped ? `<div class="dim">The trace stops after ${TRACE_MAX} steps. Try a smaller input.</div>` : `<div>Returned <b class="val">${esc(r.ret == null ? "None" : r.ret)}</b></div>`}${r.out ? `<div class="cap">Printed</div><pre>${esc(r.out)}</pre>` : ""}</div>` : s.out ? `<div class="tp-end"><div class="cap">Printed so far</div><pre>${esc(s.out)}</pre></div>` : ""}`;
  const pre = el.querySelector(".tp-code"), c = pre.querySelector(".cur");
  if (c) pre.scrollTop = Math.max(0, c.offsetTop - pre.clientHeight / 2);
}
function stepPane(k, to) {
  const r = TR.res[k], total = r.steps.length + 1;
  TR.idx[k] = Math.max(0, Math.min(total - 1, to));
  const el = document.querySelector(`.tpane[data-k="${k}"]`); if (el) { const f = document.activeElement && el.contains(document.activeElement); paintPane(el); if (f) el.focus(); }
}
document.addEventListener("click", e => {
  const tb = e.target.closest("[data-tv]"); if (tb && TR) { TR.view = tb.dataset.tv; renderTrace(); return; }
  const b = e.target.closest(".tpane [data-st]"); if (!b || !TR) return;
  const k = b.closest(".tpane").dataset.k, i = TR.idx[k], n = TR.res[k].steps.length;
  stepPane(k, { first: 0, prev: i - 1, next: i + 1, last: n }[b.dataset.st]);
});
document.addEventListener("input", e => { if (e.target.matches(".tpane input[type=range]") && TR) stepPane(e.target.closest(".tpane").dataset.k, +e.target.value); });
document.addEventListener("keydown", e => {
  const p = e.target.closest && e.target.closest(".tpane"); if (!p || !TR || e.target.matches("input[type=range]")) return;
  if (e.key === "ArrowRight") { e.preventDefault(); stepPane(p.dataset.k, TR.idx[p.dataset.k] + 1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); stepPane(p.dataset.k, TR.idx[p.dataset.k] - 1); }
});


/* ---------- rail, meter ---------- */
const probState = p => {
  const st = p.parts.map(pt => P(p.id).status[pt.key]);
  if (st.every(s => s === "pass")) return "done";
  return st.some(Boolean) ? "tried" : "new";
};
function renderRail() {
  let html = "", lv = 0;
  for (const p of PROBLEMS) {
    if (p.level !== lv) { if (lv) html += "</ol></div>"; lv = p.level; html += `<div class="lvl"><p class="lvl-name">${lv}. ${esc(LEVELS[lv])}</p><ol>`; }
    const s = probState(p);
    html += `<li><button class="pbtn ${s}" data-id="${p.id}" type="button"${cur && cur.id === p.id ? ' aria-current="true"' : ""}><span class="n">${p.id}</span><span class="t">${esc(p.title)}</span><span class="st">${s === "done" ? "✓" : s === "tried" ? "•" : ""}</span></button></li>`;
  }
  $("#rail").innerHTML = html + "</ol></div>";
}
$("#rail").addEventListener("click", e => { const b = e.target.closest(".pbtn"); if (b) { openProblem(+b.dataset.id); if (matchMedia("(max-width:860px)").matches) $("#bench").scrollIntoView({ behavior: "smooth" }); } });
function renderMeter() {
  let done = 0, bar = "";
  for (const p of PROBLEMS) { const s = probState(p); if (s === "done") { done++; bar += "<b>#</b>"; } else bar += s === "tried" ? "<i>#</i>" : "."; }
  $("#meterBar").innerHTML = bar;
  $("#meterNum").textContent = done + " / " + N + " solved";
  const n = Object.keys(S.meta.redo || {}).length + Object.keys(S.meta.ncFlag || {}).length; $("#redoCount").textContent = n ? "(" + n + ")" : "";
}

/* ---------- the bench ---------- */
let cur = null, part = null, lastResults = null;
function testsFor(p, pt) { return p.tests.filter(t => !(t.perf && pt.key === "a")).concat(pt.tests); }
function openProblem(id, quiet) {
  cur = byId[id] || PROBLEMS[0];
  S.meta.cur = cur.id; if (!quiet) touch("meta");
  const st = P(cur.id);
  part = cur.parts.find(pt => pt.key === st.part) || cur.parts[0];
  lastResults = null;
  renderBench(); renderRail();
  if (!quiet && S.meta.view === "problems") history.replaceState(null, "", "#p" + cur.id);
}
function codeFor(pt) { const st = P(cur.id); return st.code[pt.key] != null ? st.code[pt.key] : cur.starter; }
function renderBench() {
  const p = cur, st = P(p.id), pt = part;
  const multi = p.parts.length > 1;
  const tries = testsFor(p, pt);
  const tryDefault = st.try || (tries.find(t => !t.perf) || {}).call || "";
  const firstTest = tries.find(t => !t.perf);
  const revealed = st.revealed[pt.key], checked = !!st.status[pt.key];
  $("#bench").innerHTML = `
  <article class="card">
    <div class="eyebrow">Level ${p.level} · ${esc(LEVELS[p.level])} · Problem ${p.id} of ${N}</div>
    <h1 class="ptitle">${esc(p.title)}</h1>
    <div class="sgrid">
      <p class="statement">${p.text}</p>
      <div><div class="ex-cap">Example</div><pre class="example">${esc(p.example)}</pre></div>
    </div>
    ${pt.qs ? `<div id="ladder"></div>` : `<div class="row" style="margin-top:12px"><button class="btn ghost" id="btnHint" type="button" aria-expanded="false">Show hint</button></div>
    <div class="hintbox" id="hint" hidden>${p.hint}</div>`}
  </article>
  <section class="card">
    ${multi ? `<div class="parts" role="tablist" aria-label="Parts">${p.parts.map(x => { const s = st.status[x.key]; return `<button role="tab" type="button" data-k="${x.key}" aria-selected="${x === pt}">(${x.key}) ${esc(x.label)}<span class="dot ${s === "pass" ? "ok" : s ? "bad" : ""}">${s === "pass" ? "✓" : s ? "•" : "○"}</span></button>`; }).join("")}</div>` : ""}
    <div class="timer-row" id="tRow"></div>
    ${pt.rules.length && !pt.qs ? `<p class="kbd" style="margin:0 0 10px">Rules: ${pt.rules.map(r => esc(r.msg)).join(" · ")}</p>` : ""}
    <div class="editor"><pre class="gutter" id="gutter" aria-hidden="true"></pre><textarea class="code" id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Your code"></textarea></div>
    <div class="keybar" id="keybar" aria-label="Coding keys">${["Tab", "⇤", "(", ")", "[", "]", "{", "}", ":", "=", "\"", "'", "_", "#", ".", ",", "<", ">", "+", "-"].map(k => `<button type="button" data-k="${esc(k)}" class="${k.length > 1 ? "w" : ""}">${esc(k)}</button>`).join("")}</div>
    <div class="tryrow"><label for="tryline">Try</label><input id="tryline" spellcheck="false" autocapitalize="off" autocomplete="off" value="${esc(tryDefault)}"></div>
    <div class="row actions">
      <button class="btn" id="btnRun" type="button">Run</button>
      <button class="btn" id="btnTrace" type="button" title="Step through the Try line one line at a time">Trace</button>
      <button class="btn primary" id="btnCheck" type="button">Check</button>
      <button class="btn" id="btnSol" type="button" ${checked ? "" : "disabled"} title="${checked ? "" : "Unlocks after your first Check"}">${revealed ? "Hide solution" : "Solution"}</button>
      <span class="kbd sc">Ctrl/⌘+Enter runs · Ctrl/⌘+Shift+Enter checks</span>
      <span class="spacer"></span>
      <button class="btn ghost" id="btnReset" type="button">Reset code</button>
    </div>
  </section>
  <section class="card out" id="outCard"><h3>Output</h3><div id="out"><div class="console"><span class="dim">Press Run to try your code, or Check to test it.</span></div></div></section>
  <section class="card trace" id="traceCard" hidden><div class="tr-h"><h3>Trace</h3><button class="btn ghost" type="button" id="traceClose">Close</button></div><div id="traceBody"></div></section>
  <section class="card sol" id="solCard" ${revealed ? "" : "hidden"}><h3 style="margin:0 0 8px;font:700 17px var(--disp)">Solution${multi ? " (" + pt.key + ")" : ""}</h3><pre>${esc(pt.solution)}</pre>${whyFor(p, pt)}</section>
  <section class="card"><div id="redoRow"></div>${prepFor(p.id)}</section>
  <nav class="navf" aria-label="Problem navigation"><button class="btn" id="prev" type="button" ${p.id === 1 ? "disabled" : ""}>← Previous</button><button class="btn" id="next" type="button" ${p.id === N ? "disabled" : ""}>Next →</button></nav>`;
  const ta = $("#code");
  ta.value = codeFor(pt);
  gutter();
  ta.addEventListener("input", () => { P(p.id).code[pt.key] = ta.value; gutter(); touch(p.id); if (TR && !TR.stale) { TR.stale = true; renderTrace(); } });
  ta.addEventListener("scroll", () => { $("#gutter").scrollTop = ta.scrollTop; });
  ta.addEventListener("keydown", editorKeys);
  $("#tryline").addEventListener("input", e => { P(p.id).try = e.target.value; touch(p.id); });
  $("#tryline").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); doRun(); } });
  if (pt.qs) renderLadder(); else $("#btnHint").onclick = () => { const h = $("#hint"); h.hidden = !h.hidden; $("#btnHint").textContent = h.hidden ? "Show hint" : "Hide hint"; $("#btnHint").setAttribute("aria-expanded", String(!h.hidden)); };
  $("#btnRun").onclick = doRun;
  $("#btnTrace").onclick = doTrace;
  $("#traceClose").onclick = () => { $("#traceCard").hidden = true; TR = null; };
  if (TR && TR.pid === p.id && TR.pk === pt.key) { $("#traceCard").hidden = false; TR.stale = TR.code.mine !== ta.value; renderTrace(); } else TR = null;
  $("#btnCheck").onclick = doCheck;
  $("#btnSol").onclick = () => { const s = P(p.id); s.revealed[pt.key] = !s.revealed[pt.key]; touch(p.id); $("#solCard").hidden = !s.revealed[pt.key]; $("#btnSol").textContent = s.revealed[pt.key] ? "Hide solution" : "Solution"; if (s.revealed[pt.key]) $("#solCard").scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  let armed = false;
  $("#btnReset").onclick = () => { if (!armed) { armed = true; $("#btnReset").textContent = "Click again to reset"; setTimeout(() => { armed = false; const b = $("#btnReset"); if (b) b.textContent = "Reset code"; }, 3000); return; } delete P(p.id).code[pt.key]; touch(p.id); ta.value = cur.starter; gutter(); armed = false; $("#btnReset").textContent = "Reset code"; };
  document.querySelectorAll(".parts button").forEach(b => b.onclick = () => { part = p.parts.find(x => x.key === b.dataset.k); P(p.id).part = part.key; touch(p.id); lastResults = null; renderBench(); });
  $("#keybar").addEventListener("pointerdown", e => { if (e.target.closest("button")) e.preventDefault(); });
  $("#keybar").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k; if (k === "Tab") indent(false); else if (k === "⇤") indent(true); else insert(k); ta.focus(); });
  $("#prev").onclick = () => openProblem(p.id - 1);
  $("#next").onclick = () => openProblem(p.id + 1);
  renderRedoRow(); renderTRow();
  updateButtons();
}
/* Written in advance, in explanations.json. It covers the whole drill, so with another part still to try it stays closed. */
function whyFor(p, pt) {
  const w = WHY[p.id], rest = p.parts.filter(x => x !== pt && !P(p.id).status[x.key]);
  const body = `<dl class="why">${[["Key idea", w.idea], ["Why it works", w.why], ["Cost", w.cost], ["Common mistake", w.trap]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl><p>${p.hint}</p><p class="by">Explanation written in advance by an AI (Claude).</p>`;
  return rest.length ? `<details class="whyd"><summary>Explain both parts (gives away part ${rest.map(x => "(" + x.key + ")").join(", ")})</summary>${body}</details>` : body;
}
function renderLadder() {
  const box = $("#ladder"); if (!box) return;
  const p = cur, pt = part, st = P(p.id); st.lad = st.lad || {};
  const multi = p.parts.length > 1, last = pt === p.parts[p.parts.length - 1];
  const steps = [
    ["Nudge me with a question", `<div class="lq"><span class="lk">Q1</span>${pt.qs[0]}</div>`],
    ["Another question", `<div class="lq"><span class="lk">Q2</span>${pt.qs[1]}</div>`]];
  if (!multi || last) steps.push(["Show the hint", `<div class="lq hintq"><span class="lk">Hint</span>${p.hint}</div>`]);
  steps.push(["Show the approach and rules", `<div class="lq rulesq"><span class="lk">Approach</span><b>${esc(pt.orig || "—")}</b>${pt.rules.length ? `<ul>${pt.rules.map(r => "<li>" + esc(r.msg) + "</li>").join("")}</ul>` : `<p>No extra rules for this ${multi ? "part" : "drill"}.</p>`}</div>`]);
  const n = Math.min(st.lad[pt.key] || 0, steps.length), left = steps.length - n;
  box.innerHTML = `<div class="ladder">${steps.slice(0, n).map(x => x[1]).join("")}${left ? `<div class="row"><button class="btn ghost" id="btnLad" type="button">${steps[n][0]}</button><span class="kbd">${n === 0 ? "Try it first — each step gives away a little more." : left + " step" + (left === 1 ? "" : "s") + " left"}</span></div>` : ""}</div>`;
  const bt = $("#btnLad"); if (bt) bt.onclick = () => { st.lad[pt.key] = n + 1; touch(p.id); renderLadder(); };
}
function updateButtons() {
  const busy = !!job;
  ["#btnRun", "#btnCheck", "#btnTrace"].forEach(s => { const b = $(s); if (b) b.disabled = busy; });
  const c = $("#btnCheck"); if (c) c.textContent = busy && job.kind === "check" ? "Checking…" : "Check";
  const r = $("#btnRun"); if (r) r.textContent = busy && job.kind === "run" ? "Running…" : "Run";
  const tr = $("#btnTrace"); if (tr) tr.textContent = busy && job.kind === "trace" ? "Tracing…" : "Trace";
}
function gutter() { const ta = $("#code"); const n = ta.value.split("\n").length; let s = ""; for (let i = 1; i <= n; i++) s += i + "\n"; $("#gutter").textContent = s; $("#gutter").scrollTop = ta.scrollTop; }

/* editor keys */
function setVal(ta, v, a, b) { ta.value = v; ta.selectionStart = a; ta.selectionEnd = b; ta.dispatchEvent(new Event("input")); }
function insert(text) { const ta = $("#code"); const a = ta.selectionStart, b = ta.selectionEnd; setVal(ta, ta.value.slice(0, a) + text + ta.value.slice(b), a + text.length, a + text.length); }
function indent(out) {
  const ta = $("#code"), v = ta.value; let a = ta.selectionStart, b = ta.selectionEnd;
  const ls = v.lastIndexOf("\n", a - 1) + 1;
  if (!out && a === b) { insert("    "); return; }
  const block = v.slice(ls, b), lines = block.split("\n");
  let delta0 = 0, total = 0;
  const nl = lines.map((l, i) => { if (out) { const m = l.match(/^ {1,4}/); const d = m ? m[0].length : 0; if (i === 0) delta0 = -d; total -= d; return l.slice(d); } if (i === 0) delta0 = 4; total += 4; return "    " + l; });
  setVal(ta, v.slice(0, ls) + nl.join("\n") + v.slice(b), Math.max(ls, a + delta0), b + total);
}
function editorKeys(e) {
  const ta = e.target;
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); e.shiftKey ? doCheck() : doRun(); return; }
  if (e.key === "Escape") { ta.dataset.esc = "1"; return; }
  if (e.key === "Tab") { if (ta.dataset.esc) { delete ta.dataset.esc; return; } e.preventDefault(); indent(e.shiftKey); return; }
  delete ta.dataset.esc;
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    const v = ta.value, a = ta.selectionStart;
    const line = v.slice(v.lastIndexOf("\n", a - 1) + 1, a);
    let ind = line.match(/^\s*/)[0];
    if (/:\s*(#.*)?$/.test(line)) ind += "    ";
    insert("\n" + ind);
  }
  if (e.key === "Backspace" && ta.selectionStart === ta.selectionEnd) {
    const v = ta.value, a = ta.selectionStart; const ls = v.lastIndexOf("\n", a - 1) + 1; const before = v.slice(ls, a);
    if (before.length && /^ +$/.test(before) && before.length % 4 === 0) { e.preventDefault(); setVal(ta, v.slice(0, a - 4) + v.slice(a), a - 4, a - 4); }
  }
}

/* run & check */
async function doRun() {
  if (job) return;
  const code = $("#code").value, expr = $("#tryline").value;
  $("#out").innerHTML = '<div class="console"><span class="dim">Running…</span></div>';
  const r = await runCode(code, expr);
  let h = "";
  if (r.out) h += esc(r.out);
  if (r.val != null) h += (h && !h.endsWith("\n") ? "\n" : "") + '<span class="dim">' + esc(expr) + "</span>\n" + '<span class="val">' + esc(r.val) + "</span>";
  if (r.err) h += (h ? "\n" : "") + '<span class="er">' + esc(r.err) + "</span>";
  if (!h) h = '<span class="dim">Your code ran without printing anything. Put a call on the Try line to see a result.</span>';
  const o = $("#out"); if (o) o.innerHTML = '<div class="console">' + h + "</div>";
}
async function doCheck() {
  if (job) return;
  const p = cur, pt = part, code = $("#code").value;
  const tests = testsFor(p, pt);
  let rules = [], loadErr = null, offline = false;
  const res = new Array(tests.length).fill(null);
  const paint = final => {
    const passed = res.filter(r => r && r.ok).length;
    let h = "";
    if (final) {
      const all = !loadErr && passed === tests.length && !rules.length;
      h += `<div class="summary ${all ? "ok" : "bad"}">${all ? "✓ All " + tests.length + " tests passed" + (p.parts.length > 1 ? " — part (" + pt.key + ") done" : "") : loadErr ? "Your code didn't run" : passed + " of " + tests.length + " tests passed" + (rules.length ? " · " + rules.length + " rule" + (rules.length > 1 ? "s" : "") + " broken" : "")}</div>`;
    } else h += `<div class="summary" style="background:var(--sunk)">Checking… ${res.filter(Boolean).length} / ${tests.length}</div>`;
    if (rules.length) h += `<ul class="rules">${rules.map(m => "<li>" + esc(m) + "</li>").join("")}</ul>`;
    if (loadErr) h += `<div class="console"><span class="er">${esc(loadErr)}</span></div>`;
    else h += `<ol class="tests">${tests.map((t, i) => {
      const r = res[i];
      const cls = !r ? "" : r.ok ? "pass" : r.skipped ? "skip" : "fail";
      let body = "";
      if (r && !r.ok) {
        if (r.timeout) body = `<p class="tmsg">${t.perf ? "Too slow: stopped after " + DATA.speedLimit + " seconds of computing; an efficient solution needs only a small part of that. Your answer may be right, but this part needs the faster approach." : "Stopped after 3 seconds — probably an infinite loop, or very slow code."}</p>`;
        else if (r.skipped) body = `<p class="tmsg">Not run.</p>`;
        else if (r.err) body = `<p class="tmsg" style="color:var(--bad)">${esc(r.err)}</p>`;
        else body = `<div class="cmp"><div><div class="cap">Expected</div><pre>${esc(t.perf ? short(t.expect) : t.expect)}</pre></div><div><div class="cap">Your result</div><pre>${esc(t.perf ? short(r.got) : r.got)}</pre></div></div>`;
      }
      return `<li class="${cls}"><div class="r"><span class="mk">${!r ? "…" : r.ok ? "✓" : r.skipped ? "–" : "✗"}</span><span class="lab">${esc(t.label)}</span>${t.perf ? '<span class="perf">speed</span>' : ""}</div>${body}</li>`;
    }).join("")}</ol>`;
    const o = $("#out"); if (o && cur === p && part === pt) o.innerHTML = h;
  };
  paint(false);
  try {
    await checkCode(p, pt, code, row => { if (row.offline) offline = true; if (row.rules) rules = row.rules; else if (row.load_err) loadErr = row.load_err; else res[row.i] = row.res; paint(false); });
  } catch (e) {
    const o = $("#out"); if (o && cur === p && part === pt) o.innerHTML = `<div class="console"><span class="er">${esc(OFFLINE)}</span></div>`;
    return;
  }
  if (offline) { paint(true); return; }  // Python never ran, so this isn't an attempt
  const ok = !loadErr && !rules.length && res.every(r => r && r.ok);
  const st = P(p.id);
  const was = st.status[pt.key];
  st.status[pt.key] = ok ? "pass" : (was === "pass" ? "pass" : "fail");
  if (!ok && was === "pass") st.status[pt.key] = "pass";
  touch(p.id);
  paint(true);
  if (ok && T && T.key === dkey(p, pt)) { const ms = tStop(true); const sm = document.querySelector("#out .summary"); if (sm && cur === p && part === pt) sm.textContent += " · solved in " + fmtT(ms); }
  if (cur === p && part === pt) {
    const sb = $("#btnSol"); if (sb) { sb.disabled = false; sb.title = ""; }
    document.querySelectorAll(".parts button").forEach(b => { const s = st.status[b.dataset.k]; const d = b.querySelector(".dot"); d.className = "dot " + (s === "pass" ? "ok" : s ? "bad" : ""); d.textContent = s === "pass" ? "✓" : s ? "•" : "○"; });
  }
  renderRail(); renderMeter();
}
const short = s => { s = String(s || ""); return s.length > 120 ? s.slice(0, 120) + " …" : s; };

/* ---------- redo ---------- */
function renderRedoRow() {
  const row = $("#redoRow"); if (!row) return;
  const on = !!S.meta.redo[cur.id], note = S.meta.dnote[cur.id] || "";
  row.innerHTML = `<div class="row"><button class="btn ${on ? "flag" : "ghost"}" id="btnRedo" type="button" aria-pressed="${on}">⚑ ${on ? "Marked to redo" : "Mark to redo"}</button></div><textarea class="note-box" id="redoNote" placeholder="Notes — what tripped you up, the key idea, what to try next time" aria-label="Notes for this drill">${esc(note)}</textarea>`;
  $("#btnRedo").onclick = () => {
    if (S.meta.redo[cur.id]) delete S.meta.redo[cur.id]; else S.meta.redo[cur.id] = { at: Date.now() };
    touch("meta"); renderRedoRow(); renderMeter();
  };
  $("#redoNote").oninput = e => { setDNote(cur.id, e.target.value); };
}
function setDNote(id, v) { if (v.trim()) S.meta.dnote[id] = v; else delete S.meta.dnote[id]; touch("meta"); }
function setNcNote(slug, v) { if (v.trim()) S.meta.ncNote[slug] = v; else delete S.meta.ncNote[slug]; touch("meta"); }
const NC_ROWS = [], NC_BY = {};
NC.forEach((c, ci) => c.rows.forEach((r, ri) => { const o = { r, ci, ri, cat: c.cat, n: NC_ROWS.length + 1 }; NC_ROWS.push(o); NC_BY[r.s] = o; }));
function renderRedo() {
  const gn = $("#gNote"); if (gn && document.activeElement !== gn) gn.value = S.meta.gnote || "";
  $("#redoPick").innerHTML = PROBLEMS.filter(p => !S.meta.redo[p.id]).map(p => `<option value="${p.id}">${p.id}. ${esc(p.title)}</option>`).join("");
  const ids = Object.keys(S.meta.redo).map(Number).filter(id => byId[id]).sort((a, b) => a - b);
  $("#redoList").innerHTML = ids.length ? ids.map(id => { const p = byId[id], s = probState(p); return `<div class="ritem" data-id="${id}"><div class="rhead"><span class="num">${id}</span><span class="ttl">${esc(p.title)}</span><span class="lv">Level ${p.level} · ${s === "done" ? "solved" : s === "tried" ? "attempted" : "not started"}</span><span class="acts"><button class="btn" data-act="open" type="button">Open</button><button class="btn ghost" data-act="del" type="button">Unflag</button></span></div><textarea class="note-box" data-act="note" placeholder="Note to self" aria-label="Note for drill ${id}">${esc(S.meta.dnote[id] || "")}</textarea></div>`; }).join("")
    : `<div class="empty">No drills flagged. Use “Mark to redo” under any drill.</div>`;
  $("#ncRedoPick").innerHTML = NC_ROWS.filter(o => !S.meta.ncFlag[o.r.s]).map(o => `<option value="${esc(o.r.s)}">${o.n}. ${esc(o.r.t)}</option>`).join("");
  const fl = NC_ROWS.filter(o => S.meta.ncFlag[o.r.s]);
  $("#ncRedoList").innerHTML = fl.length ? fl.map(o => `<div class="ritem" data-s="${esc(o.r.s)}"><div class="rhead"><span class="num">${o.n}</span><a class="ttl" style="color:inherit" href="https://leetcode.com/problems/${esc(o.r.s)}/" target="_blank" rel="noopener">${esc(o.r.t)}</a><span class="lv"><span class="diff ${o.r.d}">${{ E: "Easy", M: "Medium", H: "Hard" }[o.r.d]}</span> · ${esc(o.cat)} · ${ncSolved(o.r) ? "solved" : "not solved"}</span><span class="acts"><button class="btn" data-act="open" type="button">Show in list</button><button class="btn ghost" data-act="del" type="button">Unflag</button></span></div><textarea class="note-box" data-act="note" placeholder="What tripped you up? Key insight? Pattern to remember?" aria-label="Note for ${esc(o.r.t)}">${esc(S.meta.ncNote[o.r.s] || "")}</textarea></div>`).join("")
    : `<div class="empty">No NeetCode problems flagged. Use ⚑ on any problem in the NeetCode 150 tab.</div>`;
}
$("#gNote").addEventListener("input", e => { if (e.target.value.trim()) S.meta.gnote = e.target.value; else delete S.meta.gnote; touch("meta"); });
$("#redoAdd").onclick = () => { const id = +$("#redoPick").value; if (id) { S.meta.redo[id] = { at: Date.now() }; touch("meta"); renderRedo(); renderMeter(); } };
$("#redoList").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const id = +b.closest(".ritem").dataset.id; if (b.dataset.act === "open") { openProblem(id); setView("problems"); } else if (b.dataset.act === "del") { delete S.meta.redo[id]; touch("meta"); renderRedo(); renderMeter(); } });
$("#redoList").addEventListener("input", e => { if (e.target.dataset.act !== "note") return; setDNote(+e.target.closest(".ritem").dataset.id, e.target.value); });
$("#ncRedoAdd").onclick = () => { const k = $("#ncRedoPick").value; if (k && NC_BY[k]) { S.meta.ncFlag[k] = Date.now(); touch("meta"); renderRedo(); renderMeter(); } };
$("#ncRedoList").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = b.closest(".ritem").dataset.s, o = NC_BY[k]; if (!o) return; if (b.dataset.act === "open") { ncOpen.add(k); location.hash = "nc-" + o.ci + "-" + o.ri; } else if (b.dataset.act === "del") { delete S.meta.ncFlag[k]; touch("meta"); renderRedo(); renderMeter(); } });
$("#ncRedoList").addEventListener("input", e => { if (e.target.dataset.act !== "note") return; setNcNote(e.target.closest(".ritem").dataset.s, e.target.value); });

/* ---------- timer ---------- */
const TKEY = "dsadrills.timer";
let T = null; try { T = JSON.parse(localStorage.getItem(TKEY)) || null; } catch (e) {}
const tSave = () => { try { T ? localStorage.setItem(TKEY, JSON.stringify(T)) : localStorage.removeItem(TKEY); } catch (e) {} };
const fmtT = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0"); return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x; };
const dkey = (p, pt) => "d:" + p.id + ":" + pt.key;
const tEl = () => T ? T.acc + (T.start ? Date.now() - T.start : 0) : 0;
/* default limits by difficulty: drills 2-10 min by solution size, NeetCode Easy 5 / Medium 8 / Hard 10 */
function defLim(key) {
  if (key.startsWith("n:")) { const o = NC_BY[key.slice(2)]; return o ? { E: 5, M: 8, H: 10 }[o.r.d] : 8; }
  const [, id, pk] = key.split(":"), p = byId[+id]; if (!p) return 5;
  const pt = p.parts.find(x => x.key === pk) || p.parts[0];
  const lines = pt.solution.split("\n").filter(l => l.trim() && !/^\s*#/.test(l)).length;
  const perf = pk !== "a" || p.parts.length === 1 ? p.tests.some(t => t.perf) || pt.tests.some(t => t.perf) : false;
  return Math.max(2, Math.min(10, Math.round(lines / 3.2) + (perf ? 1 : 0)));
}
function limOverride(key) {
  if (key.startsWith("n:")) { const v = (S.meta.ncLim || {})[key.slice(2)]; return v == null ? null : v; }
  const [, id, pk] = key.split(":"); const v = ((S.probs[id] || {}).lim || {})[pk]; return v == null ? null : v;
}
const limFor = key => { const o = limOverride(key); return o == null ? defLim(key) : o; };
function setLim(key, v) {
  if (key.startsWith("n:")) { S.meta.ncLim = S.meta.ncLim || {}; if (v == null) delete S.meta.ncLim[key.slice(2)]; else S.meta.ncLim[key.slice(2)] = v; touch("meta"); }
  else { const [, id, pk] = key.split(":"); const st = P(+id); st.lim = st.lim || {}; if (v == null) delete st.lim[pk]; else st.lim[pk] = v; touch(+id); }
}
const limStr = m => m ? String(+m.toFixed(2)) : "";
function limitInput(key) { return `<input class="tlimit" data-lk="${esc(key)}" type="number" min="0" max="600" step="any" inputmode="decimal" placeholder="none" aria-label="Time limit in minutes" value="${limStr(limFor(key))}">`; }
function limHint(key) { const o = limOverride(key); return o == null ? "" : `<span class="limdef">default ${defLim(key)}<button type="button" data-t="limreset" title="Back to the default for this difficulty">↺</button></span>`; }
function tStart(key, label) {
  if (T && T.key !== key) tStop(false);
  if (T && T.key === key) { if (!T.start) T.start = Date.now(); }
  else T = { key, label, start: Date.now(), acc: 0 };
  tSave(); tRender();
}
function tToggle() { if (!T) return; if (T.start) { T.acc += Date.now() - T.start; T.start = null; } else T.start = Date.now(); tSave(); tRender(); }
function tStop(solved) {
  if (!T) return 0;
  const ms = tEl(), k = T.key; T = null; tSave();
  if (ms >= 1000) {
    if (k.startsWith("d:")) { const [, id, pk] = k.split(":"); if (byId[+id]) { const st = P(+id); st.tm = st.tm || { spent: 0, best: {} }; st.tm.spent += ms; if (solved && (!st.tm.best[pk] || ms < st.tm.best[pk])) st.tm.best[pk] = ms; touch(+id); } }
    else { const sl = k.slice(2), o = S.meta.ncTime[sl] || { spent: 0 }; o.spent += ms; if (solved && (!o.best || ms < o.best)) o.best = ms; S.meta.ncTime[sl] = o; touch("meta"); }
  }
  tRender(); return ms;
}
function renderTRow() {
  const row = $("#tRow"); if (!row || !cur) return;
  const k = dkey(cur, part), act = T && T.key === k, tm = P(cur.id).tm || {}, best = (tm.best || {})[part.key];
  const stat = [best ? "Best " + fmtT(best) : "", tm.spent ? "Total " + fmtT(tm.spent) : ""].filter(Boolean).join(" · ");
  row.innerHTML = (act ? `<span>⏱</span><span class="tclock" data-tclock></span><button class="btn" type="button" data-t="toggle">${T.start ? "Pause" : "Resume"}</button><button class="btn ghost" type="button" data-t="stop">Stop</button>`
    : `<button class="btn ghost" type="button" data-t="start">⏱ Start timer</button>`) + `<label>Limit ${limitInput(k)} min</label>${limHint(k)}${stat ? `<span class="tstat">${stat}</span>` : ""}`;
  tTick();
}
$("#bench").addEventListener("click", e => {
  const b = e.target.closest("[data-t]"); if (!b || b.tagName !== "BUTTON") return;
  const a = b.dataset.t;
  if (a === "start") tStart(dkey(cur, part), cur.id + ". " + cur.title + (cur.parts.length > 1 ? " (" + part.key + ")" : ""));
  else if (a === "toggle") tToggle(); else if (a === "stop") tStop(false);
  else if (a === "limreset") { const k = dkey(cur, part); setLim(k, null); renderTRow(); document.querySelectorAll(".tlimit").forEach(x => { if (x.dataset.lk === k) x.value = limStr(limFor(k)); }); tTick(); }
});
document.addEventListener("change", e => {
  const el = e.target; if (!el.classList.contains("tlimit") || !el.dataset.lk) return;
  const key = el.dataset.lk, raw = el.value.trim(), v = parseFloat(raw);
  if (raw === "") setLim(key, null); else if (v >= 0) setLim(key, Math.min(Math.round(v * 60) / 60, 600)); else return;
  document.querySelectorAll(".tlimit").forEach(x => { if (x.dataset.lk === key && x !== el) x.value = limStr(limFor(key)); });
  if (raw === "") el.value = limStr(limFor(key));
  if (cur && key === dkey(cur, part)) renderTRow(); else tTick();
});
$("#tPill").addEventListener("click", e => {
  const b = e.target.closest("button[data-tp]"); if (!b || !T) return;
  if (b.dataset.tp === "toggle") tToggle(); else if (b.dataset.tp === "stop") tStop(false);
  else if (T.key.startsWith("d:")) { const [, id, pk] = T.key.split(":"); openProblem(+id); if (part.key !== pk) { const x = cur.parts.find(q => q.key === pk); if (x) { part = x; P(cur.id).part = pk; renderBench(); } } setView("problems"); }
  else { const o = NC_BY[T.key.slice(2)]; if (o) location.hash = "nc-" + o.ci + "-" + o.ri; }
});
let tOverSaid = false;
function tTick() {
  const ms = tEl(), lim = T ? limFor(T.key) * 60000 : 0, over = !!(T && lim && ms > lim);
  const txt = T ? (over ? fmtT(ms) + " (+" + fmtT(ms - lim) + ")" : fmtT(ms)) : "";
  document.querySelectorAll("[data-tclock]").forEach(el => { el.textContent = txt; el.classList.toggle("over", over); });
  $("#tPill").classList.toggle("over", over);
  if (over && !tOverSaid) { tOverSaid = true; $("#tPill").title = "Over your " + fmtT(lim) + " limit"; } else if (!over) { tOverSaid = false; $("#tPill").title = ""; }
}
function tRender() {
  const pill = $("#tPill"); pill.hidden = !T;
  if (T) { const li = $("#tPillLim"); li.dataset.lk = T.key; if (document.activeElement !== li) li.value = limStr(limFor(T.key)); $("#tLabel").textContent = T.label; const tg = $("#tToggle"); tg.textContent = T.start ? "❚❚" : "▶"; tg.setAttribute("aria-label", T.start ? "Pause timer" : "Resume timer"); }
  renderTRow();
  if (S.meta.view === "nc") renderNC();
  tTick();
}
setInterval(() => { if (T && T.start) tTick(); }, 500);

/* ---------- NeetCode 150 guide ---------- */
const NC_FOR = {};
NC.forEach((c, ci) => c.rows.forEach((r, ri) => r.ids.forEach(id => (NC_FOR[id] = NC_FOR[id] || []).push([ci, ri]))));
function prepFor(id) {
  const list = NC_FOR[id];
  if (!list) return "";
  return `<p class="prepfor">Prepares you for NeetCode: ${list.map(([ci, ri]) => `<a href="#nc-${ci}-${ri}">${esc(NC[ci].rows[ri].t)}</a>`).join(", ")}</p>`;
}
const ncKey = r => r.s;
function ncSolved(r) { return !!(S.meta.nc && S.meta.nc[ncKey(r)]); }
function ncReady(r) { return r.ids.every(id => probState(byId[id]) === "done"); }
function renderNC() {
  S.meta.nc = S.meta.nc || {};
  const hide = $("#ncHide").checked, fonly = $("#ncFlagOnly").checked;
  let all = 0, ready = 0, solved = 0, idx = 0, html = "", toc = "";
  NC.forEach((c, ci) => {
    let rows = "", cs = 0;
    c.rows.forEach(r => {
      idx++; all++;
      const rd = ncReady(r), sv = ncSolved(r);
      if (rd) ready++; if (sv) { solved++; cs++; }
      if (hide && sv) return;
      const fg = !!S.meta.ncFlag[r.s], nt = S.meta.ncNote[r.s] || "", op = ncOpen.has(r.s) || !!nt;
      if (fonly && !fg) return;
      const tAct = !!(T && T.key === "n:" + r.s), tb = (S.meta.ncTime[r.s] || {}).best;
      const chips = r.ids.map(id => { const p = byId[id], s = probState(p); return `<a class="chipd ${s}" href="#p${id}"><span class="n">${id}</span>${esc(p.title)}<span class="mk">${s === "done" ? "✓" : s === "tried" ? "•" : ""}</span></a>`; }).join("");
      rows += `<div class="ncrow${sv ? " solved" : ""}${fg ? " flagged" : ""}" id="nc-${ci}-${c.rows.indexOf(r)}"><div class="ncr1"><span class="ix">${idx}</span><span><a class="t" href="https://leetcode.com/problems/${esc(r.s)}/" target="_blank" rel="noopener">${esc(r.t)}</a> <span class="diff ${r.d}">${{ E: "Easy", M: "Medium", H: "Hard" }[r.d]}</span>${r.prem ? '<span class="prem">Premium on LeetCode</span>' : ""}</span><span class="state${rd ? " ready" : ""}">${rd ? "✓ ready" : r.ids.filter(id => probState(byId[id]) === "done").length + " / " + r.ids.length + " prep done"}${tb ? " · best " + fmtT(tb) : ""}</span><span class="ncacts"><button class="ibtn${tAct ? " on" : ""}" type="button" data-timer="${esc(r.s)}" title="${tAct ? (T.start ? "Pause timer" : "Resume timer") : "Time yourself · " + (limFor("n:" + r.s) ? limStr(limFor("n:" + r.s)) + " min limit" : "no limit")}" aria-label="Timer for ${esc(r.t)}">⏱${tAct ? '<span class="tclock" data-tclock></span>' : ""}</button><button class="ibtn${fg ? " on" : ""}" type="button" data-flag="${esc(r.s)}" aria-pressed="${fg}" title="${fg ? "Unflag" : "Flag to redo"}" aria-label="${fg ? "Unflag" : "Flag"} ${esc(r.t)}">⚑</button><button class="ibtn${nt ? " has" : ""}" type="button" data-note="${esc(r.s)}" aria-expanded="${op}" title="Notes" aria-label="Notes for ${esc(r.t)}">✎<span class="lbl">${nt ? "Note" : ""}</span></button><label><input type="checkbox" data-nc="${esc(r.s)}"${sv ? " checked" : ""}> Solved</label></span></div><div class="prep"><span class="cap">Prep:</span>${chips}</div>${op ? `<div class="ncnote"><textarea class="note-box" data-ncnote="${esc(r.s)}" placeholder="Notes — approach, the trick, mistakes, complexity" aria-label="Notes for ${esc(r.t)}">${esc(nt)}</textarea></div>` : ""}</div>`;
    });
    toc += `<a href="#nc-${ci}">${esc(c.cat)}<b>${cs}/${c.rows.length}</b></a>`;
    if (fonly && !rows) return void (toc += "");
    html += `<section class="nc-cat" id="nc-${ci}"><h3>${esc(c.cat)}<span>${cs} of ${c.rows.length} solved</span></h3>${rows || '<p class="lede">All solved here.</p>'}</section>`;
  });
  $("#ncList").innerHTML = html || '<div class="empty">Nothing flagged yet. Use ⚑ on any problem.</div>';
  const ls = S.meta.lcSync; $("#lcLast").textContent = ls ? "· last synced " + new Date(ls.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
  $("#ncToc").innerHTML = toc;
  if (typeof tTick === "function") setTimeout(tTick);
  $("#ncFigs").innerHTML = `<div><b>${ready}</b><span>ready</span></div><div><b>${solved} / ${all}</b><span>solved on LeetCode</span></div>`;
}
$("#ncHide").addEventListener("change", renderNC);
$("#ncFlagOnly").addEventListener("change", renderNC);
const ncOpen = new Set();
$("#ncList").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.timer) { const k = b.dataset.timer, o = NC_BY[k]; if (T && T.key === "n:" + k) tToggle(); else if (o) tStart("n:" + k, o.r.t); return; }
  if (b.dataset.flag) { const k = b.dataset.flag; if (S.meta.ncFlag[k]) delete S.meta.ncFlag[k]; else S.meta.ncFlag[k] = Date.now(); touch("meta"); renderNC(); renderMeter(); }
  else if (b.dataset.note) { const k = b.dataset.note; if (ncOpen.has(k) && !S.meta.ncNote[k]) ncOpen.delete(k); else ncOpen.add(k); renderNC(); const t = document.querySelector(`textarea[data-ncnote="${CSS.escape(k)}"]`); if (t) t.focus(); }
});
$("#ncList").addEventListener("input", e => { const k = e.target.dataset.ncnote; if (!k) return; ncOpen.add(k); setNcNote(k, e.target.value); const b = document.querySelector(`button[data-note="${CSS.escape(k)}"]`); if (b) b.classList.toggle("has", !!e.target.value.trim()); });

/* ---------- LeetCode / NeetCode sync ---------- */
const norm = t => String(t).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
function lcAccepted(text) {
  // LeetCode's /api/problems/all/ data: slugs whose status is "ac"
  const out = new Set(); let user = null;
  try {
    const j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (j && Array.isArray(j.stat_status_pairs)) { user = j.user_name || ""; j.stat_status_pairs.forEach(x => { if (x.status === "ac" && x.stat) out.add(x.stat.question__title_slug); }); return { json: true, user, slugs: out }; }
  } catch (e) {}
  const re = /"question__title_slug"\s*:\s*"([a-z0-9-]+)"[\s\S]*?"status"\s*:\s*(?:"(\w+)"|null)/g; let m, any = false;
  while ((m = re.exec(text))) { any = true; if (m[2] === "ac") out.add(m[1]); }
  const um = text.match(/"user_name"\s*:\s*"([^"]*)"/); if (um) user = um[1];
  return { json: any, user, slugs: out };
}
function matchText(text) {
  const lc = lcAccepted(text);
  if (lc.json) return { src: "leetcode", user: lc.user, rows: NC_ROWS.filter(o => lc.slugs.has(o.r.s)) };
  const low = text.toLowerCase(), n = " " + norm(text) + " ";
  return { src: "text", rows: NC_ROWS.filter(o => low.includes("/problems/" + o.r.s) || n.includes(" " + norm(o.r.t) + " ")) };
}
let lcPending = null;
function lcMsg(t, cls) { const m = $("#lcMsg"); m.textContent = t; m.className = "lcmsg" + (cls ? " " + cls : ""); }
function showPreview(res) {
  const box = $("#lcPrev");
  if (res.src === "leetcode" && res.user === "") { box.innerHTML = ""; lcMsg("That LeetCode data isn't signed in — sign in to LeetCode first, then try again.", "err"); return; }
  const fresh = res.rows.filter(o => !ncSolved(o.r)), already = res.rows.length - fresh.length;
  lcPending = fresh;
  if (!fresh.length) { box.innerHTML = ""; lcMsg(res.rows.length ? `All ${res.rows.length} matching problems are already ticked.` : "No NeetCode 150 problems found in that.", res.rows.length ? "ok" : "err"); if (res.rows.length) stampSync(0); return; }
  lcMsg("");
  box.innerHTML = `<div class="lcprev"><strong>${fresh.length} to tick</strong>${already ? ` <span class="lcmsg">(${already} already ticked)</span>` : ""}<ul>${fresh.map((o, i) => `<li><label><input type="checkbox" data-i="${i}" checked> ${o.n}. ${esc(o.r.t)}</label></li>`).join("")}</ul><div class="row"><button class="btn" id="lcApply" type="button">Tick selected</button><button class="btn ghost" id="lcCancel" type="button">Cancel</button></div></div>`;
}
function stampSync(n) { S.meta.lcSync = { at: Date.now(), n }; touch("meta"); }
$("#lcPrev").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "lcCancel") { $("#lcPrev").innerHTML = ""; lcPending = null; return; }
  if (b.id === "lcApply" && lcPending) {
    let n = 0; document.querySelectorAll("#lcPrev input[data-i]").forEach(c => { if (c.checked) { S.meta.nc[lcPending[+c.dataset.i].r.s] = 1; n++; } });
    stampSync(n); $("#lcPrev").innerHTML = ""; lcPending = null; renderNC(); lcMsg(`Ticked ${n} problem${n === 1 ? "" : "s"}.`, "ok");
  }
});
$("#lcPasteGo").onclick = () => { const t = $("#lcPaste").value; if (!t.trim()) { lcMsg("Paste something first.", "err"); return; } showPreview(matchText(t)); };
$("#ncList").addEventListener("change", e => { const k = e.target.dataset.nc; if (!k) return; S.meta.nc = S.meta.nc || {}; if (e.target.checked && T && T.key === "n:" + k) tStop(true); if (e.target.checked) S.meta.nc[k] = 1; else delete S.meta.nc[k]; touch("meta"); renderNC(); });
$("#ncToc").addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); const el = document.querySelector(a.getAttribute("href")); if (el) el.scrollIntoView({ behavior: "smooth" }); });

/* ---------- views & hash ---------- */
function setView(v, quiet) {
  S.meta.view = v; if (!quiet) touch("meta");
  $("#view-problems").hidden = v !== "problems"; $("#view-syntax").hidden = v !== "syntax"; $("#view-redo").hidden = v !== "redo"; $("#view-nc").hidden = v !== "nc";
  if (v === "nc") renderNC();
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.view === v)));
  if (v === "redo") renderRedo();
  history.replaceState(null, "", v === "problems" ? "#p" + (cur ? cur.id : 1) : "#" + v);
}
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
function fromHash() {
  const h = location.hash.slice(1);
  const m = h.match(/^p(\d{1,3})$/);
  if (m && byId[+m[1]]) { openProblem(+m[1], true); setView("problems", true); return true; }
  if (h === "syntax" || h === "redo" || h === "nc") { setView(h, true); return true; }
  const c = h.match(/^nc-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (c && NC[+c[1]]) { setView("nc", true); history.replaceState(null, "", "#" + h); const el = document.getElementById(h); if (el) { el.scrollIntoView({ block: c[2] ? "center" : "start" }); if (c[2]) { el.style.outline = "2px solid var(--accent)"; setTimeout(() => el.style.outline = "", 1800); } } return true; }
  return false;
}
window.addEventListener("hashchange", fromHash);
function renderAll() {
  if (!fromHash()) { openProblem(S.meta.cur || 1, true); setView(["syntax", "redo", "nc"].includes(S.meta.view) ? S.meta.view : "problems", true); }
  renderMeter();
}
const setTop = () => { const h = document.querySelector(".top").offsetHeight; document.documentElement.style.setProperty("--toph", h + "px"); document.documentElement.style.scrollPaddingTop = (h + 90) + "px"; };
setTop(); window.addEventListener("resize", setTop);
renderAll();
tRender();
if (dirty.size) { setSync("saving"); flush(); } else setSync("saved");
