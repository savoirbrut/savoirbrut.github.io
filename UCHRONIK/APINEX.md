# Règles APInex — UCHRONIK

Ce fichier définit les règles à suivre si APInex CLI est utilisé depuis le dossier UCHRONIK.

## Objectif
Utiliser APInex comme fournisseur/agent IA complémentaire uniquement si l'accès est réellement gratuit pour l'opération envisagée et si son usage est compatible avec le studio UCHRONIK.

## Conditions obligatoires
- Ne jamais effectuer de paiement, recharge, souscription ou création de facture.
- Ne jamais lancer de commande `topup`, `subscriptions` ou `rpm`.
- Avant toute requête à un modèle, vérifier le compte et le tarif/quota affichés en direct.
- Utiliser uniquement un modèle dont le catalogue et le compte confirment explicitement le prix à zéro et un quota disponible.
- Si le prix, le quota ou les conditions sont ambigus, arrêter et demander l'autorisation de l'utilisateur.
- Ne jamais publier de clé API, jeton OAuth, fichier `auth.json`, fichier `.env`, identifiant ou donnée privée dans GitHub.
- Ne jamais copier de secrets dans les prompts, journaux, captures d'écran ou rapports.
- Conserver les identifiants uniquement dans le stockage local protégé de l'environnement qui exécute APInex.
- Ne pas remplacer ni désactiver Claude, Remotion, SBE, ElevenLabs ou les outils déjà installés.
- Ne pas lancer de génération vidéo, de rendu lourd ou de dépense de crédits sans autorisation explicite.
- Ne pas installer APInex globalement dans l'environnement de production sans vérifier d'abord l'environnement et obtenir l'accord de l'utilisateur.

## Sécurité d'exécution
APInex CLI agit avec les permissions du compte système et n'est pas un bac à sable. N'exécuter que dans un espace de travail contrôlé, avec sauvegarde préalable. Examiner les commandes proposées, les modifications et le diff avant validation.

## Première vérification — sans modification
1. Vérifier Node.js (version 20 minimum) et npm.
2. Vérifier si APInex CLI est déjà installé.
3. Si absent, présenter la méthode d'installation proposée et attendre l'accord avant toute installation.
4. Après installation autorisée, lancer uniquement la connexion navigateur et afficher le catalogue.
5. Vérifier le compte et les prix/quota en direct. Ne sélectionner aucun modèle payant.
6. Tester seulement avec un prompt non sensible et un modèle confirmé gratuit, après accord de l'utilisateur.

## Rappel
Ce dépôt GitHub est public. Ce fichier ne doit contenir aucun secret.