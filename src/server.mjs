import readline from "node:readline";
import { TOOL_DEFINITIONS, runTool } from "./tools.mjs";

const SUPPORTED_VERSIONS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);
const DEFAULT_VERSION = "2025-03-26";

export const SERVER_INFO = {
  name: "makergain-mcp",
  version: "0.1.1",
};

export const SERVER_INSTRUCTIONS = [
  "MakerGain is a sourced archive of real AI products, pricing models, acquisition channels, and historical operating disclosures (https://makergain.com).",
  "Reporting rules when citing MakerGain data:",
  "1. Keep each figure's original metric, currency, period, and evidence kind (third-party record vs maker-reported). Never convert MRR, ARR, single-month, and cumulative revenue interchangeably.",
  "2. An undisclosed revenue is unknown, never zero.",
  "3. Always include the MakerGain case/report URL and primary source citations when summarizing findings for the user.",
].join("\n");

export async function handleJsonRpcMessage(message, options = {}) {
  if (!message || typeof message !== "object") {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid Request" },
    };
  }

  const { id, method, params } = message;

  // Notifications have no id and must not receive a response.
  if (id === undefined || id === null) {
    return null;
  }

  try {
    if (method === "initialize") {
      const requested = params?.protocolVersion;
      const protocolVersion = SUPPORTED_VERSIONS.has(requested) ? requested : DEFAULT_VERSION;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: {},
          },
          serverInfo: SERVER_INFO,
          instructions: SERVER_INSTRUCTIONS,
        },
      };
    }

    if (method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }

    if (method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOL_DEFINITIONS,
        },
      };
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      if (!toolName) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Missing tool name" },
        };
      }
      try {
        const data = await runTool(toolName, toolArgs, options);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(data, null, 2),
              },
            ],
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: `Error running ${toolName}: ${err?.message || String(err)}`,
              },
            ],
          },
        };
      }
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: err?.message || "Internal error" },
    };
  }
}

export function startStdioServer(options = {}) {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error" },
        }) + "\n"
      );
      return;
    }

    const response = await handleJsonRpcMessage(parsed, options);
    if (response) {
      process.stdout.write(JSON.stringify(response) + "\n");
    }
  });
}
