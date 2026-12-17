// ── Service worker (aplicatia de pe ecranul principal) ──────────
// Face doar doua lucruri:
//  1. Ii arata browserului ca site-ul poate fi instalat ca aplicatie.
//  2. Cand nu e internet si cineva deschide o pagina, arata offline.html
//     (pagina noastra „Esti offline”) in locul erorii telefonului.
// Restul site-ului (pagini, CSS, JS, poze, API) NU e tinut in cache aici:
// cu internet totul vine de pe server ca pana acum, deci update-urile si
// ?v= merg la fel. Daca schimbi offline.html sau logo-ul, mareste
// versiunea din CACHE, ca telefoanele sa ia varianta noua.
const CACHE = "speranta-offline-v2";
const OFFLINE = "/offline.html";
const FISIERE = [OFFLINE, "/assets/icons/SperantaPerg-FullLogo_Vertical.svg"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FISIERE)).then(() => self.skipWaiting())
  );
});

// Sterge cache-urile vechi (alta versiune)
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(chei => Promise.all(chei.filter(c => c !== CACHE).map(c => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  // Deschiderea unei pagini: intai internetul; daca nu merge, pagina offline
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  // Logo-ul de pe pagina offline (doar daca nu e internet)
  if (req.url.endsWith("/assets/icons/SperantaPerg-FullLogo_Vertical.svg")) {
    event.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
  }
  // Orice altceva: neatins, merge direct la server
});
