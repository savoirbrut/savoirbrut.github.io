# APInex — méthode réelle (vérifiée le 19/12/2026)

- Le paquet npm s'appelle **`apinex-cli`** (version 1.0.10, licence MIT, Node 20+). Le paquet nommé `apinex` n'existe pas.
- Installation : `npm install -g apinex-cli` ou, sans installer, `npx apinex`.
- Connexion : `apinex login` (navigateur, OAuth) ou `apinex login --device` (serveur sans navigateur). Pas de clé API à fournir pour la CLI ; les jetons sont stockés localement dans `~/.apinex/auth.json` (à ne jamais publier).
- Utilisation avec un autre outil (Claude Code, Cline...) : une clé `sk-apx...` est requise, base `https://api.apinex.bond` (Claude Code) ou `https://api.apinex.bond/v1` (compatible OpenAI).
- Modèles listés `free/...` (ex. `free/glm-5.3-flash`, `free/deepseek-v4.1-flash`) : quotas et conditions **non documentés** ; à vérifier en direct dans le compte avant tout usage (voir ../../APINEX.md).
- Sources : https://github.com/Apinex-AI/APInex-CLI , https://apinex.bond/developers/models/connect

## État
Non installé dans l'environnement Claude du studio (installations bloquées par ses réglages réseau). À faire sur autorisation : installation, `apinex login`, vérification du catalogue et du quota.
