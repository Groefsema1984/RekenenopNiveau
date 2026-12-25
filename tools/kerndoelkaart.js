// Op Niveau © 2026. Maakt platform/supabase/functions/_shared/kerndoelkaart.json: voor de kerndoelenkaart per school
// (kerndoelen-advies 24-12, punt 1) per app de leerdoelen met hun kerndoelen in één codeformaat, en per kerndoel de tekst.
// Gebruik: node tools/kerndoelkaart.js --live            (haalt alle koppelingen van de live takken en schrijft de kaart)
//          node tools/kerndoelkaart.js --live --controle (CI: faalt als de kaart niet meer klopt met de live koppelingen)
//          node tools/kerndoelkaart.js rekenen=kerndoelen/koppeling.json taal=<pad> ... (zelf paden opgeven)
//
// Eén codeformaat: LG-PO-nrX of LG-VO-nrX, met het leergebied ervoor:
//   NL Nederlands · RW rekenen-wiskunde · BU burgerschap · DG digitale geletterdheid · MM mens en maatschappij
//   MN mens en natuur · EN Engels/moderne vreemde talen · KC kunst en cultuur · BS bewegen en sport
// Een code zonder leergebied (PO-10A) krijgt het leergebied van de app. Verkeer gebruikt daarnaast nog de oude
// kerndoelnummers van 2006 (PO-35): die tellen niet mee, want de kaart volgt de nieuwe nummering.
const fs = require('fs'), path = require('path');
const STANDAARD = { digitaal: 'DG', rekenen: 'RW', taal: 'NL', lezen: 'NL', natuur: 'MN', topo: 'MM', geschiedenis: 'MM', burgerschap: 'BU', engels: 'EN', verkeer: null };
const LEERGEBIED = { NL: 'Nederlands', RW: 'Rekenen en wiskunde', BU: 'Burgerschap', DG: 'Digitale geletterdheid', MM: 'Mens en maatschappij',
  MN: 'Mens en natuur', EN: 'Engels', KC: 'Kunst en cultuur', BS: 'Bewegen en sport' };
// wet sinds 1-8-2026 (Stb. 2026, 198); de rest zijn conceptkerndoelen (SLO 2025), beoogd vanaf 1-8-2027
const WET = ['NL', 'RW'];
const CODE = /^(?:([A-Z]{2})-)?(PO|VO)-(\d{1,2}[A-Z]?)$/;
// kerndoelen zonder subdoel (keuring 16, K12): alleen deze mogen zonder letter
const ZONDER_LETTER = new Set(['RW-VO-16']);
// normaal(app, c) -> code, of null als de code bewust niet meetelt (oude Verkeer-nummers), of { fout } als hij wegvalt
function normaal(app, c, alleenTekst = false) {
  const m = CODE.exec(String(c).trim());
  if (!m) return app === 'verkeer' ? null : { fout: 'onbekend codeformaat ' + c };   // Verkeer noemt ook VVN en CBR-AM: geen kerndoelen
  const lg = m[1] || STANDAARD[app];
  if (!m[1] && app === 'verkeer') return null;   // oude nummering (2006): telt bewust niet mee
  // Digitaal: klas 1-3 is nog dicht in de app (thread 28, 24-12). Die leerdoelen tellen niet, de kerndoelen staan er wel (grijs)
  if (app === 'digitaal' && m[2] === 'VO' && !alleenTekst) return null;
  if (!lg || !LEERGEBIED[lg]) return { fout: 'onbekend leergebied in ' + c };
  const code = lg + '-' + m[2] + '-' + m[3];
  if (!/[A-Z]$/.test(m[3]) && !ZONDER_LETTER.has(code)) return { fout: 'kerndoel zonder subdoel ' + c + ' (alleen ' + [...ZONDER_LETTER].join(', ') + ' mag zonder letter)' };
  return code;
}
// "Burgerschap po 20A: redeneert ..." en "Onderbouw 35B: begrijpt ..." -> alleen de omschrijving
// spelling volgens de Woordenlijst (taalcheck), ook als de koppeling van een vak het anders schrijft
const SPELLING = [[/\bonline identiteit/g, 'online-identiteit'], [/\s*\(samenvatting van SLO[^)]*\)/g, '']];
const schoneTekst = t => SPELLING.reduce((x, [r, v]) => x.replace(r, v), String(t || '').replace(/^[^:,]{0,60}?\b\d{1,2}[A-Z]\s*[:,]\s*/, '').replace(/\s+/g, ' ').trim());
// Kerndoelen die (nog) in geen enkele koppeling staan, zodat de gaten zichtbaar zijn als grijze rij (keuring 16, K11).
// Korte eigen omschrijving, zoals in het kerndoelen-advies van 24-12; geen letterlijke SLO-tekst.
const GAT_TEKST = {
  'MM-PO-25A': 'maatschappelijke verschijnselen analyseren, waarden en belangen benoemen', 'MM-PO-25B': 'maatschappelijke vraagstukken onderzoeken',
  'MM-PO-25C': 'de eigen schoolomgeving verkennen vanuit vier invalshoeken', 'MM-PO-28D': 'sociaal-emotionele ontwikkeling',
  'MM-PO-28E': 'veilig en verantwoord deelnemen aan het verkeer',
  'MM-VO-24A': 'maatschappelijke verschijnselen analyseren, waarden en belangen afwegen', 'MM-VO-24B': 'maatschappelijke vraagstukken onderzoeken',
  'MM-VO-24C': 'de eigen schoolomgeving verkennen vanuit vier invalshoeken', 'MM-VO-27A': 'het economisch systeem',
  'MM-VO-27B': 'economische keuzes en hun gevolgen', 'MM-VO-28D': 'sociaal-emotionele ontwikkeling',
  'RW-PO-17A': 'wiskundige attitude (vooral een taak van de school)', 'RW-PO-18B': 'rekenen-wiskunde gebruiken in andere leergebieden',
  'RW-VO-16': 'wiskundige attitude (vooral een taak van de school)', 'RW-VO-17B': 'wiskunde gebruiken in andere leergebieden',
};
// leergebieden waar Op Niveau (nog) niets voor heeft: de kaart noemt ze in één regel
const NIET_IN = ['KC', 'BS'];

