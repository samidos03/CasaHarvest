# Données synthétiques de CasaHarvest

> ⚠️ **Ces trois jeux de données sont SYNTHÉTIQUES (simulés).** Ils ne viennent ni du HCP, ni de la DRA, ni du
> ministère de l'Équipement et de l'Eau. Ils servent à développer et tester la chaîne de traitement ML (imputation,
> validation, intervalles de prévision) sur des séries longues et complètes, en attendant les données réelles. Leurs
> résultats ne sont **pas** des prévisions réelles et ne doivent pas être présentés comme officiels.

Tous les fichiers sont dans [`data/synthetique/`](../data/synthetique/). Les scripts utilisent une graine fixe : les
relancer redonne exactement les mêmes CSV.

```bash
python data/synthetique/generate_synthetic_casa_settat.py      # rendement agricole 2000-2025
python data/synthetique/generate_synthetic_barrages_casa.py    # barrages + offre/demande en eau 2005-2026
python ml/run_synthetique.py                                   # modèles du « Labo synthétique » (ml/resultats/s_*)
```

Dans l'application, ces données ne sont utilisées que dans l'onglet **🧪 Labo synthétique** de l'espace étudiant
(`/etudiant?onglet=labo`), toujours avec la mention « données synthétiques ». L'espace citoyen et les modules réels
(Récolte, Sécheresse, Prix, barrage Al Massira) n'utilisent que des données réelles.

| Fichier | Contenu | Lignes |
|---|---|---|
| `casa_settat_rendement_synthetique.csv` | rendement par province, culture et campagne (2000-2025) | 936 |
| `barrages_casa_synthetique_journalier.csv` | 1 ligne par barrage et par jour (01/01/2005 → 31/10/2026) | 23 922 |
| `offre_demande_casa_synthetique_journalier.csv` | stock total, demande en eau potable de Casablanca, autonomie, risque de pénurie | 7 974 |
| `generate_synthetic_casa_settat.py`, `generate_synthetic_barrages_casa.py` | scripts de génération | – |

## 1. Rendement agricole, région Casablanca-Settat (2000-2025)

### Contenu
- **Fichier** : `casa_settat_rendement_synthetique.csv` (UTF-8). 936 lignes = 9 unités × 26 années × 4 cultures.
- **Unités** : préfectures de Casablanca et de Mohammedia ; provinces de Settat, Berrechid, El Jadida, Sidi Bennour, Benslimane, Nouaceur et Médiouna.
- **Cultures** : blé tendre, blé dur, orge, olivier.
- **Script de génération** : `generate_synthetic_casa_settat.py` (graine aléatoire fixe, donc reproductible).

### Variables
| Colonne | Description | Unité |
|---|---|---|
| prefecture_province, type_unite | unité administrative | – |
| annee | année de récolte (campagne N-1/N) | – |
| culture | blé tendre / blé dur / orge / olivier | – |
| pluie_oct_dec_mm, pluie_jan_fev_mm, pluie_mar_avr_mm | pluie par période | mm |
| pluie_total_sept_mai_mm | cumul de la campagne | mm |
| tmax_moy_mar_avr_c | Tmax moyenne de mars-avril | °C |
| jours_sup30c_mar_mai | jours > 30 °C de mars à mai | jours |
| jours_gel | jours de gel | jours |
| ndvi_max_mars | NDVI maximal en mars | 0-1 |
| humidite_sol_m3m3 | humidité du sol | m³/m³ |
| type_sol | sol dominant (tirs, hamri, sablo-limoneux…) | – |
| part_irriguee | part de la superficie irriguée | 0-1 |
| superficie_ha | superficie | ha |
| **rendement_qx_ha** | **variable cible** | qx/ha |
| production_qx | rendement × superficie | qx |
| ecart_moy10ans_pct | écart à la moyenne des 10 années précédentes | % |
| niveau_risque | élevé (< −30 %), moyen (−30 à −10 %), faible | – |
| type_donnee | toujours « synthétique » | – |

