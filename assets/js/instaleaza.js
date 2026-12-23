// ── /instaleaza: pasii de instalare a aplicatiei ────────────────
// Telefonul (iPhone sau Android) e ghicit in <head>, inainte sa se
// deseneze pagina, si sta pe <html data-telefon="...">; CSS-ul arata doar
// pasii lui. Aici sunt butoanele. Pagina nu incarca pwa.js, ca anuntul
// „Speranta Perg pe telefon” sa nu apara si peste pasi.
(() => {
  const radacina = document.documentElement;

  // Butoanele iPhone / Android (se vad doar pe calculator)
  const butoane = document.querySelectorAll("[data-alege]");
  function alege(telefon) {
    radacina.dataset.telefon = telefon;
    butoane.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.alege === telefon)));
  }
  butoane.forEach(b => b.addEventListener("click", () => alege(b.dataset.alege)));
  alege(radacina.dataset.telefon);

  // „Inapoi”: la pagina de unde a venit, in locul in care era. Daca a
  // deschis linkul direct (ex. din WhatsApp), ramane href-ul: prima pagina.
  document.getElementById("instalareInapoi").addEventListener("click", event => {
    if (!document.referrer.startsWith(location.origin + "/") || history.length < 2) return;
    event.preventDefault();
    history.back();
  });

  // Android: cand browserul permite, si un buton care instaleaza direct
  const direct = document.getElementById("instalareDirect");
  let cerere = null;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    cerere = event;
    direct.hidden = false;
  });
  direct.querySelector("button").addEventListener("click", () => {
    if (!cerere) return;
    // Cererea merge o singura data; daca e refuzata, raman pasii
    cerere.prompt();
    cerere = null;
    direct.hidden = true;
  });
  window.addEventListener("appinstalled", () => { direct.hidden = true; });
})();
