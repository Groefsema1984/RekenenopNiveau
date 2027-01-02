// Test van het weekoverzicht voor ouders (sinds 3-12-2026 in het portaal, niet meer per e-mail): echte database (PGlite) met de echte migraties en de echte serverlogica.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/weekmailtest.mjs
import { maakDb } from './testdb.mjs';
import { weekmailHandler, weekCijfers, maakWeekmail, cronSleutel, appsVan } from '../supabase/functions/_shared/weekmail.js';
import { ouderHandler } from '../supabase/functions/_shared/handlers.js';
import { snoeiTpa, mergeStaat, hernoemTpa, hmac, tpaOmzetSql, TPA_OUD_SQL } from '../supabase/functions/_shared/regels.js';
const TS = 'testsleutel-tpa';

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
gelijk([c.opgaven, c.goed, c.pGoed, c.dagen, c.fouten, c.niveau, c.gehaald, c.omlaag, c.instap], [3, 2, 67, 2, 1, 5, [6], true, false], 'weekcijfers (niveautoets 5 gehaald = door naar niveau 6)');
{ const { naarNiveaus } = await import('../supabase/functions/_shared/weekmail.js');
  gelijk(naarNiveaus([{ t: 'toets', soort: 'Taaltoets', niveau: 1, geslaagd: true }, { t: 'toets', soort: 'Oefentoets', examen: 'x', niveau: 3, geslaagd: true },
    { t: 'toets', soort: 'Voormeting', niveau: 2, geslaagd: true }, { t: 'toets', soort: 'Instaptoets', niveau: 4, geslaagd: true },
    { t: 'toets', soort: 'Niveautoets', naar: 5, geslaagd: true }, { t: 'toets', soort: 'Rekentoets', niveau: 12, geslaagd: true }, { t: 'toets', soort: 'Taaltoets', niveau: 2, geslaagd: false },
    { t: 'toets', soort: 'Luistertoets', niveau: 6, geslaagd: true }, { t: 'toets', soort: 'Niveautoets', niveau: 3, geslaagd: true }]),
  [2, 5], 'naarNiveaus: gehaalde niveautoets 1 = door naar 2; oefen-, luister-, instaptoets, meting, niveau 12, gezakt en een herhaalde lagere toets tellen niet');
  gelijk(naarNiveaus([{ t: 'toets', soort: 'Instaptoets', niveau: 6, geslaagd: true, tijd: 1 }, { t: 'toets', soort: 'Rekentoets', niveau: 3, geslaagd: true, tijd: 2 }, { t: 'toets', soort: 'Rekentoets', niveau: 6, geslaagd: true, tijd: 3 }]),
    [7], 'naarNiveaus: een toets onder het instapniveau is herhaling');
  gelijk(naarNiveaus([{ t: 'toets', soort: 'Niveautoets', niveau: 9, geslaagd: true }], 'digitaal'), [], 'naarNiveaus: Digitaal heeft 9 niveaus, na toets 9 geen niveau 10'); }
gelijk(c.minuten, Math.round((30 + 60 + 1800) / 60), 'lange pauze telt hooguit 30 minuten');
// 23-12-2026: t:'oefen' (herhaling, vraag na een hint, Topo, Begrijpend Lezen) telt mee, precies één keer per vraag
{ const mix = weekCijfers([
    { t: 'item', goed: true, sec: 60, tijd: dag(2) }, { t: 'oefen', goed: false, sec: 120, tijd: dag(2) }, { t: 'oefen', goed: true, sec: 60, tijd: dag(5) },
    { t: 'oefen', skip: true, goed: null, sec: 9, tijd: dag(5) }, { t: 'antw', goed: true, tijd: dag(5) }, { t: 'toets', soort: 'Instaptoets', tijd: dag(5) },
  ], { niv: 3 });
  gelijk([mix.opgaven, mix.goed, mix.pGoed, mix.minuten, mix.dagen], [3, 2, 67, 4, 2], 'item + oefen samen: elke vraag één keer, andere events tellen niet');
  const oud = weekCijfers([{ t: 'item', goed: true, sec: 60, tijd: dag(2) }, { t: 'item', goed: false, sec: 60, tijd: dag(2) }], {});
  gelijk([oud.opgaven, oud.minuten], [2, 2], 'oude app-versie (alleen item): telt zoals voorheen');
  const alleenOefen = weekCijfers([{ t: 'oefen', goed: true, sec: 30, tijd: dag(6) }, { t: 'oefen', goed: true, sec: 30, tijd: dag(6) }], {}, new Date(Date.UTC(2026, 11, 6, 20)));
  gelijk([alleenOefen.opgaven, alleenOefen.minuten, alleenOefen.perDag.at(-1)], [2, 1, 1], 'alleen oefen (Topo, Begrijpend Lezen): telt mee, ook per dag'); }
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

