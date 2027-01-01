// Resultaten en ouderplan in het ouderaccount (Sander 1-1-2027): per kind en per vak het niveau, de onderdelen, Slimme Start,
// een foutenanalyse over 30 dagen en een ouderplan met drie dingen die nu helpen. Alleen wat de apps al naar de server sturen.
// Gebruikt uit portaal.js: $, esc, functie, APPNAAM, schermPlek, grafiek, instapRegel. © 2026 Op Niveau
'use strict';
// domeinen in dezelfde volgorde als DOMEINEN in de vakcode (dossier.d en het veld domein van een fout-event)
const RS_DOMEIN = {
  rekenen: [['G', 'Getallen'], ['V', 'Verhoudingen'], ['M', 'Meten en meetkunde'], ['B', 'Verbanden']],
  taal: [['L', 'Lezen'], ['W', 'Woordenschat'], ['S', 'Spelling'], ['Z', 'Grammatica en schrijven']],
  engels: [['K', 'Luisteren en kijken'], ['W', 'Woordenschat'], ['L', 'Lezen'], ['G', 'Grammatica en schrijven'], ['M', 'Spreken en gesprekken']],
  geschiedenis: [['T', 'Tijd'], ['P', 'Tijdvakken'], ['C', 'Canon van Nederland'], ['B', 'Begrippen'], ['R', 'Bronnen'], ['V', 'Verbanden']],
  natuur: [['M', 'Mens en gezondheid'], ['D', 'Dieren en planten'], ['S', 'Stoffen en materialen'], ['K', 'Krachten en energie'], ['A', 'Aarde en heelal'], ['T', 'Techniek en onderzoek']],
  burgerschap: [['D', 'Democratie'], ['R', 'Rechtsstaat'], ['W', "Waarden en dilemma's"], ['S', 'Samenleven en diversiteit'], ['M', 'Meedoen en geld'], ['N', 'Nieuws en media']],
};
// per domein één ding dat een ouder thuis kan doen, zonder de aanpak van school te doorkruisen
const RS_TIP = {
  rekenen: { G: 'Reken samen boodschappen uit het hoofd: twee pakken van € 1,79, hoeveel samen? Eerst schatten, dan precies.',
    V: 'Bij het koken: het recept is voor 4 personen, u bent met 6. Hoeveel van alles? Maak samen een tabelletje.',
    M: 'Meet samen in huis: hoe lang is de tafel in centimeter en in meter? Hoeveel liter past in de emmer?',
    B: 'Lees samen een tabel of grafiek: de dienstregeling, een sportuitslag of het weerbericht. Wat valt op?' },
  taal: { L: 'Lees om de beurt een bladzijde voor en vraag daarna: wat was het belangrijkste? Waarom denk je dat?',
    W: 'Kies elke dag samen één nieuw woord uit de krant of een boek en gebruik het die dag een paar keer.',
    S: 'Laat uw kind een boodschappenlijstje of een kaartje schrijven en kijk samen naar de lastige woorden.',
    Z: 'Laat uw kind vertellen wat het vandaag deed, en schrijf samen twee zinnen op. Klopt de zin?' },
  engels: { K: 'Kijk samen een kort filmpje of tekenfilm in het Engels, met Engelse ondertiteling.',
    W: 'Plak briefjes met Engelse woorden op dingen in huis: door, window, table.',
    L: 'Lees samen de Engelse tekst op een verpakking of in een spel. Wat staat er?',
    G: 'Laat uw kind drie zinnen in het Engels schrijven over de dag. Fouten maken mag.',
    M: 'Spreek tijdens het eten vijf minuten alleen Engels. Ook een paar woorden telt.' },
  geschiedenis: { T: 'Maak samen een tijdlijn van de familie: wanneer werden opa en oma geboren?',
    P: 'Vraag bij een oud gebouw of een straatnaam: uit welke tijd komt dit?',
    C: 'Zoek samen een plek uit de Canon op in de buurt en ga er eens kijken.',
    B: 'Laat uw kind een begrip uitleggen, alsof u het nog nooit hoorde. Wat bedoelt het precies?',
    R: 'Bekijk samen een oude foto. Wat zie je? Wat weet je niet zeker?',
    V: 'Vraag na het nieuws of een verhaal: waardoor kwam dat, en wat gebeurde er daarna?' },
  natuur: { M: 'Praat bij het eten over wat het lichaam met het eten doet: waar heb je het voor nodig?',
    D: 'Kijk buiten samen naar een plant of een dier. Wat eet het? Waar woont het?',
    S: 'Doe een proefje in de keuken: wat lost op in water, suiker of zand?',
    K: 'Laat dingen rollen of vallen: wat gaat sneller, en waarom?',
    A: 'Kijk samen naar de maan, een paar avonden achter elkaar. Wat verandert er?',
    T: 'Haal samen iets kapot ouds uit elkaar, zoals een oude zaklamp: hoe werkt het?' },
  burgerschap: { D: 'Laat thuis eens stemmen over een keuze, zoals het eten op zaterdag. Wat is eerlijk?',
    R: 'Praat over een regel thuis of op school: waarom is die er, en wat als iemand zich er niet aan houdt?',
    W: 'Bespreek samen een dilemma uit het nieuws of een film: wat zou jij doen?',
    S: 'Praat over een feest of gewoonte van een ander gezin of een andere cultuur.',
    M: 'Laat uw kind een klein budget beheren, bijvoorbeeld voor een uitje. Waar gaat het geld heen?',
    N: 'Bekijk samen een bericht op internet: hoe weet je of het klopt?' },
};
const rsStand = b => b >= 80 ? 'stevig' : b >= 50 ? 'op weg' : b > 0 ? 'in opbouw' : 'nog niet geoefend';
const rsNaam = app => (APPNAAM[app] || app).replace(' op Niveau', '');
// balkje als SVG: de CSP van account.html staat geen style-attributen toe
const rsBalk = (p, fout) => `<svg class="rs-balk${fout ? ' fout' : ''}" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="bg" width="100" height="10" rx="5"></rect><rect class="vol" width="${Math.max(0, Math.min(100, Math.round(p)))}" height="10" rx="5"></rect></svg>`;
const rsMeer = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
let RS = null, RS_KIND = null;

