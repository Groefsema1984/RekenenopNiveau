// Weekoverzicht voor ouders: per kind en per programma wat er de afgelopen 7 kalenderdagen geoefend is.
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Gewone JavaScript zonder afhankelijkheden: draait in Supabase (Deno) en in de tests (Node).
//
// De wekelijkse mail is gestopt (3-12-2026, anoniem door ontwerp: we bewaren geen e-mailadressen).
// weekCijfers() rekent het overzicht uit; het ouderportaal toont het via de actie 'weekoverzicht'.
// De functie 'weekmail' verstuurt niets meer en een oude afmeldlink wijst naar het portaal.

import { PAKKETTEN, EXTRA, schoonExtra, toegang, hmac, gelijk } from './regels.js';

// Het niveau waar een kind na een gehaalde niveautoets naartoe gaat. De apps sturen bij de toets
// het niveau dat getoetst werd (niveau); het nieuwe niveau is dan één hoger, tot en met 12. naar gaat
// voor als een app dat zelf meestuurt. Alleen echte niveautoetsen tellen: oefentoetsen, luister- en
// kijktoetsen, de instaptoets en de voor- en nameting zetten geen niveau hoger. Een herhaalde toets
// op een lager niveau telt niet opnieuw: een niveau telt alleen als het hoger is dan wat al gehaald was.
const NIVEAUTOETS = new Set(['Rekentoets', 'Taaltoets', 'Niveautoets']);
// vakken met minder dan 12 niveaus: na de toets op het hoogste niveau gaat het niet verder
const VAK_MAX = { digitaal: 9 };
export function naarNiveaus(events, app) {
  const max = VAK_MAX[app] || 12;
  // de instaptoets zet het startniveau: een toets daaronder is herhaling
  let hoogste = 0; const uit = [];
  events.filter(e => e.t === 'toets' && e.geslaagd && !e.examen && (NIVEAUTOETS.has(e.soort) || e.soort === 'Instaptoets'))
    .sort((a, b) => (a.tijd || 0) - (b.tijd || 0)).forEach(e => {
      if (e.soort === 'Instaptoets') { hoogste = Math.max(hoogste, Number(e.niveau) || 0); return; }
      const x = Number(e.naar) || Number(e.niveau) + 1;
      if (x >= 2 && x <= max && x > hoogste) { hoogste = x; uit.push(x); }
    });
  return uit;
}

