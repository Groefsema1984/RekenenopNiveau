// Test kwaliteitsdashboard (kwaliteit/): alle onderdelen tekenen zonder fouten, downloads bevatten geen namen.
// Verwacht een webserver op poort 8765 in de hoofdmap (zie .github/workflows/controle.yml).
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const fouten = []; p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text()) });
  const mis = (x, t) => { if (!x) { console.error('FOUT: ' + t); process.exitCode = 1 } };
  await p.goto('http://127.0.0.1:8765/kwaliteit/?demo#overzicht');
  for (const t of ['overzicht', 'groepen', 'leerlingen', 'denkfouten', 'effect', 'bestuur', 'downloaden']) {
    await p.click(`#tabs [data-tab="${t}"]`);
    const h = await p.textContent('#inhoud h1'); mis(h && h.length > 3, 'geen kop op ' + t);
    mis(await p.$$eval('#inhoud', e => !/undefined|NaN|\[object/.test(e[0].innerText)), 'rare waarde op ' + t);
  }
  await p.click('#tabs [data-tab="leerlingen"]'); await p.click('tr.klik >> nth=1');
  { const t = await p.locator('main').innerText(); mis(/Oefent op niveau groep \d/.test(t) && /het leerjaar/.test(t) && !/1S gehaald|loopt achter/.test(t), 'leerlingen: niveau ten opzichte van het leerjaar ontbreekt of claimt te veel'); }
  { const r = await p.evaluate(() => [leerjaarTekst(6, 'groep 7'), leerjaarTekst(6, 'Plusgroep 1S groep 7-8'), leerjaarTekst(6, 'groep 8B')]);
    mis(/boven het leerjaar/.test(r[0]) && !/leerjaar/.test(r[1]) && /op het leerjaar/.test(r[2]), 'leerjaar: plusgroep of gemengde groep mag niet met één leerjaar vergeleken worden ' + JSON.stringify(r)); }
  mis(await p.isVisible('text=nummer 2'), 'leerlingdetail opent niet');
  await p.click('#tabs [data-tab="downloaden"]');
  for (const k of ['csvGroepen', 'csvLeerlingen', 'csvBestuur']) {
    const [d] = await Promise.all([p.waitForEvent('download'), p.click(`[data-actie="${k}"]`)]);
    const csv = fs.readFileSync(await d.path(), 'utf8');
    mis(csv.split('\n').length > 3, 'lege download ' + k);
    mis(!/naam|e-mail|geboorte/i.test(csv.split('\n')[0]), 'download ' + k + ' heeft een kolom met persoonsgegevens');
  }
  await p.click('#tabs [data-tab="effect"]');
  const eff = await p.textContent('#inhoud');
  mis(/Startmeting school/.test(eff) && !/Voormeting|nameting/.test(eff), 'voor en na: één term (startmeting en eindmeting)');
  mis(/geen vergelijkingsgroep/.test(eff) && !/Middelgroot|middelgroot effect/.test(eff), 'voor en na: eerlijk over effect (geen vergelijkingsgroep, geen effectclaim)');
  await p.click('#tabs [data-tab="groepen"]');
  mis(await p.isVisible('text=Groepsbespreking'), 'groepsbespreking ontbreekt');
  mis(await p.isVisible('.opvallend') && /Opvallend in/.test(await p.textContent('.opvallend h2')), 'kaart Opvallend per groep ontbreekt');
  mis((await p.$$('.opvallend li')).length <= 2, 'Opvallend: hooguit twee zinnen');
  await p.fill('textarea[data-bespreek="aanpak"]', 'Verlengde instructie breuken, nummers 3 en 7');
  await p.reload(); await p.click('#tabs [data-tab="groepen"]');
  mis((await p.inputValue('textarea[data-bespreek="aanpak"]')).includes('breuken'), 'groepsbespreking blijft niet bewaard op dit apparaat');
  // wisdatum: pas binnen 30 dagen een seintje bovenaan, met knop naar downloaden
  mis(!(await p.isVisible('.wisseintje')), 'seintje wissen zonder wisdatum');
  await p.evaluate(() => { KW.data.school.wissen_op = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10); KW.data.peildatum = Date.now(); kies('overzicht'); });
  mis(!(await p.isVisible('.wisseintje')), 'seintje wissen te vroeg (60 dagen vooraf)');
  await p.evaluate(() => { KW.data.school.wissen_op = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10); kies('overzicht'); });
  mis(await p.isVisible('.wisseintje') && /worden alle gegevens van Voorbeeldschool A gewist/.test(await p.textContent('.wisseintje')), 'geen seintje 20 dagen voor de wisdatum');
  await p.click('.wisseintje [data-actie="naarDownloaden"]');
  mis(/Download vóór die datum/.test(await p.textContent('.wisseintje')) && /Downloaden/.test(await p.textContent('.paginakop h1')), 'knop naar downloaden werkt niet');
  await p.setViewportSize({ width: 390, height: 800 }); await p.click('#tabs [data-tab="overzicht"]');
  mis(await p.evaluate(() => document.documentElement.scrollWidth <= 400), 'pagina breder dan telefoon');
  mis(!fouten.length, 'fouten in de console: ' + fouten.join(' | '));
  await b.close(); if (!process.exitCode) console.log('kwaliteitsdashboard: alles goed');
})();
