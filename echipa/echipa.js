// ── Icoane ────────────────────────────────────────────────
// Definite o singura data aici, nu copiate in fiecare card.
const MAIL_ICON = `<svg xmlns="http://www.w3.org/2000/svg" height="32px" viewBox="0 -960 960 960" width="32px"><path d="M162.87-151.87q-37.78 0-64.39-26.61t-26.61-64.39v-474.26q0-37.78 26.61-64.39t64.39-26.61h634.26q37.78 0 64.39 26.61t26.61 64.39v474.26q0 37.78-26.61 64.39t-64.39 26.61H162.87ZM480-429.72l-317.13-200v386.85h634.26v-386.85L480-429.72Zm0-87.41 317.13-200H162.87l317.13 200ZM162.87-629.72v-87.41 474.26-386.85Z"/></svg>`;

const PHONE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" height="32px" viewBox="0 -960 960 960" width="32px"><path d="M798.48-111.87q-126.44 0-249.87-55.1-123.44-55.1-224.87-156.29Q222.3-424.7 167.21-548.25q-55.1-123.55-55.1-249.99 0-21.35 14.15-35.62 14.15-14.27 35.5-14.27h161.76q19.5 0 33.37 11.53 13.87 11.53 17.31 29.56l25.76 134.97q2.95 19.59-.88 33.22-3.84 13.63-14.71 23.78l-98.44 96.09q19.05 34.37 45.11 66.96 26.07 32.59 58.11 63.63 29.81 29.8 61.42 54.63 31.6 24.83 66.26 44.91l95.67-94.95q11.63-11.4 28.52-16.37 16.89-4.98 34.48-2.03l131.54 27.29q19.03 5.43 30.06 18.44 11.03 13.01 11.03 31.04v163.67q0 21.35-14.27 35.62-14.27 14.27-35.38 14.27Z"/></svg>`;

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
