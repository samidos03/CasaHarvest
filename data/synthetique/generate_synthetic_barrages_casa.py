r"""
Dataset SYNTHÉTIQUE journalier — Barrages alimentant la région Casablanca-Settat
Période : 2005-01-01 -> 2026-10-31

/!\ Données SIMULÉES par un modèle de bilan hydrique simplifié.
    Capacités et paramètres = ordres de grandeur approximatifs, pas des chiffres officiels.

Sorties :
  barrages_casa_synthetique_journalier.csv   (1 ligne = 1 barrage x 1 jour)
  offre_demande_casa_synthetique_journalier.csv (agrégat régional : offre vs demande AEP)
"""
from pathlib import Path

import numpy as np
import pandas as pd

ICI = Path(__file__).resolve().parent  # les CSV sont écrits à côté du script (data/synthetique/)

rng = np.random.default_rng(2026)
dates = pd.date_range("2005-01-01", "2026-10-31", freq="D")
N = len(dates)

# Facteur pluviométrique par année hydrologique (sept N-1 -> août N), simulé
# d'après la chronologie connue des années humides / sèches au Maroc.
HYDRO_FACTOR = {
    2005: 0.65, 2006: 1.20, 2007: 0.60, 2008: 0.90, 2009: 1.50, 2010: 1.40,
    2011: 1.10, 2012: 0.70, 2013: 1.30, 2014: 0.85, 2015: 1.25, 2016: 0.50,
    2017: 0.90, 2018: 1.20, 2019: 0.70, 2020: 0.60, 2021: 0.85, 2022: 0.40,
    2023: 0.55, 2024: 0.50, 2025: 0.75, 2026: 1.55, 2027: 1.00,
}

DAMS = {
    # nom: bassin, capacité (Mm3), bassin versant (km2), pluie moy annuelle bassin (mm),
    #      coeff ruissellement, neige?, AEP (Mm3/an, 2005), irrigation (Mm3/an), volume initial (%)
    "Al Massira": dict(bassin="Oum Er-Rbia", cap=2657.0, bv=28500, pluie=430, c=0.062,
                       neige=True, aep=110.0, irr=700.0, v0=0.55, tmoy=19.0),
    "Sidi Mohammed Ben Abdellah": dict(bassin="Bouregreg", cap=975.0, bv=9800, pluie=480, c=0.085,
                       neige=False, aep=230.0, irr=0.0, v0=0.60, tmoy=18.0),
    "Oued El Maleh": dict(bassin="Côtiers Casablanca (El Maleh)", cap=9.0, bv=480, pluie=400, c=0.05,
                       neige=False, aep=0.0, irr=4.0, v0=0.50, tmoy=18.5),
}

# ---------------------------------------------------------------------------
# Météo commune (corrélée entre bassins) puis déclinaison par bassin
# ---------------------------------------------------------------------------
doy = dates.dayofyear.values
hydro_year = np.where(dates.month >= 9, dates.year + 1, dates.year)
yf = np.array([HYDRO_FACTOR[y] for y in hydro_year])
# saisonnalité de la pluie : max nov-fév, ~0 juin-août
season = np.clip(np.cos(2 * np.pi * (doy - 15) / 365.25), -0.2, 1) + 0.2
season = season / season.mean()
common_wet = rng.random(N)            # tirage commun -> épisodes pluvieux synchrones
common_amp = rng.gamma(0.8, 1.0, N)

def simulate_weather(pluie_annuelle, tmoy):
    p_wet = np.clip(0.22 * season * yf ** 0.6, 0, 0.75)
    local = rng.random(N)
    wet = (0.7 * common_wet + 0.3 * local) < p_wet
    amount = (0.7 * common_amp + 0.3 * rng.gamma(0.8, 1.0, N))
    rain = np.where(wet, amount, 0.0)
    # mise à l'échelle sur la pluie annuelle cible x facteur année
    scale = pluie_annuelle / (rain.sum() / (N / 365.25)) if rain.sum() > 0 else 0
    rain = rain * scale * (yf / yf.mean())
    warming = 0.045 * (dates.year.values - 2005)          # ~ +1°C sur 22 ans
    temp = (tmoy + 7.5 * np.sin(2 * np.pi * (doy - 110) / 365.25) + warming
            + rng.normal(0, 1.6, N) - 0.6 * (rain > 5))
    return rain.round(1), temp.round(1)

