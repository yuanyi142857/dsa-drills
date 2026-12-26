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
| `runner.py` | 运行用户的一段代码，并检查规则。本机版每次开一个新进程，网站版在浏览器里加载同一个文件 |
| `explanations.json` | 183 题的讲解：思路、为什么对、复杂度、常见错误。AI 提前写好 |
| `check.py` | 核对标准答案、讲解和网站设置 |
| `online.js`、`pyworker.js`、`vercel.json`、`.vercelignore` | 只给网站版用 |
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
- `explanations.json` 以题号为键，字段是 `idea`、`why`、`cost`、`trap`，同样当作 HTML 插入，只用 `<code>` 标签。讲解覆盖整道题，所以另一个小题还没做过时，它默认收起。
- `starter` 必须是合法的 Python。说明文字以引号结尾时，要在 `"""` 前加一个空格。

## 网站版（Vercel）
同一份代码也能当静态网站发布。页面请求 `api/state`，得到 404 就进入网站版，由 `online.js` 代替 `dsa_drills.py` 的工作：
- 在 Vercel 里导入这个仓库，直接 Deploy。不用选框架，不用填构建命令，也没有环境变量或密钥。
- `vercel.json` 关掉了构建，并发送页面的安全规则（CSP）。`.vercelignore` 让本机专用的文件不上传。
- 进度只存在那个浏览器的 `localStorage` 里，不和本机版互通。
- Python 在浏览器里运行：`pyworker.js` 从 jsDelivr 加载 Pyodide 0.28.3（第一次约 10 MB），再加载 `runner.py`。超时就结束整个 worker，再开一个新的。
- 浏览器里的 Python 较慢，所以速度上限是 1.5 秒。947 个测试都在 0.15 秒内完成，下面列出的 9 道慢解法都会被拦下。
- 已用一个按 `vercel.json` 发送响应头的静态服务器测过，还没有在真正的 Vercel 上验证。

## 不要破坏的设计
- **只用标准库**，并兼容 Python 3.9（Mac 自带的版本）。
- **安全**：这个服务会执行代码，所以只监听 `127.0.0.1`，检查 `Host`，并要求 POST 带 `X-DSA-Drills` 请求头，防止其他网站借浏览器调用它。不要放宽，也不要加跨域许可。
- **超时**：`runner.py` 自己用计时器停下，`execute` 里还有一层强制结束。两层都要留。
- **速度上限** `SPEED_LIMIT` 是 0.3 秒 CPU 时间。标准答案最多约 0.01 秒，慢解法一般要几秒。网页版的 5 秒在真 Python 里会放过慢解法。
- **存档**：每道题按时间戳 `t` 合并，新的覆盖旧的。服务断开时，未保存的改动留在浏览器的 `localStorage`，恢复后自动补存。
- **`progress.json` 是用户的数据**：不要删除、覆盖或提交。测试时先把整个文件夹复制到别处再跑。

## 改完后的检查
```bash
python3 check.py
```

约 10 秒，应输出 `947 tests, 183 explanations, failures: []`。改过 `runner.py` 或 `dsa_drills.py`，再用 `/usr/bin/python3` 跑一遍。改过 `app.js`，先查语法，再在浏览器里点一遍：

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
- 讲解由 AI 写成，没有经过老师核对，可能出错。
- 不能一键同步 LeetCode，要在页面里粘贴数据。
- 用户的代码以用户自己的权限运行，没有沙盒。
