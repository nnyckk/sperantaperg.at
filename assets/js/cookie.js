// ── Cookie-uri si Google Analytics ───────────────────────────
// Scriptul Google se incarca DOAR dupa acord ("Accept"), pe fiecare pagina
// unde acordul a fost dat. Inainte, gtag.js era inclus direct in <head> pe
// toate paginile, deci browserul contacta Google inainte de acord (si la
// cei care refuzau), iar "config" se apela doar in momentul click-ului pe
// Accept: vizitele urmatoare nu erau masurate deloc.
const GA_ID = "G-KE98B3X7E5";

function pornesteAnalytics() {
  if (window.analyticsPornit) return;
  window.analyticsPornit = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    dataLayer.push(arguments);
  };
  gtag("js", new Date());
  gtag("config", GA_ID);

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
  document.head.appendChild(script);
}

// Bannerul intra si iese lin (tranzitia e in cookie*.css, pe .vizibil).
// La aratare: intai display block, iar .vizibil abia la cadrul urmator,
// altfel browserul sare direct la starea finala, fara tranzitie.
function arataBannerul(banner) {
  banner.style.display = "block";
  requestAnimationFrame(() =>
    requestAnimationFrame(() => banner.classList.add("vizibil"))
  );
}
// La ascundere: se estompeaza, apoi dispare de tot (display none), dupa
// cat tine tranzitia (0.35s)
function ascundeBannerul(banner) {
  banner.classList.remove("vizibil");
  setTimeout(() => {
    banner.style.display = "none";
  }, 350);
}

// Apelat de butoanele Accept / Decline din bannerul de cookie-uri.
function handleCookieConsent(accepted) {
  localStorage.setItem("cookieConsent", accepted ? "accepted" : "refused");
  ascundeBannerul(document.getElementById("cookie-banner"));
  if (accepted) {
    pornesteAnalytics();
    // Pentru ce mai asteapta acordul pe pagina (ex. harta de pe /sunt-nou)
    window.dispatchEvent(new Event("cookie-acceptat"));
  }
}

if (localStorage.getItem("cookieConsent") === "accepted") {
  pornesteAnalytics();
}

window.addEventListener("load", function () {
  if (!localStorage.getItem("cookieConsent")) {
    setTimeout(() => {
      arataBannerul(document.getElementById("cookie-banner"));
    }, 3000); // delay 3 seconds
  }
});
