import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseLlmsFullText, mergeIndexMetadata, normalizeLocale } from "../src/catalog.mjs";
import { runTool, TOOL_DEFINITIONS } from "../src/tools.mjs";
import { handleJsonRpcMessage } from "../src/server.mjs";

const SAMPLE_LLMS_FULL = `# MakerGain — Full Sourced Catalog (English)

> Sourced AI products, pricing, acquisition and historical operating disclosures.
> Snapshot date: 2026-12-01. Published cases: 2. Published makers: 1.
> Methodology: Each figure retains its original metric, currency, period, and source attribution. Undisclosed income is unknown, never zero.

## Navigation
- Home: https://makergain.com/en/
- Cases directory: https://makergain.com/en/gains/
- MRR rankings (exact 93-day MRR only): https://makergain.com/en/rankings/

## AI Business Cases (2)

### AudioPen
- Case: https://makergain.com/en/cases/audiopen/
- Report: https://makergain.com/en/reports/audiopen-profile/
- Official: https://audiopen.ai/
- Industries: Audio, Productivity
- Business model: Freemium voice-to-text app with annual Prime subscription
- Revenue: $15,000/mo | Maker-reported | May 2024
- Updated: 2026-11-28
- Summary: Voice-to-clear-text app built by Louis Pereira in a 12-hour sprint, grown via word of mouth and affiliates.
- Sources:
  - Starter Story: https://www.starterstory.com/stories/audiopen
  - AudioPen: https://audiopen.ai/

### LATO Labs
- Case: https://makergain.com/en/cases/lato-labs/
- Report: https://makergain.com/en/reports/lato-labs-profile/
- Official: https://www.latolabs.io/
- Industries: Vertical AI
- Business model: Enterprise B2B demo pricing
- Revenue: Undisclosed (unknown, not zero)
- Updated: 2026-12-01
- Summary: AI voice agent conducting expert interviews for private equity commercial due diligence.
- Sources:
  - Y Combinator: https://www.ycombinator.com/companies/lato

## Independent Makers (1)

### Louis Pereira
- Profile: https://makergain.com/en/makers/louis-pereira/
- Identity: https://www.starterstory.com/stories/audiopen
- Products: AudioPen
- Updated: 2026-11-21
- Summary: Indie maker in Goa who built AudioPen without coding for six years using no-code tools.
- Sources:
  - AudioPen Blog: https://www.audiopen.ai/blog/how-i-built-audiopen
`;

const SAMPLE_INDEX = {
  buildId: "test-build-1",
  locale: "en",
  rows: [
    {
      key: "audiopen",
      name: "AudioPen",
      caseNumber: 42,
      incomeSort: 15000,
      industry: "audio",
      industries: ["audio", "productivity"],
      disclosed: true,
      undisclosed: false,
      zero: false,
      evidence: "self",
      state: "operating",
      taxonomy: {
        industry: "audio",
        scenario: "Turn messy voice notes into clean text",
        productType: "AI Voice Note Tool",
        businessModel: "Annual subscription",
      },
    },
    {
      key: "lato-labs",
      name: "LATO Labs",
      caseNumber: 178,
      incomeSort: 0,
      industry: "vertical",
      industries: ["vertical"],
      disclosed: false,
      undisclosed: true,
      zero: false,
      evidence: "unknown",
      state: "operating",
    },
  ],
};

function buildFixtureCatalog() {
  const catalog = parseLlmsFullText(SAMPLE_LLMS_FULL, "en");
  return mergeIndexMetadata(catalog, SAMPLE_INDEX);
}

test("normalizeLocale maps common variants cleanly", () => {
  assert.equal(normalizeLocale("zh-CN"), "zh");
  assert.equal(normalizeLocale("zh_TW"), "zh-tw");
  assert.equal(normalizeLocale("ja-JP"), "ja");
  assert.equal(normalizeLocale("ko-KR"), "ko");
  assert.equal(normalizeLocale("unknown"), "en");
});

