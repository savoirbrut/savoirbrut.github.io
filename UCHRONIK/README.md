# UCHRONIK

Espace de travail du projet UCHRONIK, séparé des fichiers du site Savoir Brut (rien ici n'est utilisé par le site).

## Organisation
| Dossier | Contenu |
|---|---|
| [documentation/](./documentation/) | Index, état de production, décisions |
| [docs/](./docs/) | Procédures existantes (APInex-CONNEXION) |
| [outils/](./outils/) | Liste des outils du studio et leur état |
| [configuration/](./configuration/) | Modèles de configuration SANS secrets |
| [scripts/](./scripts/) | Scripts de vérification (lecture seule) |
| [integrations/](./integrations/) | Une fiche par service externe (APInex, ...) |

## Règles APInex
- Règles de sécurité : [APINEX.md](./APINEX.md)
- Méthode d'installation réelle : [integrations/apinex/README.md](./integrations/apinex/README.md)
- Procédure de connexion : [docs/APINEX-CONNEXION.md](./docs/APINEX-CONNEXION.md)

## Sécurité
Ce dépôt GitHub est public. Ne jamais ajouter de clés API, jetons OAuth, fichiers `.env`, fichiers `auth.json` ou autres secrets. Un `.gitignore` local bloque les plus courants.
