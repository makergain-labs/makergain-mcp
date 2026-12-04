# MakerGain MCP、CLI 与 Agent Skill

[![npm version](https://img.shields.io/npm/v/makergain-mcp.svg)](https://www.npmjs.com/package/makergain-mcp)
[![npm downloads](https://img.shields.io/npm/dm/makergain-mcp.svg)](https://www.npmjs.com/package/makergain-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-listed-2563eb)](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.makergain-labs/makergain-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[![MakerGain MCP server on Glama](https://glama.ai/mcp/servers/makergain-labs/makergain-mcp/badges/score.svg)](https://glama.ai/mcp/servers/makergain-labs/makergain-mcp)

<a href="https://mcprush.com/to/makergain-mcp?ref=badge">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://mcprush.com/badge/makergain-mcp/card.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://mcprush.com/badge/makergain-mcp/card.svg?theme=light" />
    <img width="380" height="200" src="https://mcprush.com/badge/makergain-mcp/card.svg?theme=light" alt="Makergain MCP server" />
  </picture>
</a>

> **[MakerGain](https://makergain.com/zh/) 官方公开只读 MCP 服务、命令行工具与 Agent Skill** —— 为你的 AI 编程助手和调研 Agent 提供有公开出处的真实 AI 商业案例、收费模式、获客渠道与独立开发者档案（支持 `zh` / `en` / `zh-tw` / `ja` / `ko` 五语）。

[English README](./README.md) · [MakerGain 中文站](https://makergain.com/zh/) · [MRR 榜单](https://makergain.com/zh/rankings/) · [每日 AI 商业信号](https://makergain.com/zh/signals/)

## 为什么做这个工具？

当你在 Cursor、Claude Code、Codex 或 Antigravity 里问 AI「做某个细分方向的 AI 工具怎么定价？」「哪些独立开发者产品有真实公开收入？」时，普通联网搜索经常混入大量注水软文和未经核实的截图。

**`makergain-mcp`** 让 AI 直接查询 MakerGain 的一手结构化公开库：
- **零依赖、免 API Key**：直接读取 MakerGain 公开静态 CDN（`llms-full.txt` + `static-content-index.json`），内置 15 分钟内存缓存。
- **坚持反注水口径**：保留原始币种、周期、指标类型与证据等级（第三方公开记录 `record` vs 团队自述 `self`）；未披露收入始终标注为未知，绝不当作零。
- **原生 5 语支持**：支持简中、繁中、英文、日文、韩文。

## 快速接入（MCP）

在 Claude Desktop、Cursor、Windsurf、Claude Code 或 Antigravity 的 MCP 配置中加入：

```json
{
  "mcpServers": {
    "makergain": {
      "command": "npx",
      "args": ["-y", "makergain-mcp"]
    }
  }
}
```

### Claude Code 一键安装

```bash
claude mcp add makergain -- npx -y makergain-mcp
```

## 提供的 5 个只读工具

| 工具名 | 用途 |
| :--- | :--- |
| `search_cases` | 按关键词、行业、是否披露收入、证据类型（`record` / `self`）、排序方式和语种检索 AI 商业案例 |
| `get_case` | 按 slug 或产品名查看单个案例的完整商业模式、收入披露、分类与一手出处链接 |
| `search_makers` | 按姓名、产品或背景关键词检索独立开发者档案 |
| `get_market_benchmarks` | 对指定行业或赛道生成横向基准统计（样本数、披露率、证据分布、代表定价模式与高收入样例） |
| `get_latest_cases` | 获取最新收录/更新的 AI 商业案例以及榜单、每日信号入口 |

## 命令行（CLI）使用

```bash
# 搜索中文站已披露收入的案例
npx -y -p makergain-mcp makergain search "订阅" --disclosed --locale zh

# 查看开发工具赛道横向基准
npx -y -p makergain-mcp makergain benchmarks --industry development --locale zh

# 查看单个产品案例详情
npx -y -p makergain-mcp makergain case audiopen --locale zh

# 搜索独立开发者
npx -y -p makergain-mcp makergain makers "张涛" --locale zh

# 查看最新收录案例
npx -y -p makergain-mcp makergain latest --limit 5 --locale zh
```

## 作为 Agent Skill 安装

```bash
npx skills add makergain-labs/makergain-mcp
```

## 开源协议

MIT License · 由 [MakerGain](https://makergain.com/zh/) 维护。
