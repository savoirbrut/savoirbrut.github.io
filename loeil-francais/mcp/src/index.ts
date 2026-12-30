import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";

type Media = {
  title: string; description: string; media_type: "image" | "video";
  source: string; source_url: string; file_url?: string;
  thumbnail_url?: string; license: string; rights_ok: boolean;
  date?: string; attribution?: string;
};

const clean = (value: unknown) => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const externalFetch = (url: string) => fetch(url, {
  headers: { "User-Agent": "OeilMedias/0.1 (https://github.com/savoirbrut/savoirbrut.github.io)" },
  signal: AbortSignal.timeout(15000)
});

const isCompatibleLicense = (value: string) => {
  const normalized = value.toLowerCase();
  if (/(not|no|non)[\s_-]+public[\s_-]+domain|all rights reserved|copyright|unknown|restricted/.test(normalized)) return false;
  return /creativecommons\.org\/(licenses\/(by|by-sa)\/|publicdomain\/zero\/)/i.test(value)
    || /\bpublic[\s_-]+domain\b/i.test(normalized);
};

async function searchCommons(query: string, mediaType: string): Promise<Media[]> {
  const params = new URLSearchParams({
    action: "query", format: "json", generator: "search",
    gsrsearch: query, gsrnamespace: "6", gsrlimit: "12",
    prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "480"
  });
  let json: any;
  for (let attempt = 0; ; attempt++) {
    const response = await externalFetch("https://commons.wikimedia.org/w/api.php?" + params);
    if (!response.ok) throw new Error("Wikimedia Commons: HTTP " + response.status);
    json = await response.json();
    if (json.error?.code !== "cirrussearch-too-busy-error" || attempt === 3) break;
    await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
  }
  // L'API répond 200 même en erreur : ne pas la confondre avec "aucun résultat".
  if (json.error) throw new Error("Wikimedia Commons: " + json.error.code + " " + json.error.info);
  return Object.values(json.query?.pages ?? {}).map((raw: any) => {
    const info = raw.imageinfo?.[0] ?? {};
    const meta = info.extmetadata ?? {};
    const mime = String(info.mime ?? "");
    const isVideo = mime.startsWith("video/") || /\.(mp4|webm|ogv)$/i.test(info.url ?? "");
    const license = clean(meta.LicenseShortName?.value || meta.License?.value || "Unknown");
    const licenseUrl = clean(meta.LicenseUrl?.value || "");
    const rightsOk = isCompatibleLicense(license + " " + licenseUrl);
    return {
      title: clean(raw.title).replace(/^File:/, ""),
      description: clean(meta.ImageDescription?.value || ""),
      media_type: isVideo ? "video" : "image",
      source: "Wikimedia Commons",
      source_url: "https://commons.wikimedia.org/wiki/" + encodeURIComponent(raw.title.replace(/ /g, "_")),
      file_url: rightsOk ? info.url : undefined,
      thumbnail_url: info.thumburl || (rightsOk ? info.url : undefined),
      license, rights_ok: rightsOk,
      date: clean(meta.DateTimeOriginal?.value || meta.DateTime?.value || ""),
      attribution: clean(meta.Artist?.value || "")
    } satisfies Media;
  }).filter((item: Media) => mediaType === "all" || item.media_type === mediaType);
}

