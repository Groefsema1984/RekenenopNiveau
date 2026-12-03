// Op Niveau · serverlogica voor scholen (edge function `school`)
// © 2026 Op Niveau. Alle rechten voorbehouden.
//
// Drie soorten gebruikers, elk met een eigen manier van inloggen:
//   leerling         inlogcode van het kaartje (10 tekens) → apparaattoken; daarna sync2 zoals thuis
//   leerkracht       docentcode van de klas (16 tekens, geen e-mail of naam) → sessie van hooguit 12 uur; ziet alleen die klas.
//                    Of (andere scholen) een Supabase-account met e-mail + code, uitgenodigd door de school.
//   schoolbeheerder  idem, rol 'beheerder': klassen, leerlingen, inlogcodes, leerkrachten, export en wissen
//   Op Niveau        beheerder van het platform (tabel beheerders + tweestapsverificatie): scholen aanmaken,
//                    en elke school beheren alsof hij schoolbeheerder is (voor scholen zonder eigen beheerder)
//
// Wat er van een leerling op de server staat: nummer in de klas, de leervoortgang per app en de gebeurtenissen
// (fouten, toetsen, signalen). Geen naam, geen e-mail, geen geboortedatum. Welk nummer bij welk kind hoort,
// staat alleen op een papieren lijst bij de leerkracht.
// Alle tabellen zijn dicht voor de API (RLS zonder policies); alleen deze functie komt erbij.
import { Fout, veilig, leesJson, ip, rem, remVol, noteer } from './handlers.js';
import { statsSql, meldSql, sjabloonLijst } from './kwaliteit.js';
import { APPS, MAX_STAAT_BYTES, MAX_EVENTS, MAX_EVENT_BYTES, nieuwToken, sha256, normaliseerKoppelcode, mergeStaat, schoonStaat } from './regels.js';

export const SCHOOL = {
  MAX_PER_KLAS: 40,          // leerlingen per klas (codes in één keer)
  MAX_KLASSEN: 80,           // klassen per school
  MAX_APPARATEN: 20,         // tegelijk ingelogde apparaten per leerling per app (schoolcomputers wisselen)
  UITNODIGING_DAGEN: 14,
  SIGNAAL_DAGEN: 14,         // signalen (vastgelopen, snel klikken) zo lang in het overzicht
  EVENTS_ANALYSE: 5000,      // zoveel recente fouten per klas voor 'hardnekkigste fouten' en denkfouten
  // Rem op inloggen met een inlogcode (per kwartier). Op school delen alle leerlingen (soms de hele school)
  // één internetadres, dus een goede inlogcode telt daar ruim mee. Raden remmen we af op de FOUTE codes:
  // met ±49 bits per code en hooguit 100 foute pogingen per kwartier per adres is raden kansloos.
  INLOG_PER_ADRES: 1500,     // alle pogingen vanaf één adres (een grote school die tegelijk begint)
  INLOG_ALLE: 30000,         // alle pogingen samen (bescherming van de database)
  FOUT_PER_ADRES: 100,       // foute inlogcodes vanaf één adres (typefouten van meerdere klassen)
  FOUT_ALLE: 3000,           // foute inlogcodes samen (raden vanaf veel adressen tegelijk)
  INLOG_PER_LEERLING: 20,    // keer inloggen met dezelfde code
  DOCENT_UUR: 12,            // zo lang blijft een leerkracht ingelogd met een docentcode
  DOCENT_FOUT_PER_ADRES: 30, // foute docentcodes per kwartier vanaf één adres (±79 bits per code: raden is kansloos)
  DOCENT_FOUT_ALLE: 300,     // foute docentcodes per kwartier samen
};
// wat een leerkracht met alleen een docentcode mag: de eigen klas bekijken en de kaartjes van die klas beheren
const DOCENTCODE_ACTIES = new Set(['ik', 'overzicht', 'leerling', 'klasinstelling', 'analyse', 'effect', 'klas_leerlingen', 'leerling_nieuwe_code', 'leerling_erbij', 'leerling_verwijderen', 'iep', 'werkbladdata']);
// soorten gebeurtenissen die we bewaren; 'item' (elke beantwoorde vraag) houden we niet bij per leerling
const SOORTEN = new Set(['fout', 'toets', 'signaal', 'niveau']);
const GROEP = /^(groep [3-8]|klas [1-6] (vmbo|vmbo-bb|vmbo-kb|mavo|havo|vwo))$/;
const ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// ---------- codes ----------
export function nieuweInlogcode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(32)); let s = '';
  for (let i = 0; s.length < 10; i++) { if (i >= b.length) return nieuweInlogcode(rnd); if (b[i] < 248) s += ALFABET[b[i] % 31]; }
  return s.slice(0, 5) + '-' + s.slice(5);   // ±49 bits; met de rem op pogingen niet te raden
}
// docentcode: 16 tekens in vier blokjes (±79 bits)
export function nieuweDocentcode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(48)); let s = '';
  for (let i = 0; s.length < 16; i++) { if (i >= b.length) return nieuweDocentcode(rnd); if (b[i] < 248) s += ALFABET[b[i] % 31]; }
  return s.match(/.{4}/g).join('-');
}
const normaliseerDocentcode = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 32);
const vandaagNL = nu => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu);
const tekst = (x, max = 200) => String(x == null ? '' : x).replace(/[<>"&'`\\]/g, '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isUuid = x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const uuid = (x, wat = 'gegevens') => { if (!isUuid(x)) throw new Fout('Ongeldige ' + wat); return x.toLowerCase(); };
const getal = x => { const n = Number(x); return isFinite(n) ? n : null; };
const weergaveNaam = l => 'Nr ' + l.nummer;

async function logS(q, school, user, soort, details = {}) {
  await q('insert into public.school_logboek(school_id, user_id, soort, details) values ($1,$2,$3,$4)', [school, user, soort, JSON.stringify(details)]);
}

// ---------- klasinstelling ----------
const NIVEAUS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
function schoonOpdracht(o) {
  if (!o || typeof o !== 'object') return null;
  const niv = Number(o.niv); if (!NIVEAUS.includes(niv)) return null;
  const r = { titel: tekst(o.titel, 80), niv, gemaakt: Date.now() };
  if (typeof o.dom === 'string' && /^[A-Z]{1,2}$/.test(o.dom)) r.dom = o.dom;
  if (o.sub) r.sub = String(o.sub).replace(/[^a-z]/g, '').slice(0, 20);
  if (o.ld) r.ld = String(o.ld).replace(/[^A-Za-z0-9.]/g, '').slice(0, 40);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(o.tot || ''))) r.tot = String(o.tot);
  r.n = Math.max(5, Math.min(40, Number(o.n) || 10));
  return r;
}
// start leeg = de app kiest zelf het startpunt bij het leerjaar
export function klasInst(inst) {
  const k = inst || {};
  const o = { max: NIVEAUS.includes(k.max) ? k.max : 12, toetsVrij: k.toetsVrij !== false, microfoon: k.microfoon === true, opdracht: k.opdracht || null };
  if (NIVEAUS.includes(k.start)) o.start = k.start;
  return o;
}

// samenvatting voor het klassenoverzicht: alleen korte sleutels met een getal (of leeg)
export function schoneSamenvatting(s) {
  const o = {};
  if (!s || typeof s !== 'object' || Array.isArray(s)) return o;
  for (const [k, v] of Object.entries(s).slice(0, 40)) {
    const sleutel = tekst(k, 40); if (!sleutel || ['Leerling-ID', 'Naam', 'Klas', 'Herstelcode', 'Laatst gezien', 'Signalen'].includes(sleutel)) continue;
    if (v === '' || v === null) o[sleutel] = '';
    else { const n = getal(v); if (n !== null) o[sleutel] = Math.round(n * 10) / 10; }
  }
  return o;
}

