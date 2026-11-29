"""CasaHarvest — « Labo synthétique » : modèles entraînés sur les données SYNTHÉTIQUES de data/synthetique/.

/!\\ Les données sont simulées (voir docs/donnees_synthetiques.md). Les scores mesurent la capacité des modèles à
    retrouver les hypothèses du générateur, pas une performance réelle. Les sorties portent le préfixe s_.

A. Rendement par province et culture (2000-2025) : Ridge, forêt aléatoire, XGBoost.
   Entraînement 2000-2019, test 2020-2025 (validation temporelle : on ne regarde jamais le futur).
B. Barrages alimentant Casablanca (Al Massira, Sidi Mohammed Ben Abdellah, Oued El Maleh), journalier 2005-2026 :
   gradient boosting qui prédit la VARIATION du taux de remplissage à J+7, J+30 et J+90 (les arbres n'extrapolent
   pas un niveau), comparé au modèle naïf « le taux ne change pas ». Validation glissante 2021-2026 (un modèle
   réentraîné chaque 1er janvier) ; intervalle à 80 % par conformal prediction (erreurs des 3 années précédentes).
C. Offre / demande : stock prévu des 3 retenues -> autonomie en eau potable de Casablanca à J+90.
"""
from pathlib import Path

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import RidgeCV
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DATA = Path(__file__).resolve().parent.parent / "data" / "synthetique"
F_REND = DATA / "casa_settat_rendement_synthetique.csv"
F_BARR = DATA / "barrages_casa_synthetique_journalier.csv"
F_OD = DATA / "offre_demande_casa_synthetique_journalier.csv"
HORIZONS = [7, 30, 90]
NIVEAU = 0.80
ANNEE_TEST_REND = 2020
FIN_TRAIN, FIN_CALIB = "2017-12-31", "2020-12-31"


def charger():
    rend = pd.read_csv(F_REND, encoding="utf-8-sig")
    barr = pd.read_csv(F_BARR, encoding="utf-8-sig", parse_dates=["date"])
    od = pd.read_csv(F_OD, encoding="utf-8-sig", parse_dates=["date"])
    return rend, barr, od


# ================================================================ A. RENDEMENT
NUM_REND = ["pluie_oct_dec_mm", "pluie_jan_fev_mm", "pluie_mar_avr_mm", "pluie_total_sept_mai_mm",
            "tmax_moy_mar_avr_c", "jours_sup30c_mar_mai", "jours_gel", "ndvi_max_mars", "humidite_sol_m3m3",
            "part_irriguee", "annee"]
CAT_REND = ["culture", "prefecture_province", "type_sol"]
NOMS = {"pluie_oct_dec_mm": "Pluie oct.-déc.", "pluie_jan_fev_mm": "Pluie janv.-févr.",
        "pluie_mar_avr_mm": "Pluie mars-avr.", "pluie_total_sept_mai_mm": "Pluie de la campagne",
        "tmax_moy_mar_avr_c": "Tmax mars-avr.", "jours_sup30c_mar_mai": "Jours > 30 °C", "jours_gel": "Jours de gel",
        "ndvi_max_mars": "NDVI de mars", "humidite_sol_m3m3": "Humidité du sol", "part_irriguee": "Part irriguée",
        "annee": "Année (tendance)", "culture": "Culture", "prefecture_province": "Province", "type_sol": "Type de sol"}


def _x_rend(df):
    return pd.get_dummies(df[NUM_REND + CAT_REND], columns=CAT_REND, dtype=float)


def rendement_modeles():
    return {
        "Ridge": make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), RidgeCV(alphas=np.logspace(-2, 3, 20))),
        "Forêt aléatoire": make_pipeline(SimpleImputer(strategy="median"),
                                         RandomForestRegressor(n_estimators=400, min_samples_leaf=2, random_state=0, n_jobs=-1)),
        "XGBoost": xgb.XGBRegressor(n_estimators=500, learning_rate=0.04, max_depth=4, subsample=0.8,
                                    colsample_bytree=0.8, random_state=0, n_jobs=4),
    }


