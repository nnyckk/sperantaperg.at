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

// CREZUL: un singur punct deschis, ceilalti stransi // ce-credem.html; ce-credem.css;
// Textul se desface si se strange lin cu .desface (layout.css), ca lista
// cartilor din /biblia; aici doar se pun si se scot clasele.
const accordionItems = [...document.querySelectorAll(".accordion-item")];

function arataPunctul(item, deschis) {
  item.classList.toggle("active", deschis);
  item.querySelector(".accordion-content").classList.toggle("strans", !deschis);
  item.querySelector(".accordion-title").setAttribute("aria-expanded", String(deschis));
}

// Cat un punct se desface si cel de deasupra se strange, titlul apasat ramane
// pe ecran unde l-ai atins (de). Pe telefon si tableta (bara de sus
// #nav-mobile-bar, pana la 1025px) urca lin, odata cu desfacerea, atat cat sa
// i se vada textul, dar nu mai sus de bara. Se opreste daca atingi sau
// derulezi intre timp.
let miscare = 0; // conteaza doar ultima
function tineLaVedere(title, content, de) {
  const asta = ++miscare;
  const html = document.documentElement;
  const inaltime = content.firstElementChild.scrollHeight;
  let la = de;
  if (window.matchMedia("(max-width: 1025px)").matches) {
    const bara = document.getElementById("nav-mobile-bar").getBoundingClientRect().bottom + 8;
    la = Math.max(Math.min(de, window.innerHeight - title.offsetHeight - inaltime), bara);
  }
  let oprit = false;
  const opreste = () => { oprit = true; };
  window.addEventListener("touchstart", opreste, { once: true, passive: true });
  window.addEventListener("wheel", opreste, { once: true, passive: true });
  html.style.overflowAnchor = "none"; // altfel ar muta si browserul pagina

  const sfarsit = performance.now() + 500; // putin peste --desfacere
  (function pas() {
    if (asta !== miscare) return;
    if (oprit || performance.now() > sfarsit) {
      html.style.overflowAnchor = "";
      window.removeEventListener("touchstart", opreste);
      window.removeEventListener("wheel", opreste);
      return;
    }
    const cat = Math.min(content.getBoundingClientRect().height / inaltime, 1); // cat s-a desfacut
    const delta = title.getBoundingClientRect().top - de - (la - de) * cat;
    if (Math.abs(delta) > 0.5) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    requestAnimationFrame(pas);
  })();
}

accordionItems.forEach((item) => {
  const title = item.querySelector(".accordion-title");
  title.addEventListener("click", () => {
    const deschide = !item.classList.contains("active");
    const de = title.getBoundingClientRect().top;
    accordionItems.forEach((i) => arataPunctul(i, deschide && i === item));
    if (deschide) tineLaVedere(title, item.querySelector(".accordion-content"), de);
  });
});
