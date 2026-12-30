// Fiche commune à toutes les sources (noms de champs de ../catalogue/media.schema.json).
export type Resource = {
  id: string; title: string; description: string; media_type: "image" | "video";
  category: "archive" | "institution" | "witness";
  published_at?: string; captured_at?: string; location?: string; subjects?: string[];
  source_name: string; source_url: string; direct_media_url?: string; thumbnail_url?: string;
  rights_status: "public_domain" | "cc0" | "cc_by" | "cc_by_sa" | "unknown";
  license_details: string; attribution_required: boolean; attribution_text: string;
  verification_status: "unverified";
};

export function rightsStatus(license: string, ok: boolean): Resource["rights_status"] {
  if (!ok) return "unknown";
  const l = license.toLowerCase();
  if (/publicdomain\/zero|\bcc0\b/.test(l)) return "cc0";
  if (/by-sa|by sa/.test(l)) return "cc_by_sa";
  if (/licenses\/by\/|cc[ -]by/.test(l)) return "cc_by";
  return "public_domain";
}
