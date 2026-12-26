#!/usr/bin/env python3
"""DSA Drills - a practice workbench that runs on your own Mac.

    python3 dsa_drills.py            start and open the browser
    python3 dsa_drills.py --port N   use another port
    python3 dsa_drills.py --no-open  don't open the browser

Needs Python 3.9 or newer and nothing else. Press Ctrl+C to stop.

Files: problems.json (the drills), index.html + app.js (the page), runner.py
(runs your code), progress.json (your code, notes and progress - back this up).

Your code runs as normal Python with your own permissions, so only run code
you trust. The server answers this computer only.
"""
import argparse
import json
import os
import platform
import re
import signal
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROGRESS = HERE / "progress.json"
DATA = json.loads((HERE / "problems.json").read_text("utf-8"))
PROBLEMS = {p["id"]: p for p in DATA["problems"]}

LOAD_LIMIT = 3      # seconds for your code to load, before any call
RUN_LIMIT = 4       # Run
TEST_LIMIT = 3      # a normal test
# Speed tests, in seconds of processor time. The model solutions need 0.01 or
# less and the slow approaches several seconds. Raise it if yours is close.
SPEED_LIMIT = 0.3
TRACE_LIMIT = 8
TRACE_MAX = 1000    # steps
MAX_BODY = 32 * 1024 * 1024


# ---------- running code ----------

def execute(mode, code, expr, limit, **extra):
    """Run one job in runner.py and return its result dict."""
    job = dict(mode=mode, code=code, expr=expr, limit=limit, load_limit=LOAD_LIMIT,
               helpers=DATA["helpers"], max_steps=TRACE_MAX, **extra)
    with tempfile.TemporaryDirectory(prefix="dsa-") as cwd:
        proc = subprocess.Popen([sys.executable, "-I", str(HERE / "runner.py")], cwd=cwd,
                                stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL, start_new_session=True)
        try:
            # The runner stops itself; this is the backstop for code it can't interrupt.
            out, _ = proc.communicate(json.dumps(job).encode(), timeout=LOAD_LIMIT + limit + 3)
        except subprocess.TimeoutExpired:
            out = None
        finally:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except (ProcessLookupError, PermissionError):
                pass
            proc.wait()
            proc.stdout.close()
    blank = {"phase": "call", "out": "", "steps": []}
    if out is None:
        return dict(blank, timeout=True)
    try:
        return json.loads(out)
    except ValueError:
        return dict(blank, err="Python stopped unexpectedly while running your code.")


def run_code(code, expr):
    r = execute("run", code, expr, RUN_LIMIT)
    if r.get("timeout"):
        r["err"] = ("Stopped after %d seconds. This usually means an infinite loop — check that every "
                    "while loop's condition can become false." % (LOAD_LIMIT if r["phase"] == "load" else RUN_LIMIT))
    return {"out": r["out"], "val": r.get("val"), "err": r.get("err")}


def trace_code(code, expr):
    r = execute("trace", code, expr, TRACE_LIMIT)
    if r.get("timeout"):
        r["err"] = "Stopped after %d seconds — likely an infinite loop." % (
            LOAD_LIMIT if r["phase"] == "load" else TRACE_LIMIT)
    return {"steps": r["steps"], "out": r["out"], "ret": r.get("val"),
            "err": r.get("err"), "capped": bool(r.get("capped"))}


def tests_for(problem, part):
    """Part (a) is the simple version, so it skips the shared speed tests."""
    shared = [t for t in problem["tests"] if not (t.get("perf") and part["key"] == "a")]
    return shared + part["tests"]


def check_code(problem, part, code):
    """Yield the broken rules, then one result per test (or one load error)."""
    yield {"rules": broken_rules(code, part["rules"])}
    for i, t in enumerate(tests_for(problem, part)):
        perf = bool(t.get("perf"))
        r = execute("test", code, t["call"], SPEED_LIMIT if perf else TEST_LIMIT,
                    expect=t["expect"], cpu=perf)
        if r["phase"] == "load":
            yield {"load_err": r.get("err") or "Your code ran for %d seconds before any test started — "
                   "is there an infinite loop at the top level?" % LOAD_LIMIT}
            return
        res = {"ok": bool(r.get("ok"))}
        if r.get("timeout"):
            res["timeout"] = True
        elif r.get("err"):
            res["err"] = r["err"].replace("(in the Try line)", "(in the test)")
        else:
            res["got"] = r["val"][:600] + (" ..." if len(r["val"]) > 600 else "")
        yield {"i": i, "res": res}


# ---------- rules ----------

STRING_OR_COMMENT = re.compile(
    r"#[^\n]*"
    r"|(?P<q>'''|\"\"\")(?:\\.|(?!(?P=q)).)*(?:(?P=q)|\Z)"
    r"|'(?:\\.|[^'\\\n])*'?"
    r'|"(?:\\.|[^"\\\n])*"?', re.S)


def broken_rules(code, rules):
    """Messages for the rules this code breaks; comments and strings don't count."""
    bare = STRING_OR_COMMENT.sub(lambda m: re.sub(r"[^\n]", " ", m[0]), code)
    return [r["msg"] for r in rules
            if bool(re.search(r["re"], bare)) != (r["mode"] == "require")]


# ---------- progress ----------

