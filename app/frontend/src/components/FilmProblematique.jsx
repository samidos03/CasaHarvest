import { useEffect, useRef, useState } from "react";
import { nf } from "../api";
import { Camion, Ciel, HajMustapha, Nuage, Taxi, Ville } from "./FilmCasaHarvest";

/**
 * Vidéo de problématique (dessin animé SVG piloté en JavaScript, ~70 s) : pourquoi CasaHarvest ?
 * La pluie manque -> les barrages se vident -> la récolte s'effondre -> les prix montent à Casablanca.
 * Sous-titres en français et en arabe ; narration facultative par la synthèse vocale du navigateur.
 *
 * Chiffres réels, tirés des données du projet :
 *  - pluie moyenne par campagne (CHIRPS, data/casaharvest/climat_par_campagne_zones.csv)
 *  - barrage Al Massira (relevés de presse, data/region/barrages_region_releves.csv)
 *  - céréales blé dur + blé tendre + orge de la région (HCP, data/casaharvest/rendements_zones_2010_2023.csv)
 *  - tomate au marché de gros de Casablanca (data/prix_gros_casablanca_hebdo_long.csv)
 */
const PLUIE = [[2010, 461], [2011, 462], [2012, 274], [2013, 389], [2014, 291], [2015, 376], [2016, 277], [2017, 355],
  [2018, 407], [2019, 337], [2020, 277], [2021, 375], [2022, 226], [2023, 247], [2024, 247], [2025, 236]];
const MASSIRA = [["mars 2019", 26.6], ["mars 2020", 16.1], ["août 2021", 10.2], ["août 2022", 4.8], ["oct. 2023", 3.1], ["oct. 2024", 0.4]];
const MASSIRA_2026 = ["mai 2026", 42];
const CEREALES = [[2010, 31.1], [2011, 43.2], [2012, 16.1], [2013, 44.3], [2014, 24.6], [2015, 51.9], [2016, 10.2],
  [2017, 46.1], [2018, 55.5], [2019, 14.6], [2020, 5.5], [2021, 51.1], [2022, 4.3], [2023, 18.6]];
const TOMATE = { avant: 1.75, apres: 8 };

const SCENES = [
  { titre: "La région", icone: "🗺️" },
  { titre: "La pluie", icone: "🌧️" },
  { titre: "Les barrages", icone: "💧" },
  { titre: "La récolte", icone: "🌾" },
  { titre: "Les prix", icone: "🧺" },
  { titre: "La question", icone: "❓" },
];

