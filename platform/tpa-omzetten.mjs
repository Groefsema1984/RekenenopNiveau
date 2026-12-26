// Op Niveau © 2026. Oude gedeelde apparaatnummers (S.tpa, van vóór 26-12-2026) per account omzetten, thuis en op school.
// Draait bij het live zetten (ouderomgeving-live.yml), na de serverfuncties; mag vaker draaien (idempotent). Zelfde regel als
// hernoemTpa bij elke sync: 'o' + HMAC(EMAIL_HASH_SLEUTEL, nummer|account-id), per dag het maximum, geen tijd weg.
// Toont alleen aantallen, nooit inhoud.
import { tpaOmzetSql, TPA_OUD_SQL } from './supabase/functions/_shared/regels.js';
const { SUPABASE_ACCESS_TOKEN: TOKEN, SUPABASE_PROJECT_REF: REF, EMAIL_HASH_SLEUTEL: SLEUTEL } = process.env;
if (!TOKEN || !REF || !SLEUTEL) { console.error('SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF en EMAIL_HASH_SLEUTEL zijn nodig'); process.exit(1); }
async function query(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.json();
}
let mis = 0;
for (const tabel of ['voortgang', 'leerling_voortgang']) {
  let rijen = [], sql = [], gelukt = 0;
  try { rijen = (await query(TPA_OUD_SQL(tabel))).map(r => ({ ...r, tabel })); sql = await tpaOmzetSql(rijen, SLEUTEL); }
  catch (e) { mis++; console.log(`${tabel}: ophalen mislukt (${e.message})`); continue; }
  for (const s of sql) { try { await query(s); gelukt++; } catch (e) { mis++; } }   /* per rij doorgaan; de volgende sync zet die rij alsnog om */
  console.log(`${tabel}: ${rijen.length} rijen met een oud apparaatnummer, ${gelukt} omgezet, ${sql.length - gelukt} mislukt`);
}
console.log(mis ? `Samenvatting: ${mis} mislukt (die rijen zet de eerstvolgende sync om).` : 'Samenvatting: alles omgezet.');
if (mis) process.exit(1);
