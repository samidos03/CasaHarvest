/* Tous les barrages de la région Casablanca-Settat : relevés de presse (ministère de l'Équipement et de l'Eau, ABH)
   et estimations satellite, toujours signalées comme telles. */
import { useState } from "react";
import { Col, Row, Table } from "react-bootstrap";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COULEURS, nf, useApi } from "../api";
import { Etat, Section } from "./Ui";

const couleurTaux = (v) => (v == null ? "#9aa5ad" : v < 10 ? "#c1272d" : v < 25 ? "#e07b00" : v < 50 ? "#e0a100" : "#1d6fa5");
const PALETTE = ["#1d6fa5", "#0b7a43", "#b0721a", "#6a3d9a", "#c1272d", "#3f7280", "#e0a100", "#7a1418", "#55626b", "#2166ac"];

const T = {
  fr: {
    titre: "Tous les barrages de la région", sous: "Taux de remplissage : la part du barrage qui est pleine d'eau.",
    releve: (d) => `relevé du ${d}`, satellite: "estimation satellite", ancien: "dernier chiffre publié",
    officiel: (v, d) => `Dernier chiffre officiel : ${v} % (${d})`,
    legende: "Bleu = bien rempli, jaune = à moitié, orange = bas, rouge = presque vide.",
    note: "Les chiffres viennent de la presse marocaine (ministère de l'Équipement et de l'Eau, agence du bassin). Pour certains petits barrages, seule une estimation par satellite est disponible : elle est moins sûre.",
  },
  ar: {
    titre: "جميع سدود الجهة", sous: "نسبة الملء: الجزء الممتلئ بالماء من السد.",
    releve: (d) => `قياس بتاريخ ${d}`, satellite: "تقدير بالأقمار الاصطناعية", ancien: "آخر رقم منشور",
    officiel: (v, d) => `آخر رقم رسمي: ${v}٪ (${d})`,
    legende: "الأزرق = ممتلئ جيدا، الأصفر = النصف، البرتقالي = منخفض، الأحمر = شبه فارغ.",
    note: "الأرقام مصدرها الصحافة المغربية (وزارة التجهيز والماء، وكالة الحوض). بالنسبة لبعض السدود الصغيرة لا يتوفر إلا تقدير بالأقمار الاصطناعية، وهو أقل دقة.",
  },
};

