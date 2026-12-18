// ── Biblia: ce folosesc ambele pagini ────────────────────────────────────
// /biblia (cititorul, assets/js/biblia.js) si /plan-de-citire (planul cu
// calendarul, assets/js/plan-de-citire.js). Se incarca inaintea lor si pune
// totul in window.Biblia.
//
// Textul e Biblia Cornilescu din api/biblie/{COD}.json (o carte pe fisier,
// coduri USFM: GEN, PSA, JHN ...), aceeasi ca la versetul zilei.
//
// Planul, Biblia intr-un an in ordine (Geneza -> Apocalipsa), e in
// api/biblie/plan-un-an.json: 365 de lecturi, una pe zi de la 1 ianuarie,
// fiecare { min: minute de citit, c: [[carte, de la cap., pana la cap.], ...] }.
// E legat de calendar: la aceeasi data toata biserica citeste acelasi pasaj,
// in fiecare an. 29 februarie nu are lectura: e zi de recuperare.
// Lecturile de maine nu se pot deschide, doar cea de azi si cele trecute.
//
// Progresul sta doar in browser (localStorage „planCitire”, vezi
// /data-consent), pe ani: { "2026": { "inceput": "12-17", "citite": [...] } }.
// „inceput” e cea mai veche zi bifata: zilele ratate se socotesc de acolo,
// nu de la 1 ianuarie, ca cine incepe in decembrie sa nu aiba 350 de restante.
window.Biblia = (function () {
  // [cod, nume, numar de capitole], in ordinea din Biblie; primele 39 sunt
  // Vechiul Testament. Scrise aici ca lista sa apara fara sa descarcam
  // toate cartile.
  const CARTI = [
    ['GEN', 'Geneza', 50], ['EXO', 'Exodul', 40], ['LEV', 'Leviticul', 27],
    ['NUM', 'Numeri', 36], ['DEU', 'Deuteronomul', 34], ['JOS', 'Iosua', 24],
    ['JDG', 'Judecătorii', 21], ['RUT', 'Rut', 4], ['1SA', '1 Samuel', 31],
    ['2SA', '2 Samuel', 24], ['1KI', '1 Împăraților', 22],
    ['2KI', '2 Împăraților', 25], ['1CH', '1 Cronici', 29],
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
  const TZ = 'Europe/Vienna';
  const CHEIE = 'planCitire';

  const indexCarte = cod => CARTI.findIndex(c => c[0] === cod);
  const numeCarte = cod => CARTI[indexCarte(cod)][1];
  const nrCapitole = cod => CARTI[indexCarte(cod)][2];
  // Titlul unui capitol: „Ioan 3”, „Psalmul 23”, „Obadia” (carte de un capitol)
  const titluCapitol = (cod, cap) => nrCapitole(cod) === 1 ? numeCarte(cod)
    : `${cod === 'PSA' ? 'Psalmul' : numeCarte(cod)} ${cap}`;

  // „13 minute”, „20 de minute” (de la 20 in sus se pune „de”)
  const cuDe = n => (n % 100 >= 20 || n % 100 === 0 ? 'de ' : '');
  const minuteText = n => `${n} ${cuDe(n)}minute`;
  const zileText = n => (n === 1 ? '1 zi' : `${n} ${cuDe(n)}zile`);

  // Legatura spre o pagina a site-ului: pe server adresa curata (/biblia),
  // local (Live Server, fara .htaccess) cu .html, ca sa se poata testa
  const pagina = nume => `/${nume}${location.pathname.endsWith('.html') ? '.html' : ''}`;

  // ── Zilele ──────────────────────────────────────────────────────────
  // Ziua de azi in Austria, ca la versetul zilei
  const azi = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  const an = azi.slice(0, 4);
  const ziAzi = azi.slice(5); // „12-17”

  const dataDin = lz => new Date(`${an}-${lz}T12:00:00Z`);
  // „17 decembrie”; cu ziSaptamanii: „Joi, 17 decembrie”
  function etichetaZi(lz, ziSaptamanii) {
    const s = dataDin(lz).toLocaleDateString('ro-RO', ziSaptamanii
      ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }
      : { day: 'numeric', month: 'long', timeZone: 'UTC' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // Zilele dintre doua date („LL-ZZ”), inclusiv capetele, in anul curent
  function zileIntre(de, pana) {
    const zile = [];
    const d = dataDin(de), sfarsit = dataDin(pana);
    while (d <= sfarsit) {
      zile.push(d.toISOString().slice(5, 10));
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return zile;
  }

  // „Geneza 1–3”, „Tit 1–3, Filimon”
  function etichetaPasaj(segmente) {
    return segmente.map(([cod, de, pana]) => {
      if (pana === de) return titluCapitol(cod, de); // „Filimon”, „Psalmul 119”
      return `${numeCarte(cod)} ${de}–${pana}`;
    }).join(', ');
  }

  // ── Planul ──────────────────────────────────────────────────────────
  const api = {
    CARTI, NR_VT: 39, indexCarte, numeCarte, nrCapitole, titluCapitol,
    cuDe, minuteText, zileText, pagina,
    azi, an, ziAzi, dataDin, etichetaZi, zileIntre, etichetaPasaj,
    plan: null,   // „LL-ZZ” -> segmente; null pana soseste (sau daca lipseste)
    minute: {},   // „LL-ZZ” -> minute de citit
  };

  let incarcare = null;
  api.incarcaPlan = function () {
    if (!incarcare) {
      incarcare = fetch('/api/biblie/plan-un-an.json')
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .then(lecturi => {
          // O lectura pe zi, de la 1 ianuarie; 29 februarie se sare
          const zile = zileIntre('01-01', '12-31').filter(lz => lz !== '02-29');
          const p = {};
          lecturi.forEach((l, i) => {
            if (!zile[i]) return;
            p[zile[i]] = l.c;
            api.minute[zile[i]] = l.min;
          });
          api.plan = p;
          return p;
        });
    }
    return incarcare;
  };

  // Ziua de dinainte / de dupa din plan; niciodata peste azi
  api.ziVecina = (lz, pas) => {
    const zile = api.plan ? Object.keys(api.plan) : [];
    const z = zile[zile.indexOf(lz) + pas];
    return z && z <= ziAzi ? z : null;
  };

  // ── Progresul (doar in browser) ─────────────────────────────────────
  function toataStarea() {
    try { return JSON.parse(localStorage.getItem(CHEIE)) || {}; } catch (e) { return {}; }
  }
  api.stare = function () {
    const s = toataStarea()[an];
    return s && Array.isArray(s.citite) ? s : { inceput: null, citite: [] };
  };
  api.eCitita = lz => api.stare().citite.includes(lz);

  const ascultatori = [];
  // fn se cheama cand se schimba bifele: pe pagina asta, in alta fila sau
  // cand te intorci cu „Inapoi” la o pagina pastrata de browser
  api.laSchimbare = fn => ascultatori.push(fn);
  const anunta = () => ascultatori.forEach(fn => fn());
  window.addEventListener('storage', e => { if (e.key === CHEIE) anunta(); });
  window.addEventListener('pageshow', e => { if (e.persisted) anunta(); });

  api.bifeaza = function (lz, citita) {
    const st = api.stare();
    const citite = new Set(st.citite);
    if (citita) citite.add(lz); else citite.delete(lz);
    st.citite = [...citite].sort();
    if (citita && (!st.inceput || lz < st.inceput)) st.inceput = lz;
    const toata = toataStarea();
    toata[an] = st;
    try { localStorage.setItem(CHEIE, JSON.stringify(toata)); } catch (e) { /* browser fara stocare */ }
    anunta();
  };

  // Zilele ratate: de la prima zi bifata pana ieri, cu lectura, nebifate
  api.restante = function () {
    const st = api.stare();
    if (!api.plan || !st.inceput || st.inceput >= ziAzi) return [];
    const ieri = dataDin(ziAzi);
    ieri.setUTCDate(ieri.getUTCDate() - 1);
    return zileIntre(st.inceput, ieri.toISOString().slice(5, 10))
      .filter(lz => api.plan[lz] && !st.citite.includes(lz));
  };

  return api;
})();
