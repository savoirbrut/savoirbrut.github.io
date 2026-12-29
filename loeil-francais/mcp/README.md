# ŒIL MÉDIAS — serveur MCP distant

Ce service expose l'outil MCP `search_news_media` sur `/mcp`, en transport Streamable HTTP sans état, et un contrôle de santé sur `/health`.

## Sources actuellement intégrées
- Wikimedia Commons : recherche MediaWiki, métadonnées de fichier et licence.
- Internet Archive : recherche Advanced Search et métadonnées des éléments.

## Développement et déploiement
Prérequis : Node.js récent et un compte Cloudflare.

```sh
npm install
npm run typecheck
npm run dev
npm run deploy
```

Après déploiement, vérifier :
- `https://<worker>.workers.dev/health`
- `https://<worker>.workers.dev/mcp` dans un client MCP compatible Streamable HTTP.

## Connexion à Claude
Ajouter l'URL distante `https://<worker>.workers.dev/mcp` dans les connecteurs personnalisés de Claude, si le compte et l'interface Claude prennent en charge le transport MCP distant requis. Faire un test de découverte d'outil puis un test de recherche.

## Sécurité et limites
- Prototype de recherche en lecture seule ; aucune publication ni modification de contenus.
- Avant une mise en production publique, ajouter une protection contre l'abus (authentification OAuth adaptée à Claude et/ou limitation de débit Cloudflare).
- Les liens de fichiers ne sont retournés que si une licence identifiée paraît compatible (domaine public, CC0, CC BY ou CC BY-SA). Cela ne remplace pas une vérification humaine de la licence, du titulaire des droits, des conditions et de l'usage.
- Les plateformes sociales et les médias d'actualité récents ne sont pas encore connectés. Cette version ne sait donc pas garantir la découverte ou le téléchargement de vidéos de témoins.
- Le serveur ne copie pas encore les fichiers dans un stockage privé. Il renvoie des liens vers les fichiers sources autorisés.
- Aucun moteur de montage n'est imposé.

## Statut
Code initial créé. Le serveur n'est pas encore déployé : il faut un compte Cloudflare et une autorisation de déploiement. Ne pas considérer le connecteur Claude comme opérationnel avant le test réel.