test("parseLlmsFullText & mergeIndexMetadata extract cases, makers, and sources", () => {
  const catalog = buildFixtureCatalog();
  assert.equal(catalog.meta.snapshotDate, "2026-12-01");
  assert.equal(catalog.cases.length, 2);
  assert.equal(catalog.makers.length, 1);

  const audiopen = catalog.cases[0];
  assert.equal(audiopen.key, "audiopen");
  assert.equal(audiopen.disclosed, true);
  assert.equal(audiopen.evidence, "self");
  assert.equal(audiopen.incomeSort, 15000);
  assert.equal(audiopen.sources.length, 2);
  assert.equal(audiopen.sources[0].url, "https://www.starterstory.com/stories/audiopen");

  const lato = catalog.cases[1];
  assert.equal(lato.disclosed, false);
  assert.equal(lato.undisclosed, true);

  const louis = catalog.makers[0];
  assert.equal(louis.key, "louis-pereira");
  assert.deepEqual(louis.products, ["AudioPen"]);
});

test("runTool supports all 5 read-only tools", async () => {
  const catalog = buildFixtureCatalog();

  const searchRes = await runTool("search_cases", { query: "voice", disclosed_only: true }, { catalog });
  assert.equal(searchRes.totalMatched, 1);
  assert.equal(searchRes.cases[0].key, "audiopen");

  const caseRes = await runTool("get_case", { identifier: "lato-labs" }, { catalog });
  assert.equal(caseRes.found, true);
  assert.equal(caseRes.case.name, "LATO Labs");

  const makersRes = await runTool("search_makers", { query: "Louis" }, { catalog });
  assert.equal(makersRes.totalMatched, 1);
  assert.equal(makersRes.makers[0].key, "louis-pereira");

  const benchRes = await runTool("get_market_benchmarks", {}, { catalog });
  assert.equal(benchRes.summary.matchedCases, 2);
  assert.equal(benchRes.summary.disclosedCount, 1);
  assert.equal(benchRes.summary.disclosedRatePct, 50);

  const latestRes = await runTool("get_latest_cases", { limit: 1 }, { catalog });
  assert.equal(latestRes.cases[0].key, "lato-labs");
});

test("MCP JSON-RPC handler responds to initialize, tools/list, and tools/call", async () => {
  const catalog = buildFixtureCatalog();

  const init = await handleJsonRpcMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26" },
  });
  assert.equal(init.result.protocolVersion, "2025-03-26");
  assert.equal(init.result.serverInfo.name, "makergain-mcp");

  const notif = await handleJsonRpcMessage({
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  assert.equal(notif, null);

  const list = await handleJsonRpcMessage({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
  });
  assert.equal(list.result.tools.length, TOOL_DEFINITIONS.length);

  const call = await handleJsonRpcMessage(
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_case", arguments: { identifier: "audiopen" } },
    },
    { catalog }
  );
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.found, true);
  assert.equal(payload.case.name, "AudioPen");
});

test("real MakerGain zh llms-full snapshot parses cleanly if present", async (t) => {
  const snapshotPath = "../../makergain-domain/.data/editorial-writer/library/llms-full-zh-2026-12-02.txt";
  let text;
  try {
    text = await readFile(new URL(snapshotPath, import.meta.url), "utf8");
  } catch {
    t.skip("Local MakerGain snapshot not present");
    return;
  }
  const parsed = mergeIndexMetadata(parseLlmsFullText(text, "zh"), null);
  assert.ok(parsed.cases.length >= 170, `Expected >=170 cases, got ${parsed.cases.length}`);
  assert.ok(parsed.makers.length >= 50, `Expected >=50 makers, got ${parsed.makers.length}`);
  assert.ok(parsed.cases.every((c) => c.key && c.name && c.caseUrl));
  assert.ok(parsed.makers.every((m) => m.key && m.name && m.profileUrl));
});
