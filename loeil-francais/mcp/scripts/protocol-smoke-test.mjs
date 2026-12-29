import { spawn } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const baseUrl = "http://127.0.0.1:8787";
const child = spawn(process.execPath, ["./node_modules/wrangler/bin/wrangler.js", "dev", "--local", "--port", "8787"], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true
});
let output = "";
child.stdout.on("data", (chunk) => { output += chunk.toString(); });
child.stderr.on("data", (chunk) => { output += chunk.toString(); });

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label + " timed out after " + ms + "ms")), ms);
    })
  ]).finally(() => clearTimeout(timer));
}

async function waitForServer() {
  const end = Date.now() + 45000;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error("Wrangler exited early: " + output);
    try {
      const response = await fetch(baseUrl + "/health", { signal: AbortSignal.timeout(1500) });
      if (response.ok) return await response.json();
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 750));
  }
  throw new Error("Wrangler did not become ready: " + output);
}

const client = new Client({ name: "oeil-medias-ci", version: "0.1.0" });
const transport = new StreamableHTTPClientTransport(new URL(baseUrl + "/mcp"));

try {
  const health = await waitForServer();
  if (health.status !== "ok") throw new Error("Health endpoint did not report ok");

  await withTimeout(client.connect(transport), 15000, "MCP initialize");
  console.log("MCP initialize: ok");

  const listed = await withTimeout(client.listTools(), 15000, "MCP tools/list");
  const toolNames = listed.tools.map((tool) => tool.name);
  if (!toolNames.includes("search_news_media")) {
    throw new Error("search_news_media missing from tools/list: " + JSON.stringify(toolNames));
  }
  console.log("MCP tools/list: " + toolNames.join(", "));

  const called = await withTimeout(client.callTool({
    name: "search_news_media",
    arguments: { query: "Paris", media_type: "image", source: "commons" }
  }), 35000, "MCP tools/call");
  if (called.isError) throw new Error("search_news_media returned an MCP tool error");
  const textBlock = (called.content ?? []).find((item) => item.type === "text");
  if (!textBlock?.text) throw new Error("search_news_media returned no text content");
  console.log("MCP tools/call: response received");

  console.log(JSON.stringify({
    status: "ok",
    health,
    tools: toolNames,
    callReturnedText: true
  }, null, 2));
} finally {
  try {
    await withTimeout(client.close(), 3000, "MCP client close");
  } catch {}
  if (child.pid) {
    try { process.kill(-child.pid, "SIGTERM"); } catch {}
  }
}
