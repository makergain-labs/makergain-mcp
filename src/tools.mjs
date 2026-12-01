import { SUPPORTED_LOCALES, getCatalog, normalizeLocale } from "./catalog.mjs";

export const TOOL_DEFINITIONS = [
  {
    name: "search_cases",
    description:
      "Search MakerGain's curated archive of sourced AI business cases by keyword, industry, revenue disclosure status, or evidence type. Every returned case includes original revenue disclosure wording (undisclosed is unknown, never zero), pricing/business model, summary, MakerGain links, and primary source citations.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: {
          type: "string",
          description: "Free-text search across product name, summary, business model, scenario, and industries (e.g. 'voice', 'coding', 'subscription', 'Stripe').",
        },
        industry: {
          type: "string",
          description: "Filter by industry key or localized label (e.g. 'development', 'productivity', 'commerce', 'video', 'audio', 'images', 'writing', 'education', 'support').",
        },
        disclosed_only: {
          type: "boolean",
          description: "If true, return only cases with a publicly disclosed revenue figure.",
        },
        evidence: {
          type: "string",
          enum: ["record", "self"],
          description: "Filter by revenue evidence kind: 'record' (public third-party revenue record) or 'self' (maker-reported).",
        },
        sort: {
          type: "string",
          enum: ["latest", "income", "case_number"],
          default: "latest",
          description: "Sort order: 'latest' (default catalog order), 'income' (highest disclosed incomeSort first), or 'case_number' (newest case number first).",
        },
        locale: {
          type: "string",
          enum: SUPPORTED_LOCALES,
          default: "en",
          description: "Language edition of MakerGain to query ('en', 'zh', 'zh-tw', 'ja', 'ko').",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 30,
          default: 10,
          description: "Maximum number of cases to return (1-30, default 10).",
        },
      },
    },
  },
  {
    name: "get_case",
    description:
      "Get full sourced details for a specific AI business case on MakerGain by slug or product name, including revenue disclosure, business model, taxonomy, summary, MakerGain page links, and primary source URLs.",
    inputSchema: {
      type: "object",
      required: ["identifier"],
      additionalProperties: false,
      properties: {
        identifier: {
          type: "string",
          description: "Case slug (e.g. 'audiopen', 'lato-labs') or product name (e.g. 'AudioPen').",
        },
        locale: {
          type: "string",
          enum: SUPPORTED_LOCALES,
          default: "en",
          description: "Language edition ('en', 'zh', 'zh-tw', 'ja', 'ko').",
        },
      },
    },
  },
  {
    name: "search_makers",
    description:
      "Search MakerGain's sourced profiles of independent AI product makers by name, product, or background keywords.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: {
          type: "string",
          description: "Keyword to match against maker name, products, or bio summary.",
        },
        locale: {
          type: "string",
          enum: SUPPORTED_LOCALES,
          default: "en",
          description: "Language edition ('en', 'zh', 'zh-tw', 'ja', 'ko').",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 30,
          default: 10,
          description: "Maximum number of makers to return (1-30, default 10).",
        },
      },
    },
  },
  {
    name: "get_market_benchmarks",
    description:
      "Compute cross-case benchmarks from MakerGain's live sourced archive (optionally filtered by industry or keyword): total cases, revenue disclosure rate, evidence breakdown, top industries, representative pricing/business models, and top cited examples.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        industry: {
          type: "string",
          description: "Optional industry filter (e.g. 'development', 'productivity', 'commerce', 'video').",
        },
        query: {
          type: "string",
          description: "Optional keyword slice (e.g. 'Chrome extension', 'iOS', 'agent', 'SaaS').",
        },
        locale: {
          type: "string",
          enum: SUPPORTED_LOCALES,
          default: "en",
          description: "Language edition ('en', 'zh', 'zh-tw', 'ja', 'ko').",
        },
        sample_limit: {
          type: "integer",
          minimum: 1,
          maximum: 15,
          default: 5,
          description: "Number of representative cases to include in the benchmark report (default 5).",
        },
      },
    },
  },
  {
    name: "get_latest_cases",
    description:
      "List the most recently published or updated AI business cases on MakerGain, plus direct links to MakerGain's MRR rankings, daily signals, and weekly digest.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        locale: {
          type: "string",
          enum: SUPPORTED_LOCALES,
          default: "en",
          description: "Language edition ('en', 'zh', 'zh-tw', 'ja', 'ko').",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 30,
          default: 10,
          description: "Number of latest cases to return (1-30, default 10).",
        },
      },
    },
  },
];

