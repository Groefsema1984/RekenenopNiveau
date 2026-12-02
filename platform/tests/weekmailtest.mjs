// Test van het wekelijkse voortgangsoverzicht voor ouders: echte database (PGlite) met de echte migraties en de echte serverlogica.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/weekmailtest.mjs
import { maakDb } from './testdb.mjs';
import { weekmailHandler, verstuurWeekmails, weekCijfers, maakWeekmail, cronSleutel, uitLinkVoor, appsVan } from '../supabase/functions/_shared/weekmail.js';
import { ouderHandler } from '../supabase/functions/_shared/handlers.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);

const { q, db } = await maakDb();
let NU = new Date('2026-12-06T15:00:00Z');
const verstuurd = [];
const tokens = {};
const deps = {
  db, nu: () => NU, mollie: {}, async wie(t) { return tokens[t] || null; },
  async stuurMail(m) { if (m.naar === 'kapot@voorbeeld.nl') throw new Error('Postmark 500'); verstuurd.push(m); },
  cfg: { site: 'https://taalenrekenenopniveau.nl', functiesUrl: 'https://x.supabase.co/functions/v1', origins: ['https://taalenrekenenopniveau.nl'], emailSleutel: 'test-sleutel-1234567890' },
};
const F = weekmailHandler(deps);
const roep = (body, sleutel) => F(new Request('https://x.supabase.co/functions/v1/weekmail', { method: 'POST', headers: { authorization: 'Bearer ' + sleutel, 'content-type': 'application/json' }, body: JSON.stringify(body) }));
const SL = await cronSleutel(deps.cfg.emailSleutel);

// ---------- losse rekenregels ----------
const dag = (n, uur = 16) => new Date(Date.UTC(2026, 11, n, uur)).toISOString();
const c = weekCijfers([
  { t: 'item', goed: true, sec: 30, tijd: dag(1) }, { t: 'item', goed: false, sec: 60, tijd: dag(1) }, { t: 'item', goed: true, sec: 4000, tijd: dag(3) },
  { t: 'item', skip: true, goed: false, sec: 5, tijd: dag(3) }, { t: 'fout', tijd: dag(1) },
  { t: 'toets', soort: 'Niveautoets', geslaagd: true, niveau: 5, tijd: dag(3) }, { t: 'niveau', van: 5, naar: 4, tijd: dag(4) },
], { niv: 5 });
gelijk([c.opgaven, c.goed, c.pGoed, c.dagen, c.fouten, c.niveau, c.gehaald, c.omlaag, c.instap], [3, 2, 67, 2, 1, 5, [5], true, false], 'weekcijfers');
gelijk(c.minuten, Math.round((30 + 60 + 1800) / 60), 'lange pauze telt hooguit 30 minuten');
const w = weekCijfers([], { week: { '2026-48': { aantal: 12 }, '2026-49': { aantal: 40 } }, proef: [{ cijfer: 7.5 }] });
gelijk([w.opgaven, w.woordjes, w.proefCijfer], [40, true, '7,5'], 'woordjes: laatste week en cijfer proefoverhoring');
gelijk(appsVan({ pakket: 'combi', extra: ['engels', 'woordjes'] }).sort(), ['engels', 'rekenen', 'taal', 'woordjes'], 'apps van pakket + extra');
gelijk(appsVan({ pakket: 'taal', extra: [] }), ['taal'], 'alleen taal');

// html is veilig: een kindnaam met tekens wordt ontsmet (de database staat <>"& al niet toe, maar dubbel is beter)
const m = maakWeekmail({ kinderen: [{ naam: "Ma'x", apps: [{ app: 'taal', cijfers: c }] }], portaal: 'https://p/account.html', uitLink: 'https://u/?uit=a.b' });
ok(m.html.includes('Ma&#39;x') && !m.html.includes("Ma'x"), 'naam ontsmet in html');
ok(m.onderwerp.startsWith("Weekoverzicht: Ma'x oefende"), 'onderwerp met naam en minuten: ' + m.onderwerp);
ok(m.html.includes('https://u/?uit=a.b') && m.tekst.includes('https://u/?uit=a.b'), 'afmeldlink in html en tekst');
ok(m.html.includes('Niveautoets gehaald'), 'gehaalde toets genoemd');

