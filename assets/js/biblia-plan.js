// ── Biblia si planul de citire: ce folosesc mai multe pagini ─────────────
// Lista cartilor, ziua de azi si lecturile planului, pentru /biblia,
// /plan-de-citire si cardul cu lectura de azi de pe prima pagina
// (assets/js/lectura-azi.js). Se incarca inaintea lor si pune totul in
// window.BibliaPlan. Nu are nevoie de nimic din pagina.
window.BibliaPlan = (function () {
  // ── Cartile ─────────────────────────────────────────────────────────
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

  const indexCarte = cod => CARTI.findIndex(c => c[0] === cod);
  const numeCarte = cod => CARTI[indexCarte(cod)][1];
  const nrCapitole = cod => CARTI[indexCarte(cod)][2];
  // Numele cartii cand dupa el vine un capitol: „Psalmul 23”, nu „Psalmii 23”
  const numeLaCapitol = cod => (cod === 'PSA' ? 'Psalmul' : numeCarte(cod));
  // Titlul unui capitol: „Ioan 3”, „Psalmul 23”, „Obadia” (carte de un capitol)
  const titluCapitol = (cod, cap) => nrCapitole(cod) === 1 ? numeCarte(cod)
    : `${numeLaCapitol(cod)} ${cap}`;

  // Pasajul unei lecturi, [[carte, de la cap., pana la cap.], ...]:
  // „Geneza 1–3”, „Psalmul 119”, „Tit 1–3, Filimon”. La fel si in lectura.php.
  const pasaj = bucati => bucati.map(([cod, de, pana]) =>
    (pana === de ? titluCapitol(cod, de) : `${numeCarte(cod)} ${de}–${pana}`)).join(', ');

  // Legatura spre o pagina a site-ului: pe server adresa curata (/biblia),
  // local (Live Server, fara .htaccess) cu .html, ca sa se poata testa
  const pagina = nume => `/${nume}${location.pathname.endsWith('.html') ? '.html' : ''}`;

  // ── Planul ──────────────────────────────────────────────────────────
  const INCEPUT = '2027-01-01'; // prima zi a planului; pana atunci, doar anuntul
  const CHEIE = 'planCitire';   // bifele, in localStorage (vezi plan-de-citire.js)

  // Ziua de azi in Austria, ca la versetul zilei: „2027-01-06”
  const ziuaAcum = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vienna' }).format(new Date());

  // Proba, doar local (Live Server), ca planul sa se poata incerca inainte sa
  // inceapa: pana la INCEPUT pagina arata ca pe 6 februarie, cu un progres de
  // exemplu (tot ce a fost inainte e citit, in afara de patru zile).
  // ?azi=2027-03-10 o arata la fel in alta zi, cat e deschisa fila; ?azi= o
  // ia de la capat.
  function ziDeProba() {
    if (!/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(location.hostname)) return null;
    const adresa = new URL(location.href);
    if (adresa.searchParams.has('azi')) {
      sessionStorage.setItem('planAzi', adresa.searchParams.get('azi'));
      localStorage.removeItem('planProba');
      adresa.searchParams.delete('azi');
      history.replaceState(null, '', adresa);
    }
    const zi = sessionStorage.getItem('planAzi');
    if (/^\d{4}-\d{2}-\d{2}$/.test(zi)) return zi;
    return ziuaAcum() < INCEPUT ? '2027-02-06' : null;
  }
  const deProba = ziDeProba();

  // Lecturile unui an: „LL-ZZ” -> { min, c }, in ordine
  let cerut = null;
  async function lecturi(an) {
    cerut = cerut || fetch('/api/biblie/plan-un-an.json').then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
    let lista;
    try { lista = await cerut; } catch (e) { cerut = null; throw e; }
    const d = new Date(`${an}-01-01T12:00:00Z`);
    const zile = {};
    const urmatoareaZi = () => d.setUTCDate(d.getUTCDate() + 1);
    lista.forEach(lectura => {
      if (d.getUTCMonth() === 1 && d.getUTCDate() === 29) urmatoareaZi(); // zi de recuperare
      zile[d.toISOString().slice(5, 10)] = lectura;
      urmatoareaZi();
    });
    return zile;
  }

  // Bifele din browser, pe ani: { "2027": { "citite": ["01-01"] } }
  function bifele() {
    try { return JSON.parse(localStorage.getItem(CHEIE)) || {}; } catch (e) { return {}; }
  }

  return {
    CARTI, indexCarte, numeCarte, nrCapitole, numeLaCapitol, titluCapitol, pasaj, pagina,
    INCEPUT, CHEIE, ziuaAcum, deProba, lecturi, bifele,
  };
})();
