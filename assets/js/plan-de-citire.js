// ── Planul de citire (/plan-de-citire) ──────────────────────────────────
// Biblia intr-un an, in ordine (Geneza -> Apocalipsa), din
// api/biblie/plan-un-an.json: 365 de lecturi, una pe zi de la 1 ianuarie,
// fiecare { min: minute de citit, c: [[carte, de la cap., pana la cap.], ...] }.
// E legat de calendar: la aceeasi data toata biserica citeste acelasi pasaj,
// in fiecare an. 29 februarie nu are lectura: e zi de recuperare. Lecturile
// care vin nu se pot deschide, doar cea de azi si cele trecute.
//
// Pagina are doua vederi, hotarate in <head> (html[data-citire]):
//   /plan-de-citire            planul: progresul, lectura de azi, calendarul
//                              si ce ai de recuperat
//   /plan-de-citire?zi=01-06   lectura unei zile, citita aici, cu „Am citit”
//                              la sfarsit (textul il pune biblia-comun.js)
// Pana la INCEPUT se vede doar anuntul cu ziua in care pornim.
//
// Progresul sta doar in browser (localStorage „planCitire”, vezi
// /data-consent), pe ani: { "2027": { "citite": ["01-01", "01-02"] } }.
(function () {
  const INCEPUT = '2027-01-01';
  const TZ = 'Europe/Vienna';
  const CHEIE = 'planCitire';
  const B = window.Biblia;
  const $ = id => document.getElementById(id);
  const PAGINA = B.pagina('plan-de-citire');
  const cititor = document.documentElement.hasAttribute('data-citire'); // vederea 2
  const linkZi = lz => `${PAGINA}?zi=${lz}`;

  // ── Zilele ──────────────────────────────────────────────────────────
  // Ziua de azi in Austria, ca la versetul zilei: „2027-01-06”
  const ziuaAcum = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());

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
  // Se pune o singura data, ca bifele facute la incercare sa ramana
  function progresDeProba() {
    if (localStorage.getItem('planProba') === deProba) return;
    const sarite = ['01-09', '01-10', '01-19', '01-27'];
    const citite = zile.filter(lz => lz < ziAzi && !sarite.includes(lz));
    localStorage.setItem(CHEIE, JSON.stringify({ [an]: { citite } }));
    localStorage.setItem('planProba', deProba);
  }

  const deProba = ziDeProba();
  const azi = deProba || ziuaAcum();
  const aInceput = azi >= INCEPUT;
  const an = (aInceput ? azi : INCEPUT).slice(0, 4);
  // Zilele planului sunt „LL-ZZ”; inainte de inceput toate sunt in viitor
  const ziAzi = aInceput ? azi.slice(5) : '00-00';

  const dataDin = lz => new Date(`${an}-${lz}T12:00:00Z`);
  const iso = d => d.toISOString().slice(0, 10);
  const urmatoareaZi = d => d.setUTCDate(d.getUTCDate() + 1);
  // „6 ianuarie”; cu ziua saptamanii: „miercuri, 6 ianuarie”
  const eticheta = (lz, cuZiua) => dataDin(lz).toLocaleDateString('ro-RO',
    { weekday: cuZiua ? 'long' : undefined, day: 'numeric', month: 'long', timeZone: 'UTC' });

  // „13 minute”, „20 de minute” (de la 20 in sus se pune „de”)
  const cate = (n, ce) => `${n} ${n % 100 >= 20 || n % 100 === 0 ? 'de ' : ''}${ce}`;
  const cateZile = n => (n === 1 ? '1 zi' : cate(n, 'zile'));

  // „Geneza 1–3”, „Psalmul 119”, „Tit 1–3, Filimon”
  const pasaj = lz => plan[lz].c.map(([cod, de, pana]) =>
    (pana === de ? B.titluCapitol(cod, de) : `${B.numeCarte(cod)} ${de}–${pana}`)).join(', ');

  // ── Planul ──────────────────────────────────────────────────────────
  const plan = {}; // „LL-ZZ” -> { min, c }
  let zile = [];   // zilele cu lectura, in ordine

  async function incarcaPlanul() {
    const r = await fetch('/api/biblie/plan-un-an.json');
    if (!r.ok) throw new Error(r.status);
    const d = dataDin('01-01');
    (await r.json()).forEach(lectura => {
      if (iso(d).endsWith('-02-29')) urmatoareaZi(d); // zi de recuperare
      plan[iso(d).slice(5)] = lectura;
      urmatoareaZi(d);
    });
    zile = Object.keys(plan);
  }

  // ── Progresul (doar in browser) ─────────────────────────────────────
  let inMemorie = null; // daca browserul nu ne lasa sa scriem, tine cat e deschisa pagina
  function toataStarea() {
    if (inMemorie) return inMemorie;
    try { return JSON.parse(localStorage.getItem(CHEIE)) || {}; } catch (e) { return {}; }
  }
  function zileCitite() {
    const s = toataStarea()[an];
    return new Set(s && Array.isArray(s.citite) ? s.citite : []);
  }
  function comutaBifa(lz) {
    const citite = zileCitite();
    const bifat = !citite.delete(lz);
    if (bifat) citite.add(lz);
    const stare = { ...toataStarea(), [an]: { citite: [...citite].sort() } };
    try { localStorage.setItem(CHEIE, JSON.stringify(stare)); } catch (e) { inMemorie = stare; }
    if (bifat) anunta(citite); else $('planNotificare').replaceChildren();
  }
  const cateCitite = citite => zile.filter(lz => citite.has(lz)).length;
  // Zilele de recuperat: necitite, de la prima zi bifata pana ieri. Nu de la
  // 1 ianuarie: cine incepe in martie n-are 60 de restante.
  function restante(citite) {
    const prima = zile.find(lz => citite.has(lz));
    return prima ? zile.filter(lz => lz > prima && lz < ziAzi && !citite.has(lz)) : [];
  }

  // Dupa fiecare „Am citit”, un toast mic care pleaca singur: „Ești la zi”
  // cand azi e citit si nu mai e nimic de recuperat
  function anunta(citite) {
    const laZi = citite.has(ziAzi) && !restante(citite).length;
    const card = document.createElement('div');
    card.className = 'plan-notificare';
    card.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 12 9 17 20 6"/></svg>
      <strong>${laZi ? 'Ești la zi' : 'Încă o zi citită'}</strong> <span>${cateCitite(citite)} din ${zile.length}</span>`;
    card.addEventListener('animationend', e => { if (e.target === card) card.remove(); });
    $('planNotificare').replaceChildren(card);
  }

  // Deseneaza din nou cand bifele s-au schimbat in alta fila sau cand te
  // intorci cu „Inapoi” la o pagina pastrata de browser
  function laSchimbare(fn) {
    window.addEventListener('storage', e => { if (e.key === CHEIE) fn(); });
    window.addEventListener('pageshow', e => { if (e.persisted) fn(); });
  }

  // ═══ Vederea 1: planul ══════════════════════════════════════════════

  function deseneazaAzi(citite) {
    const lectura = plan[ziAzi];
    $('planData').textContent = `Azi, ${eticheta(ziAzi)}`;
    $('planButoane').hidden = !lectura;
    if (!lectura) { // 29 februarie
      $('planPasaj').textContent = 'Zi de recuperare';
      $('planZiua').textContent = 'Azi nu e lectură nouă.';
      return;
    }
    const citit = citite.has(ziAzi);
    $('planPasaj').textContent = pasaj(ziAzi);
    $('planZiua').textContent = `Ziua ${zile.indexOf(ziAzi) + 1} din ${zile.length} · cam ${cate(lectura.min, 'minute')}`;
    $('planCiteste').href = linkZi(ziAzi);
    // Dupa ce ai citit, „Citeste” nu mai e butonul principal
    $('planCiteste').classList.toggle('btn-transparent', citit);
    $('planBifa').setAttribute('aria-pressed', String(citit));
  }

  // Calendarul: pe telefon doar saptamana asta, cu „Vezi toata luna”; pe
  // calculator mereu luna intreaga. Grila are de fiecare data toata luna, iar
  // CSS-ul arata din ea cat trebuie. Lunile merg de la ianuarie pana la cea
  // de azi. Zilele de azi si cele trecute duc la lectura lor.
  const SVG_BIFA = '<svg class="plan-zi-bifa" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const lunaAzi = +ziAzi.slice(0, 2);
  let luna = lunaAzi;

  // Lunea saptamanii in care cade data
  function lunea(d) {
    const l = new Date(d);
    l.setUTCDate(l.getUTCDate() - (l.getUTCDay() + 6) % 7);
    return l;
  }

  function deseneazaCalendarul(citite, lipsa) {
    const prima = new Date(Date.UTC(+an, luna - 1, 1, 12));
    const ultima = new Date(Date.UTC(+an, luna, 0, 12));
    const luneaAsta = +lunea(dataDin(ziAzi));
    const nume = prima.toLocaleDateString('ro-RO', { month: 'long', timeZone: 'UTC' });
    $('calLuna').textContent = `${nume.charAt(0).toUpperCase()}${nume.slice(1)} ${an}`;
    $('calSageti').hidden = lunaAzi === 1; // in ianuarie nu ai unde merge
    $('calInapoi').disabled = luna <= 1;
    $('calInainte').disabled = luna >= lunaAzi;

    // Saptamani intregi, de luni pana duminica: la capete intra si zile din
    // lunile vecine (se vad doar in „Saptamana asta”)
    const celule = [];
    for (const d = lunea(prima); d <= ultima || d.getUTCDay() !== 1; urmatoareaZi(d)) {
      const lz = iso(d).slice(5);
      const deschis = iso(d).startsWith(an) && !!plan[lz] && lz <= ziAzi;
      const citit = deschis && citite.has(lz);
      const zi = document.createElement(deschis ? 'a' : 'span');
      zi.className = 'plan-zi';
      zi.classList.toggle('citit', citit);
      zi.classList.toggle('ratat', deschis && lipsa.includes(lz));
      zi.classList.toggle('inchis', !deschis);
      zi.classList.toggle('azi', iso(d) === azi);
      zi.classList.toggle('sapt', +lunea(d) === luneaAsta);
      zi.classList.toggle('alta-luna', d.getUTCMonth() !== luna - 1);
      zi.innerHTML = d.getUTCDate() + (citit ? SVG_BIFA : '');
      if (deschis) {
        zi.href = linkZi(lz);
        zi.title = pasaj(lz);
        zi.setAttribute('aria-label', `${eticheta(lz)}: ${pasaj(lz)}, ${citit ? 'citit' : 'necitit'}`);
      }
      celule.push(zi);
    }
    $('calGrila').replaceChildren(...celule);
    // Pentru trecerea saptamana <-> luna (CSS): cate randuri sunt si al
    // catelea e cel de azi
    const primaDinSapt = celule.findIndex(zi => zi.classList.contains('sapt'));
    $('planCalendar').style.setProperty('--randuri', celule.length / 7);
    $('planCalendar').style.setProperty('--rand', Math.max(primaDinSapt, 0) / 7);
  }

  function desfaCalendarul(tot) {
    $('planCalendar').classList.toggle('desfacut', tot);
    $('calToata').setAttribute('aria-expanded', String(tot));
    $('calToata').querySelector('span').textContent = tot ? 'Vezi doar săptămâna' : 'Vezi toată luna';
  }

  // De recuperat: se vede prima zi, iar celelalte la „Vezi toate”. Randul
  // duce la lectura; casuta din dreapta o bifeaza direct (ai citit-o din
  // Biblia ta). Pe calculator, calendarul se termina la linia primei zile.
  const CASUTA = [...$('planBifa').children].map(icon => icon.outerHTML).join(''); // goala si bifata
  function rand(lz) {
    const li = document.createElement('li');
    li.className = 'desface desface-carduri';
    li.dataset.zi = lz;
    li.innerHTML = `<div><div class="plan-rand">
      <a href="${linkZi(lz)}"><strong>${pasaj(lz)}</strong><span>${eticheta(lz)}</span></a>
      <button class="plan-bifa" type="button" aria-pressed="false" aria-label="Am citit ${pasaj(lz)}">${CASUTA}</button>
    </div></div>`;
    li.querySelector('button').addEventListener('click', e => bifeazaRandul(lz, li, e.currentTarget));
    return li;
  }
  const butonToate = $('planToate').querySelector('button');
  const sePliaza = (id, strans) => $(id).classList.toggle('strans', strans);
  const toateSeVad = () => !$('planRestul').classList.contains('strans');

  function deseneazaRestantele(lipsa) {
    $('planRestante').hidden = !lipsa.length;
    $('planPrima').replaceChildren(...lipsa.slice(0, 1).map(rand));
    $('planRestul').firstElementChild.replaceChildren(...lipsa.slice(1).map(rand));
    scrieToate(lipsa);
  }
  function scrieToate(lipsa) {
    if (lipsa.length < 2) sePliaza('planRestul', true);
    sePliaza('planToate', lipsa.length < 2);
    butonToate.setAttribute('aria-expanded', String(toateSeVad()));
    butonToate.querySelector('span').textContent = toateSeVad() ? 'Vezi doar prima' : `Vezi toate (${lipsa.length})`;
  }

  // Bifat din lista: calendarul si progresul se schimba pe loc, dar randul
  // ramane o clipa cu bifa in casuta si abia apoi se strange. Locul primei
  // zile nu ramane gol: urmatoarea trece in el (si pleaca din lista de sub
  // el). Dupa ultima se strange toata sectiunea.
  let inPlecare = 0; // cat timp pleaca un rand, lista nu se deseneaza din nou
  const pauza = ms => new Promise(gata => setTimeout(gata, ms));
  async function bifeazaRandul(lz, li, casuta) {
    if (casuta.getAttribute('aria-pressed') === 'true') return;
    casuta.setAttribute('aria-pressed', 'true');
    inPlecare++;
    comutaBifa(lz);
    deseneazaPlanul();
    await pauza(700);

    const lipsa = restante(zileCitite());
    if (!lipsa.length && inPlecare === 1) sePliaza('planRestante', true);
    else li.classList.add('strans');
    if (lipsa.length && li.parentNode === $('planPrima')) {
      const urmatorul = rand(lipsa[0]);
      urmatorul.classList.add('strans');
      $('planPrima').append(urmatorul);
      asaza(urmatorul);
      urmatorul.classList.remove('strans');
      const dinLista = $('planRestul').querySelector(`[data-zi="${lipsa[0]}"]`);
      if (dinLista) dinLista.classList.add('strans');
    }
    if (inPlecare === 1) scrieToate(lipsa);
    await pauza(400); // cat tine --desfacere (layout.css)

    inPlecare--;
    deseneazaPlanul();
    sePliaza('planRestante', false); // gata pentru data viitoare
  }
  // Un element abia pus in pagina isi schimba starea lin doar daca browserul
  // l-a asezat deja; citirea marimii il obliga s-o faca pe loc
  const asaza = element => element.getBoundingClientRect();

  function deseneazaProgresul(citite) {
    const n = cateCitite(citite);
    const procent = n / zile.length * 100;
    $('planProgres').textContent = n ? `Ai citit ${cateZile(n)} din ${zile.length}` : `0 din ${zile.length} de zile`;
    $('planProcent').textContent = n && procent < 1 ? '<1%' : `${Math.floor(procent)}%`;
    $('planBaraPlin').style.width = `${procent}%`;
    $('planBara').setAttribute('aria-valuenow', n);
    $('planBara').setAttribute('aria-valuemax', zile.length);
  }

  function deseneazaPlanul() {
    const citite = zileCitite(), lipsa = restante(citite);
    deseneazaAzi(citite);
    deseneazaCalendarul(citite, lipsa);
    if (!inPlecare) deseneazaRestantele(lipsa);
    deseneazaProgresul(citite);
  }

  // Inainte de INCEPUT: cand pornim si cu ce
  function deseneazaAnuntul() {
    const n = Math.round((Date.parse(INCEPUT) - Date.parse(azi)) / 864e5);
    $('anuntPasaj').textContent = pasaj(zile[0]);
    $('anuntZile').textContent = n === 1 ? 'Mai e o zi' : `Mai sunt ${cateZile(n)}`;
    $('planAnunt').hidden = false;
  }

  function vedereaPlan() {
    $('planMesaj').hidden = true;
    // Pe telefon aplicatia ramane deschisa de seara pana dimineata, fara sa
    // se reincarce, iar „azi” ar ramane ieri
    if (!deProba) {
      const verifica = () => { if (!document.hidden && ziuaAcum() !== azi) location.reload(); };
      document.addEventListener('visibilitychange', verifica);
      window.addEventListener('pageshow', verifica);
    }
    if (!aInceput) return deseneazaAnuntul();

    deseneazaPlanul();
    $('planContinut').hidden = false;
    laSchimbare(deseneazaPlanul);
    $('planBifa').addEventListener('click', () => { comutaBifa(ziAzi); deseneazaPlanul(); });
    butonToate.addEventListener('click', () => {
      sePliaza('planRestul', toateSeVad());
      scrieToate(restante(zileCitite()));
    });
    $('calToata').addEventListener('click', () => {
      // Din alta luna, intai cea de azi: in ea se strange saptamana
      if (luna !== lunaAzi) {
        luna = lunaAzi;
        deseneazaPlanul();
        asaza($('calGrila'));
      }
      desfaCalendarul(!$('planCalendar').classList.contains('desfacut'));
    });
    [['calInapoi', -1], ['calInainte', 1]].forEach(([id, pas]) => $(id).addEventListener('click', () => {
      luna += pas;
      desfaCalendarul(true);
      deseneazaPlanul();
    }));

    // Textul zilei, cerut de acum: „Citeste” il gaseste deja descarcat
    if (plan[ziAzi] && !zileCitite().has(ziAzi)) {
      plan[ziAzi].c.forEach(([cod]) => B.carte(cod).catch(() => { /* se cere din nou acolo */ }));
    }
  }

  // ═══ Vederea 2: lectura unei zile ═══════════════════════════════════

  async function vedereaLectura(lz) {
    $('lecturaData').textContent = lz === ziAzi ? `Azi, ${eticheta(lz)}` : eticheta(lz, true);
    $('lecturaTitlu').textContent = pasaj(lz);
    $('lecturaMinute').textContent = `Cam ${cate(plan[lz].min, 'minute')}`;
    document.title = `${pasaj(lz)} - Plan de citire`;
    if (!await B.arata(plan[lz].c, () => vedereaLectura(lz))) return;

    const capitole = [...B.text.querySelectorAll('.biblia-capitol')];
    butoaneleCapitolelor(capitole, new Set(plan[lz].c.map(([cod]) => cod)).size === 1);
    urmareste(capitole);
    deseneazaSfarsitul(lz);
    $('lecturaFinal').hidden = false;
    laSchimbare(() => deseneazaSfarsitul(lz));
    $('lecturaBifa').addEventListener('click', () => { comutaBifa(lz); deseneazaSfarsitul(lz); });
  }

  // Sus, cate un buton pentru fiecare capitol: 16, 17, 18 (sau, in zilele cu
  // mai multe carti, „Tit 3”, „Filimon”). La un singur capitol, niciunul.
  function butoaneleCapitolelor(capitole, oCarte) {
    if (capitole.length < 2) return;
    $('lecturaCapitole').classList.toggle('biblia-grid-lat', !oCarte);
    $('lecturaCapitole').replaceChildren(...capitole.map(capitol => {
      const titlu = capitol.querySelector('.biblia-capitol-titlu').textContent;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = oCarte ? titlu.split(' ').pop() : titlu;
      b.setAttribute('aria-label', titlu);
      b.addEventListener('click', () => capitol.scrollIntoView());
      return b;
    }));
    $('lecturaCapitole').hidden = false;
  }

  // Bara subtire de sus: la ce capitol esti si cat ai parcurs
  function urmareste(capitole) {
    let cerut = false;
    function acum() {
      cerut = false;
      const sus = B.subBara();
      let i = 0;
      capitole.forEach((c, k) => { if (c.getBoundingClientRect().top < sus + 120) i = k; });
      const titlu = capitole[i].querySelector('.biblia-capitol-titlu').textContent;
      $('lecturaUnde').textContent = capitole.length > 1 ? `${titlu} · ${i + 1} din ${capitole.length}` : titlu;
      const t = B.text.getBoundingClientRect();
      const drum = t.height - (window.innerHeight - sus); // cat e de derulat
      const parcurs = drum > 0 ? Math.min(Math.max((sus - t.top) / drum, 0), 1) : 1;
      $('lecturaLinie').style.transform = `scaleX(${parcurs})`;
    }
    window.addEventListener('scroll', () => {
      if (cerut) return;
      cerut = true;
      requestAnimationFrame(acum);
    }, { passive: true });
    acum();
  }

  // Sfarsitul lecturii: „Am citit” si „Inapoi la plan”. Plin e doar unul:
  // intai „Am citit”, iar dupa bifa, celalalt.
  function deseneazaSfarsitul(lz) {
    const citit = zileCitite().has(lz);
    $('lecturaBifa').setAttribute('aria-pressed', String(citit));
    $('lecturaInapoi').classList.toggle('btn-transparent', !citit);
  }

  // „Plan” / „Inapoi la plan”: daca de acolo ai venit, te intoarce exact unde
  // erai (browserele fara Navigation API deschid planul ca pe un link)
  document.querySelectorAll('[data-inapoi]').forEach(a => {
    a.href = PAGINA;
    a.addEventListener('click', e => {
      if (!window.navigation || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const dinainte = navigation.entries()[navigation.currentEntry.index - 1];
      const adresa = dinainte && dinainte.url && new URL(dinainte.url);
      if (!adresa || adresa.pathname !== location.pathname || adresa.searchParams.has('zi')) return;
      e.preventDefault();
      history.back();
    });
  });

  // ── Pornire ─────────────────────────────────────────────────────────
  const zi = new URLSearchParams(location.search).get('zi');
  incarcaPlanul().then(() => {
    if (deProba) progresDeProba();
    if (!cititor) vedereaPlan();
    else if (plan[zi] && zi <= ziAzi) vedereaLectura(zi);
    else location.replace(PAGINA); // zi care n-a venit inca sau gresita
  }).catch(() => {
    B.mesaj(cititor ? B.text : $('planMesaj'),
      'Planul nu s-a putut încărca. Verifică internetul și încearcă din nou.',
      () => location.reload());
  });
})();
