export const SUPPORTED_LOCALES = ["en", "zh", "zh-tw", "ja", "ko"];

export const DEFAULT_ORIGIN = (process.env.MAKERGAIN_ORIGIN || "https://makergain.com").replace(/\/+$/, "");
const DEFAULT_TTL_MS = Number(process.env.MAKERGAIN_CACHE_TTL_MS || 15 * 60 * 1000);
const USER_AGENT = "makergain-mcp/0.1.0 (+https://makergain.com)";

const cache = new Map();

export function normalizeLocale(input) {
  if (!input || typeof input !== "string") return "en";
  const raw = input.trim().toLowerCase().replace(/_/g, "-");
  if (raw === "zh-cn" || raw === "zh-hans" || raw === "zh") return "zh";
  if (raw === "zh-tw" || raw === "zh-hk" || raw === "zh-hant") return "zh-tw";
  if (raw.startsWith("ja")) return "ja";
  if (raw.startsWith("ko")) return "ko";
  if (raw.startsWith("en")) return "en";
  return SUPPORTED_LOCALES.includes(raw) ? raw : "en";
}

function extractSlugFromUrl(url, segment) {
  if (!url) return "";
  const match = url.match(new RegExp(`/${segment}/([^/?#]+)`));
  return match ? decodeURIComponent(match[1]) : "";
}

function parseSourceLine(line) {
  const trimmed = line.replace(/^\s*-\s*/, "").trim();
  const idx = trimmed.lastIndexOf(": http");
  if (idx !== -1) {
    return {
      label: trimmed.slice(0, idx).trim(),
      url: trimmed.slice(idx + 2).trim(),
    };
  }
  const httpIdx = trimmed.indexOf("http");
  if (httpIdx !== -1) {
    return {
      label: trimmed.slice(0, httpIdx).replace(/[:\-\s]+$/, "").trim() || "Source",
      url: trimmed.slice(httpIdx).trim(),
    };
  }
  return { label: trimmed, url: "" };
}

/**
 * Parse MakerGain's /{locale}/llms-full.txt into structured metadata, cases, and makers.
 */
export function parseLlmsFullText(text, locale = "en") {
  const lines = String(text || "").split(/\r?\n/);
  const meta = {
    locale,
    snapshotDate: "",
    publishedCases: 0,
    publishedMakers: 0,
    methodology: "",
    navigation: {},
  };
  const cases = [];
  const makers = [];

  let section = "header";
  let current = null;
  let inSources = false;

  const flush = () => {
    if (!current) return;
    if (current._kind === "case") {
      delete current._kind;
      if (!current.key) {
        current.key = extractSlugFromUrl(current.caseUrl, "cases") || slugify(current.name);
      }
      cases.push(current);
    } else if (current._kind === "maker") {
      delete current._kind;
      if (!current.key) {
        current.key = extractSlugFromUrl(current.profileUrl, "makers") || slugify(current.name);
      }
      makers.push(current);
    }
    current = null;
    inSources = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.startsWith("> Snapshot date:")) {
      const dateMatch = line.match(/Snapshot date:\s*([0-9-]+)/);
      const casesMatch = line.match(/Published cases:\s*(\d+)/);
      const makersMatch = line.match(/Published makers:\s*(\d+)/);
      if (dateMatch) meta.snapshotDate = dateMatch[1];
      if (casesMatch) meta.publishedCases = Number(casesMatch[1]);
      if (makersMatch) meta.publishedMakers = Number(makersMatch[1]);
      continue;
    }

    if (line.startsWith("> Methodology:")) {
      meta.methodology = line.slice("> Methodology:".length).trim();
      continue;
    }

    if (line.startsWith("## Navigation")) {
      flush();
      section = "navigation";
      continue;
    }
    if (line.startsWith("## AI Business Cases")) {
      flush();
      section = "cases";
      continue;
    }
    if (line.startsWith("## Independent Makers")) {
      flush();
      section = "makers";
      continue;
    }

    if (section === "navigation" && line.startsWith("- ")) {
      const idx = line.indexOf(": http");
      if (idx !== -1) {
        const label = line.slice(2, idx).trim();
        const url = line.slice(idx + 2).trim();
        meta.navigation[label] = url;
      }
      continue;
    }

    if ((section === "cases" || section === "makers") && line.startsWith("### ")) {
      flush();
      const name = line.slice(4).trim();
      if (section === "cases") {
        current = {
          _kind: "case",
          key: "",
          name,
          caseUrl: "",
          reportUrl: "",
          officialUrl: "",
          industries: [],
          businessModel: "",
          revenue: "",
          updatedAt: "",
          summary: "",
          sources: [],
        };
      } else {
        current = {
          _kind: "maker",
          key: "",
          name,
          profileUrl: "",
          identityUrl: "",
          products: [],
          updatedAt: "",
          summary: "",
          sources: [],
        };
      }
      inSources = false;
      continue;
    }

    if (!current) continue;

    if (inSources && /^\s{2,}-\s+/.test(rawLine)) {
      current.sources.push(parseSourceLine(rawLine));
      continue;
    }

    if (line.startsWith("- ")) {
      inSources = false;
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const field = line.slice(2, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();

      if (field === "Sources") {
        inSources = true;
      } else if (current._kind === "case") {
        switch (field) {
          case "Case":
            current.caseUrl = value;
            current.key = extractSlugFromUrl(value, "cases") || current.key;
            break;
          case "Report":
            current.reportUrl = value;
            break;
          case "Official":
            current.officialUrl = value;
            break;
          case "Industries":
            current.industries = value.split(",").map((s) => s.trim()).filter(Boolean);
            break;
          case "Business model":
            current.businessModel = value;
            break;
          case "Revenue":
            current.revenue = value;
            break;
          case "Updated":
            current.updatedAt = value;
            break;
          case "Summary":
            current.summary = value;
            break;
        }
      } else if (current._kind === "maker") {
        switch (field) {
          case "Profile":
            current.profileUrl = value;
            current.key = extractSlugFromUrl(value, "makers") || current.key;
            break;
          case "Identity":
            current.identityUrl = value;
            break;
          case "Products":
            current.products = value.split(",").map((s) => s.trim()).filter(Boolean);
            break;
          case "Updated":
            current.updatedAt = value;
            break;
          case "Summary":
            current.summary = value;
            break;
        }
      }
    }
  }

  flush();

  if (!meta.publishedCases) meta.publishedCases = cases.length;
  if (!meta.publishedMakers) meta.publishedMakers = makers.length;

  return { meta, cases, makers };
}

