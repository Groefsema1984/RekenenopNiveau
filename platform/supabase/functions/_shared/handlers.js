// Taal en Rekenen op Niveau · serverlogica van de ouderomgeving
// © 2026 Op Niveau. Alle rechten voorbehouden.
//
// Drie ingangen (elk een Supabase edge function):
//   ouder          ingelogde ouder: abonnement starten/opzeggen, koppelcode maken, gegevens inzien, account wissen
//   app            de leer-apps op het apparaat van het kind: koppelen met een code en voortgang opslaan (sync2)
//   mollie-webhook Mollie meldt dat er iets met een betaling is gebeurd; wij halen de echte status zelf op bij Mollie
//
// Alle afhankelijkheden komen binnen via `deps`, zodat de tests alles kunnen nabootsen:
//   deps.db.q(sql, params) → rijen;  deps.db.tx(async q => …)
//   deps.mollie (zie mollie.js), deps.wie(token) → {id, email} of null, deps.nu() → Date, deps.cfg
import {
  PROEF, PLANNEN, PAKKETTEN, PRIJZEN, EXTRA, STAFFEL, schoonExtra, pakketUitApps, AANKOPEN, TYPEN_NA_DAGEN, COULANCE_DAGEN, GEZINSKORTING, MAX_KINDEREN, MAX_APPARATEN, tarief, mogelijkeBedragen, KOPPEL_MINUTEN, APPS, DEMO_DAGEN, KEURDER_DAGEN, MAX_DEMO_APPARATEN, VOORWAARDEN_VERSIE, MAX_STAAT_BYTES, MAX_EVENTS, MAX_EVENT_BYTES,
  plusDagen, plusMaanden, datumNL, toegang, nieuweKoppelcode, normaliseerKoppelcode, nieuwToken, sha256, hmac,
  mergeStaat, hernoemTpa, schoonStaat, schoonEvent, slimEvent, meldGegeven, schoonVak, nieuweAccountcode, normaliseerAccountcode, isAccountcode, accountInlog, isAccountAdres,
  CADEAU, cadeaucodeUit, normaliseerCadeaucode, isCadeaucode,
  PABO, pabocodeUit, normaliseerPabocode, isPabocode,
} from './regels.js';
import { weekCijfers, periodeCijfers, resultaatCijfers } from './weekmail.js';
import { controleerFoto, schoonAntwoord } from './lezen.js';
import { statsSql, meldSql, vraagSql, sjabloonLijst, ITEM } from './kwaliteit.js';
import { instapWacht, instapToegestaan, laatsteInstap } from './regels.js';
import { meldLijst } from './meldlijst.js';

// ---------------------------------------------------------------------------
// HTTP-hulp
// ---------------------------------------------------------------------------
export class Fout extends Error { constructor(tekst, status = 400) { super(tekst); this.status = status; } }

function corsKoppen(req, cfg) {
  const o = req.headers.get('origin') || '';
  const k = { 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
  if ((cfg.origins || []).includes(o)) Object.assign(k, {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Max-Age': '600',
  });
  return k;
}
export function json(req, cfg, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, corsKoppen(req, cfg)) });
}
export async function leesJson(req, max = 2_000_000) {
  const t = await req.text();
  if (t.length > max) throw new Fout('Te veel gegevens in één keer', 413);
  try { const j = JSON.parse(t || '{}'); if (!j || typeof j !== 'object' || Array.isArray(j)) throw 0; return j; }
  catch (e) { throw new Fout('Ongeldige aanvraag'); }
}
export function ip(req) { return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'onbekend'; }
async function log(q, ouder, soort, details = {}) {
  await q('insert into public.logboek(ouder_id, soort, details) values ($1,$2,$3)', [ouder, soort, JSON.stringify(details)]);
}
// eenvoudige snelheidsbeperking in de database: hooguit `max` pogingen per `minuten` per sleutel
export async function rem(q, sleutel, max, minuten) {
  await remVol(q, sleutel, max, minuten);
  await noteer(q, sleutel);
}
// alleen kijken of de rem vol is, zonder zelf een poging te noteren (bijv. als alleen mislukte pogingen tellen)
export async function remVol(q, sleutel, max, minuten) {
  const r = await q("select count(*)::int as n from prive.pogingen where sleutel = $1 and tijd > now() - make_interval(mins => $2)", [sleutel, minuten]);
  if (r[0].n >= max) throw new Fout('Te veel pogingen. Probeer het over een kwartier opnieuw.', 429);
}
// rem die ook bij gelijktijdige verzoeken klopt: eerst de poging vastleggen (eigen statement, meteen vastgelegd), dan pas
// tellen. Wie als k-de zijn poging vastlegt, telt daarna minstens k pogingen, dus er komen er nooit meer dan `max` door.
// Elke poging telt, ook een geweigerde. Niet binnen een transactie gebruiken.
export async function remAtomisch(q, sleutel, max, minuten) {
  await noteer(q, sleutel);
  const r = await q("select count(*)::int as n from prive.pogingen where sleutel = $1 and tijd > now() - make_interval(mins => $2)", [sleutel, minuten]);
  if (r[0].n > max) throw new Fout('Te veel pogingen. Probeer het over een kwartier opnieuw.', 429);
}
export async function noteer(q, sleutel) { await q('insert into prive.pogingen(sleutel) values ($1)', [sleutel]); }
export async function veilig(req, deps, fn) {
  const cfg = deps.cfg;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsKoppen(req, cfg) });
  if (req.method !== 'POST') return json(req, cfg, { ok: false, fout: 'Alleen POST' }, 405);
  const o = req.headers.get('origin');
  if (o && !(cfg.origins || []).includes(o)) return json(req, cfg, { ok: false, fout: 'Niet toegestaan vanaf deze website' }, 403);
  try { return json(req, cfg, Object.assign({ ok: true }, await fn())); }
  catch (e) {
    if (e instanceof Fout) return json(req, cfg, { ok: false, fout: e.message }, e.status);
    console.error(e);
    return json(req, cfg, { ok: false, fout: 'Er ging iets mis op de server. Probeer het later opnieuw.' }, 500);
  }
}

// ---------------------------------------------------------------------------
// Gedeelde stukjes
// ---------------------------------------------------------------------------
async function abonnementVan(q, ouder) {
  return (await q('select * from public.abonnementen where ouder_id = $1', [ouder]))[0] || null;
}
async function proefAlGehad(q, deps, ouder, email) {
  const o = (await q('select proef_gebruikt from public.ouders where id = $1', [ouder]))[0];
  if (o && o.proef_gebruikt) return true;
  if (!email || isAccountAdres(email)) return false;   // accountcode: er is geen e-mailadres om te onthouden
  const h = await hmac(deps.cfg.emailSleutel, email);
  return (await q('select 1 from prive.proef_gebruikt where email_hash = $1', [h])).length > 0;
}

// ---------- automatisch terugbetalen ----------
export const BEDENKTIJD_DAGEN = 14;
// de dag van aanmelden: de eerste betaling (proef of eerste periode) die de ouder ooit startte
async function aanmeldDatum(q, ouder) {
  const r = (await q("select min(aangemaakt) as d from public.betalingen where ouder_id = $1 and soort in ('proef','eerste')", [ouder]))[0];
  return r && r.d ? new Date(r.d) : null;
}
async function herroepenTot(q, deps, ouder) {
  const d = await aanmeldDatum(q, ouder);
  if (!d) return null;
  const tot = plusDagen(d, BEDENKTIJD_DAGEN);
  return +tot > +deps.nu() ? tot : null;
}
const centen = x => Math.round(Number(x) * 100);
const euro = c => (c / 100).toFixed(2);
// betaalt `cent` terug op betaling `rij` (nooit meer dan er nog over is) en legt het vast
async function betaalTerug(deps, q, rij, cent, reden) {
  const over = centen(rij.bedrag) - centen(rij.terugbetaald || 0);
  cent = Math.min(Math.floor(cent), over);
  if (cent < 1) return 0;
  await deps.mollie.terugbetalen(rij.mollie_id, euro(cent), 'Op Niveau: ' + reden, 'terug-' + rij.mollie_id + '-' + (centen(rij.terugbetaald || 0) + cent));
  await q('update public.betalingen set terugbetaald = terugbetaald + $2 where mollie_id = $1', [rij.mollie_id, euro(cent)]);
  await log(q, rij.ouder_id, 'terugbetaald', { betaling: rij.mollie_id, bedrag: euro(cent), reden });
  return cent;
}
// deel van een betaalde periode [van, tot) dat na `vanaf` valt, in centen
function restDeel(rij, van, tot, vanaf) {
  const totaal = +tot - +van; if (totaal <= 0) return 0;
  const rest = Math.max(0, Math.min(totaal, +tot - +vanaf));
  return Math.floor((centen(rij.bedrag) - centen(rij.terugbetaald || 0)) * rest / totaal);
}
const periodeEind = (rij, plan) => plusMaanden(new Date(rij.betaald_op), plan === 'jaar' ? 12 : 1);

// ---------------------------------------------------------------------------
// 1. ouder
// ---------------------------------------------------------------------------
export function ouderHandler(deps) {
  return req => veilig(req, deps, async () => {
    const d = await leesJson(req, 20_000);
    // zonder inloggen: een nieuw account maken, of met de reservecode een nieuwe accountcode
    if (d.actie === 'account_maken') return accountMaken(deps, req);
    if (d.actie === 'herstel') return herstel(deps, req, d);
    // cadeau kopen kan zonder account; de koper houdt een geheim in zijn browser om de code later weer op te halen
    // scholen: aanvraag voor een kennismaking, gaat als mail naar info@op-niveau.nl en wordt nergens bewaard
    if (d.actie === 'kennismaking') return kennismaking(deps, req, d);
    if (d.actie === 'cadeau_kopen') return cadeauKopen(deps, req, d, terugSite(req, deps.cfg));
    if (d.actie === 'cadeau_ophalen') return cadeauOphalen(deps, req, d);
    if (d.actie === 'cadeau_herroepen') return cadeauHerroepen(deps, req, d);
    // Pabo op Niveau: een student koopt een licentie zonder account en controleert de code in de oefensite
    if (d.actie === 'pabo_info') return paboInfo(deps, req, d);
    if (d.actie === 'pabo_kopen') return paboKopen(deps, req, d, terugSite(req, deps.cfg));
    if (d.actie === 'pabo_ophalen') return paboOphalen(deps, req, d);
    if (d.actie === 'pabo_controleren') return paboControleren(deps, req, d);
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const wie = token ? await deps.wie(token) : null;
    if (!wie || !wie.id) throw new Fout('Log opnieuw in.', 401);
    const q = deps.db.q;
    if (!(await q('select 1 from public.ouders where id = $1', [wie.id])).length) await q('insert into public.ouders(id) values ($1) on conflict do nothing', [wie.id]);
    switch (d.actie) {
      case 'status':     return status(deps, wie);
      case 'start':      return start(deps, wie, d, terugSite(req, deps.cfg));
      case 'opzeggen':   return opzeggen(deps, wie);
      case 'herroepen':  return herroepen(deps, wie, d);
      case 'extra':      return extraWijzigen(deps, wie, d);
      case 'apps':       return appsWijzigen(deps, wie, d);
      case 'termijn':    return termijnWijzigen(deps, wie, d);
      case 'koppelcode': return koppelcode(deps, wie, d);
      case 'koppellinks': return koppellinks(deps, wie, d);
      case 'overhoring': return overhoring(deps, wie, d);
      case 'instap_vrij': return instapVrij(deps, wie, d);
      case 'kopen':      return kopen(deps, wie, d, terugSite(req, deps.cfg));
      case 'cadeau_inwisselen': return cadeauInwisselen(deps, req, wie, d);
      case 'maandcode_inwisselen': return maandcodeInwisselen(deps, req, wie, d);
      case 'kind_toevoegen':   return kindToevoegen(deps, wie, d);
      case 'kind_verwijderen': return kindVerwijderen(deps, wie, d);
      case 'export':     return exporteer(deps, wie);
      case 'weekoverzicht': return weekoverzicht(deps, wie);
      case 'resultaten': return resultaten(deps, wie);
      case 'maand_terugblik': return maandTerugblik(deps, wie);
      case 'nieuwe_codes':  return nieuweCodes(deps, wie);
      case 'beheer_codes':  return beheerCodes(deps, wie, d);
      case 'beheer_vrij_account': return beheerVrijAccount(deps, wie, d);
      case 'beheer_testvakken':   return beheerTestvakken(deps, wie, d);
      case 'beheer_democode':     return beheerDemocode(deps, wie, d);
      case 'beheer_democodes':    return beheerDemocodes(deps, wie);
      case 'beheer_democode_intrekken': return beheerDemocodeIntrekken(deps, wie, d);
      case 'beheer_maandcode':    return beheerMaandcode(deps, wie, d);
      case 'beheer_maandcodes':   return beheerMaandcodes(deps, wie);
      case 'beheer_statistiek':   return beheerStatistiek(deps, wie, d);
      case 'beheer_meld_getypt':  return beheerMeldGetypt(deps, wie);
      case 'beheer_pabo_acties':  return beheerPaboActies(deps, wie);
      case 'beheer_pabo_tellingen': return beheerPaboTellingen(deps, wie);
      case 'beheer_pabo_actie':   return beheerPaboActie(deps, wie, d);
      case 'beheer_pabo_groepen': return beheerPaboGroepen(deps, wie);
      case 'beheer_pabo_groep':   return beheerPaboGroep(deps, wie, d);
      case 'verwijderen':return verwijder(deps, wie, d);
      default: throw new Fout('Onbekende actie');
    }
  });
}

async function status(deps, wie) {
  const q = deps.db.q;
  // vangnet: lukte het aanpassen van de gezinsprijs bij Mollie eerder niet, dan gebeurt het nu alsnog
  try { await gezinsprijsBijwerken(deps, wie.id); } catch (e) { console.error(e); }
  const ab = await abonnementVan(q, wie.id);
  // een (ooit) ingewisseld cadeau is geen gratis account: het portaal toont dan het cadeau en na afloop de keuze voor een abonnement
  const metCadeau = !!(ab && !ab.mollie_abonnement && (await q("select 1 from prive.cadeaus where ouder_id = $1 and status in ('ingewisseld', 'teruggeboekt') limit 1", [wie.id])).length);
  return {
    abonnement: ab && { pakket: ab.pakket, extra: schoonExtra(ab.extra, ab.pakket), plan: ab.plan, status: ab.status, proef_eind: ab.proef_eind, betaald_tot: ab.betaald_tot, opgezegd_op: ab.opgezegd_op,
                        wijziging: ab.wijziging && ['proef', 'actief'].includes(ab.status) ? volgendVan(ab) : null,
                        bedrag: ab.bedrag == null ? null : Number(ab.bedrag).toFixed(2) },
    kinderen: await aantalKinderen(q, wie.id),
    toegang: toegang(ab, deps.nu()),
    proefMogelijk: !(await proefAlGehad(q, deps, wie.id, wie.email)),
    // gratis account (door beheer gemaakt, zonder Mollie): er wordt nooit iets afgeschreven, ook niet bij een kind erbij
    gratis: !!(ab && !ab.mollie_abonnement && ab.status === 'actief' && !metCadeau),
    // net aangemeld, maar de bankrekening had al een gratis week: het abonnement startte meteen (het portaal zegt dat)
    proefGeweigerd: !!(ab && ab.status === 'actief' && (await q("select 1 from public.logboek where ouder_id = $1 and soort = 'proef_al_gehad_rekening' and tijd > $2 and not exists (select 1 from public.betalingen b where b.ouder_id = $1 and b.soort = 'termijn' and b.status = 'paid')", [wie.id, plusDagen(deps.nu(), -14).toISOString()])).length),
    prijzen: { proef: PROEF, pakketten: PRIJZEN, extra: EXTRA, staffel: STAFFEL, korting: GEZINSKORTING, aankopen: AANKOPEN },
    aankopen: await aankopenVan(q, wie.id, deps.nu()),
    voorwaarden: VOORWAARDEN_VERSIE,
    // ingewisseld cadeau: een jaar Compleet zonder incasso; daarna stopt het vanzelf
    cadeau: metCadeau ? await cadeauVan(q, wie.id, deps.nu()) : null,
    cadeauGeweest: metCadeau,
    // gratis maand met een maandcode (vrienden, of de ouders van een school): na de maand stopt het vanzelf
    maandcode: !!(ab && !ab.mollie_abonnement && (await q('select 1 from prive.maandcode_gebruik where ouder_id = $1', [wie.id])).length),
    // laatste dagen van de gratis maand: de ouder kan nu al kiezen; het betaalde abonnement sluit aan op het einde van de maand
    maandVerder: await maandVerderVanaf(q, deps, wie.id, ab),
    herroepenTot: ab && ['proef', 'actief', 'achterstand', 'opgezegd'].includes(ab.status) ? await herroepenTot(q, deps, wie.id) : null,
    // ontvangstbewijs van een herroeping: blijft zichtbaar zolang het account bestaat
    herroepen: await (async () => { const r = (await q("select tijd, details from public.logboek where ouder_id = $1 and soort = 'herroepen' order by tijd desc limit 1", [wie.id]))[0]; return r ? { op: new Date(r.tijd).toISOString(), terugbetaald: String((r.details && r.details.terug) || '0.00') } : null; })(),
    // pakket Compleet: Typen gaat pas open na de bedenktijd
    typenVanaf: await (async () => { const t = ab && ab.pakket === 'compleet' ? await toegangOuder(q, deps, wie.id, 'typen') : null; return t && t.vanaf ? new Date(t.vanaf).toISOString() : null; })(),
    // oud account met een e-mailadres: het portaal vraagt de ouder eerst een accountcode te maken
    accountcode: isAccountAdres(wie.email),
  };
}

