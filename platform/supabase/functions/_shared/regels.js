// Op Niveau (Rekenen, Taal, Begrijpend Lezen, Engels, Geschiedenis, Topo, Verkeer, Typen, Natuur & Techniek, Burgerschap, Woordjes) · vaste regels van het ouderabonnement
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Gewone JavaScript zonder afhankelijkheden: draait in Supabase (Deno) en in de tests (Node).

// Prijzen staan ALLEEN hier (op de server). De website stuurt alleen 'maand' of 'jaar' mee.
// Proef: 7 dagen gratis. De iDEAL-betaling van €0,01 bevestigt alleen de bankrekening; daarmee mag Mollie na de proef automatisch incasseren.
export const PROEF = { bedrag: '0.01', dagen: 7 };
// Pakketten: één app los of Rekenen + Taal samen (combinatie). Bedragen per pakket en termijn.
export const PAKKETTEN = {
  rekenen: { naam: 'Rekenen op Niveau', apps: ['rekenen'] },
  taal:    { naam: 'Taal op Niveau', apps: ['taal'] },
  combi:   { naam: 'Rekenen + Taal op Niveau', apps: ['rekenen', 'taal'] },
  woordjes:{ naam: 'Woordjes op Niveau', apps: ['woordjes'] },
  engels:  { naam: 'Engels op Niveau', apps: ['engels'] },
  geschiedenis: { naam: 'Geschiedenis op Niveau', apps: ['geschiedenis'] },
  topo:    { naam: 'Topo op Niveau', apps: ['topo'] },
  verkeer: { naam: 'Verkeer op Niveau', apps: ['verkeer'] },
  typen:   { naam: 'Typen op Niveau', apps: ['typen'] },
  natuur:  { naam: 'Natuur & Techniek op Niveau', apps: ['natuur'] },
  burgerschap: { naam: 'Burgerschap op Niveau', apps: ['burgerschap'] },
  lezen:   { naam: 'Begrijpend Lezen op Niveau', apps: ['lezen'] },
  digitaal: { naam: 'Digitaal op Niveau', apps: ['digitaal'] },   // Sander 23-12: eigen vak, los en in Compleet
  // Compleet (Sander 3-12): Rekenen, Taal, Topo en Typen, alleen per jaar. Typen gaat sinds 4-12 meteen open (TYPEN_NA_DAGEN = 0).
  // Sander 7-12: Engels zit er ook in (zelfde prijs). Wie al Compleet heeft, krijgt Engels er vanzelf bij.
  // Sander 7-12: Begrijpend Lezen telt als vak in de staffel en in Compleet (prijs: zie STAFFEL).
  // Sander 9-12: aanmelden is nog maar twee keuzes, Compleet of één vak. Compleet = ALLE vakken, ook de vakken die nog komen
  // (de site en het portaal laten alleen de gelanceerde zien), per maand €7,95 of per jaar €49.
  compleet: { naam: 'Compleet op Niveau', apps: ['rekenen', 'taal', 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur', 'burgerschap', 'lezen', 'digitaal'] },
};
// Prijzen per kind (Sander 4-12 16:33): 1 app €3,95/mnd of €29/jr, 2 apps €5,95 of €39, 3 apps €7,45 of €44, Compleet €49/jr.
// Sander 7-12: 4 apps (met Engels) €8,95 per maand; zie STAFFEL. PRIJZEN geldt voor één app los (en combi).
export const PRIJZEN = {
  rekenen: { maand: '3.95', jaar: '29.00' },
  taal:    { maand: '3.95', jaar: '29.00' },
  combi:   { maand: '5.95', jaar: '39.00' },
  woordjes:{ maand: '1.50', jaar: '12.00' },
  engels:  { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  geschiedenis: { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  topo:    { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  verkeer: { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  typen:   { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  natuur:  { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  burgerschap: { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  lezen:   { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  digitaal: { maand: '3.95', jaar: '29.00' },   // zelfde prijs als Rekenen of Taal los
  compleet: { maand: '7.95', jaar: '49.00' },      // alle vakken (Sander 9-12: ook per maand)
};
// in het pakket Compleet gaat Typen zo veel dagen na het aanmelden open. Sander 4-12: meteen (0), net als de andere apps;
// herroepen binnen 14 dagen blijft kunnen, de ouder betaalt dan naar rato voor de dagen na de proefweek.
export const TYPEN_NA_DAGEN = 0;
// Extra modules: bij een pakket bij te nemen, prijs per kind bovenop het pakket (dezelfde gezinskorting).
// Woordjes, Engels, Geschiedenis, Topo, Verkeer, Typen, Natuur & Techniek en Burgerschap op Niveau kunnen ook los (pakket 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur' of 'burgerschap'); dan is die app geen extra.
export const EXTRA = {
  woordjes: { naam: 'Woordjes op Niveau', app: 'woordjes', maand: '1.50', jaar: '12.00' },
  engels:   { naam: 'Engels op Niveau', app: 'engels', maand: '3.95', jaar: '29.00' },
  geschiedenis: { naam: 'Geschiedenis op Niveau', app: 'geschiedenis', maand: '3.95', jaar: '29.00' },
  topo:    { naam: 'Topo op Niveau', app: 'topo', maand: '3.95', jaar: '29.00' },
  verkeer: { naam: 'Verkeer op Niveau', app: 'verkeer', maand: '3.95', jaar: '29.00' },
  typen:   { naam: 'Typen op Niveau', app: 'typen', maand: '3.95', jaar: '29.00' },
  natuur:  { naam: 'Natuur & Techniek op Niveau', app: 'natuur', maand: '3.95', jaar: '29.00' },
  burgerschap: { naam: 'Burgerschap op Niveau', app: 'burgerschap', maand: '3.95', jaar: '29.00' },
  lezen:   { naam: 'Begrijpend Lezen op Niveau', app: 'lezen', maand: '3.95', jaar: '29.00' },
  digitaal: { naam: 'Digitaal op Niveau', app: 'digitaal', maand: '3.95', jaar: '29.00' },
};
// Losse aankopen (eenmalig, geen abonnement): geldt voor alle kinderen van het account, zo veel maanden vanaf de betaling.
// De ouder ziet af van de bedenktijd: de cursus start direct na het betalen (Sander, 3-12).
export const AANKOPEN = {
  typen: { naam: 'Typcursus Typen op Niveau', app: 'typen', bedrag: '39.00', maanden: 24 },
};
// Cadeau (Sander 11-12): een jaar Compleet voor één kind, eenmalig betaald door iemand zonder account.
// De code is zo lang in te wisselen als `geldigMaanden` (wettelijk minimaal 2 jaar voor cadeaubonnen, art. 6:236 BW); daarna loopt het cadeau `maanden` vanaf het inwisselen. Nooit automatisch verlengd.
export const CADEAU = { naam: 'Cadeau: een jaar Compleet op Niveau', pakket: 'compleet', bedrag: '49.00', maanden: 12, geldigMaanden: 24, kinderen: 1, bedenktijdDagen: 14 };
// cadeaucode van 12 tekens (3 groepjes van 4) uit een hmac in hex: dezelfde invoer geeft altijd dezelfde code
export function cadeaucodeUit(hex) {
  let s = '';
  for (let i = 0; s.length < 12 && i + 2 <= hex.length; i += 2) { const v = parseInt(hex.slice(i, i + 2), 16); if (v < 248) s += ALFABET[v % 31]; }
  if (s.length < 12) throw new Error('te weinig bytes voor een cadeaucode');
  return 'OPN-' + s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12);
}
export function normaliseerCadeaucode(c) { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.startsWith('OPN') && s.length === 15 ? s.slice(3) : s; }
export function isCadeaucode(c) { const s = normaliseerCadeaucode(c); return s.length === 12 && [...s].every(x => ALFABET.includes(x)); }
// Pabo op Niveau (Sander 11-12): losse licentie voor een student, eenmalig €39, 12 maanden vanaf het betalen,
// op hoogstens 2 apparaten. Geen account: alleen een licentiecode. De student ziet af van de bedenktijd (start direct).
// eigen voorwaardenversie: artikel 13 'Pabo op Niveau' (op-niveau.nl/voorwaarden.html#pabo), los van de ouderversie
export const PABO = { naam: 'Pabo op Niveau: 12 maanden oefenen voor de rekentoets en de toelatingstoetsen', bedrag: '49.00', maanden: 12, apparaten: 2, voorwaarden: '2026-12-16-pabo' };
// licentiecode van 8 tekens (2 groepjes van 4) uit een hmac in hex
export function pabocodeUit(hex) {
  let s = '';
  for (let i = 0; s.length < 8 && i + 2 <= hex.length; i += 2) { const v = parseInt(hex.slice(i, i + 2), 16); if (v < 248) s += ALFABET[v % 31]; }
  if (s.length < 8) throw new Error('te weinig bytes voor een licentiecode');
  return s.slice(0, 4) + '-' + s.slice(4, 8);
}
export function normaliseerPabocode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export function isPabocode(c) { const s = normaliseerPabocode(c); return s.length === 8 && [...s].every(x => ALFABET.includes(x)); }
// Staffel: ALLEEN nog voor lopende abonnementen van vóór 9-12 (die houden hun prijs). Nieuwe keuzes: Compleet of één vak.
// Staffel (Sander 4-12, Engels erbij 7-12): Rekenen, Taal, Topo en Engels in elke combinatie, per kind.
// 1 app €3,95/€29, 2 apps €5,95/€39, 3 apps €7,45/€44, 4 apps €8,95 per maand. Per jaar zijn 4 apps vanzelf Compleet (€49).
// Andere apps (Woordjes, Geschiedenis, ...) komen er los bij voor hun eigen prijs.
// Begrijpend Lezen erbij (Sander 7-12: telt als vak): 5 apps per maand ook €8,95, per jaar Compleet €49. Sander koos dit 8-12.
export const STAFFEL = {
  apps: ['rekenen', 'taal', 'topo', 'engels', 'lezen'],
  maand: ['3.95', '5.95', '7.45', '8.95', '8.95'],
  jaar: ['29.00', '39.00', '44.00', '49.00', '49.00'],
};
const centen = b => Math.round(parseFloat(b) * 100);
// prijs per kind zonder korting, in centen
function basisCenten(pakket, plan, ex) {
  if (pakket === 'compleet') return centen(PRIJZEN.compleet[plan]) + ex.reduce((t, x) => t + centen(EXTRA[x][plan]), 0);
  const apps = PAKKETTEN[pakket].apps.concat(ex.map(x => EXTRA[x].app));
  const s = apps.filter(a => STAFFEL.apps.includes(a)).length;
  const los = (PAKKETTEN[pakket].apps.some(a => STAFFEL.apps.includes(a)) ? 0 : centen(PRIJZEN[pakket][plan]))
    + ex.filter(x => !STAFFEL.apps.includes(EXTRA[x].app)).reduce((t, x) => t + centen(EXTRA[x][plan]), 0);
  return (s ? centen(STAFFEL[plan][Math.min(s, STAFFEL[plan].length) - 1]) : 0) + los;
}
// wat één extra bij dit pakket kost (het verschil), in euro's als tekst
export function extraPrijs(x, pakket, plan, andere = []) {
  const zonder = schoonExtra(andere.filter(a => a !== x), pakket);
  return ((basisCenten(pakket, plan, schoonExtra(zonder.concat(x), pakket)) - basisCenten(pakket, plan, zonder)) / 100).toFixed(2);
}
// alleen bekende extra's, zonder dubbele, en niet de app die het pakket zelf al heeft
export function schoonExtra(extra, pakket) {
  const lijst = Array.isArray(extra) ? extra : typeof extra === 'string' && extra ? extra.split(',') : [];
  const apps = PAKKETTEN[pakket] ? PAKKETTEN[pakket].apps : [];
  return [...new Set(lijst.map(String))].filter(x => Object.prototype.hasOwnProperty.call(EXTRA, x) && !apps.includes(EXTRA[x].app)).sort();
}
export const PLANNEN = {
  maand: { interval: '1 month',   maanden: 1,  naam: 'per maand' },
  jaar:  { interval: '12 months', maanden: 12, naam: 'per jaar' },
};
// Gezinskorting: het 1e kind betaalt de volle prijs, het 2e kind 20% korting, het 3e 30%, het 4e 40%.
export const GEZINSKORTING = [0, 0.20, 0.30, 0.40];
export const MAX_KINDEREN = GEZINSKORTING.length;
export const MAX_APPARATEN = 3;            // per kind per programma tegelijk gekoppeld (tegen delen met andere kinderen)
// prijs per kind in centen, met de korting voor het n-de kind (n vanaf 1)
export function prijsPerKind(pakket, plan, n, extra = []) {
  const basis = basisCenten(pakket, plan, schoonExtra(extra, pakket));
  return Math.round(basis * (1 - GEZINSKORTING[n - 1]));
}
// alles wat de server over een pakket + termijn + aantal kinderen moet weten; null als de combinatie niet bestaat
export function tarief(pakket, plan, kinderen = 1, extra = []) {
  const p = PAKKETTEN[pakket], t = PLANNEN[plan];
  if (!p || !t || !Object.prototype.hasOwnProperty.call(PAKKETTEN, pakket) || !Object.prototype.hasOwnProperty.call(PLANNEN, plan) || !PRIJZEN[pakket][plan]) return null;
  const n = Math.min(MAX_KINDEREN, Math.max(1, Math.floor(Number(kinderen) || 1)));
  const ex = schoonExtra(extra, pakket);
  let centen = 0; for (let i = 1; i <= n; i++) centen += prijsPerKind(pakket, plan, i, ex);
  const naam = p.naam + ex.map(x => ' + ' + EXTRA[x].naam.replace(' op Niveau', '')).join('');
  return Object.assign({}, t, { bedrag: (centen / 100).toFixed(2), kinderen: n, pakket, pakketNaam: naam, apps: p.apps.concat(ex.map(x => EXTRA[x].app)), extra: ex });
}
// De apps die een ouder aanvinkt omzetten naar pakket + extra's. Rekenen + Taal samen is altijd het pakket 'combi'
// (de staffel); anders is de eerste app (in de volgorde van APPS) het pakket en zijn de andere extra's. null als het niet kan.
// Per jaar is het pakket 'compleet' als de ouder Rekenen, Taal en Topo kiest met Typen, Engels of Begrijpend Lezen erbij.
// Sander 9-12: op de site en in het portaal nog maar twee keuzes: één vak, of Compleet (alle vakken, per maand of per jaar).
// Rekenen, Taal en Topo samen is daarom altijd Compleet. Andere combinaties (de oude staffel) komen alleen nog van lopende
// abonnementen van vóór 9-12; die houden hun pakket en prijs.
export function pakketUitApps(apps, plan) {   // eslint-disable-line no-unused-vars
  const set = Array.isArray(apps) ? [...new Set(apps.map(String))] : [];
  if (!set.length || set.some(a => !APPS.includes(a))) return null;
  const r = set.includes('rekenen'), t = set.includes('taal');
  const compleet = ['rekenen', 'taal', 'topo'].every(a => set.includes(a));
  const pakket = compleet ? 'compleet' : r && t ? 'combi' : r ? 'rekenen' : t ? 'taal' : APPS.find(a => set.includes(a) && PAKKETTEN[a]);
  const extra = set.filter(a => !PAKKETTEN[pakket].apps.includes(a));
  if (extra.some(a => !Object.prototype.hasOwnProperty.call(EXTRA, a))) return null;
  return { pakket, extra: extra.sort() };
}
// alle bedragen die een termijn van dit pakket kan hebben (1 t/m 4 kinderen)
// alle bedragen die een termijn van dit pakket kan hebben: 1 t/m 4 kinderen, met en zonder elk extra
// (een termijn die net vóór het aan- of uitzetten van een extra is aangemaakt, blijft zo geldig)
export function mogelijkeBedragen(pakket, plan) {
  const sets = [[]];
  for (const x of Object.keys(EXTRA)) if (schoonExtra([x], pakket).length) for (const s of sets.slice()) sets.push(s.concat(x));
  const uit = new Set();
  for (const s of sets) GEZINSKORTING.forEach((_, i) => { const t = tarief(pakket, plan, i + 1, s); if (t) uit.add(t.bedrag); });
  return [...uit];
}
export const DEMO_DAGEN = 30;              // democode voor scholen (promotiepakket): zo lang werkt hij
export const KEURDER_DAGEN = 365;          // democode voor de keurder van de app-winkels (Apple, Google): een jaar, in te trekken in beheer
export const MAX_DEMO_APPARATEN = 500;     // zoveel keer koppelen per democode (een heel team op meerdere apparaten)
export const COULANCE_DAGEN = 7;          // zo lang blijft de app open na de vervaldatum: een incasso duurt een paar dagen, en na een mislukte incasso krijgt de ouder tijd
export const KOPPEL_MINUTEN = 7 * 24 * 60; // zo lang is een koppelcode (link) geldig: 7 dagen, zodat de ouder hem rustig kan delen; hij werkt één keer
// Digitaal op Niveau (elfde vak, 23-12): klaargezet in het platform, nog niet zichtbaar; geen los pakket tot Sander de prijs kiest.
export const APPS = ['rekenen', 'taal', 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur', 'burgerschap', 'lezen', 'digitaal'];
export const VOORWAARDEN_VERSIE = '2026-12-31-nieuwjaar';   // nieuwjaarsactie (30-12); gratis maand met maandcode + verder na de gratis maand (29-12); cadeau-abonnement erbij (Sander 11-12); Compleet of één vak (9-12)
export const MAX_STAAT_BYTES = 1_500_000;
export const MAX_EVENTS = 300;
export const MAX_EVENT_BYTES = 8_000;

const DAG = 864e5;
export function plusDagen(d, n) { return new Date(+d + n * DAG); }
// kalendermaanden optellen; 31 januari + 1 maand = 28/29 februari
export function plusMaanden(d, n) {
  const x = new Date(d), dag = x.getUTCDate();
  x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n);
  const laatste = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(dag, laatste));
  return x;
}
// datum in Nederlandse tijd als JJJJ-MM-DD (Mollie wil startDate zo)
export function datumNL(d) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
}

// Heeft dit abonnement nu toegang? Zelfde regel als public.heeft_toegang() in de database.
// Met `app`: valt die app ook binnen het pakket?
export function toegang(ab, nu = new Date(), app) {
  if (!ab || !ab.betaald_tot) return { ok: false, status: ab ? ab.status : 'geen', tot: null };
  const pakket = PAKKETTEN[ab.pakket || 'combi'];
  const apps = pakket ? pakket.apps.concat(schoonExtra(ab.extra, ab.pakket || 'combi').map(x => EXTRA[x].app)) : [];
  if (app && !apps.includes(app)) return { ok: false, status: 'niet_in_pakket', tot: null };
  const tot = new Date(ab.betaald_tot);
  const grens = ab.status === 'opgezegd' ? tot : plusDagen(tot, COULANCE_DAGEN);
  const ok = ['proef', 'actief', 'achterstand', 'opgezegd'].includes(ab.status) && nu < grens;
  return { ok, status: ab.status, tot: +grens };
}

// ---------- codes en tokens ----------
const ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // geen 0/O, 1/I/L: makkelijk overtypen
export function nieuweKoppelcode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(16)); let s = '';
  for (let i = 0; s.length < 8; i++) { if (i >= b.length) return nieuweKoppelcode(rnd); const v = b[i]; if (v < 248) s += ALFABET[v % 31]; }   // 248 = 8*31: geen scheve verdeling
  return s.slice(0, 4) + '-' + s.slice(4);
}
export function normaliseerKoppelcode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export function nieuwToken(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(32)); let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return 'gz_' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function sha256(t) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t)));
  return Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, '0')).join('');
}
export async function hmac(sleutel, t) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sleutel), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const h = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(String(t).trim().toLowerCase()));
  return Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, '0')).join('');
}
export function gelijk(a, b) {                      // vergelijken in constante tijd
  a = String(a); b = String(b); if (a.length !== b.length) return false;
  let v = 0; for (let i = 0; i < a.length; i++) v |= a.charCodeAt(i) ^ b.charCodeAt(i); return v === 0;
}

