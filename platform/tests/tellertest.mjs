// Bezoekersteller op-niveau.nl (Sander 14-12-2026): tellen per dag, pagina en bron, zonder cookie, IP of browsergegevens.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/tellertest.mjs
import { maakDb } from './testdb.mjs';
import { tellerHandler, ouderHandler, tellerPad, tellerBron, TELLER } from '../supabase/functions/_shared/handlers.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
let NU = new Date('2026-12-14T09:00:00Z');
const tokens = {};
const deps = { db, nu: () => NU, rnd: () => 0.5, mollie: {}, async wie(t) { return tokens[t] || null; }, cfg: { site: 'https://op-niveau.nl', origins: ['https://op-niveau.nl'] } };
const T = tellerHandler(deps), O = ouderHandler(deps);
const tel = async (body, origin = 'https://op-niveau.nl') => {
  const h = { 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.0.0.7', 'user-agent': 'Mozilla/5.0 test' }; if (origin) h.origin = origin;
  const r = await T(new Request('https://x.supabase.co/functions/v1/teller', { method: 'POST', headers: h, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
};
const ouder = async (token, body) => {
  const r = await O(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: { origin: 'https://op-niveau.nl', 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
};

// meldknop zonder koppeling (14-12-2026): anoniem, vaste redenen, geen tekstveld
{ const m = await tel({ actie: 'melding', app: 'rekenen', vc: 'vq:abc123', sj: 'V4.x|mc', ld: 'V4.x', niv: 4, reden: 'antwoord', vraag: '<b>7 x 8</b> =', opties: '54 | 56', naam: 'Piet', ip: '1.2.3.4' });
  ok(m.ok, 'melding: anoniem opgeslagen');
  const rij = (await q('select * from prive.meldingen'))[0];
  ok(rij && Object.keys(rij).sort().join() === 'app,id,ld,niv,opties,reden,sj,tijd,vc,vraag' && rij.vraag === '7 x 8 =', 'melding: alleen vraag, reden en tijd; geen naam, IP of account; html eruit');
  ok((await tel({ actie: 'melding', app: 'rekenen', vc: 'vq:abc123', reden: 'iets anders' })).http === 400 && (await tel({ actie: 'melding', app: 'rekenen', vc: 'x', reden: 'taal' })).http === 400, 'melding: alleen vaste redenen en een geldige vraagcode');
  ok((await tel({ actie: 'melding', app: 'rekenen', vc: 'vq:abc123', reden: 'taal' }, null)).http === 403, 'melding: alleen vanaf de eigen sites');
  const { meldSql } = await import('../supabase/functions/_shared/kwaliteit.js');
  const ms = await q(meldSql("'rekenen'"));
  ok(ms.length === 1 && ms[0].n === 1 && ms[0].anoniem === 1 && ms[0].kinderen === 0 && ms[0].r_antwoord === 1, 'melding: telt mee in het maandrapport, maar zet de vraag niet vanzelf uit');
  ok((await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:2V1-b-A1(30)', reden: 'werkt' })).ok && (await q("select vc from prive.meldingen where app = 'verkeer'"))[0].vc === 'vk:2v1-b-a1_30_', 'melding: vraagcode van Verkeer (hoofdletters, haakjes) netjes opgeslagen');
  let vol = 0; for (let i = 0; i < 31; i++) if ((await tel({ actie: 'melding', app: 'taal', vc: 'vq:x' + i, reden: 'taal' })).http === 429) vol++;
  ok(vol >= 1, 'melding: rem per netwerk'); }

// regels voor pagina en bron
ok(tellerPad('/') === '/' && tellerPad('/index.html') === '/' && tellerPad('/demo/index.html?vak=taal#x') === '/demo/', 'pad: zonder index.html, ?- en #-deel');
ok(tellerPad('/<script>') === null && tellerPad('/' + 'a'.repeat(90)) === null, 'pad: vreemde of te lange paden geweigerd');
ok(tellerBron('') === 'direct' && tellerBron('site:op-niveau.nl') === 'direct', 'bron: leeg of eigen site = direct');
ok(tellerBron('van:instagram') === 'van:insta' && tellerBron('van:tiktok') === 'van:tiktok' && tellerBron('van:geheim') === 'van:anders', 'bron: kanalen uit ?van=, onbekend = anders');
ok(tellerPad('/pabo/toegang/ab12-cd34') === null && tellerPad('/pabo/x/pablo2026') === null && tellerPad('/rekenen/groep-3/') === '/rekenen/groep-3/' && tellerPad('/2026/') === '/2026/' && tellerPad('/klik/pabo-instaptoets') === '/klik/pabo-instaptoets', 'pad: nooit een code-achtig stuk (licentie- of koppelcode) tellen');
ok(tellerBron('van:fbgroep') === 'van:fbgroep' && tellerBron('van:vereniging') === 'van:vereniging' && tellerBron('van:roc') === 'van:roc', 'bron: pabo-kanalen (vereniging, opleiding, roc, fbgroep)');
ok(tellerBron('site:www.google.nl') === 'site:google' && tellerBron('site:l.facebook.com') === 'site:facebook' && tellerBron('site:m.youtube.com') === 'site:youtube', 'bron: zoekmachines en socials samengenomen');
ok(tellerBron('site:rekenenopniveau.nl') === 'site:rekenenopniveau.nl', 'bron: vaksite blijft zichtbaar');
ok(tellerBron('site:abc123.mail.voorbeeld.nl') === 'site:voorbeeld.nl' && tellerBron('site:news.bbc.co.uk') === 'site:bbc.co.uk', 'bron: alleen de domeinnaam, geen subdomein');
ok(tellerBron('site:https://x.nl/pad') === null && tellerBron('ip:1.2.3.4') === null, 'bron: alleen een domeinnaam, geen adres met pad');

// tellen
for (let i = 0; i < 3; i++) await tel({ actie: 'tel', p: '/', b: 'site:www.google.nl' });
await tel({ actie: 'tel', p: '/prijzen.html', b: 'van:insta' });
const r1 = await tel({ actie: 'tel', p: '/', b: 'direct' });
ok(r1.ok && r1.http === 200, 'tel: geeft ok');
const rijen = await q('select dag::text as dag, pad, bron, aantal from prive.bezoeken order by pad, bron');
ok(rijen.length === 3 && rijen.find(r => r.bron === 'site:google').aantal === 3, 'tel: drie bezoeken via Google op één regel opgeteld');
const kolommen = Object.keys(rijen[0]).sort().join();
ok(kolommen === 'aantal,bron,dag,pad', 'server: alleen dag, pagina, bron en aantal');
ok(!JSON.stringify(await q('select * from prive.bezoeken')).match(/10\.0\.0\.7|Mozilla|09:00/), 'server: geen IP-adres, browser of tijdstip bewaard');
ok(!(await tel({ actie: 'tel', p: '/', b: 'direct' }, null)).ok, 'tel: zonder origin (geen browser) geweigerd');
ok((await tel({ actie: 'tel', p: '/', b: 'direct' }, 'https://kwaad.example')).http === 403, 'tel: niet vanaf een andere website');
ok((await tel({ actie: 'tel', p: '/<x>', b: 'direct' })).http === 400, 'tel: ongeldig pad geweigerd');
ok((await tel({ actie: 'weg' })).http === 400, 'tel: onbekende actie geweigerd');

// overzicht alleen voor beheer met tweestapsverificatie
const S = (await q("insert into auth.users(email) values ('beheer@voorbeeld.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [S]);
tokens.b1 = { id: S, aal: 'aal1' }; tokens.b2 = { id: S, aal: 'aal2' };
const o = (await q("insert into auth.users(email) values ('ouder@voorbeeld.nl') returning id"))[0].id; tokens.o = { id: o, aal: 'aal2' };
ok(!(await ouder('b1', { actie: 'beheer_statistiek' })).ok, 'overzicht: niet zonder tweestapsverificatie');
ok(!(await ouder('o', { actie: 'beheer_statistiek' })).ok, 'overzicht: niet voor een gewone ouder');
NU = new Date('2026-12-15T09:00:00Z');
await tel({ actie: 'tel', p: '/', b: 'van:tiktok' });
await tel({ actie: 'tel', p: '/over.html', b: 'site:mijnprivesite.nl' });
const s = await ouder('b2', { actie: 'beheer_statistiek', dagen: 30 });
ok(s.ok && s.totaal === 7, 'overzicht: totaal 7 bezoeken');
ok(s.perBron.some(b => b.bron === 'site:overig' && b.n === 1) && !s.perBron.some(b => b.bron === 'site:mijnprivesite.nl'), 'overzicht: site met minder dan 3 bezoeken telt als overig');
ok(s.perDag.length === 2 && s.perDag[0].n === 5 && s.perDag[1].n === 2, 'overzicht: per dag');
ok(s.perPad[0].pad === '/' && s.perPad[0].n === 5, 'overzicht: meest bezochte pagina eerst');
ok(s.perBron[0].bron === 'site:google' && s.perBron[0].n === 3, 'overzicht: grootste bron eerst');
const s2 = await ouder('b2', { actie: 'beheer_statistiek', dagen: 1 });
ok(s2.totaal === 2, 'overzicht: periode van 1 dag telt alleen vandaag');
ok((await ouder('b2', { actie: 'beheer_statistiek', dagen: 9999 })).dagen === TELLER.DAGEN_OVERZICHT, 'overzicht: hooguit 90 dagen');

// Pabo op Niveau (22-12-2026): anonieme tellingen per vraag en ijking met echte uitslagen
{ const r = await tel({ actie: 'pabo-tel', t: 'ak', r: [['B.8.2:k3f9a', 1], ['B.8.2:k3f9a', 0], ['A.1:x1', 1]], naam: 'Piet', apparaat: 'abc' });
  ok(r.ok, 'pabo-tel: opgeslagen');
  const rij = await q("select * from prive.pabo_vraagtellingen where toets = 'ak' order by vraag");
  ok(rij.length === 2 && rij.find(x => x.vraag === 'B.8.2:k3f9a').goed === 1 && rij.find(x => x.vraag === 'B.8.2:k3f9a').fout === 1, 'pabo-tel: goed en fout per vraag opgeteld');
  ok(Object.keys(rij[0]).sort().join() === 'fout,goed,toets,vraag', 'pabo-tel: alleen toets, vraag en aantallen; geen naam, apparaat, IP of tijd');
  await tel({ actie: 'pabo-tel', t: 'rwt', r: [['C.14:f3', 0]] });
  ok((await q("select fout from prive.pabo_vraagtellingen where toets = 'rwt'"))[0].fout === 1, 'pabo-tel: rekentoets per eindterm en niveau');
  ok((await tel({ actie: 'pabo-tel', t: 'xx', r: [['A.1:x', 1]] })).http === 400 && (await tel({ actie: 'pabo-tel', t: 'ak', r: [['<b>', 1]] })).http === 400
    && (await tel({ actie: 'pabo-tel', t: 'ak', r: [['A.1:x', 2]] })).http === 400 && (await tel({ actie: 'pabo-tel', t: 'ak', r: Array(41).fill(['A.1:x', 1]) })).http === 400, 'pabo-tel: alleen geldige toets, vraagcode en 0/1, hooguit 40 per keer');
  ok((await tel({ actie: 'pabo-tel', t: 'ak', r: [['A.1:x', 1]] }, null)).http === 403, 'pabo-tel: alleen vanaf de eigen site');
  const s0 = await tel({ actie: 'pabo-slaagkans', t: 'ak' });
  ok(s0.ok && s0.genoeg === false && s0.n === 0, 'slaagkans: nog niet genoeg uitslagen');
  ok((await tel({ actie: 'pabo-ijk', t: 'ak', band: 75, uitslag: 'geslaagd' })).ok && (await tel({ actie: 'pabo-ijk', t: 'ak', band: 75, uitslag: 'niet' })).ok, 'ijking: opgeslagen');
  ok((await tel({ actie: 'pabo-ijk', t: 'ak', band: 73, uitslag: 'geslaagd' })).http === 400 && (await tel({ actie: 'pabo-ijk', t: 'ak', band: 80, uitslag: 'ja' })).http === 400, 'ijking: alleen banden van 5% en geslaagd/niet');
  const ij = await q('select * from prive.pabo_ijking');
  ok(ij.length === 2 && Object.keys(ij[0]).sort().join() === 'aantal,band,toets,uitslag', 'ijking: alleen toets, scoreband, uitslag en aantal');
  await q("update prive.pabo_ijking set aantal = 150 where uitslag = 'geslaagd'"); await q("update prive.pabo_ijking set aantal = 60 where uitslag = 'niet'");
  const s1 = await tel({ actie: 'pabo-slaagkans', t: 'ak' });
  ok(s1.genoeg && s1.n === 210 && s1.banden[0].band === 75 && s1.banden[0].geslaagd === 150, 'slaagkans: per scoreband zodra er 200 uitslagen zijn');
  const b = await ouder('b2', { actie: 'beheer_pabo_tellingen' });
  ok(b.ok && b.totaal.length === 2 && b.ijking.length === 2, 'beheer: tellingen en ijking zichtbaar');
  ok((await ouder('o1', { actie: 'beheer_pabo_tellingen' })).http >= 400, 'beheer: alleen voor beheer'); }

// Pabo-groepsoverzicht voor opleidingen (22-12-2026): codes alleen als hash, totalen pas vanaf 5 studenten
{ const n = await ouder('b2', { actie: 'beheer_pabo_groep', opleiding: 'Pabo Voorbeeld', naam: 'Voltijd 1A' });
  ok(n.ok && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(n.nieuw.groepscode) && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(n.nieuw.docentcode) && n.groepen.length === 1, 'groep: beheer maakt een groep met groepscode en docentcode');
  const rij = (await q('select * from prive.pabo_groepen'))[0];
  ok(!JSON.stringify(rij).includes(n.nieuw.groepscode.replace('-', '')) && !JSON.stringify(rij).includes(n.nieuw.docentcode.replace('-', '')), 'groep: codes staan alleen als hash in de database');
  ok((await ouder('o', { actie: 'beheer_pabo_groep', opleiding: 'X', naam: 'Y' })).http >= 400, 'groep: alleen beheer maakt groepen');
  const G = n.nieuw.groepscode, D = n.nieuw.docentcode;
  const g = await tel({ actie: 'pabo-groep', code: G.toLowerCase() });
  ok(g.ok && g.opleiding === 'Pabo Voorbeeld' && g.groep === 'Voltijd 1A', 'groep: student controleert de groepscode');
  ok((await tel({ actie: 'pabo-groep', code: 'AAAA-BBBB' })).http === 400, 'groep: onbekende code geweigerd');
  ok((await tel({ actie: 'pabo-groep', code: D })).http === 400, 'groep: docentcode werkt niet als groepscode');
  const st = i => 'st' + String(i).padStart(2, '0') + 'abcdefghijklmnopqrstuvw';
  const stand = (i, s) => tel({ actie: 'pabo-groepstand', code: G, st: st(i), s });
  ok((await stand(1, { rwt: { sc: [90, 85, 80, 95], i: true, p: 2 }, ak: { sc: [40, 30, 20, 10], i: true, p: 0 } })).ok, 'groepstand: opgeslagen');
  ok((await stand(1, { rwt: { sc: [90, 85, 80, 95], i: true, p: 3 } })).ok && (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 2, 'groepstand: zelfde student wordt bijgewerkt, niet dubbel geteld');
  const kolommen = Object.keys((await q('select * from prive.pabo_groepstand'))[0]).sort().join();
  ok(kolommen === 'dag,groep_id,instap,proef,sc,student,toets', 'groepstand: geen naam, account, apparaat of tijdstip; alleen een hash van een willekeurig token');
  ok((await stand(2, { rwt: { sc: [90, 85, 80], i: true, p: 0 } })).http === 400 && (await stand(2, { xx: { sc: [1, 2, 3, 4], i: true, p: 0 } })).http === 400
    && (await stand(2, { rwt: { sc: [101, 0, 0, 0], i: true, p: 0 } })).http === 400 && (await tel({ actie: 'pabo-groepstand', code: G, st: 'kort', s: { rwt: { sc: [1, 2, 3, 4], i: true, p: 0 } } })).http === 400, 'groepstand: alleen geldige scores en een geldig token');
  ok((await tel({ actie: 'pabo-groepstand', code: 'AAAA-BBBB', st: st(3), s: { rwt: { sc: [1, 2, 3, 4], i: true, p: 0 } } })).http === 400, 'groepstand: alleen met een bestaande groepscode');
  let o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.ok && o1.studenten === null && o1.toetsen.every(t => !t.genoeg), 'overzicht: onder de 5 studenten geen cijfers');
  ok((await tel({ actie: 'pabo-groepsoverzicht', code: G })).http === 400, 'overzicht: groepscode geeft geen overzicht');
  for (let i = 2; i <= 5; i++) await stand(i, { rwt: { sc: [40 + i * 10, 50, 60, 70], i: true, p: 1 } });
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  const rwt = o1.toetsen.find(t => t.toets === 'rwt'), ak = o1.toetsen.find(t => t.toets === 'ak');
  ok(o1.studenten === 5 && rwt.genoeg && rwt.n === 5 && rwt.cirkels.length === 4 && rwt.cirkels[0].niv.reduce((a, b) => a + b) === 5 && rwt.proef === 7, 'overzicht: vanaf 5 studenten totalen per cirkel');
  ok(!ak.genoeg && ak.n === undefined && !JSON.stringify(o1).includes('st01'), 'overzicht: toets met minder dan 5 studenten blijft leeg, geen tokens zichtbaar');
  ok((await tel({ actie: 'pabo-groepweg', code: G, st: st(5) })).ok && (await tel({ actie: 'pabo-groepsoverzicht', code: D })).studenten === null, 'groep: wie stopt met delen, is meteen weg uit het overzicht');
  await stand(5, { rwt: { sc: [90, 50, 60, 70], i: true, p: 1 } });
  NU = new Date(+NU + 200 * 864e5);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.studenten === null, 'overzicht: gegevens ouder dan 180 dagen tellen niet meer mee');
  NU = new Date(+NU - 200 * 864e5);
  await ouder('b2', { actie: 'beheer_pabo_groep', id: n.groepen[0].id, actief: false });
  ok((await tel({ actie: 'pabo-groep', code: G })).http === 400 && (await tel({ actie: 'pabo-groepsoverzicht', code: D })).http === 400, 'groep: na uitzetten werken de codes niet meer');
}

console.log(`\ntellertest: ${goed} goed, ${fouten} fout`);
if (fouten) process.exit(1);
