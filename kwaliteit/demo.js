// Op Niveau · kwaliteitsdashboard: verzonnen voorbeeldgegevens (alleen voor de demo, niets naar een server).
// © 2026 Op Niveau. Alle rechten voorbehouden.
// De vorm is gelijk aan wat de serverfunctie `school` (actie 'kwaliteit') straks teruggeeft, zodat het dashboard
// met echte gegevens precies hetzelfde werkt. Er staan geen namen in: een leerling is een nummer in de groep.
'use strict';
function kwDemoGegevens(peil) {
  let z = 20261208;
  const rnd = () => (z = (z * 9301 + 49297) % 233280) / 233280;
  const normaal = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;          // grofweg tussen -1 en 1
  const DOM = ['G', 'V', 'M', 'B'];
  const MAANDEN = ['sep', 'okt', 'nov', 'dec'];
  const nu = peil || new Date(2026, 11, 8).getTime();
  const groepen = [], leerlingen = [];
  // per groep een eigen 'karakter', zodat er echte verschillen te zien zijn
  const karakter = { '3A': .2, '3B': 0, '4A': .1, '4B': -.25, '5A': .15, '5B': -.1, '6A': .05, '6B': -.35, '7A': .25, '7B': 0, '8A': .1, '8B': -.15 };
  const zwakDomein = { '5A': 'G', '5B': 'G', '6A': 'V', '6B': 'G', '7A': 'V', '7B': 'M', '8B': 'V' };
  for (const naam of Object.keys(karakter)) {
    const jaar = +naam[0], k = karakter[naam], n = 21 + Math.floor(rnd() * 8), verwacht = jaar - 2;
    const lln = [];
    for (let nr = 1; nr <= n; nr++) {
      const aanleg = normaal() * 1.1 + k;
      const start = Math.max(1, Math.min(12, Math.round((verwacht - .2 + aanleg) * 10) / 10));
      const actief = rnd() > .06 + (k < -.2 ? .08 : 0);
      const minWeek = actief ? Math.max(5, Math.round(40 + k * 30 + normaal() * 22)) : 0;
      const groei = actief ? Math.max(0, Math.round((.15 + minWeek / 90 + k * .35 + normaal() * .22) * 10) / 10) : 0;
      const verloop = MAANDEN.map((_, i) => Math.round((start + groei * i / (MAANDEN.length - 1)) * 10) / 10);
      const beh = {};
      for (const d of DOM) {
        let b = 72 + aanleg * 14 + (minWeek - 40) / 4 + normaal() * 12 - (zwakDomein[naam] === d ? 10 : 0);
        beh[d] = Math.max(5, Math.min(100, Math.round(b)));
      }
      const stil = !actief ? 30 : rnd() < .05 ? 15 : Math.floor(rnd() * 5);
      const zekerFout = Math.max(0, Math.round(normaal() * 2 + (beh.G + beh.V < 100 ? 3 : 1)));
      const signalen = [];
      if (stil >= 14) signalen.push('Meer dan twee weken niet geoefend');
      else if (groei < .15 && actief) signalen.push('Geen niveaugroei in vier weken');
      if (zekerFout >= 5) signalen.push('Vaak zeker én fout: hardnekkige denkfout');
      if (rnd() < .04) signalen.push('Vastgelopen: noodrem ingezet');
      const voor = Math.round(Math.max(10, Math.min(95, 45 + aanleg * 25 + normaal() * 20)));
      const na = actief ? Math.round(Math.max(10, Math.min(99, voor + 3 + minWeek / 10 + normaal() * 8))) : null;
      const l = { groep: naam, nr, niveauStart: start, niveau: verloop[verloop.length - 1], groei, minWeek, beheersing: beh,
        laatst: nu - stil * 864e5 - Math.floor(rnd() * 10) * 36e5, signalen, zekerFout, verloop, voor, na,
        toetsen: Math.round(Math.max(0, groei + normaal() * .4)) };
      lln.push(l); leerlingen.push(l);
    }
    const gem = (f, lijst) => { const a = (lijst || lln).map(f).filter(x => x !== null && x !== undefined); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null };
    const act = lln.filter(l => l.minWeek > 0);
    const beheersing = Object.fromEntries(DOM.map(d => [d, Math.round(100 * lln.filter(l => l.beheersing[d] >= 70).length / n)]));
    const paar = lln.filter(l => l.voor !== null && l.na !== null);
    const winst = paar.map(l => l.na - l.voor), gv = gem(l => l.voor, paar);
    const sdv = Math.sqrt(paar.reduce((s, l) => s + (l.voor - gv) ** 2, 0) / Math.max(1, paar.length - 1));
    groepen.push({ naam: 'Groep ' + naam, kort: naam, leerjaar: jaar, n, actief: act.length,
      minWeek: Math.round(gem(l => l.minWeek, act) || 0), niveau: Math.round(gem(l => l.niveau) * 10) / 10, verwacht: verwacht + .4,
      groei: Math.round(gem(l => l.groei) * 100) / 100, beheersing,
      signalen: lln.filter(l => l.signalen.length).length, zekerFout: lln.reduce((s, l) => s + l.zekerFout, 0),
      toetsen: lln.reduce((s, l) => s + l.toetsen, 0),
      verloop: MAANDEN.map((_, i) => Math.round(gem(l => l.verloop[i]) * 100) / 100),
      effect: paar.length ? { n: paar.length, voor: Math.round(gv), na: Math.round(gem(l => l.na, paar)), d: sdv ? Math.round(winst.reduce((s, x) => s + x, 0) / paar.length / sdv * 100) / 100 : null } : null });
  }
  for (const l of leerlingen) l.groep = 'Groep ' + l.groep;
  const denkfouten = [
    { id: 'breuk', naam: 'Breuken: teller, noemer en het geheel', groepen: ['Groep 5A', 'Groep 5B', 'Groep 6B', 'Groep 7A'], aantal: 412,
      tip: 'Gebruik stroken en "eerst 1 deel uitrekenen (delen door de noemer), dan keer de teller". Laat leerlingen de breuk in woorden zeggen.' },
    { id: 'geheel', naam: 'Delen door het verkeerde geheel', groepen: ['Groep 6A', 'Groep 7A', 'Groep 8B'], aantal: 287,
      tip: 'Laat leerlingen bij elke procent- of verhoudingsvraag eerst opschrijven: "… van wat?" (het geheel = 100%).' },
    { id: 'eenheid', naam: 'Eenheden en omrekenen', groepen: ['Groep 6B', 'Groep 7B', 'Groep 8A'], aantal: 251,
      tip: 'Gebruik consequent het eenhedentrapje en laat leerlingen de eenheid bij elke tussenstap opschrijven.' },
    { id: 'komma', naam: 'Komma en machten van 10', groepen: ['Groep 6A', 'Groep 6B', 'Groep 7B'], aantal: 198,
      tip: 'Oefen "komma verschuiven" op een plaatswaardekaart. Laat leerlingen eerst schatten hoe groot de uitkomst wordt.' },
    { id: 'stap', naam: 'Stap vergeten in een verhaalsom', groepen: ['Groep 4B', 'Groep 5B', 'Groep 8B'], aantal: 176,
      tip: 'Laat leerlingen eerst een stappenplan opschrijven: wat weet ik, wat zoek ik, welke stappen? Controleer: heb ik alle gegevens gebruikt?' },
    { id: 'plaatswaarde', naam: 'Plaatswaarde: tientallen en eenheden', groepen: ['Groep 3B', 'Groep 4A', 'Groep 4B'], aantal: 143,
      tip: 'Werk met MAB-materiaal en een getallenlijn. Laat leerlingen getallen hardop splitsen in tientallen en eenheden.' }
  ];
  const tot = groepen.reduce((s, g) => s + g.n, 0), act = groepen.reduce((s, g) => s + g.actief, 0);
  const alle = leerlingen.filter(l => l.voor !== null && l.na !== null);
  const gv = alle.reduce((s, l) => s + l.voor, 0) / alle.length;
  const sdv = Math.sqrt(alle.reduce((s, l) => s + (l.voor - gv) ** 2, 0) / (alle.length - 1));
  const winst = alle.reduce((s, l) => s + l.na - l.voor, 0) / alle.length;
  // Bestuur: alleen totalen per school. De demoschool staat er zelf ook in.
  const school = { naam: 'Voorbeeldschool A', leerlingen: tot, actief: act,
    minWeek: Math.round(groepen.reduce((s, g) => s + g.minWeek * g.actief, 0) / act),
    groei: Math.round(groepen.reduce((s, g) => s + g.groei * g.n, 0) / tot * 100) / 100,
    beheersing: Object.fromEntries(DOM.map(d => [d, Math.round(groepen.reduce((s, g) => s + g.beheersing[d] * g.n, 0) / tot)])),
    effect: Math.round(winst / sdv * 100) / 100 };
  const bestuur = [school,
    { naam: 'Voorbeeldschool B', leerlingen: 188, actief: 171, minWeek: 41, groei: .71, beheersing: { G: 64, V: 52, M: 61, B: 57 }, effect: .48 },
    { naam: 'Voorbeeldschool C', leerlingen: 312, actief: 254, minWeek: 33, groei: .55, beheersing: { G: 58, V: 47, M: 55, B: 50 }, effect: .37 },
    { naam: 'Voorbeeldschool D', leerlingen: 142, actief: 139, minWeek: 52, groei: .86, beheersing: { G: 69, V: 60, M: 66, B: 63 }, effect: .62 }];
  return { demo: true, rol: 'kwaliteit', school: { naam: 'Voorbeeldschool A' }, bestuur: { naam: 'Voorbeeldbestuur', scholen: bestuur },
    peildatum: nu, schooljaar: '2026-2027', maanden: MAANDEN, vak: 'rekenen',
    kpi: { leerlingen: tot, actief: act, minWeek: school.minWeek, niveausOmhoog: Math.round(leerlingen.reduce((s, l) => s + l.groei, 0)),
      effect: { d: school.effect, n: alle.length, voor: Math.round(gv), na: Math.round(gv + winst) } },
    groepen, leerlingen, denkfouten, beheersing: school.beheersing };
}
