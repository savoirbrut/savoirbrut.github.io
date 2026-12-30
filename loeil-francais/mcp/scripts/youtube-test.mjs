// Réponses simulées : aucune clé, aucun réseau.
import assert from "node:assert/strict";
import { searchWitness } from "../src/youtube.ts";

const urls = [];
const fake = async (url) => {
  const u = new URL(url); urls.push(u);
  return Response.json(u.pathname.endsWith("/search") ? { items: [{ id: { videoId: "abc" } }] }
    : { items: [{ id: "abc", snippet: { title: "T", channelTitle: "Témoin", channelId: "C1", publishedAt: "2026-12-30T07:00:00Z" }, status: { license: "youtube" } }] });
};
const [v] = await searchWitness({ query: "flood", max_results: 3 }, "k", fake, Date.parse("2026-12-30T12:00:00Z"));
assert.equal(urls[0].searchParams.get("publishedAfter"), "2026-12-28T12:00:00.000Z");
assert.equal(v.source_url, "https://www.youtube.com/watch?v=abc");
assert.equal(v.direct_media_url, undefined);
assert.equal(v.verification_status, "unverified");
assert.equal(v.creative_commons_declared, false);
await assert.rejects(searchWitness({ query: "x", max_results: 1 }, "SECRET", async () => new Response("", { status: 403 })),
  (e) => !e.message.includes("SECRET"));
console.log("YouTube mapping: ok");
