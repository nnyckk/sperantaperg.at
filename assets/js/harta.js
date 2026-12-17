// ── Harta Google de pe /sunt-nou ─────────────────────────────
// Browserul contacteaza Google (GDPR) doar cu acordul vizitatorului:
// - daca a acceptat cookie-urile (acum sau la o vizita anterioara), harta
//   se incarca singura: acordul din banner o acopera si pe ea
//   (cookie.js trimite evenimentul „cookie-acceptat”);
// - altfel, abia cand apasa „Afișează harta”.
(function () {
  const container = document.getElementById("hartaGoogle");
  const buton = document.getElementById("hartaBtn");
  if (!container || !buton) return;

  let incarcata = false;
  function incarcaHarta() {
    if (incarcata) return;
    incarcata = true;
    const iframe = document.createElement("iframe");
    iframe.src = container.dataset.src;
    iframe.title = "Harta: Biserica Speranța Perg, Greiner Straße 2, 4320 Perg";
    iframe.style.border = "0";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy"; // se incarca abia cand ajungi la ea
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    container.replaceChildren(iframe);
  }

  buton.addEventListener("click", incarcaHarta);
  if (localStorage.getItem("cookieConsent") === "accepted") incarcaHarta();
  window.addEventListener("cookie-acceptat", incarcaHarta);
})();
