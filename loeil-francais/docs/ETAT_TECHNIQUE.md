# État technique — ŒIL MÉDIAS

## Phase 2 — interface et premier serveur MCP

L'interface statique de recherche est disponible dans `medias/`. Elle interroge Wikimedia Commons et Internet Archive.

Le serveur MCP TypeScript est préparé dans `mcp/`. Il expose `search_news_media` sur `/mcp` en Streamable HTTP stateless et un contrôle de santé sur `/health`.

## Tests automatisés — dernière exécution confirmée

Serveur déployé et testé en ligne le 30 décembre 2026 (version 0.3.0) : https://oeilmediasmcp.dreamleader483.workers.dev/mcp
Déploiement automatique par Cloudflare Workers Builds à chaque push sur `main`. Le job `live` du workflow teste ensuite le serveur en ligne (initialize, notifications/initialized, tools/list, tools/call, CORS).
Aucune authentification ni limitation de débit ; lecture seule. Connecteur Claude : à ajouter par le propriétaire du compte.

## Ce qui fonctionne dans le prototype

- Recherche d'archives dans Wikimedia Commons et Internet Archive.
- Métadonnées, sources, miniatures, dates et informations de licence disponibles.
- Liens directs de fichiers uniquement lorsque la licence détectée semble compatible.
- Code MCP en lecture seule, sans publication ni modification des sources.
- Vérification TypeScript, audit de dépendances, tests API et test MCP automatisés en CI.

## Limites et sécurité

- Aucune authentification ni limitation de débit : le serveur est public, en lecture seule.
- Aucun bucket R2, binding, téléchargement centralisé ou transfert vers un moteur de montage n'est encore activé.
- Les réseaux sociaux et les vidéos de témoins ne sont pas encore connectés.
- Wikimedia peut répondre « trop occupé » : le serveur réessaie puis le signale dans `source_errors`.
- Les licences détectées doivent être vérifiées humainement ; une image trouvée n'est pas une preuve qu'elle représente l'événement décrit.

## Architecture cible

GitHub conserve le code, la documentation et les index légers. Cloudflare Worker exécute le serveur MCP. Un bucket R2 privé conservera, après validation des droits, les fichiers réellement réutilisables et leurs attributions. Le serveur devra rester indépendant du moteur de montage.

Le même endpoint MCP pourra être déclaré séparément dans plusieurs clients compatibles, notamment ChatGPT et Claude, sous réserve de leurs capacités et réglages de connexion. Connecter un client ne réserve pas l'endpoint à ce client.

## Conception du stockage

Le flux d'importation sécurisé et le modèle d'accès privé sont décrits dans `docs/STOCKAGE_R2.md`. La conception interdit les URL arbitraires, prévoit des hôtes sources autorisés, le contrôle des redirections, du MIME, de la taille, des licences et un manifeste de provenance.

Cette conception n'est pas encore implémentée : aucun bucket, binding, importateur ni endpoint de téléchargement n'est actif.

## Prochaines étapes

1. Ajouter le connecteur dans Claude et tester une recherche réelle (dont Internet Archive et la vidéo).
2. Ajouter une limitation de débit.
3. Bucket R2 privé, importation par identifiants Commons/Internet Archive, manifeste de provenance (voir `STOCKAGE_R2.md`).

## Version 0.3.0
- Outils : `search_news_media` (Commons, Internet Archive), `search_dvids_media` (secret `DVIDS_API_KEY`), `search_witness_videos` (secret `YOUTUBE_API_KEY`).
- Fiche commune aux sources : `mcp/src/catalogue.ts` (champs de `catalogue/media.schema.json`). Les résultats ne sont pas enregistrés dans une base.
- Protection : 60 requêtes/min par adresse et 120/min au total (approximatif, par emplacement Cloudflare), corps limité à 16 Ko, erreurs journalisées dans Workers Logs, clés en secrets Cloudflare.
- Pas d'authentification : le connecteur Claude est « No sign-in » ; la protéger demanderait OAuth.
- Sources étudiées : `SOURCES.md`. Vidéos de témoins : `TEMOINS.md`.
