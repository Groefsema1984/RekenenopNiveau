// Voegt groepen toe aan een school die al bestaat (bijvoorbeeld een plusgroep): per groep een docentcode en
// genummerde kaartjes. Draait alleen in de workflow "groep-toevoegen". Net als bij school-inrichten.mjs:
//   - SQL met alleen hashes van de codes, voor `supabase db query --remote -f`
//   - JSON met de codes zelf; de workflow versleutelt dat met platform/tools/inrichten-sleutel.pem
// Stopt als de school niet bestaat of als een groep met dezelfde naam er al is.
// Gebruik: node platform/tools/groep-toevoegen.mjs <sql-uit> <codes-uit>   (PREFIX, GROEPEN, AANTAL als omgevingsvariabelen)
import { writeFileSync } from 'node:fs';
import { nieuweInlogcode } from '../supabase/functions/_shared/school.js';
import { sha256, normaliseerKoppelcode } from '../supabase/functions/_shared/regels.js';

export async function maakGroepen(o, rnd) {
  const prefix = String(o.prefix || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(prefix)) throw new Error('Schoolletters: precies twee letters');
  const aantal = Math.floor(Number(o.aantal));
  if (!(aantal >= 1 && aantal <= 40)) throw new Error('Aantal leerlingen per groep: 1 tot 40');
  const groepen = String(o.groepen || '').split(/[,\n]/).map(g => g.trim().replace(/\s+/g, ' ')).filter(Boolean).map(g => {
    // het leerjaar is het eerste cijfer 3 tot en met 8 in de naam ("Plusgroep 1S groep 7-8" = groep 7)
    const m = g.match(/[3-8]/); if (!m || g.length > 40 || /[<>"&'`\\]/.test(g)) throw new Error('Groep ongeldig: ' + g);
    return { naam: g, groep: 'groep ' + m[0] };
  });
  if (!groepen.length) throw new Error('Geen groepen');
  if (new Set(groepen.map(g => g.naam.toLowerCase())).size !== groepen.length) throw new Error('Dubbele groepsnaam');
  const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
  const hash = async code => sha256(normaliseerKoppelcode(code));
  const codes = { prefix, groepen: [] };
  const sch = `(select id from public.scholen where prefix = ${lit(prefix)})`;
  const sql = ['begin;',
    `do $$ begin if not exists (select 1 from public.scholen where prefix = ${lit(prefix)}) then raise exception 'School met deze schoolletters bestaat niet'; end if; end $$;`];
  for (const g of groepen) {
    const klasId = crypto.randomUUID(), docentcode = prefix + '-' + nieuweInlogcode(rnd), leerlingen = [], rijen = [];
    sql.push(`do $$ begin if exists (select 1 from public.klassen where school_id = ${sch} and lower(naam) = lower(${lit(g.naam)})) then raise exception 'Groep bestaat al'; end if; end $$;`);
    sql.push(`insert into public.klassen(id, school_id, naam, groep) values (${lit(klasId)}, ${sch}, ${lit(g.naam)}, ${lit(g.groep)});`);
    sql.push(`insert into prive.school_codes(code_hash, school_id, soort, klas_id) values (${lit(await hash(docentcode))}, ${sch}, 'docent', ${lit(klasId)});`);
    for (let nr = 1; nr <= aantal; nr++) {
      const kaal = nieuweInlogcode(rnd);   // hash zonder schoolletters, zoals bij het inrichten
      leerlingen.push({ nr, code: prefix + '-' + kaal });
      rijen.push(`(${sch}, ${lit(klasId)}, ${nr}, ${lit(await hash(kaal))})`);
    }
    sql.push(`insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ${rijen.join(', ')};`);
    codes.groepen.push({ naam: g.naam, groep: g.groep, docentcode, leerlingen });
  }
  sql.push('commit;');
  return { sql: sql.join('\n') + '\n', codes };
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [sqlUit, codesUit] = process.argv.slice(2);
  const e = process.env;
  const { sql, codes } = await maakGroepen({ prefix: e.PREFIX, groepen: e.GROEPEN, aantal: e.AANTAL });
  writeFileSync(sqlUit, sql); writeFileSync(codesUit, JSON.stringify(codes));
  console.log(`Klaar: ${codes.groepen.length} groep(en), ${codes.groepen.reduce((n, g) => n + g.leerlingen.length, 0)} kaartjes.`);
}
