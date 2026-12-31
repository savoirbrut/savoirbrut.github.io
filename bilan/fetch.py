"""Vérifie chaque décès de disparus_2026.csv dans Wikidata et télécharge une photo libre de Wikimedia Commons."""
import csv, json, os, re, time, unicodedata, urllib.parse, urllib.request

UA = {"User-Agent": "OeilMedias/0.3 (https://github.com/savoirbrut/savoirbrut.github.io)"}
MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
LIBRE = re.compile(r"^(cc0|public domain|cc by(-sa)? [\d.]+)", re.I)

def get(url, **params):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    for essai in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception:
            if essai == 4:
                raise
            time.sleep(5 * (essai + 1))

def api(host, **p):
    return json.loads(get(f"https://{host}/w/api.php", format="json", **p))

def slug(n):
    n = unicodedata.normalize("NFKD", n.replace("Œ", "oe")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", n).strip("-")

def valeurs(e, p):
    return [c["mainsnak"]["datavalue"]["value"] for c in e.get("claims", {}).get(p, [])
            if c.get("rank") != "deprecated" and "datavalue" in c["mainsnak"]]

def chercher(nom):
    ids = []
    for lang in ("fr", "en"):
        ids += [x["id"] for x in api("www.wikidata.org", action="wbsearchentities", search=nom, language=lang, type="item", limit=7)["search"]]
    ids = list(dict.fromkeys(ids))
    if not ids:
        return None, "inconnu"
    ents = api("www.wikidata.org", action="wbgetentities", ids="|".join(ids[:50]), props="claims|sitelinks")["entities"]
    humains = [ents[i] for i in ids if i in ents and any(v.get("id") == "Q5" for v in valeurs(ents[i], "P31"))]
    morts = [e for e in humains if any(v["time"].startswith("+2026") for v in valeurs(e, "P570"))]
    if not morts:
        return None, "aucun décès en 2026 dans Wikidata"
    return max(morts, key=lambda e: len(e.get("sitelinks", {}))), ""

def date_fr(t):
    a, m, j = t[1:11].split("-")
    return f"{'1er' if int(j) == 1 else int(j)} {MOIS[int(m) - 1]}" if int(j) and int(m) else ""

def image(fichier):
    pages = api("commons.wikimedia.org", action="query", titles="File:" + fichier, prop="imageinfo",
                iiprop="url|extmetadata", iiurlwidth=1280)["query"]["pages"]
    i = next(iter(pages.values()))["imageinfo"][0]
    m = i["extmetadata"]
    licence = m.get("LicenseShortName", {}).get("value", "")
    if not LIBRE.match(licence) or re.search(r"\b(nc|nd)\b", licence, re.I):
        return None
    auteur = re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip() or "auteur non précisé"
    return i.get("thumburl") or i["url"], licence, " ".join(auteur.split())[:80], i["descriptionurl"]

os.makedirs("photos", exist_ok=True)
rapport, credits, vus = [], [], set()
for r in csv.DictReader(open("disparus_2026.csv", encoding="utf-8-sig"), delimiter=";"):
    ligne = {"nom": r["nom"], "date_liste": r["date"], "date_wikidata": "", "photo": "", "remarque": ""}
    rapport.append(ligne)
    try:
        e, ligne["remarque"] = chercher(r["nom"])
        if e:
            vus.add(e["id"])
            ligne["date_wikidata"] = date_fr(valeurs(e, "P570")[0]["time"])
            for f in valeurs(e, "P18")[:2]:
                trouve = image(f)
                if trouve:
                    url, licence, auteur, page = trouve
                    open(f"photos/{slug(r['nom'])}.jpg", "wb").write(get(url))
                    credits.append(f"{r['nom']} : {auteur}, {licence}, {page}")
                    ligne["photo"] = "oui"
                    break
    except Exception as x:
        ligne["remarque"] = f"erreur : {x}"
    print(ligne, flush=True)
    time.sleep(1)

with open("rapport.csv", "w", encoding="utf-8") as f:
    w = csv.DictWriter(f, list(rapport[0]), delimiter=";")
    w.writeheader(); w.writerows(rapport)
open("credits.txt", "w", encoding="utf-8").write("\n".join(credits))

# Personnes très connues mortes en 2026 et absentes de la liste
q = """SELECT ?p ?n ?d ?s WHERE { ?p wdt:P570 ?d; wikibase:sitelinks ?s. FILTER(?s > 45) FILTER(?d >= "2026-01-01"^^xsd:dateTime)
 ?p wdt:P31 wd:Q5. ?p rdfs:label ?n. FILTER(LANG(?n) = "fr") } ORDER BY DESC(?s) LIMIT 200"""
try:
    res = json.loads(get("https://query.wikidata.org/sparql", query=q, format="json"))["results"]["bindings"]
    manquants = [f"{b['n']['value']};{b['d']['value'][:10]};{b['s']['value']}" for b in res if b["p"]["value"].split("/")[-1] not in vus]
    open("manquants.csv", "w", encoding="utf-8").write("\n".join(manquants))
except Exception as x:
    open("manquants.csv", "w", encoding="utf-8").write(f"erreur : {x}")
