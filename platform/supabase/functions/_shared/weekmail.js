// Wekelijkse voortgangsmail voor ouders: per kind en per programma wat er deze week geoefend is.
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Gewone JavaScript zonder afhankelijkheden: draait in Supabase (Deno) en in de tests (Node).
//
// Verloop: een geplande GitHub-taak roept de functie 'weekmail' aan met een geheime sleutel (afgeleid van EMAIL_HASH_SLEUTEL).
// De functie zoekt ouders met een lopend abonnement die de mail niet hebben uitgezet en de afgelopen 6 dagen nog geen mail kregen,
// en stuurt ieder één mail (via Postmark, stroom 'broadcast'). Afmelden kan met één klik (link onderaan) of in het ouderportaal.

import { PAKKETTEN, EXTRA, schoonExtra, toegang, hmac, gelijk } from './regels.js';

export const APPNAAM = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', woordjes: 'Woordjes op Niveau', topo: 'Topo op Niveau', verkeer: 'Verkeer op Niveau', typen: 'Typen op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau' };
const DAG_MS = 864e5;
export const VOORBEELD_ADRES = 'info@taalenrekenenopniveau.nl';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dagVan = t => new Date(t).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam' });
const lijst = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a.at(-1);

// apps waar het kind toegang toe heeft (pakket + extra's)
export function appsVan(ab) {
  const p = PAKKETTEN[ab.pakket || 'combi'];
  return p ? p.apps.concat(schoonExtra(ab.extra, ab.pakket || 'combi').map(x => EXTRA[x].app)) : [];
}

// cijfers van één programma uit de antwoorden van de afgelopen week (events) en de opgeslagen stand (staat)
export function weekCijfers(events, staat) {
  const items = events.filter(e => e.t === 'item' && !e.skip && e.goed !== null && e.goed !== undefined);
  const goed = items.filter(e => e.goed === true).length;
  const sec = items.reduce((t, e) => t + Math.max(0, Math.min(Number(e.sec) || 0, 1800)), 0);
  const dagen = new Set(items.map(e => dagVan(e.tijd || e._tijd))).size;
  const gehaald = events.filter(e => e.t === 'toets' && e.geslaagd && e.soort !== 'Instaptoets').map(e => e.naar || e.niveau).filter(Boolean);
  const instap = events.some(e => e.t === 'toets' && e.soort === 'Instaptoets');
  const omlaag = events.some(e => e.t === 'niveau' && Number(e.naar) < Number(e.van));
  const fouten = events.filter(e => e.t === 'fout').length;
  const c = { opgaven: items.length, goed, pGoed: items.length ? Math.round(100 * goed / items.length) : null, minuten: Math.round(sec / 60), dagen, niveau: staat && staat.niv || null, gehaald, instap, omlaag, fouten };
  // Woordjes op Niveau houdt zelf per week bij hoeveel woordjes er geoefend zijn
  if (!items.length && staat && staat.week && typeof staat.week === 'object') {
    const wk = Object.keys(staat.week).sort().at(-1), w = wk ? staat.week[wk] : null;
    if (w && typeof w === 'object' && w.aantal) { c.opgaven = w.aantal; c.woordjes = true; }
    const proef = Array.isArray(staat.proef) && staat.proef.length ? staat.proef.at(-1) : null;
    if (proef && proef.cijfer) c.proefCijfer = String(proef.cijfer).replace('.', ',');
  }
  return c;
}

