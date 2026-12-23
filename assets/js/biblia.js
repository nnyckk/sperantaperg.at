// ── Biblia: cititorul (/biblia) ───────────────────────────────────────
// Un capitol pe ecran. Butonul de sus („Geneza 1”) deschide fereastra in
// care alegi cartea si capitolul; sagetile din josul ecranului trec la
// capitolul vecin.
// Textul si versetele alese vin din assets/js/biblia-comun.js.
//
// Adresa paginii pastreaza locul (se poate trimite cuiva):
//   ?c=JHN.3            un capitol
//   ?c=JHN.3&v=16-18,20 plus versetele evidentiate (asa vine versetul zilei)
//   fara nimic          capitolul la care ai ramas, sau Geneza 1
// „La care ai ramas” sta doar in browser (localStorage „bibliaLoc”, vezi
// /data-consent) si se schimba doar cand alegi tu un capitol pe pagina, nu
// cand vii printr-un link.
(function () {
  const B = window.Biblia;
  const { CARTI, NR_VT, indexCarte, numeLaCapitol, nrCapitole, titluCapitol } = B;
  const $ = id => document.getElementById(id);
  const CHEIE = 'bibliaLoc';

  let cod = 'GEN', cap = 1; // capitolul de pe ecran

  // ── Capitolul ───────────────────────────────────────────────────────
  // „JHN.3” -> ['JHN', 3]; null daca nu exista cartea. Un capitol prea mare
  // devine ultimul din carte.
  function citesteLoc(loc) {
    const m = /^([1-3]?[A-Z]{2,3})\.(\d{1,3})$/.exec((loc || '').toUpperCase());
    if (!m || indexCarte(m[1]) < 0) return null;
    return [m[1], Math.min(Math.max(+m[2], 1), nrCapitole(m[1]))];
  }

  // Capitolul de dinainte (-1) / de dupa (1), trecand si in cartea vecina
  function vecin(pas) {
    if (cap + pas >= 1 && cap + pas <= nrCapitole(cod)) return [cod, cap + pas];
    const alta = CARTI[indexCarte(cod) + pas];
    return alta ? [alta[0], pas > 0 ? 1 : alta[2]] : null;
  }
  const sageti = document.querySelector('.biblia-margini');
  const spreVecini = [...sageti.children]; // data-pas="-1" si "1"
  spreVecini.forEach(b => b.addEventListener('click', () => mergi(vecin(+b.dataset.pas))));

  // Pe telefon sagetile stau peste text: pleaca in jos cand derulezi spre
  // sfarsit si revin cand derulezi inapoi, cand s-a terminat textul si la
  // fiecare capitol nou. Pe calculator .ascunse nu schimba nimic (CSS).
  let yDinainte = 0;
  function arataSagetile() {
    sageti.classList.remove('ascunse');
    yDinainte = window.scrollY;
  }
  window.addEventListener('scroll', () => {
    const y = Math.max(window.scrollY, 0); // pe iPhone pagina se trage si mai sus de 0
    const laSfarsit = B.text.parentNode.getBoundingClientRect().bottom
      <= window.innerHeight - parseFloat(getComputedStyle(sageti).bottom);
    if (!laSfarsit && Math.abs(y - yDinainte) < 8) return; // degetul abia s-a miscat
    sageti.classList.toggle('ascunse', !laSfarsit && y > yDinainte);
    yDinainte = y;
  }, { passive: true });

  // versete = „16-18,20”, din adresa: evidentiate si aduse in ecran
  async function arata(codNou, capNou, versete) {
    cod = codNou;
    cap = capNou;
    $('butonCarte').textContent = numeLaCapitol(cod);
    $('butonCap').textContent = nrCapitole(cod) === 1 ? '' : cap;
    spreVecini.forEach(b => { b.disabled = !vecin(+b.dataset.pas); });
    arataSagetile();
    history.replaceState(null, '', `${location.pathname}?c=${cod}.${cap}${versete ? `&v=${versete}` : ''}`);

    if (!await B.arata([[cod, cap, cap]], () => arata(cod, cap, versete))) return;

    if (versete) evidentiaza(versete);
  }

  function evidentiaza(versete) {
    const intervale = versete.split(',').map(i => i.split('-').map(Number));
    const alese = [...B.text.querySelectorAll('.biblia-verset')]
      .filter(({ dataset: { v } }) => intervale.some(([de, pana = de]) => v >= de && v <= pana));
    alese.forEach(v => v.classList.add('evidentiat'));
    if (alese.length) alese[0].scrollIntoView({ block: 'center', behavior: 'instant' });
    arataSagetile(); // a sarit pagina, n-ai derulat tu
  }

  // Alt capitol, ales de pe pagina: il tinem minte, iar textul nou se citeste
  // de la inceput (daca pagina era derulata mai jos)
  async function mergi(loc) {
    if (!loc) return;
    try { localStorage.setItem(CHEIE, loc.join('.')); } catch (e) { /* browser fara stocare */ }
    await arata(...loc);
    if (B.text.getBoundingClientRect().top < B.subBara()) {
      $('cititor').scrollIntoView({ behavior: 'instant' });
    }
  }

  // ── Fereastra: cartea, apoi capitolul ───────────────────────────────
  // Lista cartilor; celei apasate i se vad capitolele, iar capitolul apasat se
  // deschide imediat. Pe telefon fereastra vine de jos, se poate trage inapoi,
  // iar capitolele se desfac sub carte; pe calculator e o caseta in mijloc, cu
  // cartile in stanga si capitolele in dreapta (CSS).
  const fereastra = $('alege');
  if (!fereastra.showModal) { // iPhone cu iOS mai vechi de 15.4
    fereastra.classList.add('alege-simpla');
    fereastra.showModal = () => fereastra.setAttribute('open', '');
    fereastra.close = () => fereastra.removeAttribute('open');
  }
  const lista = $('alegeLista');
  const calculator = matchMedia('(min-width: 601px)');
  const testamente = [...document.querySelectorAll('[data-testament]')];
  const randul = c => lista.querySelector(`[data-cod="${c}"]`);
  let desfacuta = ''; // cartea cu capitolele la vedere

  // Un rand: cartea si, strans sub ea, locul capitolelor (si la cartile de un
  // singur capitol, ca Obadia: il alegi tu)
  const SAGEATA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  const scrieRand = ([c, nume]) => `
    <button class="alege-carte" type="button" data-cod="${c}" aria-expanded="false" aria-controls="capitole${c}">${nume}${SAGEATA}</button>
    <div class="alege-capitole desface strans" id="capitole${c}"><div>
      <h4 class="alege-nume">${nume}</h4>
      <div class="biblia-grid"></div>
    </div></div>`;
  $('cartiVT').insertAdjacentHTML('beforeend', CARTI.slice(0, NR_VT).map(scrieRand).join(''));
  $('cartiNT').insertAdjacentHTML('beforeend', CARTI.slice(NR_VT).map(scrieRand).join(''));

  function arataCapitolele(c, da) {
    const panou = randul(c).nextElementSibling;
    const grila = panou.querySelector('.biblia-grid');
    if (!grila.firstChild) { // prima data cand se vad
      grila.innerHTML = Array.from({ length: nrCapitole(c) }, (_, i) =>
        `<button type="button" aria-label="${titluCapitol(c, i + 1)}">${i + 1}</button>`).join('');
    }
    randul(c).setAttribute('aria-expanded', String(da));
    if (da) panou.scrollTop = 0; // pe calculator are derularea lui
    panou.classList.toggle('strans', !da);
  }
  // Se vad capitolele unei singure carti ('' = ale niciuneia)
  function desface(c) {
    if (desfacuta) arataCapitolele(desfacuta, false);
    if (c) arataCapitolele(c, true);
    desfacuta = c;
  }

  // La cati pixeli de marginea de sus a listei e un rand
  const locul = buton => buton.getBoundingClientRect().top - lista.getBoundingClientRect().top;

  // Pe telefon, cat o carte se desface si alta se strange, randurile se misca.
  // Cel apasat ramane unde l-ai atins (de = locul lui) sau urca lin, atat cat
  // sa i se vada capitolele.
  const AER = 12; // deasupra lui; dedesubt, cat are lista in CSS
  let miscare = 0; // conteaza doar ultima
  function tineLaVedere(buton, de) {
    const asta = ++miscare;
    const panou = buton.nextElementSibling;
    const inaltime = panou.firstElementChild.scrollHeight;
    const jos = lista.clientHeight - parseFloat(getComputedStyle(lista).paddingBottom);
    const la = Math.max(Math.min(de, jos - buton.offsetHeight - inaltime), AER);
    const sfarsit = performance.now() + 500; // putin peste --desfacere (layout.css)
    (function pas() {
      if (asta !== miscare) return;
      const cat = Math.min(panou.offsetHeight / inaltime, 1); // cat s-a desfacut deja
      lista.scrollTop += locul(buton) - de - (la - de) * cat;
      if (performance.now() < sfarsit) requestAnimationFrame(pas);
    })();
  }
  // Daca derulezi tu, lista nu se mai misca singura
  ['wheel', 'touchmove'].forEach(tip => lista.addEventListener(tip, () => { miscare++; }, { passive: true }));

  lista.addEventListener('click', e => {
    const buton = e.target.closest('button');
    if (!buton) return;
    const c = buton.dataset.cod; // nimic la un capitol
    if (!c) {
      inchide();
      mergi([desfacuta, +buton.textContent]);
    } else if (c !== desfacuta) {
      const de = locul(buton);
      desface(c);
      if (!calculator.matches) tineLaVedere(buton, de);
      B.carte(c).catch(() => { /* se cere din nou la capitol */ }); // textul, din timp
    } else if (!calculator.matches) {
      desface(''); // pe telefon, inca o apasare o strange
    }
  });

  // Butoanele Vechiul / Noul Testament, doar pe telefon (CSS)
  function arataTestamentul(id) {
    miscare++;
    testamente.forEach(b => {
      const acesta = b.dataset.testament === id;
      b.setAttribute('aria-pressed', String(acesta));
      $(b.dataset.testament).classList.toggle('alt-testament', !acesta);
    });
    lista.scrollTop = 0;
  }
  testamente.forEach(b => b.addEventListener('click', () => arataTestamentul(b.dataset.testament)));

  // Se deschide la cartea pe care o citesti, cu capitolele ei la vedere
  $('alegeButon').addEventListener('click', () => {
    const buton = randul(cod);
    arataTestamentul(buton.parentNode.id);
    desface(cod);
    lista.querySelectorAll('[aria-current]').forEach(b => b.removeAttribute('aria-current'));
    buton.setAttribute('aria-current', 'true');
    buton.nextElementSibling.querySelectorAll('button')[cap - 1].setAttribute('aria-current', 'true');
    fereastra.showModal();
    // Pe calculator, deasupra lui ramane titlul testamentului (CSS)
    lista.scrollTop += locul(buton) - (calculator.matches ? 48 : AER);
    $('alegeTitlu').focus(); // pentru cititoarele de ecran
  });

  // Pleaca lin (animatia din CSS), apoi se inchide de-adevaratelea
  async function inchide() {
    fereastra.classList.add('pleaca');
    await Promise.allSettled(fereastra.getAnimations().map(a => a.finished));
    fereastra.close();
    fereastra.classList.remove('pleaca');
    fereastra.style.translate = '';
  }
  $('alegeInchide').addEventListener('click', inchide);
  // Apasarea pe langa ea; Esc sau „Inapoi” pe Android
  fereastra.addEventListener('click', e => { if (e.target === fereastra) inchide(); });
  fereastra.addEventListener('cancel', e => { e.preventDefault(); inchide(); });

  // Pe telefon se trage in jos de sus (maner, testamente): mult sau repede se
  // inchide, altfel revine la loc. Pana la 8px e doar o apasare.
  const maner = fereastra.querySelector('.alege-cap');
  let deLa = null; // unde si cand a pornit degetul
  maner.addEventListener('pointerdown', e => {
    deLa = calculator.matches ? null : { y: e.clientY, t: e.timeStamp };
  });
  maner.addEventListener('pointermove', e => {
    if (!deLa || !e.buttons) return;
    const tras = Math.max(e.clientY - deLa.y, 0);
    if (!fereastra.classList.contains('trasa')) {
      if (tras < 8) return;
      maner.setPointerCapture(e.pointerId);
      fereastra.classList.add('trasa');
    }
    fereastra.style.translate = `0 ${tras}px`;
  });
  ['pointerup', 'pointercancel'].forEach(tip => maner.addEventListener(tip, e => {
    if (!fereastra.classList.contains('trasa')) return;
    const tras = e.clientY - deLa.y;
    const repede = tras > 30 && tras / (e.timeStamp - deLa.t) > 0.5; // px pe milisecunda
    fereastra.classList.remove('trasa');
    if (tras > 90 || repede) inchide(); else fereastra.style.translate = '';
  }));

  // ── Pornire: ce cere adresa ─────────────────────────────────────────
  const cerut = new URLSearchParams(location.search);
  const dinAdresa = citesteLoc(cerut.get('c'));
  if (dinAdresa) {
    const versete = cerut.get('v');
    arata(...dinAdresa, /^\d{1,3}(-\d{1,3})?(,\d{1,3}(-\d{1,3})?)*$/.test(versete) ? versete : '');
  } else {
    let ramas = null;
    try { ramas = localStorage.getItem(CHEIE); } catch (e) { /* browser fara stocare */ }
    arata(...(citesteLoc(ramas) || ['GEN', 1]));
  }
})();
