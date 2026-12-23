// ── Noutati pe prima pagina ──────────────────────────────────
// Un rand de carduri sub hero, din noutati/noutati.json: stirea featured
// prima (aceeasi marime, doar cu contur albastru), apoi cele mai noi, cel
// mult NR_NOUTATI. Sub rand e butonul „Vezi toate articolele”
// (in HTML). Pe telefon randul se trage cu degetul (scroll-snap), pe
// calculator se folosesc sagetile (ca la predici, vezi sermons.js).
(function () {
  const NR_NOUTATI = 6;
  const CATEGORII_LABEL = {
    anunturi: 'Anunțuri', evenimente: 'Evenimente',
    misiuni: 'Misiuni', departamente: 'Departamente',
    devotional: 'Devoționale'
  };

  const track = document.getElementById('indexNoutatiTrack');
  const sectiune = track && track.closest('.index-noutati');
  if (!track) return;

  function formatData(dataStr) {
    return new Date(dataStr).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // Cardurile din rand: acelasi limbaj ca la „Mesaje anterioare” (predici):
  // poza, titlu, eticheta si data, apoi rezumatul scurt. Stirea featured
  // are doar conturul albastru (.index-noutati-card--featured in index.css).
  function card(art, featured) {
    const categorie = CATEGORII_LABEL[art.categorie] || art.categorie;
    return `
      <a class="index-noutati-card${featured ? ' index-noutati-card--featured' : ''}" role="listitem" href="/articol.html?id=${art.id}">
        <span class="index-noutati-img">
          ${art.poza ? `<img ${PozeNoutati.attrs(art.poza, 'card', 'parinte')} alt="${art.titlu}" decoding="async" />` : ''}
          <span class="index-noutati-badges">
            ${art.nou ? `<span class="noutati-badge-nou badge-new index-noutati-nou">Nou</span>` : ''}
          </span>
        </span>
        <span class="index-noutati-text">
          <span class="index-noutati-titlu">${art.titlu}</span>
          <span class="index-noutati-meta">
            ${categorie ? `<span class="index-noutati-tag badge-${art.categorie}">${categorie}</span>` : ''}
            <span class="index-noutati-data">${formatData(art.data)}</span>
          </span>
          ${art.rezumat ? `<span class="index-noutati-rezumat">${art.rezumat}</span>` : ''}
        </span>
      </a>`;
  }

  fetch('/noutati/noutati.json')
    .then(r => r.json())
    .then(data => {
      stingeNouDupaEveniment(data);
      const dupaData = (a, b) => new Date(b.data) - new Date(a.data);
      const principala = data.filter(a => a.featured).sort(dupaData)[0];
      const restul = data.filter(a => a !== principala).sort(dupaData);
      const alese = (principala ? [principala, ...restul] : restul).slice(0, NR_NOUTATI);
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
    const sageti = sectiune.querySelector('.index-noutati-arrows');
    const prev = sectiune.querySelector('.index-noutati-prev');
    const next = sectiune.querySelector('.index-noutati-next');
    if (!sageti || !prev || !next) return;

    const max = () => track.scrollWidth - track.clientWidth;
    // Unde se opreste randul la fiecare card, masurat de la inceputul lui:
    // putin inaintea cardului, cat scroll-padding-left din index.css, ca in
    // stanga sa se vada o bucatica din cel dinainte
    function pozitii() {
      const carduri = [...track.querySelectorAll('.index-noutati-card')];
      const start = carduri.length ? carduri[0].offsetLeft : 0;
      const bucatica = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      return carduri.map(c => Math.max(0, Math.min(c.offsetLeft - start - bucatica, max())));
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
