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

      const PERSON_ICON = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

      const ARROW_ICON = `<span class="noutati-arrow-icon" aria-hidden="true"></span>`;

      // ── Render featured ───────────────────────────────────────
      function renderFeatured(art) {
        return `
          <div class="noutati-featured fadeIn" data-category="${art.categorie}" data-id="${art.id}">
            <div class="noutati-featured-image">
              ${art.poza ? `<img ${PozeNoutati.attrs(art.poza, 'cardMare')} alt="${art.titlu}" loading="eager" fetchpriority="high" decoding="async" onload="this.classList.add('loaded')" />` : ''}
              ${art.nou ? `<span class="noutati-badge-nou badge-new">Nou</span>` : ''}
            </div>
            <div class="noutati-featured-content">
              <span class="noutati-tag badge-${art.categorie}">${CATEGORII_LABEL[art.categorie] || art.categorie}</span>
              <h2 class="subtitle">${art.titlu}</h2>
              <p class="small-text-light">${PERSON_ICON} ${art.autor} &nbsp;·&nbsp; ${formatData(art.data)}</p>
              <p class="paragraph">${art.rezumat}</p>
              <a href="/articol.html?id=${art.id}" class="btn">Citește mai mult</a>
            </div>
          </div>`;
      }

      // ── Render card ───────────────────────────────────────────
      function renderCard(art) {
        return `
          <article class="noutati-card fadeIn" data-category="${art.categorie}" data-id="${art.id}">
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

      // ── State ─────────────────────────────────────────────────
      const CARDS_PER_PAGE = 6;
      let allArticole = [];
      let filteredArticole = [];
      let visibleCount = CARDS_PER_PAGE;

      // Cautarea ignora diacriticele: "craciun" gaseste "Crăciun".
      // NFD desparte litera de semn, apoi taiem semnele (U+0300-U+036F).
      // ș/ț apar si cu sedila (U+0219/U+021B vs U+015F/U+0163) in functie
      // de cine a scris textul, asa ca le unificam inainte.
      function normalize(str) {
        return (str || '')
          .replace(/[șş]/g, 's')
          .replace(/[țţ]/g, 't')
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase()
          .trim();
      }

      // ── Elemente refolosite ───────────────────────────────────
      // Fiecare card se construieste o singura data si apoi doar se muta,
      // se scoate sau se pune inapoi in pagina. Inainte, la fiecare litera
      // tastata in cautare, toate cardurile erau refacute de la zero: porneau
      // din nou invizibile, refaceau fade-ul si isi reafisau pozele, asa ca
      // lista clipea. Un card refolosit isi pastreaza starea (vizibil, poza
      // incarcata); doar cardurile aparute prima oara fac fade-ul.
      const carduriCreate = new Map();
      const featuredCreate = new Map();

      function dinHtml(html) {
        const tpl = document.createElement('template');
        tpl.innerHTML = html.trim();
        return tpl.content.firstElementChild;
      }

      function elementCard(art) {
        if (!carduriCreate.has(art.id)) carduriCreate.set(art.id, dinHtml(renderCard(art)));
        return carduriCreate.get(art.id);
      }

      function elementFeatured(art) {
        if (!featuredCreate.has(art.id)) featuredCreate.set(art.id, dinHtml(renderFeatured(art)));
        return featuredCreate.get(art.id);
      }

      // Aduce containerul la exact lista `elemente`, in ordine, atingand
      // doar ce s-a schimbat (cele deja la locul lor nu se misca deloc).
      function afiseaza(container, elemente) {
        elemente.forEach((el, i) => {
          if (container.children[i] !== el) {
            container.insertBefore(el, container.children[i] || null);
          }
        });
        while (container.children.length > elemente.length) {
          container.lastElementChild.remove();
        }
      }

      // ── Render page ───────────────────────────────────────────
      function renderPage() {
        const activeFilter = document.querySelector('.filter-btn.active').dataset.filter;
        // Cuvintele se cauta independent, deci ordinea nu conteaza:
        // "picnic copii" gaseste si "copiii ... la picnic".
        const termenBrut = document.getElementById('searchInput').value.trim();
        const cuvinte = normalize(termenBrut)
          .split(/\s+/)
          .filter(Boolean);

        filteredArticole = allArticole.filter(art => {
          const matchCat = activeFilter === 'toate' || art.categorie === activeFilter;
          const haystack = normalize(
            `${art.titlu} ${art.rezumat} ${art.autor}`
          );
          const matchTerm = cuvinte.every(c => haystack.includes(c));
          return matchCat && matchTerm;
        });

        // Featured: cel mai recent articol cu featured:true
        const featured = filteredArticole
          .filter(a => a.featured)
          .sort((a, b) => new Date(b.data) - new Date(a.data))[0];
        afiseaza(document.getElementById('noutatiFeatured'),
          featured ? [elementFeatured(featured)] : []);

        // Cards: toate articolele care NU sunt featured-ul ales (inclusiv alte featured:true)
        const cards = filteredArticole.filter(a => a !== featured);
        const toShow = cards.slice(0, visibleCount);
        afiseaza(document.getElementById('noutatiGrid'), toShow.map(elementCard));

        // Load more button
        document.getElementById('loadMoreBtn').style.display =
          cards.length > visibleCount ? 'inline-block' : 'none';

        // No results — mesaj potrivit cu ce a cauzat lipsa rezultatelor
        const noRes = document.getElementById('noResults');
        noRes.style.display = filteredArticole.length === 0 ? 'block' : 'none';
        if (filteredArticole.length === 0) {
          renderNoResults(cuvinte.length ? termenBrut : '', activeFilter);
        }

        // Re-observe new elements for fade-in
        document.querySelectorAll('.fadeIn:not(.visible)').forEach(el => fadeObs.observe(el));
      }

      // ── Stare goală ───────────────────────────────────────────
      // Trei cazuri, fiecare cu iesirea lui: cautare fara rezultate,
      // categorie goala, sau combinatia dintre ele.
      function renderNoResults(termen, filtru) {
        const titlu = document.getElementById('noResultsTitle');
        const text  = document.getElementById('noResultsText');
        const reset = document.getElementById('noResultsReset');
        const categorie = CATEGORII_LABEL[filtru] || '';
        const areFiltru = filtru !== 'toate';

        if (termen && areFiltru) {
          titlu.textContent = `Niciun rezultat pentru „${termen}”`;
          text.textContent  = `Nu am găsit nimic în categoria ${categorie}. Încearcă să cauți în toate articolele.`;
          reset.textContent = 'Caută în toate categoriile';
          reset.hidden = false;
          reset.dataset.action = 'filtru';
        } else if (termen) {
          titlu.textContent = `Niciun rezultat pentru „${termen}”`;
          text.textContent  = 'Verifică scrierea sau încearcă un cuvânt mai scurt.';
          reset.textContent = 'Șterge căutarea';
          reset.hidden = false;
          reset.dataset.action = 'cautare';
        } else if (areFiltru) {
          titlu.textContent = `Încă niciun articol la ${categorie}`;
          text.textContent  = 'Revino în curând! Publicăm constant noutăți.';
          reset.textContent = 'Vezi toate articolele';
          reset.hidden = false;
          reset.dataset.action = 'filtru';
        } else {
          titlu.textContent = 'Niciun articol deocamdată';
          text.textContent  = 'Revino în curând! Publicăm constant noutăți.';
          reset.hidden = true;
        }
      }

      // ── Fade-in observer ──────────────────────────────────────
      // Acelasi comportament ca effects.js pe restul siteului: elementul
      // apare abia dupa ce a urcat 130px in ecran (altfel fade-ul se termina
      // cat e inca lipit de marginea de jos si nu se observa), iar cele care
      // intra deodata apar pe rand, la 100ms unul de altul.
      // Dupa ce s-a terminat fade-ul, .ready readuce tranzitia scurta de
      // hover (vezi noutati.css).
      const FADE_OFFSET_PX = 130;
      const FADE_STAGGER_MS = 100;

      function markReady(el) {
        el.addEventListener('transitionend', function onEnd(ev) {
          if (ev.target !== el || ev.propertyName !== 'opacity') return;
          el.classList.add('ready');
          el.removeEventListener('transitionend', onEnd);
        });
      }

      const fadeObs = new IntersectionObserver((entries) => {
        let i = 0;
        entries.forEach(e => {
          // Sub ecran: asteapta. Deasupra (pagina reincarcata mai jos): apare.
          if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
          const el = e.target;
          fadeObs.unobserve(el);
          markReady(el);
          setTimeout(() => el.classList.add('visible'), i++ * FADE_STAGGER_MS);
        });
      }, { rootMargin: `0px 0px -${FADE_OFFSET_PX}px 0px` });

      document.querySelectorAll('.fadeInDelay').forEach(el => fadeObs.observe(el));

      // ── Load JSON ─────────────────────────────────────────────
      fetch('/noutati/noutati.json')
        .then(r => r.json())
        .then(data => {
          // Sort by date descending (newest first)
          stingeNouDupaEveniment(data);
          allArticole = data.sort((a, b) => new Date(b.data) - new Date(a.data));
          renderPage();
        })
        .catch(err => {
          console.error('Eroare la încărcarea știrilor:', err);
          document.getElementById('noResults').style.display = 'block';
          document.getElementById('noResultsTitle').textContent =
            'Nu am putut încărca știrile';
          document.getElementById('noResultsText').textContent =
            'Verifică conexiunea și reîncarcă pagina.';
          document.getElementById('noResultsReset').hidden = true;
          document.getElementById('loadMoreBtn').style.display = 'none';
        });

      // ── Filters ───────────────────────────────────────────────
      // Pe mobil bara de filtre e scrollabila orizontal: aduce in vedere
      // butonul apasat daca e taiat de marginea ecranului.
      function scrollFilterIntoView(btn) {
        const bar = document.querySelector('.filter-buttons');
        if (!bar || bar.scrollWidth <= bar.clientWidth) return;

        const barRect = bar.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        const margin = 12;

        let delta = 0;
        if (btnRect.left < barRect.left + margin) {
          delta = btnRect.left - barRect.left - margin;
        } else if (btnRect.right > barRect.right - margin) {
          delta = btnRect.right - barRect.right + margin;
        }
        if (delta) bar.scrollBy({ left: delta, behavior: 'smooth' });
      }

      // Daca rezultatele au ramas deasupra ecranului (ai filtrat de jos din
      // pagina), urca inapoi la lista ca sa se vada primul articol.
      function scrollResultsIntoView() {
        const section = document.querySelector('.noutati-grid-section');
        const bar = document.querySelector('.noutati-filter-bar');
        if (!section) return;

        // Bara de filtre e sticky sub nav; scade-le inaltimea ca primul
        // articol sa nu ramana ascuns sub ele.
        const barH = bar ? bar.getBoundingClientRect().height : 0;
        const navH = bar ? parseFloat(getComputedStyle(bar).top) || 0 : 0;
        const target = section.getBoundingClientRect().top + window.scrollY - barH - navH;

        if (window.scrollY > target) {
          window.scrollTo({ top: Math.max(target, 0), behavior: 'smooth' });
        }
      }

      document.querySelectorAll('.filter-btn').forEach(btn =>
        btn.addEventListener('click', () => {
          document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          scrollFilterIntoView(btn);
          visibleCount = CARDS_PER_PAGE;
          renderPage();
          scrollResultsIntoView();
        })
      );

      const searchInput = document.getElementById('searchInput');

      searchInput.addEventListener('input', () => {
        visibleCount = CARDS_PER_PAGE;
        renderPage();
      });

      // Daca incepi sa scrii cand esti jos in pagina, urca la lista ca sa
      // vezi rezultatele pe masura ce tastezi. Pe mobil tastatura se deschide
      // tot acum si redimensioneaza viewport-ul, asa ca lasam un cadru ca
      // pozitia sa se aseze inainte de a calcula unde derulam.
      searchInput.addEventListener('focus', () => {
        setTimeout(scrollResultsIntoView, 150);
      });

      // Butonul din starea goală: scoate constrângerea care a golit lista.
      document.getElementById('noResultsReset').addEventListener('click', (e) => {
        if (e.currentTarget.dataset.action === 'cautare') {
          searchInput.value = '';
        } else {
          document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          const toate = document.querySelector('.filter-btn[data-filter="toate"]');
          if (toate) {
            toate.classList.add('active');
            scrollFilterIntoView(toate);
          }
        }
        visibleCount = CARDS_PER_PAGE;
        renderPage();
      });

      // ── Load more ─────────────────────────────────────────────
      document.getElementById('loadMoreBtn').addEventListener('click', () => {
        visibleCount += CARDS_PER_PAGE;
        renderPage();
      });

      // ── Bara de filtre, lipita sub meniu ──────────────────────
      // Sta lipita (sticky) chiar sub bara de sus si primeste .compact (o
      // umbra) cand s-a lipit. Inaltimea meniului se masoara doar la
      // incarcare si la redimensionare, iar lipirea o anunta browserul
      // (IntersectionObserver): la scroll nu se mai calculeaza nimic.
      const filterBar = document.querySelector('.noutati-filter-bar');
      const nav = document.getElementById('navigationWrapper');
      const mobileBar = document.getElementById('nav-mobile-bar');
      let navHeight = -1;
      let observatorBara = null;

      // Pe calculator meniul se micsoreaza dupa primii pasi de scroll
      // (.scrolled, navigation.js), iar bara de filtre ajunge sus abia dupa
      // aceea: o lipim sub meniul mic. Il masuram in starea mica, fara
      // tranzitie, ca sa iasa direct marimea finala.
      function masoaraMeniul() {
        if (getComputedStyle(mobileBar).display !== 'none') {
          return mobileBar.getBoundingClientRect().height;
        }
        const eraMic = nav.classList.contains('scrolled');
        nav.style.transition = 'none';
        nav.classList.add('scrolled');
        const inaltime = nav.getBoundingClientRect().height;
        if (!eraMic) nav.classList.remove('scrolled');
        nav.getBoundingClientRect(); // inapoi tot fara tranzitie
        nav.style.transition = '';
        return inaltime;
      }

      function aseazaBaraDeFiltre() {
        const inaltime = masoaraMeniul();
        if (inaltime === navHeight) return;
        navHeight = inaltime;
        filterBar.style.top = navHeight + 'px';

        // Lipita, bara sta la navHeight: linia de 1px de sub meniu o taie,
        // deci nu se mai vede intreaga (ratio < 1). Jos pe ecran nu e taiata
        // de linia de sus, de aici verificarea pozitiei.
        if (observatorBara) observatorBara.disconnect();
        const linie = Math.ceil(navHeight) + 1;
        observatorBara = new IntersectionObserver(([e]) => {
          filterBar.classList.toggle('compact',
            e.intersectionRatio < 1 && e.boundingClientRect.top < linie);
        }, { rootMargin: `-${linie}px 0px 0px 0px`, threshold: 1 });
        observatorBara.observe(filterBar);
      }

      aseazaBaraDeFiltre();
      window.addEventListener('resize', aseazaBaraDeFiltre);
      // Logo-ul si fonturile pot schimba putin inaltimea meniului
      window.addEventListener('load', aseazaBaraDeFiltre);
      if (document.fonts) document.fonts.ready.then(aseazaBaraDeFiltre);
