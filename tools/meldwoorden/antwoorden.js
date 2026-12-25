// Op Niveau © 2026. Verzamelt per vak de woorden uit de ANTWOORDEN van de vragen (ronde 4, keuring 16, 25-12-2026):
// goede antwoorden (ld.antw), alternatieven (ld.alt), opties (ld.opties), bekende fouten (ld.fouten) en de invulstappen
// van het uitgewerkte voorbeeld. Niet uit de lesstof of de uitleg: een naam die alleen in een uitleg of een foute optie
// van een andere vraag staat, komt zo nooit op de witte lijst. Alleen een woord dat zelf een antwoordwoord is (roos de bloem).
//
// Gebruik: start een webserver in de repo van het vak (python3 -m http.server POORT), dan
//   node tools/meldwoorden/antwoorden.js POORT > tools/meldwoorden/antwoorden/<vak>.txt
// Uitvoer: één antwoordtekst per regel (zonder HTML), gesorteerd en uniek, met '+ ' voor een goed antwoord en '- ' voor een
// foute optie of bekende fout (daar staan in Taal met opzet namen met een kleine letter: "Mijn juf heet sanne."). maak.py maakt daar de woorden van.
const { chromium } = require('playwright');
const POORT = process.argv[2] || '8765', SEEDS = +(process.argv[3] || 40);
(async () => {
  const b = await chromium.launch(); const c = await b.newContext(); await c.addInitScript(() => { window.TON_ENDPOINT = '' });
  await c.route(/unsplash|script\.google\.com|supabase|googleapis/, r => r.abort());
  const p = await c.newPage(); await p.goto(`http://127.0.0.1:${POORT}/index.html`); await p.waitForFunction(() => typeof LD === 'object' && Object.keys(LD).length > 0 || typeof VRAGEN === 'object', null, { timeout: 20000 }); await p.waitForTimeout(1500);
  const teksten = await p.evaluate(SEEDS => {
    const uit = new Set(), kaal = x => String(x == null ? '' : x).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const voegM = m => { const f = x => { if (Array.isArray(x)) return x.forEach(f); const t = kaal(x); if (t && t.length <= 80) uit.add(m + ' ' + t) }; return f }, voeg = voegM('+'), fout = voegM('-');
    // Verkeer: eigen motor met vaste vragen (q.o = opties, q.a = goed antwoord of getypte antwoorden) en INVUL
    if (typeof VRAGEN === 'object' && VRAGEN && !Object.values(LD).some(l => l && typeof l.gen === 'function')) {
      Object.values(VRAGEN).forEach(q => { (q.o || []).forEach((o, i) => (q.a === i ? voeg : fout)(o)); if (typeof q.a === 'string' || Array.isArray(q.a)) [].concat(q.a).forEach(x => typeof x === 'string' && voeg(x)) });
      if (typeof INVUL === 'object') Object.values(INVUL).forEach(x => voeg(x.a || []));
      return [...uit];
    }
    for (const id of Object.keys(LD)) {
      const ld = LD[id];
      for (let s = 1; s <= SEEDS; s++) {
        try {
          const r = RNG(s * 7919 + 13), v = ld.gen(r);
          if (ld.antw) voeg(ld.antw(v));
          if (ld.alt) voeg(ld.alt(v));
          if (ld.opties) (ld.opties(v) || []).forEach(o => o && (o[1] ? voeg : fout)(o[0]));
          if (ld.fouten) (ld.fouten(v) || []).forEach(f => f && fout(f[0]));
          if (ld.stappen) (ld.stappen(v) || []).forEach(st => { if (typeof st[1] === 'string') voeg(st[1]) });
        } catch (e) { }
      }
    }
    return [...uit];
  }, SEEDS);
  process.stdout.write(teksten.sort().join('\n') + '\n');
  await b.close();
})();
