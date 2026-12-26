# DSA Drills 交接说明

给接手这个项目的 AI 助手。用中文向用户汇报，简短直接。

## 这是什么
一个在本机运行的数据结构与算法练习册：183 道 Python 练习（227 个小题），加一份 NeetCode 150 对照表。用户在网页里写代码，由本机的 Python 运行、判题和逐行追踪。

它由一个网页版改写而来。网页版用浏览器里的 Skulpt 跑 Python，这里换成了真正的 CPython。界面的 HTML、CSS 和大部分 JS 沿用原版。

## 运行
```bash
python3 dsa_drills.py              # 启动并打开浏览器，默认端口 8787
python3 dsa_drills.py --no-open --port 18900   # 测试时用
```
也可以在访达里双击 `start.command`。需要 Python 3.9 以上，没有第三方依赖，也没有构建步骤。

## 文件
| 文件 | 作用 |
|---|---|
| `dsa_drills.py` | 本机网页服务、判题、规则检查、存档 |
| `runner.py` | 在单独的进程里运行用户的一段代码 |
| `app.js`、`index.html` | 页面 |
| `problems.json` | 题目（`problems`）、NeetCode 对照（`nc`）、预置的 Python 辅助函数（`helpers`） |
| `progress.json` | 用户的代码、笔记和进度。首次保存时生成，不进 git |

## 一次 Check 的流程
1. `app.js` 的 `doCheck` 把代码发到 `/api/check`。
2. `check_code` 先用 `broken_rules` 查规则，再为每条测试各启动一个 `runner.py` 进程。
3. 每条测试一完成就返回一行 JSON，页面边收边显示。

Run 走 `/api/run`，Trace 走 `/api/trace`。追踪用 `sys.settrace`，只记录用户自己写的函数，最多 1000 步。

## 题目数据的约定
- `parts` 是小题，`key` 为 `a`、`b`，只有一个小题时为空字符串。
- `tests` 是各小题共用的测试。`perf: true` 是速度测试，(a) 小题会跳过，因为 (a) 通常是简单的慢解法。
- `call` 和 `expect` 都是会被执行的 Python 表达式。元组和列表算相等。
- `rules` 是对去掉注释和字符串后的代码做的正则检查，`require` 必须出现，`forbid` 不能出现。
- `text`、`hint`、`qs` 会当作 HTML 直接插入页面，`<` 要写成 `&lt;`。
- `starter` 必须是合法的 Python。说明文字以引号结尾时，要在 `"""` 前加一个空格。

## 不要破坏的设计
- **只用标准库**，并兼容 Python 3.9（Mac 自带的版本）。
- **安全**：这个服务会执行代码，所以只监听 `127.0.0.1`，检查 `Host`，并要求 POST 带 `X-DSA-Drills` 请求头，防止其他网站借浏览器调用它。不要放宽，也不要加跨域许可。
- **超时**：`runner.py` 自己用计时器停下，`execute` 里还有一层强制结束。两层都要留。
- **速度上限** `SPEED_LIMIT` 是 0.3 秒 CPU 时间。标准答案最多约 0.01 秒，慢解法一般要几秒。网页版的 5 秒在真 Python 里会放过慢解法。
- **存档**：每道题按时间戳 `t` 合并，新的覆盖旧的。服务断开时，未保存的改动留在浏览器的 `localStorage`，恢复后自动补存。
- **`progress.json` 是用户的数据**：不要删除、覆盖或提交。测试时先把整个文件夹复制到别处再跑。

## 改完后的检查
所有标准答案都要通过（约 10 秒）：

```bash
python3 - <<'E'
from concurrent.futures import ThreadPoolExecutor
import dsa_drills as d

def failures(job):
    problem, part = job
    rows = list(d.check_code(problem, part, part["solution"]))
    bad = [r for r in rows if r.get("rules") or r.get("load_err") or not r.get("res", {"ok": True})["ok"]]
    return len(rows) - 1, [(problem["id"], part["key"], r) for r in bad]

jobs = [(p, part) for p in d.DATA["problems"] for part in p["parts"]]
with ThreadPoolExecutor(3) as pool:
    results = list(pool.map(failures, jobs))
print(sum(n for n, _ in results), "tests, failures:", [b for _, bad in results for b in bad])
for p in d.DATA["problems"]:
    compile(p["starter"], "starter %d" % p["id"], "exec")
E
```

应输出 `947 tests, failures: []`。改过 `runner.py` 或 `dsa_drills.py`，再用 `/usr/bin/python3` 跑一遍。改过 `app.js`，先查语法，再在浏览器里点一遍：

```bash
node --check --input-type=module < app.js
```

## 现状
- 标准答案在 Python 3.13.7 和 3.9.6 上全部通过。
- 第 2、3、11、12、19、25、47、50、114 题确认过：拿 (a) 的慢解法去做 (b)，会被速度测试拦下。
- 第 155、164 题的起始代码在网页版里有语法错误，这里已修好。

## 已知限制
- 只在 macOS 上测过。`runner.py` 用了 Unix 的计时信号，Windows 上不能直接运行。
- 第 93、96 题的慢解法只要 0.1 到 0.2 秒，速度测试拦不住，靠规则检查提示。
- 其余速度测试没有逐题用慢解法验证过。
- 手机宽度的布局沿用原版，没有重新测试。
- 不能一键同步 LeetCode，要在页面里粘贴数据。
- 用户的代码以用户自己的权限运行，没有沙盒。
