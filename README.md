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

Captures prises sur l'application lancée en local (`http://localhost:8000`), dans `docs/images/`.

## Fonctionnalités

### Trois sections, dans deux espaces

L'application est organisée autour de **3 sections**, présentes à la fois dans l'espace citoyen et dans l'espace étudiant :

| Section | Espace citoyen (`/citoyen`) | Espace étudiant (`/etudiant`) | Modèle |
|---|---|---|---|
| 1 · 🧺 Prix et perspectives des prix | une carte par produit : prix d'aujourd'hui, flèche « va baisser / augmenter / reste stable » dans 1 ou 2 mois, fiabilité | prévision produit par produit, vue marché, backtest et importance des variables | XGBoost (1 à 8 semaines) |
| 2 · 💧 Eau, sécheresse et barrages | par province : pluie de la saison, sol sec ou humide, barrage Al Massira et risque de pénurie ; **les 10 barrages de la région** | précipitations CHIRPS, humidité du sol, sécheresse SPI-3 (4 zones), **les 10 barrages de la région** (tableau, évolution, totaux, incohérences), Al Massira à 7/30/90 jours, **labo : 3 barrages et autonomie en eau de Casablanca** | Ridge, forêt aléatoire, XGBoost, bilan hydrique, gradient boosting + conformal |
| 3 · 🌾 Récolte de céréales et rendement | par province : récolte 2026, dernières campagnes, scénarios 2027 selon la pluie de l'hiver | récoltes HCP par province, prévision du rendement avec simulateur climatique, **labo : rendement 2000-2025** | Hybride XGBoost + garde-fou Ridge |

- **Espace citoyen** : visualisations simples (codes couleur, flèches, jauges), en **français** et en **arabe**
  (`/citoyen?langue=ar`). Il n'utilise que des données réelles.
- **Espace étudiant** (en français) : graphiques, comparaison des modèles, validation, réel vs prévu, et une section
  « Données et méthode » qui indique pour chaque donnée si elle est réelle, approchée, à collecter ou synthétique.
- **Labo synthétique** : deux onglets de l'espace étudiant entraînent les modèles sur les jeux de données **simulés** de
  `data/synthetique/` (longues séries complètes pour tester la chaîne ML). Ils sont toujours affichés avec un
  avertissement ; voir [docs/donnees_synthetiques.md](docs/donnees_synthetiques.md).

Les anciennes adresses `/prix`, `/secheresse` et `/recolte` redirigent vers les sections de l'espace étudiant.

L'application comprend aussi une page d'**accueil** (chiffres clés et la chaîne eau → récolte → marché) et une page
**À propos** (schéma grand public, données, limites).

## Résultats principaux

| Thème | Données (réelles) | Modèle | Résultat |
|---|---|---|---|
| 🌧️ Précipitations | CHIRPS v2.0, 9 provinces, sept. 2009 → sept. 2026 | SPI-3 ; prévision sec / normal / pluvieux (régression logistique) | Saison 2025-26 : ~150 % de la normale ; la pluie du mois suivant n'est **pas** prévisible (RPSS ≈ 0) |
| 🌱 Humidité du sol | ERA5-Land (Open-Meteo), 2009 → oct. 2026 | Ridge / forêt aléatoire / XGBoost vs persistance | R² 0,70 à 1 mois (persistance : 0,49) |
| 🌾 Récoltes | HCP par province (FEWS NET) : blé tendre, blé dur, orge, 2010-2023 | Ridge / forêt aléatoire / XGBoost, validation « une campagne laissée de côté » | XGBoost : 6,8 q/ha d'erreur, R² 0,48 ; 2026 : 22,9 Mqx prévus (officiel : 25,8) ; zones à risque ; scénarios 2027 |
| 💧 Barrage Al Massira | 39 relevés officiels 2019-2026 (ministère de l'Équipement et de l'Eau, via la presse) | Bilan hydrique calibré + ensemble de scénarios de pluie | Niveau à 7, 30 et 90 jours avec intervalle à 80 % ; risque de pénurie |
| 🧪 Labo : rendement | **Synthétique**, 9 provinces × 4 cultures, 2000-2025 | Ridge / forêt aléatoire / XGBoost, test 2020-2025 | XGBoost : 2,5 q/ha d'erreur, R² 0,83 (référence « moyenne historique » : 6,8 q/ha) |
| 🧪 Labo : 3 barrages | **Synthétique**, journalier 2005-2026 (Al Massira, Sidi Mohammed Ben Abdellah, Oued El Maleh) | Gradient boosting sur la variation du taux + conformal prediction, validation glissante 2021-2026 | Al Massira à J+30 : 0,8 point d'erreur (naïf : 2,2) ; couverture de l'intervalle 80 % : 75-86 % |

