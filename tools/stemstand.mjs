// Stemteller (thread 20, 14-12-2026): vraagt bij de stemserver alleen de totalen op (geen tekst, geen adressen, niets
// over kinderen) en toont hoeveel van de gratis daggrens nog over is. Draai: node tools/stemstand.mjs
// In GitHub Actions komt de uitkomst ook in de samenvatting van de run (workflow stemstand.yml, elke ochtend).
import { appendFileSync } from 'node:fs';
const STEM = process.env.STEM_URL || 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/stem';
const r = await fetch(STEM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: 'https://rekenenopniveau.nl' }, body: JSON.stringify({ actie: 'stand' }) });
const s = await r.json().catch(() => ({}));
if (!r.ok || !s.ok) { console.log('Stemteller niet bereikbaar: http ' + r.status + ' ' + (s.fout || '')); process.exit(1); }
const pct = Math.round(100 * s.dag / s.grens);
const regels = [
  `Laatste 24 uur: ${s.dag.toLocaleString('nl-NL')} nieuwe tekens (${s.dagzinnen} zinnen), ${pct}% van de daggrens ${s.grens.toLocaleString('nl-NL')}.`,
  `Nog over vandaag: ${s.over.toLocaleString('nl-NL')} tekens.`,
  `Laatste 30 dagen: ${s.maand.toLocaleString('nl-NL')} tekens (gratis deel Google: 1.000.000 per maand).`,
  `Opgenomen zinnen in totaal: ${s.zinnen.toLocaleString('nl-NL')}.`,
  pct >= 90 ? 'LET OP: de daggrens is (bijna) op. Nieuwe zinnen worden dan pas later opgenomen.' : 'OK',
];
console.log(regels.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Stemteller\n\n' + regels.map(x => '- ' + x).join('\n') + '\n');
