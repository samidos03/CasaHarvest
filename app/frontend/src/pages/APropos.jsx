import { Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import FilmProblematique from "../components/FilmProblematique";
import { Section } from "../components/Ui";

/** Schéma « grand public » : XGBoost expliqué avec l'exemple de la tomate (prévision du 4/11/2026 à 8 semaines). */
function SchemaTomate() {
  const boite = (x, titre, lignes, fond, bord, cTitre, cTexte) => (
    <g>
      <rect x={x} y={40} width={170} height={230} rx={12} fill={fond} stroke={bord} strokeWidth={0.8} />
      <text x={x + 85} y={66} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill={cTitre}>{titre}</text>
      {lignes.map(([y, t, gras]) => (
        <text key={y} x={x + 85} y={y} textAnchor="middle" dominantBaseline="central" fontSize={gras ? 14 : 12}
          fontWeight={gras ? 600 : 400} fill={gras ? cTitre : cTexte}>{t}</text>
      ))}
    </g>
  );
  return (
    <svg width="100%" viewBox="0 0 680 470" role="img" style={{ maxWidth: 880, display: "block", margin: "0 auto" }}>
      <title>XGBoost expliqué simplement avec la tomate</title>
      <defs>
        <marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M2 1L8 5L2 9" fill="none" stroke="#6B7570" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      {boite(40, "1. On lui montre", [[100, "Prix aujourd'hui :"], [120, "7,50 DH le kilo", true], [154, "Le prix a triplé"], [172, "en 3 mois"], [206, "L'hiver approche"]], "#F1EFE8", "#888780", "#2C2C2A", "#5F5E5A")}
      <line x1={212} y1={155} x2={251} y2={155} stroke="#6B7570" strokeWidth={1.5} markerEnd="url(#fl)" />
      {boite(255, "2. Il se souvient", [[100, "Après une flambée,"], [118, "le prix redescend"], [136, "souvent"], [170, "En hiver, la tomate"], [188, "du Souss arrive :"], [206, "le prix baisse"]], "#EEEDFE", "#7F77DD", "#3C3489", "#534AB7")}
      <line x1={427} y1={155} x2={466} y2={155} stroke="#6B7570" strokeWidth={1.5} markerEnd="url(#fl)" />
      {boite(470, "3. Il prévoit", [[112, "≈ 6,35 DH le kilo", true], [134, "dans 8 semaines"], [152, "(une baisse de 15 %)"], [188, "Sans doute entre"], [206, "4 et 10 DH"]], "#E7F3EC", "#0B7A43", "#0B5A33", "#0B7A43")}
      <text x={340} y={304} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill="#1F2A24">Dans sa « tête » : 400 petites règles simples</text>
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={175 + 28 * i} cy={336} r={7} fill="#EEEDFE" stroke="#7F77DD" strokeWidth={0.8} />)}
      <text x={470} y={336} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill="#3C3489">… × 400</text>
      <text x={340} y={366} textAnchor="middle" dominantBaseline="central" fontSize={12} fill="#5F5E5A">Chacune corrige un peu les erreurs des précédentes, comme une équipe qui affine une estimation</text>
      <rect x={80} y={392} width={520} height={48} rx={8} fill="#FFFFFF" stroke="#B4B2A9" strokeWidth={0.8} />
      <text x={340} y={416} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill="#1F2A24">Testé sur le passé : 3 fois sur 4, moins de 10 % d'erreur à 1 semaine</text>
    </svg>
  );
}

const CHIFFRES = [
  ["🌧️", "≈ 240 mm", "de pluie par campagne de 2022 à 2025, contre ≈ 460 mm en 2010-2011", "#1d6fa5", "#e3f0f9"],
  ["💧", "0,4 %", "de remplissage du barrage Al Massira en octobre 2024 (42 % en mai 2026)", "#3f7280", "#e4f0f2"],
  ["🌾", "÷ 13", "céréales de la région : 55,5 Mqx en 2018, 4,3 Mqx en 2022", "#b0721a", "#fbf1e0"],
  ["🍅", "× 4,6", "tomate au marché de gros de Casablanca : 1,75 DH/kg (2020), 8 DH/kg (avril 2026)", "#c1272d", "#fbe9ea"],
];

const REPONSES = [
  ["prix", "🧺", "1 · Prix", "Prix de gros de 19 produits à Casablanca, prévus de 1 à 8 semaines.", "#c1272d", "#fbe9ea"],
  ["eau", "💧", "2 · Eau & barrages", "Pluie, humidité du sol, indice SPI et les 10 barrages de la région.", "#1d6fa5", "#e3f0f9"],
  ["recolte", "🌾", "3 · Récolte", "Rendement du blé tendre, du blé dur et de l'orge par zone, et la production attendue.", "#b0721a", "#fbf1e0"],
];

