"""Runs one piece of practice code in its own Python process.

dsa_drills.py starts this file, sends one JSON job on stdin and reads one JSON
result back. A separate process per job means an infinite loop or a crash in
your code can always be stopped without touching the app.
"""
import builtins
import io
import json
import os
import signal
import sys
import types

CODE, EXPR = "<your code>", "<try>"
MAX_OUT = 40000
MAX_VARS = 24


class Capture(io.TextIOBase):
    """Stands in for stdout; keeps the first MAX_OUT characters."""

    def __init__(self):
        self.text, self.cut = "", False

    def writable(self):
        return True

    def write(self, s):
        room = MAX_OUT - len(self.text)
        if len(s) > room:
            self.cut = True
        if room > 0:
            self.text += s[:room]
        return len(s)

    def value(self):
        return self.text + ("\n... (output cut off)" if self.cut else "")


def no_input(prompt=""):
    raise RuntimeError("input() isn't used here - pass values to your function instead.")


def describe(e):
    """An exception as one readable line that points at the user's own code."""
    if isinstance(e, RecursionError):
        return "RecursionError: too many nested calls - check your base case."
    if isinstance(e, SyntaxError) and e.filename in (CODE, EXPR):
        where = "in the Try line" if e.filename == EXPR else "on line %s" % e.lineno
        return "%s %s: %s" % (type(e).__name__, where, e.msg)
    where, tb = "", e.__traceback__
    while tb is not None:
        name = tb.tb_frame.f_code.co_filename
        if name == CODE:
            where = " on line %d" % tb.tb_lineno
        elif name == EXPR:
            where = " (in the Try line)"
        tb = tb.tb_next
    text = str(e)
    return type(e).__name__ + (": " + text if text else "") + where


def show(v, depth=0):
    """A variable's value for the trace table, or None to leave it out."""
    r = repr(v)
    if r.startswith("<"):
        if callable(v) or isinstance(v, types.ModuleType):
            return None
        if hasattr(v, "__dict__"):
            if depth:
                return type(v).__name__
            inner = ["%s=%s" % (k, show(x, 1)) for k, x in vars(v).items()]
            return "%s(%s)" % (type(v).__name__, ", ".join(inner))
    return r[:240] + " ..." if len(r) > 240 else r


def snapshot(frame):
    code, values, out = frame.f_code, frame.f_locals, []
    for name in dict.fromkeys(code.co_varnames + code.co_cellvars + code.co_freevars):
        if name in values and len(out) < MAX_VARS:
            try:
                r = show(values[name])
            except Exception:
                r = None
            if r is not None:
                out.append([name, r])
    return out


def main():
    job = json.load(sys.stdin)
    # Results leave on a private copy of stdout, so prints can't mix with them.
    results = os.fdopen(os.dup(1), "w")
    null = os.open(os.devnull, os.O_RDWR)
    for fd in (0, 1, 2):
        os.dup2(null, fd)
    out = Capture()
    sys.stdout = sys.stderr = out
    builtins.input = no_input
    if hasattr(sys, "set_int_max_str_digits"):
        sys.set_int_max_str_digits(0)

    mode, steps, phase = job["mode"], [], ["load"]

    def finish(**r):
        r.update(phase=phase[0], out=out.value())
        if mode == "trace":
            r["steps"] = steps
        results.write(json.dumps(r))
        results.flush()
        os._exit(0)

    signal.signal(signal.SIGALRM, lambda *a: finish(timeout=True))
    signal.signal(signal.SIGPROF, lambda *a: finish(timeout=True))

    helpers = types.ModuleType("dsa_helpers")
    exec(compile(job["helpers"], "<helpers>", "exec"), helpers.__dict__)
    sys.modules["dsa_helpers"] = helpers
    env = {"__name__": "__main__"}
    env.update((k, v) for k, v in vars(helpers).items() if not k.startswith("__"))

    def tracer(frame, event, arg):
        code = frame.f_code
        # Only the user's own functions: not the module body, classes or lambdas.
        if code.co_filename != CODE or code.co_name.startswith("<") or not code.co_flags & 1:
            return None
        if event == "line":
            if len(steps) >= job["max_steps"]:
                sys.settrace(None)
                finish(capped=True)
            steps.append({"line": frame.f_lineno, "fn": code.co_name,
                          "vars": snapshot(frame), "o": len(out.text)})
        return tracer

    try:
        signal.setitimer(signal.ITIMER_REAL, job["load_limit"])
        exec(compile(job["code"], CODE, "exec"), env)
        phase[0] = "call"
        signal.setitimer(signal.ITIMER_REAL, 0)
        if not job["expr"].strip():
            finish()
        call = compile(job["expr"].strip(), EXPR, "eval")
        # Speed tests count processor time, so a busy Mac doesn't fail them.
        timer = signal.ITIMER_PROF if job.get("cpu") else signal.ITIMER_REAL
        signal.setitimer(timer, job["limit"])
        if mode == "trace":
            sys.settrace(tracer)
        try:
            value = eval(call, env)
        finally:
            sys.settrace(None)
        signal.setitimer(timer, 0)
        r = {"val": repr(value)}
        if mode == "test":
            r["ok"] = bool(helpers.same_value(value, eval(job["expect"], dict(vars(helpers)))))
    except BaseException as e:
        sys.settrace(None)
        r = {"err": describe(e)}
    finish(**r)


main()
