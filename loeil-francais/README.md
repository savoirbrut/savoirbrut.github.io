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
- Premier serveur MCP en code source : `mcp/`, avec l'outil `search_news_media`.
- Workflow GitHub Actions : vérification TypeScript, audit des dépendances de production, tests API et test MCP de bout en bout avec le SDK client officiel.
- Conception sécurisée du stockage privé R2 : `docs/STOCKAGE_R2.md`.

## Validation technique
Le workflow GitHub Actions du 29 décembre 2026 a réussi intégralement : initialisation MCP, découverte de l'outil et appel de recherche confirmés en environnement local CI.
Résultat : https://github.com/savoirbrut/savoirbrut.github.io/actions/runs/52551073685

Cette validation ne signifie pas que le serveur est déployé publiquement.

## Statut
Phase 2 validée côté code et protocole MCP. L'interface statique est publiée. Le serveur MCP n'est pas encore déployé ; aucun bucket R2, authentification de production ou connecteur Claude n'est opérationnel. La recherche de vidéos de témoins sur les réseaux sociaux, le stockage centralisé et le transfert de fichiers vers le montage restent à construire.