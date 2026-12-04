# MakerGain MCP, CLI & Agent Skill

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

> **Public read-only MCP server, CLI, and Agent Skill for [MakerGain](https://makergain.com)** — a no-hype, sourced-only archive of real AI business cases, pricing models, acquisition channels, revenue disclosures, and independent maker profiles across 5 languages (`en`, `zh`, `zh-tw`, `ja`, `ko`).

[中文文档](./README.zh-CN.md) · [MakerGain Website](https://makergain.com/en/) · [MRR Rankings](https://makergain.com/en/rankings/) · [Daily AI Signals](https://makergain.com/en/signals/)

## Why Use This?

When you ask your AI coding assistant or research agent *"How do AI developer tools price?"* or *"Which indie AI products have real, verifiable revenue?"*, generic web searches often return hype threads or unverified screenshots.

**`makergain-mcp`** gives Claude Code, Cursor, Claude Desktop, Windsurf, Codex, and Antigravity direct read-only access to MakerGain's structured, primary-sourced catalog:
- **Zero dependencies & zero API keys** — powered by MakerGain's public static CDN (`llms-full.txt` + `static-content-index.json`) with a 15-minute in-memory cache.
- **No-hype reporting discipline** — preserves exact metric, currency, period, and attribution (`record` vs `maker-reported`); undisclosed revenue is always reported as unknown, never zero.
- **5 languages** — `en`, `zh`, `zh-tw`, `ja`, `ko`.

## Quick Start (MCP)

Add `makergain` to your MCP client config (Claude Desktop, Cursor, Windsurf, Claude Code, Antigravity):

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

### Claude Code one-liner

```bash
claude mcp add makergain -- npx -y makergain-mcp
```

## Available MCP Tools

| Tool | Description |
| :--- | :--- |
| `search_cases` | Search AI business cases by keyword, `industry`, `disclosed_only`, `evidence` (`record` \| `self`), `sort` (`latest` \| `income` \| `case_number`), and `locale`. |
| `get_case` | Get full details for a single case by slug or product name, including revenue disclosure, pricing model, taxonomy, and primary sources. |
| `search_makers` | Search independent AI product maker profiles by name, products, or bio keywords. |
| `get_market_benchmarks` | Compute cross-case stats (disclosure rate, evidence split, top industries, representative pricing models, and top cited examples) for any niche. |
| `get_latest_cases` | List the most recently published/updated AI business cases plus navigation links to MakerGain rankings and signals. |

## CLI Usage

No MCP setup required — run queries directly from your terminal:

```bash
# Search disclosed AI cases in English
npx -y -p makergain-mcp makergain search "voice" --disclosed --locale en

# Get pricing & revenue benchmarks for developer tools
npx -y -p makergain-mcp makergain benchmarks --industry development --locale en

# Inspect a specific case
npx -y -p makergain-mcp makergain case audiopen --locale en

# Search independent makers (Chinese edition)
npx -y -p makergain-mcp makergain makers "Louis" --locale zh

# Browse the latest published cases
npx -y -p makergain-mcp makergain latest --limit 5 --locale en
```

## Install as an Agent Skill

Install [`skills/makergain-research/SKILL.md`](./skills/makergain-research/SKILL.md) into Claude Code, Cursor, Codex, or Antigravity:

```bash
npx skills add makergain-labs/makergain-mcp
```

## Example Prompts

- *"Use MakerGain to find 5 AI products in the `development` industry with disclosed revenue and compare their pricing models."*
- *"Benchmark AI `commerce` tools on MakerGain — what's the disclosure rate and how do top products monetize?"*
- *"Look up `AudioPen` on MakerGain and summarize its acquisition channels with primary source links."*

## License

MIT — built for the indie maker community by [MakerGain](https://makergain.com).