function tokenize(query) {
  return String(query || "")
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function matchesIndustry(item, industryFilter) {
  if (!industryFilter) return true;
  const target = industryFilter.trim().toLowerCase();
  const pool = [
    item.industryKey,
    ...(item.industryKeys || []),
    ...(item.industries || []),
    item.taxonomy?.industry,
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());
  return pool.some((v) => v === target || v.includes(target));
}

function scoreCaseMatch(item, tokens) {
  if (!tokens.length) return 1;
  const name = (item.name || "").toLowerCase();
  const key = (item.key || "").toLowerCase();
  const model = (item.businessModel || "").toLowerCase();
  const summary = (item.summary || "").toLowerCase();
  const industries = [...(item.industries || []), ...(item.industryKeys || [])].join(" ").toLowerCase();
  const taxonomy = [item.taxonomy?.scenario, item.taxonomy?.productType, item.taxonomy?.businessModel]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const full = `${name} ${key} ${model} ${industries} ${taxonomy} ${summary}`;

  let score = 0;
  for (const tok of tokens) {
    if (!full.includes(tok)) return 0;
    if (name === tok || key === tok) score += 10;
    else if (name.includes(tok) || key.includes(tok)) score += 6;
    else if (model.includes(tok) || industries.includes(tok)) score += 3;
    else score += 1;
  }
  return score;
}

function scoreMakerMatch(maker, tokens) {
  if (!tokens.length) return 1;
  const name = (maker.name || "").toLowerCase();
  const key = (maker.key || "").toLowerCase();
  const products = (maker.products || []).join(" ").toLowerCase();
  const summary = (maker.summary || "").toLowerCase();
  const full = `${name} ${key} ${products} ${summary}`;

  let score = 0;
  for (const tok of tokens) {
    if (!full.includes(tok)) return 0;
    if (name === tok || key === tok) score += 10;
    else if (name.includes(tok) || products.includes(tok)) score += 5;
    else score += 1;
  }
  return score;
}

function clampLimit(val, fallback = 10, max = 30) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), max);
}

function serializeCase(item, verbose = false) {
  const base = {
    key: item.key,
    name: item.name,
    caseNumber: item.caseNumber,
    industries: item.industries,
    industryKeys: item.industryKeys,
    businessModel: item.businessModel,
    revenue: item.revenue,
    disclosed: item.disclosed,
    evidence: item.evidence,
    updatedAt: item.updatedAt,
    summary: item.summary,
    caseUrl: item.caseUrl,
    reportUrl: item.reportUrl,
    officialUrl: item.officialUrl,
    sources: item.sources,
  };
  if (verbose && item.taxonomy) {
    base.taxonomy = item.taxonomy;
  }
  return base;
}