const dateLoc = (s, ar, opts = { day: "numeric", month: "short", year: "numeric" }) => new Date(s).toLocaleDateString(ar ? "ar-MA" : "fr-FR", opts);
const nfx = (v, d, ar) => (v == null ? "—" : Number(v).toLocaleString(ar ? "ar-MA" : "fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d }));

// ================================================================= ESPACE CITOYEN (simple, FR + AR)
export function BarragesCitoyen({ ar }) {
  const { data, erreur, chargement } = useApi("/region/barrages");
  const t = T[ar ? "ar" : "fr"];
  if (!data) return <Etat chargement={chargement} erreur={erreur} hauteur={200} />;
  return (
    <div className="ch-card p-3 mt-3">
      <div className="fw-bold fs-5">🏞️ {t.titre}</div>
      <div className="small text-secondary mb-3">{t.sous} {t.legende}</div>
      <Row className="g-3">
        {data.barrages.map((b) => {
          const d = b.dernier, c = couleurTaux(d.taux_pct), sat = d.type === "estimation_satellite";
          return (
            <Col key={b.barrage} xs={6} md={4} lg={3} xl={2}>
              <div className="ch-barrage-mini h-100">
                <div className="ch-reservoir petit" style={{ borderColor: c }}>
                  <div className="eau" style={{ height: `${Math.max(2, d.taux_pct)}%`, background: c }} />
                  <b>{nfx(d.taux_pct, 0, ar)} %</b>
                </div>
                <div className="fw-bold mt-2">{ar ? b.nom_ar : b.barrage}</div>
                <div className="small text-secondary">{b.ancien ? `${t.ancien} · ` : ""}{t.releve(dateLoc(d.date, ar))}</div>
                {sat && <div className="small text-warning-emphasis">⚠️ {t.satellite}</div>}
                {sat && b.dernier_officiel && <div className="small text-secondary">{t.officiel(nfx(b.dernier_officiel.taux_pct, 0, ar), dateLoc(b.dernier_officiel.date, ar))}</div>}
              </div>
            </Col>
          );
        })}
      </Row>
      <div className="small text-secondary mt-3">{t.note}</div>
    </div>
  );
}

// ================================================================= ESPACE ÉTUDIANT (détaillé)
const TYPE_STYLE = { releve: ["Relevé officiel", "reel"], estimation_satellite: ["Estimation satellite", "approx"], meme_date_annee_precedente: ["Valeur N-1 citée", "collecte"] };

export function BarragesEtudiant() {
  const { data, erreur, chargement } = useApi("/region/barrages");
  const [choix, setChoix] = useState(null);
  if (!data) return <Etat chargement={chargement} erreur={erreur} hauteur={400} />;
  const noms = data.barrages.map((b) => b.barrage);
  const actifs = choix || noms.filter((n) => n !== "Al Massira");
  const coul = Object.fromEntries(noms.map((n, i) => [n, PALETTE[i % PALETTE.length]]));
  // une ligne par date, une colonne par barrage (relevés officiels et estimations ; pas les valeurs N-1 citées)
  const pts = {};
  data.releves.filter((r) => r.type_valeur !== "meme_date_annee_precedente" && r.taux_pct != null).forEach((r) => {
    const k = new Date(r.date_releve).getTime();
    pts[k] = { ...(pts[k] || { t: k }), [r.barrage]: r.taux_pct };
  });
  const debut = Date.UTC(2020, 0, 1);
  const serie = Object.values(pts).filter((r) => r.t >= debut).sort((a, b) => a.t - b.t);
  const annees = Array.from({ length: 8 }, (_, i) => Date.UTC(2020 + i, 0, 1));
  const remarques = data.releves.filter((r) => r.remarque && r.type_valeur !== "estimation_satellite");
  const basculer = (n) => setChoix(actifs.includes(n) ? actifs.filter((x) => x !== n) : [...actifs, n]);
  return (
    <>
      <Section titre={`Les ${noms.length} barrages de la région Casablanca-Settat : dernière situation connue`} icone="bi-water" className="mb-3">
        <Table size="sm" hover responsive className="ch-table-compact mb-2">
          <thead><tr><th>Barrage</th><th>Bassin</th><th className="text-end">Capacité</th><th className="text-end">Taux</th><th className="text-end">Volume</th><th>Date</th><th>Type</th><th>Dernier officiel</th><th className="text-end">Relevés</th><th>Source</th></tr></thead>
          <tbody>{data.barrages.map((b) => {
            const d = b.dernier, o = b.dernier_officiel, [lab, cls] = TYPE_STYLE[d.type] || [d.type, "approx"];
            return (
              <tr key={b.barrage}>
                <td className="fw-semibold"><span className="d-inline-block rounded-circle me-1" style={{ width: 9, height: 9, background: coul[b.barrage] }} />{b.barrage}</td>
                <td className="small">{b.bassin}</td>
                <td className="text-end">{b.capacite_Mm3 ? `${nf(b.capacite_Mm3, 1)} Mm³` : "—"}</td>
                <td className="text-end fw-bold" style={{ color: couleurTaux(d.taux_pct) }}>{nf(d.taux_pct, 1)} %</td>
                <td className="text-end">{nf(d.volume_Mm3, 1)} Mm³</td>
                <td className={b.ancien ? "text-danger small" : "small"}>{new Date(d.date).toLocaleDateString("fr-FR")}</td>
                <td><span className={`ch-statut ${cls}`}>{lab}</span></td>
                <td className="small">{d.type === "releve" || !o ? "—" : `${nf(o.taux_pct, 1)} % (${new Date(o.date).toLocaleDateString("fr-FR")})`}</td>
                <td className="text-end">{b.n_releves}</td>
                <td className="small"><a href={d.url} target="_blank" rel="noreferrer">{d.source}</a></td>
              </tr>
            );
          })}</tbody>
        </Table>
        <div className="small text-secondary">Date en rouge : aucun chiffre publié depuis 2025. Les estimations satellite ne sont pas des chiffres officiels : la colonne « Dernier officiel » donne le dernier relevé publié pour comparaison.</div>
      </Section>
      <Section titre="Évolution du taux de remplissage (relevés et estimations)" icone="bi-graph-up" className="mb-3">
        <div className="d-flex flex-wrap gap-1 mb-2">
          {noms.map((n) => (
            <button key={n} type="button" className={`btn btn-sm ${actifs.includes(n) ? "text-white" : "btn-outline-secondary"}`}
              style={actifs.includes(n) ? { background: coul[n], borderColor: coul[n] } : {}} onClick={() => basculer(n)}>{n}</button>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={340}>
          <LineChart data={serie} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#eef1ed" vertical={false} />
            <XAxis dataKey="t" type="number" scale="time" domain={[debut, "dataMax"]} ticks={annees} tick={{ fontSize: 11 }} tickFormatter={(t) => new Date(t).getFullYear()} />
            <YAxis domain={[0, 100]} unit=" %" tick={{ fontSize: 12 }} />
            <Tooltip labelFormatter={(t) => new Date(t).toLocaleDateString("fr-FR")} formatter={(v, n) => [`${nf(v, 1)} %`, n]} />
            <ReferenceLine y={10} stroke={COULEURS.rouge} strokeDasharray="4 3" label={{ value: "seuil critique 10 %", position: "insideTopLeft", fontSize: 11, fill: COULEURS.rouge }} />
            {actifs.map((n) => <Line key={n} dataKey={n} stroke={coul[n]} strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />)}
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="small text-secondary">Les relevés sont irréguliers (articles de presse) : les lignes relient des points parfois éloignés de plusieurs mois. Le graphique commence en 2020 (un seul relevé plus ancien : Sidi Said Maachou, 2015) ; les valeurs « N-1 citées » en sont exclues.</div>
      </Section>
      <Row className="g-3">
        <Col lg={6}>
          <Section titre="Totaux publiés" icone="bi-sigma">
            <Table size="sm" className="ch-table-compact mb-0">
              <thead><tr><th>Périmètre</th><th>Date</th><th className="text-end">Taux</th><th className="text-end">Volume</th></tr></thead>
              <tbody>{data.totaux.filter((r) => r.type_valeur === "releve").map((r) => (
                <tr key={r.barrage + r.date_releve}><td>{r.barrage}</td><td>{new Date(r.date_releve).toLocaleDateString("fr-FR")}</td>
                  <td className="text-end">{nf(r.taux_pct, 1)} %</td><td className="text-end">{nf(r.volume_Mm3, 1)} Mm³</td></tr>))}
              </tbody>
            </Table>
          </Section>
        </Col>
        <Col lg={6}>
          <Section titre="Incohérences relevées entre sources" icone="bi-exclamation-diamond">
            {remarques.length === 0 ? <div className="small text-secondary">Aucune.</div> : (
              <ul className="small mb-0">{remarques.map((r) => (
                <li key={r.barrage + r.date_releve + r.url}><b>{r.barrage}</b>, {new Date(r.date_releve).toLocaleDateString("fr-FR")} : {r.remarque} (<a href={r.url} target="_blank" rel="noreferrer">{r.source}</a>)</li>))}
              </ul>
            )}
            <div className="small text-secondary mt-2">Ces écarts sont gardés tels quels dans <code>data/region/barrages_region_releves.csv</code> : c'est à l'analyse de trancher.</div>
          </Section>
        </Col>
      </Row>
    </>
  );
}
