# Dataset synthétique – Rendement agricole, Région Casablanca-Settat (2000-2025)

> ⚠️ **Données SYNTHÉTIQUES (simulées).** Ce jeu de données ne provient ni du HCP, ni de la DRA, ni du ministère de l'Agriculture. Il sert à développer et tester la chaîne de traitement ML en attendant les données réelles. Il ne doit pas être présenté comme officiel, et ses résultats ne constituent pas des prévisions réelles.

## Contenu
- **Fichier** : `casa_settat_rendement_synthetique.csv` (UTF-8). 936 lignes = 9 unités × 26 années × 4 cultures.
- **Unités** : préfectures de Casablanca et de Mohammedia ; provinces de Settat, Berrechid, El Jadida, Sidi Bennour, Benslimane, Nouaceur et Médiouna.
- **Cultures** : blé tendre, blé dur, orge, olivier.
- **Script de génération** : `generate_synthetic_casa_settat.py` (graine aléatoire fixe, donc reproductible).

## Variables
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

## Méthode de génération
1. **Paramètres par unité** (ordres de grandeur estimés) : pluie moyenne, superficies, part irriguée, sol dominant. Sidi Bennour et El Jadida ont une part irriguée plus élevée (périmètre des Doukkala). Casablanca et Mohammedia ont une agriculture marginale.
2. **Climat annuel** : un facteur régional par année reproduit la chronologie connue des bonnes années (2009, 2013, 2015…) et des sécheresses (2016, 2022-2024…). Ce facteur reste simulé. On y ajoute une variabilité locale et une tendance au réchauffement d'environ +1 °C en 25 ans.
3. **Rendement des céréales en bour** : réponse saturante à la pluie efficace, avec un seuil de 110 mm et un poids plus fort pour l'hiver et le printemps. Pénalités pour la chaleur et le gel, tendance technique de +0,6 %/an, mélange avec le rendement irrigué selon la part irriguée, bruit log-normal de 10 %.
4. **Olivier** : alternance (une bonne année sur deux), effet de la pluie de l'année précédente et du printemps, extension des superficies de 1,5 %/an.
5. **NDVI** : calculé à partir de l'état hydrique de la culture, avec du bruit.
6. **Valeurs manquantes** : environ 3 % sur le NDVI, l'humidité du sol, les jours de gel et le rendement, pour s'entraîner à l'imputation.

## Limites
- Le modèle ML apprendra les **hypothèses du générateur**, pas la réalité agronomique.
- Les années 2000-2004 n'ont pas de niveau de risque, faute d'historique de 5 ans.
- Contrôle rapide : un Random Forest entraîné sur 2000-2019 et testé sur 2020-2025 obtient MAE ≈ 2,5 qx/ha et R² ≈ 0,79. Ce score sert seulement à vérifier que les données sont exploitables. Il ne mesure pas une performance réelle.

## Passage aux données réelles (étape suivante)
Remplacer progressivement chaque colonne par sa source réelle : CHIRPS/ERA5 pour la pluie et la température, MODIS pour le NDVI, SMAP pour l'humidité du sol, SoilGrids pour le sol, et les statistiques DRA/HCP pour les superficies et les rendements. Il faut garder la même structure de colonnes pour réutiliser le code sans modification.