// alle domeinen van een vak met naam en stand, alleen als het dossier de stand per domein heeft
function rsDomeinen(a) {
  const namen = RS_DOMEIN[a.app], d = a.dossier && a.dossier.d;
  if (!namen || !Array.isArray(d) || d.length < namen.length) return [];
  return namen.map(([id, naam], i) => ({ id, naam, b: d[i] }));
}
const rsGeoefend = a => (a.week.opgaven || a.week.minuten || a.opgaven30 || (a.dossier && a.dossier.p));

// drie dingen die nu het meeste helpen: een onderdeel om samen te oefenen, het ritme, en een compliment
function rsPlan(k, apps) {
  const plan = [], naam = esc(k.bijnaam);
  // het onderdeel onder 80% waar de meeste fouten vielen (dat is nu het meest te winnen), anders het laagste
  const foutIn = (a, id) => ((a.fouten.domein.find(([x]) => x === id) || [])[1] || 0);
  const zwak = apps.flatMap(a => rsDomeinen(a).filter(d => d.b > 0 && d.b < 80).map(d => ({ a, d, f: foutIn(a, d.id) }))).sort((x, y) => y.f - x.f || x.d.b - y.d.b)[0];
  if (zwak) {
    const denk = zwak.a.fouten.denk.find(([, n]) => n >= 2);
    plan.push(`<b>${esc(zwak.d.naam)} bij ${rsNaam(zwak.a.app)} samen oefenen.</b> Dat onderdeel is nog ${rsStand(zwak.d.b)}.${denk ? ` Bij ${rsNaam(zwak.a.app)} komt ook een denkfout vaak terug: <i>${esc(denk[0])}</i> (${denk[1]} keer).` : ''} ${esc((RS_TIP[zwak.a.app] || {})[zwak.d.id] || '')}`);
  } else {
    const a = apps.filter(x => x.fouten.n >= 5).sort((x, y) => y.fouten.n - x.fouten.n)[0];
    if (a && a.fouten.type.length) plan.push(`<b>Let op de ${esc(a.fouten.type[0][0].toLowerCase())}-vragen bij ${rsNaam(a.app)}.</b> Daar gingen de meeste fouten mis (${a.fouten.type[0][1]} van de ${a.fouten.n}). Vraag ${naam} om bij zo'n vraag hardop te vertellen hoe het de vraag aanpakt.`);
  }
  const dagen = Math.max(0, ...apps.map(a => a.week.dagen || 0)), min = apps.reduce((t, a) => t + (a.week.minuten || 0), 0);
  if (!min) plan.push(`<b>Een vast oefenmoment kiezen.</b> ${naam} oefende de afgelopen 7 dagen niet. Een kwartier na het eten, drie keer per week, is een goed begin.`);
  else if (dagen < 4) plan.push(`<b>Meer dagen, korter.</b> ${naam} oefende op ${rsMeer(dagen, 'dag', 'dagen')} deze week. Drie tot vijf korte keren per week werkt beter dan één keer lang.`);
  else plan.push(`<b>Het ritme vasthouden.</b> ${naam} oefende op ${dagen} dagen deze week. Dat is precies goed: zo blijft wat het leert ook zitten.`);
  const zeker = apps.reduce((t, a) => t + a.fouten.zeker, 0), alle = apps.reduce((t, a) => t + a.fouten.n, 0);
  const beter = apps.filter(a => a.groei && a.groei.naar - a.groei.van >= 5).sort((x, y) => (y.groei.naar - y.groei.van) - (x.groei.naar - x.groei.van))[0];
  const hoger = apps.find(a => a.gehaald.length) || apps.find(a => a.start && a.niveau > a.start);
  if (beter) plan.push(`<b>Een compliment voor ${rsNaam(beter.app)}.</b> Het ging van ${beter.groei.van}% naar ${beter.groei.naar}% goed. Vraag ${naam} eens om uit te leggen wat het nu beter snapt.`);
  else if (hoger) plan.push(`<b>Een compliment voor ${rsNaam(hoger.app)}.</b> ${hoger.gehaald.length ? `${naam} haalde de niveautoets en gaat door naar niveau ${Math.max(...hoger.gehaald)}.` : `${naam} begon op niveau ${hoger.start} en zit nu op niveau ${hoger.niveau}.`}`);
  else if (alle >= 10 && zeker >= alle / 3) plan.push(`<b>Samen naar de uitleg kijken.</b> Bij ${zeker} van de ${alle} fouten was ${naam} zeker van het antwoord. Dat zijn misverstanden. Laat ${naam} na zo'n fout de uitleg hardop voorlezen.`);
  else if (min) plan.push(`<b>Vragen wat het leerde.</b> Laat ${naam} één opgave aan u uitleggen. Uitleggen is de beste manier om iets echt te snappen.`);
  return plan.slice(0, 3);
}

