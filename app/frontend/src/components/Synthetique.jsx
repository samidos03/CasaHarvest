/* « Labo synthétique » de l'espace étudiant : modèles entraînés sur les données SIMULÉES de data/synthetique/.
   Toujours affiché avec un avertissement : ces résultats ne sont pas des prévisions réelles. */
import { useState } from "react";
import { Col, Row, Table } from "react-bootstrap";
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { COULEURS, dateFr, nf, useApi } from "../api";
import { Choix, Etat, Kpi, Section } from "./Ui";

const BARRAGES = ["Al Massira", "Sidi Mohammed Ben Abdellah", "Oued El Maleh"];
const COUL_B = { "Al Massira": "#1d6fa5", "Sidi Mohammed Ben Abdellah": "#0b7a43", "Oued El Maleh": "#b0721a" };
const COUL_C = { "blé tendre": "#b0721a", "blé dur": "#0b7a43", orge: "#1d6fa5", olivier: "#6a3d9a" };
const RISQUE = { faible: "#1a9850", modéré: "#e0a100", élevé: "#e07b00", "très élevé": "#c1272d" };

export function Avertissement({ texte }) {
  return (
    <div className="ch-synthetique mb-3">
      <i className="bi bi-exclamation-triangle me-2" />
      <b>Données synthétiques (simulées).</b>{" "}
      {texte || "Ce jeu de données sert à tester la chaîne ML sur une longue série complète. Les chiffres ne sont ni officiels ni des prévisions réelles."}{" "}
      <a href="https://github.com/samidos03/CasaHarvest/blob/main/docs/donnees_synthetiques.md" target="_blank" rel="noreferrer">Méthode de génération</a>
    </div>
  );
}

