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
  const MAIL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`;

  const PHONE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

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
