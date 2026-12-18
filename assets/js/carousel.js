// ── Galeria foto de pe /hopeyouth si /kids ─────────────────────
// Randul se deruleaza nativ (pe telefon cu degetul, cu scroll-snap), ca
// la predici si la noutati, dar in bucla: dupa ultima poza vine iar prima,
// in ambele directii, si cu sagetile, si cu degetul.
//
// Cum: pozele sunt puse de trei ori la rand (o copie inainte, originalele,
// o copie dupa) si randul porneste de la originale. Cand derularea s-a
// oprit pe o copie, sarim instant cu exact un set mai incolo, pe aceeasi
// poza din originale. Pozele sunt identice, deci saltul nu se vede. Saltul
// se face doar cand randul sta pe loc si degetul nu mai e pe ecran, si nu
// muta nimic in pagina, doar pozitia de derulare.
// Stilul galeriei e in layout.css (componenta „Galerie foto”).
document.querySelectorAll(".gallery-carousel-section").forEach(function (sectiune) {
  const track = sectiune.querySelector(".carousel-track");
  const prev = sectiune.querySelector(".carousel-btn-prev");
  const next = sectiune.querySelector(".carousel-btn-next");
  if (!track) return;
  const originale = [...track.querySelectorAll(".carousel-slide")];
  const n = originale.length;
  if (n < 2) return;

  // Copiile: ascunse pentru cititoarele de ecran, ca pozele sa nu fie
  // anuntate de trei ori
  const copii = () => originale.map(slide => {
    const c = slide.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    c.querySelectorAll("img").forEach(img => { img.alt = ""; });
    return c;
  });
  track.prepend(...copii());
  track.append(...copii());
  const slides = [...track.querySelectorAll(".carousel-slide")];

  // Unde incepe poza i in rand (cu zecimale, ca saltul sa fie exact)
  const x0 = () => slides[0].getBoundingClientRect().left;
  const pozitie = i => slides[i].getBoundingClientRect().left - x0();
  const latimeSet = () => pozitie(n) - pozitie(0);
  // Poza lipita in stanga (cea mai apropiata de pozitia de derulare)
  function indexCurent() {
    const x = track.scrollLeft;
    let cel = 0, dist = Infinity;
    for (let i = 0; i < slides.length; i++) {
      const d = Math.abs(pozitie(i) - x);
      if (d < dist) { dist = d; cel = i; }
    }
    return cel;
  }

  // Salt fara animatie (randul are scroll-behavior: smooth in CSS)
  function sari(left) {
    track.style.scrollBehavior = "auto";
    track.scrollLeft = left;
    track.style.scrollBehavior = "";
  }

  let atinge = false;   // degetul e pe ecran
  let tinta = null;     // poza spre care merge animatia de la sageti

  // Daca randul a ajuns pe o copie, il mutam pe aceeasi poza din originale
  function recentreaza() {
    if (atinge) return;
    const i = indexCurent();
    if (i < n) sari(track.scrollLeft + latimeSet());
    else if (i >= 2 * n) sari(track.scrollLeft - latimeSet());
  }

  // Cand derularea s-a oprit. Unde browserul nu are evenimentul scrollend
  // (Safari mai vechi), asteptam 150ms fara derulare.
  let timer;
  function laOprire() {
    tinta = null;
    recentreaza();
  }
  const programeaza = () => { clearTimeout(timer); timer = setTimeout(laOprire, 150); };
  if ("onscrollend" in window) {
    track.addEventListener("scrollend", laOprire);
  } else {
    track.addEventListener("scroll", programeaza, { passive: true });
  }
  track.addEventListener("touchstart", () => { atinge = true; }, { passive: true });
  const ridica = () => {
    atinge = false;
    if (!("onscrollend" in window)) programeaza();
  };
  track.addEventListener("touchend", ridica, { passive: true });
  track.addEventListener("touchcancel", ridica, { passive: true });

  // Sagetile: cate o poza; la click-uri rapide, fiecare click mai merge una
  function mergi(pas) {
    const de = tinta === null ? indexCurent() : tinta;
    tinta = Math.max(0, Math.min(slides.length - 1, de + pas));
    track.scrollTo({ left: pozitie(tinta), behavior: "smooth" });
  }
  if (prev) prev.addEventListener("click", () => mergi(-1));
  if (next) next.addEventListener("click", () => mergi(1));

  // La redimensionare pozele isi schimba latimea: ramanem pe aceeasi poza
  let timerResize;
  window.addEventListener("resize", () => {
    clearTimeout(timerResize);
    timerResize = setTimeout(() => {
      let i = indexCurent();
      if (i < n) i += n; else if (i >= 2 * n) i -= n;
      sari(pozitie(i));
    }, 150);
  });

  // Pornim de la prima poza din originale
  sari(pozitie(n));
});