def rendement_evaluer(rend):
    """Renvoie (métriques, métriques par culture du meilleur, prévisions test, importance, nom du meilleur)."""
    d = rend.dropna(subset=["rendement_qx_ha"]).reset_index(drop=True)
    X, y = _x_rend(d), d.rendement_qx_ha
    tr, te = d.annee < ANNEE_TEST_REND, d.annee >= ANNEE_TEST_REND
    met, prev, fits = [], {}, {}
    for nom, m in rendement_modeles().items():
        m.fit(X[tr], y[tr])
        p = m.predict(X[te])
        prev[nom], fits[nom] = p, m
        met.append({"modele": nom, "MAE_qx_ha": mean_absolute_error(y[te], p), "R2": r2_score(y[te], p),
                    "n_test": int(te.sum())})
    # référence naïve : moyenne de l'entraînement par province et culture
    ref = d[tr].groupby(["prefecture_province", "culture"]).rendement_qx_ha.mean()
    p0 = d[te].set_index(["prefecture_province", "culture"]).index.map(ref).values
    met.append({"modele": "Moyenne historique (référence)", "MAE_qx_ha": mean_absolute_error(y[te], p0),
                "R2": r2_score(y[te], p0), "n_test": int(te.sum())})
    met = pd.DataFrame(met)
    best = met.iloc[:3].sort_values("MAE_qx_ha").modele.iloc[0]

    t = d.loc[te, ["annee", "prefecture_province", "culture", "superficie_ha", "rendement_qx_ha"]].copy()
    t["prevu_qx_ha"] = prev[best]
    par_culture = (t.groupby("culture").apply(lambda g: pd.Series({
        "MAE_qx_ha": mean_absolute_error(g.rendement_qx_ha, g.prevu_qx_ha),
        "R2": r2_score(g.rendement_qx_ha, g.prevu_qx_ha),
        "rendement_moyen_qx_ha": g.rendement_qx_ha.mean()}), include_groups=False).reset_index())
    par_culture.insert(0, "modele", best)

    # importance des variables (gain XGBoost), regroupée par variable d'origine
    imp = pd.Series(fits["XGBoost"].feature_importances_, index=X.columns)
    groupe = [next((c for c in CAT_REND if col.startswith(c + "_")), col) for col in X.columns]
    imp = imp.groupby(groupe).sum().sort_values(ascending=False)
    imp = pd.DataFrame({"variable": imp.index, "libelle": [NOMS.get(v, v) for v in imp.index],
                        "importance": (imp / imp.sum()).values})
    return met, par_culture, t.rename(columns={"prefecture_province": "province"}), imp, best


# ================================================================ B. BARRAGES
VARS_BARR = ["taux", "dtaux_7", "dtaux_30", "pluie_7", "pluie_30", "pluie_90", "apport_30", "apport_90",
             "transfert_30", "humidite_sol_mm", "stock_neige_mm", "temp_moy_c", "lacher_irr_30", "mois_sin", "mois_cos"]


def _variables(g):
    """Variables explicatives d'un barrage, à la date t (rien qui vienne d'après t)."""
    g = g.sort_values("date").set_index("date")
    f = pd.DataFrame(index=g.index)
    taux = g.taux_remplissage_pct
    tf = taux.ffill()
    f["taux"] = taux
    f["dtaux_7"] = tf - tf.shift(7)
    f["dtaux_30"] = tf - tf.shift(30)
    pl, ap = g.pluie_bv_mm.fillna(0), g.apport_mm3.fillna(0)
    for k in (7, 30, 90):
        f[f"pluie_{k}"] = pl.rolling(k, min_periods=1).sum()
    f["apport_30"], f["apport_90"] = ap.rolling(30, min_periods=1).sum(), ap.rolling(90, min_periods=1).sum()
    f["transfert_30"] = g.transfert_entrant_mm3.rolling(30, min_periods=1).sum()
    f["lacher_irr_30"] = g.lacher_irrigation_mm3.rolling(30, min_periods=1).sum()
    f["humidite_sol_mm"] = g.humidite_sol_mm
    f["stock_neige_mm"] = g.stock_neige_mm.fillna(0)
    f["temp_moy_c"] = g.temp_moy_c
    m = 2 * np.pi * (g.index.dayofyear / 365.25)
    f["mois_sin"], f["mois_cos"] = np.sin(m), np.cos(m)
    # Transfert interbassins (Sebou -> Bouregreg depuis août 2023) : absent de la période d'entraînement, donc
    # impossible à apprendre par des arbres. On le traite comme une consigne connue : on suppose que le débit des
    # 30 derniers jours continue (persistance, rien qui vienne d'après t) et on retire sa part de la cible.
    cap = float(g.capacite_mm3.iloc[0])
    debit_tr = f["transfert_30"] / 30
    tr_reel = g.transfert_entrant_mm3.fillna(0)[::-1].rolling(10**6, min_periods=1).sum()[::-1]  # cumul futur
    for h in HORIZONS:
        f[f"apport_transfert_{h}"] = 100 * debit_tr * h / cap      # points de % attendus du transfert
        brut = taux.shift(-h) - taux                                # variation du taux à J+h
        f[f"cible_{h}"] = brut
        f[f"cible_hors_tr_{h}"] = brut - 100 * (tr_reel - tr_reel.shift(-h)) / cap
    return f


