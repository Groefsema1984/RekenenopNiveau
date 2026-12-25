// Op Niveau © 2026. Kerndoelenkaart per school (kerndoelen-advies 24-12, punt 1): per groep en per kerndoel hoeveel
// leerlingen er minstens één leerdoel van oefenden, dit schooljaar, over alle apps samen. Alleen opgeteld per groep:
// er gaat niets per leerling naar het scherm.
//
// Kleine aantallen (keuring 16): een groep met minder dan MIN leerlingen krijgt een lege kolom, zonder groepstotaal.
// Een cel is nooit een exact aantal, behalve 0, en hangt niet af van de groepsgrootte (keuring 16, K5 r2: met een
// grens die van y afhangt, zoals "op minder dan 5 na allemaal", kun je met drie cellen alsnog een exact aantal
// terugrekenen). De cel is:
//   0          niemand
//   'w'        weinig: 1 tot MIN-1 leerlingen
//   [lo, hi]   een vaste klasse van MIN breed: [5, 9], [10, 14], [15, 19] ... (hi kan boven het groepstotaal liggen)
import KAART from './kerndoelkaart.json' with { type: 'json' };
export const KD_MIN = 5;
// apps waarvan de voortgang per leerdoel te lezen is; de rest staat op de kaart als "nog niet geteld"
export const KD_APPS = ['rekenen', 'taal', 'engels', 'natuur', 'burgerschap', 'geschiedenis', 'topo', 'digitaal'];
const MOTOR = new Set(['rekenen', 'taal', 'engels', 'natuur', 'burgerschap', 'geschiedenis']);
// begin van het schooljaar: 1 augustus (Nederlandse tijd is hier niet nodig: het gaat om de dag)
export function schooljaarStart(nu) { const d = new Date(nu); const j = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return Date.UTC(j, 7, 1); }
// leerdoelen die deze leerling in deze app oefende, dit schooljaar (keuring 16, K13)
export function geoefend(app, staat, vanaf) {
  if (!staat || typeof staat !== 'object') return [];
  // motor: alleen leerdoelen met een datum (l) in dit schooljaar; zonder datum weten we niet wanneer
  if (MOTOR.has(app)) return Object.entries(staat.ld && typeof staat.ld === 'object' ? staat.ld : {})
    .filter(([, x]) => x && (+x.n || 0) > 0 && +x.l >= vanaf).map(([id]) => id);
  // Digitaal: zelfde ld als de motor; vragen uit de niveautoets zetten alleen u (thread 28), dan geldt u als datum
  if (app === 'digitaal') return Object.entries(staat.ld && typeof staat.ld === 'object' ? staat.ld : {})
    .filter(([, x]) => x && (+x.n || 0) > 0 && (+x.l || +x.u || 0) >= vanaf).map(([id]) => id);
  // Topo bewaart per set geen datum: tel de geoefende sets alleen als de leerling dit schooljaar Topo gebruikte
  if (app === 'topo') {
    const dag = new Date(vanaf).toISOString().slice(0, 10), tijd = staat.tijd && typeof staat.tijd === 'object' ? staat.tijd : {};
    if (!Object.entries(tijd).some(([d, s]) => d >= dag && (+s || 0) > 0)) return [];
    return [...new Set(Object.keys(staat.best && typeof staat.best === 'object' ? staat.best : {}).map(k => k.split(':')[0]))];
  }
  return [];
}
export function kdCelWaarde(x) {
  if (x === 0) return 0;
  if (x < KD_MIN) return 'w';
  const lo = Math.floor(x / KD_MIN) * KD_MIN;
  return [lo, lo + KD_MIN - 1];
}
// rijen: [{ leerling_id, klas_id, app, staat }], klassen: [{ id, naam, groep }], geteld: apps van de school die meetellen
export function kerndoelTelling(rijen, klassen, nu, geteld = KD_APPS, kaart = KAART) {
  const vanaf = schooljaarStart(nu), perL = new Map(), tellen = new Set(geteld.filter(a => KD_APPS.includes(a)));
  for (const r of rijen) {
    let s = perL.get(r.leerling_id); if (!s) perL.set(r.leerling_id, s = { klas: r.klas_id, codes: new Set() });
    const k = tellen.has(r.app) && kaart.app[r.app]; if (!k) continue;
    for (const ld of geoefend(r.app, r.staat, vanaf)) for (const c of k[ld] || []) s.codes.add(c);
  }
  const groepen = klassen.map(kl => {
    const ll = [...perL.values()].filter(s => s.klas === kl.id), y = ll.length;
    if (y < KD_MIN) return { naam: kl.naam, groep: kl.groep, klein: true };
    const tel = {};
    for (const s of ll) for (const c of s.codes) tel[c] = (tel[c] || 0) + 1;
    const cel = {};
    for (const c of Object.keys(kaart.codes)) cel[c] = kdCelWaarde(tel[c] || 0);
    return { naam: kl.naam, groep: kl.groep, totaal: y, cel };
  });
  const lijst = [...tellen];
  return {
    sinds: new Date(vanaf).toISOString().slice(0, 10), min: KD_MIN, apps: KD_APPS, geteld: lijst,
    leergebieden: kaart.leergebieden, wet: kaart.wet, nietIn: kaart.nietIn || [],
    uitleg: { topo: 'Topo telt de sets die een leerling ooit oefende, als die leerling dit schooljaar Topo gebruikte.' },
    kerndoelen: Object.fromEntries(Object.entries(kaart.codes).map(([c, v]) => {
      const apps = Object.keys(v.apps || {});
      return [c, { t: v.t, ld: v.ld, apps, ldGeteld: apps.filter(a => tellen.has(a)).reduce((n, a) => n + v.apps[a], 0) }];
    })),
    groepen,
  };
}
