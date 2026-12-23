// ── Aplicatia pe ecranul principal (PWA) ────────────────────────
// 1. Inregistreaza service worker-ul (sw.js): fara el site-ul nu poate fi
//    instalat, si tot el arata offline.html cand nu e internet.
// 2. Pe telefon/tableta arata un anunt jos: „Speranta Perg pe telefon”.
//    - Android (Chrome, Edge, Samsung): butonul „Instaleaza” deschide
//      fereastra de instalare a telefonului (evenimentul beforeinstallprompt).
//    - iPhone/iPad: Apple nu permite instalarea din site, deci acelasi buton
//      duce la /instaleaza, pagina cu pasii explicati cu imagini.
// Anuntul apare doar de la a doua vizita, dupa ce s-a raspuns la cookie,
// si nu mai apare 30 de zile dupa ce e inchis. Nu apare deloc daca
// aplicatia e deja instalata sau e deschisa din iconita.
// Ce se tine in browser (localStorage, nu pleaca nicaieri; vezi
// /data-consent): pwaVizite (cate vizite), pwaInchis (cand a fost inchis).
// Stilul: componenta „Anunt aplicatie” din layout.css.
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  const ZILE_PAUZA = 30;
  const instalata =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  const telefon = window.matchMedia("(pointer: coarse) and (max-width: 1025px)").matches;
  if (instalata || !telefon) return;

  // localStorage poate fi blocat (navigare privata pe unele telefoane)
  function citeste(cheie) {
    try { return localStorage.getItem(cheie); } catch (e) { return null; }
  }
  function scrie(cheie, val) {
    try { localStorage.setItem(cheie, val); } catch (e) {}
  }

  // O vizita = o sesiune de browser (numarata o singura data)
  let vizite = parseInt(citeste("pwaVizite") || "0", 10);
  try {
    if (!sessionStorage.getItem("pwaSesiune")) {
      sessionStorage.setItem("pwaSesiune", "1");
      vizite++;
      scrie("pwaVizite", String(vizite));
    }
  } catch (e) {}

  const inchis = parseInt(citeste("pwaInchis") || "0", 10);
  const inPauza = inchis && Date.now() - inchis < ZILE_PAUZA * 24 * 60 * 60 * 1000;
  const raspunsCookie = !!citeste("cookieConsent");
  if (vizite < 2 || inPauza || !raspunsCookie) return;

  const ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // Iconitele Feather (contur, 24x24)
  const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  let anunt = null;

  // continut = tot ce e in card, in afara de butonul de inchidere
  function arata(continut) {
    if (anunt) return;
    anunt = document.createElement("div");
    // Pe iPhone sta mai sus, deasupra barii de jos a Safari
    // (.pwa-anunt-ios in layout.css)
    anunt.className = ios ? "pwa-anunt pwa-anunt-ios" : "pwa-anunt";
    anunt.setAttribute("role", "dialog");
    anunt.setAttribute("aria-label", "Instalează aplicația Speranța Perg");
    anunt.innerHTML = `${continut}
      <button class="pwa-anunt-inchide" type="button" aria-label="Închide">${ICON_X}</button>`;
    document.body.appendChild(anunt);
    anunt.querySelector(".pwa-anunt-inchide").addEventListener("click", () => {
      scrie("pwaInchis", String(Date.now()));
      ascunde();
    });
    // Animatia de intrare: clasa pusa dupa ce elementul e in pagina
    requestAnimationFrame(() => requestAnimationFrame(() => anunt.classList.add("vizibil")));
  }

  function ascunde() {
    if (!anunt) return;
    const el = anunt;
    anunt = null;
    el.classList.remove("vizibil");
    setTimeout(() => el.remove(), 400);
  }

  // Cardul: iconita aplicatiei, textul si butonul „Instaleaza”
  function arataInstaleaza(buton) {
    arata(`
      <img class="pwa-anunt-icon" src="/apple-touch-icon.png" alt="" width="56" height="56" />
      <div class="pwa-anunt-text">
        <strong>Speranța Perg pe telefon</strong>
        <p>Pune site-ul pe ecranul principal al telefonului.</p>
        ${buton}
      </div>`);
    return anunt && anunt.querySelector(".pwa-anunt-instaleaza");
  }

  if (ios) {
    setTimeout(() => {
      const link = arataInstaleaza('<a class="btn pwa-anunt-instaleaza" href="/instaleaza">Instalează</a>');
      if (!link) return;
      // Nu putem afla daca a si instalat-o; pauza de 30 de zile, ca anuntul
      // sa nu-l astepte din nou cand se intoarce de pe pagina cu pasii
      link.addEventListener("click", () => {
        scrie("pwaInchis", String(Date.now()));
        ascunde();
      });
    }, 2500);
    return;
  }

  // Android: browserul spune singur cand se poate instala
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    const cerere = event;
    const buton = arataInstaleaza('<button class="btn pwa-anunt-instaleaza" type="button">Instalează</button>');
    if (!buton) return;
    buton.addEventListener("click", () => {
      cerere.prompt();
      cerere.userChoice.then(r => {
        if (r.outcome !== "accepted") scrie("pwaInchis", String(Date.now()));
        ascunde();
      });
    });
  });

  window.addEventListener("appinstalled", () => {
    scrie("pwaInchis", String(Date.now()));
    ascunde();
  });
})();
