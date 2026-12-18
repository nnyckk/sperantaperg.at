// ── Fade-in la scroll ────────────────────────────────────────
// Elementele cu .fadeIn si .fadeInDelay primesc clasa .visible cand
// intra in ecran; animatia propriu-zisa e in layout.css.
//
// Varianta veche folosea jQuery si recalcula pozitia fiecarui element la
// fiecare eveniment de scroll. Acum browserul ne anunta singur cand un
// element intra in ecran (IntersectionObserver), fara cost la scroll.
(function () {
  // offset:  cati px trebuie sa urce elementul peste marginea de jos a
  //          ecranului inainte sa apara.
  // stagger: pauza dintre elementele care intra in ecran in acelasi timp,
  //          ca sa apara pe rand, nu toate deodata.
  // Aceleasi valori ca in varianta cu jQuery.
  const TYPES = [
    { selector: ".fadeIn", offset: 130, stagger: 100 },
    { selector: ".fadeInDelay", offset: 60, stagger: 130 },
  ];

  // Browsere foarte vechi: afisam totul direct, fara animatie.
  if (!("IntersectionObserver" in window)) {
    document
      .querySelectorAll(TYPES.map((t) => t.selector).join(","))
      .forEach((el) => el.classList.add("visible"));
    return;
  }

  TYPES.forEach((type) => {
    type.observer = new IntersectionObserver(
      (entries) => {
        let i = 0;
        entries.forEach((entry) => {
          // Ce e inca sub ecran asteapta. Ce e deja deasupra (pagina
          // reincarcata mai jos) apare imediat, ca sa nu ramana goluri
          // cand urci inapoi.
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
          const el = entry.target;
          type.observer.unobserve(el);
          setTimeout(() => el.classList.add("visible"), i++ * type.stagger);
        });
      },
      { rootMargin: `0px 0px -${type.offset}px 0px` }
    );
  });

  function observe(root) {
    TYPES.forEach((type) => {
      if (root.matches(type.selector) && !root.classList.contains("visible")) {
        type.observer.observe(root);
      }
      root
        .querySelectorAll(`${type.selector}:not(.visible)`)
        .forEach((el) => type.observer.observe(el));
    });
  }

  observe(document.body);

  // Unele elemente sunt create mai tarziu din JS (de exemplu cardul de
  // stire de pe prima pagina, generat dupa ce se incarca noutati.json).
  // Le prindem si pe ele, ca sa nu ramana invizibile.
  new MutationObserver((mutations) => {
    mutations.forEach((m) =>
      m.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) observe(node);
      })
    );
  }).observe(document.body, { childList: true, subtree: true });
})();