// ---------- account zonder e-mailadres ----------
// Op de server staat alleen de hash van de reservecode; de accountcode zelf kent alleen Supabase Auth (als wachtwoord, versleuteld).
async function codesZetten(deps, ouder) {
  const code = nieuweAccountcode(deps.rnd), reserve = nieuweAccountcode(deps.rnd);
  await deps.zetInlog(ouder, await accountInlog(code));
  await deps.db.q(`insert into prive.herstelcodes(hash, ouder_id) values ($1,$2)
                   on conflict (ouder_id) do update set hash = excluded.hash, aangemaakt = now()`, [await sha256(normaliseerAccountcode(reserve)), ouder]);
  return { accountcode: code, reservecode: reserve };
}
async function accountMaken(deps, req) {
  const q = deps.db.q;
  await rem(q, 'account:' + ip(req), 5, 60);
  await rem(q, 'account:alle', 300, 60);
  const code = nieuweAccountcode(deps.rnd), reserve = nieuweAccountcode(deps.rnd);
  const id = await deps.maakGebruiker(await accountInlog(code));
  await q('insert into public.ouders(id) values ($1) on conflict do nothing', [id]);
  await q('insert into prive.herstelcodes(hash, ouder_id) values ($1,$2)', [await sha256(normaliseerAccountcode(reserve)), id]);
  await log(q, id, 'account_gemaakt', {});
  return { accountcode: code, reservecode: reserve };
}
// reservecode kwijt én accountcode kwijt: Op Niveau zoekt de ouder op via het Mollie-klantnummer (beheer)
async function herstel(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'herstel:' + ip(req), 10, 60);
  await remVol(q, 'herstel:alle', 200, 60);
  const r = isAccountcode(d.reservecode)
    ? (await q('select ouder_id from prive.herstelcodes where hash = $1', [await sha256(normaliseerAccountcode(d.reservecode))]))[0] : null;
  if (!r) { await noteer(q, 'herstel:' + ip(req)); await noteer(q, 'herstel:alle'); throw new Fout('Deze reservecode klopt niet.', 403); }
  const codes = await codesZetten(deps, r.ouder_id);
  await log(q, r.ouder_id, 'herstel_met_reservecode', {});
  return codes;
}
// ingelogd: nieuwe codes (de oude werken daarna niet meer). Ook de overstap van een oud account met e-mailadres.
async function nieuweCodes(deps, wie) {
  await rem(deps.db.q, 'codes:' + wie.id, 5, 60);
  const oud = !isAccountAdres(wie.email);
  // een beheer- of schoolaccount (inloggen met e-mail) mag nooit worden omgezet: dan kan Sander of de school niet meer inloggen
  if (oud && (await deps.db.q('select 1 from public.beheerders where user_id = $1 union all select 1 from public.school_docenten where user_id = $1 limit 1', [wie.id])).length)
    throw new Fout('Dit is een beheer- of schoolaccount, geen ouderaccount. Log hier uit. Ouders loggen in met hun accountcode.', 409);
  const codes = await codesZetten(deps, wie.id);
  if (oud) {   // een proefperiode blijft gebruikt; het e-mailadres zelf verdwijnt uit Supabase Auth
    const o = (await deps.db.q('select proef_gebruikt from public.ouders where id = $1', [wie.id]))[0];
    if (o && o.proef_gebruikt === false && (await proefAlGehad(deps.db.q, deps, wie.id, wie.email))) await deps.db.q('update public.ouders set proef_gebruikt = true where id = $1', [wie.id]);
  }
  await log(deps.db.q, wie.id, oud ? 'overgestapt_op_accountcode' : 'nieuwe_accountcode', {});
  return codes;
}
// beheer (Sander, met tweestapsverificatie): ouder is beide codes kwijt. Zoeken op het Mollie-klantnummer, dat de ouder
// terugvindt in de bevestiging van Mollie of op het bankafschrift. De nieuwe codes stuurt Sander zelf terug.
async function alleenBeheer(q, wie) {
  if (wie.aal !== 'aal2' || !(await q('select 1 from public.beheerders where user_id = $1', [wie.id])).length) throw new Fout('Alleen voor beheer met tweestapsverificatie.', 403);
}
// beheer: een account zonder betaling met alle apps (master-account van Op Niveau, eigen gezin). Geen Mollie, geen incasso.
async function beheerVrijAccount(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  await rem(q, 'vrij:' + wie.id, 40, 60);   // ook voor een rij vriendenmaanden achter elkaar (Sander 23-12)
  const tot = d.tot ? new Date(String(d.tot) + 'T23:59:59Z') : new Date('2099-12-31T23:59:59Z');
  if (isNaN(+tot) || +tot < +deps.nu()) throw new Fout('Kies een datum in de toekomst.');
  const code = nieuweAccountcode(deps.rnd), reserve = nieuweAccountcode(deps.rnd);
  const id = await deps.maakGebruiker(await accountInlog(code));
  await q('insert into public.ouders(id, proef_gebruikt) values ($1, true) on conflict do nothing', [id]);
  await q('insert into prive.herstelcodes(hash, ouder_id) values ($1,$2)', [await sha256(normaliseerAccountcode(reserve)), id]);
  // pakket Compleet: daarin zitten alle vakken, ook vakken die later bijkomen (vroeger: combi + de extra's van dat moment)
  await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, extra) values ($1, 'compleet', 'jaar', 'actief', $2, '{}')", [id, tot]);
  await log(q, id, 'beheer_vrij_account', { door: wie.id, tot: +tot });
  return { accountcode: code, reservecode: reserve, tot: +tot };
}
// beheer: vakken die nog niet gelanceerd zijn alvast openzetten voor een paar kinderen van één account (Sander 28-12: eerst zelf spelen,
// dan pas live). Per kind, zodat bijvoorbeeld de keurder van de app-winkel in hetzelfde account niets ziet. Zoeken met de accountcode:
// die kent alleen de ouder zelf. Zonder 'kinderen' geeft dit alleen de stand; met 'kinderen' (lijst van id's) zijn precies die kinderen aan.
async function beheerTestvakken(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  await rem(q, 'testvakken:' + wie.id, 30, 60);
  if (!isAccountcode(d.accountcode)) throw new Fout('Vul de accountcode van het ouderaccount in.');
  const o = (await q('select o.id from public.ouders o join auth.users u on u.id = o.id where u.email = $1', [(await accountInlog(d.accountcode)).email]))[0];
  if (!o) throw new Fout('Geen ouderaccount met deze accountcode.', 404);
  if (Array.isArray(d.kinderen)) {
    const aan = d.kinderen.map(String);
    await deps.db.tx(async q => {
      const eigen = (await q('select id from public.kinderen where ouder_id = $1', [o.id])).map(k => k.id);
      if (aan.some(k => !eigen.includes(k))) throw new Fout('Dit kind hoort niet bij dit account.', 404);
      for (const k of eigen) {
        await q('delete from prive.testvakken where kind_id = $1', [k]);
        if (aan.includes(k)) for (const app of Object.keys(TESTVAKKEN)) await q('insert into prive.testvakken(kind_id, app) values ($1,$2)', [k, app]);
      }
      await log(q, o.id, 'beheer_testvakken', { door: wie.id, n: aan.length });
    });
  }
  const kinderen = await q(`select k.id, k.bijnaam, k.groep, exists (select 1 from prive.testvakken t where t.kind_id = k.id) as aan
                            from public.kinderen k where k.ouder_id = $1 order by k.aangemaakt`, [o.id]);
  return { kinderen, vakken: Object.keys(TESTVAKKEN).map(a => APPNAAM_APPARAAT[a]) };
}
// beheer: democode voor een school (promotiepakket, Sander 10-12). Werkt 30 dagen als koppelcode in elke app, op elk apparaat.
// Achter de code: een gratis account zonder betaling; elk gekoppeld apparaat krijgt daarin een eigen proefleerling "Demo".
// Alleen de hash van de code wordt bewaard: de code is maar één keer te zien, net als bij de schoolcodes.
async function demoOpruimen(deps) {
  const q = deps.db.q;
  const oud = await q('select distinct ouder_id from prive.democodes where verloopt < $1', [deps.nu().toISOString()]);
  for (const r of oud) { await q('delete from public.ouders where id = $1', [r.ouder_id]); await deps.verwijderGebruiker(r.ouder_id).catch(() => {}); }
  return oud.length;
}
async function beheerDemocode(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  await rem(q, 'democode:' + wie.id, 30, 60);
  // soort 'keurder': dezelfde code, maar een jaar geldig, voor de keurder van Apple en Google (thread 12, 1-1-2027)
  const keurder = d.soort === 'keurder';
  const omschrijving = String(d.omschrijving || '').trim().slice(0, 40) || (keurder ? 'Keurder app-winkel' : '');
  if (/[<>"&]/.test(omschrijving)) throw new Fout('Gebruik in de omschrijving geen < > " of &.');
  await demoOpruimen(deps);
  const tot = plusDagen(deps.nu(), keurder ? KEURDER_DAGEN : DEMO_DAGEN);
  const id = await deps.maakGebruiker(await accountInlog(nieuweAccountcode(deps.rnd)));   // niemand logt hiermee in: de accountcode wordt niet bewaard of getoond
  await q('insert into public.ouders(id, proef_gebruikt) values ($1, true) on conflict do nothing', [id]);
  // status opgezegd: de toegang stopt precies op de einddatum, zonder de gewone coulance van 7 dagen
  await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, extra) values ($1, 'compleet', 'jaar', 'opgezegd', $2, '{}')", [id, tot]);
  let code, hash;
  for (let i = 0; i < 5; i++) {
    code = nieuweKoppelcode(deps.rnd); hash = await sha256(normaliseerKoppelcode(code));
    const bezet = (await q('select 1 from prive.koppelcodes where hash = $1 union all select 1 from prive.democodes where code_hash = $1', [hash])).length;
    if (!bezet) break;
  }
  await q('insert into prive.democodes(code_hash, ouder_id, omschrijving, verloopt) values ($1,$2,$3,$4)', [hash, id, omschrijving, tot.toISOString()]);
  await log(q, id, 'beheer_democode', { door: wie.id, tot: +tot, keurder });
  return { democode: code, tot: +tot, omschrijving, keurder };
}
// beheer: een democode meteen intrekken. Het demo-account met alles erin wordt gewist, de code werkt dan nergens meer.
async function beheerDemocodeIntrekken(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const id = String(d.id || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Fout('Onbekende democode.');
  const r = await q('update prive.democodes set verloopt = $2 where ouder_id = $1 returning ouder_id', [id, new Date(+deps.nu() - 1000).toISOString()]);
  if (!r.length) throw new Fout('Onbekende democode.', 404);
  await log(q, null, 'beheer_democode_ingetrokken', { door: wie.id });
  await demoOpruimen(deps);
  return beheerDemocodes(deps, wie);
}
async function beheerDemocodes(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const gewist = await demoOpruimen(deps);
  // per code ook wanneer er voor het laatst mee geoefend is en in welke vakken: alleen tijden en appnamen, geen leerlinggegevens
  const rijen = await q(`select d.ouder_id, d.omschrijving, d.verloopt, d.gebruikt, d.aangemaakt,
        (select max(coalesce(a.laatst_gezien, a.aangemaakt)) from public.apparaten a join public.kinderen k on k.id = a.kind_id where k.ouder_id = d.ouder_id) as laatst,
        (select coalesce(array_agg(distinct a.omschrijving), '{}') from public.apparaten a join public.kinderen k on k.id = a.kind_id where k.ouder_id = d.ouder_id) as vakken
      from prive.democodes d order by d.aangemaakt desc limit 200`);
  const nu = deps.nu();
  return { gewist, codes: rijen.map(r => ({ id: r.ouder_id, keurder: new Date(r.verloopt) - new Date(r.aangemaakt) > 60 * 864e5, omschrijving: r.omschrijving, tot: +new Date(r.verloopt), gebruikt: r.gebruikt, aangemaakt: +new Date(r.aangemaakt),
    laatst: r.laatst ? +new Date(r.laatst) : null, vakken: (r.vakken || []).map(v => String(v).replace(/ op Niveau$/, '')).sort(),
    stap: demoStap(new Date(r.aangemaakt), r.gebruikt, nu) })) };
}
// opvolgen van een democode (startmail-doc): dag 7 een herinnering of een vraag na het rondkijken, dag 21 een afspraak voorstellen
function demoStap(aangemaakt, gebruikt, nu) {
  const dag = Math.max(0, Math.floor((nu - aangemaakt) / 86400000));
  if (dag < 7) return { dag, tekst: `Opvolgen op dag 7 (over ${7 - dag} ${7 - dag === 1 ? 'dag' : 'dagen'})` };
  if (dag < 21) return { dag, tekst: gebruikt ? 'Dag 7: vragen na het rondkijken' : 'Dag 7: herinnering, code nog niet gebruikt' };
  return { dag, tekst: 'Dag 21: afspraak voorstellen' };
}
// beheer: per actiecode hoeveel toegangen er betaald zijn en wat de vereniging per kwartaal krijgt (Sander 21-12)
const kwartaal = t => { const d = new Date(t); return d.getUTCFullYear() + '-K' + (Math.floor(d.getUTCMonth() / 3) + 1); };
async function beheerPaboActies(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const acties = await q('select * from prive.pabo_acties order by aangemaakt, code');
  const verkopen = await q("select actie, betaald_op from prive.pabo_licenties where actie is not null and status = 'betaald'");
  return { acties: acties.map(a => {
    const eigen = verkopen.filter(v => v.actie === a.code);
    const perKwartaal = {};
    for (const v of eigen) perKwartaal[kwartaal(v.betaald_op)] = (perKwartaal[kwartaal(v.betaald_op)] || 0) + 1;
    const kas = Number(a.kas);
    return { code: a.code, vereniging: a.vereniging, bedrag: Number(a.bedrag).toFixed(2), kas: kas.toFixed(2), tot: +new Date(a.tot), actief: a.actief,
      verkocht: eigen.length, kasTotaal: (eigen.length * kas).toFixed(2),
      kwartalen: Object.keys(perKwartaal).sort().map(k => ({ kwartaal: k, verkocht: perKwartaal[k], kas: (perKwartaal[k] * kas).toFixed(2) })) };
  }) };
}
// beheer: een actiecode toevoegen of aan/uit zetten
async function beheerPaboActie(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const code = normaliseerActie(d.code);
  if (code.length < 3) throw new Fout('Een actiecode heeft 3 tot 16 letters of cijfers.');
  const bestaand = (await q('select * from prive.pabo_acties where code = $1', [code]))[0];
  if (bestaand && d.vereniging == null) {
    await q('update prive.pabo_acties set actief = $2 where code = $1', [code, d.actief !== false]);
    await log(q, null, 'beheer_pabo_actie', { door: wie.id, code, actief: d.actief !== false });
    return beheerPaboActies(deps, wie);
  }
  if (bestaand) throw new Fout('Deze actiecode bestaat al.');
  const vereniging = String(d.vereniging || '').trim().slice(0, 60);
  if (vereniging.length < 2 || /[<>"&]/.test(vereniging)) throw new Fout('Vul de naam van de vereniging in (zonder < > " of &).');
  const bedrag = Number(d.bedrag), kas = Number(d.kas || 0);
  if (!(bedrag > 0 && bedrag <= Number(PABO.bedrag))) throw new Fout('De ledenprijs moet tussen 0 en de gewone prijs liggen.');
  if (!(kas >= 0 && kas < bedrag)) throw new Fout('De kasbijdrage moet lager zijn dan de ledenprijs.');
  const tot = new Date(d.tot || '');
  if (isNaN(+tot) || +tot <= +deps.nu()) throw new Fout('Kies een einddatum in de toekomst.');
  await q('insert into prive.pabo_acties(code, vereniging, bedrag, kas, tot) values ($1,$2,$3,$4,$5)', [code, vereniging, bedrag.toFixed(2), kas.toFixed(2), tot.toISOString()]);
  await log(q, null, 'beheer_pabo_actie', { door: wie.id, code, nieuw: true });
  return beheerPaboActies(deps, wie);
}
async function beheerCodes(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const klant = String(d.mollie_klant || '').trim();
  if (!/^cst_[A-Za-z0-9]{4,40}$/.test(klant)) throw new Fout('Vul een Mollie-klantnummer in (cst_…).');
  const o = (await q('select id from public.ouders where mollie_klant = $1', [klant]))[0];
  if (!o) throw new Fout('Geen ouder met dit Mollie-klantnummer.', 404);
  const codes = await codesZetten(deps, o.id);
  await log(q, o.id, 'beheer_nieuwe_accountcode', { door: wie.id });
  return codes;
}
// weekoverzicht in het portaal (vervangt de wekelijkse e-mail): per kind en app de cijfers van de afgelopen 7 dagen
async function weekoverzicht(deps, wie) {
  const q = deps.db.q, sinds = new Date(+deps.nu() - 8 * 864e5);   // ruim genoeg voor 7 kalenderdagen; weekCijfers knipt per dag
  const kinderen = [];
  for (const k of await q('select id, bijnaam, groep from public.kinderen where ouder_id = $1 order by aangemaakt', [wie.id])) {
    const staten = Object.fromEntries((await q('select app, staat from public.voortgang where kind_id = $1', [k.id])).map(r => [r.app, r.staat]));
    const ev = await q('select app, data, tijd from public.leer_events where kind_id = $1 and tijd > $2 order by tijd', [k.id, sinds]);
    const apps = [...new Set(Object.keys(staten).concat(ev.map(e => e.app)))].sort();
    kinderen.push({ id: k.id, bijnaam: k.bijnaam, apps: apps.map(app => ({ app, instapWacht: instapWacht(staten[app], +deps.nu()), instapVrij: instapToegestaan(staten[app]),
      cijfers: weekCijfers(ev.filter(e => e.app === app).map(e => Object.assign({ _tijd: e.tijd }, typeof e.data === 'string' ? JSON.parse(e.data) : e.data)), staten[app], deps.nu(), app) })) });
  }
  return { kinderen, van: +sinds, tot: +deps.nu() };
}

// Resultaten en ouderplan in het portaal (Sander 1-1-2027): per kind en vak het niveau (nu en bij de instaptoets), de stand per
// domein uit het dossier van de app, Slimme Start, en een foutenanalyse over 30 dagen. Alleen gegevens die er al zijn.
const RS_VELDEN = ['t', 'goed', 'sec', 'skip', 'type', 'domein', 'misc', 'fouttype', 'zeker', 'rekenmachine', 'soort', 'geslaagd', 'naar', 'niveau', 'van'];
async function resultaten(deps, wie) {
  const q = deps.db.q, nu = deps.nu(), sinds = new Date(+nu - 31 * 864e5), week = new Date(+nu - 7 * 864e5);
  const kinderen = [];
  for (const k of await q('select id, bijnaam, groep from public.kinderen where ouder_id = $1 order by aangemaakt', [wie.id])) {
    try { kinderen.push(await resultatenKind(q, nu, week, sinds, k)); }
    catch (e) { console.error('resultaten kind', e && e.message); kinderen.push({ id: k.id, bijnaam: k.bijnaam, groep: k.groep, fout: true, slim: { totaal: 0, week: 0 }, apps: [] }); }
  }
  return { kinderen, tot: +nu };
}
async function resultatenKind(q, nu, week, sinds, k) {
  {
    const rijen = await q('select app, staat, vak from public.voortgang where kind_id = $1', [k.id]);
    // alleen de velden die het overzicht gebruikt (geen vraagteksten of antwoorden): scheelt veel bij een gezin dat veel oefent
    const ev = (await q(`select app, tijd, jsonb_build_object(${RS_VELDEN.map(v => `'${v}', data->'${v}'`).join(', ')}) as data from public.leer_events
      where kind_id = $1 and tijd > $2 and data->>'t' in ('item', 'oefen', 'antw', 'fout', 'toets', 'niveau') order by tijd`, [k.id, sinds]))
      .map(e => Object.assign({ app: e.app, _tijd: e.tijd }, typeof e.data === 'string' ? JSON.parse(e.data) : e.data));
    // eerste instaptoets per vak (ook ouder dan 30 dagen): daar begon het kind
    const instap = Object.fromEntries((await q("select distinct on (app) app, data->>'niveau' as niveau from public.leer_events where kind_id = $1 and data->>'t' = 'toets' and data->>'soort' = 'Instaptoets' order by app, tijd", [k.id]))
      .map(r => [r.app, Number(r.niveau) >= 1 && Number(r.niveau) <= 12 ? Number(r.niveau) : null]));
    // Slimme Start: elk slim-event is één blok (herhalen of nieuw) in één vak, op de dag afgerond; een dag met een nieuw-blok telt als één Slimme Start
    const slim = await q("select data->>'vak' as vak, data->>'deel' as deel, tijd from public.leer_events where kind_id = $1 and data->>'t' = 'slim'", [k.id]);
    const slimVak = {}, startDagen = new Set(), startWeek = new Set();
    for (const s of slim) {
      const v = slimVak[s.vak] = slimVak[s.vak] || { totaal: 0, week: 0 }; v.totaal++; if (new Date(s.tijd) > week) v.week++;
      if (s.deel === 'nieuw') { const d = new Date(s.tijd).toISOString().slice(0, 10); startDagen.add(d); if (new Date(s.tijd) > week) startWeek.add(d); }
    }
    // geschiedenis per week (hooguit een jaar): niveau en % op weg uit kind_week (sinds 1-1-2027), opgaven en % goed uit leer_events (telt in de database)
    const wk = {};
    const zetWeek = (app, w, x) => { const l = wk[app] = wk[app] || {}; Object.assign(l[w] = l[w] || { w }, x); };
    for (const r of await q("select app, to_char(week, 'YYYY-MM-DD') w, n, p from public.kind_week where kind_id = $1 and week > current_date - 371 order by week", [k.id])) zetWeek(r.app, r.w, { n: r.n, p: r.p });
    for (const r of await q(`select app, to_char(date_trunc('week', tijd at time zone 'Europe/Amsterdam'), 'YYYY-MM-DD') w, count(*)::int opg,
        count(*) filter (where data->>'goed' = 'true')::int goed from public.leer_events where kind_id = $1 and tijd > now() - interval '371 days'
        and data->>'t' in ('item', 'oefen', 'antw') and coalesce(data->>'skip', 'false') <> 'true' and data->>'goed' in ('true', 'false') group by 1, 2`, [k.id]))
      zetWeek(r.app, r.w, { opg: r.opg, goed: r.goed });
    const staten = Object.fromEntries(rijen.map(r => [r.app, r.staat])), vakken = Object.fromEntries(rijen.map(r => [r.app, r.vak]));
    const apps = [...new Set(Object.keys(staten).concat(ev.map(e => e.app)))].sort();
    return { id: k.id, bijnaam: k.bijnaam, groep: k.groep, slim: { totaal: startDagen.size, week: startWeek.size },
      apps: apps.map(app => {
        const eigen = ev.filter(e => e.app === app), st = staten[app];
        const v = vakken[app] && typeof vakken[app] === 'object' ? vakken[app] : null;
        return { app, week: weekCijfers(eigen, st, nu, app), ...resultaatCijfers(eigen, nu, app), instapWacht: instapWacht(st, +nu), instapVrij: instapToegestaan(st),
          niveau: st && Number(st.niv) >= 1 && Number(st.niv) <= 12 ? Number(st.niv) : null, start: instap[app] ?? null,
          dossier: v ? { p: v.p ?? null, d: Array.isArray(v.d) ? v.d : null, h: v.h ?? null } : null,
          slim: slimVak[app] || { totaal: 0, week: 0 }, weken: Object.values(wk[app] || {}).sort((x, y) => x.w < y.w ? -1 : 1) };
      }) };
  }
}

// Gratis maand met een maandcode (wens 27, 29-12): in de laatste MAAND_VERDER_DAGEN dagen mag de ouder al een abonnement kiezen.
// De gratis maand loopt dan gewoon door; eersteBetaling laat de betaalde periode aansluiten op betaald_tot (er komt geen extra gratis week:
// proef_gebruikt staat al aan). Geeft het einde van de gratis maand terug, of null.
const MAAND_VERDER_DAGEN = 7;
async function maandVerderVanaf(q, deps, ouder, ab) {
  if (!ab || ab.mollie_abonnement || ab.status !== 'actief' || !ab.betaald_tot) return null;
  const tot = +new Date(ab.betaald_tot), nu = +deps.nu();
  // ook in de coulancedagen na de maand (de app staat dan nog open): verder gaan kan, de betaalde periode begint dan meteen
  if (tot + COULANCE_DAGEN * 864e5 <= nu || tot - nu > MAAND_VERDER_DAGEN * 864e5) return null;
  if (!(await q('select 1 from prive.maandcode_gebruik where ouder_id = $1', [ouder])).length) return null;
  return new Date(Math.max(tot, nu)).toISOString();
}
// terugblik op de gratis maand per kind (alleen wat er al is: voortgang en oefen-events; niets nieuws bewaard)
async function maandTerugblik(deps, wie) {
  const q = deps.db.q, g = (await q('select op from prive.maandcode_gebruik where ouder_id = $1', [wie.id]))[0];
  if (!g) throw new Fout('Er is geen gratis maand voor dit account.', 404);
  const nu = deps.nu(), dagen = Math.max(1, Math.min(31, Math.ceil((+nu - +new Date(g.op)) / 864e5) + 1));
  const sinds = new Date(+nu - (dagen + 1) * 864e5), kinderen = [];
  for (const k of await q('select id, bijnaam from public.kinderen where ouder_id = $1 order by aangemaakt', [wie.id])) {
    const staten = Object.fromEntries((await q('select app, staat from public.voortgang where kind_id = $1', [k.id])).map(r => [r.app, r.staat]));
    const ev = await q('select app, data, tijd from public.leer_events where kind_id = $1 and tijd > $2 order by tijd', [k.id, sinds]);
    const apps = [...new Set(Object.keys(staten).concat(ev.map(e => e.app)))].sort();
    const perApp = apps.map(app => ({ app,
      cijfers: periodeCijfers(ev.filter(e => e.app === app).map(e => Object.assign({ _tijd: e.tijd }, typeof e.data === 'string' ? JSON.parse(e.data) : e.data)), staten[app], nu, app, dagen) }));
    // oefendagen: dagen met samen minstens 1 minuut over alle vakken (keuring 16)
    const perDag = {};
    for (const a of perApp) { for (const [d, x] of Object.entries(a.cijfers.secPerDag)) perDag[d] = (perDag[d] || 0) + x; delete a.cijfers.oefendagen; delete a.cijfers.secPerDag; }
    kinderen.push({ id: k.id, bijnaam: k.bijnaam, dagen: Object.values(perDag).filter(x => x >= 60).length, apps: perApp });
  }
  return { dagen, van: new Date(g.op).toISOString(), kinderen };
}

// Na de iDEAL-betaling terug naar de site waar de ouder zich aanmeldde: taalenrekenenopniveau.nl of op-niveau.nl
const PORTAALSITES = ['https://op-niveau.nl', 'https://www.op-niveau.nl'];
function terugSite(req, cfg) {
  const o = req.headers.get('origin') || '';
  return PORTAALSITES.includes(o) && (cfg.origins || []).includes(o) ? o : cfg.site;
}

async function start(deps, wie, d, site = deps.cfg.site) {
  const q = deps.db.q, plan = tarief(d.pakket, d.plan, await aantalKinderen(q, wie.id), d.extra);
  if (!plan) throw new Fout('Kies een pakket en maand of jaar.');
  if (d.akkoord !== VOORWAARDEN_VERSIE) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  if (d.directStarten !== true) throw new Fout('Geef aan dat je direct wilt beginnen.');
  await rem(q, 'start:' + wie.id, 10, 60);
  const ab = await abonnementVan(q, wie.id), t = toegang(ab, deps.nu());
  // bij een achterstand (mislukte of teruggeboekte incasso) mag de ouder zelf opnieuw betalen met iDEAL
  const naMaand = await maandVerderVanaf(q, deps, wie.id, ab);
  if (ab && ['proef', 'actief'].includes(ab.status) && t.ok && !naMaand) throw new Fout('Je hebt al een lopend abonnement.');
  const metProef = !(await proefAlGehad(q, deps, wie.id, wie.email));
  let klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  if (!klant) {
    klant = (await deps.mollie.maakKlant({ ouder: wie.id })).id;
    await q('update public.ouders set mollie_klant = $2 where id = $1', [wie.id, klant]);
  }
  if (ab && ab.status === 'achterstand' && ab.mollie_abonnement) {
    // oude incasso stoppen; na de nieuwe iDEAL-betaling komt er een nieuw abonnement (zie eersteBetaling)
    try { await deps.mollie.stopAbonnement(klant, ab.mollie_abonnement); }
    catch (e) { if (e.status !== 404 && e.status !== 422) throw e; }
    await q('update public.abonnementen set mollie_abonnement = null, bijgewerkt = now() where ouder_id = $1', [wie.id]);
    await log(q, wie.id, 'achterstand_opnieuw_betalen', { oud: ab.mollie_abonnement });
  }
  const bedrag = metProef ? PROEF.bedrag : plan.bedrag, soort = metProef ? 'proef' : 'eerste';
  const betaling = await deps.mollie.maakBetaling({
    amount: { currency: 'EUR', value: bedrag },
    description: metProef ? `${plan.pakketNaam} · ${PROEF.dagen} dagen gratis (rekeningcontrole)` : `${plan.pakketNaam} · abonnement ${plan.naam}`,
    method: 'ideal', sequenceType: 'first', customerId: klant,
    redirectUrl: site + '/account.html?betaling=terug',
    webhookUrl: deps.cfg.webhookUrl,
    locale: 'nl_NL',
    metadata: { ouder: wie.id, pakket: d.pakket, plan: d.plan, extra: plan.extra.join(','), soort },
  });
  await deps.db.tx(async q => {
    await q('insert into public.betalingen(mollie_id, ouder_id, soort, pakket, plan, bedrag, status) values ($1,$2,$3,$4,$5,$6,$7)', [betaling.id, wie.id, soort, d.pakket, d.plan, bedrag, betaling.status]);
    // pakket en termijn gaan pas over als de betaling binnen is (zie eersteBetaling); een opgezegd abonnement houdt tot dan het oude pakket
    await q(`insert into public.abonnementen(ouder_id, pakket, plan, status) values ($1,$3,$2,'wacht_op_betaling')
             on conflict (ouder_id) do update set bijgewerkt = now(),
               pakket = case when public.abonnementen.status in ('opgezegd','achterstand') or $4 then public.abonnementen.pakket else excluded.pakket end,
               plan = case when public.abonnementen.status in ('opgezegd','achterstand') or $4 then public.abonnementen.plan else excluded.plan end,
               status = case when public.abonnementen.status in ('opgezegd','achterstand') or $4 then public.abonnementen.status else 'wacht_op_betaling' end`, [wie.id, d.plan, d.pakket, !!naMaand]);
    await q('update public.ouders set voorwaarden_versie = $2, voorwaarden_akkoord = now() where id = $1', [wie.id, VOORWAARDEN_VERSIE]);
    await log(q, wie.id, 'start', { pakket: d.pakket, extra: plan.extra, plan: d.plan, soort, betaling: betaling.id, naMaand: !!naMaand });
  });
  const url = betaling._links && betaling._links.checkout && betaling._links.checkout.href;
  // Mollie geeft de betaallink zelf (via de API met onze sleutel); bij iDEAL 2.0 kan dat ook een adres buiten mollie.com zijn (de iDEAL-omgeving van de bank)
  if (!url || !/^https:\/\/[a-z0-9.-]+\//i.test(url)) throw new Error('Geen geldige betaallink van Mollie (status ' + betaling.status + ', host ' + (String(url || '').split('/')[2] || 'geen') + ')');
  return { betaalUrl: url };
}

// ---------- kinderen (via de server, zodat de gezinsprijs bij Mollie meteen klopt) ----------
const GROEPEN = ['groep 3', 'groep 4', 'groep 5', 'groep 6', 'groep 7', 'groep 8',
  'klas 1 vmbo', 'klas 2 vmbo', 'klas 3 vmbo', 'klas 4 vmbo', 'klas 1 havo', 'klas 2 havo', 'klas 3 havo', 'klas 4 havo', 'klas 5 havo',
  'klas 1 vwo', 'klas 2 vwo', 'klas 3 vwo', 'klas 4 vwo', 'klas 5 vwo', 'klas 6 vwo'];
const MAX_KINDEREN_GRATIS = 10;
async function beheerGratis(q, ouder, ab) {
  if (!ab || ab.mollie_abonnement || ab.status !== 'actief') return false;
  if ((await q("select 1 from prive.cadeaus where ouder_id = $1 and status in ('ingewisseld', 'teruggeboekt') limit 1", [ouder])).length) return false;
  return !(await q('select 1 from prive.maandcode_gebruik where ouder_id = $1', [ouder])).length;
}
async function aantalKinderen(q, ouder) {
  return (await q('select count(*)::int as n from public.kinderen where ouder_id = $1', [ouder]))[0].n;
}
async function kindToevoegen(deps, wie, d) {
  const q = deps.db.q, naam = String(d.bijnaam || d.naam || '').trim(), groep = String(d.groep || '');
  if (!naam || naam.length > 20 || /[<>"&]/.test(naam)) throw new Fout('Vul een bijnaam in van hooguit 20 tekens (zonder tekens als < en >).');
  if (!GROEPEN.includes(groep)) throw new Fout('Kies de groep of klas.');
  await rem(q, 'kind:' + wie.id, 30, 60);
  // een gratis account dat beheer maakte (geen Mollie, geen cadeau, geen maandcode) mag tot 10 kinderen, zoals Sanders eigen account met de keurder (Sander 25-12)
  { const ab = await abonnementVan(q, wie.id), n = await aantalKinderen(q, wie.id);
    const max = (await beheerGratis(q, wie.id, ab)) ? MAX_KINDEREN_GRATIS : MAX_KINDEREN;
    if (n >= max) throw new Fout(`U kunt hooguit ${max} kinderen toevoegen.`); }
  // een cadeau geldt voor één kind
  { const ab = await abonnementVan(q, wie.id);
    if (ab && !ab.mollie_abonnement && toegang(ab, deps.nu()).ok && (await cadeauVan(q, wie.id, deps.nu())) && await aantalKinderen(q, wie.id) >= CADEAU.kinderen)
      throw new Fout('Het cadeau geldt voor één kind. Wilt u meer kinderen laten oefenen? Dat kan met een eigen abonnement zodra het cadeaujaar voorbij is, of mail ons via info@op-niveau.nl.', 409); }
  // dezelfde bijnaam twee keer is bijna altijd per ongeluk (twee keer op de knop gedrukt) en zou de prijs voor een extra kind laten tellen
  if ((await q('select 1 from public.kinderen where ouder_id = $1 and lower(bijnaam) = lower($2)', [wie.id, naam])).length) throw new Fout(`${naam} staat er al. Geef elk kind een eigen bijnaam.`, 409);
  const k = (await q('insert into public.kinderen(ouder_id, bijnaam, groep) values ($1,$2,$3) returning id, bijnaam, groep', [wie.id, naam, groep]))[0];
  await log(q, wie.id, 'kind_toegevoegd', { kind: k.id });
  return { kind: k, prijs: await prijsNaWijziging(deps, wie.id) };
}
async function kindVerwijderen(deps, wie, d) {
  const q = deps.db.q;
  const r = await q('delete from public.kinderen where id = $1 and ouder_id = $2 returning id', [String(d.kind || ''), wie.id]).catch(() => []);
  if (!r.length) throw new Fout('Dit kind bestaat niet (meer).', 404);
  await log(q, wie.id, 'kind_verwijderd', { kind: r[0].id });
  return { prijs: await prijsNaWijziging(deps, wie.id) };
}
// het kind is al opgeslagen; lukt Mollie even niet, dan probeert status() het bij de volgende keer inloggen opnieuw
async function prijsNaWijziging(deps, ouder) {
  try { return await gezinsprijsBijwerken(deps, ouder); } catch (e) { console.error(e); return null; }
}
// Past het bedrag van de lopende Mollie-incasso aan het aantal kinderen aan. Geldt vanaf de volgende afschrijving.
async function gezinsprijsBijwerken(deps, ouder) {
  const q = deps.db.q, ab = await abonnementVan(q, ouder);
  if (!ab || !ab.mollie_abonnement || !['proef', 'actief', 'achterstand'].includes(ab.status)) return null;
  const v = volgendVan(ab), t = tarief(v.pakket, v.plan, await aantalKinderen(q, ouder), v.extra);
  if (ab.bedrag != null && Number(ab.bedrag).toFixed(2) === t.bedrag) return t.bedrag;
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [ouder]))[0].mollie_klant;
  await deps.mollie.wijzigAbonnement(klant, ab.mollie_abonnement, { amount: { currency: 'EUR', value: t.bedrag } });
  await q('update public.abonnementen set bedrag = $2, bijgewerkt = now() where ouder_id = $1', [ouder, t.bedrag]);
  await log(q, ouder, 'gezinsprijs', { was: ab.bedrag, nu: t.bedrag, kinderen: t.kinderen });
  return t.bedrag;
}

async function opzeggen(deps, wie) {
  const q = deps.db.q, ab = await abonnementVan(q, wie.id);
  if (!ab || !['proef', 'actief', 'achterstand', 'wacht_op_betaling'].includes(ab.status)) throw new Fout('Er is geen lopend abonnement om op te zeggen.');
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  if (ab.mollie_abonnement && klant) {
    try { await deps.mollie.stopAbonnement(klant, ab.mollie_abonnement); }
    catch (e) { if (e.status !== 404 && e.status !== 422) throw e; }   // al gestopt bij Mollie
  }
  const nieuw = ab.status === 'wacht_op_betaling' ? 'beeindigd' : 'opgezegd';
  // na een automatische verlenging van het jaarabonnement: opzegtermijn van één maand, de rest van het jaar betalen we vanzelf terug
  let betaaldTot = ab.betaald_tot, terug = 0;
  if (ab.plan === 'jaar' && nieuw === 'opgezegd') {
    const jaren = await q("select * from public.betalingen where ouder_id = $1 and soort in ('eerste','termijn') and plan = 'jaar' and status = 'paid' and betaald_op is not null order by betaald_op", [wie.id]);
    const laatste = jaren.at(-1), nu = deps.nu();
    if (jaren.length >= 2 && laatste) {
      const eind = periodeEind(laatste, 'jaar'), nieuwEind = new Date(Math.min(+plusMaanden(nu, 1), +eind));
      if (+nieuwEind < +eind) {
        terug = await betaalTerug(deps, q, laatste, restDeel(laatste, new Date(laatste.betaald_op), eind, nieuwEind), 'rest van het jaar na opzeggen');
        betaaldTot = nieuwEind.toISOString();
      }
    }
  }
  await q("update public.abonnementen set status = $2, opgezegd_op = now(), betaald_tot = $3, wijziging = null, bijgewerkt = now() where ouder_id = $1", [wie.id, nieuw, betaaldTot]);
  await log(q, wie.id, 'opgezegd', { was: ab.status });
  return { abonnement: { status: nieuw, betaald_tot: betaaldTot }, terugbetaald: terug ? euro(terug) : null };
}

// Herroepen binnen de bedenktijd (14 dagen vanaf aanmelden): alles stopt direct en wat er voor de tijd na vandaag
// betaald is, gaat vanzelf terug, ook de €0,01 van de rekeningcontrole.
async function herroepen(deps, wie, d) {
  if (d.bevestig !== true) throw new Fout('Bevestig dat u wilt herroepen.');
  const q = deps.db.q, ab = await abonnementVan(q, wie.id), nu = deps.nu();
  if (!ab || !['proef', 'actief', 'achterstand', 'opgezegd', 'wacht_op_betaling'].includes(ab.status)) throw new Fout('Er is geen abonnement om te herroepen.');
  if (!(await herroepenTot(q, deps, wie.id))) throw new Fout('De bedenktijd van 14 dagen is voorbij. Opzeggen kan wel.', 409);
  await rem(q, 'herroep:' + wie.id, 5, 60);
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  if (klant && ab.mollie_abonnement) { try { await deps.mollie.stopAbonnement(klant, ab.mollie_abonnement); } catch (e) { if (e.status !== 404 && e.status !== 422) throw e; } }
  // gekozen in de laatste week van een gratis maand (maandcode): de betaalde periode begint pas na die maand (keuring 19, 29-12).
  // Herroepen vóór dat einde: alles terug en de gratis maand loopt gewoon door tot het einde; daarna naar rato vanaf het begin van de betaalde periode.
  const mc = (await q("select details->>'tot' as tot from public.logboek where ouder_id = $1 and soort = 'maandcode_ingewisseld' order by tijd desc limit 1", [wie.id]))[0];
  const maandTot = mc && mc.tot && !isNaN(Date.parse(mc.tot)) ? new Date(mc.tot) : null;
  if (maandTot && +maandTot > +nu) {
    await q(`update public.abonnementen set status = 'actief', pakket = 'compleet', plan = 'maand', extra = '{}', bedrag = null, mollie_abonnement = null, wijziging = null,
             opgezegd_op = null, proef_eind = null, betaald_tot = $2, bijgewerkt = now() where ouder_id = $1`, [wie.id, maandTot.toISOString()]);
  } else
  // eerst de toegang dicht, dan terugbetalen: mislukt het terugbetalen, dan probeert de ouder het opnieuw zonder dat er iets openstaat
  await q("update public.abonnementen set status = 'beeindigd', wijziging = null, opgezegd_op = coalesce(opgezegd_op, now()), betaald_tot = least(coalesce(betaald_tot, now()), now()), bijgewerkt = now() where ouder_id = $1", [wie.id]);
  let terug = 0;
  const betaald = await q("select * from public.betalingen where ouder_id = $1 and soort in ('eerste','termijn') and status = 'paid' and betaald_op is not null order by betaald_op", [wie.id]);
  for (const rij of await q("select * from public.betalingen where ouder_id = $1 and soort = 'proef' and status = 'paid'", [wie.id])) terug += await betaalTerug(deps, q, rij, centen(rij.bedrag), 'herroeping binnen de bedenktijd');
  for (const rij of betaald) {
    // de eerste betaling na een gratis maand geldt pas vanaf het einde van die maand
    const van = rij.soort === 'eerste' && maandTot && +maandTot > +new Date(rij.betaald_op) ? maandTot : new Date(rij.betaald_op);
    terug += await betaalTerug(deps, q, rij, restDeel(rij, van, plusMaanden(van, rij.plan === 'jaar' ? 12 : 1), nu), 'herroeping binnen de bedenktijd');
  }
  // bijbetalingen (app erbij midden in het jaar) gelden tot het einde van dat jaar
  if (ab.betaald_tot) for (const rij of await q("select * from public.betalingen where ouder_id = $1 and soort = 'bijbetaling' and status = 'paid' and betaald_op is not null", [wie.id]))
    terug += await betaalTerug(deps, q, rij, restDeel(rij, new Date(rij.betaald_op), new Date(ab.betaald_tot), nu), 'herroeping binnen de bedenktijd');
  const gratisDoor = !!(maandTot && +maandTot > +nu);
  await log(q, wie.id, 'herroepen', { was: ab.status, terug: euro(terug), gratisMaandDoor: gratisDoor });
  return { abonnement: { status: gratisDoor ? 'actief' : 'beeindigd' }, gratisMaandTot: gratisDoor ? maandTot.toISOString() : null, terugbetaald: euro(terug) };
}

// ---------- abonnement wijzigen: apps erbij of eraf, per maand of per jaar ----------
// Regels (zie ook de voorwaarden):
// * Tijdens de gratis proefweek gaat alles direct in; er is nog niets betaald.
// * Een app erbij: direct te gebruiken. Per maand betaalt u het nieuwe bedrag vanaf de volgende afschrijving;
//   per jaar wordt de rest van het lopende jaar meteen via de incasso bijbetaald (naar rato).
// * Een app eraf: blijft tot de volgende afschrijving te gebruiken; daarna is het bedrag lager. Geen terugbetaling.
// * Van maand naar jaar of van jaar naar maand: gaat in bij de volgende afschrijving.
// Rond de afschrijving zelf (de incasso is dan al onderweg) kan er even niets minder of anders: alleen een app erbij
// (of naar Compleet) kan dan wel (Sander 15-12). Die gaat meteen open; het nieuwe bedrag geldt vanaf de afschrijving daarna,
// per jaar wordt het verschil voor de nieuwe periode meteen bijbetaald.
const WIJZIG_MARGE_MS = 2 * 864e5;
const huidigVan = ab => ({ pakket: ab.pakket || 'combi', extra: schoonExtra(ab.extra, ab.pakket || 'combi'), plan: ab.plan });
// hoe de volgende periode eruitziet (de wijziging die bij de volgende afschrijving ingaat, anders zoals nu)
function volgendVan(ab) {
  const w = ab && ab.wijziging;
  if (w && Object.prototype.hasOwnProperty.call(PAKKETTEN, w.pakket) && Object.prototype.hasOwnProperty.call(PLANNEN, w.plan)) return { pakket: w.pakket, extra: schoonExtra(w.extra, w.pakket), plan: w.plan };
  return huidigVan(ab);
}
const zelfdeKeuze = (a, b) => a.pakket === b.pakket && a.plan === b.plan && a.extra.join(',') === b.extra.join(',');
const appsVanKeuze = k => PAKKETTEN[k.pakket].apps.concat(schoonExtra(k.extra, k.pakket).map(x => EXTRA[x].app));
const dagNL = d => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
const afschrijvingOnderweg = (ab, deps) => !ab.betaald_tot || +new Date(ab.betaald_tot) - +deps.nu() < WIJZIG_MARGE_MS;
async function wijzigbaar(q, deps, ouder, erbijMag = false) {
  const ab = await abonnementVan(q, ouder);
  if (ab && ab.status === 'achterstand') throw new Fout('De laatste betaling is niet gelukt. Betaal eerst opnieuw met iDEAL; daarna kunt u uw abonnement wijzigen.', 409);
  if (!ab || !ab.mollie_abonnement || !['proef', 'actief'].includes(ab.status)) throw new Fout('Dit kan alleen bij een lopend abonnement. Start eerst een abonnement.', 409);
  if (afschrijvingOnderweg(ab, deps) && !erbijMag) throw new Fout(onderwegTekst(ab, deps, false), 409);
  return ab;
}
function onderwegTekst(ab, deps, erbij) {
  const af = new Date(Math.max(+new Date(ab.betaald_tot || deps.nu()), +deps.nu()));
  return erbij
    ? `Er is niets gewijzigd. De afschrijving van ${dagNL(af)} is al onderweg. Een vak erbij of Compleet kan nu wel; een vak eraf pas als de afschrijving binnen is (meestal binnen een week, rond ${dagNL(plusDagen(af, 7))}).`
    : `Er is niets gewijzigd. De afschrijving van ${dagNL(af)} is al onderweg. Zodra die binnen is (meestal binnen een week, rond ${dagNL(plusDagen(af, 7))}), kunt u weer wijzigen. Een vak erbij of Compleet kan wel meteen. Opzeggen of herroepen kan altijd.`;
}
const wijzigAntwoord = async (q, ouder, prijs) => {
  const ab = await abonnementVan(q, ouder);
  return { abonnement: { pakket: ab.pakket, extra: schoonExtra(ab.extra, ab.pakket), plan: ab.plan, wijziging: ab.wijziging ? volgendVan(ab) : null, betaald_tot: ab.betaald_tot }, prijs };
};

// Welke apps wil de ouder (vanaf nu of vanaf de volgende afschrijving)? `d.apps`: bijv. ['rekenen', 'taal', 'topo']
async function appsWijzigen(deps, wie, d) {
  const q = deps.db.q;
  if (!pakketUitApps(d.apps)) throw new Fout('Kies minstens één app.');
  await rem(q, 'wijzig:' + wie.id, 20, 60);
  const ab = await wijzigbaar(q, deps, wie.id, true);
  return appsNaar(deps, q, ab, pakketUitApps(d.apps, volgendVan(ab).plan));
}
// Oude knop "Topo erbij / Topo stoppen": één app aan of uit bij wat er volgende periode is
async function extraWijzigen(deps, wie, d) {
  const q = deps.db.q, module = String(d.module || ''), aan = d.aan === true;
  if (!Object.prototype.hasOwnProperty.call(EXTRA, module)) throw new Fout('Onbekende module.');
  await rem(q, 'wijzig:' + wie.id, 20, 60);
  const ab = await wijzigbaar(q, deps, wie.id, true), v = volgendVan(ab), apps = appsVanKeuze(v);
  if (aan && apps.includes(EXTRA[module].app) && PAKKETTEN[v.pakket].apps.includes(EXTRA[module].app)) throw new Fout('Deze module zit al in uw pakket.');
  const nieuw = aan ? apps.concat(EXTRA[module].app) : apps.filter(a => a !== EXTRA[module].app);
  const keuze = pakketUitApps(nieuw, v.plan);
  if (!keuze) throw new Fout('Er moet minstens één app overblijven. Wilt u stoppen, zeg dan het abonnement op.');
  return appsNaar(deps, q, ab, keuze);
}
async function appsNaar(deps, q, ab, keuze) {
  const ouder = ab.ouder_id, huidig = huidigVan(ab), volgend = volgendVan(ab);
  const nieuwVolgend = { pakket: keuze.pakket, extra: schoonExtra(keuze.extra, keuze.pakket), plan: volgend.plan };
  if (zelfdeKeuze(nieuwVolgend, volgend)) return wijzigAntwoord(q, ouder, ab.bedrag == null ? null : Number(ab.bedrag).toFixed(2));
  // afschrijving onderweg: alleen erbij (alles wat er nu is en straks komt, blijft)
  const onderweg = afschrijvingOnderweg(ab, deps);
  if (onderweg) {
    const nieuweApps = appsVanKeuze(nieuwVolgend);
    if (![...appsVanKeuze(huidig), ...appsVanKeuze(volgend)].every(a => nieuweApps.includes(a))) throw new Fout(onderwegTekst(ab, deps, true), 409);
  }
  // wat er nu te gebruiken is: in de proefweek precies de keuze; daarna wat er al was plus wat erbij komt (wat eraf gaat, blijft tot de volgende afschrijving)
  const nu = ab.status === 'proef' ? Object.assign({}, nieuwVolgend, { plan: huidig.plan })
    : Object.assign(pakketUitApps([...new Set(appsVanKeuze(huidig).concat(appsVanKeuze(nieuwVolgend)))], huidig.plan), { plan: huidig.plan });
  nu.extra = schoonExtra(nu.extra, nu.pakket);
  // per jaar al betaald: de rest van het jaar voor de app(s) erbij meteen bijbetalen via de incasso
  let bij = null;
  if ((ab.status === 'actief' || onderweg) && huidig.plan === 'jaar' && appsVanKeuze(nu).length > appsVanKeuze(huidig).length) {
    // onderweg: de incasso betaalt het komende jaar nog tegen het oude bedrag, dus dat hele jaar bijbetalen
    const n = await aantalKinderen(q, ouder), eind = onderweg ? plusMaanden(new Date(ab.betaald_tot || deps.nu()), 12) : new Date(ab.betaald_tot), begin = plusMaanden(eind, -12);
    const deel = Math.max(0, Math.min(1, (+eind - +deps.nu()) / (+eind - +begin)));
    const cent = Math.round((centen(tarief(nu.pakket, 'jaar', n, nu.extra).bedrag) - centen(tarief(huidig.pakket, 'jaar', n, huidig.extra).bedrag)) * deel);
    if (cent >= 50) bij = await bijbetalen(deps, q, ab, cent, nu, { pakket: huidig.pakket, extra: huidig.extra, wijziging: ab.wijziging || null });
  }
  const wijziging = zelfdeKeuze(nieuwVolgend, nu) ? null : nieuwVolgend;
  await q("update public.abonnementen set pakket = $2, extra = string_to_array($3, ',')::text[], wijziging = $4::jsonb, bijgewerkt = now() where ouder_id = $1",
    [ouder, nu.pakket, nu.extra.join(','), wijziging ? JSON.stringify(wijziging) : null]);
  await log(q, ouder, 'apps_gewijzigd', { was: appsVanKeuze(huidig), nu: appsVanKeuze(nu), volgende: appsVanKeuze(nieuwVolgend), bijbetaling: bij ? bij.bedrag : null });
  const uit = await wijzigAntwoord(q, ouder, await prijsNaWijziging(deps, ouder));
  if (bij) uit.bijbetaling = bij.bedrag;
  return uit;
}
// eenmalige incasso met het bestaande mandaat; mislukt die, dan gaan de apps terug naar hoe ze waren (zie bijbetalingVerwerken)
async function bijbetalen(deps, q, ab, cent, nu, oud) {
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [ab.ouder_id]))[0].mollie_klant;
  const t = tarief(nu.pakket, 'jaar', 1, nu.extra);
  const b = await deps.mollie.maakBetaling({
    amount: { currency: 'EUR', value: euro(cent) },
    description: `${t.pakketNaam} · bijbetaling rest van het jaar`,
    sequenceType: 'recurring', customerId: klant, mandateId: ab.mandaat || undefined,
    webhookUrl: deps.cfg.webhookUrl,
    metadata: { ouder: ab.ouder_id, soort: 'bijbetaling', oud: JSON.stringify(oud) },
  });
  await q("insert into public.betalingen(mollie_id, ouder_id, soort, pakket, plan, bedrag, status) values ($1,$2,'bijbetaling',$3,'jaar',$4,$5)", [b.id, ab.ouder_id, nu.pakket, euro(cent), b.status || 'open']);
  return { id: b.id, bedrag: euro(cent) };
}
async function bijbetalingVerwerken(deps, p) {
  const m = p.metadata || {};
  const terugzetten = await deps.db.tx(async q => {
    const rij = (await q('select * from public.betalingen where mollie_id = $1 for update', [p.id]))[0];
    if (!rij || rij.soort !== 'bijbetaling' || rij.ouder_id !== m.ouder) return null;
    const ouder = (await q('select mollie_klant from public.ouders where id = $1', [rij.ouder_id]))[0];
    if (!ouder || ouder.mollie_klant !== p.customerId) return null;
    if (!p.amount || p.amount.currency !== 'EUR' || p.amount.value !== Number(rij.bedrag).toFixed(2)) { await log(q, rij.ouder_id, 'bedrag_klopt_niet', { betaling: p.id }); return null; }
    const teruggeboekt = p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0;
    if (rij.status === 'teruggeboekt') return null;
    await q('update public.betalingen set status = $2, betaald_op = $3, verwerkt = true where mollie_id = $1', [p.id, teruggeboekt ? 'teruggeboekt' : p.status, p.paidAt || null]);
    if (p.status === 'paid' && !teruggeboekt) { if (!rij.verwerkt) await log(q, rij.ouder_id, 'bijbetaald', { betaling: p.id, bedrag: rij.bedrag }); return null; }
    if (!teruggeboekt && !['failed', 'canceled', 'expired'].includes(p.status)) return null;   // nog onderweg
    if (rij.verwerkt && !teruggeboekt) return null;
    // niet betaald: de app(s) die erbij kwamen gaan weer uit
    let oud = null; try { oud = JSON.parse(m.oud || 'null'); } catch (e) { /* leeg */ }
    const ab = await abonnementVan(q, rij.ouder_id);
    if (!oud || !ab || !Object.prototype.hasOwnProperty.call(PAKKETTEN, oud.pakket) || !['proef', 'actief', 'achterstand'].includes(ab.status)) { await log(q, rij.ouder_id, 'bijbetaling_mislukt', { betaling: p.id }); return null; }
    await q("update public.abonnementen set pakket = $2, extra = string_to_array($3, ',')::text[], wijziging = $4::jsonb, bijgewerkt = now() where ouder_id = $1",
      [rij.ouder_id, oud.pakket, schoonExtra(oud.extra, oud.pakket).join(','), oud.wijziging ? JSON.stringify(oud.wijziging) : null]);
    await log(q, rij.ouder_id, 'bijbetaling_mislukt', { betaling: p.id, terug_naar: oud.pakket, extra: oud.extra });
    return rij.ouder_id;
  });
  if (terugzetten) await prijsNaWijziging(deps, terugzetten);
}

// Van maand naar jaar of andersom; gaat in bij de volgende afschrijving (in de proefweek: de eerste afschrijving na de proefweek)
async function termijnWijzigen(deps, wie, d) {
  const q = deps.db.q, plan = String(d.plan || '');
  if (!Object.prototype.hasOwnProperty.call(PLANNEN, plan)) throw new Fout('Kies per maand of per jaar.');
  await rem(q, 'wijzig:' + wie.id, 20, 60);
  const ab = await wijzigbaar(q, deps, wie.id), huidig = huidigVan(ab), volgend = volgendVan(ab);
  if (volgend.plan === plan) return wijzigAntwoord(q, wie.id, ab.bedrag == null ? null : Number(ab.bedrag).toFixed(2));
  if (!PRIJZEN[volgend.pakket][plan]) throw new Fout('Het pakket Compleet kan alleen per jaar. Wilt u per maand betalen, haal dan eerst Typen eraf bij "Apps erbij of eraf".', 409);
  const nieuw = Object.assign({}, volgend, { plan });
  const t = tarief(nieuw.pakket, plan, await aantalKinderen(q, wie.id), nieuw.extra);
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  // de volgende afschrijving blijft op dezelfde dag, maar met het nieuwe bedrag en daarna elke maand of elk jaar
  await deps.mollie.wijzigAbonnement(klant, ab.mollie_abonnement, {
    amount: { currency: 'EUR', value: t.bedrag }, interval: t.interval, startDate: datumNL(ab.betaald_tot),
    description: `${t.pakketNaam} ${t.naam}`,
    metadata: { ouder: wie.id, pakket: t.pakket, plan, extra: t.extra.join(',') },
  });
  if (ab.status === 'proef') await q('update public.abonnementen set plan = $2, wijziging = null, bedrag = $3, bijgewerkt = now() where ouder_id = $1', [wie.id, plan, t.bedrag]);
  else await q('update public.abonnementen set wijziging = $2::jsonb, bedrag = $3, bijgewerkt = now() where ouder_id = $1', [wie.id, zelfdeKeuze(nieuw, huidig) ? null : JSON.stringify(nieuw), t.bedrag]);
  await log(q, wie.id, 'termijn_gewijzigd', { van: volgend.plan, naar: plan, vanaf: ab.betaald_tot, bedrag: t.bedrag });
  return wijzigAntwoord(q, wie.id, t.bedrag);
}

// ---------- losse aankoop (typcursus): eenmalig betalen, 2 jaar toegang voor alle kinderen ----------
// actieve aankopen van een ouder: betaald, niet (helemaal) teruggestort en nog binnen de looptijd
async function aankopenVan(q, ouder, nu) {
  const rijen = await q("select pakket, bedrag, terugbetaald, betaald_op from public.betalingen where ouder_id = $1 and soort = 'aankoop' and status = 'paid' and betaald_op is not null order by betaald_op", [ouder]);
  const uit = [];
  for (const r of rijen) {
    const a = AANKOPEN[r.pakket]; if (!a || !Object.prototype.hasOwnProperty.call(AANKOPEN, r.pakket)) continue;
    if (centen(r.terugbetaald || 0) >= centen(r.bedrag)) continue;
    const tot = plusMaanden(new Date(r.betaald_op), a.maanden);
    if (+tot > +nu) uit.push({ product: r.pakket, app: a.app, gekocht: new Date(r.betaald_op).toISOString(), tot: tot.toISOString() });
  }
  return uit;
}
// toegang van een ouder tot een app: via het abonnement, of anders via een geldige aankoop
async function toegangOuder(q, deps, ouder, app) {
  const ab = await abonnementVan(q, ouder), t = toegang(ab, deps.nu(), app);
  if (t.ok && app === 'typen' && ab.pakket === 'compleet') {
    // in Compleet gaat Typen pas open na de bedenktijd (Sander 3-12); een losse aankoop opent hem wel meteen
    const d = await aanmeldDatum(q, ouder), vanaf = d ? plusDagen(d, TYPEN_NA_DAGEN) : null;
    if (vanaf && +vanaf > +deps.nu()) {
      const k = (await aankopenVan(q, ouder, deps.nu())).find(a => a.app === app);
      return k ? { ok: true, status: 'gekocht', tot: +new Date(k.tot) } : { ok: false, status: 'typen_na_bedenktijd', tot: null, vanaf: +vanaf };
    }
  }
  if (t.ok || !app) return t;
  const k = (await aankopenVan(q, ouder, deps.nu())).filter(a => a.app === app).sort((a, b) => +new Date(b.tot) - +new Date(a.tot))[0];
  return k ? { ok: true, status: 'gekocht', tot: +new Date(k.tot) } : t;
}
async function kopen(deps, wie, d, site = deps.cfg.site) {
  const q = deps.db.q, product = String(d.product || '');
  if (!Object.prototype.hasOwnProperty.call(AANKOPEN, product)) throw new Fout('Onbekend product.');
  const a = AANKOPEN[product];
  if (d.akkoord !== VOORWAARDEN_VERSIE) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  if (d.afstand !== true) throw new Fout('Geef aan dat de cursus direct mag starten en dat u daarmee afziet van de bedenktijd.');
  await rem(q, 'kopen:' + wie.id, 10, 60);
  if ((await toegangOuder(q, deps, wie.id, a.app)).ok) throw new Fout(`U heeft al toegang tot ${APPNAAM_APPARAAT[a.app] || a.naam}.`, 409);
  const betaling = await deps.mollie.maakBetaling({
    amount: { currency: 'EUR', value: a.bedrag },
    description: `${a.naam} · ${a.maanden / 12} jaar toegang`,
    method: 'ideal', sequenceType: 'oneoff',
    redirectUrl: site + '/account.html?betaling=terug',
    webhookUrl: deps.cfg.webhookUrl,
    locale: 'nl_NL',
    metadata: { ouder: wie.id, soort: 'aankoop', product },
  });
  await deps.db.tx(async q => {
    await q("insert into public.betalingen(mollie_id, ouder_id, soort, pakket, bedrag, status) values ($1,$2,'aankoop',$3,$4,$5)", [betaling.id, wie.id, product, a.bedrag, betaling.status || 'open']);
    await q('update public.ouders set voorwaarden_versie = $2, voorwaarden_akkoord = now() where id = $1', [wie.id, VOORWAARDEN_VERSIE]);
    // vastleggen dat de ouder uitdrukkelijk heeft afgezien van de bedenktijd (direct starten)
    await log(q, wie.id, 'kopen', { product, betaling: betaling.id, afstand_bedenktijd: true });
  });
  const url = betaling._links && betaling._links.checkout && betaling._links.checkout.href;
  if (!url || !/^https:\/\/[a-z0-9.-]+\//i.test(url)) throw new Error('Geen geldige betaallink van Mollie (status ' + betaling.status + ')');
  return { betaalUrl: url };
}
async function aankoopVerwerken(deps, p) {
  const m = p.metadata || {};
  return deps.db.tx(async q => {
    const rij = (await q('select * from public.betalingen where mollie_id = $1 for update', [p.id]))[0];
    if (!rij || rij.soort !== 'aankoop' || rij.ouder_id !== m.ouder) return;
    if (!p.amount || p.amount.currency !== 'EUR' || p.amount.value !== Number(rij.bedrag).toFixed(2)) { await log(q, rij.ouder_id, 'bedrag_klopt_niet', { betaling: p.id }); return; }
    const teruggeboekt = p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0;
    const status = teruggeboekt ? 'teruggeboekt' : p.status;
    await q('update public.betalingen set status = $2, betaald_op = coalesce(betaald_op, $3), verwerkt = $4 where mollie_id = $1', [p.id, status, p.paidAt || null, status !== 'open' && status !== 'pending']);
    if (status === rij.status) return;
    if (status === 'paid') await log(q, rij.ouder_id, 'gekocht', { product: rij.pakket, betaling: p.id });
    else if (teruggeboekt) await log(q, rij.ouder_id, 'aankoop_teruggeboekt', { product: rij.pakket, betaling: p.id });
  });
}

// ---------- cadeau: een jaar Compleet voor één kind (Sander 11-12) ----------
// De koper heeft geen account. Hij krijgt een geheim (alleen in zijn browser) en, na het betalen, de cadeaucode.
// De code leiden we af uit het nummer van het cadeau met een geheime sleutel: we hoeven hem nergens leesbaar te bewaren.
async function cadeaucode(deps, id) { return cadeaucodeUit(await hmac(deps.cfg.emailSleutel, 'cadeau:' + id)); }
async function cadeauVan(q, ouder, nu) {
  const c = (await q("select loopt_tot from prive.cadeaus where ouder_id = $1 and status = 'ingewisseld' order by loopt_tot desc limit 1", [ouder]))[0];
  return c && +new Date(c.loopt_tot) > +nu ? { tot: new Date(c.loopt_tot).toISOString(), kinderen: CADEAU.kinderen } : null;
}
async function cadeauKopen(deps, req, d, site = deps.cfg.site) {
  const q = deps.db.q;
  if (d.akkoord !== VOORWAARDEN_VERSIE) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  await rem(q, 'cadeau:' + ip(req), 10, 60);
  await rem(q, 'cadeau:alle', 300, 60);
  const geheim = nieuwToken(deps.rnd);
  const rij = (await q('insert into prive.cadeaus(koper_hash, code_hash, bedrag) values ($1, $2, $3) returning id', [await sha256(geheim), 'tijdelijk-' + (await sha256(geheim)), CADEAU.bedrag]))[0];
  await q('update prive.cadeaus set code_hash = $2 where id = $1', [rij.id, await sha256(normaliseerCadeaucode(await cadeaucode(deps, rij.id)))]);
  const betaling = await deps.mollie.maakBetaling({
    amount: { currency: 'EUR', value: CADEAU.bedrag },
    description: CADEAU.naam,
    method: 'ideal', sequenceType: 'oneoff',
    redirectUrl: site + '/cadeau.html?betaling=terug',
    webhookUrl: deps.cfg.webhookUrl,
    locale: 'nl_NL',
    metadata: { soort: 'cadeau', cadeau: rij.id },
  });
  await q('update prive.cadeaus set mollie_id = $2 where id = $1', [rij.id, betaling.id]);
  const url = betaling._links && betaling._links.checkout && betaling._links.checkout.href;
  if (!url || !/^https:\/\/[a-z0-9.-]+\//i.test(url)) throw new Error('Geen geldige betaallink van Mollie (status ' + betaling.status + ')');
  return { betaalUrl: url, geheim };
}
async function cadeauMetGeheim(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'cadeaugeheim:' + ip(req), 30, 60);
  const g = String(d.geheim || '');
  const c = /^gz_[A-Za-z0-9_-]{40,50}$/.test(g) ? (await q('select * from prive.cadeaus where koper_hash = $1', [await sha256(g)]))[0] : null;
  if (!c) { await noteer(q, 'cadeaugeheim:' + ip(req)); throw new Fout('Dit cadeau kennen we niet.', 404); }
  return c;
}
async function cadeauOphalen(deps, req, d) {
  const q = deps.db.q;
  let c = await cadeauMetGeheim(deps, req, d);
  // nog open: zelf bij Mollie kijken (als de webhook nog niet binnen is)
  if (c.status === 'open' && c.mollie_id) { try { await verwerkBetaling(deps, c.mollie_id); c = await cadeauMetGeheim(deps, req, d); } catch (e) { console.error(e); } }
  const uit = { status: c.status, bedrag: Number(c.bedrag).toFixed(2), geldigTot: c.geldig_tot ? new Date(c.geldig_tot).toISOString() : null, ingewisseld: c.status === 'ingewisseld' };
  if (['betaald', 'ingewisseld'].includes(c.status)) uit.code = await cadeaucode(deps, c.id);
  if (c.status === 'betaald' && c.betaald_op && +plusDagen(new Date(c.betaald_op), CADEAU.bedenktijdDagen) > +deps.nu()) uit.herroepenTot = plusDagen(new Date(c.betaald_op), CADEAU.bedenktijdDagen).toISOString();
  // teruggedraaid: het ontvangstbewijs blijft op te vragen met dezelfde link
  if (c.status === 'herroepen') { const r = (await q("select tijd from public.logboek where soort = 'cadeau_herroepen' and details->>'cadeau' = $1 order by tijd desc limit 1", [String(c.id)]))[0]; uit.herroepen = { op: r ? new Date(r.tijd).toISOString() : null, terugbetaald: uit.bedrag }; }
  return uit;
}
// Kennismaking voor scholen (Sander 15-12-2026): formulier op op-niveau.nl/scholen.html.
// De aanvraag gaat alleen als mail naar info@op-niveau.nl; er wordt niets van bewaard.
export const KENNIS = { naar: 'info@op-niveau.nl', velden: { school: [2, 120], naam: [2, 80], functie: [0, 80], email: [5, 120], telefoon: [0, 30], moment: [0, 120], bericht: [0, 1500] } };
export function kennisVelden(d) {
  const uit = {};
  for (const [k, [min, max]] of Object.entries(KENNIS.velden)) {
    const v = String(d[k] == null ? '' : d[k]).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
    if (v.length < min || v.length > max) throw new Fout(min && !v ? 'Vul alle verplichte velden in.' : 'Een veld is te lang of te kort.');
    uit[k] = k === 'bericht' ? v : v.replace(/\s+/g, ' ');
  }
  if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(uit.email)) throw new Fout('Vul een geldig e-mailadres in.');
  if (uit.telefoon && !/^[0-9+()\- ]{6,30}$/.test(uit.telefoon)) throw new Fout('Vul een geldig telefoonnummer in, of laat het leeg.');
  return uit;
}
async function kennismaking(deps, req, d) {
  if (d.website) return { verstuurd: true };   // onzichtbaar veld ingevuld: een robot, stil negeren
  const v = kennisVelden(d), q = deps.db.q;
  await rem(q, 'kennis:' + ip(req), 3, 60);
  await rem(q, 'kennis:alle', 40, 60 * 24);
  const regels = ['Nieuwe aanvraag voor een kennismaking via op-niveau.nl/scholen.html', '',
    'School: ' + v.school, 'Naam: ' + v.naam, 'Functie: ' + (v.functie || '-'), 'E-mail: ' + v.email, 'Telefoon: ' + (v.telefoon || '-'),
    'Voorkeur moment: ' + (v.moment || '-'), '', 'Bericht:', v.bericht || '-', '', 'Beantwoorden kan direct: het antwoordadres is dat van de school. Deze aanvraag is nergens bewaard.'];
  await deps.stuurBericht({ naar: KENNIS.naar, onderwerp: 'Kennismaking: ' + v.school, tekst: regels.join('\n'), antwoordAan: v.email });
  return { verstuurd: true };
}
// de koper bedenkt zich binnen 14 dagen en de code is nog niet gebruikt: alles terug, de code vervalt
async function cadeauHerroepen(deps, req, d) {
  const q = deps.db.q, c = await cadeauMetGeheim(deps, req, d);
  if (d.bevestig !== true) throw new Fout('Bevestig dat u het cadeau wilt terugdraaien.');
  if (c.status !== 'betaald') throw new Fout(c.status === 'ingewisseld' ? 'Deze cadeaucode is al gebruikt. Terugdraaien kan dan niet meer.' : 'Dit cadeau kan niet (meer) worden teruggedraaid.', 409);
  if (!c.betaald_op || +plusDagen(new Date(c.betaald_op), CADEAU.bedenktijdDagen) <= +deps.nu()) throw new Fout('De bedenktijd van 14 dagen is voorbij.', 409);
  const gezet = await q("update prive.cadeaus set status = 'herroepen' where id = $1 and status = 'betaald' returning id", [c.id]);
  if (!gezet.length) throw new Fout('Deze cadeaucode is net gebruikt. Terugdraaien kan niet meer.', 409);
  try { await deps.mollie.terugbetalen(c.mollie_id, Number(c.bedrag).toFixed(2), 'Op Niveau: cadeau teruggedraaid', 'terug-' + c.mollie_id); }
  catch (e) { await q("update prive.cadeaus set status = 'betaald' where id = $1 and status = 'herroepen'", [c.id]); throw e; }   // lukte niet: de code blijft geldig, opnieuw proberen kan
  await log(q, null, 'cadeau_herroepen', { cadeau: c.id });
  return { status: 'herroepen', terugbetaald: Number(c.bedrag).toFixed(2) };
}
async function cadeauVerwerken(deps, p) {
  const m = p.metadata || {};
  return deps.db.tx(async q => {
    const c = (await q('select * from prive.cadeaus where mollie_id = $1 for update', [p.id]))[0];
    if (!c || c.id !== m.cadeau) return;                                                     // niet door ons gestart
    if (!p.amount || p.amount.currency !== 'EUR' || p.amount.value !== Number(c.bedrag).toFixed(2)) { await log(q, null, 'bedrag_klopt_niet', { betaling: p.id }); return; }
    const teruggeboekt = p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0;
    const terugbetaald = p.amountRefunded && parseFloat(p.amountRefunded.value) >= parseFloat(c.bedrag);
    if (teruggeboekt || (terugbetaald && c.status !== 'herroepen')) {
      if (c.status === 'teruggeboekt' || c.status === 'herroepen') return;
      await q("update prive.cadeaus set status = 'teruggeboekt' where id = $1", [c.id]);
      // al ingewisseld: het cadeaujaar stopt vandaag
      if (c.status === 'ingewisseld' && c.ouder_id) await q("update public.abonnementen set status = 'beeindigd', betaald_tot = least(betaald_tot, $2), bijgewerkt = now() where ouder_id = $1 and mollie_abonnement is null", [c.ouder_id, deps.nu().toISOString()]);
      await log(q, c.ouder_id, 'cadeau_teruggeboekt', { cadeau: c.id });
      return;
    }
    if (p.status === 'paid' && c.status === 'open') {
      const op = p.paidAt ? new Date(p.paidAt) : deps.nu();
      await q("update prive.cadeaus set status = 'betaald', betaald_op = $2, geldig_tot = $3 where id = $1", [c.id, op.toISOString(), plusMaanden(op, CADEAU.geldigMaanden).toISOString()]);
      await log(q, null, 'cadeau_betaald', { cadeau: c.id });
    } else if (['failed', 'canceled', 'expired'].includes(p.status) && c.status === 'open') {
      await q("update prive.cadeaus set status = 'mislukt' where id = $1", [c.id]);
    }
  });
}
// ---------- Pabo op Niveau: licentie voor een student (Sander 11-12) ----------
// Zelfde opzet als het cadeau: geen account, een geheim in de browser van de koper, na het betalen een code.
// De code leiden we af uit het nummer van de licentie met een geheime sleutel; leesbaar bewaren hoeft niet.
async function pabocode(deps, id) { return pabocodeUit(await hmac(deps.cfg.emailSleutel, 'pabo:' + id)); }
// actiecode van een studievereniging (Sander 21-12): ledenprijs i.p.v. de gewone prijs. Hoofdletters, cijfers, 3-16 tekens.
const normaliseerActie = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
async function paboActie(q, deps, code) {
  const c = normaliseerActie(code);
  if (c.length < 3) return null;
  const a = (await q('select * from prive.pabo_acties where code = $1 and actief and tot > $2', [c, deps.nu().toISOString()]))[0];
  return a || null;
}
async function paboInfo(deps, req, d) {
  const uit = { bedrag: PABO.bedrag, maanden: PABO.maanden, apparaten: PABO.apparaten, voorwaarden: PABO.voorwaarden };
  if (d.actie_code != null && d.actie_code !== '') {
    await remVol(deps.db.q, 'paboactie:' + ip(req), 30, 60);
    const a = await paboActie(deps.db.q, deps, d.actie_code);
    if (a) uit.actie = { code: a.code, vereniging: a.vereniging, bedrag: Number(a.bedrag).toFixed(2) };
    else { await noteer(deps.db.q, 'paboactie:' + ip(req)); uit.actie = null; }
  }
  return uit;
}
async function paboKopen(deps, req, d, site = deps.cfg.site) {
  const q = deps.db.q;
  if (d.akkoord !== PABO.voorwaarden) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  if (d.afstand !== true) throw new Fout('Geef aan dat je direct wilt beginnen en daarom afziet van de bedenktijd.');
  await rem(q, 'pabo:' + ip(req), 10, 60);
  await rem(q, 'pabo:alle', 300, 60);
  // met een geldige actiecode de ledenprijs; een onbekende of verlopen code wordt geweigerd (de student ziet dan waarom)
  let actie = null;
  if (d.actie_code != null && d.actie_code !== '') {
    actie = await paboActie(q, deps, d.actie_code);
    if (!actie) throw new Fout('Deze actiecode kennen we niet of hij is verlopen.');
  }
  const bedrag = actie ? Number(actie.bedrag).toFixed(2) : PABO.bedrag;
  const geheim = nieuwToken(deps.rnd), gh = await sha256(geheim);
  const rij = (await q('insert into prive.pabo_licenties(koper_hash, code_hash, bedrag, actie) values ($1, $2, $3, $4) returning id', [gh, 'tijdelijk-' + gh, bedrag, actie ? actie.code : null]))[0];
  await q('update prive.pabo_licenties set code_hash = $2 where id = $1', [rij.id, await sha256(normaliseerPabocode(await pabocode(deps, rij.id)))]);
  const betaling = await deps.mollie.maakBetaling({
    amount: { currency: 'EUR', value: bedrag },
    description: PABO.naam + (actie ? ' (ledenprijs ' + actie.vereniging + ')' : ''),
    method: 'ideal', sequenceType: 'oneoff',
    redirectUrl: site + '/pabo/?betaling=terug',
    webhookUrl: deps.cfg.webhookUrl,
    locale: 'nl_NL',
    metadata: { soort: 'pabo', pabo: rij.id },
  });
  await q('update prive.pabo_licenties set mollie_id = $2 where id = $1', [rij.id, betaling.id]);
  const url = betaling._links && betaling._links.checkout && betaling._links.checkout.href;
  if (!url || !/^https:\/\/[a-z0-9.-]+\//i.test(url)) throw new Error('Geen geldige betaallink van Mollie (status ' + betaling.status + ')');
  return { betaalUrl: url, geheim };
}
async function paboMetGeheim(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'pabogeheim:' + ip(req), 30, 60);
  const g = String(d.geheim || '');
  const l = /^gz_[A-Za-z0-9_-]{40,50}$/.test(g) ? (await q('select * from prive.pabo_licenties where koper_hash = $1', [await sha256(g)]))[0] : null;
  if (!l) { await noteer(q, 'pabogeheim:' + ip(req)); throw new Fout('Deze aankoop kennen we niet.', 404); }
  return l;
}
async function paboOphalen(deps, req, d) {
  let l = await paboMetGeheim(deps, req, d);
  if (l.status === 'open' && l.mollie_id) { try { await verwerkBetaling(deps, l.mollie_id); l = await paboMetGeheim(deps, req, d); } catch (e) { console.error(e); } }
  const uit = { status: l.status, bedrag: Number(l.bedrag).toFixed(2), tot: l.loopt_tot ? new Date(l.loopt_tot).toISOString() : null };
  if (l.status === 'betaald') uit.code = await pabocode(deps, l.id);
  return uit;
}
// de oefensite vraagt: is deze code geldig op dit apparaat? Een nieuw apparaat telt mee tot het maximum.
async function paboControleren(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'pabocode:' + ip(req), 20, 60);
  const app = String(d.apparaat || '');
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(app)) throw new Fout('Onbekend apparaat.');
  const fout = async () => { await noteer(q, 'pabocode:' + ip(req)); return { geldig: false, reden: 'onbekend' }; };
  if (!isPabocode(d.code)) return fout();
  const ch = await sha256(normaliseerPabocode(d.code)), ah = await sha256('pabo-apparaat:' + app);
  const uit = await deps.db.tx(async t => {
    const l = (await t('select * from prive.pabo_licenties where code_hash = $1 for update', [ch]))[0];
    if (!l || l.status === 'open' || l.status === 'mislukt') return null;
    if (l.status !== 'betaald') return { geldig: false, reden: 'ingetrokken' };
    const tot = new Date(l.loopt_tot).toISOString();
    if (+new Date(l.loopt_tot) <= +deps.nu()) return { geldig: false, reden: 'verlopen', tot };
    const lijst = l.apparaten || [];
    if (!lijst.includes(ah)) {
      if (lijst.length >= PABO.apparaten) return { geldig: false, reden: 'apparaten', tot };
      await t('update prive.pabo_licenties set apparaten = array_append(apparaten, $2) where id = $1', [l.id, ah]);
    }
    return { geldig: true, tot };
  });
  return uit || fout();
}
async function paboVerwerken(deps, p) {
  const m = p.metadata || {};
  return deps.db.tx(async q => {
    const l = (await q('select * from prive.pabo_licenties where mollie_id = $1 for update', [p.id]))[0];
    if (!l || l.id !== m.pabo) return;                                                       // niet door ons gestart
    if (!p.amount || p.amount.currency !== 'EUR' || p.amount.value !== Number(l.bedrag).toFixed(2)) { await log(q, null, 'bedrag_klopt_niet', { betaling: p.id }); return; }
    const teruggeboekt = p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0;
    const terugbetaald = p.amountRefunded && parseFloat(p.amountRefunded.value) >= parseFloat(l.bedrag);
    if (teruggeboekt || terugbetaald) {
      if (l.status === 'teruggeboekt') return;
      await q("update prive.pabo_licenties set status = 'teruggeboekt' where id = $1", [l.id]);
      await log(q, null, 'pabo_teruggeboekt', { pabo: l.id });
      return;
    }
    if (p.status === 'paid' && l.status === 'open') {
      const op = p.paidAt ? new Date(p.paidAt) : deps.nu();
      await q("update prive.pabo_licenties set status = 'betaald', betaald_op = $2, loopt_tot = $3 where id = $1", [l.id, op.toISOString(), plusMaanden(op, PABO.maanden).toISOString()]);
      await log(q, null, 'pabo_betaald', { pabo: l.id });
    } else if (['failed', 'canceled', 'expired'].includes(p.status) && l.status === 'open') {
      await q("update prive.pabo_licenties set status = 'mislukt' where id = $1", [l.id]);
    }
  });
}
async function cadeauInwisselen(deps, req, wie, d) {
  const q = deps.db.q, nu = deps.nu();
  if (d.akkoord !== VOORWAARDEN_VERSIE) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  await remVol(q, 'inwissel:' + ip(req), 10, 60);
  await remVol(q, 'inwissel:' + wie.id, 10, 60);
  const fout = async tekst => { await noteer(q, 'inwissel:' + ip(req)); await noteer(q, 'inwissel:' + wie.id); throw new Fout(tekst, 403); };
  if (!isCadeaucode(d.code)) return fout('Deze cadeaucode klopt niet. Kijk of u hem goed heeft overgetypt.');
  const c = (await q('select * from prive.cadeaus where code_hash = $1', [await sha256(normaliseerCadeaucode(d.code))]))[0];
  if (!c || c.status === 'open' || c.status === 'mislukt') return fout('Deze cadeaucode klopt niet. Kijk of u hem goed heeft overgetypt.');
  if (c.status === 'ingewisseld') throw new Fout(c.ouder_id === wie.id ? 'Deze cadeaucode is al ingewisseld in uw account.' : 'Deze cadeaucode is al gebruikt.', 409);
  if (c.status !== 'betaald') throw new Fout('Deze cadeaucode is niet meer geldig.', 409);
  if (c.geldig_tot && +new Date(c.geldig_tot) <= +nu) throw new Fout('Deze cadeaucode is verlopen.', 409);
  if (await aantalKinderen(q, wie.id) > CADEAU.kinderen) throw new Fout('Het cadeau geldt voor één kind. Uw account heeft meer kinderen.', 409);
  const ab = await abonnementVan(q, wie.id);
  if (ab && ab.status !== 'proef' && ab.mollie_abonnement && toegang(ab, nu).ok)
    throw new Fout('U heeft al een betaald abonnement. Een cadeau kan alleen in een nieuw account, of in een account zonder lopend abonnement. Mail ons via info@op-niveau.nl, dan zoeken we het samen uit.', 409);
  if (ab && !ab.mollie_abonnement && toegang(ab, nu).ok && !(await cadeauVan(q, wie.id, nu))) throw new Fout('Uw account heeft al gratis toegang.', 409);
  // in de gratis proefweek: de incasso die na de proef zou starten stoppen we
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  if (ab && ab.mollie_abonnement && klant) { try { await deps.mollie.stopAbonnement(klant, ab.mollie_abonnement); } catch (e) { if (e.status !== 404 && e.status !== 422) throw e; } }
  // nog een cadeaujaar: sluit aan op het vorige
  const lopend = await cadeauVan(q, wie.id, nu), van = lopend ? new Date(lopend.tot) : nu, tot = plusMaanden(van, CADEAU.maanden);
  await deps.db.tx(async q => {
    const gezet = await q("update prive.cadeaus set status = 'ingewisseld', ouder_id = $2, ingewisseld_op = $3, loopt_tot = $4 where id = $1 and status = 'betaald' returning id", [c.id, wie.id, nu.toISOString(), tot.toISOString()]);
    if (!gezet.length) throw new Fout('Deze cadeaucode is al gebruikt.', 409);
    await q(`insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, extra) values ($1, $2, 'jaar', 'actief', $3, '{}')
             on conflict (ouder_id) do update set pakket = excluded.pakket, plan = 'jaar', status = 'actief', betaald_tot = excluded.betaald_tot, extra = '{}',
               mollie_abonnement = null, bedrag = null, proef_eind = null, opgezegd_op = null, wijziging = null, bijgewerkt = now()`, [wie.id, CADEAU.pakket, tot.toISOString()]);
    await q('update public.ouders set proef_gebruikt = true, voorwaarden_versie = $2, voorwaarden_akkoord = now() where id = $1', [wie.id, VOORWAARDEN_VERSIE]);
    await log(q, wie.id, 'cadeau_ingewisseld', { cadeau: c.id, tot: tot.toISOString(), stopte_proef: !!(ab && ab.mollie_abonnement) });
  });
  return { cadeau: { tot: tot.toISOString(), kinderen: CADEAU.kinderen } };
}

