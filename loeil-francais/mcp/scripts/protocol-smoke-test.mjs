import { spawn } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// MCP_URL=https://… teste le serveur en ligne au lieu de lancer Wrangler.
const live = process.env.MCP_URL;
const baseUrl = live ?? "http://127.0.0.1:8787";
const child = live ? { exitCode: null, stdout: { on() {} }, stderr: { on() {} } } : spawn(process.execPath, ["./node_modules/wrangler/bin/wrangler.js", "dev", "--local", "--port", "8787"], {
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

  // Client relais : Accept "*/*", réponse attendue en JSON simple.
  const raw = (body) => fetch(baseUrl + "/mcp", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "*/*" },
    body: JSON.stringify({ jsonrpc: "2.0", ...body }), signal: AbortSignal.timeout(15000)
  });
  const init = await raw({ id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "relay", version: "1" } } });
  if (init.status !== 200 || (await init.json()).result?.serverInfo?.name !== "oeil-medias") throw new Error("initialize with Accept */* failed: " + init.status);
  const notified = await raw({ method: "notifications/initialized" });
  if (notified.status !== 202) throw new Error("notifications/initialized: " + notified.status);
  const rawList = await raw({ id: 2, method: "tools/list" });
  if ((await rawList.json()).result?.tools?.[0]?.name !== "search_news_media") throw new Error("tools/list with Accept */* failed");
  const preflight = await fetch(baseUrl + "/mcp", { method: "OPTIONS", signal: AbortSignal.timeout(15000) });
  if (preflight.status !== 204 || preflight.headers.get("access-control-allow-origin") !== "*") throw new Error("CORS preflight failed");
  const got = await fetch(baseUrl + "/mcp", { signal: AbortSignal.timeout(15000) });
  if (got.status !== 405) throw new Error("GET /mcp should be 405, got " + got.status);
  console.log("relay client, CORS, GET 405: ok");

  await withTimeout(client.connect(transport), 15000, "MCP initialize");
  console.log("MCP initialize: ok");

  const listed = await withTimeout(client.listTools(), 15000, "MCP tools/list");
  const toolNames = listed.tools.map((tool) => tool.name);
  if (!toolNames.includes("search_news_media")) {
    throw new Error("search_news_media missing from tools/list: " + JSON.stringify(toolNames));
  }
  if (!toolNames.includes("search_dvids_media")) throw new Error("search_dvids_media missing");
  if (!toolNames.includes("search_witness_videos")) throw new Error("search_witness_videos missing");
  console.log("MCP tools/list: " + toolNames.join(", "));
  const videos = await withTimeout(client.callTool({ name: "search_news_media", arguments: { query: "Kyiv", media_type: "video", source: "commons" } }), 35000, "video search");
  const found = JSON.parse(videos.content[0].text);
  console.log("Commons videos: " + found.results.length + " " + JSON.stringify(found.source_errors));
  const dvids = await withTimeout(client.callTool({ name: "search_dvids_media", arguments: { query: "flood", max_results: 3 } }), 35000, "DVIDS call");
  console.log("DVIDS: " + (dvids.isError ? "" : "ok ") + dvids.content[0].text.slice(0, 300));

  const called = await withTimeout(client.callTool({
    name: "search_news_media",
    arguments: { query: "Paris", media_type: "image", source: "commons" }
  }), 35000, "MCP tools/call");
  if (called.isError) throw new Error("search_news_media returned an MCP tool error");
  const textBlock = (called.content ?? []).find((item) => item.type === "text");
  if (!textBlock?.text) throw new Error("search_news_media returned no text content");
  const payload = JSON.parse(textBlock.text);
  console.log("MCP tools/call: " + payload.results.length + " results, source errors: " + JSON.stringify(payload.source_errors));
  if (!payload.results.length && !payload.source_errors.length) throw new Error("Empty result for a broad query, with no error reported");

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
