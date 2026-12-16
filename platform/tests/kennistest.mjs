// Kennismaking voor scholen (Sander 15-12-2026): formulier op op-niveau.nl/scholen.html -> mail naar info@op-niveau.nl, niets bewaren.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/kennistest.mjs
import { maakDb } from './testdb.mjs';
import { ouderHandler, kennisVelden } from '../supabase/functions/_shared/handlers.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
const mails = [];
let kapot = false;
const deps = { db, nu: () => new Date('2026-12-15T10:00:00Z'), rnd: () => 0.5, mollie: {}, async wie() { return null; },
  async stuurBericht(m) { if (kapot) throw new Error('Postmark 500'); mails.push(m); },
  cfg: { site: 'https://op-niveau.nl', origins: ['https://op-niveau.nl'] } };
const O = ouderHandler(deps);
let nr = 0;
const stuur = async (body, origin = 'https://op-niveau.nl', ipadres) => {
  const h = { 'content-type': 'application/json', 'x-forwarded-for': ipadres || ('10.0.0.' + (++nr)) }; if (origin) h.origin = origin;
  const r = await O(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ actie: 'kennismaking' }, body)) }));
  return Object.assign({ http: r.status }, await r.json());
};
const goedB = { school: 'Basisschool De Linde', naam: 'Anna de Vries', functie: 'Directeur', email: 'anna@delinde.nl', telefoon: '072 123 45 67', moment: 'Dinsdagmiddag', bericht: 'Wij willen graag\nkennismaken.' };

const tabellen = async () => (await q("select count(*)::int as n from information_schema.tables where table_schema in ('public','prive')"))[0].n;
const rijenVoor = async () => { const t = await q("select table_schema||'.'||table_name as t from information_schema.tables where table_schema in ('public','prive') and table_name <> 'pogingen'"); let n = 0; for (const r of t) n += (await q('select count(*)::int as n from ' + r.t))[0].n; return n; };
const voor = await rijenVoor(), tVoor = await tabellen();

const r = await stuur(goedB);
ok(r.ok && r.verstuurd, 'aanvraag zonder account verstuurd');
ok(mails.length === 1 && mails[0].naar === 'info@op-niveau.nl' && mails[0].antwoordAan === 'anna@delinde.nl', 'mail gaat naar info@op-niveau.nl, antwoorden gaat naar de school');
ok(mails[0].onderwerp === 'Kennismaking: Basisschool De Linde' && /Naam: Anna de Vries/.test(mails[0].tekst) && /Dinsdagmiddag/.test(mails[0].tekst) && /Wij willen graag\nkennismaken\./.test(mails[0].tekst), 'mail bevat alle velden');
ok(await rijenVoor() === voor && await tabellen() === tVoor, 'niets van de aanvraag bewaard (alleen de rem telt pogingen)');
const pog = await q("select sleutel from prive.pogingen where sleutel like 'kennis:%'");
ok(pog.every(p => !/anna|linde/i.test(p.sleutel)), 'rem bewaart geen naam of e-mail');

ok((await stuur({ ...goedB, school: '' })).http === 400, 'school verplicht');
ok((await stuur({ ...goedB, email: 'geen-adres' })).http === 400, 'geldig e-mailadres verplicht');
ok((await stuur({ ...goedB, telefoon: 'bel me' })).http === 400, 'telefoon alleen cijfers (of leeg)');
ok((await stuur({ ...goedB, telefoon: '' })).ok, 'telefoon mag leeg');
ok((await stuur({ ...goedB, bericht: 'x'.repeat(1501) })).http === 400, 'bericht hooguit 1500 tekens');
const n0 = mails.length;
ok((await stuur({ ...goedB, website: 'http://spam' })).ok && mails.length === n0, 'onzichtbaar veld ingevuld: stil genegeerd, geen mail');
ok((await stuur(goedB, null)).http === 403 || (await stuur(goedB, 'https://kwaad.nl')).http === 403, 'alleen vanaf de eigen site');
ok(kennisVelden({ ...goedB, naam: '  Anna\t de   Vries ' }).naam === 'Anna de Vries', 'spaties en tabs netjes');

let vol = 0; for (let i = 0; i < 5; i++) if ((await stuur(goedB, 'https://op-niveau.nl', '10.9.9.9')).http === 429) vol++;
ok(vol === 2, 'rem: hooguit 3 aanvragen per uur per netwerk');
kapot = true;
ok((await stuur(goedB)).ok === false, 'mail mislukt: nette fout, geen succes');

console.log(`\n${goed} goed, ${fouten} fout`);
if (fouten) process.exit(1);
