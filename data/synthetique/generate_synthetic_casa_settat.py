r"""
Génération d'un dataset SYNTHÉTIQUE de rendement agricole
Région Casablanca-Settat (9 préfectures/provinces), campagnes 2000-2025.

/!\ Données ESTIMÉES / SIMULÉES — ne pas présenter comme données officielles.
Les paramètres sont des ordres de grandeur plausibles, pas des chiffres HCP/DRA.

Usage : python data/synthetique/generate_synthetic_casa_settat.py
Sortie : data/synthetique/casa_settat_rendement_synthetique.csv
"""
from pathlib import Path

import numpy as np
import pandas as pd

ICI = Path(__file__).resolve().parent  # les CSV sont écrits à côté du script (data/synthetique/)

SEED = 42
rng = np.random.default_rng(SEED)
YEARS = list(range(2000, 2026))  # année de récolte (campagne N-1/N)

# ---------------------------------------------------------------------------
# 1. Paramètres par préfecture/province (ordres de grandeur, estimés)
#    pluie_moy : cumul moyen sept-mai (mm)
#    sup_* : superficie moyenne (ha) ; part_irr : part irriguée
# ---------------------------------------------------------------------------
PROVINCES = {
    #  nom            type         pluie  bt      bd      orge    olive  part_irr sol                 tmax_base
    "Casablanca":   ("préfecture", 400,   300,    100,    200,    50,    0.10, "hamri (sol rouge)",  21.0),
    "Mohammedia":   ("préfecture", 420,   2500,   800,    1500,   300,   0.05, "sablo-limoneux",     21.0),
    "Settat":       ("province",   330,   130000, 80000,  70000,  15000, 0.03, "tirs (vertisol)",    24.0),
    "Berrechid":    ("province",   300,   45000,  30000,  30000,  4000,  0.05, "tirs (vertisol)",    23.5),
    "El Jadida":    ("province",   360,   60000,  35000,  50000,  8000,  0.15, "tirs/hamri",         22.0),
    "Sidi Bennour": ("province",   320,   55000,  40000,  60000,  6000,  0.25, "tirs/hamri",         23.0),
    "Benslimane":   ("province",   450,   25000,  15000,  15000,  5000,  0.03, "sablo-limoneux",     22.5),
    "Nouaceur":     ("province",   350,   7000,   4000,   5000,   800,   0.06, "hamri (sol rouge)",  22.0),
    "Médiouna":     ("province",   370,   5000,   3000,   3000,   600,   0.06, "hamri (sol rouge)",  22.0),
}

# ---------------------------------------------------------------------------
# 2. Facteur climatique annuel commun à la région
#    Inspiré de la chronologie connue des bonnes / mauvaises années au Maroc,
#    mais les valeurs sont SIMULÉES (pas des mesures).
# ---------------------------------------------------------------------------
YEAR_RAIN_FACTOR = {
    2000: 0.70, 2001: 0.85, 2002: 0.90, 2003: 1.15, 2004: 1.05, 2005: 0.65,
    2006: 1.20, 2007: 0.60, 2008: 0.90, 2009: 1.45, 2010: 1.30, 2011: 1.10,
    2012: 0.70, 2013: 1.35, 2014: 0.85, 2015: 1.40, 2016: 0.50, 2017: 0.95,
    2018: 1.25, 2019: 0.75, 2020: 0.65, 2021: 1.15, 2022: 0.45, 2023: 0.60,
    2024: 0.55, 2025: 0.80,
}
# anomalie de chaleur printanière (°C), plus forte les années récentes / sèches
def heat_anomaly(year, rain_f):
    trend = 0.04 * (year - 2000)                # réchauffement ~ +1°C sur 25 ans
    dry = 1.2 * (1.0 - rain_f)                  # années sèches = plus chaudes
    return trend + dry + rng.normal(0, 0.5)

CROPS = {
    # culture       Ymax bour (qx/ha)  Y irrigué  k (mm)  sensibilité chaleur
    "blé tendre": (42.0, 55.0, 260.0, 0.050),
    "blé dur":    (38.0, 50.0, 260.0, 0.055),
    "orge":       (33.0, 42.0, 220.0, 0.035),   # orge plus tolérante
}

