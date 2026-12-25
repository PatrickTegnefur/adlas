/* Väljer hur ett utskrivet blad ska se ut så att allt ryms på ett A4 och kartan blir så stor som möjligt.
   passaBlad(blad) provar listan bredvid eller under kartan, liggande eller stående papper, olika antal
   spalter och textstorlekar, och mäter varje förslag på riktigt. Utseendet finns i css/karta.css (.blad). */
const MARGINAL = 8;                                       // mm, vit kant runt om som skrivaren behöver
const PAPPER = { liggande: { b: 281, h: 192 }, staende: { b: 194, h: 277 } };   // mm, två mm lägre än ytan så att inget hamnar på ett extra blad
const TEXT = [11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5];  // pt
/* Större karta väger tyngst, men inte om texten blir svårläst. Under 10 pt kostar det lite, under 8,5 pt mycket. */
const lasbart = pt => 1 - Math.max(0, 10 - pt) * .04 - Math.max(0, 8.5 - pt) * .06 + (pt > 10 ? .01 : 0);
const MM = 96 / 25.4;

function matblad(blad) {
  const m = blad.cloneNode(false);
  m.style.cssText = 'display:block';
  for (const del of blad.children) if (del.tagName !== 'svg') m.append(del.cloneNode(true));
  return m;
}

/* Alla mått i mm. Ger det bästa förslaget för en pappersriktning. */
function bastaForslag(blad, riktning, yta) {
  const { b: B, h: H } = PAPPER[riktning], form = KARTA.bredd / KARTA.hojd;
  const m = matblad(blad), lista = m.querySelector('ol'), antal = lista ? lista.children.length : 0;
  yta.append(m);
  const hojd = () => m.getBoundingClientRect().height / MM;
  const satt = (klass, bredd, pt, spalter) => {
    m.classList.remove('sida', 'under'); m.classList.add(klass);
    m.style.width = bredd + 'mm';
    if (lista) { lista.style.fontSize = pt + 'pt'; lista.style.columns = spalter; }
  };
  /* Det längsta ordet i listan, räknat i textstorlekar, bestämmer hur smal en spalt får vara */
  let ord = 0;
  if (antal) {
    satt('sida', 1, 10, 1);
    ord = Math.max(...[...lista.children].map(li => li.scrollWidth)) / MM / 10;
  }
  let bast = null;
  const prova = (klass, kb, pt, spalter, extra) => {
    const poang = kb * kb / form * lasbart(pt);
    if (!bast || poang > bast.poang * 1.0001) bast = { riktning, klass, pt, spalter, poang, kb, kh: kb / form, ...extra };
  };
  for (const pt of antal ? TEXT : [10]) {
    const storst = Math.min(B, H * form);
    if (bast && storst * storst / form * lasbart(pt) < bast.poang) break;
    /* Listan under kartan, i hela bladets bredd */
    for (let n = antal ? 2 : 1; n <= (antal ? 10 : 1); n++) {
      if (antal && (B - (n - 1) * 4) / n < ord * pt) break;
      satt('under', B, pt, n);
      const kh = H - hojd() - 2 * (m.children.length);
      if (kh > 30) prova('under', Math.min(B, kh * form), pt, n);
    }
    /* Listan bredvid kartan: sök den smalaste spalten där allt får plats på höjden */
    if (riktning === 'liggande') for (let n = 1; n <= (antal > 8 ? 4 : 1); n++) {
      let lag = Math.max(45, n * ord * pt + (n - 1) * 4), hog = 150;
      const ryms = w => { satt('sida', w, pt, n); return hojd() <= H - 1; };
      if (lag > hog || !ryms(hog)) continue;
      if (ryms(lag)) hog = lag; else while (hog - lag > 1.5) { const w = (lag + hog) / 2; if (ryms(w)) hog = w; else lag = w; }
      prova('sida', Math.min(B - 4 - hog, H * form), pt, n);
    }
  }
  m.remove();
  return bast;
}

function passaBlad(blad) {
  const yta = document.createElement('div'); yta.className = 'utskrift mater';
  document.body.append(yta);
  const forslag = riktning => blad.map(b => bastaForslag(b, riktning, yta)), summa = f => f.reduce((s, x) => s + x.poang, 0);
  /* Alla blad i samma utskrift får samma riktning. Stående bara om det ger en tydligt större karta. */
  const ligg = forslag('liggande'), sta = forslag('staende'), val = summa(sta) > 1.05 * summa(ligg) ? sta : ligg;
  yta.remove();
  blad.forEach((b, i) => {
    const v = val[i], { b: B, h: H } = PAPPER[v.riktning], svg = b.querySelector('svg'), lista = b.querySelector('ol');
    b.classList.add(v.klass);
    b.style.width = B + 'mm'; b.style.height = H + 'mm';
    svg.style.width = v.kb + 'mm'; svg.style.height = v.kh + 'mm';
    if (lista) { lista.style.fontSize = v.pt + 'pt'; lista.style.columns = v.spalter; }
  });
  let papper = document.getElementById('papper');
  if (!papper) { papper = document.createElement('style'); papper.id = 'papper'; document.head.append(papper); }
  papper.textContent = `@page { size: A4 ${val[0].riktning === 'liggande' ? 'landscape' : 'portrait'}; margin: ${MARGINAL}mm; }`;
}
