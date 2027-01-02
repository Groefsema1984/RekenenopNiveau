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
  ok(rij && Object.keys(rij).sort().join() === 'app,eerste,gegeven,id,juist,ld,net,niv,opties,reden,sj,tijd,vc,vraag' && rij.gegeven === null && /^[0-9a-f]{16}$/.test(rij.net) && !rij.net.includes('10.0.0.7') && rij.eerste === true && rij.vraag === '7 x 8 =', 'melding: alleen vraag, reden en tijd; geen naam, IP of account; html eruit');
  ok((await tel({ actie: 'melding', app: 'rekenen', vc: 'vq:abc123', reden: 'iets anders' })).http === 400 && (await tel({ actie: 'melding', app: 'rekenen', vc: 'x', reden: 'taal' })).http === 400, 'melding: alleen vaste redenen en een geldige vraagcode');
  ok((await tel({ actie: 'melding', app: 'rekenen', vc: 'vq:abc123', reden: 'taal' }, null)).http === 403, 'melding: alleen vanaf de eigen sites');
  const { meldSql } = await import('../supabase/functions/_shared/kwaliteit.js');
  const ms = await q(meldSql("'rekenen'"));
  ok(ms.length === 1 && ms[0].n === 1 && ms[0].anoniem === 1 && ms[0].kinderen === 0 && ms[0].r_antwoord === 1, 'melding: telt mee in het maandrapport, maar zet de vraag niet vanzelf uit');
  // Melding altijd anoniem (2-1-2027, expert-ict:4, privacy 19): uitzetten zonder kindnummer, met een netwerkcode van vandaag.
  { const { sjabloonLijst, meldUit, ITEM } = await import('../supabase/functions/_shared/kwaliteit.js');
    const telVan = async (body, adres) => { const r = await T(new Request('https://x.supabase.co/functions/v1/teller', { method: 'POST',
      headers: { 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': adres, origin: 'https://op-niveau.nl' }, body: JSON.stringify(body) })); return r.status; };
    const m1 = { actie: 'melding', app: 'taal', vc: 'vq:net1', sj: 'T4.x|mc', reden: 'antwoord', vraag: 'Welk woord?', juist: 'de hond' };
    const uitVoor = async vc => { const r = (await q(meldSql("'taal'"))).find(x => x.vc === vc); return { r, uit: !!r && meldUit(r) }; };
    await telVan(m1, '10.1.1.1'); await telVan(m1, '10.1.1.1'); await telVan(m1, '10.1.1.1');
    let u = await uitVoor('vq:net1');
    ok(u.r.n === 3 && u.r.netten === 1 && u.r.uniek === 1 && !u.uit, 'melding: drie keer van één netwerk op één dag telt één keer en zet de vraag niet uit');
    await telVan(m1, '10.2.2.2'); u = await uitVoor('vq:net1');
    ok(u.r.netten === 2 && u.uit && u.r.uit_reden === 'netten' && /^\d{4}-\d\d-\d\d$/.test(u.r.uit_sinds), 'melding: twee netwerken op één dag zetten de vraag vanzelf uit, met datum (' + u.r.uit_sinds + ')');
    await q("update prive.meldingen set tijd = current_date - 2, net = null where vc = 'vq:net1'"); u = await uitVoor('vq:net1');
    ok(u.uit && u.r.netten === 0, 'melding: een vanzelf uitgezette vraag blijft uit, ook als de netwerkcodes weg zijn');
    ok(sjabloonLijst([], await q(meldSql("'taal'")), []).blok.includes('vq:net1'), 'melding: de uitgezette vraag staat in de lijst voor de apps');
    const m2 = Object.assign({}, m1, { vc: 'vq:net2' });
    await telVan(m2, '10.3.3.3');
    await q("update prive.meldingen set tijd = current_date - 3, net = null where vc = 'vq:net2'");
    await telVan(m2, '10.3.3.3'); await q("update prive.meldingen set tijd = current_date - 1 where vc = 'vq:net2' and tijd = current_date");
    u = await uitVoor('vq:net2'); ok(u.r.uniek === 2 && !u.uit, 'melding: twee dagen van één netwerk zet de vraag nog niet uit');
    await telVan(m2, '10.3.3.3'); u = await uitVoor('vq:net2');
    ok(u.r.uniek === 3 && u.r.netten === 1 && u.uit && u.r.uit_reden === 'uniek', `melding: ${ITEM.MELD_UNIEK} meldingen in 7 dagen (één per netwerk per dag) zetten de vraag uit`);
    const oud = (await q("select count(*)::int n from prive.meldingen where net is not null and tijd < current_date - 1"))[0].n;
    ok(oud === 0, 'melding: netwerkcodes ouder dan 2 dagen zijn weg');
    ok((await q("select juist from prive.meldingen where vc = 'vq:net1' limit 1"))[0].juist === 'de hond', 'melding: het goede antwoord uit de app gaat mee voor de maandcontrole');
    ok((await q("select count(*)::int n from public.leer_events where data->>'t' = 'melding'"))[0].n === 0, 'melding: niets in leer_events');
    const { maakRapport } = await import('../kwaliteit/maandrapport.mjs');
    const rap = maakRapport({ taal: { stats: [], meldingen: await q(meldSql("'taal'")), vragen: [], keuzes: [] } }, '2027-01').tekst;
    ok(/vanzelf uit sinds \d{4}-\d\d-\d\d\*\* \(2 netwerken op één dag\)/.test(rap) && /3 dagen gemeld/.test(rap), 'maandrapport: per vraag "vanzelf uit sinds <datum>" met de reden');
    ok((await q("select count(*)::int n from prive.meld_uit where app = 'taal'"))[0].n === 2, 'melding: uitzetten vastgelegd in meld_uit (alleen vraagcode, datum, reden)');
    await q("delete from prive.meldingen where app = 'taal'"); await q("delete from prive.meld_uit where app = 'taal'"); }
  ok((await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:2V1-b-A1(30)', reden: 'werkt' })).ok && (await q("select vc from prive.meldingen where app = 'verkeer'"))[0].vc === 'vk:2v1-b-a1_30_', 'melding: vraagcode van Verkeer (hoofdletters, haakjes) netjes opgeslagen');
  // getypt antwoord bij "meer goede antwoorden" (Sander 25-12-2026; keuring 16 + privacy 19, ronde 3): witte lijst per vak,
  // nooit een naam of contactgegeven. De invoerset (tools/meldwoorden/invoer-r5.tsv; de lijst komt alleen uit de antwoorden van het vak): elk "weg" blijft in elk vak weg.
  const { meldGegeven } = await import('../supabase/functions/_shared/regels.js');
  const { meldLijst } = await import('../supabase/functions/_shared/meldlijst.js');
  const fs = await import('node:fs');
  const VAKKEN = ['burgerschap', 'engels', 'geschiedenis', 'natuur', 'rekenen', 'taal', 'verkeer'], W = {};
  for (const a of VAKKEN) W[a] = await meldLijst(a);
  ok(VAKKEN.every(a => W[a] && W[a].nl.size > 100) && await meldLijst('onbekend') === null && await meldLijst('__proto__') === null, 'server: een witte lijst per vak, geen lijst voor een onbekend vak');
  const invoer = fs.readFileSync(new URL('../../tools/meldwoorden/invoer-r5.tsv', import.meta.url), 'utf8').split('\n').filter(r => r && r[0] !== '#')
    .map(r => r.split('\t')).map(([vak, g, v]) => [vak, JSON.parse(g), v]);
  const mis = [];
  for (const [vak, g, v] of invoer) for (const a of vak === 'alle' ? VAKKEN : [vak]) if ((meldGegeven(g, '', '', W[a], a === 'engels') !== null) !== (v === 'door')) mis.push(a + ':' + JSON.stringify(g));
  ok(invoer.length >= 350 && !mis.length, `meldGegeven: invoerset ronde 3 (${invoer.length} waarden over 7 vakken; mis: ${mis.join(', ') || 'geen'})`);
  const vr = 'Wat moet er voor en achter op je fiets aan?';
  ok(meldGegeven('Emma', 'Emma koopt 3 appels. Hoeveel?', '', W.rekenen, false) === 'emma' && meldGegeven('emma', vr, '', W.rekenen, false) === null, 'meldGegeven: een naam mag alleen als hij in de vraag staat');
  const alleenEn = [...W.engels.nl].find(x => x.length > 5 && !W.verkeer.nl.has(x) && !W.taal.nl.has(x));
  ok(!!alleenEn && meldGegeven(alleenEn, '', '', W.engels, true) === alleenEn && meldGegeven(alleenEn, '', '', W.verkeer, false) === null, 'meldGegeven: een woord gaat alleen mee in het vak waar het in de lesstof staat (' + alleenEn + ')');
  ok(meldGegeven('lampjes aan fiets', '', '', W.verkeer, false) === null, 'meldGegeven: meer woorden alleen als letterlijk antwoord');
  ok(['roos bakker', 'storm visser', 'elke groen', 'iris assen', 'max groen'].every(g => VAKKEN.every(a => meldGegeven(g, '', '', W[a], a === 'engels') === null)), 'meldGegeven: voornaam + achternaam of + plaats in geen enkel vak (ronde 5)');
  await q('delete from prive.meldingen'); await q('delete from prive.pogingen');
  for (const [vak, g, v] of invoer.filter(x => x[0] === 'alle' || x[0] === 'verkeer')) { await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: g }); }
  const bewaard = (await q('select gegeven from prive.meldingen where gegeven is not null')).map(r => r.gegeven);
  const wegBewaard = invoer.filter(([vak, g, v]) => v === 'weg').filter(([vak, g]) => bewaard.includes(g.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()));
  ok(bewaard.length > 0 && !wegBewaard.length && bewaard.every(x => /^[a-zà-öø-ÿ' -]{2,30}$/.test(x)), `server: van de invoerset wordt geen enkel "weg" bewaard (${bewaard.length} bewaard, alles kleine letters)`);
  ok((await q("select count(*)::int as n from prive.pogingen where sleutel like '%10.0.0.7%'"))[0].n === 0 && (await q("select count(*)::int as n from prive.pogingen where sleutel like 'melding:%'"))[0].n > 0, 'rem: geen IP-adres in prive.pogingen, alleen een onleesbare code per dag');
  const ds = await q('select dag::text as dag, sleutel from prive.dagsleutels');
  ok(ds.length === 1 && /^[0-9a-f]{64}$/.test(ds[0].sleutel), 'rem: één willekeurige dagsleutel (' + ds.length + ')');
  const kol = await q("select column_name, data_type from information_schema.columns where table_schema = 'prive' and table_name = 'meldingen' and column_name in ('id', 'tijd')");
  ok(kol.find(k => k.column_name === 'id').data_type === 'uuid' && kol.find(k => k.column_name === 'tijd').data_type === 'date', 'melding: willekeurig id (geen volgnummer) en alleen de datum, voor elke melding');
  await q('delete from prive.meldingen'); await q('delete from prive.pogingen');
  await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'taal', vraag: vr, gegeven: 'lampje' });
  ok((await q("select gegeven from prive.meldingen where reden = 'taal'"))[0].gegeven === null, 'server: getypt antwoord alleen bij "meer goede antwoorden"');
  await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: '  Licht  ' });
  ok((await q("select gegeven from prive.meldingen where gegeven is not null"))[0].gegeven === 'licht', 'server: kort antwoord in kleine letters bewaard (spaties netjes)');
  await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'rekenen', vc: 'rk:x1', reden: 'meer', vraag: 'Hoeveel?', gegeven: 'helft' });
  ok((await q("select gegeven from prive.meldingen where app = 'rekenen'"))[0].gegeven === null, 'server: Rekenen bewaart nooit een getypt antwoord (ronde 5)');
  for (const g of ['0612345678', 'Lampje', 'a', 'zarnia@x', '０６', 'lamp\u200bje']) {
    let dbFout = ''; try { await q("insert into prive.meldingen (app, vc, reden, gegeven) values ('verkeer','vk:z2','meer',$1)", [g]) } catch (e) { dbFout = e.message }
    ok(/check/i.test(dbFout), 'database weigert zelf ' + JSON.stringify(g)); }
  ok(!(await q("select 1 from information_schema.columns where table_schema = 'prive' and table_name = 'meldingen' and column_name = 'gekoppeld'")).length,
    'database: geen kolom gekoppeld (keuring R5-01)');
  const mv = (await q(meldSql("'verkeer'"))).find(x => x.vc === 'vk:z2');
  ok(mv && mv.n === 2 && mv.r_meer === 1 && mv.kinderen === 0 && !('gegeven' in mv), 'maandrapport (openbaar): telt de melding, maar zonder getypt antwoord');
  // R5-01: een vlag kg van een (oude) app wordt genegeerd; een losse melding met getypt antwoord telt altijd als anoniem
  await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: 'lampje', kg: 1 });
  await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: 'lampjes', kg: 1 });
  await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: 'zarnia', kg: 1 });
  const mk = (await q(meldSql("'verkeer'"))).find(x => x.vc === 'vk:z2');
  ok(mk.kinderen === 0 && mk.anoniem === 5, 'vlag kg genegeerd: losse meldingen tellen als anoniem, niet als kind (' + mk.kinderen + '/' + mk.anoniem + ')');
  const { maakRapport } = await import('../kwaliteit/maandrapport.mjs');
  ok(!/lampjes aan/.test(JSON.stringify(maakRapport({ verkeer: { meldingen: [Object.assign({ gegeven: 'lampjes aan' }, mv)] } }, '2026-12'))), 'maandrapport: nooit een getypt antwoord, ook niet als het er per ongeluk bij zou staan');
  { const B = '00000000-0000-4000-8000-0000000000b1';
    await q('insert into auth.users(id) values ($1) on conflict do nothing', [B]).catch(() => {});
    await q('insert into public.beheerders(user_id) values ($1) on conflict do nothing', [B]);
    tokens.mb1 = { id: B, aal: 'aal1' }; tokens.mb2 = { id: B, aal: 'aal2' };
    // k-anonimiteit: 'lampje' staat er nu 1 keer; pas bij 3 keer dezelfde (vc, antwoord) tonen we het antwoord zelf
    for (let i = 0; i < 2; i++) { await q('delete from prive.pogingen'); await tel({ actie: 'melding', app: 'verkeer', vc: 'vk:z2', reden: 'meer', vraag: vr, gegeven: 'Lampje' }); }
    const zonder = await ouder('mb1', { actie: 'beheer_meld_getypt' }), met = await ouder('mb2', { actie: 'beheer_meld_getypt' });
    const r0 = met.rijen && met.rijen[0];
    ok(zonder.http === 403 && met.rijen.length === 1 && r0.getypt.join() === 'lampje' && r0.keer.join() === '3' && r0.anders === 2 && r0.n === 5 && met.k === 3,
      'beheer: alleen met tweestapsverificatie (' + zonder.http + '), en een getypt antwoord pas bij 3 dezelfde meldingen; de rest alleen als aantal (' + JSON.stringify(r0) + ')'); }
  await q("update prive.meldingen set tijd = current_date - 91 where gegeven = 'licht'");
  await q("insert into prive.dagsleutels (dag, sleutel) values (current_date - 1, repeat('a', 64))"); await q('select prive.opruimen()');
  ok((await q("select count(*)::int as n from prive.meldingen where gegeven = 'licht'"))[0].n === 0 && (await q("select count(*)::int as n from prive.meldingen where reden = 'meer' and app = 'verkeer'"))[0].n === 6, 'na 90 dagen: getypt antwoord gewist, de melding zelf blijft');
  ok((await q('select count(*)::int as n from prive.dagsleutels where dag < current_date'))[0].n === 0, 'nachtelijke opruiming: dagsleutel van gisteren weggegooid');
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
// klikken en stappen (/klik/...): eigen lijst, tellen niet als pagina; periode per kalenderweek (15-12-2026 is een dinsdag)
await tel({ actie: 'tel', p: '/klik/aanmelden-open', b: 'direct' });
{ const k = await ouder('b2', { actie: 'beheer_statistiek', dagen: 30 });
  ok(k.totaal === 7 && !k.perPad.some(x => x.pad.startsWith('/klik/')), 'overzicht: klik telt niet als pagina');
  ok(k.perKlik.length === 1 && k.perKlik[0].pad === '/klik/aanmelden-open' && k.perKlik[0].n === 1, 'overzicht: klik staat in eigen lijst, ook bij 1 keer');
  for (let i = 0; i < 31; i++) await q("insert into prive.bezoeken(dag, pad, bron, aantal) values ('2026-12-15', $1, 'direct', 5)", ['/p' + i + '.html']);
  await tel({ actie: 'tel', p: '/klik/zeldzaam', b: 'direct' });
  const k2 = await ouder('b2', { actie: 'beheer_statistiek', dagen: 30 });
  ok(k2.perPad.length === 30 && k2.perKlik.some(x => x.pad === '/klik/zeldzaam'), 'overzicht: klikken vallen niet weg buiten de 30 paginas');
  const w0 = await ouder('b2', { actie: 'beheer_statistiek', week: 0 });
  ok(w0.van === '2026-12-14' && w0.tot === '2026-12-20' && w0.week === 0, 'overzicht: deze week loopt van maandag tot en met zondag');
  const w1 = await ouder('b2', { actie: 'beheer_statistiek', week: 1 });
  ok(w1.van === '2026-12-07' && w1.tot === '2026-12-13', 'overzicht: vorige week');
  ok(w0.totaal + w1.totaal <= k2.totaal && w0.perKlik.length === 2, 'overzicht: weektotalen passen in het totaal, klikken ook per week');
  ok((await ouder('b2', { actie: 'beheer_statistiek', week: 99 })).week === 12, 'overzicht: hooguit 12 weken terug'); }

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
  const J = { i: true };
  ok((await stand(1, { rwt: J, ak: J })).ok, 'groepstand: opgeslagen');
  ok((await stand(1, { rwt: J })).ok && (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 2, 'groepstand: zelfde student wordt bijgewerkt, niet dubbel geteld');
  const kolommen = Object.keys((await q('select * from prive.pabo_groepstand'))[0]).sort().join();
  ok(kolommen === 'dag,groep_id,instap,sinds,student,toets', 'groepstand: per toets alleen dat de student oefent (geen kleur of scores), geen naam, account, apparaat of tijdstip');
  ok((await stand(2, { rwt: { k: 2, i: true } })).http === 400 && (await stand(2, { xx: J })).http === 400 && (await stand(2, { rwt: { i: false } })).http === 400
    && (await stand(2, { rwt: { i: true, sc: [90, 85, 80, 95] } })).http === 400 && (await tel({ actie: 'pabo-groepstand', code: G, st: 'kort', s: { rwt: J } })).http === 400, 'groepstand: alleen "oefent"; kleuren en scores worden geweigerd');
  ok((await tel({ actie: 'pabo-groepstand', code: 'AAAA-BBBB', st: st(3), s: { rwt: J } })).http === 400, 'groepstand: alleen met een bestaande groepscode');
  ok((await stand(2, { constructor: J })).http === 400 && (await stand(2, { toString: J })).http === 400 && (await stand(2, { __proto__: J })).http === 400, 'groepstand: rare toetsnamen geven een nette 400, geen 500');
  let o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.ok && o1.toetsen.every(t => !t.genoeg) && o1.min === 20, 'overzicht: onder de 20 studenten geen aantallen');
  ok((await tel({ actie: 'pabo-groepsoverzicht', code: G })).http === 400, 'overzicht: groepscode geeft geen overzicht');
  const alleVoor = (await q("select count(*)::int as n from prive.pogingen where sleutel = 'pabooverzicht:alle'"))[0].n;
  await tel({ actie: 'pabo-groepsoverzicht', code: 'AAAA-BBBB' });
  ok((await q("select count(*)::int as n from prive.pogingen where sleutel = 'pabooverzicht:alle'"))[0].n === alleVoor, 'rem: een foute code telt niet mee in de limiet voor iedereen (keuring N5)');
  let mee = 0; for (let i = 2; i <= 32; i++) if ((await stand(i, i <= 12 ? { rwt: J, gs: J } : { rwt: J })).ok) mee++;
  ok(mee === 31, 'groep: een klas van 32 kan op één dag meedoen (keuring N7)');
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.toetsen.every(t => !t.genoeg), 'overzicht: zelfde week, zelfde overzicht (hooguit één keer per week opnieuw berekend)');
  dag(7);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  const rwt = o1.toetsen.find(t => t.toets === 'rwt'), gs = o1.toetsen.find(t => t.toets === 'gs');
  ok(rwt.genoeg && rwt.n === 30 && Object.keys(rwt).sort().join() === 'genoeg,n,toets', 'overzicht: per toets alleen het aantal actieve studenten, op tientallen; geen kleuren, scores of verdeling');
  ok(!gs.genoeg && !JSON.stringify(o1).includes('st01') && Object.keys(o1).sort().join() === 'actief,berekend,groep,http,min,ok,opleiding,toetsen,wacht', 'overzicht: minder dan 20 blijft leeg, verder niets dan aantallen');
  const weg = await tel({ actie: 'pabo-groepweg', code: G, st: st(10) });
  ok(weg.ok && weg.weg && (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n === 42, 'groep: wie stopt met delen, is meteen gewist');
  ok(Object.keys((await q('select vingers from prive.pabo_groepoverzicht'))[0].vingers).length === 0, 'overzicht: de momentopname bewaart niets per student (keuring N4)');
  for (let i = 40; i <= 41; i++) await stand(i, { rwt: J });
  dag(3);
  const vast = l => JSON.stringify(l.map(t => Object.keys(t).sort().map(k => [k, t[k]])));
  ok(vast((await tel({ actie: 'pabo-groepsoverzicht', code: D })).toetsen) === vast(o1.toetsen), 'overzicht: binnen een week verandert het niet, ook niet als studenten stoppen of starten');
  dag(5);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.toetsen.find(t => t.toets === 'rwt').genoeg === false && o1.berekend, 'overzicht: na een week opnieuw berekend; wie 14 dagen niet oefende, telt niet meer als actief');
  dag(200);
  o1 = await tel({ actie: 'pabo-groepsoverzicht', code: D });
  ok(o1.toetsen.every(t => !t.genoeg), 'overzicht: gegevens ouder dan 30 dagen tellen niet meer mee');
  dag(-215);
  await q("update prive.pabo_groepstand set dag = current_date - 40 where student = (select student from prive.pabo_groepstand limit 1)");
  await q("update prive.pabo_groepoverzicht set berekend = current_date - 8");
  await q("update prive.pabo_vraagtellingen set bijgewerkt = current_date - 2000 where toets = 'rwt'");
  const voor = (await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n;
  await q('select prive.pabo_opruimen()');
  ok((await q('select count(*)::int as n from prive.pabo_groepstand'))[0].n < voor, 'opruimen: elke nacht gaat alles ouder dan 30 dagen weg');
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