// ---------- samenvoegen van de leerstaat (zelfde regels als de apps en server/Code.gs) ----------
const MAX_VELDEN = new Set(['tijd', 'aantal', 'goed', 'max']);
// Sterren en punten (Topo, Typen, Verkeer) gaan alleen omhoog. Een apparaat dat net gekoppeld is of lang niet aan stond,
// mag ze bij samenvoegen niet terugzetten, ook al is zijn staat nieuwer.
const BOVEN_MAX = new Set(['.sterren', '.pt']);
export function merge(a, b, pad = '') {
  if (a === undefined || a === null) return b; if (b === undefined || b === null) return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    const ab = a.concat(b);
    if (ab.length && ab.every(x => x && typeof x === 'object' && x.eid)) { const s = new Set(), u = []; ab.forEach(x => { if (!s.has(x.eid)) { s.add(x.eid); u.push(x); } }); return u.sort((x, y) => (x.tijd || 0) - (y.tijd || 0)); }
    if (ab.length && ab.every(x => typeof x === 'string')) { const u = a.slice(); b.forEach(x => { if (!u.includes(x)) u.push(x); }); return u; }
    // Topo: overhoringen van school zet de ouder ook in het portaal klaar. Samenvoegen per id; de versie met de laatste
    // wijzigtijd u wint (zonder u: die uit de nieuwste staat). Verwijderen gaat met weg: true, zodat niets terugkomt.
    if (pad === '.overhoringen' && ab.every(x => x && typeof x === 'object' && typeof x.id === 'string')) {
      const pos = new Map(), u = [];
      for (const x of ab) { if (!pos.has(x.id)) { pos.set(x.id, u.length); u.push(x); } else { const i = pos.get(x.id); if ((x.u || 0) >= (u[i].u || 0)) u[i] = x; } }
      return u;
    }
    return b;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    if ('u' in a || 'u' in b) return (a.u || 0) > (b.u || 0) ? a : b;
    const o = {}; for (const k of Object.keys(a).concat(Object.keys(b))) if (!(k in o)) o[k] = merge(a[k], b[k], pad + '.' + k); return o;
  }
  if (typeof a === 'number' && typeof b === 'number') { const v = pad.split('.').pop(); if (MAX_VELDEN.has(v) || BOVEN_MAX.has(pad) || pad.startsWith('.week.') || pad.startsWith('.dag.') || pad.startsWith('.tijd.') || pad.startsWith('.tpa.')) return Math.max(a, b); }   // .tijd.<datum>: oefenseconden per dag (Topo, Typen, Begrijpend Lezen)
  return b;
}
export function mergeStaat(p, q) { const [o, n] = (p.upd || 0) <= (q.upd || 0) ? [p, q] : [q, p]; const m = merge(o, n); m.upd = Math.max(o.upd || 0, n.upd || 0); snoeiTpa(m); return m; }
// Tijd per apparaat (S.tpa) niet langer bewaren dan 62 dagen (afspraak privacy 23-12-2026); lege apparaten eruit, hooguit 8.
// Apparaatnummer per account (privacy 19, keuring 16 r3/r4, 26-12): 'p' + 8 tekens = nummer per account, 'x' = zonder localStorage.
// Een oud gedeeld nummer van vóór 26-12 zet de server om naar 'o' + de eerste 8 hextekens van een HMAC met het servergeheim
// (EMAIL_HASH_SLEUTEL) over nummer en account-id. Zo staat hetzelfde nummer nooit meer thuis én op school, is het zonder het
// geheim niet terug te rekenen, en gaat er geen oefentijd verloren (per dag het maximum, dus niets dubbel). Dit gebeurt bij
// elke sync vóór het samenvoegen (en dus vóór de grens van 8 apparaten), en één keer voor alle rijen met
// platform/tpa-omzetten.mjs bij het live zetten (ouderomgeving-live.yml). De app haalt de oude nummers weg na een sync met een omgezet nummer.
// Let op: wie EMAIL_HASH_SLEUTEL wisselt, krijgt voor nog niet omgezette nummers andere 'o'-nummers; al omgezette blijven staan.
export const TPA_NR = /^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$/;
export async function hernoemTpa(m, id, sleutel) {
  if (!m || !m.tpa || typeof m.tpa !== 'object' || !id || !sleutel) return m;
  for (const k of Object.keys(m.tpa)) {
    if (TPA_NR.test(k)) continue;
    const v = m.tpa[k]; delete m.tpa[k]; if (!v || typeof v !== 'object') continue;
    const o = 'o' + (await hmac(sleutel, 'tpa:' + k + '|' + id)).slice(0, 8), t = m.tpa[o] = m.tpa[o] && typeof m.tpa[o] === 'object' ? m.tpa[o] : {};
    for (const [d, x] of Object.entries(v)) if (typeof x === 'number' && isFinite(x)) t[d] = Math.max(+t[d] || 0, x);
    if (!Object.keys(t).length) delete m.tpa[o];
  }
  return m;
}
// SQL voor platform/tpa-omzetten.mjs: zet in rijen { tabel, id, app, tpa } de oude nummers om. Alleen bijwerken als tpa intussen
// niet veranderd is (anders doet de volgende sync het); waarden als JSON-literal met verdubbelde quotes.
export async function tpaOmzetSql(rijen, sleutel) {
  const lit = x => "'" + JSON.stringify(x).replace(/'/g, "''") + "'::jsonb", uit = [];
  for (const r of rijen) {
    const kol = r.tabel === 'leerling_voortgang' ? 'leerling_id' : 'kind_id';
    if (!['voortgang', 'leerling_voortgang'].includes(r.tabel) || !/^[0-9a-f-]{36}$/.test(String(r.id)) || !/^[a-z]+$/.test(String(r.app))) continue;
    const nieuw = await hernoemTpa({ tpa: JSON.parse(JSON.stringify(r.tpa)) }, r.id, sleutel);
    if (JSON.stringify(nieuw.tpa) === JSON.stringify(r.tpa)) continue;
    uit.push(`update public.${r.tabel} set staat = jsonb_set(staat, '{tpa}', ${lit(nieuw.tpa)}) where ${kol} = '${r.id}' and app = '${r.app}' and staat -> 'tpa' = ${lit(r.tpa)}`);
  }
  return uit;
}
export const TPA_OUD_SQL = tabel => `select ${tabel === 'leerling_voortgang' ? 'leerling_id' : 'kind_id'}::text as id, app, staat -> 'tpa' as tpa from public.${tabel}
  where jsonb_typeof(staat -> 'tpa') = 'object' and exists (select 1 from jsonb_each(staat -> 'tpa') a where a.key !~ '^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$')`;
export function snoeiTpa(m, nu = Date.now()) {
  if (!m || !m.tpa || typeof m.tpa !== 'object') return m;
  const grens = new Date(nu - 62 * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  for (const [a, t] of Object.entries(m.tpa)) {
    if (!t || typeof t !== 'object') { delete m.tpa[a]; continue; }
    for (const d of Object.keys(t)) if (d < grens) delete t[d];
    if (!Object.keys(t).length) delete m.tpa[a];
  }
  const as = Object.keys(m.tpa).sort((x, y) => Object.keys(m.tpa[y]).sort().at(-1).localeCompare(Object.keys(m.tpa[x]).sort().at(-1)));
  as.slice(8).forEach(a => delete m.tpa[a]);
  return m;
}

// velden die nooit in de database horen
// Leerlingdossier: per vak een kleine samenvatting die de app zelf uitrekent (zie opnvak.js in elk vak).
// n = niveau 1-12, p = procent op weg in dat niveau, d = procent per onderdeel (hooguit 8), h = klaar om te herhalen,
// od = aantal oefendagen. Alleen getallen; al het andere valt weg. Klopt het niveau niet, dan bewaren we niets.
export function schoonVak(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const heel = (x, min, max) => { const g = Math.round(Number(x)); return Number.isFinite(g) ? Math.min(max, Math.max(min, g)) : null; };
  const n = heel(v.n, 0, 99); if (!n || n < 1 || n > 12) return null;
  const o = { n, p: heel(v.p, 0, 100) ?? 0 };
  if (Array.isArray(v.d)) o.d = v.d.slice(0, 8).map(x => heel(x, 0, 100) ?? 0);
  const h = heel(v.h, 0, 9999); if (h !== null) o.h = h;
  const od = heel(v.od, 0, 99999); if (od !== null) o.od = od;
  // x: vak-eigen kolommen (bijv. Engels: lt, kt, gs, gsg), alleen platte gehele getallen 0-999, hooguit 12 sleutels
  if (v.x && typeof v.x === 'object' && !Array.isArray(v.x)) {
    const x = {};
    for (const [k, w] of Object.entries(v.x).slice(0, 12)) { if (!/^[a-z]{1,4}$/.test(k)) continue; const g = heel(w, 0, 999); if (g !== null) x[k] = g; }
    if (Object.keys(x).length) o.x = x;
  }
  return o;
}
// Namen horen nooit op de server (anoniem door ontwerp), ook niet genest (23-12-2026). De app zet de naam zelf terug
// uit wat het apparaat al weet. Overal weg: bijnaam/voornaam/achternaam/eigenNaam. 'naam'/'name' bovenaan en overal
// onder diplomas/diploma (Typen staat.diplomas.A.naam); elders is 'naam' de naam van iets anders, zoals een woordenlijst.
// Sleutels eerst gelijkgetrokken (NFKC, onzichtbare tekens en spaties weg, kleine letters), zodat varianten niet doorglippen.
// Dieper dan STAAT_DIEPTE wordt weggegooid: de vangrail heeft geen gat onderin.
export const NAAM_SLEUTEL = /^(eigennaam|bijnaam|voornaam|achternaam|roepnaam|kindnaam|leerlingnaam|nickname|firstname|lastname|fullname|displayname|username|childname|studentname)$/;
export const STAAT_DIEPTE = 12;
const ONZICHTBAAR = /[\s\u00ad\u180e\u200b-\u200f\u2028-\u202f\u205f-\u206f\ufeff_.-]/g;
export const sleutelVorm = k => String(k).normalize('NFKC').replace(ONZICHTBAAR, '').toLowerCase();
const DIPLOMA = new Set(['diplomas', 'diploma', 'user', 'kind', 'leerling', 'child', 'student']);   // hieronder is 'naam' altijd een persoonsnaam
export function zonderNamen(v, diepte = 0, metNaam = true) {
  if (!v || typeof v !== 'object') return v;
  if (diepte > STAAT_DIEPTE) return undefined;
  if (Array.isArray(v)) { const r = []; for (const x of v) { const y = zonderNamen(x, diepte + 1, metNaam && diepte > 0); if (y !== undefined) r.push(y); } return r; }
  const o = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const kv = sleutelVorm(k);
    if (NAAM_SLEUTEL.test(kv) || (metNaam && (kv === 'naam' || kv === 'name'))) continue;
    // onder diploma(s)/user/kind/leerling: overal 'naam' weg, op elke diepte
    const y = zonderNamen(x, diepte + 1, DIPLOMA.has(kv) || (metNaam && diepte > 0));
    if (y !== undefined) o[k] = y;
  }
  return o;
}
// Instaptoets opnieuw (Sander 28-12, zelfde regel als instapMag() in de apps): met een account één keer per maand;
// ging het niveau de vorige keer omhoog, dan meteen weer; een toestemming van de ouder geldt als die na de laatste toets kwam.
export const INSTAP_WACHT = 30 * 864e5;
// De vakken bewaren de laatste instaptoets verschillend: S.plaatsing.tijd (motorvakken, Economie, Digitaal), S.instap.t
// (Verkeer, Typen, Begrijpend Lezen; soms een ISO-datum) en S.start[kaart].tijd (Topo). Neem de nieuwste.
const msVan = x => typeof x === 'number' ? x : (typeof x === 'string' ? (Date.parse(x) || 0) : 0);
export function laatsteInstap(s) {
  if (!s || typeof s !== 'object') return null;
  const kand = [];
  if (s.plaatsing && typeof s.plaatsing === 'object') kand.push({ t: msVan(s.plaatsing.tijd), omhoog: !!s.plaatsing.omhoog });
  if (s.instap && typeof s.instap === 'object') kand.push({ t: msVan(s.instap.t) || msVan(s.instap.d), omhoog: !!s.instap.omhoog });   // BL: oude uitslagen alleen instap.d (datum)
  if (s.start && typeof s.start === 'object') for (const g of Object.values(s.start)) if (g && typeof g === 'object') kand.push({ t: msVan(g.tijd) || msVan(g.datum), omhoog: !!g.omhoog });   // oude Topo-plaatsing: alleen een datum (keuring 16)
  const goed = kand.filter(k => k.t > 0).sort((a, b) => b.t - a.t);
  return goed[0] || null;
}
export const instapToegestaan = s => { const l = laatsteInstap(s); return !!(l && msVan(s.instapVrij) > l.t); };
// tot wanneer het kind moet wachten (ms), of 0 als het nu mag of nog geen instaptoets maakte
export function instapWacht(s, nu) {
  const l = laatsteInstap(s); if (!l || l.omhoog || instapToegestaan(s)) return 0;
  const t = l.t + INSTAP_WACHT; return t > nu ? t : 0;
}
export function schoonStaat(s) {
  const o = zonderNamen(Object.assign({}, s), 0, true);
  // 'toezicht' (examen onder toezicht, Typen) schrijft alleen de server; een app kan het niet zelf meesturen
  // 'instapVrij' (ouder staat de instaptoets eerder toe, 28-12) schrijft ook alleen de server (privacy 19)
  for (const k of ['code', 'srv', 'klasinst', 'gezin', 'toegang', 'pilot', 'school', 'eigenNaam', 'toezicht', 'instapVrij']) delete o[k];
  return gegevenOveral(o, 0);
}
// Getypte tekst ('gegeven', 24-12, keuring 16 GV2/GV3/GV4 ronde 5): letterlijk dezelfde regels als in de app (adaptief.js).
// Een kind kan in een open vraag iets persoonlijks typen. Naar de server (fout-event, melding, toets en de foutenbank in de
// staat) gaat daarom alleen een waarde die op één strikte witte lijst staat:
//   een getal of som met hooguit 6 cijfers, eventueel met een gewone eenheid (geen datum); "zin N" of "stap N" (saboteur)
//   met daarachter zo'n waarde; één letter A-F (keuze); een rijtje korte tekens (koppel, volgorde: "A-2, B-1", "1 → 3 → 2";
//   hooguit 8 cijfers en geen voorloopnul); ja, nee, waar, niet waar, goed, fout; het eigen oordeel bij v3
//   ("Eigen aanpak: goed|bijna|nog niet");
//   precies één woord (hooguit 20 letters, alleen letters, hooguit één koppelteken, geen hoofdletter midden in het woord),
//   en dan alleen als het op het goede antwoord ('juist') lijkt: op het hele goede antwoord of een woord daaruit van minstens
//   3 letters, met een lengteverschil van hoogstens 1 (2 bij 8 letters of meer) en Levenshtein 0 (3 letters), ≤ 1 (4), ≤ 2 (5-7)
//   of ≤ 3 (8+). Zonder 'juist' gaat een woord nooit door (een losse naam valt zo weg); een woord van de stoplijst nooit.
// Al het andere wordt "[eigen antwoord, N tekens]". Een zin gaat er nooit door. De server (regels.js) en de database
// (prive.gegeven_veilig) doen precies hetzelfde. Op het scherm ziet het kind zijn eigen antwoord gewoon (dat blijft op het apparaat).
// Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026; keuring 16 en privacy 19, ronde 3):
// een WITTE LIJST met alleen de woordenschat van DIT vak. Mee gaat alleen een antwoord van hooguit 2 woorden met alleen
// letters (na NFKC), waarvan elk woord in de lesstof van het vak staat, of een gewone vorm daarvan is (lampjes, katten,
// bomen, verdampt), of uit twee woorden van de lesstof bestaat (fietslampje). Woorden uit de vraag of de opties mogen
// ook. Een woord van de stoplijst (contact, social, school, familie, 'ik', 'mijn') of een telwoord mag alleen als het in
// de vraag of de opties staat. Een voornaam alleen als hij zelf in de lesstof staat (roos, merel), nooit via een
// vorm of samenstelling. Al het andere wordt null. De lijst per vak: meldwoorden.txt (gemaakt door
// tools/meldwoorden/maak.py in Rekenen). Opgeslagen in kleine letters. Letterlijk dezelfde regel in de app
// (src/kwaliteit.js) en op de server (_shared/regels.js). In beheer is een getypt antwoord pas te zien als het minstens
// 3 keer los gemeld is.
export const MELD_GEGEVEN_MAX=30;
export const MELD_TEL=/^(nul|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien|twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig|honderd|duizend|miljoen|zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)(de|ste|e|en|s)?$/;
export function meldLijstUitTekst(t){
  const w={blok:new Set(),naam:new Set(),nl:new Set(),en:new Set(),groep:new Set()};let deel=null;
  for(const r of String(t).split('\n')){ if(r==='#blok'||r==='#naam'||r==='#nl'||r==='#en'||r==='#groep'){deel=w[r.slice(1)];continue} if(deel&&r&&r[0]!=='#') deel.add(r) }
  return w;
}
// de vormen van een getypt woord terug naar het woord uit de lesstof: lampjes -> lamp, katten -> kat, bomen -> boom,
// verdampt -> verdampen. Alleen gewone uitgangen; een meervoud op -s alleen na -el, -er, -en, -em of -je (tafels).
export const MELD_AF=['etjes','etje','tjes','pjes','jes','tje','pje','je','en','e'], MELD_WW=['ten','den','te','de','t','d'], MELD_EN=['ies','es','ed','ing','s'];
export function meldStammen(k,engels){
  const uit=new Set([k]);
  const stam=b=>{ uit.add(b);
    if(b.length>=4&&b[b.length-1]===b[b.length-2]) uit.add(b.slice(0,-1));
    const l=/[^aeiou][aeiou][^aeiou]$/.test(b)?b.slice(0,-2)+b[b.length-2]+b.slice(-2):null;
    for(const x of l?[b,l]:[b]){ uit.add(x); if(x.endsWith('v')) uit.add(x.slice(0,-1)+'f'); if(x.endsWith('z')) uit.add(x.slice(0,-1)+'s') } };
  for(const s of MELD_AF) if(k.endsWith(s)&&k.length-s.length>=3) stam(k.slice(0,-s.length));
  if(/(el|er|en|em|je)s$/.test(k)) uit.add(k.slice(0,-1));
  for(const s of MELD_WW) if(k.endsWith(s)&&k.length-s.length>=3){ const b=k.slice(0,-s.length); uit.add(b+'en'); if(b.endsWith('v')) uit.add(b.slice(0,-1)+'ven'); if(b.endsWith('z')) uit.add(b.slice(0,-1)+'zen') }
  if(k.length>=6&&k.startsWith('ge')) for(const s of ['t','d']) if(k.endsWith(s)) uit.add(k.slice(2,-1)+'en');
  if(engels) for(const s of MELD_EN) if(k.endsWith(s)&&k.length-s.length>=3){ const b=k.slice(0,-s.length); uit.add(b); if(s==='ies'||s==='ied') uit.add(b+'y'); if(s==='ed'||s==='ing') uit.add(b+'e') }
  return uit;
}
export function meldGegeven(g,vraag,opties,w,engels){
  if(typeof g!=='string'||!w||!w.nl||!w.nl.size) return null;
  const n=g.normalize('NFKC');
  if(/[\p{C}\p{N}<>&@:\/]/u.test(n)) return null;
  const s=n.toLowerCase().replace(/\s+/g,' ').trim();
  if(s.length<2||s.length>MELD_GEGEVEN_MAX||!/^[a-zà-öø-ÿ' -]+$/.test(s)) return null;
  // ronde 5 (keuring 16, 25-12): één woord, eventueel met een lidwoord ervoor. Meer woorden alleen als die hele woordgroep
  // letterlijk zo een antwoord van dit vak is (tweede kamer, rode loper): een lijst van woordgroepen, niet per woord.
  // Zo kan een voornaam + achternaam of een naam + woonplaats er nooit door. Geen samenstellingen buiten de lijst.
  const kern=s.replace(/^(?:de|het|een|'t|the|an|a) /,'');
  if(kern.indexOf(' ')>-1||kern.indexOf('-')>-1) return w.groep&&w.groep.has(kern)?s:null;
  const k=kern.replace(/^'+|'+$/g,'');
  if(k.length<2) return null;
  for(const y of meldStammen(k,engels)) if(w.blok.has(y)) return null;   // ook mailtje, appjes: de stoplijst geldt voor elke vorm
  const bekend=new Set(String((vraag==null?'':vraag)+' '+(opties==null?'':opties)).normalize('NFKC').toLowerCase().split(/[^a-zà-öø-ÿ'-]+/));
  if(k.length>2&&bekend.has(k)) return s;   // staat in de vraag of de opties van deze melding
  if(MELD_TEL.test(k)||/^(een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf)(jarig|jarige|jaar)/.test(k)) return null;
  if(w.nl.has(k)) return s;   // precies een antwoordwoord van dit vak (ook roos de bloem)
  if(w.naam&&w.naam.has(k)) return null;
  // een gewone vorm van een antwoordwoord (lampjes -> lamp), maar nooit van een voornaam of plaats (roosje, merels: keuring R4-09)
  const st=[...meldStammen(k,engels)];
  if(w.naam&&st.some(y=>w.naam.has(y))) return null;
  for(const y of st) if(y.length>=2&&w.nl.has(y)) return s;
  return null;
}
// De woordenlijst van dit vak (meldwoorden.txt, rond 100 kB) laden we pas bij een melding met een getypt antwoord.
// Lukt dat niet (offline, oude browser), dan gaat het getypte antwoord niet mee. Relatief pad: werkt ook als het vak
// later onder op-niveau.nl/<vak>/ staat (privacy 19, R2-11).
export const GEGEVEN_MAX = 40;
export const GEGEVEN_EENHEDEN = ['millimeter', 'centimeter', 'kilometer', 'milliliter', 'kilogram', 'seconden', 'procent', 'minuten', 'seconde', 'graden', 'meter', 'liter', 'gram', 'kilo', 'euro', 'cent', 'minuut', 'dagen', 'weken', 'jaar', 'keer', 'stuks', 'g/cm³', 'km/u', 'km/h', 'm/s', 'mm²', 'cm²', 'dm²', 'km²', 'mm³', 'cm³', 'dm³', 'kWh', 'ton', 'sec', 'min', 'uur', 'dag', '°C', 'm²', 'm³', 'mm', 'cm', 'dm', 'km', 'ha', 'ml', 'cl', 'dl', 'mg', 'kg', 'kW', 'kN', 'Pa', 'Hz', 'dB', 'm', 'l', 'g', 's', 'u', 'h', 'N', 'W', 'V', 'J', '€', '%'];
const GEGEVEN_DEEL = "[A-Za-zÀ-ÖØ-öø-ÿĀ-ž][a-zß-öø-ÿĀ-ž]*";
const GEGEVEN_WOORD = new RegExp('^' + GEGEVEN_DEEL + '(-' + GEGEVEN_DEEL + ')?$');
const GEGEVEN_TOKEN = '([A-Ha-h]|[1-9]\\d?|0)';
const GEGEVEN_RIJTJE = new RegExp('^' + GEGEVEN_TOKEN + '(\\s*[,;→>–-]\\s*' + GEGEVEN_TOKEN + ')+$');
const GEGEVEN_HOOG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞ', GEGEVEN_KLEIN = 'abcdefghijklmnopqrstuvwxyzàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþ';
const GEGEVEN_STOP = ['gepest', 'geslagen', 'mishandeld', 'misbruikt', 'geschopt', 'bedreigd'];
export function gegevenLengte(t) { return [...String(t)].length; }
export function gegevenPlek(t) { return '[eigen antwoord, ' + gegevenLengte(t) + ' tekens]'; }
export function gegevenKlein(t) { return [...String(t)].map(c => { const i = GEGEVEN_HOOG.indexOf(c); return i < 0 ? c : GEGEVEN_KLEIN[i]; }).join(''); }
// 'juist' als tekst: een rijtje wordt met spaties aan elkaar gezet, een object telt niet.
export function gegevenJuist(j) { return j == null ? '' : Array.isArray(j) ? j.map(x => x == null || typeof x === 'object' ? '' : String(x)).join(' ') : typeof j === 'object' ? '' : String(j); }
export function gegevenAfstand(a, b) {
  a = [...a]; b = [...b]; let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const w = [i]; for (let j = 1; j <= b.length; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; }
  return v[b.length];
}
// Lijkt één woord op het goede antwoord (of op een woord daaruit)?
export function gegevenLijkt(w, juist) {
  const j = gegevenKlein(gegevenJuist(juist).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); if (!j) return false;
  const x = gegevenKlein(w), n = gegevenLengte(w), tol = n <= 3 ? 0 : n <= 4 ? 1 : n <= 7 ? 2 : 3, lv = n >= 8 ? 2 : 1;
  if (GEGEVEN_STOP.includes(x)) return false;
  return [j].concat(j.split(/[^a-zß-öø-ÿĀ-ž-]+/)).some(c => gegevenLengte(c) >= 3 && Math.abs(gegevenLengte(c) - n) <= lv && gegevenAfstand(x, c) <= tol);
}
// De bewaarde vorm van een waarde op de witte lijst, of null als de waarde er niet op staat.
export function gegevenOpLijst(t, juist) {
  if (/\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{2,4}/.test(t)) return null;   // een datum (1-1-2015, 3.3.15) nooit
  if (/^[A-Fa-f]$/.test(t)) return t.toUpperCase();
  if (/^(ja|nee|waar|niet waar|goed|fout)$/i.test(t)) return t.toLowerCase();
  const v3 = /^Eigen aanpak: (goed|bijna|nog niet)( · .*)?$/.exec(t); if (v3) return 'Eigen aanpak: ' + v3[1];
  let k = t, e = '';
  for (const u of GEGEVEN_EENHEDEN) {
    if (k.endsWith(' ' + u)) { e = ' ' + u; k = k.slice(0, -e.length); break; }
    if (k.length > u.length && k.endsWith(u) && /\d$/.test(k.slice(0, -u.length))) { e = u; k = k.slice(0, -u.length); break; }
  }
  k = k.trim(); const cijfers = (k.match(/\d/g) || []).length;
  if (k && /^[-+]?[\d\s.,:/%€()=x×·-]+$/.test(k) && cijfers >= 1 && cijfers <= 6) return (k + e).slice(0, GEGEVEN_MAX);
  if (GEGEVEN_RIJTJE.test(t) && (t.match(/\d/g) || []).length <= 8) return t.slice(0, GEGEVEN_MAX);   // geen telefoonnummer als rijtje
  if (gegevenLengte(t) <= 20 && GEGEVEN_WOORD.test(t) && gegevenLijkt(t, juist)) return t;
  return null;
}
export function gegevenSchoon(v, juist) {
  if (v == null || typeof v === 'number' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.every(x => typeof x === 'number' || (typeof x === 'string' && /^([A-Ha-h]|[1-9]\d?|0)$/.test(x))) ? v : gegevenPlek(v.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(', '));
  if (typeof v === 'object') return '[eigen antwoord]';
  const g = String(v).replace(/\s+/g, ' ').trim(); if (!g) return '';
  if (/^((zin|stap) \d{1,2}: )?(\[eigen antwoord(, \d+ tekens)?\]|\[weggelaten\])$/.test(g) || g === '(niet gemaakt)') return g;   // al schoon
  const z = /^(zin|stap) (\d{1,2}):? ?(.*)$/.exec(g);
  if (z) { const r = z[3].trim(), kop = z[1] + ' ' + z[2]; if (!r) return kop; const w = gegevenOpLijst(r, juist); return kop + ': ' + (w === null ? gegevenPlek(r) : w); }
  const w = gegevenOpLijst(g, juist); return w === null ? gegevenPlek(g) : w;
}
// Oude naam, voor bestaande aanroepen.
export const gegevenVeiligServer = (v, juist) => gegevenSchoon(v, juist);
function gegevenOveral(o, diep) {
  if (!o || typeof o !== 'object') return o;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) if (o[i] && typeof o[i] === 'object') { if (diep > 12) o[i] = null; else gegevenOveral(o[i], diep + 1); } return o; }
  for (const k of Object.keys(o)) {
    if (k === 'gegeven') o[k] = gegevenSchoon(o[k], o.juist);
    else if (o[k] && typeof o[k] === 'object') { if (diep > 12) delete o[k]; else gegevenOveral(o[k], diep + 1); }
  }
  return o;
}
// Een event krijgt dezelfde vangrail (geen naam-sleutels, ook niet genest) en 'gegeven' wordt kort en zonder contactgegevens.
export const schoonEvent = e => gegevenOveral(zonderNamen(e, 0, true), 0);
// Slimme Start meten (Sander 28-12, privacy 19): van een 'slim'-event blijven alleen eid, t, vak, deel en min (heel getal 0-15) over.
// Geen tijdstip, volgorde of apparaat. Klopt een veld niet, dan wordt het event niet bewaard (null).
export function slimEvent(e) {
  if (!e || e.t !== 'slim') return null;
  const vak = APPS.concat(['economie']).includes(e.vak) ? e.vak : null, deel = e.deel === 'herhaal' || e.deel === 'nieuw' ? e.deel : null;
  const min = Number.isInteger(e.min) && e.min >= 0 && e.min <= 15 ? e.min : null;
  return vak && deel && min !== null ? { eid: e.eid, t: 'slim', vak, deel, min } : null;
}

// ---------- ouderaccount zonder e-mailadres: inloggen met een accountcode ----------
// De accountcode (16 tekens) is het enige wat de ouder nodig heeft. Supabase Auth krijgt een kunstmatig
// inlogadres dat uit de code is afgeleid (een hash, geen echt e-mailadres; er gaat nooit mail naartoe) en de code als wachtwoord.
// Dezelfde berekening staat in de website (site/js/gedeeld.js, accountInlog).
export const ACCOUNT_DOMEIN = 'ouder.op-niveau.nl';
export function nieuweAccountcode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(32)); let s = '';
  for (let i = 0; s.length < 16; i++) { if (i >= b.length) return nieuweAccountcode(rnd); const v = b[i]; if (v < 248) s += ALFABET[v % 31]; }
  return s.match(/.{4}/g).join('-');
}
export function normaliseerAccountcode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export const isAccountcode = c => /^[A-HJKMNP-Z2-9]{16}$/.test(normaliseerAccountcode(c));
export async function accountInlog(code) {
  const n = normaliseerAccountcode(code);
  return { email: 'o' + (await sha256('opniveau-ouder:' + n)).slice(0, 40) + '@' + ACCOUNT_DOMEIN, password: n };
}
export const isAccountAdres = email => String(email || '').toLowerCase().endsWith('@' + ACCOUNT_DOMEIN);
