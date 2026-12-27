// Op Niveau © 2026. Volgorde bij het live zetten (keuring 16, 26-12): de server zet oude gedeelde apparaatnummers om
// (hernoemTpa). Een app van vóór 26-12 zou dan lokaal het oude én het omgezette nummer optellen. Daarom eerst de zes vakken
// met de nieuwe app live (die kent tpaNaSync), dan pas de server. Dit script stopt het live zetten als een vak nog de oude
// app heeft. Kijkt naar de gebouwde app op de site zelf.
const SITES = ['rekenenopniveau.nl', 'taal-op-niveau.nl', 'engelsopniveau.nl', 'natuurentechniekopniveau.nl', 'burgerschapopniveau.nl', 'geschiedenisopniveau.nl'];
let oud = 0;
for (const s of SITES) {
  try {
    const html = await (await fetch(`https://${s}/?v=${Date.now()}`)).text(), b = (html.match(/app\.[0-9a-f]+\.js/) || [])[0];
    const js = b ? await (await fetch(`https://${s}/${b}`)).text() : '';
    const ok = js.includes('tpaNaSync'); if (!ok) oud++;
    console.log(`${ok ? '✓' : '✗'} ${s}: ${b || 'geen app gevonden'}${ok ? '' : ' (nog de app van vóór 26-12)'}`);
  } catch (e) { oud++; console.log(`✗ ${s}: niet bereikbaar (${e.message})`); }
}
if (oud) { console.error(`Eerst de vakken live zetten (${oud} van ${SITES.length} nog niet), dan de server.`); process.exit(1); }
console.log('Alle zes vakken hebben de nieuwe app: de server mag live.');
