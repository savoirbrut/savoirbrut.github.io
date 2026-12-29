# ŒIL MÉDIAS — serveur MCP distant

Le service expose l'outil MCP `search_news_media` sur `/mcp`, en transport Streamable HTTP sans état, et un contrôle de santé sur `/health`.

## Sources intégrées au prototype

- Wikimedia Commons : recherche MediaWiki, métadonnées de fichier et licence.
- Internet Archive : recherche Advanced Search et métadonnées des éléments.

## Développement

Prérequis : Node.js récent.

```sh
npm install
npm run typecheck
npm run dev
```

Le workflow GitHub Actions exécute aussi un test de réponse des deux API externes.

## Hébergement dynamique

Le projet est préparé pour Cloudflare Workers, mais le déploiement n'a pas encore été effectué. Il faut un compte Cloudflare et une autorisation du propriétaire du compte. GitHub Pages ne remplace pas cet hébergement dynamique.\n\nLe plan Workers Free documenté comprend actuellement 100 000 requêtes par jour et 10 ms de CPU par invocation. Le stockage R2 inclut actuellement 10 Go-mois, 1 million d'opérations de classe A et 10 millions de classe B par mois, sans frais de sortie réseau. Ces quotas peuvent suffire au prototype de recherche et à une petite bibliothèque, mais ils ne garantissent pas un stockage vidéo illimité. Les quotas et tarifs doivent être revérifiés dans le compte avant activation.

Après déploiement, vérifier :
- `https://<worker>.workers.dev/health`
- `https://<worker>.workers.dev/mcp` avec un client MCP compatible Streamable HTTP.

## Connexion multi-clients

L'endpoint MCP n'est pas lié exclusivement à Claude ou à ChatGPT. Chaque client compatible peut être configuré séparément pour utiliser la même adresse distante. Une connexion future à Claude ne nécessite donc pas de déconnecter un autre client.

La compatibilité réelle dépend des fonctions MCP proposées par chaque client, de la méthode d'authentification choisie et des paramètres du compte. Ne pas annoncer une connexion comme opérationnelle avant un test réel dans le client concerné.

## Sécurité et limites

- Prototype de recherche en lecture seule ; aucune publication ni modification de contenus.
- Avant exposition publique, ajouter une authentification adaptée aux clients retenus et une limitation de débit. Le code actuel n'en active aucune.
- Ne pas ajouter de téléchargement arbitraire par URL. Le futur service de récupération devra utiliser une liste d'hôtes autorisés, contrôler les redirections, les types MIME, les tailles et les métadonnées de licence afin d'éviter les accès SSRF.
- Les liens de fichiers ne sont retournés que si une licence identifiée paraît compatible (domaine public, CC0, CC BY ou CC BY-SA). Cela ne remplace pas la vérification humaine de la licence, du titulaire des droits, des conditions et de l'usage.
- Les plateformes sociales et les médias d'actualité récents ne sont pas encore connectés. Cette version ne garantit pas la découverte ou le téléchargement de vidéos de témoins.
- Le serveur ne copie pas encore les fichiers dans un stockage privé. Il renvoie des liens vers les fichiers sources.
- Aucun moteur de montage n'est imposé.

## Statut

Code initial créé et soumis à des vérifications GitHub Actions. Serveur non déployé ; aucun endpoint distant réel n'est disponible pour Claude ou ChatGPT à ce stade.