// ---------- ouders in de database ----------
async function ouder(email, { pakket = 'combi', extra = [], status = 'actief', tot = '2027-01-01', weekmail = true } = {}) {
  const id = (await q('insert into auth.users(email) values ($1) returning id', [email]))[0].id;
  await q('insert into public.ouders(id, weekmail) values ($1, $2) on conflict (id) do update set weekmail = $2', [id, weekmail]);
  await q('insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, extra) values ($1,$2,$3,$4,$5,$6)', [id, pakket, 'maand', status, tot, extra]);
  return id;
}
const kind = async (ouderId, naam) => (await q("insert into public.kinderen(ouder_id, naam, groep) values ($1,$2,'groep 5') returning id", [ouderId, naam]))[0].id;
const A = await ouder('a@voorbeeld.nl', { extra: ['engels'] }), kA = await kind(A, 'Lauren'), kA2 = await kind(A, 'Malon');
const B = await ouder('b@voorbeeld.nl', { weekmail: false }); await kind(B, 'Bo');
const C = await ouder('c@voorbeeld.nl', { status: 'beeindigd', tot: '2026-11-01' }); await kind(C, 'Cas');
await ouder('d@voorbeeld.nl');                                       // nog geen kind
const E = await ouder('kapot@voorbeeld.nl', { pakket: 'taal' }); await kind(E, 'Eva');
let n = 0;
const ev = (k, app, data, tijd) => q('insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1,$2,$3,$4,$5)', [k, app, 'e' + (++n), JSON.stringify(data), tijd]);
for (let i = 0; i < 10; i++) await ev(kA, 'rekenen', { t: 'item', goed: i < 8, sec: 60 }, dag(3 + (i % 2)));
await ev(kA, 'taal', { t: 'item', goed: true, sec: 600 }, dag(1));         // 1 december: valt binnen de week tot 6 december
await ev(kA, 'taal', { t: 'item', goed: true, sec: 600 }, '2026-11-20T16:00:00Z');   // 20 november: buiten de week
await q("insert into public.voortgang(kind_id, app, staat) values ($1,'rekenen',$2)", [kA, JSON.stringify({ niv: 6 })]);

// ---------- de geplande taak ----------
gelijk((await roep({}, 'fout')).status, 401, 'zonder juiste sleutel: geweigerd');
gelijk((await F(new Request('https://x.supabase.co/functions/v1/weekmail'))).status, 405, 'GET zonder afmeldlink: niet toegestaan');
let r = await (await roep({ proef: true }, SL)).json();
gelijk([r.verstuurd, verstuurd.length], [2, 0], 'proef rekent uit maar verstuurt niets');
r = await (await roep({ voorbeeld: true }, SL)).json();
gelijk(verstuurd.map(x => x.naar), ['info@taalenrekenenopniveau.nl'], 'voorbeeld gaat alleen naar het eigen info-adres');
ok(verstuurd[0].onderwerp.startsWith('[Voorbeeld] '), 'voorbeeld herkenbaar in onderwerp');
ok(!(await q('select weekmail_laatst from public.ouders where id = $1', [A]))[0].weekmail_laatst, 'voorbeeld telt niet als verstuurde weekmail');
verstuurd.length = 0;
r = await (await roep({}, SL)).json();
gelijk([r.verstuurd, r.mislukt, r.overgeslagen], [1, 1, 2], 'alleen lopend abonnement met kind en weekmail aan; mislukte mail geteld');
gelijk(verstuurd.map(x => x.naar), ['a@voorbeeld.nl'], 'naar de juiste ouder');
const mail = verstuurd[0];
ok(mail.onderwerp === 'Weekoverzicht van Lauren en Malon', 'onderwerp twee kinderen: ' + mail.onderwerp);
ok(mail.tekst.includes('Rekenen op Niveau: 10 min. op 2 dagen · 10 opgaven, 80% goed · niveau 6'), 'cijfers rekenen in de mail');
ok(mail.tekst.includes('Taal op Niveau: 10 min. op 1 dag · 1 opgaven, 100% goed'), 'alleen taal van deze week');
ok(mail.tekst.includes('Engels op Niveau: deze week niet geoefend'), 'extra Engels staat erin');
ok(mail.tekst.includes('Malon heeft deze week niet geoefend'), 'kind zonder oefenen genoemd');
ok(mail.uitLink.startsWith('https://x.supabase.co/functions/v1/weekmail?uit=' + A + '.'), 'persoonlijke afmeldlink');
ok((await q('select weekmail_laatst from public.ouders where id = $1', [A]))[0].weekmail_laatst, 'datum laatste mail bewaard');
ok(!(await q('select weekmail_laatst from public.ouders where id = $1', [E]))[0].weekmail_laatst, 'mislukte mail: later opnieuw');

