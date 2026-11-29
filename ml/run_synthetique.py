"""CasaHarvest — « Labo synthétique » : entraîne les modèles sur data/synthetique/ et écrit ml/resultats/s_*.

/!\\ Données SIMULÉES : les scores ne mesurent pas une performance réelle (voir docs/donnees_synthetiques.md).

Usage : python ml/run_synthetique.py      (~1 minute)
"""
import json
import sys
from pathlib import Path

import pandas as pd

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parent))
import synthetique as S  # noqa: E402

OUT = Path(__file__).resolve().parent / "resultats"
OUT.mkdir(exist_ok=True)
pd.set_option("display.width", 180)
rend, barr, od = S.charger()

print("A. Rendement synthétique (train 2000-2019, test 2020-2025)")
met, par_culture, test, imp, best = S.rendement_evaluer(rend)
met.to_csv(OUT / "s_rendement_metriques.csv", index=False)
par_culture.to_csv(OUT / "s_rendement_metriques_culture.csv", index=False)
test.to_csv(OUT / "s_rendement_test.csv", index=False)
imp.to_csv(OUT / "s_rendement_importance.csv", index=False)
print(met.round(3).to_string(index=False))
print("  meilleur :", best)

print("B. Barrages synthétiques (validation glissante 2021-2026, intervalle conformal)")
mb, tb, pb, info = S.barrages_evaluer(barr)
mb.to_csv(OUT / "s_barrages_metriques.csv", index=False)
tb.to_csv(OUT / "s_barrages_test_j30.csv", index=False)
pb.to_csv(OUT / "s_barrages_prevision.csv", index=False)
print(mb.round(2).to_string(index=False))

print("C. Autonomie en eau potable de Casablanca")
au = S.autonomie_prevue(pb, od)
au.to_csv(OUT / "s_autonomie_prevision.csv", index=False)
print(au[["horizon_j", "date", "taux_global_pct", "autonomie_jours", "risque_penurie"]].round(1).to_string(index=False))

info["rendement_meilleur_modele"] = best
info["avertissement"] = "Données synthétiques (simulées) : résultats non réels."
(OUT / "s_info.json").write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
print("écrit : ml/resultats/s_*")
