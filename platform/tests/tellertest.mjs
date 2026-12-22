// Bezoekersteller op-niveau.nl (Sander 14-12-2026): tellen per dag, pagina en bron, zonder cookie, IP of browsergegevens.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/tellertest.mjs
import { maakDb } from './testdb.mjs';
import { sha256, hmac } from '../supabase/functions/_shared/regels.js';
import { tellerHandler, ouderHandler, tellerPad, tellerBron, TELLER } from '../supabase/functions/_shared/handlers.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
let NU = new Date('2026-12-14T09:00:00Z');
const tokens = {};
const deps = { db, nu: () => NU, rnd: () => 0.5, mollie: {}, async wie(t) { return tokens[t] || null; }, cfg: { site: 'https://op-niveau.nl', origins: ['https://op-niveau.nl'], emailSleutel: 'test-sleutel' } };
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
  ok(Object.keys(rij[0]).sort().join() === 'bijgewerkt,fout,goed,toets,vraag', 'pabo-tel: alleen toets, vraag, aantallen en de dag van de laatste telling (voor de 5 jaar); geen naam, apparaat, IP of tijdstip');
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
  ok(ij.length === 2 && Object.keys(ij[0]).sort().join() === 'aantal,band,bijgewerkt,toets,uitslag', 'ijking: alleen toets, scoreband, uitslag, aantal en de dag van de laatste telling');
  const pog = await q('select sleutel from prive.pogingen');
  ok(pog.length > 0 && !pog.some(x => x.sleutel.startsWith('pabo') && x.sleutel.includes('10.0.0.7')) && pog.some(x => /^pabotel:[0-9a-f]{24}$/.test(x.sleutel)), 'rem: het IP-adres staat nergens, alleen een onleesbare code per dag');
  await q("update prive.pabo_ijking set aantal = 150 where uitslag = 'geslaagd'"); await q("update prive.pabo_ijking set aantal = 60 where uitslag = 'niet'");
  await q("insert into prive.pabo_ijking(toets, band, uitslag, aantal) values ('ak', 30, 'niet', 1)");
  const s1 = await tel({ actie: 'pabo-slaagkans', t: 'ak' }), v75 = s1.vensters.find(v => v.band === 75);
  ok(s1.genoeg && s1.n === 210 && v75 && v75.kans === 0.7 && v75.n === 210 && !s1.banden, 'slaagkans: zodra er 200 uitslagen zijn alleen afgeronde vensters van ±5%');
  ok(!s1.vensters.some(v => v.band >= 25 && v.band <= 35), 'slaagkans: een venster met minder dan 20 uitslagen blijft weg (geen band met 1 uitslag)');
  const b = await ouder('b2', { actie: 'beheer_pabo_tellingen' });
  ok(b.ok && b.totaal.length === 2 && b.ijking.length === 1 && b.ijking[0].band === 75 && b.ijkingTotaal[0].n === 211, 'beheer: tellingen zichtbaar, ijking alleen banden met minstens 10 uitslagen');
  ok((await ouder('o1', { actie: 'beheer_pabo_tellingen' })).http >= 400, 'beheer: alleen voor beheer'); }

