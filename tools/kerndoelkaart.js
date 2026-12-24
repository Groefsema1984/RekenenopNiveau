// Op Niveau © 2026. Maakt platform/supabase/functions/_shared/kerndoelkaart.json: voor de kerndoelenkaart per school
// (kerndoelen-advies 24-12, punt 1) per app de leerdoelen met hun kerndoelen in één codeformaat, en per kerndoel de tekst.
// Gebruik: node tools/kerndoelkaart.js rekenen=kerndoelen/koppeling.json taal=<pad naar koppeling.json van Taal> ...
// CI: node tools/kerndoelkaart.js --controle rekenen=kerndoelen/koppeling.json (kijkt alleen de opgegeven apps na).
//
// Eén codeformaat: LG-PO-nrX of LG-VO-nrX, met het leergebied ervoor:
//   NL Nederlands · RW rekenen-wiskunde · BU burgerschap · DG digitale geletterdheid · MM mens en maatschappij
//   MN mens en natuur · EN Engels/moderne vreemde talen · KC kunst en cultuur · BS bewegen en sport
// Een code zonder leergebied (PO-10A) krijgt het leergebied van de app. Verkeer gebruikt daarnaast nog de oude
// kerndoelnummers van 2006 (PO-35): die tellen niet mee, want de kaart volgt de nieuwe nummering.
const fs = require('fs'), path = require('path');
const STANDAARD = { rekenen: 'RW', taal: 'NL', lezen: 'NL', natuur: 'MN', topo: 'MM', geschiedenis: 'MM', burgerschap: 'BU', engels: 'EN', verkeer: null };
const LEERGEBIED = { NL: 'Nederlands', RW: 'Rekenen en wiskunde', BU: 'Burgerschap', DG: 'Digitale geletterdheid', MM: 'Mens en maatschappij',
  MN: 'Mens en natuur', EN: 'Engels', KC: 'Kunst en cultuur', BS: 'Bewegen en sport' };
// wet sinds 1-8-2026 (Stb. 2026, 198); de rest zijn conceptkerndoelen (SLO 2025), beoogd vanaf 1-8-2027
const WET = ['NL', 'RW'];
const CODE = /^(?:([A-Z]{2})-)?(PO|VO)-(\d{1,2}[A-Z]?)$/;
function normaal(app, c) {
  const m = CODE.exec(String(c).trim()); if (!m) return null;
  const lg = m[1] || STANDAARD[app]; if (!lg || !LEERGEBIED[lg]) return null;
  if (!m[1] && app === 'verkeer') return null;   // oude nummering (2006)
  if (!/[A-Z]$/.test(m[3])) return null;           // nieuwe kerndoelen hebben altijd een letter (10A, 28E)
  return lg + '-' + m[2] + '-' + m[3];
}
// "Burgerschap po 20A: redeneert ..." en "Onderbouw 35B: begrijpt ..." -> alleen de omschrijving
const schoneTekst = t => String(t || '').replace(/^[^:]{0,60}?\b\d{1,2}[A-Z]\s*:\s*/, '').replace(/\s+/g, ' ').trim();
// kerndoelen die in geen enkele koppeling een tekst hebben (korte omschrijving, zoals in het kerndoelen-advies)
const EXTRA_TEKST = { 'MM-PO-28E': 'veilig en verantwoord deelnemen aan het verkeer' };

function maak(invoer) {
  const uit = { versie: 1, leergebieden: LEERGEBIED, wet: WET, codes: {}, app: {} }, fouten = [];
  for (const [app, bestand] of invoer) {
    if (!(app in STANDAARD)) { fouten.push('onbekende app ' + app); continue; }
    const k = JSON.parse(fs.readFileSync(bestand, 'utf8')), tekst = Object.assign({}, k.kerndoelen || {}, k.codes || {});
    for (const [c, t] of Object.entries(tekst)) { const n = normaal(app, c); if (n && !uit.codes[n]) uit.codes[n] = { t: schoneTekst(typeof t === 'string' ? t : t && (t.tekst || t.naam)) }; }
    const per = {};
    for (const [id, m] of Object.entries(k.leerdoelen || {})) {
      const kd = Array.isArray(m) ? m : (m && m.kd) || [];
      const codes = [...new Set(kd.map(c => normaal(app, c)).filter(Boolean))].sort();
      if (codes.length) per[id] = codes;
      for (const c of codes) if (!uit.codes[c]) uit.codes[c] = { t: '' };
    }
    uit.app[app] = per;
  }
  for (const [c, t] of Object.entries(EXTRA_TEKST)) if (uit.codes[c] && !uit.codes[c].t) uit.codes[c].t = t;
  for (const v of Object.values(uit.codes)) v.ld = 0;
  // per kerndoel het aantal leerdoelen in Op Niveau (over alle apps)
  for (const per of Object.values(uit.app)) for (const codes of Object.values(per)) for (const c of codes) uit.codes[c].ld = (uit.codes[c].ld || 0) + 1;
  uit.codes = Object.fromEntries(Object.entries(uit.codes).sort(([a], [b]) => a.localeCompare(b, 'nl', { numeric: true })));
  return { uit, fouten };
}
module.exports = { normaal, maak };
if (require.main === module) {
  const controle = process.argv.includes('--controle');
  const invoer = process.argv.slice(2).filter(a => a !== '--controle').map(a => a.split('='));
  const { uit, fouten } = maak(invoer);
  if (fouten.length) { console.log(fouten.join('\n')); process.exit(1); }
  const doel = path.join(__dirname, '..', 'platform', 'supabase', 'functions', '_shared', 'kerndoelkaart.json');
  if (controle) {
    const oud = JSON.parse(fs.readFileSync(doel, 'utf8'));
    const mis = Object.keys(uit.app).filter(a => JSON.stringify(oud.app[a]) !== JSON.stringify(uit.app[a]));
    const geenTekst = Object.keys(oud.codes).filter(c => !oud.codes[c].t);
    if (mis.length) { console.log('kerndoelkaart.json is verouderd voor: ' + mis.join(', ') + '. Draai: node tools/kerndoelkaart.js rekenen=kerndoelen/koppeling.json taal=... (alle apps)'); process.exit(1); }
    console.log('kerndoelkaart.json klopt (' + Object.keys(uit.app).join(', ') + '); ' + Object.keys(oud.codes).length + ' kerndoelen, zonder tekst: ' + (geenTekst.join(', ') || 'geen'));
    process.exit(0);
  }
  fs.writeFileSync(doel, JSON.stringify(uit) + '\n');
  for (const [a, per] of Object.entries(uit.app)) console.log(a.padEnd(13), Object.keys(per).length + ' leerdoelen gekoppeld');
  console.log(Object.keys(uit.codes).length + ' kerndoelen; zonder tekst: ' + (Object.keys(uit.codes).filter(c => !uit.codes[c].t).join(', ') || 'geen'));
}
