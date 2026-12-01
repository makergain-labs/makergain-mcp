---
name: makergain-research
description: Research real, sourced AI business cases, revenue disclosures, pricing models, acquisition channels, and independent maker profiles from MakerGain (https://makergain.com). Use when validating an AI product idea, benchmarking SaaS/AI pricing and monetization, checking indie maker revenue claims against primary sources, or surveying what AI niches are actually making money.
---

# MakerGain AI Business Research

Query **MakerGain** (`https://makergain.com`) — a no-hype, sourced-only archive of AI products, pricing models, acquisition channels, historical operating disclosures, and independent maker profiles across 5 languages (`en`, `zh`, `zh-tw`, `ja`, `ko`).

## When to Use

- Validating an AI product idea or checking real competitors' revenue and pricing
- Benchmarking monetization models (subscription, credits, lifetime deal, B2B demo) in a specific AI niche
- Fact-checking indie hacker revenue claims with primary public sources
- Finding independent maker case studies and acquisition playbooks

## Preferred Execution Path

1. **If the `makergain-mcp` MCP server is connected**, call its tools directly:
   - `search_cases` — search by keyword, `industry`, `disclosed_only`, `evidence` (`record` | `self`), `sort` (`latest` | `income` | `case_number`), `locale`
   - `get_case` — inspect a single product by slug or name
   - `search_makers` — search independent maker profiles
   - `get_market_benchmarks` — get cross-case counts, disclosure rates, evidence split, and representative pricing models
   - `get_latest_cases` — browse the newest published cases
2. **If MCP is not configured**, use the CLI via `npx`:
   ```bash
   npx -y -p makergain-mcp makergain search "voice" --disclosed --locale en
   npx -y -p makergain-mcp makergain benchmarks --industry development --locale en
   npx -y -p makergain-mcp makergain case audiopen --locale en
   npx -y -p makergain-mcp makergain makers "Louis" --locale en
   ```
3. **Fallback (no Node/npx)**: fetch the public catalog directly from `https://makergain.com/en/llms-full.txt` (or `/zh/llms-full.txt`).

## Mandatory Reporting Rules (No-Hype Standards)

- **Preserve exact metric definitions**: Keep original currency, period, and metric type. Never treat MRR, ARR, single-month revenue, and cumulative revenue as interchangeable.
- **Distinguish evidence quality**: Explicitly note whether a figure is a public third-party record (`record`) or maker-reported (`self`). Neither is an independent audit.
- **Undisclosed ≠ Zero**: Never report an undisclosed revenue as `$0`. State clearly that revenue is undisclosed.
- **Always cite sources**: Include the MakerGain report/case link and at least one primary source URL when presenting findings to the user.
