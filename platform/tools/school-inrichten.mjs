// Richt een school in zonder beheerinlog: bestuur (met bestuurscode), school met schoolletters, groepen met
// kaartjes, docentcode per groep en een kwaliteitscode. Draait alleen in de workflow "school-inrichten".
// Schrijft twee bestanden:
//   - SQL (alleen hashes van de codes) voor `supabase db query --remote -f`
//   - JSON met de codes zelf; de workflow versleutelt dat met de publieke sleutel in platform/tools/inrichten-sleutel.pem
//     zodat de codes nergens leesbaar staan (niet in de repository, niet in het logboek).
// Gebruik: node platform/tools/school-inrichten.mjs <sql-uit> <codes-uit>   (instellingen via omgevingsvariabelen)
import { writeFileSync } from 'node:fs';
import { nieuweInlogcode } from '../supabase/functions/_shared/school.js';
import { sha256, normaliseerKoppelcode } from '../supabase/functions/_shared/regels.js';

export async function maakInrichting(o, rnd) {
  const naam = String(o.school || '').trim().replace(/\s+/g, ' ');
  if (naam.length < 2 || naam.length > 80 || /[<>"&']/.test(naam)) throw new Error('Schoolnaam ongeldig');
  const prefix = String(o.prefix || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(prefix)) throw new Error('Schoolletters: precies twee letters');
  const bestuur = String(o.bestuur || '').trim().replace(/\s+/g, ' ');
  if (bestuur && (bestuur.length < 2 || bestuur.length > 80 || /[<>"&']/.test(bestuur))) throw new Error('Bestuursnaam ongeldig');
  const aantal = Math.floor(Number(o.aantal));
  if (!(aantal >= 1 && aantal <= 40)) throw new Error('Aantal leerlingen per groep: 1 tot 40');
  const datum = x => { if (!x) return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) throw new Error('Datum ongeldig: ' + x); return x; };
  const eind = datum(o.eind), wissen = datum(o.wissen_op);
  const apps = String(o.apps || 'rekenen').split(',').map(a => a.trim()).filter(Boolean);
  if (!apps.every(a => /^[a-z]+$/.test(a))) throw new Error('Apps ongeldig');
  const groepen = String(o.groepen || '').split(/[,\n]/).map(g => g.trim().replace(/\s+/g, ' ')).filter(Boolean).map(g => {
    const m = g.match(/[3-8]/); if (!m || g.length > 40 || /[<>"&'`\\]/.test(g)) throw new Error('Groep ongeldig: ' + g);
    return { naam: g, groep: 'groep ' + m[0] };
  });
  if (!groepen.length) throw new Error('Geen groepen');
  const id = () => crypto.randomUUID();
  const lit = s => s === null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
  const hash = async code => sha256(normaliseerKoppelcode(code));
  const codes = { school: naam, prefix, bestuur: bestuur || null, groepen: [] };
  const sql = ['begin;',
    `do $$ begin if exists (select 1 from public.scholen where prefix = ${lit(prefix)} or naam = ${lit(naam)}) then raise exception 'School of schoolletters bestaan al'; end if; end $$;`];
  let bestuurId = null;
  if (bestuur) {
    bestuurId = id(); codes.bestuurscode = 'BS-' + nieuweInlogcode(rnd);
    sql.push(`do $$ begin if exists (select 1 from public.besturen where naam = ${lit(bestuur)}) then raise exception 'Bestuur bestaat al'; end if; end $$;`);
    sql.push(`insert into public.besturen(id, naam, code_hash) values (${lit(bestuurId)}, ${lit(bestuur)}, ${lit(await hash(codes.bestuurscode))});`);
  }
  const schoolId = id();
  sql.push(`insert into public.scholen(id, naam, apps, eind, wissen_op, prefix, bestuur_id) values (${lit(schoolId)}, ${lit(naam)}, array[${apps.map(lit).join(',')}]::text[], ${lit(eind)}, ${lit(wissen)}, ${lit(prefix)}, ${lit(bestuurId)});`);
  for (const g of groepen) {
    const klasId = id(), docentcode = prefix + '-' + nieuweInlogcode(rnd), leerlingen = [];
    sql.push(`insert into public.klassen(id, school_id, naam, groep) values (${lit(klasId)}, ${lit(schoolId)}, ${lit(g.naam)}, ${lit(g.groep)});`);
    sql.push(`insert into prive.school_codes(code_hash, school_id, soort, klas_id) values (${lit(await hash(docentcode))}, ${lit(schoolId)}, 'docent', ${lit(klasId)});`);
    const rijen = [];
    for (let nr = 1; nr <= aantal; nr++) {
      // zoals de server: de hash van een leerlingcode is zonder schoolletters (de app haalt KU- eraf bij het inloggen)
      const kaal = nieuweInlogcode(rnd);
      leerlingen.push({ nr, code: prefix + '-' + kaal });
      rijen.push(`(${lit(schoolId)}, ${lit(klasId)}, ${nr}, ${lit(await hash(kaal))})`);
    }
    sql.push(`insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ${rijen.join(', ')};`);
    codes.groepen.push({ naam: g.naam, groep: g.groep, docentcode, leerlingen });
  }
  codes.kwaliteitscode = prefix + '-' + nieuweInlogcode(rnd);
  sql.push(`insert into prive.school_codes(code_hash, school_id, soort, klas_id) values (${lit(await hash(codes.kwaliteitscode))}, ${lit(schoolId)}, 'kwaliteit', null);`);
  sql.push('commit;');
  return { sql: sql.join('\n') + '\n', codes };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [sqlUit, codesUit] = process.argv.slice(2);
  const e = process.env;
  const { sql, codes } = await maakInrichting({ school: e.SCHOOL, prefix: e.PREFIX, bestuur: e.BESTUUR, groepen: e.GROEPEN, aantal: e.AANTAL, apps: e.APPS, eind: e.EIND, wissen_op: e.WISSEN_OP });
  writeFileSync(sqlUit, sql); writeFileSync(codesUit, JSON.stringify(codes));
  console.log(`Klaar: ${codes.groepen.length} groepen, ${codes.groepen.reduce((n, g) => n + g.leerlingen.length, 0)} kaartjes${codes.bestuurscode ? ', bestuurscode' : ''}, kwaliteitscode.`);
}
