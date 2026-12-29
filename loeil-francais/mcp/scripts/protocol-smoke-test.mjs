import { spawn } from "node:child_process";

const baseUrl = "http://127.0.0.1:8787";
const child = spawn("npx", ["wrangler", "dev", "--local", "--port", "8787"], {
  stdio: ["ignore", "pipe", "pipe"]
});
let output = "";
child.stdout.on("data", (chunk) => { output += chunk.toString(); });
child.stderr.on("data", (chunk) => { output += chunk.toString(); });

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

async function notifyInitialized() {
  const response = await fetch(baseUrl + "/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "accept": "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-03-26"
    },
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error("notifications/initialized failed: HTTP " + response.status);
  response.body?.cancel().catch(() => {});
}

async function rpc(method, id, params) {
  const response = await fetch(baseUrl + "/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "accept": "application/json, text/event-stream",
      ...(method === "initialize" ? {} : { "MCP-Protocol-Version": "2025-03-26" })
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(method + " failed: HTTP " + response.status + " " + body);
  }
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const eventEnd = buffer.search(/\r?\n\r?\n/);
        if (eventEnd >= 0) {
          const eventText = buffer.slice(0, eventEnd);
          const data = eventText
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trim())
            .join("\n");
          reader.cancel().catch(() => {});
          if (!data) throw new Error(method + " returned an empty MCP event");
          return JSON.parse(data);
        }
      }
    } finally {
      reader.releaseLock();
    }
    throw new Error(method + " returned no MCP event: " + buffer);
  }
  return JSON.parse(await response.text());
}

try {
  const health = await waitForServer();
  if (health.status !== "ok") throw new Error("Health endpoint did not report ok");

  const initialized = await rpc("initialize", 1, {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "oeil-medias-ci", version: "0.1.0" }
  });
  if (initialized.error) throw new Error("MCP initialize error: " + JSON.stringify(initialized.error));
  console.log("MCP initialize: ok");
  await notifyInitialized();
  console.log("MCP initialized notification: ok");

  const listed = await rpc("tools/list", 2, {});
  const toolNames = (listed.result?.tools ?? []).map((tool) => tool.name);
  console.log("MCP tools/list: " + toolNames.join(", "));
  if (!toolNames.includes("search_news_media")) {
    throw new Error("search_news_media missing from tools/list: " + JSON.stringify(toolNames));
  }

  const called = await rpc("tools/call", 3, {
    name: "search_news_media",
    arguments: { query: "Paris", media_type: "all", source: "both" }
  });
  if (called.error || called.result?.isError) {
    throw new Error("search_news_media call failed: " + JSON.stringify(called));
  }
  console.log("MCP tools/call: response received");
  const textBlock = (called.result?.content ?? []).find((item) => item.type === "text");
  if (!textBlock?.text) throw new Error("search_news_media returned no text content");

  console.log(JSON.stringify({
    status: "ok",
    health,
    tools: toolNames,
    callReturnedText: true
  }, null, 2));
} finally {
  child.kill("SIGTERM");
}
