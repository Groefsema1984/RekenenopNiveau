// Prijzen voor op de website. © 2026 Op Niveau
// LET OP: de server rekent zelf (platform/supabase/functions/_shared/regels.js). Deze kopie is alleen om te tonen;
// platformtest.mjs controleert dat beide gelijk zijn.
'use strict';
const TARIEVEN = {
  proefDagen: 7,
  pakketten: {
    rekenen: { maand: '3.95', jaar: '29.00' },
    taal:    { maand: '3.95', jaar: '29.00' },
    combi:   { maand: '5.95', jaar: '39.00' },
    woordjes:{ maand: '1.50', jaar: '12.00' },
    engels:  { maand: '3.95', jaar: '29.00' },
    geschiedenis: { maand: '3.95', jaar: '29.00' },
    topo: { maand: '3.95', jaar: '29.00' },
    verkeer: { maand: '3.95', jaar: '29.00' },   // nog niet op de site (OPNIVEAU.toon)
    typen: { maand: '3.95', jaar: '29.00' },   // nog niet op de site (OPNIVEAU.toon)
    natuur: { maand: '3.95', jaar: '29.00' },   // nog niet op de site (OPNIVEAU.toon)
    burgerschap: { maand: '3.95', jaar: '29.00' },   // nog niet op de site (OPNIVEAU.toon)
    lezen: { maand: '3.95', jaar: '29.00' },   // Begrijpend Lezen; nog niet op de site (OPNIVEAU.toon)
    digitaal: { maand: '3.95', jaar: '29.00' },   // nog niet op de site (OPNIVEAU.toon)
    compleet: { maand: '7.95', jaar: '49.00' },   // alle vakken, ook die nog komen (Sander 9-12)
  },
  extra: { woordjes: { maand: '1.50', jaar: '12.00' }, engels: { maand: '3.95', jaar: '29.00' }, geschiedenis: { maand: '3.95', jaar: '29.00' }, topo: { maand: '3.95', jaar: '29.00' }, verkeer: { maand: '3.95', jaar: '29.00' }, typen: { maand: '3.95', jaar: '29.00' }, natuur: { maand: '3.95', jaar: '29.00' }, burgerschap: { maand: '3.95', jaar: '29.00' }, lezen: { maand: '3.95', jaar: '29.00' }, digitaal: { maand: '3.95', jaar: '29.00' } },   // Woordjes, Engels, Geschiedenis, Topo of Verkeer erbij bij een ander pakket, per kind
  // staffel Rekenen, Taal, Topo, Engels en Begrijpend Lezen in elke combinatie: 1 t/m 5 apps (zie STAFFEL in regels.js)
  staffel: { apps: ['rekenen', 'taal', 'topo', 'engels', 'lezen'], maand: ['3.95', '5.95', '7.45', '8.95', '8.95'], jaar: ['29.00', '39.00', '44.00', '49.00', '49.00'] },
  korting: [0, 0.20, 0.30, 0.40],      // 1e kind volle prijs, 2e kind 20% korting, 3e 30%, 4e 40%
};
const PAKKETNAAM = { combi: 'Rekenen + Taal', rekenen: 'Alleen Rekenen', taal: 'Alleen Taal', woordjes: 'Alleen Woordjes', engels: 'Alleen Engels', geschiedenis: 'Alleen Geschiedenis', topo: 'Alleen Topo', verkeer: 'Alleen Verkeer', typen: 'Alleen Typen', natuur: 'Alleen Natuur & Techniek', burgerschap: 'Alleen Burgerschap', lezen: 'Alleen Begrijpend Lezen', digitaal: 'Alleen Digitaal', compleet: 'Compleet (alle vakken)' };
const EXTRAKORT = { woordjes: 'Woordjes', engels: 'Engels', geschiedenis: 'Geschiedenis', topo: 'Topo', verkeer: 'Verkeer', typen: 'Typen', natuur: 'Natuur & Techniek', burgerschap: 'Burgerschap', lezen: 'Begrijpend Lezen', digitaal: 'Digitaal' };
// prijs per kind en totaal in centen; `t` mag ook de prijzen van de server zijn ({pakketten, extra, korting})
// `extra`: lijst van extra modules (bijv. ['woordjes', 'engels']); niet bij het pakket van die app zelf
// zelfde rekenregel als basisCenten in regels.js: staffel-apps samen één staffelprijs, andere apps los erbij
function basisCentenSite(pakket, plan, ex, t = TARIEVEN) {
  const c = b => Math.round(parseFloat(b) * 100), st = t.staffel;
  if (pakket === 'compleet' || !st) return c(t.pakketten[pakket][plan]) + ex.reduce((s, x) => s + c(t.extra[x][plan]), 0);
  const eigen = pakket === 'combi' ? ['rekenen', 'taal'] : [pakket], apps = eigen.concat(ex);
  const n = apps.filter(a => st.apps.includes(a)).length;
  const los = (eigen.some(a => st.apps.includes(a)) ? 0 : c(t.pakketten[pakket][plan])) + ex.filter(x => !st.apps.includes(x)).reduce((s, x) => s + c(t.extra[x][plan]), 0);
  return (n ? c(st[plan][Math.min(n, st[plan].length) - 1]) : 0) + los;
}
// wat één extra bij dit pakket kost (het verschil met zonder), als tekst in euro's
function extraPrijsSite(x, pakket, plan, t = TARIEVEN, andere = []) {
  const zonder = andere.filter(a => a !== x && a !== pakket);
  return ((basisCentenSite(pakket, plan, zonder.concat(x), t) - basisCentenSite(pakket, plan, zonder, t)) / 100).toFixed(2);
}
function gezinsprijs(pakket, plan, kinderen, t = TARIEVEN, extra = []) {
  const n = Math.min(t.korting.length, Math.max(1, kinderen | 0));
  const ex = (extra || []).filter(x => t.extra && t.extra[x] && x !== pakket && !(pakket === 'combi' && (x === 'rekenen' || x === 'taal')));
  const basis = basisCentenSite(pakket, plan, ex, t);
  const perKind = []; for (let i = 0; i < n; i++) perKind.push(Math.round(basis * (1 - t.korting[i])));
  return { perKind, totaal: perKind.reduce((a, b) => a + b, 0) };
}
const euroC = c => '€' + (c / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');