const DEMARCHE = [
  ["bi-cloud-download", "Collecter", "Satellites (CHIRPS, ERA5-Land), statistiques HCP, relevés de barrages et bulletins de prix dans la presse FR/AR."],
  ["bi-funnel", "Nettoyer", "Contrôle croisé français / arabe, incohérences signalées, valeurs estimées marquées comme telles."],
  ["bi-cpu", "Modéliser", "Ridge, forêt aléatoire, XGBoost : un modèle par question, comparés entre eux."],
  ["bi-clipboard-check", "Valider", "Validation temporelle sans fuite : on prévoit le passé sans regarder le futur."],
  ["bi-phone", "Expliquer", "Espace citoyen (FR + عربي, en une phrase) et espace étudiant (graphiques, modèles, marges d'erreur)."],
];

const MODULES = [
  ["🧺 Prix du marché", "Prix de gros hebdomadaire de 19 produits (DH/kg)", "XGBoost (un modèle par horizon, 1 à 8 semaines)", "Backtest sans fuite : erreur médiane 2,7 % à 1 semaine, 76 % des prévisions à ±10 %"],
  ["💧 Eau & sécheresse", "Indice SPI-3 du mois suivant, par zone", "Ridge (régression linéaire régularisée)", "Validation temporelle 2018-2026 : R² 0,63 à 1 mois, 76 % des sécheresses détectées"],
  ["🌾 Récolte", "Rendement du blé tendre, du blé dur et de l'orge (q/ha)", "Hybride : XGBoost + garde-fou Ridge hors des valeurs connues", "Une campagne laissée de côté : R² 0,43 ; 2026 : 26,3 Mqx prévus contre 25,8 officiels"],
  ["🧪 Labo synthétique", "Rendement par province (2000-2025) ; taux de 3 barrages à J+7/30/90 ; autonomie en eau de Casablanca", "Ridge / forêt aléatoire / XGBoost ; gradient boosting + conformal prediction", "Données SIMULÉES : XGBoost R² 0,83 ; barrages : couverture de l'intervalle 80 % ≈ 75-86 % (validation glissante 2021-2026)"],
];

const GLOSSAIRE = [
  ["Prix de gros", "Prix payé par les commerçants au marché de gros, avant la revente au détail (souvent plus cher)."],
  ["Quintal (q, qx)", "100 kg. 1 Mqx = 1 million de quintaux = 100 000 tonnes."],
  ["Mm³", "Million de mètres cubes : l'unité du volume d'eau d'un barrage."],
  ["SPI", "Indice de précipitation standardisé : en dessous de −1, la période est nettement plus sèche que d'habitude."],
  ["Campagne agricole", "De septembre à août : semis en automne, récolte au printemps et en été."],
];

