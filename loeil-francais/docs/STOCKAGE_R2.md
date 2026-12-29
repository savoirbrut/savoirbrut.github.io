# Stockage média R2 — conception sécurisée

## Décision d'architecture
- GitHub reste le dépôt du code, des schémas et de la documentation ; aucun fichier vidéo n'est stocké dans Git.
- Cloudflare Worker exécute le serveur MCP.
- Un bucket Cloudflare R2 privé conserve uniquement les fichiers dont la provenance et les droits ont été contrôlés.
- Le serveur de montage reçoit un identifiant de ressource et une URL temporaire contrôlée, jamais un chemin arbitraire fourni par un utilisateur.
- Le système reste indépendant du logiciel de montage.

Aucun bucket n'est créé ou connecté à ce stade. Cette documentation prépare l'intégration ; elle ne constitue pas un déploiement.

## Flux d'importation prévu
1. L'outil MCP reçoit une source explicite (commons ou archive) et un identifiant de ressource propre à cette source. Il n'accepte jamais une URL complète à télécharger.
2. Le Worker récupère lui-même les métadonnées officielles de la ressource.
3. Il relit le titre, le type MIME, la taille, l'identifiant de fichier, la licence et l'attribution depuis la source ; il ne fait pas confiance aux champs fournis par le client.
4. Si les droits sont inconnus, restreints, contradictoires ou non compatibles avec la politique de réutilisation, l'importation est refusée. Une autorisation explicite peut être enregistrée séparément avec sa preuve.
5. Le Worker choisit l'URL de fichier à partir des métadonnées officielles, puis vérifie chaque redirection. Hôtes autorisés uniquement :
   - upload.wikimedia.org pour les fichiers Wikimedia Commons ;
   - archive.org et ses chemins de téléchargement officiels pour Internet Archive.
6. Refuser HTTP, identifiants intégrés à l'URL, ports non standards, IP littérales, hôtes suffixes trompeurs, redirections hors liste et plus de trois redirections.
7. Vérifier le statut HTTP, le MIME réel et la taille. Politique initiale proposée : 25 Mio maximum pour une image et 100 Mio pour une vidéo, à ajuster après un test de streaming R2 réel. Refuser les formats non pris en charge.
8. Envoyer le flux directement dans R2 sans le charger intégralement en mémoire. Calculer un SHA-256 pendant le transfert lorsque l'implémentation streaming le permet.
9. Enregistrer un manifeste immuable ou versionné : source, identifiant, URL de provenance, titre, licence originale, preuve de droits, attribution, MIME, taille, hash, date de récupération, statut de vérification et clé R2.
10. Retourner l'identifiant de la ressource et son statut. Ne pas exposer l'objet R2 publiquement.

## Clés et doublons
Clé déterministe proposée : media/{source}/{source-id}/{sha256}.{extension}
Ne jamais utiliser un nom de fichier fourni directement comme clé. Le hash permet de détecter les doublons et de vérifier l'intégrité. Les métadonnées d'origine sont conservées dans le manifeste, pas uniquement dans les métadonnées R2.

## Accès du moteur de montage
- Bucket privé, sans domaine public R2.
- Le moteur demande un accès à un endpoint Worker authentifié avec l'identifiant de ressource.
- Le Worker vérifie l'identité et l'autorisation, puis délivre soit un flux contrôlé, soit une URL temporaire signée à durée courte.
- Les jetons temporaires ne sont jamais inscrits dans GitHub, les logs, les scripts publics ou les réponses éditoriales.
- L'accès est en lecture seule pour le moteur de montage.

## Sécurité avant mise en production
- Authentification MCP compatible avec les clients choisis (OAuth ou autre mécanisme documenté et pris en charge), contrôle d'accès et limitation de débit.
- Ne pas exposer les outils d'importation avant activation de l'authentification.
- Limiter les tailles, les types MIME, les durées, les redirections et le nombre d'importations.
- Protéger contre SSRF : aucune URL utilisateur, hôtes fixes, contrôle de chaque redirection et aucune résolution vers une destination arbitraire.
- Ne jamais contourner DRM, paywalls, protections ou conditions d'utilisation des plateformes.
- Une licence détectée automatiquement n'est pas une validation juridique. Les licences, titulaires de droits, attributions, dates, lieux et usages doivent être contrôlés. Les médias sociaux et vidéos de témoins ne sont pas importables automatiquement sans autorisation ou base de réutilisation confirmée.
- Journaliser les refus et les imports sans enregistrer de secrets ni de jetons d'accès.

## Configuration Cloudflare prévue
Binding Worker :
```toml
[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "oeil-medias-library"
```
Le bucket doit rester privé. Aucun secret ou identifiant de compte ne doit être ajouté au dépôt. La création du bucket, l'association du binding et le déploiement exigent une action autorisée dans le compte Cloudflare du propriétaire.

## Étapes d'implémentation
1. Créer le bucket privé R2 et vérifier les limites et tarifs affichés dans le compte.
2. Ajouter le binding au Worker et les types TypeScript R2.
3. Implémenter les adaptateurs de métadonnées Commons et Internet Archive, sans URL arbitraire.
4. Implémenter le contrôle des licences et le pipeline de téléchargement en flux.
5. Ajouter le manifeste de provenance et les tests de sécurité (hôtes, redirections, MIME, taille, hash, doublons, droits inconnus).
6. Ajouter l'accès authentifié et les liens temporaires pour le moteur de montage.
7. Tester sur quelques fichiers autorisés avant d'étendre à une bibliothèque plus large.

## État au 29 décembre 2026
Conception documentée uniquement. Aucun bucket R2, binding, importateur, manifeste stocké, endpoint de téléchargement ou authentification de production n'est encore actif.