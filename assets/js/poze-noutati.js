// ── Poze pentru noutati, redimensionate automat ────────────────
// Originalele (cover01, card01, img01...) se pun in assets/img/noutati/idXX/
// la marimile din assets/img/noutati/FORMATE-POZE.md. Variantele mici le
// face serverul (noutati/img.php) si le pastreaza; aici doar le cerem pe
// cele potrivite, iar browserul alege marimea dupa ecran (srcset).
//
// Daca img.php nu raspunde (de exemplu pe un server local fara PHP),
// fiecare poza revine singura la originalul ei, deci nu ramane nimic gol.
const PozeNoutati = (() => {
  // Aceleasi latimi ca in noutati/img.php.
  const LATIMI_HERO = [800, 1200, 1920, 2560];

  // Marimi gata alese pentru fiecare loc din site.
  const TIP = {
    // Cardurile de pe /noutati, „Vezi si alte articole”, cardul de pe index
    card:     { latimi: [800, 1200], card: true,
                sizes: '(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 400px' },
    // Stirea principala de pe /noutati si cardul mare de pe prima pagina
    cardMare: { latimi: [800, 1200], card: true,
                sizes: '(max-width: 1024px) 100vw, 600px' },
    // Poza mare din galeria articolului
    galerie:  { latimi: [1200, 1920],
                sizes: '(max-width: 820px) 100vw, 780px' },
    // Miniaturile de sub galerie
    miniatura: { latimi: [320] },
  };

  function url(src, latime, card) {
    return `/noutati/img.php?src=${encodeURIComponent(src)}&w=${latime}${card ? '&card=1' : ''}`;
  }

  function escAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Ce incercam, pe rand, daca varianta de la img.php nu se incarca.
  // La carduri cautam intai card01 din folderul copertei, ca sa arate la fel
  // ca pe server (unde img.php il gaseste singur). Extensia nu o stim, asa
  // ca incercam intai aceeasi ca a copertei, apoi webp si jpg.
  function rezerve(src, card) {
    if (!card) return [src];
    const folder = src.slice(0, src.lastIndexOf('/') + 1);
    const ext = src.slice(src.lastIndexOf('.') + 1).toLowerCase();
    const carduri = [ext, 'webp', 'jpg'].map(e => `${folder}card01.${e}`);
    return [...new Set([...carduri, src])];
  }

  // Apelat de onerror: trece la urmatoarea poza din lista. Cand lista se
  // termina, `laEsec` spune ce facem: 'ascunde' poza, ascunde 'parinte'-le
  // sau 'nimic'.
  function rezerva(img) {
    const lista = JSON.parse(img.dataset.rezerve || '[]');
    img.removeAttribute('srcset');
    if (lista.length) {
      img.src = lista.shift();
      img.dataset.rezerve = JSON.stringify(lista);
      return;
    }
    img.onerror = null;
    if (img.dataset.laEsec === 'ascunde') img.style.display = 'none';
    if (img.dataset.laEsec === 'parinte') img.parentElement.style.display = 'none';
  }

  // Atributele unui <img> pentru un sablon HTML: src, srcset, sizes si
  // lista de rezerve pentru cazul in care img.php nu raspunde.
  function attrs(src, tip, laEsec = 'ascunde') {
    const t = TIP[tip];
    const srcset = t.latimi.length > 1
      ? ` srcset="${t.latimi.map(w => `${url(src, w, t.card)} ${w}w`).join(', ')}" sizes="${t.sizes}"`
      : '';
    return `src="${url(src, t.latimi[0], t.card)}"${srcset}` +
      ` data-rezerve="${escAttr(JSON.stringify(rezerve(src, t.card)))}" data-la-esec="${laEsec}"` +
      ` onerror="PozeNoutati.rezerva(this)"`;
  }

  // Acelasi lucru pentru un <img> care exista deja (schimbat din JS).
  function aplica(img, src, tip) {
    const t = TIP[tip];
    img.onerror = () => {
      img.onerror = null;
      img.removeAttribute('srcset');
      img.src = src;
    };
    if (t.latimi.length > 1) {
      img.sizes = t.sizes;
      img.srcset = t.latimi.map(w => `${url(src, w, t.card)} ${w}w`).join(', ');
    } else {
      img.removeAttribute('srcset');
    }
    img.src = url(src, t.latimi[0], t.card);
  }

  // Poza din lightbox: o singura marime, suficienta pe orice ecran.
  function mare(img, src) {
    img.onerror = () => { img.onerror = null; img.src = src; };
    img.src = url(src, 1920);
  }

  // Fundalul banner-ului: alegem latimea dupa ecran. Daca varianta nu
  // se incarca, revenim la original.
  function fundal(el, src, overlay) {
    const nevoie = window.innerWidth * (window.devicePixelRatio || 1);
    const latime = LATIMI_HERO.find(w => w >= nevoie) || LATIMI_HERO[LATIMI_HERO.length - 1];
    const varianta = url(src, latime);
    el.style.backgroundImage = `${overlay}, url('${varianta}')`;

    const proba = new Image();
    proba.onerror = () => { el.style.backgroundImage = `${overlay}, url('${src}')`; };
    proba.src = varianta;
  }

  return { attrs, rezerva, aplica, mare, fundal };
})();

// ── Eticheta „Nou” se stinge singura in ziua evenimentului ──
// Fisierul e incarcat pe toate paginile cu noutati (index, /noutati, articol),
// inaintea scripturilor lor, de aceea functia sta aici.
// O stire cu "eveniment" in noutati.json nu mai e „Nou” din ziua
// evenimentului (data din "start", ora nu conteaza). "featured" nu se
// atinge: stirea ramane principala pana alegi alta.
function stingeNouDupaEveniment(noutati) {
  const azi = new Date();
  const ziuaDeAzi = azi.getFullYear() * 10000 + (azi.getMonth() + 1) * 100 + azi.getDate();
  noutati.forEach(art => {
    if (!art.nou || !art.eveniment) return;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(art.eveniment.start || '');
    if (m && ziuaDeAzi >= +m[1] * 10000 + +m[2] * 100 + +m[3]) art.nou = false;
  });
  return noutati;
}
