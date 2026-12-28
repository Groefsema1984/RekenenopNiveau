// Op Niveau · serverlogica voor scholen (edge function `school`)
// © 2026 Op Niveau. Alle rechten voorbehouden.
//
// Drie soorten gebruikers, elk met een eigen manier van inloggen:
//   leerling         inlogcode van het kaartje (10 tekens) → apparaattoken; daarna sync2 zoals thuis
//   leerkracht       docentcode van de groep (zonder e-mail; sinds 8-12-2026) of nog een Supabase-account (e-mail + code)
//   kwaliteit        kwaliteitscode van de school (directie, intern begeleider): alle groepen, alleen lezen + kwaliteitsdashboard
//   bestuur          bestuurscode: alleen totalen per school, nooit groepen of leerlingen
//   schoolbeheerder  idem, rol 'beheerder': klassen, leerlingen, inlogcodes, leerkrachten, export en wissen
//   Op Niveau        beheerder van het platform (tabel beheerders + tweestapsverificatie): scholen aanmaken
//
// Wat er van een leerling op de server staat: nummer in de klas, (alleen als de school dat wil) een naam,
// de leervoortgang per app en de gebeurtenissen (fouten, toetsen, signalen). Geen e-mail, geen geboortedatum.
// Alle tabellen zijn dicht voor de API (RLS zonder policies); alleen deze functie komt erbij.
import { Fout, veilig, leesJson, ip, rem, remVol, remAtomisch, noteer } from './handlers.js';
import { APPS, MAX_STAAT_BYTES, MAX_EVENTS, MAX_EVENT_BYTES, nieuwToken, sha256, hmac, normaliseerKoppelcode, mergeStaat, hernoemTpa, schoonStaat, schoonEvent, schoonVak } from './regels.js';
import { kerndoelTelling, KD_APPS } from './kerndoeltelling.js';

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
};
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
// maandag van de week waarin 'nu' valt, in Nederlandse tijd (jjjj-mm-dd)
export function maandagNL(nu) { const d = new Date(vandaagNL(nu) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
// 00:00 Nederlandse tijd op datum d (jjjj-mm-dd), als ms
export function middernachtNL(d) {
  const t = new Date(d + 'T00:00:00Z'), uur = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' }).format(t);
  return +t - uur * 36e5;
}
// ijkmomenten die de school zelf kiest; zonder keuze: begin, midden en eind van het schooljaar
export function schoneIjkmomenten(lijst) {
  if (!Array.isArray(lijst)) return [];
  return lijst.slice(0, 8).map(m => ({ titel: String((m && m.titel) || '').replace(/[<>"&]/g, '').trim().slice(0, 40), datum: String((m && m.datum) || '') }))
    .filter(m => m.titel && DATUM.test(m.datum) && !isNaN(new Date(m.datum + 'T12:00:00Z'))).sort((a, b) => a.datum.localeCompare(b.datum));
}
export function standaardIjkmomenten(nu) {
  const d = new Date(nu), j = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return [{ titel: 'Begin schooljaar', datum: j + '-09-15' }, { titel: 'Midden schooljaar', datum: (j + 1) + '-02-01' }, { titel: 'Eind schooljaar', datum: (j + 1) + '-06-15' }];
}
const vandaagNL = nu => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu);
const tekst = (x, max = 200) => String(x == null ? '' : x).replace(/[<>"&'`\\]/g, '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isUuid = x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const uuid = (x, wat = 'gegevens') => { if (!isUuid(x)) throw new Fout('Ongeldige ' + wat); return x.toLowerCase(); };
const getal = x => { const n = Number(x); return isFinite(n) ? n : null; };
const weergaveNaam = l => 'Nr ' + l.nummer;   // op de server staat geen naam, alleen een nummer binnen de klas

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
  const o = { max: NIVEAUS.includes(k.max) ? k.max : 12, toetsVrij: k.toetsVrij !== false, microfoon: k.microfoon === true, opdracht: k.opdracht || null, nameting: k.nameting === true };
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
    if (d.actie === 'activeer') return activeer(deps, req, app, d);
    if (d.actie === 'toezicht') return examenOnderToezicht(deps, app, d);
    // leerkracht, directie of bestuur met een code (geen account, geen e-mailadres)
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token && d.bestuurscode !== undefined) return bestuurActie(await bestuurCtx(deps, req, app, d.bestuurscode), d);
    const code = d.kwaliteitscode !== undefined ? d.kwaliteitscode : d.docentcode;
    if (!token && code !== undefined) return codeActie(await codeCtx(deps, req, app, code), d);
    // leerkracht, schoolbeheerder of Op Niveau: ingelogd met een Supabase-account
    const wie = token ? await deps.wie(token) : null;
    if (!wie || !wie.id) throw new Fout('Log opnieuw in.', 401);
    const q = deps.db.q;
    await rem(q, 'school-docent:' + wie.id, 600, 10);
    await uitnodigingenAannemen(deps, wie);
    const ctx = { deps, wie, app, q };
    switch (d.actie) {
      case 'ik':                 return ik(ctx);
      case 'overzicht':          return overzicht(ctx, d);
      case 'leerling':           return leerlingDetail(ctx, d);
      case 'klasinstelling':     return klasinstelling(ctx, d);
      case 'examencode':         return examencode(ctx, d, null);
      case 'analyse':            return analyse(ctx, d);
      case 'effect':             return effect(ctx, d);
      case 'kerndoelkaart':      return kerndoelkaart(ctx, d);
      // schoolbeheer
      case 'school':             return schoolInfo(ctx, d);
      case 'klas_maken':         return klasMaken(ctx, d);
      case 'klas_wijzigen':      return klasWijzigen(ctx, d);
      case 'klas_verwijderen':   return klasVerwijderen(ctx, d);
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
      case 'school_inrichten':   return schoolInrichten(ctx, d);
      case 'codes_vernieuwen':   return codesVernieuwen(ctx, d);
      case 'besturen':           return besturen(ctx);
      case 'bestuur_maken':      return bestuurMaken(ctx, d);
      default: throw new Fout('Onbekende actie');
    }
  });
}

// ---------------------------------------------------------------------------
// Leerling
// ---------------------------------------------------------------------------
const dagVan = x => x ? String(x instanceof Date ? x.toISOString().slice(0, 10) : x).slice(0, 10) : '';
function schoolOpen(s, deps) { return !s.eind || dagVan(s.eind) >= vandaagNL(deps.nu()); }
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
  const l = (await q(`select l.id, l.nummer, l.klas_id, k.naam klasnaam, k.groep, s.id school_id, s.naam schoolnaam, s.apps, s.eind, s.prefix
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
  return { id: l.id, code: token, naam: weergaveNaam(l), nr: l.nummer, klas: l.groep, klasnaam: l.klasnaam, school: l.schoolnaam,
    eind: l.eind ? String(l.eind instanceof Date ? l.eind.toISOString().slice(0, 10) : l.eind).slice(0, 10) : '', prefix: l.prefix || '',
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
      // oude gedeelde apparaatnummers per account omzetten vóór het samenvoegen (en dus vóór de grens van 8 apparaten)
      const binnen = await hernoemTpa(schoonStaat(d.staat), a.id, deps.cfg && deps.cfg.emailSleutel);
      const oudOm = oud ? await hernoemTpa(JSON.parse(JSON.stringify(oud)), a.id, deps.cfg && deps.cfg.emailSleutel) : null;
      // ook na het samenvoegen schoonmaken: een naam die al in de oude staat stond, gaat er zo bij de eerste sync uit
      const nieuw = schoonStaat(oudOm ? mergeStaat(oudOm, binnen) : binnen);
      // een naam die de leerling zelf intypt blijft op het apparaat; groep beheert de school
      Object.assign(nieuw, { id: a.id, naam: '', klas: a.groep });
      if (oud && oud.toezicht) nieuw.toezicht = oud.toezicht;   // examens onder toezicht: alleen de server schrijft ze
      const json = JSON.stringify(nieuw);
      if (json.length > MAX_STAAT_BYTES) throw new Fout('De opgeslagen voortgang is te groot.', 413);
      const sam = toezichtSamenvatting(schoneSamenvatting(d.samenvatting), nieuw.toezicht, app);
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
    // leerlingdossier: de kleine samenvatting van dit vak (alleen getallen) voor het overzicht van alle vakken
    const vak = schoonVak(d.vak);
    if (vak) {
      await q('update public.leerling_voortgang set vak = $3 where leerling_id = $1 and app = $2', [a.id, app, JSON.stringify(vak)]);
      // momentopname van deze week (voor het weekrapport, het vierwekenrapport en de ijkmomenten)
      await q(`insert into public.leerling_week(leerling_id, app, week, n, p, od) values ($1,$2,$3,$4,$5,$6)
               on conflict (leerling_id, app, week) do update set n = excluded.n, p = excluded.p, od = excluded.od`,
        [a.id, app, maandagNL(deps.nu()), vak.n, vak.p || 0, vak.od || 0]);
    }
    const verwerkt = [];
    for (const e of events) {
      if (!e || typeof e !== 'object' || typeof e.eid !== 'string' || e.eid.length > 64) continue;
      verwerkt.push(e.eid);
      if (!SOORTEN.has(e.t)) continue;   // bevestigen, niet bewaren
      const t = JSON.stringify(schoonEvent(e)); if (t.length > MAX_EVENT_BYTES) continue;
      await q('insert into public.leerling_events(leerling_id, app, eid, soort, data, tijd) values ($1,$2,$3,$4,$5, coalesce(to_timestamp($6::double precision / 1000), now())) on conflict do nothing',
        [a.id, app, e.eid, e.t, t, getal(e.tijd) && e.tijd > 1.6e12 && e.tijd < +deps.nu() + 864e5 ? e.tijd : null]);
    }
    return { staat: terug, klasinst, verwerkt, sv: 1 };
  });
}

// ---------------------------------------------------------------------------
// Wie ben je, welke scholen en klassen mag je zien?
// ---------------------------------------------------------------------------
async function uitnodigingenAannemen(deps, wie) {
  if (!wie.email) return;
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
  if (ctx.code) return ctx.q('select s.id, s.naam, s.apps, s.eind, s.wissen_op, s.prefix, $2::text rol from public.scholen s where s.id = $1', [ctx.code.school_id, ctx.code.soort]);
  return ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, d.rol from public.school_docenten d join public.scholen s on s.id = d.school_id
                where d.user_id = $1 order by s.naam`, [ctx.wie.id]);
}
// klassen die deze persoon mag zien: schoolbeheerder alle klassen van de school, leerkracht alleen de eigen
async function zichtbareKlassen(ctx, schoolId) {
  const sc = (await mijnScholen(ctx)).filter(s => !schoolId || s.id === schoolId);
  if (!sc.length) throw new Fout('Je bent (nog) niet gekoppeld aan een school. Vraag de schoolbeheerder om een uitnodiging.', 403);
  const s = sc[0];
  if (!(s.apps || []).includes(ctx.app)) throw new Fout('Deze school gebruikt deze app (nog) niet.', 403);
  const klassen = s.rol === 'beheerder' || s.rol === 'kwaliteit'
    ? await ctx.q('select id, naam, groep from public.klassen where school_id = $1 order by naam', [s.id])
    : ctx.code ? await ctx.q('select id, naam, groep from public.klassen where id = $1 and school_id = $2', [ctx.code.klas_id, s.id])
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
  const leerlingen = rijen.map(r => Object.assign({}, r.samenvatting || {}, {
    'Leerling-ID': r.id, 'Nummer': r.nummer, 'Naam': weergaveNaam(r), 'Klas': klasNaam[r.klas_id],
    'Laatst gezien': r.bijgewerkt ? +new Date(r.bijgewerkt) : r.gezien ? +new Date(r.gezien) : '', 'Signalen': perL[r.id] || [],
  }));
  const inst = {};
  for (const k of klassen) inst[k.naam] = await instVan(ctx.q, k.id, ctx.app);
  const fouten = await foutenVan(ctx, ids, d.klas ? klassen.filter(k => k.naam === d.klas).map(k => k.id) : null);
  const dag = new Date(ctx.deps.nu()); dag.setHours(0, 0, 0, 0);
  return { school: { id: school.id, naam: school.naam, rol: school.rol }, klassen: klassen.map(k => k.naam), groepen: Object.fromEntries(klassen.map(k => [k.naam, k.groep])),
    leerlingen, klasinst: inst, topfouten: topFouten(fouten), topmisc: topMisc(fouten), topmiscVandaag: topMisc(fouten.filter(f => f.tijd >= +dag)),
    // "Werkte het?": denkfouten van vorige week en van deze week, om het voorgestelde instructiegroepje te evalueren
    topmiscWeken: (() => { const m = maandagNL(ctx.deps.nu()), deze = middernachtNL(m), vorige = deze - 7 * 864e5;
      return { week: m, vorige: topMisc(fouten.filter(f => f.tijd >= vorige && f.tijd < deze)), deze: topMisc(fouten.filter(f => f.tijd >= deze)) }; })(),
    sv: 1 };
}
// Kerndoelenkaart (kerndoelen-advies 24-12): per zichtbare groep en per kerndoel hoeveel leerlingen er dit schooljaar
// minstens één leerdoel van oefenden, over alle apps van de school. Alleen opgeteld per groep (zie kerndoeltelling.js).
async function kerndoelkaart(ctx, d) {
  const { school, klassen } = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
  const ids = klassen.map(k => k.id), apps = (school.apps || []).filter(a => KD_APPS.includes(a));
  const rijen = ids.length ? await ctx.q(`select l.id leerling_id, l.klas_id, v.app, v.staat from public.leerlingen l
      left join public.leerling_voortgang v on v.leerling_id = l.id and v.app = any($2::text[])
      where l.klas_id = any($1::uuid[])`, [ids, apps]) : [];
  return Object.assign(kerndoelTelling(rijen, klassen, ctx.deps.nu(), apps), { school: { naam: school.naam }, schoolApps: school.apps || [] });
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
const ZEKER = z => z === true ? 'Zeker (!)' : z === false ? 'Twijfel (?)' : '';
async function leerlingDetail(ctx, d) {
  const l = await leerlingVanDocent(ctx, d.id);
  const v = (await ctx.q('select staat from public.leerling_voortgang where leerling_id = $1 and app = $2', [l.id, ctx.app]))[0];
  const ev = await ctx.q(`select soort, tijd, data from public.leerling_events where leerling_id = $1 and app = $2 and soort in ('fout','toets')
                          order by tijd desc limit 500`, [l.id, ctx.app]);
  const fouten = ev.filter(e => e.soort === 'fout').slice(0, 400).reverse().map(({ tijd, data: e }) => ({
    'Datum/tijd': +new Date(tijd), 'Niveau': getal(e.niveau), 'Domein': tekst(e.domein, 40), 'Leerdoel': tekst(e.leerdoel, 40), 'Opgave': tekst(e.opgave, 120),
    'Vraagtype': tekst(e.type, 40), 'Trede': getal(e.trede), 'Gegeven antwoord': tekst(e.gegeven, 200), 'Gekozen optie': tekst(e.kz, 80), 'Juiste antwoord': tekst(e.juist, 200),
    'Zeker/gok': ZEKER(e.zeker), 'Fouttype': tekst(e.fouttype, 60), 'Denkfout': tekst(e.misc, 80) }));
  const SOORT = ['Instaptoets', 'Oefentoets', 'Voormeting', 'Nameting'];
  const toetsen = ev.filter(e => e.soort === 'toets').slice(0, 100).reverse().map(({ tijd, data: e }) => Object.assign({
    'Datum/tijd': +new Date(tijd), 'Soort': SOORT.includes(e.soort) ? e.soort + (e.examen ? ' ' + tekst(e.examen, 40) : '') : 'Niveautoets',
    'Niveau': getal(e.niveau), 'Poging': getal(e.poging), 'Totaal %': getal(e.totaal), 'Geslaagd': e.geslaagd ? 'ja' : 'nee',
    'Duur (min)': getal(e.duurMin), 'Terug naar domeinen': (Array.isArray(e.terug) ? e.terug : []).map(x => tekst(x, 40)).join(', '),
  }, Object.fromEntries(Object.entries(e.perDomein && typeof e.perDomein === 'object' ? e.perDomein : {}).slice(0, 12).map(([k, x]) => [tekst(k, 4), getal(x)]))));
  const staat = v ? Object.assign({}, v.staat, { naam: weergaveNaam(l) }) : {};
  return { leerling: { id: l.id, naam: weergaveNaam(l), klas: l.klasnaam, code: '' }, staat, fouten, toetsen };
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
    nameting: d.nameting === undefined ? oud.nameting : d.nameting === true,   // schoolpilot: leerkracht zet de eindmeting open voor de groep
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
  const klassen = await ctx.q(`select k.id, k.naam, k.groep, (select count(*)::int from public.leerlingen l where l.klas_id = k.id) leerlingen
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
  const k = await klasVanSchool(ctx, d.klas);
  const aantal = Math.floor(Number(d.aantal));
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
  await schoolBeheerder(ctx, l.school_id);
  return l;
}
async function leerlingWijzigen(ctx, d) {
  const l = await leerlingVanBeheer(ctx, d.id);
  const upd = {};
  if (d.naam !== undefined) throw new Fout('Op de server staat geen naam van een leerling, alleen een nummer. Houd de namenlijst op papier bij.');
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
  const s = ctx.code ? (await mijnScholen(ctx))[0] : await schoolBeheerder(ctx, d.school);
  const q = ctx.q;
  const uit = {
    school: (await q('select id, naam, apps, eind, wissen_op, aangemaakt from public.scholen where id = $1', [s.id]))[0],
    klassen: await q('select id, naam, groep, aangemaakt from public.klassen where school_id = $1 order by naam', [s.id]),
    leerkrachten: await q('select u.email, d.rol, d.aangemaakt from public.school_docenten d join auth.users u on u.id = d.user_id where d.school_id = $1', [s.id]),
    codes: await q('select soort, klas_id, aangemaakt, gebruikt from prive.school_codes where school_id = $1', [s.id]),
    leerlingen: await q('select id, klas_id, nummer, aangemaakt from public.leerlingen where school_id = $1 order by klas_id, nummer', [s.id]),
    voortgang: await q('select v.leerling_id, v.app, v.staat, v.bijgewerkt from public.leerling_voortgang v join public.leerlingen l on l.id = v.leerling_id where l.school_id = $1', [s.id]),
    gebeurtenissen: await q('select e.leerling_id, e.app, e.soort, e.tijd, e.data from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id where l.school_id = $1 order by e.tijd', [s.id]),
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
  return { scholen: await ctx.q(`select s.id, s.naam, s.apps, s.eind, s.wissen_op, s.aangemaakt, s.prefix, s.bestuur_id,
      (select b.naam from public.besturen b where b.id = s.bestuur_id) bestuur,
      (select count(*)::int from public.klassen k where k.school_id = s.id) klassen,
      (select count(*)::int from public.leerlingen l where l.school_id = s.id) leerlingen,
      (select count(*)::int from public.school_docenten d where d.school_id = s.id) leerkrachten
    from public.scholen s order by s.naam`) };
}
async function schoolMaken(ctx, d) {
  await platformBeheer(ctx);
  const naam = String(d.naam || '').trim().replace(/\s+/g, ' ');
  if (naam.length < 2 || naam.length > 80 || /[<>"&]/.test(naam)) throw new Fout('Geef een schoolnaam (2 tot 80 tekens).');
  const pre = schonePrefix(d.prefix);
  if (pre && (await ctx.q('select 1 from public.scholen where prefix = $1', [pre])).length) throw new Fout('Deze schoolletters zijn al in gebruik bij een andere school.', 409);
  // een e-mailadres van een schoolbeheerder is niet meer nodig: scholen werken met codes (sinds 8-12-2026)
  const email = String(d.email || '').trim().toLowerCase();
  if (email && !EMAIL.test(email)) throw new Fout('Dit e-mailadres klopt niet. Laat het leeg om met codes te werken.');
  const s = (await ctx.q('insert into public.scholen(naam, apps, eind, wissen_op, prefix, bestuur_id) values ($1,$2,$3,$4,$5,$6) returning id, naam, apps, eind, wissen_op, prefix',
    [naam, schoneApps(d.apps), schoneDatum(d.eind), schoneDatum(d.wissen_op), pre, d.bestuur ? uuid(d.bestuur, 'bestuur') : null]))[0];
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
  if (d.prefix !== undefined) {
    upd.prefix = schonePrefix(d.prefix);
    if (upd.prefix && (await ctx.q('select 1 from public.scholen where prefix = $1 and id <> $2', [upd.prefix, id])).length) throw new Fout('Deze schoolletters zijn al in gebruik bij een andere school.', 409);
  }
  if (d.bestuur !== undefined) upd.bestuur_id = d.bestuur ? uuid(d.bestuur, 'bestuur') : null;
  const v = Object.keys(upd); if (!v.length) return {};
  await ctx.q(`update public.scholen set ${v.map((k, i) => k + ' = $' + (i + 2)).join(', ')} where id = $1`, [id, ...v.map(k => upd[k])]);
  await logS(ctx.q, id, ctx.wie.id, 'school_gewijzigd', upd);
  return {};
}
async function schoolWissen(ctx, d) {
  await platformBeheer(ctx);
  const s = (await ctx.q('select id, naam, bestuur_id from public.scholen where id = $1', [uuid(d.school, 'school')]))[0];
  if (!s) throw new Fout('Onbekende school', 404);
  if (d.bevestig !== s.naam) throw new Fout('Typ de naam van de school om te bevestigen. Alles van deze school wordt gewist.');
  await ctx.q('delete from public.scholen where id = $1', [s.id]);
  // was dit de laatste school van het bestuur, dan gaat het bestuur (met zijn bestuurscode) ook weg
  if (s.bestuur_id) await ctx.q('delete from public.besturen b where b.id = $1 and not exists (select 1 from public.scholen where bestuur_id = b.id)', [s.bestuur_id]);
  await logS(ctx.q, s.id, ctx.wie.id, 'school_gewist', { naam: s.naam });
  return {};
}

// ---------------------------------------------------------------------------
// Inloggen met een code (sinds 8-12-2026): docentcode per groep, kwaliteitscode per school, bestuurscode per bestuur.
// Geen account en geen e-mailadres; van elke code staat alleen de hash in de database.
// ---------------------------------------------------------------------------
export const MIN_GROEP = 5;   // het bestuur ziet cijfers van een school pas vanaf zoveel leerlingen (niemand herkenbaar)
function schonePrefix(x) {
  if (x === null || x === undefined || x === '') return null;
  const p = String(x).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(p)) throw new Fout('De schoolletters zijn precies twee letters, bijvoorbeeld KU.');
  return p;
}
// een code zoals op het kaartje: schoolletters + 10 tekens (KU-ABCDE-FGHJK); zonder letters alleen de 10 tekens
const metPrefix = (prefix, code) => (prefix ? prefix + '-' : '') + code;
async function codeRem(q, req) {
  const adres = ip(req);
  await remVol(q, 'school-codefout:' + adres, SCHOOL.FOUT_PER_ADRES, 15);
  await remVol(q, 'school-codefout:alle', SCHOOL.FOUT_ALLE, 15);
  await rem(q, 'school-code:' + adres, SCHOOL.INLOG_PER_ADRES, 15);
  return async () => { await noteer(q, 'school-codefout:' + adres); await noteer(q, 'school-codefout:alle'); };
}
async function codeCtx(deps, req, app, code) {
  const q = deps.db.q, fout = await codeRem(q, req);
  const c = normaliseerKoppelcode(code);
  const r = c.length >= 10 && c.length <= 14 ? (await q(`select c.code_hash, c.soort, c.klas_id, c.school_id from prive.school_codes c where c.code_hash = $1`, [await sha256(c)]))[0] : null;
  if (!r) { await fout(); throw new Fout('Deze code klopt niet. Kijk goed of vraag de school om de juiste code.', 403); }
  await rem(q, 'school-codegebruik:' + r.code_hash.slice(0, 16), 600, 10);
  await q('update prive.school_codes set gebruikt = now() where code_hash = $1', [r.code_hash]);
  return { deps, app, q, wie: { id: null }, code: { soort: r.soort, school_id: r.school_id, klas_id: r.klas_id } };
}
async function codeActie(ctx, d) {
  const s = (await mijnScholen(ctx))[0];
  if (!s) throw new Fout('Deze school bestaat niet meer.', 404);
  if (!schoolOpen(s, ctx.deps)) throw new Fout('De schoollicentie is afgelopen.', 403);
  const docent = ctx.code.soort === 'docent';
  switch (d.actie) {
    case 'ik':           return { school: { id: s.id, naam: s.naam, prefix: s.prefix || '' }, rol: ctx.code.soort, apps: s.apps };
    case 'overzicht':    return Object.assign(await overzicht(ctx, d), { pilot: { prefix: s.prefix || '', school: s.naam, eind: dagVan(s.eind), wissen_op: dagVan(s.wissen_op) }, rol: ctx.code.soort });
    case 'leerling':     return leerlingDetail(ctx, d);
    case 'analyse':      return analyse(ctx, d);
    case 'effect':       return effect(ctx, d);
    case 'kerndoelkaart': return kerndoelkaart(ctx, d);
    case 'itemanalyse':  return { sjablonen: [], min: 30 };   // kwaliteitscontrole per sjabloon: alleen op de eigen server van Op Niveau
    case 'dossier':      return dossierKlas(ctx, d);
    case 'kwaliteit':    if (docent) break; return kwaliteit(ctx, s);
    case 'ijkmomenten':  if (docent) break; return zetIjkmomenten(ctx, s, d);
    case 'export':       if (docent) break; return exporteer(ctx, d);
    case 'kwaliteitscode_vervangen': if (docent) break; return kwaliteitscodeVervangen(ctx, s, d);
    case 'klasinstelling': if (!docent) break; return klasinstelling(ctx, d);
    case 'examencode':   if (!docent) break; return examencode(ctx, d, s);
    case 'codes':        if (!docent) break; return codesVanKlas(ctx, s);
    case 'extracode':    if (!docent) break; return extraLeerling(ctx, s);
    case 'vervangcode':  if (!docent) break; return vervangCode(ctx, s, d);
    case 'wis':          if (!docent) break; return wisLeerling(ctx, d);
  }
  throw new Fout(docent ? 'Dit kan niet met een docentcode.' : 'Met de kwaliteitscode kunt u alleen kijken, niet wijzigen.', 403);
}
// Noodknop voor de schoolleiding: is de kwaliteitscode uitgelekt, dan maakt de directie zelf een nieuwe.
// De oude werkt direct niet meer. De nieuwe staat alleen in dit antwoord (in de database alleen de hash).
async function kwaliteitscodeVervangen(ctx, s, d) {
  if (d.bevestig !== 'VERVANG') throw new Fout('Bevestig dat u de kwaliteitscode wilt vervangen.');
  const code = await ctx.deps.db.tx(async q => { await q("delete from prive.school_codes where school_id = $1 and soort = 'kwaliteit'", [s.id]); return nieuweSchoolcode(q, ctx.deps.rnd, s.id, 'kwaliteit', null, s.prefix); });
  await logS(ctx.q, s.id, null, 'kwaliteitscode_vernieuwd', { door: 'schoolleiding' });
  return { kwaliteitscode: code };
}
// De docentsignalen in de gedeelde weergave (Alle vakken). Verkeer heeft geen zekerknop: daar komt 'Terugval (open)' als eigen signaal.
export const SIGNAAL_KOLOMMEN = { 'Vastgelopen': 'v', 'Zeker én fout (open)': 'z', 'Terugval (open)': 't', 'Herhalen te laat': 'h', 'Op examenniveau': 'e', 'Op examenniveau (0/1)': 'e', 'Diploma in de klas': 'd' };
export function signalenUit(sam) {
  if (!sam || typeof sam !== 'object' || Array.isArray(sam)) return null;
  const o = {};
  for (const [k, kort] of Object.entries(SIGNAAL_KOLOMMEN)) { if (sam[k] === '' || sam[k] == null) continue; const n = getal(sam[k]); if (n !== null && o[kort] === undefined) o[kort] = Math.max(0, Math.min(999, Math.round(n))); }
  return Object.keys(o).length ? o : null;
}

// Leerlingdossier voor de leerkracht: per leerling(nummer) alle vakken naast elkaar, uit de kleine samenvatting per vak.
// Docentcode: alleen de eigen groep. Kwaliteitscode: alle groepen van de school. Geen namen (die staan niet op de server).
async function dossierKlas(ctx, d) {
  const { school: sch, klassen } = await zichtbareKlassen(ctx, null);
  const gekozen = d.klas ? klassen.filter(k => k.naam === d.klas) : klassen;
  const ids = gekozen.map(k => k.id);
  const rijen = ids.length ? await ctx.q(`select l.id, l.nummer, l.klas_id, v.app, v.vak, v.samenvatting, v.bijgewerkt
      from public.leerlingen l left join public.leerling_voortgang v on v.leerling_id = l.id and (v.vak is not null or v.samenvatting is not null)
      where l.klas_id = any($1::uuid[]) order by l.nummer`, [ids]) : [];
  const klasNaam = Object.fromEntries(klassen.map(k => [k.id, k.naam]));
  const per = new Map();
  for (const r of rijen) {
    if (!per.has(r.id)) per.set(r.id, { nummer: r.nummer, klas: klasNaam[r.klas_id], vakken: {} });
    if (r.app && r.vak) per.get(r.id).vakken[r.app] = Object.assign({}, r.vak, { t: +new Date(r.bijgewerkt) });
    // docentsignalen uit de samenvatting van dat vak: alleen deze vaste getallen (zelfde kolomnamen in alle vakken)
    const sig = signalenUit(r.samenvatting);
    if (r.app && sig) (per.get(r.id).signalen = per.get(r.id).signalen || {})[r.app] = sig;
  }
  const s = (await ctx.q('select ijkmomenten from public.scholen where id = $1', [sch.id]))[0];
  const eigen = schoneIjkmomenten(s && s.ijkmomenten), ijk = eigen.length ? eigen : standaardIjkmomenten(+ctx.deps.nu());
  // momentopnamen: per gevraagde week (maandag) de laatste stand op of vóór die week, per leerling en vak;
  // de weken van de ijkmomenten die al voorbij zijn komen er vanzelf bij
  const nuWk = maandagNL(ctx.deps.nu());
  const ijkWeken = ijk.map(m => maandagNL(new Date(m.datum + 'T12:00:00Z'))).filter(w => w <= nuWk);
  const weken = [...new Set((Array.isArray(d.weken) ? d.weken : []).map(String).filter(w => DATUM.test(w)).slice(0, 24).concat(ijkWeken))].sort();
  if (weken.length && ids.length) {
    const hist = await ctx.q(`select w.wk::text wk, s.leerling_id, s.app, s.n, s.p, s.od from unnest($2::date[]) w(wk)
        cross join lateral (select distinct on (lw.leerling_id, lw.app) lw.leerling_id, lw.app, lw.n, lw.p, lw.od
          from public.leerling_week lw join public.leerlingen l on l.id = lw.leerling_id
          where l.klas_id = any($1::uuid[]) and lw.week <= w.wk order by lw.leerling_id, lw.app, lw.week desc) s`, [ids, weken]);
    for (const r of hist) { const l = per.get(r.leerling_id); if (!l) continue;
      const wk = String(r.wk).slice(0, 10); (l.hist = l.hist || {})[wk] = l.hist[wk] || {}; l.hist[wk][r.app] = [r.n, r.p, r.od]; }
  }
  return { klassen: klassen.map(k => k.naam), leerlingen: [...per.values()], week: nuWk, ijkmomenten: ijk, ijkEigen: !!eigen.length, sv: 2 };
}
// de schoolleiding (kwaliteitscode) kiest de ijkmomenten van de school
async function zetIjkmomenten(ctx, s, d) {
  const ijk = schoneIjkmomenten(d.ijkmomenten);
  await ctx.q('update public.scholen set ijkmomenten = $2 where id = $1', [s.id, JSON.stringify(ijk)]);
  return { ijkmomenten: ijk.length ? ijk : standaardIjkmomenten(+ctx.deps.nu()), ijkEigen: !!ijk.length };
}
// kaartjes: de codes zelf staan niet op de server (alleen de hash). De leerkracht ziet welke nummers in gebruik zijn.
async function codesVanKlas(ctx, s) {
  const k = (await zichtbareKlassen(ctx, s.id)).klassen[0];
  const r = await ctx.q(`select l.id, l.nummer, (select count(*)::int from prive.leerling_apparaten a where a.leerling_id = l.id and a.app = $2) apparaten
                         from public.leerlingen l where l.klas_id = $1 order by l.nummer`, [k.id, ctx.app]);
  const g = Number((String(k.groep).match(/\d/) || [0])[0]);
  return { codes: r.map(x => ({ code: '', groep: g, nr: x.nummer, status: x.apparaten ? 'in gebruik' : 'vrij', id: x.id })), opPapier: true,
    pilot: { prefix: s.prefix || '', school: s.naam }, klas: k.naam };
}
async function extraLeerling(ctx, s) {
  const k = (await zichtbareKlassen(ctx, s.id)).klassen[0];
  const code = nieuweInlogcode(ctx.deps.rnd);
  const nr = await ctx.deps.db.tx(async q => {
    const m = (await q('select coalesce(max(nummer), 0)::int m, count(*)::int n from public.leerlingen where klas_id = $1', [k.id]))[0];
    if (m.n >= SCHOOL.MAX_PER_KLAS) throw new Fout(`Een groep heeft hooguit ${SCHOOL.MAX_PER_KLAS} leerlingen.`);
    await q('insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ($1,$2,$3,$4)', [s.id, k.id, m.m + 1, await sha256(normaliseerKoppelcode(code))]);
    return m.m + 1;
  });
  await logS(ctx.q, s.id, null, 'leerling_extra', { klas: k.naam, nummer: nr });
  return { nr, code: metPrefix(s.prefix, code) };
}
async function vervangCode(ctx, s, d) {
  const l = await leerlingVanDocent(ctx, d.id);
  const code = nieuweInlogcode(ctx.deps.rnd);
  await ctx.deps.db.tx(async q => {
    await q('update public.leerlingen set code_hash = $2 where id = $1', [l.id, await sha256(normaliseerKoppelcode(code))]);
    await q('update prive.leerling_apparaten set ingetrokken = now() where leerling_id = $1 and ingetrokken is null', [l.id]);
  });
  await logS(ctx.q, s.id, null, 'leerling_nieuwe_code', { nummer: l.nummer });
  return { nr: l.nummer, code: metPrefix(s.prefix, code) };
}
async function wisLeerling(ctx, d) {
  const l = await leerlingVanDocent(ctx, d.id);
  await ctx.q('delete from public.leerlingen where id = $1', [l.id]);
  await logS(ctx.q, l.school_id, null, 'leerling_verwijderd', { nummer: l.nummer });
  return {};
}
// leerling met een kaartje van de school (Rekenen op Niveau gebruikt 'activeer' met de code KU-ABCDE-FGHJK)
async function activeer(deps, req, app, d) {
  const c = normaliseerKoppelcode(d.code);
  const code = c.length === 12 && /^[A-Z]{2}/.test(c) ? c.slice(2) : c;
  return aanmelden(deps, req, app, Object.assign({}, d, { code }));
}

// ---------- kwaliteitsdashboard: de hele school, per groep en per leerlingnummer (zonder naam) ----------
const DOMS = [['G', 'Getallen %'], ['V', 'Verhoudingen %'], ['M', 'Meten en meetkunde %'], ['B', 'Verbanden %']];
const MAANDEN = ['aug', 'sep', 'okt', 'nov', 'dec', 'jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul'];
const BEHEERST = 70;
const gem = a => { const b = a.filter(x => x !== null && x !== undefined && isFinite(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
const rond = (x, n = 1) => x === null ? null : Math.round(x * 10 ** n) / 10 ** n;
function schooljaarStart(nu) { const d = new Date(nu); const j = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return new Date(j, 7, 1); }
function leerjaarVan(groep) { const m = String(groep).match(/^groep ([3-8])$/); return m ? Number(m[1]) : null; }
function effectVan(paren) {
  const p = paren.filter(x => x.voor !== null && x.na !== null);
  if (p.length < MIN_GROEP) return p.length ? { n: p.length, voor: null, na: null, d: null } : null;
  const v = p.map(x => x.voor), w = p.map(x => x.na - x.voor), gv = gem(v);
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - gv) ** 2, 0) / Math.max(1, v.length - 1));
  return { n: p.length, voor: Math.round(gv), na: Math.round(gem(p.map(x => x.na))), d: sd > 0 ? rond(gem(w) / sd, 2) : null };
}
export async function kwaliteitVanSchool(ctx, s) {
  const nu = +ctx.deps.nu(), start = schooljaarStart(nu);
  const klassen = await ctx.q('select id, naam, groep from public.klassen where school_id = $1 order by naam', [s.id]);
  const ids = klassen.map(k => k.id);
  const rijen = ids.length ? await ctx.q(`select l.id, l.nummer, l.klas_id, v.samenvatting, v.bijgewerkt,
        (select max(coalesce(a.laatst_gezien, a.aangemaakt)) from prive.leerling_apparaten a where a.leerling_id = l.id and a.app = $2) gezien
      from public.leerlingen l left join public.leerling_voortgang v on v.leerling_id = l.id and v.app = $2
      where l.klas_id = any($1::uuid[]) order by l.nummer`, [ids, ctx.app]) : [];
  const ev = ids.length ? await ctx.q(`select e.leerling_id, e.soort, e.tijd, e.data from public.leerling_events e join public.leerlingen l on l.id = e.leerling_id
      where l.klas_id = any($1::uuid[]) and e.app = $2 and e.soort in ('toets','niveau','signaal') and e.tijd >= $3 order by e.tijd`, [ids, ctx.app, start]) : [];
  const perL = {};
  for (const e of ev) (perL[e.leerling_id] = perL[e.leerling_id] || []).push(e);
  // maanden van dit schooljaar tot en met nu (vanaf september; augustus alleen als er toen al geoefend is)
  const nuM = new Date(nu), aantalM = (nuM.getFullYear() - start.getFullYear()) * 12 + nuM.getMonth() - 7 + 1;
  const eindM = i => +new Date(start.getFullYear(), 7 + i + 1, 1);
  const maandIdx = Array.from({ length: Math.max(1, Math.min(12, aantalM)) }, (_, i) => i).filter(i => i > 0 || ev.some(e => +new Date(e.tijd) < eindM(0)));
  const maandenSindsSep = Math.max(0, (nuM.getFullYear() - start.getFullYear()) * 12 + nuM.getMonth() - 8 + nuM.getDate() / 31);
  const ll = rijen.map(r => {
    const sam = r.samenvatting || {}, e = perL[r.id] || [];
    const niv = getal(sam['Huidig niveau']);
    const doms = Object.fromEntries(DOMS.map(([k, n]) => [k, getal(sam[n])]));
    const fractie = gem(Object.values(doms));
    const niveau = niv ? rond(niv + (fractie === null ? 0 : Math.min(.99, fractie / 100)), 1) : null;
    // verloop: niveau aan het eind van elke maand uit de toetsen (instaptoets, geslaagde niveautoets, niveau omlaag)
    let cur = null; const punten = [];
    for (const x of e) {
      const dt = x.data || {};
      if (x.soort === 'toets' && dt.soort === 'Instaptoets' && getal(dt.niveau)) cur = getal(dt.niveau);
      else if (x.soort === 'toets' && !dt.soort && dt.geslaagd && getal(dt.niveau)) cur = Math.max(cur || 0, getal(dt.niveau) + 1);
      else if (x.soort === 'niveau' && getal(dt.naar)) cur = getal(dt.naar);
      punten.push([+new Date(x.tijd), cur]);
    }
    const startNiv = getal(sam['Startniveau']) || (punten.find(p => p[1]) || [])[1] || niv || null;
    const verloop = maandIdx.map((i, j) => {
      if (j === maandIdx.length - 1) return niveau;
      const v = punten.filter(p => p[0] < eindM(i) && p[1]).pop();
      return v ? v[1] : null;
    });
    const voor = e.filter(x => x.soort === 'toets' && (x.data || {}).soort === 'Voormeting')[0];
    const na = e.filter(x => x.soort === 'toets' && (x.data || {}).soort === 'Nameting').pop();
    const laatst = r.bijgewerkt ? +new Date(r.bijgewerkt) : r.gezien ? +new Date(r.gezien) : null;
    const dagen = laatst ? Math.floor((nu - laatst) / 864e5) : null;
    const signalen = [];
    if (laatst === null) signalen.push('Nog niet ingelogd');
    else if (dagen >= 14) signalen.push('Meer dan twee weken niet geoefend');
    const zf = getal(sam['Zeker én fout (open)']) || 0;
    if (zf >= 5) signalen.push('Vaak zeker én fout: hardnekkige denkfout');
    const recent = e.filter(x => x.soort === 'signaal' && nu - +new Date(x.tijd) < SCHOOL.SIGNAAL_DAGEN * 864e5).map(x => tekst((x.data || {}).soort, 40));
    for (const t of [...new Set(recent)]) signalen.push(t === 'vastgelopen' ? 'Vastgelopen: noodrem ingezet' : t === 'snel klikken' ? 'Klikt snel door zonder te lezen' : t);
    return { klas_id: r.klas_id, nr: r.nummer, niveauStart: startNiv, niveau, groei: niveau !== null && startNiv ? rond(Math.max(0, niveau - startNiv), 1) : null,
      minWeek: Math.round((getal(sam['Oefentijd 4 weken (min)']) || 0) / 4), beheersing: doms, laatst, signalen, zekerFout: zf, verloop,
      voor: voor ? getal(voor.data.totaal) : null, na: na ? getal(na.data.totaal) : null, toetsen: getal(sam['Toetsen geslaagd']) || 0,
      actief: dagen !== null && dagen < 28 };
  });
  const groepen = klassen.map(k => {
    const l = ll.filter(x => x.klas_id === k.id), act = l.filter(x => x.actief), met = l.filter(x => x.niveau !== null);
    const lj = leerjaarVan(k.groep);
    return { naam: k.naam, leerjaar: lj, n: l.length, actief: act.length, minWeek: Math.round(gem(act.map(x => x.minWeek)) || 0),
      niveau: rond(gem(met.map(x => x.niveau))), verwacht: lj ? rond(lj - 2 + Math.min(.9, maandenSindsSep / 10)) : null,
      groei: rond(gem(met.map(x => x.groei)), 2) || 0,
      beheersing: Object.fromEntries(DOMS.map(([d]) => { const m = met.filter(x => x.beheersing[d] !== null); return [d, m.length ? Math.round(100 * m.filter(x => x.beheersing[d] >= BEHEERST).length / m.length) : null]; })),
      signalen: l.filter(x => x.signalen.length).length, zekerFout: l.reduce((a, x) => a + x.zekerFout, 0), toetsen: l.reduce((a, x) => a + x.toetsen, 0),
      verloop: maandIdx.map((_, j) => rond(gem(l.map(x => x.verloop[j])), 2)), effect: effectVan(l) };
  });
  const naam = Object.fromEntries(klassen.map(k => [k.id, k.naam]));
  const tot = ll.length, act = ll.filter(x => x.actief);
  const met = ll.filter(x => x.niveau !== null);
  const eff = effectVan(ll);
  return { school: { naam: s.naam }, peildatum: nu, schooljaar: start.getFullYear() + '-' + (start.getFullYear() + 1), maanden: maandIdx.map(i => MAANDEN[i]), vak: ctx.app,
    kpi: { leerlingen: tot, actief: act.length, minWeek: Math.round(gem(act.map(x => x.minWeek)) || 0), niveausOmhoog: Math.round(met.reduce((a, x) => a + (x.groei || 0), 0)), effect: eff || { n: 0, d: null, voor: null, na: null } },
    groepen, leerlingen: ll.map(x => { const o = Object.assign({ groep: naam[x.klas_id] }, x); delete o.klas_id; delete o.actief; return o; }),
    beheersing: Object.fromEntries(DOMS.map(([d]) => { const m = met.filter(x => x.beheersing[d] !== null); return [d, m.length ? Math.round(100 * m.filter(x => x.beheersing[d] >= BEHEERST).length / m.length) : null]; })),
    _ids: ids, _naam: naam };
}
async function kwaliteit(ctx, s) {
  const k = await kwaliteitVanSchool(ctx, s);
  // denkfouten schoolbreed, met de groepen waarin ze het meest voorkomen
  const fouten = await foutenVan(ctx, k._ids, null);
  const klasVan = Object.fromEntries((k._ids.length ? await ctx.q('select id, klas_id from public.leerlingen where klas_id = any($1::uuid[])', [k._ids]) : []).map(r => [r.id, k._naam[r.klas_id]]));
  const per = {};
  for (const f of fouten) { const m = tekst(f.e.misc, 80); if (!m || m === 'Overige denkfout') continue; const t = per[m] || (per[m] = { naam: m, aantal: 0, groepen: {} }); t.aantal++; const g = klasVan[f.id]; if (g) t.groepen[g] = (t.groepen[g] || 0) + 1; }
  const denkfouten = Object.values(per).sort((a, b) => b.aantal - a.aantal).slice(0, 8)
    .map(t => ({ naam: t.naam, aantal: t.aantal, groepen: Object.keys(t.groepen).sort((a, b) => t.groepen[b] - t.groepen[a]).slice(0, 4) }));
  delete k._ids; delete k._naam;
  // wisdatum: het dashboard waarschuwt de schoolleiding op tijd, zodat ze eerst kan downloaden
  Object.assign(k.school, { eind: dagVan(s.eind), wissen_op: dagVan(s.wissen_op) });
  await logS(ctx.q, s.id, null, 'kwaliteit_bekeken', { app: ctx.app });
  return Object.assign(k, { denkfouten, rol: 'kwaliteit', sv: 1 });
}

// ---------- bestuur: alleen totalen per school ----------
async function bestuurCtx(deps, req, app, code) {
  const q = deps.db.q, fout = await codeRem(q, req);
  const c = normaliseerKoppelcode(code);
  const b = c.length >= 10 && c.length <= 14 ? (await q('select id, naam from public.besturen where code_hash = $1', [await sha256(c)]))[0] : null;
  if (!b) { await fout(); throw new Fout('Deze bestuurscode klopt niet.', 403); }
  return { deps, app, q, wie: { id: null }, bestuur: b };
}
async function bestuurActie(ctx, d) {
  if (d.actie !== 'bestuur') throw new Fout('Met de bestuurscode ziet u alleen het bestuursoverzicht.', 403);
  const sc = await ctx.q('select id, naam, apps, eind from public.scholen where bestuur_id = $1 order by naam', [ctx.bestuur.id]);
  const scholen = [];
  for (const s of sc) {
    if (!(s.apps || []).includes(ctx.app)) continue;
    const k = await kwaliteitVanSchool(ctx, s);
    const n = k.kpi.leerlingen, genoeg = n >= MIN_GROEP;
    scholen.push({ naam: s.naam, leerlingen: n, actief: genoeg ? k.kpi.actief : null, minWeek: genoeg ? k.kpi.minWeek : null,
      groei: genoeg ? rond(gem(k.leerlingen.map(x => x.groei)), 2) : null, beheersing: genoeg ? k.beheersing : { G: null, V: null, M: null, B: null },
      effect: genoeg && k.kpi.effect ? k.kpi.effect.d : null });
    await logS(ctx.q, s.id, null, 'bestuur_bekeken', { app: ctx.app });
  }
  return { bestuur: { naam: ctx.bestuur.naam, scholen }, rol: 'bestuur', peildatum: +ctx.deps.nu(), vak: ctx.app, sv: 1 };
}

// ---------- Op Niveau-beheer: school inrichten met codes, besturen ----------
async function nieuweSchoolcode(q, rnd, schoolId, soort, klasId, prefix) {
  const code = nieuweInlogcode(rnd), vol = metPrefix(prefix, code);
  await q('insert into prive.school_codes(code_hash, school_id, soort, klas_id) values ($1,$2,$3,$4)', [await sha256(normaliseerKoppelcode(vol)), schoolId, soort, klasId]);
  return vol;
}
// maakt de groepen (als ze er nog niet zijn), per groep leerlingen met kaartjes en een docentcode, en één kwaliteitscode.
// Alle codes zijn alleen in dit antwoord te zien: daarna staat alleen de hash in de database.
async function schoolInrichten(ctx, d) {
  await platformBeheer(ctx);
  const s = (await ctx.q('select id, naam, prefix from public.scholen where id = $1', [uuid(d.school, 'school')]))[0];
  if (!s) throw new Fout('Onbekende school', 404);
  const lijst = (Array.isArray(d.klassen) ? d.klassen : []).slice(0, SCHOOL.MAX_KLASSEN).map(schoneKlas);
  if (!lijst.length) throw new Fout('Geef minstens één groep.');
  const aantal = Math.floor(Number(d.leerlingen));
  if (!(aantal >= 1 && aantal <= SCHOOL.MAX_PER_KLAS)) throw new Fout(`Kies 1 tot ${SCHOOL.MAX_PER_KLAS} leerlingen per groep.`);
  const uit = await ctx.deps.db.tx(async q => {
    const groepen = [];
    for (const { naam, groep } of lijst) {
      let k = (await q('select id, naam, groep from public.klassen where school_id = $1 and naam = $2', [s.id, naam]))[0];
      if (!k) k = (await q('insert into public.klassen(school_id, naam, groep) values ($1,$2,$3) returning id, naam, groep', [s.id, naam, groep]))[0];
      const m = (await q('select coalesce(max(nummer), 0)::int m, count(*)::int n from public.leerlingen where klas_id = $1', [k.id]))[0];
      if (m.n + aantal > SCHOOL.MAX_PER_KLAS) throw new Fout(`${naam} heeft al ${m.n} leerlingen; samen hooguit ${SCHOOL.MAX_PER_KLAS}.`);
      const leerlingen = [];
      for (let i = 1; i <= aantal; i++) {
        const code = nieuweInlogcode(ctx.deps.rnd);
        await q('insert into public.leerlingen(school_id, klas_id, nummer, code_hash) values ($1,$2,$3,$4)', [s.id, k.id, m.m + i, await sha256(normaliseerKoppelcode(code))]);
        leerlingen.push({ nr: m.m + i, code: metPrefix(s.prefix, code) });
      }
      await q("delete from prive.school_codes where klas_id = $1 and soort = 'docent'", [k.id]);
      groepen.push({ naam: k.naam, groep: k.groep, docentcode: await nieuweSchoolcode(q, ctx.deps.rnd, s.id, 'docent', k.id, s.prefix), leerlingen });
    }
    await q("delete from prive.school_codes where school_id = $1 and soort = 'kwaliteit'", [s.id]);
    return { groepen, kwaliteitscode: await nieuweSchoolcode(q, ctx.deps.rnd, s.id, 'kwaliteit', null, s.prefix) };
  });
  await logS(ctx.q, s.id, ctx.wie.id, 'school_ingericht', { groepen: lijst.length, leerlingen: aantal });
  return Object.assign({ school: { id: s.id, naam: s.naam, prefix: s.prefix || '' } }, uit);
}
// nieuwe docentcode voor één groep of nieuwe kwaliteitscode (oude werkt dan niet meer)
async function codesVernieuwen(ctx, d) {
  await platformBeheer(ctx);
  const s = (await ctx.q('select id, naam, prefix from public.scholen where id = $1', [uuid(d.school, 'school')]))[0];
  if (!s) throw new Fout('Onbekende school', 404);
  if (d.klas) {
    const k = (await ctx.q('select id, naam from public.klassen where id = $1 and school_id = $2', [uuid(d.klas, 'klas'), s.id]))[0];
    if (!k) throw new Fout('Onbekende groep', 404);
    const code = await ctx.deps.db.tx(async q => { await q("delete from prive.school_codes where klas_id = $1 and soort = 'docent'", [k.id]); return nieuweSchoolcode(q, ctx.deps.rnd, s.id, 'docent', k.id, s.prefix); });
    await logS(ctx.q, s.id, ctx.wie.id, 'docentcode_vernieuwd', { klas: k.naam });
    return { klas: k.naam, docentcode: code };
  }
  const code = await ctx.deps.db.tx(async q => { await q("delete from prive.school_codes where school_id = $1 and soort = 'kwaliteit'", [s.id]); return nieuweSchoolcode(q, ctx.deps.rnd, s.id, 'kwaliteit', null, s.prefix); });
  await logS(ctx.q, s.id, ctx.wie.id, 'kwaliteitscode_vernieuwd', {});
  return { kwaliteitscode: code };
}
async function besturen(ctx) {
  await platformBeheer(ctx);
  return { besturen: await ctx.q(`select b.id, b.naam, b.aangemaakt, (select count(*)::int from public.scholen s where s.bestuur_id = b.id) scholen from public.besturen b order by b.naam`) };
}
// nieuw bestuur, of (met d.bestuur) een nieuwe bestuurscode voor een bestaand bestuur
async function bestuurMaken(ctx, d) {
  await platformBeheer(ctx);
  const code = 'BS-' + nieuweInlogcode(ctx.deps.rnd), hash = await sha256(normaliseerKoppelcode(code));
  if (d.bestuur) {
    const b = (await ctx.q('update public.besturen set code_hash = $2 where id = $1 returning id, naam', [uuid(d.bestuur, 'bestuur'), hash]))[0];
    if (!b) throw new Fout('Onbekend bestuur', 404);
    return { bestuur: b, bestuurscode: code };
  }
  const naam = String(d.naam || '').trim().replace(/\s+/g, ' ');
  if (naam.length < 2 || naam.length > 80 || /[<>"&]/.test(naam)) throw new Fout('Geef de naam van het bestuur (2 tot 80 tekens).');
  const b = (await ctx.q('insert into public.besturen(naam, code_hash) values ($1,$2) returning id, naam', [naam, hash]))[0];
  return { bestuur: b, bestuurscode: code };
}

// ---------------------------------------------------------------------------
// Examen onder toezicht (Typen, 24-12-2026). De leerkracht maakt in de klas een examencode (6 tekens, 2 uur geldig,
// alleen voor de eigen groep en dit vak) en zegt of schrijft die op het bord. Een leerling die het examen maakt, tikt de
// code in; alleen dan schrijft de server het resultaat in staat.toezicht. Een app kan 'toezicht' nooit zelf meesturen
// (schoonStaat haalt het weg). Bewaard: alleen een HMAC van de code (met een servergeheim), de groep, het vak en de tijd,
// en per code welk leerlingnummer welk examen al heeft ingeleverd; geen namen. Na een dag weg.
// Let op: de score meet de app zelf. De server kan dus alleen beloven dat het examen in de klas is gemaakt met een
// examencode van de leerkracht, niet dat er toezicht was. De norm per examen ligt hier vast; onmogelijke scores weigeren we.
// ---------------------------------------------------------------------------
export const EXAMENCODE_UREN = 2, EXAMENCODE_LENGTE = 6;
// normen van de typdiploma's (gelijk aan DIPLOMAS in Typen src/motor.js); de app kan er zelf geen meesturen
export const EXAMEN_NORMEN = { A: { apm: 75, nk: 90 }, B: { apm: 120, nk: 93 }, C: { apm: 170, nk: 95 } };
export const EXAMEN_APPS = ['typen'];   // alleen Typen heeft examens in de klas
export const EXAMEN_MAX_APM = 400;   // sneller typt geen kind een heel examen lang
// Diploma in de klas in de samenvatting voor het docentendashboard (24-12): een app mag deze twee velden nooit zelf
// vullen (een kind kan S.toezicht op het apparaat aanpassen). De server haalt ze weg en zet ze vooraan opnieuw neer uit
// staat.toezicht, dat alleen de server schrijft: het hoogste diploma (C > B > A) met 0 < apm <= EXAMEN_MAX_APM.
export const TOEZICHT_SLEUTELS = ['Diploma in de klas', 'Diploma in de klas (apm)'];
export function toezichtSamenvatting(sam, toezicht, app) {
  // ook sleutels die erop lijken (hoofdletters, harde spatie, onzichtbare tekens) gaan weg (keuring 16)
  const lijkt = k => String(k).normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith('diploma in de klas');
  const rest = {}; for (const [k, v] of Object.entries(sam || {})) if (!lijkt(k)) rest[k] = v;
  if (!EXAMEN_APPS.includes(app)) return rest;
  const tz = toezicht && typeof toezicht === 'object' && !Array.isArray(toezicht) ? toezicht : {};
  const kl = ['C', 'B', 'A'].find(k => tz[k] && typeof tz[k] === 'object' && Number.isFinite(+tz[k].apm) && +tz[k].apm > 0 && +tz[k].apm <= EXAMEN_MAX_APM);
  return kl ? Object.assign({ 'Diploma in de klas': 1, 'Diploma in de klas (apm)': Math.round(+tz[kl].apm * 10) / 10 }, rest) : rest;
}
const codeHash = (cfg, c) => { if (!cfg.emailSleutel) throw new Error('EMAIL_SLEUTEL ontbreekt'); return hmac(cfg.emailSleutel, 'examencode:' + c); };
export function nieuweExamencode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(32)); let s = '';
  for (let i = 0; s.length < EXAMENCODE_LENGTE; i++) { if (i >= b.length) return nieuweExamencode(rnd); if (b[i] < 248) s += ALFABET[b[i] % 31]; }
  return s;
}
const schoonExamencode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
async function examencode(ctx, d, s) {
  if (!EXAMEN_APPS.includes(ctx.app)) throw new Fout('Deze app heeft geen examen in de klas.');
  let klas, schoolId;
  if (ctx.code) { if (!(s.apps || []).includes(ctx.app)) throw new Fout('Deze school gebruikt deze app (nog) niet.', 403); klas = ctx.code.klas_id; schoolId = s.id; }   // docentcode: altijd de eigen groep
  else {
    const z = await zichtbareKlassen(ctx, d.school ? uuid(d.school, 'school') : null);
    const k = z.klassen.find(k => k.naam === d.klas || k.id === d.klas);
    if (!k) throw new Fout('Onbekende klas'); klas = k.id; schoolId = z.school.id;
  }
  if (!klas) throw new Fout('Kies eerst een groep.');
  await rem(ctx.q, 'examencode-maken:' + klas, 20, 60);
  const code = nieuweExamencode(ctx.deps.rnd), verloopt = new Date(+ctx.deps.nu() + EXAMENCODE_UREN * 3600e3);
  await ctx.q('insert into prive.examencodes(hash, klas_id, app, verloopt) values ($1,$2,$3,$4)', [await codeHash(ctx.deps.cfg, code), klas, ctx.app, verloopt.toISOString()]);
  await logS(ctx.q, schoolId, ctx.wie.id, 'examencode', { app: ctx.app });
  return { examencode: code, verloopt: verloopt.toISOString(), uren: EXAMENCODE_UREN };
}
export function schoonExamen(x) {
  if (!x || typeof x !== 'object' || typeof x.soort !== 'string' || !Object.prototype.hasOwnProperty.call(EXAMEN_NORMEN, x.soort)) return null;
  const getal = (v, max) => typeof v === 'number' && isFinite(v) && v >= 0 && v <= max ? Math.round(v * 10) / 10 : null;
  const apm = getal(x.apm, EXAMEN_MAX_APM), nk = getal(x.nk, 100);
  if (apm === null || nk === null) return null;
  return { soort: x.soort, apm, nk };   // een meegestuurde norm negeren we: die ligt op de server vast
}
async function examenOnderToezicht(deps, app, d) {
  if (!EXAMEN_APPS.includes(app)) throw new Fout('Deze app heeft geen examen in de klas.');
  const q = deps.db.q;
  const a = (await q(`select a.token_hash, a.ingetrokken, l.id, l.klas_id, l.school_id, s.apps, s.eind
                      from prive.leerling_apparaten a join public.leerlingen l on l.id = a.leerling_id
                      join public.scholen s on s.id = l.school_id
                      where a.token_hash = $1 and a.app = $2`, [await sha256(String(d.code || '')), app]))[0];
  if (!a || a.id !== d.id || a.ingetrokken) throw new Fout('Je bent niet (meer) ingelogd. Log opnieuw in met je inlogcode.', 401);
  if (!(a.apps || []).includes(app) || !schoolOpen(a, deps)) throw new Fout('De schoollicentie is afgelopen. Vraag je leerkracht.', 403);
  const ex = schoonExamen(d.examen);
  if (!ex) throw new Fout('Dit examen kan ik niet opslaan.');
  await remAtomisch(q, 'examencode:' + a.id, 10, 15);          // per leerling, ook bij verzoeken tegelijk
  await remVol(q, 'examencode-klas:' + a.klas_id, 100, 15);   // per groep tellen alleen foute codes: raden met veel leerlingnummers
  const c = schoonExamencode(d.examencode), h = await codeHash(deps.cfg, c);
  const geldig = c.length === EXAMENCODE_LENGTE && (await q('select 1 from prive.examencodes where hash = $1 and klas_id = $2 and app = $3 and verloopt > $4',
    [h, a.klas_id, app, deps.nu().toISOString()]))[0];
  if (!geldig) { await noteer(q, 'examencode-klas:' + a.klas_id); throw new Fout('Deze examencode klopt niet of is verlopen. Vraag je leerkracht.', 403); }
  const norm = EXAMEN_NORMEN[ex.soort];
  if (ex.apm < norm.apm || ex.nk < norm.nk) return { toezicht: null, gehaald: false };   // niet gehaald: niets bewaren, code blijft bruikbaar
  const t = +deps.nu();
  return deps.db.tx(async q => {
    // één keer per leerling per examen per code
    const nieuw = await q('insert into prive.examencode_gebruik(hash, leerling_id, soort) values ($1,$2,$3) on conflict do nothing returning 1', [h, a.id, ex.soort]);
    if (!nieuw.length) throw new Fout('Dit examen heb je met deze examencode al ingeleverd. Vraag je leerkracht om een nieuwe code.', 409);
    // eerst een rij zeker stellen, dan pas op slot: zo kunnen twee eerste examens tegelijk elkaar niet overschrijven
    await q(`insert into public.leerling_voortgang(leerling_id, app, staat, upd, bijgewerkt) values ($1,$2,$3,0,now())
             on conflict (leerling_id, app) do nothing`, [a.id, app, JSON.stringify({ id: a.id, naam: '' })]);
    const rij = (await q('select staat, samenvatting from public.leerling_voortgang where leerling_id = $1 and app = $2 for update', [a.id, app]))[0];
    const staat = rij && rij.staat ? rij.staat : { id: a.id, naam: '' };
    const toezicht = Object.assign({}, staat.toezicht), oud = toezicht[ex.soort];
    const { soort, ...uitslag } = ex;
    if (!oud || uitslag.apm >= oud.apm) toezicht[soort] = Object.assign({ t }, uitslag);
    staat.toezicht = toezicht;
    // het docentendashboard ziet het diploma meteen, zonder op de volgende sync van de app te wachten
    const sam = toezichtSamenvatting(rij && rij.samenvatting, toezicht, app);
    await q(`insert into public.leerling_voortgang(leerling_id, app, staat, samenvatting, upd, bijgewerkt) values ($1,$2,$3,$5,$4,now())
             on conflict (leerling_id, app) do update set staat = excluded.staat, samenvatting = excluded.samenvatting, bijgewerkt = now()`, [a.id, app, JSON.stringify(staat), Math.floor(+staat.upd || 0), JSON.stringify(sam)]);
    await logS(q, a.school_id, null, 'examen_onder_toezicht', { app, soort });
    return { toezicht, gehaald: true, sv: 1 };
  });
}