### Méthode de génération
1. **Paramètres par unité** (ordres de grandeur estimés) : pluie moyenne, superficies, part irriguée, sol dominant. Sidi Bennour et El Jadida ont une part irriguée plus élevée (périmètre des Doukkala). Casablanca et Mohammedia ont une agriculture marginale.
2. **Climat annuel** : un facteur régional par année reproduit la chronologie connue des bonnes années (2009, 2013, 2015…) et des sécheresses (2016, 2022-2024…). Ce facteur reste simulé. On y ajoute une variabilité locale et une tendance au réchauffement d'environ +1 °C en 25 ans.
3. **Rendement des céréales en bour** : réponse saturante à la pluie efficace, avec un seuil de 110 mm et un poids plus fort pour l'hiver et le printemps. Pénalités pour la chaleur et le gel, tendance technique de +0,6 %/an, mélange avec le rendement irrigué selon la part irriguée, bruit log-normal de 10 %.
4. **Olivier** : alternance (une bonne année sur deux), effet de la pluie de l'année précédente et du printemps, extension des superficies de 1,5 %/an.
5. **NDVI** : calculé à partir de l'état hydrique de la culture, avec du bruit.
6. **Valeurs manquantes** : environ 3 % sur le NDVI, l'humidité du sol, les jours de gel et le rendement, pour s'entraîner à l'imputation.

### Limites
- Le modèle ML apprendra les **hypothèses du générateur**, pas la réalité agronomique.
- Les années 2000-2004 n'ont pas de niveau de risque, faute d'historique de 5 ans.
- Contrôle rapide : un Random Forest entraîné sur 2000-2019 et testé sur 2020-2025 obtient MAE ≈ 2,5 qx/ha et R² ≈ 0,79. Ce score sert seulement à vérifier que les données sont exploitables. Il ne mesure pas une performance réelle.

### Passage aux données réelles (étape suivante)
Remplacer progressivement chaque colonne par sa source réelle : CHIRPS/ERA5 pour la pluie et la température, MODIS pour le NDVI, SMAP pour l'humidité du sol, SoilGrids pour le sol, et les statistiques DRA/HCP pour les superficies et les rendements. Il faut garder la même structure de colonnes pour réutiliser le code sans modification.

## 2. Barrages alimentant Casablanca et offre / demande en eau (2005-2026)

### Fichiers
| Fichier | Contenu | Lignes |
|---|---|---|
| `barrages_casa_synthetique_journalier.csv` | 1 ligne par barrage et par jour, du 01/01/2005 au 31/10/2026 | 23 922 |
| `offre_demande_casa_synthetique_journalier.csv` | stock total, demande en eau potable (AEP) de Casablanca, autonomie et risque de pénurie (1 ligne par jour) | 7 974 |
| `generate_synthetic_barrages_casa.py` | script de génération (graine fixe, donc reproductible) | – |

### Barrages simulés
| Barrage | Bassin | Capacité simulée | Rôle pour Casablanca |
|---|---|---|---|
| Al Massira | Oum Er-Rbia | ~2 657 Mm³ | eau potable (AEP) + irrigation (Doukkala) |
| Sidi Mohammed Ben Abdellah | Bouregreg | ~975 Mm³ | AEP de l'axe Rabat-Casablanca ; reçoit le transfert Sebou → Bouregreg à partir du 28/08/2023 |
| Oued El Maleh | côtiers (Mohammedia) | ~9 Mm³ | petit barrage local, très réactif |

### Variables (fichier barrages)
| Colonne | Description | Unité |
|---|---|---|
| date, barrage, bassin, capacite_mm3 | identifiants | – |
| pluie_bv_mm | pluie moyenne sur le bassin versant | mm/j |
| temp_moy_c | température moyenne | °C |
| stock_neige_mm | stock de neige (Al Massira seulement) | mm |
| humidite_sol_mm | réservoir sol du modèle | mm |
| apport_mm3 | apport naturel entrant | Mm³/j |
| transfert_entrant_mm3 | transfert interbassins | Mm³/j |
| evaporation_mm3 | pertes par évaporation | Mm³/j |
| lacher_aep_mm3, lacher_irrigation_mm3 | prélèvements | Mm³/j |
| deversement_mm3 | déversement quand la retenue est pleine | Mm³/j |
| **volume_mm3, taux_remplissage_pct** | **variables cibles** | Mm³, % |
| niveau_alerte | critique (< 10 %), alerte (10-25 %), vigilance (25-50 %), normal | – |