function rsVooruit(k, apps) {
  const op = [], winst = [];
  for (const a of apps) {
    const n = rsNaam(a.app);
    if (a.gehaald.length) op.push(`<b>${n}:</b> niveautoets gehaald, door naar niveau ${Math.max(...a.gehaald)}.`);
    else if (a.start && a.niveau && a.niveau > a.start) op.push(`<b>${n}:</b> van niveau ${a.start} bij de instaptoets naar niveau ${a.niveau}.`);
    if (a.groei && a.groei.naar - a.groei.van >= 5) op.push(`<b>${n}:</b> van ${a.groei.van}% naar ${a.groei.naar}% goed (eerste en laatste 15 dagen).`);
    const stevig = rsDomeinen(a).filter(d => d.b >= 80).map(d => d.naam);
    if (stevig.length) op.push(`<b>${n}:</b> ${esc(stevig.join(', '))} ${stevig.length === 1 ? 'zit' : 'zitten'} stevig op dit niveau.`);
    for (const d of rsDomeinen(a).filter(d => d.b > 0 && d.b < 50).sort((x, y) => x.b - y.b).slice(0, 2)) winst.push(`<b>${n}, ${esc(d.naam)}:</b> in opbouw. Komt vanzelf vaker terug.`);
    if (a.groei && a.groei.van - a.groei.naar >= 10) winst.push(`<b>${n}:</b> de laatste 15 dagen ging minder goed (${a.groei.naar}% goed, was ${a.groei.van}%). Vaak zit er nieuwe stof bij.`);
    if (a.dossier && a.dossier.h >= 5) winst.push(`<b>${n}:</b> ${a.dossier.h} opgaven staan in de herhaling, tot ze echt zitten.`);
    if (!a.week.opgaven && !a.week.minuten && (a.opgaven30 || (a.dossier && a.dossier.p))) winst.push(`<b>${n}:</b> de afgelopen 7 dagen niet geoefend.`);
  }
  return { op: op.slice(0, 6), winst: winst.slice(0, 6) };
}