class Progress:
    """Everything you've done, in progress.json. The newest change to each drill wins."""

    def __init__(self, path):
        self.path, self.lock = path, threading.Lock()
        self.state = {"probs": {}, "meta": {}}
        if path.exists():
            try:
                saved = json.loads(path.read_text("utf-8"))
                self.state = {"probs": dict(saved["probs"]), "meta": dict(saved["meta"])}
            except (ValueError, KeyError, TypeError):
                kept = path.with_name("progress.unreadable-%d.json" % time.time())
                path.rename(kept)
                print("progress.json couldn't be read. Kept it as %s and started fresh." % kept.name)

    def merge(self, change):
        def newer(new, old):
            return isinstance(new, dict) and new.get("t", 0) >= old.get("t", 0)

        with self.lock:
            for key, prob in (change.get("probs") or {}).items():
                if key.isdigit() and int(key) in PROBLEMS and newer(prob, self.state["probs"].get(key, {})):
                    self.state["probs"][key] = prob
            if newer(change.get("meta"), self.state["meta"]):
                self.state["meta"] = change["meta"]
            tmp = self.path.with_suffix(".tmp")
            tmp.write_text(json.dumps(self.state, ensure_ascii=False, indent=1), "utf-8")
            os.replace(tmp, self.path)

    def dump(self):
        with self.lock:
            return json.dumps(self.state)


# ---------- web server ----------

PAGES = {"/": ("index.html", "text/html"), "/app.js": ("app.js", "text/javascript")}
CSP = ("default-src 'none'; script-src 'self'; connect-src 'self'; "
       "style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; "
       "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")


class Handler(BaseHTTPRequestHandler):
    progress = None

    def log_message(self, *args):
        pass

    def reply(self, body, kind="application/json", status=200):
        body = body if isinstance(body, bytes) else body.encode()
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def refuse(self, status, why):
        self.reply(json.dumps({"error": why}), status=status)

    def local(self):
        """Only this app's own address: stops other sites reaching it by a DNS trick."""
        port = self.server.server_port
        return self.headers.get("Host") in ("127.0.0.1:%d" % port, "localhost:%d" % port)

    def do_GET(self):
        if not self.local():
            return self.refuse(403, "wrong host")
        path = self.path.split("?")[0]
        if path in PAGES:
            name, kind = PAGES[path]
            self.reply((HERE / name).read_bytes(), kind)
        elif path == "/api/data":
            self.reply(json.dumps(dict(problems=DATA["problems"], nc=DATA["nc"], traceMax=TRACE_MAX,
                                       speedLimit=SPEED_LIMIT, python=platform.python_version())))
        elif path == "/api/state":
            self.reply(self.progress.dump())
        elif path == "/api/ping":
            self.reply('{"app": "dsa-drills"}')
        else:
            self.refuse(404, "not found")

    def do_POST(self):
        # Browsers won't let another site send this header here, so no web page
        # you visit can make this server run code.
        if not self.local() or self.headers.get("X-DSA-Drills") != "1":
            return self.refuse(403, "not allowed")
        try:
            size = int(self.headers.get("Content-Length") or 0)
            if not 0 <= size <= MAX_BODY:
                return self.refuse(413, "too large")
            body = json.loads(self.rfile.read(size))
            if self.path == "/api/state":
                self.progress.merge(body)
                self.reply("{}")
            elif self.path == "/api/run":
                self.reply(json.dumps(run_code(str(body["code"]), str(body["expr"]))))
            elif self.path == "/api/trace":
                self.reply(json.dumps(trace_code(str(body["code"]), str(body["expr"]))))
            elif self.path == "/api/check":
                problem = PROBLEMS[body["id"]]
                part = next(x for x in problem["parts"] if x["key"] == body["part"])
                self.stream(check_code(problem, part, str(body["code"])))
            else:
                self.refuse(404, "not found")
        except (ValueError, KeyError, TypeError, AttributeError, StopIteration):
            self.refuse(400, "bad request")
        except (BrokenPipeError, ConnectionResetError):
            pass  # the page was closed or reloaded

    def stream(self, rows):
        """One JSON object per line, sent as each test finishes."""
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        for row in rows:
            self.wfile.write((json.dumps(row) + "\n").encode())
            self.wfile.flush()


class Server(ThreadingHTTPServer):
    daemon_threads = True


def already_running(port):
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/api/ping" % port, timeout=1) as r:
            return json.load(r).get("app") == "dsa-drills"
    except (OSError, ValueError, AttributeError):
        return False


def main():
    ap = argparse.ArgumentParser(description="DSA Drills, on your own computer")
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--no-open", action="store_true", help="don't open the browser")
    args = ap.parse_args()

    server = None
    for port in range(args.port, args.port + 20):
        try:
            server = Server(("127.0.0.1", port), Handler)
            break
        except OSError:
            if already_running(port):
                url = "http://127.0.0.1:%d/" % port
                print("DSA Drills is already running at " + url)
                if not args.no_open:
                    webbrowser.open(url)
                return
    if server is None:
        sys.exit("No free port from %d to %d. Try --port with another number." % (args.port, args.port + 19))

    Handler.progress = Progress(PROGRESS)
    url = "http://127.0.0.1:%d/" % server.server_port
    print("DSA Drills is running at %s  (Python %s)" % (url, platform.python_version()))
    print("Your work is saved in %s\nPress Ctrl+C to stop." % PROGRESS, flush=True)
    if not args.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
