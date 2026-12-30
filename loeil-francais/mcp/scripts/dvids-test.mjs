// Vérifie la requête et la conversion DVIDS avec des réponses simulées (aucune clé, aucun réseau).
import assert from "node:assert/strict";
import { searchDvids } from "../src/dvids.ts";

const urls = [];
const assets = {
  "video:1": { title: "V", url: "https://www.dvidshub.net/video/1", credit: [{ rank: "Sgt.", name: "A. Smith" }], date_published: "2026-12-30T08:00:00Z",
    files: [{ src: "https://x/4k.mp4", type: "video/mp4", width: 3840 }, { src: "https://x/hd.mp4", type: "video/mp4", width: 1920 }] },
  "image:2": { title: "I", url: "https://www.dvidshub.net/image/2", credit: "Courtesy Photo", image: "https://x/2.jpg" }
};
const fake = async (url) => {
  urls.push(new URL(url));
  const u = urls.at(-1);
  return Response.json(u.pathname === "/search"
    ? { results: [{ id: "video:1", type: "video", city: "Kyiv", country: "Ukraine" }, { id: "image:2", type: "image" }] }
    : { results: assets[u.searchParams.get("id")] });
};
const [video, image] = await searchDvids({ query: "flood", media_type: "all", published_from: "2026-12-29", published_to: "2026-12-30", max_results: 5 }, "k", fake);

const search = urls[0].searchParams;
assert.deepEqual(search.getAll("type[]"), ["image", "video"]);
assert.equal(search.get("from_publishdate"), "2026-12-29T00:00:00Z");
assert.equal(search.get("to_publishdate"), "2026-12-30T23:59:59Z");
assert.equal(video.direct_media_url, "https://x/hd.mp4");
assert.equal(video.rights_status, "public_domain");
assert.equal(video.location, "Kyiv, Ukraine");
assert.equal(video.attribution_text, "Sgt. A. Smith / DVIDS");
assert.equal(image.direct_media_url, undefined, "no file link for Courtesy media");
assert.equal(image.rights_status, "unknown");
await assert.rejects(searchDvids({ media_type: "all", max_results: 1 }, "SECRET", async () => new Response("", { status: 403 })),
  (error) => !error.message.includes("SECRET") && error.message.includes("403"));
console.log("DVIDS mapping: ok");