// ---------- maandcode (Sander 23-12-2026) ----------
// Eén code voor veel gezinnen: een nieuw account krijgt een maand Compleet op Niveau, zonder iDEAL en zonder incasso.
// Elk account kan maar één maandcode gebruiken; een account dat al een abonnement of gratis toegang had, kan het niet.
async function beheerMaandcodes(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const rijen = await q('select code, omschrijving, dagen, max, gebruikt, tot, actief from prive.maandcodes order by aangemaakt desc limit 200');
  return { maandcodes: rijen.map(r => ({ code: r.code, omschrijving: r.omschrijving, dagen: r.dagen, max: r.max, gebruikt: r.gebruikt, tot: new Date(r.tot).toISOString(), actief: r.actief })) };
}
async function beheerMaandcode(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  await rem(q, 'maandcode:' + wie.id, 30, 60);
  const code = normaliseerActie(d.code);
  if (code.length < 4) throw new Fout('Een maandcode heeft 4 tot 16 letters of cijfers.');
  const bestaand = (await q('select code from prive.maandcodes where code = $1', [code]))[0];
  if (bestaand && d.max == null) {
    await q('update prive.maandcodes set actief = $2 where code = $1', [code, d.actief !== false]);
    await log(q, null, 'beheer_maandcode', { door: wie.id, code, actief: d.actief !== false });
    return beheerMaandcodes(deps, wie);
  }
  if (bestaand) throw new Fout('Deze maandcode bestaat al.');
  const omschrijving = String(d.omschrijving || '').trim().slice(0, 40);
  if (/[<>"&]/.test(omschrijving)) throw new Fout('Gebruik in de omschrijving geen < > " of &.');
  const max = Math.floor(Number(d.max)), dagen = Math.floor(Number(d.dagen || 30));
  if (!(max >= 1 && max <= 5000)) throw new Fout('Kies hoe vaak de code te gebruiken is: 1 tot 5000 keer.');
  if (!(dagen >= 1 && dagen <= 92)) throw new Fout('Kies 1 tot 92 gratis dagen.');
  const tot = new Date(String(d.tot || '') + 'T22:59:59Z');
  if (isNaN(+tot) || +tot <= +deps.nu()) throw new Fout('Kies tot wanneer de code in te wisselen is: een datum in de toekomst.');
  await q('insert into prive.maandcodes(code, omschrijving, dagen, max, tot) values ($1,$2,$3,$4,$5)', [code, omschrijving, dagen, max, tot.toISOString()]);
  await log(q, null, 'beheer_maandcode', { door: wie.id, code, nieuw: true, max, dagen });
  return beheerMaandcodes(deps, wie);
}
async function maandcodeInwisselen(deps, req, wie, d) {
  const q = deps.db.q, nu = deps.nu();
  if (d.akkoord !== VOORWAARDEN_VERSIE) throw new Fout('Ga eerst akkoord met de voorwaarden.');
  await remVol(q, 'inwissel:' + ip(req), 10, 60);
  await remVol(q, 'inwissel:' + wie.id, 10, 60);
  const fout = async tekst => { await noteer(q, 'inwissel:' + ip(req)); await noteer(q, 'inwissel:' + wie.id); throw new Fout(tekst, 403); };
  const code = normaliseerActie(d.code);
  const m = code.length >= 4 ? (await q('select * from prive.maandcodes where code = $1', [code]))[0] : null;
  if (!m || !m.actief) return fout('Deze code kennen we niet. Kijk of u hem goed heeft overgetypt.');
  if (+new Date(m.tot) <= +nu) throw new Fout('Deze code is verlopen.', 409);
  if ((await q('select 1 from prive.maandcode_gebruik where ouder_id = $1', [wie.id])).length) throw new Fout('Uw account heeft al een gratis maand gehad.', 409);
  const ab = await abonnementVan(q, wie.id);
  if (ab) throw new Fout('De gratis maand is voor een nieuw account. Uw account heeft al een abonnement of gratis toegang gehad.', 409);
  const tot = plusDagen(nu, m.dagen);
  await deps.db.tx(async q => {
    const gezet = await q('update prive.maandcodes set gebruikt = gebruikt + 1 where code = $1 and gebruikt < max returning code', [code]);
    if (!gezet.length) throw new Fout('Deze code is al zo vaak gebruikt als de bedoeling was.', 409);
    await q('insert into prive.maandcode_gebruik(ouder_id, code, op) values ($1, $2, $3)', [wie.id, code, nu.toISOString()]);
    await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, extra) values ($1, 'compleet', 'maand', 'actief', $2, '{}')", [wie.id, tot.toISOString()]);
    await q('update public.ouders set proef_gebruikt = true, voorwaarden_versie = $2, voorwaarden_akkoord = now() where id = $1', [wie.id, VOORWAARDEN_VERSIE]);
    await log(q, wie.id, 'maandcode_ingewisseld', { code, tot: tot.toISOString() });
  });
  return { maand: { tot: tot.toISOString(), dagen: m.dagen } };
}

async function koppelcode(deps, wie, d) {
  const q = deps.db.q;
  if (!KOPPEL_APPS.includes(d.app)) throw new Fout('Kies een programma.');
  const kind = (await q('select id from public.kinderen where id = $1 and ouder_id = $2', [String(d.kind || ''), wie.id]).catch(() => []))[0];
  if (!kind) throw new Fout('Dit kind hoort niet bij jouw account.', 404);
  const t = await toegangVanKind(q, deps, kind.id, d.app);
  if (t.status === 'typen_na_bedenktijd') throw new Fout(`Typen gaat in het pakket Compleet open op ${new Date(t.vanaf).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' })}, na de bedenktijd van 14 dagen.`, 402);
  if (!t.ok) throw new Fout(t.status === 'niet_in_pakket' ? 'Dit programma zit niet in je pakket.' : 'Start eerst je abonnement of proefperiode.', 402);
  await rem(q, 'koppelcode:' + wie.id, 20, 60);
  if (await aantalApparaten(q, kind.id, d.app) >= MAX_APPARATEN) throw new Fout(`Er zijn al ${MAX_APPARATEN} apparaten gekoppeld voor dit kind. Ontkoppel eerst een apparaat dat niet meer gebruikt wordt.`, 409);
  const code = nieuweKoppelcode(deps.rnd), verloopt = new Date(+deps.nu() + KOPPEL_MINUTEN * 60e3);
  await q('insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1,$2,$3,$4)', [await sha256(normaliseerKoppelcode(code)), kind.id, d.app, verloopt.toISOString()]);
  return { code, verloopt: +verloopt, link: (appAdres(deps, d.app) || TESTVAKKEN[d.app] || '') + '?koppel=' + code };
}
// Topo op Niveau: de ouder zet in het portaal een overhoring van school klaar (of haalt hem weg).
// De overhoring komt in de Topo-voortgang van het kind; de app haalt hem op bij de volgende keer opslaan.
// Alleen plek-id's, een korte naam en een datum: geen namen van leerkrachten of scholen nodig.
export const MAX_OVERHORINGEN = 40, MAX_OV_PLEKKEN = 400;
const OV_GEBIEDEN = ['nl', 'eu', 'wereld'];
// Controle van een overhoring (ook gebruikt voor de klaslijst met klascode): alleen plek-id's, een korte naam en een datum.
export function schoonOverhoring(o, max) {
  o = o && typeof o === 'object' ? o : {};
  const naam = String(o.naam || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Overhoring van school';
  if (/[<>]/.test(naam)) throw new Fout('Gebruik geen tekens als < en > in de naam.');
  const datum = String(o.datum || '');
  if (datum && !/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(datum)) throw new Fout('Kies een geldige toetsdatum.');
  if (!OV_GEBIEDEN.includes(o.gebied)) throw new Fout('Kies Nederland, Europa of de wereld.');
  const items = Array.isArray(o.items) ? [...new Set(o.items.map(String))] : [];
  if (!items.length) throw new Fout('Kies eerst de plekken die op het werkblad staan.');
  if (items.length > max) throw new Fout(`Kies hooguit ${max} plekken.`);
  if (!items.every(i => /^[a-z]+(:[A-Za-z0-9_.-]{1,60}){1,3}$/.test(i))) throw new Fout('Er zit een onbekende plek in de keuze.');
  return { naam, datum, gebied: o.gebied, items };
}
async function overhoring(deps, wie, d) {
  const q = deps.db.q;
  const kind = (await q('select id from public.kinderen where id = $1 and ouder_id = $2', [String(d.kind || ''), wie.id]).catch(() => []))[0];
  if (!kind) throw new Fout('Dit kind hoort niet bij jouw account.', 404);
  await rem(q, 'overhoring:' + wie.id, 60, 60);
  const nu = +deps.nu();
  let nieuw = null, wis = null;
  if (d.wis !== undefined) {
    wis = String(d.wis || '');
    if (!/^[a-z0-9]{2,24}$/i.test(wis)) throw new Fout('Deze overhoring bestaat niet.', 404);
  } else {
    const { naam, datum, gebied, items } = schoonOverhoring(d.overhoring, MAX_OV_PLEKKEN);
    nieuw = { id: 'o' + nu.toString(36) + Math.floor(Math.random() * 1296).toString(36), naam, datum, gebied, items, u: nu };
  }
  return deps.db.tx(async q => {
    const rij = (await q("select staat from public.voortgang where kind_id = $1 and app = 'topo' for update", [kind.id]))[0];
    const staat = rij && rij.staat && typeof rij.staat === 'object' ? rij.staat : {};
    let lijst = Array.isArray(staat.overhoringen) ? staat.overhoringen.filter(x => x && typeof x === 'object' && typeof x.id === 'string') : [];
    if (wis) {
      const o = lijst.find(x => x.id === wis);
      if (!o || o.weg) throw new Fout('Deze overhoring bestaat niet (meer).', 404);
      Object.assign(o, { weg: true, klaar: true, items: [], u: Math.max(nu, (+o.u || 0) + 1) });
    } else {
      if (lijst.filter(x => !x.weg).length >= MAX_OVERHORINGEN) throw new Fout(`Er staan al ${MAX_OVERHORINGEN} overhoringen klaar. Haal eerst een oude weg.`, 409);
      lijst.push(nieuw);
    }
    // oude weggehaalde overhoringen na 60 dagen echt opruimen
    lijst = lijst.filter(x => !x.weg || nu - (x.u || 0) < 60 * 864e5);
    // upd blijft gelijk: anders zou deze staat bij het samenvoegen winnen van wat het kind net nog oefende.
    // De overhoringen zelf worden per id samengevoegd (zie merge in regels.js), dus de app krijgt ze toch.
    staat.overhoringen = lijst; staat.upd = +staat.upd || 0;
    const tekst = JSON.stringify(staat);
    if (tekst.length > MAX_STAAT_BYTES) throw new Fout('De opgeslagen voortgang is te groot.', 413);
    await q(`insert into public.voortgang(kind_id, app, staat, upd, bijgewerkt) values ($1,'topo',$2,$3,now())
             on conflict (kind_id, app) do update set staat = excluded.staat, upd = excluded.upd, bijgewerkt = now()`, [kind.id, tekst, Math.floor(staat.upd)]);
    await log(q, wie.id, wis ? 'overhoring_weg' : 'overhoring', { app: 'topo' });
    return { overhoringen: lijst.filter(x => !x.weg) };
  });
}
// Instaptoets opnieuw toestaan (Sander 28-12, privacy 19 groen): de ouder laat het kind de instaptoets van één vak
// eerder opnieuw maken. Eén veld in de staat (instapVrij = tijdstip), steeds overschreven, geen lijst; de app telt hem
// alleen als hij na de laatste toets kwam, en bij het samenvoegen valt hij weg zodra er een nieuwe toets is.
// upd blijft gelijk, zodat deze staat niet wint van wat het kind net oefende. Logboek: alleen kind en vak.
async function instapVrij(deps, wie, d) {
  const q = deps.db.q, app = String(d.app || '');
  if (!APPS.includes(app)) throw new Fout('Dit vak bestaat niet.', 404);
  const kind = (await q('select id from public.kinderen where id = $1 and ouder_id = $2', [String(d.kind || ''), wie.id]).catch(() => []))[0];
  if (!kind) throw new Fout('Dit kind hoort niet bij jouw account.', 404);
  await rem(q, 'instapvrij:' + wie.id, 30, 60);
  return deps.db.tx(async q => {
    const rij = (await q('select staat from public.voortgang where kind_id = $1 and app = $2 for update', [kind.id, app]))[0];
    const staat = rij && rij.staat && typeof rij.staat === 'object' ? rij.staat : null;
    const l = laatsteInstap(staat);
    if (!l) throw new Fout('Uw kind heeft in dit vak nog geen instaptoets gemaakt. Die mag het altijd doen.', 409);
    staat.instapVrij = Math.max(+deps.nu(), l.t + 1);   // altijd een getal in ms, ook als het vak de toets als datum bewaart
    await q('update public.voortgang set staat = $3, bijgewerkt = now() where kind_id = $1 and app = $2', [kind.id, app, JSON.stringify(staat)]);
    await log(q, wie.id, 'instap_vrij', { kind: kind.id, app });
    return { ok: true };
  });
}

// Vakken in de testfase, met hun (verborgen) adres. Alleen kinderen met een rij in prive.testvakken krijgen ze te zien.
// 'economie' staat bewust niet in APPS en PAKKETTEN: het is nog nergens te koop en zit nog niet in Compleet.
const TESTVAKKEN = { digitaal: 'https://op-niveau.nl/digitaal/', economie: 'https://op-niveau.nl/economie/' };
const KOPPEL_APPS = [...new Set([...APPS, ...Object.keys(TESTVAKKEN)])];
async function isTestvak(q, kind, app) {
  return !!TESTVAKKEN[app] && !!(await q('select 1 from prive.testvakken where kind_id = $1 and app = $2', [kind, app])).length;
}
// de vakken die een kind nu op een apparaat krijgt: gelanceerd (met adres) en in het pakket, of als testvak aangezet
async function openVoorKind(q, deps, kind, app) {
  if (!appAdres(deps, app) && !(await isTestvak(q, kind, app))) return false;
  return (await toegangVanKind(q, deps, kind, app)).ok;
}
const appAdres = (deps, app) => ({ taal: deps.cfg.appTaal, rekenen: deps.cfg.appRekenen, woordjes: deps.cfg.appWoordjes, engels: deps.cfg.appEngels, geschiedenis: deps.cfg.appGeschiedenis, topo: deps.cfg.appTopo, verkeer: deps.cfg.appVerkeer, typen: deps.cfg.appTypen, natuur: deps.cfg.appNatuur, burgerschap: deps.cfg.appBurgerschap, lezen: deps.cfg.appLezen, digitaal: deps.cfg.appDigitaal }[app]);
// Per kind in één keer een koppellink voor elke app die nu open is. De ouder deelt die links met één knop.
// Oudere links blijven werken tot ze gebruikt of verlopen zijn.
async function koppellinks(deps, wie, d) {
  const q = deps.db.q;
  await rem(q, 'koppellinks:' + wie.id, 20, 60);
  const kinderen = await q('select id, bijnaam, groep from public.kinderen where ouder_id = $1 order by aangemaakt', [wie.id]);
  const open = [];
  for (const app of APPS) if (appAdres(deps, app) && (await toegangOuder(q, deps, wie.id, app)).ok) open.push(app);
  const verloopt = new Date(+deps.nu() + KOPPEL_MINUTEN * 60e3), uit = [];
  for (const k of kinderen) {
    if (d.kind && k.id !== String(d.kind)) continue;
    const links = [];
    for (const app of open) {
      if (await aantalApparaten(q, k.id, app) >= MAX_APPARATEN) continue;
      const code = nieuweKoppelcode(deps.rnd);
      await q('insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1,$2,$3,$4)', [await sha256(normaliseerKoppelcode(code)), k.id, app, verloopt.toISOString()]);
      links.push({ app, code, link: appAdres(deps, app) + '?koppel=' + code });
    }
    // één code voor alle vakken samen (in de app: Koppelen > Ik heb een koppelcode)
    let alles = null;
    if (open.length) {
      alles = nieuweKoppelcode(deps.rnd);
      await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1,$2,'alle',$3)", [await sha256(normaliseerKoppelcode(alles)), k.id, verloopt.toISOString()]);
    }
    uit.push({ id: k.id, bijnaam: k.bijnaam, groep: k.groep, links, code: alles });
  }
  return { kinderen: uit, verloopt: +verloopt };
}

async function exporteer(deps, wie) {
  const q = deps.db.q, id = wie.id;
  return {
    export: {
      gemaakt: deps.nu().toISOString(),
      account: { ...(await q('select aangemaakt, voorwaarden_versie, voorwaarden_akkoord, proef_gebruikt, mollie_klant from public.ouders where id = $1', [id]))[0] },
      abonnement: await abonnementVan(q, id),
      betalingen: await q('select mollie_id, soort, pakket, plan, bedrag, status, aangemaakt, betaald_op from public.betalingen where ouder_id = $1 order by aangemaakt', [id]),
      kinderen: await q(`select k.id, k.bijnaam, k.groep, k.leessteun, k.rekensteun, k.spreken, k.aangemaakt,
          (select coalesce(json_agg(json_build_object('app', v.app, 'bijgewerkt', v.bijgewerkt, 'staat', v.staat)), '[]') from public.voortgang v where v.kind_id = k.id) as voortgang,
          (select coalesce(json_agg(json_build_object('aangemaakt', a.aangemaakt, 'laatst_gezien', a.laatst_gezien, 'ingetrokken', a.ingetrokken)), '[]') from public.apparaten a where a.kind_id = k.id) as apparaten,
          (select count(*)::int from public.leer_events e where e.kind_id = k.id) as aantal_antwoorden
        from public.kinderen k where k.ouder_id = $1 order by k.aangemaakt`, [id]),
    },
  };
}

async function verwijder(deps, wie, d) {
  if (d.bevestig !== 'VERWIJDER') throw new Fout('Typ VERWIJDER om te bevestigen.');
  const q = deps.db.q, ab = await abonnementVan(q, wie.id);
  const klant = (await q('select mollie_klant from public.ouders where id = $1', [wie.id]))[0].mollie_klant;
  if (klant && ab) {
    if (ab.mollie_abonnement) { try { await deps.mollie.stopAbonnement(klant, ab.mollie_abonnement); } catch (e) { if (e.status !== 404 && e.status !== 422) throw e; } }
    if (ab.mandaat) { try { await deps.mollie.trekMandaatIn(klant, ab.mandaat); } catch (e) { if (e.status !== 404 && e.status !== 422) throw e; } }
  }
  // een incasso die al onderweg is (Mollie maakt die een paar dagen voor de afschrijving aan): annuleren als dat nog kan.
  // Lukt dat niet meer, dan betaalt de webhook hem na binnenkomst vanzelf terug (zie termijnBetaling: geen abonnement meer).
  if (klant && deps.mollie.betalingenVanKlant) {
    try {
      const l = await deps.mollie.betalingenVanKlant(klant), lijst = (l && l._embedded && l._embedded.payments) || [];
      for (const p of lijst) if (p.isCancelable && ['open', 'pending'].includes(p.status)) { try { await deps.mollie.annuleerBetaling(p.id); } catch (e) { console.error(e); } }
    } catch (e) { console.error(e); }
  }
  await deps.db.tx(async q => {
    const o = (await q('select proef_gebruikt from public.ouders where id = $1', [wie.id]))[0];
    if (o && o.proef_gebruikt && wie.email && !isAccountAdres(wie.email)) await q('insert into prive.proef_gebruikt(email_hash) values ($1) on conflict do nothing', [await hmac(deps.cfg.emailSleutel, wie.email)]);
    await log(q, null, 'account_verwijderd', {});
  });
  // auth.users → ouders → kinderen → voortgang, apparaten, events, koppelcodes (cascade); betalingen blijven zonder koppeling
  await deps.verwijderGebruiker(wie.id);
  return { verwijderd: true };
}

// ---------------------------------------------------------------------------
// 2. app (apparaat van het kind)
// ---------------------------------------------------------------------------
export function appHandler(deps) {
  return req => veilig(req, deps, async () => {
    const app = new URL(req.url).searchParams.get('app');
    if (app === 'alle') { const d = await leesJson(req, 2000); if (d.actie === 'koppelalles') return koppelAlles(deps, req, d); if (d.actie === 'vakkenbij') return vakkenBij(deps, req, d); if (d.actie === 'klaskeuze') return klasKeuze(deps, req, d); throw new Fout('Onbekende actie'); }
    if (!KOPPEL_APPS.includes(app)) throw new Fout('Onbekende app');
    const d = await leesJson(req, MAX_STAAT_BYTES + MAX_EVENTS * MAX_EVENT_BYTES);
    if (d.actie === 'koppel') return d.token ? koppelMetSleutel(deps, req, app, d) : koppel(deps, req, app, d);
    if (d.actie === 'sync2') return sync(deps, app, d);
    if (d.actie === 'sjablonen') return sjablonen(deps, app, d);
    if (d.actie === 'dossier') return dossierKind(deps, d);
    if (d.actie === 'demoklas') return demoKlas(deps, req, app, d);
    if (d.actie === 'democheck') return democheck(deps, req, d);
    throw new Fout('Onbekende actie');
  });
}

async function toegangVanKind(q, deps, kind, app) {
  const k = (await q('select ouder_id from public.kinderen where id = $1', [kind]))[0];
  if (!k) return { ok: false, status: 'geen', tot: null };
  const t = await toegangOuder(q, deps, k.ouder_id, app);
  // testvak: open zolang het account zelf een lopend abonnement (of gratis toegang) heeft
  return !t.ok && await isTestvak(q, kind, app) ? toegang(await abonnementVan(q, k.ouder_id), deps.nu()) : t;
}

const APPNAAM_APPARAAT = { taal: 'Taal op Niveau', rekenen: 'Rekenen op Niveau', woordjes: 'Woordjes op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', topo: 'Topo op Niveau', verkeer: 'Verkeer op Niveau', typen: 'Typen op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau', lezen: 'Begrijpend Lezen op Niveau', digitaal: 'Digitaal op Niveau', economie: 'Economie op Niveau' };
async function aantalApparaten(q, kind, app) {
  return (await q('select count(*)::int n from public.apparaten where kind_id = $1 and omschrijving = $2 and ingetrokken is null', [kind, APPNAAM_APPARAAT[app]]))[0].n;
}
// hooguit zoveel MISLUKTE koppelpogingen per internetadres per kwartier; een koppellink probeert alle vakken (11) tegelijk
const KOPPEL_REM = 30;
async function koppel(deps, req, app, d) {
  const q = deps.db.q, code = normaliseerKoppelcode(d.code);
  // alleen mislukte pogingen tellen: zo kan een heel team achter één school-IP met een democode koppelen
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  await remVol(q, 'koppel:alle', 2000, 15);
  const mis = async () => { await noteer(q, 'koppel:' + ip(req)); await noteer(q, 'koppel:alle'); };
  if (code.length !== 8) { await mis(); throw new Fout('Deze koppelcode klopt niet.'); }
  const hash = await sha256(code), token = nieuwToken(deps.rnd);
  const r = await deps.db.tx(async q => {
    const k = (await q(`update prive.koppelcodes set gebruikt = now()
                        where hash = $1 and app = $2 and gebruikt is null and verloopt > now() returning kind_id`, [hash, app]))[0];
    if (!k) return null;
    if (await aantalApparaten(q, k.kind_id, app) >= MAX_APPARATEN) throw new Fout(`Er zijn al ${MAX_APPARATEN} apparaten gekoppeld. Vraag je ouder om eerst een oud apparaat te ontkoppelen.`, 409);
    await q('insert into public.apparaten(kind_id, token_hash, omschrijving) values ($1,$2,$3)', [k.kind_id, await sha256(token), APPNAAM_APPARAAT[app]]);
    return k;
  });
  if (!r) {
    const demo = await demoKoppel(deps, app, hash, token);
    if (demo) return demo;
    // een echte code die al gebruikt of verlopen is, is geen raadpoging: niet meetellen voor de rem.
    // Anders blokkeert één oude koppellink (alle vakken tegelijk) meteen elk vak voor een kwartier.
    const bekend = (await q('select gebruikt, verloopt > now() as geldig from prive.koppelcodes where hash = $1 and app = $2', [hash, app]))[0];
    if (bekend) throw new Fout(bekend.gebruikt ? `Deze koppelcode is al gebruikt. Maak in het ouderportaal een nieuwe koppellink.` : `Deze koppelcode is verlopen. Maak in het ouderportaal een nieuwe koppellink.`);
    await mis();
    // een geldige code voor een andere app: zeg dat, want elke app heeft een eigen code
    const ander = (await q('select app from prive.koppelcodes where hash = $1 and app <> $2 and gebruikt is null and verloopt > now()', [hash, app]))[0];
    if (ander && APPNAAM_APPARAAT[ander.app]) throw new Fout(`Deze code is voor ${APPNAAM_APPARAAT[ander.app]}. Elke app heeft een eigen code: klik in het ouderportaal bij ${APPNAAM_APPARAAT[app]} op "Koppel apparaat".`);
    throw new Fout(`Deze koppelcode klopt niet of is verlopen. Elke app heeft een eigen code: maak in het ouderportaal bij ${APPNAAM_APPARAAT[app] || 'deze app'} een nieuwe.`);
  }
  const kind = (await q('select id, bijnaam as naam, groep, leessteun, rekensteun, spreken from public.kinderen where id = $1', [r.kind_id]))[0];
  const v = (await q('select staat from public.voortgang where kind_id = $1 and app = $2', [kind.id, app]))[0];
  await log(q, null, 'gekoppeld', { app });
  return { id: kind.id, code: token, naam: kind.naam, klas: kind.groep, staat: v ? v.staat : null, toegang: await toegangVanKind(q, deps, kind.id, app), steun: steunVan(kind), sv: 1 };
}

// Koppelen in één keer (op-niveau.nl/koppel.html): de koppelpagina wisselt thuis alle codes in voor apparaatsleutels en bewaart
// die op op-niveau.nl. Opent het kind later een vak, dan geeft het startscherm de sleutel mee en haalt het vak hiermee naam,
// groep en voortgang op, net als bij een koppelcode. Een sleutel verloopt niet en werkt alleen voor de app waarvoor hij gemaakt is.
async function koppelMetSleutel(deps, req, app, d) {
  const q = deps.db.q;
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  const a = (await q('select kind_id, ingetrokken, omschrijving from public.apparaten where token_hash = $1', [await sha256(String(d.token || ''))]))[0];
  if (!a || a.kind_id !== String(d.id || '') || a.omschrijving !== APPNAAM_APPARAAT[app]) {
    await noteer(q, 'koppel:' + ip(req));
    throw new Fout('Dit apparaat is niet (meer) gekoppeld. Vraag je ouder om een nieuwe koppellink.', 401);
  }
  if (a.ingetrokken) throw new Fout('Dit apparaat is ontkoppeld door je ouder.', 401);
  const kind = (await q('select id, bijnaam as naam, groep, leessteun, rekensteun, spreken from public.kinderen where id = $1', [a.kind_id]))[0];
  const v = (await q('select staat from public.voortgang where kind_id = $1 and app = $2', [kind.id, app]))[0];
  return { id: kind.id, code: String(d.token), naam: kind.naam, klas: kind.groep, staat: v ? v.staat : null, toegang: await toegangVanKind(q, deps, kind.id, app), steun: steunVan(kind), sv: 1 };
}

// Eén koppelcode voor alle vakken (startscherm op-niveau.nl/app): geeft per open vak een apparaatsleutel terug.
// De code mag 5 keer gebruikt worden binnen 7 dagen (tweede apparaat, of verbinding viel weg).
const KINDCODE_KEER = 5;
async function koppelAlles(deps, req, d) {
  const q = deps.db.q, code = normaliseerKoppelcode(d.code);
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  await remVol(q, 'koppel:alle', 2000, 15);
  const mis = async () => { await noteer(q, 'koppel:' + ip(req)); await noteer(q, 'koppel:alle'); };
  if (code.length !== 8) { await mis(); throw new Fout('Deze koppelcode klopt niet.'); }
  const r = await deps.db.tx(async q => {
    const k = (await q(`update prive.koppelcodes set keer = keer + 1, gebruikt = now()
                        where hash = $1 and app = 'alle' and verloopt > now() and keer < $2 returning kind_id`, [await sha256(code), KINDCODE_KEER]))[0];
    if (!k) return null;
    const sleutels = {};
    for (const app of KOPPEL_APPS) {
      if (!(await openVoorKind(q, deps, k.kind_id, app))) continue;
      if (await aantalApparaten(q, k.kind_id, app) >= MAX_APPARATEN) continue;
      const token = nieuwToken(deps.rnd);
      await q('insert into public.apparaten(kind_id, token_hash, omschrijving) values ($1,$2,$3)', [k.kind_id, await sha256(token), APPNAAM_APPARAAT[app]]);
      sleutels[app] = { i: k.kind_id, t: token };
    }
    return { kind: k.kind_id, sleutels };
  });
  if (!r) { await mis(); throw new Fout('Deze koppelcode klopt niet of is verlopen. Vraag je ouder om een nieuwe code in het ouderportaal.'); }
  if (!Object.keys(r.sleutels).length) throw new Fout('Er staan nog geen vakken open, of er zijn al te veel apparaten gekoppeld. Vraag je ouder om te kijken in het ouderportaal.', 409);
  const kind = (await q('select bijnaam as naam, groep from public.kinderen where id = $1', [r.kind]))[0];
  await log(q, null, 'gekoppeld_alles', { n: Object.keys(r.sleutels).length });
  // de groep die de ouder koos: het startscherm vult hem dan zelf in (het kind hoeft hem niet opnieuw te kiezen)
  return { id: r.kind, naam: kind ? kind.naam : '', groep: kind && kind.groep ? kind.groep : '', sleutels: r.sleutels };
}

// Een gekoppeld apparaat vraagt bij het openen of er vakken bij zijn gekomen (bijv. de ouder stapte over naar Compleet, Sander 15-12).
// Het stuurt één sleutel die het al heeft ({i, t}) en welke vakken het al heeft; het krijgt een sleutel voor elk vak dat nu open is en nog ontbrak.
// Hooguit 20 keer per uur per kind, zodat een app die steeds opnieuw vraagt niet alle apparaatplekken opmaakt.
async function vakkenBij(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  const s = d.sleutel || {}, heeft = Array.isArray(d.heeft) ? d.heeft.filter(a => KOPPEL_APPS.includes(a)) : [];
  const a = (await q('select kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(s.t || ''))]))[0];
  if (!a || a.ingetrokken || a.kind_id !== String(s.i || '')) { await noteer(q, 'koppel:' + ip(req)); throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401); }
  const ouder = (await q('select ouder_id, groep, groep_schooljaar from public.kinderen where id = $1', [a.kind_id]))[0];
  if (!ouder) throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401);
  /* de groep gaat altijd mee: het startscherm toont wat de ouder instelde (of wat er op 1 augustus vanzelf bij kwam) */
  const groep = { groep: ouder.groep, kiesKlas: await moetKlasKiezen(q, deps, ouder) };
  const open = [];
  for (const app of KOPPEL_APPS) if (!heeft.includes(app) && await openVoorKind(q, deps, a.kind_id, app)) open.push(app);
  if (!open.length) return { sleutels: {}, ...groep };
  await rem(q, 'vakkenbij:' + a.kind_id, 20, 60);
  const sleutels = {};
  for (const app of open) {
    if (await aantalApparaten(q, a.kind_id, app) >= MAX_APPARATEN) continue;
    const token = nieuwToken(deps.rnd);
    await q('insert into public.apparaten(kind_id, token_hash, omschrijving) values ($1,$2,$3)', [a.kind_id, await sha256(token), APPNAAM_APPARAAT[app]]);
    sleutels[app] = { i: a.kind_id, t: token };
  }
  if (Object.keys(sleutels).length) await log(q, null, 'vakken_bij', { n: Object.keys(sleutels).length });
  return { sleutels, ...groep };
}

// Groep 8 in een vorig schooljaar: het kind gaat naar de middelbare school. De app vraagt dan één keer vmbo, havo of vwo (Sander 25-12).
async function moetKlasKiezen(q, deps, kind) {
  if (kind.groep !== 'groep 8') return false;
  const nu = deps.nu ? deps.nu() : new Date();
  const sj = (await q('select prive.schooljaar($1::timestamptz) as j', [nu.toISOString()]))[0].j;
  return Number(kind.groep_schooljaar) < Number(sj);
}
async function klasKeuze(deps, req, d) {
  const q = deps.db.q;
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  const s = d.sleutel || {}, keuze = String(d.keuze || '');
  if (!['vmbo', 'havo', 'vwo'].includes(keuze)) throw new Fout('Kies vmbo, havo of vwo.');
  const a = (await q('select kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(s.t || ''))]))[0];
  if (!a || a.ingetrokken || a.kind_id !== String(s.i || '')) { await noteer(q, 'koppel:' + ip(req)); throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401); }
  const kind = (await q('select groep, groep_schooljaar from public.kinderen where id = $1', [a.kind_id]))[0];
  if (!kind || !(await moetKlasKiezen(q, deps, kind))) return { groep: kind ? kind.groep : '' };   /* alleen de overstap na groep 8; daarna past alleen de ouder de groep aan */
  const nu = deps.nu ? deps.nu() : new Date();
  await q(`update public.kinderen set groep = $2, groep_schooljaar = prive.schooljaar($3::timestamptz)
           where id = $1 and groep = 'groep 8'`, [a.kind_id, 'klas 1 ' + keuze, nu.toISOString()]);
  await log(q, null, 'klas_gekozen', { keuze });
  return { groep: 'klas 1 ' + keuze };
}

// demopagina voor scholen: werkt deze democode nog? Alleen lezen, er wordt niets gekoppeld of geteld.
// Zelfde rem als koppelen: een onbekende code telt als mislukte poging (geen codes raden).
async function democheck(deps, req, d) {
  const q = deps.db.q, code = normaliseerKoppelcode(d.code);
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  const r = code.length === 8 ? (await q('select verloopt, gebruikt from prive.democodes where code_hash = $1', [await sha256(code)]))[0] : null;
  if (!r) { await noteer(q, 'koppel:' + ip(req)); return { geldig: false }; }
  const tot = new Date(r.verloopt), geldig = tot > deps.nu() && r.gebruikt < MAX_DEMO_APPARATEN;
  return { geldig, dagen: geldig ? Math.ceil((tot - deps.nu()) / 864e5) : 0 };
}

// democode van een school: elk apparaat krijgt een eigen proefleerling "Demo" in het demo-account, in elk vak
async function demoKoppel(deps, app, hash, token) {
  return deps.db.tx(async q => {
    const dc = (await q('update prive.democodes set gebruikt = gebruikt + 1 where code_hash = $1 and verloopt > $2 and gebruikt < $3 returning ouder_id',
      [hash, deps.nu().toISOString(), MAX_DEMO_APPARATEN]))[0];
    if (!dc) return null;
    const kind = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Demo', 'groep 6') returning id, bijnaam as naam, groep, leessteun, rekensteun, spreken", [dc.ouder_id]))[0];
    await q('insert into public.apparaten(kind_id, token_hash, omschrijving) values ($1,$2,$3)', [kind.id, await sha256(token), APPNAAM_APPARAAT[app]]);
    await log(q, null, 'gekoppeld_demo', { app });
    return { id: kind.id, code: token, naam: kind.naam, klas: kind.groep, staat: null, toegang: await toegangOuder(q, deps, dc.ouder_id, app), steun: steunVan(kind), demo: true, sv: 1 };
  });
}

// Demoklas (promotiepakket ronde 2, Sander 14-12): een schoolleider met een democode ziet de proefleerlingen van die
// code terug in het docentdashboard. Alleen de oefenstand van de kinderen "Demo" in het demo-account, genummerd, geen
// namen of apparaten. Een verlopen of onbekende code geeft niets; mislukte pogingen tellen voor dezelfde rem als koppelen.
const DEMO_KLAS_MAX = 40;
// Alleen getallen naar de demoklas: id, naam en sleutels van het apparaat gaan er af.
function zonderHerkenning(staat) {
  const s = (staat && typeof staat === 'object') ? { ...staat } : {};
  for (const k of ['id', 'naam', 'token', 'sleutel', 'code', 'ouder', 'ouder_id', 'kind_id']) delete s[k];
  // getypte antwoorden in de foutenbank (gegeven) gaan er ook af: de demoklas toont alleen getallen
  if (s.fb && typeof s.fb === 'object') s.fb = Object.fromEntries(Object.entries(s.fb).map(([k, f]) => {
    if (!f || typeof f !== 'object') return [k, f];
    const { gegeven, ...rest } = f; return [k, rest];
  }));
  return s;
}
async function demoKlas(deps, req, app, d) {
  const q = deps.db.q, code = normaliseerKoppelcode(d.democode);
  await remVol(q, 'koppel:' + ip(req), KOPPEL_REM, 15);
  const dc = code.length === 8 ? (await q('select ouder_id, verloopt from prive.democodes where code_hash = $1 and verloopt > $2', [await sha256(code), deps.nu().toISOString()]))[0] : null;
  if (!dc) { await noteer(q, 'koppel:' + ip(req)); throw new Fout('Deze democode klopt niet of is verlopen.', 404); }
  const rijen = await q(`select v.staat from public.kinderen k join public.voortgang v on v.kind_id = k.id and v.app = $2
                         where k.ouder_id = $1 and k.bijnaam = 'Demo' order by k.aangemaakt desc limit ${DEMO_KLAS_MAX}`, [dc.ouder_id, app]);
  return { klas: 'Demoklas', tot: +new Date(dc.verloopt), leerlingen: rijen.reverse().map((r, i) => ({ nr: i + 1, staat: zonderHerkenning(r.staat) })) };
}

// Dyslexie- en dyscalculiemodus: twee neutrale schakelaars die de ouder in het portaal zet (geen reden, geen verklaring).
const steunVan = k => ({ lezen: !!(k && k.leessteun), rekenen: !!(k && k.rekensteun), spreken: !!(k && k.spreken) });   // spreken: hardop spreken bij Engels (standaard uit)

async function sync(deps, app, d) {
  const q = deps.db.q;
  const apparaat = (await q('select id, kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(d.code || ''))]))[0];
  if (!apparaat || apparaat.kind_id !== d.id) throw new Fout('Dit apparaat is niet (meer) gekoppeld. Vraag je ouder om een nieuwe koppelcode.', 401);
  if (apparaat.ingetrokken) throw new Fout('Dit apparaat is ontkoppeld door je ouder.', 401);
  const t = await toegangVanKind(q, deps, apparaat.kind_id, app);
  await q('update public.apparaten set laatst_gezien = now() where id = $1', [apparaat.id]);
  // zonder toegang slaan we niets op; de app bewaart alles en verstuurt het weer zodra het abonnement loopt
  if (!t.ok) return { toegang: t, staat: null, verwerkt: [], sv: 1 };
  const kind = (await q('select bijnaam as naam, groep, leessteun, rekensteun, spreken from public.kinderen where id = $1', [apparaat.kind_id]))[0];
  const steun = steunVan(kind);
  const events = Array.isArray(d.events) ? d.events.slice(0, MAX_EVENTS) : [];
  return deps.db.tx(async q => {
    const rij = (await q('select staat from public.voortgang where kind_id = $1 and app = $2 for update', [apparaat.kind_id, app]))[0];
    const oud = rij ? rij.staat : null;
    let terug = null;
    if (d.staat && typeof d.staat === 'object' && !Array.isArray(d.staat)) {
      // oude gedeelde apparaatnummers per account omzetten vóór het samenvoegen (en dus vóór de grens van 8 apparaten)
      const binnen = await hernoemTpa(schoonStaat(d.staat), apparaat.kind_id, deps.cfg && deps.cfg.emailSleutel);
      const klasApp = binnen.klas;   /* groep die het apparaat nu toont; wijkt die af van de groep die de ouder instelde, dan krijgt de app de staat terug */
      const oudOm = oud ? await hernoemTpa(JSON.parse(JSON.stringify(oud)), apparaat.kind_id, deps.cfg && deps.cfg.emailSleutel) : null;
      // ook na het samenvoegen schoonmaken: een naam die al in de oude staat stond, gaat er zo bij de eerste sync uit
      const nieuw = schoonStaat(oudOm ? mergeStaat(oudOm, binnen) : binnen);
      // groep beheert de ouder; de bijnaam staat alleen in public.kinderen en gaat mee in het antwoord, niet in de staat
      Object.assign(nieuw, { id: apparaat.kind_id, klas: kind.groep });
      // toestemming van de ouder voor een nieuwe instaptoets: alleen de server schrijft hem, en hij vervalt met de volgende toets
      if (oud && oud.instapVrij && instapToegestaan(Object.assign({}, nieuw, { instapVrij: oud.instapVrij }))) nieuw.instapVrij = +oud.instapVrij;
      const tekst = JSON.stringify(nieuw);
      if (tekst.length > MAX_STAAT_BYTES) throw new Fout('De opgeslagen voortgang is te groot.', 413);
      if (!oud || tekst !== JSON.stringify(oud)) {
        await q(`insert into public.voortgang(kind_id, app, staat, upd, bijgewerkt) values ($1,$2,$3,$4,now())
                 on conflict (kind_id, app) do update set staat = excluded.staat, upd = excluded.upd, bijgewerkt = now()`, [apparaat.kind_id, app, tekst, Math.floor(+nieuw.upd || 0)]);
      }
      Object.assign(binnen, { id: apparaat.kind_id, naam: kind.naam, klas: kind.groep, upd: nieuw.upd });
      const voorApp = Object.assign({}, nieuw, { naam: kind.naam });
      if (JSON.stringify(voorApp) !== JSON.stringify(binnen) || klasApp !== kind.groep) terug = voorApp;
    } else if (!oud) {
      return { toegang: t, staat: null, vraagStaat: true, verwerkt: [], steun, sv: 1 };
    }
    // leerlingdossier: de kleine samenvatting van dit vak (alleen getallen) apart bewaren voor het portaal en de app
    const vak = schoonVak(d.vak);
    if (vak) await q('update public.voortgang set vak = $3 where kind_id = $1 and app = $2', [apparaat.kind_id, app, JSON.stringify(vak)]);
    // voortgang per week voor het ouderplatform: de laatste stand van deze week (maandag in Nederlandse tijd), alleen thuiskinderen
    if (vak) await q(`insert into public.kind_week(kind_id, app, week, n, p) values ($1, $2, date_trunc('week', (now() at time zone 'Europe/Amsterdam'))::date, $3, $4)
      on conflict (kind_id, app, week) do update set n = excluded.n, p = excluded.p`, [apparaat.kind_id, app, vak.n, vak.p ?? 0]);
    const verwerkt = [];
    for (let e of events) {
      if (!e || typeof e !== 'object' || typeof e.eid !== 'string' || e.eid.length > 64) continue;
      /* Slimme Start meten: alleen vier velden, anders niet bewaren (privacy 19). Alleen hier, bij thuisaccounts; scholen bewaren 'slim' niet */
      if (e.t === 'slim') {
        /* geen tijdstip bewaren (privacy 19): de eid van de app bevat het moment, dus een hash als sleutel, data zonder eid, en alleen de dag */
        const s = slimEvent(e); if (s) await q("insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1,$2,$3,$4, date_trunc('day', now())) on conflict do nothing",
          [apparaat.kind_id, app, 's' + (await sha256(e.eid)).slice(0, 24), JSON.stringify({ t: s.t, vak: s.vak, deel: s.deel, min: s.min })]);
        verwerkt.push(e.eid); continue;
      }
      const tekst = JSON.stringify(schoonEvent(e)); if (tekst.length > MAX_EVENT_BYTES) { verwerkt.push(e.eid); continue; }
      await q('insert into public.leer_events(kind_id, app, eid, data) values ($1,$2,$3,$4) on conflict do nothing', [apparaat.kind_id, app, e.eid, tekst]);
      verwerkt.push(e.eid);
    }
    return { toegang: t, staat: terug, klas: kind.groep, verwerkt, steun, sv: 1 };   /* klas altijd mee: een groep die de ouder aanpast, staat meteen op het apparaat (melding BL 25-12) */
  });
}

// Leerlingdossier voor de app: van elk vak waarin dit kind oefent de kleine samenvatting (alleen getallen).
// Zo ziet het startscherm alle vakken, ook op een nieuw apparaat. Werkt met het apparaattoken van één vak.
async function dossierKind(deps, d) {
  const q = deps.db.q;
  const apparaat = (await q('select kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(d.code || ''))]))[0];
  if (!apparaat || apparaat.kind_id !== d.id || apparaat.ingetrokken) throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401);
  const rijen = await q('select app, vak, bijgewerkt from public.voortgang where kind_id = $1 and vak is not null', [apparaat.kind_id]);
  return { vakken: Object.fromEntries(rijen.map(r => [r.app, Object.assign({}, r.vak, { t: +new Date(r.bijgewerkt) })])), sv: 1 };
}

// Welke opgaven de apps niet meer aanbieden (twijfelvragen) en welke vaker. Alleen voor gekoppelde apparaten;
// de uitkomst bevat geen persoonsgegevens. Hooguit eens per 6 uur per app opnieuw berekend.
const SJ_CACHE = new Map();
async function sjablonen(deps, app, d) {
  const q = deps.db.q;
  const apparaat = (await q('select kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(d.code || ''))]))[0];
  if (!apparaat || apparaat.kind_id !== d.id || apparaat.ingetrokken) throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401);
  const nu = +deps.nu(), c = SJ_CACHE.get(app);
  if (c && nu - c.t < 6 * 36e5) return c.lijst;
  const lijst = { ...sjabloonLijst(await q(statsSql('$1'), [app]), await q(meldSql('$1'), [app]), await q(vraagSql('$1'), [app])), sv: 1 };
  SJ_CACHE.set(app, { t: nu, lijst });
  return lijst;
}

// ---------------------------------------------------------------------------
// 2b. woordjes: foto van een woordenlijst laten lezen (alleen gekoppelde apparaten met Woordjes in het abonnement)
// ---------------------------------------------------------------------------
export const LEES_PER_DAG = 40;            // per kind; ruim genoeg voor een week vol lijsten
export const LEES_ALLE_PER_DAG = 3000;     // noodrem op de kosten
export function woordjesHandler(deps) {
  return req => veilig(req, deps, async () => {
    const d = await leesJson(req, 2_200_000);
    if (d.actie !== 'lees') throw new Fout('Onbekende actie');
    const q = deps.db.q;
    const apparaat = (await q('select id, kind_id, ingetrokken from public.apparaten where token_hash = $1', [await sha256(String(d.code || ''))]))[0];
    if (!apparaat || apparaat.kind_id !== d.id || apparaat.ingetrokken) throw new Fout('Dit apparaat is niet (meer) gekoppeld.', 401);
    const t = await toegangVanKind(q, deps, apparaat.kind_id, 'woordjes');
    if (!t.ok) throw new Fout('Woordjes op Niveau zit (nu) niet in het abonnement.', 402);
    const fout = controleerFoto(d); if (fout) throw new Fout(fout);
    await rem(q, 'lees:' + apparaat.kind_id, LEES_PER_DAG, 24 * 60);
    await rem(q, 'lees:alle', LEES_ALLE_PER_DAG, 24 * 60);
    const r = schoonAntwoord(await deps.leesFoto({ base64: d.foto, type: d.type, taal: d.taal }));
    return { paren: r.paren, titel: r.titel, taal: d.taal };
  });
}

// ---------------------------------------------------------------------------
// 3. mollie-webhook
// ---------------------------------------------------------------------------
// Mollie stuurt alleen een id. We vertrouwen niets uit het bericht zelf: de status halen we altijd op bij Mollie.
export function webhookHandler(deps) {
  return async req => {
    if (req.method !== 'POST') return new Response('', { status: 405 });
    let id = '';
    try { id = new URLSearchParams(await req.text()).get('id') || ''; } catch (e) { /* leeg */ }
    if (!/^tr_[A-Za-z0-9]{6,40}$/.test(id)) return new Response('', { status: 200 });   // niets voor ons; niet laten herhalen
    try { await verwerkBetaling(deps, id); return new Response('', { status: 200 }); }
    catch (e) {
      if (e.status === 404) return new Response('', { status: 200 });
      console.error(e); return new Response('', { status: 500 });                       // Mollie probeert het later opnieuw
    }
  };
}

export async function verwerkBetaling(deps, id) {
  const p = await deps.mollie.betaling(id);
  const nu = deps.nu();
  if (p.metadata && p.metadata.soort === 'cadeau') return cadeauVerwerken(deps, p);
  if (p.metadata && p.metadata.soort === 'pabo') return paboVerwerken(deps, p);
  if (p.metadata && p.metadata.soort === 'aankoop') return aankoopVerwerken(deps, p);
  if (p.metadata && p.metadata.soort === 'bijbetaling') return bijbetalingVerwerken(deps, p);
  if (p.sequenceType === 'first' || (p.metadata && p.metadata.ouder && !p.subscriptionId)) return eersteBetaling(deps, p, nu);
  if (p.subscriptionId) return termijnBetaling(deps, p, nu);
}

async function eersteBetaling(deps, p, nu) {
  const m = p.metadata || {};
  const plan = tarief(m.pakket || 'combi', m.plan, 1, m.extra);
  if (!plan) return;
  return deps.db.tx(async q => {
    const rij = (await q('select * from public.betalingen where mollie_id = $1 for update', [p.id]))[0];
    if (!rij || rij.ouder_id !== m.ouder) return;                                       // niet door ons gestart
    const ouder = (await q('select * from public.ouders where id = $1', [rij.ouder_id]))[0];
    if (!ouder || ouder.mollie_klant !== p.customerId) return;
    const verwacht = rij.soort === 'proef' ? PROEF.bedrag : Number(rij.bedrag).toFixed(2);   // het bedrag waarmee wij de betaling maakten
    if (!p.amount || p.amount.currency !== 'EUR' || p.amount.value !== verwacht) { await log(q, rij.ouder_id, 'bedrag_klopt_niet', { betaling: p.id }); return; }
    await q('update public.betalingen set status = $2, betaald_op = $3 where mollie_id = $1', [p.id, p.status, p.paidAt || null]);
    if (rij.verwerkt) return;                                                              // al eerder afgehandeld
    if (p.status === 'paid') {
      // twee betaallinks geopend en allebei betaald: geen tweede abonnement; de tweede gaat vanzelf terug
      const lopend = (await q("select 1 from public.abonnementen where ouder_id = $1 and mollie_abonnement is not null and status in ('proef','actief','achterstand')", [rij.ouder_id]))[0];
      if (lopend) {
        await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
        await log(q, rij.ouder_id, 'dubbel_betaald_terugbetalen', { betaling: p.id, bedrag: p.amount.value });
        await betaalTerug(deps, q, Object.assign({}, rij, { bedrag: p.amount.value }), centen(p.amount.value), 'dubbel betaald');
        return;
      }
      // opnieuw beginnen terwijl een opgezegde periode nog loopt: de nieuwe periode sluit daarop aan
      const oud = (await q('select betaald_tot from public.abonnementen where ouder_id = $1', [rij.ouder_id]))[0];
      const basis = new Date(Math.max(+nu, oud && oud.betaald_tot ? +new Date(oud.betaald_tot) : 0));
      // één proefweek per bankrekening: had deze rekening al een proef, dan begint het abonnement meteen (eerste incasso vandaag)
      let proef = rij.soort === 'proef';
      const rekening = proef && p.details && p.details.consumerAccount ? String(p.details.consumerAccount).toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
      if (rekening) {
        const h = await hmac(deps.cfg.emailSleutel, 'rekening:' + rekening);
        if ((await q('select 1 from prive.proef_rekeningen where hash = $1', [h])).length) { proef = false; await log(q, rij.ouder_id, 'proef_al_gehad_rekening', {}); }
        else await q('insert into prive.proef_rekeningen(hash) values ($1) on conflict do nothing', [h]);
      }
      const tot = rij.soort === 'proef' ? (proef ? plusDagen(basis, PROEF.dagen) : basis) : plusMaanden(basis, plan.maanden);
      // de incasso's rekenen met het aantal kinderen van nu (met gezinskorting); verandert dat later, dan past gezinsprijsBijwerken het aan
      const nuTarief = tarief(plan.pakket, m.plan, await aantalKinderen(q, rij.ouder_id), plan.extra);
      const ab = await deps.mollie.maakAbonnement(p.customerId, {
        amount: { currency: 'EUR', value: nuTarief.bedrag },
        interval: plan.interval,
        startDate: datumNL(tot),
        description: `${plan.pakketNaam} ${plan.naam}`,
        mandateId: p.mandateId || undefined,
        webhookUrl: deps.cfg.webhookUrl,
        metadata: { ouder: rij.ouder_id, pakket: plan.pakket, plan: m.plan, extra: plan.extra.join(',') },
      }, 'abonnement-' + p.id);
      await q(`update public.abonnementen set plan = $2, pakket = $8, status = $3, proef_eind = $4, betaald_tot = $5, mandaat = $6,
               mollie_abonnement = $7, bedrag = $9, extra = string_to_array($10, ',')::text[], opgezegd_op = null, wijziging = null, bijgewerkt = now() where ouder_id = $1`,
        [rij.ouder_id, m.plan, proef ? 'proef' : 'actief', proef ? tot.toISOString() : null, tot.toISOString(), p.mandateId || null, ab.id, plan.pakket, nuTarief.bedrag, plan.extra.join(',')]);
      if (rij.soort === 'proef') await q('update public.ouders set proef_gebruikt = true where id = $1', [rij.ouder_id]);
      await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
      await log(q, rij.ouder_id, 'betaald', { soort: rij.soort, pakket: plan.pakket, extra: plan.extra, plan: m.plan, tot: tot.toISOString() });
    } else if (['failed', 'canceled', 'expired'].includes(p.status)) {
      await q("update public.abonnementen set status = 'beeindigd', bijgewerkt = now() where ouder_id = $1 and status = 'wacht_op_betaling'", [rij.ouder_id]);
      await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
      await log(q, rij.ouder_id, 'betaling_mislukt', { status: p.status });
    }
  });
}

async function termijnBetaling(deps, p, nu) {
  return deps.db.tx(async q => {
    const ab = (await q('select * from public.abonnementen where mollie_abonnement = $1 for update', [p.subscriptionId]))[0];
    if (!ab) {
      // het account is verwijderd terwijl deze incasso al onderweg was: alles terug, er is niets meer om voor te betalen
      const terug = p.amountRefunded ? parseFloat(p.amountRefunded.value) : 0;
      const weg = !(await q('select 1 from public.ouders where mollie_klant = $1', [p.customerId])).length;
      if (weg && p.status === 'paid' && p.amount && terug === 0 && !(p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0)) {
        await deps.mollie.terugbetalen(p.id, p.amount.value, 'Op Niveau: account verwijderd', 'terug-verwijderd-' + p.id);
        await q("update public.betalingen set terugbetaald = bedrag where mollie_id = $1 and ouder_id is null", [p.id]);
        await log(q, null, 'terugbetaald_na_verwijderen', { betaling: p.id, bedrag: p.amount.value });
      }
      return;
    }
    const ouder = (await q('select mollie_klant from public.ouders where id = $1', [ab.ouder_id]))[0];
    if (!ouder || ouder.mollie_klant !== p.customerId) return;
    // een wijziging (andere termijn of een app eraf) gaat in met deze afschrijving
    const v = volgendVan(ab), plan = tarief(v.pakket, v.plan);
    // het bedrag hangt af van het aantal kinderen (gezinskorting); het moet een van de bedragen van dit pakket zijn
    // een vak erbij terwijl deze incasso al onderweg was: dan heeft hij nog het bedrag van het kleinere pakket
    const kan = Object.keys(PAKKETTEN).flatMap(k => mogelijkeBedragen(k, v.plan).concat(mogelijkeBedragen(k, ab.plan)));
    if (!p.amount || p.amount.currency !== 'EUR' || !kan.includes(p.amount.value)) { await log(q, ab.ouder_id, 'bedrag_klopt_niet', { betaling: p.id }); return; }
    const bestaand = (await q('select * from public.betalingen where mollie_id = $1', [p.id]))[0];
    if (!bestaand) await q("insert into public.betalingen(mollie_id, ouder_id, soort, plan, bedrag, status, betaald_op) values ($1,$2,'termijn',$3,$4,$5,$6)", [p.id, ab.ouder_id, v.plan, p.amount.value, p.status, p.paidAt || null]);
    else await q('update public.betalingen set status = $2, betaald_op = $3 where mollie_id = $1', [p.id, p.status, p.paidAt || null]);
    const teruggeboekt = p.amountChargedBack && parseFloat(p.amountChargedBack.value) > 0;
    if (teruggeboekt) {
      // ouder heeft de incasso teruggeboekt: toegang stopt (met de gewone coulance), Mollie stopt de incasso's niet vanzelf
      await q("update public.abonnementen set status = 'achterstand', betaald_tot = least(betaald_tot, now()), bijgewerkt = now() where ouder_id = $1", [ab.ouder_id]);
      await log(q, ab.ouder_id, 'teruggeboekt', { betaling: p.id });
      return;
    }
    if (bestaand && bestaand.verwerkt) return;
    if (p.status === 'paid' && ab.status === 'beeindigd') {
      // een incasso die nog onderweg was toen de ouder herriep: helemaal terug, de toegang blijft dicht
      const rij = (await q('select * from public.betalingen where mollie_id = $1', [p.id]))[0];
      await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
      await betaalTerug(deps, q, rij, centen(rij.bedrag), 'incasso na beeindigen');
      return;
    }
    if (p.status === 'paid') {
      // de incassodatum ligt vast bij Mollie; de nieuwe periode sluit aan op de vorige, ook als de incasso een paar dagen duurt
      const basis = ab.betaald_tot ? new Date(ab.betaald_tot) : nu;
      const tot = plusMaanden(basis, plan.maanden);
      const status = ab.status === 'opgezegd' ? 'opgezegd' : 'actief';
      await q("update public.abonnementen set status = $2, betaald_tot = $3, pakket = $4, extra = string_to_array($5, ',')::text[], plan = $6, wijziging = null, bijgewerkt = now() where ouder_id = $1",
        [ab.ouder_id, status, tot.toISOString(), v.pakket, v.extra.join(','), v.plan]);
      if (ab.wijziging) await log(q, ab.ouder_id, 'wijziging_ingegaan', { pakket: v.pakket, extra: v.extra, plan: v.plan });
      await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
      await log(q, ab.ouder_id, 'termijn_betaald', { tot: tot.toISOString() });
    } else if (p.status === 'failed') {
      if (ab.status !== 'opgezegd') await q("update public.abonnementen set status = 'achterstand', bijgewerkt = now() where ouder_id = $1", [ab.ouder_id]);
      await q('update public.betalingen set verwerkt = true where mollie_id = $1', [p.id]);
      await log(q, ab.ouder_id, 'termijn_mislukt', {});
    }
  });
}

// ---------------------------------------------------------------------------
// stem: voorlezen met de stem Aoede (Google Chirp 3 HD) in alle apps
// ---------------------------------------------------------------------------
// De app stuurt alleen de tekst van een zin en de taal: geen id, geen code, niets over het kind.
// Elke zin wordt één keer opgenomen en als mp3 bewaard; daarna krijgt iedereen hetzelfde bestand.
// Kostenrem: per dag hooguit STEM_TEKENS_PER_DAG nieuwe tekens (zo blijft het binnen het gratis deel van Google,
// 1 miljoen tekens per maand). Is de rem vol, dan worden alleen nieuwe zinnen niet opgenomen; zinnen die al bestaan
// blijven werken. De apps gebruiken nooit de stem van het apparaat (regel Sander, 12-12).
// Stemteller (14-12): { actie: 'stand' } geeft alleen totalen terug; { actie: 'bekend', s: [sleutels] } zegt welke zinnen er al zijn (tekens en zinnen in de laatste 24 uur en 30 dagen),
// voor de ochtendcheck. De tabel bevat geen tekst, geen IP en niets over het kind.
export const STEM_TEKENS_PER_DAG = 30000;
export const STEM_ZINNEN_PER_UUR = 600;
// Versneld inlezen (Sander 15-12): beide grenzen zijn tijdelijk op te hogen met de secrets STEM_TEKENS_PER_DAG en
// STEM_ZINNEN_PER_UUR (Supabase, Edge Functions). Zonder secret gelden de gratis waarden hierboven.
const stemGrens = cfg => +(cfg && cfg.stemPerDag) > 0 ? +cfg.stemPerDag : STEM_TEKENS_PER_DAG;
const stemPerUur = cfg => +(cfg && cfg.stemPerUur) > 0 ? +cfg.stemPerUur : STEM_ZINNEN_PER_UUR;
// Ruimte voor de kinderen (23-12-2026): het nachtelijke inlezen (tools/stem-inlezen.mjs, stuurt inlezen:true) stopt zodra er
// minder dan de helft van de daggrens over is. De totale grens blijft gelijk; wie inlezen:true weglaat, valt gewoon onder
// de gewone grens, dus het vlaggetje kan alleen minder ruimte geven, nooit meer.
export const STEM_KIND_DEEL = 0.5;
export const STEM_MAX_TEKENS = 300;
export const STEMMEN = { nl: 'nl-NL-Chirp3-HD-Aoede', en: 'en-GB-Chirp3-HD-Aoede' };
export function schoneZin(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
export async function stemSleutel(taal, t) { return (await sha256(taal + '|' + STEMMEN[taal] + '|' + t)).slice(0, 32); }
// testlinks van de apps (raw.githack.com) mogen de stem ook gebruiken: daar luistert Sander vóór iets live gaat
export const STEM_TEST_ORIGINS = ['https://raw.githack.com'];
// Voorleesopnames op GitHub Pages (Sander 31-12 en 1-1): een site mag hooguit 1 GB zijn, dus twee sites, verdeeld op het
// eerste teken van de sleutel. Moet gelijk blijven aan SITES in tools/stem-github.mjs. prive.stem.gh = staat al op GitHub.
export const STEM_SITES = [{ host: 'stem.op-niveau.nl', van: '0', tot: '7' }, { host: 'stem2.op-niveau.nl', van: '8', tot: 'f' }];
export function stemGhUrl(pad) { const k = String(pad).split('/').pop()[0]; const s = STEM_SITES.find(x => k >= x.van && k <= x.tot); return s ? 'https://' + s.host + '/' + pad : null; }
function naarBase64(b) { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
export function stemHandler(deps) {
  const d2 = Object.assign({}, deps, { cfg: Object.assign({}, deps.cfg, { origins: (deps.cfg.origins || []).concat(STEM_TEST_ORIGINS) }) });
  return req => veilig(req, d2, async () => {
    const d = await leesJson(req, 4000);
    if (d.actie === 'stand') {
      await rem(deps.db.q, 'stemstand:' + ip(req), 60, 60);
      const r = (await deps.db.q(`select coalesce(sum(tekens) filter (where gemaakt > now() - interval '1 day'), 0)::int as dag,
        count(*) filter (where gemaakt > now() - interval '1 day')::int as dagzinnen,
        coalesce(sum(tekens) filter (where gemaakt > now() - interval '30 days'), 0)::int as maand,
        count(*)::int as zinnen from prive.stem`))[0];
      return { dag: r.dag, dagzinnen: r.dagzinnen, grens: stemGrens(deps.cfg), over: Math.max(0, stemGrens(deps.cfg) - r.dag), maand: r.maand, zinnen: r.zinnen };
    }
    if (d.actie === 'bekend') {   // stemdekking meten: welke van deze zinnen zijn al opgenomen? Neemt zelf niets op.
      await rem(deps.db.q, 'stembekend:' + ip(req), 120, 60);
      const s = Array.isArray(d.s) ? d.s.filter(x => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x)).slice(0, 500) : [];
      const r = s.length ? await deps.db.q('select sleutel from prive.stem where sleutel = any($1::text[])', [s]) : [];
      return { bekend: r.map(x => x.sleutel) };
    }
    const taal = d.taal === 'en' ? 'en' : d.taal === 'nl' ? 'nl' : '';
    const t = schoneZin(d.t);
    if (!taal || !t || t.length > STEM_MAX_TEKENS || !/[\p{L}\p{N}]/u.test(t)) throw new Fout('Deze tekst lees ik niet voor.');
    const q = deps.db.q;
    // vluchtig (thread 19, 1-1-2027): tekst die een school of gebruiker zelf invult (nu de Woordjes van school in Engels).
    // Wel Aoede, maar niets bewaren: geen bestand, geen rij in prive.stem, geen tekst of sleutel in een log. Alleen het aantal
    // tekens telt mee voor de dagrem (prive.stem_vluchtig: dag + tekens). De opname gaat als data-url terug naar het apparaat.
    const vluchtig = d.vluchtig === true;
    const sleutel = vluchtig ? '' : await stemSleutel(taal, t), pad = vluchtig ? '' : taal + '/' + sleutel + '.mp3';
    if (!vluchtig) {
      const al = await q('select gh from prive.stem where sleutel = $1', [sleutel]);
      // op GitHub: de app krijgt ook de Supabase-url als reserve, voor als stem of stem2 niet laadt (keuring 16, 1-1-2027)
      // alleen een client die zegt dat hij met reserve omgaat (gh: 1) krijgt de GitHub-url; andere houden Supabase (keuring 16)
      if (al.length) return al[0].gh && d.gh === 1 && stemGhUrl(pad) ? { url: stemGhUrl(pad), reserve: deps.stemUrl(pad) } : { url: deps.stemUrl(pad) };
    }
    await rem(q, 'stem:' + ip(req), stemPerUur(deps.cfg), 60);   // nieuwe zinnen per apparaat/netwerk per uur
    const r = await q(`select (select coalesce(sum(tekens), 0) from prive.stem where gemaakt > now() - interval '1 day')
      + (select coalesce(sum(tekens), 0) from prive.stem_vluchtig where dag >= (now() - interval '1 day')::date) as n`);
    r[0].n = +r[0].n;
    const grens = d.inlezen === true ? Math.floor(stemGrens(deps.cfg) * (1 - STEM_KIND_DEEL)) : stemGrens(deps.cfg);
    if (r[0].n + t.length > grens) throw new Fout('vol', 429);
    const mp3 = await deps.spreek({ t, taal, stem: STEMMEN[taal] });   // gewoon tempo; de app speelt rustiger af voor jonge kinderen
    if (vluchtig) {
      await q(`insert into prive.stem_vluchtig (dag, tekens) values (current_date, $1)
        on conflict (dag) do update set tekens = prive.stem_vluchtig.tekens + excluded.tekens`, [t.length]);
      return { audio: 'data:audio/mpeg;base64,' + naarBase64(mp3) };
    }
    await deps.bewaarStem(pad, mp3);
    await q('insert into prive.stem (sleutel, taal, tekens) values ($1, $2, $3) on conflict (sleutel) do nothing', [sleutel, taal, t.length]);
    return { url: deps.stemUrl(pad) };
  });
}

// ---------------------------------------------------------------------------
// klaslijst: een leerkracht deelt de plekken van een overhoring met een klascode (Topo op Niveau)
// ---------------------------------------------------------------------------
// Zonder inloggen en zonder persoonsgegevens: alleen plek-id's, een titel en een datum. Op de server staat alleen de
// hash van de code. De code heeft 6 tekens zonder 0/O en 1/I/L (31^6 ≈ 887 miljoen mogelijkheden); raden wordt
// afgeremd per netwerk en in totaal, net als bij de schoolcodes.
export const KLASLIJST = { DAGEN: 30, MAX_PLEKKEN: 200, MAKEN_PER_ADRES: 10, MAKEN_ALLE: 500, FOUT_PER_ADRES: 40, FOUT_ALLE: 600, MASTER_FOUT: 5 };
// Klastoegang: een klascode die een klas zonder account alleen deze overhoring laat oefenen, tot en met de toetsdag.
// Alleen te maken (en dicht te zetten) met de master-code van Op Niveau. De server kent die code niet: hij controleert
// hem tegen dezelfde openbare PBKDF2-hash als master.js in de apps. Foute pogingen worden hard afgeremd.
export const KL_MASTER = { zout: '53f9cf2edac16f4de9305d71fdc2f092', rondes: 310000, hash: '41f70387e1bb11cb9e56b02b26b86c39e4dff6f9023a4f742132232142dabbea' };
export async function klMasterKlopt(code, m = KL_MASTER) {
  const c = String(code || '').trim().toLowerCase(); if (!c || c.length > 200) return false;
  const zout = new Uint8Array(m.zout.match(/../g).map(h => parseInt(h, 16)));
  const sleutel = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: zout, iterations: m.rondes }, sleutel, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, '0')).join('') === m.hash;
}
async function klMasterEis(q, adres, code, deps) {
  await remVol(q, 'klaslijst-master:' + adres, KLASLIJST.MASTER_FOUT, 60);
  await remVol(q, 'klaslijst-master:alle', KLASLIJST.MASTER_FOUT * 4, 60);
  if (await (deps.masterKlopt || klMasterKlopt)(code)) return;
  await noteer(q, 'klaslijst-master:' + adres); await noteer(q, 'klaslijst-master:alle');
  throw new Fout('Klastoegang kan alleen met de master-code.', 403);
}
// tot en met de toetsdag (Nederlandse tijd, ruim genomen): de dag na de toets om 01:00 UTC
export function klToegangTot(datum, nu) {
  const max = nu + KLASLIJST.DAGEN * 864e5;
  if (!datum) return new Date(max);
  const t = Date.parse(datum + 'T00:00:00Z') + 864e5 + 3600e3;
  if (!(t > nu)) throw new Fout('De toetsdatum is al geweest.');
  return new Date(Math.min(max, t));
}
const KL_ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function nieuweKlascode(rnd = crypto.getRandomValues.bind(crypto)) {
  const b = rnd(new Uint8Array(16)); let s = '';
  for (let i = 0; s.length < 6; i++) { if (i >= b.length) return nieuweKlascode(rnd); if (b[i] < 248) s += KL_ALFABET[b[i] % 31]; }
  return s;
}
export function normaliseerKlascode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export function klaslijstHandler(deps) {
  return req => veilig(req, deps, async () => {
    const d = await leesJson(req, 30_000);
    const q = deps.db.q, adres = ip(req), nu = +deps.nu();
    if (d.actie === 'lijst_maken') {
      const l = schoonOverhoring(d.lijst, KLASLIJST.MAX_PLEKKEN), toegang = d.toegang === true;
      if (toegang) await klMasterEis(q, adres, d.master, deps);
      await rem(q, 'klaslijst-maken:' + adres, KLASLIJST.MAKEN_PER_ADRES, 60);
      await rem(q, 'klaslijst-maken:alle', KLASLIJST.MAKEN_ALLE, 60);
      await q('delete from prive.klaslijsten where verloopt < $1', [new Date(nu).toISOString()]);
      const verloopt = toegang ? klToegangTot(l.datum, nu) : new Date(nu + KLASLIJST.DAGEN * 864e5);
      for (let poging = 0; poging < 5; poging++) {
        const code = nieuweKlascode(deps.rnd);
        const r = await q(`insert into prive.klaslijsten(hash, titel, datum, gebied, items, verloopt, toegang) values ($1,$2,$3,$4,$5,$6,$7)
                           on conflict (hash) do nothing returning hash`, [await sha256(code), l.naam, l.datum, l.gebied, l.items, verloopt.toISOString(), toegang]);
        if (r.length) return { code, verloopt: verloopt.toISOString(), toegang };
      }
      throw new Error('Geen vrije klascode gevonden');
    }
    if (d.actie === 'lijst_ophalen') {
      await remVol(q, 'klaslijst-fout:' + adres, KLASLIJST.FOUT_PER_ADRES, 15);
      await remVol(q, 'klaslijst-fout:alle', KLASLIJST.FOUT_ALLE, 15);
      const code = normaliseerKlascode(d.code);
      const rij = /^[A-Z2-9]{6}$/.test(code) ? (await q('select titel, datum, gebied, items, verloopt, toegang from prive.klaslijsten where hash = $1 and verloopt > $2', [await sha256(code), new Date(nu).toISOString()]))[0] : null;
      if (!rij) {
        await noteer(q, 'klaslijst-fout:' + adres); await noteer(q, 'klaslijst-fout:alle');
        throw new Fout('Deze klascode klopt niet of is verlopen. Vraag je juf of meester om de code.', 404);
      }
      return { lijst: { code, naam: rij.titel, datum: rij.datum, gebied: rij.gebied, items: rij.items, verloopt: new Date(rij.verloopt).toISOString(), toegang: !!rij.toegang } };
    }
    if (d.actie === 'lijst_sluiten') {
      await klMasterEis(q, adres, d.master, deps);
      const code = normaliseerKlascode(d.code);
      const r = /^[A-Z2-9]{6}$/.test(code) ? await q('update prive.klaslijsten set verloopt = $2 where hash = $1 and verloopt > $2 returning hash', [await sha256(code), new Date(nu).toISOString()]) : [];
      if (!r.length) throw new Fout('Deze klascode bestaat niet of is al dicht.', 404);
      return { dicht: true };
    }
    throw new Fout('Onbekende actie');
  });
}

// ---------------------------------------------------------------------------
// Bezoekersteller op-niveau.nl (Sander 14-12): per dag een teller per pagina en bron, verder niets.
// Geen cookie, geen IP-adres, geen browsergegevens. De bron is een kanaal uit ?van= of alleen de domeinnaam van de vorige site.
// ---------------------------------------------------------------------------
export const TELLER = { KANALEN: ['insta', 'instagram', 'tiktok', 'fb', 'facebook', 'linkedin', 'youtube', 'whatsapp', 'mail', 'google', 'kerst', 'nieuwjaar', 'school', 'flyer', 'app',
  // Pabo op Niveau (Sander 21-12): kanalen vergelijken, zoals verenigingen, opleidingen, roc's, Facebookgroepen en advertenties
  'pabo', 'vereniging', 'opleiding', 'roc', 'fbgroep', 'advertentie', 'uitslag',
  // nieuwjaarsactie (30-12): aanmeldingen uit de instaptoets en de gratis-boodschap apart tellen
  'instaptoets', 'gratis'], MAX_PER_RIJ: 1_000_000, DAGEN_BEWAREN: 400, DAGEN_OVERZICHT: 90 };
export function tellerPad(p) {
  let s = String(p || '/').split(/[?#]/)[0].toLowerCase().replace(/\/index\.html$/, '/');
  if (!s.startsWith('/')) s = '/' + s;
  if (!/^\/[a-z0-9/._-]{0,80}$/.test(s)) return null;
  // nooit een code als pad tellen (bv. een licentie- of koppelcode in /pabo/toegang/ab12-cd34): een stukje met letters
  // én meerdere cijfers telt niet, behalve gewone namen als groep-3, ty6, 2026 of index.html
  const codeAchtig = seg => /\d.*\d/.test(seg) && /[a-z]/.test(seg) && !/^[a-z]+(-[a-z]+)*-\d{1,4}(\.html)?$/.test(seg);
  return s.split('/').some(codeAchtig) ? null : s;
}
export function tellerBron(b) {
  const s = String(b || '').toLowerCase().trim();
  if (!s || s === 'direct') return 'direct';
  const van = /^van:([a-z]{2,12})$/.exec(s);
  if (van) return TELLER.KANALEN.includes(van[1]) ? 'van:' + (van[1] === 'instagram' ? 'insta' : van[1] === 'facebook' ? 'fb' : van[1]) : 'van:anders';
  const site = /^site:([a-z0-9.-]{3,80})$/.exec(s);
  if (!site) return null;
  const host = site[1].replace(/^www\./, '').replace(/^m\./, '');
  // doorklikken binnen op-niveau.nl telt niet als bron; de vaksites (rekenenopniveau.nl enz.) wel
  if (/(^|\.)op-niveau\.nl$/.test(host)) return 'direct';
  // zoekmachines en socials samennemen onder één naam
  if (/(^|\.)google\./.test(host)) return 'site:google';
  if (/(^|\.)bing\.com$/.test(host)) return 'site:bing';
  if (/(^|\.)duckduckgo\.com$/.test(host)) return 'site:duckduckgo';
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host)) return 'site:facebook';
  if (/(^|\.)instagram\.com$/.test(host)) return 'site:instagram';
  if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return 'site:linkedin';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'site:youtube';
  if (/(^|\.)tiktok\.com$/.test(host)) return 'site:tiktok';
  // alleen de geregistreerde domeinnaam (bv. voorbeeld.nl), nooit subdomeinen: daar kan een code of naam in staan
  const delen = host.split('.').filter(Boolean);
  if (delen.length < 2) return null;
  const n = delen.length > 2 && /^(co|com|org|net|ac|gov|edu)$/.test(delen[delen.length - 2]) && delen[delen.length - 1].length === 2 ? 3 : 2;
  return 'site:' + delen.slice(-n).join('.');
}
export function tellerHandler(deps) {
  return req => veilig(req, deps, async () => {
    // alleen vanaf op-niveau.nl zelf (een browser stuurt altijd een origin mee bij deze aanvraag)
    if (!req.headers.get('origin')) throw new Fout('Niet toegestaan', 403);
    const d = await leesJson(req, 2_000);
    if (d.actie === 'melding') return meldingAnoniem(deps, req, d);
    if (d.actie === 'pabo-tel') return paboTel(deps, req, d);
    if (d.actie === 'pabo-ijk') return paboIjk(deps, req, d);
    if (d.actie === 'pabo-slaagkans') return paboSlaagkans(deps, req, d);
    if (d.actie === 'pabo-groep') return paboGroep(deps, req, d);
    if (d.actie === 'pabo-groepstand') return paboGroepstand(deps, req, d);
    if (d.actie === 'pabo-groepweg') return paboGroepWeg(deps, req, d);
    if (d.actie === 'pabo-groepsoverzicht') return paboGroepsoverzicht(deps, req, d);
    if (d.actie !== 'tel') throw new Fout('Onbekende actie');
    const pad = tellerPad(d.p), bron = tellerBron(d.b);
    if (!pad || !bron) throw new Fout('Ongeldige aanvraag');
    const q = deps.db.q, dag = deps.nu().toISOString().slice(0, 10);
    await q(`insert into prive.bezoeken(dag, pad, bron, aantal) values ($1,$2,$3,1)
             on conflict (dag, pad, bron) do update set aantal = least(prive.bezoeken.aantal + 1, $4)`, [dag, pad, bron, TELLER.MAX_PER_RIJ]);
    // af en toe oude dagen opruimen (alleen tellers, maar toch niet langer bewaren dan nodig)
    if (deps.rnd ? deps.rnd() < 0.01 : Math.random() < 0.01) await q(`delete from prive.bezoeken where dag < $1::date - $2::int`, [dag, TELLER.DAGEN_BEWAREN]);
    return {};
  });
}
// Meldknop zonder koppeling (Sander 14-12-2026): "Klopt deze vraag niet?" werkt voor elk kind en elke ouder, ook in de
// demo en zonder account. Anoniem: geen account, geen IP-adres (alleen tijdelijk in de rem), geen tekstveld. De app stuurt
// alleen de vraag zoals hij die toonde en een vaste reden. Deze meldingen zetten nooit vanzelf een vraag uit; ze komen in
// het maandrapport (meldSql). Sinds 2-1-2027 melden ook gekoppelde apps alleen nog hier (expert-ict:4).
export const MELDING = { REDENEN: ['antwoord', 'meer', 'taal', 'onduidelijk', 'werkt', 'teken', 'uitleg', 'anders'], PER_ADRES: 30, ALLE: 1000, DAGEN_BEWAREN: 400 };
const kortTekst = (t, n) => { const s = String(t == null ? '' : t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); return s || null; };
async function meldingAnoniem(deps, req, d) {
  const q = deps.db.q;
  const app = String(d.app || ''), vc = String(d.vc || '').toLowerCase().replace(/[^0-9a-z._:-]/g, '_').slice(0, 43), reden = String(d.reden || '');
  if (!/^[a-z-]{3,20}$/.test(app) || !/^[a-z]{2}:[0-9a-z._:-]{1,40}$/.test(vc) || !MELDING.REDENEN.includes(reden)) throw new Fout('Ongeldige melding');
  // rem zonder IP-adres: per dag een andere, onleesbare code van het netwerk (keuring 16 MG-08, privacy 19)
  await rem(q, await dagRem(deps, req, 'melding'), MELDING.PER_ADRES, 60);
  await rem(q, 'melding:alle', MELDING.ALLE, 60);
  // getypt antwoord (25-12-2026): alleen bij "meer goede antwoorden", door de witte lijst van dat vak (meldGegeven),
  // zonder koppeling. Elke rij heeft alleen de datum (geen tijdstip) en een willekeurig id (geen volgnummer), zodat hij
  // niet via tijd of volgorde aan iets anders te koppelen is (ronde 3, keuring 16 + privacy 19). Ook geen vlag "van een
  // gekoppeld kind": daarmee waren losse woorden uit meerdere meldingen aan elkaar te koppelen (keuring R5-01).
  const vraag = kortTekst(d.vraag, 400), opties = kortTekst(d.opties, 400);
  const gegeven = reden === 'meer' && app !== 'rekenen' && typeof d.gegeven === 'string' ? meldGegeven(d.gegeven, vraag, opties, await meldLijst(app), app === 'engels') : null;
  // Melding altijd anoniem (2-1-2027, expert-ict:4, privacy 19): ook gekoppelde apps melden hier. Om een vraag vanzelf uit
  // te zetten zonder kindnummer: net = onleesbare netwerkcode van vandaag (dagsleutel, na hooguit 2 dagen gewist),
  // eerste = dit netwerk meldt deze vraag vandaag voor het eerst. Zie ITEM.MELD_NETTEN en ITEM.MELD_UNIEK in kwaliteit.js.
  const { dag, sleutel } = await dagSleutel(deps);
  const net = (await hmac(sleutel, 'meldnet:' + dag + ':' + ip(req))).slice(0, 16);
  await q(`update prive.meldingen set net = null where net is not null and tijd < current_date - 1`);
  const eerste = !(await q(`select 1 from prive.meldingen where app = $1 and vc = $2 and net = $3 and tijd = current_date limit 1`, [app, vc, net])).length;
  await q(`insert into prive.meldingen (app, vc, sj, ld, niv, reden, vraag, opties, gegeven, net, eerste, juist)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [app, vc, kortTekst(d.sj, 120), kortTekst(d.ld, 60), kortTekst(d.niv, 10), reden, vraag, opties, gegeven, net, eerste, kortTekst(d.juist, 120)]);
  // drempel gehaald? Dan vastleggen (prive.meld_uit): uit tot de dagcheck of de maandcontrole hem vrijgeeft (keuring 16).
  const t = (await q(`select count(distinct net) filter (where tijd = current_date)::int as netten,
      count(*) filter (where eerste and tijd >= current_date - 6)::int as uniek
    from prive.meldingen where app = $1 and vc = $2`, [app, vc]))[0];
  const uitReden = t.netten >= ITEM.MELD_NETTEN ? 'netten' : t.uniek >= ITEM.MELD_UNIEK ? 'uniek' : null;
  if (uitReden) await q(`insert into prive.meld_uit (app, vc, reden) values ($1, $2, $3) on conflict (app, vc) do nothing`, [app, vc, uitReden]);
  if (deps.rnd ? deps.rnd() < 0.01 : Math.random() < 0.01) {
    await q(`delete from prive.meldingen where tijd < current_date - $1::int`, [MELDING.DAGEN_BEWAREN]);
    await q(`update prive.meldingen set gegeven = null where gegeven is not null and tijd < current_date - 90`);
  }
  return {};
}
// Pabo op Niveau (grote ronde 22-12-2026, akkoord Sander): anonieme tellingen per vraag en ijking met echte uitslagen.
// De app stuurt per keer hooguit 40 antwoorden: alleen een vraagcode (onderdeel en een korte code van de vraag) en goed of fout.
// Bij de ijking alleen de toets, de gemiddelde score van de laatste (hooguit twee) proefexamens (per 5%) en geslaagd of niet.
// Geen account, apparaat-id, datum of tijdstip. Het IP-adres slaan we nooit op: de rem tegen misbruik bewaart alleen een
// onleesbare code (HMAC met een geheime sleutel en de datum), die na hooguit 2 dagen weg is (keuring 22-12: B1, G3).
export const PABO_TEL = { TOETSEN: ['rwt', 'ak', 'gs', 'nt'], PER_KEER: 40, PER_ADRES: 600, ALLE: 20000, MAX: 10_000_000, IJK_PER_ADRES: 40, IJK_ALLE: 2000, KANS_PER_ADRES: 120,
  MIN_SLAAGKANS: 200, MIN_VENSTER: 20, MIN_BEHEER_BAND: 10 };
const paboVraag = v => typeof v === 'string' && /^[0-9A-D](\.[0-9]{1,2}){1,2}:[a-z0-9]{1,12}$/.test(v) ? v : null;
// rem-sleutel zonder IP-adres: per dag een andere, onleesbare code van het netwerk. De sleutel daarvoor is een
// willekeurige dagsleutel die elke dag nieuw is en de volgende dag wordt weggegooid (prive.dagsleutels, ronde 3 privacy 19):
// zonder die sleutel is een rem-code achteraf niet meer terug te rekenen naar een IP-adres, ook niet met de vaste geheimen.
async function dagSleutel(deps) {
  const dag = deps.nu().toISOString().slice(0, 10);
  const nieuw = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
  const r = await deps.db.q(`insert into prive.dagsleutels (dag, sleutel) values ($1::date, $2)
    on conflict (dag) do update set dag = excluded.dag returning sleutel`, [dag, nieuw]);
  return { dag, sleutel: r[0].sleutel };
}
async function dagRem(deps, req, soort) {
  const { dag, sleutel } = await dagSleutel(deps);
  return soort + ':' + (await hmac(sleutel, 'rem:' + soort + ':' + dag + ':' + ip(req))).slice(0, 24);   // soort binnen de HMAC (keuring R4-07)
}
async function paboTel(deps, req, d) {
  const q = deps.db.q, toets = String(d.t || '');
  if (!PABO_TEL.TOETSEN.includes(toets) || !Array.isArray(d.r) || !d.r.length || d.r.length > PABO_TEL.PER_KEER) throw new Fout('Ongeldige aanvraag');
  const per = new Map();
  for (const x of d.r) {
    const v = Array.isArray(x) ? paboVraag(x[0]) : null;
    if (!v || (x[1] !== 0 && x[1] !== 1)) throw new Fout('Ongeldige aanvraag');
    const t = per.get(v) || [0, 0]; t[x[1] ? 0 : 1]++; per.set(v, t);
  }
  await rem(q, await dagRem(deps, req, 'pabotel'), PABO_TEL.PER_ADRES, 60);
  await rem(q, 'pabotel:alle', PABO_TEL.ALLE, 60);
  const vr = [...per.keys()], g = vr.map(v => per.get(v)[0]), f = vr.map(v => per.get(v)[1]);
  await q(`insert into prive.pabo_vraagtellingen(toets, vraag, goed, fout)
           select $1, v, g, f from unnest($2::text[], $3::int[], $4::int[]) as u(v, g, f)
           on conflict (toets, vraag) do update set goed = least(prive.pabo_vraagtellingen.goed + excluded.goed, $5),
                                                     fout = least(prive.pabo_vraagtellingen.fout + excluded.fout, $5), bijgewerkt = current_date`, [toets, vr, g, f, PABO_TEL.MAX]);
  return {};
}
async function paboIjk(deps, req, d) {
  const q = deps.db.q, toets = String(d.t || ''), band = Number(d.band), uitslag = d.uitslag;
  if (!PABO_TEL.TOETSEN.includes(toets) || !Number.isInteger(band) || band < 0 || band > 100 || band % 5 || !['geslaagd', 'niet'].includes(uitslag)) throw new Fout('Ongeldige aanvraag');
  await rem(q, await dagRem(deps, req, 'paboijk'), PABO_TEL.IJK_PER_ADRES, 60 * 24);
  await rem(q, 'paboijk:alle', PABO_TEL.IJK_ALLE, 60 * 24);
  await q(`insert into prive.pabo_ijking(toets, band, uitslag, aantal) values ($1,$2,$3,1)
           on conflict (toets, band, uitslag) do update set aantal = least(prive.pabo_ijking.aantal + 1, $4), bijgewerkt = current_date`, [toets, band, uitslag, PABO_TEL.MAX]);
  return {};
}
// Slaagkans per score, pas als er per toets minstens 200 uitslagen zijn. We geven nooit een losse band terug, alleen een
// venster van ±5% met minstens 20 uitslagen, en dan afgerond: het aantal op tientallen en de kans op tienden (keuring B6).
async function paboSlaagkans(deps, req, d) {
  const toets = String(d.t || '');
  if (!PABO_TEL.TOETSEN.includes(toets)) throw new Fout('Ongeldige aanvraag');
  await rem(deps.db.q, await dagRem(deps, req, 'pabokans'), PABO_TEL.KANS_PER_ADRES, 60);   // keuring N6
  const r = await deps.db.q(`select band::int as band, sum(case when uitslag = 'geslaagd' then aantal else 0 end)::int as geslaagd, sum(aantal)::int as n
                             from prive.pabo_ijking where toets = $1 group by band order by band`, [toets]);
  const n = r.reduce((s, x) => s + x.n, 0);
  if (n < PABO_TEL.MIN_SLAAGKANS) return { genoeg: false, n: Math.floor(n / 10) * 10 };
  const vensters = [];
  for (let b = 0; b <= 100; b += 5) {
    const x = r.filter(y => Math.abs(y.band - b) <= 5), m = x.reduce((s, y) => s + y.n, 0), g = x.reduce((s, y) => s + y.geslaagd, 0);
    if (m >= PABO_TEL.MIN_VENSTER) vensters.push({ band: b, n: Math.floor(m / 10) * 10, kans: Math.round(10 * g / m) / 10 });
  }
  return { genoeg: true, n: Math.floor(n / 10) * 10, vensters };
}
// beheer: moeilijkste vragen per toets (minstens 20 antwoorden) en de ijking, die pas vanaf 200 uitslagen per toets en
// alleen voor banden met minstens 10 uitslagen (keuring B2)
export async function beheerPaboTellingen(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const [vragen, totaal, ijk] = await Promise.all([
    q(`select toets, vraag, goed, fout, round(100.0 * goed / (goed + fout))::int as pct from prive.pabo_vraagtellingen
       where goed + fout >= 20 order by pct, goed + fout desc limit 60`),
    q(`select toets, count(*)::int as vragen, sum(goed + fout)::int as antwoorden from prive.pabo_vraagtellingen group by toets order by toets`),
    q(`select toets, band::int as band, sum(case when uitslag = 'geslaagd' then aantal else 0 end)::int as geslaagd, sum(aantal)::int as n
       from prive.pabo_ijking group by toets, band order by toets, band`),
  ]);
  const perToets = {}; ijk.forEach(x => { perToets[x.toets] = (perToets[x.toets] || 0) + x.n; });
  const ijking = ijk.filter(x => perToets[x.toets] >= PABO_TEL.MIN_SLAAGKANS && x.n >= PABO_TEL.MIN_BEHEER_BAND);
  const ijkingTotaal = Object.keys(perToets).sort().map(t => ({ toets: t, n: perToets[t] >= PABO_TEL.MIN_SLAAGKANS ? perToets[t] : null }));
  return { vragen, totaal, ijking, ijkingTotaal };
}
// Pabo op Niveau: groepsoverzicht voor opleidingen, zonder namen (grote ronde 22-12-2026, punt 5; keuringen 22-12 van thread 16).
// Keuze Sander 23-12 (na keuring ronde 3): de student stuurt per toets alleen dat hij daar oefent (instaptoets gedaan).
// Geen kleur, geen scores, geen proefexamens. De docent ziet per toets alleen hoeveel studenten de laatste 14 dagen
// oefenden, afgerond op tientallen, pas vanaf 20, en het overzicht wordt hooguit één keer per week opnieuw berekend. Een nieuwe student telt pas na 7 dagen mee. Codes en token staan alleen als HMAC in de database.
// Het IP-adres slaan we niet op. Limieten voor iedereen samen tellen pas na de controle per netwerk en code (keuring N5).
export const PABO_GROEP = { MIN: 20, DAGEN_BEWAREN: 30, WACHT_DAGEN: 7, ACTIEF_DAGEN: 14, VERVERS_DAGEN: 7, NIEUW_PER_DAG: 40,
  FOUT_PER_ADRES: 30, STAND_PER_ADRES: 300, CHECK_ALLE: 5000, STAND_PER_GROEP: 1500, STAND_ALLE: 30000, OVERZICHT_ALLE: 3000,
  TOETSEN: { rwt: 'Rekentoets (RWT)', ak: 'Aardrijkskunde', gs: 'Geschiedenis', nt: 'Natuur en techniek' } };
const paboGroepHash = (deps, c) => hmac(deps.cfg.emailSleutel, 'pabo-groep:' + normaliseerKoppelcode(c));
const paboDocentHash = (deps, c) => hmac(deps.cfg.emailSleutel, 'pabo-docent:' + normaliseerKoppelcode(c));
const paboStudentHash = (deps, st) => hmac(deps.cfg.emailSleutel, 'pabo-student:' + st);
// Alleen foute codes tellen in de rem per netwerk, zodat een hele klas achter één wifi wel kan meedoen (keuring G4).
async function paboGroepVan(deps, req, code, ookUit) {
  const q = deps.db.q, sleutel = await dagRem(deps, req, 'pabogroepfout');
  await remVol(q, sleutel, PABO_GROEP.FOUT_PER_ADRES, 60);
  const g = normaliseerKoppelcode(code).length === 8
    ? (await q(`select id, opleiding, groep, actief from prive.pabo_groepen where groep_hash = $1${ookUit ? '' : ' and actief'}`, [await paboGroepHash(deps, code)]))[0] : null;
  if (!g) { await noteer(q, sleutel); throw new Fout('Deze groepscode klopt niet.'); }
  return g;
}
async function paboGroep(deps, req, d) {
  const g = await paboGroepVan(deps, req, d.code);
  await rem(deps.db.q, 'pabogroep:alle', PABO_GROEP.CHECK_ALLE, 60);
  return { opleiding: g.opleiding, groep: g.groep };
}
async function paboGroepstand(deps, req, d) {
  const q = deps.db.q;
  const st = String(d.st || ''), s = d.s;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(st) || !s || typeof s !== 'object' || Array.isArray(s)) throw new Fout('Ongeldige aanvraag');
  const rijen = Object.entries(s);
  if (!rijen.length || rijen.length > 4) throw new Fout('Ongeldige aanvraag');
  for (const [t, x] of rijen) {
    if (!Object.prototype.hasOwnProperty.call(PABO_GROEP.TOETSEN, t) || !x || x.i !== true || Object.keys(x).length !== 1) throw new Fout('Ongeldige aanvraag');
  }
  await rem(q, await dagRem(deps, req, 'pabostand'), PABO_GROEP.STAND_PER_ADRES, 60);
  const g = await paboGroepVan(deps, req, d.code);
  await rem(q, 'pabostand:groep' + g.id, PABO_GROEP.STAND_PER_GROEP, 60);
  await rem(q, 'pabostand:alle', PABO_GROEP.STAND_ALLE, 60);
  const student = await paboStudentHash(deps, st), dag = deps.nu().toISOString().slice(0, 10);
  const bekend = (await q('select 1 from prive.pabo_groepstand where groep_id = $1 and student = $2 limit 1', [g.id, student])).length > 0;
  if (!bekend) {
    const nieuw = (await q('select count(distinct student)::int as n from prive.pabo_groepstand where groep_id = $1 and sinds = $2', [g.id, dag]))[0].n;
    if (nieuw >= PABO_GROEP.NIEUW_PER_DAG) throw new Fout('Vandaag hebben zich al heel veel studenten aangemeld bij deze groep. Probeer het morgen nog eens.');
  }
  for (const [t, x] of rijen) {
    await q(`insert into prive.pabo_groepstand(groep_id, student, toets, instap, dag, sinds)
             values ($1,$2,$3,true,$4, coalesce((select min(sinds) from prive.pabo_groepstand where groep_id = $1 and student = $2), $4::date))
             on conflict (groep_id, student, toets) do update set dag = excluded.dag`,
      [g.id, student, t, dag]);
  }
  return {};
}
// Stopt een student met delen, dan gaan zijn gegevens in die groep meteen weg, ook als de groep al is uitgezet (keuring G5).
async function paboGroepWeg(deps, req, d) {
  const q = deps.db.q, st = String(d.st || '');
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(st)) throw new Fout('Ongeldige aanvraag');
  await rem(q, await dagRem(deps, req, 'pabostand'), PABO_GROEP.STAND_PER_ADRES, 60);
  const g = await paboGroepVan(deps, req, d.code, true);
  await q('delete from prive.pabo_groepstand where groep_id = $1 and student = $2', [g.id, await paboStudentHash(deps, st)]);
  return { weg: true };
}
const tien = x => Math.round(x / 10) * 10;
// het overzicht zelf uitrekenen: per toets alleen het aantal actieve studenten, op tientallen, vanaf 20
function paboOverzichtVan(alleRijen, dag) {
  const terug = n => new Date(+new Date(dag) - n * 864e5).toISOString().slice(0, 10);
  const wacht = terug(PABO_GROEP.WACHT_DAGEN), actief = terug(PABO_GROEP.ACTIEF_DAGEN);
  const rijen = alleRijen.filter(r => r.sinds <= wacht && r.instap && r.dag >= actief);
  const toetsen = Object.keys(PABO_GROEP.TOETSEN).map(t => {
    const n = rijen.filter(x => x.toets === t).length;
    return n < PABO_GROEP.MIN ? { toets: t, genoeg: false } : { toets: t, genoeg: true, n: tien(n) };
  });
  return { toetsen, berekend: dag };
}
async function paboGroepsoverzicht(deps, req, d) {
  const q = deps.db.q, sleutel = await dagRem(deps, req, 'pabooverzichtfout');
  await remVol(q, sleutel, PABO_GROEP.FOUT_PER_ADRES, 60);
  const g = normaliseerKoppelcode(d.code).length === 8
    ? (await q('select id, opleiding, groep from prive.pabo_groepen where docent_hash = $1 and actief', [await paboDocentHash(deps, d.code)]))[0] : null;
  if (!g) { await noteer(q, sleutel); throw new Fout('Deze docentcode klopt niet.'); }
  await rem(q, 'pabooverzicht:alle', PABO_GROEP.OVERZICHT_ALLE, 60);
  const dag = deps.nu().toISOString().slice(0, 10);
  const vers = new Date(+new Date(dag) - PABO_GROEP.VERVERS_DAGEN * 864e5).toISOString().slice(0, 10);
  const oud = (await q('select berekend::text as berekend, data from prive.pabo_groepoverzicht where groep_id = $1', [g.id]))[0];
  let data = oud && oud.data;
  // hooguit één keer per week opnieuw berekend, zodat een verschil tussen twee keer kijken weinig zegt
  if (!oud || oud.berekend <= vers) {
    const rijen = await q(`select toets, instap, sinds::text as sinds, dag::text as dag from prive.pabo_groepstand where groep_id = $1 and dag >= $2::date - $3::int`,
      [g.id, dag, PABO_GROEP.DAGEN_BEWAREN]);
    data = paboOverzichtVan(rijen, dag);
    await q(`insert into prive.pabo_groepoverzicht(groep_id, dag, data, vingers, berekend) values ($1,$2,$3,'{}',$2)
             on conflict (groep_id) do update set dag = excluded.dag, data = excluded.data, vingers = '{}', berekend = excluded.berekend`, [g.id, dag, JSON.stringify(data)]);
  }
  return Object.assign({ opleiding: g.opleiding, groep: g.groep, min: PABO_GROEP.MIN, wacht: PABO_GROEP.WACHT_DAGEN, actief: PABO_GROEP.ACTIEF_DAGEN }, typeof data === 'string' ? JSON.parse(data) : data);
}
export async function beheerPaboGroepen(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const groepen = (await q(`select g.id, g.opleiding, g.groep, g.actief, g.aangemaakt::date::text as aangemaakt, count(distinct s.student)::int as studenten
    from prive.pabo_groepen g left join prive.pabo_groepstand s on s.groep_id = g.id group by g.id order by g.opleiding, g.groep`))
    .map(x => Object.assign(x, { studenten: x.studenten < 5 ? 'minder dan 5' : x.studenten }));
  return { groepen };
}
async function beheerPaboGroep(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  if (d.id != null) {
    const id = parseInt(d.id, 10), aan = d.actief !== false;
    await q('update prive.pabo_groepen set actief = $2, uit = case when $2 then null else current_date end where id = $1', [id, aan]);
    // uitzetten wist meteen alle standen en het overzicht van die groep (keuring G5)
    if (!aan) { await q('delete from prive.pabo_groepstand where groep_id = $1', [id]); await q('delete from prive.pabo_groepoverzicht where groep_id = $1', [id]); }
    await log(q, null, 'beheer_pabo_groep', { door: wie.id, id, actief: aan });
    return beheerPaboGroepen(deps, wie);
  }
  const opleiding = String(d.opleiding || '').trim().slice(0, 80), naam = String(d.naam || '').trim().slice(0, 60);
  if (opleiding.length < 2 || naam.length < 2 || /[<>"&]/.test(opleiding + naam)) throw new Fout('Vul de opleiding en de naam van de groep in (zonder < > " of &).');
  const groepscode = nieuweKoppelcode(), docentcode = nieuweKoppelcode();
  await q('insert into prive.pabo_groepen(opleiding, groep, groep_hash, docent_hash) values ($1,$2,$3,$4)', [opleiding, naam, await paboGroepHash(deps, groepscode), await paboDocentHash(deps, docentcode)]);
  await log(q, null, 'beheer_pabo_groep', { door: wie.id, nieuw: true });
  // de codes zijn maar één keer te zien: daarna staan ze alleen als HMAC in de database
  return Object.assign(await beheerPaboGroepen(deps, wie), { nieuw: { groepscode, docentcode } });
}
// beheer: getypte antwoorden bij "Er zijn meer goede antwoorden" (laatste 90 dagen). Alleen hier, achter
// tweestapsverificatie, en nooit in het openbare maandrapport (keuring 16 MG-02, privacy 19).
export const MELD_K = 3;
export async function beheerMeldGetypt(deps, wie) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  // k-anonimiteit (ronde 3, keuring 16 + privacy 19): een getypt antwoord tonen we pas als precies dat antwoord bij die
  // vraag minstens MELD_K keer los gemeld is; de rest alleen als aantal ("2 andere antwoorden, minder dan 3 keer").
  const rijen = await q(`with per as (
      select app, vc, gegeven, count(*)::int as n, max(tijd) as laatste from prive.meldingen
      where gegeven is not null and tijd > current_date - 90 group by app, vc, gegeven)
    select app, vc, (select max(m.vraag) from prive.meldingen m where m.app = per.app and m.vc = per.vc and m.gegeven is not null) as vraag,
      sum(n)::int as n,
      coalesce(array_agg(gegeven order by n desc, gegeven) filter (where n >= $1), '{}') as getypt,
      coalesce(array_agg(n order by n desc, gegeven) filter (where n >= $1), '{}') as keer,
      count(*) filter (where n < $1)::int as anders, max(laatste)::text as laatste
    from per group by app, vc order by max(laatste) desc, app, vc limit 300`, [MELD_K]);
  return { rijen, k: MELD_K };
}
// beheer: overzicht van de laatste 90 dagen (per dag, per pagina, per bron), of van één kalenderweek (maandag t/m zondag).
// Paden die met /klik/ beginnen zijn geen pagina's maar stappen en klikken (bijvoorbeeld /klik/aanmelden-open): die staan
// altijd allemaal in een eigen lijst en tellen niet mee als "pagina geopend" (wens 27, 29-12).
export async function beheerStatistiek(deps, wie, d) {
  const q = deps.db.q;
  await alleenBeheer(q, wie);
  const vandaag = deps.nu().toISOString().slice(0, 10);
  let van, tot, dagen = null, week = null;
  if (d.week !== undefined && d.week !== null && d.week !== '') {
    week = Math.min(12, Math.max(0, parseInt(d.week, 10) || 0));
    const nu = new Date(vandaag + 'T00:00:00Z'), ma = new Date(+nu - (((nu.getUTCDay() + 6) % 7) + 7 * week) * 864e5);
    van = ma.toISOString().slice(0, 10); tot = new Date(+ma + 6 * 864e5).toISOString().slice(0, 10);
  } else {
    dagen = Math.min(TELLER.DAGEN_OVERZICHT, Math.max(1, parseInt(d.dagen, 10) || 30));
    tot = vandaag; van = new Date(Date.parse(vandaag + 'T00:00:00Z') - (dagen - 1) * 864e5).toISOString().slice(0, 10);
  }
  const waar = `dag between $1::date and $2::date`, pagina = `pad not like '/klik/%'`;
  const [perDag, perPad, perBron, perKlik] = await Promise.all([
    q(`select dag::text as dag, sum(aantal)::int as n from prive.bezoeken where ${waar} and ${pagina} group by dag order by dag`, [van, tot]),
    q(`select pad, sum(aantal)::int as n from prive.bezoeken where ${waar} and ${pagina} group by pad order by n desc limit 30`, [van, tot]),
    // een site die in de hele bewaartermijn minder dan 3 keer voorkomt, tonen we als overig (een privésite valt dan niet op)
    q(`with zeldzaam as (select bron from prive.bezoeken where bron like 'site:%' group by bron having sum(aantal) < 3)
       select case when bron in (select bron from zeldzaam) then 'site:overig' else bron end as bron, sum(aantal)::int as n
       from prive.bezoeken where ${waar} and ${pagina} group by 1 order by n desc limit 30`, [van, tot]),
    q(`select pad, sum(aantal)::int as n from prive.bezoeken where ${waar} and pad like '/klik/%' group by pad order by pad limit 500`, [van, tot]),
  ]);
  return { dagen, week, van, tot, totaal: perDag.reduce((s, r) => s + r.n, 0), perDag, perPad, perBron, perKlik };
}
