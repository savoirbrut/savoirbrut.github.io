# Connexion APInex à l'espace UCHRONIK

État : préparation documentaire terminée ; installation et authentification non exécutées.

## Produit retenu pour l'évaluation

APInex CLI : https://github.com/Apinex-AI/APInex-CLI

Documentation officielle consultée : le CLI requiert Node.js 20+, un accès Internet et un compte APInex. La connexion se fait par OAuth dans le navigateur (ou par code appareil avec `apinex login --device`). Les identifiants sont conservés localement dans le dossier de configuration APInex ; le fichier `auth.json` contient des jetons OAuth non chiffrés.

## Procédure prévue

Depuis le terminal de l'environnement qui héberge le studio, et depuis le dossier `UCHRONIK` :

```bash
node --version
npm --version
```

Vérifier que Node.js est en version 20 ou supérieure. Vérifier également si le CLI est déjà présent :

```bash
apinex --version
```

Si le CLI n'est pas installé, la documentation officielle indique :

```bash
npm install -g apinex-cli
```

Ne pas lancer cette installation sans validation préalable de l'environnement et de l'utilisateur.

Après installation autorisée :

```bash
apinex login
apinex models
apinex account
```

Si le navigateur n'est pas disponible dans l'environnement :

```bash
apinex login --device
```

Choisir uniquement un identifiant exact de modèle renvoyé par le catalogue. Ne jamais supposer qu'un modèle est gratuit à partir de son nom ou d'une vidéo de démonstration. Vérifier le prix, le quota et le solde dans le compte avant tout appel.

## Interdictions financières

Ne pas exécuter :
- `apinex topup`
- `apinex subscriptions`
- `apinex rpm`

Ne pas cliquer sur une option de paiement et ne pas créer de facture. Si aucun modèle gratuit avec quota disponible n'est confirmé, arrêter le test.

## Protection des données

- Aucun jeton ni clé dans GitHub.
- Aucun fichier `auth.json`, `.env` ou fichier de configuration contenant des secrets dans le dépôt.
- Ne jamais demander à l'utilisateur de coller ses secrets dans le chat.
- Le dépôt Savoir Brut étant public, seuls les fichiers de documentation et modèles de configuration sans secrets peuvent y être stockés.
- APInex précise que les prompts, extraits de code et sorties envoyés peuvent être traités par APInex et les fournisseurs de modèles sélectionnés. Ne pas transmettre de données confidentielles.

## Limite de cette étape

Le connecteur GitHub peut préparer et documenter le projet, mais ne peut pas installer un programme dans le terminal privé de Claude. L'installation réelle doit être exécutée dans l'environnement Claude qui héberge le studio, après vérification des versions et autorisation.