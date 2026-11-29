import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const SRC = "/video/casaharvest-problematique.mp4";
const AFFICHE = "/video/affiche-problematique.jpg";

/**
 * Vidéo de présentation du projet (public/video/casaharvest-problematique.mp4, 2 min 38).
 * Petite tuile carrée (même style que les chiffres de la couverture) avec l'image de la vidéo et un bouton lecture ;
 * au clic, la vidéo s'ouvre en plein écran (calque noir sur toute la fenêtre) et démarre. Échap ou ✕ pour fermer.
 */
export default function VideoProjet({ titre = "Agriculture, eau et prix alimentaires au Maroc" }) {
  const [ouvert, setOuvert] = useState(false);
  const video = useRef(null);
  const calque = useRef(null);

  useEffect(() => {
    if (!ouvert) return undefined;
    const echap = (e) => { if (e.key === "Escape") setOuvert(false); };
    document.addEventListener("keydown", echap);
    const ancien = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    video.current?.play().catch(() => {});
    calque.current?.querySelector(".ch-video-fermer")?.focus();
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = ancien; };
  }, [ouvert]);

  return (
    <>
      <button type="button" className="ch-video-tuile" onClick={() => setOuvert(true)} aria-label={`Lire la vidéo : ${titre}`}>
        <span className="fond" style={{ backgroundImage: `url(${AFFICHE})` }} />
        <span className="play"><i className="bi bi-play-fill" /></span>
        <b>Vidéo</b>
        <span className="txt">2 min 38 · la problématique</span>
      </button>
      {ouvert && createPortal(
        <div className="ch-video-calque" ref={calque} role="dialog" aria-modal="true" aria-label={titre}
          onClick={(e) => { if (e.target === e.currentTarget) setOuvert(false); }}>
          <video ref={video} src={SRC} poster={AFFICHE} controls autoPlay playsInline />
          <button type="button" className="ch-video-fermer" onClick={() => setOuvert(false)} aria-label="Fermer la vidéo">
            <i className="bi bi-x-lg" />
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
