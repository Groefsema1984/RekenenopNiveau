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
  lezen: [['W', 'Woorden'], ['O', 'Opbouw'], ['A', 'Afleiden'], ['K', 'Kritisch lezen']],
  topo: [['N', 'Nederland'], ['E', 'Europa'], ['W', 'Wereld']],
  verkeer: [['L', 'Lopen en oversteken'], ['F', 'Fietsen'], ['B', 'Borden en lichten'], ['V', 'Voorrang'], ['S', 'Veilig en samen'], ['M', 'Brommer en scooter']],
  typen: [['A', 'Toetsen'], ['B', 'Vlot typen'], ['C', 'Voor school']],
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
  lezen: { W: 'Vraag bij een moeilijk woord in een boek: wat zou het betekenen? Lees de zin ervoor en erna nog eens.',
    O: 'Laat uw kind na het lezen in drie zinnen vertellen waar de tekst over ging: begin, midden en eind.',
    A: 'Vraag bij het voorlezen: hoe voelt de hoofdpersoon zich nu? Waaraan zie je dat? Het staat er niet letterlijk.',
    K: 'Lees samen een krantenkop of reclame en vraag: is dit een feit, of wat iemand vindt?' },
  topo: { N: 'Zoek samen op de kaart waar familie of vrienden wonen. In welke provincie is dat?',
    E: 'Hang een kaart van Europa op en zoek bij het nieuws of een vakantie het land erbij.',
    W: 'Draai samen aan een wereldbol of kijk op een wereldkaart: waar komt ons eten vandaan?' },
  verkeer: { L: 'Loop samen een stukje en laat uw kind vertellen waar en hoe je veilig oversteekt.',
    F: 'Fiets samen naar school of de winkel en laat uw kind vooraf zeggen waar het op moet letten.',
    B: 'Wijs onderweg borden aan en vraag: wat betekent dit bord?',
    V: 'Bespreek op een kruispunt samen wie er voor mag. Waarom?',
    S: 'Praat over zien en gezien worden: licht op de fiets, niet op de telefoon kijken.',
    M: 'Praat over de regels voor brommers en scooters die u onderweg ziet.' },
  typen: { A: 'Laat uw kind een paar minuten blind typen met de vingers op de thuisrij. Rustig is beter dan snel.',
    B: 'Een kort boodschappenlijstje of berichtje typen is goede oefening voor vlot typen.',
    C: 'Laat uw kind een kort verslag of werkstukje typen, met hoofdletters en leestekens.' },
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
    const denk = zwak.a.fouten.denk.find(([m, n]) => n >= 2 && m !== 'Geen antwoord');
    plan.push(`<b>${esc(zwak.d.naam)} bij ${rsNaam(zwak.a.app)} samen oefenen.</b> Dat onderdeel is nog ${rsStand(zwak.d.b)}. ${esc((RS_TIP[zwak.a.app] || {})[zwak.d.id] || '')}${denk ? ` Let ook op: bij ${rsNaam(zwak.a.app)} komt ${zwak.a.app === 'verkeer' ? 'deze regel' : zwak.a.app === 'topo' ? 'deze fout' : 'een denkfout'} vaak terug: <i>${esc(denk[0])}</i> (${denk[1]} keer).` : ''}`);
  } else {
    const a = apps.filter(x => x.fouten.n >= 5).sort((x, y) => y.fouten.n - x.fouten.n)[0];
    if (a && a.fouten.type.length) plan.push(`<b>Let op de ${esc(a.fouten.type[0][0].toLowerCase())}-vragen bij ${rsNaam(a.app)}.</b> Daar gingen de meeste fouten mis (${a.fouten.type[0][1]} van de ${a.fouten.n}). Vraag ${naam} om bij zo'n vraag hardop te vertellen hoe het de vraag aanpakt.`);
  }
  const dagen = Math.max(0, ...apps.map(a => a.week.dagen || 0)), min = apps.reduce((t, a) => t + (a.week.minuten || 0), 0);
  if (!min) plan.push(`<b>Een vast oefenmoment kiezen.</b> Nog geen oefenmoment deze week. Kies samen een vast moment: tien minuten, drie tot vijf dagen per week.`);
  else if (dagen < 3) plan.push(`<b>Meer dagen, korter.</b> ${naam} oefende op ${rsMeer(dagen, 'dag', 'dagen')} deze week. Tien minuten op drie tot vijf dagen per week werkt beter dan één keer lang.`);
  else plan.push(`<b>Het ritme vasthouden.</b> ${naam} oefende op ${dagen} dagen deze week. Dat is precies goed: tien minuten op drie tot vijf dagen per week, zo onthoudt ${naam} wat het leert.`);
  const zeker = apps.reduce((t, a) => t + a.fouten.zeker, 0), alle = apps.reduce((t, a) => t + a.fouten.n, 0);
  const beter = apps.filter(a => a.groei && a.groei.naar - a.groei.van >= 5).sort((x, y) => (y.groei.naar - y.groei.van) - (x.groei.naar - x.groei.van))[0];
  const hoger = apps.find(a => a.gehaald.length) || apps.find(a => a.start && a.niveau > a.start);
  if (beter) plan.push(`<b>Een compliment voor ${rsNaam(beter.app)}.</b> Het ging van ${beter.groei.van}% naar ${beter.groei.naar}% goed. Vraag ${naam} eens om uit te leggen wat het nu beter snapt.`);
  else if (hoger) plan.push(`<b>Een compliment voor ${rsNaam(hoger.app)}.</b> ${hoger.gehaald.length ? `${naam} haalde de niveautoets en gaat door naar niveau ${Math.max(...hoger.gehaald)}.` : `${naam} begon op niveau ${hoger.start} en zit nu op niveau ${hoger.niveau}.`}`);
  else if (alle >= 10 && zeker >= alle / 3) plan.push(`<b>Samen naar de uitleg kijken.</b> Bij ${zeker} van de ${alle} fouten was ${naam} zeker van het antwoord. Dat zijn misverstanden. Laat ${naam} na zo'n fout de uitleg hardop voorlezen.`);
  else if (min) plan.push(`<b>Vragen wat het leerde.</b> Laat ${naam} één opgave aan u uitleggen. Uitleggen is de beste manier om iets echt te snappen.`);
  // eerst het compliment (kwaliteitscontrole 31, keuze Sander 1-1): wat goed gaat vooraan, dan wat u samen kunt doen
  const lof = plan.findIndex(p => p.startsWith('<b>Een compliment'));
  if (lof > 0) plan.unshift(plan.splice(lof, 1)[0]);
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
  let h = `<p class="klein zacht m0">${f.n} fouten in de laatste 30 dagen.</p>`;
  if (f.type.length) h += `<h5>Bij welk soort vraag</h5>${f.type.map(([t, n]) => balk(t, n)).join('')}`;
  const doms = f.domein.filter(([id]) => dom[id]);
  if (doms.length > 1) h += `<h5>Bij welk onderdeel</h5>${doms.map(([id, n]) => balk(dom[id], n)).join('')}`;
  if (f.denk.length) h += `<h5>${rsDenkKop(a.app)}</h5><ul class="rs-winst">${f.denk.map(([t, n]) => `<li>${esc(t)}: ${rsMeer(n, 'keer', 'keer')}</li>`).join('')}</ul>`;
  if (f.zeker + f.twijfel) h += `<h5>Zeker of getwijfeld?</h5><div class="rs-rij"><span>Fout, maar ${esc(RS_KIND.bijnaam)} was zeker</span><b>${f.zeker}</b><span>Fout en ${esc(RS_KIND.bijnaam)} twijfelde</span><b>${f.twijfel}</b></div>
    <p class="klein m0">Een fout waarbij uw kind zeker was, wijst op een misverstand. Die komen vaker terug in de herhaling. Twijfel is juist goed: dan weet uw kind dat het nog niet zit.</p>`;
  if (f.rm) h += `<p class="klein m0">Bij ${f.rm} van de ${f.n} fouten was de rekenmachine gebruikt.</p>`;
  return h;
}

