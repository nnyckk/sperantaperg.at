// ── Harta Google de pe /sunt-nou ─────────────────────────────
// Harta se incarca abia cand vizitatorul apasa „Afișează harta". Pana
// atunci browserul nu contacteaza Google deloc (GDPR); inainte, iframe-ul
// se incarca singur la scroll, fara niciun acord.
(function () {
  const container = document.getElementById("hartaGoogle");
  const buton = document.getElementById("hartaBtn");
  if (!container || !buton) return;

  buton.addEventListener("click", function () {
    const iframe = document.createElement("iframe");
    iframe.src = container.dataset.src;
    iframe.title = "Harta: Biserica Speranța Perg, Greiner Straße 2, 4320 Perg";
    iframe.style.border = "0";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    container.replaceChildren(iframe);
  });
})();
