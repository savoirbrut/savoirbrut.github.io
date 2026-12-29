# ŒIL MÉDIAS — L’ŒIL FRANÇAIS

Espace indépendant du site Savoir Brut et du projet UCHRONIK.

## Objectif
Fournir à l'assistant éditorial un point d'accès unique à :
1. une bibliothèque permanente de médias d'archives et de ressources de référence ;
2. une recherche de médias liés aux actualités récentes ;
3. un catalogue documentant chaque ressource, sa provenance et ses droits ;
4. des fichiers accessibles au futur système de montage, quel que soit le moteur retenu.

## Principe essentiel
Le dépôt GitHub héberge le code, la documentation, les métadonnées et les index légers. Les fichiers vidéo volumineux seront stockés dans un stockage média adapté, pas accumulés dans Git.

## Structure
- `catalogue/` : index des ressources et taxonomie.
- `docs/` : règles éditoriales, droits et procédures.
- `services/` : futurs services de recherche, de récupération et d'accès aux médias.
- `integrations/` : futurs connecteurs destinés à Claude et au système de production.
- `jobs/` : futurs traitements automatisés.

## Deux circuits complémentaires
- **Bibliothèque permanente** : portraits, discours, institutions, cartes, lieux, archives.
- **Actualité récente** : recherche à la demande de médias nouveaux, avec vérification de la date, du lieu, de la source et des droits.

## Neutralité du moteur de montage
Aucun choix n'est fait à ce stade entre Remotion et un autre outil. Le service média devra fournir des fichiers et des métadonnées dans un format standard afin de rester compatible avec plusieurs moteurs.

## Éléments créés
- Interface de recherche dans Wikimedia Commons et Internet Archive : `medias/`.
- Premier serveur MCP distant en code source : `mcp/`, avec l'outil `search_news_media`.
- Vérification TypeScript et test de disponibilité des API sources dans GitHub Actions.

## Statut
Phase 2 — interface de recherche et code initial du serveur MCP créés. Le serveur MCP n'est pas encore déployé et aucun connecteur Claude n'est encore opérationnel. La recherche de vidéos de témoins sur les réseaux sociaux, le stockage centralisé et le transfert de fichiers vers le montage restent à construire.
