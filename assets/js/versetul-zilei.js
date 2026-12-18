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

  // Linkul din mesaj (+ ziua, /verset/2026-12-18): o pagina mica
  // (versetul-zilei.php, prin .htaccess) cu previzualizarea, adica poza zilei
  // cu versetul, care trimite imediat la versetul de pe prima pagina
  const SITE = 'https://sperantaperg.at/verset/';
  const ZILE_IN_URMA = 5;
  const TZ = 'Europe/Vienna';

  // Versete de proba, ca sectiunea sa se vada si cand api/versetul-zilei.php
  // nu raspunde (de ex. local, fara PHP): [0] = azi, [1] = ieri etc.
  // Textul e copiat din api/biblie/ (Cornilescu). Pe server, cand merge
  // API-ul, nu se folosesc deloc.
  const bible = ref => `biblia.html?${ref}`;
  const PLACEHOLDER = [
    { referinta: "Ioan 3:16", link_capitol: bible('c=JHN.3&v=16'),
      text: "Fiindcă atât de mult a iubit Dumnezeu lumea, că a dat pe singurul Lui Fiu, pentru ca oricine crede în El să nu piară, ci să aibă viața veșnică." },
    { referinta: "Romani 8:38-39", link_capitol: bible('c=ROM.8&v=38-39'),
      text: "Căci sunt bine încredințat că nici moartea, nici viața, nici îngerii, nici stăpânirile, nici puterile, nici lucrurile de acum, nici cele viitoare, nici înălțimea, nici adâncimea, nici o altă făptură nu vor fi în stare să ne despartă de dragostea lui Dumnezeu, care este în Isus Hristos, Domnul nostru." },
    { referinta: "Matei 11:28", link_capitol: bible('c=MAT.11&v=28'),
      text: "Veniți la Mine, toți cei trudiți și împovărați, și Eu vă voi da odihnă." },
    { referinta: "Filipeni 4:13", link_capitol: bible('c=PHP.4&v=13'),
      text: "Pot totul în Hristos, care mă întărește." },
    { referinta: "Proverbele 3:5", link_capitol: bible('c=PRO.3&v=5'),
      text: "Încrede-te în Domnul din toată inima ta și nu te bizui pe înțelepciunea ta!" },
    { referinta: "Isaia 41:10", link_capitol: bible('c=ISA.41&v=10'),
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

    // „Citeste capitolul”: tot capitolul in cititorul nostru (/biblia)
    const capitol = $('versetCapitol');
    capitol.hidden = !v.link_capitol;
    if (v.link_capitol) capitol.href = v.link_capitol;
    // In meniul ⋯, „Descarca versetul cu poza” (poza zilei 1350x1920). La
    // versetele de proba (local, fara PHP, sau cand serverul nu raspunde)
    // poza nu exista: descarcarea ramane in meniu, estompata si fara efect.
    const descarca = $('versetDescarca');
    descarca.href = `/versetul-zilei/${ziCu(n)}-portret.jpg`;
    descarca.download = `versetul-zilei-${ziCu(n)}.jpg`;
    if (v.data) descarca.removeAttribute('aria-disabled');
    else descarca.setAttribute('aria-disabled', 'true');

    pregatestePoza(); // poza noii zile, pentru share, daca butoanele sunt pe ecran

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
  // Cat se deplaseaza un verset ca sa iasa din scena: toata latimea ei plus
  // un gol, ca versetul care pleaca si cel care vine sa nu se lipeasca
  function distanta() {
    const lat = scena.clientWidth;
    return lat + Math.max(64, Math.round(lat * 0.2));
  }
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

        const dist = distanta();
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

  // Swipe pe telefon/tableta, peste verset: versetul urmeaza degetul (ca
  // cardurile din noutati), iar ziua vecina intra din partea cealalta.
  // Degetul spre dreapta = ziua dinainte (ca sageata ‹), spre stanga = spre
  // azi. La ridicarea degetului: daca a mers destul (un sfert din latime)
  // sau repede, se trece la ziua aceea; altfel versetul revine la loc. La
  // capete (azi / 5 zile in urma) versetul se misca doar putin, ca un
  // elastic. Conteaza doar o miscare clar orizontala; derularea paginii in
  // sus/jos ramane a browserului (touch-action: pan-y in CSS). Cine a cerut
  // mai putina miscare in sistem: versetul nu urmeaza degetul, ziua se
  // schimba pe loc.
  const REVENIRE_MS = 300;
  const REVENIRE = `transform ${REVENIRE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
  let atingere = null;

  // Copia unui verset, pusa peste scena cat intra (ca cea de la mergiLa)
  function copieVerset(v) {
    const c = citat.cloneNode(true);
    c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    c.className = 'versetul-zilei-citat versetul-zilei-vechi';
    c.setAttribute('aria-hidden', 'true');
    c.querySelector('.versetul-zilei-text').textContent = `„${v.text}”`;
    c.querySelector('.versetul-zilei-referinta').textContent = v.referinta;
    c.style.transition = 'none';
    return c;
  }

  scena.addEventListener('touchstart', e => {
    if (ocupat || e.touches.length !== 1) { atingere = null; return; }
    const p = e.touches[0];
    atingere = { x: p.clientX, y: p.clientY, t: e.timeStamp, mod: null,
      dx: 0, vx: 0, semn: 0, tinta: null, intra: null };
  }, { passive: true });

  scena.addEventListener('touchmove', e => {
    const a = atingere;
    if (!a || a.mod === 'vertical' || e.touches.length !== 1) return;
    const p = e.touches[0];
    const dx = p.clientX - a.x, dy = p.clientY - a.y;
    if (!a.mod) {
      // Primii pixeli hotarasc: swipe orizontal sau derularea paginii
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      a.mod = Math.abs(dx) > Math.abs(dy) ? 'orizontal' : 'vertical';
      if (a.mod === 'vertical') return;
      citat.style.transition = 'none';
    }
    // Viteza (px/ms), ca un swipe scurt, dar rapid, sa schimbe si el ziua
    const dt = e.timeStamp - a.t;
    if (dt > 0) a.vx = (dx - a.dx) / dt;
    a.t = e.timeStamp;
    a.dx = dx;
    if (faraMiscare.matches) return;

    const semn = dx > 0 ? 1 : -1; // 1 = spre zilele trecute
    if (semn !== a.semn) {
      // Directie noua: alta zi vecina (daca e incarcata si in interval)
      if (a.intra) a.intra.remove();
      a.semn = semn;
      a.intra = null;
      const n = inUrma + semn;
      const v = n >= 0 && n <= ZILE_IN_URMA ? versete[ziCu(n)] : null;
      a.tinta = v ? n : null;
      if (v) {
        a.intra = copieVerset(v);
        scena.appendChild(a.intra);
      }
    }
    const x = a.tinta === null ? dx * 0.25 : dx; // elastic cand nu e zi acolo
    citat.style.transform = `translateX(${x}px)`;
    // Ziua vecina vine la o latime de scena + gol in spatele lui
    if (a.intra) a.intra.style.transform = `translateX(${x - semn * distanta()}px)`;
  }, { passive: true });

  function terminaAtingerea(anulata) {
    const a = atingere;
    atingere = null;
    if (!a || a.mod !== 'orizontal') return;
    const lat = scena.clientWidth;
    const dist = distanta();
    const n = inUrma + (a.dx > 0 ? 1 : -1);
    const destul = !anulata && (Math.abs(a.dx) > lat * 0.25
      || (Math.abs(a.dx) > 30 && Math.abs(a.vx) > 0.4 && Math.sign(a.vx) === Math.sign(a.dx)));

    if (faraMiscare.matches) {
      citat.style.transition = '';
      if (destul) mergiLa(n);
      return;
    }

    ocupat = true;
    citat.style.transition = REVENIRE;
    if (a.intra) a.intra.style.transition = REVENIRE;

    if (destul && a.tinta !== null) {
      // Ziua vecina: versetul pleaca, cel nou ajunge la locul lui; apoi
      // versetul adevarat primeste textul nou si copia dispare
      citat.style.transform = `translateX(${a.semn * dist}px)`;
      a.intra.style.transform = 'translateX(0px)';
      setTimeout(() => {
        afiseaza(versete[ziCu(a.tinta)], a.tinta);
        citat.style.transition = 'none';
        citat.style.transform = '';
        a.intra.remove();
        void citat.offsetWidth;
        citat.style.transition = '';
        ocupat = false;
      }, REVENIRE_MS);
      return;
    }

    // Inapoi la loc. Daca a mers destul, dar ziua vecina nu era incarcata
    // inca, se schimba apoi ca de la sageti.
    citat.style.transform = '';
    if (a.intra) a.intra.style.transform = `translateX(${-a.semn * dist}px)`;
    setTimeout(() => {
      if (a.intra) a.intra.remove();
      citat.style.transition = '';
      ocupat = false;
      if (destul) mergiLa(n);
    }, REVENIRE_MS);
  }
  scena.addEventListener('touchend', () => terminaAtingerea(false), { passive: true });
  scena.addEventListener('touchcancel', () => terminaAtingerea(true), { passive: true });

  // Poza zilei (1350x1920, api/versetul-imagine.php) ca fisier, pentru
  // share si pentru descarcarea pe iPhone. Se cere din timp (cand butoanele
  // ajung pe ecran), pentru ca meniul de share trebuie deschis imediat dupa
  // apasare: daca am astepta atunci dupa server, browserul l-ar refuza. Una
  // pe zi, tinuta in memorie.
  const poze = {};
  function poza(n) {
    const zi = ziCu(n);
    if (!poze[zi]) {
      poze[zi] = fetch(`/versetul-zilei/${zi}-portret.jpg`)
        .then(r => (r.ok ? r.blob() : Promise.reject(r.status)))
        .then(b => new File([b], `versetul-zilei-${zi}.jpg`, { type: 'image/jpeg' }))
        .catch(() => { delete poze[zi]; return null; });
    }
    return poze[zi];
  }
  // Poate browserul sa trimita fisiere prin share? (telefoanele da, unele
  // browsere de calculator nu)
  let partajeazaFisiere = false;
  try {
    partajeazaFisiere = !!(navigator.canShare && navigator.canShare(
      { files: [new File([''], 'proba.jpg', { type: 'image/jpeg' })] }));
  } catch (e) { /* nu poate */ }
  const butoane = sectiune.querySelector('.versetul-zilei-butoane');
  let butoaneVizibile = false;
  function pregatestePoza() {
    if (butoaneVizibile && curent && curent.data && partajeazaFisiere) poza(inUrma);
  }
  if ('IntersectionObserver' in window && butoane) {
    new IntersectionObserver(intrari => {
      butoaneVizibile = intrari.some(i => i.isIntersecting);
      pregatestePoza();
    }, { rootMargin: '200px 0px' }).observe(butoane);
  }

  // Share (iconita): meniul de share al telefonului primeste poza zilei si
  // textul de mai jos (WhatsApp: *gros*), pe care WhatsApp/Messenger il pun
  // sub poza:
  //   *Versetul zilei* · 18 decembrie
  //   https://sperantaperg.at/verset/2026-12-18
  // Unde nu se pot trimite fisiere (unele browsere de calculator) sau la
  // versetele de proba (fara poza), se trimite doar textul; linkul arata
  // poza in previzualizare (versetul-zilei.php). Fara meniu de share, prin
  // WhatsApp.
  function mesaj() {
    const zi = eticheta(ziCu(inUrma)).replace(/^[^,]+, /, ''); // „18 decembrie”
    return `*Versetul zilei* · ${zi}\n${SITE}${ziCu(inUrma)}`;
  }

  $('versetShare').addEventListener('click', async () => {
    if (!curent) return;
    if (curent.data && partajeazaFisiere) {
      const fisier = await poza(inUrma);
      if (fisier) {
        try {
          const date = { files: [fisier], text: mesaj() };
          await navigator.share(navigator.canShare(date) ? date : { files: [fisier] });
        } catch (e) {
          // AbortError = a inchis meniul. NotAllowedError = poza a venit prea
          // tarziu dupa apasare; acum e in memorie, a doua apasare merge.
        }
        return;
      }
    }
    // Fara poza: doar textul. Poza din previzualizarea linkului se face pe
    // server acum, cat alegi conversatia, ca WhatsApp s-o gaseasca gata.
    if (curent.data) fetch(`/versetul-zilei/${ziCu(inUrma)}-portret.jpg`, { method: 'HEAD' }).catch(() => {});
    if (navigator.share) {
      try { await navigator.share({ text: mesaj() }); } catch (e) { /* anulat */ }
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(mesaj()), '_blank', 'noopener');
  });

  // Meniul ⋯ (copierea versetului, descarcarea pozei): se
  // deschide/inchide din buton; se inchide la Escape, la click in afara lui
  // si dupa alegerea unei optiuni.
  const puncte = $('versetMaiMult');
  const meniu = $('versetMeniu');
  function deschideMeniul(deschis) {
    meniu.hidden = !deschis;
    puncte.setAttribute('aria-expanded', String(deschis));
    if (deschis) {
      const primul = meniu.querySelector('.versetul-zilei-meniu-item');
      if (primul) primul.focus({ preventScroll: true });
    }
  }
  puncte.addEventListener('click', () => deschideMeniul(meniu.hidden));
  document.addEventListener('click', e => {
    if (!meniu.hidden && !e.target.closest('.versetul-zilei-mai-mult')) deschideMeniul(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !meniu.hidden) {
      deschideMeniul(false);
      puncte.focus();
    }
  });
  meniu.addEventListener('click', e => {
    // „Copiaza versetul” inchide meniul singur, dupa ce arata ca a copiat
    const item = e.target.closest('.versetul-zilei-meniu-item');
    if (item && item.id !== 'versetCopiaza') deschideMeniul(false);
  });

  // „Copiaza versetul”: textul si referinta cu traducerea, de lipit intr-un
  // mesaj sau in notite:
  //   „Si credinta este o incredere neclintita...”
  //   — Evrei 11:1 VDC
  // Dupa copiere, optiunea arata o bifa si „Versetul a fost copiat”, apoi
  // meniul se inchide singur.
  const copiaza = $('versetCopiaza');
  const copiazaText = copiaza.querySelector('span');
  const copiazaIconita = copiaza.querySelector('svg').innerHTML;
  const BIFA = '<polyline points="20 6 9 17 4 12"/>';
  let reveniCopiaza = null;
  function scrieInClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // Browsere vechi / fara https: un camp ascuns si comanda clasica de copiere
    return new Promise((rez, resp) => {
      const camp = document.createElement('textarea');
      camp.value = text;
      camp.setAttribute('readonly', '');
      camp.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(camp);
      camp.select();
      const ok = document.execCommand('copy');
      camp.remove();
      ok ? rez() : resp(new Error('copiere'));
    });
  }
  copiaza.addEventListener('click', () => {
    if (!curent) return;
    const ref = curent.referinta + (curent.versiune ? ' ' + curent.versiune : '');
    scrieInClipboard(`„${curent.text}”\n— ${ref}`)
      .then(() => {
        copiaza.classList.add('copiat');
        copiaza.querySelector('svg').innerHTML = BIFA;
        copiazaText.textContent = 'Versetul a fost copiat';
        clearTimeout(reveniCopiaza);
        reveniCopiaza = setTimeout(() => {
          deschideMeniul(false);
          copiaza.classList.remove('copiat');
          copiaza.querySelector('svg').innerHTML = copiazaIconita;
          copiazaText.textContent = 'Copiază versetul';
        }, 1200);
      })
      .catch(() => deschideMeniul(false));
  });

  // „Descarca versetul cu poza”. Pe Android si calculator: descarcarea
  // obisnuita (<a download>). Pe iPhone/iPad, <a download> pune poza in
  // Fisiere, greu de gasit; meniul de share are „Salveaza imaginea” (in
  // Poze). Daca share-ul nu merge, poza se deschide si se salveaza tinand
  // degetul pe ea.
  // iPhone/iPad adevarat: pe iOS toate browserele sunt Safari pe dedesubt
  // (vendor Apple). Asa, modul „telefon” din Chrome pe calculator (care se
  // da drept iPhone) descarca normal, ca orice calculator.
  const eIOS = navigator.vendor === 'Apple Computer, Inc.' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  $('versetDescarca').addEventListener('click', async e => {
    const link = e.currentTarget;
    if (link.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (!eIOS || !partajeazaFisiere) return;
    e.preventDefault();
    const adresa = link.href;
    try {
      const fisier = await poza(inUrma);
      if (!fisier) throw new Error('fara poza');
      await navigator.share({ files: [fisier] });
    } catch (err) {
      if (err && err.name === 'AbortError') return; // a inchis meniul
      window.location.href = adresa;
    }
  });

  // Cine vine din linkul trimis (/#versetul-zilei) vede versetul la mijlocul
  // ecranului, nu lipit sus. Sectiunea e ascunsa pana sosesc datele, asa ca
  // browserul nu are la ce sari singur: o asezam noi, dupa ce apare. Daca e
  // mai inalta decat ecranul, sta sus, sub meniu. Inca o data la „load”,
  // pentru ca browserul mai poate sari la ancora pana atunci.
  function laMijloc() {
    const aseaza = () => {
      const r = sectiune.getBoundingClientRect();
      const nav = document.getElementById('navigationWrapper');
      const sus = nav ? nav.offsetHeight : 0;
      const loc = Math.max(sus, (window.innerHeight - r.height) / 2);
      window.scrollTo({ top: window.scrollY + r.top - loc, behavior: 'instant' });
    };
    aseaza();
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => requestAnimationFrame(aseaza), { once: true });
    }
  }

  // Pornire: versetul zilei de start (de obicei azi) apare imediat ce soseste
  // (sectiunea apare doar daca exista); celelalte zile se incarca in fundal,
  // ca sagetile si swipe-ul sa le arate fara asteptare.
  //
  // Cine vine din linkul trimis cu „Distribuie” pentru o zi trecuta
  // (versetul-zilei.php trimite la /?zi=2026-12-16#versetul-zilei) vede
  // ziua aceea, daca e intre ultimele ZILE_IN_URMA zile; altfel ziua de azi.
  // ?zi= se scoate apoi din adresa, ca un refresh sau un semn de carte peste
  // cateva zile sa nu deschida o zi veche.
  const params = new URLSearchParams(location.search);
  let start = 0;
  if (params.has('zi')) {
    const ceruta = params.get('zi');
    const dif = Math.round((new Date(azi + 'T12:00:00Z') - new Date(ceruta + 'T12:00:00Z')) / 864e5);
    if (/^\d{4}-\d{2}-\d{2}$/.test(ceruta) && dif > 0 && dif <= ZILE_IN_URMA) start = dif;
    params.delete('zi');
    const rest = params.toString();
    history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
  }

  incarca(start)
    .then(v => [v, start], () => (start ? incarca(0).then(v => [v, 0]) : Promise.reject()))
    .then(([v, n]) => {
      afiseaza(v, n);
      fixeazaInaltimea();
      if (location.hash === '#versetul-zilei') laMijloc();
      for (let z = 0; z <= ZILE_IN_URMA; z++) if (z !== n) incarca(z).catch(() => null);
    })
    .catch(() => { /* fara verset: sectiunea ramane ascunsa */ });
})();
