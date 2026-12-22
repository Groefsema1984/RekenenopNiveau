// Op Niveau · kwaliteit van de opgaven in de ouderomgeving (zie KWALITEIT.md, punt 5)
// © 2026 Op Niveau. Alle rechten voorbehouden.
//
// De apps sturen per opgave een klein event (t:'item') en, als een kind op "Klopt deze vraag niet?" drukt, een melding
// (t:'melding'). Hier staan de regels die bepalen welke opgaven de apps niet meer aanbieden. Dezelfde regels gebruikt
// het maandrapport (platform/kwaliteit/maandrapport.mjs) en ze komen overeen met server/Code.gs van de schoolpilot.
// Er komen geen namen of andere persoonsgegevens in de uitkomst: alleen sleutels van opgaven en aantallen.

export const ITEM = {
  MIN: 30,            // pas vanaf zoveel pogingen oordelen
  P_MIN: 0.15,        // minder dan 15% goed: bijna iedereen fout
  SKIP_MAX: 0.25,     // meer dan 25% overgeslagen of vastgelopen
  TIJD_MAX: 300,      // gemiddeld langer dan 5 minuten
  STERK_MIN: 0.30,    // sterke leerlingen minder dan 30% goed
  MELD_KINDEREN: 2,   // zoveel verschillende kinderen melden dezelfde vraag: uitzetten tot de maandcontrole
  DAGEN: 365,         // alleen events van het laatste jaar tellen mee
  P_GROEP: 20,        // p-waarde per sjabloon voor de vraagkeuze: pas vanaf zoveel pogingen per groep (sterk/zwak)
};

// p = de plek van de app in de query: '$1' (met parameters) of een letterlijke naam (maandrapport)
export const statsSql = p => `
  select data->>'sj' as sj,
    count(*) filter (where data->>'goed' in ('true','false'))::int as n,
    count(*) filter (where data->>'goed' = 'true')::int as g,
    count(*) filter (where data->>'skip' = 'true')::int as skip,
    coalesce(sum(least((data->>'sec')::numeric, 1800)) filter (where data->>'goed' in ('true','false') and (data->>'sec') ~ '^[0-9.]+$'), 0)::float as sec,
    count(*) filter (where data->>'sterk' = 'true' and data->>'goed' in ('true','false'))::int as sn,
    count(*) filter (where data->>'sterk' = 'true' and data->>'goed' = 'true')::int as sg,
    count(*) filter (where data->>'sterk' = 'false' and data->>'goed' in ('true','false'))::int as zn,
    count(*) filter (where data->>'sterk' = 'false' and data->>'goed' = 'true')::int as zg
  from public.leer_events
  where app = ${p} and data->>'t' = 'item' and data ? 'sj' and tijd > now() - interval '${ITEM.DAGEN} days'
  group by 1`;

// Meldingen komen uit twee bronnen: van gekoppelde apps (leer_events, per kind) en anoniem via de meldknop zonder
// koppeling (prive.meldingen, sinds 14-12-2026, zonder kind). Alleen meldingen van verschillende gekoppelde kinderen
// zetten een vraag automatisch uit (kinderen); anonieme meldingen tellen mee in n en anoniem, voor de maandcontrole.
export const meldSql = p => `
  select vc, max(sj) as sj, max(ld) as ld, max(niv) as niv, max(vraag) as vraag, max(opties) as opties, max(juist) as juist,
    count(distinct kind_id)::int as kinderen, count(*)::int as n, count(*) filter (where kind_id is null)::int as anoniem,
    count(*) filter (where reden = 'antwoord')::int as r_antwoord,
    count(*) filter (where reden = 'meer')::int as r_meer,
    count(*) filter (where reden = 'onduidelijk')::int as r_onduidelijk,
    count(*) filter (where reden = 'taal')::int as r_taal,
    count(*) filter (where reden = 'werkt')::int as r_werkt,
    count(*) filter (where reden in ('teken', 'uitleg', 'anders'))::int as r_anders,
    min(tijd) as eerste, max(tijd) as laatste
  from (
    select data->>'vc' as vc, data->>'sj' as sj, data->>'ld' as ld, data->>'niv' as niv, data->>'vraag' as vraag,
      data->>'opties' as opties, data->>'juist' as juist, data->>'reden' as reden, kind_id, tijd
    from public.leer_events
    where app = ${p} and data->>'t' = 'melding' and data->>'vc' ~ '^[a-z]{2}:[0-9a-z._:-]{1,40}$' and tijd > now() - interval '${ITEM.DAGEN} days'
    union all
    select vc, sj, ld, niv, vraag, opties, null, reden, null::uuid, tijd
    from prive.meldingen
    where app = ${p} and tijd > now() - interval '${ITEM.DAGEN} days'
  ) m
  group by 1`;

