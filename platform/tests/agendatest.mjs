// Browsertest van de agenda-herinnering vóór een afschrijving (ouderportaal), met een nagebootste Supabase.
// Nodig: python3 -m http.server 8766 --directory platform/site. Met FOTO=<map> maakt hij ook schermafbeeldingen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const FOTO = process.env.FOTO, SB = 'https://test.supabase.co', CODE = 'OPN-K7QX-M4TB-9WHC';
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: '', aud: 'authenticated', role: 'authenticated' };
const CODES = { accountcode: 'ABCD-EFGH-JKMN-PQRS', reservecode: 'TUVW-XYZ2-3456-789A' };
const st = { acties: [], kinderen: [{ id: 'k0', bijnaam: 'Vos', groep: 'groep 5', aangemaakt: '2026-12-11' }], ab: null };
const prijzen = { proef: { bedrag: '0.01', dagen: 7 }, pakketten: { compleet: { maand: '7.95', jaar: '49.00' }, rekenen: { maand: '3.95', jaar: '29.00' } }, extra: {}, korting: [0, 0.2, 0.3, 0.4], aankopen: {} };
const status = () => ({ ok: true, abonnement: st.ab, toegang: { ok: true, tot: +new Date(st.ab.betaald_tot) + 7 * 864e5 },
  proefMogelijk: false, gratis: false, cadeau: null, cadeauGeweest: false, kinderen: st.kinderen.length, prijzen, aankopen: [], voorwaarden: '2026-12-30-gratis-maand' });

