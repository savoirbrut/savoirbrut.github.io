"""Photos libres (Wikimedia Commons) tirées des articles Wikipédia de chaque lieu : aucune recherche saturée."""
import json, os, re, time, urllib.parse, urllib.request

UA = {"User-Agent": "OeilMedias/0.3 (https://github.com/savoirbrut/savoirbrut.github.io)"}
LIBRE = re.compile(r"^(cc0|public domain|cc by(-sa)? [\d.]+)", re.I)
HORS = re.compile(r"map|flag|logo|locator|coat|seal|emblem|icon|chart|signature|plan|blason|carte|\.svg|\.png|\.tif|\.gif", re.I)
SUJETS = {
    "cachemire": ["Gurez", "Srinagar"],
    "ukraine": ["Kyiv", "Maidan Nezalezhnosti"],
    "cuba": ["Havana", "Malecón, Havana"],
    "somalie": ["Mogadishu"],
    "kenya": ["Supreme Court of Kenya", "Nairobi"],
    "montataire": ["Montataire"],
    "macron": ["Élysée Palace", "Emmanuel Macron"],
    "changements": ["La Poste (France)", "Post box"],
}

def get(url):
    for essai in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as x:
            print("essai", essai, x, flush=True)
            time.sleep(8 * (essai + 1))
    raise RuntimeError(url)

def texte(m, k):
    return " ".join(re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).split())

credits = []
for sujet, articles in SUJETS.items():
    os.makedirs(f"photos2/{sujet}", exist_ok=True)
    n = 0
    for titre in articles:
        if n >= 3:
            break
        try:
            p = dict(action="query", format="json", generator="images", titles=titre, redirects=1, gimlimit=60,
                     prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=1920)
            r = json.loads(get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p)))
            for page in r.get("query", {}).get("pages", {}).values():
                if n >= 3:
                    break
                if HORS.search(page["title"]) or "imageinfo" not in page:
                    continue
                i = page["imageinfo"][0]
                m = i["extmetadata"]
                licence = texte(m, "LicenseShortName")
                if i["width"] < 1200 or not LIBRE.match(licence) or re.search(r"\b(nc|nd)\b", licence, re.I):
                    continue
                nom = f"{sujet}/{n}.jpg"
                open("photos2/" + nom, "wb").write(get(i.get("thumburl") or i["url"]))
                credits.append(" | ".join([nom, page["title"], texte(m, "DateTimeOriginal")[:20],
                               texte(m, "Artist")[:80] or "auteur non précisé", licence, i["descriptionurl"]]))
                n += 1
                time.sleep(2)
        except Exception as x:
            print(sujet, titre, "erreur", x, flush=True)
        print(sujet, titre, n, flush=True)
        open("credits2.txt", "w", encoding="utf-8").write("\n".join(credits))
        time.sleep(2)