// ================================================================= BARRAGES (3 retenues) + AUTONOMIE
export function BarragesSynthetiques() {
  const { data, erreur, chargement } = useApi("/synthetique/barrages");
  const [barrage, setBarrage] = useState("Al Massira");
  const [debut, setDebut] = useState("2015");
  if (!data) return <Etat chargement={chargement} erreur={erreur} hauteur={400} />;
  const series = data.series_taux.filter((r) => r.date >= `${debut}-01-01`);
  const test = data.test_j30.filter((r) => r.barrage === barrage);
  const met = data.metriques.filter((m) => m.barrage === barrage);
  const prev = data.prevision.filter((p) => p.barrage === barrage);
  const a0 = data.autonomie.find((a) => a.horizon_j === 0);
  const a90 = data.autonomie.find((a) => a.horizon_j === 90);
  const od = data.offre_demande.filter((r) => r.date >= `${debut}-01-01`);
  return (
    <>
      <Avertissement />
      <Row className="g-3 mb-3">
        {BARRAGES.map((b) => {
          const p0 = data.prevision.find((p) => p.barrage === b && p.horizon_j === 90);
          return (
            <Col md={4} key={b}>
              <Kpi icone="bi-droplet-half" label={`${b} (${nf(data.info.barrages[b].capacite_mm3, 0)} Mm³)`}
                valeur={`${nf(p0?.taux_actuel_pct, 1)} %`}
                sous={p0 && `J+90 : ${nf(p0.taux_prevu_pct, 0)} % (80 % : ${nf(p0.bas_80_pct, 0)}-${nf(p0.haut_80_pct, 0)} %)`} />
            </Col>
          );
        })}
      </Row>
      <Section titre="Taux de remplissage des 3 retenues qui alimentent Casablanca (simulé)" icone="bi-water" className="mb-3">
        <div className="d-flex justify-content-end mb-2">
          <Choix options={["2005", "2015", "2021"].map((a) => [a, `Depuis ${a}`])} valeur={debut} onChange={setDebut} />
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef1ed" vertical={false} />
            <XAxis dataKey="date" minTickGap={50} tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(0, 4)} />
            <YAxis domain={[0, 100]} unit=" %" tick={{ fontSize: 12 }} width={52} />
            <Tooltip labelFormatter={(d) => dateFr(d)} formatter={(v, n) => [`${nf(v, 1)} %`, n]} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <ReferenceLine y={25} stroke={COULEURS.rouge} strokeDasharray="4 4" label={{ value: "alerte 25 %", position: "insideBottomLeft", fontSize: 11, fill: COULEURS.rouge }} />
            {BARRAGES.map((b) => <Line key={b} dataKey={b} stroke={COUL_B[b]} dot={false} strokeWidth={1.6} isAnimationActive={false} connectNulls />)}
          </LineChart>
        </ResponsiveContainer>
        <div className="small text-secondary">Le transfert Sebou → Bouregreg (à partir d'août 2023) remplit Sidi Mohammed Ben Abdellah malgré la sécheresse.</div>
      </Section>
      <Row className="g-3 mb-3">
        <Col lg={7}>
          <Section titre="Réel vs prévu à J+30 (test 2021-2026), avec intervalle à 80 %" icone="bi-graph-up">
            <Choix options={BARRAGES} valeur={barrage} onChange={setBarrage} />
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={test} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef1ed" vertical={false} />
                <XAxis dataKey="date_cible" minTickGap={50} tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(0, 7)} />
                <YAxis domain={[0, 100]} unit=" %" tick={{ fontSize: 12 }} width={52} />
                <Tooltip labelFormatter={(d) => dateFr(d)} formatter={(v, n) => [Array.isArray(v) ? `${nf(v[0], 1)} – ${nf(v[1], 1)} %` : `${nf(v, 1)} %`, n]} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Area dataKey={(r) => [r.bas_pct, r.haut_pct]} name="Intervalle 80 %" fill={COUL_B[barrage]} fillOpacity={0.15} stroke="none" isAnimationActive={false} />
                <Line dataKey="reel_pct" name="Réel (simulé)" stroke={COULEURS.encre} dot={false} strokeWidth={1.6} isAnimationActive={false} />
                <Line dataKey="prevu_pct" name="Prévu 30 j avant" stroke={COUL_B[barrage]} dot={false} strokeDasharray="5 3" isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </Section>
        </Col>
        <Col lg={5}>
          <Section titre={`Erreur du modèle — ${barrage}`} icone="bi-clipboard-data">
            <Table size="sm" className="ch-table-compact mb-2">
              <thead><tr><th>Horizon</th><th className="text-end">MAE</th><th className="text-end">Naïf</th><th className="text-end">Gain</th><th className="text-end">Couverture 80 %</th></tr></thead>
              <tbody>{met.map((m) => (
                <tr key={m.horizon_j}><td>J+{m.horizon_j}</td><td className="text-end">{nf(m.MAE_pts, 2)}</td><td className="text-end">{nf(m.MAE_naif_pts, 2)}</td>
                  <td className={`text-end ${m.gain_vs_naif_pct > 0 ? "text-success" : "text-danger"}`}>{nf(m.gain_vs_naif_pct, 0)} %</td>
                  <td className="text-end">{nf(m.couverture_80_pct, 0)} %</td></tr>))}
              </tbody>
            </Table>
            <div className="small text-secondary mb-2">MAE en points de %. « Naïf » = le taux ne change pas. Gain &gt; 0 : le modèle fait mieux que le naïf.</div>
            <Table size="sm" className="ch-table-compact mb-2">
              <thead><tr><th>Prévision</th><th>Date</th><th className="text-end">Taux prévu</th><th className="text-end">Intervalle 80 %</th></tr></thead>
              <tbody>{prev.map((p) => (
                <tr key={p.horizon_j}><td>J+{p.horizon_j}</td><td>{dateFr(p.date_cible)}</td><td className="text-end fw-semibold">{nf(p.taux_prevu_pct, 1)} %</td>
                  <td className="text-end">{nf(p.bas_80_pct, 0)} – {nf(p.haut_80_pct, 0)} %</td></tr>))}
              </tbody>
            </Table>
            <div className="ch-note small">
              <b>Méthode.</b> Gradient boosting (HistGradientBoosting) qui prédit la <b>variation</b> du taux (les arbres n'extrapolent pas un niveau).
              Le transfert interbassins est traité comme une consigne connue (débit des 30 derniers jours prolongé). Validation glissante :
              un modèle réentraîné chaque 1<sup>er</sup> janvier de 2021 à 2026 ; intervalle par <i>conformal prediction</i> sur les erreurs des 3 années précédentes.
            </div>
          </Section>
        </Col>
      </Row>
      <Section titre="Offre / demande : autonomie en eau potable de Casablanca (simulée)" icone="bi-house-door">
        <Row className="g-3 mb-2">
          <Col md={4}><Kpi label="Stock des 3 retenues" valeur={`${nf(a0?.taux_global_pct, 1)} %`} sous={`${nf(a0?.stock_mm3, 0)} Mm³ au ${dateFr(a0?.date)}`} /></Col>
          <Col md={4}><Kpi label="Autonomie aujourd'hui" valeur={`${nf(a0?.autonomie_jours, 0)} jours`} sous={<span style={{ color: RISQUE[a0?.risque_penurie] }}>risque de pénurie {a0?.risque_penurie}</span>} /></Col>
          <Col md={4}><Kpi label="Autonomie prévue à J+90" valeur={`${nf(a90?.autonomie_jours, 0)} jours`}
            sous={`80 % : ${nf(a90?.autonomie_jours_bas, 0)} – ${nf(a90?.autonomie_jours_haut, 0)} j · risque ${a90?.risque_penurie}`} /></Col>
        </Row>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={od} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef1ed" vertical={false} />
            <XAxis dataKey="date" minTickGap={50} tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(0, 4)} />
            <YAxis yAxisId="j" tick={{ fontSize: 12 }} width={56} unit=" j" />
            <YAxis yAxisId="d" orientation="right" tick={{ fontSize: 12 }} width={56} />
            <Tooltip labelFormatter={(d) => dateFr(d)} formatter={(v, n) => [n.startsWith("Autonomie") ? `${nf(v, 0)} jours` : `${nf(v, 3)} Mm³/j`, n]} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <ReferenceLine yAxisId="j" y={365} stroke={COULEURS.rouge} strokeDasharray="4 4" label={{ value: "1 an", position: "insideTopLeft", fontSize: 11, fill: COULEURS.rouge }} />
            <Area yAxisId="j" dataKey="autonomie_jours" name="Autonomie (jours)" stroke="#1d6fa5" fill="#1d6fa5" fillOpacity={0.15} isAnimationActive={false} />
            <Line yAxisId="d" dataKey="demande_aep_casa_mm3_j" name="Demande AEP (Mm³/j)" stroke={COULEURS.or} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="small text-secondary">Autonomie = 60 % du stock des 3 retenues ÷ demande journalière en eau potable (AEP) de Casablanca. Prévision : stock prévu par les modèles ci-dessus, demande +1,2 %/an.</div>
      </Section>
    </>
  );
}

