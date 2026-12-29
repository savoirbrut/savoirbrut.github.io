# État technique — ŒIL MÉDIAS

## Phase 2 — interface et premier serveur MCP

L'interface statique de recherche est disponible dans `medias/`. Elle interroge Wikimedia Commons et Internet Archive.

Le serveur MCP TypeScript est préparé dans `mcp/`. Il expose `search_news_media` sur `/mcp` en Streamable HTTP stateless et un contrôle de santé sur `/health`.

## Tests automatisés — dernière exécution confirmée

Workflow : `.github/workflows/oeil-medias-check.yml`.

Run GitHub Actions : https://github.com/savoirbrut/savoirbrut.github.io/actions/runs/52551073685

Résultat : succès complet.
- Installation des dépendances : réussie.
- Vérification TypeScript : réussie.
- Audit des dépendances de production : réussi.
- Smoke test des API Wikimedia Commons et Internet Archive : réussi.
- Test du protocole MCP avec le SDK client officiel : réussi.
- Le test MCP confirme l'initialisation, la découverte de `search_news_media` par `tools/list` et l'appel `tools/call` avec réception d'une réponse texte.

Ce test s'exécute en local dans GitHub Actions avec Wrangler. Il valide le protocole et le code, pas un endpoint public déployé.

## Ce qui fonctionne dans le prototype

- Recherche d'archives dans Wikimedia Commons et Internet Archive.
- Métadonnées, sources, miniatures, dates et informations de licence disponibles.
- Liens directs de fichiers uniquement lorsque la licence détectée semble compatible.
- Code MCP en lecture seule, sans publication ni modification des sources.
- Vérification TypeScript, audit de dépendances, tests API et test MCP automatisés en CI.

## Limites et sécurité

- Le serveur MCP n'est pas encore déployé sur un hébergeur dynamique.
- GitHub Pages ne fait tourner que l'interface statique ; il n'héberge pas le serveur MCP.
- Aucune authentification ni limitation de débit n'est encore activée. Ne pas exposer le prototype publiquement avant d'avoir choisi et configuré une protection adaptée.
- Aucun bucket R2, binding, téléchargement centralisé ou transfert vers un moteur de montage n'est encore activé.
- Les réseaux sociaux et les vidéos de témoins ne sont pas encore connectés.
- Les licences détectées doivent être vérifiées humainement ; une image trouvée n'est pas une preuve qu'elle représente l'événement décrit.

## Architecture cible

GitHub conserve le code, la documentation et les index légers. Cloudflare Worker exécute le serveur MCP. Un bucket R2 privé conservera, après validation des droits, les fichiers réellement réutilisables et leurs attributions. Le serveur devra rester indépendant du moteur de montage.

Le même endpoint MCP pourra être déclaré séparément dans plusieurs clients compatibles, notamment ChatGPT et Claude, sous réserve de leurs capacités et réglages de connexion. Connecter un client ne réserve pas l'endpoint à ce client.

## Conception du stockage

Le flux d'importation sécurisé et le modèle d'accès privé sont décrits dans `docs/STOCKAGE_R2.md`. La conception interdit les URL arbitraires, prévoit des hôtes sources autorisés, le contrôle des redirections, du MIME, de la taille, des licences et un manifeste de provenance.

Cette conception n'est pas encore implémentée : aucun bucket, binding, importateur ni endpoint de téléchargement n'est actif.

## Prochaines étapes

1. Créer un bucket R2 privé dans le compte Cloudflare du propriétaire et vérifier les limites et tarifs.
2. Ajouter le binding R2 au Worker et implémenter l'importation depuis les identifiants Commons/Internet Archive uniquement.
3. Ajouter le manifeste de provenance, les contrôles SSRF, MIME, taille, hash et licence avec tests dédiés.
4. Configurer l'authentification MCP et la limitation de débit avant toute exposition publique.
5. Déployer le Worker après autorisation du propriétaire du compte.
6. Tester l'endpoint réel dans chaque client séparément.