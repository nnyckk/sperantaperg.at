// ── Noutati pe prima pagina ──────────────────────────────────
// Un rand de carduri sub hero, din stiri/stiri.json: stirea featured
// prima (aceeasi marime, doar cu contur albastru), apoi cele mai noi, cel
// mult NR_STIRI. Sub rand e butonul „Vezi toate stirile”
// (in HTML). Pe telefon randul se trage cu degetul (scroll-snap), pe
// calculator se folosesc sagetile (ca la predici, vezi sermons.js).
(function () {
  const NR_STIRI = 6;
  const CATEGORII_LABEL = {
    anunturi: 'Anunțuri', evenimente: 'Evenimente',
    misiuni: 'Misiuni', departamente: 'Departamente'
  };

  const track = document.getElementById('indexStiriTrack');
  const sectiune = track && track.closest('.index-stiri');
  if (!track) return;

  function formatData(dataStr) {
    return new Date(dataStr).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // Cardurile din rand: acelasi limbaj ca la „Mesaje anterioare” (predici):
  // poza, titlu, eticheta si data, apoi rezumatul scurt. Stirea featured
  // are doar conturul albastru (.index-stiri-card--featured in index.css).
  function card(art, featured) {
    const categorie = CATEGORII_LABEL[art.categorie] || art.categorie;
    return `
      <a class="index-stiri-card${featured ? ' index-stiri-card--featured' : ''}" role="listitem" href="/articol.html?id=${art.id}">
        <span class="index-stiri-img">
          ${art.poza ? `<img ${PozeStiri.attrs(art.poza, 'card', 'parinte')} alt="${art.titlu}" decoding="async" />` : ''}
          <span class="index-stiri-badges">
            ${art.nou ? `<span class="stiri-badge-nou badge-new index-stiri-nou">Nou</span>` : ''}
          </span>
        </span>
        <span class="index-stiri-text">
          <span class="index-stiri-titlu">${art.titlu}</span>
          <span class="index-stiri-meta">
            ${categorie ? `<span class="index-stiri-tag badge-${art.categorie}">${categorie}</span>` : ''}
            <span class="index-stiri-data">${formatData(art.data)}</span>
          </span>
          ${art.rezumat ? `<span class="index-stiri-rezumat">${art.rezumat}</span>` : ''}
        </span>
      </a>`;
  }

  fetch('/stiri/stiri.json')
    .then(r => r.json())
    .then(data => {
      const dupaData = (a, b) => new Date(b.data) - new Date(a.data);
      const principala = data.filter(a => a.featured).sort(dupaData)[0];
      const restul = data.filter(a => a !== principala).sort(dupaData);
      const alese = (principala ? [principala, ...restul] : restul).slice(0, NR_STIRI);
      if (!alese.length) { sectiune.hidden = true; return; }

      // Fara fade pe carduri (ca la predici): tot randul e gata de la inceput,
      // si cand derulezi. Pozele nu sunt lazy din acelasi motiv: sunt putine
      // si sus pe pagina.
      track.innerHTML = alese.map((art, i) => card(art, i === 0 && art === principala)).join('');
      initSageti();
    })
    .catch(() => { sectiune.hidden = true; });

  // Sagetile, ca la predici (sermons.js): un pas = cardul urmator (sau
  // anterior), fara bucla: la capete sageata respectiva se dezactiveaza
  // (gri, din layout.css). Daca toate cardurile incap, sagetile nu apar.
  function initSageti() {
    const sageti = sectiune.querySelector('.index-stiri-arrows');
    const prev = sectiune.querySelector('.index-stiri-prev');
    const next = sectiune.querySelector('.index-stiri-next');
    if (!sageti || !prev || !next) return;

    const max = () => track.scrollWidth - track.clientWidth;
    // Unde incepe fiecare card, masurat de la inceputul randului
    function pozitii() {
      const carduri = [...track.querySelectorAll('.index-stiri-card')];
      const start = carduri.length ? carduri[0].offsetLeft : 0;
      return carduri.map(c => Math.min(c.offsetLeft - start, max()));
    }
    const mergiLa = left => track.scrollTo({ left, behavior: 'smooth' });

    next.addEventListener('click', () => {
      const acum = track.scrollLeft;
      const urm = pozitii().find(p => p > acum + 1);
      mergiLa(urm === undefined ? max() : urm);
    });
    prev.addEventListener('click', () => {
      const acum = track.scrollLeft;
      const ant = pozitii().filter(p => p < acum - 1).pop();
      mergiLa(ant === undefined ? 0 : ant);
    });

    const verifica = () => {
      sageti.hidden = max() <= 1;
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= max() - 1;
    };
    track.addEventListener('scroll', verifica, { passive: true });
    window.addEventListener('resize', verifica);
    verifica();
  }
})();