const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 420, height: 900 }, deviceScaleFactor: FOTO ? 2 : 1 });
const page = await ctx.newPage();
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('console', m => { if (m.type() === 'error' && /Content Security Policy/.test(m.text())) { fouten++; console.log('✗ CSP: ' + m.text()); } });
page.on('dialog', d => d.accept());
await page.route('https://www.mollie.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Mollie' }));
let CADEAU = true;   // config.js cadeau: true zet cadeau en agenda aan
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{},cadeau:${CADEAU},toon:['rekenen','taal','topo','engels','lezen','compleet']};` }));
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url()), body = r.request().postData();
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  const sessie = () => json({ access_token: 'h.' + Buffer.from(JSON.stringify({ sub: gebruiker.id, exp: 9999999999 })).toString('base64url') + '.s', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker });
  if (u.pathname === '/auth/v1/token') { const b = JSON.parse(body); gebruiker.email = b.email; return sessie(); }
  if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204 });
  if (u.pathname === '/functions/v1/ouder') {
    const d = JSON.parse(body); st.acties.push(d.actie);
    if (d.actie === 'cadeau_kopen') { st.koop = d; st.zonderInlog = !r.request().headers().authorization; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/cadeau', geheim: 'gz_' + 'a'.repeat(43) }); }
    if (d.actie === 'cadeau_ophalen') return json(st.betaald ? { ok: true, status: 'betaald', bedrag: '49.00', code: CODE, geldigTot: '2027-12-11T05:00:00Z', ingewisseld: false, herroepenTot: '2026-12-25T05:00:00Z' } : { ok: true, status: 'open' });
    if (d.actie === 'account_maken') return json(Object.assign({ ok: true }, CODES));
    if (d.actie === 'kind_toevoegen') { st.kinderen.push({ id: 'k0', bijnaam: d.bijnaam, groep: d.groep, aangemaakt: new Date().toISOString() }); return json({ ok: true }); }
    if (d.actie === 'cadeau_inwisselen') { st.inwissel = d; st.cadeau = { tot: '2027-12-11T05:00:00Z', kinderen: 1 }; return json({ ok: true, cadeau: st.cadeau }); }
    if (d.actie === 'status') return json(status());
    if (d.actie === 'weekoverzicht') return json({ ok: true, kinderen: [] });
    if (d.actie === 'koppellinks') return json({ ok: true, verloopt: Date.now() + 6048e5, kinderen: [] });
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') return json(st.kinderen);
  if (u.pathname === '/rest/v1/voortgang' || u.pathname === '/rest/v1/apparaten') return json([]);
  return json({ message: 'niet nagebootst' }, 404);
});
const foto = async (naam, sel) => { if (FOTO) await page.locator(sel).screenshot({ path: `${FOTO}/${naam}.png` }); };
const dag = n => new Date(Date.now() + n * 864e5);
const lokaal = d => '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
async function laadMet(ab) {
  st.ab = ab;
  await page.goto('http://127.0.0.1:8766/account.html');
  await page.waitForSelector('#acode:visible, #abonnement .status');
  if (await page.isVisible('#acode')) { await page.fill('#acode', CODES.accountcode); await page.click('#fAccount button[type=submit]'); }
  await page.waitForSelector('#abonnement .status');
}
async function bestand() {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#agendaKnop')]);
  const fs = await import('node:fs'); return { naam: dl.suggestedFilename(), inhoud: fs.readFileSync(await dl.path(), 'utf8') };
}
try {
  // gratis week: herinnering 2 dagen voor het einde
  const eind = dag(6);
  await laadMet({ pakket: 'compleet', extra: [], plan: 'maand', status: 'proef', proef_eind: eind.toISOString(), betaald_tot: eind.toISOString(), bedrag: '7.95' });
  ok(await page.isVisible('#agendaKnop'), 'proefweek: knop "Zet een herinnering in mijn agenda"');
  await foto('6-agenda-proefweek', '#abonnement');
  let b = await bestand();
  if (process.env.TOON) console.log(b.inhoud);
  const r = b.inhoud.replace(/\r\n /g, '');
  ok(b.naam === 'op-niveau-herinnering.ics' && /^BEGIN:VCALENDAR\r\n/.test(b.inhoud) && /END:VCALENDAR\r\n$/.test(b.inhoud), 'agendabestand .ics met CRLF');
  ok(r.includes('DTSTART;VALUE=DATE:' + lokaal(dag(4))), 'afspraak 2 dagen vóór het einde van de gratis week');
  ok(r.includes('€7\\,95 per maand') && r.includes('gratis week stopt') && r.includes('TRIGGER:PT9H'), 'met bedrag, uitleg en een melding om 9 uur');
  ok(b.inhoud.split('\r\n').every(l => l.length <= 75), 'regels gevouwen (hooguit 75 tekens)');
  ok(!/Vos|groep 5|ABCD/.test(r), 'geen bijnaam of accountcode in het bestand');
  // jaarabonnement: herinnering vóór de verlenging; maandabonnement: geen knop
  await laadMet({ pakket: 'compleet', extra: [], plan: 'jaar', status: 'actief', betaald_tot: dag(200).toISOString(), bedrag: '49.00' });
  const t = (await page.textContent('#abonnement')).replace(/\s+/g, ' ');
  ok(t.includes('Volgende afschrijving: €49') && await page.isVisible('#agendaKnop'), 'jaar: "Volgende afschrijving: €49" en de knop');
  b = await bestand();
  ok(b.inhoud.replace(/\r\n /g, '').includes('DTSTART;VALUE=DATE:' + lokaal(dag(198))) && b.inhoud.includes('verlengd'), 'jaar: afspraak 2 dagen vóór de verlenging');
  await laadMet({ pakket: 'rekenen', extra: [], plan: 'maand', status: 'actief', betaald_tot: dag(20).toISOString(), bedrag: '3.95' });
  ok(!(await page.$('#agendaKnop')) && (await page.textContent('#abonnement')).includes('Volgende afschrijving: €3,95'), 'maand: wel de volgende afschrijving, geen agendaknop');
  // zonder cadeau: true in config.js (zo staat op-niveau.nl tot Sander akkoord geeft): geen knop, geen cadeauvak, oude tekst
  CADEAU = false;
  await laadMet({ pakket: 'compleet', extra: [], plan: 'jaar', status: 'actief', betaald_tot: dag(200).toISOString(), bedrag: '49.00' });
  const t0 = await page.textContent('#abonnement');
  ok(!(await page.$('#agendaKnop')) && !(await page.$('#cadeauVak')) && !t0.includes('Volgende afschrijving') && t0.includes('(€49 per jaar)'), 'zonder cadeau in config: geen agendaknop, geen cadeauvak, oude tekst');
} catch (e) { fouten++; console.log('✗ ' + e.message); }
await browser.close();
console.log(`\nAgenda-herinnering: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