// niet dubbel binnen 6 dagen, wel weer een week later
verstuurd.length = 0;
NU = new Date(+NU + 3 * 864e5); await roep({}, SL);
gelijk(verstuurd.length, 0, 'binnen 6 dagen geen tweede mail');
NU = new Date(+NU + 4 * 864e5); await roep({}, SL);
gelijk(verstuurd.map(x => x.naar), ['a@voorbeeld.nl'], 'week later weer een mail');
ok(verstuurd[0].onderwerp === 'Weekoverzicht van Lauren en Malon', 'week zonder oefenen: neutraal onderwerp');
// één ouder handmatig (testmail), ook al kreeg die net een mail
verstuurd.length = 0; r = await (await roep({ alleen: 'A@voorbeeld.nl' }, SL)).json();
gelijk(verstuurd.map(x => x.naar), ['a@voorbeeld.nl'], 'testmail naar één adres (hoofdletters maken niet uit)');

// ---------- afmelden met de link ----------
const link = await uitLinkVoor(deps.cfg, A), u = new URL(link);
let p = await F(new Request(link));
ok(p.status === 200 && (await p.text()).includes('<form method="post">'), 'link openen toont eerst een knop');
ok((await q('select weekmail from public.ouders where id = $1', [A]))[0].weekmail, 'alleen openen meldt niet af (virusscanners openen links)');
p = await F(new Request(link, { method: 'POST' }));
ok(p.status === 200 && (await p.text()).includes('afgemeld'), 'knop meldt af');
ok(!(await q('select weekmail from public.ouders where id = $1', [A]))[0].weekmail, 'weekmail staat uit');
p = await F(new Request('https://x.supabase.co/functions/v1/weekmail?uit=' + C + '.' + u.searchParams.get('uit').split('.')[1], { method: 'POST' }));
gelijk(p.status, 400, 'handtekening van een ander werkt niet');
ok((await q('select weekmail from public.ouders where id = $1', [C]))[0].weekmail, 'andere ouder niet afgemeld');
verstuurd.length = 0; NU = new Date(+NU + 8 * 864e5); await roep({}, SL);
gelijk(verstuurd.length, 0, 'na afmelden geen mail meer');

// ---------- aan/uit in het ouderportaal ----------
tokens.tA = { id: A, email: 'a@voorbeeld.nl' };
const OF = ouderHandler(deps);
const portaal = async body => { const x = await OF(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: { origin: 'https://taalenrekenenopniveau.nl', authorization: 'Bearer tA', 'content-type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ http: x.status }, await x.json()); };
gelijk((await portaal({ actie: 'weekmail', aan: true })).weekmail, true, 'portaal: weer aanzetten');
ok((await q('select weekmail from public.ouders where id = $1', [A]))[0].weekmail, 'staat weer aan');
gelijk((await portaal({ actie: 'weekmail', aan: 'ja' })).http, 400, 'portaal: onzin geweigerd');
const st = await portaal({ actie: 'status' });
gelijk(st.weekmail, true, 'status vertelt of de weekmail aan staat');

console.log(`${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