export default function APropos() {
  return (
    <>
      <div className="ch-hero mb-4">
        <h1>ℹ️ À propos de CasaHarvest</h1>
        <p>
          Pourquoi ce projet, comment il fonctionne et quelles sont ses limites. CasaHarvest suit une seule chaîne dans la
          région Casablanca-Settat : <b>l'eau</b>, puis <b>la récolte</b>, puis <b>les prix</b> au marché de Casablanca.
        </p>
        <div className="d-flex flex-wrap gap-2 mt-3">
          {["Projet de Master IA/ML", "Région Casablanca-Settat", "Français · عربي", "Données 2009-2026"].map((b) => <span key={b} className="ch-badge">{b}</span>)}
        </div>
      </div>

      <div className="ch-section-titre"><i className="bi bi-film me-2 text-primary" />La problématique en vidéo (1 min 15)</div>
      <div className="mb-3"><FilmProblematique /></div>
      <Row className="g-3 mb-3 align-items-stretch">
        <Col lg={7}>
          <Section titre="La problématique" icone="bi-question-circle" className="h-100">
            <p>
              Dans la région Casablanca-Settat, les sécheresses se succèdent : les barrages se vident, les récoltes de céréales
              s'effondrent et, au bout de la chaîne, les familles de Casablanca paient leurs fruits et légumes plus cher.
              Ces trois maillons sont d'habitude étudiés séparément ; personne ne les montre ensemble au citoyen.
            </p>
            <p className="small text-secondary mb-0">
              Les chiffres de la vidéo viennent des données du projet : pluie CHIRPS, relevés publiés du barrage Al Massira,
              statistiques HCP des céréales et bulletins du marché de gros de Casablanca.
            </p>
          </Section>
        </Col>
        <Col lg={5}>
          <Section titre="Question de recherche" icone="bi-search" className="h-100">
            <div className="ch-note mb-0">
              À partir de la pluie, du sol et de l'eau des barrages, peut-on prévoir la récolte et
              les prix de demain, assez tôt pour que l'agriculteur, l'étudiant et le citoyen puissent s'y préparer ?
            </div>
          </Section>
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        {CHIFFRES.map(([ic, val, txt, c, fond]) => (
          <Col key={val} sm={6} lg={3}>
            <div className="ch-card ch-kpi d-flex gap-3 align-items-start">
              <div className="ch-apropos-icone" style={{ background: fond }}>{ic}</div>
              <div>
                <div className="val" style={{ color: c }}>{val}</div>
                <div className="sub">{txt}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      <Section titre="Notre réponse : trois sections, deux espaces" icone="bi-signpost-split" className="mb-3">
        <Row className="g-3">
          {REPONSES.map(([sec, ic, titre, txt, c, fond]) => (
            <Col key={sec} md={4}>
              <div className="ch-apropos-reponse h-100" style={{ borderTopColor: c }}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="ch-apropos-icone" style={{ background: fond }}>{ic}</span>
                  <b style={{ color: c }}>{titre}</b>
                </div>
                <div className="small text-secondary mb-3">{txt}</div>
                <div className="d-flex flex-wrap gap-2">
                  <Link className="btn btn-sm btn-outline-primary" to={`/citoyen?section=${sec}`}><i className="bi bi-people me-1" />Citoyen</Link>
                  <Link className="btn btn-sm btn-outline-primary" to={`/etudiant?section=${sec}`}><i className="bi bi-mortarboard me-1" />Étudiant</Link>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Section>

      <Section titre="La démarche, en cinq étapes" icone="bi-diagram-3" className="mb-3">
        <ol className="ch-demarche">
          {DEMARCHE.map(([ic, titre, txt], i) => (
            <li key={titre}>
              <div className="pastille"><i className={`bi ${ic}`} /></div>
              <div className="fw-bold">{i + 1}. {titre}</div>
              <div className="small text-secondary">{txt}</div>
            </li>
          ))}
        </ol>
      </Section>

      <Section titre="Le modèle de prix expliqué simplement — exemple de la tomate" icone="bi-lightbulb" className="mb-3">
        <p className="text-secondary small">XGBoost fonctionne comme un commerçant expérimenté qui a observé 2 ans et demi de prix : il repère dans le passé des situations qui ressemblent à aujourd'hui.</p>
        <SchemaTomate />
      </Section>
      <Section titre="Les modèles" icone="bi-cpu" className="mb-3">
        <Table responsive size="sm" className="ch-table-compact mb-0">
          <thead><tr><th>Module</th><th>Ce qu'il prévoit</th><th>Modèle</th><th>Fiabilité mesurée</th></tr></thead>
          <tbody>{MODULES.map((m) => <tr key={m[0]}>{m.map((c, i) => <td key={i} className={i === 0 ? "fw-semibold text-nowrap" : ""}>{c}</td>)}</tr>)}</tbody>
        </Table>
      </Section>
      <Row className="g-3 mb-3">
        <Col lg={6}>
          <Section titre="Les données" icone="bi-database" className="h-100">
            <ul className="mb-0">
              <li><b>Prix de gros</b> : bulletins hebdomadaires de Casablanca Prestations (marché de gros des fruits et légumes et abattoirs), collectés dans la presse marocaine en français et en arabe (31 sites), contrôlés entre les deux langues.</li>
              <li><b>Barrages</b> : taux de remplissage et volumes de 10 barrages de la région, publiés dans la presse (ABH Bouregreg-Chaouia, ministère de l'Équipement et de l'Eau) ; estimations satellite signalées comme telles.</li>
              <li><b>Rendements</b> : statistiques officielles du HCP par province (FEWS NET), 2010-2023, regroupées en 4 zones.</li>
              <li><b>Pluie</b> : CHIRPS v2.0 (UCSB, via IRI Data Library), moyenne sur chaque zone.</li>
              <li><b>Humidité du sol, évapotranspiration, températures</b> : ERA5-Land / ERA5 (Copernicus) via Open-Meteo.</li>
              <li><b>Calendrier</b> : Ramadan et Aïd al-Adha.</li>
            </ul>
          </Section>
        </Col>
        <Col lg={6}>
          <Section titre="Limites" icone="bi-exclamation-diamond" className="h-100">
            <ul className="mb-0">
              <li>Prix : un seul marché (Casablanca), prix de gros et non de détail ; environ 80 semaines relevées sur 147.</li>
              <li>Récolte : seulement 14 campagnes ; rendements 2024 et 2025 non vérifiables (pas de bilan régional publié).</li>
              <li>Sécheresse : indice calibré sur 17 ans (30 ans recommandés) ; pas de prévision fiable au-delà de 2 mois.</li>
              <li>Barrages : relevés irréguliers et parfois contradictoires selon les articles ; les écarts sont signalés.</li>
              <li>Le lien entre récolte de céréales et prix des fruits et légumes est indirect : la vidéo montre une chaîne, pas une cause unique.</li>
            </ul>
          </Section>
        </Col>
      </Row>
      <Section titre="Petit glossaire" icone="bi-book">
        <Row className="g-2">
          {GLOSSAIRE.map(([m, d]) => (
            <Col key={m} md={6} lg={4}><div className="small"><b>{m}</b> : <span className="text-secondary">{d}</span></div></Col>
          ))}
        </Row>
      </Section>
    </>
  );
}