// ---------- opgaven en minuten over dezelfde 7 kalenderdagen (keuring 23-12, W5) ----------
{
  const nu = new Date('2026-12-23T10:00:00Z');   // 11:00 in Nederland
  const ev = [{ t: 'item', goed: true, sec: 60, tijd: Date.parse('2026-12-16T22:30:00Z') },   // 16-12 23:30 NL: 7 dagen terug, valt buiten de 7 kalenderdagen
              { t: 'item', goed: false, sec: 60, tijd: Date.parse('2026-12-16T23:30:00Z') },   // 17-12 00:30 NL: eerste van de 7 dagen
              { t: 'oefen', goed: true, sec: 60, tijd: +nu - 60e3 }];
  const c = weekCijfers(ev, {}, nu, 'rekenen');
  ok(c.opgaven === 2 && c.goed === 1 && c.minuten === 2 && c.perDag[0] === 1 && c.perDag[6] === 1, 'opgaven en minuten tellen allebei de 7 kalenderdagen: ' + JSON.stringify([c.opgaven, c.minuten, c.perDag]));
}
// ---------- oefentijd uit de staat (23-12-2026): per dag de grootste meting, ook met terugwerkende kracht ----------
{
  const nu = new Date('2026-12-23T10:00:00Z');
  const sl = i => new Date(+nu - i * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  const ev = [{ t: 'item', goed: true, sec: 300, tijd: +nu - 3600e3 }];   // 5 minuten aan vragen vandaag
  const staat = { dag: { [sl(0)]: 900, [sl(2)]: 600, [sl(20)]: 1200, [sl(40)]: 3000 } };   // 15 min vandaag, 10 min eergisteren, 20 min 20 dagen terug
  const c = weekCijfers(ev, staat, nu, 'rekenen');
  ok(c.minuten === 25, 'week: per dag de grootste meting, niet opgeteld (15 + 10): ' + c.minuten);
  ok(c.minutenMaand === 45, 'maand: laatste 30 dagen uit de staat (15 + 10 + 20): ' + c.minutenMaand);
  ok(c.perDag[6] === 15 && c.perDag[4] === 10, 'perDag neemt de staat-tijd over');
  const c2 = weekCijfers([], { tijd: { [sl(1)]: 450 } }, nu, 'topo');
  ok(c2.minuten === 8 && c2.minutenMaand === 8, 'Topo: tijd uit S.tijd: ' + c2.minuten);
  const c3 = weekCijfers([], { dag: { [sl(1)]: 3 } }, nu, 'verkeer');
  ok(c3.minuten === 0 && c3.minutenMaand === undefined, 'Verkeer: S.dag zijn rondes, geen tijd');
  const c5 = weekCijfers([{ t: 'antw', goed: true, tijd: +nu }, { t: 'antw', goed: false, tijd: +nu }], null, nu, 'topo');
  ok(c5.opgaven === 2 && c5.pGoed === 50, 'Topo: antw telt als vraag');
  ok(weekCijfers([{ t: 'antw', goed: true, tijd: +nu }], null, nu, 'rekenen').opgaven === 0, 'antw telt alleen bij Topo');
  const c6 = weekCijfers([{ t: 'oefen', goed: true, tijd: +nu }], { tijd: { [sl(0)]: 120 } }, nu, 'lezen');
  ok(c6.opgaven === 1 && c6.minuten === 2, 'Begrijpend Lezen: oefen-signaal en B.tijd');
  const c7 = weekCijfers([], { dag: { [sl(0)]: 1800 }, tpa: { school: { [sl(0)]: 1800 }, thuis: { [sl(0)]: 1200 } } }, nu, 'rekenen');
  ok(c7.minuten === 50, 'twee apparaten op één dag tellen op (30 + 20): ' + c7.minuten);
  const c8 = weekCijfers([], { dag: { [sl(0)]: 1800 }, tpa: { nieuw: { [sl(0)]: 600 } } }, nu, 'rekenen');
  ok(c8.minuten === 30, 'oude tijd van vóór de tijd per apparaat blijft staan: ' + c8.minuten);
  const sn = snoeiTpa({ tpa: { pabcd1234: { '2026-01-01': 60 }, x: { [sl(1)]: 30, '2026-09-01': 10 } } }, +nu);
  ok(!sn.tpa.pabcd1234 && sn.tpa.x[sl(1)] === 30 && !sn.tpa.x['2026-09-01'], 'tijd per apparaat: ouder dan 62 dagen eruit');
  /* apparaatnummer per account (keuring 16 r3): oude nummers worden per account omgezet, niet weggegooid; oefentijd zakt niet */
  const metOud = () => ({ dag: {}, tpa: { k3x9q2ab: { [sl(0)]: 600 }, b7b7b7b7: { [sl(0)]: 300 }, pk3x9q2ab: { [sl(0)]: 120 } } });
  const thuisT = await hernoemTpa(metOud(), 'kind-1', TS), schoolT = await hernoemTpa(metOud(), 'leerling-1', TS), nogEens = await hernoemTpa(await hernoemTpa(metOud(), 'kind-1', TS), 'kind-1', TS);
  const oK = Object.keys(thuisT.tpa).filter(k => /^o[0-9a-f]{8}$/.test(k));
  ok(oK.length === 2 && thuisT.tpa.pk3x9q2ab && !thuisT.tpa.k3x9q2ab && weekCijfers([], thuisT, nu, 'rekenen').minuten === 17, 'oude nummers omgezet naar o + hash, niets weg: ' + JSON.stringify(thuisT.tpa));
  ok(oK.includes('o' + (await hmac(TS, 'tpa:k3x9q2ab|kind-1')).slice(0, 8)) && !oK.includes('o' + (await hmac('ander geheim', 'tpa:k3x9q2ab|kind-1')).slice(0, 8)), 'omzetten = o + HMAC met het servergeheim (zonder geheim niet terug te rekenen)');
  ok(JSON.stringify(await hernoemTpa(metOud(), 'kind-1', '')) === JSON.stringify(metOud()), 'zonder servergeheim verandert er niets');
  ok(!Object.keys(schoolT.tpa).some(k => oK.includes(k)), 'thuis en school krijgen voor hetzelfde oude nummer een ander omgezet nummer');
  ok(JSON.stringify(nogEens) === JSON.stringify(thuisT), 'twee keer omzetten geeft hetzelfde');
  /* de server heeft het oude nummer al omgezet, de app stuurt het nog één keer mee plus nieuwe tijd: geen dubbele minuten */
  const opServer = await hernoemTpa({ upd: 1, dag: {}, tpa: { k3x9q2ab: { [sl(0)]: 600 } } }, 'kind-1', TS), vanApp = { upd: 2, dag: {}, tpa: { k3x9q2ab: { [sl(0)]: 600 }, pk3x9q2ab: { [sl(0)]: 300 } } };
  const samen = mergeStaat(opServer, await hernoemTpa(JSON.parse(JSON.stringify(vanApp)), 'kind-1', TS)), cd = weekCijfers([], samen, nu, 'rekenen');
  ok(cd.minuten === 15 && Object.keys(samen.tpa).length === 2, 'oud nummer nog eens meegestuurd: 10 + 5 minuten, niet 20 + 5: ' + cd.minuten + ' ' + JSON.stringify(samen.tpa));
  const terug = mergeStaat(await hernoemTpa(JSON.parse(JSON.stringify(vanApp)), 'kind-1', TS), opServer);
  ok(weekCijfers([], terug, nu, 'rekenen').minuten === 15, 'ook als de oude staat nieuwer is, telt de tijd niet dubbel');
  /* keuring 16 r4: veel oude nummers (5) plus nieuwe: eerst omzetten, dan pas de grens van 8, dan zakt er niets */
  const vijf = { upd: 1, dag: {}, tpa: {} }; for (let i = 0; i < 5; i++) vijf.tpa['oud' + i + 'abcd'] = { [sl(0)]: 60 + i };
  const vijfApp = { upd: 2, dag: {}, tpa: JSON.parse(JSON.stringify(vijf.tpa)) }; vijfApp.tpa.pnieuw001 = { [sl(0)]: 100 };
  const vijfOm = await hernoemTpa(JSON.parse(JSON.stringify(vijf)), 'kind-1', TS), vijfSamen = mergeStaat(vijfOm, await hernoemTpa(vijfApp, 'kind-1', TS));
  ok(weekCijfers([], vijfSamen, nu, 'rekenen').minuten === Math.round((60 + 61 + 62 + 63 + 64 + 100) / 60) && Object.keys(vijfSamen.tpa).length === 6, '5 oude nummers: na omzetten en samenvoegen alle tijd er nog (' + Object.keys(vijfSamen.tpa).length + ' apparaten)');
  /* volgorde live: eerst de vakken (nieuwe app), dan de server. Nieuwe app + oude server: oude server voegt alleen samen, niets dubbel */
  const oudeServer = mergeStaat({ upd: 1, dag: {}, tpa: { k3x9q2ab: { [sl(0)]: 600 } } }, { upd: 2, dag: {}, tpa: { k3x9q2ab: { [sl(0)]: 600 }, pk3x9q2ab: { [sl(0)]: 300 } } });
  ok(weekCijfers([], oudeServer, nu, 'rekenen').minuten === 15, 'eerst de vakken live: nieuwe app met de oude server telt 10 + 5 minuten');
  const daarna = await hernoemTpa(JSON.parse(JSON.stringify(oudeServer)), 'kind-1', TS);
  ok(weekCijfers([], daarna, nu, 'rekenen').minuten === 15 && !daarna.tpa.k3x9q2ab, 'daarna de server live: omgezet, nog steeds 15 minuten');
  const veel = { tpa: {} }; for (let i = 0; i < 10; i++) veel.tpa['p000000a' + i] = { [sl(i)]: 15 };
  snoeiTpa(veel, +nu); ok(Object.keys(veel.tpa).length === 8 && veel.tpa.p000000a0 && !veel.tpa.p000000a9, 'hooguit 8 apparaten, de recentste blijven');
  // zomer-/wintertijd: elke kalenderdag precies één keer
  for (const [nuT, dagK] of [['2026-10-25T23:30:00Z', '2026-10-25'], ['2026-10-26T08:00:00Z', '2026-10-25'], ['2027-03-28T22:30:00Z', '2027-03-28'], ['2027-03-29T09:00:00Z', '2027-03-28'], ['2027-03-30T00:30:00Z', '2027-03-28']]) {
    const cz = weekCijfers([], { dag: { [dagK]: 1800 } }, new Date(nuT), 'rekenen');
    ok(cz.minuten === 30 && cz.minutenMaand === 30 && cz.perDag.filter(x => x === 30).length === 1, `wissel zomer-/wintertijd (${nuT}): 30 min blijft 30: ${cz.minuten}/${cz.minutenMaand}`);
  }
  const ce = weekCijfers([{ t: 'item', goed: true, sec: 600, tijd: Date.parse('2026-10-25T23:30:00Z') }], null, new Date('2026-10-26T08:00:00Z'), 'rekenen');
  ok(ce.minuten === 10 && ce.perDag[6] === 10, 'event net na middernacht (wintertijd) telt op de goede dag');
  const cp = weekCijfers([], { dag: { [sl(0)]: 1800 }, tpa: { a: { [sl(0)]: 6 * 3600 }, b: { [sl(0)]: 4 * 3600 } } }, nu, 'rekenen');
  ok(cp.minuten === 240 && cp.minutenMaand === 240, 'plafond: hooguit 4 uur per vak per dag: ' + cp.minuten);
  const cv = weekCijfers(Array.from({ length: 40 }, (_, i) => ({ t: 'item', goed: true, sec: 1800, tijd: +nu - i * 1000 })), null, nu, 'rekenen');
  ok(cv.minuten === 240, 'plafond geldt ook voor tijd uit vraag-events: ' + cv.minuten);
  const c4 = weekCijfers(ev, null, nu, 'rekenen');
  ok(c4.minuten === 5, 'zonder staat: alleen de events');
}

// ---------- de weekmail is gestopt: er gaat niets meer uit ----------
const id = (await q("insert into auth.users(email) values ('oabc@ouder.op-niveau.nl') returning id"))[0].id;
await q('insert into public.ouders(id) values ($1) on conflict do nothing', [id]);
await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot) values ($1, 'combi', 'maand', 'actief', '2027-01-01')", [id]);
const k = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Vos', 'groep 5') returning id", [id]))[0].id;
await q("insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1, 'rekenen', 'e1', $2, $3)", [k, JSON.stringify({ t: 'item', goed: true, sec: 120 }), dag(5)]);
await q("insert into public.voortgang(kind_id, app, staat) values ($1, 'rekenen', $2)", [k, JSON.stringify({ niv: 4 })]);
let r = await roep({}, SL); let j = await r.json();
ok(r.status === 200 && j.gestopt === true && j.verstuurd === 0 && verstuurd.length === 0, 'geplande taak: niets verstuurd');
r = await roep({ voorbeeld: true }, 'onzin'); ok((await r.json()).verstuurd === 0 && verstuurd.length === 0, 'ook geen voorbeeldmail');
const pg = await F(new Request('https://x.supabase.co/functions/v1/weekmail?uit=' + id + '.abc'));
ok(pg.status === 200 && /ouderportaal/.test(await pg.text()), 'oude afmeldlink geeft een nette pagina');
// ---------- nachtelijke opruiming: tijd per apparaat ouder dan 62 dagen eruit, ook zonder sync ----------
{
  const vandaagS = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  await q("update public.voortgang set staat = $2 where kind_id = $1 and app = 'rekenen'", [k, JSON.stringify({ niv: 4, tpa: { oud: { '2020-01-01': 60 }, x: { [vandaagS]: 30, '2020-02-02': 10 }, k3x9q2ab: { [vandaagS]: 20 }, pabcdefgh: { [vandaagS]: 10 } } })]);
  await q('select prive.opruimen()');
  const st = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [k]))[0].staat;
  ok(!st.tpa.oud && st.tpa.x[vandaagS] === 30 && !st.tpa.x['2020-02-02'] && st.niv === 4 && st.tpa.k3x9q2ab[vandaagS] === 20 && st.tpa.pabcdefgh[vandaagS] === 10, 'nachtelijke opruiming: tpa ouder dan 62 dagen weg, de rest blijft: ' + JSON.stringify(st));
  await q("update public.voortgang set staat = $2 where kind_id = $1 and app = 'rekenen'", [k, JSON.stringify({ niv: 4 })]);
  // ook op school (leerling_voortgang) gaat tpa ouder dan 62 dagen eruit
  const sch = (await q("insert into public.scholen(naam) values ('Testschool') returning id"))[0].id;
  const kl = (await q("insert into public.klassen(school_id, naam, groep) values ($1, 'G5', 'groep 5') returning id", [sch]))[0].id;
  const ll = (await q("insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ($1, $2, 1, 'tpa-test') returning id", [sch, kl]))[0].id;
  await q("insert into public.leerling_voortgang(leerling_id, app, staat) values ($1, 'rekenen', $2)", [ll, JSON.stringify({ niv: 3, tpa: { oud: { '2020-01-01': 60 }, x: { [vandaagS]: 30, '2020-02-02': 10 }, k3x9q2ab: { [vandaagS]: 20 }, pabcdefgh: { [vandaagS]: 10 } } })]);
  await q('select prive.opruimen()');
  const sl2 = (await q("select staat from public.leerling_voortgang where leerling_id = $1", [ll]))[0].staat;
  ok(!sl2.tpa.oud && sl2.tpa.x[vandaagS] === 30 && !sl2.tpa.x['2020-02-02'] && sl2.niv === 3 && sl2.tpa.k3x9q2ab[vandaagS] === 20 && sl2.tpa.pabcdefgh[vandaagS] === 10, 'nachtelijke opruiming op school: tpa ouder dan 62 dagen weg: ' + JSON.stringify(sl2));
  /* omzetscript bij het live zetten (platform/tpa-omzetten.mjs): thuis en school, idempotent, alleen als tpa niet intussen veranderde */
  await q("update public.voortgang set staat = $2 where kind_id = $1 and app = 'rekenen'", [k, JSON.stringify({ niv: 4, tpa: { k3x9q2ab: { [vandaagS]: 20 }, pabcdefgh: { [vandaagS]: 10 } } })]);
  const rijenOud = [];
  for (const tabel of ['voortgang', 'leerling_voortgang']) for (const r of await q(TPA_OUD_SQL(tabel))) rijenOud.push({ ...r, tabel });
  const zin = await tpaOmzetSql(rijenOud, TS); for (const z of zin) await q(z);
  const vt = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [k]))[0].staat.tpa;
  const lt = (await q("select staat from public.leerling_voortgang where leerling_id = $1", [ll]))[0].staat.tpa;
  const oT = 'o' + (await hmac(TS, 'tpa:k3x9q2ab|' + k)).slice(0, 8), oL = 'o' + (await hmac(TS, 'tpa:k3x9q2ab|' + ll)).slice(0, 8);
  ok(rijenOud.length === 2 && zin.length === 2 && vt[oT][vandaagS] === 20 && lt[oL][vandaagS] === 20 && !vt.k3x9q2ab && !lt.k3x9q2ab && oT !== oL && vt.pabcdefgh[vandaagS] === 10, 'omzetscript: oud nummer thuis en op school omgezet naar verschillende nummers, tijd blijft: ' + JSON.stringify([vt, lt]));
  const nog = []; for (const tabel of ['voortgang', 'leerling_voortgang']) for (const r of await q(TPA_OUD_SQL(tabel))) nog.push(r);
  ok(nog.length === 0, 'omzetscript: tweede keer niets meer te doen');
  const ouderwets = [{ tabel: 'voortgang', id: k, app: 'rekenen', tpa: { k3x9q2ab: { [vandaagS]: 5 } } }];
  for (const z of await tpaOmzetSql(ouderwets, TS)) await q(z);
  ok((await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [k]))[0].staat.tpa[oT][vandaagS] === 20, 'omzetscript: tpa intussen veranderd, dan niets overschrijven');
  ok((await tpaOmzetSql([{ tabel: 'voortgang; drop', id: k, app: 'rekenen', tpa: { k3x9q2ab: {} } }, { tabel: 'voortgang', id: "x' or '1'='1", app: 'rekenen', tpa: { k3x9q2ab: {} } }], TS)).length === 0, 'omzetscript: alleen bekende tabellen en echte id\'s');
  await q('delete from public.scholen where id = $1', [sch]);
}
// ---------- weekoverzicht in het portaal ----------
tokens.t = { id, email: 'oabc@ouder.op-niveau.nl' };
const OF = ouderHandler(deps);
r = await OF(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, body: JSON.stringify({ actie: 'weekoverzicht' }) }));
j = await r.json();
ok(j.ok && j.kinderen.length === 1 && j.kinderen[0].bijnaam === 'Vos' && j.kinderen[0].apps[0].app === 'rekenen' && j.kinderen[0].apps[0].cijfers.opgaven === 1, 'portaal: weekoverzicht per kind en programma');
ok(Array.isArray(j.kinderen[0].apps[0].cijfers.perDag) && j.kinderen[0].apps[0].cijfers.perDag.length === 7, 'portaal: minuten per dag (7 dagen) voor het grafiekje');

console.log(`weekmailtest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