def _hgb():
    return HistGradientBoostingRegressor(max_iter=400, learning_rate=0.05, max_leaf_nodes=31,
                                         l2_regularization=1.0, random_state=0)


def _q_conforme(res, niveau=NIVEAU):
    n = len(res)
    return float(np.quantile(np.abs(res), min(1.0, np.ceil((n + 1) * niveau) / n)))


def barrages_evaluer(barr):
    """Évaluation 2021-2026 + prévision depuis la dernière date. Renvoie (métriques, test J+30, prévision, info)."""
    met, tests, prevs = [], [], []
    info = {"barrages": {}}
    for nom, g in barr.groupby("barrage"):
        f = _variables(g)
        cap = float(g.capacite_mm3.iloc[0])
        info["barrages"][nom] = {"capacite_mm3": cap, "bassin": g.bassin.iloc[0]}
        derniere = f.index.max()
        x_now = f.loc[[derniere], VARS_BARR]
        for h in HORIZONS:
            c, ch, ct = f"cible_{h}", f"cible_hors_tr_{h}", f"apport_transfert_{h}"
            d = f.dropna(subset=["taux", c, ch])
            # le taux reste entre 0 et 100 % : la variation prévue est bornée (retenue vide ou pleine -> déversement)
            predire = lambda mod, dd: np.clip(mod.predict(dd[VARS_BARR]) + dd[ct].values, -dd.taux.values,  # noqa: E731
                                              100 - dd.taux.values)
            # validation glissante : chaque année de test est prévue par un modèle réentraîné sur tout ce qui était
            # connu au 1er janvier (cibles comprises). L'intervalle (conformal) utilise les erreurs hors échantillon
            # des 3 années précédentes : il s'adapte quand le régime change (transfert Sebou -> Bouregreg en 2023).
            tr, ca = d.index <= FIN_TRAIN, (d.index > FIN_TRAIN) & (d.index <= FIN_CALIB)
            # le modèle apprend la variation hors transfert ; on ajoute ensuite le transfert supposé (persistance)
            m = _hgb().fit(d.loc[tr, VARS_BARR], d.loc[tr, ch])
            res = pd.Series(d.loc[ca, c].values - predire(m, d[ca]), index=d.index[ca])
            p_all, q_all = [], []
            for an in range(int(FIN_CALIB[:4]) + 1, d.index.max().year + 1):
                debut = pd.Timestamp(f"{an}-01-01")
                connu = d.index + pd.Timedelta(days=h) < debut
                ty = d.index.year == an
                if not ty.any():
                    continue
                m = _hgb().fit(d.loc[connu, VARS_BARR], d.loc[connu, ch])
                q_an = _q_conforme(res[res.index >= debut - pd.DateOffset(years=3)].values)
                py = predire(m, d[ty])
                p_all.append(py)
                q_all.append(np.full(ty.sum(), q_an))
                res = pd.concat([res, pd.Series(d.loc[ty, c].values - py, index=d.index[ty])])
            te = d.index > FIN_CALIB
            p, qv = np.concatenate(p_all), np.concatenate(q_all)
            y = d.loc[te, c].values
            q = float(np.median(qv))
            met.append({"barrage": nom, "horizon_j": h, "MAE_pts": mean_absolute_error(y, p),
                        "MAE_naif_pts": float(np.mean(np.abs(y))),
                        "gain_vs_naif_pct": 100 * (1 - mean_absolute_error(y, p) / np.mean(np.abs(y))),
                        "couverture_80_pct": 100 * float(np.mean(np.abs(y - p) <= qv)),
                        "demi_largeur_80_pts": q, "n_test": int(te.sum())})
            if h == 30:
                t = d.loc[te, ["taux"]].copy()
                t["reel_pct"] = t.taux + y
                t["prevu_pct"] = (t.taux + p).clip(0, 100)
                t["bas_pct"], t["haut_pct"] = (t.taux + p - qv).clip(0, 100), (t.taux + p + qv).clip(0, 100)
                t = t.iloc[::7].reset_index()
                t["date_cible"] = (t.date + pd.Timedelta(days=h)).dt.strftime("%Y-%m-%d")
                t.insert(0, "barrage", nom)
                tests.append(t.drop(columns=["taux", "date"]))
            # prévision opérationnelle : modèle réentraîné sur toute l'histoire ; intervalle calibré sur les
            # erreurs hors échantillon des 3 dernières années
            q_op = _q_conforme(res[res.index >= d.index.max() - pd.DateOffset(years=3)].values)
            m_all = _hgb().fit(d[VARS_BARR], d[ch])
            t0 = float(x_now.taux.iloc[0])
            dp = float(np.clip(m_all.predict(x_now)[0] + f.loc[derniere, ct], -t0, 100 - t0))
            prevs.append({"barrage": nom, "date_depart": derniere.strftime("%Y-%m-%d"), "horizon_j": h,
                          "date_cible": (derniere + pd.Timedelta(days=h)).strftime("%Y-%m-%d"), "taux_actuel_pct": t0,
                          "taux_prevu_pct": np.clip(t0 + dp, 0, 100), "bas_80_pct": np.clip(t0 + dp - q_op, 0, 100),
                          "haut_80_pct": np.clip(t0 + dp + q_op, 0, 100), "capacite_mm3": cap})
    info["periodes"] = {"entrainement": "2005 -> 1er janvier de chaque année de test (glissant)",
                        "calibration": "erreurs hors échantillon des 3 années précédentes", "test": "2021-2026"}
    info["niveau_intervalle"] = NIVEAU
    return pd.DataFrame(met), pd.concat(tests, ignore_index=True), pd.DataFrame(prevs), info


