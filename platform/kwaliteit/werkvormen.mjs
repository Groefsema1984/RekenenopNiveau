// Op Niveau © 2026. Werkvormen meten: weekoverzicht (ontwerp keuring 16, 25-12; r2 26-12).
// NIET in het openbare maandrapport: draai dit elke week met de hand, de uitkomst komt alleen op het scherm en gaat niet in de repo.
// Telt vanaf de start van de proef tot vandaag. Besluit pas vanaf PROEF_MIN kinderen, per leerdoel alleen beschrijven vanaf PROEF_TOON.
// Draai: SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... node platform/kwaliteit/werkvormen.mjs [2026-12-26]
import { PROEF_MIN, PROEF_TOON, PROEVEN, proefSql, proefKindSql, proefBereikSql, proefRegels } from '../supabase/functions/_shared/kwaliteit.js';
async function query(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
if (!process.env.SUPABASE_ACCESS_TOKEN || !process.env.SUPABASE_PROJECT_REF) { console.error('SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF ontbreken'); process.exit(1); }
const start = process.argv[2] || '2026-12-26', morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10), per = [start, morgen];
console.log(`Werkvormen meten van ${start} tot vandaag. Besluit per vorm alleen op het moment na 7 dagen, vanaf ${PROEF_MIN} kinderen (kind als eenheid, 95%-t-interval); na 2 dagen alleen informatie; per leerdoel alleen beschrijven vanaf ${PROEF_TOON} kinderen per groep. Aantallen afgerond op 5.\n`);
for (const app of Object.keys(PROEVEN)) {
  const p = `'${app}'`, r = proefRegels(await query(proefSql(p, per)), await query(proefKindSql(p, per)), await query(proefBereikSql(p, per)), app);
  console.log(`${app}:\n${r.join('\n')}\n`);
}
