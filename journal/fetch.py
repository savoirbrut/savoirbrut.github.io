"""Cherche sur Wikimedia Commons des photos libres par sujet du journal et les télécharge."""
import json, os, re, time, urllib.parse, urllib.request

UA = {"User-Agent": "OeilMedias/0.3 (https://github.com/savoirbrut/savoirbrut.github.io)"}
LIBRE = re.compile(r"^(cc0|public domain|cc by(-sa)? [\d.]+)", re.I)
SUJETS = {
    "cachemire": ["Gurez", "Dawar Gurez", "Kashmir snow village", "Srinagar snow"],
    "montataire": ["Montataire", "Sapeurs-pompiers Oise", "Sapeurs-pompiers intervention nuit"],
    "turquie": ["Tortum", "Erzurum snow", "Erzurum road"],
    "ukraine": ["prisoner exchange Ukraine", "Ukrainian prisoners of war returned", "Kyiv 2026 damage"],
    "cuba": ["Havana harbour Casablanca", "Havana Malecon", "Capitolio Havana", "Cuban soldiers"],
    "californie": ["flood California street", "Rose Parade float", "Pasadena Colorado Boulevard", "Avila Beach pier"],
    "nouvelan": ["Sydney New Year fireworks", "Auckland fireworks Sky Tower"],
    "macron": ["Emmanuel Macron 2026", "Emmanuel Macron 2025", "Elysee Palace Paris"],
    "changements": ["boite aux lettres La Poste", "La Poste facteur"],
    "crans": ["Crans-Montana", "Grone Valais"],
}

def get(url):
    for essai in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as x:
            print("essai", essai, x, flush=True)
            if essai == 4:
                raise
            time.sleep(10 * (essai + 1))

def texte(m, k):
    return " ".join(re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).split())

credits, vus = [], set()
for sujet, requetes in SUJETS.items():
    os.makedirs(f"photos/{sujet}", exist_ok=True)
    n = 0
    for q in requetes:
        if n >= 4:
            break
        time.sleep(5)
        try:
            p = dict(action="query", format="json", generator="search", gsrnamespace=6, gsrlimit=20,
                     gsrsearch=q + " filetype:bitmap", prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=1920)
            for essai in range(6):  # la recherche Commons répond souvent "too busy"
                r = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p)))
                if "error" not in r:
                    break
                time.sleep(15)
            pages = r.get("query", {}).get("pages", {})
            print(q, "résultats:", len(pages), [k for k in r if k != "query"], str(r.get("error") or r.get("warnings", ""))[:200], flush=True)
            pris = 0
            for page in sorted(pages.values(), key=lambda x: x["index"]):
                i = page["imageinfo"][0]
                m = i["extmetadata"]
                licence = texte(m, "LicenseShortName")
                if (page["title"] in vus or page["title"].endswith((".pdf", ".tif", ".djvu")) or i["width"] < 1000 or not LIBRE.match(licence)
                        or re.search(r"\b(nc|nd)\b", licence, re.I)):
                    continue
                vus.add(page["title"])
                nom = f"{sujet}/{len(vus):03}.jpg"
                open("photos/" + nom, "wb").write(get(i.get("thumburl") or i["url"]))
                credits.append(" | ".join([nom, page["title"], texte(m, "DateTimeOriginal")[:20],
                               texte(m, "Artist")[:80] or "auteur non précisé", licence, i["descriptionurl"]]))
                pris += 1
                n += 1
                time.sleep(3)
                if pris == 4:
                    break
            print(sujet, q, pris, flush=True)
        except Exception as x:
            print(sujet, q, "erreur", x, flush=True)
        open("credits.txt", "w", encoding="utf-8").write("\n".join(credits))
