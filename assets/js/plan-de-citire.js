// ── Planul de citire (/plan-de-citire) ──────────────────────────────────
// Lectura de azi, bara de progres, calendarul lunii (zilele citite umplute,
// cu bifa) si lista cu ce ti-a scapat. Lectura se citeste pe /biblia
// (?zi=LL-ZZ). Planul si bifele vin din assets/js/biblia-comun.js.
(function () {
  const B = window.Biblia;
  const { an, ziAzi, etichetaZi, etichetaPasaj, zileText, minuteText } = B;
  const $ = id => document.getElementById(id);
  const linkZi = lz => `${B.pagina('biblia')}?zi=${lz}`;

  // Bifa din calendar (Feather „check”)
  const SVG_BIFA = '<svg class="plan-zi-bifa" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  // ── Cardul „Lectura de azi” si bara de progres ──────────────────────
  function deseneazaAzi() {
    const plan = B.plan;
    const zile = Object.keys(plan);
    const segmente = plan[ziAzi];
    $('planData').textContent = etichetaZi(ziAzi, true);
    $('planData').dateTime = B.azi;
    if (segmente) {
      $('planPasaj').textContent = etichetaPasaj(segmente);
      $('planZiua').textContent = `Ziua ${zile.indexOf(ziAzi) + 1} din ${zile.length} · cam ${minuteText(B.minute[ziAzi])}`;
      $('planCiteste').href = linkZi(ziAzi);
      $('planCiteste').hidden = false;
      $('planBifaEticheta').hidden = false;
      $('planBifa').checked = B.eCitita(ziAzi);
    } else {
      // 29 februarie
      $('planPasaj').textContent = 'Zi de recuperare';
      $('planZiua').textContent = 'Azi nu e lectură nouă: poți citi ce ți-a scăpat.';
      $('planCiteste').hidden = true;
      $('planBifaEticheta').hidden = true;
    }

    // Bara de progres: zilele bifate din tot planul
    const nrCitite = B.stare().citite.filter(lz => plan[lz]).length;
    const procent = Math.round(nrCitite / zile.length * 100);
    $('planProcent').textContent = nrCitite && !procent ? '<1%' : `${procent}%`;
    $('planBaraPlin').style.width = `${nrCitite / zile.length * 100}%`;
    $('planBara').setAttribute('aria-valuenow', nrCitite);
    $('planBara').setAttribute('aria-valuemax', zile.length);
    $('planBara').setAttribute('aria-valuetext', `${nrCitite} din ${zile.length} zile`);
    $('planProgres').textContent = nrCitite
      ? `Ai citit ${zileText(nrCitite)} din ${zile.length}`
      : 'Bifează după ce citești, ca să știi unde ai rămas.';

    // Ce ti-a scapat
    const lipsa = B.restante();
    $('planRestante').hidden = !lipsa.length;
    $('planNrRestante').textContent = lipsa.length;
    const lista = $('planListaRestante');
    lista.textContent = '';
    lipsa.forEach(lz => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = linkZi(lz);
      a.textContent = `${etichetaZi(lz)} · ${etichetaPasaj(plan[lz])}`;
      li.appendChild(a);
      lista.appendChild(li);
    });
  }

  // ── Calendarul ──────────────────────────────────────────────────────
  // O luna pe ecran, de la ianuarie pana la luna de azi (zilele care vin
  // nu au ce arata). Zilele de azi si cele trecute duc la lectura lor.
  const lunaAzi = +ziAzi.slice(0, 2);
  let luna = lunaAzi;

  function numeLuna(l) {
    const s = new Date(Date.UTC(+an, l - 1, 1)).toLocaleDateString('ro-RO', { month: 'long', timeZone: 'UTC' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function deseneazaCalendar() {
    const plan = B.plan;
    const citite = new Set(B.stare().citite);
    const lipsa = new Set(B.restante());
    const ll = String(luna).padStart(2, '0');
    const nrZile = new Date(Date.UTC(+an, luna, 0)).getUTCDate();
    // Saptamana incepe lunea: cate casute goale inainte de ziua 1
    const goale = (B.dataDin(`${ll}-01`).getUTCDay() + 6) % 7;

    $('calLuna').textContent = `${numeLuna(luna)} ${an}`;
    $('calInapoi').disabled = luna <= 1;
    $('calInainte').disabled = luna >= lunaAzi;

    const grila = $('calGrila');
    grila.textContent = '';
    for (let i = 0; i < goale; i++) {
      const g = document.createElement('span');
      g.className = 'plan-zi plan-zi-gol';
      g.setAttribute('aria-hidden', 'true');
      grila.appendChild(g);
    }

    let deCitit = 0, cititeLuna = 0;
    for (let d = 1; d <= nrZile; d++) {
      const lz = `${ll}-${String(d).padStart(2, '0')}`;
      const segmente = plan[lz];
      const viitor = lz > ziAzi;
      const citit = !!segmente && citite.has(lz);
      const deschis = !!segmente && !viitor;
      if (deschis) { deCitit++; if (citit) cititeLuna++; }

      const zi = document.createElement(deschis ? 'a' : 'span');
      zi.className = 'plan-zi';
      if (citit) zi.classList.add('citit');
      if (lz === ziAzi) zi.classList.add('azi');
      if (lipsa.has(lz)) zi.classList.add('ratat');
      if (viitor) zi.classList.add('viitor');
      if (!segmente) zi.classList.add('fara-lectura');
      zi.innerHTML = `<span class="plan-zi-nr">${d}</span>${citit ? SVG_BIFA : ''}`;

      let stare;
      if (!segmente) stare = 'zi de recuperare';
      else if (viitor) stare = 'încă nu';
      else if (citit) stare = 'citit';
      else if (lipsa.has(lz)) stare = 'de recuperat';
      else stare = lz === ziAzi ? 'de citit azi' : 'necitit';
      const pasaj = deschis ? `${etichetaPasaj(segmente)}, ` : '';
      zi.setAttribute('aria-label', `${etichetaZi(lz)}: ${pasaj}${stare}`);
      if (deschis) {
        zi.href = linkZi(lz);
        zi.title = etichetaPasaj(segmente);
        if (lz === ziAzi) zi.setAttribute('aria-current', 'date');
      }
      grila.appendChild(zi);
    }

    $('calSumar').textContent = deCitit
      ? `${numeLuna(luna)}: ai citit ${cititeLuna} din ${deCitit}`
      : '';
  }

  function deseneazaTot() {
    if (!B.plan) return;
    deseneazaAzi();
    deseneazaCalendar();
  }

  // ── Comenzi ─────────────────────────────────────────────────────────
  $('planBifa').addEventListener('change', e => B.bifeaza(ziAzi, e.target.checked));
  $('calInapoi').addEventListener('click', () => { if (luna > 1) { luna--; deseneazaCalendar(); } });
  $('calInainte').addEventListener('click', () => { if (luna < lunaAzi) { luna++; deseneazaCalendar(); } });
  B.laSchimbare(deseneazaTot);

  B.incarcaPlan()
    .then(() => {
      deseneazaTot();
      $('planIncarcare').hidden = true;
      $('planContinut').hidden = false;
    })
    .catch(() => {
      $('planIncarcare').textContent = 'Planul nu s-a putut încărca. Verifică internetul și reîncarcă pagina.';
    });
})();