Les lignes 🧪 portent sur des données **simulées** : elles vérifient la chaîne ML, ce ne sont pas des résultats réels.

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

# labo synthétique (données simulées de data/synthetique/)
python data/synthetique/generate_synthetic_casa_settat.py     # facultatif : régénère les CSV (graine fixe)
python data/synthetique/generate_synthetic_barrages_casa.py
python ml/run_synthetique.py             # rendement, 3 barrages, autonomie en eau (ml/resultats/s_*), ~1 min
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
│           ├── pages/         Accueil, Citoyen, Etudiant (3 sections), Prix, Secheresse, Recolte (intégrées à
│           │                  l'espace étudiant), APropos
│           └── components/    cartes (CarteRegion, CarteSvg), labo synthétique, chaîne animée, film, composants UI
├── data/                      collecte et préparation des données
│   ├── collecte_*.py          téléchargement (presse marocaine, météo, provinces…)
│   ├── construire_*.py        construction des tables utilisées par les modèles
│   ├── region/                9 provinces : pluie CHIRPS, climat, sols, rendements, relevés des barrages, carte
│   ├── casaharvest/           modules 1 et 2 : rendements et climat par zone, sources HCP / FEWS NET
│   └── synthetique/           jeux de données SIMULÉS (rendement, barrages, offre/demande) et leurs générateurs
├── ml/
│   ├── region.py, rendement.py, secheresse.py, xgb_hebdo.py, synthetique.py   modèles
│   ├── run_region.py, run_casaharvest.py, run_all.py, run_synthetique.py      entraînement et évaluation
│   ├── resultats/             métriques, prévisions et figures produites par les scripts
│   └── *.ipynb                notebooks du projet
├── docs/
│   ├── donnees_synthetiques.md   description et méthode de génération des données simulées
│   └── images/                captures d'écran de l'application (utilisées dans ce README)
└── requirements.txt
```

## Données et sources

- **Pluie** : CHIRPS v2.0, mensuelle, par province.
- **Humidité du sol et météo** : ERA5-Land via Open-Meteo.
- **Récoltes** : statistiques HCP par province (via FEWS NET) et production végétale nationale 2010-2022.
- **Barrage Al Massira** : relevés officiels du ministère de l'Équipement et de l'Eau publiés dans la presse ; chaque
  relevé garde son lien source (`data/region/barrage_al_massira_releves.csv`).
- **Autres barrages de la région** (Sidi Mohammed Ben Abdellah, Tamesna, El Mellah, El Himer, Ain Kouachia, Zamrine,
  Daourat, Imfout, Sidi Said Maachou) : relevés de presse 2015-2026 avec source, type de valeur (relevé officiel,
  estimation satellite, valeur N-1 citée) et incohérences notées (`data/region/barrages_region_releves.csv`).
- **Prix** : prix de gros hebdomadaires de Casablanca extraits de la presse marocaine (français et arabe), prix
  producteur FAOSTAT.
- **Limites administratives** : geoBoundaries (Maroc, niveau 2).
- **Données synthétiques** (labo de l'espace étudiant uniquement) : rendement par province 2000-2025, 3 barrages et
  offre / demande en eau de Casablanca 2005-2026, simulés par les scripts de `data/synthetique/`. Détails et passage aux
  données réelles : [docs/donnees_synthetiques.md](docs/donnees_synthetiques.md).

## API

Toutes les routes sont en lecture (`GET`) et renvoient du JSON :

| Préfixe | Contenu |
|---|---|
| `/api/resume` | chiffres clés de l'accueil |
| `/api/region/...` | région Casablanca-Settat : carte, provinces, espace citoyen, pluie, sol, récolte, barrage |
| `/api/rendement/...` | module 1 : séries, prévision régionale, simulateur, évaluation |
| `/api/secheresse/...` | module 2 : état SPI-3, séries, évaluation |
| `/api/prix/...` | module 3 : produits, prévisions, marché, évaluation |
| `/api/synthetique/...` | labo synthétique : `barrages` (3 retenues, autonomie) et `rendement` (données simulées) |

Si un fichier de résultats manque, l'API répond `503` en indiquant le script à relancer.

## Limites connues

- ERA5-Land n'est disponible que pour 4 zones (attribuées aux 9 provinces) tant que `data/collecte_provinces.py` n'a
  pas été lancé ; le NDVI et SoilGrids sont aussi à télécharger avec ce script.
- Les apports et transferts vers Al Massira ne sont pas publiés en série : ils sont estimés à partir de la pluie
  efficace.
- Les rendements 2024-2026 ne sont pas encore publiés par province.
- La pluie du mois suivant n'est pas prévisible avec les données disponibles (RPSS ≈ 0) : l'application le dit
  explicitement plutôt que d'afficher une fausse prévision.