// ================================================================= RENDEMENT (2000-2025)
export function RendementSynthetique() {
  const { data, erreur, chargement } = useApi("/synthetique/rendement");
  const [culture, setCulture] = useState("blé tendre");
  if (!data) return <Etat chargement={chargement} erreur={erreur} hauteur={400} />;
  const best = data.info.rendement_meilleur_modele;
  const nuage = data.test.filter((r) => r.culture === culture);
  const prod = data.production_Mqx.filter((r) => r.culture === culture);
  const max = Math.max(...data.test.map((r) => Math.max(r.rendement_qx_ha, r.prevu_qx_ha)));
  return (
    <>
      <Avertissement texte="936 lignes = 9 provinces × 26 campagnes (2000-2025) × 4 cultures, avec 3 % de valeurs manquantes pour s'entraîner à l'imputation." />
      <Row className="g-3 mb-3">
        <Col lg={6}>
          <Section titre="Comparaison des modèles (entraînement 2000-2019, test 2020-2025)" icone="bi-trophy">
            <Table size="sm" className="ch-table-compact mb-2">
              <thead><tr><th>Modèle</th><th className="text-end">MAE (q/ha)</th><th className="text-end">R²</th></tr></thead>
              <tbody>{data.metriques.map((m) => (
                <tr key={m.modele} className={m.modele === best ? "fw-bold" : ""}><td>{m.modele}{m.modele === best && " 🏆"}</td>
                  <td className="text-end">{nf(m.MAE_qx_ha, 2)}</td><td className="text-end">{nf(m.R2, 2)}</td></tr>))}
              </tbody>
            </Table>
            <Table size="sm" className="ch-table-compact mb-2">
              <thead><tr><th>Culture ({best})</th><th className="text-end">MAE</th><th className="text-end">R²</th><th className="text-end">Rendement moyen</th></tr></thead>
              <tbody>{data.par_culture.map((m) => (
                <tr key={m.culture}><td>{m.culture}</td><td className="text-end">{nf(m.MAE_qx_ha, 2)}</td><td className="text-end">{nf(m.R2, 2)}</td>
                  <td className="text-end">{nf(m.rendement_moyen_qx_ha, 1)} q/ha</td></tr>))}
              </tbody>
            </Table>
            <div className="ch-note small">Validation temporelle : le modèle ne voit jamais les campagnes testées. Un bon score montre seulement que le modèle
              retrouve les règles du générateur (réponse saturante à la pluie, pénalité de chaleur, irrigation des Doukkala…), pas la réalité agronomique.</div>
          </Section>
        </Col>
        <Col lg={6}>
          <Section titre={`Importance des variables (${"XGBoost"})`} icone="bi-bar-chart">
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={data.importance} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="#eef1ed" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${Math.round(v * 100)} %`} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="libelle" width={150} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => `${nf(v * 100, 1)} %`} />
                <Bar dataKey="importance" name="Importance" fill={COULEURS.vert} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </Section>
        </Col>
      </Row>
      <Section titre="Réel vs prévu par province (test 2020-2025)" icone="bi-bullseye">
        <Choix options={Object.keys(COUL_C)} valeur={culture} onChange={setCulture} />
        <Row className="g-3 mt-1">
          <Col lg={6}>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid stroke="#eef1ed" />
                <XAxis type="number" dataKey="rendement_qx_ha" name="Réel" unit=" q/ha" domain={[0, Math.ceil(max)]} tick={{ fontSize: 12 }} />
                <YAxis type="number" dataKey="prevu_qx_ha" name="Prévu" unit=" q/ha" domain={[0, Math.ceil(max)]} tick={{ fontSize: 12 }} width={64} />
                <Tooltip formatter={(v) => `${nf(v, 1)} q/ha`} labelFormatter={() => ""} />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: max, y: max }]} stroke="#999" strokeDasharray="4 4" />
                <Scatter data={nuage} fill={COUL_C[culture]} isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
            <div className="small text-secondary">Un point = une province et une campagne. Sur la diagonale : prévision parfaite.</div>
          </Col>
          <Col lg={6}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={prod} margin={{ top: 10, right: 8, left: 0, bottom: 10 }}>
                <CartesianGrid stroke="#eef1ed" vertical={false} />
                <XAxis dataKey="annee" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} width={52} unit=" M" />
                <Tooltip formatter={(v, n) => [`${nf(v, 2)} millions de quintaux`, n]} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Bar dataKey="production_reelle" name="Production réelle (simulée)" fill="#9aa5ad" isAnimationActive={false} />
                <Bar dataKey="production_prevue" name="Production prévue" fill={COUL_C[culture]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
            <div className="small text-secondary">Production régionale = somme des 9 provinces (millions de quintaux).</div>
          </Col>
        </Row>
      </Section>
    </>
  );
}
