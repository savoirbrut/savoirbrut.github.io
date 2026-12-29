# État technique — ŒIL MÉDIAS

## Phase 2 — interface et premier serveur MCP

L'interface statique de recherche est disponible dans `medias/`. Elle interroge Wikimedia Commons et Internet Archive.

Le serveur MCP TypeScript est préparé dans `mcp/`. Il expose `search_news_media` sur `/mcp` en Streamable HTTP stateless et un contrôle de santé sur `/health`.

## Tests automatisés

Le workflow GitHub Actions `.github/workflows/oeil-medias-check.yml` :
- installe les dépendances ;
- vérifie le typage TypeScript ;
- interroge en direct les API Wikimedia Commons et Internet Archive avec une recherche de contrôle ;
- vérifie que les API répondent et renvoient des résultats.

Un test précédent a confirmé le passage du typecheck mais a échoué sur une requête Wikimedia trop restrictive. La requête de contrôle a été élargie à « Paris » ; le résultat de la nouvelle exécution doit encore être confirmé.

## Ce qui fonctionne dans le prototype

- Recherche d'archives dans Wikimedia Commons et Internet Archive.
- Métadonnées, sources, miniatures, dates et informations de licence disponibles.
- Liens directs de fichiers uniquement lorsque la licence détectée semble compatible.
- Code MCP en lecture seule, sans publication ni modification des sources.
- Vérification TypeScript automatisée et tests API en CI.

## Limites et sécurité

- Le serveur MCP n'est pas encore déployé sur un hébergeur dynamique.
- GitHub Pages ne fait tourner que l'interface statique ; il n'héberge pas le serveur MCP.
- Aucune authentification ni limitation de débit n'est encore activée. Ne pas exposer le prototype publiquement avant d'avoir choisi et configuré une protection adaptée.
- Aucun stockage R2, téléchargement centralisé ou transfert vers un moteur de montage n'est encore activé.
- Les réseaux sociaux et les vidéos de témoins ne sont pas encore connectés.
- Les licences détectées doivent être vérifiées humainement ; une image trouvée n'est pas une preuve qu'elle représente l'événement décrit.

## Architecture cible

GitHub conserve le code et la documentation. Un hébergeur dynamique exécute le serveur MCP. Une couche de stockage média séparée conservera, après validation des droits, les fichiers réellement réutilisables et leurs attributions. Le serveur devra rester indépendant du moteur de montage.

Le même endpoint MCP pourra être déclaré séparément dans plusieurs clients compatibles, notamment ChatGPT et Claude, sous réserve de leurs capacités et réglages de connexion. Connecter un client ne réserve pas l'endpoint à ce client.

## Prochaines étapes

1. Confirmer les tests API et traiter les alertes de dépendances.
2. Ajouter les contrôles de sécurité et les tests du protocole MCP.
3. Préparer l'intégration du stockage et le registre de provenance/licence.
4. Déployer sur un hébergeur dynamique après autorisation du propriétaire du compte.
5. Tester l'endpoint réel dans chaque client séparément.
