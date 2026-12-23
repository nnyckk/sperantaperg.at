// ── Versetele la hover ───────────────────────────────────────
// Trimiterile biblice scrise ingrosat in text (<strong>(Ioan 17:3)</strong>,
// <strong>(Geneza 3:1-6; Romani 1:18, 32; 3:10-19).</strong>) devin
// interactive: la hover (calculator), la atingere (telefon) sau la focus
// (tastatura) apare o casuta cu textul versetelor, din Biblia Cornilescu
// pastrata pe server (api/biblie/{COD}.json, aceeasi ca la versetul zilei).
// Fiecare carte se descarca o singura data, prima oara cand e nevoie de ea.
//
// Folosire: <script src="assets/js/versete-tooltip.js" defer>, cu
// data-versete="selector" pe <script> pentru zona in care se cauta
// (implicit: tot <main>). Pe pagini cu text pus din JS (articol.js):
// data-manual pe <script>, apoi VerseteTooltip(zona, selector) dupa ce
// textul e in pagina. Stilul e in layout.css (.ref-verset, .verset-tooltip).
window.VerseteTooltip = function (zona, selector = 'strong') {
  // Numele cartilor, ca in api/biblie/*.json → codul fisierului
  const CARTI = {
    'Geneza': 'GEN', 'Exodul': 'EXO', 'Leviticul': 'LEV', 'Numeri': 'NUM',
    'Deuteronomul': 'DEU', 'Iosua': 'JOS', 'Judecătorii': 'JDG', 'Rut': 'RUT',
    '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Împărați': '1KI',
    '2 Împărați': '2KI', '1 Împăraților': '1KI', '2 Împăraților': '2KI',
    '1 Cronici': '1CH', '2 Cronici': '2CH',
    'Ezra': 'EZR', 'Neemia': 'NEH', 'Estera': 'EST', 'Iov': 'JOB',
    'Psalmii': 'PSA', 'Psalmul': 'PSA', 'Proverbele': 'PRO',
    'Eclesiastul': 'ECC', 'Cântarea Cântărilor': 'SNG', 'Isaia': 'ISA',
    'Ieremia': 'JER', 'Plângerile': 'LAM', 'Ezechiel': 'EZK', 'Daniel': 'DAN',
    'Osea': 'HOS', 'Ioel': 'JOL', 'Amos': 'AMO', 'Obadia': 'OBA',
    'Iona': 'JON', 'Mica': 'MIC', 'Naum': 'NAM', 'Habacuc': 'HAB',
    'Țefania': 'ZEP', 'Hagai': 'HAG', 'Zaharia': 'ZEC', 'Maleahi': 'MAL',
    'Matei': 'MAT', 'Marcu': 'MRK', 'Luca': 'LUK', 'Ioan': 'JHN',
    'Faptele Apostolilor': 'ACT', 'Romani': 'ROM', '1 Corinteni': '1CO',
    '2 Corinteni': '2CO', 'Galateni': 'GAL', 'Efeseni': 'EPH',
    'Filipeni': 'PHP', 'Coloseni': 'COL', '1 Tesaloniceni': '1TH',
    '2 Tesaloniceni': '2TH', '1 Timotei': '1TI', '2 Timotei': '2TI',
    'Tit': 'TIT', 'Filimon': 'PHM', 'Evrei': 'HEB', 'Iacov': 'JAS',
    '1 Petru': '1PE', '2 Petru': '2PE', '1 Ioan': '1JN', '2 Ioan': '2JN',
    '3 Ioan': '3JN', 'Iuda': 'JUD', 'Apocalipsa': 'REV'
  };

  // O trimitere: [Carte] capitol:versete, unde versetele sunt „4”, „4-8”
  // sau o lista „18, 32”. Fara carte (dupa „;”) e aceeasi carte ca inainte:
  // „Faptele Apostolilor 8:14–17; 19:1–6”. Numele lungi primele, ca
  // „1 Ioan” sa nu fie citit ca „Ioan”.
  const nume = Object.keys(CARTI).sort((a, b) => b.length - a.length)
    .map(n => n.replace(/ /g, '\\s+')).join('|');
  const BUCATA = '\\d+(?:\\s*[-–]\\s*\\d+)?';
  const REF = new RegExp(
    `(?:(${nume})\\s+)?(\\d+):(${BUCATA}(?:,\\s*\\d+(?:\\s*[-–]\\s*\\d+)?(?!\\d*:)(?!\\s+[A-ZĂÂÎȘȚ]))*)`, 'g');

  // „18, 32” / „10-19” → [[18,18],[32,32]] / [[10,19]]
  function intervale(text) {
    return text.split(',').map(b => {
      const [a, z] = b.split(/[-–]/).map(n => parseInt(n, 10));
      return [a, z || a];
    });
  }

  // Inlocuieste textul unui <strong> cu bucati: text simplu + <span> pentru
  // fiecare trimitere gasita
  function marcheaza(el) {
    const text = el.textContent;
    let carte = null;
    let ultim = 0;
    let gasit = false;
    const frag = document.createDocumentFragment();
    for (const m of text.matchAll(REF)) {
      const numeCarte = m[1] ? m[1].replace(/\s+/g, ' ') : carte;
      if (!numeCarte) continue;
      carte = numeCarte;
      gasit = true;
      if (m.index > ultim) frag.append(text.slice(ultim, m.index));
      const ref = document.createElement('span');
      ref.className = 'ref-verset';
      ref.tabIndex = 0;
      ref.textContent = m[0];
      ref.dataset.cod = CARTI[carte];
      ref.dataset.capitol = m[2];
      ref.dataset.versete = m[3].replace(/\s+/g, '');
      ref.dataset.titlu = `${carte} ${m[2]}:${m[3].replace(/\s+/g, ' ').replace(/\s*[-–]\s*/g, '–')}`;
      frag.append(ref);
      ultim = m.index + m[0].length;
    }
    if (!gasit) return;
    if (ultim < text.length) frag.append(text.slice(ultim));
    el.textContent = '';
    el.append(frag);
  }

  if (!zona) return;
  zona.querySelectorAll(selector).forEach(marcheaza);
  const refuri = zona.querySelectorAll('.ref-verset');
  if (!refuri.length) return;

  // Cartile deja cerute (cod → Promise cu JSON-ul)
  const carti = {};
  function carteaDupaCod(cod) {
    if (!carti[cod]) {
      carti[cod] = fetch(`/api/biblie/${cod}.json`)
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .catch(e => { delete carti[cod]; throw e; });
    }
    return carti[cod];
  }

  // Casuta, una singura pe pagina, pusa in <body> (ca acordeonul cu
  // overflow: hidden sa n-o taie)
  const tip = document.createElement('div');
  tip.className = 'verset-tooltip';
  tip.id = 'versetTooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  // Textul sta intr-un element al lui, care se deruleaza la pasajele lungi;
  // casuta din jur nu taie nimic, ca sa poata iesi sageata din ea
  const cutie = document.createElement('div');
  cutie.className = 'verset-tooltip-continut';
  tip.appendChild(cutie);
  document.body.appendChild(tip);

  let activ = null;      // trimiterea pentru care e deschisa casuta
  let cerere = 0;        // ca un raspuns intarziat sa nu scrie peste altul
  let ascunde = null;

  function continut(ref, carte) {
    const cap = carte.capitole[parseInt(ref.dataset.capitol, 10) - 1] || [];
    const versete = [];
    intervale(ref.dataset.versete).forEach(([a, z], i) => {
      if (i && versete.length) versete.push(null); // „…” intre bucati separate
      for (let v = a; v <= z; v++) if (cap[v - 1]) versete.push([v, cap[v - 1]]);
    });
    const ok = versete.some(Boolean);
    cutie.textContent = '';
    const titlu = document.createElement('p');
    titlu.className = 'verset-tooltip-titlu';
    titlu.textContent = ref.dataset.titlu;
    cutie.append(titlu);
    const p = document.createElement('p');
    p.className = 'verset-tooltip-text';
    if (!ok) p.textContent = 'Versetul nu a fost găsit.';
    const multe = versete.filter(Boolean).length > 1;
    versete.forEach(v => {
      if (!v) { p.append(' … '); return; }
      if (multe) {
        const nr = document.createElement('sup');
        nr.textContent = v[0];
        p.append(nr);
      }
      p.append(v[1] + ' ');
    });
    cutie.append(p);
    cutie.scrollTop = 0;
  }

  function mesaj(ref, text) {
    cutie.textContent = '';
    const titlu = document.createElement('p');
    titlu.className = 'verset-tooltip-titlu';
    titlu.textContent = ref.dataset.titlu;
    const p = document.createElement('p');
    p.className = 'verset-tooltip-text verset-tooltip-stare';
    p.textContent = text;
    cutie.append(titlu, p);
  }

  // Deasupra trimiterii daca are loc, altfel dedesubt; pe orizontala
  // centrata pe ea, dar mereu in ecran. Sageata casutei arata spre mijlocul
  // trimiterii (--sageata), chiar daca marginea ecranului a impins casuta.
  function aseaza() {
    if (!activ) return;
    // O trimitere rupta pe doua randuri are doua dreptunghiuri: sageata
    // arata spre cel de langa casuta
    const randuri = activ.getClientRects();
    if (!randuri.length) return;
    const prim = randuri[0];
    const ultim = randuri[randuri.length - 1];
    const margine = 12;  // pana la marginea ecranului
    const distanta = 12; // pana la trimitere; aici intra sageata
    const lat = tip.offsetWidth;
    const inalt = tip.offsetHeight;
    const sus = prim.top - inalt - distanta >= margine;
    const r = sus ? prim : ultim;
    const mijloc = r.left + r.width / 2;
    let stanga = mijloc - lat / 2;
    stanga = Math.max(margine, Math.min(stanga, document.documentElement.clientWidth - lat - margine));
    const top = sus ? r.top - inalt - distanta : r.bottom + distanta;
    // Nu mai aproape de 18px de capete, unde sunt colturile rotunjite
    const sageata = Math.max(18, Math.min(mijloc - stanga, lat - 18));
    tip.style.setProperty('--sageata', sageata + 'px');
    tip.classList.toggle('verset-tooltip-dedesubt', !sus);
    tip.style.left = stanga + window.scrollX + 'px';
    tip.style.top = top + window.scrollY + 'px';
  }

  function arata(ref) {
    clearTimeout(ascunde);
    if (activ === ref && !tip.hidden) return;
    if (activ) activ.removeAttribute('aria-describedby');
    activ = ref;
    ref.setAttribute('aria-describedby', 'versetTooltip');
    const nr = ++cerere;
    mesaj(ref, 'Se încarcă…');
    tip.hidden = false;
    aseaza();
    carteaDupaCod(ref.dataset.cod)
      .then(carte => { if (nr === cerere) { continut(ref, carte); aseaza(); } })
      .catch(() => { if (nr === cerere) { mesaj(ref, 'Versetul nu s-a putut încărca.'); aseaza(); } });
  }

  function inchide() {
    clearTimeout(ascunde);
    cerere++;
    tip.hidden = true;
    if (activ) activ.removeAttribute('aria-describedby');
    activ = null;
  }
  const inchideCurand = () => { clearTimeout(ascunde); ascunde = setTimeout(inchide, 200); };

  // Mouse: apare la hover; ramane deschisa cat timp mouse-ul e pe trimitere
  // sau pe casuta (ca textul lung sa se poata derula). Atingere: apare/se
  // inchide la apasare. Tastatura: la focus, Escape o inchide.
  let tipApasare = 'mouse';
  refuri.forEach(ref => {
    ref.addEventListener('pointerdown', e => { tipApasare = e.pointerType; });
    ref.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') arata(ref); });
    ref.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') inchideCurand(); });
    ref.addEventListener('click', e => {
      e.stopPropagation();
      // Cu mouse-ul, click-ul o lasa deschisa; la atingere, a doua apasare
      // pe aceeasi trimitere o inchide
      if (tipApasare !== 'mouse' && activ === ref && !tip.hidden) inchide();
      else arata(ref);
    });
    // Doar focusul de la tastatura (Tab); atingerea are click-ul de mai sus
    ref.addEventListener('focus', () => {
      ref.dataset.tastatura = ref.matches(':focus-visible') ? '1' : '';
      if (ref.dataset.tastatura) arata(ref);
    });
    ref.addEventListener('blur', () => { if (ref.dataset.tastatura) inchideCurand(); });
  });
  tip.addEventListener('pointerenter', () => clearTimeout(ascunde));
  tip.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') inchideCurand(); });
  document.addEventListener('click', e => {
    if (!tip.hidden && !tip.contains(e.target)) inchide();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tip.hidden) inchide(); });
  window.addEventListener('resize', inchide);
};

(function () {
  const date = document.currentScript ? document.currentScript.dataset : {};
  if ('manual' in date) return;
  window.VerseteTooltip(document.querySelector(date.versete || 'main'));
})();