async function searchArchive(query: string, mediaType: string): Promise<Media[]> {
  const mediaFilter = mediaType === "video" ? " AND mediatype:movies" : mediaType === "image" ? " AND mediatype:image" : " AND (mediatype:movies OR mediatype:image)";
  const params = new URLSearchParams({ q: "(" + query + ")" + mediaFilter, "fl[]": "identifier,title,description,date,mediatype", rows: "3", output: "json" });
  const response = await externalFetch("https://archive.org/advancedsearch.php?" + params);
  if (!response.ok) throw new Error("Internet Archive search failed");
  const json: any = await response.json();
  return Promise.all((json.response?.docs ?? []).map(async (doc: any) => {
    let fileUrl: string | undefined;
    let license = "Unknown — check item rights";
    let attribution = "";
    try {
      const mr = await externalFetch("https://archive.org/metadata/" + encodeURIComponent(doc.identifier));
      if (mr.ok) {
        const metadata: any = await mr.json();
        const m = metadata.metadata ?? {};
        const licenseRef = String(m.licenseurl || m.license || m.rights || "");
        const rightsOk = isCompatibleLicense(licenseRef);
        license = licenseRef || license;
        attribution = clean(m.creator || "");
        const extension = doc.mediatype === "movies" ? /\.(mp4|webm|mov|m4v)$/i : /\.(jpg|jpeg|png|webp)$/i;
        const file = (metadata.files ?? []).find((f: any) => extension.test(f.name || "") && Number(f.size || 0) > 0);
        if (rightsOk && file) fileUrl = "https://archive.org/download/" + encodeURIComponent(doc.identifier) + "/" + file.name.split("/").map(encodeURIComponent).join("/");
      }
    } catch { /* Keep source link; never assume rights or download availability. */ }
    return {
      title: clean(doc.title || doc.identifier),
      description: clean(doc.description || ""),
      media_type: doc.mediatype === "movies" ? "video" : "image",
      source: "Internet Archive",
      source_url: "https://archive.org/details/" + encodeURIComponent(doc.identifier),
      file_url: fileUrl,
      thumbnail_url: "https://archive.org/services/img/" + encodeURIComponent(doc.identifier),
      license, rights_ok: Boolean(fileUrl), date: clean(doc.date || ""), attribution
    } satisfies Media;
  }));
}

function createServer() {
  const server = new McpServer({ name: "oeil-medias", version: "0.1.3" });
  server.registerTool(
    "search_news_media",
    {
      title: "Rechercher des médias d'actualité et d'archives",
      description: "Recherche des images et vidéos dans Wikimedia Commons et Internet Archive. Retourne les sources, dates, informations de licence et les liens de fichiers seulement lorsque les droits identifiés permettent une réutilisation. Les résultats ne prouvent jamais qu'une image montre l'événement décrit.",
      inputSchema: {
        query: z.string().min(2).max(180),
        media_type: z.enum(["all", "image", "video"]).default("all"),
        source: z.enum(["both", "commons", "archive"]).default("both")
      }
    },
    async ({ query, media_type, source }) => {
      const tasks: Promise<Media[]>[] = [];
      if (source !== "archive") tasks.push(searchCommons(query, media_type));
      if (source !== "commons") tasks.push(searchArchive(query, media_type));
      const settled = await Promise.allSettled(tasks);
      const results = settled.flatMap(result => result.status === "fulfilled" ? result.value : []);
      const failures = settled.flatMap(result => result.status === "rejected" ? [String(result.reason?.message ?? result.reason)] : []);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            query, results,
            warning: "Vérifier manuellement la date, le lieu, l'authenticité et les droits. Les archives doivent être présentées comme archives. Un lien de fichier n'est fourni que lorsque la licence identifiée est compatible.",
            source_errors: failures
          }, null, 2)
        }]
      };
    }
  );
  return server;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, *",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version"
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }
    if (url.pathname === "/health") {
      return withCors(Response.json({ service: "oeil-medias-mcp", status: "ok", version: "0.1.3" }));
    }
    if (url.pathname !== "/mcp") return withCors(new Response("Not found", { status: 404 }));
    // Sans état : ni flux SSE (GET) ni session à fermer (DELETE), le protocole autorise 405.
    if (request.method !== "POST") {
      return withCors(new Response("Method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } }));
    }
    // Certains relais envoient "*/*" ou rien ; le SDK exige les deux types et répondrait 406.
    const accept = request.headers.get("Accept") ?? "*/*";
    if (accept.includes("*/*")) {
      const headers = new Headers(request.headers);
      headers.set("Accept", "application/json, text/event-stream");
      request = new Request(request, { headers });
    }
    const server = createServer();
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    return withCors(await transport.handleRequest(request));
  }
};
