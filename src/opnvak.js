// ===== Op Niveau-app: dit vak op het startscherm · © 2026 Op Niveau =====
// Voortgang die mee teruggaat naar het startscherm (alleen getallen) en hoe Slimme Start begint. Zie opnapp.js.
// n = niveau (1 t/m 12), p = hoe ver op weg in dat niveau (gemiddelde van de domeinen), d = procent per domein.
const OPN_VAK = {
  id: 'rekenen',
  voortgang() {
    if (typeof S === 'undefined' || !S || !S.niv) return null;
    const d = DOMEINEN.map(x => domB(S.niv, x.id));
    return { n: S.niv, p: d.reduce((a, b) => a + b, 0) / d.length, d };
  },
  slim() { if (S && S.niv) startOefen({ modus: 'slim' }); }
};
