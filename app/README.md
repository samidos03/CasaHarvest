# CasaHarvest — application web (React + Bootstrap + API Python)

```
app/
├── backend/main.py   API FastAPI : charge les modèles (ml/, data/) et sert les résultats en JSON
└── frontend/         interface React (Vite) + Bootstrap 5 + graphiques Recharts
```

## Lancer l'application (un seul serveur)

```bash
cd app/frontend
npm install          # la première fois seulement
npm run build        # compile l'interface dans app/frontend/dist
cd ../..
python -m uvicorn main:app --app-dir app/backend --port 8000
```

Puis ouvrir http://localhost:8000 (le démarrage prend ~10 s : entraînement des modèles XGBoost de prix).

## Développement (rechargement automatique de l'interface)

Deux terminaux :

```bash
python -m uvicorn main:app --app-dir app/backend --port 8000 --reload
```

```bash
cd app/frontend && npm run dev     # http://localhost:5173 (les appels /api sont redirigés vers le port 8000)
```

## Pages

| Page | Module | Modèle |
|---|---|---|
| Accueil | la chaîne eau → récolte → marché | — |
| Espace citoyen (`/citoyen`, `?langue=ar`) | 3 sections simples en français et en arabe : prix, eau & sécheresse & barrage, récolte | — |
| Espace étudiant (`/etudiant?section=prix\|eau\|recolte\|donnees`) | les mêmes 3 sections en détail, avec les pages ci-dessous intégrées | — |
| ↳ Prix du marché (`Prix.jsx`) | module 3 : prix de gros hebdomadaires (19 produits) | XGBoost |
| ↳ Sécheresse (`Secheresse.jsx`) | module 2 : SPI-3 par zone, prévision 1 à 3 mois | Ridge |
| ↳ Prévoir le rendement (`Recolte.jsx`) | module 1 : rendement des céréales, simulateur climatique | hybride XGBoost + garde-fou Ridge |
| ↳ Labo synthétique (`components/Synthetique.jsx`) | données SIMULÉES : 3 barrages + autonomie en eau, rendement 2000-2025 | gradient boosting + conformal, XGBoost |
| À propos | schéma grand public, données, limites | — |

Les résultats d'évaluation sont lus dans `ml/resultats/` : relancer `python ml/run_all.py` (prix) et
`python ml/run_casaharvest.py` (récolte et sécheresse), `python ml/run_synthetique.py` (labo synthétique) après une mise à jour des données.