function rsFouten(a) {
  const f = a.fouten; if (f.n < 5) return f.n ? `<p class="klein zacht m0">${rsMeer(f.n, 'fout', 'fouten')} in de laatste 30 dagen: te weinig voor een analyse.</p>` : '';
  const balk = (label, n) => `<div class="rs-rij"><span>${esc(label)}</span><b>${n} (${Math.round(100 * n / f.n)}%)</b></div>${rsBalk(100 * n / f.n, true)}`;
  const dom = Object.fromEntries(RS_DOMEIN[a.app] || []);
  let h = `<h4>Diepere analyse van de fouten</h4><p class="klein zacht m0">${f.n} fouten in de laatste 30 dagen.</p>`;
  if (f.type.length) h += `<h5>Bij welk soort vraag</h5>${f.type.map(([t, n]) => balk(t, n)).join('')}`;
  const doms = f.domein.filter(([id]) => dom[id]);
  if (doms.length > 1) h += `<h5>Bij welk onderdeel</h5>${doms.map(([id, n]) => balk(dom[id], n)).join('')}`;
  if (f.denk.length) h += `<h5>Denkfouten die terugkomen</h5><ul class="rs-winst">${f.denk.map(([t, n]) => `<li>${esc(t)}: ${rsMeer(n, 'keer', 'keer')}</li>`).join('')}</ul>`;
  if (f.zeker + f.twijfel) h += `<h5>Zeker of getwijfeld?</h5><div class="rs-rij"><span>Fout, maar ${esc(RS_KIND.bijnaam)} was zeker</span><b>${f.zeker}</b><span>Fout en ${esc(RS_KIND.bijnaam)} twijfelde</span><b>${f.twijfel}</b></div>
    <p class="klein m0">Een fout waarbij uw kind zeker was, wijst op een misverstand. Die komen vaker terug in de herhaling. Twijfel is juist goed: dan weet uw kind dat het nog niet zit.</p>`;
  if (f.rm) h += `<p class="klein m0">Bij ${f.rm} van de ${f.n} fouten was de rekenmachine gebruikt.</p>`;
  return h;
}

function rsVak(a, open) {
  const w = a.week, s = [], rij = (l, v) => `<span>${l}</span><b>${v}</b>`;
  const kop = [a.niveau ? 'niveau ' + a.niveau : '', w.minuten ? w.minuten + ' min' : 'deze week niet geoefend', w.pGoed !== null && w.opgaven ? w.pGoed + '% goed' : ''].filter(Boolean).join(' · ');
  if (a.niveau) s.push(rij('Niveau nu', a.niveau));
  if (a.start) s.push(rij('Begonnen op', `niveau ${a.start}, bij de instaptoets`));
  s.push(rij('Laatste 7 dagen', `${w.minuten} min${typeof w.minutenMaand === 'number' ? `, ${Math.max(w.minutenMaand, w.minuten)} min in 30 dagen` : ''}`));
  if (w.opgaven) s.push(rij(w.woordjes ? 'Woordjes deze week' : 'Opgaven deze week', `${w.opgaven}${w.pGoed !== null && !w.woordjes ? `, ${w.pGoed}% goed` : ''}`));
  if (a.slim.totaal) s.push(rij('Blokken Slimme Start', `${a.slim.week} deze week, ${a.slim.totaal} in totaal`));
  if (a.dossier && typeof a.dossier.h === 'number') s.push(rij('In de herhaling', rsMeer(a.dossier.h, 'opgave', 'opgaven')));
  const doms = rsDomeinen(a), zwak = doms.filter(d => d.b > 0 && d.b < 80).sort((x, y) => x.b - y.b)[0];
  return `<details class="rs-vak"${open ? ' open' : ''}><summary><b>${rsNaam(a.app)}</b><span>${esc(kop)}</span></summary><div class="in">
    <div class="rs-rij">${s.join('')}</div>${instapRegel(RS_KIND.id, a.app, a)}
    ${doms.length ? `<h4>Per onderdeel${a.niveau ? ', op niveau ' + a.niveau : ''}</h4>${doms.map(d => `<div class="rs-rij"><span>${esc(d.naam)}</span><b>${rsStand(d.b)}</b></div>${rsBalk(d.b)}`).join('')}` : ''}
    ${rsFouten(a)}
    ${zwak && RS_TIP[a.app] ? `<p class="rs-tip"><b>Thuis:</b> ${esc(RS_TIP[a.app][zwak.id])}</p>` : ''}</div></details>`;
}

