// ── Versetul zilei pe prima pagina ───────────────────────────
// Datele vin din api/versetul-zilei.php: referinta zilei de la YouVersion
// (ceruta de pe server, deci browserul vizitatorului nu contacteaza alt
// site), textul din Biblia Cornilescu pastrata la noi (api/biblie/).
// Sectiunea e ascunsa in HTML si apare cand exista un verset de afisat
// (de la server sau, daca serverul nu raspunde, unul de proba, PLACEHOLDER).
//
// Sagetile ‹ › (pe desktop jos in dreapta, pe telefon mici, in jurul datei)
// si swipe-ul pe verset arata versetele din ultimele ZILE_IN_URMA zile
// (aceeasi limita ca in api/versetul-zilei.php).
(function () {
  const sectiune = document.getElementById('versetul-zilei');
  if (!sectiune) return;

  const SITE = 'https://sperantaperg.at/#versetul-zilei';
  const ZILE_IN_URMA = 5;
  const TZ = 'Europe/Vienna';

  // Versete de proba, ca sectiunea sa se vada si cand api/versetul-zilei.php
  // nu raspunde (de ex. local, fara PHP): [0] = azi, [1] = ieri etc.
  // Textul e copiat din api/biblie/ (Cornilescu). Pe server, cand merge
  // API-ul, nu se folosesc deloc.
  const bible = cap => `https://www.bible.com/bible/191/${cap}.VDC`;
  const PLACEHOLDER = [
    { referinta: "Ioan 3:16", link_capitol: bible('JHN.3'),
      text: "Fiindcă atât de mult a iubit Dumnezeu lumea, că a dat pe singurul Lui Fiu, pentru ca oricine crede în El să nu piară, ci să aibă viața veșnică." },
    { referinta: "Romani 8:38-39", link_capitol: bible('ROM.8'),
      text: "Căci sunt bine încredințat că nici moartea, nici viața, nici îngerii, nici stăpânirile, nici puterile, nici lucrurile de acum, nici cele viitoare, nici înălțimea, nici adâncimea, nici o altă făptură nu vor fi în stare să ne despartă de dragostea lui Dumnezeu, care este în Isus Hristos, Domnul nostru." },
    { referinta: "Matei 11:28", link_capitol: bible('MAT.11'),
      text: "Veniți la Mine, toți cei trudiți și împovărați, și Eu vă voi da odihnă." },
    { referinta: "Filipeni 4:13", link_capitol: bible('PHP.4'),
      text: "Pot totul în Hristos, care mă întărește." },
    { referinta: "Proverbele 3:5", link_capitol: bible('PRO.3'),
      text: "Încrede-te în Domnul din toată inima ta și nu te bizui pe înțelepciunea ta!" },
    { referinta: "Isaia 41:10", link_capitol: bible('ISA.41'),
      text: "Nu te teme, căci Eu sunt cu tine; nu te uita cu îngrijorare, căci Eu sunt Dumnezeul tău; Eu te întăresc, tot Eu îți vin în ajutor. Eu te sprijin cu dreapta Mea biruitoare." },
  ];

  const $ = id => document.getElementById(id);
  const citat = $('versetCitat');
  const scena = $('versetScena');
  // Doua perechi de sageti: jos in dreapta (desktop) si mici, in jurul
  // datei (telefon); CSS-ul o arata doar pe cea potrivita ecranului
  const prev = [$('versetPrev'), $('versetPrevSus')];
  const next = [$('versetNext'), $('versetNextSus')];
  const data = $('versetData');

  // Ziua de azi in Austria, ca YYYY-MM-DD, si zilele dinainte
  const azi = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  function ziCu(inUrma) {
    const d = new Date(azi + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() - inUrma);
    return d.toISOString().slice(0, 10);
  }
  // „Marți, 16 decembrie”
  function eticheta(zi) {
    const s = new Date(zi + 'T12:00:00Z').toLocaleDateString('ro-RO',
      { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  const versete = {};    // zi -> verset deja primit
  let inUrma = 0;        // 0 = azi, 1 = ieri ...
  let curent = null;     // versetul afisat (pentru share)

  function incarca(n) {
    const zi = ziCu(n);
    if (versete[zi]) return Promise.resolve(versete[zi]);
    const url = 'api/versetul-zilei.php' + (n ? '?zi=' + zi : '');
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(v => (v && v.text && v.referinta ? v : Promise.reject('gol')))
      .catch(() => PLACEHOLDER[n] || Promise.reject('fara verset'))
      .then(v => {
        versete[zi] = v;
        if (!sectiune.hidden) fixeazaInaltimea();
        return v;
      });
  }

  function afiseaza(v, n) {
    curent = v;
    inUrma = n;
    data.textContent = eticheta(ziCu(n));
    data.dateTime = ziCu(n);
    $('versetText').textContent = `„${v.text}”`;
    $('versetReferinta').textContent = v.referinta;
    // Traducerea, afisata mic sub verset. Goala = ascunsa (CSS).
    $('versetCopyright').textContent = v.copyright || '';

    // „Citeste capitolul”: tot capitolul pe bible.com, intr-o fila noua
    const capitol = $('versetCapitol');
    capitol.hidden = !v.link_capitol;
    if (v.link_capitol) capitol.href = v.link_capitol;

    // Sagetile sunt mereu acolo; la capete (azi / 5 zile in urma) sunt inactive.
    prev.forEach(b => { b.disabled = n >= ZILE_IN_URMA; });
    next.forEach(b => { b.disabled = n === 0; });
    sectiune.hidden = false;
  }

  // Inaltimea scenei nu depinde de versetul afisat: e cea a celui mai lung
  // dintre versetele primite (azi + zilele din urma), masurat la latimea de
  // acum. Asa sectiunea nu-si schimba marimea cand schimbi ziua; un verset
  // mai scurt sta centrat pe verticala (CSS). Se recalculeaza la fiecare
  // verset nou primit si cand se schimba latimea ecranului.
  function fixeazaInaltimea() {
    let max = 0;
    Object.keys(versete).forEach(zi => {
      const v = versete[zi];
      const proba = citat.cloneNode(true);
      proba.removeAttribute('id');
      proba.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      proba.className = 'versetul-zilei-citat versetul-zilei-proba';
      proba.setAttribute('aria-hidden', 'true');
      proba.querySelector('.versetul-zilei-text').textContent = `„${v.text}”`;
      proba.querySelector('.versetul-zilei-referinta').textContent = v.referinta;
      scena.appendChild(proba);
      max = Math.max(max, proba.offsetHeight);
      proba.remove();
    });
    scena.style.minHeight = max ? max + 'px' : '';
  }
  let latime = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === latime) return; // pe telefon bara browserului
    latime = window.innerWidth;
    fixeazaInaltimea();
  });

  // Schimbarea zilei, ca la carduri: fara fade, o copie a versetului vechi
  // iese intreaga din scena, iar versetul nou intra in acelasi timp din
  // partea cealalta. Inapoi in timp = spre dreapta. Cine a cerut mai putina
  // miscare in sistem primeste schimbarea pe loc.
  const DURATA = 400; // ca in CSS (.aluneca)
  const faraMiscare = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ocupat = false;
  function mergiLa(n) {
    if (n < 0 || n > ZILE_IN_URMA || n === inUrma || ocupat) return;
    ocupat = true;
    const semn = n > inUrma ? 1 : -1;
    incarca(n)
      .then(v => {
        if (faraMiscare.matches) return afiseaza(v, n);
        const vechi = citat.cloneNode(true);
        vechi.removeAttribute('id');
        vechi.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        vechi.className = 'versetul-zilei-citat versetul-zilei-vechi';
        vechi.setAttribute('aria-hidden', 'true');
        scena.appendChild(vechi);
        afiseaza(v, n);

        // Cat toata latimea scenei, ca versetul sa iasa complet din ea
        const dist = scena.clientWidth;
        citat.style.transform = `translateX(${-semn * dist}px)`;
        void citat.offsetWidth; // pozitiile de start, inainte de tranzitie
        citat.classList.add('aluneca');
        vechi.classList.add('aluneca');
        citat.style.transform = '';
        vechi.style.transform = `translateX(${semn * dist}px)`;
        return new Promise(rez => setTimeout(rez, DURATA)).then(() => {
          vechi.remove();
          citat.classList.remove('aluneca');
        });
      })
      .catch(() => { /* ramane ziua afisata */ })
      .finally(() => { ocupat = false; });
  }

  prev.forEach(b => b.addEventListener('click', () => mergiLa(inUrma + 1)));
  next.forEach(b => b.addEventListener('click', () => mergiLa(inUrma - 1)));

  // Swipe pe telefon, peste verset: degetul spre dreapta = ziua dinainte
  // (versetul pleaca spre dreapta, ca la sageata ‹), spre stanga = spre azi.
  // Conteaza doar o miscare clar orizontala, ca derularea paginii in sus/jos
  // sa nu schimbe ziua din greseala.
  let startX = null, startY = 0;
  scena.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { startX = null; return; }
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  scena.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    mergiLa(dx > 0 ? inUrma + 1 : inUrma - 1);
  }, { passive: true });
  scena.addEventListener('touchcancel', () => { startX = null; }, { passive: true });

  // Share (iconita) deschide meniul de share al telefonului (WhatsApp,
  // Messenger etc.); unde browserul nu are asa ceva, deschide WhatsApp.
  // Mesajul, cu formatarea WhatsApp (*gros*, _cursiv_) si pe randuri:
  //   *Versetul zilei* · 16 decembrie
  //
  //   _„Textul versetului”_
  //   — *Ioan 3:16*
  //
  //   https://sperantaperg.at/#versetul-zilei
  // Linkul e pus de noi in text (nu ca „url” separat), ca sa stea mereu pe
  // randul lui, dupa un rand gol.
  function mesaj() {
    const zi = eticheta(ziCu(inUrma)).replace(/^[^,]+, /, ''); // „16 decembrie”
    return `*Versetul zilei* · ${zi}\n\n_„${curent.text}”_\n— *${curent.referinta}*\n\n${SITE}`;
  }

  $('versetShare').addEventListener('click', async () => {
    if (!curent) return;
    if (navigator.share) {
      try { await navigator.share({ title: 'Versetul zilei', text: mesaj() }); } catch (e) { /* anulat */ }
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(mesaj()), '_blank', 'noopener');
  });

  // Pornire: versetul de azi apare imediat ce soseste (sectiunea apare doar
  // daca exista); zilele trecute se incarca in fundal, ca sagetile si
  // swipe-ul sa le arate fara asteptare.
  incarca(0)
    .then(deAzi => {
      afiseaza(deAzi, 0);
      fixeazaInaltimea();
      for (let n = 1; n <= ZILE_IN_URMA; n++) incarca(n).catch(() => null);
    })
    .catch(() => { /* fara verset: sectiunea ramane ascunsa */ });
})();
