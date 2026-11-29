import { useRef, useState } from "react";

/**
 * Vidéo de présentation du projet (fichier public/video/casaharvest-problematique.mp4, 2 min 38).
 * Affichée sur toute la largeur de l'écran, bord à bord.
 * Avant la lecture : une affiche (image de fond) avec un gros bouton lecture ; au clic, la vidéo démarre avec ses contrôles.
 */
export default function VideoProjet({ titre = "Agriculture, eau et prix alimentaires au Maroc", sousTitre = "La problématique de CasaHarvest en 2 min 38" }) {
  const [lance, setLance] = useState(false);
  const video = useRef(null);
  const demarrer = () => {
    setLance(true);
    requestAnimationFrame(() => video.current?.play().catch(() => {}));
  };
  return (
    <div className="ch-video ch-video-pleine overflow-hidden">
      <div className="ch-video-cadre">
        <video ref={video} src="/video/casaharvest-problematique.mp4" poster="/video/affiche-problematique.jpg"
          controls={lance} preload="none" playsInline className={lance ? "" : "invisible"} aria-label={titre} />
        {!lance && (
          <button type="button" className="ch-video-affiche" onClick={demarrer} aria-label={`Lire la vidéo : ${titre}`}
            style={{ backgroundImage: "url(/video/affiche-problematique.jpg)" }}>
            <span className="ch-video-voile" />
            <span className="ch-video-play"><i className="bi bi-play-fill" /></span>
            <span className="ch-video-legende">
              <span className="ch-video-badge"><i className="bi bi-camera-video me-1" />Vidéo · 2 min 38</span>
              <span className="titre">{titre}</span>
              <span className="sous">{sousTitre}</span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
