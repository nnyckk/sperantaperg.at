// ── Lectura de azi pe prima pagina ───────────────────────────────────────
// Cardul de sub „Versetul zilei”: planul, pasajul si ziua, cu „Citește”, care
// deschide textul (/plan-de-citire?zi=02-06). Dupa ce ai bifat ziua („Am
// citit”), scrie „Citit” si duce la plan. Pana la INCEPUT invita la plan, iar
// pe 29 februarie, fara lectura, sectiunea nu apare.
// Datele vin din biblia-plan.js, incarcat inaintea lui.
(function () {
  const P = window.BibliaPlan;
  const $ = id => document.getElementById(id);
  const PLAN = P.pagina('plan-de-citire');

  async function deseneaza() {
    const azi = P.deProba || P.ziuaAcum();
    const aInceput = azi >= P.INCEPUT;
    const prima = aInceput ? azi : P.INCEPUT;
    const an = prima.slice(0, 4), zi = prima.slice(5);
    const lecturi = await P.lecturi(an);
    const lectura = lecturi[zi];
    if (lectura) {
      const bife = P.bifele()[an];
      const citit = aInceput && !!bife && Array.isArray(bife.citite) && bife.citite.includes(zi);
      const pasaj = P.pasaj(lectura.c);
      const data = new Date(`${prima}T12:00:00Z`).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', timeZone: 'UTC' });
      const zile = Object.keys(lecturi);
      $('lecturaAziPlan').textContent = `Plan de citire a Bibliei ${an}`;
      $('lecturaAziPasaj').textContent = aInceput ? pasaj : 'Toată Biblia într-un an';
      $('lecturaAziZi').textContent = aInceput ? `Azi, ${data} · ziua ${zile.indexOf(zi) + 1} din ${zile.length}` : `Începe pe ${data} cu ${pasaj}`;
      $('lecturaAziButon').textContent = !aInceput ? 'Vezi planul' : citit ? 'Citit' : 'Citește';
      $('lecturaAziCard').classList.toggle('citit', citit);
      $('lecturaAziCard').href = aInceput && !citit ? `${PLAN}?zi=${zi}` : PLAN;
    }
    $('lecturaAzi').hidden = !lectura;
  }

  // Din nou cand te intorci la pagina: poate ai bifat ziua sau, in aplicatia
  // ramasa deschisa, e deja alta zi. Fara internet ramane cum e.
  const verifica = () => { if (!document.hidden) deseneaza().catch(() => {}); };
  verifica();
  document.addEventListener('visibilitychange', verifica);
  window.addEventListener('pageshow', e => { if (e.persisted) verifica(); });
})();
