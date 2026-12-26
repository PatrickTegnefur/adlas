/* Elevens del: fem lägen på samma karta.
     lar      klicka runt och läs namnen
     flerval  en plats är markerad, välj rätt namn av fyra
     klicka   hitta platsen, bara platserna i övningen går att välja
     svar     som klicka, men med felval på kartan och inget färgas förrän övningen är klar
     skriv    skriv namnet på den markerade platsen */
const LAGEN = { lar: 'Lär', flerval: 'Flerval', klicka: 'Klicka', svar: 'Svår', skriv: 'Skriv' };
const KORT_PASS = 10;

const enkel = s => s.toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();

/* Hur många bokstäver som skiljer två ord */
function skillnad(a, b) {
  let rad = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ny = [i];
    for (let j = 1; j <= b.length; j++) ny[j] = Math.min(rad[j] + 1, ny[j - 1] + 1, rad[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    rad = ny;
  }
  return rad[b.length];
}
/* Klockslag och koordinater jämförs på siffror och väderstreck: "8" och "08:00" är samma sak, liksom "30 ost" och "30° Ö" */
const iSiffror = s => {
  const delar = s.toLowerCase().match(/\d+|[nsvwöoe](?=[^a-zåäö]|$)|nord|syd|väst|öst|ost/g) || [];
  if (delar.length === 1) delar.push('0');        // "8" betyder 8.00
  return delar.map(d => (/\d/.test(d) ? +d : { w: 'v', o: 'ö', e: 'ö' }[d[0]] || d[0])).join(' ');
};
/* Vilken plats menar eleven? Små stavfel godkänns, men bara om inget annat namn ligger lika nära
   (Island och Irland skiljer sig med en enda bokstav). */
function tolka(typ, text) {
  if (TYPER[typ].siffror) return mojliga(typ).find(id => iSiffror(namnPa(typ, id)) === iSiffror(text)) || null;
  const ord = enkel(text);
  const lista = mojliga(typ).map(id => ({ id, d: Math.min(...[namnPa(typ, id), ...(plats(typ, id).aven || [])].map(n => skillnad(ord, enkel(n)))) }))
    .sort((a, b) => a.d - b.d);
  const tillat = ord.length < 5 ? 0 : ord.length < 9 ? 1 : 2;
  return lista[0].d <= tillat && lista[1].d > lista[0].d ? lista[0].id : null;
}

let ovning = null;
let val = { lage: 'klicka', kort: false };

function oppnaOvning(u) {
  val = { lage: u.start, kort: !!u.kort };
  $('elev-titel').textContent = u.titel;
  $('elev').style.setProperty('--kvot', KARTA.bredd / KARTA.hojd);
  visaValjare(u);
}

/* Före första frågan väljer eleven läge. Ett tryck på ett läge startar övningen.
   Lägena står från lättast till svårast. I lärarens egna övningar är lärarens startläge märkt. */
const OM_LAGET = {
  lar: ['Klicka runt på kartan och lär dig', '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>'],
  flerval: ['Välj rätt svar av fyra', '<rect x="4" y="5" width="7" height="6" rx="1.5"/><rect x="13" y="5" width="7" height="6" rx="1.5"/><rect x="4" y="13" width="7" height="6" rx="1.5"/><rect x="13" y="13" width="7" height="6" rx="1.5"/>'],
  klicka: ['Hitta rätt plats på kartan', '<path d="M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11z"/><circle cx="12" cy="10" r="2"/>'],
  svar: ['Som Klicka, men med fler platser och utan färger', '<path d="M3 19l6-11 4 7 2-3 6 7z"/>'],
  skriv: ['Skriv svaret själv', '<path d="M4 20l1-5L16 4l4 4L9 19z"/>'],
};
function visaValjare(u) {
  if (vy) vy.stang();
  ovning = null;
  vy = Kartvy($('elev-karta'), { typ: u.typ === 'medlem' ? 'lander' : u.typ, urval: u.typ === 'medlem' ? mojliga('lander') : u.urval, klickbara: [], klick() {} });
  $('elev').classList.add('ar-start'); visaKlar(false);
  for (const id of ['flervalsruta', 'skrivruta', 'resultat', 'pass']) $(id).hidden = true;
  $('valjare').hidden = false; $('spelmeny').open = false;
  visaFlagga(null); sagSvar('');
  stallFraga('Hur vill du öva?', u.titel);
  $('startpass').hidden = u.typ === 'medlem' || u.urval.length <= KORT_PASS + 2;
  $('start-alla').textContent = `Alla ${u.urval.length}`;
  visaStartpass();
  $('valjarknappar').replaceChildren(...lagenFor(u.typ).map(lage => {
    const [om, bild] = OM_LAGET[lage], text = u.typ === 'medlem' && lage === 'klicka' ? 'Hitta alla länder som är med' : om, k = document.createElement('button');
    k.type = 'button'; k.className = 'lagesval'; k.dataset.valj = lage;
    k.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${bild}</svg><span><b>${LAGEN[lage]}</b> <span class="lagesval__text">${text}</span></span>`;
    if (!u.fardig && lage === u.start) k.insertAdjacentHTML('beforeend', '<em>Lärarens förslag</em>');
    k.addEventListener('click', () => { val.lage = lage; starta(u); });
    return k;
  }));
}
const visaStartpass = () => document.querySelectorAll('[data-startpass]').forEach(k => k.setAttribute('aria-pressed', (k.dataset.startpass === 'ja') === val.kort));
document.querySelectorAll('[data-startpass]').forEach(k => k.addEventListener('click', () => { val.kort = k.dataset.startpass === 'ja'; visaStartpass(); }));

/* ids lämnas tomt för en vanlig omgång, eller är platserna att öva extra på */
function starta(u, ids) {
  if (vy) vy.stang();
  $('spelmeny').open = false; visaKlar(false);
  $('valjare').hidden = true; $('elev').classList.remove('ar-start');
  document.querySelectorAll('[data-lage]').forEach(k => { k.hidden = !lagenFor(u.typ).includes(k.dataset.lage); });
  $('medlemsknappar').hidden = true;
  if (u.typ === 'medlem') return startaMedlem(u);
  $('nasta-plats').textContent = 'Nästa plats';
  visaLage(val.lage);
  const { lage } = val, extra = !!ids;
  const lang = u.urval.length > KORT_PASS + 2;
  if (!lang) val.kort = false;
  ids = ids || (val.kort && lage !== 'lar' ? Minne.valj(u.typ, u.urval, KORT_PASS) : u.urval);
  ovning = { u, lage, ko: blanda(ids), antal: ids.length, hel: !extra && ids.length === u.urval.length,
    klara: new Set(), missade: new Set(), fragade: new Map(), fel: 0, start: Date.now() };
  const namnfraga = lage === 'skriv' || lage === 'flerval';
  vy = Kartvy($('elev-karta'), { typ: u.typ, urval: lage === 'svar' ? [...u.urval, ...felval(u)] : u.urval,
    klickbara: namnfraga ? [] : lage === 'svar' ? null : u.urval, klick: lage === 'lar' ? lar : svara, nyfiken: berattaOm });
  if (arLand(u.typ) && ['lar', 'flerval', 'klicka'].includes(lage)) mojliga(u.typ).filter(id => !u.urval.includes(id)).forEach(id => vy.klass(id, 'utanfor'));

  document.querySelectorAll('[data-kort]').forEach(k => k.setAttribute('aria-pressed', (k.dataset.kort === 'ja') === val.kort && !extra));
  $('pass').hidden = !lang || lage === 'lar';
  $('alla-antal').textContent = `Alla ${u.urval.length}`;
  $('resultat').hidden = true;
  $('skrivruta').hidden = lage !== 'skriv';
  $('flervalsruta').hidden = lage !== 'flerval';
  $('larknappar').hidden = lage !== 'lar';
  document.querySelectorAll('.fragor').forEach(e => { e.hidden = lage === 'lar'; });
  $('inte-med').hidden = arNatur(u.typ);
  $('omstridda').hidden = !harNyfikna(u.typ) || !KARTA.nyfikna.some(n => n.omstritt);
  document.querySelectorAll('.risksort').forEach(e => { e.hidden = u.typ !== 'sarbara'; });
  document.querySelectorAll('.granssort').forEach(e => { e.hidden = u.typ !== 'granser'; });
  const hjalp = Object.entries(HJALPLINJER).find(([, [, med]]) => med(u.typ) && u.typ !== 'granser');
  $('hjalplinje').hidden = !hjalp;
  if (hjalp) { $('hjalplinje').lastChild.textContent = hjalp[1][0]; $('hjalplinje').firstChild.className = 'prov linje ' + hjalp[0]; }
  $('skriv').placeholder = TYPER[u.typ].siffror || 'Skriv namnet';
  $('elev-kalla').hidden = !kallaFor(u.typ);
  $('elev-kalla').textContent = kallaFor(u.typ) + '.';
  visaZoner();
  visaFlagga(null);
  sagSvar('');
  visaMinne();
  if (lage === 'lar') startaLar(); else nasta();
}

/* Felval i läget Svår: några platser till som inte är med i övningen, de som ligger närmast.
   Bland länder och flaggor behövs de inte, för där går alla länder på kartan att klicka på. */
function felval({ typ, urval }) {
  if (arLand(typ)) return [];
  const andra = mojliga(typ).filter(id => !urval.includes(id)), antal = Math.max(3, Math.ceil(urval.length / 2));
  const valda = new Set();
  for (let varv = 0; varv < andra.length && valda.size < antal; varv++)
    for (const id of blanda(urval)) if (valda.size < antal) valda.add(narmast(typ, id, andra)[varv]);
  return [...valda];
}

/* Frågan står i två delar: en liten inledning och det som eleven ska hitta, stort. Rör sig till när den byts. */
function stallFraga(text, inledning) {
  const namn = document.createElement('span');
  namn.className = 'fraga__namn'; namn.textContent = text;
  if (!inledning) return $('fraga').replaceChildren(namn);
  const led = document.createElement('span');
  led.className = 'fraga__led'; led.textContent = inledning;
  $('fraga').replaceChildren(led, ' ', namn);
}
function visaLage(lage) {
  document.querySelectorAll('[data-lage]').forEach(k => k.setAttribute('aria-pressed', k.dataset.lage === lage));
}
/* När övningen är klar visas resultatet, teckenförklaringen och vad som sitter */
function visaKlar(klar) {
  $('elev').classList.toggle('ar-klar', klar);
  if (klar) scrollTo(0, 0);
}

/* Zonerna har egna färger. I Lär och när övningen är klar visas vad färgerna betyder, och i Lär går namnen att trycka på. */
function visaZoner() {
  const { u: { typ, urval }, lage, missade } = ovning, visas = arZon(typ);
  $('elev').classList.toggle('ar-zoner', visas);
  $('zonlista').hidden = !visas;
  $('zonlista').classList.toggle('vila', lage !== 'lar');
  if (!visas) return;
  if (lage === 'lar') urval.forEach(id => vy.klass(id, 'farg'));
  $('zonlista').replaceChildren(...urval.map(id => {
    const li = document.createElement('li'), e = document.createElement(lage === 'lar' ? 'button' : 'span'), ruta = document.createElement('span');
    ruta.className = 'prov zonprov'; ruta.style.setProperty('--zon', plats(typ, id).farg); ruta.classList.toggle('missad', missade.has(id));
    e.append(ruta, namnPa(typ, id) + (missade.has(id) ? ' (öva mer)' : ''));
    if (lage === 'lar') { e.type = 'button'; e.addEventListener('click', () => lar(id)); }
    li.append(e);
    return li;
  }));
}

function visaMinne() {
  const { typ, urval } = ovning.u, sitter = urval.filter(id => Minne.sitter(typ, id)).length;
  const repetera = urval.filter(id => Minne.dags(typ, id)).length;
  $('minne').hidden = !Minne.finns();
  $('sitter').textContent = `${sitter} av ${urval.length} platser sitter.` + (repetera ? ` ${repetera} är dags att repetera i dag${$('pass').hidden ? '' : ', välj Kort pass'}.` : '');
  $('rensa').textContent = 'Rensa mina resultat';
}

/* Flaggan som frågan gäller. Filen heter som landskoden, så den visas utan namn. */
function visaFlagga(id) {
  $('flaggruta').hidden = !id;
  $('flaggruta').replaceChildren(...(id ? [flaggbild('flaggor', id)] : []));
}

/* Eleven klickade på ett område som inte är något land. Det räknas inte som ett svar, frågan står kvar. */
function berattaOm(n) {
  if (ovning.lage === 'lar') {
    if (ovning.nu) { vy.klass(ovning.nu, 'visa', false); vy.klass(ovning.nu, 'sedd'); }
    stallFraga(n.namn, 'Du hittade');
    visaFlagga(null);
    return sagSvar(`${n.om}.`);
  }
  sagSvar(`${n.namn}. ${n.om}.`);
}

function sagSvar(text, ratt) {
  $('svar').textContent = text;
  $('svar').classList.toggle('ar-ratt', ratt === true);
  $('svar').classList.toggle('ar-fel', ratt === false);
}

/* ---------- Lär ---------- */
function startaLar() {
  const { typ, urval } = ovning.u;
  ovning.ordning = iNamnordning(typ, urval);
  stallFraga('Klicka på kartan och läs namnen');
  raknaLar();
}
function raknaLar() {
  $('raknare').textContent = `${ovning.klara.size} av ${ovning.antal}`;
  $('framsteg').style.setProperty('--varde', 100 * ovning.klara.size / ovning.antal + '%');
}
function lar(id) {
  const o = ovning, typ = o.u.typ;
  if (!o.u.urval.includes(id)) return;
  if (o.nu) { vy.klass(o.nu, 'visa', false); vy.klass(o.nu, 'sedd'); }
  o.nu = id; o.klara.add(id);
  vy.klass(id, 'visa'); vy.etikett(id, namnPa(typ, id)); vy.synlig(id);
  stallFraga(namnPa(typ, id));
  if (typ === 'flaggor') visaFlagga(id); else sagSvar(plats(typ, id).info || '');
  raknaLar();
}
$('nasta-plats').addEventListener('click', () => {
  if (ovning.u.typ === 'medlem') return nastaMedlem();
  const o = ovning, i = o.ordning.indexOf(o.nu);
  lar(o.ordning[(i + 1) % o.ordning.length]);
});
$('borja-ova').addEventListener('click', () => { val.lage = 'klicka'; starta(ovning.u); });

/* ---------- Frågor ---------- */
function nasta() {
  const o = ovning, typ = o.u.typ, mal = o.ko[0];
  $('framsteg').style.setProperty('--varde', 100 * o.klara.size / o.antal + '%');
  o.fel = 0;
  const flaggor = typ === 'flaggor';
  if (flaggor) visaFlagga(mal);
  if (!mal) return klar();
  $('raknare').textContent = `${o.klara.size + 1} av ${o.antal}`;
  if (o.lage === 'skriv' || o.lage === 'flerval') {
    stallFraga(TYPER[typ].fraga);
    if (!flaggor) { vy.klass(mal, 'visa'); vy.synlig(mal); }   // för flaggor vore det en ledtråd
    if (arHuvudstad(typ)) vy.land(mal, true);
  }
  if (o.lage === 'flerval') visaSvarsval(mal);
  else if (o.lage === 'skriv') {
    $('skriv').value = '';
    if (o.fragade.size) $('skriv').focus({ preventScroll: true });
  } else if (flaggor) stallFraga('Klicka på landet med den här flaggan');
  else stallFraga(namnPa(typ, mal), TYPER[typ].klicka || 'Klicka på');
}

/* Eleven har svarat rätt på den aktuella platsen */
function hittad(text) {
  const o = ovning, id = o.ko.shift(), typ = o.u.typ, ganger = (o.fragade.get(id) || 0) + 1;
  o.fragade.set(id, ganger);
  if (ganger === 1) Minne.notera(typ, id, !o.fel);
  if (o.fel) o.missade.add(id);
  vy.klass(id, 'visa', false); vy.land(id, false);
  vy.visaSvar(id, 'ratt');
  if (['stader', 'statshuvudstader', 'orter', 'lan', 'oar'].includes(typ) || arRisk(typ) || arGrad(typ) || arZon(typ)) text += ` ${plats(typ, id).info}.`;
  if (o.fel && ganger < 3) {
    o.ko.splice(Math.min(3, o.ko.length), 0, id);    // kommer tillbaka om några frågor
  } else {
    o.klara.add(id);
    if (o.lage !== 'svar') farga(id);
  }
  sagSvar(text, true);
  nasta();
}
const farga = id => vy.klass(id, ovning.missade.has(id) ? 'trana' : 'ratt');

function svara(id) {
  const o = ovning, mal = o.ko[0], typ = o.u.typ;
  if (!mal) return;
  if (id === mal) return hittad(`Rätt, det var ${namnPa(typ, id)}.`);
  if (plats(typ, id).inom === mal) return hittad(`Rätt! Du klickade på ${namnPa(typ, id)}, som räknas till ${namnPa(typ, mal)}.`);
  const hittadForut = o.lage !== 'svar' && o.klara.has(id);
  vy.visaSvar(id, hittadForut ? 'ej' : 'fel', namnPa(typ, id));
  if (hittadForut) return sagSvar(`Det där är ${namnPa(typ, id)}, som du redan har hittat.`);
  o.fel++;
  if (o.fel < 2) return sagSvar(`Det där är ${namnPa(typ, id)}. Prova igen!`, false);
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`Det där är ${namnPa(typ, id)}. Klicka på den rosa markeringen, där ligger ${namnPa(typ, mal)}.`, false);
}

/* ---------- Flerval ---------- */
/* Fyra namn: det rätta och tre från övningen, helst platser i närheten. Är övningen liten fylls det på med andra. */
function visaSvarsval(mal) {
  const { typ, urval } = ovning.u;
  /* En halvö får helst andra halvöar som svarsval, annars avslöjar namnet svaret */
  const sort = id => plats(typ, id).grupp === 'Halvöar', lika = ids => narmast(typ, mal, ids).filter(id => sort(id) === sort(mal));
  const nara = blanda(lika(urval).slice(0, 6)).slice(0, 3);
  const fler = [...lika(mojliga(typ)), ...narmast(typ, mal, mojliga(typ))].filter((id, i, alla) => !nara.includes(id) && alla.indexOf(id) === i);
  const val = blanda([mal, ...nara, ...fler.slice(0, 3 - nara.length)]);
  const ruta = $('flervalsruta'), tangentbord = ruta.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  ruta.classList.remove('besvarad'); ruta.classList.toggle('skyltar', SKYLTAR.includes(typ));
  ruta.replaceChildren(...val.map((id, i) => {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'svarsval'; k.textContent = namnPa(typ, id);
    k.dataset.svar = id; k.dataset.tecken = 'ABCD'[i];
    k.style.setProperty('--i', i);
    k.addEventListener('click', () => svaraFlerval(id, k));
    return k;
  }));
  if (tangentbord) ruta.firstChild.focus();
}
const SKYLTAR = ['stader', 'statshuvudstader', 'orter'];     // här är svarsknapparna vägskyltar (css/knappar.css)
const PAUS = 750, SKYLTPAUS = 1150;      // så länge visas det gröna svaret innan nästa fråga kommer. Skylten snurrar klart först.
function svaraFlerval(id, knapp) {
  const o = ovning, mal = o.ko[0], typ = o.u.typ;
  if (o.vantar) return;
  if (id === mal) {
    const text = `Rätt, det var ${namnPa(typ, id)}.`;
    const skylt = SKYLTAR.includes(typ), paus = skylt ? SKYLTPAUS : PAUS;
    o.vantar = true; o.start += paus;       // pausen räknas inte i elevens tid
    knapp.classList.add('ratt');
    if (skylt) knapp.append(Object.assign(document.createElement('span'), { className: 'konfetti' }));
    $('flervalsruta').classList.add('besvarad');
    vy.klass(mal, 'visa', false); vy.klass(mal, 'ratt');
    sagSvar(text, true);
    setTimeout(() => { if (ovning === o) { o.vantar = false; vy.klass(mal, 'ratt', false); hittad(text); } }, paus);
    return;
  }
  o.fel++;
  knapp.disabled = true; knapp.classList.add('fel');
  if (o.fel < 2) return sagSvar(`Det är inte ${namnPa(typ, id)}. Prova igen!`, false);
  $('flervalsruta').querySelectorAll('button').forEach(k => { k.disabled = k.dataset.svar !== mal; k.classList.toggle('visa', k.dataset.svar === mal); });
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`Det är ${namnPa(typ, mal)}. Tryck på namnet.`, false);
}
/* På en dator går det också att svara med tangenterna A till D */
document.addEventListener('keydown', e => {
  const i = 'abcd'.indexOf(e.key.toLowerCase());
  if (i < 0 || e.key.length > 1 || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('elev').hidden || $('flervalsruta').hidden) return;
  $('flervalsruta').children[i].click();
});

/* ---------- Skriv ---------- */
$('skrivruta').addEventListener('submit', e => {
  e.preventDefault();
  const o = ovning, mal = o.ko[0], typ = o.u.typ, text = $('skriv').value.trim();
  if (!mal || !text) return;
  const ratt = namnPa(typ, mal), menar = tolka(typ, text);
  if (menar === mal) return hittad(text.toLowerCase() === ratt.toLowerCase() ? `Rätt, det var ${ratt}.` : `Rätt! Det skrivs ${ratt}.`);
  o.fel++;
  $('skriv').select();
  const inte = menar ? `Det är inte ${namnPa(typ, menar)}. ` : 'Inte riktigt. ';
  if (o.fel < 2) sagSvar(TYPER[typ].siffror ? `${inte}Prova igen!` : `${inte}Ledtråd: namnet börjar på ${ratt[0]}.`, false);
  else visaRatt(inte);
});
function visaRatt(inledning) {
  const typ = ovning.u.typ, mal = ovning.ko[0];
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`${inledning}Det är ${namnPa(typ, mal)}. Skriv namnet för att gå vidare.`, false);
}
$('vet-inte').addEventListener('click', () => {
  if (!ovning.ko.length) return;
  ovning.fel = 2;
  visaRatt('');
  $('skriv').value = ''; $('skriv').focus();
});

/* ---------- Resultat ---------- */
const tidText = s => (s >= 60 ? `${Math.floor(s / 60)} min ` : '') + `${s % 60} s`;

function bastaText(nyckel, ratt, antal, tid) {
  const { gammalt, nytt } = Minne.rekord(nyckel, ratt, antal, tid);
  const visa = r => `${r.ratt} av ${antal}` + (r.ratt === antal ? ` på ${tidText(r.tid)}` : '');
  if (!gammalt) return `Ditt första resultat: ${visa({ ratt, tid })}. Försök slå det nästa gång!`;
  return nytt ? `Nytt personbästa: ${visa({ ratt, tid })}! Tidigare: ${visa(gammalt)}.` : `Ditt personbästa är ${visa(gammalt)}.`;
}

function klar() {
  const o = ovning, typ = o.u.typ, ratt = o.antal - o.missade.size, tid = Math.max(1, Math.round((Date.now() - o.start) / 1000));
  if (o.lage === 'svar') o.klara.forEach(farga);
  $('skrivruta').hidden = true; $('flervalsruta').hidden = true;
  $('raknare').textContent = '';
  stallFraga(`${ratt} av ${o.antal}`, 'Rätt på första försöket:');
  sagSvar(o.missade.size ? 'Bra kämpat!' : 'Alla rätt! Snyggt jobbat.', true);
  $('basta').textContent = o.hel ? bastaText([minnesTyp(typ, true), o.lage, o.u.urval.join('')].join('|'), ratt, o.antal, tid) : '';
  $('missade').textContent = o.missade.size
    ? 'Att öva mer på: ' + iNamnordning(typ, o.missade).map(id => namnPa(typ, id)).join(', ') + '. Öva gärna på dem igen i morgon.' : '';
  $('ova-missade').hidden = !o.missade.size;
  $('om').textContent = val.kort ? 'Nytt kort pass' : 'Gör om övningen';
  $('resultat').hidden = false;
  visaMinne();
  visaZoner();
  visaKlar(true);
}
$('ova-missade').addEventListener('click', () => starta(ovning.u, [...ovning.missade]));
$('om').addEventListener('click', () => starta(ovning.u));
document.querySelectorAll('[data-lage]').forEach(k => k.addEventListener('click', () => { val.lage = k.dataset.lage; starta(ovning.u); }));
document.querySelectorAll('[data-kort]').forEach(k => k.addEventListener('click', () => { val.kort = k.dataset.kort === 'ja'; starta(ovning.u); }));
$('rensa').addEventListener('click', () => {
  if ($('rensa').textContent !== 'Tryck igen för att rensa') { $('rensa').textContent = 'Tryck igen för att rensa'; return; }
  Minne.rensa(); Startvy.glom(); visaMinne();
});

/* ---------- Menyn i spelläget ---------- */
document.addEventListener('click', e => { if (!$('spelmeny').contains(e.target)) $('spelmeny').open = false; });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !$('spelmeny').open) return;
  $('spelmeny').open = false; $('spelmeny').firstElementChild.focus();
});
/* Riktig helskärm, där webbläsaren kan det (inte Safari på iPhone). Spelläget fyller fönstret även utan den. */
$('helskarm').hidden = !document.fullscreenEnabled;
$('helskarm').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
  $('spelmeny').open = false;
});
document.addEventListener('fullscreenchange', () => $('helskarm').setAttribute('aria-pressed', !!document.fullscreenElement));
$('till-start').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); });
