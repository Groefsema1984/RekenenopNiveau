// Servertest zoals productie: de serverlogica praat via postgres.js (met PG_OPTIES uit pgopties.js, net als deps.ts)
// met Postgres. De gewone platformtest praat rechtstreeks met PGlite en zag daardoor niet dat jsonb als tekst werd
// opgeslagen (13-12). Deze test koppelt een apparaat, slaat voortgang op en controleert dat die als object in de
// database staat en terugkomt bij een tweede apparaat.
// Gebruik: cd platform/tests/pgjs && npm install && node pgjstest.mjs
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import postgres from 'postgres';
import { readFileSync, readdirSync } from 'node:fs';
import { PG_OPTIES } from '../../supabase/functions/_shared/pgopties.js';
import { appHandler } from '../../supabase/functions/_shared/handlers.js';
import { sha256 } from '../../supabase/functions/_shared/regels.js';

let goed = 0, fouten = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const pg = await PGlite.create();
await pg.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on all functions in schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
`);
const map = new URL('../../supabase/migrations/', import.meta.url);
for (const f of readdirSync(map).filter(f => f.endsWith('.sql')).sort()) await pg.exec(readFileSync(new URL(f, map), 'utf8'));

const POORT = 5546;
const srv = new PGLiteSocketServer({ db: pg, port: POORT, host: '127.0.0.1' }); await srv.start();
// zoals deps.ts, maar met één verbinding: de socketserver van PGlite kan er maar één tegelijk aan
const sql = postgres(`postgres://postgres@127.0.0.1:${POORT}/postgres`, Object.assign({}, PG_OPTIES, { max: 1 }));
const q = (tekst, params = []) => sql.unsafe(tekst, params);
const db = { q, tx: fn => sql.begin(t => fn((tekst, params = []) => t.unsafe(tekst, params))) };

try {
  const ouder = (await q("insert into auth.users(email) values ('ouder@voorbeeld.nl') returning id"))[0].id;
  const kind = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Mila', 'groep 6') returning id", [ouder]))[0].id;
  await q("insert into public.abonnementen(ouder_id, pakket, plan, status, proef_eind, betaald_tot) values ($1, 'verkeer', 'maand', 'proef', now() + interval '7 days', now() + interval '7 days')", [ouder]);
  for (const c of ['ABCDEFGH', 'JKLMNPQR']) await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1, $2, 'verkeer', now() + interval '15 minutes')", [await sha256(c), kind]);

  const handler = appHandler({ db, nu: () => new Date(), cfg: { origins: ['http://test'] } });
  const post = async d => { const r = await handler(new Request('http://test/app?app=verkeer', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://test' }, body: JSON.stringify(d) })); return { http: r.status, ...(await r.json()) }; };

  const a = await post({ actie: 'koppel', code: 'ABCD-EFGH' });
  ok(a.http === 200 && a.id && a.code, 'eerste apparaat gekoppeld');
  const staat = { upd: 1000, pt: 40, sterren: 7, w: { '1L1-a': { r: 2 } } };
  const s1 = await post({ actie: 'sync2', id: a.id, code: a.code, staat, events: [{ eid: 'e1', t: 'item', goed: true, tijd: Date.now() }], vak: { n: 3, p: 20 } });
  ok(s1.http === 200, 'voortgang opgeslagen');

  const rij = (await q("select jsonb_typeof(staat) ts, jsonb_typeof(vak) tv, staat from public.voortgang where kind_id = $1 and app = 'verkeer'", [kind]))[0];
  ok(rij && rij.ts === 'object', 'voortgang staat als object in de database (niet als tekst)');
  ok(rij && rij.tv === 'object', 'dossier (vak) staat als object in de database');
  ok(rij && rij.staat && rij.staat.w && rij.staat.w['1L1-a'].r === 2, 'voortgang komt als object terug uit postgres.js');
  const ev = (await q("select jsonb_typeof(data) t from public.leer_events where kind_id = $1", [kind]));
  ok(ev.length >= 1 && ev.every(r => r.t === 'object'), 'antwoorden staan als object in de database');

  const b = await post({ actie: 'koppel', code: 'JKLM-NPQR' });
  ok(b.http === 200 && b.staat && typeof b.staat === 'object' && b.staat.pt === 40, 'tweede apparaat krijgt de voortgang als object');
  const s2 = await post({ actie: 'sync2', id: b.id, code: b.code, staat: { upd: 2000, pt: 5, sterren: 1, w: { '1L1-b': { r: 1 } } }, events: [] });
  ok(s2.staat && s2.staat.w['1L1-a'] && s2.staat.w['1L1-b'], 'samenvoegen tussen apparaten werkt via postgres.js');
  ok(s2.staat && s2.staat.pt === 40 && s2.staat.sterren === 7, 'nieuwer apparaat zet sterren en punten niet terug');
} catch (e) { fouten++; console.log('✗ test stopte: ' + (e && e.stack || e)); }
finally { await sql.end(); await srv.stop(); }

console.log(`\nServertest via postgres.js: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
