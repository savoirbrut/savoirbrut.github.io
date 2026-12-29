# État technique — ŒIL MÉDIAS

## Phase 2 : interface de recherche
La page `/loeil-francais/medias/` interroge directement :
- Wikimedia Commons via son API MediaWiki (résultats, miniatures, URL du fichier et métadonnées de licence lorsqu'elles existent) ;
- Internet Archive via son API Advanced Search (métadonnées et fiche de l'élément).

## Ce que cette version fait
- Recherche à la demande dans deux catalogues externes.
- Affiche les aperçus, les sources et les informations de droits disponibles.
- Donne accès à la fiche source et, pour Commons, au fichier original exposé par l'API.
- Ne copie pas automatiquement les fichiers dans GitHub.
- Ne certifie pas qu'un fichier est adapté à une actualité précise.

## Limites actuelles
- Cette page n'est pas encore un serveur MCP et Claude ne peut pas encore l'appeler comme un outil dédié.
- Elle ne garantit pas la découverte de publications sociales très récentes ou de vidéos de témoins.
- Internet Archive exige une vérification des droits sur chaque élément.
- Aucun téléchargement automatique, stockage média externe ou transfert au moteur vidéo n'est encore activé.
- GitHub Pages sert des fichiers statiques ; il ne fait pas tourner un serveur de recherche MCP dynamique.

## Prochaine phase
Déployer un service backend (MCP + API) sur un hébergeur compatible, ajouter des sources officielles et des connecteurs de stockage, puis tester le flux complet depuis Claude. Le choix du stockage et de l'hébergement devra tenir compte des quotas gratuits, de la taille des vidéos et de l'authentification.
