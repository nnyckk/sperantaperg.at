document.addEventListener("DOMContentLoaded", function () {
  const hamburger = document.getElementById("nav-icon-hamburger");
  const navMenu = document.getElementById("nav-menu");
  const navDesktop = document.getElementById("navigationWrapper");
  const mobileBar = document.getElementById("nav-mobile-bar");
  const hamburgerSlot = document.getElementById("nav-hamburger-slot");
  const backdrop = document.getElementById("nav-backdrop");

  // Dual nav: use mobileBar for active state if present (index.html),
  // otherwise fall back to navDesktop (all other pages)
  const activeTarget = mobileBar || navDesktop;

  function closeMenu() {
    hamburger.classList.remove("open");
    navMenu.classList.remove("active");
    activeTarget.classList.remove("active");
    backdrop.classList.remove("active");
    document.documentElement.classList.remove("no-scroll");
  }

  hamburger.addEventListener("click", function () {
    const isOpen = navMenu.classList.contains("active");
    if (isOpen) {
      closeMenu();
    } else {
      this.classList.add("open");
      navMenu.classList.add("active");
      activeTarget.classList.add("active");
      backdrop.classList.add("active");
      document.documentElement.classList.add("no-scroll");
    }
  });

  backdrop.addEventListener("click", closeMenu);

  // Old nav structure only: close when clicking navBar area outside hamburger/drawer/logo
  if (!mobileBar) {
    const logoLink = navDesktop.querySelector(".logo a");
    activeTarget.addEventListener("click", function (e) {
      if (
        navMenu.classList.contains("active") &&
        !hamburger.contains(e.target) &&
        !navMenu.contains(e.target) &&
        !(logoLink && logoLink.contains(e.target))
      ) {
        closeMenu();
      }
    });
    if (logoLink) {
      logoLink.addEventListener("click", function (e) {
        if (navMenu.classList.contains("active")) {
          e.preventDefault();
          closeMenu();
        }
      });
    }
  }

  // Nav shrinks + gets background on scroll
  window.addEventListener("scroll", function () {
    const scrolled = window.scrollY > 80;
    if (navDesktop) navDesktop.classList.toggle("scrolled", scrolled);
    if (mobileBar) mobileBar.classList.toggle("scrolled", scrolled);
    if (hamburgerSlot) hamburgerSlot.classList.toggle("scrolled", scrolled);
  });

  // Inject chevron SVG into dropdown titles
  document.querySelectorAll(".dropdown-title").forEach((title) => {
    const arrow = document.createElement("span");
    arrow.className = "nav-dropdown-arrow";
    arrow.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
    title.appendChild(arrow);
  });

  // Active link highlighting
  const links = document.querySelectorAll("nav a");
  const currentPath = window.location.pathname;
  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (href && (href === "/" ? currentPath === "/" : currentPath.includes(href))) {
      link.classList.add("active");
    }
  });
});

// ── Apasarea pe iPhone / iPad ────────────────────────────────
// Safari aplica stilurile :active (cum arata un link sau un buton cat e
// apasat, vezi CSS-ul) doar daca pagina asculta atingerile. Ascultatorul
// nu face nimic altceva.
document.addEventListener("touchstart", function () {}, { passive: true });

// ── Paginile se deschid mai repede ───────────────────────────
// Cand mouse-ul sta putin pe un link din site (sau degetul apasa pe el),
// browserul cere pagina din timp, iar click-ul o deschide aproape instant
// (Chrome, Edge; celelalte browsere ignora regulile). Nu se cer din timp:
// datele (/api), fisierele din /assets si pozele versetului, descarcarile
// si linkurile care se deschid in alt tab sau in fereastra Church Center.
if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
  const reguli = document.createElement("script");
  reguli.type = "speculationrules";
  reguli.textContent = JSON.stringify({
    prefetch: [
      {
        where: {
          and: [
            { href_matches: "/*" },
            { not: { href_matches: "/api/*" } },
            { not: { href_matches: "/assets/*" } },
            { not: { href_matches: "/versetul-zilei/*" } },
            {
              not: {
                selector_matches:
                  "[download], [target='_blank'], [data-open-in-church-center-modal]",
              },
            },
          ],
        },
        eagerness: "moderate",
      },
    ],
  });
  document.head.appendChild(reguli);
}

// ── Formularele Church Center ────────────────────────────────
// Linkurile cu data-open-in-church-center-modal (din footer, de pe /kids,
// /hopeyouth...) deschid formularul intr-o fereastra peste pagina, pe
// calculator, sau intr-un tab nou, pe telefon. Scriptul Church Center se
// incarca abia cand e nevoie de el (mouse-ul ajunge pe un astfel de link,
// sau primul click), nu pe fiecare pagina. Pe telefon nu se incarca deloc:
// acolo el oricum doar deschide un tab nou, deci facem asta direct.
(function () {
  const LINK =
    "a[href][data-open-in-church-center-modal='true'], a[href*='open-in-church-center-modal=true']";
  const SCRIPT = "https://js.churchcenter.com/modal/v1";
  // Aceeasi regula ca in scriptul lor: telefon/tableta sau pagina fara
  // https => tab nou in loc de fereastra peste pagina
  const TAB_NOU =
    /Tablet|iPad|Mobile|Windows Phone|Lumia|Android|webOS|iPhone|iPod|Blackberry|PlayBook|BB10|Opera Mini|\bCrMo\/|Opera Mobi/i.test(
      navigator.userAgent
    ) || location.protocol !== "https:";
  let incarcare = null;

  function incarcaScriptul() {
    if (!incarcare) {
      incarcare = new Promise(function (gata, eroare) {
        const script = document.createElement("script");
        script.src = SCRIPT;
        script.onload = gata;
        script.onerror = eroare;
        document.head.appendChild(script);
      });
    }
    return incarcare;
  }

  function linkulDin(e) {
    return e.target && e.target.closest ? e.target.closest(LINK) : null;
  }

  // Din timp, ca fereastra sa se deschida fara asteptare la click
  function pregateste(e) {
    if (!TAB_NOU && linkulDin(e)) incarcaScriptul();
  }
  document.addEventListener("pointerover", pregateste, { passive: true });
  document.addEventListener("focusin", pregateste);

  document.addEventListener("click", function (e) {
    const link = linkulDin(e);
    // Odata incarcat, scriptul lor se ocupa singur de click
    if (!link || window.ChurchCenterModal || e.defaultPrevented) return;
    // Ctrl/Cmd/Shift + click, rotita: browserul il deschide cum stie el
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (TAB_NOU) {
      // Ca scriptul lor: tab nou, cu semnul ca formularul vine de pe site
      const adresa = new URL(link.href);
      adresa.searchParams.set("open-in-church-center-modal", "true");
      window.open(adresa.href, "_blank");
      return;
    }
    incarcaScriptul().then(
      function () {
        window.ChurchCenterModal.open(link.href);
      },
      // Scriptul nu s-a putut incarca (fara internet, blocat): formularul
      // se deschide ca pagina obisnuita
      function () {
        location.href = link.href;
      }
    );
  });
})();