// Pabo-groepsoverzicht voor opleidingen (22-12-2026): codes alleen als HMAC, afgeronde totalen pas vanaf 10 studenten,
// hooguit één keer per dag ververst en alleen als er minstens 3 studenten veranderd zijn
{ const n = await ouder('b2', { actie: 'beheer_pabo_groep', opleiding: 'Pabo Voorbeeld', naam: 'Voltijd 1A' });
  ok(n.ok && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(n.nieuw.groepscode) && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(n.nieuw.docentcode) && n.groepen.length === 1, 'groep: beheer maakt een groep met groepscode en docentcode');
  const rij = (await q('select * from prive.pabo_groepen'))[0];
  ok(!JSON.stringify(rij).includes(n.nieuw.groepscode.replace('-', '')) && !JSON.stringify(rij).includes(n.nieuw.docentcode.replace('-', '')), 'groep: codes staan alleen als hash in de database');
  ok(rij.groep_hash !== await sha256('pabo-groep:' + n.nieuw.groepscode.replace('-', '')), 'groep: hash met een geheime sleutel (HMAC), niet te kraken met alleen een kopie van de database');
  ok((await ouder('o', { actie: 'beheer_pabo_groep', opleiding: 'X', naam: 'Y' })).http >= 400, 'groep: alleen beheer maakt groepen');
  const G = n.nieuw.groepscode, D = n.nieuw.docentcode;
  const g = await tel({ actie: 'pabo-groep', code: G.toLowerCase() });
  ok(g.ok && g.opleiding === 'Pabo Voorbeeld' && g.groep === 'Voltijd 1A', 'groep: student controleert de groepscode');
  ok((await tel({ actie: 'pabo-groep', code: 'AAAA-BBBB' })).http === 400, 'groep: onbekende code geweigerd');
  ok((await tel({ actie: 'pabo-groep', code: D })).http === 400, 'groep: docentcode werkt niet als groepscode');
  let klas = 0; for (let i = 0; i < 40; i++) if ((await tel({ actie: 'pabo-groep', code: G })).ok) klas++;
  ok(klas === 40, 'groep: een hele klas achter één wifi kan meedoen (alleen foute codes tellen in de rem)');
  let fout = 0; for (let i = 0; i < 32; i++) if ((await tel({ actie: 'pabo-groep', code: 'AAAA-BBB' + 'CDEFGHJKLMNPQRSTUVWXYZ23456789'[i % 30] })).http === 429) fout++;
  ok(fout >= 1, 'groep: raden van codes wordt geremd');
  await q("delete from prive.pogingen where sleutel like 'pabogroepfout:%'");
  const st = i => 'st' + String(i).padStart(2, '0') + 'abcdefghijklmnopqrstuvw';
  const stand = (i, s) => tel({ actie: 'pabo-groepstand', code: G, st: st(i), s });
  const dag = n => { NU = new Date(+NU + n * 864e5); };
  ok((await stand(1, { rwt: { sc: [90, 85, 80, 95], i: true, p: 2 }, ak: { sc: [40, 30, 20, 10], i: true, p: 0 } })).ok, 'groepstand: opgeslagen');
  ok((await stand(1, { rwt: { sc: [90, 85, 80, 95], i: true, p: 3 } })).ok && (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 2, 'groepstand: zelfde student wordt bijgewerkt, niet dubbel geteld');
  const kolommen = Object.keys((await q('select * from prive.pabo_groepstand'))[0]).sort().join();
  ok(kolommen === 'dag,groep_id,instap,proef,sc,sinds,student,toets', 'groepstand: geen naam, account, apparaat of tijdstip; alleen een hash van een willekeurig token');
  ok((await stand(2, { rwt: { sc: [90, 85, 80], i: true, p: 0 } })).http === 400 && (await stand(2, { xx: { sc: [1, 2, 3, 4], i: true, p: 0 } })).http === 400
    && (await stand(2, { rwt: { sc: [101, 0, 0, 0], i: true, p: 0 } })).http === 400 && (await tel({ actie: 'pabo-groepstand', code: G, st: 'kort', s: { rwt: { sc: [1, 2, 3, 4], i: true, p: 0 } } })).http === 400, 'groepstand: alleen geldige scores en een geldig token');
  ok((await tel({ actie: 'pabo-groepstand', code: 'AAAA-BBBB', st: st(3), s: { rwt: { sc: [1, 2, 3, 4], i: true, p: 0 } } })).http === 400, 'groepstand: alleen met een bestaande groepscode');
  let o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.ok && o1.studenten === null && o1.toetsen.every(t => !t.genoeg), 'overzicht: onder de 10 studenten geen cijfers');
  ok((await tel({ actie: 'pabo-groepsoverzicht', code: G })).http === 400, 'overzicht: groepscode geeft geen overzicht');
  // keuring N5: foute docentcodes vullen de limiet voor iedereen niet
  const alleVoor = (await q("select count(*)::int as n from prive.pogingen where sleutel = 'pabooverzicht:alle'"))[0].n;
  await tel({ actie: 'pabo-groepsoverzicht', code: 'AAAA-BBBB' });
  ok((await q("select count(*)::int as n from prive.pogingen where sleutel = 'pabooverzicht:alle'"))[0].n === alleVoor, 'rem: een foute code telt niet mee in de limiet voor iedereen (één netwerk kan het overzicht niet voor alle docenten blokkeren)');
  // keuring G1: per groep hooguit 5 nieuwe studenten per dag
  for (let i = 2; i <= 5; i++) await stand(i, { rwt: { sc: [40 + i * 5, 50, 60, 70], i: true, p: 1 } });
  const zesde = await stand(6, { rwt: { sc: [50, 50, 60, 70], i: true, p: 1 } });
  ok(zesde.http === 400 && /morgen/.test(zesde.fout) && (await stand(5, { rwt: { sc: [65, 50, 60, 70], i: true, p: 1 } })).ok, 'groep: hooguit 5 nieuwe studenten per dag; bestaande studenten kunnen gewoon bijwerken');
  dag(1); for (let i = 6; i <= 10; i++) await stand(i, { rwt: { sc: [40 + i * 5, 50, 60, 70], i: true, p: 1 } });
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.studenten === null, 'overzicht: nieuwe studenten tellen de eerste 7 dagen nog niet mee');
  dag(7);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  const rwt = o1.toetsen.find(t => t.toets === 'rwt'), ak = o1.toetsen.find(t => t.toets === 'ak');
  ok(o1.studenten === 10 && o1.wacht === 7 && rwt.genoeg && rwt.n === 10 && rwt.cirkels.length === 4 && rwt.cirkels.every(c => c.gem % 10 === 0 && !c.pct && !c.niv) && rwt.groen % 20 === 0, 'overzicht: vanaf 10 studenten alleen afgeronde gemiddelden; geen verdeling over niveaus onder de 20');
  ok(!ak.genoeg && ak.n === undefined && !JSON.stringify(o1).includes('st01'), 'overzicht: toets met minder dan 10 studenten blijft leeg, geen tokens zichtbaar');
  const ov = (await q('select vingers from prive.pabo_groepoverzicht'))[0].vingers;
  ok(Object.values(ov).length === 10 && Object.values(ov).every(v => /^[0-9a-f]{16}$/.test(v)), 'overzicht: de momentopname bewaart per student alleen een korte code, geen scores (keuring N4)');
  const weg = await tel({ actie: 'pabo-groepweg', code: G, st: st(10) });
  const wegHash = await hmac('test-sleutel', 'pabo-student:' + st(10));
  ok(weg.ok && weg.weg && (await q('select count(*)::int as n from prive.pabo_groepstand where sc[1] = 90 and toets = $1', ['rwt']))[0].n === 1 && (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 10, 'groep: wie stopt met delen, is meteen gewist');
  ok(!JSON.stringify((await q('select vingers from prive.pabo_groepoverzicht'))[0].vingers).includes(wegHash), 'groep: wie stopt, staat ook niet meer in de momentopname');
  dag(1);
  ok((await tel({ actie: 'pabo-groepsoverzicht', code: D })).studenten === 10, 'overzicht: één student die stopt of start verandert het overzicht niet (verschil verraadt niemand)');
  // 20 studenten: dan ook de verdeling over niveaus, op 20% afgerond
  for (let i = 10; i <= 14; i++) await stand(i, { rwt: { sc: [90, 90, 90, 90], i: true, p: 4 } });
  dag(1); for (let i = 15; i <= 19; i++) await stand(i, { rwt: { sc: [30, 30, 30, 30], i: true, p: 0 } });
  dag(1); for (let i = 20; i <= 21; i++) await stand(i, { rwt: { sc: [60, 60, 60, 60], i: true, p: 2 } });
  dag(7);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  const r20 = o1.toetsen.find(t => t.toets === 'rwt');
  ok(o1.studenten === 20 && r20.n === 20 && r20.cirkels.every(c => Array.isArray(c.pct) && c.pct.every(p => p % 20 === 0)), 'overzicht: vanaf 20 studenten de verdeling over niveaus, afgerond op 20%');
  await q('delete from prive.pabo_groepoverzicht'); const o2 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(JSON.stringify(o2.toetsen) === JSON.stringify(o1.toetsen), 'overzicht: de ruis is vast per groep (opnieuw rekenen geeft hetzelfde, dus niet uitmiddelen)');
  dag(200);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.studenten === null, 'overzicht: gegevens ouder dan 180 dagen tellen niet meer mee');
  dag(-218);
  await q("update prive.pabo_groepstand set dag = current_date - 200 where student = (select student from prive.pabo_groepstand limit 1)");
  await q("update prive.pabo_groepoverzicht set berekend = current_date - 8");
  await q("update prive.pabo_vraagtellingen set bijgewerkt = current_date - 2000 where toets = 'rwt'");
  const voor = (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n;
  await q('select prive.pabo_opruimen()');
  ok((await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n < voor, 'opruimen: elke nacht gaat alles ouder dan 180 dagen weg');
  ok((await q('select count(*)::int as n from prive.pabo_groepoverzicht'))[0].n === 0, 'opruimen: een momentopname ouder dan 7 dagen gaat weg');
  ok((await q("select count(*)::int as n from prive.pabo_vraagtellingen where toets = 'rwt'"))[0].n === 0 && (await q("select count(*)::int as n from prive.pabo_vraagtellingen where toets = 'ak'"))[0].n > 0, 'opruimen: tellers zonder nieuwe antwoorden in 5 jaar gaan weg (keuring B10)');
  const bg = await ouder('b2', { actie: 'beheer_pabo_groepen' });
  ok(bg.ok && typeof bg.groepen[0].studenten === 'number', 'beheer: aantal studenten per groep');
  await ouder('b2', { actie: 'beheer_pabo_groep', id: n.groepen[0].id, actief: false });
  ok((await tel({ actie: 'pabo-groep', code: G })).http === 400 && (await tel({ actie: 'pabo-groepsoverzicht', code: D })).http === 400, 'groep: na uitzetten werken de codes niet meer');
  ok((await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 0 && (await q('select count(*)::int as n from prive.pabo_groepoverzicht'))[0].n === 0, 'groep: uitzetten wist meteen alle standen en het overzicht');
  ok((await tel({ actie: 'pabo-groepweg', code: G, st: st(1) })).ok, 'groep: stoppen lukt ook nog als de groep is uitgezet');
  const bg2 = await ouder('b2', { actie: 'beheer_pabo_groepen' });
  ok(bg2.groepen[0].studenten === 'minder dan 5', 'beheer: minder dan 5 studenten wordt niet exact getoond');
}

console.log(`\ntellertest: ${goed} goed, ${fouten} fout`);
if (fouten) process.exit(1);
