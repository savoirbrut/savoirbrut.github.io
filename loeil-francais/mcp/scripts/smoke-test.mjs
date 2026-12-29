const timeout = (ms) => AbortSignal.timeout(ms);

async function getJson(label, url) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "OeilMediasSmokeTest/0.1 (GitHub Actions)" },
        signal: timeout(15000)
      });
      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`${label}: temporary HTTP ${response.status}`);
        }
        throw new Error(`${label}: HTTP ${response.status}`);
      }
      const data = await response.json();
      if (data.error?.code === "cirrussearch-too-busy-error" && attempt < 3) {
        throw new Error(`${label}: Wikimedia search temporarily busy`);
      }
      return data;
    } catch (error) {
      lastError = error;
      if (attempt === 3) break;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt)));
    }
  }
  throw lastError ?? new Error(label + ": request failed");
}

const commonsUrl = new URL("https://commons.wikimedia.org/w/api.php");
for (const [key, value] of Object.entries({
  action: "query",
  format: "json",
  origin: "*",
  generator: "search",
  gsrsearch: "Paris",
  gsrnamespace: "6",
  gsrlimit: "2",
  prop: "imageinfo",
  iiprop: "url|extmetadata|mime",
  iiurlwidth: "320"
})) commonsUrl.searchParams.set(key, value);

const archiveUrl = new URL("https://archive.org/advancedsearch.php");
archiveUrl.searchParams.set("q", '(Paris) AND (mediatype:movies OR mediatype:image)');
for (const field of ["identifier", "title", "date", "mediatype"]) archiveUrl.searchParams.append("fl[]", field);
archiveUrl.searchParams.set("rows", "2");
archiveUrl.searchParams.set("output", "json");

const [commons, archive] = await Promise.all([
  getJson("Wikimedia Commons", commonsUrl),
  getJson("Internet Archive", archiveUrl)
]);

const commonsCount = Object.keys(commons.query?.pages ?? {}).length;
const archiveCount = archive.response?.docs?.length ?? 0;
const commonsBusy = commons.error?.code === "cirrussearch-too-busy-error";
if (commons.error && !commonsBusy) throw new Error("Wikimedia Commons API error: " + JSON.stringify(commons.error));
if (!commonsBusy && commonsCount === 0) throw new Error("Wikimedia Commons: no test results returned for broad query Paris");
if (archiveCount === 0) throw new Error("Internet Archive: no test results returned for broad query Paris");

console.log(JSON.stringify({
  status: commonsBusy ? "degraded_upstream_search_busy" : "ok",
  checks: [
    { source: "Wikimedia Commons", status: commonsBusy ? "temporarily_busy" : "ok", results: commonsCount },
    { source: "Internet Archive", status: "ok", results: archiveCount }
  ]
}, null, 2));
