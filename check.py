#!/usr/bin/env python3
"""Checks DSA Drills: every model solution, the explanations and the website settings. About 10 seconds.

    python3 check.py
"""
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import dsa_drills as d

problems, bad = d.DATA["problems"], []


def failures(job):
    problem, part = job
    rows = list(d.check_code(problem, part, part["solution"]))
    wrong = [r for r in rows if r.get("rules") or r.get("load_err") or not r.get("res", {"ok": True})["ok"]]
    return len(rows) - 1, [(problem["id"], part["key"], r) for r in wrong]


with ThreadPoolExecutor(max(2, (os.cpu_count() or 4) // 2)) as pool:
    results = list(pool.map(failures, [(p, part) for p in problems for part in p["parts"]]))
tests = sum(n for n, _ in results)
bad += [b for _, some in results for b in some]

for p in problems:
    compile(p["starter"], "starter %d" % p["id"], "exec")

why = json.loads((d.HERE / "explanations.json").read_text("utf-8"))
if list(why) != [str(p["id"]) for p in problems]:
    bad.append("explanations.json doesn't match the problems")
for key, w in why.items():
    if set(w) != {"idea", "why", "cost", "trap"} or not all(w.values()):
        bad.append("explanation %s is incomplete" % key)
    text = " ".join(w.values())
    if re.sub(r"</?code>", "", text).count("<") or text.count("<code>") != text.count("</code>"):
        bad.append("explanation %s has broken HTML" % key)

ignored = [line for line in (d.HERE / ".vercelignore").read_text().splitlines() if line[:1] != "#"]
if "progress*" not in ignored or "runner.py" in ignored:
    bad.append(".vercelignore must hide progress.json and keep runner.py")
json.loads((d.HERE / "vercel.json").read_text())

print("%d tests, %d explanations, failures: %s  (Python %s)" % (tests, len(why), bad, sys.version.split()[0]))
sys.exit(1 if bad else 0)