function tipVoor(totaalMin, pGoed) {
  if (!totaalMin) return 'Kies samen een vast moment om te oefenen, bijvoorbeeld een kwartier na het eten. Een vaste gewoonte werkt het best.';
  if (totaalMin < 45) return 'Drie keer per week een kwartier werkt beter dan één keer lang. Een korte, vaste oefenbeurt houdt het onthouden op gang.';
  if (pGoed !== null && pGoed < 60) return 'Er zat deze week veel nieuwe stof bij. Laat uw kind bij een fout de uitleg rustig lezen; de opgaven komen later vanzelf terug.';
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
      if (!c.opgaven) delen.push('deze week niet geoefend');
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
    const kop = min ? `${k.naam} oefende ${min} minuten` : `${k.naam} heeft deze week niet geoefend`;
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
<h1 style="font-size:22px;margin:6px 0 4px">Zo ging het oefenen deze week</h1>
<p style="margin:0 0 8px;color:#444">Een kort overzicht van de afgelopen 7 dagen.</p>
${blokken.join('\n')}
<p><a href="${esc(portaal)}" style="display:inline-block;background:#b5651d;color:#fff;text-decoration:none;padding:10px 16px;border-radius:999px">Meer zien in het ouderportaal</a></p>
<p style="font-size:12px;color:#888;margin-top:24px">U krijgt deze mail omdat u een abonnement heeft op Op Niveau. Liever geen weekoverzicht? <a href="${esc(uitLink)}" style="color:#888">Afmelden met één klik</a>. Vragen? Mail naar info@taalenrekenenopniveau.nl.</p>
</div></body></html>`;
  const txt = `Zo ging het oefenen deze week (afgelopen 7 dagen)\n\n${tekst.join('\n')}\nMeer zien: ${portaal}\n\nGeen weekoverzicht meer? Afmelden: ${uitLink}\n`;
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

// ---------- verzamelen en versturen ----------
export async function verstuurWeekmails(deps, { alleenEmail = null, proef = false } = {}) {
  const q = deps.db.q, nu = deps.nu(), sinds = new Date(+nu - 7 * DAG_MS);
  const ouders = await q(`select o.id, u.email, a.pakket, a.plan, a.status, a.betaald_tot, a.extra
                          from public.ouders o join auth.users u on u.id = o.id join public.abonnementen a on a.ouder_id = o.id
                          where o.weekmail and ($1::text is not null or o.weekmail_laatst is null or o.weekmail_laatst < $2)
                            and ($1::text is null or lower(u.email) = lower($1))`,
                         [alleenEmail, new Date(+nu - 6 * DAG_MS).toISOString()]);
  const uit = { verstuurd: 0, overgeslagen: 0, mislukt: 0, voorbeeld: null };
  for (const o of ouders) {
    if (!o.email || !toegang(o, nu).ok) { uit.overgeslagen++; continue; }
    const apps = appsVan(o);
    const kids = await q('select id, naam from public.kinderen where ouder_id = $1 order by aangemaakt', [o.id]);
    if (!kids.length) { uit.overgeslagen++; continue; }
    const kinderen = [];
    for (const k of kids) {
      const staten = Object.fromEntries((await q('select app, staat from public.voortgang where kind_id = $1', [k.id])).map(r => [r.app, r.staat]));
      const ev = await q('select app, data, tijd from public.leer_events where kind_id = $1 and tijd >= $2', [k.id, sinds.toISOString()]);
      kinderen.push({ naam: k.naam, apps: apps.map(app => ({ app, cijfers: weekCijfers(ev.filter(e => e.app === app).map(e => Object.assign({ _tijd: e.tijd }, typeof e.data === 'string' ? JSON.parse(e.data) : e.data)), staten[app]) })) });
    }
    const mail = maakWeekmail({ kinderen, portaal: deps.cfg.site + '/account.html', uitLink: await uitLinkVoor(deps.cfg, o.id) });
    if (proef) { uit.voorbeeld = uit.voorbeeld || mail; uit.verstuurd++; continue; }
    try {
      await deps.stuurMail({ naar: o.email, onderwerp: mail.onderwerp, html: mail.html, tekst: mail.tekst, uitLink: await uitLinkVoor(deps.cfg, o.id) });
      await q('update public.ouders set weekmail_laatst = $2 where id = $1', [o.id, nu.toISOString()]);
      uit.verstuurd++;
    } catch (e) { console.error('weekmail', e && e.message); uit.mislukt++; }
  }
  return uit;
}

// functie 'weekmail': POST (geplande taak, met sleutel) of GET ?uit=… (afmeldlink in de mail)
export function weekmailHandler(deps) {
  const pagina = (kop, tekst, status = 200) => new Response(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(kop)}</title>
<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#1d1d1f"><h1 style="font-size:22px">${esc(kop)}</h1><p>${esc(tekst)}</p>
<p><a href="${esc(deps.cfg.site)}/account.html">Naar het ouderportaal</a></p></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  return async req => {
    const url = new URL(req.url);
    if (url.searchParams.has('uit')) {
      const id = await uitGeldig(deps.cfg, url.searchParams.get('uit'));
      if (!id) return pagina('Deze link klopt niet', 'Afmelden kan ook in het ouderportaal, bij "Uw gegevens".', 400);
      // GET toont een knop (mailprogramma's openen links soms automatisch), POST meldt echt af (ook voor de knop "Afmelden" in Gmail/Outlook)
      if (req.method === 'POST') {
        await deps.db.q('update public.ouders set weekmail = false where id = $1', [id]);
        return pagina('U bent afgemeld', 'U krijgt geen weekoverzicht meer. Aanzetten kan altijd weer in het ouderportaal.');
      }
      return new Response(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Afmelden</title>
<body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 16px"><h1 style="font-size:22px">Geen weekoverzicht meer?</h1>
<form method="post"><button style="font-size:16px;padding:10px 16px;border-radius:999px;border:0;background:#b5651d;color:#fff">Afmelden</button></form></body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (req.method !== 'POST') return new Response('', { status: 405 });
    const sleutel = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!gelijk(sleutel, await cronSleutel(deps.cfg.emailSleutel))) return new Response(JSON.stringify({ ok: false }), { status: 401 });
    let d = {}; try { d = await req.json(); } catch { d = {}; }
    const r = await verstuurWeekmails(deps, { alleenEmail: d.alleen ? String(d.alleen) : null, proef: d.proef === true || d.voorbeeld === true });
    // voorbeeld: de eerste mail van de proef gaat naar het eigen info-adres (nooit naar een ouder), om te bekijken hoe hij eruitziet
    if (d.voorbeeld === true && r.voorbeeld) {
      await deps.stuurMail({ naar: VOORBEELD_ADRES, onderwerp: '[Voorbeeld] ' + r.voorbeeld.onderwerp, html: r.voorbeeld.html, tekst: r.voorbeeld.tekst, uitLink: deps.cfg.site + '/account.html' });
      r.verstuurd = 1;
    }
    return new Response(JSON.stringify(Object.assign({ ok: true }, r, { voorbeeld: r.voorbeeld ? { onderwerp: r.voorbeeld.onderwerp } : null })), { headers: { 'Content-Type': 'application/json' } });
  };
}
