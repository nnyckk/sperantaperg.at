// ── Icoane ────────────────────────────────────────────────
// Definite o singura data aici, nu copiate in fiecare card.
const MAIL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`;

const PHONE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

// Numele ajung in atributul alt="", rolurile in text. Datele vin dintr-un
// fisier pe care il edităm noi, dar escapam oricum ca o ghilimea dintr-un
// nume sa nu poata rupe markup-ul.
function esc(str) {
  return (str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ── Randare card ──────────────────────────────────────────
// Toate cardurile sunt intunecate; doar blocul pastorului ramane deschis.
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

// ── Randare sectiune ──────────────────────────────────────
function renderSectiune(sec) {
  const membri = sec.membri.filter(m => m.activ !== false);
  if (!membri.length) return '';

  return `
    <section class="spiritual-lead big-container dark" id="${esc(sec.id)}">
      <div class="container team-title-container">
        <div class="text-headline team-title">
          <h2 class="title">${esc(sec.titlu)}</h2>
        </div>
      </div>
      <div class="container">
        <div class="grid-item spiritual-grid">
          ${membri.map(renderCard).join('')}
        </div>
      </div>
    </section>`;
}

// ── Randare pastor ────────────────────────────────────────
// Blocul lui are alt layout decat cardurile: poza mare, biografie pe
// paragrafe si contacte cu alta clasa.
function renderPastor(p) {
  const bio = (Array.isArray(p.bio) ? p.bio : [p.bio])
    .filter(Boolean)
    .map(par => `<p class="paragraph">${esc(par)}</p>`)
    .join('');

  const contacte = [
    p.email ? `<p><a href="mailto:${esc(p.email)}" class="email-pastor" aria-label="Scrie-i pastorului">${MAIL_ICON}</a></p>` : '',
    p.telefon ? `<p><a href="tel:${esc(p.telefon)}" class="email-pastor" aria-label="Sună pastorul">${PHONE_ICON}</a></p>` : ''
  ].filter(Boolean).join('');

  return `
    <section class="pastor big-container light">
      <div class="container">
        <div class="container-item-wrapper">
          <div class="container-item" id="pastor-container">
            <div class="image-cell" id="pastor-img">
              <img src="${esc(p.poza)}" alt="${esc(p.rol)} ${esc(p.nume)}" loading="lazy" />
            </div>
          </div>
          <div class="container-item" id="pastor-text">
            <div class="pastor-title">
              <span class="subtitle">${esc(p.nume)}</span>
              <h2 class="title">${esc(p.rol)}</h2>
            </div>
            <div>${bio}</div>
            ${contacte ? `<div class="pastor-contact-items">${contacte}</div>` : ''}
          </div>
        </div>
      </div>
    </section>`;
}

// ── Incarcare ─────────────────────────────────────────────
fetch('/echipa/echipa.json')
  .then(r => r.json())
  .then(data => {
    const root = document.getElementById('echipaRoot');
    root.innerHTML =
      (data.pastor ? renderPastor(data.pastor) : '') +
      (data.sectiuni || []).map(renderSectiune).join('');
  })
  .catch(err => {
    console.error('Eroare la încărcarea echipei:', err);
    const root = document.getElementById('echipaRoot');
    root.innerHTML = `
      <section class="big-container light">
        <div class="container">
          <h2 class="title">Nu am putut încărca echipa</h2>
          <p class="paragraph">Verifică conexiunea și reîncarcă pagina.</p>
        </div>
      </section>`;
  });
