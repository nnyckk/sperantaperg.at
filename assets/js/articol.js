// ── Helpers ──────────────────────────────────────────────
      const CATEGORII_LABEL = {
        anunturi:     'Anunțuri',
        evenimente:   'Evenimente',
        misiuni:      'Misiuni',
        departamente: 'Departamente',
        devotional:   'Devoționale'
      };

      function formatData(dataStr) {
        const d = new Date(dataStr);
        return d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
      }

      const PERSON_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

      // ── Distribuire ────────────────────────────────────────
      // Pe telefon: un buton „Distribuie” care deschide meniul de share al
      // telefonului (WhatsApp, Messenger, SMS...). Pe calculator, unde meniul
      // lipseste sau e sarac: Copiaza linkul, WhatsApp, Facebook. Apar sus
      // in hero si la finalul articolului (stilul in articol.css).
      // Iconite Feather: share (ca la versetul zilei), link, facebook, check;
      // WhatsApp din Tabler.
      const SHARE_ICONS = {
        // Aceeasi iconita ca la „Distribuie” de la versetul zilei (Feather share)
        share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
        link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
        // WhatsApp nu exista in Feather: e iconita brand-whatsapp din Tabler, desenata
        // la fel (contur, 24x24, stroke 2, colturi rotunde), deci se potriveste
        whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>`,
        facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
        check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`
      };
      // Meniul telefonului: doar pe ecrane tactile care il au
      const ARE_MENIU_SHARE = !!navigator.share && window.matchMedia('(pointer: coarse)').matches;

      // Adresa curata a articolului (fara alti parametri din bara de adrese)
      function linkArticol(art) {
        return `${location.origin}/articol.html?id=${art.id}`;
      }

      function shareHtml(art) {
        const url = encodeURIComponent(linkArticol(art));
        const text = encodeURIComponent(`${art.titlu} ${linkArticol(art)}`);
        if (ARE_MENIU_SHARE) {
          return `<button class="articol-share-btn articol-share-principal" type="button" data-share="meniu">${SHARE_ICONS.share}<span>Distribuie</span></button>`;
        }
        return `
          <button class="articol-share-btn articol-share-principal" type="button" data-share="copiaza">${SHARE_ICONS.link}<span>Copiază linkul</span></button>
          <a class="articol-share-btn" href="https://wa.me/?text=${text}" target="_blank" rel="noopener" aria-label="Trimite pe WhatsApp" title="WhatsApp">${SHARE_ICONS.whatsapp}</a>
          <a class="articol-share-btn" href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener" aria-label="Distribuie pe Facebook" title="Facebook">${SHARE_ICONS.facebook}</a>`;
      }

      async function copiazaText(text) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (e) {
          // Rezerva pentru browsere vechi sau fara permisiune
          const t = document.createElement('textarea');
          t.value = text;
          t.setAttribute('readonly', '');
          t.style.position = 'fixed';
          t.style.opacity = '0';
          document.body.appendChild(t);
          t.select();
          let ok = false;
          try { ok = document.execCommand('copy'); } catch (e2) {}
          t.remove();
          return ok;
        }
      }

      // Un singur ascultator pentru toate butoanele (sus si jos)
      function initShare(art) {
        document.addEventListener('click', async e => {
          const btn = e.target.closest('button[data-share]');
          if (!btn) return;
          if (btn.dataset.share === 'meniu') {
            try { await navigator.share({ title: art.titlu, text: art.titlu, url: linkArticol(art) }); } catch (err) { /* anulat */ }
          } else if (btn.dataset.share === 'copiaza') {
            if (!(await copiazaText(linkArticol(art)))) return;
            const eticheta = btn.querySelector('span');
            btn.classList.add('copiat');
            btn.querySelector('svg').outerHTML = SHARE_ICONS.check;
            eticheta.textContent = 'Link copiat';
            clearTimeout(btn._timer);
            btn._timer = setTimeout(() => {
              btn.classList.remove('copiat');
              btn.querySelector('svg').outerHTML = SHARE_ICONS.link;
              eticheta.textContent = 'Copiază linkul';
            }, 2000);
          }
        });
      }

      // ── Eveniment: „Adauga in calendar” ─────────────────────
      // Un articol cu campul „eveniment” in noutati.json primeste, la inceputul
      // textului, un card cu data, ora, locul si butonul de calendar:
      //   "eveniment": { "titlu": "Seara de Colinde",
      //                  "start": "2026-12-20T18:00",
      //                  "sfarsit": "2026-12-20T20:00",   (optional, altfel +2 ore)
      //                  "loc": "..." }                    (optional, altfel biserica)
      // Orele sunt ora Austriei. Cardul apare doar pana se termina evenimentul.
      // Un singur buton, fara alte linkuri sub el. Pe Android deschide Google
      // Calendar (acolo un fisier .ics nu se deschide sigur); pe iPhone si pe
      // calculator descarca un fisier .ics (Calendar, Outlook).
      const LOC_BISERICA = 'Biserica Speranța Perg, Greiner Straße 2, 4320 Perg, Austria';
      const CAL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
      const CLOCK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
      const PIN_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;

      // "2026-12-20T18:00" -> parti (fara fus orar: e ora Austriei)
      function parti(s) {
        const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s || '');
        return m ? { an: +m[1], luna: +m[2], zi: +m[3], ora: +m[4], min: +m[5] } : null;
      }
      const doua = n => String(n).padStart(2, '0');
      // Format pentru calendar: 20261220T180000
      const calData = p => `${p.an}${doua(p.luna)}${doua(p.zi)}T${doua(p.ora)}${doua(p.min)}00`;
      function plusOre(p, ore) {
        const d = new Date(Date.UTC(p.an, p.luna - 1, p.zi, p.ora + ore, p.min));
        return { an: d.getUTCFullYear(), luna: d.getUTCMonth() + 1, zi: d.getUTCDate(), ora: d.getUTCHours(), min: d.getUTCMinutes() };
      }

      function datelEveniment(art) {
        const ev = art.eveniment;
        if (!ev) return null;
        const start = parti(ev.start);
        if (!start) return null;
        const sfarsit = parti(ev.sfarsit) || plusOre(start, 2);
        // Ascuns dupa ce s-a terminat (comparat aproximativ, ora locala a vizitatorului)
        const final = new Date(sfarsit.an, sfarsit.luna - 1, sfarsit.zi, sfarsit.ora, sfarsit.min);
        if (final < new Date()) return null;
        return { titlu: ev.titlu || art.titlu, start, sfarsit, loc: ev.loc || LOC_BISERICA };
      }

      const ESTE_ANDROID = /android/i.test(navigator.userAgent);

      function linkGoogle(art, d) {
        const p = new URLSearchParams({
          action: 'TEMPLATE',
          text: d.titlu,
          dates: `${calData(d.start)}/${calData(d.sfarsit)}`,
          ctz: 'Europe/Vienna',
          location: d.loc,
          details: `${art.titlu}\n${linkArticol(art)}`
        });
        return `https://calendar.google.com/calendar/render?${p}`;
      }

      function fisierIcs(art, d) {
        const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
        const acum = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
        return [
          'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Speranta Perg//Noutati//RO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
          'BEGIN:VEVENT',
          `UID:articol-${art.id}@sperantaperg.at`,
          `DTSTAMP:${acum}`,
          `DTSTART;TZID=Europe/Vienna:${calData(d.start)}`,
          `DTEND;TZID=Europe/Vienna:${calData(d.sfarsit)}`,
          `SUMMARY:${esc(d.titlu)}`,
          `LOCATION:${esc(d.loc)}`,
          `DESCRIPTION:${esc(art.titlu + '\n' + linkArticol(art))}`,
          `URL:${linkArticol(art)}`,
          'END:VEVENT', 'END:VCALENDAR'
        ].join('\r\n');
      }

      function evenimentHtml(art) {
        const d = datelEveniment(art);
        if (!d) return '';
        const data = new Date(d.start.an, d.start.luna - 1, d.start.zi)
          .toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
        const zi = data.charAt(0).toUpperCase() + data.slice(1);
        const ora = `${doua(d.start.ora)}:${doua(d.start.min)}`;
        const locScurt = d.loc === LOC_BISERICA ? 'Greiner Straße 2, Perg' : d.loc;
        return `
          <div class="articol-eveniment fadeIn">
            <div class="articol-eveniment-info">
              <strong>${d.titlu}</strong>
              <span>${CAL_ICON}${zi}</span>
              <span>${CLOCK_ICON}${ora}</span>
              <span>${PIN_ICON}${locScurt}</span>
            </div>
            <div class="articol-eveniment-butoane">
              <button class="btn articol-calendar-btn" type="button">${CAL_ICON}Adaugă în calendar</button>
            </div>
          </div>`;
      }

      function initCalendar(art) {
        const btn = document.querySelector('.articol-calendar-btn');
        const d = datelEveniment(art);
        if (!btn || !d) return;
        btn.addEventListener('click', () => {
          if (ESTE_ANDROID) {
            window.open(linkGoogle(art, d), '_blank', 'noopener');
            return;
          }
          const blob = new Blob([fisierIcs(art, d)], { type: 'text/calendar;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${(d.titlu || 'eveniment').replace(/[^\w\- ]+/g, '').trim() || 'eveniment'}.ics`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        });
      }

      // ── Pasul urmator, in cardul de la final ──────────────────
      // Dupa distribuire, un indemn potrivit articolului. Campul
      // „departament” din noutati.json („kids” / „hopeyouth”) are prioritate;
      // altfel conteaza categoria. Anunturile n-au indemn.
      const PASI = {
        kids:       { text: 'Află mai multe despre lucrarea cu copiii.', buton: 'Speranța Kids', href: '/kids', clasa: 'btn-kids' },
        hopeyouth:  { text: 'Află mai multe despre tinerii noștri.', buton: 'HopeYouth', href: '/hopeyouth', clasa: 'btn-hopeyouth' },
        evenimente: { text: 'Vrei să vii? Te așteptăm cu drag.', buton: 'Planifică o vizită', href: 'https://speranta-perg-420440.churchcenter.com/people/forms/1011198', modal: true },
        misiuni:    { text: 'Vrei să susții lucrarea?', buton: 'Dăruiește', href: '/daruieste', clasa: 'btn-donatie' }
      };

      function pasulUrmatorHtml(art) {
        const p = PASI[art.departament] || PASI[art.categorie];
        if (!p) return '';
        // Textul sus, butonul pe toata latimea dedesubt
        return `
          <div class="articol-pas-urmator">
            <p>${p.text}</p>
            <a class="btn ${p.clasa || ''}" href="${p.href}"${p.modal ? ' data-open-in-church-center-modal="true"' : ''}>${p.buton}</a>
          </div>`;
      }

      const ARROW_ICON = `<span class="noutati-arrow-icon" aria-hidden="true"></span>`;

      function getIdFromUrl() {
        const params = new URLSearchParams(window.location.search);
        return parseInt(params.get('id'));
      }

      // ── Fade observer ─────────────────────────────────────────
      // Acelasi comportament ca effects.js pe restul siteului: elementul
      // apare abia dupa ce a urcat 130px in ecran (altfel fade-ul se termina
      // cat e inca lipit de marginea de jos si nu se observa), iar cele care
      // intra deodata apar pe rand, la 100ms unul de altul.
      // Dupa fade, .ready readuce tranzitia scurta de hover pe carduri
      // (vezi "Aparitia cardurilor" in noutati.css).
      const FADE_OFFSET_PX = 130;
      const FADE_STAGGER_MS = 100;

      const fadeObs = new IntersectionObserver((entries) => {
        let i = 0;
        entries.forEach(e => {
          // Sub ecran: asteapta. Deasupra (pagina reincarcata mai jos): apare.
          if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
          const el = e.target;
          fadeObs.unobserve(el);
          el.addEventListener('transitionend', function onEnd(ev) {
            if (ev.target !== el || ev.propertyName !== 'opacity') return;
            el.classList.add('ready');
            el.removeEventListener('transitionend', onEnd);
          });
          setTimeout(() => el.classList.add('visible'), i++ * FADE_STAGGER_MS);
        });
      }, { rootMargin: `0px 0px -${FADE_OFFSET_PX}px 0px` });

      function observeFade() {
        document.querySelectorAll('.fadeIn:not(.visible), .fadeInDelay:not(.visible)')
          .forEach(el => fadeObs.observe(el));
      }

      // ── Render articol ────────────────────────────────────────
      function renderArticol(art) {
        // Update <title>
        document.title = `${art.titlu} - Biserica Speranța Perg`;

        // Hero
        const hero = document.getElementById('articolHero');
        if (art.poza) {
          // Varianta potrivita ecranului, facuta de noutati/img.php (vezi poze-noutati.js)
          PozeNoutati.fundal(hero, art.poza,
            // Mai deschis sus (sa se vada poza), mai inchis jos, unde e textul
            'linear-gradient(rgba(8,20,27,0.35), rgba(8,20,27,0.85))');
          hero.style.backgroundSize = 'cover';
          hero.style.backgroundPosition = 'center';
        }

        document.getElementById('articolHeroMeta').innerHTML = `
          ${art.nou ? `<span class="noutati-badge-nou badge-new">Nou</span>` : ''}
          <span class="noutati-tag badge-${art.categorie}">${CATEGORII_LABEL[art.categorie] || art.categorie}</span>
        `;
        document.getElementById('articolHeroTitle').textContent = art.titlu;
        document.getElementById('articolHeroAuthor').innerHTML =
          `${PERSON_ICON} ${art.autor} &nbsp;·&nbsp; ${formatData(art.data)}`;

        // Distribuire: sus, sub autor
        const shareSus = document.getElementById('articolShareSus');
        if (shareSus) {
          shareSus.innerHTML = shareHtml(art);
          shareSus.hidden = false;
        }
        initShare(art);

        // Body: `text` may already be HTML, otherwise wrap in <p>
        let bodyHtml = '';
        if (art.text) {
          // If it already contains HTML tags, use it as-is
          if (/<[a-z][\s\S]*>/i.test(art.text)) {
            bodyHtml = art.text;
          } else {
            // Plain text: each blank line becomes a paragraph
            bodyHtml = art.text
              .split(/\n\n+/)
              .map(p => `<p class="paragraph">${p.replace(/\n/g, '<br>')}</p>`)
              .join('');
          }
        } else {
          bodyHtml = `<p class="paragraph">${art.rezumat}</p>`;
        }

        // ── Galerie poze ─────────────────────────────────────
        const poze = Array.isArray(art.poze) ? art.poze.filter(p => p) : [];

        let galerieHtml = '';
        if (poze.length === 1) {
          galerieHtml = `
            <div class="articol-galerie fadeIn">
              <div class="galerie-single">
                <img ${PozeNoutati.attrs(poze[0], 'galerie', 'parinte')} alt="${art.titlu}" loading="eager" decoding="async" />
              </div>
            </div>`;
        } else if (poze.length >= 2) {
          // Miniaturile se fac automat din fiecare poza (noutati/img.php);
          // folderele thumbs/ facute de mana nu mai sunt folosite.
          const thumbsHtml = poze.map((p, i) => `
            <div class="galerie-thumb ${i === 0 ? 'active' : ''}" data-index="${i}">
              <img ${PozeNoutati.attrs(p, 'miniatura', 'nimic')} alt="${art.titlu} ${i+1}" loading="lazy" decoding="async" />
            </div>`).join('');

          galerieHtml = `
            <div class="articol-galerie fadeIn">
              <div class="galerie-stack">
                <div class="galerie-cover" id="galeriecover">
                  <img id="galerieCoverImg" ${PozeNoutati.attrs(poze[0], 'galerie')} alt="${art.titlu}" loading="eager" decoding="async" />
                  <div class="galerie-cover-overlay">
                    <span class="galerie-count-badge">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                      ${poze.length} foto
                    </span>
                    <span class="galerie-open-btn" id="galerieOpenBtn">
                      Vezi toate
                    </span>
                  </div>
                </div>
              </div>
              <div class="galerie-thumbs" id="galerieThumbs">
                ${thumbsHtml}
              </div>
            </div>`;
        }

        document.getElementById('articolContent').innerHTML = `
          ${evenimentHtml(art)}
          <div class="articol-text${art.categorie === 'devotional' ? ' articol-devotional' : ''} fadeIn">
            ${bodyHtml}
          </div>
          ${galerieHtml}
          <div class="articol-footer-meta fadeIn">
            <span class="noutati-tag badge-${art.categorie}">
              ${CATEGORII_LABEL[art.categorie] || art.categorie}
            </span>
            <span class="articol-author-tag">
              ${PERSON_ICON}
              ${art.autor} &nbsp;·&nbsp; ${formatData(art.data)}
            </span>
          </div>
          <div class="articol-share-final fadeIn">
            <p>Ți-a plăcut? Trimite articolul și altora.</p>
            <div class="articol-share articol-share-deschis">${shareHtml(art)}</div>
            ${pasulUrmatorHtml(art)}
          </div>
        `;
        initCalendar(art);

        // La devotionale, trimiterile biblice din <em> si <strong> arata
        // versetul la hover / atingere (versete-tooltip.js). Nu si in
        // <blockquote>: acolo versetul e deja scris langa trimitere.
        if (art.categorie === 'devotional' && window.VerseteTooltip) {
          window.VerseteTooltip(document.querySelector('.articol-text'), 'em:not(blockquote *), strong:not(blockquote *)');
        }

        observeFade();

        // ── Lightbox ──────────────────────────────────────────
        if (poze.length === 0) return;
        let lbIndex = 0;

        if (!document.getElementById('lightbox')) {
          document.body.insertAdjacentHTML('beforeend', `
            <div id="lightbox" aria-modal="true" role="dialog">
              <button class="lb-close" id="lbClose" aria-label="Închide">&#x2715;</button>
              <div class="lb-img-wrap">
                <img id="lbImg" src="" alt="" />
              </div>
              <div class="lb-controls">
                <button class="lb-nav lb-prev" id="lbPrev" aria-label="Anterior">
                  <span aria-hidden="true"></span>
                </button>
                <div class="lb-counter" id="lbCounter"></div>
                <button class="lb-nav lb-next" id="lbNext" aria-label="Următor">
                  <span aria-hidden="true"></span>
                </button>
              </div>
            </div>
          `);
        }

        const lb        = document.getElementById('lightbox');
        const lbImg     = document.getElementById('lbImg');
        const lbCounter = document.getElementById('lbCounter');
        const lbPrev    = document.getElementById('lbPrev');
        const lbNext    = document.getElementById('lbNext');

        function lbShow(index) {
          lbIndex = ((index % poze.length) + poze.length) % poze.length;
          PozeNoutati.mare(lbImg, poze[lbIndex]);
          lbCounter.textContent = (lbIndex + 1) + ' / ' + poze.length;
          lbPrev.style.display = poze.length > 1 ? 'flex' : 'none';
          lbNext.style.display = poze.length > 1 ? 'flex' : 'none';
          lb.classList.add('active');
          document.body.style.overflow = 'hidden';
        }

        function lbClose() {
          lb.classList.remove('active');
          document.body.style.overflow = '';
          document.body.style.pointerEvents = '';
        }

        document.getElementById('lbClose').addEventListener('click', lbClose);
        lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
        lbPrev.addEventListener('click', e => { e.stopPropagation(); lbShow(lbIndex - 1); });
        lbNext.addEventListener('click', e => { e.stopPropagation(); lbShow(lbIndex + 1); });

        document.addEventListener('keydown', e => {
          if (!lb.classList.contains('active')) return;
          if (e.key === 'Escape')     lbClose();
          if (e.key === 'ArrowLeft')  lbShow(lbIndex - 1);
          if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
        });

        let lbTouchX = 0;
        lb.addEventListener('touchstart', e => { lbTouchX = e.touches[0].clientX; }, { passive: true });
        lb.addEventListener('touchend', e => {
          const diff = lbTouchX - e.changedTouches[0].clientX;
          if (Math.abs(diff) > 50) lbShow(lbIndex + (diff > 0 ? 1 : -1));
        });

        // Click pe cover / single — deschide lightbox
        const coverEl = document.getElementById('galeriecover');
        if (coverEl) {
          coverEl.style.cursor = 'zoom-in';
          coverEl.addEventListener('click', () => {
            const active = document.querySelector('.galerie-thumb.active');
            lbShow(active ? parseInt(active.dataset.index) : 0);
          });
        }
        const singleEl = document.querySelector('.galerie-single');
        if (singleEl) {
          singleEl.addEventListener('click', () => lbShow(0));
        }

        // Buton "Vezi toate"
        const openBtn = document.getElementById('galerieOpenBtn');
        if (openBtn) {
          openBtn.addEventListener('click', e => { e.stopPropagation(); lbShow(0); });
        }

        // Thumbnail click — swap cover + mark active
        document.querySelectorAll('.galerie-thumb').forEach(thumb => {
          thumb.addEventListener('click', () => {
            if (thumbStrip._dragging) return;
            const idx = parseInt(thumb.dataset.index);
            const coverImg = document.getElementById('galerieCoverImg');
            if (coverImg) {
              coverImg.style.display = '';
              PozeNoutati.aplica(coverImg, poze[idx], 'galerie');
            }
            document.querySelectorAll('.galerie-thumb').forEach(t => t.classList.remove('active'));
            thumb.classList.add('active');
          });
        });

        // Thumbnail strip: scroll on desktop, drag on mobile
        const thumbStrip = document.getElementById('galerieThumbs');
        if (thumbStrip) {
          // Wrap the strip so it can scroll horizontally
          const wrap = document.createElement('div');
          wrap.className = 'galerie-thumbs-wrap';
          thumbStrip.parentNode.insertBefore(wrap, thumbStrip);
          wrap.appendChild(thumbStrip);

          // Desktop: vertical wheel scrolls horizontally.
          // Normalize deltaY (px/line/page) so every device feels the same.
          thumbStrip.addEventListener('wheel', e => {
            if (e.deltaY === 0) return;
            if (thumbStrip.scrollWidth <= thumbStrip.clientWidth) return;
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? thumbStrip.clientWidth : 1);
            thumbStrip.scrollLeft += e.deltaY * unit;
          }, { passive: false });

          // Mobile: drag touch
          let touchStartX = 0;
          let scrollStartLeft = 0;
          thumbStrip._dragging = false;

          thumbStrip.addEventListener('touchstart', e => {
            touchStartX = e.touches[0].clientX;
            scrollStartLeft = thumbStrip.scrollLeft;
            thumbStrip._dragging = false;
          }, { passive: true });

          thumbStrip.addEventListener('touchmove', e => {
            const dx = touchStartX - e.touches[0].clientX;
            if (Math.abs(dx) > 5) thumbStrip._dragging = true;
            thumbStrip.scrollLeft = scrollStartLeft + dx;
          }, { passive: true });

          thumbStrip.addEventListener('touchend', () => {
            setTimeout(() => { thumbStrip._dragging = false; }, 0);
          });
        }
      }

      // ── Render related card ───────────────────────────────────
      function renderRelatedCard(art) {
        return `
          <article class="noutati-card fadeIn">
            <a href="/articol.html?id=${art.id}" class="noutati-card-link">
              <div class="noutati-card-image">
                ${art.poza ? `<img ${PozeNoutati.attrs(art.poza, 'card')} alt="${art.titlu}" loading="lazy" decoding="async" onload="this.classList.add('loaded')" />` : ''}
                ${art.nou ? `<span class="noutati-badge-nou badge-new">Nou</span>` : ''}
              </div>
              <div class="noutati-card-content">
                <span class="noutati-tag badge-${art.categorie}">${CATEGORII_LABEL[art.categorie] || art.categorie}</span>
                <h3 class="noutati-card-title">${art.titlu}</h3>
                <p class="small-text-light">${PERSON_ICON} ${art.autor} &nbsp;·&nbsp; ${formatData(art.data)}</p>
                <p class="noutati-card-excerpt">${art.rezumat}</p>
                <span class="noutati-link">Citește ${ARROW_ICON}</span>
              </div>
            </a>
          </article>`;
      }

      // ── Render related section ────────────────────────────────
      function renderRelated(currentArt, allArticole) {
        const usedIds = new Set([currentArt.id]);

        // 1. A random article flagged nou:true (if any)
        const nouArticole = allArticole.filter(a => a.nou && !usedIds.has(a.id));
        let nouRandom = null;
        if (nouArticole.length > 0) {
          nouRandom = nouArticole[Math.floor(Math.random() * nouArticole.length)];
          usedIds.add(nouRandom.id);
        }

        // 2. Articles from the same category
        const sameCat = allArticole
          .filter(a => a.categorie === currentArt.categorie && !usedIds.has(a.id))
          .sort((a, b) => new Date(b.data) - new Date(a.data))
          .slice(0, nouRandom ? 2 : 3);
        sameCat.forEach(a => usedIds.add(a.id));

        // 3. Fill up to 3 with the most recent from any category
        const needed = 3 - (nouRandom ? 1 : 0) - sameCat.length;
        const extra = needed > 0
          ? allArticole
              .filter(a => !usedIds.has(a.id))
              .sort((a, b) => new Date(b.data) - new Date(a.data))
              .slice(0, needed)
          : [];

        const related = [...(nouRandom ? [nouRandom] : []), ...sameCat, ...extra];

        if (related.length === 0) return;

        document.getElementById('relatedTitle').textContent = 'Vezi și alte articole';
        document.getElementById('relatedGrid').innerHTML = related.map(renderRelatedCard).join('');
        document.getElementById('relatedSection').style.display = 'block';
        observeFade();
      }

      // ── Error page ────────────────────────────────────────────
      function renderError() {
        document.title = 'Articol negăsit - Biserica Speranța Perg';
        document.getElementById('articolHeroTitle').textContent = 'Articolul nu a fost găsit';
        document.getElementById('articolContent').innerHTML = `
          <div style="text-align:center; padding: 3em 0;">
            <p class="paragraph">Ne pare rău, articolul căutat nu există sau a fost șters.</p>
            <a href="/noutati/" class="btn" style="margin-top:1.5em;">← Înapoi la Noutăți</a>
          </div>`;
        // Fara asta, titlul si mesajul raman invizibile (opacity 0 din .fadeIn)
        observeFade();
      }

      // ── Init ──────────────────────────────────────────────────
      const articleId = getIdFromUrl();

      if (!articleId) {
        renderError();
      } else {
        fetch('/noutati/noutati.json')
          .then(r => r.json())
          .then(data => {
            stingeNouDupaEveniment(data);
            const art = data.find(a => a.id === articleId);
            if (!art) { renderError(); return; }
            renderArticol(art);
            renderRelated(art, data);
          })
          .catch(() => renderError());
      }

      // ── Hamburger ─────────────────────────────────────────────