export const APPNAAM = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', woordjes: 'Woordjes op Niveau', topo: 'Topo op Niveau', verkeer: 'Verkeer op Niveau', typen: 'Typen op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau', lezen: 'Begrijpend Lezen op Niveau', digitaal: 'Digitaal op Niveau' };
const DAG_MS = 864e5;
export const VOORBEELD_ADRES = 'info@op-niveau.nl';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// datum in Nederlandse tijd, onthouden per uur: toLocaleDateString met een tijdzone is traag en het ouderplatform rekent
// met tienduizenden events (Sanders gezin, 1-1-2027). Nederland wisselt alleen op hele uren van tijd, dus per uur klopt het.
function perUur(fmt) {
  const m = new Map();
  return t => { const u = Math.floor(+new Date(t) / 36e5); let k = m.get(u); if (k === undefined) { if (m.size > 50000) m.clear(); k = fmt(new Date(u * 36e5)); m.set(u, k); } return k; };
}
const dagVan = perUur(d => d.toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam' }));
const lijst = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a.at(-1);

// apps waar het kind toegang toe heeft (pakket + extra's)
export function appsVan(ab) {
  const p = PAKKETTEN[ab.pakket || 'combi'];
  return p ? p.apps.concat(schoonExtra(ab.extra, ab.pakket || 'combi').map(x => EXTRA[x].app)) : [];
}

// cijfers van één programma uit de antwoorden van de afgelopen week (events) en de opgeslagen stand (staat)
// nu: dan ook de minuten per dag van de laatste 7 dagen (oudste eerst), voor het grafiekje in het portaal
// Oefentijd per dag die de app zelf in de staat bijhoudt (seconden per 'JJJJ-MM-DD', Nederlandse tijd). Die telt ook tijd
// mee waarvoor geen vraag-event bestaat (herhalen, uitleg lezen, oudere app-versies), dus ook met terugwerkende kracht.
// Verkeer houdt in S.dag rondes bij: dat is geen tijd. Begrijpend Lezen houdt B.tijd bij sinds 23-12-2026.
const TIJD_IN_STAAT = { rekenen: 'dag', taal: 'dag', engels: 'dag', geschiedenis: 'dag', natuur: 'dag', burgerschap: 'dag', digitaal: 'dag', topo: 'tijd', typen: 'tijd', lezen: 'tijd' };
const sleutelVan = perUur(d => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }));   // JJJJ-MM-DD
// n kalenderdagen terug vanaf vandaag (Nederlandse tijd), nieuwste eerst; rekent op datums, niet met 24 uur, i.v.m. zomer-/wintertijd
function dagenTerug(nu, n) { const [y, m, d] = sleutelVan(nu).split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10)); }
const DAG_MAX = 4 * 3600;   // plafond: hooguit 4 uur oefentijd per vak per dag (een vergeten open scherm telt niet door)
function tijdKaart(staat, app) {
  const k = TIJD_IN_STAAT[app], m = k && staat && staat[k];
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const o = {}, dag = /^\d{4}-\d{2}-\d{2}$/;
  for (const [d, v] of Object.entries(m)) { const sec = Number(v); if (dag.test(d) && Number.isFinite(sec) && sec > 0) o[d] = sec; }
  // sinds 23-12-2026 houden de 6 vakken met de gedeelde motor ook de tijd per apparaat bij (S.tpa): die tellen op,
  // zodat school + thuis op één dag samen meetellen. Per dag het grootste van de som en S.dag (oudere versies).
  const tpa = k === 'dag' && staat.tpa && typeof staat.tpa === 'object' ? staat.tpa : null;
  if (tpa) {
    const som = {};
    for (const t of Object.values(tpa)) if (t && typeof t === 'object') for (const [d, v] of Object.entries(t)) { const sec = Number(v); if (dag.test(d) && Number.isFinite(sec) && sec > 0) som[d] = (som[d] || 0) + sec; }
    for (const [d, sec] of Object.entries(som)) o[d] = Math.max(o[d] || 0, sec);
  }
  for (const d of Object.keys(o)) o[d] = Math.min(o[d], DAG_MAX);
  return o;
}
export function weekCijfers(events, staat, nu, app) {
  // t:'item' = gemeten vraag; t:'oefen' (sinds 23-12-2026) = vraag die niet gemeten wordt (herhaling, na een hint, Topo,
  // Begrijpend Lezen). Een app stuurt per vraag precies één van de twee, dus samen tellen ze elke vraag één keer.
  // Topo stuurt per antwoord t:'antw' (al sinds de start), dus voor Topo telt dat als vraag.
  // opgaven en minuten over dezelfde periode: de laatste 7 kalenderdagen in Nederlandse tijd (niet 7 x 24 uur)
  if (nu) { const k7s = new Set(dagenTerug(nu, 7)); events = events.filter(e => k7s.has(sleutelVan(e.tijd || e._tijd))); }
  const items = events.filter(e => (e.t === 'item' || e.t === 'oefen' || (app === 'topo' && e.t === 'antw')) && !e.skip && e.goed !== null && e.goed !== undefined);
  const goed = items.filter(e => e.goed === true).length;
  const sec = items.reduce((t, e) => t + Math.max(0, Math.min(Number(e.sec) || 0, 1800)), 0);
  const dagen = new Set(items.map(e => dagVan(e.tijd || e._tijd))).size;
  const gehaald = naarNiveaus(events, app);
  const instap = events.some(e => e.t === 'toets' && e.soort === 'Instaptoets');
  const omlaag = events.some(e => e.t === 'niveau' && Number(e.naar) < Number(e.van));
  const fouten = events.filter(e => e.t === 'fout').length;
  const c = { opgaven: items.length, goed, pGoed: items.length ? Math.round(100 * goed / items.length) : null, minuten: Math.round(sec / 60), dagen, niveau: staat && staat.niv || null, gehaald, instap, omlaag, fouten };
  if (nu) {
    // de laatste 7 kalenderdagen in Nederlandse tijd (oud -> nieuw); zo gaat de wissel van zomer- en wintertijd goed
    const k7 = dagenTerug(nu, 7).reverse(), s = k7.map(() => 0);
    for (const e of items) { const i = k7.indexOf(sleutelVan(e.tijd || e._tijd)); if (i >= 0) s[i] += Math.max(0, Math.min(Number(e.sec) || 0, 1800)); }
    // per dag de grootste van de twee metingen (vraag-events of de tijd in de staat): zo telt niets dubbel
    const kaart = tijdKaart(staat, app);
    if (kaart) k7.forEach((k, i) => { s[i] = Math.max(s[i], kaart[k] || 0); });
    for (let i = 0; i < 7; i++) s[i] = Math.min(s[i], DAG_MAX);
    c.minuten = Math.round(s.reduce((t, x) => t + x, 0) / 60);
    if (kaart) {
      let maand = 0; for (const k of dagenTerug(nu, 30)) { const j = k7.indexOf(k); maand += j >= 0 ? s[j] : Math.min(kaart[k] || 0, DAG_MAX); }
      c.minutenMaand = Math.round(maand / 60);
    }
    c.dagen = Math.max(c.dagen, s.filter(x => x >= 60).length);
    c.perDag = s.map(x => Math.round(x / 60));
  }
  // Woordjes op Niveau houdt zelf per week bij hoeveel woordjes er geoefend zijn
  if (!items.length && staat && staat.week && typeof staat.week === 'object') {
    const wk = Object.keys(staat.week).sort().at(-1), w = wk ? staat.week[wk] : null;
    if (w && typeof w === 'object' && w.aantal) { c.opgaven = w.aantal; c.woordjes = true; }
    const proef = Array.isArray(staat.proef) && staat.proef.length ? staat.proef.at(-1) : null;
    if (proef && proef.cijfer) c.proefCijfer = String(proef.cijfer).replace('.', ',');
  }
  return c;
}

