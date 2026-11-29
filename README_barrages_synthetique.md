# Dataset synthétique – Barrages alimentant la région Casablanca-Settat (2005-2026)

> ⚠️ **Données SYNTHÉTIQUES**, simulées par un modèle simplifié de bilan hydrique. Les capacités, les bassins versants et les règles de gestion sont des ordres de grandeur approximatifs, pas des chiffres officiels du ministère de l'Équipement et de l'Eau. Ce jeu de données sert à développer la chaîne de traitement ML. Il ne faut pas le présenter comme une donnée réelle.

## Fichiers
| Fichier | Contenu | Lignes |
|---|---|---|
| `barrages_casa_synthetique_journalier.csv` | 1 ligne par barrage et par jour, du 01/01/2005 au 31/10/2026 | 23 922 |
| `offre_demande_casa_synthetique_journalier.csv` | stock total, demande en eau potable (AEP) de Casablanca, autonomie et risque de pénurie (1 ligne par jour) | 7 974 |
| `generate_synthetic_barrages_casa.py` | script de génération (graine fixe, donc reproductible) | – |

## Barrages simulés
| Barrage | Bassin | Capacité simulée | Rôle pour Casablanca |
|---|---|---|---|
| Al Massira | Oum Er-Rbia | ~2 657 Mm³ | eau potable (AEP) + irrigation (Doukkala) |
| Sidi Mohammed Ben Abdellah | Bouregreg | ~975 Mm³ | AEP de l'axe Rabat-Casablanca ; reçoit le transfert Sebou → Bouregreg à partir du 28/08/2023 |
| Oued El Maleh | côtiers (Mohammedia) | ~9 Mm³ | petit barrage local, très réactif |

## Variables (fichier barrages)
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

## Méthode de génération
1. **Météo** : pluie journalière stochastique, saisonnière (maximum de novembre à février), corrélée entre bassins et modulée par un facteur par année hydrologique. Ce facteur suit la chronologie connue des années humides (2009, 2010, 2013, 2018, 2026) et sèches (2016, 2019-2024), mais ses valeurs sont simulées. La température est sinusoïdale, avec un réchauffement d'environ +1 °C en 22 ans.
2. **Hydrologie** : réservoir sol, ruissellement dépendant de la saturation, écoulement de base, neige et fonte printanière (Atlas, pour Al Massira).
3. **Bilan de la retenue** : V(t+1) = V + apports + transfert − évaporation − AEP − irrigation − déversement. L'évaporation est proportionnelle à la surface (∝ V^2/3) et à la température.
4. **Gestion** : la demande AEP croît de 1,2 %/an. L'irrigation est saisonnière (mars-septembre), avec des restrictions par paliers selon le taux de remplissage (40 %, 20 %, 8 %).
5. **Données manquantes** : avant 2012, les bulletins ne sont pas publiés le week-end (volume manquant). Environ 1,5 % de trous aléatoires sur la pluie, la température et les apports.

## Fichier offre / demande
- `stock_total_mm3`, `taux_global_pct` : somme des 3 retenues.
- `demande_aep_casa_mm3_j` : demande simulée, croissante, avec une pointe en été.
- `autonomie_jours` = 60 % du stock / demande journalière.
- `risque_penurie` : très élevé (< 180 j), élevé (< 365 j), modéré (< 730 j), faible.

## Contrôle rapide (exploitabilité ML)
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

## Passage aux données réelles
- Volume et taux : bulletin quotidien du ministère de l'Équipement et de l'Eau (data.gov.ma, « Situation journalière des principaux grands barrages » ; plateforme « Maa dialna »).
- Pluie et température : CHIRPS et ERA5, moyennés sur les bassins versants (HydroSHEDS).
- Neige : MODIS Snow Cover.
- Apports et lâchers : Agences de bassins hydrauliques (Oum Er-Rbia, Bouregreg-Chaouia), sur demande.

Conserver les mêmes noms de colonnes pour réutiliser le code.
