// Test van de nachtelijke ketentest zelf: tegen de echte serverlogica (school.js) op PGlite, via een lokale webserver.
import http from 'node:http';
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
import { maak, test, OPRUIM_SQL, KETEN } from '../tools/ketentest.mjs';
let fouten = 0; const ok = (v, t) => { console.log((v ? '✓ ' : '✗ ') + t); if (!v) fouten++; };
const { pg, q, db } = await maakDb();
const F = schoolHandler({ db, nu: () => new Date(), async wie() { return null; }, cfg: { origins: ['https://rekenenopniveau.nl'] } });
const srv = http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const r = await F(new Request('http://x' + req.url, { method: req.method, headers: Object.assign({}, req.headers, { 'x-forwarded-for': '10.1.1.1' }), body: req.method === 'POST' ? body : undefined }));
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text());
}).listen(0);
const basis = 'http://127.0.0.1:' + srv.address().port;
const { sql, codes } = await maak();
ok(!sql.includes(codes.kwaliteitscode) && !sql.includes(codes.groepen[0].docentcode), 'SQL bevat alleen hashes, geen codes');
await pg.exec(sql);
const w = (await q("select wissen_op from public.scholen where prefix = 'ZK'"))[0];
ok(w && new Date(w.wissen_op) - Date.now() < 2 * 864e5, 'testschool heeft een wisdatum van morgen (vangnet)');
const regels = []; const f = await test(codes, basis, 'https://rekenenopniveau.nl', t => regels.push(t));
console.log(regels.map(r => '  ' + r).join('\n'));
ok(f === 0 && regels.length >= 6, 'de ketentest slaagt tegen de echte serverlogica');
ok(!regels.join(' ').includes(codes.kwaliteitscode) && !regels.join(' ').includes(codes.groepen[0].leerlingen[0].code), 'geen codes in de uitvoer (logboek)');
await pg.exec(OPRUIM_SQL);
ok((await q("select count(*)::int n from public.scholen where prefix = $1", [KETEN.prefix]))[0].n === 0 && (await q('select count(*)::int n from public.leerlingen'))[0].n === 0 && (await q('select count(*)::int n from prive.school_codes'))[0].n === 0, 'opruimen wist school, leerlingen en codes');
const slecht = await test(codes, basis, 'https://rekenenopniveau.nl', () => {});
ok(slecht > 0, 'na opruimen faalt de ketentest (hij test echt iets)');
srv.close(); console.log(fouten ? `\n${fouten} fout(en)` : '\nketentesttest: alles goed'); process.exit(fouten ? 1 : 0);