// [scène, durée (s), français, arabe]
const TEXTE = [
  [0, 5.5, "Casablanca-Settat : les plaines de la Chaouïa et des Doukkala, un grenier à blé du Maroc.", "جهة الدار البيضاء سطات: سهول الشاوية ودكالة، من أهم مخازن القمح في المغرب."],
  [0, 5, "Ces champs nourrissent le plus grand marché du pays : Casablanca.", "هذه الحقول تغذي أكبر سوق في البلاد: الدار البيضاء."],
  [1, 6, "Mais la pluie manque : de 2022 à 2025, quatre campagnes de suite sous 250 mm.", "لكن المطر قليل: من 2022 إلى 2025، أربعة مواسم متتالية بأقل من 250 ملم."],
  [1, 5, "C'est presque deux fois moins qu'en 2010 ou en 2011.", "أي تقريبا نصف ما سقط في 2010 أو 2011."],
  [2, 5.5, "Les barrages se vident. Al Massira, le deuxième plus grand barrage du Maroc…", "السدود تفرغ. سد المسيرة، ثاني أكبر سد في المغرب…"],
  [2, 5, "… ne contient plus que 0,4 % d'eau en octobre 2024.", "… لم يبق فيه إلا 0,4 في المائة من الماء في أكتوبر 2024."],
  [2, 5.5, "En 2026, la pluie revient : 42 %. Tout peut changer en une seule saison.", "في 2026 عاد المطر: 42 في المائة. كل شيء يمكن أن يتغير في موسم واحد."],
  [3, 4.5, "Sans eau, le blé et l'orge ne poussent pas.", "بدون ماء، لا ينبت القمح ولا الشعير."],
  [3, 6, "Céréales de la région : 55 millions de quintaux en 2018, à peine 4 millions en 2022.", "حبوب الجهة: 55 مليون قنطار في 2018، وبالكاد 4 ملايين في 2022."],
  [4, 4.5, "Au marché de gros de Casablanca, les prix s'envolent.", "وفي سوق الجملة بالدار البيضاء، الأسعار ترتفع."],
  [4, 6, "La tomate passe de 1,75 DH le kilo en 2020 à 8 DH en avril 2026.", "الطماطم من 1,75 درهم للكيلو في 2020 إلى 8 دراهم في أبريل 2026."],
  [5, 4.5, "L'eau, la récolte et les prix forment une seule chaîne.", "الماء والحصاد والأسعار سلسلة واحدة."],
  [5, 5.5, "Peut-on prévoir dès aujourd'hui la récolte et les prix de demain ?", "هل يمكن أن نتوقع من اليوم محصول الغد وأسعاره؟"],
  [5, 5, "C'est la question à laquelle répond CasaHarvest.", "هذا هو السؤال الذي يجيب عنه CasaHarvest."],
];
let cumul = 0;
const LIGNES = TEXTE.map(([scene, duree, fr, ar]) => {
  const l = { scene, fr, ar, debut: cumul, fin: cumul + duree };
  cumul += duree;
  return l;
});
const TOTAL = cumul;
const BORNES = SCENES.map((_, k) => {
  const ls = LIGNES.filter((l) => l.scene === k);
  return { debut: ls[0].debut, fin: ls[ls.length - 1].fin };
});
// début de chaque réplique en fraction de sa scène (pour caler les animations sur la voix)
const REP = LIGNES.map((l) => (l.debut - BORNES[l.scene].debut) / (BORNES[l.scene].fin - BORNES[l.scene].debut));

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => { const c = clamp(x); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;

function Carton({ x, y, l = 300, h = 66, op = 1, bord = "#0b7a43", titre, valeur, couleur = "#0b7a43" }) {
  if (op <= 0) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y + (1 - op) * 12})`}>
      <rect width={l} height={h} rx="14" fill="#fff" stroke={bord} strokeWidth="2" />
      <text x="18" y="26" fontSize="15" fill="#33413a">{titre}</text>
      <text x="18" y={h - 16} fontSize="21" fontWeight="800" fill={couleur}>{valeur}</text>
    </g>
  );
}

/* ------------------------------------------------------------------ 1. la région */
function SceneRegion({ p }) {
  const zoom = ease(seg(p, 0, 0.6));
  const camion = ease(seg(p, REP[1], 1));
  return (
    <g>
      <Ciel couleur="#cfeaf8" x={860} />
      <Nuage x={260 - p * 40} y={60} s={0.9} /><Nuage x={560 + p * 30} y={45} s={0.7} />
      {/* océan et côte de Casablanca */}
      <path d="M0 210 Q60 205 110 220 L140 400 L0 400 Z" fill="#4a90c2" />
      <path d="M0 230 Q50 226 100 238" stroke="#cfe6f5" strokeWidth="3" fill="none" opacity=".7" />
      <g transform="translate(8 118) scale(.45)"><Ville x={0} /></g>
      {/* collines : Chaouïa (blé doré) et Doukkala (vert) */}
      <path d="M120 300 Q330 190 560 260 Q760 320 960 230 L960 400 L120 400 Z" fill="#d9b24c" />
      <path d="M380 330 Q600 250 960 300 L960 400 L380 400 Z" fill="#6fae4f" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${170 + i * 85} ${330 - (i % 2) * 18} q30 -14 60 0`} stroke="#b8912f" strokeWidth="3" fill="none" opacity=".7" />
      ))}
      <path d={`M140 360 Q${400} 330 960 352`} stroke="#6b7570" strokeWidth="14" fill="none" />
      <path d={`M140 360 Q${400} 330 960 352`} stroke="#f3f3f3" strokeWidth="2" strokeDasharray="18 16" fill="none" />
      <g transform={`translate(${lerp(820, 170, camion)} ${lerp(286, 300, camion)}) scale(.55) scale(-1 1)`}><Camion x={-200} y={0} roue={p * 900} /></g>
      <g opacity={zoom}>
        <g transform="translate(420 176)">
          <rect x="-62" y="-20" width="124" height="34" rx="17" fill="#fff" stroke="#b0721a" strokeWidth="2" />
          <text textAnchor="middle" y="3" fontSize="15" fontWeight="700" fill="#8a5a12">🌾 Chaouïa</text>
        </g>
        <g transform="translate(760 238)">
          <rect x="-66" y="-20" width="132" height="34" rx="17" fill="#fff" stroke="#3f8a35" strokeWidth="2" />
          <text textAnchor="middle" y="3" fontSize="15" fontWeight="700" fill="#2f6b27">🌱 Doukkala</text>
        </g>
        <g transform="translate(70 92)">
          <rect x="-56" y="-20" width="132" height="34" rx="17" fill="#0b7a43" />
          <text textAnchor="middle" x="10" y="3" fontSize="15" fontWeight="700" fill="#fff">🏙️ Casablanca</text>
        </g>
      </g>
      <Carton x={600} y={60} l={330} op={seg(p, REP[1], REP[1] + 0.1)} titre="🧺 Marché de gros de Casablanca"
        valeur="19 produits suivis chaque semaine" />
    </g>
  );
}