// Terugblik over een langere periode (gratis maand, 29-12): opgaven, % goed, minuten en oefendagen over de laatste `dagen`
// kalenderdagen in Nederlandse tijd. Zelfde tellen als weekCijfers. % goed pas vanaf 20 opgaven, anders zegt het te weinig.
export function periodeCijfers(events, staat, nu, app, dagen) {
  const kd = dagenTerug(nu, dagen), ks = new Set(kd);
  events = events.filter(e => ks.has(sleutelVan(e.tijd || e._tijd)));
  const items = events.filter(e => (e.t === 'item' || e.t === 'oefen' || (app === 'topo' && e.t === 'antw')) && !e.skip && e.goed !== null && e.goed !== undefined);
  const goed = items.filter(e => e.goed === true).length, s = Object.fromEntries(kd.map(k => [k, 0]));
  for (const e of items) { const k = sleutelVan(e.tijd || e._tijd); s[k] += Math.max(0, Math.min(Number(e.sec) || 0, 1800)); }
  const kaart = tijdKaart(staat, app);
  let sec = 0; const oefendagen = [], secPerDag = {};
  for (const k of kd) { const x = Math.min(Math.max(s[k], kaart ? kaart[k] || 0 : 0), DAG_MAX); sec += x; if (x > 0) secPerDag[k] = x; if (x >= 60) oefendagen.push(k); }
  const gehaald = naarNiveaus(events, app);
  return { opgaven: items.length, pGoed: items.length >= 20 ? Math.round(100 * goed / items.length) : null, minuten: Math.round(sec / 60), dagen: oefendagen.length, oefendagen, secPerDag, gehaald, niveau: staat && staat.niv || null };
}

