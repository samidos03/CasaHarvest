<p align="center">
  <img src="app/frontend/public/img/logo-complet.jpg" alt="Logo CasaHarvest" width="320">
</p>

# 🌾 CasaHarvest — de l'eau à la récolte, de la récolte au marché

![Page d'accueil de CasaHarvest](docs/images/accueil.jpg)

**CasaHarvest** est un projet de Master IA/ML : une plateforme web d'apprentissage automatique consacrée à la
**région Casablanca-Settat**. Elle suit la chaîne complète **pluie → humidité du sol → récolte → eau des barrages →
prix du marché**, et l'explique à deux publics : les citoyens (une phrase et un code couleur par province) et les
étudiants (cartes, séries, comparaison de modèles, validation).

La région compte 9 préfectures et provinces : préfectures de Casablanca et Mohammedia ; provinces de Settat, El Jadida,
Sidi Bennour, Berrechid, Benslimane, Nouaceur et Médiouna.

## Sommaire

- [Aperçu](#aperçu)
- [Fonctionnalités](#fonctionnalités)
- [Résultats principaux](#résultats-principaux)
- [Technologies](#technologies)
- [Installation](#installation)
- [Lancer l'application](#lancer-lapplication)
- [Recalculer les données et les modèles](#recalculer-les-données-et-les-modèles)
- [Organisation du dépôt](#organisation-du-dépôt)
- [Données et sources](#données-et-sources)
- [API](#api)
- [Limites connues](#limites-connues)

## Aperçu

| Espace citoyen | Espace citoyen (arabe) |
|---|---|
| ![Espace citoyen](docs/images/citoyen.png) | ![Espace citoyen en arabe](docs/images/citoyen-arabe.png) |
| **Espace étudiant** | **À propos** |
| ![Espace étudiant](docs/images/etudiant.png) | ![Page À propos](docs/images/a-propos.png) |

| Module 1 · Récolte | Module 2 · Eau & sécheresse | Module 3 · Prix du marché |
|---|---|---|
| ![Récolte](docs/images/recolte.png) | ![Sécheresse](docs/images/secheresse.png) | ![Prix](docs/images/prix.png) |
| **Module 4 · Tourisme** | **Module 5 · Déchets ménagers** | **Module 6 · Qualité de l'air** |
| ![Tourisme](docs/images/tourisme.png) | ![Déchets](docs/images/dechets.png) | ![Qualité de l'air](docs/images/air.png) |

Captures prises sur l'application lancée en local (`http://localhost:8000`), dans `docs/images/`.

## Fonctionnalités

### Deux espaces pour la région Casablanca-Settat

- **Espace citoyen** (`/citoyen`) : on choisit sa province et on obtient 4 cartes simples (pluie, sol, récolte, eau
  des barrages), chacune avec un code couleur et une phrase. Disponible en **français** et en **arabe**
  (`/citoyen?langue=ar`).
- **Espace étudiant** (`/etudiant`) : cartes choroplèthes des 9 provinces, séries temporelles, indice SPI,
  comparaison des modèles, importance des variables, réel vs prévu, scénarios, relevés sourcés et tableau du statut
  des données.

### Modules d'analyse

**Volet campagne — région Casablanca-Settat**

| Module | Page | Question | Modèle |
|---|---|---|---|
| 1 · 🌾 Récolte | `/recolte` | Quel rendement de céréales cette année ? (avec simulateur climatique) | Hybride XGBoost + garde-fou Ridge |
| 2 · 💧 Eau & sécheresse | `/secheresse` | Y aura-t-il une sécheresse dans 1 à 3 mois ? | Ridge (indice SPI-3) |
| 3 · 🧺 Prix du marché | `/prix` | Quel prix de gros pour 19 fruits, légumes et viandes ? | XGBoost (1 à 8 semaines) |

**Volet ville — Marrakech, Agadir, Fès, Essaouira, Chefchaouen, Casablanca, Tanger**

| Module | Page | Question | Modèle |
|---|---|---|---|
| 4 · 🧳 Tourisme | `/tourisme` | Combien de nuitées dans 1 à 12 mois ? Quelle destination risque la surfréquentation ? | Gradient boosting quantile + calibration conforme |
| 5 · 🗑️ Déchets ménagers | `/dechets` | Combien de tonnes par quartier ? Combien de camions, quelles tournées ? | K-means + XGBoost ; tournées Clarke-Wright + 2-opt |
| 6 · 🌬️ Qualité de l'air | `/air` | Quel PM10 / NO₂ de J+1 à J+3, à chaque station ? | XGBoost quantile + calibration conforme par station |

Les modules s'enchaînent : la sécheresse explique la récolte, la récolte pèse sur les prix ; les nuitées prévues par le
module 4 alimentent la prévision de déchets du module 5 ; la météo réelle (ERA5-Land) nourrit l'air, le tourisme et les
déchets.

L'application comprend aussi une page d'**accueil** (chiffres clés et les deux chaînes animées) et une page
**À propos** (schéma grand public, données, limites).

## Résultats principaux

| Thème | Données (réelles) | Modèle | Résultat |
|---|---|---|---|
| 🌧️ Précipitations | CHIRPS v2.0, 9 provinces, sept. 2009 → sept. 2026 | SPI-3 ; prévision sec / normal / pluvieux (régression logistique) | Saison 2025-26 : ~150 % de la normale ; la pluie du mois suivant n'est **pas** prévisible (RPSS ≈ 0) |
| 🌱 Humidité du sol | ERA5-Land (Open-Meteo), 2009 → oct. 2026 | Ridge / forêt aléatoire / XGBoost vs persistance | R² 0,70 à 1 mois (persistance : 0,49) |
| 🌾 Récoltes | HCP par province (FEWS NET) : blé tendre, blé dur, orge, 2010-2023 | Ridge / forêt aléatoire / XGBoost, validation « une campagne laissée de côté » | XGBoost : 6,8 q/ha d'erreur, R² 0,48 ; 2026 : 22,9 Mqx prévus (officiel : 25,8) ; zones à risque ; scénarios 2027 |
| 💧 Barrage Al Massira | 39 relevés officiels 2019-2026 (ministère de l'Équipement et de l'Eau, via la presse) | Bilan hydrique calibré + ensemble de scénarios de pluie | Niveau à 7, 30 et 90 jours avec intervalle à 80 % ; risque de pénurie |

Figures produites par les scripts d'entraînement :

| Prix (XGBoost hebdomadaire) | Module 1 · Rendement | Module 2 · Sécheresse |
|---|---|---|
| ![Figure prix XGBoost](ml/resultats/fig1_xgb_hebdo.png) | ![Figure rendement](ml/resultats/fig_m1_rendement.png) | ![Figure sécheresse](ml/resultats/fig_m2_secheresse.png) |

Les métriques détaillées sont dans `ml/resultats/` (par exemple `r_recolte_metriques.csv`, `r_sol_metriques.csv`).

## Technologies

| Partie | Outils |
|---|---|
| Modèles et données | Python, pandas, NumPy, scikit-learn, XGBoost, SciPy, Matplotlib |
| API | FastAPI, Uvicorn |
| Interface | React 18, Vite 5, React Router, Bootstrap 5 / React-Bootstrap, Bootstrap Icons, Recharts |
| Notebooks | Jupyter (`ml/Projet_ML_prevision_prix.ipynb`, `ml/CasaHarvest_modules_1_2.ipynb`) |

## Installation

Prérequis : **Python 3.10+** et **Node.js 18+** (avec npm).

```bash
git clone https://github.com/samidos03/CasaHarvest.git
cd CasaHarvest

# environnement Python
python -m venv .venv
source .venv/bin/activate          # Windows : .venv\Scripts\activate
pip install -r requirements.txt

# interface web
cd app/frontend && npm install && cd ../..
```

Les résultats des modèles sont déjà fournis dans `ml/resultats/` : l'application fonctionne sans relancer
l'entraînement.

## Lancer l'application

```bash
cd app/frontend && npm run build && cd ../..
python -m uvicorn main:app --app-dir app/backend --port 8000
```

Puis ouvrir **http://localhost:8000**. Le démarrage prend environ 10 secondes (entraînement des modèles XGBoost de
prix). La documentation interactive de l'API est sur http://localhost:8000/docs.

**Mode développement** (rechargement automatique), dans deux terminaux :

```bash
python -m uvicorn main:app --app-dir app/backend --port 8000 --reload
```

```bash
cd app/frontend && npm run dev     # http://localhost:5173 (les appels /api sont redirigés vers le port 8000)
```

Plus de détails dans [app/README.md](app/README.md).

## Recalculer les données et les modèles

Après une mise à jour des données, relancer les scripts concernés. Ils écrivent leurs résultats dans `ml/resultats/`.

```bash
# région Casablanca-Settat (espaces citoyen et étudiant)
python data/construire_provinces.py      # données des 9 provinces (data/region/)
python ml/run_region.py                  # modèles pluie, sol, récolte, barrage (ml/resultats/r_*), ~30 s

# volet campagne
python data/construire_casaharvest.py    # données des modules 1 et 2
python ml/run_casaharvest.py             # modules récolte et sécheresse (m1_*, m2_*)
python ml/run_all.py                     # module prix (XGBoost)

# volet ville
python data/construire_ville.py          # données des modules 4, 5 et 6 (data/ville/)
python ml/run_ville.py                   # tourisme, déchets, air (v4_*, v5_*, v6_*), ~2 minutes
```

Facultatif, sur un PC connecté à Internet : télécharger ERA5-Land par province (avec température minimale), le NDVI
MODIS et SoilGrids, puis recalculer :

```bash
python data/collecte_provinces.py && python data/construire_provinces.py && python ml/run_region.py
```

## Organisation du dépôt

```
CasaHarvest/
├── app/
│   ├── backend/main.py        API FastAPI : lit les données et résultats, sert le JSON et l'interface compilée
│   └── frontend/              interface React (Vite)
│       └── src/
│           ├── pages/         Accueil, Citoyen, Etudiant, Secheresse, Recolte, Prix, Tourisme, Dechets, Air, APropos
│           └── components/    cartes (CarteRegion, CarteSvg), chaîne animée, film de présentation, composants UI
├── data/                      collecte et préparation des données
│   ├── collecte_*.py          téléchargement (presse marocaine, météo, provinces…)
│   ├── construire_*.py        construction des tables utilisées par les modèles
│   ├── region/                9 provinces : pluie CHIRPS, climat, sols, rendements, relevés Al Massira, carte
│   ├── casaharvest/           modules 1 et 2 : rendements et climat par zone, sources HCP / FEWS NET
│   └── ville/                 modules 4, 5 et 6 : tourisme, déchets, qualité de l'air
├── ml/
│   ├── region.py, rendement.py, secheresse.py, ville.py, xgb_hebdo.py   modèles
│   ├── run_region.py, run_casaharvest.py, run_all.py, run_ville.py      scripts d'entraînement et d'évaluation
│   ├── resultats/             métriques, prévisions et figures produites par les scripts
│   └── *.ipynb                notebooks du projet
├── docs/images/               captures d'écran de l'application (utilisées dans ce README)
└── requirements.txt
```

## Données et sources

- **Pluie** : CHIRPS v2.0, mensuelle, par province.
- **Humidité du sol et météo** : ERA5-Land via Open-Meteo.
- **Récoltes** : statistiques HCP par province (via FEWS NET) et production végétale nationale 2010-2022.
- **Barrage Al Massira** : relevés officiels du ministère de l'Équipement et de l'Eau publiés dans la presse ; chaque
  relevé garde son lien source (`data/region/barrage_al_massira_releves.csv`).
- **Prix** : prix de gros hebdomadaires de Casablanca extraits de la presse marocaine (français et arabe), prix
  producteur FAOSTAT.
- **Limites administratives** : geoBoundaries (Maroc, niveau 2).

> **Données du volet ville** : les séries par destination, par quartier et par station ne sont pas publiées en open
> data. `data/construire_ville.py` les **simule en les calibrant** sur des chiffres publics (Observatoire du tourisme,
> tonnages publiés de Casablanca et Marrakech, niveaux de PM10 / NO₂ mesurés) et sur la météo et le calendrier réels.
> Remplacer les fichiers de `data/ville/` par de vraies données (mêmes colonnes) suffit à réentraîner les modèles.

## API

Toutes les routes sont en lecture (`GET`) et renvoient du JSON :

| Préfixe | Contenu |
|---|---|
| `/api/resume` | chiffres clés de l'accueil |
| `/api/region/...` | région Casablanca-Settat : carte, provinces, espace citoyen, pluie, sol, récolte, barrage |
| `/api/rendement/...` | module 1 : séries, prévision régionale, simulateur, évaluation |
| `/api/secheresse/...` | module 2 : état SPI-3, séries, évaluation |
| `/api/prix/...` | module 3 : produits, prévisions, marché, évaluation |
| `/api/tourisme/...` | module 4 : destinations, séries, évaluation |
| `/api/dechets/...` | module 5 : quartiers, séries, tournées, évaluation |
| `/api/air/...` | module 6 : stations, séries, évaluation |

Si un fichier de résultats manque, l'API répond `503` en indiquant le script à relancer.

## Limites connues

- ERA5-Land n'est disponible que pour 4 zones (attribuées aux 9 provinces) tant que `data/collecte_provinces.py` n'a
  pas été lancé ; le NDVI et SoilGrids sont aussi à télécharger avec ce script.
- Les apports et transferts vers Al Massira ne sont pas publiés en série : ils sont estimés à partir de la pluie
  efficace.
- Les rendements 2024-2026 ne sont pas encore publiés par province.
- La pluie du mois suivant n'est pas prévisible avec les données disponibles (RPSS ≈ 0) : l'application le dit
  explicitement plutôt que d'afficher une fausse prévision.
- Les données du volet ville sont simulées (voir [Données et sources](#données-et-sources)).