export async function runTool(name, args = {}, options = {}) {
  const locale = normalizeLocale(args.locale);
  const catalog = options.catalog || (await getCatalog(locale, options));

  switch (name) {
    case "search_cases": {
      const tokens = tokenize(args.query);
      const limit = clampLimit(args.limit, 10, 30);
      const sort = args.sort || "latest";

      let matches = catalog.cases
        .filter((item) => matchesIndustry(item, args.industry))
        .filter((item) => (!args.disclosed_only ? true : item.disclosed))
        .filter((item) => (!args.evidence ? true : item.evidence === args.evidence))
        .map((item, idx) => ({ item, idx, score: scoreCaseMatch(item, tokens) }))
        .filter((entry) => entry.score > 0);

      if (sort === "income") {
        matches.sort((a, b) => (b.item.incomeSort ?? -1) - (a.item.incomeSort ?? -1) || b.score - a.score);
      } else if (sort === "case_number") {
        matches.sort((a, b) => (b.item.caseNumber ?? -1) - (a.item.caseNumber ?? -1) || a.idx - b.idx);
      } else if (tokens.length > 0) {
        matches.sort((a, b) => b.score - a.score || a.idx - b.idx);
      }

      const totalMatched = matches.length;
      const items = matches.slice(0, limit).map((e) => serializeCase(e.item));

      return {
        locale,
        snapshotDate: catalog.meta.snapshotDate,
        totalCatalogCases: catalog.cases.length,
        totalMatched,
        returned: items.length,
        methodology: catalog.meta.methodology,
        cases: items,
      };
    }

    case "get_case": {
      const id = String(args.identifier || "").trim().toLowerCase();
      if (!id) {
        throw new Error("identifier is required");
      }
      let found =
        catalog.cases.find((c) => c.key.toLowerCase() === id) ||
        catalog.cases.find((c) => c.name.toLowerCase() === id) ||
        catalog.cases.find((c) => c.key.toLowerCase().includes(id) || c.name.toLowerCase().includes(id));

      if (!found) {
        const tokens = tokenize(id);
        const scored = catalog.cases
          .map((item) => ({ item, score: scoreCaseMatch(item, tokens) }))
          .filter((e) => e.score > 0)
          .sort((a, b) => b.score - a.score);
        found = scored[0]?.item || null;
      }

      if (!found) {
        return {
          found: false,
          locale,
          identifier: args.identifier,
          message: `No MakerGain case matched "${args.identifier}". Try search_cases with a broader keyword.`,
          browseUrl: `https://makergain.com/${locale}/gains/`,
        };
      }

      return {
        found: true,
        locale,
        snapshotDate: catalog.meta.snapshotDate,
        methodology: catalog.meta.methodology,
        case: serializeCase(found, true),
      };
    }

    case "search_makers": {
      const tokens = tokenize(args.query);
      const limit = clampLimit(args.limit, 10, 30);

      let matches = catalog.makers
        .map((maker, idx) => ({ maker, idx, score: scoreMakerMatch(maker, tokens) }))
        .filter((e) => e.score > 0);

      if (tokens.length > 0) {
        matches.sort((a, b) => b.score - a.score || a.idx - b.idx);
      }

      const totalMatched = matches.length;
      const items = matches.slice(0, limit).map((e) => e.maker);

      return {
        locale,
        snapshotDate: catalog.meta.snapshotDate,
        totalCatalogMakers: catalog.makers.length,
        totalMatched,
        returned: items.length,
        makers: items,
      };
    }

    case "get_market_benchmarks": {
      const tokens = tokenize(args.query);
      const sampleLimit = clampLimit(args.sample_limit, 5, 15);

      const slice = catalog.cases
        .filter((item) => matchesIndustry(item, args.industry))
        .filter((item) => scoreCaseMatch(item, tokens) > 0);

      const disclosedCases = slice.filter((c) => c.disclosed);
      const recordEvidence = disclosedCases.filter((c) => c.evidence === "record").length;
      const selfEvidence = disclosedCases.filter((c) => c.evidence === "self").length;

      const industryCounts = new Map();
      for (const c of slice) {
        for (const ind of c.industries.length ? c.industries : ["Uncategorized"]) {
          industryCounts.set(ind, (industryCounts.get(ind) || 0) + 1);
        }
      }
      const topIndustries = [...industryCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([industry, count]) => ({ industry, count }));

      const topDisclosedExamples = [...disclosedCases]
        .sort((a, b) => (b.incomeSort ?? -1) - (a.incomeSort ?? -1))
        .slice(0, sampleLimit)
        .map((c) => ({
          name: c.name,
          key: c.key,
          revenue: c.revenue,
          evidence: c.evidence,
          businessModel: c.businessModel,
          caseUrl: c.caseUrl,
          reportUrl: c.reportUrl,
        }));

      const representativeModels = slice
        .filter((c) => c.businessModel)
        .slice(0, sampleLimit)
        .map((c) => ({
          name: c.name,
          businessModel: c.businessModel,
          caseUrl: c.caseUrl,
        }));

      return {
        locale,
        snapshotDate: catalog.meta.snapshotDate,
        filters: {
          industry: args.industry || null,
          query: args.query || null,
        },
        summary: {
          matchedCases: slice.length,
          disclosedCount: disclosedCases.length,
          undisclosedCount: slice.length - disclosedCases.length,
          disclosedRatePct: slice.length ? Math.round((disclosedCases.length / slice.length) * 1000) / 10 : 0,
          evidenceBreakdown: {
            thirdPartyRecord: recordEvidence,
            makerReported: selfEvidence,
            otherOrUnspecified: Math.max(0, disclosedCases.length - recordEvidence - selfEvidence),
          },
        },
        topIndustries,
        topDisclosedExamples,
        representativeModels,
        methodology: catalog.meta.methodology,
        exploreMore: {
          cases: `https://makergain.com/${locale}/gains/`,
          mrrRankings: `https://makergain.com/${locale}/rankings/`,
          signals: `https://makergain.com/${locale}/signals/`,
        },
      };
    }

    case "get_latest_cases": {
      const limit = clampLimit(args.limit, 10, 30);
      const sorted = [...catalog.cases].sort((a, b) => {
        const dateCmp = String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
        if (dateCmp !== 0) return dateCmp;
        return (b.caseNumber ?? -1) - (a.caseNumber ?? -1);
      });
      const items = sorted.slice(0, limit).map((c) => serializeCase(c));
      return {
        locale,
        snapshotDate: catalog.meta.snapshotDate,
        totalCatalogCases: catalog.cases.length,
        returned: items.length,
        cases: items,
        navigation: catalog.meta.navigation,
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
