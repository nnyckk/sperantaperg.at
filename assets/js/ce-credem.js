//VISION CARD, TAP TO SHOW BIBLE VERSE // ce-credem.html; ce-credem.css;
document.addEventListener("DOMContentLoaded", function () {
  window.toggleOverlay = function (card) {
    document.querySelectorAll(".vision-card").forEach((el) => {
      if (el !== card) el.classList.remove("active");
    });
    card.classList.toggle("active");
  };

  function equalizeCardHeights() {
    const cards = [...document.querySelectorAll(".vision .vision-card")];
    cards.forEach((c) => (c.style.height = ""));
    const max = Math.max(...cards.map((c) => c.getBoundingClientRect().height));
    cards.forEach((c) => (c.style.height = max + "px"));
  }
  window.addEventListener("load", equalizeCardHeights);
  window.addEventListener("resize", equalizeCardHeights);
});

//ACCORDION EFFECT // ce-credem.html; ce-credem.css;
const accordionItems = document.querySelectorAll(".accordion-item");

// Duce titlul deschis sus, sub bara, intr-o singura miscare lina. Daca
// deasupra era deschis alt punct, el se strange in acelasi timp (0.2s in
// CSS) si titlul ar sari; de aceea pozitia se potriveste la fiecare cadru:
// titlul merge pe ecran de unde era pana sub bara, orice s-ar strange
// deasupra. overflow-anchor: none opreste browserul sa mute si el pagina
// cand se strange ceva deasupra (ar fi doua miscari una peste alta).
// Se opreste daca omul atinge sau deruleaza intre timp.
function aducTitlulSus(title) {
  const bara = document.getElementById("nav-mobile-bar");
  const html = document.documentElement;
  const faraMiscare = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURATA = faraMiscare ? 0 : 400;
  const start = title.getBoundingClientRect().top;
  const t0 = performance.now();
  let oprit = false;
  const opreste = () => { oprit = true; };
  window.addEventListener("touchstart", opreste, { once: true, passive: true });
  window.addEventListener("wheel", opreste, { once: true, passive: true });
  html.style.overflowAnchor = "none";

  const gata = () => {
    html.style.overflowAnchor = "";
    window.removeEventListener("touchstart", opreste);
    window.removeEventListener("wheel", opreste);
  };
  const pas = (acum) => {
    if (oprit) return gata();
    const p = DURATA ? Math.min(1, (acum - t0) / DURATA) : 1;
    const usor = 1 - Math.pow(1 - p, 3); // porneste repede, se opreste lin
    const sus = (bara ? bara.getBoundingClientRect().bottom : 0) + 8;
    const dorit = start + (sus - start) * usor;
    const delta = title.getBoundingClientRect().top - dorit;
    if (Math.abs(delta) > 0.5) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    if (p < 1) requestAnimationFrame(pas);
    else gata();
  };
  requestAnimationFrame(pas);
}
accordionItems.forEach((item) => {
  const title = item.querySelector(".accordion-title");
  const content = item.querySelector(".accordion-content");

  title.addEventListener("click", () => {
    const isOpen = item.classList.contains("active");

    // Pe telefon si tableta (bara de sus #nav-mobile-bar, pana la 1025px,
    // ca in nav_footer.css), la deschidere pagina se duce la inceputul
    // punctului deschis: titlul sus, imediat sub bara (altfel textul lung
    // incepea undeva deasupra ecranului). Pe calculator pagina nu se misca.
    if (!isOpen && window.matchMedia("(max-width: 1025px)").matches) aducTitlulSus(title);

    // CLOSE: cel deschis are max-height: none (vezi mai jos); pentru
    // animatie porneste de la inaltimea lui reala in pixeli, apoi spre 0
    accordionItems.forEach((i) => {
      const c = i.querySelector(".accordion-content");
      if (i.classList.contains("active")) {
        c.style.maxHeight = c.scrollHeight + "px";
        void c.offsetHeight; // pozitia de start, inainte de tranzitie
      }
      i.classList.remove("active");
      c.style.maxHeight = null;
    });

    // OPEN IF IT IS CLOSED: se deschide pana la inaltimea textului, apoi
    // ramane fara limita (none), ca sa nu taie textul daca se schimba
    // inaltimea dupa aceea (fontul incarcat mai tarziu, rotirea ecranului)
    if (!isOpen) {
      item.classList.add("active");
      content.style.maxHeight = content.scrollHeight + "px";
      const fixeaza = (e) => {
        if (e.target !== content || e.propertyName !== "max-height") return;
        content.removeEventListener("transitionend", fixeaza);
        if (item.classList.contains("active")) content.style.maxHeight = "none";
      };
      content.addEventListener("transitionend", fixeaza);
    }
  });
});
// Punctul deschis de la inceput (Biblia): fara limita de inaltime. Inainte
// primea inaltimea masurata la incarcare, cand fontul Montserrat inca nu
// sosise; cu fontul, textul crestea si ultimele randuri erau taiate.
document.querySelectorAll(".accordion-item.active .accordion-content").forEach((c) => {
  c.style.maxHeight = "none";
});