### Méthode de génération
1. **Météo** : pluie journalière stochastique, saisonnière (maximum de novembre à février), corrélée entre bassins et modulée par un facteur par année hydrologique. Ce facteur suit la chronologie connue des années humides (2009, 2010, 2013, 2018, 2026) et sèches (2016, 2019-2024), mais ses valeurs sont simulées. La température est sinusoïdale, avec un réchauffement d'environ +1 °C en 22 ans.
2. **Hydrologie** : réservoir sol, ruissellement dépendant de la saturation, écoulement de base, neige et fonte printanière (Atlas, pour Al Massira).
3. **Bilan de la retenue** : V(t+1) = V + apports + transfert − évaporation − AEP − irrigation − déversement. L'évaporation est proportionnelle à la surface (∝ V^2/3) et à la température.
4. **Gestion** : la demande AEP croît de 1,2 %/an. L'irrigation est saisonnière (mars-septembre), avec des restrictions par paliers selon le taux de remplissage (40 %, 20 %, 8 %).
5. **Données manquantes** : avant 2012, les bulletins ne sont pas publiés le week-end (volume manquant). Environ 1,5 % de trous aléatoires sur la pluie, la température et les apports.

### Fichier offre / demande
- `stock_total_mm3`, `taux_global_pct` : somme des 3 retenues.
- `demande_aep_casa_mm3_j` : demande simulée, croissante, avec une pointe en été.
- `autonomie_jours` = 60 % du stock / demande journalière.
- `risque_penurie` : très élevé (< 180 j), élevé (< 365 j), modéré (< 730 j), faible.

### Contrôle rapide (exploitabilité ML)
Modèle : gradient boosting quantile (P10/P50/P90) qui prédit la **variation** du taux à horizon h, entraîné sur 2005-2020 et testé sur 2021-2026.

| Barrage | J+7 MAE (naïf) | J+30 MAE (naïf) | J+90 MAE (naïf) |
|---|---|---|---|
| Al Massira | 0,28 (0,52) | 1,17 (2,18) | 3,93 (6,01) |
| Sidi M. Ben Abdellah | 0,34 (0,50) | 1,89 (2,07) | 7,00 (6,08) |
| Oued El Maleh | 0,57 (1,10) | 1,75 (4,40) | 6,61 (11,88) |

MAE en points de %. Le modèle « naïf » suppose que le taux ne change pas.

**Enseignements pour le projet :**
- Prédire la **variation (Δ taux)** plutôt que le niveau, car les arbres n'extrapolent pas.
- La couverture des intervalles P10-P90 est trop faible (30-80 % au lieu de 80 %). La période de test (sécheresse extrême, puis l'année très humide 2026) sort de la distribution d'entraînement. Pour corriger : calibrer avec la **conformal prediction**, ajouter `transfert_entrant_mm3` aux variables (ce qui est crucial pour Sidi Mohammed Ben Abdellah après 2023) et faire une validation glissante.
- À comparer avec SARIMAX, Prophet et un LSTM multi-horizon.

### Passage aux données réelles
- Volume et taux : bulletin quotidien du ministère de l'Équipement et de l'Eau (data.gov.ma, « Situation journalière des principaux grands barrages » ; plateforme « Maa dialna »).
- Pluie et température : CHIRPS et ERA5, moyennés sur les bassins versants (HydroSHEDS).
- Neige : MODIS Snow Cover.
- Apports et lâchers : Agences de bassins hydrauliques (Oum Er-Rbia, Bouregreg-Chaouia), sur demande.

Conserver les mêmes noms de colonnes pour réutiliser le code.