function maak(invoer) {
  const uit = { versie: 2, leergebieden: LEERGEBIED, wet: WET, nietIn: NIET_IN, codes: {}, app: {} }, fouten = [];
  for (const [app, k] of invoer) {
    if (!(app in STANDAARD)) { fouten.push('onbekende app ' + app); continue; }
    const tekst = Object.assign({}, k.kerndoelen || {}, k.codes || {});
    for (const [c, t] of Object.entries(tekst)) {
      const n = normaal(app, c, true); if (n && n.fout) { fouten.push(app + ': ' + n.fout); continue; }
      if (n && !uit.codes[n]) uit.codes[n] = { t: schoneTekst(typeof t === 'string' ? t : t && (t.tekst || t.naam)) };
    }
    const per = {};
    for (const [id, m] of Object.entries(k.leerdoelen || {})) {
      const kd = Array.isArray(m) ? m : (m && m.kd) || [], codes = new Set();
      for (const c of kd) { const n = normaal(app, c); if (n && n.fout) fouten.push(app + ' ' + id + ': ' + n.fout); else if (n) codes.add(n); }
      if (codes.size) per[id] = [...codes].sort();
      for (const c of codes) if (!uit.codes[c]) uit.codes[c] = { t: '' };
    }
    uit.app[app] = per;
  }
  for (const [c, t] of Object.entries(GAT_TEKST)) { if (!uit.codes[c]) uit.codes[c] = { t }; else if (!uit.codes[c].t) uit.codes[c].t = t; }
  for (const v of Object.values(uit.codes)) { v.ld = 0; v.apps = {}; }
  // per kerndoel het aantal leerdoelen in Op Niveau, in totaal en per app (ook apps die nog niet geteld worden)
  for (const [app, per] of Object.entries(uit.app)) for (const codes of Object.values(per)) for (const c of codes) { uit.codes[c].ld++; uit.codes[c].apps[app] = (uit.codes[c].apps[app] || 0) + 1; }
  for (const [c, v] of Object.entries(uit.codes)) if (!v.t) fouten.push('geen tekst voor ' + c);
  uit.codes = Object.fromEntries(Object.entries(uit.codes).sort(([a], [b]) => a.localeCompare(b, 'nl', { numeric: true })));
  return { uit, fouten };
}
// de live takken van elke app (rekenen = deze repo). Bijwerken als de live tak van een vak verandert!
// Gevolg (bewust, keuring 16): verandert een vak zijn koppeling, dan wordt de CI van Rekenen rood tot de kaart opnieuw
// gemaakt is. Digitaal op Niveau is privé: daarvan staat een kopie in kerndoelen/digitaal-koppeling.json (thread 28
// geeft een seintje als die verandert; bron: DigitaalopNiveau, tak claude/project-thread-67un7x).
const LIVE = {
  taal: 'TaalopNiveau/main/kerndoelen/koppeling.json',
  lezen: 'doorsturen-op-niveau/claude/project-thread-alvmdi/begrijpend-lezen/kerndoelen/koppeling.json',
  engels: 'EngelsopNiveau/claude/project-thread-a78i1y/kerndoelen/koppeling.json',
  natuur: 'NatuurenTechniekopNiveau/claude/project-thread-gvue1c/kerndoelen/koppeling.json',
  burgerschap: 'BurgerschapopNiveau/claude/project-thread-d6aq73/kerndoelen/koppeling.json',
  geschiedenis: 'GeschiedenisopNiveau/claude/project-thread-g9x2xh/kerndoelen/koppeling.json',
  topo: 'TopoopNiveau/main/kerndoelen/koppeling.json',
  verkeer: 'VerkeeropNiveau/main/kerndoelen/koppeling.json',
};
async function haalLive() {
  const lees = b => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kerndoelen', b), 'utf8'));
  const uit = [['rekenen', lees('koppeling.json')], ['digitaal', lees('digitaal-koppeling.json')]];
  for (const [app, p] of Object.entries(LIVE)) {
    // GitHub raw geeft soms even 503: probeer het tot 5 keer, met steeds langer wachten
    let r, fout;
    for (let poging = 0; poging < 5; poging++) {
      if (poging) await new Promise(ok => setTimeout(ok, 2000 * 2 ** (poging - 1)));
      try { r = await fetch('https://raw.githubusercontent.com/Groefsema1984/' + p); if (r.ok) break; fout = r.status; }
      catch (e) { r = null; fout = e.message; }
    }
    if (!r || !r.ok) throw new Error('kan de koppeling van ' + app + ' niet ophalen (' + fout + ')');
    uit.push([app, await r.json()]);
  }
  return uit;
}
module.exports = { normaal, maak, LIVE };
if (require.main === module) (async () => {
  const arg = process.argv.slice(2), controle = arg.includes('--controle');
  const invoer = arg.includes('--live') ? await haalLive()
    : arg.filter(a => !a.startsWith('--')).map(a => { const [app, b] = a.split('='); return [app, JSON.parse(fs.readFileSync(b, 'utf8'))]; });
  const { uit, fouten } = maak(invoer);
  if (fouten.length) { console.log('Fouten in de koppelingen:\n' + fouten.join('\n')); process.exit(1); }
  const doel = path.join(__dirname, '..', 'platform', 'supabase', 'functions', '_shared', 'kerndoelkaart.json');
  if (controle) {
    const oud = JSON.parse(fs.readFileSync(doel, 'utf8'));
    const mis = Object.keys(uit.app).filter(a => JSON.stringify(oud.app[a]) !== JSON.stringify(uit.app[a]));
    const codesMis = JSON.stringify(oud.codes) !== JSON.stringify(uit.codes), rest = JSON.stringify({ ...oud, codes: 0, app: 0 }) !== JSON.stringify({ ...uit, codes: 0, app: 0 });
    if (mis.length || codesMis || rest) {
      console.log('kerndoelkaart.json is verouderd' + (mis.length ? ' voor: ' + mis.join(', ') : '') + (codesMis ? ' (kerndoelen of teksten)' : '') + '. Draai: node tools/kerndoelkaart.js --live');
      process.exit(1);
    }
    console.log('kerndoelkaart.json klopt met ' + Object.keys(uit.app).join(', ') + '; ' + Object.keys(uit.codes).length + ' kerndoelen');
    process.exit(0);
  }
  fs.writeFileSync(doel, JSON.stringify(uit) + '\n');
  for (const [a, per] of Object.entries(uit.app)) console.log(a.padEnd(13), Object.keys(per).length + ' leerdoelen gekoppeld');
  console.log(Object.keys(uit.codes).length + ' kerndoelen, waarvan ' + Object.values(uit.codes).filter(v => !v.ld).length + ' nog niet in Op Niveau');
})().catch(e => { console.log(e.message); process.exit(1); });
