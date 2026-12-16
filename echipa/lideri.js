// Cardurile de lideri de pe /kids si /hopeyouth, generate din aceeasi sursa
// ca pagina de echipa: /echipa/echipa.json. Un singur loc de actualizat cand
// se schimba un email sau un rol.
//
// Pagina spune pe cine afiseaza printr-un atribut pe container:
//   <div class="leader-wrapper" data-lideri="ion-cuceru, andra-falca"></div>
//
// Se cauta dupa `id`, nu dupa nume: numele afisat se poate schimba oricand
// in JSON fara sa rupa paginile care il cer.
//
// Culorile NU sunt aici: cardul (.card-persoana din layout.css) ia culoarea
// temei paginii (verde pe kids, portocaliu pe hopeyouth), din <html class="tema-...">.

(function () {
  const MAIL_ICON = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M162.87-151.87q-37.78 0-64.39-26.61t-26.61-64.39v-474.26q0-37.78 26.61-64.39t64.39-26.61h634.26q37.78 0 64.39 26.61t26.61 64.39v474.26q0 37.78-26.61 64.39t-64.39 26.61H162.87ZM480-429.72l-317.13-200v386.85h634.26v-386.85L480-429.72Zm0-87.41 317.13-200H162.87l317.13 200ZM162.87-629.72v-87.41 474.26-386.85Z"/></svg>`;

  const PHONE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M798.48-111.87q-126.44 0-249.87-55.1-123.44-55.1-224.87-156.29Q222.3-424.7 167.21-548.25q-55.1-123.55-55.1-249.99 0-21.35 14.15-35.62 14.15-14.27 35.5-14.27h161.76q19.5 0 33.37 11.53 13.87 11.53 17.31 29.56l25.76 134.97q2.95 19.59-.88 33.22-3.84 13.63-14.71 23.78l-98.44 96.09q19.05 34.37 45.11 66.96 26.07 32.59 58.11 63.63 29.81 29.8 61.42 54.63 31.6 24.83 66.26 44.91l95.67-94.95q11.63-11.4 28.52-16.37 16.89-4.98 34.48-2.03l131.54 27.29q19.03 5.43 30.06 18.44 11.03 13.01 11.03 31.04v163.67q0 21.35-14.27 35.62-14.27 14.27-35.38 14.27Z"/></svg>`;

  function esc(str) {
    return (str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderCard(m) {
    const contacte = [
      m.email ? `<a href="mailto:${esc(m.email)}" class="card-persoana-contact" aria-label="Scrie-i lui ${esc(m.nume)}">${MAIL_ICON}</a>` : '',
      m.telefon ? `<a href="tel:${esc(m.telefon)}" class="card-persoana-contact" aria-label="Sună-l pe ${esc(m.nume)}">${PHONE_ICON}</a>` : ''
    ].filter(Boolean).join('');

    return `
      <div class="card-persoana">
        <img src="${esc(m.poza)}" alt="${esc(m.nume)}" loading="lazy" />
        <div class="card-persoana-text">
          <h3>${esc(m.nume)}</h3>
          <p>${esc(m.rol)}</p>
          ${contacte ? `<div class="card-persoana-contacte">${contacte}</div>` : ''}
        </div>
      </div>`;
  }

  const wrapper = document.querySelector('.leader-wrapper[data-lideri]');
  if (!wrapper) return;

  const ceruti = wrapper.dataset.lideri
    .split(',')
    .map(id => id.trim().toLowerCase())
    .filter(Boolean);
  if (!ceruti.length) return;

  fetch('/echipa/echipa.json')
    .then(r => r.json())
    .then(data => {
      // Toti membrii din toate sectiunile, plus pastorul, intr-o singura lista.
      const toti = (data.sectiuni || []).flatMap(s => s.membri || []);
      if (data.pastor) toti.push(data.pastor);

      // Ordinea din `data-lideri` decide ordinea pe pagina, nu cea din JSON.
      const gasiti = ceruti.map(id => {
        const m = toti.find(p => (p.id || '').toLowerCase() === id);
        if (!m) console.warn(`Liderul cu id "${id}" nu exista in echipa.json`);
        return m;
      }).filter(Boolean);

      // Daca niciun nume nu se potriveste, lasam ce e in pagina: mai bine
      // cardurile vechi decat o sectiune goala.
      if (gasiti.length) wrapper.innerHTML = gasiti.map(renderCard).join('');
    })
    .catch(err => console.error('Eroare la încărcarea liderilor:', err));
})();