// Resultaten voor het ouderplatform (Sander 1-1-2027): per vak wat er in de laatste 30 dagen misging en of het beter gaat.
// Alleen wat de apps al sturen (t:'fout' en t:'item'/'oefen'); niets nieuws bewaard. Teksten kort en zonder opmaak.
const kortTekst = (x, n) => String(x == null ? '' : x).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function telTop(lijst, n) {
  const m = new Map(); for (const x of lijst) if (x) m.set(x, (m.get(x) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
}
export function resultaatCijfers(events, nu, app) {
  const k30 = new Set(dagenTerug(nu, 30)), k15 = new Set(dagenTerug(nu, 15));
  events = events.filter(e => k30.has(sleutelVan(e.tijd || e._tijd)));
  const fout = events.filter(e => e.t === 'fout');
  const fouten = {
    n: fout.length,
    type: telTop(fout.map(e => kortTekst(e.type, 50)), 6),
    domein: telTop(fout.map(e => /^[A-Z]$/.test(e.domein || '') ? e.domein : ''), 8),
    // denkfouten met een naam; 'Overige denkfout' zegt een ouder niets
    denk: telTop(fout.map(e => { const m = kortTekst(e.misc || String(e.fouttype || '').replace(/^Misconceptie:\s*/, ''), 60); return m && m !== 'Overige denkfout' ? m : ''; }), 4),
    zeker: fout.filter(e => e.zeker === true).length,
    twijfel: fout.filter(e => e.zeker === false).length,
    rm: app === 'rekenen' ? fout.filter(e => e.rekenmachine === true).length : null,
  };
  // beter of slechter: % goed in de eerste 15 dagen tegenover de laatste 15, pas met genoeg vragen in beide helften
  const items = events.filter(e => (e.t === 'item' || e.t === 'oefen' || (app === 'topo' && e.t === 'antw')) && !e.skip && e.goed !== null && e.goed !== undefined);
  const recent = items.filter(e => k15.has(sleutelVan(e.tijd || e._tijd))), eerder = items.filter(e => !k15.has(sleutelVan(e.tijd || e._tijd)));
  const pct = l => Math.round(100 * l.filter(e => e.goed === true).length / l.length);
  const groei = recent.length >= 20 && eerder.length >= 20 ? { van: pct(eerder), naar: pct(recent) } : null;
  const gehaald = naarNiveaus(events, app);
  return { fouten, groei, gehaald, opgaven30: items.length, pGoed30: items.length >= 20 ? pct(items) : null };
}

function tipVoor(totaalMin, pGoed) {
  if (!totaalMin) return 'Kies samen een vast moment om te oefenen, bijvoorbeeld een kwartier na het eten. Een vaste gewoonte werkt het best.';
  if (totaalMin < 45) return 'Drie keer per week een kwartier werkt beter dan één keer lang. Een korte, vaste oefenbeurt houdt het onthouden op gang.';
  if (pGoed !== null && pGoed < 60) return 'Er zat de afgelopen 7 dagen veel nieuwe stof bij. Laat uw kind bij een fout de uitleg rustig lezen; de opgaven komen later vanzelf terug.';
  return 'Mooi bezig! Vraag uw kind eens om één opgave aan u uit te leggen. Uitleggen is de beste manier om iets echt te snappen.';
}

// de mail voor één ouder. kinderen: [{ naam, apps: [{ app, cijfers }] }]
export function maakWeekmail({ kinderen, portaal, uitLink }) {
  const blokken = [], tekst = [], namen = kinderen.map(k => k.naam);
  let totaalAlle = 0;
  for (const k of kinderen) {
    const rijen = [], rijenT = [];
    let min = 0, opg = 0, goed = 0;
    for (const { app, cijfers: c } of k.apps) {
      min += c.minuten; if (!c.woordjes) { opg += c.opgaven; goed += c.goed; }
      const delen = [];
      if (!c.opgaven) delen.push('de afgelopen 7 dagen niet geoefend');
      else if (c.woordjes) delen.push(`${c.opgaven} woordjes geoefend` + (c.proefCijfer ? `, laatste proefoverhoring een ${c.proefCijfer}` : ''));
      else {
        delen.push(`${c.minuten} min. op ${c.dagen} ${c.dagen === 1 ? 'dag' : 'dagen'}`, `${c.opgaven} opgaven, ${c.pGoed}% goed`);
        if (c.niveau) delen.push('niveau ' + c.niveau);
      }
      const extra = [];
      if (c.instap) extra.push('Instaptoets gemaakt: het programma weet nu op welk niveau uw kind begint.');
      if (c.gehaald.length) extra.push(`Niveautoets gehaald! Door naar niveau ${c.gehaald.at(-1)}.`);
      if (c.omlaag) extra.push('Het programma oefent even op een iets lager niveau, om de basis steviger te maken. Dat is normaal.');
      if (c.fouten) extra.push(`${c.fouten} ${c.fouten === 1 ? 'fout komt' : 'fouten komen'} later terug in de herhaling, tot ze echt zitten.`);
      rijen.push(`<tr><td style="padding:6px 0;vertical-align:top;width:42%"><b>${esc(APPNAAM[app] || app)}</b></td><td style="padding:6px 0">${esc(delen.join(' · '))}${extra.map(x => `<br><span style="color:#555">${esc(x)}</span>`).join('')}</td></tr>`);
      rijenT.push(`- ${APPNAAM[app] || app}: ${delen.join(' · ')}${extra.map(x => '\n  ' + x).join('')}`);
    }
    totaalAlle += min;
    const pGoed = opg ? Math.round(100 * goed / opg) : null, tip = tipVoor(min, pGoed);
    const kop = min ? `${k.naam} oefende ${min} minuten` : `${k.naam} heeft de afgelopen 7 dagen niet geoefend`;
    blokken.push(`<div style="border:1px solid #e6e1d8;border-radius:12px;padding:16px;margin:16px 0"><h2 style="margin:0 0 8px;font-size:18px">${esc(kop)}</h2>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rijen.join('')}</table>
<p style="margin:12px 0 0;background:#f6f2ea;border-radius:8px;padding:10px 12px;font-size:15px"><b>Tip:</b> ${esc(tip)}</p></div>`);
    tekst.push(`${kop}\n${rijenT.join('\n')}\nTip: ${tip}\n`);
  }
  const onderwerp = kinderen.length === 1
    ? (totaalAlle ? `Weekoverzicht: ${kinderen[0].naam} oefende ${totaalAlle} minuten` : `Weekoverzicht van ${kinderen[0].naam}`)
    : `Weekoverzicht van ${lijst(namen)}`;
  const html = `<!doctype html><html lang="nl"><body style="margin:0;background:#faf8f4;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d1d1f">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="font-size:13px;color:#777;margin:0">Op Niveau · weekoverzicht</p>
<h1 style="font-size:22px;margin:6px 0 4px">Zo ging het oefenen de afgelopen 7 dagen</h1>
<p style="margin:0 0 8px;color:#444">Een kort overzicht van de afgelopen 7 dagen.</p>
${blokken.join('\n')}
<p><a href="${esc(portaal)}" style="display:inline-block;background:#b5651d;color:#fff;text-decoration:none;padding:10px 16px;border-radius:999px">Meer zien in het ouderportaal</a></p>
<p style="font-size:12px;color:#888;margin-top:24px">U krijgt deze mail omdat u een abonnement heeft op Op Niveau. Liever geen weekoverzicht? <a href="${esc(uitLink)}" style="color:#888">Afmelden met één klik</a>. Vragen? Mail naar info@op-niveau.nl.</p>
</div></body></html>`;
  const txt = `Zo ging het oefenen de afgelopen 7 dagen\n\n${tekst.join('\n')}\nMeer zien: ${portaal}\n\nGeen weekoverzicht meer? Afmelden: ${uitLink}\n`;
  return { onderwerp, html, tekst: txt };
}

// ---------- sleutels ----------
export const cronSleutel = emailSleutel => hmac(emailSleutel, 'weekmail-cron');
export async function uitLinkVoor(cfg, ouderId) {
  return `${cfg.functiesUrl}/weekmail?uit=${encodeURIComponent(ouderId)}.${(await hmac(cfg.emailSleutel, 'uit:' + ouderId)).slice(0, 32)}`;
}
async function uitGeldig(cfg, waarde) {
  const [id, sig] = String(waarde || '').split('.');
  return id && sig && gelijk(sig, (await hmac(cfg.emailSleutel, 'uit:' + id)).slice(0, 32)) ? id : null;
}

// ---------- gestopt (besluit Sander 3-12-2026) ----------
// Er staan geen e-mailadressen meer op het platform, dus er gaat ook geen weekmail meer uit.
// Het weekoverzicht staat in het ouderportaal (actie 'weekoverzicht' in handlers.js, met weekCijfers hierboven).
// De functie 'weekmail' blijft bestaan zodat oude afmeldlinks in eerder verstuurde mails nog een nette pagina geven.
export function weekmailHandler(deps) {
  const pagina = (kop, tekst, status = 200) => new Response(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(kop)}</title>
<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#1d1d1f"><h1 style="font-size:22px">${esc(kop)}</h1><p>${esc(tekst)}</p>
<p><a href="${esc(deps.cfg.site)}/account.html">Naar het ouderportaal</a></p></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  return async req => {
    if (new URL(req.url).searchParams.has('uit') || req.method === 'GET') return pagina('Geen weekmail meer', 'We sturen geen weekoverzicht meer per e-mail. U vindt het overzicht van elke week nu in het ouderportaal.');
    if (req.method !== 'POST') return new Response('', { status: 405 });
    return new Response(JSON.stringify({ ok: true, gestopt: true, verstuurd: 0 }), { headers: { 'Content-Type': 'application/json' } });
  };
}