// ---------------------------------------------------------------------------
// Ingang
// ---------------------------------------------------------------------------
export function schoolHandler(deps) {
  return req => veilig(req, deps, async () => {
    const app = new URL(req.url).searchParams.get('app');
    if (!APPS.includes(app)) throw new Fout('Onbekende app');
    const d = await leesJson(req, MAX_STAAT_BYTES + MAX_EVENTS * MAX_EVENT_BYTES + 20_000);
    // leerling (geen account, wel een inlogcode of apparaattoken)
    if (d.actie === 'aanmelden') return aanmelden(deps, req, app, d);
    if (d.actie === 'sync2') return syncLeerling(deps, app, d);
    if (d.actie === 'sjablonen') return sjablonenLeerling(deps, app, d);
    // leerkracht met een docentcode: inloggen geeft een sessietoken dat met dc. begint
    if (d.actie === 'docent_code') return docentCode(deps, req, app, d);
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const q = deps.db.q;
    let wie;
    if (token.startsWith('dc.')) {
      const s = (await q(`select s.klas_id, k.school_id from prive.docent_sessies s join public.klassen k on k.id = s.klas_id
                          where s.token_hash = $1 and s.verloopt > now()`, [await sha256(token)]))[0];
      if (!s) throw new Fout('Log opnieuw in met de docentcode.', 401);
      if (!DOCENTCODE_ACTIES.has(d.actie)) throw new Fout('Dit kan alleen Op Niveau of de schoolbeheerder.', 403);
      wie = { id: null, dc: true, klas: s.klas_id, school: s.school_id };
      await rem(q, 'school-dc:' + s.klas_id, 600, 10);
    } else {
      // schoolbeheerder of Op Niveau (of een leerkracht met e-mail): ingelogd met een Supabase-account
      wie = token ? await deps.wie(token) : null;
      if (!wie || !wie.id) throw new Fout('Log opnieuw in.', 401);
      await rem(q, 'school-docent:' + wie.id, 600, 10);
      await uitnodigingenAannemen(deps, wie);
    }
    const ctx = { deps, wie, app, q };
    switch (d.actie) {
      case 'ik':                 return ik(ctx);
      case 'overzicht':          return overzicht(ctx, d);
      case 'leerling':           return leerlingDetail(ctx, d);
      case 'klasinstelling':     return klasinstelling(ctx, d);
      case 'analyse':            return analyse(ctx, d);
      case 'effect':             return effect(ctx, d);
      case 'klas_leerlingen':    return klasLeerlingen(ctx, d);
      case 'leerling_erbij':     return leerlingErbij(ctx, d);
      case 'iep':                return iepOpslaan(ctx, d);
      case 'werkbladdata':       return werkbladData(ctx, d);
      // schoolbeheer
      case 'school':             return schoolInfo(ctx, d);
      case 'klas_maken':         return klasMaken(ctx, d);
      case 'klas_wijzigen':      return klasWijzigen(ctx, d);
      case 'klas_verwijderen':   return klasVerwijderen(ctx, d);
      case 'klas_docentcode':    return klasDocentcode(ctx, d);
      case 'leerlingen_maken':   return leerlingenMaken(ctx, d);
      case 'leerling_wijzigen':  return leerlingWijzigen(ctx, d);
      case 'leerling_nieuwe_code': return leerlingNieuweCode(ctx, d);
      case 'leerling_verwijderen': return leerlingVerwijderen(ctx, d);
      case 'docent_uitnodigen':  return docentUitnodigen(ctx, d);
      case 'docent_klassen':     return docentKlassen(ctx, d);
      case 'docent_verwijderen': return docentVerwijderen(ctx, d);
      case 'export':             return exporteer(ctx, d);
      // Op Niveau zelf
      case 'scholen':            return scholen(ctx);
      case 'school_maken':       return schoolMaken(ctx, d);
      case 'school_wijzigen':    return schoolWijzigen(ctx, d);
      case 'school_wissen':      return schoolWissen(ctx, d);
      default: throw new Fout('Onbekende actie');
    }
  });
}

// ---------------------------------------------------------------------------
// Leerling
// ---------------------------------------------------------------------------
function schoolOpen(s, deps) { return !s.eind || String(s.eind instanceof Date ? s.eind.toISOString().slice(0, 10) : s.eind).slice(0, 10) >= vandaagNL(deps.nu()); }
async function instVan(q, klas, app) {
  return klasInst(((await q('select inst from public.klas_instellingen where klas_id = $1 and app = $2', [klas, app]))[0] || {}).inst);
}

async function aanmelden(deps, req, app, d) {
  const q = deps.db.q, code = normaliseerKoppelcode(d.code);
  const adres = ip(req);
  await remVol(q, 'school-fout:' + adres, SCHOOL.FOUT_PER_ADRES, 15);
  await remVol(q, 'school-fout:alle', SCHOOL.FOUT_ALLE, 15);
  await rem(q, 'school-aanmelden:' + adres, SCHOOL.INLOG_PER_ADRES, 15);
  await rem(q, 'school-aanmelden:alle', SCHOOL.INLOG_ALLE, 15);
  if (code.length !== 10) throw new Fout('Een inlogcode heeft 10 tekens, bijvoorbeeld ABCDE-FGHJK.');
  const l = (await q(`select l.id, l.nummer, l.klas_id, k.naam klasnaam, k.groep, s.id school_id, s.naam schoolnaam, s.apps, s.eind
                      from public.leerlingen l join public.klassen k on k.id = l.klas_id join public.scholen s on s.id = l.school_id
                      where l.code_hash = $1`, [await sha256(code)]))[0];
  if (!l) {
    await noteer(q, 'school-fout:' + adres); await noteer(q, 'school-fout:alle');
    throw new Fout('Deze inlogcode klopt niet. Kijk goed of vraag je leerkracht.');
  }
  await rem(q, 'school-leerling:' + l.id, SCHOOL.INLOG_PER_LEERLING, 15);
  if (!(l.apps || []).includes(app)) throw new Fout('Je school gebruikt deze app (nog) niet.', 403);
  if (!schoolOpen(l, deps)) throw new Fout('De schoollicentie is afgelopen. Vraag je leerkracht.', 403);
  const token = nieuwToken(deps.rnd);
  await deps.db.tx(async q => {
    await q('insert into prive.leerling_apparaten(token_hash, leerling_id, app) values ($1,$2,$3)', [await sha256(token), l.id, app]);
    // te veel apparaten: de oudste uitloggen
    await q(`update prive.leerling_apparaten set ingetrokken = now() where token_hash in (
               select token_hash from prive.leerling_apparaten where leerling_id = $1 and app = $2 and ingetrokken is null
               order by coalesce(laatst_gezien, aangemaakt) desc offset $3)`, [l.id, app, SCHOOL.MAX_APPARATEN]);
  });
  const v = (await q('select staat from public.leerling_voortgang where leerling_id = $1 and app = $2', [l.id, app]))[0];
  await logS(q, l.school_id, null, 'leerling_ingelogd', { app, klas: l.klasnaam, nummer: l.nummer });
  return { id: l.id, code: token, naam: weergaveNaam(l), klas: l.groep, klasnaam: l.klasnaam, school: l.schoolnaam,
    staat: v ? v.staat : null, klasinst: await instVan(q, l.klas_id, app), sv: 1 };
}