records = []
agg = {}
for name, p in DAMS.items():
    rain, temp = simulate_weather(p["pluie"], p["tmoy"])
    cap = p["cap"]
    V = p["v0"] * cap
    soil = 50.0          # réservoir sol (mm)
    base = 0.2           # réservoir souterrain (mm)
    snow = 0.0
    for i, d in enumerate(dates):
        P, T = rain[i], temp[i]
        # --- neige (Moyen Atlas / Haut Atlas pour Al Massira)
        melt = 0.0
        if p["neige"]:
            if d.month in (12, 1, 2) and T < 13:
                snow += 0.25 * P; P = 0.75 * P
            if d.month in (3, 4, 5) and snow > 0:
                melt = min(snow, 0.04 * snow + 0.3); snow -= melt
        # --- sol & ruissellement
        etp = max(0.0, 0.22 * (T + 2))                     # mm/j
        soil = max(0.0, soil + P + melt - etp)
        sat = min(1.0, soil / 150.0)
        quick = (P + melt) * p["c"] * (0.4 + 1.0 * sat)
        if soil > 150: quick += 0.08 * (soil - 150); soil = 150
        recharge = 0.02 * (P + melt) * sat
        base = base + recharge
        baseflow = 0.012 * base; base -= baseflow
        apport = (quick + baseflow) * p["bv"] / 1000.0     # Mm3/j
        apport *= rng.lognormal(0, 0.15)

        # --- transfert Sebou -> Bouregreg (autoroute de l'eau), à partir de fin août 2023
        transfert = 0.0
        if name == "Sidi Mohammed Ben Abdellah" and d >= pd.Timestamp("2023-08-28"):
            transfert = max(0.0, rng.normal(1.0, 0.15))    # ~1 Mm3/j

        # --- évaporation (surface ~ V^(2/3))
        surface_km2 = 1.0 + 0.9 * (max(V, 0.0) ** (2 / 3)) * (cap / 2657) ** 0.1
        evap_mm = max(0.0, 0.32 * (T - 2))
        evap = evap_mm * surface_km2 / 1000.0

        # --- lâchers : AEP (croissance démographique) + irrigation (règle de restriction)
        taux = V / cap
        aep = p["aep"] * (1 + 0.012 * (d.year - 2005)) / 365.0
        if taux < 0.05: aep *= 0.6
        irr_season = 1.0 if d.month in (3, 4, 5, 6, 7, 8, 9) else 0.15
        restriction = 1.0 if taux > 0.40 else (0.6 if taux > 0.20 else (0.2 if taux > 0.08 else 0.0))
        irr = p["irr"] / 210.0 * irr_season * restriction * rng.normal(1, 0.1)
        irr = max(irr, 0.0)

        V_new = V + apport + transfert - evap - aep - irr
        deverse = 0.0
        if V_new > cap:
            deverse = V_new - cap; V_new = cap
        if V_new < 0.005 * cap:                    # culot mort
            deficit = 0.005 * cap - V_new
            irr = max(0.0, irr - deficit); V_new = 0.005 * cap
        V = V_new

        records.append(dict(
            date=d.date(), barrage=name, bassin=p["bassin"], capacite_mm3=cap,
            pluie_bv_mm=P if not p["neige"] else round(rain[i], 1), temp_moy_c=T,
            stock_neige_mm=round(snow, 1) if p["neige"] else np.nan,
            humidite_sol_mm=round(soil, 1),
            apport_mm3=round(apport, 3), transfert_entrant_mm3=round(transfert, 3),
            evaporation_mm3=round(evap, 3), lacher_aep_mm3=round(aep, 3),
            lacher_irrigation_mm3=round(irr, 3), deversement_mm3=round(deverse, 3),
            volume_mm3=round(V, 2), taux_remplissage_pct=round(100 * V / cap, 2),
        ))

df = pd.DataFrame(records)
df["date"] = pd.to_datetime(df["date"])

# Niveau d'alerte
df["niveau_alerte"] = pd.cut(df["taux_remplissage_pct"], [-1, 10, 25, 50, 101],
                             labels=["critique", "alerte", "vigilance", "normal"]).astype(str)

# Valeurs manquantes réalistes :
# - avant 2012 : bulletins non publiés le week-end (volume / taux manquants)
# - ~1,5 % de jours manquants aléatoires sur météo et apports
we = (df["date"].dt.year < 2012) & (df["date"].dt.dayofweek >= 5)
df.loc[we, ["volume_mm3", "taux_remplissage_pct", "niveau_alerte"]] = [np.nan, np.nan, None]
for col in ["pluie_bv_mm", "temp_moy_c", "apport_mm3"]:
    m = rng.random(len(df)) < 0.015
    df.loc[m, col] = np.nan
df["type_donnee"] = "synthétique"
df.to_csv(ICI / "barrages_casa_synthetique_journalier.csv", index=False, encoding="utf-8-sig")

# ---------------------------------------------------------------------------
# Agrégat offre / demande AEP du Grand Casablanca (simulé)
# ---------------------------------------------------------------------------
full = pd.DataFrame(records); full["date"] = pd.to_datetime(full["date"])
piv = full.pivot(index="date", columns="barrage", values="volume_mm3")
od = pd.DataFrame(index=piv.index)
od["stock_total_mm3"] = piv.sum(axis=1).round(2)
od["capacite_totale_mm3"] = sum(p["cap"] for p in DAMS.values())
od["taux_global_pct"] = (100 * od["stock_total_mm3"] / od["capacite_totale_mm3"]).round(2)
yrs = od.index.year.values
summer = np.isin(od.index.month, [6, 7, 8, 9])
od["demande_aep_casa_mm3_j"] = (0.80 * (1 + 0.015 * (yrs - 2005)) * np.where(summer, 1.15, 0.95)
                               * rng.normal(1, 0.03, len(od))).round(3)
# autonomie (jours) = stock mobilisable / demande
od["autonomie_jours"] = ((0.6 * od["stock_total_mm3"]) / od["demande_aep_casa_mm3_j"]).round(0)
od["risque_penurie"] = pd.cut(od["autonomie_jours"], [-1, 180, 365, 730, 1e9],
                              labels=["très élevé", "élevé", "modéré", "faible"]).astype(str)
od["type_donnee"] = "synthétique"
od.reset_index().to_csv(ICI / "offre_demande_casa_synthetique_journalier.csv", index=False, encoding="utf-8-sig")

print(df.shape, od.shape)
