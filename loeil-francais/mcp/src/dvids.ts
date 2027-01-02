import type { Resource } from "./catalogue.ts";

const API = "https://api.dvidshub.net";

export type DvidsQuery = {
  query?: string; media_type: "all" | "image" | "video";
  country?: string; city?: string; published_from?: string; published_to?: string;
  max_results: number;
};

type Fetch = (url: string) => Promise<Response>;
// Tolère un collage avec libellé, guillemets ou seconde clé autour de la clé publique.
export const cleanKey = (raw: string) => raw.match(/key-[A-Za-z0-9]+/)?.[0] ?? raw.trim();

async function call(path: string, params: URLSearchParams, fetchFn: Fetch): Promise<any> {
  // Ne jamais mettre l'URL dans une erreur : elle contient la clé.
  const response = await fetchFn(API + path + "?" + params);
  if (!response.ok) {
    // Le motif de DVIDS, sans jamais laisser passer la clé.
    const why = (await response.text().catch(() => "")).split(params.get("api_key")!).join("***").slice(0, 300);
    const k = params.get("api_key")!;  // forme seulement, jamais la valeur
    const shape = response.status === 403 ? ` [clé : ${k.length} caractères, préfixe key- ${k.startsWith("key-") ? "oui" : "non"}, espaces ou guillemets ${/[\s"']/.test(k) ? "oui" : "non"}]` : "";
    throw new Error("DVIDS: HTTP " + response.status + (response.status === 403 ? " (clé refusée)" : "") + " " + why + shape);
  }
  return response.json();
}

// "2026-12-30" devient un horodatage ISO 8601 complet ; une date de fin inclut toute la journée.
const iso = (date: string, time: string) => date.includes("T") ? date : date + "T" + time + "Z";

function videoFile(files: any[]): string | undefined {
  const mp4 = files.filter(f => f?.src && (!f.type || String(f.type).includes("mp4")));
  const fits = mp4.filter(f => Number(f.width || 0) <= 1920).sort((a, b) => Number(b.width || 0) - Number(a.width || 0));
  return (fits[0] ?? mp4[0])?.src;
}

export async function searchDvids(q: DvidsQuery, key: string, fetchFn: Fetch): Promise<Resource[]> {
  const params = new URLSearchParams({ api_key: cleanKey(key), max_results: String(q.max_results), sort: "publishdate", sortdir: "desc", thumb_width: "480", thumb_height: "360" });
  for (const type of q.media_type === "all" ? ["image", "video"] : [q.media_type]) params.append("type[]", type);
  if (q.query) params.set("q", q.query);
  if (q.country) params.set("country", q.country);
  if (q.city) params.set("city", q.city);
  if (q.published_from) params.set("from_publishdate", iso(q.published_from, "00:00:00"));
  if (q.published_to) params.set("to_publishdate", iso(q.published_to, "23:59:59"));
  const found = await call("/search", params, fetchFn);

  return Promise.all((found.results ?? []).map(async (hit: any): Promise<Resource> => {
    let asset: any = {};
    try {
      asset = (await call("/asset", new URLSearchParams({ api_key: cleanKey(key), id: String(hit.id) }), fetchFn)).results ?? {};
    } catch { /* Sans fiche détaillée : lien vers la page seulement. */ }
    const isVideo = String(hit.type) === "video";
    // DVIDS écrit "Courtesy ..." quand l'auteur n'est pas un militaire identifié : droits non établis.
    const names: string[] = Array.isArray(asset.credit) ? asset.credit.map((c: any) => [c.rank, c.name].filter(Boolean).join(" ")).filter(Boolean) : [];
    const credit = names.join(", ") || String(asset.credit || hit.credit || "");
    const rightsOk = names.length > 0 && !/courtesy|©|copyright/i.test(credit + " " + (asset.description ?? ""));
    const place = asset.location ?? hit;
    return {
      id: "dvids:" + hit.id,
      title: String(asset.title || hit.title || hit.id),
      description: String(asset.description || hit.short_description || ""),
      media_type: isVideo ? "video" : "image",
      category: "institution",
      published_at: asset.date_published || hit.date_published,
      captured_at: asset.date || hit.date,
      location: [place.city, place.state, place.country].filter(Boolean).join(", "),
      subjects: String(hit.keywords || "").split(",").map((s: string) => s.trim()).filter(Boolean),
      source_name: "DVIDS",
      source_url: String(asset.url || hit.url),
      direct_media_url: !rightsOk ? undefined : isVideo ? videoFile(asset.files ?? []) : asset.image,
      thumbnail_url: typeof asset.thumbnail === "string" ? asset.thumbnail : asset.thumbnail?.url ?? hit.thumbnail,
      rights_status: rightsOk ? "public_domain" : "unknown",
      license_details: rightsOk
        ? "Œuvre du gouvernement américain, domaine public sauf mention contraire. Ne pas suggérer un soutien du département de la Défense. https://www.dvidshub.net/about/copyright"
        : "Auteur non identifié ou tiers : vérifier les droits sur la page DVIDS.",
      attribution_required: true,
      attribution_text: (credit ? credit + " / " : "") + "DVIDS",
      verification_status: "unverified"
    };
  }));
}