rows = []
for prov, (ptype, pluie_moy, s_bt, s_bd, s_orge, s_ol, part_irr, sol, tmax_base) in PROVINCES.items():
    sup_moy = {"blé tendre": s_bt, "blé dur": s_bd, "orge": s_orge}
    olive_prev_rain = pluie_moy
    olive_phase = rng.integers(0, 2)  # phase de l'alternance de l'olivier
    for year in YEARS:
        f = YEAR_RAIN_FACTOR[year] * rng.lognormal(0, 0.12)   # variabilité locale
        rain_total = pluie_moy * f
        # répartition saisonnière (avec bruit)
        w = rng.dirichlet([3.0, 3.5, 2.5, 1.0])  # oct-déc, jan-fév, mar-avr, sept+mai
        r_od, r_jf, r_ma, r_autre = (rain_total * w).round(1)
        dT = heat_anomaly(year, YEAR_RAIN_FACTOR[year])
        tmax_ma = round(tmax_base + dT, 1)
        jours_chaleur = int(max(0, rng.poisson(max(0.5, 3 + 4 * dT))))   # jours > 30°C mars-mai
        jours_gel = int(rng.poisson(1.5 if prov in ("Settat", "Berrechid") else 0.5))
        humidite_sol = round(np.clip(0.08 + 0.0006 * (r_jf + r_ma) + rng.normal(0, 0.02), 0.05, 0.45), 3)

        # pluie "efficace" : l'hiver et le printemps comptent plus
        rain_eff = 0.8 * r_od + 1.1 * r_jf + 1.3 * r_ma + 0.3 * r_autre
        trend = 1 + 0.006 * (year - 2000)           # progrès technique (~0,6 %/an)

        ndvi_base = None
        for crop, (ymax, yirr, k, heat_s) in CROPS.items():
            water = 1 - np.exp(-max(0.0, rain_eff - 110) / k)   # seuil ~110 mm efficaces
            heat_pen = np.clip(1 - heat_s * max(0, tmax_ma - tmax_base) - 0.01 * jours_chaleur, 0.4, 1.0)
            frost_pen = 1 - 0.01 * jours_gel
            y_bour = ymax * water * heat_pen * frost_pen * trend
            y_irr = yirr * trend * rng.normal(1, 0.05)
            pi = np.clip(part_irr * rng.normal(1, 0.1), 0, 0.6)
            rendement = (1 - pi) * y_bour + pi * y_irr
            rendement *= rng.lognormal(0, 0.10)      # bruit (pratiques, ravageurs...)
            rendement = round(max(rendement, 1.0), 2)

            # superficie semée réagit à la pluie d'automne
            sup = sup_moy[crop] * np.clip(0.75 + 0.25 * (r_od / (pluie_moy * 0.35)), 0.6, 1.2) * rng.normal(1, 0.04)
            sup = round(sup)
            production = round(rendement * sup)       # quintaux

            ndvi = round(np.clip(0.18 + 0.50 * (y_bour / ymax) + rng.normal(0, 0.03), 0.1, 0.85), 3)
            rows.append(dict(
                prefecture_province=prov, type_unite=ptype, annee=year, culture=crop,
                pluie_oct_dec_mm=r_od, pluie_jan_fev_mm=r_jf, pluie_mar_avr_mm=r_ma,
                pluie_total_sept_mai_mm=round(rain_total, 1),
                tmax_moy_mar_avr_c=tmax_ma, jours_sup30c_mar_mai=jours_chaleur, jours_gel=jours_gel,
                ndvi_max_mars=ndvi, humidite_sol_m3m3=humidite_sol,
                type_sol=sol, part_irriguee=round(pi, 3),
                superficie_ha=sup, rendement_qx_ha=rendement, production_qx=production,
            ))

        # --- Olivier (t/ha) : alternance + pluie de l'année précédente
        alt = 1.25 if (year + olive_phase) % 2 == 0 else 0.75
        y_ol = 1.1 * alt * (0.5 + 0.5 * min(1.3, olive_prev_rain / pluie_moy)) \
               * (0.7 + 0.3 * min(1.3, (r_ma + r_jf) / (pluie_moy * 0.6))) \
               * np.clip(1 - 0.03 * max(0, tmax_ma - tmax_base), 0.6, 1)
        y_ol = round(max(0.15, y_ol * rng.lognormal(0, 0.12)), 3)
        sup_ol = round(s_ol * (1 + 0.015 * (year - 2000)) * rng.normal(1, 0.02))  # extension (Plan Maroc Vert)
        rows.append(dict(
            prefecture_province=prov, type_unite=ptype, annee=year, culture="olivier",
            pluie_oct_dec_mm=r_od, pluie_jan_fev_mm=r_jf, pluie_mar_avr_mm=r_ma,
            pluie_total_sept_mai_mm=round(rain_total, 1),
            tmax_moy_mar_avr_c=tmax_ma, jours_sup30c_mar_mai=jours_chaleur, jours_gel=jours_gel,
            ndvi_max_mars=round(np.clip(0.30 + 0.15 * f + rng.normal(0, 0.03), 0.1, 0.8), 3),
            humidite_sol_m3m3=humidite_sol, type_sol=sol, part_irriguee=round(part_irr, 3),
            superficie_ha=sup_ol, rendement_qx_ha=round(y_ol * 10, 2),  # t/ha -> qx/ha
            production_qx=round(y_ol * 10 * sup_ol),
        ))
        olive_prev_rain = rain_total

df = pd.DataFrame(rows)

# ---------------------------------------------------------------------------
# 3. Variable "zone à risque" : écart à la moyenne des 10 années précédentes
# ---------------------------------------------------------------------------
df = df.sort_values(["prefecture_province", "culture", "annee"]).reset_index(drop=True)
ref = (df.groupby(["prefecture_province", "culture"])["rendement_qx_ha"]
         .transform(lambda s: s.shift(1).rolling(10, min_periods=5).mean()))
df["ecart_moy10ans_pct"] = ((df["rendement_qx_ha"] - ref) / ref * 100).round(1)
df["niveau_risque"] = pd.cut(df["ecart_moy10ans_pct"], [-np.inf, -30, -10, np.inf],
                             labels=["élevé", "moyen", "faible"]).astype("object")

# ---------------------------------------------------------------------------
# 4. Valeurs manquantes réalistes (~3 %) sur quelques variables
# ---------------------------------------------------------------------------
for col in ["ndvi_max_mars", "humidite_sol_m3m3", "jours_gel", "rendement_qx_ha"]:
    mask = rng.random(len(df)) < 0.03
    df.loc[mask, col] = np.nan
df.loc[df["rendement_qx_ha"].isna(), ["production_qx"]] = np.nan

df["type_donnee"] = "synthétique"
df.to_csv(ICI / "casa_settat_rendement_synthetique.csv", index=False, encoding="utf-8-sig")
print(df.shape)
print(df.head())