// ---------- dashboard per kind (Sander 1-1-2027: zoals het startscherm van de app) ----------
// vakken in de volgorde van het startscherm, met de korte namen van de ringen
const RS_TEGELS = [['rekenen', ['Getallen', 'Verhoudingen', 'Meten', 'Verbanden']], ['taal', ['Lezen', 'Woorden', 'Spelling', 'Zinnen']],
  ['lezen', ['Woorden', 'Opbouw', 'Afleiden', 'Kritisch']], ['engels', ['Luisteren', 'Woorden', 'Lezen', 'Grammatica', 'Spreken']],
  ['natuur', ['Mens', 'Natuur', 'Stoffen', 'Energie', 'Aarde', 'Techniek']], ['geschiedenis', ['Tijd', 'Tijdvakken', 'Canon', 'Begrippen', 'Bronnen', 'Verbanden']],
  ['topo', ['Nederland', 'Europa', 'Wereld']], ['burgerschap', ['Democratie', 'Rechtsstaat', 'Waarden', 'Samenleven', 'Meedoen en geld', 'Media']],
  ['verkeer', ['Lopen', 'Fietsen', 'Borden', 'Voorrang', 'Veilig', 'Brommer']], ['typen', ['Toetsen', 'Vlot typen', 'Voor school']]];
