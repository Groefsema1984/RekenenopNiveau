// Op Niveau © 2026. Kerndoelenkaart per school (kerndoelen-advies 24-12, punt 1): per groep en per kerndoel hoeveel
// leerlingen er minstens één leerdoel van oefenden, dit schooljaar, over alle apps samen. Alleen opgeteld per groep:
// er gaat niets per leerling naar het scherm.
//
// Kleine aantallen (keuring 16): een groep met minder dan MIN leerlingen krijgt een lege kolom, zonder groepstotaal.
// Een aantal x staat er alleen als x = 0, of als x en (totaal - x) allebei minstens MIN zijn. Anders staat er 'w'
// (weinig: 1 tot MIN-1 leerlingen) of 'b' (bijna allemaal: op MIN-1 of minder na). Zo is uit de kaart, ook met het
// groepstotaal en de andere cellen erbij, geen enkel klein aantal terug te rekenen.
import KAART from './kerndoelkaart.json' with { type: 'json' };
export const KD_MIN = 5;
// apps waarvan de voortgang per leerdoel te lezen is; de rest staat op de kaart als "nog niet geteld"
export const KD_APPS = ['rekenen', 'taal', 'engels', 'natuur', 'burgerschap', 'geschiedenis', 'topo'];
const MOTOR = new Set(['rekenen', 'taal', 'engels', 'natuur', 'burgerschap', 'geschiedenis']);
// begin van het schooljaar: 1 augustus (Nederlandse tijd is hier niet nodig: het gaat om de dag)
export function schooljaarStart(nu) { const d = new Date(nu); const j = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return Date.UTC(j, 7, 1); }
// leerdoelen die deze leerling in deze app oefende (sinds 'vanaf')
export function geoefend(app, staat, vanaf) {
  if (!staat || typeof staat !== 'object') return [];
  if (MOTOR.has(app)) return Object.entries(staat.ld && typeof staat.ld === 'object' ? staat.ld : {})
    .filter(([, x]) => x && (+x.n || 0) > 0 && (!(+x.l) || +x.l >= vanaf)).map(([id]) => id);
  if (app === 'topo') return [...new Set(Object.keys(staat.best && typeof staat.best === 'object' ? staat.best : {}).map(k => k.split(':')[0]))];
  return [];
}
// rijen: [{ leerling_id, klas_id, app, staat }], klassen: [{ id, naam, groep }]
export function kerndoelTelling(rijen, klassen, nu, kaart = KAART) {
  const vanaf = schooljaarStart(nu), perL = new Map();
  for (const r of rijen) {
    const k = kaart.app[r.app]; if (!k) continue;
    let s = perL.get(r.leerling_id); if (!s) perL.set(r.leerling_id, s = { klas: r.klas_id, codes: new Set() });
    for (const ld of geoefend(r.app, r.staat, vanaf)) for (const c of k[ld] || []) s.codes.add(c);
  }
  const groepen = klassen.map(kl => {
    const ll = [...perL.values()].filter(s => s.klas === kl.id), y = new Set(rijen.filter(r => r.klas_id === kl.id).map(r => r.leerling_id)).size;
    if (y < KD_MIN) return { naam: kl.naam, groep: kl.groep, klein: true };
    const tel = {};
    for (const s of ll) for (const c of s.codes) tel[c] = (tel[c] || 0) + 1;
    const cel = {};
    for (const c of Object.keys(kaart.codes)) { const x = tel[c] || 0; cel[c] = x === 0 ? 0 : x < KD_MIN ? 'w' : y - x < KD_MIN ? 'b' : x; }
    return { naam: kl.naam, groep: kl.groep, totaal: y, cel };
  });
  return {
    sinds: new Date(vanaf).toISOString().slice(0, 10), min: KD_MIN, apps: KD_APPS, leergebieden: kaart.leergebieden, wet: kaart.wet,
    kerndoelen: Object.fromEntries(Object.entries(kaart.codes).map(([c, v]) => [c, { t: v.t, ld: v.ld }])), groepen,
  };
}
