// Maandrapport twijfelvragen: zelfde SQL en regels als de server, op een echte (nagebootste) database
import { maakDb } from './testdb.mjs';
import { statsSql, meldSql, vraagSql, keuzeSql, sjabloonLijst, kansLijst, onthoudSql, effectSql, leereffectRegels, kwartaal, proefSql, proefKindSql, proefBereikSql, proefRegels, proefBesluit, tKrit, welch } from '../supabase/functions/_shared/kwaliteit.js';
import { maakRapport } from '../kwaliteit/maandrapport.mjs';
let goed = 0, fout = 0; const ok = (c, t) => { if (c) { goed++; console.log('✓ ' + t); } else { fout++; console.log('✗ ' + t); } };
const { q } = await maakDb();
const ouder = (await q("insert into auth.users(email) values ('t@x.nl') returning id"))[0].id;
await q('insert into public.ouders(id) values ($1) on conflict do nothing', [ouder]);
const k1 = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Mila', 'groep 5') returning id", [ouder]))[0].id;
const k2 = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Sem', 'groep 6') returning id", [ouder]))[0].id;
const ev = (k, eid, data) => q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [k, 'taal', eid, JSON.stringify(data)]);
for (let i = 0; i < 35; i++) await ev(k1, 'i' + i, { t: 'item', sj: 'S5.leestekens|mc', goed: i < 2, sec: 30, sterk: true });
await ev(k1, 'm1', { t: 'melding', vc: 'vq:abc', sj: 'S9.hoofdletters|mc', niv: 9, reden: 'antwoord', vraag: 'Welke zin is goed?', juist: 'In de middeleeuwen …', opties: 'a | b' });
await ev(k2, 'm2', { t: 'melding', vc: 'vq:abc', sj: 'S9.hoofdletters|mc', niv: 9, reden: 'taal', vraag: 'Welke zin is goed?', juist: 'In de middeleeuwen …', opties: 'a | b' });
// losse vragen (vc): één vraag die bijna iedereen fout heeft binnen een sjabloon dat verder goed gaat, één verwarrende
// afleider (sterke leerlingen kiezen dezelfde foute keuze), één heel makkelijke vraag
for (let i = 0; i < 40; i++) await ev(k1, 'a' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:slecht', vt: 'Wat is de hoofdzaak van alinea 3?', goed: i < 3, sec: 20, sterk: i % 2 === 0, ...(i >= 3 ? { kz: i % 3 ? 'De bever bouwt een dam' : 'Bevers eten hout' } : {}) });
for (let i = 0; i < 40; i++) await ev(k2, 'b' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:verwar', vt: 'Wat bedoelt de schrijver met "lastig"?', goed: i < 24, sec: 20, sterk: i % 2 === 0, ...(i >= 24 ? { kz: 'moeilijk' } : {}) });
for (let i = 0; i < 40; i++) await ev(k2, 'c' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:makkelijk', vt: 'Welk woord is een dier?', goed: true, sec: 5, sterk: i % 2 === 0 });
await ev(k2, 'x1', { t: 'item', sj: 'L5.hoofdzaak|mc', vc: "vq:x'; drop", vt: 'kwaad', goed: false, kz: 'x' });
const vragen = await q(vraagSql("'taal'")), keuzes = await q(keuzeSql("'taal'"));
ok(vragen.length === 3 && vragen.every(v => /^vq:[a-z]+$/.test(v.vc)), 'per vraag geteld; ongeldige vraagcode genegeerd');
const lijst = sjabloonLijst(await q(statsSql("'taal'")), await q(meldSql("'taal'")), vragen);
ok(lijst.blok.includes('vq:slecht') && !lijst.blok.includes('vq:verwar') && !lijst.blok.includes('vq:makkelijk') && !lijst.blok.includes('L5.hoofdzaak|mc'), 'losse slechte vraag uit, de rest van het leerdoel blijft aan');
// 4.1: p-waarden per sjabloon voor de vraagkeuze, apart voor sterke en zwakke leerlingen, pas vanaf 20 verschillende kinderen per groep
for (let i = 0; i < 25; i++) await ev(k2, 'k' + i, { t: 'item', sj: 'K5.kans|open', goed: i < 20, sec: 20, sterk: false });
for (let i = 0; i < 10; i++) await ev(k1, 'ks' + i, { t: 'item', sj: 'K5.kans|open', goed: true, sec: 20, sterk: true });
const kans = sjabloonLijst(await q(statsSql("'taal'")), [], []).kans;
ok(!kans['K5.kans|open'], '25 pogingen van 1 kind: geen p-waarde (telt kinderen, geen pogingen)');
ok(JSON.stringify(kansLijst([{ sj: 'X|mc', sn: 5, sg: 5, zn: 3, zg: 1, skn: 5, zkn: 3 }])) === '{}', 'weinig kinderen: geen p-waarde');
const kl = kansLijst([{ sj: 'Y|open', sn: 0, sg: 0, zn: 90, zg: 80, zsk: 10, skn: 0, zkn: 25 }]);
ok(kl['Y|open'] && kl['Y|open'].z === 80 && kl['Y|open'].s === undefined, '25 kinderen: p-waarde zwak 80% (overslaan telt als niet goed), sterk geen');
ok(!JSON.stringify(kans).includes(k1) && !JSON.stringify(kans).includes('Mila'), 'p-waarden zonder kind-id of naam');
const data = { taal: { stats: await q(statsSql("'taal'")), meldingen: await q(meldSql("'taal'")), vragen, keuzes }, rekenen: { stats: [], meldingen: [] } };
const { tekst, totaal } = maakRapport(data, '2026-12');
ok(totaal === 5, 'vijf twijfelgevallen: gemelde vraag, slecht sjabloon, slechte losse vraag en twee verwarrende afleiders');
ok(tekst.includes('Losse vragen uitgezet') && tekst.includes('Wat is de hoofdzaak van alinea 3?'), 'losse vraag met vraagtekst in het rapport');
ok(tekst.includes('Verwarrende afleiders') && tekst.includes('| moeilijk | 16 | 100% |'), 'verwarrende afleider met gekozen keuze en aandeel');
ok(tekst.includes('Erg makkelijke vragen') && tekst.includes('Welk woord is een dier?'), 'heel makkelijke vraag gesignaleerd');
ok(tekst.includes('| **uit** | 2 | 2 |') && tekst.includes('taalfout 1×'), 'gemelde vraag met aantal kinderen en redenen');
ok(tekst.includes('S5.leestekens\\|mc') && tekst.includes('bijna iedereen fout'), 'sjabloon met slechte cijfers in het rapport');
ok(!tekst.includes('Mila') && !tekst.includes('Sem') && !tekst.includes(k1), 'geen namen of kind-id in het rapport');
ok(!tekst.includes('## Rekenen'), 'app zonder twijfelgevallen niet in het rapport');
ok(maakRapport({ taal: { stats: [], meldingen: [] } }, '2026-12').tekst.includes('geen twijfelvragen'), 'lege maand: korte melding');
// leereffect: per kwartaal, per kind middelen, pas vanaf 15 kinderen, niet in het openbare maandrapport
const kids = [];
for (let i = 0; i < 16; i++) {   // hooguit 4 kinderen per ouder: elk kind een eigen ouder
  const o = (await q("insert into auth.users(email) values ($1) returning id", ['ouder' + i + '@x.nl']))[0].id;
  await q('insert into public.ouders(id) values ($1) on conflict do nothing', [o]);
  kids.push((await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, $2, 'groep 6') returning id", [o, 'K' + i]))[0].id);
}
const per = kwartaal('2027-1'), inPer = '2027-02-10T10:00:00Z', buiten = '2026-12-20T10:00:00Z';
const le = (k, eid, data, tijd = inPer) => q('insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1, $2, $3, $4, $5)', [k, 'rekenen', eid, JSON.stringify(data), tijd]);
for (let i = 0; i < 16; i++) {
  await le(kids[i], 'o' + i, { t: 'item', bron: 'onderhoud', h: 0, dg: 2, goed: i < 12, sj: 'X|open' });
  await le(kids[i], 'e' + i, { t: 'metingeffect', niv: 4, dagen: 30, groepen: { '6': { n: 3, voor: 50, na: 75 }, '0': { n: 2, voor: 50, na: 60 }, '12': { n: 1, voor: 40, na: 50 } } });
}
for (let j = 0; j < 40; j++) await le(kids[0], 'veel' + j, { t: 'item', bron: 'onderhoud', h: 0, goed: true });   // één kind met veel events telt niet zwaarder
await le(kids[1], 'oud', { t: 'metingeffect', groepen: { '6': { n: 5, voor: 0, na: 100 } } }, '2027-01-05T10:00:00Z');   // oudere meting van hetzelfde kind telt niet
for (let i = 0; i < 16; i++) await le(kids[i], 'b' + i, { t: 'item', bron: 'onderhoud', h: 1, goed: true }, buiten);   // buiten de periode
const on = await q(onthoudSql("'rekenen'", per)), ef = await q(effectSql("'rekenen'", per));
const regels = leereffectRegels(on, ef).join(' ');
ok(regels.includes('na 2 dagen 75% goed (16 kinderen)'), 'onthouden per kind gemiddeld: 75% (kind met 40 extra events telt één keer)');
ok(!regels.includes('na 7 dagen'), 'events buiten het kwartaal tellen niet mee');
ok(regels.includes('6 keer of meer geoefend: start 50%, groei +25 procentpunt (16 kinderen)') && regels.includes('0 keer geoefend: start 50%, groei +10'), 'leereffect per dosisgroep, alleen de laatste meting per kind');
ok(!regels.includes('1-2 keer'), 'groep met minder dan 2 leerdoelen per kind telt niet');
ok(regels.includes('samenhang, geen bewijs'), 'rapporttekst: samenhang, geen bewijs van effect');
ok(leereffectRegels(on.map(r => ({ ...r, kinderen: 14 })), ef.map(r => ({ ...r, kinderen: 14 }))).length === 0, 'onder 15 kinderen: geen uitkomst');
ok(leereffectRegels([{ h: 0, kinderen: 20, p: 0.73 }]).join('').includes('75% goed'), 'afgerond op 5');
// werkvormen meten (r2, keuring 16 26-12): de echte SQL op de testdatabase
const morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10), pper = ['2026-01-01', morgen];
let pTijd = 1798000000000;   /* tijd van het event zoals de app hem meestuurt */
const pev = (k, eid, data) => q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [k, 'natuur', eid, JSON.stringify({ tijd: pTijd++, ...data })]);
let nOuder = 0;   /* hooguit 4 kinderen per ouder: elk proefkind een eigen ouder */
const nieuwKind = async (naam, demo) => { const o = (await q('insert into auth.users(email) values ($1) returning id', ['p' + (nOuder++) + '@x.nl']))[0].id;
  await q('insert into public.ouders(id) values ($1) on conflict do nothing', [o]);
  if (demo) await q("insert into prive.democodes(code_hash, ouder_id, verloopt) values ($1, $2, now() + interval '1 day')", ['h' + nOuder, o]);
  return (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, $2, 'groep 6') returning id", [o, naam]))[0].id; };
const pk = [];
for (let i = 0; i < 40; i++) pk.push(await nieuwKind('Kim' + i));
for (let i = 0; i < 40; i++) {
  const gL1 = i % 2 ? 'o' : 'n', gL2 = i % 2 ? 'n' : 'o', goedN = i % 4 !== 3;   /* met de nieuwe vorm meestal goed, zonder altijd fout */
  for (const [ld, g] of [['L1', gL1], ['L2', gL2]]) {
    await pev(pk[i], `p${i}${ld}a`, { t: 'item', bron: 'onderhoud', h: 0, ld, proef: { beeldvragen: g }, pi: 0, goed: g === 'n' ? goedN : false });
    await pev(pk[i], `p${i}${ld}b`, { t: 'item', bron: 'onderhoud', h: 0, ld, proef: { beeldvragen: g }, pi: 0, goed: g === 'n' ? false : true });   /* tweede poging telt niet */
    await pev(pk[i], `p${i}${ld}c`, { t: 'item', bron: 'onderhoud', h: 0, ld, proef: { beeldvragen: g }, pi: 1, goed: g !== 'n' });   /* proefvorm zelf telt niet */
    await pev(pk[i], `p${i}${ld}h1`, { t: 'item', bron: 'onderhoud', h: 1, ld, proef: { beeldvragen: g }, pi: 0, goed: g === 'n' ? goedN : false });   /* na 7 dagen: hier valt het besluit */
  }
}
// eerste poging was de proefvorm zelf (pi 1): dan telt dit kind bij dit leerdoel niet, ook niet met een latere poging zonder
await pev(pk[1], 'pi1a', { t: 'item', bron: 'onderhoud', h: 0, ld: 'L4', proef: { beeldvragen: 'n' }, pi: 1, goed: true });
await pev(pk[1], 'pi1b', { t: 'item', bron: 'onderhoud', h: 0, ld: 'L4', proef: { beeldvragen: 'n' }, pi: 0, goed: false });
await pev(pk[2], 'pi0a', { t: 'item', bron: 'onderhoud', h: 0, ld: 'L4', proef: { beeldvragen: 'o' }, pi: 0, goed: false });
// kind in beide groepen bij hetzelfde leerdoel: telt niet mee
const kDub = await nieuwKind('Mila2');
await pev(kDub, 'dub1', { t: 'item', bron: 'onderhoud', h: 0, ld: 'L1', proef: { beeldvragen: 'n' }, pi: 0, goed: true });
await pev(kDub, 'dub2', { t: 'item', bron: 'onderhoud', h: 0, ld: 'L1', proef: { beeldvragen: 'o' }, pi: 0, goed: true });
// kind van een democode: telt niet mee
const kDemo = await nieuwKind('Demo', true);
for (const ld of ['L1', 'L2']) await pev(kDemo, 'demo' + ld, { t: 'item', bron: 'onderhoud', h: 0, ld, proef: { beeldvragen: ld === 'L1' ? 'n' : 'o' }, pi: 0, goed: ld === 'L2' });
// een paar zonder herhalingsmoment (alleen oefenen) voor de bereik-controle
await pev(pk[0], 'oef1', { t: 'item', bron: 'oefen', ld: 'L3', proef: { beeldvragen: 'n' }, pi: 0, goed: true });
const pRij = await q(proefSql("'natuur'", pper)), pKind = await q(proefKindSql("'natuur'", pper)), pBer = await q(proefBereikSql("'natuur'", pper));
const L1n = pRij.find(r => r.ld === 'L1' && r.g === 'n' && +r.h === 0), L1o = pRij.find(r => r.ld === 'L1' && r.g === 'o' && +r.h === 0);
ok(L1n && +L1n.kinderen === 20 && L1o && +L1o.kinderen === 20, 'proef: elk kind één keer per leerdoel; kind in beide groepen en demokind tellen niet (' + JSON.stringify([L1n && L1n.kinderen, L1o && L1o.kinderen]) + ')');
const L2n = pRij.find(r => r.ld === 'L2' && r.g === 'n' && +r.h === 0);
ok(L1n.p === 1 && L1o.p === 0 && L2n && Math.abs(L2n.p - 0.5) < 1e-9, 'proef: alleen de eerste poging, en niet de vraag met de proefvorm zelf (' + [L1n.p, L1o.p, L2n && L2n.p] + ')');
const L4n = pRij.find(r => r.ld === 'L4' && r.g === 'n'), L4o = pRij.find(r => r.ld === 'L4' && r.g === 'o');
ok(!L4n && L4o && +L4o.kinderen === 1, 'proef: was de eerste poging de proefvorm zelf, dan telt een latere poging niet (' + JSON.stringify([L4n, L4o && L4o.kinderen]) + ')');
const kr = pKind.find(r => r.vorm === 'beeldvragen' && +r.h === 0);
ok(kr && +kr.kinderen === 40 && Math.abs(kr.d - 0.75) < 1e-9, 'proef: per kind het verschil met nieuwe vorm min zonder (' + JSON.stringify(kr) + ')');
const bn = pBer.find(r => r.g === 'n');
ok(bn && +bn.paren === 42 && +bn.met_h1 === 40, 'proef: bereik na 7 dagen telt ook paren zonder dat moment (' + JSON.stringify(bn) + ')');
ok(Math.abs(tKrit(10) - 2.228) < 0.002 && Math.abs(tKrit(30) - 2.042) < 0.002 && Math.abs(tKrit(Infinity) - 1.96) < 0.001, 'proef: t-waarde volgens de tabel (df 10, 30, oneindig)');
const w = welch({ kinderen: 30, p: 0.8, v: 0.04 }, { kinderen: 40, p: 0.7, v: 0.09 });
ok(Math.abs(w.df - 67.2) < 0.1 && w.hi - w.d > 1.99 * Math.sqrt(0.04 / 30 + 0.09 / 40), 'proef: Welch-vrijheidsgraden en t in plaats van z (df ' + w.df.toFixed(1) + ')');
ok(proefBesluit({ kinderen: 29, d: 0.5, v: 0.01 }) === 'te weinig kinderen', 'proef: onder 30 kinderen geen besluit');
ok(proefBesluit({ kinderen: 60, d: -0.2, v: 0.04 }).startsWith('nieuwe vorm weghalen') && proefBesluit({ kinderen: 60, d: 0.2, v: 0.04 }) === 'nieuwe vorm houden (beter)' && proefBesluit({ kinderen: 60, d: 0.01, v: 0.04 }) === 'nieuwe vorm houden (geen verschil aangetoond)', 'proef: besluit per vorm, weghalen alleen als het interval onder nul ligt');
const pReg = proefRegels(pRij, pKind, pBer, 'natuur');
ok(pReg.some(r => /^beeldvragen na 7 dagen: nieuwe vorm houden \(beter\) \(40 kinderen.*verschil met beeldvragen min zonder beeldvragen: 75 procentpunt \[\d+; \d+\]/.test(r)) && pReg.some(r => /^beeldvragen na 2 dagen: informatie, geen besluit \(40 kinderen/.test(r)) && !pReg.some(r => /na 2 dagen: nieuwe vorm/.test(r)) && pReg.findIndex(r => /na 7 dagen: nieuwe/.test(r)) < pReg.findIndex(r => /na 2 dagen: informatie/.test(r)) && pReg.some(r => /L2 na 2 dagen: n 50% \(sd 51, 20 kinderen\), o 0% .*geen besluit/.test(r)), 'proef: besluit alleen na 7 dagen met verschil en interval, na 2 dagen informatie, per leerdoel alleen beschrijving (' + pReg.join(' | ') + ')');
ok(!proefRegels(pRij.map(r => ({ ...r, kinderen: 14 })), pKind, pBer, 'natuur').some(r => /L1/.test(r)), 'proef: per leerdoel pas vanaf 15 kinderen per groep');
const rap = maakRapport({ rekenen: { stats: [], meldingen: [], onthoud: on, effect: ef } }, '2026-12').tekst;
ok(!rap.includes('Leereffect') && !rap.includes(kids[0]), 'leereffect staat niet in het openbare maandrapport');
console.log(`\nMaandrapport: ${goed} goed, ${fout} fout.`);
process.exit(fout ? 1 : 0);
