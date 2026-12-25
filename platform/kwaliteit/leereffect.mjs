// Op Niveau © 2026. Leereffect per kwartaal (rapport grote ronde 22-12, §5; keuring 16 LE-3/LE-4).
// NIET in het openbare maandrapport: draai dit met de hand, de uitkomst komt alleen op het scherm en gaat niet in de repo.
// Vaste, niet-overlappende periodes (een kalenderkwartaal), alleen groepsgetallen vanaf LEEREFFECT_MIN kinderen, afgerond op 5.
// Draai: SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... node platform/kwaliteit/leereffect.mjs [2027-1]
import { APPS } from '../supabase/functions/_shared/regels.js';
import { LEEREFFECT_MIN, PROEF_MIN, PROEVEN, kwartaal, vorigKwartaal, onthoudSql, effectSql, leereffectRegels, proefSql, proefRegels } from '../supabase/functions/_shared/kwaliteit.js';
async function query(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
if (!process.env.SUPABASE_ACCESS_TOKEN || !process.env.SUPABASE_PROJECT_REF) { console.error('SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF ontbreken'); process.exit(1); }
const k = process.argv[2] || vorigKwartaal(), per = kwartaal(k);
console.log(`Leereffect kwartaal ${k} (${per[0]} tot ${per[1]}), pas vanaf ${LEEREFFECT_MIN} kinderen, afgerond op 5. Samenhang, geen bewijs van effect.\n`);
for (const app of APPS) {
  const r = leereffectRegels(await query(onthoudSql(`'${app}'`, per)), await query(effectSql(`'${app}'`, per)));
  console.log(`${app}: ${r.length ? r.join(' ') : 'nog te weinig kinderen'}`);
}
console.log(`\nWerkvormen meten: besluit pas vanaf ${PROEF_MIN} kinderen per groep en als het verschil buiten het toeval valt (95%). Aantallen afgerond op 5.`);
for (const app of Object.keys(PROEVEN)) {
  const r = proefRegels(await query(proefSql(`'${app}'`, per)), app);
  console.log(`${app}: ${r.length ? r.join('; ') : 'nog geen metingen'}`);
}
