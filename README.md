# costscope

![costscope banner](assets/banner.svg)

[![License: MIT](https://img.shields.io/badge/license-MIT-3fb950.svg)](LICENSE) [![Platform: macOS arm64](https://img.shields.io/badge/platform-macOS%20arm64-58a6ff.svg)](https://github.com/Elianyeo/costscope/releases/latest) [![Node.js 18+](https://img.shields.io/badge/node-18%2B-3fb950.svg)](https://nodejs.org)

> 你的Agent到底烧了多少钱？一条命令看清楚。

扫描本地编码日志，算出真实花费、缓存命中率、最贵的请求、最烧钱的项目。**纯本地运行，零上传。**

- **CLI**：零运行时依赖，Node.js 18+
- **桌面端**：Electron + React + TypeScript，macOS（Apple Silicon）

**欢迎取用，也欢迎一起改。** 这个工具还在内测，用得顺手就随便用；哪里不对、想支持新的日志来源或界面语言，都直接开 [Issue](https://github.com/Elianyeo/costscope/issues)；已经写好的代码，提 [PR](https://github.com/Elianyeo/costscope/pulls) 就行，不必先问。

[当前状态](#当前状态) · [快速开始](#快速开始) · [为什么做这个](#为什么做这个) · [功能](#功能) · [用法](#用法) · [多语言与货币](#多语言与货币) · [支持的来源](#支持的来源) · [隐私](#隐私) · [桌面端](#桌面端macos) · [已知限制](#已知限制) · [结构](#结构) · [参与贡献](#参与贡献)

## 当前状态

v0.1.0 内测版。**[下载 macOS 安装包](https://github.com/Elianyeo/costscope/releases/latest)** — `Costscope-0.1.0-arm64.dmg`，Apple Silicon、macOS 13+、116.5 MB。包**未签名、未公证**，首次打开需手动放行；安装、校验与卸载步骤见 [DISTRIBUTION.md](DISTRIBUTION.md)。

本次只提供 macOS 包。包不在 npm 上，也可以直接从仓库运行 CLI。

## 快速开始

```bash
git clone <this-repo> && cd costscope
node bin/costscope.js          # 默认自动探测本机所有来源
```

桌面端：

```bash
npm ci
npm run dev:desktop            # 开发模式
npm run dist:mac               # 或打包（macOS）
```

示意输出（数字为示例，默认简体中文 / 人民币）：

```
  costscope  本地费用显微镜
  ──────────────────────────────────────────────────────────
  来源   Claude Code · Codex
  已扫描  260 会话 · 28,532 计费请求

  总花费  ¥32,347.22 (CNY · 估算)

  输入            1.3M tok   ░░░░░░░░░░░░░░░░
  缓存写入      178.2M tok   ░░░░░░░░░░░░░░░░
  缓存读取     7303.0M tok   ████████████████
  输出           31.3M tok   ░░░░░░░░░░░░░░░░
  缓存命中       97.6%         (越高越省钱)

  按模型
  模型                          请求     Token         费用
  claude-opus-5-5              11099   3736.2M   ¥17,785.08
  claude-opus-5                 7086   1717.8M    ¥9,239.69
  claude-opus-4-8               1522    327.1M    ¥5,313.38

  按项目
  project-alpha                  ¥11,201.40  ████████████
  project-beta                   ¥2,422.30  ███░░░░░░░░░

  最贵请求
  07-08 01:54  claude-opus-4-8          385.9K tok    ¥49.54
  08-09 07:17  claude-opus-5            924.1K tok    ¥40.25

  数据仅在本机统计，不联网、不上传
```

## 为什么做这个

AI 编码工具按 token 计费，但账单是个黑盒。你不知道上个月花了多少、哪个项目最烧钱、缓存命中率如何（低命中率 = 白花钱）、哪一次请求异常昂贵。

这些数据其实都在本地会话日志里，只是没人把它们变成一张看得懂的账单。costscope 做的就是这件事。

## 功能

- **真实成本**：按模型分别计算 input / cache write / cache read / output 的费用
- **缓存效率**：缓存命中率一眼可见，低了就知道该优化上下文管理
- **多维拆解**：按模型、项目、日期、单次请求排名
- **自动探测多来源**：有数据就载入，没有就跳过，无需配置
- **分享卡片**：`--share` 生成终端卡片，`--share --svg` 导出 1200×630 图片；两者都不含项目名、路径、会话 ID
- **时间过滤**：`--since 2026-11-01` 只看某段时间
- **机器可读**：`--json` 输出完整数据，方便接入自己的 dashboard
- **多语言多货币**：12 种语言，语言决定展示货币
- **桌面端**：自动探测或手动选目录，Worker 线程扫描，导出脱敏报告

## 用法

```bash
node bin/costscope.js                     # 自动探测所有来源
node bin/costscope.js --adapter codex     # 只看某一家
node bin/costscope.js --since 2026-12-01  # 只看某段时间
node bin/costscope.js --json > out.json   # 导出完整 JSON
node bin/costscope.js --locale en-US      # 英文界面 + 美元
node bin/costscope.js --prices my.json    # 覆盖价格表
```

| 参数                           | 说明                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `--adapter <name>`           | `auto`（默认）或 `claude` / `codex` / `kimi` / `workbuddy` / `antigravity` / `qwen` |
| `--source <dir>`             | 覆盖日志根目录                                                                        |
| `--since <yyyy-mm-dd>`       | 只统计该日期之后                                                                       |
| `--prices <file>`            | 覆盖价格表（USD / 1M tokens）                                                         |
| `--json`                     | 输出机器可读 JSON                                                                    |
| `--share`                    | 终端分享卡片（脱敏）                                                                     |
| `--share --svg --out <file>` | 导出图片卡片（脱敏）                                                                     |
| `--locale <code>`            | 界面语言与货币，默认 `zh-CN`                                                             |
| `--no-color`                 | 关闭颜色                                                                           |

两个子命令：

```bash
node bin/costscope.js sources        # 查看本机探测到哪些来源
node bin/costscope.js update-prices  # 唯一联网命令：拉取公开价格表
```

`update-prices` 从公开的 LiteLLM 数据集拉取并缓存到 `~/.costscope/prices.json`，之后默认自动使用。扫描命令与桌面端永远不联网。

自定义价格表每条记录必须包含四项，缺项会被跳过并提示该模型费用不可估算，不会产生 `NaN` 或 JSON `null`：

```json
{
  "claude-opus-5": { "input": 5, "cacheWrite": 6.25, "cacheRead": 0.5, "output": 25 },
  "my-model": { "input": 1, "cacheWrite": 1.25, "cacheRead": 0.1, "output": 5 }
}
```

## 多语言与货币

`--locale` 同时决定界面语言和展示货币，默认 `zh-CN`：

| 语言代码                                                                                                                                                                             | 语言                    | 货币      | 固定参考汇率（1 USD =） |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------- | --------------- |
| `zh-CN`                                                                                                                                                                          | 简体中文                  | CNY ¥   | 7.2             |
| `zh-TW`                                                                                                                                                                          | 繁體中文                  | TWD NT$ | 32.5            |
| `en-US`                                                                                                                                                                          | English               | USD $   | 1               |
| `ja-JP`                                                                                                                                                                          | 日本語                   | JPY ¥   | 150             |
| `ko-KR`                                                                                                                                                                          | 한국어                   | KRW ₩   | 1350            |
| `fr-FR`                                                                                                                                                                          | Français              | EUR €   | 0.92            |
| `de-DE`                                                                                                                                                                          | Deutsch               | EUR €   | 0.92            |
| `it-IT`                                                                                                                                                                          | Italiano              | EUR €   | 0.92            |
| `es-ES`                                                                                                                                                                          | Español               | EUR €   | 0.92            |
| `pt-PT`                                                                                                                                                                          | Português             | EUR €   | 0.92            |
| `vi-VN`                                                                                                                                                                          | Tiếng Việt            | VND ₫   | 25000           |
| `id-ID`                                                                                                                                                                          | Bahasa Indonesia（印尼语） | IDR Rp  | 16000           |
| 汇率是离线参考值，不联网获取；分析核心始终以 USD 计价，展示层换算。`--json` 保留 `totalCost` 的 USD 数值，并附带 `locale`、`currency`、`fxRate`、`totalCostInCurrency`。桌面端在界面选择语言，选择保存在本地；导出报告的 `currency` 与界面一致，脱敏字段白名单不变。 |                       |         |                 |

## 支持的来源

启动时逐个探测，**有则自动载入，无则静默跳过**：

| 来源          | 探测路径                                          | 解析内容                                 |
| ----------- | --------------------------------------------- | ------------------------------------ |
| Claude Code | `~/.claude/projects/**/*.jsonl`               | `message.usage`                      |
| Codex       | `~/.codex/sessions/**/*.jsonl` + `.jsonl.zst` | `token_usage_record`；自动解压轮转归档        |
| Kimi Code   | `~/.kimi-code/sessions/**/wire.jsonl`         | `usage.record`                       |
| WorkBuddy   | `~/.workbuddy/traces/**/*.jsonl`              | generation span 的 `toolOutput.usage` |
| Antigravity | `~/.antigravity` / `~/.config/antigravity`    | 通用 usage 字段                          |
| Qwen        | `~/.qwen` / `~/.qwen-code` / `~/.config/qwen` | 通用 usage 字段                          |

运行 `node bin/costscope.js sources` 查看本机实际探测结果。

新增来源：在 `src/adapters.js` 注册 adapter（`detect()` 探测路径、`files()` 文件列表），并在 `src/core/parsers.js` 添加接收日志文本的纯解析函数；CLI 与桌面端共用这条路径。

## 隐私

**默认零网络调用**。扫描与桌面端都没有 `fetch`、没有遥测、没有上传，日志只在本机解析。仅显式运行 `update-prices` 时联网，缓存写入 `~/.costscope/prices.json`，桌面端只读该缓存、不主动更新。

导出的 JSON / SVG 只含汇总字段（请求数、费用、token、缓存、按模型/日期汇总），不含项目名、本机路径、会话 ID 或原始日志，可用于 Web / 手机端查看。

## 桌面端（macOS）

<img src="assets/app-zh-cn.png" width="860" alt="Costscope 桌面端：总花费、token 构成与按模型排行">

`desktop/` 是 Electron 应用：React + TypeScript + Vite 渲染界面，主进程通过 preload 暴露有限 IPC。渲染进程 `nodeIntegration: false`、`contextIsolation: true`，不直接访问文件系统或网络。扫描与聚合在 Worker 线程执行，主进程只接收一次异步结果，15 万条日志不会阻塞窗口。

```bash
npm ci                     # 按 package-lock.json 干净安装
npm run dev:desktop        # 开发模式
npm run typecheck:desktop  # TypeScript 检查
npm run build:desktop      # 生成 main / renderer 产物
npm run dist:mac           # macOS dmg (Apple Silicon)
npm run verify:mac         # 校验签名、Gatekeeper 与公证票据
npm run hash:mac           # 输出版本、系统要求、大小与 SHA-256
```

手动选择目录时，`auto` 会依次尝试所有来源并对同一文件去重；界面区分「没有匹配日志（可能选错来源）」「日志存在但无计费记录」和「读取失败」。桌面端读取 `~/.costscope/prices.json`（若存在），否则使用内置定价。

`demo/index.html` 是终端风格的 Web 原型，浏览器直接打开即可，无需构建。

## 已知限制

- 定价表是内置近似值，可能与实际账单有差异；用 `--prices` 校准
- 未定价或价格表缺项的模型会明确列出、标为 `n/a` 且不纳入总费用，不会静默按 `$0.00` 计入
- 只统计带 usage 的 assistant 记录，非计费事件自动跳过
- Claude Code 日志格式随版本变化，解析器做了容错，新字段可能需要更新
- Codex 轮转归档 `.jsonl.zst` 需要系统安装 `zstd`；缺失或解压失败时 CLI 与桌面端会明确提示归档未纳入统计
- 汇率是固定离线参考值，不随市场变化；费用均为估算，不等于服务商账单
- 桌面端仅提供 Apple Silicon 的 macOS 构建，Intel Mac 需自行构建

## 结构

```
src/
  core/parsers.js       纯日志解析（接收文本，CLI 与桌面端共用）
  node/scan.js          Node 层文件发现、读取、来源去重与 zstd 告警
  node/pricing-load.js  共享价格表加载与校验
  parser.js             Claude Code 文件发现 + 兼容包装
  adapters.js           多来源探测与文件读取适配
  locale.js             语言/货币映射、固定汇率与文案
  pricing.js            定价表与成本计算（USD 基准）
  pricing-update.js     显式联网更新价格表
  analyze.js            多维聚合
  export.js             脱敏报告白名单与序列化
  report.js             终端仪表盘渲染
  share.js              终端分享卡片
  share-svg.js          SVG 图片分享卡片
bin/costscope.js        CLI
desktop/
  main/main.ts          Electron 主进程与 IPC
  main/scan-worker.ts   Worker 线程扫描与聚合
  preload/preload.ts    contextBridge 有限 API
  src/                  React + TypeScript 界面
  vite.config.ts        渲染进程构建
  vite.main.config.ts   主进程 / preload / worker 构建
build/
  entitlements.mac.plist  签名权限（仅 allow-jit）
scripts/
  verify-mac-signing.sh   签名 / Gatekeeper / 公证校验
  print-hashes.sh         分发信息与 SHA-256
test/
  fixtures/             脱敏日志与固定价格表
  costscope / desktop-parity / contract / locale 测试
app/                    SwiftUI 迁移对照，非首发
```

CLI 零运行时依赖，Node.js 18+；桌面端开发与构建需 Node.js 20.19+ 或 22.12+（Vite 8 要求）。依赖版本由 `package-lock.json` 锁定，`npm ci` 可复现。

MIT License，见 [LICENSE](LICENSE)。变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 参与贡献

欢迎任何人使用、反馈和改进，不需要是作者的熟人，也不必先打招呼。

- **反馈问题**：装不上、跑起来报错、金额看着不对，都可以开 [Issue](https://github.com/Elianyeo/costscope/issues)。附上 macOS 版本、芯片型号和操作步骤；日志不要直接贴原文，先用「导出 JSON」拿到脱敏报告。
- **支持新的日志来源**：`src/adapters.js` 里加探测与读取，`src/core/parsers.js` 里加解析（只依赖文本，CLI 与桌面端共用），再往 `test/fixtures/` 放一份脱敏样例。
- **增加界面语言**：在 `src/locale.js` 的语言包表里加词条与固定汇率，`npm test` 的 locale 用例会指出缺了哪个键。
- **改文档**：错字、读不通的句子、缺失的示例，直接提 PR。

提交前建议本地跑一遍：

```bash
npm test                   # 33 个用例：日志解析、契约、桌面端对齐、多语言
npm run typecheck:desktop  # 类型检查
```

PR 里写清楚改了什么、为什么改，能复现的附一条命令；没做完也可以先开 Draft PR 讨论。

不写代码同样算贡献：把这个工具转给一样在用 agent 的同事，或者指出某段文档容易误读，都欢迎。觉得有用的话，点个 Star 也算数。

---

Scans local coding-agent logs and works out real spend, cache hit rate, the most expensive requests and the costliest projects. **Runs entirely on your machine, zero upload.**

- **CLI**: zero runtime dependencies, Node.js 18+
- **Desktop**: Electron + React + TypeScript, macOS (Apple Silicon)

**Use it, and feel free to shape it.** This is still a beta — if something is off, or you want another log source or UI language, open an [Issue](https://github.com/Elianyeo/costscope/issues). If you already have the fix, send a [PR](https://github.com/Elianyeo/costscope/pulls); no need to ask first.

[Status](#status) · [Quick start](#quick-start) · [Why](#why) · [Features](#features) · [Usage](#usage) · [Languages and currencies](#languages-and-currencies) · [Supported sources](#supported-sources) · [Privacy](#privacy) · [Desktop](#desktop-macos) · [Known limitations](#known-limitations) · [Structure](#structure) · [Contributing](#contributing)

## Status

v0.1.0 beta. **[Download the macOS build](https://github.com/Elianyeo/costscope/releases/latest)** — `Costscope-0.1.0-arm64.dmg`, Apple Silicon, macOS 13+, 116.5 MB. The build is **unsigned and not notarized**, so the first launch needs a manual allow. Install, verification and uninstall steps are in [DISTRIBUTION.md](DISTRIBUTION.md).

This release ships macOS only. The package is not published to npm, and you can also run the CLI straight from the repo.

## Quick start

```bash
git clone <this-repo> && cd costscope
node bin/costscope.js          # auto-detects every source on this machine
```

Desktop:

```bash
npm ci
npm run dev:desktop            # dev mode
npm run dist:mac               # or package (macOS)
```

Sample output (numbers are illustrative; English UI shown via `--locale en-US`):

```
  costscope  local cost microscope
  ──────────────────────────────────────────────────────────
  Source   Claude Code · Codex
  scanned  260 sessions · 28,532 billable requests

  TOTAL SPEND  $4,492.67 (USD · estimated)

  input            1.3M tok   ░░░░░░░░░░░░░░░░
  cache write    178.2M tok   ░░░░░░░░░░░░░░░░
  cache read    7303.0M tok   ████████████████
  output          31.3M tok   ░░░░░░░░░░░░░░░░
  cache hit       97.6%         (higher = cheaper)

  BY MODEL
  model                      req    tokens       cost
  claude-opus-5-5           11099   3736.2M   $2,470.15
  claude-opus-5              7086   1717.8M   $1,283.29
  claude-opus-4-8            1522    327.1M     $737.97

  TOP PROJECTS
  project-alpha                  $1,555.75  ████████████
  project-beta                     $336.43  ███░░░░░░░░░

  MOST EXPENSIVE REQUESTS
  07-08 01:54  claude-opus-4-8          385.9K tok    $6.88
  08-09 07:17  claude-opus-5            924.1K tok    $5.59

  all data stayed on this machine. no network, no upload.
```

## Why

AI coding tools bill by token, but the bill is a black box. You do not know what you spent last month, which project burned the most, what your cache hit rate is (a low rate means paying twice for the same context), or which single request cost an absurd amount.

That data already sits in local session logs. Nobody turned it into a bill you can actually read. That is what costscope does.


## Features

- **Real cost**: input / cache write / cache read / output priced separately per model
- **Cache efficiency**: hit rate front and centre; when it drops, your context management needs work
- **Multi-dimensional breakdown**: by model, project, date and individual request
- **Multi-source autodetect**: load what exists, silently skip what does not, no config
- **Share cards**: `--share` for a terminal card, `--share --svg` for a 1200×630 image; neither contains project names, paths or session IDs
- **Time filtering**: `--since 2026-11-01` for a specific window
- **Machine readable**: `--json` emits the full dataset for your own dashboard
- **12 languages and currencies**: the language you pick decides the currency shown
- **Desktop app**: autodetect or pick a folder, scan on a worker thread, export a redacted report

## Usage

```bash
node bin/costscope.js                     # autodetect all sources
node bin/costscope.js --adapter codex     # one source only
node bin/costscope.js --since 2026-12-01  # time window
node bin/costscope.js --json > out.json   # full JSON export
node bin/costscope.js --locale en-US      # English UI + USD
node bin/costscope.js --prices my.json    # override the price table
```

| Flag                         | Description                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `--adapter <name>`           | `auto` (default) or `claude` / `codex` / `kimi` / `workbuddy` / `antigravity` / `qwen` |
| `--source <dir>`             | Override the log root                                                                  |
| `--since <yyyy-mm-dd>`       | Only count records after this date                                                     |
| `--prices <file>`            | Override the price table (USD / 1M tokens)                                             |
| `--json`                     | Machine-readable JSON                                                                  |
| `--share`                    | Terminal share card (redacted)                                                         |
| `--share --svg --out <file>` | Image share card (redacted)                                                            |
| `--locale <code>`            | UI language and currency, default `zh-CN`                                              |
| `--no-color`                 | Disable colour                                                                         |

Two subcommands:

```bash
node bin/costscope.js sources        # show which sources were detected
node bin/costscope.js update-prices  # the only networked command
```

`update-prices` pulls the public LiteLLM dataset into `~/.costscope/prices.json`, which is then used automatically. Scan commands and the desktop app never touch the network.

Every custom price entry needs all four fields. An incomplete entry is skipped and the model is reported as having no estimable cost, rather than producing `NaN` or JSON `null`:

```json
{
  "claude-opus-5": { "input": 5, "cacheWrite": 6.25, "cacheRead": 0.5, "output": 25 },
  "my-model": { "input": 1, "cacheWrite": 1.25, "cacheRead": 0.1, "output": 5 }
}
```

## Languages and currencies

`--locale` sets both the UI language and the display currency. Default is `zh-CN`.

| Code    | Language         | Currency | Fixed reference rate (1 USD =) |
| ------- | ---------------- | -------- | ------------------------------ |
| `zh-CN` | 简体中文             | CNY ¥    | 7.2                            |
| `zh-TW` | 繁體中文             | TWD NT$  | 32.5                           |
| `en-US` | English          | USD $    | 1                              |
| `ja-JP` | 日本語              | JPY ¥    | 150                            |
| `ko-KR` | 한국어              | KRW ₩    | 1350                           |
| `fr-FR` | Français         | EUR €    | 0.92                           |
| `de-DE` | Deutsch          | EUR €    | 0.92                           |
| `it-IT` | Italiano         | EUR €    | 0.92                           |
| `es-ES` | Español          | EUR €    | 0.92                           |
| `pt-PT` | Português        | EUR €    | 0.92                           |
| `vi-VN` | Tiếng Việt       | VND ₫    | 25000                          |
| `id-ID` | Bahasa Indonesia | IDR Rp   | 16000                          |

Rates are offline reference values, not market data. The analysis core always prices in USD; only the presentation layer converts. `--json` keeps `totalCost` in USD and adds `locale`, `currency`, `fxRate` and `totalCostInCurrency`. The desktop app exposes the same choice in its UI, remembers it locally, and exports reports with a matching `currency` while keeping the redaction whitelist unchanged.

## Supported sources

Probed at startup: **loaded when present, silently skipped when absent**.

| Source      | Probe path                                    | Parsed from                                                           |
| ----------- | --------------------------------------------- | --------------------------------------------------------------------- |
| Claude Code | `~/.claude/projects/**/*.jsonl`               | `message.usage`                                                       |
| Codex       | `~/.codex/sessions/**/*.jsonl` + `.jsonl.zst` | `token_usage_record`; rotated archives are decompressed automatically |
| Kimi Code   | `~/.kimi-code/sessions/**/wire.jsonl`         | `usage.record`                                                        |
| WorkBuddy   | `~/.workbuddy/traces/**/*.jsonl`              | `toolOutput.usage` on generation spans                                |
| Antigravity | `~/.antigravity` / `~/.config/antigravity`    | generic usage fields                                                  |
| Qwen        | `~/.qwen` / `~/.qwen-code` / `~/.config/qwen` | generic usage fields                                                  |

Run `node bin/costscope.js sources` to see what was actually found.

Adding a source: register an adapter in `src/adapters.js` (`detect()` for the probe path, `files()` for the file list) and add a pure parser that takes log text in `src/core/parsers.js`. CLI and desktop share that path.

## Privacy

**Zero network calls by default.** Neither the scanner nor the desktop app contains `fetch`, telemetry or uploads; logs are parsed locally. The network is used only when you explicitly run `update-prices`, which caches to `~/.costscope/prices.json`. The desktop app only reads that cache and never refreshes it on its own.

Exported JSON / SVG contain summary fields only (request counts, cost, tokens, cache, per-model and per-day aggregates). No project names, local paths, session IDs or raw log lines, so the output is safe to view on web or mobile.

## Desktop (macOS)

<img src="assets/app-en-us.png" width="860" alt="Costscope desktop app: total spend, token breakdown and per-model ranking">

`desktop/` is an Electron app: React + TypeScript + Vite for the renderer, with a limited IPC surface exposed through preload. The renderer runs with `nodeIntegration: false` and `contextIsolation: true`, and has no direct filesystem or network access. Scanning and aggregation run on a worker thread, so the main process receives a single async result and a 150k-record scan will not freeze the window.

```bash
npm ci                     # clean install from package-lock.json
npm run dev:desktop        # dev mode
npm run typecheck:desktop  # TypeScript check
npm run build:desktop      # build main / renderer
npm run dist:mac           # macOS dmg (Apple Silicon)
npm run verify:mac         # check signature, Gatekeeper and notarization ticket
npm run hash:mac           # print version, requirements, size and SHA-256
```

With a manually chosen folder, `auto` walks every source and de-duplicates files claimed by more than one parser. The UI distinguishes "no matching logs (wrong source?)", "logs found but nothing billable" and "read failed". The app uses `~/.costscope/prices.json` when present, otherwise the built-in table.

`demo/index.html` is the terminal-styled web prototype; open it in a browser, no build step.

## Known limitations

- The built-in price table is an approximation and may differ from your actual invoice; calibrate with `--prices`
- Unpriced models, or entries missing fields, are listed explicitly, shown as `n/a`, and excluded from the total — never silently counted at `$0.00`
- Only assistant records carrying usage are counted; non-billable events are skipped
- Claude Code log formats change between releases; the parser is tolerant, but new fields may need an update
- Codex rotated archives (`.jsonl.zst`) require `zstd` on the system; when it is missing or extraction fails, both CLI and desktop state clearly that the archives were excluded
- Exchange rates are fixed offline references and do not track the market; all figures are estimates, not provider invoices
- The desktop build ships for Apple Silicon macOS only; Intel Macs need a local build

## Structure

```
src/
  core/parsers.js       pure log parsing (takes text; shared by CLI and desktop)
  node/scan.js          Node-side discovery, reading, source de-dup and zstd warnings
  node/pricing-load.js  shared price table loading and validation
  parser.js             Claude Code file discovery + compatibility wrapper
  adapters.js           multi-source probing and file reading
  locale.js             language/currency mapping, fixed rates and copy
  pricing.js            price table and cost maths (USD base)
  pricing-update.js     explicit networked price refresh
  analyze.js            multi-dimensional aggregation
  export.js             redacted report whitelist and serialisation
  report.js             terminal dashboard rendering
  share.js              terminal share card
  share-svg.js          SVG image share card
bin/costscope.js        CLI
desktop/
  main/main.ts          Electron main process and IPC
  main/scan-worker.ts   worker-thread scan and aggregation
  preload/preload.ts    limited contextBridge API
  src/                  React + TypeScript UI
  vite.config.ts        renderer build
  vite.main.config.ts   main / preload / worker build
build/
  entitlements.mac.plist  signing entitlements (allow-jit only)
scripts/
  verify-mac-signing.sh   signature / Gatekeeper / notarization checks
  print-hashes.sh         distribution metadata and SHA-256
test/
  fixtures/             redacted logs and a fixed price table
  costscope / desktop-parity / contract / locale tests
app/                    SwiftUI migration reference, not part of the first release
```

The CLI has zero runtime dependencies and needs Node.js 18+. Desktop development and builds need Node.js 20.19+ or 22.12+ (Vite 8 requirement). Versions are pinned by `package-lock.json`, so `npm ci` is reproducible.

MIT License, see [LICENSE](LICENSE). Changes are tracked in [CHANGELOG.md](CHANGELOG.md).

## Contributing

Anyone is welcome — no introduction needed.

- **Report a problem**: it won't install, it crashes, or the numbers look wrong. Open an [Issue](https://github.com/Elianyeo/costscope/issues) with your macOS version, chip and the steps you took. Please don't paste raw logs; use "Export JSON" to get a redacted report first.
- **Support a new log source**: probing and reading go in `src/adapters.js`, parsing in `src/core/parsers.js` (text-only, shared by the CLI and the desktop app), plus a redacted sample under `test/fixtures/`.
- **Add a UI language**: add the copy and a fixed FX rate to the table in `src/locale.js`; the locale test will tell you which key is missing.
- **Fix the docs**: typos, unclear sentences, missing examples — just open a PR.

Before submitting, run:

```bash
npm test                   # 33 cases: log parsing, contracts, desktop parity, locales
npm run typecheck:desktop
```

In the PR, say what changed and why, and include a command if it's reproducible. A half-finished Draft PR for discussion is fine too.

No code required either: passing the tool to a colleague who also runs agents, or pointing out a confusing paragraph, both count. A star counts too, if you find it useful.