// Per losse vraag (vc = vraagcode 'vq:…', sinds 11-12-2026): zelfde cijfers als per sjabloon, plus de vraagtekst (vt).
// Zo valt één verwarrende vraag niet meer weg in het gemiddelde van zijn leerdoel.
export const vraagSql = p => `
  select data->>'vc' as vc, max(data->>'sj') as sj, max(data->>'vt') as vt,
    count(*) filter (where data->>'goed' in ('true','false'))::int as n,
    count(*) filter (where data->>'goed' = 'true')::int as g,
    count(*) filter (where data->>'skip' = 'true')::int as skip,
    coalesce(sum(least((data->>'sec')::numeric, 1800)) filter (where data->>'goed' in ('true','false') and (data->>'sec') ~ '^[0-9.]+$'), 0)::float as sec,
    count(*) filter (where data->>'sterk' = 'true' and data->>'goed' in ('true','false'))::int as sn,
    count(*) filter (where data->>'sterk' = 'true' and data->>'goed' = 'true')::int as sg,
    count(*) filter (where data->>'sterk' = 'false' and data->>'goed' in ('true','false'))::int as zn,
    count(*) filter (where data->>'sterk' = 'false' and data->>'goed' = 'true')::int as zg
  from public.leer_events
  where app = ${p} and data->>'t' = 'item' and data->>'vc' ~ '^vq:[0-9a-z]{1,13}$' and tijd > now() - interval '${ITEM.DAGEN} days'
  group by 1`;

// Welke foute keuze (kz) kinderen kiezen, per vraag. Alleen meerkeuze; open antwoorden worden niet meegestuurd.
export const keuzeSql = p => `
  select data->>'vc' as vc, left(data->>'kz', 80) as kz, count(*)::int as n,
    count(*) filter (where data->>'sterk' = 'true')::int as sn
  from public.leer_events
  where app = ${p} and data->>'t' = 'item' and data->>'goed' = 'false' and data ? 'kz' and data->>'vc' ~ '^vq:[0-9a-z]{1,13}$'
    and tijd > now() - interval '${ITEM.DAGEN} days'
  group by 1, 2`;

// Verwarrende afleider: één foute keuze trekt minstens 40% van de foute antwoorden én sterke leerlingen kiezen hem
// (minstens een derde van die keuzes). Alleen voor het rapport: zo'n vraag wordt nagekeken, niet automatisch uitgezet.
export function verwarrendeAfleiders(keuzes, vragen) {
  const fout = {}; for (const k of keuzes) fout[k.vc] = (fout[k.vc] || 0) + k.n;
  const tekst = Object.fromEntries((vragen || []).map(v => [v.vc, v]));
  return keuzes.filter(k => fout[k.vc] >= 10 && k.n / fout[k.vc] >= 0.4 && k.sn / k.n >= 1 / 3)
    .map(k => ({ vc: k.vc, kz: k.kz, n: k.n, aandeel: Math.round(100 * k.n / fout[k.vc]), sterk: Math.round(100 * k.sn / k.n), vt: (tekst[k.vc] || {}).vt || '', sj: (tekst[k.vc] || {}).sj || '' }))
    .sort((a, b) => b.n - a.n);
}

// oordeel over één opgavesjabloon (rij uit statsSql): blok, sterk, verdacht-maar-te-weinig of actief
export function beoordeelSjabloon(x) {
  const n = +x.n || 0, g = +x.g || 0, skip = +x.skip || 0, sN = +x.sn || 0, sG = +x.sg || 0, zN = +x.zn || 0, zG = +x.zg || 0;
  const p = n ? g / n : 0, pS = sN ? sG / sN : null, pZ = zN ? zG / zN : null, D = pS !== null && pZ !== null ? pS - pZ : null, tijd = n ? (+x.sec || 0) / n : 0;
  const cijfers = { n, skip, p: Math.round(p * 100), tijd: Math.round(tijd), D: D === null ? null : Math.round(D * 100) / 100 };
  if (n + skip < ITEM.MIN) return { status: 'weinig', reden: `${n + skip} van ${ITEM.MIN} pogingen`, ...cijfers };
  const reden = [];
  if (p < ITEM.P_MIN) reden.push(`bijna iedereen fout (${Math.round(p * 100)}% goed)`);
  if (skip / (n + skip) > ITEM.SKIP_MAX) reden.push(`vaak overgeslagen of vastgelopen (${Math.round(100 * skip / (n + skip))}%)`);
  if (tijd > ITEM.TIJD_MAX) reden.push(`duurt gemiddeld ${Math.round(tijd / 60)} minuten`);
  if (sN >= 10 && pS < ITEM.STERK_MIN) reden.push(`ook sterke leerlingen fout (${Math.round(pS * 100)}% goed)`);
  if (sN >= 10 && zN >= 10 && D < -0.1) reden.push('sterke leerlingen doen het slechter dan zwakke');
  if (reden.length) return { status: 'blok', reden: reden.join('; '), ...cijfers };
  if (D !== null && sN >= 10 && zN >= 10 && D >= 0.2 && p >= 0.3 && p <= 0.9) return { status: 'sterk', reden: 'onderscheidt goed tussen sterk en zwak', ...cijfers };
  return { status: 'actief', reden: p > 0.97 ? 'erg makkelijk' : '', ...cijfers };
}

