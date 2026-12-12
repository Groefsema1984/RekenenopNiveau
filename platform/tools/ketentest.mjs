// Nachtelijke ketentest op de ECHTE server: een tijdelijke testschool, een leerling met een kaartje, de leerkracht
// met de docentcode en de schoolleiding met de kwaliteitscode. Zo weten we elke ochtend dat de hele keten werkt
// voordat een kind inlogt. Draait alleen in de workflow "ketentest".
// - De testschool heet "Ketentest (automatisch)", schoolletters ZK (gereserveerd), en heeft een wisdatum van morgen:
//   blijft er door een fout toch iets staan, dan wist de server het de volgende nacht vanzelf.
// - De codes staan alleen in een tijdelijk bestand op de runner, nooit in het logboek of de repository.
// - Geen persoonsgegevens: alleen nummers en getallen.
// Gebruik:
//   node platform/tools/ketentest.mjs maak <sql-uit> <codes-uit> <opruim-sql-uit>
//   node platform/tools/ketentest.mjs test <codes>        (BASIS = https://<project>.supabase.co, standaard het echte project)
import { readFileSync, writeFileSync } from 'node:fs';
import { maakInrichting } from './school-inrichten.mjs';

export const KETEN = { school: 'Ketentest (automatisch)', prefix: 'ZK' };
const dag = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export const OPRUIM_SQL = `delete from public.scholen where prefix = '${KETEN.prefix}' and naam = '${KETEN.school.replace(/'/g, "''")}';`;

export async function maak() {
  const { sql, codes } = await maakInrichting({ school: KETEN.school, prefix: KETEN.prefix, groepen: 'Groep 5T', aantal: 2, apps: 'rekenen', eind: dag(2), wissen_op: dag(1) });
  return { sql, codes };
}

export async function test(codes, basis, origin = 'https://rekenenopniveau.nl', log = console.log) {
  const url = basis.replace(/\/$/, '') + '/functions/v1/school?app=rekenen';
  let fouten = 0;
  const ok = (v, t) => { log((v ? '✓ ' : '✗ ') + t); if (!v) fouten++; };
  const roep = async body => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8', origin }, body: JSON.stringify(body) }); return Object.assign({ http: r.status }, await r.json().catch(() => ({}))); };
  const g = codes.groepen[0], kaart = g.leerlingen[0].code;
  try {
    const a = await roep({ actie: 'activeer', code: kaart });
    ok(a.ok && a.nr >= 1 && a.prefix === KETEN.prefix, `leerling logt in met een kaartje (HTTP ${a.http})`);
    const nu = Date.now();
    const sam = { 'Huidig niveau': 3, 'Startniveau': 3, 'Getallen %': 70, 'Verhoudingen %': 60, 'Meten en meetkunde %': 65, 'Verbanden %': 55, 'Oefentijd 4 weken (min)': 20 };
    const s = await roep({ actie: 'sync2', id: a.id, code: a.code, staat: { niv: 3, upd: 1 }, samenvatting: sam,
      events: [{ eid: 'k1', t: 'toets', soort: 'Instaptoets', niveau: 3, totaal: 60, tijd: nu - 6e4 }, { eid: 'k2', t: 'toets', soort: 'Voormeting', niveau: 3, totaal: 55, tijd: nu }] });
    ok(s.ok, `startmeting en oefenen worden opgeslagen (HTTP ${s.http})`);
    const o = await roep({ actie: 'overzicht', docentcode: g.docentcode });
    ok(o.ok && o.klassen && o.klassen.includes('Groep 5T') && (o.leerlingen || []).some(l => /^Nr \d+$/.test(l.Naam)), `leerkracht ziet de groep met nummers (HTTP ${o.http})`);
    ok(o.ok && o.pilot && o.pilot.wissen_op === dag(1), 'leerkracht krijgt de wisdatum mee');
    const k = await roep({ actie: 'kwaliteit', kwaliteitscode: codes.kwaliteitscode });
    ok(k.ok && k.school && k.school.naam === KETEN.school && k.kpi && k.kpi.leerlingen >= 1, `schoolleiding ziet het kwaliteitsdashboard (HTTP ${k.http})`);
    const f = await roep({ actie: 'overzicht', docentcode: KETEN.prefix + '-AAAAA-AAAAA' });
    ok(f.http === 403, 'foute docentcode geweigerd');
  } catch (e) { ok(false, 'onverwachte fout: ' + (e.message || e)); }
  return fouten;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [stap, a1, a2, a3] = process.argv.slice(2);
  if (stap === 'maak') { const { sql, codes } = await maak(); writeFileSync(a1, sql); writeFileSync(a2, JSON.stringify(codes)); writeFileSync(a3, OPRUIM_SQL); console.log('Testschool klaar (codes alleen in een tijdelijk bestand).'); }
  else if (stap === 'test') { const f = await test(JSON.parse(readFileSync(a1, 'utf8')), process.env.BASIS || 'https://pgdnappzbdlukhtjpkhk.supabase.co'); console.log(f ? `\nketentest: ${f} fout(en)` : '\nketentest: de hele keten werkt'); process.exit(f ? 1 : 0); }
  else { console.error('Gebruik: maak <sql> <codes> <opruim> | test <codes>'); process.exit(2); }
}