function rsTeken() {
  const el = $('#resultaten'); if (!el || !RS) return;
  if (!RS.kinderen.length) { el.innerHTML = '<p class="zacht klein">Voeg eerst een kind toe.</p>'; return; }
  const k = RS_KIND = RS.kinderen.find(x => x.id === (RS_KIND && RS_KIND.id)) || RS.kinderen[0];
  const knoppen0 = RS.kinderen.length > 1 ? `<div class="rs-kinderen" role="group" aria-label="Kies een kind">${RS.kinderen.map(x => `<button type="button" data-rskind="${esc(x.id)}" aria-pressed="${x.id === k.id}">${esc(x.bijnaam)}</button>`).join('')}</div>` : '';
  if (k.fout) { el.innerHTML = knoppen0 + `<p class="klein zacht">De resultaten van ${esc(k.bijnaam)} laden lukte nu niet. Probeer het later nog eens.</p>`; return; }
  try { rsKind(el, k, knoppen0); }
  catch (e) { console.error('resultaten', e); el.innerHTML = knoppen0 + `<p class="klein zacht">De resultaten van ${esc(k.bijnaam)} tonen lukte nu niet.</p>`; }
}
function rsKind(el, k, knoppen) {
  const apps = k.apps.filter(a => APPNAAM[a.app] && rsGeoefend(a)).sort((a, b) => schermPlek(a.app) - schermPlek(b.app));
  if (!apps.length) { el.innerHTML = knoppen + `<p class="klein zacht">${esc(k.bijnaam)} heeft nog niet geoefend. Na de eerste oefenbeurt staan hier de resultaten.</p>`; return; }
  const min = apps.reduce((t, a) => t + (a.week.minuten || 0), 0), opg = apps.reduce((t, a) => t + (a.week.woordjes ? 0 : a.week.opgaven || 0), 0);
  const goed = apps.reduce((t, a) => t + (a.week.woordjes ? 0 : a.week.goed || 0), 0), dagen = Math.max(0, ...apps.map(a => a.week.dagen || 0));
  const toetsen = apps.reduce((t, a) => t + a.gehaald.length, 0);
  const perDag = Array.from({ length: 7 }, (_, i) => apps.reduce((t, a) => t + ((a.week.perDag || [])[i] || 0), 0));
  const tot = new Date(RS.tot), dagNaam = i => new Date(+tot - (6 - i) * 864e5).toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '');
  const plan = rsPlan(k, apps), { op, winst } = rsVooruit(k, apps);
  el.innerHTML = `${knoppen}
    <h3>${esc(k.bijnaam)} in het kort</h3>
    <div class="rs-cijfers"><div><b>${min} min</b><span>laatste 7 dagen, op ${rsMeer(dagen, 'dag', 'dagen')}</span></div>
      <div><b>${opg}</b><span>opgaven${opg ? `, ${Math.round(100 * goed / opg)}% goed` : ''}</span></div>
      <div><b>${rsMeer(k.slim.week, 'keer', 'keer')}</b><span>Slimme Start deze week (${k.slim.totaal} in totaal)</span></div>
      <div><b>${toetsen}</b><span>${toetsen === 1 ? 'niveautoets' : 'niveautoetsen'} gehaald in 30 dagen</span></div></div>
    ${grafiek(perDag, dagNaam)}
    ${plan.length ? `<div class="rs-plan"><h3>Ouderplan voor deze week</h3><p class="klein zacht m0">Wat nu het meeste helpt, op basis van wat ${esc(k.bijnaam)} oefende.</p><ol>${plan.map(p => `<li>${p}</li>`).join('')}</ol></div>` : ''}
    ${op.length ? `<h3>Hier is ${esc(k.bijnaam)} op vooruitgegaan</h3><ul class="rs-op">${op.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${winst.length ? `<h3>Hier zit nog winst</h3><ul class="rs-winst">${winst.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    <h3>Per vak</h3>${apps.map((a, i) => rsVak(a, i === 0)).join('')}
    <p class="klein zacht">Gebruikte uw kind bij een vraag een hint, dan telt die vraag als fout. Slimme Start: 10 minuten herhalen en 10 minuten iets nieuws, geteld sinds eind december 2026. Alles hier komt uit wat ${esc(k.bijnaam)} in de apps oefende. We sturen dit niet per e-mail, zo hoeven we uw e-mailadres niet te bewaren.</p>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rskind]'); if (!b || !RS) return;
  RS_KIND = RS.kinderen.find(x => x.id === b.dataset.rskind) || RS_KIND; rsTeken();
});
async function laadResultaten() {
  const el = $('#resultaten'); if (!el) return;
  try { RS = await functie('ouder', { actie: 'resultaten' }); rsTeken(); }
  catch (e) { console.error('resultaten', e); el.innerHTML = `<p class="zacht klein">De resultaten laden lukte nu niet${e && e.message ? ` (${esc(e.message)})` : ''}. Probeer het over een paar minuten nog eens.</p>`; }
}