// de lijst voor de apps: welke sjablonen en vragen niet meer aanbieden, welke vaker
// p-waarden per sjabloon voor de vraagkeuze (rapport 22-12 punt 4.1, Vermeiren e.a. 2025): de app kiest binnen een leerdoel
// vaker de vorm met een verwachte kans van 75-85% goed. Apart voor sterke en zwakke leerlingen, alleen met genoeg pogingen
// (ITEM.P_GROEP per groep). Alleen groepsgetallen: niets over één kind.
export function kansLijst(stats) {
  const kans = {};
  for (const r of stats) {
    const sN = +r.sn || 0, sG = +r.sg || 0, zN = +r.zn || 0, zG = +r.zg || 0, x = {};
    if (sN >= ITEM.P_GROEP) x.s = Math.round(100 * sG / sN);
    if (zN >= ITEM.P_GROEP) x.z = Math.round(100 * zG / zN);
    if (r.sj && (x.s !== undefined || x.z !== undefined)) kans[r.sj] = x;
  }
  return kans;
}
export function sjabloonLijst(stats, meldingen, vragen = []) {
  const blok = [], sterk = [];
  for (const r of stats) { const o = beoordeelSjabloon(r); if (o.status === 'blok') blok.push(r.sj); else if (o.status === 'sterk') sterk.push(r.sj); }
  for (const r of vragen) if (beoordeelSjabloon(r).status === 'blok') blok.push(r.vc);   // losse vraag met slechte cijfers: de app slaat hem over (vraagUit)
  for (const m of meldingen) if (m.kinderen >= ITEM.MELD_KINDEREN) blok.push(m.vc);
  return { blok, sterk, kans: kansLijst(stats) };
}

// ---------------------------------------------------------------------------
// Leereffect anoniem meten (rapport grote ronde 22-12, §5). Alleen groepsgetallen per app; een uitkomst pas vanaf
// LEEREFFECT_MIN verschillende kinderen. Geen namen, geen kind-id in de uitkomst.
// ---------------------------------------------------------------------------
export const LEEREFFECT_MIN = 15;
export const HERHAAL_DAGEN = [2, 7, 14, 30, 60];
// 5.1 onthouden: goed bij herhalingsmomenten per stap in het schema (h 0-4 = na 2, 7, 14, 30, 60 dagen)
export const onthoudSql = p => `
  select (data->>'h')::int as h,
    count(*) filter (where data->>'goed' in ('true','false'))::int as n,
    count(*) filter (where data->>'goed' = 'true')::int as g,
    count(distinct kind_id)::int as kinderen,
    coalesce(avg((data->>'dg')::numeric) filter (where (data->>'dg') ~ '^[0-9]{1,4}$'), 0)::float as dg
  from public.leer_events
  where app = ${p} and data->>'t' = 'item' and data->>'bron' = 'onderhoud' and data->>'h' ~ '^[0-4]$' and tijd > now() - interval '${ITEM.DAGEN} days'
  group by 1 order by 1`;
// 5.2 start- en eindmeting met controle binnen het kind: groei op geoefende min groei op niet-geoefende leerdoelen
export const effectSql = p => `
  select count(distinct kind_id)::int as kinderen,
    avg((data->'geoefend'->>'na')::numeric - (data->'geoefend'->>'voor')::numeric)::float as groei_geoefend,
    avg((data->'niet'->>'na')::numeric - (data->'niet'->>'voor')::numeric)::float as groei_niet
  from public.leer_events
  where app = ${p} and data->>'t' = 'metingeffect' and (data->'geoefend'->>'n') ~ '^[1-9][0-9]*$' and (data->'niet'->>'n') ~ '^[1-9][0-9]*$'`;
export function leereffectRegels(onthoud = [], effect = []) {
  const uit = [];
  const rij = onthoud.filter(r => +r.kinderen >= LEEREFFECT_MIN && +r.n > 0);
  if (rij.length) uit.push('Onthouden bij herhalingsmomenten: ' + rij.map(r => `na ${HERHAAL_DAGEN[+r.h]} dagen ${Math.round(100 * r.g / r.n)}% (${r.kinderen} kinderen)`).join(', ') + '.');
  const e = effect[0];
  if (e && +e.kinderen >= LEEREFFECT_MIN && e.groei_geoefend != null && e.groei_niet != null) {
    const f = x => (x >= 0 ? '+' : '') + Math.round(x);
    uit.push(`Start- en eindmeting (${e.kinderen} kinderen): geoefende leerdoelen ${f(e.groei_geoefend)} procentpunt, niet geoefende ${f(e.groei_niet)}, verschil ${f(e.groei_geoefend - e.groei_niet)}.`);
  }
  return uit;
}
