// ===== Op Niveau-app: dit vak op het startscherm · © 2026 Op Niveau =====
// Voortgang die mee teruggaat naar het startscherm (alleen getallen) en hoe Slimme Start begint. Zie opnapp.js.
// n = niveau (1 t/m 12), p = hoe ver op weg in dat niveau (gemiddelde van de domeinen), d = procent per domein.
const OPN_VAK = {
  id: 'rekenen', naam: 'Rekenen',
  voortgang() {
    if (typeof S === 'undefined' || !S || !S.niv) return null;
    const d = DOMEINEN.map(x => domB(S.niv, x.id));
    return { n: S.niv, p: d.reduce((a, b) => a + b, 0) / d.length, d, h: this.teHerhalen() };
  },
  // h = hoeveel er klaarstaat om te herhalen: herhalingen die op tijd terug moeten komen + fouten uit de foutenbank
  teHerhalen() { return onderhoudDue().length + fbDue().length; },
  slim() { if (S && S.niv) startOefen({ modus: 'slim' }); },
  // Slimme Start deel 1 (herhalen): eerst wat op tijd terug moet komen, dan de foutenbank; is er niets, dan gewoon slim oefenen
  herhaal() { if (!S || !S.niv) return; startOefen({ modus: onderhoudDue().length ? 'herhaal' : fbDue().length ? 'fouten' : 'slim' }); },
  // Gratis instaptoets in de app (zie opnapp.js): een anonieme toestand op dit apparaat ('Gast', demo: er gaat niets naar
  // de server), groep of klas kiezen, de instaptoets, daarna dicht. Uitslag: niveau en per domein het niveau van de plaatsing.
  test: {
    uitslagScherm: 'uitslag',
    heeftAccount() { return !!(S && !S.opnTest && (S.gezin || S.pilot || S.code || (S.id && S.naam))); },
    isTest() { return !!(S && S.opnTest); },
    start() { S = nieuweStaat(); Object.assign(S, { id: 'TEST-' + Math.random().toString(36).slice(2, 6).toUpperCase(), naam: 'Gast', demo: true, opnTest: true }); bewaar(false); go('klasKiezen'); },
    klaar() { return !!(S && S.opnTest && S.niv); },
    mag(scherm) { return ['klasKiezen', 'instapIntro', 'quiz', 'uitslag'].includes(scherm) || (scherm === 'home' && !S.niv && !!S.klas); },
    uitslag() { const pr = (S.plaatsing && S.plaatsing.profiel) || {}; return { n: S.niv, delen: DOMEINEN.map(d => [d.naam, pr[d.id] || S.niv]) }; }
  }
};