async function syncLeerling(deps, app, d) {
  const q = deps.db.q;
  const a = (await q(`select a.token_hash, a.ingetrokken, l.id, l.klas_id, l.nummer, k.groep, s.apps, s.eind
                      from prive.leerling_apparaten a join public.leerlingen l on l.id = a.leerling_id
                      join public.klassen k on k.id = l.klas_id join public.scholen s on s.id = l.school_id
                      where a.token_hash = $1 and a.app = $2`, [await sha256(String(d.code || '')), app]))[0];
  if (!a || a.id !== d.id) throw new Fout('Je bent niet (meer) ingelogd. Log opnieuw in met je inlogcode.', 401);
  if (a.ingetrokken) throw new Fout('Je bent uitgelogd. Log opnieuw in met je inlogcode.', 401);
  if (!(a.apps || []).includes(app) || !schoolOpen(a, deps)) throw new Fout('De schoollicentie is afgelopen. Vraag je leerkracht.', 403);
  await q('update prive.leerling_apparaten set laatst_gezien = now() where token_hash = $1', [a.token_hash]);
  const klasinst = await instVan(q, a.klas_id, app);
  const events = Array.isArray(d.events) ? d.events.slice(0, MAX_EVENTS) : [];
  return deps.db.tx(async q => {
    const rij = (await q('select staat from public.leerling_voortgang where leerling_id = $1 and app = $2 for update', [a.id, app]))[0];
    const oud = rij ? rij.staat : null;
    let terug = null;
    if (d.staat && typeof d.staat === 'object' && !Array.isArray(d.staat)) {
      const binnen = schoonStaat(d.staat);
      const nieuw = oud ? mergeStaat(oud, binnen) : binnen;
      // een naam die de leerling zelf intypt blijft op het apparaat; groep beheert de school
      Object.assign(nieuw, { id: a.id, naam: '', klas: a.groep });
      const json = JSON.stringify(nieuw);
      if (json.length > MAX_STAAT_BYTES) throw new Fout('De opgeslagen voortgang is te groot.', 413);
      const sam = schoneSamenvatting(d.samenvatting);
      if (!oud || json !== JSON.stringify(oud) || d.samenvatting) {
        await q(`insert into public.leerling_voortgang(leerling_id, app, staat, samenvatting, upd, bijgewerkt) values ($1,$2,$3,$4,$5,now())
                 on conflict (leerling_id, app) do update set staat = excluded.staat, upd = excluded.upd, bijgewerkt = now(),
                   samenvatting = case when $6 then excluded.samenvatting else public.leerling_voortgang.samenvatting end`,
          [a.id, app, json, JSON.stringify(sam), Math.floor(+nieuw.upd || 0), !!d.samenvatting]);
      }
      Object.assign(binnen, { id: a.id, naam: '', klas: a.groep, upd: nieuw.upd });
      if (json !== JSON.stringify(binnen)) terug = nieuw;
    } else if (!oud) {
      return { staat: null, vraagStaat: true, klasinst, verwerkt: [], sv: 1 };
    }
    const verwerkt = [];
    for (const e of events) {
      if (!e || typeof e !== 'object' || typeof e.eid !== 'string' || e.eid.length > 64) continue;
      verwerkt.push(e.eid);
      if (!SOORTEN.has(e.t)) continue;   // bevestigen, niet bewaren
      const t = JSON.stringify(e); if (t.length > MAX_EVENT_BYTES) continue;
      await q('insert into public.leerling_events(leerling_id, app, eid, soort, data, tijd) values ($1,$2,$3,$4,$5, coalesce(to_timestamp($6::double precision / 1000), now())) on conflict do nothing',
        [a.id, app, e.eid, e.t, t, getal(e.tijd) && e.tijd > 1.6e12 && e.tijd < +deps.nu() + 864e5 ? e.tijd : null]);
    }
    return { staat: terug, klasinst, verwerkt, sv: 1 };
  });
}

// welke opgaven de app niet meer aanbiedt (twijfelvragen) en welke vaker: dezelfde lijst als thuis, zonder persoonsgegevens
const SJ_CACHE = new Map();
async function sjablonenLeerling(deps, app, d) {
  const q = deps.db.q;
  const a = (await q('select leerling_id, ingetrokken from prive.leerling_apparaten where token_hash = $1 and app = $2', [await sha256(String(d.code || '')), app]))[0];
  if (!a || a.leerling_id !== d.id || a.ingetrokken) throw new Fout('Je bent niet (meer) ingelogd. Log opnieuw in met je inlogcode.', 401);
  const nu = +deps.nu(), c = SJ_CACHE.get(app);
  if (c && nu - c.t < 6 * 36e5) return c.lijst;
  const lijst = { ...sjabloonLijst(await q(statsSql('$1'), [app]), await q(meldSql('$1'), [app])), sv: 1 };
  SJ_CACHE.set(app, { t: nu, lijst });
  return lijst;
}

// leerkracht logt in met de docentcode van de klas (geen e-mail, geen naam)
async function docentCode(deps, req, app, d) {
  const q = deps.db.q, code = normaliseerDocentcode(d.code), adres = ip(req);
  await remVol(q, 'docent-fout:' + adres, SCHOOL.DOCENT_FOUT_PER_ADRES, 15);
  await remVol(q, 'docent-fout:alle', SCHOOL.DOCENT_FOUT_ALLE, 15);
  const k = code.length === 16 ? (await q(`select k.id, k.naam, k.school_id, s.naam schoolnaam, s.apps, s.eind from public.klassen k
                                            join public.scholen s on s.id = k.school_id where k.docentcode_hash = $1`, [await sha256(code)]))[0] : null;
  if (!k) {
    await noteer(q, 'docent-fout:' + adres); await noteer(q, 'docent-fout:alle');
    throw new Fout('Deze docentcode klopt niet. Kijk goed of vraag Op Niveau om een nieuwe.');
  }
  if (!(k.apps || []).includes(app)) throw new Fout('Je school gebruikt deze app (nog) niet.', 403);
  if (!schoolOpen(k, deps)) throw new Fout('De schoollicentie is afgelopen.', 403);
  const token = 'dc.' + nieuwToken(deps.rnd);
  await q(`insert into prive.docent_sessies(token_hash, klas_id, verloopt) values ($1,$2, now() + make_interval(hours => $3))`, [await sha256(token), k.id, SCHOOL.DOCENT_UUR]);
  await logS(q, k.school_id, null, 'docent_ingelogd', { klas: k.naam, app });
  return { token, klas: k.naam, school: k.schoolnaam, uur: SCHOOL.DOCENT_UUR };
}

