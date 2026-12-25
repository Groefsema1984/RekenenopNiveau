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
  P_GROEP: 20,        // p-waarde per sjabloon voor de vraagkeuze: pas vanaf zoveel verschillende kinderen per groep (sterk/zwak)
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
    count(*) filter (where data->>'sterk' = 'false' and data->>'goed' = 'true')::int as zg,
    count(*) filter (where data->>'sterk' = 'true' and data->>'skip' = 'true')::int as ssk,
    count(*) filter (where data->>'sterk' = 'false' and data->>'skip' = 'true')::int as zsk,
    count(distinct kind_id) filter (where data->>'sterk' = 'true')::int as skn,
    count(distinct kind_id) filter (where data->>'sterk' = 'false')::int as zkn
  from public.leer_events
  where app = ${p} and data->>'t' = 'item' and data ? 'sj' and tijd > now() - interval '${ITEM.DAGEN} days'
  group by 1`;

// Meldingen komen uit twee bronnen: van gekoppelde apps (leer_events, per kind) en anoniem via de meldknop zonder
// koppeling (prive.meldingen, sinds 14-12-2026, zonder kind). Alleen meldingen van verschillende gekoppelde kinderen
// zetten een vraag automatisch uit (kinderen); anonieme meldingen tellen mee in n en anoniem, voor de maandcontrole.
// Een losse melding met een getypt antwoord telt als anoniem, ook van een gekoppeld kind: er gaat geen vlag mee die
// meldingen aan elkaar koppelt (keuring R5-01).
export const meldSql = p => `
  select vc, max(sj) as sj, max(ld) as ld, max(niv) as niv, max(vraag) as vraag, max(opties) as opties, max(juist) as juist,
    count(distinct kind_id)::int as kinderen, count(*)::int as n,
    count(*) filter (where kind_id is null)::int as anoniem,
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
    select vc, sj, ld, niv, vraag, opties, null, reden, null::uuid, tijd::timestamptz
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
// p-waarden per sjabloon voor de vraagkeuze (rapport 22-12 punt 4.1; vuistregel ~80% goed, een heuristiek): de app kiest binnen
// een leerdoel vaker de vorm met een verwachte kans van 75-85% goed. Apart voor sterke en zwakke leerlingen, pas vanaf
// ITEM.P_GROEP verschillende kinderen per groep. Overslaan telt als niet goed. Alleen groepsgetallen: niets over één kind.
export function kansLijst(stats) {
  const kans = {};
  for (const r of stats) {
    const sN = (+r.sn || 0) + (+r.ssk || 0), sG = +r.sg || 0, zN = (+r.zn || 0) + (+r.zsk || 0), zG = +r.zg || 0, x = {};
    if (+r.skn >= ITEM.P_GROEP && sN) x.s = Math.round(100 * sG / sN);
    if (+r.zkn >= ITEM.P_GROEP && zN) x.z = Math.round(100 * zG / zN);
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
// Leereffect (rapport grote ronde 22-12, §5; keuring 16 LE-2 t/m LE-5). De events staan gepseudonimiseerd bij het kind; de uitkomst
// is alleen een groepsgetal. Daarom:
//  - vaste, niet-overlappende periodes (een kalenderkwartaal, alleen events met tijd in die periode), zodat twee uitkomsten van elkaar
//    aftrekken niets over één kind zegt; pas vanaf LEEREFFECT_MIN kinderen; eerst per kind middelen (geen kind telt zwaarder);
//    percentages afgerond op 5;
//  - het staat NIET in het openbare maandrapport: alleen platform/kwaliteit/leereffect.mjs, met de hand gedraaid, uitvoer op het scherm.
// Het is een samenhang, geen bewijs van effect.
// ---------------------------------------------------------------------------
export const LEEREFFECT_MIN = 15;
export const HERHAAL_DAGEN = [2, 7, 14, 30, 60];
export const DOSIS = [['0', '0 keer'], ['12', '1-2 keer'], ['35', '3-5 keer'], ['6', '6 keer of meer']];
// kwartaal '2027-1' -> [begin, eind) als ISO-datum
export function kwartaal(k) {
  const m = /^(\d{4})-([1-4])$/.exec(String(k || '')); if (!m) throw new Error('kwartaal als JJJJ-K, bijv. 2027-1');
  const j = +m[1], q = +m[2], b = `${j}-${String(3 * q - 2).padStart(2, '0')}-01`, e = q === 4 ? `${j + 1}-01-01` : `${j}-${String(3 * q + 1).padStart(2, '0')}-01`;
  return [b, e];
}
export function vorigKwartaal(nu = new Date()) { const q = Math.floor(nu.getUTCMonth() / 3); return q ? `${nu.getUTCFullYear()}-${q}` : `${nu.getUTCFullYear() - 1}-4`; }
const periode = ([b, e]) => `tijd >= '${b}'::date and tijd < '${e}'::date`;
// 5.1 onthouden per stap h (0-4 = na 2, 7, 14, 30, 60 dagen): eerst per kind het deel goed, dan het gemiddelde over kinderen
export const onthoudSql = (p, per) => `
  with k as (select kind_id, (data->>'h')::int as h, avg(case when data->>'goed' = 'true' then 1.0 else 0.0 end) as p
    from public.leer_events
    where app = ${p} and data->>'t' = 'item' and data->>'bron' = 'onderhoud' and data->>'h' ~ '^[0-4]$' and data->>'goed' in ('true','false') and ${periode(per)}
    group by 1, 2)
  select h, count(*)::int as kinderen, avg(p)::float as p from k group by 1 order by 1`;
// 5.2 start- en eindmeting: per kind alleen de laatste meting in de periode; per dosisgroep alleen kinderen met minstens 2 leerdoelen
export const effectSql = (p, per) => `
  with laatste as (select distinct on (kind_id) kind_id, data from public.leer_events
      where app = ${p} and data->>'t' = 'metingeffect' and jsonb_typeof(data->'groepen') = 'object' and ${periode(per)}
      order by kind_id, tijd desc),
    g as (select l.kind_id, x.key as d, (x.value->>'n')::int as n, (x.value->>'voor')::numeric as voor, (x.value->>'na')::numeric as na
      from laatste l, jsonb_each(l.data->'groepen') x where (x.value->>'n') ~ '^[0-9]+$')
  select d, count(*)::int as kinderen, avg(voor)::float as voor, avg(na - voor)::float as groei from g where n >= 2 group by 1`;
const r5 = x => Math.round(x / 5) * 5;
// Werkvormen meten (Sander 25-12, akkoord 16 en 19). Per leerdoel met een proef krijgt een thuisaccount toevallig groep A of B
// (arm in het item-event; pi = 1 als de vraag zelf de proefvorm was). Uitkomst: het deel goed bij het herhalingsmoment na 2 en na
// 7 dagen, alleen vragen zonder de proefvorm (pi 0), zodat A en B op dezelfde soort vraag worden vergeleken. Eerst per kind middelen.
// Een besluit pas vanaf PROEF_MIN kinderen per groep, en alleen als het 95%-interval van het verschil niet door nul gaat.
// In de uitvoer staat alleen het besluit en het aantal kinderen, afgerond op 5. Nooit de uitkomst van één kind.
export const PROEF_MIN = 30;
export const PROEVEN = { natuur: { beeldvragen: { A: 'met beeldvragen', B: 'zonder beeldvragen' } } };
export const proefSql = (p, per) => `
  with k as (select data->>'ld' as ld, data->>'arm' as arm, (data->>'h')::int as h, kind_id,
      avg(case when data->>'goed' = 'true' then 1.0 else 0.0 end) as p
    from public.leer_events
    where app = ${p} and data->>'t' = 'item' and data->>'bron' = 'onderhoud' and data->>'h' in ('0','1') and data->>'arm' in ('A','B')
      and coalesce(data->>'pi','0') = '0' and data->>'goed' in ('true','false') and ${periode(per)}
    group by 1, 2, 3, 4)
  select ld, arm, h, count(*)::int as kinderen, avg(p)::float as p, coalesce(var_samp(p), 0)::float as v from k group by 1, 2, 3 order by 1, 3, 2`;
// rijen uit proefSql -> één besluit per leerdoel en moment
export function proefBesluit(a, b) {
  if (!a || !b || +a.kinderen < PROEF_MIN || +b.kinderen < PROEF_MIN) return 'te weinig kinderen';
  const d = a.p - b.p, se = Math.sqrt(a.v / a.kinderen + b.v / b.kinderen), lo = d - 1.96 * se, hi = d + 1.96 * se;
  return lo > 0 ? 'A beter' : hi < 0 ? 'B beter' : 'geen verschil aangetoond';
}
export function proefRegels(rijen = [], app = '') {
  const proef = Object.values(PROEVEN[app] || {})[0] || { A: 'groep A', B: 'groep B' };
  const per = {}; for (const r of rijen) (per[r.ld + '|' + r.h] ||= {})[r.arm] = r;
  return Object.entries(per).map(([k, x]) => {
    const [ld, h] = k.split('|'), bes = proefBesluit(x.A, x.B), n = y => (y ? r5(+y.kinderen) : 0);
    const naam = bes === 'A beter' ? `A (${proef.A}) beter` : bes === 'B beter' ? `B (${proef.B}) beter` : bes;
    return `${ld} na ${HERHAAL_DAGEN[+h]} dagen: ${naam} (A ${n(x.A)}, B ${n(x.B)} kinderen)`;
  });
}
export function leereffectRegels(onthoud = [], effect = []) {
  const uit = [];
  const rij = onthoud.filter(r => +r.kinderen >= LEEREFFECT_MIN);
  if (rij.length) uit.push('Onthouden bij herhalingsmomenten, bij kinderen die de eerdere herhalingen goed hadden: ' + rij.map(r => `na ${HERHAAL_DAGEN[+r.h]} dagen ${r5(100 * r.p)}% goed (${r.kinderen} kinderen)`).join(', ') + '.');
  const per = Object.fromEntries(effect.filter(r => +r.kinderen >= LEEREFFECT_MIN).map(r => [r.d, r]));
  const f = x => (x >= 0 ? '+' : '') + r5(x);
  const reg = DOSIS.filter(([d]) => per[d]).map(([d, l]) => `${l} geoefend: start ${r5(per[d].voor)}%, groei ${f(per[d].groei)} procentpunt (${per[d].kinderen} kinderen)`);
  if (reg.length) uit.push('Start- en eindmeting, per leerdoel naar hoe vaak het kind het oefende: ' + reg.join('; ') + '. Leerdoelen die bij de start al helemaal goed waren, tellen niet mee. Dit is een samenhang, geen bewijs dat oefenen de groei veroorzaakt: kinderen oefenen vooral wat ze nog niet goed konden en wat in de klas aan bod komt.');
  return uit;
}