function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Enrich parsed cases with structured fields from /{locale}/static-content-index.json.
 */
export function mergeIndexMetadata(catalog, indexJson) {
  const rows = Array.isArray(indexJson?.rows) ? indexJson.rows : [];
  const byKey = new Map();
  for (const row of rows) {
    if (row && row.key) byKey.set(row.key, row);
  }

  for (const item of catalog.cases) {
    const row = byKey.get(item.key);
    if (row) {
      item.caseNumber = typeof row.caseNumber === "number" ? row.caseNumber : null;
      item.incomeSort = typeof row.incomeSort === "number" ? row.incomeSort : null;
      item.industryKey = row.industry || null;
      item.industryKeys = Array.isArray(row.industries) ? row.industries : row.industry ? [row.industry] : [];
      item.disclosed = Boolean(row.disclosed);
      item.undisclosed = Boolean(row.undisclosed);
      item.zero = Boolean(row.zero);
      item.evidence = row.evidence || "unknown";
      item.state = row.state || "operating";
      item.taxonomy = row.taxonomy || null;
      if (!item.businessModel && row.taxonomy?.businessModel) {
        item.businessModel = row.taxonomy.businessModel;
      }
    } else {
      const undisclosedHint = /undisclosed|未披露|未公開|비공개|unknown, not zero/i.test(item.revenue || "");
      item.caseNumber = null;
      item.incomeSort = null;
      item.industryKey = null;
      item.industryKeys = [];
      item.disclosed = Boolean(item.revenue && !undisclosedHint);
      item.undisclosed = !item.disclosed;
      item.zero = false;
      item.evidence = /record|记录|紀錄|記録|기록/i.test(item.revenue || "")
        ? "record"
        : /self|maker-reported|自述|自己申告|자체/i.test(item.revenue || "")
          ? "self"
          : "unknown";
      item.state = "operating";
      item.taxonomy = null;
    }
  }

  if (indexJson?.buildId) {
    catalog.meta.buildId = indexJson.buildId;
  }
  return catalog;
}

async function fetchText(url, fetchImpl = fetch) {
  const res = await fetchImpl(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/plain, application/json;q=0.9, */*;q=0.8",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

export async function getCatalog(localeInput = "en", options = {}) {
  const locale = normalizeLocale(localeInput);
  const origin = (options.origin || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const fetchImpl = options.fetchImpl || fetch;
  const cacheKey = `${origin}::${locale}`;

  if (!options.bypassCache) {
    const entry = cache.get(cacheKey);
    if (entry && Date.now() - entry.fetchedAt < ttlMs) {
      return entry.data;
    }
  }

  const llmsUrl = `${origin}/${locale}/llms-full.txt`;
  const indexUrl = `${origin}/${locale}/static-content-index.json`;

  const [llmsResult, indexResult] = await Promise.allSettled([
    fetchText(llmsUrl, fetchImpl),
    fetchText(indexUrl, fetchImpl).then((txt) => JSON.parse(txt)),
  ]);

  if (llmsResult.status !== "fulfilled") {
    throw new Error(`Failed to fetch MakerGain catalog (${llmsUrl}): ${llmsResult.reason?.message || llmsResult.reason}`);
  }

  const catalog = parseLlmsFullText(llmsResult.value, locale);
  if (indexResult.status === "fulfilled") {
    mergeIndexMetadata(catalog, indexResult.value);
  } else {
    mergeIndexMetadata(catalog, null);
  }

  cache.set(cacheKey, { fetchedAt: Date.now(), data: catalog });
  return catalog;
}

export function clearCatalogCache() {
  cache.clear();
}
