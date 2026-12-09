// ===== Startscherm "Alle vakken" (de schil van Op Niveau) =====
// Eerste stap naar één Op Niveau-app: na het inloggen ziet de leerling een korte opening en daarna alle vakken,
// elk met een cirkel per onderdeel. Welke vakken open staan, bepaalt de school (SCHIL_SCHOLEN). In de pilot van
// De Kerkuil staat alleen Rekenen open; de andere vakken zijn zichtbaar met een slotje en een korte uitleg.
// Op de gewone site (zonder school) verandert er niets: daar blijft het Rekenen-dashboard het beginscherm.
const SCHIL_SCHOLEN = { KU: { open: ['rekenen'] }, VB: { open: ['rekenen'] } };
// Een vak openzetten voor een school (bijvoorbeeld Topo in de weken voor de topotoets): naam toevoegen aan 'open'.
const SCHIL_VAKKEN = [
  { id: 'rekenen', naam: 'Rekenen', k: '#C8651A', ic: '🔢',
    delen: () => DOMEINEN.map(d => ({ naam: d.kort, k: d.k, b: (S && S.niv) ? domB(S.niv, d.id) : 0 })) },
  { id: 'taal', naam: 'Taal', k: '#127F76', ic: '📖',
    delen: () => [['Lezen', '#f08a09'], ['Woorden', '#1b8fb0'], ['Spelling', '#3f8f3a'], ['Zinnen', '#7a5bd6']].map(([naam, k]) => ({ naam, k, b: 0 })) },
  { id: 'topo', naam: 'Topo', k: '#9A6B00', ic: '🗺️',
    delen: () => [['Nederland', '#9A6B00'], ['Europa', '#1F6FA8'], ['Wereld', '#2E7D4F']].map(([naam, k]) => ({ naam, k, b: 0 })) },
  { id: 'typen', naam: 'Typen', k: '#B23A6E', ic: '⌨️',
    delen: () => [['Toetsen', '#B23A6E'], ['Vlot typen', '#1F6FA8'], ['Voor school', '#2E7D4F']].map(([naam, k]) => ({ naam, k, b: 0 })) }
];
const schilSchool = () => SCHIL_SCHOLEN[actiefSchoolthema()] || null;
const schilActief = () => !!(schilSchool() && S && S.naam);
const schilOpen = id => { const s = schilSchool(); return !!(s && s.open.includes(id)) };
// Eén keer per bezoek: het eerste scherm na het inloggen of openen wordt de schil (met opening).
const SCHIL_SESSIE = 'opn-schil-gezien';
function schilEerst(naam){
  if (naam !== 'home' && naam !== 'instapIntro') return naam;
  if (!schilActief()) return naam;
  try { if (sessionStorage.getItem(SCHIL_SESSIE)) return naam; sessionStorage.setItem(SCHIL_SESSIE, '1') } catch (e) { return naam }
  return 'schil';
}
// kleine cirkel per onderdeel; dicht = grijze ring zonder getal. Open cirkels vullen in de vier Op Niveau-kleuren
// (oranje, turkoois, paars, geel), in die volgorde per onderdeel, in elk vak hetzelfde.
const SCHIL_KLEUREN = ['#F28C28', '#22B8A7', '#7B55D6', '#F7C948'];
function schilRing(d, dicht, i){
  const k = SCHIL_KLEUREN[(i || 0) % SCHIL_KLEUREN.length];
  const W = 64, c = W / 2, r = c - 7, sw = 8, b = dicht ? 0 : Math.max(0, Math.min(100, d.b || 0));
  const lab = dicht ? `${d.naam}: nog niet open` : `${d.naam}: ${b}%`;
  return `<figure class="schilring"><svg viewBox="0 0 ${W} ${W}" role="img" aria-label="${esc(lab)}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${dicht ? 'var(--ring)' : k}" stroke-opacity="${dicht ? 1 : .2}" stroke-width="${sw}"/>` +
    (b > 0 ? `<path d="${boog(c, c, r, 0, Math.min(359.9, 3.6 * b))}" fill="none" stroke="${k}" stroke-width="${sw}" stroke-linecap="round"/>` : '') +
    `<text x="${c}" y="${c + 5}" text-anchor="middle" class="schilgetal">${dicht ? '' : b + '%'}</text></svg><figcaption>${esc(d.naam)}</figcaption></figure>`;
}
function schilKaart(v){
  const open = schilOpen(v.id), delen = v.delen();
  const actie = open ? `schilNaar('${v.id}')` : `schilDicht('${v.id}')`;
  const sub = open ? (v.id === 'rekenen' && S && S.niv ? `Niveau ${S.niv}` : 'Begin hier') : '<svg class="schilslot" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="2.5" y="7" width="11" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg> Nog niet open';
  return `<button class="schilvak ${open ? 'open' : 'dicht'}" style="--vk:${v.k}" onclick="${actie}" aria-label="${esc(v.naam)}${open ? '' : ', nog niet open'}">
    <span class="schilkop"><img class="schilic" src="huisstijl/logo/vak/${v.id}.svg" alt="" width="48" height="48"><span><b>${esc(v.naam)}</b><small>${sub}</small></span>${open ? '<span class="schilpijl" aria-hidden="true">→</span>' : ''}</span>
    <span class="schilringen">${delen.map((d, i) => schilRing(d, !open, i)).join('')}</span></button>`;
}
function schilNaar(id){
  if (id !== 'rekenen') return;
  if (!KLASSEN.includes(S.klas)) return go('klasKiezen');
  go(S.niv ? 'home' : 'instapIntro');
}
function schilDicht(id){
  const v = SCHIL_VAKKEN.find(x => x.id === id); const t = schoolthema();
  const oud = document.getElementById('schildlg'); if (oud) oud.remove();
  const d = document.createElement('div'); d.id = 'schildlg'; d.className = 'schildlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'schildlgkop');
  d.innerHTML = `<div class="schildlgin"><img class="schilic groot" src="huisstijl/logo/vak/${v ? v.id : 'rekenen'}.svg" alt="" width="72" height="72">
    <h2 id="schildlgkop">${esc(v ? v.naam : 'Dit vak')} staat nog niet open</h2>
    <p>${t && t.voorbeeld ? 'In dit voorbeeld oefen je met <b>Rekenen</b>. Welke vakken openstaan, kiest de school.' : `In de pilot van ${esc(t ? t.kort : 'jouw school')} oefen je met <b>Rekenen</b>. De andere vakken staan nog dicht.`}</p>
    <p class="zacht">Voor ouders: wilt u thuis ook ${esc(v ? v.naam : 'dit vak')} en de andere vakken gebruiken? Dat kan met de volledige app van Op Niveau, via <b>op-niveau.nl</b>.</p>
    <div class="voet" style="justify-content:center"><button class="knop" onclick="schilSluit()">Terug naar mijn vakken</button></div></div>`;
  d.addEventListener('click', e => { if (e.target === d) schilSluit() });
  document.body.appendChild(d); const k = d.querySelector('button'); if (k) k.focus();
}
function schilSluit(){ const d = document.getElementById('schildlg'); if (d) d.remove() }
document.addEventListener('keydown', e => { if (e.key === 'Escape') schilSluit() });
// Opening: logo van Op Niveau (en van de school), kort in beeld. Tik = overslaan. Rustige modus of minder beweging: geen animatie.
function schilOpening(){
  if (document.getElementById('schilopening')) return;
  const rustig = document.body.classList.contains('rustig') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (rustig) return;
  const t = schoolthema(), o = document.createElement('div'); o.id = 'schilopening'; o.className = 'schilopening'; o.setAttribute('aria-hidden', 'true');
  o.innerHTML = `<div class="schilopin"><img src="huisstijl/logo/icoon.svg" alt="" width="120" height="120" class="schilopicoon">
    <div class="schilopnaam">Op <i>Niveau</i></div>${t ? `<div class="schilopschool"><img src="${t.logo}" alt="" width="63" height="60"><span>${esc(t.kort)}</span></div>` : ''}</div>`;
  const weg = () => { o.classList.add('weg'); setTimeout(() => o.remove(), 450) };
  o.addEventListener('click', weg); document.body.appendChild(o); setTimeout(weg, 1700);
}
SCHERMEN.schil = () => {
  setTimeout(schilOpening, 0);
  const t = schoolthema();
  return `<div class="wrap schil"><div class="schilwelkom">${schoolLogo('schillogo')}<div>
      <span class="eyebrow">${esc(t ? t.naam : 'Op Niveau')}</span><h1>Hallo ${esc(S.naam || '')}!</h1><p class="zacht">Kies een vak. De cirkels laten zien hoe ver je bent.</p></div></div>
    <div class="schilraster">${SCHIL_VAKKEN.map(schilKaart).join('')}</div>
    <p class="zacht schilvoet">Op Niveau · oefenen op jouw eigen niveau</p></div>`;
};