/* ------------------------------------------------------------------ 2. la pluie */
function ScenePluie({ p }) {
  const chaud = ease(seg(p, 0.05, 0.6));
  const ciel = `rgb(${Math.round(lerp(191, 246, chaud))},${Math.round(lerp(227, 214, chaud))},${Math.round(lerp(247, 170, chaud))})`;
  const x0 = 470, l = 26, base = 250, ech = 0.36;
  return (
    <g>
      <Ciel couleur={ciel} soleil={false} />
      <circle cx="120" cy="90" r={40 + 18 * chaud} fill="#ffc83d" opacity=".95" />
      <circle cx="120" cy="90" r={58 + 26 * chaud} fill="#ffb02e" opacity={0.25 * chaud} />
      <rect x="0" y="290" width="960" height="110" fill={`rgb(${Math.round(lerp(138, 196, chaud))},${Math.round(lerp(90, 150, chaud))},${Math.round(lerp(52, 92, chaud))})`} />
      {/* craquelures du sol */}
      <g stroke="#8b5e34" strokeWidth="2" fill="none" opacity={seg(p, 0.25, 0.6)}>
        <path d="M40 310 l30 18 l-10 22 l40 14" /><path d="M200 300 l-14 26 l34 12 l-8 30" /><path d="M330 318 l26 10 l10 28" />
        <path d="M120 360 l50 -6 l20 20" /><path d="M260 380 l30 -24 l40 6" />
      </g>
      <HajMustapha x={240} y={174} s={0.95} bras={-8} />
      {/* histogramme de la pluie par campagne */}
      <rect x={x0 - 30} y="40" width="490" height="236" rx="14" fill="#fff" opacity=".93" />
      <text x={x0 - 12} y="66" fontSize="15" fontWeight="700" fill="#1f2a24">🌧️ Pluie par campagne (mm, moyenne de la région)</text>
      {PLUIE.map(([an, mm], i) => {
        const a = ease(seg(p, 0.08 + i * 0.03, 0.2 + i * 0.03));
        const h = mm * ech * a, sec = an >= 2022;
        return (
          <g key={an}>
            <rect x={x0 + i * l} y={base - h} width={l - 6} height={h} rx="3" fill={sec ? "#d7301f" : "#4a90c2"} />
            {(i % 3 === 0 || sec) && <text x={x0 + i * l + 10} y={base + 16} textAnchor="middle" fontSize="10" fill="#5f5e5a">{String(an).slice(2)}</text>}
          </g>
        );
      })}
      <text x={x0 + 420} y={base + 16} fontSize="10" fill="#5f5e5a">'25</text>
      <g opacity={seg(p, REP[3], REP[3] + 0.1)}>
        <line x1={x0} y1={base - 461 * ech} x2={x0 + 2 * l} y2={base - 461 * ech} stroke="#1f2a24" strokeDasharray="4 3" />
        <text x={x0 + 2 * l + 6} y={base - 461 * ech + 4} fontSize="13" fontWeight="700" fill="#1f2a24">≈ 460 mm</text>
        <line x1={x0 + 12 * l} y1={base - 240 * ech} x2={x0 + 16 * l} y2={base - 240 * ech} stroke="#d7301f" strokeDasharray="4 3" />
        <text x={x0 + 12 * l - 4} y={base - 240 * ech - 8} textAnchor="end" fontSize="13" fontWeight="700" fill="#d7301f">≈ 240 mm</text>
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ 3. les barrages */
function SceneBarrage({ p }) {
  // descente 2019 -> 2024 pendant les deux premières répliques, remontée 2026 pendant la troisième
  const desc = seg(p, 0.04, REP[5] + 0.12);
  const iD = desc * (MASSIRA.length - 1);
  const a = MASSIRA[Math.floor(iD)], b = MASSIRA[Math.min(MASSIRA.length - 1, Math.floor(iD) + 1)];
  let taux = lerp(a[1], b[1], iD - Math.floor(iD)), date = desc < 1 ? a[0] : MASSIRA[MASSIRA.length - 1][0];
  const rem = ease(seg(p, REP[6], REP[6] + 0.18));
  if (rem > 0) { taux = lerp(MASSIRA[MASSIRA.length - 1][1], MASSIRA_2026[1], rem); date = rem > 0.5 ? MASSIRA_2026[0] : date; }
  const pluie = rem > 0 && rem < 1;
  // retenue en V : fond y=300, crête y=110
  const yEau = 300 - 190 * Math.sqrt(taux / 100);
  const demi = (y) => 20 + (300 - y) * (210 / 190);  // suit les flancs de la vallée
  const rouge = taux < 5;
  return (
    <g>
      <Ciel couleur={pluie ? "#a9c4d6" : rem >= 1 ? "#cfeaf8" : "#f3d9a6"} soleil={!pluie} x={850} />
      {pluie && Array.from({ length: 60 }, (_, i) => {
        const dx = (i * 137) % 960, y = 40 + (((i * 53) % 220) + p * 1400) % 250;
        return <line key={i} x1={dx} y1={y} x2={dx - 4} y2={y + 14} stroke="#4a90c2" strokeWidth="2" opacity=".7" />;
      })}
      {(pluie || rem >= 1) && <><Nuage x={200} y={60} c="#8fa3b3" /><Nuage x={520} y={50} s={1.2} c="#9eb0bf" /></>}
      {/* vallée */}
      <path d="M0 100 L120 110 L330 300 L370 300 L580 110 L640 100 L640 400 L0 400 Z" fill="#b08a5c" />
      <path d={`M${350 - demi(yEau)} ${yEau} L${350 + demi(yEau)} ${yEau} L370 300 L330 300 Z`} fill="#3d85c6" />
      <path d={`M${350 - demi(yEau)} ${yEau} L${350 + demi(yEau)} ${yEau}`} stroke="#9fd0f2" strokeWidth="3" />
      {/* traces de l'ancien niveau */}
      <g opacity={seg(p, 0.15, 0.3) * (1 - rem)} stroke="#8a6a44" strokeWidth="2" strokeDasharray="6 5">
        {[150, 190, 230].map((y) => <line key={y} x1={350 - demi(y)} y1={y} x2={350 + demi(y)} y2={y} />)}
      </g>
      {/* mur du barrage */}
      <path d="M580 104 L640 96 L650 400 L590 400 Z" fill="#c9c4b8" stroke="#9b947c" strokeWidth="2" />
      <rect x="576" y="90" width="72" height="12" fill="#9b947c" />
      <path d="M640 380 L960 380 L960 400 L640 400 Z" fill="#6b9fc4" opacity={0.4 + 0.6 * rem} />
      <path d="M640 300 L960 320 L960 380 L640 380 Z" fill="#9c7b52" />
      {/* jauge */}
      <g transform="translate(700 80)">
        <rect width="230" height="150" rx="16" fill="#fff" stroke={rouge ? "#d7301f" : "#3d85c6"} strokeWidth="2.5" />
        <text x="18" y="30" fontSize="15" fontWeight="700" fill="#1f2a24">💧 Barrage Al Massira</text>
        <text x="18" y="88" fontSize="46" fontWeight="800" fill={rouge ? "#d7301f" : "#1d6fa5"}>{nf(taux, taux < 10 ? 1 : 0)} %</text>
        <text x="18" y="114" fontSize="14" fill="#5f5e5a">de remplissage · {date}</text>
        <rect x="18" y="126" width="194" height="10" rx="5" fill="#e4e8e3" />
        <rect x="18" y="126" width={Math.max(2, 1.94 * taux)} height="10" rx="5" fill={rouge ? "#d7301f" : "#3d85c6"} />
      </g>
      <Carton x={700} y={244} l={230} h={66} op={seg(p, 0.05, 0.15)} bord="#9b947c" titre="Capacité ≈ 2 660 Mm³" valeur="2ᵉ du Maroc" couleur="#3f7280" />
    </g>
  );
}

/* ------------------------------------------------------------------ 4. la récolte */
function SceneRecolte({ p }) {
  const sec = ease(seg(p, 0.05, REP[8]));
  const c = (a, b) => Math.round(lerp(a, b, sec));
  const ble = `rgb(${c(222, 150)},${c(184, 120)},${c(68, 70)})`;
  const x0 = 460, l = 33, base = 250, ech = 2.9;
  return (
    <g>
      <Ciel couleur="#f1e2bf" x={140} />
      <rect x="0" y="250" width="960" height="150" fill={`rgb(${c(201, 176)},${c(162, 136)},${c(74, 90)})`} />
      {Array.from({ length: 26 }, (_, i) => {
        const x = 12 + (i % 13) * 32, y = i < 13 ? 284 : 334, h = lerp(28, 10, sec), pen = sec * 22;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={`M0 30 Q${pen / 3} ${30 - h} ${pen} ${30 - h - 4}`} stroke={ble} strokeWidth="3" fill="none" />
            <ellipse cx={pen} cy={30 - h - 8} rx="4" ry={lerp(10, 5, sec)} fill={ble} transform={`rotate(${pen * 2} ${pen} ${30 - h - 8})`} />
          </g>
        );
      })}
      <HajMustapha x={200} y={150} s={1} bras={lerp(30, -6, sec)} />
      <rect x={x0 - 30} y="28" width="500" height="248" rx="14" fill="#fff" opacity=".94" />
      <text x={x0 - 12} y="54" fontSize="15" fontWeight="700" fill="#1f2a24">🌾 Céréales de la région (millions de quintaux)</text>
      {CEREALES.map(([an, mqx], i) => {
        const a = ease(seg(p, 0.06 + i * 0.03, 0.2 + i * 0.03));
        const h = mqx * ech * a, fort = an === 2018 || an === 2022;
        return (
          <g key={an}>
            <rect x={x0 + i * l} y={base - h} width={l - 8} height={h} rx="3"
              fill={an === 2022 ? "#d7301f" : an === 2018 ? "#0b7a43" : "#d9b24c"} opacity={fort || p < REP[8] ? 1 : 0.55} />
            {(i % 2 === 0 || fort) && <text x={x0 + i * l + 12} y={base + 16} textAnchor="middle" fontSize="10" fill="#5f5e5a">{String(an).slice(2)}</text>}
          </g>
        );
      })}
      <g opacity={seg(p, REP[8], REP[8] + 0.1)}>
        <text x={x0 + 8 * l + 12} y={base - 55.5 * ech - 8} textAnchor="middle" fontSize="15" fontWeight="800" fill="#0b7a43">55,5</text>
        <text x={x0 + 12 * l + 12} y={base - 4.3 * ech - 8} textAnchor="middle" fontSize="15" fontWeight="800" fill="#d7301f">4,3</text>
        <text x={x0 + 12 * l + 12} y={base - 4.3 * ech - 28} textAnchor="middle" fontSize="13" fontWeight="700" fill="#d7301f">÷ 13</text>
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ 5. les prix */
function ScenePrix({ p }) {
  const monte = ease(seg(p, REP[10], REP[10] + 0.4));
  const prix = lerp(TOMATE.avant, TOMATE.apres, monte);
  const xt = lerp(980, 60, ease(seg(p, 0, 0.45)));
  return (
    <g>
      <Ciel couleur="#d6eefb" x={880} />
      <Nuage x={520} y={60} s={0.8} />
      {/* étals */}
      <g transform="translate(40 0)">
        <rect x="0" y="150" width="400" height="140" fill="#f4ead6" stroke="#cdb98f" strokeWidth="2" />
        <path d="M-10 150 L200 96 L410 150 Z" fill="#c8302e" />
        <text x="200" y="138" textAnchor="middle" fontSize="15" fontWeight="700" fill="#5c1210">سوق الجملة · MARCHÉ DE GROS</text>
        {[20, 145, 270].map((dx, j) => (
          <g key={dx}>
            <path d={`M${dx} 200 L${dx + 110} 200 L${dx + 100} 182 L${dx + 10} 182 Z`} fill={j === 1 ? "#2f7d4f" : "#e0a100"} />
            <rect x={dx + 6} y="200" width="98" height="44" fill="#b88a4a" stroke="#7d5a2b" />
            {Array.from({ length: 7 }, (_, i) => (
              <circle key={i} cx={dx + 16 + i * 13} cy="212" r="6" fill={j === 0 ? "#d63a2f" : j === 1 ? "#c9a227" : "#8a5a2b"} />
            ))}
          </g>
        ))}
      </g>
      <rect x="0" y="290" width="960" height="110" fill="#8e979c" />
      <rect x="0" y="282" width="960" height="10" fill="#b4bcc1" />
      <Taxi x={xt} y={296} s={0.8} roue={-p * 1600} />
      {/* tableau des prix */}
      <g transform="translate(520 60)">
        <rect width="400" height="210" rx="16" fill="#1f2a24" stroke="#fff" strokeWidth="3" />
        <text x="22" y="34" fontSize="17" fill="#fff">🍅 Tomate · prix de gros (DH/kg)</text>
        <text x="22" y="92" fontSize="52" fontWeight="800" fill={monte > 0.5 ? "#ff8a80" : "#7fd1a5"}>{nf(prix, 2)} DH</text>
        <text x="22" y="118" fontSize="14" fill="#c9d3cc">{monte <= 0 ? "avril 2020" : monte >= 1 ? "avril 2026" : "2020 → 2026"}</text>
        {/* petite courbe qui monte */}
        <polyline fill="none" stroke="#ff8a80" strokeWidth="3" strokeLinejoin="round"
          points={[[0, 1.75], [0.2, 2.5], [0.35, 2.2], [0.5, 4], [0.65, 3.4], [0.8, 6], [1, 8]]
            .filter(([x]) => x <= monte + 0.001).map(([x, v]) => `${22 + x * 356},${196 - (v - 1.5) * 8.5}`).join(" ")} />
        <g opacity={seg(monte, 0.9, 1)}>
          <rect x="268" y="110" width="110" height="34" rx="17" fill="#c1272d" />
          <text x="323" y="133" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">× 4,6</text>
        </g>
      </g>
      {monte > 0 && monte < 1 && Array.from({ length: 4 }, (_, i) => {
        const q = seg(monte, i * 0.18, 0.4 + i * 0.18);
        return q > 0 && q < 1 && <text key={i} x={lerp(240, 520, q)} y={250 - 90 * Math.sin(q * Math.PI)} fontSize="24">🪙</text>;
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ 6. la question */
function SceneQuestion({ p }) {
  const etapes = [["💧", "L'eau", "#1d6fa5", "#e3f0f9"], ["🌾", "La récolte", "#b0721a", "#fbf1e0"], ["🧺", "Les prix", "#c1272d", "#fbe9ea"]];
  const q = seg(p, REP[12], REP[12] + 0.1);
  const fin = seg(p, REP[13], REP[13] + 0.12);
  return (
    <g>
      <rect width="960" height="400" fill="#f6f7f4" />
      {etapes.map(([ic, lab, c, fond], i) => {
        const a = ease(seg(p, 0.02 + i * 0.08, 0.14 + i * 0.08));
        const cx = 200 + i * 280;
        return (
          <g key={lab} opacity={a} transform={`translate(${cx} ${150 + (1 - a) * 20})`}>
            <circle r="66" fill={fond} stroke={c} strokeWidth="3" />
            <text y="14" textAnchor="middle" fontSize="50">{ic}</text>
            <text y="100" textAnchor="middle" fontSize="20" fontWeight="700" fill={c}>{lab}</text>
          </g>
        );
      })}
      {[0, 1].map((i) => {
        const a = seg(p, 0.12 + i * 0.08, 0.22 + i * 0.08);
        const x1 = 276 + i * 280;
        return (
          <g key={i} opacity={a}>
            <line x1={x1} y1="150" x2={x1 + 128 * a} y2="150" stroke="#6b7570" strokeWidth="4" strokeDasharray="10 6" strokeDashoffset={-p * 200} />
            {a >= 1 && <path d={`M${x1 + 118} 140 L${x1 + 132} 150 L${x1 + 118} 160`} fill="none" stroke="#6b7570" strokeWidth="4" strokeLinecap="round" />}
          </g>
        );
      })}
      <g opacity={q * (1 - fin)}>
        <rect x="150" y="268" width="660" height="56" rx="28" fill="#0b7a43" />
        <text x="480" y="304" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff">❓ Prévoir la récolte et les prix de demain ?</text>
      </g>
      {fin > 0 && (
        <g opacity={fin}>
          <rect width="960" height="400" fill="#0b7a43" opacity=".93" />
          <text x="480" y="140" textAnchor="middle" fontSize="46" fontWeight="800" fill="#fff">🌾 CasaHarvest</text>
          <text x="480" y="188" textAnchor="middle" fontSize="21" fill="#e7f3ec">De l'eau à la récolte, de la récolte au marché</text>
          <text x="480" y="222" textAnchor="middle" fontSize="20" fill="#e7f3ec">من الماء إلى الحصاد، ومن الحصاد إلى السوق</text>
          <text x="480" y="262" textAnchor="middle" fontSize="16" fill="#cfe9da">Données satellites et officielles · apprentissage automatique · région Casablanca-Settat</text>
        </g>
      )}
    </g>
  );
}

const SC = [SceneRegion, ScenePluie, SceneBarrage, SceneRecolte, ScenePrix, SceneQuestion];

/** Choisit une voix du navigateur pour la langue demandée (fr ou ar), ou null s'il n'y en a pas. */
function voixPour(langue) {
  const vs = typeof window !== "undefined" && window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  return vs.find((v) => v.lang?.toLowerCase().startsWith(langue) && /natural|online|neural/i.test(v.name))
    || vs.find((v) => v.lang?.toLowerCase().startsWith(langue)) || null;
}

export default function FilmProblematique() {
  const synthese = typeof window !== "undefined" && "speechSynthesis" in window;
  const [t, setT] = useState(0);
  const [lecture, setLecture] = useState(false);
  const [langue, setLangue] = useState("fr");
  const [voix, setVoix] = useState(false);
  const [voixOk, setVoixOk] = useState({ fr: true, ar: true });
  const der = useRef(null);
  const parle = useRef(false);
  const dite = useRef(-1);

  const iLigne = Math.max(0, LIGNES.findIndex((l) => t >= l.debut && t < l.fin));
  const ligne = LIGNES[iLigne];

  // les voix du navigateur arrivent parfois après le chargement
  useEffect(() => {
    if (!synthese) return undefined;
    const maj = () => setVoixOk({ fr: !!voixPour("fr"), ar: !!voixPour("ar") });
    maj();
    window.speechSynthesis.addEventListener?.("voiceschanged", maj);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", maj);
  }, [synthese]);

  // horloge : temps réel ; avec la narration, on attend la fin de la phrase avant de passer à la suivante
  useEffect(() => {
    if (!lecture) return undefined;
    der.current = performance.now();
    const id = setInterval(() => {
      const ts = performance.now();
      const dt = Math.min(ts - der.current, 500) / 1000;
      der.current = ts;
      setT((v) => {
        const i = Math.max(0, LIGNES.findIndex((l) => v >= l.debut && v < l.fin));
        if (parle.current && v + dt >= LIGNES[i].fin - 0.02) return v;  // la voix n'a pas fini
        const nv = v + dt;
        if (nv < TOTAL + 2.5) return nv;
        setLecture(false);  // fin : on reste sur l'écran final
        return TOTAL - 0.01;
      });
    }, 40);
    return () => clearInterval(id);
  }, [lecture]);

  // narration : chaque réplique est lue une fois, au moment où elle apparaît
  useEffect(() => {
    if (!synthese) return;
    if (!voix || !lecture) { window.speechSynthesis.cancel(); parle.current = false; dite.current = -1; return; }
    if (dite.current === iLigne) return;
    dite.current = iLigne;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(langue === "ar" ? ligne.ar : ligne.fr);
    const v = voixPour(langue);
    if (v) u.voice = v;
    u.lang = langue === "ar" ? "ar-MA" : "fr-FR";
    u.rate = langue === "ar" ? 0.95 : 1.02;
    u.onend = () => { parle.current = false; };
    u.onerror = () => { parle.current = false; };
    parle.current = true;
    window.speechSynthesis.speak(u);
  }, [iLigne, voix, lecture, langue, synthese, ligne]);

  useEffect(() => () => { if (synthese) window.speechSynthesis.cancel(); }, [synthese]);

  const aller = (nt) => { dite.current = -1; parle.current = false; if (synthese) window.speechSynthesis.cancel(); setT(nt); };

  const k = ligne.scene;
  const b = BORNES[k];
  const p = clamp((t - b.debut) / (b.fin - b.debut));
  const duree = b.fin - b.debut;
  const finale = k === SCENES.length - 1 && p > REP[13];
  // fondu entre les scènes (pas au tout début : l'image d'ouverture sert d'affiche)
  const fondu = finale ? 1 : Math.min(1, k === 0 ? 1 : p / (0.4 / duree), (1 - p) / (0.4 / duree));
  const Sc = SC[k];
  const ar = langue === "ar";

  return (
    <div className="ch-card ch-film overflow-hidden">
      <div className="ch-film-ecran">
        <svg viewBox="0 0 960 400" width="100%" role="img" aria-label="Vidéo de problématique : la sécheresse, les barrages, la récolte et les prix">
          <g opacity={fondu}><Sc p={p} /></g>
        </svg>
        <div className="ch-film-sous-titre" key={iLigne}>
          {ar ? <div className="ar" dir="rtl" lang="ar">{ligne.ar}</div> : <div className="fr">{ligne.fr}</div>}
        </div>
        {!lecture && (
          <button type="button" className="ch-film-gros-play" onClick={() => { if (t >= TOTAL - 0.1) aller(0); setLecture(true); }}
            aria-label="Lire la vidéo">
            <i className={`bi ${t >= TOTAL - 0.1 ? "bi-arrow-counterclockwise" : "bi-play-fill"}`} />
          </button>
        )}
        {synthese && !voix && (
          <button type="button" className="ch-film-son" onClick={() => { setVoix(true); setLecture(true); aller(b.debut); }}>
            <i className="bi bi-volume-up-fill me-1" /> Écouter la narration
          </button>
        )}
      </div>
      <div className="ch-film-barre">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setLecture((v) => !v)} aria-label={lecture ? "Pause" : "Lecture"}>
          <i className={`bi ${lecture ? "bi-pause-fill" : "bi-play-fill"}`} />
        </button>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => { aller(0); setLecture(true); }} aria-label="Recommencer">
          <i className="bi bi-arrow-counterclockwise" />
        </button>
        {synthese && (
          <button type="button" className={`btn btn-sm ${voix ? "btn-primary" : "btn-outline-primary"}`}
            onClick={() => { aller(t); setVoix((v) => !v); }} aria-label={voix ? "Couper la narration" : "Activer la narration"}>
            <i className={`bi ${voix ? "bi-volume-up-fill" : "bi-volume-mute-fill"}`} />
          </button>
        )}
        <div className="btn-group btn-group-sm" role="group" aria-label="Langue des sous-titres et de la narration">
          <button type="button" className={`btn ${!ar ? "btn-primary" : "btn-outline-primary"}`} onClick={() => { aller(t); setLangue("fr"); }}>FR</button>
          <button type="button" className={`btn ${ar ? "btn-primary" : "btn-outline-primary"}`} onClick={() => { aller(t); setLangue("ar"); }}>عربي</button>
        </div>
        <div className="ch-film-progression" onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          aller(clamp((e.clientX - r.left) / r.width) * TOTAL * 0.999);
        }}>
          <div className="ch-film-rempli" style={{ width: `${(Math.min(t, TOTAL) / TOTAL) * 100}%` }} />
          {BORNES.slice(1).map((bo) => <span key={bo.debut} className="ch-film-cran" style={{ left: `${(bo.debut / TOTAL) * 100}%` }} />)}
        </div>
        <span className="small text-secondary text-nowrap">{Math.floor(Math.min(t, TOTAL))} / {Math.round(TOTAL)} s</span>
      </div>
      <div className="ch-film-chapitres">
        {SCENES.map((s, i) => (
          <button type="button" key={s.titre} className={`btn btn-sm ${i === k ? "btn-primary" : "btn-light"}`}
            onClick={() => { aller(BORNES[i].debut + 0.01); setLecture(true); }}>
            {s.icone} {i + 1}. {s.titre}
          </button>
        ))}
        <span className="small text-secondary ms-auto align-self-center">
          {voix && !voixOk[langue] ? "Aucune voix " + (ar ? "arabe" : "française") + " installée sur cet appareil : sous-titres seuls" : "Narration : voix du navigateur"}
        </span>
      </div>
    </div>
  );
}
