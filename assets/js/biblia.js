// ── Biblia: cititorul (/biblia) ───────────────────────────────────────
// Alegi cartea si capitolul; textul vine din api/biblie/ (vezi
// assets/js/biblia-comun.js, incarcat inainte, cu tot ce tine de plan).
// Fiecare carte se descarca doar cand e nevoie de ea si ramane in memorie.
//
// Adresa paginii pastreaza locul (se poate trimite cuiva):
//   ?c=JHN.3            un capitol
//   ?c=JHN.3&v=16-18    plus versetele evidentiate
//   ?zi=12-17           lectura unei zile din plan (de pe /plan-de-citire),
//                       doar azi sau o zi trecuta
//   fara nimic          Geneza 1
(function () {
  const B = window.Biblia;
  const { CARTI, NR_VT, indexCarte, numeCarte, nrCapitole, titluCapitol,
    ziAzi, etichetaZi, etichetaPasaj, ziVecina } = B;
  const SITE = 'https://sperantaperg.at/biblia';
  const $ = id => document.getElementById(id);

  const descarcate = new Map(); // cod -> Promise cu { nume, capitole }
  function carte(cod) {
    if (!descarcate.has(cod)) {
      descarcate.set(cod, fetch(`/api/biblie/${cod}.json`)
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .catch(e => { descarcate.delete(cod); throw e; }));
    }
    return descarcate.get(cod);
  }

  // ── Cititorul ───────────────────────────────────────────────────────
  const text = $('bibliaText');
  const alegeCarte = $('alegeCarte');
  const alegeCapitol = $('alegeCapitol');
  const grid = $('gridCapitole');
  const inapoi = $('inapoi');
  const inainte = $('inainte');

  // Ce e afisat: { tip: 'capitol', cod, cap } sau { tip: 'zi', lz }
  let afisat = null;
  let cerere = 0; // doar ultima cerere se afiseaza (clickuri rapide)

  // Lista cartilor, pe Vechiul si Noul Testament
  [['Vechiul Testament', CARTI.slice(0, NR_VT)], ['Noul Testament', CARTI.slice(NR_VT)]]
    .forEach(([eticheta, lista]) => {
      const grup = document.createElement('optgroup');
      grup.label = eticheta;
      lista.forEach(([cod, nume]) => grup.appendChild(new Option(nume, cod)));
      alegeCarte.appendChild(grup);
    });

  function construiesteGrid(cod, capCurent) {
    grid.textContent = '';
    for (let n = 1; n <= nrCapitole(cod); n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'biblia-grid-nr' + (n === capCurent ? ' activ' : '');
      b.textContent = n;
      b.dataset.cap = n;
      grid.appendChild(b);
    }
  }
  function deschideGrid(deschis) {
    grid.hidden = !deschis;
    alegeCapitol.setAttribute('aria-expanded', String(deschis));
  }

  // Capitolul de dinainte / de dupa, trecand si dintr-o carte in alta
  function vecin(cod, cap, pas) {
    let i = indexCarte(cod), c = cap + pas;
    if (c < 1) { i--; if (i < 0) return null; c = CARTI[i][2]; }
    if (c > CARTI[i][2]) { i++; if (i >= CARTI.length) return null; c = 1; }
    return { cod: CARTI[i][0], cap: c };
  }

  function seteazaAdresa(cautare) {
    history.replaceState(null, '', location.pathname + cautare);
  }

  // Cititorul urca in ecran doar daca utilizatorul a coborat sub inceputul lui
  function urcaLaCititor() {
    const sus = $('cititor').getBoundingClientRect().top;
    if (sus < 0) $('cititor').scrollIntoView({ behavior: 'smooth' });
  }

  function seIncarca(nr) {
    // Mesajul apare doar daca dureaza, ca la un capitol deja descarcat
    // sa nu clipeasca
    setTimeout(() => {
      if (nr === cerere && text.getAttribute('aria-busy') === 'true') {
        text.textContent = '';
        const p = document.createElement('p');
        p.className = 'biblia-mesaj';
        p.textContent = 'Se încarcă…';
        text.appendChild(p);
      }
    }, 200);
    text.setAttribute('aria-busy', 'true');
  }
  function eroare(nr, reincearca) {
    if (nr !== cerere) return;
    text.removeAttribute('aria-busy');
    text.textContent = '';
    const p = document.createElement('p');
    p.className = 'biblia-mesaj';
    p.textContent = 'Textul nu s-a putut încărca. Verifică internetul și încearcă din nou.';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = 'Încearcă din nou';
    b.addEventListener('click', reincearca);
    text.append(p, b);
  }

  function blocCapitol(cod, cap, versete) {
    const sect = document.createElement('section');
    sect.className = 'biblia-capitol';
    const h = document.createElement('h2');
    h.className = 'biblia-capitol-titlu';
    h.textContent = titluCapitol(cod, cap);
    const p = document.createElement('p');
    p.className = 'biblia-versete';
    versete.forEach((t, i) => {
      const v = document.createElement('span');
      v.className = 'biblia-verset';
      v.dataset.cod = cod;
      v.dataset.cap = cap;
      v.dataset.v = i + 1;
      const nr = document.createElement('sup');
      nr.className = 'biblia-nr';
      nr.textContent = i + 1;
      v.append(nr, t);
      p.append(v, ' ');
    });
    sect.append(h, p);
    return sect;
  }

  // Butoanele de sub text: capitolul de dinainte / de dupa
  function josCapitole(cod, cap) {
    const jos = document.createElement('div');
    jos.className = 'biblia-jos';
    [[vecin(cod, cap, -1), 'inapoi'], [vecin(cod, cap, 1), 'inainte']].forEach(([v, sens]) => {
      if (!v) { jos.appendChild(document.createElement('span')); return; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn-transparent biblia-jos-${sens}`;
      const nume = titluCapitol(v.cod, v.cap);
      b.textContent = sens === 'inapoi' ? `‹ ${nume}` : `${nume} ›`;
      b.addEventListener('click', () => { arataCapitol(v.cod, v.cap); urcaLaCititor(); });
      jos.appendChild(b);
    });
    return jos;
  }

  async function arataCapitol(cod, cap, versete) {
    const nr = ++cerere;
    afisat = { tip: 'capitol', cod, cap };
    anuleazaSelectia();
    alegeCarte.value = cod;
    alegeCapitol.textContent = nrCapitole(cod) === 1 ? 'Capitolul 1' : `Capitolul ${cap}`;
    construiesteGrid(cod, cap);
    deschideGrid(false);
    inapoi.disabled = !vecin(cod, cap, -1);
    inainte.disabled = !vecin(cod, cap, 1);
    inapoi.setAttribute('aria-label', 'Capitolul anterior');
    inainte.setAttribute('aria-label', 'Capitolul următor');
    // Un capitol oarecare: fara eticheta deasupra (doar la lectura unei zile)
    $('cititorEticheta').hidden = true;
    seteazaAdresa(`?c=${cod}.${cap}` + (versete ? `&v=${versete[0]}${versete[1] > versete[0] ? '-' + versete[1] : ''}` : ''));
    seIncarca(nr);
    let date;
    try { date = await carte(cod); } catch (e) { return eroare(nr, () => arataCapitol(cod, cap, versete)); }
    if (nr !== cerere) return;
    text.removeAttribute('aria-busy');
    text.textContent = '';
    text.append(blocCapitol(cod, cap, date.capitole[cap - 1] || []), josCapitole(cod, cap));
    if (versete) evidentiaza(cod, cap, versete);
  }

  async function arataZi(lz) {
    // O zi care n-a venit inca (si din adresa): lectura de azi
    if (lz > ziAzi) return arataZi(ziAzi);
    const segmente = B.plan && B.plan[lz];
    if (!segmente) {
      // 29 februarie (sau o zi gresita in adresa): lectura de dinainte
      const inainte = B.plan && Object.keys(B.plan).filter(k => k < lz).pop();
      return inainte ? arataZi(inainte) : arataCapitol('GEN', 1);
    }
    const nr = ++cerere;
    afisat = { tip: 'zi', lz };
    anuleazaSelectia();
    const [primaCarte] = segmente[0];
    alegeCarte.value = primaCarte;
    alegeCapitol.textContent = 'Capitolul';
    construiesteGrid(primaCarte, 0);
    deschideGrid(false);
    inapoi.disabled = !ziVecina(lz, -1);
    inainte.disabled = !ziVecina(lz, 1);
    inapoi.setAttribute('aria-label', 'Lectura zilei anterioare');
    inainte.setAttribute('aria-label', 'Lectura zilei următoare');
    $('cititorEticheta').textContent = `Lectura din ${etichetaZi(lz)}`;
    $('cititorEticheta').hidden = false;
    seteazaAdresa(`?zi=${lz}`);
    seIncarca(nr);
    let cartile;
    try {
      cartile = await Promise.all(segmente.map(([cod]) => carte(cod)));
    } catch (e) { return eroare(nr, () => arataZi(lz)); }
    if (nr !== cerere) return;
    text.removeAttribute('aria-busy');
    text.textContent = '';
    segmente.forEach(([cod, de, pana], i) => {
      for (let cap = de; cap <= pana; cap++) {
        text.appendChild(blocCapitol(cod, cap, cartile[i].capitole[cap - 1] || []));
      }
    });

    // Sub lectura: bifa zilei si lectura urmatoare
    const jos = document.createElement('div');
    jos.className = 'biblia-jos biblia-jos-zi';
    const eticheta = document.createElement('label');
    eticheta.className = 'biblia-bifa biblia-jos-bifa';
    const bifa = document.createElement('input');
    bifa.type = 'checkbox';
    bifa.dataset.zi = lz;
    bifa.checked = B.eCitita(lz);
    bifa.addEventListener('change', () => B.bifeaza(lz, bifa.checked));
    eticheta.append(bifa, ` Am citit lectura din ${etichetaZi(lz)}`);
    jos.appendChild(eticheta);
    // Lectura urmatoare (doar daca nu e maine), altfel inapoi la plan
    const urm = ziVecina(lz, 1);
    if (urm) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-transparent';
      b.textContent = 'Lectura următoare ›';
      b.addEventListener('click', () => { arataZi(urm); urcaLaCititor(); });
      jos.appendChild(b);
    } else {
      const a = document.createElement('a');
      a.className = 'btn btn-transparent';
      a.href = B.pagina('plan-de-citire');
      a.textContent = 'Planul de citire ›';
      jos.appendChild(a);
    }
    text.appendChild(jos);
  }

  // Versetele din adresa (&v=16-18): evidentiate si aduse in ecran
  function evidentiaza(cod, cap, [de, pana]) {
    let primul = null;
    text.querySelectorAll('.biblia-verset').forEach(v => {
      const n = +v.dataset.v;
      if (v.dataset.cod === cod && +v.dataset.cap === cap && n >= de && n <= pana) {
        v.classList.add('evidentiat');
        if (!primul) primul = v;
      }
    });
    if (primul) primul.scrollIntoView({ block: 'center' });
  }

  // ── Comenzile cititorului ───────────────────────────────────────────
  alegeCarte.addEventListener('change', () => { arataCapitol(alegeCarte.value, 1); });
  alegeCapitol.addEventListener('click', () => {
    if (afisat && afisat.tip === 'zi') construiesteGrid(alegeCarte.value, 0);
    deschideGrid(grid.hidden);
  });
  grid.addEventListener('click', e => {
    const b = e.target.closest('.biblia-grid-nr');
    if (b) arataCapitol(alegeCarte.value, +b.dataset.cap);
  });
  function pas(sens) {
    if (!afisat) return;
    if (afisat.tip === 'zi') {
      const lz = ziVecina(afisat.lz, sens);
      if (lz) arataZi(lz);
    } else {
      const v = vecin(afisat.cod, afisat.cap, sens);
      if (v) arataCapitol(v.cod, v.cap);
    }
  }
  inapoi.addEventListener('click', () => pas(-1));
  inainte.addEventListener('click', () => pas(1));

  // ── Selectia de versete: copiaza / distribuie ───────────────────────
  // Un tap pe un verset il selecteaza (inca un tap il deselecteaza); se pot
  // alege mai multe din acelasi capitol. Jos apare bara cu actiunile.
  const bara = $('bibliaActiuni');
  let selectate = []; // elementele .biblia-verset, in ordinea din text

  function anuleazaSelectia() {
    selectate.forEach(v => v.classList.remove('selectat'));
    selectate = [];
    bara.hidden = true;
  }

  // „Ioan 3:16-18” sau „Ioan 3:16, 18”
  function referinta() {
    const { cod, cap } = selectate[0].dataset;
    const nr = selectate.map(v => +v.dataset.v);
    const bucati = [];
    nr.forEach(n => {
      const u = bucati[bucati.length - 1];
      if (u && n === u[1] + 1) u[1] = n; else bucati.push([n, n]);
    });
    const lista = bucati.map(([a, b]) => (b > a ? `${a}-${b}` : `${a}`)).join(', ');
    return `${numeCarte(cod)} ${cap}:${lista}`;
  }
  function textSelectat() {
    return selectate.map(v => v.lastChild.textContent).join(' ');
  }
  function linkSelectie() {
    const { cod, cap } = selectate[0].dataset;
    const nr = selectate.map(v => +v.dataset.v);
    const de = Math.min(...nr), pana = Math.max(...nr);
    return `${SITE}?c=${cod}.${cap}&v=${de}${pana > de ? '-' + pana : ''}`;
  }

  text.addEventListener('click', e => {
    const v = e.target.closest('.biblia-verset');
    if (!v) return;
    // Alt capitol decat cel selectat: selectia incepe de la capat
    if (selectate.length && (selectate[0].dataset.cod !== v.dataset.cod || selectate[0].dataset.cap !== v.dataset.cap)) {
      anuleazaSelectia();
    }
    if (selectate.includes(v)) {
      v.classList.remove('selectat');
      selectate = selectate.filter(x => x !== v);
    } else {
      v.classList.add('selectat');
      selectate.push(v);
      selectate.sort((a, b) => a.dataset.v - b.dataset.v);
    }
    bara.hidden = !selectate.length;
    if (selectate.length) $('actiuniRef').textContent = referinta();
  });

  $('actiuneInchide').addEventListener('click', anuleazaSelectia);

  $('actiuneCopiaza').addEventListener('click', async () => {
    if (!selectate.length) return;
    const continut = `„${textSelectat()}”\n— ${referinta()}`;
    let ok = false;
    try { await navigator.clipboard.writeText(continut); ok = true; } catch (e) {
      // Browsere vechi sau pagina fara https: varianta clasica
      const t = document.createElement('textarea');
      t.value = continut;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      t.remove();
    }
    // Doar textul se schimba; iconita ramane
    const eticheta = $('actiuneCopiaza').querySelector('span');
    eticheta.textContent = ok ? 'Copiat!' : 'Nu s-a putut copia';
    setTimeout(() => { eticheta.textContent = 'Copiază'; }, 1600);
  });

  // Ca la versetul zilei: meniul de share al telefonului; unde nu exista,
  // WhatsApp. Formatarea e cea din WhatsApp (_cursiv_, *gros*).
  $('actiuneDistribuie').addEventListener('click', async () => {
    if (!selectate.length) return;
    const mesaj = `_„${textSelectat()}”_\n— *${referinta()}*\n\n${linkSelectie()}`;
    if (navigator.share) {
      try { await navigator.share({ title: referinta(), text: mesaj }); } catch (e) { /* anulat */ }
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(mesaj), '_blank', 'noopener');
  });

  // ── Legatura spre plan (sus) si bifa de sub lectura unei zile ───────
  function actualizeazaPlan() {
    if (!B.plan) return;
    const segmente = B.plan[ziAzi];
    $('spreplanAzi').textContent = segmente
      ? `Azi: ${etichetaPasaj(segmente)}`
      : 'Azi e zi de recuperare';
    $('spreplan').href = B.pagina('plan-de-citire');
    $('spreplan').hidden = false;
    const jos = document.querySelector('.biblia-jos-bifa input');
    if (jos) jos.checked = B.eCitita(jos.dataset.zi);
  }
  B.laSchimbare(actualizeazaPlan);

  // ── Pornire: ce cere adresa ─────────────────────────────────────────
  function dinAdresa() {
    const q = new URLSearchParams(location.search);
    const c = /^([1-3]?[A-Z]{2,3})\.(\d{1,3})$/.exec((q.get('c') || '').toUpperCase());
    if (c && indexCarte(c[1]) >= 0) {
      const cap = Math.min(Math.max(+c[2], 1), nrCapitole(c[1]));
      const v = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(q.get('v') || '');
      const versete = v ? [+v[1], Math.max(+v[1], +(v[2] || v[1]))] : null;
      return () => arataCapitol(c[1], cap, versete);
    }
    const zi = q.get('zi');
    if (zi && /^\d{2}-\d{2}$/.test(zi) && B.plan) return () => arataZi(zi);
    return () => arataCapitol('GEN', 1);
  }

  B.incarcaPlan()
    .then(actualizeazaPlan)
    .catch(() => { /* fara plan: ramane doar cititorul */ })
    .finally(() => { dinAdresa()(); });
})();
