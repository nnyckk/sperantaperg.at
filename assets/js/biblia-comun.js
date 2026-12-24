// ── Biblia: textul, pentru ambele pagini ─────────────────────────────────
// Folosit de /biblia (cititorul, assets/js/biblia.js) si de /plan-de-citire
// (lectura zilei, assets/js/plan-de-citire.js). Se incarca inaintea lor si
// pune totul in window.Biblia: cartile, textul capitolelor (in #bibliaText),
// ferestrele, setarile de citit („Aa”) si alegerea versetelor, care se pot
// insemna (cu sapte culori), distribui si copia.
//
// Textul e Biblia Cornilescu din api/biblie/{COD}.json (o carte pe fisier,
// coduri USFM: GEN, PSA, JHN ...), aceeasi ca la versetul zilei. O carte se
// descarca doar cand e nevoie de ea si ramane in memorie.
window.Biblia = (function () {
  // [cod, nume, numar de capitole], in ordinea din Biblie; primele 39 sunt
  // Vechiul Testament. Scrise aici ca lista sa apara fara sa descarcam
  // toate cartile.
  const CARTI = [
    ['GEN', 'Geneza', 50], ['EXO', 'Exodul', 40], ['LEV', 'Leviticul', 27],
    ['NUM', 'Numeri', 36], ['DEU', 'Deuteronomul', 34], ['JOS', 'Iosua', 24],
    ['JDG', 'Judecătorii', 21], ['RUT', 'Rut', 4], ['1SA', '1 Samuel', 31],
    ['2SA', '2 Samuel', 24], ['1KI', '1 Împărați', 22],
    ['2KI', '2 Împărați', 25], ['1CH', '1 Cronici', 29],
    ['2CH', '2 Cronici', 36], ['EZR', 'Ezra', 10], ['NEH', 'Neemia', 13],
    ['EST', 'Estera', 10], ['JOB', 'Iov', 42], ['PSA', 'Psalmii', 150],
    ['PRO', 'Proverbele', 31], ['ECC', 'Eclesiastul', 12],
    ['SNG', 'Cântarea Cântărilor', 8], ['ISA', 'Isaia', 66],
    ['JER', 'Ieremia', 52], ['LAM', 'Plângerile', 5], ['EZK', 'Ezechiel', 48],
    ['DAN', 'Daniel', 12], ['HOS', 'Osea', 14], ['JOL', 'Ioel', 3],
    ['AMO', 'Amos', 9], ['OBA', 'Obadia', 1], ['JON', 'Iona', 4],
    ['MIC', 'Mica', 7], ['NAM', 'Naum', 3], ['HAB', 'Habacuc', 3],
    ['ZEP', 'Țefania', 3], ['HAG', 'Hagai', 2], ['ZEC', 'Zaharia', 14],
    ['MAL', 'Maleahi', 4], ['MAT', 'Matei', 28], ['MRK', 'Marcu', 16],
    ['LUK', 'Luca', 24], ['JHN', 'Ioan', 21],
    ['ACT', 'Faptele Apostolilor', 28], ['ROM', 'Romani', 16],
    ['1CO', '1 Corinteni', 16], ['2CO', '2 Corinteni', 13],
    ['GAL', 'Galateni', 6], ['EPH', 'Efeseni', 6], ['PHP', 'Filipeni', 4],
    ['COL', 'Coloseni', 4], ['1TH', '1 Tesaloniceni', 5],
    ['2TH', '2 Tesaloniceni', 3], ['1TI', '1 Timotei', 6],
    ['2TI', '2 Timotei', 4], ['TIT', 'Tit', 3], ['PHM', 'Filimon', 1],
    ['HEB', 'Evrei', 13], ['JAS', 'Iacov', 5], ['1PE', '1 Petru', 5],
    ['2PE', '2 Petru', 3], ['1JN', '1 Ioan', 5], ['2JN', '2 Ioan', 1],
    ['3JN', '3 Ioan', 1], ['JUD', 'Iuda', 1], ['REV', 'Apocalipsa', 22]
  ];
  const NR_VT = 39;
  const SITE = 'https://sperantaperg.at/biblia'; // linkul trimis cu versetele

  const indexCarte = cod => CARTI.findIndex(c => c[0] === cod);
  const numeCarte = cod => CARTI[indexCarte(cod)][1];
  const nrCapitole = cod => CARTI[indexCarte(cod)][2];
  // Numele cartii cand dupa el vine un capitol: „Psalmul 23”, nu „Psalmii 23”
  const numeLaCapitol = cod => (cod === 'PSA' ? 'Psalmul' : numeCarte(cod));
  // Titlul unui capitol: „Ioan 3”, „Psalmul 23”, „Obadia” (carte de un capitol)
  const titluCapitol = (cod, cap) => nrCapitole(cod) === 1 ? numeCarte(cod)
    : `${numeLaCapitol(cod)} ${cap}`;

  // Legatura spre o pagina a site-ului: pe server adresa curata (/biblia),
  // local (Live Server, fara .htaccess) cu .html, ca sa se poata testa
  const pagina = nume => `/${nume}${location.pathname.endsWith('.html') ? '.html' : ''}`;

  // Marginea de jos a barei subtiri de sus: de la ea in jos se vede textul
  const baraDeSus = document.querySelector('.biblia-bara');
  const subBara = () => baraDeSus.getBoundingClientRect().bottom;

  // Sageata din ea: inapoi la inceputul paginii. Merge doar cand bara s-a
  // oprit sus, adica inceputul sectiunii a trecut de ea.
  const spreInceput = document.getElementById('susButon');
  const verificaInceputul = () => {
    spreInceput.disabled = baraDeSus.parentNode.getBoundingClientRect().top >= baraDeSus.getBoundingClientRect().top;
  };
  window.addEventListener('scroll', verificaInceputul, { passive: true });
  verificaInceputul();
  spreInceput.addEventListener('click', () => {
    const lin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: lin ? 'smooth' : 'instant' });
  });

  // Cand ceva nu s-a putut incarca: de ce, si butonul de reincercat
  function mesaj(zona, continut, reincearca) {
    const p = document.createElement('p');
    p.className = 'biblia-mesaj';
    p.textContent = continut;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = 'Încearcă din nou';
    b.addEventListener('click', reincearca);
    zona.replaceChildren(p, b);
  }

  // O iconita Feather, din liniile ei
  const X = '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
  const svg = (desen, cat = 18) => `<svg viewBox="0 0 24 24" width="${cat}" height="${cat}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${desen}</svg>`;

  // ── Textul ──────────────────────────────────────────────────────────
  const text = document.getElementById('bibliaText');
  const descarcate = new Map(); // cod -> Promise cu { nume, capitole }
  let cerere = 0; // doar ultima cerere se afiseaza (apasari rapide)

  function carte(cod) {
    if (!descarcate.has(cod)) {
      descarcate.set(cod, fetch(`/api/biblie/${cod}.json`)
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .catch(e => { descarcate.delete(cod); throw e; }));
    }
    return descarcate.get(cod);
  }

  // Un capitol: titlul si versetele, fiecare pe randul lui. Spatiul de dupa
  // numar (\u00a0) conteaza doar la copierea cu mouse-ul: „1 La inceput…”.
  function blocCapitol(cod, cap, versete) {
    const sectiune = document.createElement('section');
    sectiune.className = 'biblia-capitol';
    const titlu = document.createElement('h2');
    titlu.className = 'biblia-capitol-titlu';
    titlu.textContent = titluCapitol(cod, cap);
    sectiune.append(titlu);
    versete.forEach((continut, i) => {
      const v = document.createElement('p');
      v.className = 'biblia-verset';
      Object.assign(v.dataset, { cod, cap, v: i + 1 });
      const nr = document.createElement('span');
      nr.className = 'biblia-nr';
      nr.textContent = `${i + 1}\u00a0`;
      const cuvinte = document.createElement('span'); // pe ele merge markerul
      cuvinte.className = 'biblia-cuvinte';
      cuvinte.textContent = continut;
      v.append(nr, cuvinte);
      sectiune.append(v);
    });
    return sectiune;
  }

  // Pune in pagina capitolele cerute: [[cod, de la, pana la], ...]. Intoarce
  // true cand textul e afisat; false daca intre timp s-a cerut altceva sau
  // daca n-a mers (atunci apare mesajul, iar butonul lui cheama reincearca).
  async function arata(segmente, reincearca) {
    const nr = ++cerere;
    anuleazaSelectia();
    text.setAttribute('aria-busy', 'true');
    // Daca dureaza, textul de dinainte pleaca: in zona goala apar randurile gri
    // (biblia.css). La o carte deja descarcata nu se ajunge aici.
    const asteptare = setTimeout(() => { if (nr === cerere) text.replaceChildren(); }, 200);
    let carti = null;
    try { carti = await Promise.all(segmente.map(([cod]) => carte(cod))); } catch (e) { /* fara internet */ }
    clearTimeout(asteptare);
    if (nr !== cerere) return false;
    text.removeAttribute('aria-busy');
    if (!carti) {
      mesaj(text, 'Textul nu s-a putut încărca. Verifică internetul și încearcă din nou.', reincearca);
      return false;
    }
    const capitole = [];
    segmente.forEach(([cod, de, pana], i) => {
      for (let cap = de; cap <= pana; cap++) {
        capitole.push(blocCapitol(cod, cap, carti[i].capitole[cap - 1] || []));
      }
    });
    text.replaceChildren(...capitole);
    citesteSublinierile();
    revino();
    return true;
  }

  // ── Locul in text ───────────────────────────────────────────────────
  // Telefonul goleste paginile din fundal si le reincarca la intoarcere, iar
  // textul vine prea tarziu ca browserul sa revina singur unde erai. Tinem
  // minte noi versetul din capul ecranului, cat e deschisa fila
  // (sessionStorage), si revenim la el doar dupa o reincarcare sau dupa
  // „Inapoi”, nu cand deschizi pagina printr-un link.
  const CHEIE_ECRAN = 'bibliaEcran';
  let deRevenit = 0; // al catelea verset; 0 = inceputul paginii
  const deschidere = performance.getEntriesByType('navigation')[0];
  if (deschidere && deschidere.type !== 'navigate') {
    try {
      const [adresa, nr] = JSON.parse(sessionStorage.getItem(CHEIE_ECRAN));
      if (adresa === location.href) deRevenit = nr;
    } catch (e) { /* nimic salvat */ }
  }
  document.addEventListener('visibilitychange', () => {
    const versete = [...text.querySelectorAll('.biblia-verset')];
    if (!document.hidden || !versete.length) return;
    const sus = subBara() + 24; // un verset din care se mai vede doar un colt nu conteaza
    let nr = versete.findIndex(v => v.getBoundingClientRect().bottom > sus);
    if (nr < 0) nr = versete.length - 1; // sub text, la butoanele de la sfarsit
    try { sessionStorage.setItem(CHEIE_ECRAN, JSON.stringify([location.href, nr])); } catch (e) { /* browser fara stocare */ }
  });
  function revino() {
    const v = deRevenit && text.querySelectorAll('.biblia-verset')[deRevenit];
    deRevenit = 0;
    if (v) v.scrollIntoView({ behavior: 'instant' });
  }

  // ── Ferestrele ──────────────────────────────────────────────────────
  // „Alege capitolul” (biblia.js) si setarile de citit se deschid la fel: pe
  // telefon vin de jos si se trag inapoi cu degetul, pe calculator apar in
  // mijloc, respectiv sub buton (.fereastra, biblia.css). maner = partea de
  // care se trage.
  const calculator = matchMedia('(min-width: 601px)');
  function faFereastra(dialog, maner) {
    if (!dialog.showModal) { // iPhone cu iOS mai vechi de 15.4
      dialog.classList.add('fereastra-simpla');
      dialog.showModal = () => dialog.setAttribute('open', '');
      dialog.close = () => dialog.removeAttribute('open');
    }
    function deschide() {
      dialog.showModal();
      dialog.querySelector('.fereastra-titlu').focus(); // pentru cititoarele de ecran
    }
    // Pleaca lin (animatia din CSS), apoi se inchide de-adevaratelea
    async function inchide() {
      dialog.classList.add('pleaca');
      await Promise.allSettled(dialog.getAnimations().map(a => a.finished));
      dialog.close();
      dialog.classList.remove('pleaca');
      dialog.style.translate = '';
    }
    dialog.querySelector('.fereastra-inchide').addEventListener('click', inchide);
    // Apasarea pe langa ea; Esc sau „Inapoi” pe Android
    dialog.addEventListener('click', e => { if (e.target === dialog) inchide(); });
    dialog.addEventListener('cancel', e => { e.preventDefault(); inchide(); });

    // Pe telefon se trage in jos: mult sau repede se inchide, altfel revine la
    // loc. Pana la 8px e doar o apasare.
    let deLa = null; // unde si cand a pornit degetul
    maner.addEventListener('pointerdown', e => {
      // Sliderul se trage el, nu fereastra
      deLa = calculator.matches || e.target.matches('input') ? null : { y: e.clientY, t: e.timeStamp };
    });
    maner.addEventListener('pointermove', e => {
      if (!deLa || !e.buttons) return;
      const tras = Math.max(e.clientY - deLa.y, 0);
      if (!dialog.classList.contains('trasa')) {
        if (tras < 8) return;
        maner.setPointerCapture(e.pointerId);
        dialog.classList.add('trasa');
      }
      dialog.style.translate = `0 ${tras}px`;
    });
    ['pointerup', 'pointercancel'].forEach(tip => maner.addEventListener(tip, e => {
      if (!dialog.classList.contains('trasa')) return;
      const tras = e.clientY - deLa.y;
      const repede = tras > 30 && tras / (e.timeStamp - deLa.t) > 0.5; // px pe milisecunda
      dialog.classList.remove('trasa');
      if (tras > 90 || repede) inchide(); else dialog.style.translate = '';
    }));
    return { deschide, inchide };
  }

  // ── Setarile de citit („Aa”) ────────────────────────────────────────
  // Marimea textului (de cate ori fata de cea obisnuita) si fundalul. Raman
  // doar in browser (localStorage „bibliaCitire”, vezi /data-consent):
  // { "marime": 1.15, "fundal": "bej" }. La deschidere le aplica scriptul din
  // capul paginii, ca sa nu clipeasca; aici, cand se schimba.
  const CHEIE_SETARI = 'bibliaCitire';
  const MARIMI = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
  const FUNDALURI = { alb: 'Alb', bej: 'Bej', maro: 'Maro', inchis: 'Închis' }; // culorile lor: biblia.css
  const radacina = document.documentElement;
  const setari = document.createElement('dialog');
  setari.className = 'fereastra setari';
  setari.setAttribute('aria-labelledby', 'setariTitlu');
  setari.innerHTML = `
    <div class="fereastra-cutie">
      <div class="fereastra-cap">
        <h2 class="fereastra-titlu" id="setariTitlu" tabindex="-1">Setări de citire</h2>
        <button class="fereastra-inchide" type="button" aria-label="Închide">${svg(X, 22)}</button>
      </div>
      <div class="setari-corp">
        <div class="setari-marime" role="group" aria-label="Mărimea textului">
          <button type="button" data-pas="-1" aria-label="Text mai mic">A</button>
          <div class="setari-slider"><input type="range" min="0" max="${MARIMI.length - 1}" aria-label="Mărimea textului"></div>
          <button type="button" data-pas="1" aria-label="Text mai mare">A</button>
        </div>
        <div class="setari-fundaluri" role="group" aria-label="Fundalul">${Object.entries(FUNDALURI).map(([f, nume]) =>
          `<button type="button" data-fundal="${f}"><span aria-hidden="true">Aa</span>${nume}</button>`).join('')}</div>
        <button class="setari-reset" type="button">${svg('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>')}Resetează</button>
      </div>
    </div>`;
  text.closest('.biblia-cititor').after(setari);
  const butonSetari = document.getElementById('setariButon');
  const deschideSetarile = faFereastra(setari, setari.querySelector('.fereastra-cutie')).deschide;
  // Pe calculator sta sub bara, in dreptul butonului (CSS), cat incape
  function aseazaSetarile() {
    const sus = Math.min(subBara() + 8, window.innerHeight - setari.offsetHeight - 8);
    setari.style.setProperty('--sus', `${Math.max(sus, 8)}px`);
    setari.style.setProperty('--dreapta', `${butonSetari.getBoundingClientRect().right}px`);
  }
  butonSetari.addEventListener('click', () => {
    deschideSetarile();
    aseazaSetarile();
  });
  ['scroll', 'resize'].forEach(tip => window.addEventListener(tip, () => {
    if (setari.open) aseazaSetarile();
  }, { passive: true }));

  const slider = setari.querySelector('.setari-slider input'); // valoarea lui e treapta

  let alegeri = {};
  // A cata marime din lista e cea de acum
  const treapta = () => (MARIMI.includes(alegeri.marime) ? MARIMI.indexOf(alegeri.marime) : MARIMI.indexOf(1));
  function citesteSetarile() {
    try { alegeri = JSON.parse(localStorage.getItem(CHEIE_SETARI)) || {}; } catch (e) { /* raman cele din memorie */ }
    aplicaSetarile();
  }
  function aplicaSetarile() {
    if (!('citire' in radacina.dataset)) return; // planul insusi ramane alb
    const fundal = FUNDALURI[alegeri.fundal] ? alegeri.fundal : 'alb';
    if (fundal === 'alb') delete radacina.dataset.fundal; else radacina.dataset.fundal = fundal;
    radacina.style.setProperty('--marime', MARIMI[treapta()]);
    slider.value = treapta();
    slider.setAttribute('aria-valuetext', `${Math.round(MARIMI[treapta()] * 100)}%`);
    slider.parentNode.style.setProperty('--cat', `${treapta() / (MARIMI.length - 1) * 100}%`);
    setari.querySelectorAll('[data-pas]').forEach(b => { b.disabled = !MARIMI[treapta() + +b.dataset.pas]; });
    setari.querySelectorAll('[data-fundal]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.fundal === fundal));
    });
    setari.querySelector('.setari-reset').disabled = fundal === 'alb' && MARIMI[treapta()] === 1;
  }
  // ce = { marime } sau { fundal }; fara nimic, toate ca la inceput
  function alege(ce) {
    alegeri = ce ? { ...alegeri, ...ce } : {};
    try { localStorage.setItem(CHEIE_SETARI, JSON.stringify(alegeri)); } catch (e) { /* raman cat e deschisa pagina */ }
    // Versetul de sub bara ramane la locul lui, oricat ar creste textul
    const sus = subBara();
    const reper = [...text.querySelectorAll('.biblia-verset')].find(v => v.getBoundingClientRect().bottom > sus);
    const de = reper && reper.getBoundingClientRect().top;
    radacina.style.overflowAnchor = 'none'; // sa nu corecteze si browserul
    aplicaSetarile();
    if (reper) window.scrollBy({ top: reper.getBoundingClientRect().top - de, behavior: 'instant' });
    requestAnimationFrame(() => { radacina.style.overflowAnchor = ''; });
  }
  slider.addEventListener('input', () => alege({ marime: MARIMI[slider.value] }));
  setari.querySelector('.setari-corp').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.fundal) alege({ fundal: b.dataset.fundal });
    else if (b.dataset.pas) alege({ marime: MARIMI[treapta() + +b.dataset.pas] });
    else alege(); // „Resetează”
  });

  citesteSetarile();

  // ── Versetele subliniate ────────────────────────────────────────────
  // Sapte culori de marker (nuantele sunt in biblia.css). Raman doar in browser
  // (localStorage „bibliaSublinieri”, vezi /data-consent), pentru ambele
  // pagini: { "JHN.3.16": "galben" }.
  const CULORI = ['galben', 'portocaliu', 'roz', 'mov', 'albastru', 'turcoaz', 'verde'];
  const CHEIE_SUBLINIERI = 'bibliaSublinieri';
  const locul = v => `${v.dataset.cod}.${v.dataset.cap}.${v.dataset.v}`;
  let sublinieri = {};

  function citesteSublinierile() {
    try { sublinieri = JSON.parse(localStorage.getItem(CHEIE_SUBLINIERI)) || {}; } catch (e) { /* raman cele din memorie */ }
    coloreaza();
  }
  function coloreaza() {
    text.querySelectorAll('.biblia-verset').forEach(v => {
      const culoare = sublinieri[locul(v)];
      if (culoare) v.dataset.culoare = culoare; else delete v.dataset.culoare;
    });
  }
  const auCuloarea = culoare => alese.every(v => v.dataset.culoare === culoare);
  // Culoarea apasata in bara, pe versetele alese; daca o au deja, o sterge
  function subliniaza(culoare) {
    const sterge = auCuloarea(culoare);
    citesteSublinierile(); // poate s-au schimbat in alta fila
    alese.forEach(v => { if (sterge) delete sublinieri[locul(v)]; else sublinieri[locul(v)] = culoare; });
    try { localStorage.setItem(CHEIE_SUBLINIERI, JSON.stringify(sublinieri)); } catch (e) { /* raman cat e deschisa pagina */ }
    coloreaza();
    anuleazaSelectia();
  }
  // Schimbate in alta fila, sau pagina pastrata de browser („Inapoi”)
  window.addEventListener('storage', e => {
    if (e.key === CHEIE_SUBLINIERI) citesteSublinierile();
    if (e.key === CHEIE_SETARI) citesteSetarile();
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    citesteSublinierile();
    citesteSetarile();
  });

  // ── Versetele alese: insemneaza / distribuie / copiaza ──────────────
  // O apasare pe un verset il alege, inca una renunta la el; se pot alege
  // mai multe din acelasi capitol. Jos apare bara cu actiunile, facuta la
  // primul verset ales. Culorile stau stranse pana apesi pe „Însemnează”.
  // Iconitele sunt Feather (copy, share, x); markerul, pe care Feather nu il
  // are, e din Lucide, continuarea ei, desenat la fel.
  let alese = []; // elementele .biblia-verset, in ordinea din text
  let bara = null;

  function creeazaBara() {
    bara = document.createElement('div');
    bara.className = 'biblia-actiuni';
    bara.hidden = true;
    bara.innerHTML = `
      <span class="biblia-actiuni-ref" aria-live="polite"></span>
      <div class="biblia-culori desface strans" id="bibliaCulori"><div role="group" aria-label="Culoarea">${CULORI.map(c =>
        `<button type="button" data-culoare="${c}" aria-label="Însemnează cu ${c}">${svg(X)}</button>`).join('')}</div></div>
      <button class="biblia-actiune biblia-actiune-marker" type="button" aria-expanded="false" aria-controls="bibliaCulori">${svg('<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>')}Însemnează</button>
      <button class="biblia-actiune" type="button">${svg('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>')}Distribuie</button>
      <button class="biblia-actiune biblia-actiune-copiaza" type="button" aria-label="Copiază" data-ajutor="Copiază">${svg('<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>')}${svg('<polyline points="20 6 9 17 4 12"/>')}</button>
      <button class="biblia-actiune biblia-actiune-inchide" type="button" aria-label="Renunță la versetele alese" data-ajutor="Renunță">${svg(X)}</button>`;
    text.closest('.biblia-cititor').append(bara); // se opreste odata cu sectiunea (CSS)
    const [marker, butonDistribuie, butonCopiaza, inchide] = bara.querySelectorAll('.biblia-actiune');
    marker.addEventListener('click', () => arataCulorile(marker.getAttribute('aria-expanded') !== 'true'));
    culori().forEach(b => b.addEventListener('click', () => subliniaza(b.dataset.culoare)));
    butonDistribuie.addEventListener('click', distribuie);
    butonCopiaza.addEventListener('click', () => copiaza(butonCopiaza));
    inchide.addEventListener('click', anuleazaSelectia);
  }

  const culori = () => bara.querySelectorAll('[data-culoare]');
  function arataCulorile(da) {
    bara.querySelector('.biblia-culori').classList.toggle('strans', !da);
    bara.querySelector('.biblia-actiune-marker').setAttribute('aria-expanded', String(da));
  }

  function anuleazaSelectia() {
    if (!alese.length) return;
    alese.forEach(v => v.classList.remove('selectat'));
    alese = [];
    bara.hidden = true;
    arataCulorile(false); // data viitoare, din nou stranse
  }

  const textAles = () => alese.map(v => v.lastChild.textContent).join(' ');
  // Numerele lor, cele la rand impreuna: „16-18, 20”
  function numere(despartitor) {
    const bucati = [];
    alese.forEach(v => {
      const n = +v.dataset.v, u = bucati[bucati.length - 1];
      if (u && n === u[1] + 1) u[1] = n; else bucati.push([n, n]);
    });
    return bucati.map(([de, pana]) => (pana > de ? `${de}-${pana}` : de)).join(despartitor);
  }
  // „Ioan 3:16-18, 20” si linkul spre aceleasi versete
  function referinta() {
    const { cod, cap } = alese[0].dataset;
    return `${numeLaCapitol(cod)} ${cap}:${numere(', ')}`;
  }
  function link() {
    const { cod, cap } = alese[0].dataset;
    return `${SITE}?c=${cod}.${cap}&v=${numere(',')}`;
  }

  text.addEventListener('click', e => {
    const v = e.target.closest('.biblia-verset');
    // Text selectat cu mouse-ul: nu e o apasare pe verset
    const marcat = window.getSelection();
    if (!v || (marcat && !marcat.isCollapsed)) return;
    // Alt capitol decat cel de pana acum: alegerea incepe de la capat
    if (alese.length && (alese[0].dataset.cod !== v.dataset.cod || alese[0].dataset.cap !== v.dataset.cap)) {
      anuleazaSelectia();
    }
    const ales = v.classList.toggle('selectat');
    if (!ales && alese.length === 1) return anuleazaSelectia();
    alese = ales ? [...alese, v].sort((a, b) => a.dataset.v - b.dataset.v) : alese.filter(x => x !== v);
    if (!bara) creeazaBara();
    bara.hidden = false;
    bara.querySelector('.biblia-actiuni-ref').textContent = referinta();
    culori().forEach(b => b.setAttribute('aria-pressed', String(auCuloarea(b.dataset.culoare))));
    if (ales) lasaLoc(v);
  });

  // Cand bara ajunge peste versetul ales, pagina urca atat cat el sa ramana la
  // vedere. 100px: aerul dintre ele, randul de culori si cat mai are bara de
  // urcat (intra cu o animatie). Cel mult pana la sfarsitul sectiunii: acolo
  // bara e sub text si nu mai acopera nimic.
  function lasaLoc(v) {
    const acoperit = v.getBoundingClientRect().bottom - bara.getBoundingClientRect().top + 100;
    const panaLaSfarsit = bara.parentNode.getBoundingClientRect().bottom - window.innerHeight;
    const cat = Math.min(acoperit, panaLaSfarsit);
    if (cat > 0) window.scrollBy({ top: cat, behavior: 'smooth' });
  }

  async function copiaza(buton) {
    if (!alese.length) return;
    const continut = `„${textAles()}”\n— ${referinta()}`;
    let ok = false;
    try { await navigator.clipboard.writeText(continut); ok = true; } catch (e) {
      // Browsere vechi sau pagina fara https: varianta clasica
      const t = document.createElement('textarea');
      t.value = continut;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.append(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      t.remove();
    }
    // O clipa, o bifa pe buton si „Copiat” in locul referintei (cat ea de lat,
    // ca butoanele sa nu se miste), apoi bara pleaca singura
    const deAcum = alese;
    const ref = bara.querySelector('.biblia-actiuni-ref');
    ref.style.minWidth = `${ref.offsetWidth}px`;
    ref.textContent = ok ? 'Copiat' : 'Nu s-a putut copia';
    buton.classList.toggle('copiat', ok);
    setTimeout(() => {
      ref.style.minWidth = '';
      buton.classList.remove('copiat');
      if (alese !== deAcum) return; // intre timp s-au ales altele
      if (ok) anuleazaSelectia(); else ref.textContent = referinta();
    }, 1200);
  }

  // Ca la versetul zilei: meniul de share al telefonului; unde nu exista,
  // WhatsApp. Formatarea e cea din WhatsApp (_cursiv_, *gros*).
  async function distribuie() {
    if (!alese.length) return;
    const mesajul = `_„${textAles()}”_\n— *${referinta()}*\n\n${link()}`;
    if (navigator.share) {
      // Trimis: bara pleaca. Anulat: versetele raman alese.
      try { await navigator.share({ title: referinta(), text: mesajul }); } catch (e) { return; }
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(mesajul), '_blank', 'noopener');
    }
    anuleazaSelectia();
  }

  return {
    CARTI, NR_VT, indexCarte, numeCarte, numeLaCapitol, nrCapitole, titluCapitol,
    pagina, subBara, mesaj, text, carte, arata, calculator, faFereastra,
  };
})();