const RS_KLEUR = { rekenen: '#C8651A', taal: '#127F76', lezen: '#2F6BC4', engels: '#6544B8', natuur: '#2F7D45', geschiedenis: '#8A4B2A', topo: '#9A6B00', burgerschap: '#B03A48', verkeer: '#B73A3A', typen: '#B23A6E', woordjes: '#5B6478' };
const RS_RINGKLEUR = ['#F28C28', '#22B8A7', '#7B55D6', '#F7C948'];
let RS_PER = 'week', RS_OPEN = false;
function rsRing(naam, i, pct) {
  const W = 52, c = W / 2, r = c - 6, k = RS_RINGKLEUR[i % 4], om = 2 * Math.PI * r, heeft = typeof pct === 'number' && pct > 0, p = heeft ? Math.max(0, Math.min(100, Math.round(pct))) : 0;
  const boog = heeft ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${k}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(om * p / 100).toFixed(1)} ${om.toFixed(1)}" transform="rotate(-90 ${c} ${c})"></circle>` : '';
  return `<figure class="rs-ring"><svg viewBox="0 0 ${W} ${W}" role="img" aria-label="${esc(naam)}: ${heeft ? p + ' procent' : 'nog niet geoefend'}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${heeft ? k : 'currentColor'}" stroke-opacity="${heeft ? .3 : .15}" stroke-width="7"></circle>${boog}${heeft ? `<text x="${c}" y="${c}" text-anchor="middle" dominant-baseline="central">${p}%</text>` : ''}</svg><figcaption>${esc(naam)}</figcaption></figure>`;
}
const rsDenkKop = app => app === 'verkeer' ? 'Regel om te oefenen' : app === 'topo' ? 'Soort fout die terugkomt' : 'Denkfouten die terugkomen';
function rsCijferRijen(a) {
  const w = a.week, s = [], rij = (l, v) => `<span>${l}</span><b>${v}</b>`;
  if (a.start) s.push(rij('Begonnen op', `niveau ${a.start}, bij de instaptoets`));
  s.push(rij('Laatste 7 dagen', `${w.minuten || 0} min${typeof w.minutenMaand === 'number' ? `, ${Math.max(w.minutenMaand, w.minuten || 0)} min in 30 dagen` : ''}`));
  if (w.opgaven) s.push(rij(w.woordjes ? 'Woordjes deze week' : 'Opgaven deze week', `${w.opgaven}${w.pGoed !== null && !w.woordjes ? `, ${w.pGoed}% goed` : ''}`));
  if (a.opgaven30) s.push(rij('Opgaven in 30 dagen', `${a.opgaven30}${typeof a.pGoed30 === 'number' ? `, ${a.pGoed30}% goed` : ''}`));
  if (a.slim.totaal) s.push(rij('Blokken Slimme Start', `${a.slim.week} deze week, ${a.slim.totaal} in totaal`));
  if (a.dossier && typeof a.dossier.h === 'number') s.push(rij('In de herhaling', rsMeer(a.dossier.h, 'opgave', 'opgaven')));
  return `<div class="rs-rij">${s.join('')}</div>`;
}
function rsTegel(id, delen, a) {
  const naam = id === 'woordjes' ? 'Woordjes' : rsNaam(id), ic = id === 'woordjes' ? '' : `<img class="rs-ic" src="huisstijl/logo/vak/${id}.svg?v=3" alt="" width="48" height="48">`;
  const d = a && a.dossier && Array.isArray(a.dossier.d) ? a.dossier.d : [];
  const ringen = delen.length ? `<div class="rs-ringen">${delen.map((n, i) => rsRing(n, i, a ? d[i] : null)).join('')}</div>` : '';
  if (!a || !rsGeoefend(a)) return `<div class="rs-tegel rust rs-t-${id}"><div class="rs-tkop">${ic}<div><b>${esc(naam)}</b><small>Nog niet geoefend</small></div></div>${ringen}</div>`;
  const kop = [a.niveau ? `Niveau <b>${a.niveau}</b>` : '', a.slim.totaal ? `${rsMeer(a.slim.totaal, 'keer', 'keer')} in de Slimme Start` : ''].filter(Boolean).join(' · ') || 'Geoefend';
  const groei = a.start && a.niveau > a.start ? `<span class="rs-groei">+${a.niveau - a.start} sinds de start</span>` : '';
  const op = [], let_ = [], doms = rsDomeinen(a);
  if (a.gehaald.length) op.push(`Niveautoets gehaald, door naar niveau ${Math.max(...a.gehaald)}.`);
  if (a.groei && a.groei.naar - a.groei.van >= 5) op.push(`Van ${a.groei.van}% naar ${a.groei.naar}% goed (eerste en laatste 15 dagen).`);
  const stevig = doms.filter(x => x.b >= 80).map(x => x.naam);
  if (stevig.length) op.push(`${stevig.join(', ')} ${stevig.length === 1 ? 'zit' : 'zitten'} stevig op dit niveau.`);
  const foutIn = x => ((a.fouten.domein.find(([y]) => y === x.id) || [])[1] || 0);
  const zwak = doms.filter(x => x.b > 0 && x.b < 80).sort((x, y) => foutIn(y) - foutIn(x) || x.b - y.b)[0];
  if (zwak) let_.push([`${zwak.naam}: nog ${rsStand(zwak.b)} (${Math.round(zwak.b)}%)`, (RS_TIP[id] || {})[zwak.id] ? 'Thuis: ' + RS_TIP[id][zwak.id] : '']);
  if (a.groei && a.groei.van - a.groei.naar >= 10) let_.push([`De laatste 15 dagen ging het minder goed (${a.groei.naar}% goed, was ${a.groei.van}%)`, 'Vaak zit er nieuwe stof bij. Dat komt vanzelf terug in de herhaling.']);
  if (!a.week.opgaven && !a.week.minuten) let_.push(['Nog geen oefenmoment deze week', 'Kies samen een vast moment. Een korte Slimme Start neemt dit vak vanzelf mee.']);
  if (!op.length && !let_.length && a.week.minuten) op.push(`${a.week.minuten} minuten geoefend deze week.`);
  const punten = op.slice(0, 3).map(t => `<div class="rs-punt op"><span class="m" aria-hidden="true">✓</span><span>${esc(t)}</span></div>`).join('')
    + let_.slice(0, 2).map(([t, tip]) => `<div class="rs-punt let"><span class="m" aria-hidden="true">!</span><span><b>${esc(t)}</b>${tip ? `<small>${esc(tip)}</small>` : ''}</span></div>`).join('');
  const ana = a.fouten.n >= 5;
  return `<div class="rs-tegel rs-t-${id}"><div class="rs-tkop">${ic}<div><b>${esc(naam)}</b><small>${kop}${groei}</small></div></div>${ringen}
    ${punten ? `<div class="rs-punten">${punten}</div>` : ''}
    <details class="rs-ana"><summary>${ana ? 'Diepere analyse van de fouten' : 'Meer cijfers'}</summary>${rsCijferRijen(a)}${instapRegel(RS_KIND.id, a.app, a)}${rsFouten(a)}</details></div>`;
}
// maandag (Nederlandse tijd) van een datum, als JJJJ-MM-DD
const rsMaandag = t => { const d = new Date(new Date(t).toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function rsLijnen(apps, n) {
  const W = 640, H = 210, L = 28, R = 8, T = 10, B = 46, nu = new Date(RS.tot);
  const weken = Array.from({ length: n }, (_, i) => rsMaandag(+nu - (n - 1 - i) * 7 * 864e5)), bw = (W - L - R) / n;
  const x = i => L + bw * i + bw / 2, y = v => T + (H - T - B) * (1 - (v - 1) / 11);
  const perWeek = weken.map(w => apps.reduce((t, a) => { const r = (a.weken || []).find(z => z.w === w); return { opg: t.opg + ((r && r.opg) || 0), goed: t.goed + ((r && r.goed) || 0) }; }, { opg: 0, goed: 0 }));
  const mx = Math.max(10, ...perWeek.map(p => p.opg));
  let s = `<svg class="rs-lijn" viewBox="0 0 ${W} ${H}" role="img" aria-label="Niveau per vak en opgaven per week">`;
  for (let v = 1; v <= 12; v += 2) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="rs-as"></line><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  perWeek.forEach((p, i) => { const h = 30 * p.opg / mx; if (p.opg) s += `<g><title>Week van ${weken[i]}: ${p.opg} opgaven, ${Math.round(100 * p.goed / p.opg)}% goed</title><rect class="rs-staaf" x="${(x(i) - bw * .32).toFixed(1)}" y="${(H - 20 - h).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="2"></rect></g>`; });
  const stap = Math.ceil(n / 6);
  weken.forEach((w, i) => { if ((n - 1 - i) % stap === 0) s += `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">${new Date(w + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }).replace('.', '')}</text>`; });
  let lijnen = 0;
  for (const a of apps) {
    const pts = weken.map((w, i) => { const r = (a.weken || []).find(z => z.w === w); return r && r.n ? [x(i), y(r.n)] : null; }).filter(Boolean);
    if (!pts.length) continue; lijnen++;
    s += pts.length > 1 ? `<polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${RS_KLEUR[a.app] || '#888'}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>` : '';
    s += pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${RS_KLEUR[a.app] || '#888'}"></circle>`).join('');
  }
  const leg = apps.filter(a => (a.weken || []).some(z => z.n && weken.includes(z.w))).map(a => `<span><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="3" fill="${RS_KLEUR[a.app] || '#888'}"></rect></svg>${rsNaam(a.app)}</span>`).join('');
  return s + `</svg><div class="rs-leg">${leg}<span><svg viewBox="0 0 10 10" aria-hidden="true"><rect class="rs-staaf" width="10" height="10" rx="3"></rect></svg>Opgaven per week</span></div>
    <p class="klein zacht m0">De lijnen tonen het niveau per vak (1 tot 12).${lijnen ? '' : ' Die komen erbij vanaf deze week:'} Sinds 1 januari 2027 bewaren we elke week de stand, zodat u na een paar maanden ook het hele jaar ziet.</p>`;
}

function rsTeken() {
  const el = $('#resultaten'); if (!el || !RS) return;
  if (!RS.kinderen.length) { el.innerHTML = '<p class="zacht klein">Voeg eerst een kind toe.</p>'; return; }
  const k = RS_KIND = RS.kinderen.find(x => x.id === (RS_KIND && RS_KIND.id)) || RS.kinderen[0];
  const knoppen0 = RS.kinderen.length > 1 ? `<div class="rs-kinderen" role="group" aria-label="Kies een kind">${RS.kinderen.map(x => `<button type="button" data-rskind="${esc(x.id)}" aria-pressed="${x.id === k.id}">${esc(x.bijnaam)}${x.groep ? ` · ${/^\d+$/.test(String(x.groep)) ? 'groep ' : ''}${esc(x.groep)}` : ''}</button>`).join('')}</div>` : '';
  if (k.fout) { el.innerHTML = knoppen0 + `<p class="klein zacht">De resultaten van ${esc(k.bijnaam)} laden lukte nu niet. Probeer het later nog eens.</p>`; return; }
  try { rsKind(el, k, knoppen0); }
  catch (e) { console.error('resultaten', e); el.innerHTML = knoppen0 + `<p class="klein zacht">De resultaten van ${esc(k.bijnaam)} tonen lukte nu niet.</p>`; }
}
function rsKind(el, k, knoppen) {
  const alle = k.apps.filter(a => APPNAAM[a.app]), apps = alle.filter(rsGeoefend).sort((a, b) => schermPlek(a.app) - schermPlek(b.app));
  const min = apps.reduce((t, a) => t + (a.week.minuten || 0), 0), opg = apps.reduce((t, a) => t + (a.week.woordjes ? 0 : a.week.opgaven || 0), 0);
  const goed = apps.reduce((t, a) => t + (a.week.woordjes ? 0 : a.week.goed || 0), 0), dagen = Math.max(0, ...apps.map(a => a.week.dagen || 0));
  const perDag = Array.from({ length: 7 }, (_, i) => apps.reduce((t, a) => t + ((a.week.perDag || [])[i] || 0), 0));
  const tot = new Date(RS.tot), dagNaam = i => new Date(+tot - (6 - i) * 864e5).toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '');
  const plan = apps.length ? rsPlan(k, apps) : [];
  const perKnop = ['week', 'maand', 'jaar'].map(p => `<button type="button" data-rsper="${p}" aria-pressed="${p === RS_PER}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('');
  const vooruit = RS_PER === 'week' ? `${grafiek(perDag, dagNaam)}<p class="klein zacht m0">Minuten per dag, de laatste 7 dagen.</p>` : rsLijnen(apps, RS_PER === 'maand' ? 5 : 52);
  // alleen vakken waarin het kind oefent krijgen een tegel; de rest op één regel (kwaliteitscontrole 31b, keuze Sander 2-1)
  const vakken = RS_TEGELS.filter(([id]) => APPNAAM[id]), geoefend = id => { const a = alle.find(x => x.app === id); return a && rsGeoefend(a); };
  const tegels = vakken.filter(([id]) => geoefend(id)).map(([id, delen]) => rsTegel(id, delen, alle.find(a => a.app === id)));
  const nogNiet = vakken.filter(([id]) => !geoefend(id)).map(([id]) => rsNaam(id));
  const w = alle.find(a => a.app === 'woordjes'); if (w && APPNAAM.woordjes && rsGeoefend(w)) tegels.push(rsTegel('woordjes', [], w));
  const cijfers = `<h3>Deze week</h3>
    <div class="rs-cijfers"><div><b>${min}</b><span>minuten, op ${rsMeer(dagen, 'dag', 'dagen')}</span></div>
      <div><b>${opg}</b><span>opgaven</span></div><div><b>${opg ? Math.round(100 * goed / opg) + '%' : '-'}</b><span>goed</span></div>
      <div><b>${k.slim.week}x</b><span>Slimme Start</span></div></div>
    <h3>Vooruitgang</h3><div class="rs-per" role="group" aria-label="Kies een periode">${perKnop}</div>${vooruit}`;
  // eerst het plan (met het compliment vooraan), dan de vakken; de cijfers openen met één tik (keuze Sander 1-1)
  el.innerHTML = `${knoppen}
    ${plan.length ? `<div class="rs-plan"><h3>Uw ouderplan voor deze week</h3><ol>${plan.map(p => `<li>${p}</li>`).join('')}</ol></div>`
      : `<div class="rs-plan"><p class="m0">${esc(k.bijnaam)} heeft nog niet geoefend. Na de eerste oefenbeurt staat hier uw ouderplan.</p></div>`}
    <div class="rs-slim"><h3><span aria-hidden="true">⚡</span> Slimme Start</h3>
      <p class="rs-tel"><span>${rsMeer(k.slim.totaal, 'keer', 'keer')} in totaal</span><span>${rsMeer(k.slim.week, 'keer', 'keer')} deze week</span><span>10 min herhalen + 10 min nieuw</span></p></div>
    <details class="rs-alle" id="rsAlle"${RS_OPEN ? ' open' : ''}><summary>Bekijk de cijfers: minuten, opgaven en vooruitgang</summary>${cijfers}</details>
    <h3>Per vak</h3>${tegels.length ? `<div class="rs-tegels">${tegels.join('')}</div>` : ''}${nogNiet.length ? `<p class="rs-nogniet klein zacht"><b>Nog niet geoefend:</b> ${esc(nogNiet.join(', '))}</p>` : ''}
    <p class="klein zacht">In de meeste vakken telt een vraag waarbij uw kind een hint gebruikte als fout. De analyse gaat over de laatste 30 dagen. Alles hier komt uit wat ${esc(k.bijnaam)} in de apps oefende. We bewaren welke vraag uw kind maakte en of die goed was. Bij een fout bewaren we soms ook het korte antwoord, zoals een getal of één woord. Dat wissen we na 2 jaar. Gebruik dit overzicht om samen te oefenen, niet als rapport of straf.</p>`;
}
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'rsAlle') RS_OPEN = e.target.open; }, true);
document.addEventListener('click', e => {
  const p = e.target.closest && e.target.closest('[data-rsper]'); if (p && RS) { RS_PER = p.dataset.rsper; rsTeken(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rskind]'); if (!b || !RS) return;
  RS_KIND = RS.kinderen.find(x => x.id === b.dataset.rskind) || RS_KIND; rsTeken();
});
async function laadResultaten() {
  const el = $('#resultaten'); if (!el) return;
  try { RS = await functie('ouder', { actie: 'resultaten' }); rsTeken(); }
  catch (e) { console.error('resultaten', e); el.innerHTML = `<p class="zacht klein">De resultaten laden lukte nu niet${e && e.message ? ` (${esc(e.message)})` : ''}. Probeer het over een paar minuten nog eens.</p>`; }
}
