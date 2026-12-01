#!/usr/bin/env node
import { runTool } from "../src/tools.mjs";

function printHelp() {
  console.log(`makergain — Public CLI for MakerGain (https://makergain.com)
Sourced AI business cases, pricing models, revenue disclosures & independent makers.

Usage:
  makergain search [query] [--industry <key>] [--disclosed] [--evidence record|self] [--sort latest|income|case_number] [--locale en|zh|zh-tw|ja|ko] [--limit 10] [--json]
  makergain case <slug-or-name> [--locale en|zh|zh-tw|ja|ko] [--json]
  makergain makers [query] [--locale en|zh|zh-tw|ja|ko] [--limit 10] [--json]
  makergain benchmarks [--industry <key>] [--query <text>] [--locale en|zh|zh-tw|ja|ko] [--limit 5] [--json]
  makergain latest [--locale en|zh|zh-tw|ja|ko] [--limit 10] [--json]
`);
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      flags.help = true;
    } else if (arg === "--json") {
      flags.json = true;
    } else if (arg === "--disclosed") {
      flags.disclosed = true;
    } else if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function formatCasesMarkdown(result) {
  const lines = [
    `MakerGain (${result.locale}) · Snapshot ${result.snapshotDate || "live"} · Matched ${result.totalMatched ?? result.returned}/${result.totalCatalogCases}`,
    "",
  ];
  for (const c of result.cases || []) {
    lines.push(`• ${c.name} [${c.key}]`);
    if (c.revenue) lines.push(`  Revenue: ${c.revenue}`);
    if (c.businessModel) lines.push(`  Model:   ${c.businessModel}`);
    if (c.industries?.length) lines.push(`  Sector:  ${c.industries.join(", ")}`);
    if (c.summary) lines.push(`  Summary: ${c.summary}`);
    if (c.reportUrl || c.caseUrl) lines.push(`  URL:     ${c.reportUrl || c.caseUrl}`);
    lines.push("");
  }
  return lines.join("\n");
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const cmd = positional[0];

  if (!cmd || flags.help) {
    printHelp();
    process.exit(0);
  }

  let data;
  if (cmd === "search") {
    data = await runTool("search_cases", {
      query: positional.slice(1).join(" ") || flags.query,
      industry: flags.industry,
      disclosed_only: Boolean(flags.disclosed),
      evidence: flags.evidence,
      sort: flags.sort,
      locale: flags.locale,
      limit: flags.limit ? Number(flags.limit) : undefined,
    });
    console.log(flags.json ? JSON.stringify(data, null, 2) : formatCasesMarkdown(data));
  } else if (cmd === "case") {
    const identifier = positional.slice(1).join(" ");
    if (!identifier) {
      console.error("Error: please provide a case slug or name, e.g. `makergain case audiopen`");
      process.exit(1);
    }
    data = await runTool("get_case", { identifier, locale: flags.locale });
    console.log(JSON.stringify(data, null, 2));
  } else if (cmd === "makers") {
    data = await runTool("search_makers", {
      query: positional.slice(1).join(" ") || flags.query,
      locale: flags.locale,
      limit: flags.limit ? Number(flags.limit) : undefined,
    });
    console.log(JSON.stringify(data, null, 2));
  } else if (cmd === "benchmarks") {
    data = await runTool("get_market_benchmarks", {
      industry: flags.industry,
      query: flags.query || positional.slice(1).join(" ") || undefined,
      locale: flags.locale,
      sample_limit: flags.limit ? Number(flags.limit) : undefined,
    });
    console.log(JSON.stringify(data, null, 2));
  } else if (cmd === "latest") {
    data = await runTool("get_latest_cases", {
      locale: flags.locale,
      limit: flags.limit ? Number(flags.limit) : undefined,
    });
    console.log(flags.json ? JSON.stringify(data, null, 2) : formatCasesMarkdown(data));
  } else {
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`makergain error: ${err?.message || String(err)}`);
  process.exit(1);
});