# ================================================================ C. OFFRE / DEMANDE
def classe_risque(j):
    return "très élevé" if j < 180 else "élevé" if j < 365 else "modéré" if j < 730 else "faible"


def autonomie_prevue(prev, od):
    """Stock prévu des 3 retenues -> autonomie (jours) = 60 % du stock / demande AEP journalière."""
    od = od.sort_values("date")
    demande = float(od.demande_aep_casa_mm3_j.tail(30).mean())
    croissance = 1.012  # +1,2 %/an (hypothèse du générateur)
    lignes = [{"horizon_j": 0, "date": od.date.iloc[-1].strftime("%Y-%m-%d"), "stock_mm3": float(od.stock_total_mm3.iloc[-1]),
               "stock_bas_mm3": float(od.stock_total_mm3.iloc[-1]), "stock_haut_mm3": float(od.stock_total_mm3.iloc[-1]),
               "demande_mm3_j": float(od.demande_aep_casa_mm3_j.iloc[-1])}]
    for h, g in prev.groupby("horizon_j"):
        s = lambda col: float((g[col] / 100 * g.capacite_mm3).sum())  # noqa: E731
        lignes.append({"horizon_j": int(h), "date": g.date_cible.iloc[0], "stock_mm3": s("taux_prevu_pct"),
                       "stock_bas_mm3": s("bas_80_pct"), "stock_haut_mm3": s("haut_80_pct"),
                       "demande_mm3_j": demande * croissance ** (h / 365)})
    a = pd.DataFrame(lignes)
    cap = float(od.capacite_totale_mm3.iloc[-1])
    a["taux_global_pct"] = 100 * a.stock_mm3 / cap
    for k, col in (("", "stock_mm3"), ("_bas", "stock_bas_mm3"), ("_haut", "stock_haut_mm3")):
        a[f"autonomie_jours{k}"] = 0.6 * a[col] / a.demande_mm3_j
    a["risque_penurie"] = a.autonomie_jours.map(classe_risque)
    return a