// ---------------------------------------------------------------------------
// Wie ben je, welke scholen en klassen mag je zien?
// ---------------------------------------------------------------------------
async function uitnodigingenAannemen(deps, wie) {
  if (!wie.email || wie.dc) return;
  const email = String(wie.email).trim().toLowerCase();
  await deps.db.tx(async q => {
    const u = await q('delete from prive.school_uitnodigingen where email = $1 and verloopt > now() returning school_id, rol, klassen', [email]);
    for (const x of u) {
      await q(`insert into public.school_docenten(user_id, school_id, rol) values ($1,$2,$3)
               on conflict (user_id, school_id) do update set rol = case when excluded.rol = 'beheerder' then 'beheerder' else public.school_docenten.rol end`, [wie.id, x.school_id, x.rol]);
      for (const k of x.klassen || []) await q('insert into public.klas_docenten(klas_id, user_id) select id, $2 from public.klassen where id = $1 and school_id = $3 on conflict do nothing', [k, wie.id, x.school_id]);
      await logS(q, x.school_id, wie.id, 'uitnodiging_aangenomen', { rol: x.rol });
    }
  });
}
function isPlatformBeheer(ctx) { return ctx.wie.aal === 'aal2' && ctx._beheer === true; }
async function platformBeheer(ctx) {
  const r = await ctx.q('select 1 from public.beheerders where user_id = $1', [ctx.wie.id]);
  ctx._beheer = r.length > 0;
  if (!isPlatformBeheer(ctx)) throw new Fout('Alleen voor Op Niveau-beheer met tweestapsverificatie.', 403);
}
async function mijnScholen(ctx) {
  if (ctx.wie.dc) return ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, 'docent' rol from public.scholen s where s.id = $1`, [ctx.wie.school]);
  // Op Niveau (met tweestapsverificatie) beheert elke school; dat is nodig voor scholen zonder eigen beheerder
  if (ctx.wie.aal === 'aal2' && (await ctx.q('select 1 from public.beheerders where user_id = $1', [ctx.wie.id])).length)
    return ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, 'beheerder' rol from public.scholen s order by s.naam`);
  return ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, d.rol from public.school_docenten d join public.scholen s on s.id = d.school_id
                where d.user_id = $1 order by s.naam`, [ctx.wie.id]);
}
// klassen die deze persoon mag zien: schoolbeheerder alle klassen van de school, leerkracht alleen de eigen
async function zichtbareKlassen(ctx, schoolId) {
  const sc = (await mijnScholen(ctx)).filter(s => !schoolId || s.id === schoolId);
  if (!sc.length) throw new Fout('Je bent (nog) niet gekoppeld aan een school. Vraag de schoolbeheerder om een uitnodiging.', 403);
  const s = sc[0];
  if (!(s.apps || []).includes(ctx.app)) throw new Fout('Deze school gebruikt deze app (nog) niet.', 403);
  const klassen = ctx.wie.dc
    ? await ctx.q('select id, naam, groep from public.klassen where id = $1 and school_id = $2', [ctx.wie.klas, s.id])
    : s.rol === 'beheerder'
    ? await ctx.q('select id, naam, groep from public.klassen where school_id = $1 order by naam', [s.id])
    : await ctx.q(`select k.id, k.naam, k.groep from public.klassen k join public.klas_docenten kd on kd.klas_id = k.id
                   where k.school_id = $1 and kd.user_id = $2 order by k.naam`, [s.id, ctx.wie.id]);
  return { school: s, klassen };
}
async function schoolBeheerder(ctx, schoolId) {
  const s = (await mijnScholen(ctx)).find(x => x.id === uuid(schoolId, 'school'));
  if (!s || s.rol !== 'beheerder') throw new Fout('Alleen de schoolbeheerder kan dit.', 403);
  return s;
}
async function klasVanSchool(ctx, klasId) {
  const k = (await ctx.q('select id, school_id, naam, groep from public.klassen where id = $1', [uuid(klasId, 'klas')]))[0];
  if (!k) throw new Fout('Deze klas bestaat niet.', 404);
  await schoolBeheerder(ctx, k.school_id);
  return k;
}

async function ik(ctx) {
  const sc = await mijnScholen(ctx);
  if (ctx.wie.dc) return { scholen: sc.map(s => ({ id: s.id, naam: s.naam, rol: 'docent', apps: s.apps, eind: s.eind })), platform: false, docentcode: true };
  const r = await ctx.q('select 1 from public.beheerders where user_id = $1', [ctx.wie.id]);
  ctx._beheer = r.length > 0;
  return { email: ctx.wie.email, scholen: sc.map(s => ({ id: s.id, naam: s.naam, rol: s.rol, apps: s.apps, eind: s.eind })), platform: ctx._beheer, aal2: ctx.wie.aal === 'aal2' };
}

// ---------------------------------------------------------------------------
// Docentendashboard (per app): zelfde vorm als het oude Apps Script-antwoord, zodat de apps weinig hoeven te veranderen
// ---------------------------------------------------------------------------
async function overzicht(ctx, d) {
  const { school, klassen } = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
  const ids = klassen.map(k => k.id);
  const rijen = ids.length ? await ctx.q(`select l.id, l.nummer, l.klas_id, v.samenvatting, v.bijgewerkt,
        (select max(coalesce(a.laatst_gezien, a.aangemaakt)) from prive.leerling_apparaten a where a.leerling_id = l.id and a.app = $2) gezien
      from public.leerlingen l left join public.leerling_voortgang v on v.leerling_id = l.id and v.app = $2
      where l.klas_id = any($1::uuid[]) order by l.nummer`, [ids, ctx.app]) : [];
  const klasNaam = Object.fromEntries(klassen.map(k => [k.id, k.naam]));
  const sinds = new Date(+ctx.deps.nu() - SCHOOL.SIGNAAL_DAGEN * 864e5);
  const sig = ids.length ? await ctx.q(`select e.leerling_id, e.tijd, e.data from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id
      where l.klas_id = any($1::uuid[]) and e.app = $2 and e.soort = 'signaal' and e.tijd > $3 order by e.tijd`, [ids, ctx.app, sinds]) : [];
  const perL = {};
  for (const s of sig) {
    const e = s.data || {};
    (perL[s.leerling_id] = perL[s.leerling_id] || []).push({ tijd: +new Date(s.tijd),
      tekst: tekst(e.soort, 40) + (e.niveau ? ' · Niveau ' + getal(e.niveau) : '') + (e.pGoed !== undefined ? ' · ' + getal(e.pGoed) + '% goed' : '') + (e.leerdoelen ? ' · ' + tekst(e.leerdoelen, 200) : '') });
  }
  const iep = await iepVan(ctx.q, rijen.map(r => r.id));
  const leerlingen = rijen.map(r => Object.assign({}, r.samenvatting || {}, {
    'Leerling-ID': r.id, 'Nummer': r.nummer, 'Naam': weergaveNaam(r), 'Klas': klasNaam[r.klas_id], 'IEP': (iep[r.id] || []).slice(-1)[0] || null,
    'Laatst gezien': r.bijgewerkt ? +new Date(r.bijgewerkt) : r.gezien ? +new Date(r.gezien) : '', 'Signalen': perL[r.id] || [],
  }));
  const inst = {};
  for (const k of klassen) inst[k.naam] = await instVan(ctx.q, k.id, ctx.app);
  const fouten = await foutenVan(ctx, ids, d.klas ? klassen.filter(k => k.naam === d.klas).map(k => k.id) : null);
  const dag = new Date(ctx.deps.nu()); dag.setHours(0, 0, 0, 0);
  return { school: { id: school.id, naam: school.naam, rol: school.rol }, klassen: klassen.map(k => k.naam), groepen: Object.fromEntries(klassen.map(k => [k.naam, k.groep])),
    leerlingen, klasinst: inst, topfouten: topFouten(fouten), topmisc: topMisc(fouten), topmiscVandaag: topMisc(fouten.filter(f => f.tijd >= +dag)), sv: 1 };
}
async function foutenVan(ctx, ids, alleen) {
  const k = alleen && alleen.length ? alleen : ids; if (!k.length) return [];
  const r = await ctx.q(`select e.leerling_id, e.tijd, e.data, l.nummer from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id
      where l.klas_id = any($1::uuid[]) and e.app = $2 and e.soort = 'fout' order by e.tijd desc limit $3`, [k, ctx.app, SCHOOL.EVENTS_ANALYSE]);
  return r.map(x => ({ id: x.leerling_id, naam: weergaveNaam(x), tijd: +new Date(x.tijd), e: x.data || {} }));
}
export function topFouten(fouten) {
  const tel = {};
  for (const f of fouten) {
    const k = tekst(f.e.opgave, 120); if (!k) continue;
    const t = tel[k] || (tel[k] = { opgave: k, niveau: getal(f.e.niveau), domein: tekst(f.e.domein, 40), leerdoel: tekst(f.e.leerdoel, 40), keer: 0, zeker: 0, leerlingen: new Set() });
    t.keer++; if (f.e.zeker === true) t.zeker++; t.leerlingen.add(f.id);
  }
  return Object.values(tel).map(t => Object.assign(t, { leerlingen: t.leerlingen.size }))
    .sort((a, b) => (b.zeker * 2 + b.leerlingen) - (a.zeker * 2 + a.leerlingen)).slice(0, 25);
}
export function topMisc(fouten) {
  const tel = {};
  for (const f of fouten) {
    const m = tekst(f.e.misc, 80); if (!m) continue;
    const t = tel[m] || (tel[m] = { naam: m, keer: 0, zeker: 0, wie: {}, leerdoelen: {} });
    t.keer++; if (f.e.zeker === true) t.zeker++;
    const w = t.wie[f.id] || (t.wie[f.id] = { id: f.id, naam: f.naam, keer: 0 }); w.keer++;
    const ld = tekst(f.e.leerdoel, 40); t.leerdoelen[ld] = (t.leerdoelen[ld] || 0) + 1;
  }
  return Object.values(tel).map(t => { const wie = Object.values(t.wie).sort((a, b) => b.keer - a.keer);
    return { naam: t.naam, keer: t.keer, zeker: t.zeker, leerlingen: wie.length, wie, leerdoelen: Object.keys(t.leerdoelen).sort((a, b) => t.leerdoelen[b] - t.leerdoelen[a]).slice(0, 4) }; })
    .sort((a, b) => b.leerlingen * 3 + b.keer - (a.leerlingen * 3 + a.keer)).slice(0, 12);
}

async function leerlingVanDocent(ctx, id) {
  const l = (await ctx.q('select id, school_id, klas_id, nummer from public.leerlingen where id = $1', [uuid(id, 'leerling')]))[0];
  if (!l) throw new Fout('Onbekende leerling', 404);
  const { klassen } = await zichtbareKlassen(ctx, l.school_id);
  const k = klassen.find(k => k.id === l.klas_id);
  if (!k) throw new Fout('Deze leerling zit niet in een van jouw klassen.', 403);
  return Object.assign(l, { klasnaam: k.naam });
}
const ZEKER = z => z === true ? 'Zeker (!)' : z === false ? 'Gok (?)' : '';
async function leerlingDetail(ctx, d) {
  const l = await leerlingVanDocent(ctx, d.id);
  const v = (await ctx.q('select staat from public.leerling_voortgang where leerling_id = $1 and app = $2', [l.id, ctx.app]))[0];
  const ev = await ctx.q(`select soort, tijd, data from public.leerling_events where leerling_id = $1 and app = $2 and soort in ('fout','toets')
                          order by tijd desc limit 500`, [l.id, ctx.app]);
  const fouten = ev.filter(e => e.soort === 'fout').slice(0, 400).reverse().map(({ tijd, data: e }) => ({
    'Datum/tijd': +new Date(tijd), 'Niveau': getal(e.niveau), 'Domein': tekst(e.domein, 40), 'Leerdoel': tekst(e.leerdoel, 40), 'Opgave': tekst(e.opgave, 120),
    'Vraagtype': tekst(e.type, 40), 'Trede': getal(e.trede), 'Gegeven antwoord': tekst(e.gegeven, 200), 'Juiste antwoord': tekst(e.juist, 200),
    'Zeker/gok': ZEKER(e.zeker), 'Fouttype': tekst(e.fouttype, 60), 'Denkfout': tekst(e.misc, 80) }));
  const SOORT = ['Instaptoets', 'Oefentoets', 'Voormeting', 'Nameting'];
  const toetsen = ev.filter(e => e.soort === 'toets').slice(0, 100).reverse().map(({ tijd, data: e }) => Object.assign({
    'Datum/tijd': +new Date(tijd), 'Soort': SOORT.includes(e.soort) ? e.soort + (e.examen ? ' ' + tekst(e.examen, 40) : '') : 'Niveautoets',
    'Niveau': getal(e.niveau), 'Poging': getal(e.poging), 'Totaal %': getal(e.totaal), 'Geslaagd': e.geslaagd ? 'ja' : 'nee',
    'Duur (min)': getal(e.duurMin), 'Terug naar domeinen': (Array.isArray(e.terug) ? e.terug : []).map(x => tekst(x, 40)).join(', '),
  }, Object.fromEntries(Object.entries(e.perDomein && typeof e.perDomein === 'object' ? e.perDomein : {}).slice(0, 12).map(([k, x]) => [tekst(k, 4), getal(x)]))));
  const staat = v ? Object.assign({}, v.staat, { naam: weergaveNaam(l) }) : {};
  return { leerling: { id: l.id, naam: weergaveNaam(l), klas: l.klasnaam, code: '' }, staat, fouten, toetsen, iep: (await iepVan(ctx.q, [l.id]))[l.id] || [] };
}

// ---------- IEP-resultaten en werkbladen ----------
// IEP heeft geen openbare koppeling: de leerkracht neemt per toetsmoment niveau (3a … 8b, 1F, 1S, 2F, "op weg naar 5b") en score over.
async function iepVan(q, ids) {
  if (!ids.length) return {};
  const r = await q('select leerling_id, moment, onderdeel, niveau, score from public.leerling_iep where leerling_id = any($1::uuid[]) order by moment', [ids]);
  const uit = {};
  for (const x of r) (uit[x.leerling_id] = uit[x.leerling_id] || []).push({ moment: x.moment, onderdeel: x.onderdeel, niveau: x.niveau || '', score: x.score === null ? '' : Number(x.score) });
  return uit;
}
export function iepNiveau(x) {
  const t = String(x || '').trim().replace(/\s+/g, ' ');
  const m = t.match(/^(op weg naar )?([3-8][abAB]|[12][fFsS])$/i); if (!m) return '';
  return (m[1] ? 'op weg naar ' : '') + (/^[12]/.test(m[2]) ? m[2].toUpperCase() : m[2].toLowerCase());
}
async function iepOpslaan(ctx, d) {
  const rijen = (Array.isArray(d.rijen) ? d.rijen : []).slice(0, 400);
  const { klassen } = await zichtbareKlassen(ctx, null);
  const mag = new Set(klassen.map(k => k.id));
  let bewaard = 0, weg = 0;
  await ctx.deps.db.tx(async q => {
    for (const x of rijen) {
      const l = isUuid(x && x.id) ? (await q('select id, klas_id from public.leerlingen where id = $1', [x.id.toLowerCase()]))[0] : null;
      if (!l || !mag.has(l.klas_id)) throw new Fout('Onbekende leerling');
      const moment = String(x.moment || ''); if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(moment)) throw new Fout('Kies het toetsmoment (maand en jaar).');
      const ond = ['Rekenen', 'Taalverzorging', 'Lezen'].includes(x.onderdeel) ? x.onderdeel : 'Rekenen';
      const niv = iepNiveau(x.niveau), sc = x.score === '' || x.score == null ? null : Number(x.score);
      if (sc !== null && !(sc >= 0 && sc <= 150)) throw new Fout('Een ontwikkelscore ligt tussen 0 en 150.');
      if (x.niveau && !niv) throw new Fout('Onbekend IEP-niveau: ' + tekst(x.niveau, 20) + '. Gebruik bijvoorbeeld 5a, 6b of 1F.');
      if (!niv && sc === null) { weg += (await q('delete from public.leerling_iep where leerling_id = $1 and moment = $2 and onderdeel = $3 returning 1', [l.id, moment, ond])).length; continue; }
      await q(`insert into public.leerling_iep(leerling_id, moment, onderdeel, niveau, score) values ($1,$2,$3,$4,$5)
               on conflict (leerling_id, moment, onderdeel) do update set niveau = excluded.niveau, score = excluded.score, bijgewerkt = now()`, [l.id, moment, ond, niv || null, sc]);
      bewaard++;
    }
  });
  await logS(ctx.q, (await zichtbareKlassen(ctx, null)).school.id, ctx.wie.id, 'iep', { bewaard, weg });
  return { bewaard, weg };
}
// zelfde regels als wbKern() in src/werkblad.js van Rekenen op Niveau
export function werkbladKern(st) {
  st = st || {};
  const fb = Object.keys(st.fb || {}).map(k => ({ k, f: st.fb[k] || {} })).filter(x => !x.f.opgelost)
    .sort((a, b) => ((b.f.zf ? 1 : 0) - (a.f.zf ? 1 : 0)) || ((b.f.keer || 1) - (a.f.keer || 1)))
    .slice(0, 12).map(x => ({ k: x.k, keer: x.f.keer || 1, zf: x.f.zf ? 1 : 0 }));
  const zwak = Object.keys(st.ld || {}).map(k => ({ id: k, b: Math.round(Number((st.ld[k] || {}).b) || 0), n: Number((st.ld[k] || {}).n) || 0 }))
    .filter(x => x.n > 0 && x.b < 60).sort((a, b) => a.b - b.b).slice(0, 12).map(x => ({ id: x.id, b: x.b }));
  return { niv: Number(st.niv) || 0, fb, zwak };
}
async function werkbladData(ctx, d) {
  const { klassen } = await zichtbareKlassen(ctx, null);
  const k = klassen.filter(k => !d.klas || k.naam === d.klas);
  if (!k.length) return { leerlingen: [] };
  const naam = Object.fromEntries(k.map(x => [x.id, x.naam]));
  const r = await ctx.q(`select l.id, l.nummer, l.klas_id, v.staat from public.leerlingen l left join public.leerling_voortgang v on v.leerling_id = l.id and v.app = $2
                         where l.klas_id = any($1::uuid[]) order by l.nummer limit 300`, [k.map(x => x.id), ctx.app]);
  const iep = await iepVan(ctx.q, r.map(x => x.id));
  return { leerlingen: r.map(x => Object.assign({ id: x.id, naam: weergaveNaam(x), klas: naam[x.klas_id], iep: (iep[x.id] || []).slice(-1)[0] || null }, werkbladKern(x.staat))) };
}

async function klasinstelling(ctx, d) {
  const { school, klassen } = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
  const k = klassen.find(k => k.naam === d.klas || k.id === d.klas);
  if (!k) throw new Fout('Onbekende klas');
  const oud = await instVan(ctx.q, k.id, ctx.app);
  const start = NIVEAUS.includes(Number(d.start)) ? Number(d.start) : oud.start;
  const nieuw = {
    max: NIVEAUS.includes(Number(d.max)) ? Math.max(Number(d.max), start || 1) : oud.max,
    toetsVrij: d.toetsVrij === undefined ? oud.toetsVrij : d.toetsVrij !== false,
    microfoon: d.microfoon === undefined ? oud.microfoon : d.microfoon === true,   // spreken met de microfoon: op school standaard uit
    opdracht: d.opdracht === undefined ? (oud.opdracht || null) : schoonOpdracht(d.opdracht),
  };
  if (start) nieuw.start = start;
  await ctx.q(`insert into public.klas_instellingen(klas_id, app, inst) values ($1,$2,$3)
               on conflict (klas_id, app) do update set inst = excluded.inst`, [k.id, ctx.app, JSON.stringify(nieuw)]);
  await logS(ctx.q, school.id, ctx.wie.id, 'klasinstelling', { app: ctx.app, klas: k.naam, inst: nieuw });
  return { klasinst: klasInst(nieuw) };
}

// per leerdoel: zelfstandige pogingen, goed en zeker-fout (uit de opgeslagen staat)
async function analyse(ctx, d) {
  const { klassen } = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
  const ids = klassen.filter(k => !d.klas || k.naam === d.klas).map(k => k.id);
  if (!ids.length) return { items: [] };
  const r = await ctx.q(`select v.staat -> 'ld' ld from public.leerling_voortgang v join public.leerlingen l on l.id = v.leerling_id
                         where l.klas_id = any($1::uuid[]) and v.app = $2`, [ids, ctx.app]);
  const tel = {};
  for (const x of r) for (const [k, o] of Object.entries(x.ld || {})) {
    if (!o || !o.p3) continue;
    const t = tel[k] || (tel[k] = { ld: tekst(k, 40), pogingen: 0, goed: 0, zekerFout: 0, leerlingen: 0 });
    t.pogingen += getal(o.p3) || 0; t.goed += getal(o.g3) || 0; t.zekerFout += getal(o.zf3) || 0; t.leerlingen++;
  }
  return { items: Object.values(tel) };
}

// effectmeting: per leerling de eerste voormeting en de laatste nameting
async function effect(ctx, d) {
  const { klassen } = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
  const ids = klassen.filter(k => !d.klas || k.naam === d.klas).map(k => k.id);
  const klasNaam = Object.fromEntries(klassen.map(k => [k.id, k.naam]));
  const r = ids.length ? await ctx.q(`select e.leerling_id, e.tijd, e.data, l.nummer, l.klas_id from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id
      where l.klas_id = any($1::uuid[]) and e.app = $2 and e.soort = 'toets' and e.data->>'soort' in ('Voormeting','Nameting') order by e.tijd`, [ids, ctx.app]) : [];
  const per = {};
  for (const x of r) {
    const e = x.data, o = per[x.leerling_id] || (per[x.leerling_id] = { id: x.leerling_id, naam: weergaveNaam(x), klas: klasNaam[x.klas_id], voor: null, na: null });
    const m = Object.assign({ tijd: +new Date(x.tijd), niveau: getal(e.niveau), totaal: getal(e.totaal) }, Object.fromEntries(Object.entries(e.perDomein || {}).slice(0, 12).map(([k, v]) => [tekst(k, 4), getal(v)])));
    if (e.soort === 'Voormeting' && !o.voor) o.voor = m; if (e.soort === 'Nameting') o.na = m;
  }
  const ll = Object.values(per), paar = ll.filter(o => o.voor && o.na);
  let stat = null;
  if (paar.length) {
    const winst = paar.map(o => o.na.totaal - o.voor.totaal), voor = paar.map(o => o.voor.totaal);
    const gem = a => a.reduce((s, x) => s + x, 0) / a.length, sd = (a, g) => Math.sqrt(a.reduce((s, x) => s + (x - g) * (x - g), 0) / Math.max(1, a.length - 1));
    const g = gem(winst), s = sd(winst, g), gv = gem(voor), sv = sd(voor, gv);
    stat = { n: paar.length, voor: gv, winst: g, sd: s, sdVoor: sv, d: sv > 0 && paar.length >= 2 ? g / sv : null, dz: s > 0 ? g / s : null, beter: winst.filter(x => x > 0).length };
  }
  return { leerlingen: ll, stat };
}

// ---------------------------------------------------------------------------
// Schoolbeheer
// ---------------------------------------------------------------------------
async function schoolInfo(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  const klassen = await ctx.q(`select k.id, k.naam, k.groep, (select count(*)::int from public.leerlingen l where l.klas_id = k.id) leerlingen,
                                 k.docentcode_hash is not null docentcode
                               from public.klassen k where k.school_id = $1 order by k.naam`, [s.id]);
  const docenten = await ctx.q(`select d.user_id, u.email, d.rol, coalesce((select array_agg(kd.klas_id) from public.klas_docenten kd join public.klassen k on k.id = kd.klas_id
                                  where kd.user_id = d.user_id and k.school_id = d.school_id), '{}') klassen
                                from public.school_docenten d join auth.users u on u.id = d.user_id where d.school_id = $1 order by u.email`, [s.id]);
  const uitn = await ctx.q('select email, rol, klassen, verloopt from prive.school_uitnodigingen where school_id = $1 and verloopt > now() order by email', [s.id]);
  const leerlingen = d.klas ? await ctx.q(`select l.id, l.nummer, l.aangemaakt,
        (select max(coalesce(a.laatst_gezien, a.aangemaakt)) from prive.leerling_apparaten a where a.leerling_id = l.id) gezien,
        (select count(*)::int from prive.leerling_apparaten a where a.leerling_id = l.id and a.ingetrokken is null) apparaten
      from public.leerlingen l where l.klas_id = $1 and l.school_id = $2 order by l.nummer`, [uuid(d.klas, 'klas'), s.id]) : undefined;
  return { school: { id: s.id, naam: s.naam, apps: s.apps, eind: s.eind, wissen_op: s.wissen_op, rol: s.rol }, klassen, docenten, uitnodigingen: uitn, leerlingen };
}
function schoneKlas(d) {
  const naam = String(d.naam || '').trim().replace(/\s+/g, ' ');
  if (!naam || naam.length > 40 || /[<>"&'`\\]/.test(naam)) throw new Fout('Geef de klas een naam (hooguit 40 tekens, zonder < > " & \' `).');
  const groep = String(d.groep || '').trim();
  if (!GROEP.test(groep)) throw new Fout('Kies het leerjaar van de klas.');
  return { naam, groep };
}
async function klasMaken(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  const { naam, groep } = schoneKlas(d);
  if ((await ctx.q('select count(*)::int n from public.klassen where school_id = $1', [s.id]))[0].n >= SCHOOL.MAX_KLASSEN) throw new Fout('Te veel klassen.');
  if ((await ctx.q('select 1 from public.klassen where school_id = $1 and naam = $2', [s.id, naam])).length) throw new Fout('Er is al een klas met deze naam.', 409);
  const k = (await ctx.q('insert into public.klassen(school_id, naam, groep) values ($1,$2,$3) returning id, naam, groep', [s.id, naam, groep]))[0];
  await logS(ctx.q, s.id, ctx.wie.id, 'klas_gemaakt', { naam, groep });
  return { klas: k };
}
async function klasWijzigen(ctx, d) {
  const k = await klasVanSchool(ctx, d.klas);
  const { naam, groep } = schoneKlas(d);
  if ((await ctx.q('select 1 from public.klassen where school_id = $1 and naam = $2 and id <> $3', [k.school_id, naam, k.id])).length) throw new Fout('Er is al een klas met deze naam.', 409);
  await ctx.q('update public.klassen set naam = $2, groep = $3 where id = $1', [k.id, naam, groep]);
  await logS(ctx.q, k.school_id, ctx.wie.id, 'klas_gewijzigd', { van: k.naam, naam, groep });
  return {};
}
async function klasVerwijderen(ctx, d) {
  const k = await klasVanSchool(ctx, d.klas);
  if (d.bevestig !== k.naam) throw new Fout('Typ de naam van de klas om te bevestigen. Alle leerlingen en hun voortgang in deze klas worden gewist.');
  await ctx.q('delete from public.klassen where id = $1', [k.id]);
  await logS(ctx.q, k.school_id, ctx.wie.id, 'klas_verwijderd', { naam: k.naam });
  return {};
}
async function leerlingenMaken(ctx, d) {
  return maakLeerlingen(ctx, await klasVanSchool(ctx, d.klas), Math.floor(Number(d.aantal)));
}
async function maakLeerlingen(ctx, k, aantal) {
  if (!(aantal >= 1 && aantal <= SCHOOL.MAX_PER_KLAS)) throw new Fout(`Kies 1 tot ${SCHOOL.MAX_PER_KLAS} leerlingen.`);
  const codes = await ctx.deps.db.tx(async q => {
    const r = await q('select coalesce(max(nummer), 0)::int m, count(*)::int n from public.leerlingen where klas_id = $1', [k.id]);
    if (r[0].n + aantal > SCHOOL.MAX_PER_KLAS) throw new Fout(`Een klas heeft hooguit ${SCHOOL.MAX_PER_KLAS} leerlingen.`);
    const uit = [];
    for (let i = 1; i <= aantal; i++) {
      const code = nieuweInlogcode(ctx.deps.rnd), nummer = r[0].m + i;
      const l = (await q('insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ($1,$2,$3,$4) returning id', [k.school_id, k.id, nummer, await sha256(normaliseerKoppelcode(code))]))[0];
      uit.push({ id: l.id, nummer, code });
    }
    return uit;
  });
  await logS(ctx.q, k.school_id, ctx.wie.id, 'leerlingen_gemaakt', { klas: k.naam, aantal });
  // de codes zijn alleen nu te zien: daarna staat alleen nog de hash in de database
  return { klas: { id: k.id, naam: k.naam }, leerlingen: codes };
}
async function leerlingVanBeheer(ctx, id) {
  const l = (await ctx.q('select id, school_id, klas_id, nummer from public.leerlingen where id = $1', [uuid(id, 'leerling')]))[0];
  if (!l) throw new Fout('Onbekende leerling', 404);
  // leerkracht met docentcode: alleen leerlingen uit de eigen klas
  if (ctx.wie.dc) { if (l.klas_id !== ctx.wie.klas) throw new Fout('Deze leerling zit niet in jouw klas.', 403); return l; }
  await schoolBeheerder(ctx, l.school_id);
  return l;
}
// de kaartjes van één klas: nummer, laatst gezien, aantal apparaten (geen codes: die staan alleen als hash op de server)
async function klasLeerlingen(ctx, d) {
  const klasId = ctx.wie.dc ? ctx.wie.klas : (await klasVanSchool(ctx, d.klas)).id;
  const k = (await ctx.q('select id, naam, groep from public.klassen where id = $1', [klasId]))[0];
  const leerlingen = await ctx.q(`select l.id, l.nummer,
        (select max(coalesce(a.laatst_gezien, a.aangemaakt)) from prive.leerling_apparaten a where a.leerling_id = l.id) gezien,
        (select count(*)::int from prive.leerling_apparaten a where a.leerling_id = l.id and a.ingetrokken is null) apparaten
      from public.leerlingen l where l.klas_id = $1 order by l.nummer`, [klasId]);
  return { klas: k, leerlingen };
}
// een extra kaartje (nieuwe leerling in de klas, bijvoorbeeld nr 31)
async function leerlingErbij(ctx, d) {
  const k = ctx.wie.dc ? (await ctx.q('select id, school_id, naam, groep from public.klassen where id = $1', [ctx.wie.klas]))[0] : await klasVanSchool(ctx, d.klas);
  return maakLeerlingen(ctx, k, 1);
}
// nieuwe docentcode voor een klas: de oude werkt meteen niet meer en ingelogde leerkrachten worden uitgelogd
async function klasDocentcode(ctx, d) {
  const k = await klasVanSchool(ctx, d.klas);
  const code = nieuweDocentcode(ctx.deps.rnd);
  await ctx.deps.db.tx(async q => {
    await q('update public.klassen set docentcode_hash = $2 where id = $1', [k.id, await sha256(normaliseerDocentcode(code))]);
    await q('delete from prive.docent_sessies where klas_id = $1', [k.id]);
  });
  await logS(ctx.q, k.school_id, ctx.wie.id, 'docentcode_gemaakt', { klas: k.naam });
  // de code is alleen nu te zien
  return { klas: { id: k.id, naam: k.naam }, code };
}
async function leerlingWijzigen(ctx, d) {
  const l = await leerlingVanBeheer(ctx, d.id);
  if (ctx.wie.dc) throw new Fout('Dit kan alleen Op Niveau of de schoolbeheerder.', 403);
  const upd = {};
  if (d.klas !== undefined) {
    const k = await klasVanSchool(ctx, d.klas);
    if (k.school_id !== l.school_id) throw new Fout('Die klas hoort bij een andere school.', 403);
    if (k.id !== l.klas_id) {
      const m = (await ctx.q('select coalesce(max(nummer), 0)::int m, count(*)::int n from public.leerlingen where klas_id = $1', [k.id]))[0];
      if (m.n >= SCHOOL.MAX_PER_KLAS) throw new Fout(`Een klas heeft hooguit ${SCHOOL.MAX_PER_KLAS} leerlingen.`);
      upd.klas_id = k.id; upd.nummer = m.m + 1;
    }
  }
  const velden = Object.keys(upd); if (!velden.length) return {};
  await ctx.q(`update public.leerlingen set ${velden.map((v, i) => v + ' = $' + (i + 2)).join(', ')} where id = $1`, [l.id, ...velden.map(v => upd[v])]);
  await logS(ctx.q, l.school_id, ctx.wie.id, 'leerling_gewijzigd', { nummer: l.nummer, velden });
  return { nummer: upd.nummer || l.nummer };
}
async function leerlingNieuweCode(ctx, d) {
  const l = await leerlingVanBeheer(ctx, d.id);
  const code = nieuweInlogcode(ctx.deps.rnd);
  await ctx.deps.db.tx(async q => {
    await q('update public.leerlingen set code_hash = $2 where id = $1', [l.id, await sha256(normaliseerKoppelcode(code))]);
    await q('update prive.leerling_apparaten set ingetrokken = now() where leerling_id = $1 and ingetrokken is null', [l.id]);
  });
  await logS(ctx.q, l.school_id, ctx.wie.id, 'leerling_nieuwe_code', { nummer: l.nummer });
  return { nummer: l.nummer, code };
}
async function leerlingVerwijderen(ctx, d) {
  const l = await leerlingVanBeheer(ctx, d.id);
  await ctx.q('delete from public.leerlingen where id = $1', [l.id]);
  await logS(ctx.q, l.school_id, ctx.wie.id, 'leerling_verwijderd', { nummer: l.nummer });
  return {};
}
const EMAIL = /^[^\s@<>"'`]{1,100}@[^\s@<>"'`]{1,100}\.[a-z]{2,}$/i;
async function klassenVanSchool(ctx, schoolId, lijst) {
  const ids = (Array.isArray(lijst) ? lijst : []).filter(isUuid).map(x => x.toLowerCase());
  if (!ids.length) return [];
  return (await ctx.q('select id from public.klassen where school_id = $1 and id = any($2::uuid[])', [schoolId, ids])).map(r => r.id);
}
async function docentUitnodigen(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) throw new Fout('Vul een geldig e-mailadres in.');
  const rol = d.rol === 'beheerder' ? 'beheerder' : 'docent';
  const klassen = await klassenVanSchool(ctx, s.id, d.klassen);
  await rem(ctx.q, 'school-uitnodigen:' + s.id, 100, 60 * 24);
  await ctx.q(`insert into prive.school_uitnodigingen(email, school_id, rol, klassen, verloopt) values ($1,$2,$3,$4, now() + make_interval(days => $5))
               on conflict (email, school_id) do update set rol = excluded.rol, klassen = excluded.klassen, verloopt = excluded.verloopt`,
    [email, s.id, rol, klassen, SCHOOL.UITNODIGING_DAGEN]);
  await logS(ctx.q, s.id, ctx.wie.id, 'docent_uitgenodigd', { rol, klassen: klassen.length });
  return { email, rol, geldigDagen: SCHOOL.UITNODIGING_DAGEN };
}
async function docentKlassen(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  const user = uuid(d.user, 'leerkracht');
  if (!(await ctx.q('select 1 from public.school_docenten where user_id = $1 and school_id = $2', [user, s.id])).length) throw new Fout('Onbekende leerkracht', 404);
  const klassen = await klassenVanSchool(ctx, s.id, d.klassen);
  await ctx.deps.db.tx(async q => {
    await q('delete from public.klas_docenten kd using public.klassen k where k.id = kd.klas_id and k.school_id = $1 and kd.user_id = $2', [s.id, user]);
    for (const k of klassen) await q('insert into public.klas_docenten(klas_id, user_id) values ($1,$2) on conflict do nothing', [k, user]);
    if (d.rol === 'beheerder' || d.rol === 'docent') {
      if (d.rol === 'docent' && user === ctx.wie.id) throw new Fout('Je kunt jezelf geen beheerder-af maken. Laat een andere beheerder dit doen.');
      await q('update public.school_docenten set rol = $3 where user_id = $1 and school_id = $2', [user, s.id, d.rol]);
    }
  });
  await logS(ctx.q, s.id, ctx.wie.id, 'docent_klassen', { klassen: klassen.length, rol: d.rol || null });
  return {};
}
async function docentVerwijderen(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  if (d.email) { await ctx.q('delete from prive.school_uitnodigingen where school_id = $1 and email = $2', [s.id, String(d.email).trim().toLowerCase()]); return {}; }
  const user = uuid(d.user, 'leerkracht');
  if (user === ctx.wie.id) throw new Fout('Je kunt jezelf niet verwijderen. Laat een andere beheerder dit doen.');
  await ctx.deps.db.tx(async q => {
    await q('delete from public.klas_docenten kd using public.klassen k where k.id = kd.klas_id and k.school_id = $1 and kd.user_id = $2', [s.id, user]);
    await q('delete from public.school_docenten where user_id = $1 and school_id = $2', [user, s.id]);
  });
  await logS(ctx.q, s.id, ctx.wie.id, 'docent_verwijderd', {});
  return {};
}
// alles van de school in één bestand (recht op inzage / overdracht; de school is verwerkingsverantwoordelijke)
async function exporteer(ctx, d) {
  const s = await schoolBeheerder(ctx, d.school);
  const q = ctx.q;
  const uit = {
    school: (await q('select id, naam, apps, eind, wissen_op, aangemaakt from public.scholen where id = $1', [s.id]))[0],
    klassen: await q('select id, naam, groep, aangemaakt from public.klassen where school_id = $1 order by naam', [s.id]),
    leerkrachten: await q('select u.email, d.rol, d.aangemaakt from public.school_docenten d join auth.users u on u.id = d.user_id where d.school_id = $1', [s.id]),
    leerlingen: await q('select id, klas_id, nummer, aangemaakt from public.leerlingen where school_id = $1 order by klas_id, nummer', [s.id]),
    voortgang: await q('select v.leerling_id, v.app, v.staat, v.bijgewerkt from public.leerling_voortgang v join public.leerlingen l on l.id = v.leerling_id where l.school_id = $1', [s.id]),
    gebeurtenissen: await q('select e.leerling_id, e.app, e.soort, e.tijd, e.data from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id where l.school_id = $1 order by e.tijd', [s.id]),
    iep: await q('select i.leerling_id, i.moment, i.onderdeel, i.niveau, i.score from public.leerling_iep i join public.leerlingen l on l.id = i.leerling_id where l.school_id = $1', [s.id]),
    logboek: await q('select tijd, soort, details from public.school_logboek where school_id = $1 order by tijd', [s.id]),
  };
  await logS(q, s.id, ctx.wie.id, 'export', {});
  return { export: uit };
}

