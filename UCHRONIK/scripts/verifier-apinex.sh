#!/usr/bin/env bash
# Lecture seule : n'installe rien, n'envoie aucun identifiant.
set -u
echo "node: $(node -v 2>&1)"; echo "npm: $(npm -v 2>&1)"
if command -v apinex >/dev/null 2>&1; then echo "apinex: installé ($(apinex --version 2>&1 | head -1))"; else echo "apinex: non installé"; fi
echo "paquet npm apinex-cli:"; timeout 20 npm view apinex-cli version license 2>&1 | head -3
[ -f "$HOME/.apinex/auth.json" ] && echo "connexion: fichier local présent (non lu)" || echo "connexion: aucun fichier local"
