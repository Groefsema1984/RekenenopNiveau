// Rekenen op Niveau © 2026 Op Niveau. Browsertest: de kerndoelenkaart staat in het kwaliteitsdashboard (tab Kerndoelen, demo)
// en in het docentdashboard (Alle vakken, server nagebootst). Alleen getallen per groep, geen namen, voorzichtige wettekst.
// Start eerst: python3 -m http.server 8765 (of POORT=...), dan: node tools/kerndoelkaartplaatstest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
let fouten = 0; const ok = (v, t) => { if (!v) { fouten++; console.log('✗ ' + t) } else console.log('✓ ' + t) };
(async () => {
  const b = await chromium.launch();
  { const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const err = []; p.on('pageerror', e => err.push(e.message));
    await p.goto(`http://127.0.0.1:${POORT}/kwaliteit/?demo#kerndoelen`); await p.waitForTimeout(500);
    if (!(await p.isVisible('#tabs [data-tab="kerndoelen"]'))) { await p.fill('#code', 'demo').catch(() => {}); await p.keyboard.press('Enter').catch(() => {}); await p.waitForTimeout(400) }
    await p.click('#tabs [data-tab="kerndoelen"]'); await p.waitForTimeout(400);
    const t = await p.locator('#inhoud').innerText();
    ok(await p.locator('#inhoud .kdkaart table').count() === 1, 'kwaliteitsdashboard: tab Kerndoelen toont de kaart');
    ok(/Zie per kerndoel waar uw groepen staan/.test(t) && /geen toets en geen oordeel/.test(t), 'kwaliteitsdashboard: uitleg met "geen toets en geen oordeel"');
    ok(/wet sinds 1-8-2026/.test(t) && /conceptkerndoelen \(SLO 2025\)/.test(t), 'kwaliteitsdashboard: wet (NL/RW) en concept (rest) apart genoemd');
    ok(!/-VO-|VO \d/.test(t), 'basisschool: geen vo-kerndoelen');
    ok(!/undefined|NaN|\[object/.test(t) && !/geslaagd|€/.test(t), 'kwaliteitsdashboard: geen rare waarden, geen "geslaagd", geen prijs');
    const cellen = await p.$$eval('#inhoud .kdkaart tbody td:not(:first-child)', e => e.map(x => x.innerText.trim()));
    ok(cellen.length > 50 && cellen.every(c => /^(|–|0|op minder dan 5 na allemaal|5 of meer|nog niet geteld|\d+ van \d+|\d+ tot \d+ van \d+)$/.test(c)), 'cellen alleen aantallen per groep (' + cellen.length + ')');
    ok(!err.length, 'kwaliteitsdashboard: geen paginafouten ' + err.join(' | ')); await p.close() }
  { const p = await b.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); const vragen = [];
    await p.route('**/functions/v1/school**', r => { const d = JSON.parse(r.request().postData() || '{}'); vragen.push(d.actie);
      const j = d.actie === 'ik' ? { ok: true, school: { naam: 'Testschool' }, rol: 'docent', apps: ['rekenen'] }
        : d.actie === 'dossier' ? { ok: true, klassen: ['Groep 7A'], leerlingen: [] }
        : d.actie === 'kerndoelkaart' ? { ok: true, sinds: '2026-08-01', min: 5, apps: ['rekenen'], leergebieden: { RW: 'Rekenen en wiskunde', MN: 'Mens en natuur', MM: 'Mens en maatschappij', KC: 'Kunst en cultuur' }, wet: ['RW'],
            geteld: ['rekenen', 'topo'], nietIn: ['KC'], uitleg: { topo: 'Topo: sets ooit geoefend.' }, kerndoelen: { 'RW-PO-10A': { t: 'getallen', ld: 12, apps: ['rekenen'] }, 'MM-PO-28E': { t: 'verkeer', ld: 27, apps: ['verkeer'] }, 'RW-PO-12A': { t: 'meten', ld: 4, apps: ['rekenen'] }, 'RW-PO-13A': { t: 'meetkunde', ld: 4, apps: ['rekenen'] }, 'MN-PO-29A': { t: 'natuur', ld: 0 }, 'RW-VO-11A': { t: 'vo', ld: 3 } },
            groepen: [{ naam: 'Groep 7A', groep: 'groep 7', totaal: 24, cel: { 'RW-PO-10A': [15, 19], 'RW-PO-12A': 'w', 'RW-PO-13A': 'b' } }] } : { ok: true };
      r.fulfill({ contentType: 'application/json', body: JSON.stringify(j) }) });
    await p.goto(`http://127.0.0.1:${POORT}/index.html`); await p.waitForTimeout(700);
    await p.evaluate(async () => { DOC.srv = SCHOLENPLATFORM; DOC.code = 'TS-D-TEST'; DOC.klas = ''; DOC.data = { klassen: ['Groep 7A'], leerlingen: [], topfouten: [], klasinst: {} }; go('docent');
      if (!document.getElementById('dossierKaart')) document.body.insertAdjacentHTML('beforeend', '<div id="dossierKaart"></div>'); S = S || {}; S.srv = DOC.srv; await laadDossier() });
    await p.waitForTimeout(300);
    const t = await p.locator('#dossierKaart').innerText().catch(() => '');
    ok(vragen.includes('kerndoelkaart'), 'docentdashboard: vraagt de kerndoelenkaart op met de docentcode');
    ok(/Kerndoelenkaart/.test(t) && /15 tot 19 van 24/.test(t) && /nog niet in Op Niveau/.test(t), 'docentdashboard: kaart met "15 tot 19 van 24" (klassen van 5) en grijze rij');
    ok(/nog niet geteld \(Verkeer\)/.test(t) && /op minder dan 5 na allemaal/.test(t) && !/bijna allemaal|minder dan 5\b(?! na)/.test(t.replace(/Bij minder dan 5 leerlingen/g,'')) && /Geteld: Rekenen, Topo\. Topo: sets ooit geoefend\./.test(t) && /Kunst en cultuur: nog niet in Op Niveau/.test(t), 'docentdashboard: niet-getelde vakken als "nog niet geteld" (nooit 0), labels bij kleine aantallen, Geteld = vakken van de school');
    ok(/geen toets en geen oordeel/.test(t) && /Stb\. 2026, 198/.test(t), 'docentdashboard: uitleg en wetsbron in de kaart');
    ok(!/VO 11A/.test(t), 'docentdashboard: basisschoolgroep krijgt geen vo-kerndoel');
    ok(!err.length, 'docentdashboard: geen paginafouten ' + err.join(' | ')); await p.close() }
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'kerndoelkaartplaatstest: alles goed'); process.exit(fouten ? 1 : 0);
})();
