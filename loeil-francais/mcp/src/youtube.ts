// Recherche officielle (YouTube Data API v3). Aucun téléchargement : liens vers la publication originale.
import type { Resource } from "./catalogue.ts";

export type WitnessQuery = { query: string; published_after?: string; published_before?: string; max_results: number };
export type Witness = Resource & { author_url: string; creative_commons_declared: boolean; permission_request: string };

type Fetch = (url: string) => Promise<Response>;

const iso = (date: string, time: string) => date.includes("T") ? date : date + "T" + time + "Z";

export async function searchWitness(q: WitnessQuery, key: string, fetchFn: Fetch, now = Date.now()): Promise<Witness[]> {
  const call = async (path: string, params: Record<string, string>) => {
    const response = await fetchFn("https://www.googleapis.com/youtube/v3/" + path + "?" + new URLSearchParams({ ...params, key }));
    // Ne jamais mettre l'URL dans une erreur : elle contient la clé.
    if (!response.ok) throw new Error("YouTube: HTTP " + response.status + (response.status === 403 ? " (clé refusée ou quota du jour épuisé)" : ""));
    return response.json() as Promise<any>;
  };
  const found = await call("search", {
    part: "id", type: "video", order: "date", q: q.query, maxResults: String(q.max_results),
    publishedAfter: q.published_after ? iso(q.published_after, "00:00:00") : new Date(now - 48 * 3600_000).toISOString(),
    ...(q.published_before ? { publishedBefore: iso(q.published_before, "23:59:59") } : {})
  });
  const ids = (found.items ?? []).map((item: any) => item.id?.videoId).filter(Boolean);
  if (!ids.length) return [];
  const details = await call("videos", { part: "snippet,status,recordingDetails", id: ids.join(",") });
  return (details.items ?? []).map((v: any): Witness => {
    const url = "https://www.youtube.com/watch?v=" + v.id;
    const author = String(v.snippet?.channelTitle ?? "");
    const cc = v.status?.license === "creativeCommon";
    return {
      id: "youtube:" + v.id,
      title: String(v.snippet?.title ?? v.id),
      description: String(v.snippet?.description ?? "").slice(0, 500),
      media_type: "video",
      category: "witness",
      published_at: v.snippet?.publishedAt,
      captured_at: v.recordingDetails?.recordingDate,
      source_name: "YouTube",
      source_url: url,
      thumbnail_url: v.snippet?.thumbnails?.high?.url,
      rights_status: "unknown",
      license_details: cc ? "Creative Commons BY déclarée par la chaîne : vérifier qu'elle en est bien l'auteur." : "Licence YouTube standard : autorisation de l'auteur nécessaire.",
      attribution_required: true,
      attribution_text: author + " / YouTube",
      verification_status: "unverified",
      author_url: "https://www.youtube.com/channel/" + v.snippet?.channelId,
      creative_commons_declared: cc,
      permission_request: "Bonjour " + author + ", je travaille pour le média L'Œil Français. Êtes-vous l'auteur de cette vidéo (" + url + ") ? Où et quand l'avez-vous filmée ? Nous autorisez-vous à la diffuser sur nos réseaux avec la mention de votre nom ?"
    };
  });
}
