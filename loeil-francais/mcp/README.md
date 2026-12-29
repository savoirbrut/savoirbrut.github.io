# ŒIL MÉDIAS — serveur MCP distant

Le service expose l'outil MCP `search_news_media` sur `/mcp`, en transport Streamable HTTP sans état, et un contrôle de santé sur `/health`.

## Sources intégrées au prototype
- Wikimedia Commons : recherche MediaWiki, métadonnées de fichier et licence.
- Internet Archive : recherche Advanced Search et métadonnées des éléments.

## Tests automatisés

Le workflow GitHub Actions valide :
- l'installation des dépendances ;
- le typage TypeScript ;
- l'audit des dépendances de production ;
- les deux API de recherche ;
- le protocole MCP de bout en bout avec le SDK client officiel : initialize, tools/list et tools/call.

Dernier résultat confirmé : succès complet le 29 décembre 2026.
https://github.com/savoirbrut/savoirbrut.github.io/actions/runs/52551073685

Le test MCP est exécuté localement dans GitHub Actions avec Wrangler. Il ne prouve pas qu'un endpoint public est déployé.

## Développement
Prérequis : Node.js récent.

```sh
npm install
npm run typecheck
npm run dev
```

## Hébergement dynamique

Le projet est préparé pour Cloudflare Workers, mais le déploiement n'a pas encore été effectué. Il faut un compte Cloudflare et une autorisation du propriétaire du compte. GitHub Pages ne remplace pas cet hébergement dynamique.

Le plan Workers Free documenté comprend actuellement des quotas de requêtes et de CPU ; R2 propose un quota de stockage et d'opérations inclus. Ces quotas peuvent suffire au prototype, mais ne garantissent pas un stockage vidéo illimité. Les limites et tarifs doivent être vérifiés dans le compte avant activation. Tout dépassement éventuel doit être évité ou validé avant engagement.

Après déploiement, vérifier :
- `https://<worker>.workers.dev/health`
- `https://<worker>.workers.dev/mcp` avec un client MCP compatible Streamable HTTP.

## Connexion multi-clients

L'endpoint MCP n'est pas lié exclusivement à Claude ou à ChatGPT. Chaque client compatible peut être configuré séparément pour utiliser la même adresse distante. Une connexion future à Claude ne nécessite donc pas de déconnecter un autre client.

La compatibilité réelle dépend des fonctions MCP proposées par chaque client, de la méthode d'authentification choisie et des paramètres du compte. Ne pas annoncer une connexion comme opérationnelle avant un test réel dans le client concerné.

## Stockage et sécurité

La conception de stockage privé R2 est documentée dans `../docs/STOCKAGE_R2.md`. Elle prévoit des identifiants de source plutôt que des URL fournies par les utilisateurs, des hôtes autorisés, le contrôle des redirections, du MIME, de la taille, des licences et un manifeste de provenance.

État : cette conception n'est pas encore implémentée. Aucun bucket R2 ni binding n'est actif.

Avant exposition publique, ajouter une authentification adaptée aux clients retenus et une limitation de débit. Le code actuel n'en active aucune. Ne pas exposer les futurs outils d'importation sans cette protection.

Les liens de fichiers ne sont retournés que si une licence identifiée paraît compatible (domaine public, CC0, CC BY ou CC BY-SA). Cela ne remplace pas la vérification humaine de la licence, du titulaire des droits, des conditions et de l'usage.

Les plateformes sociales et les médias d'actualité récents ne sont pas encore connectés. Cette version ne garantit pas la découverte ou le téléchargement de vidéos de témoins.

Le serveur ne copie pas encore les fichiers dans un stockage privé. Il renvoie des liens vers les fichiers sources. Aucun moteur de montage n'est imposé.

## Statut

Code et test de protocole validés en CI. Serveur non déployé ; aucun endpoint distant réel n'est disponible pour Claude ou ChatGPT à ce stade.