// ---------------------------------------------------------------------------
// Op Niveau-beheer (Sander): scholen aanmaken, licentie en wisdatum, wissen
// ---------------------------------------------------------------------------
function schoneApps(a) { return [...new Set((Array.isArray(a) ? a : []).filter(x => APPS.includes(x)))].sort(); }
function schoneDatum(x) { if (x === null || x === '' || x === undefined) return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(String(x))) throw new Fout('Ongeldige datum'); return String(x); }
async function scholen(ctx) {
  await platformBeheer(ctx);
  return { scholen: await ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, s.aangemaakt,
      (select count(*)::int from public.klassen k where k.school_id = s.id) klassen,
      (select count(*)::int from public.leerlingen l where l.school_id = s.id) leerlingen,
      (select count(*)::int from public.school_docenten d where d.school_id = s.id) leerkrachten
    from public.scholen s order by s.naam`) };
}
async function schoolMaken(ctx, d) {
  await platformBeheer(ctx);
  const naam = String(d.naam || '').trim().replace(/\s+/g, ' ');
  if (naam.length < 2 || naam.length > 80 || /[<>"&]/.test(naam)) throw new Fout('Geef een schoolnaam (2 tot 80 tekens).');
  // e-mail van een schoolbeheerder is niet nodig: zonder e-mail beheert Op Niveau de school en krijgen leerkrachten een docentcode
  const email = String(d.email || '').trim().toLowerCase();
  if (email && !EMAIL.test(email)) throw new Fout('Vul een geldig e-mailadres in, of laat het leeg.');
  const s = (await ctx.q('insert into public.scholen(naam, apps, eind, wissen_op) values ($1,$2,$3,$4) returning id, naam, apps, eind, wissen_op',
    [naam, schoneApps(d.apps), schoneDatum(d.eind), schoneDatum(d.wissen_op)]))[0];
  if (email) await ctx.q(`insert into prive.school_uitnodigingen(email, school_id, rol, verloopt) values ($1,$2,'beheerder', now() + make_interval(days => $3))`, [email, s.id, SCHOOL.UITNODIGING_DAGEN]);
  await logS(ctx.q, s.id, ctx.wie.id, 'school_gemaakt', { naam, apps: s.apps });
  return { school: s };
}
async function schoolWijzigen(ctx, d) {
  await platformBeheer(ctx);
  const id = uuid(d.school, 'school'), upd = {};
  if (d.apps !== undefined) upd.apps = schoneApps(d.apps);
  if (d.eind !== undefined) upd.eind = schoneDatum(d.eind);
  if (d.wissen_op !== undefined) upd.wissen_op = schoneDatum(d.wissen_op);
  const v = Object.keys(upd); if (!v.length) return {};
  await ctx.q(`update public.scholen set ${v.map((k, i) => k + ' = $' + (i + 2)).join(', ')} where id = $1`, [id, ...v.map(k => upd[k])]);
  await logS(ctx.q, id, ctx.wie.id, 'school_gewijzigd', upd);
  return {};
}
async function schoolWissen(ctx, d) {
  await platformBeheer(ctx);
  const s = (await ctx.q('select id, naam from public.scholen where id = $1', [uuid(d.school, 'school')]))[0];
  if (!s) throw new Fout('Onbekende school', 404);
  if (d.bevestig !== s.naam) throw new Fout('Typ de naam van de school om te bevestigen. Alles van deze school wordt gewist.');
  await ctx.q('delete from public.scholen where id = $1', [s.id]);
  await logS(ctx.q, s.id, ctx.wie.id, 'school_gewist', { naam: s.naam });
  return {};
}
