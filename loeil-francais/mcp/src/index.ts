import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { rightsStatus, type Resource } from "./catalogue.ts";
import { searchDvids } from "./dvids.ts";
import { searchWitness } from "./youtube.ts";

type RateLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> };
type Env = { DVIDS_API_KEY?: string; YOUTUBE_API_KEY?: string; IP_LIMIT?: RateLimiter; GLOBAL_LIMIT?: RateLimiter };

const toResource = (m: Media): Resource => ({
  id: (m.source === "Wikimedia Commons" ? "commons:" : "archive:") + decodeURIComponent(m.source_url.split("/").pop() ?? ""),
  title: m.title, description: m.description, media_type: m.media_type, category: "archive",
  captured_at: m.date || undefined,
  source_name: m.source, source_url: m.source_url, direct_media_url: m.file_url, thumbnail_url: m.thumbnail_url,
  rights_status: rightsStatus(m.license, m.rights_ok), license_details: m.license,
  attribution_required: !/public domain|cc0/i.test(m.license), attribution_text: m.attribution || m.source,
  verification_status: "unverified"
});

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
    gsrsearch: query + (mediaType === "video" ? " filetype:video" : mediaType === "image" ? " filetype:bitmap|drawing" : ""), gsrnamespace: "6", gsrlimit: "12",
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

function createServer(env: Env) {
  const server = new McpServer({ name: "oeil-medias", version: "0.3.0" });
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
      const results = settled.flatMap(result => result.status === "fulfilled" ? result.value.map(toResource) : []);
      const failures = settled.flatMap(result => result.status === "rejected" ? [String(result.reason?.message ?? result.reason)] : []);
      if (failures.length) console.error(failures.join("; "));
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
  server.registerTool(
    "search_dvids_media",
    {
      title: "Rechercher des médias militaires et institutionnels américains (DVIDS)",
      description: "Photos et vidéos récentes de DVIDS (département de la Défense des États-Unis), triées de la plus récente à la plus ancienne. query accepte une personne, un événement ou un lieu (en anglais). Le lien de fichier n'est fourni que si l'auteur est identifié. Une image ne prouve pas à elle seule l'événement décrit.",
      inputSchema: {
        query: z.string().min(2).max(180).optional(),
        media_type: z.enum(["all", "image", "video"]).default("all"),
        country: z.string().max(60).optional().describe("Pays de prise de vue"),
        city: z.string().max(60).optional().describe("Ville de prise de vue"),
        published_from: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/).optional().describe("AAAA-MM-JJ"),
        published_to: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/).optional().describe("AAAA-MM-JJ"),
        max_results: z.number().int().min(1).max(10).default(6)
      }
    },
    async (args) => {
      const key = env.DVIDS_API_KEY;
      if (!key) return { isError: true, content: [{ type: "text", text: "DVIDS n'est pas encore activé : la clé DVIDS_API_KEY manque dans les secrets du Worker." }] };
      try {
        const results = await searchDvids(args, key, externalFetch);
        return { content: [{ type: "text", text: JSON.stringify({ results, warning: "Vérifier la date, le lieu et les droits avant publication." }, null, 2).replaceAll(key, "***") }] };
      } catch (error) {
        const message = error instanceof Error && error.message.startsWith("DVIDS:") ? error.message : "DVIDS: source injoignable";
        console.error(message);
        return { isError: true, content: [{ type: "text", text: message }] };
      }
    }
  );
  server.registerTool(
    "search_witness_videos",
    {
      title: "Rechercher des vidéos publiques de témoins (YouTube)",
      description: "Vidéos YouTube récentes (48 h par défaut) liées à une actualité, avec auteur, date, lien original et message de demande d'autorisation. Toutes sont NON VÉRIFIÉES et aucune n'est téléchargée. Chercher aussi avec des mots de la langue du pays.",
      inputSchema: {
        query: z.string().min(2).max(180),
        published_after: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/).optional().describe("AAAA-MM-JJ"),
        published_before: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/).optional().describe("AAAA-MM-JJ"),
        max_results: z.number().int().min(1).max(15).default(8)
      }
    },
    async (args) => {
      const key = env.YOUTUBE_API_KEY;
      if (!key) return { isError: true, content: [{ type: "text", text: "La recherche YouTube n'est pas activée : la clé YOUTUBE_API_KEY manque dans les secrets du Worker." }] };
      try {
        const results = await searchWitness(args, key, externalFetch);
        return { content: [{ type: "text", text: JSON.stringify({ results, warning: "Vidéos non vérifiées : contrôler l'auteur, la date de tournage et le lieu, et obtenir une autorisation écrite avant diffusion." }, null, 2).replaceAll(key, "***") }] };
      } catch (error) {
        const message = error instanceof Error && error.message.startsWith("YouTube:") ? error.message : "YouTube: source injoignable";
        console.error(message);
        return { isError: true, content: [{ type: "text", text: message }] };
      }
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
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }
    if (url.pathname === "/health") {
      return withCors(Response.json({ service: "oeil-medias-mcp", status: "ok", version: "0.3.0" }));
    }
    if (url.pathname !== "/mcp") return withCors(new Response("Not found", { status: 404 }));
    // Sans état : ni flux SSE (GET) ni session à fermer (DELETE), le protocole autorise 405.
    if (request.method !== "POST") {
      return withCors(new Response("Method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } }));
    }
    if (Number(request.headers.get("Content-Length") ?? 0) > 16384) {
      return withCors(new Response("Payload too large", { status: 413 }));
    }
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const allowed = (await env.IP_LIMIT?.limit({ key: ip }))?.success !== false
      && (await env.GLOBAL_LIMIT?.limit({ key: "all" }))?.success !== false;
    if (!allowed) {
      console.warn("rate limit reached");
      return withCors(new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } }));
    }
    // Certains relais envoient "*/*" ou rien ; le SDK exige les deux types et répondrait 406.
    const accept = request.headers.get("Accept") ?? "*/*";
    if (accept.includes("*/*")) {
      const headers = new Headers(request.headers);
      headers.set("Accept", "application/json, text/event-stream");
      request = new Request(request, { headers });
    }
    const server = createServer(env);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    return withCors(await transport.handleRequest(request));
  }
};
