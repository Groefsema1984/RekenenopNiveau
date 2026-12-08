// Vaste regel van Op Niveau: we slaan geen persoonsgegevens op en koppelen niets aan personen.
// Deze test bouwt de database uit alle migraties en weigert elke kolom die naar een persoon kan wijzen
// (naam, e-mail, telefoon, adres, geboortedatum, BSN, IBAN, IP-adres …). Zie CLAUDE.md en KWALITEIT.md.
// Een uitzondering mag alleen met een reden hieronder, en alleen als het géén gegevens van een persoon zijn.
import { maakDb } from './testdb.mjs';

const VERBODEN = /(^|_)(naam|namen|name|voornaam|achternaam|email|e_?mail|mail|telefoon|phone|tel|mobiel|adres|address|straat|postcode|woonplaats|geboorte\w*|geboren|birth\w*|bsn|iban|rekening\w*|ip|ip_?adres|foto|photo|geslacht|gender|leeftijd)(_|$)/i;
const UITZONDERING = {
  'public.scholen.naam': 'naam van de school (een organisatie, geen persoon)',
  'public.besturen.naam': 'naam van het schoolbestuur (een organisatie, geen persoon)',
  'public.klassen.naam': 'naam van de groep, bijv. 5A (de school vult geen kindnamen in; het portaal zegt dat erbij)',
  // TIJDELIJK, tot de ouderomgeving met een accountcode werkt (besluit Sander 3-12-2026): daarna weg uit deze lijst
  'prive.proef_gebruikt.email_hash': 'TIJDELIJK: versleutelde vingerafdruk van e-mailadressen van oude accounts (één proefperiode per ouder); weg zodra alle oude accounts zijn overgestapt',
  // TIJDELIJK (akkoord Sander 3-12-2026): verdwijnt met de schoolversie (PR #73) na de demo van 8-12; dan uit deze lijst halen
  'public.leerlingen.naam': 'TIJDELIJK: optionele naam van een leerling; de kolom gaat weg met de schoolversie na 8-12',
  'prive.school_uitnodigingen.email': 'TIJDELIJK: uitnodigen met e-mail, voor scholen zonder docentcode; 14 dagen bewaard',
};

const { q } = await maakDb();
const kolommen = await q(`select table_schema s, table_name t, column_name c from information_schema.columns
                          where table_schema in ('public','prive') order by 1,2,3`);
let fouten = 0;
for (const k of kolommen) {
  const naam = `${k.s}.${k.t}.${k.c}`;
  if (!VERBODEN.test(k.c)) continue;
  if (UITZONDERING[naam]) { console.log(`· ${naam}: toegestaan (${UITZONDERING[naam]})`); continue; }
  fouten++; console.log(`✗ ${naam}: lijkt een persoonsgegeven. Op Niveau slaat geen persoonsgegevens op.`);
}
for (const n of Object.keys(UITZONDERING)) if (!kolommen.some(k => `${k.s}.${k.t}.${k.c}` === n)) console.log(`· ${n} bestaat niet meer: haal hem uit de uitzonderingen`);
console.log(fouten ? `\n${fouten} kolom(men) met persoonsgegevens` : `\ngeenpersoonsgegevens: ${kolommen.length} kolommen nagekeken, geen persoonsgegevens`);
process.exit(fouten ? 1 : 0);
