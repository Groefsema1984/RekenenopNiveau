// Taal en Rekenen op Niveau · vaste regels van het ouderabonnement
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
};
export const PRIJZEN = {
  rekenen: { maand: '2.50', jaar: '20.00' },
  taal:    { maand: '2.50', jaar: '20.00' },
  combi:   { maand: '4.00', jaar: '35.00' },
};
export const PLANNEN = {
  maand: { interval: '1 month',   maanden: 1,  naam: 'per maand' },
  jaar:  { interval: '12 months', maanden: 12, naam: 'per jaar' },
};
// Gezinskorting: het 1e kind betaalt de volle prijs, het 2e kind 40% korting, het 3e 50%, het 4e 60%.
export const GEZINSKORTING = [0, 0.40, 0.50, 0.60];
export const MAX_KINDEREN = GEZINSKORTING.length;
export const MAX_APPARATEN = 3;            // per kind per programma tegelijk gekoppeld (tegen delen met andere kinderen)
// prijs per kind in centen, met de korting voor het n-de kind (n vanaf 1)
export function prijsPerKind(pakket, plan, n) {
  return Math.round(Math.round(parseFloat(PRIJZEN[pakket][plan]) * 100) * (1 - GEZINSKORTING[n - 1]));
}
// alles wat de server over een pakket + termijn + aantal kinderen moet weten; null als de combinatie niet bestaat
export function tarief(pakket, plan, kinderen = 1) {
  const p = PAKKETTEN[pakket], t = PLANNEN[plan];
  if (!p || !t || !Object.prototype.hasOwnProperty.call(PAKKETTEN, pakket) || !Object.prototype.hasOwnProperty.call(PLANNEN, plan)) return null;
  const n = Math.min(MAX_KINDEREN, Math.max(1, Math.floor(Number(kinderen) || 1)));
  let centen = 0; for (let i = 1; i <= n; i++) centen += prijsPerKind(pakket, plan, i);
  return Object.assign({}, t, { bedrag: (centen / 100).toFixed(2), kinderen: n, pakket, pakketNaam: p.naam, apps: p.apps });
}
// alle bedragen die een termijn van dit pakket kan hebben (1 t/m 4 kinderen)
export function mogelijkeBedragen(pakket, plan) {
  return GEZINSKORTING.map((_, i) => tarief(pakket, plan, i + 1)).filter(Boolean).map(t => t.bedrag);
}
export const COULANCE_DAGEN = 7;          // zo lang blijft de app open na de vervaldatum: een incasso duurt een paar dagen, en na een mislukte incasso krijgt de ouder tijd
export const KOPPEL_MINUTEN = 15;         // zo lang is een koppelcode geldig
export const APPS = ['rekenen', 'taal'];
export const VOORWAARDEN_VERSIE = '2026-12-01c';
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
  if (app && (!pakket || !pakket.apps.includes(app))) return { ok: false, status: 'niet_in_pakket', tot: null };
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
export function merge(a, b, pad = '') {
  if (a === undefined || a === null) return b; if (b === undefined || b === null) return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    const ab = a.concat(b);
    if (ab.length && ab.every(x => x && typeof x === 'object' && x.eid)) { const s = new Set(), u = []; ab.forEach(x => { if (!s.has(x.eid)) { s.add(x.eid); u.push(x); } }); return u.sort((x, y) => (x.tijd || 0) - (y.tijd || 0)); }
    if (ab.length && ab.every(x => typeof x === 'string')) { const u = a.slice(); b.forEach(x => { if (!u.includes(x)) u.push(x); }); return u; }
    return b;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    if ('u' in a || 'u' in b) return (a.u || 0) > (b.u || 0) ? a : b;
    const o = {}; for (const k of Object.keys(a).concat(Object.keys(b))) if (!(k in o)) o[k] = merge(a[k], b[k], pad + '.' + k); return o;
  }
  if (typeof a === 'number' && typeof b === 'number') { const v = pad.split('.').pop(); if (MAX_VELDEN.has(v) || pad.startsWith('.week.') || pad.startsWith('.dag.')) return Math.max(a, b); }
  return b;
}
export function mergeStaat(p, q) { const [o, n] = (p.upd || 0) <= (q.upd || 0) ? [p, q] : [q, p]; const m = merge(o, n); m.upd = Math.max(o.upd || 0, n.upd || 0); return m; }

// velden die nooit in de database horen
export function schoonStaat(s) {
  const o = Object.assign({}, s);
  for (const k of ['code', 'srv', 'klasinst', 'gezin', 'toegang', 'pilot']) delete o[k];
  return o;
}
