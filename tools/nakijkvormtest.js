// Nakijken per vorm in de echte app (keuring 25-12): open, faded2 en sab tellen een goed antwoord goed en bewaren wat
// het kind typte; bij een getalvraag telt het getal in woorden ook (vijf = 5). Draai met een server: POORT=8765 node tools/nakijkvormtest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
let fouten = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fouten++ };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { window.TON_ENDPOINT = ''; if (!localStorage.getItem('rekenvel-v1')) localStorage.setItem('rekenvel-v1', JSON.stringify({ id: 'T1', code: 'X', naam: 'Test', klas: 'groep 6', niv: 4, max: 4, ver: 2, ld: {}, dom: {}, fb: {}, toetsen: [], diplomas: {}, badges: [], dag: {}, week: {}, tijd: 0, upd: Date.now() })) });
  await c.route(/unsplash|script\.google|supabase/, r => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${POORT}/index.html`); await p.waitForTimeout(900);
  const r = await p.evaluate(() => {
    const uit = {}, zoek = (vorm, extra) => { for (const id of Object.keys(LD)) { const ld = LD[id]; if (vorm === 'faded2' && !ld.stappen) continue; if (vorm === 'sab' && !ld.sab) continue;
      for (let s = 1; s < 40; s++) { try { const it = maakItem(id, { vorm, seed: s * 7919 + 3, trede: 3 }); if (it.vorm === vorm && (!extra || extra(it))) return it } catch (e) { } } } return null };
    const doe = (it, zet) => { startOefen({ modus: 'ld', ld: it.ld, niv: LD[it.ld].niv }); toonItem(it); zet(it); indienen(true); return { goed: !!(Q.res && Q.res.goed), gegeven: Q.res && Q.res.gegeven } };
    const typ = w => { const a = document.querySelector('#antw'); if (a) a.value = w; const e = document.querySelector('#eenh'); if (e && Q.it.eenheid) e.value = Q.it.eenheid };
    let it = zoek('open', x => !x.eenheden); uit.open = it && doe(it, x => typ(String(x.antw).replace('.', ',')));
    it = zoek('open', x => !x.eenheden && x.antw === 5 && !GETAL_IN_LETTERS.test(String(x.vraag || ''))); uit.vijf = it && doe(it, () => typ('vijf'));
    it = zoek('open', x => !x.eenheden && x.antw === 5); uit.zes = it && doe(it, () => typ('zes'));
    it = zoek('faded2'); uit.faded2 = it && doe(it, x => typ(String(x.stappen[x.leeg][1]).replace('.', ',')));
    it = zoek('sab'); uit.sab = it && doe(it, x => { Q.sabStap = x.sab.fout; typ(String(x.sab.juist).replace('.', ',')) });
    return uit });
  ok(r.open && r.open.goed && r.open.gegeven, 'open: goed antwoord telt goed en wordt bewaard');
  ok(!r.vijf || r.vijf.goed, 'open: "vijf" telt goed bij antwoord 5' + (r.vijf ? '' : ' (geen vraag met antwoord 5 gevonden)'));
  ok(!r.zes || !r.zes.goed, 'open: "zes" blijft fout bij antwoord 5');
  ok(r.faded2 && r.faded2.goed && r.faded2.gegeven, 'faded2: goede tussenstap telt goed en wordt bewaard');
  ok(r.sab && r.sab.goed && /^stap \d+: /.test(r.sab.gegeven || ''), 'sab: juiste stap en verbetering tellen goed');
  ok(!errs.length, 'geen fouten op de pagina' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Nakijken per vorm werkt'); process.exit(fouten ? 1 : 0);
})();
