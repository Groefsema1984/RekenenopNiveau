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

// regels voor pagina en bron
ok(tellerPad('/') === '/' && tellerPad('/index.html') === '/' && tellerPad('/demo/index.html?vak=taal#x') === '/demo/', 'pad: zonder index.html, ?- en #-deel');
ok(tellerPad('/<script>') === null && tellerPad('/' + 'a'.repeat(90)) === null, 'pad: vreemde of te lange paden geweigerd');
ok(tellerBron('') === 'direct' && tellerBron('site:op-niveau.nl') === 'direct', 'bron: leeg of eigen site = direct');
ok(tellerBron('van:instagram') === 'van:insta' && tellerBron('van:tiktok') === 'van:tiktok' && tellerBron('van:geheim') === 'van:anders', 'bron: kanalen uit ?van=, onbekend = anders');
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

console.log(`\ntellertest: ${goed} goed, ${fouten} fout`);
if (fouten) process.exit(1);
