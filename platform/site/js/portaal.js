// Ouderportaal: abonnement, kinderen, koppelen en gegevens. © 2026 Op Niveau
'use strict';
const GROEPEN = ['groep 3', 'groep 4', 'groep 5', 'groep 6', 'groep 7', 'groep 8',
  'klas 1 vmbo', 'klas 2 vmbo', 'klas 3 vmbo', 'klas 4 vmbo', 'klas 1 havo', 'klas 2 havo', 'klas 3 havo', 'klas 4 havo', 'klas 5 havo',
  'klas 1 vwo', 'klas 2 vwo', 'klas 3 vwo', 'klas 4 vwo', 'klas 5 vwo', 'klas 6 vwo'];
// volgorde = volgorde op het scherm (Sander 28-12); de pakketlogica gebruikt APP_VOLGORDE
const APPNAAM_ALLE = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', lezen: 'Begrijpend Lezen op Niveau', engels: 'Engels op Niveau', natuur: 'Natuur & Techniek op Niveau', geschiedenis: 'Geschiedenis op Niveau', topo: 'Topo op Niveau', burgerschap: 'Burgerschap op Niveau', verkeer: 'Verkeer op Niveau', economie: 'Economie op Niveau', digitaal: 'Digitaal op Niveau', typen: 'Typen op Niveau', woordjes: 'Woordjes op Niveau' };
// Alleen gelanceerde vakken laten zien (ook bij een gratis account met alle apps). Erbij: OPNIVEAU.vakken in config.js.
const VAK_LIVE = (window.OPNIVEAU || {}).vakken;   // zonder lijst: alle apps (zoals bij toon)
const schermPlek = a => { const n = Object.keys(APPNAAM_ALLE).indexOf(a); return n < 0 ? 99 : n };
const opSchermVolgorde = l => l.slice().sort((a, b) => schermPlek(a) - schermPlek(b));
const APPNAAM = Array.isArray(VAK_LIVE) ? Object.fromEntries(Object.entries(APPNAAM_ALLE).filter(([a]) => VAK_LIVE.includes(a))) : APPNAAM_ALLE;
const PAKKET = { combi: { naam: 'Rekenen + Taal', apps: ['rekenen', 'taal'] }, rekenen: { naam: 'Alleen Rekenen', apps: ['rekenen'] }, taal: { naam: 'Alleen Taal', apps: ['taal'] }, woordjes: { naam: 'Alleen Woordjes', apps: ['woordjes'] }, engels: { naam: 'Alleen Engels', apps: ['engels'] }, geschiedenis: { naam: 'Alleen Geschiedenis', apps: ['geschiedenis'] }, topo: { naam: 'Alleen Topo', apps: ['topo'] }, verkeer: { naam: 'Alleen Verkeer', apps: ['verkeer'] }, typen: { naam: 'Alleen Typen', apps: ['typen'] }, natuur: { naam: 'Alleen Natuur & Techniek', apps: ['natuur'] }, burgerschap: { naam: 'Alleen Burgerschap', apps: ['burgerschap'] }, lezen: { naam: 'Alleen Begrijpend Lezen', apps: ['lezen'] }, digitaal: { naam: 'Alleen Digitaal', apps: ['digitaal'] }, compleet: { naam: 'Compleet (alle vakken)', apps: ['rekenen', 'taal', 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur', 'burgerschap', 'lezen', 'digitaal'] } };
// Sander 9-12: kiezen is nog maar Compleet (alle vakken, per maand of per jaar) of één vak. Typen los is de typcursus.
const KEUZES = ['compleet', 'rekenen', 'taal', 'topo', 'engels', 'lezen', 'natuur', 'burgerschap', 'geschiedenis', 'verkeer'];   // elk vak dat prijzen.html los aanbiedt (keuring 31, 1-1-2027)
// extra modules bij een pakket (de prijs komt van de server)
const EXTRA_NAAM = { woordjes: 'Woordjes op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', topo: 'Topo op Niveau', verkeer: 'Verkeer op Niveau', typen: 'Typen op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau', lezen: 'Begrijpend Lezen op Niveau', digitaal: 'Digitaal op Niveau' };
const EXTRA_INFO = {
  woordjes: { kort: 'Woordjes', uitleg: 'Woordjes Engels, Duits, Frans en Spaans leren voor de middelbare school', bewaard: 'De woordenlijsten blijven bewaard als u het later weer aanzet.' },
  engels:   { kort: 'Engels', uitleg: 'Engels luisteren, lezen, grammatica en spreken op het eigen niveau, van groep 3 tot het eindexamen', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  geschiedenis: { kort: 'Geschiedenis', uitleg: 'De tien tijdvakken en de Canon van Nederland, van groep 5 tot klas 3', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  topo: { kort: 'Topo', uitleg: 'Topografie van Nederland, Europa en de wereld op een echte kaart, van groep 4 tot de brugklas', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  verkeer: { kort: 'Verkeer', uitleg: 'Lopen, fietsen, verkeersborden en voorrang, met filmpjes en oefenexamens, van groep 3 tot klas 4', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  natuur: { kort: 'Natuur & Techniek', uitleg: 'Je lichaam, dieren en planten, stoffen, energie, aarde en techniek, met proefjes, van groep 3 tot klas 3', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  typen: { kort: 'Typen', uitleg: 'Blind typen met tien vingers, van de thuisrij tot het typdiploma, van groep 5 tot volwassen', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  burgerschap: { kort: 'Burgerschap', uitleg: 'Democratie, rechtsstaat, grondrechten, samenleven, geld en mediawijsheid, van groep 5 tot maatschappijleer', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  lezen: { kort: 'Begrijpend Lezen', uitleg: 'Korte echte teksten per onderwerp, het bewijs zoeken in de tekst en slim herhalen, van groep 3 tot en met 6 vwo, met oefenexamens voor vmbo, havo en vwo', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
  digitaal: { kort: 'Digitaal', uitleg: 'Digitale geletterdheid: veilig en slim online, media, programmeren en computers, van groep 3 tot klas 3', bewaard: 'De voortgang blijft bewaard als u het later weer aanzet.' },
};
const PER = { maand: 'per maand', jaar: 'per jaar' };
let ST = null, KIND_BEWERK = null, extraTekstNu = null, HERROEP_BEWIJS = null;
// het adres bij het openen (prijzen.js kan het daarna aanpassen)
const START = new URLSearchParams(location.search);
// cadeau en agenda-herinnering staan pas aan als config.js cadeau: true heeft (Sander 11-12: nog niet op de site)
const CADEAU_AAN = !!(window.OPNIVEAU || {}).cadeau, MET_CADEAU = CADEAU_AAN && START.has('cadeau');
// de keuze van de prijzenpagina (pakket en termijn) onthouden we tot het aanmelden klaar is
const KEUZE = (() => {
  const q = new URLSearchParams(location.search), k = {};
  try { Object.assign(k, JSON.parse(sessionStorage.getItem('opniveau-keuze') || '{}')); } catch (e) {}
  if (PAKKET[q.get('pakket')]) k.pakket = q.get('pakket');
  if (PER[q.get('plan')]) k.plan = q.get('plan');
  if (/^[1-4]$/.test(q.get('n') || '')) k.n = +q.get('n');
  if (q.has('extra')) k.extra = q.get('extra').split(',').filter(x => EXTRA_NAAM[x]);
  try { sessionStorage.setItem('opniveau-keuze', JSON.stringify(k)); } catch (e) {}
  return k;
})();

async function laad() {
  const { data } = await sb.auth.getSession();
  // "Typcursus kopen" zonder account: meteen naar het kopen van alleen de typcursus (wie al een account heeft, logt daar in)
  if (!data.session && START.get('kopen') === 'typen' && !START.has('aanmelden') && !START.has('inloggen')) { location.replace('account.html?aanmelden=1&kopen=typen'); return; }
  if (!data.session) {
    toon('#inlog'); toon('#portaal', false); toon('#uitlog', false);
    // terug van iDEAL in een andere browser (bijvoorbeeld via de bank-app): hier is de ouder nog niet ingelogd
    if (START.get('betaling') === 'terug') toon('#terugVanIdeal');
    return;
  }
  toon('#inlog', false); toon('#portaal', !window.CODES_OPEN); toon('#uitlog');
  const oud = !/@ouder\.op-niveau\.nl$/.test(data.session.user.email || '');
  $('#wieBen').textContent = 'U bent ingelogd met uw accountcode.';
  // oud account met een e-mailadres: eerst overstappen op een accountcode (het e-mailadres verdwijnt dan)
  if (oud) return overstappen();
  try {
    const [st, kin, vg, ap] = await Promise.all([
      functie('ouder', { actie: 'status' }),
      sb.from('kinderen').select('*').order('aangemaakt'),   // * : ook leessteun/rekensteun (dyslexie- en dyscalculiemodus)
      sb.from('voortgang').select('kind_id, app, staat, vak, bijgewerkt'),
      sb.from('apparaten').select('id, kind_id, omschrijving, aangemaakt, laatst_gezien, ingetrokken').is('ingetrokken', null).order('aangemaakt'),
    ]);
    for (const r of [kin, vg, ap]) if (r.error) throw r.error;
    ST = { st, kinderen: kin.data, voortgang: vg.data, apparaten: ap.data };
    tekenStappen(); tekenEinde(); tekenAbonnement(); tekenTypcursus(); tekenKinderen(); tekenKoppelNu(); tekenReview(); laadWeek();
  } catch (e) { melding(e.message, true); }
}

// ---------- wat moet de ouder nog doen? ----------
function tekenStappen() {
  const { st, kinderen, apparaten } = ST, ab = st.abonnement;
  const loopt = ab && ['proef', 'actief', 'achterstand', 'opgezegd'].includes(ab.status) && st.toegang.ok;
  const stappen = [
    ['Account gemaakt', true, 'U bent ingelogd.'],
    ['Kind toevoegen', kinderen.length > 0, 'Klik bij "Kinderen" op "Kind toevoegen". Alleen een bijnaam en de groep of klas.'],
    st.maandcode ? ['Gratis maand gestart', true, ''] : ['Gratis proefweek starten', !!loopt || !!(st.aankopen || []).length, 'Kies bij "Abonnement" een pakket en start de proefweek. U betaalt eenmalig €0,01 met iDEAL.'],
    ['Apparaat van uw kind koppelen', kinderen.length > 0 && kinderen.every(k => apparaten.some(a => a.kind_id === k.id)), 'Kies bij "Koppel het apparaat van uw kind" welk apparaat uw kind gebruikt en volg de stappen.'],
  ];
  // gratis maand: de herinnering in de agenda is het enige seintje over het einde (wij sturen niets), dus als laatste stap
  if (st.maandcode && ab && ab.betaald_tot && agendaKnop('maand', ab.betaald_tot, '')) stappen.push(['Zet de einddatum in uw agenda', agendaGezet(), `Tik bij "Abonnement" op "Zet een herinnering in mijn agenda". De gratis maand stopt op ${datum(ab.betaald_tot)}.`]);
  const nu = stappen.findIndex(s => !s[1]);
  toon('#stappen', nu >= 0);
  $('#stapLijst').innerHTML = stappen.map(([t, klaar, uitleg], i) =>
    `<li class="${klaar ? 'klaar' : i === nu ? 'nu' : ''}"><b class="nr">${klaar ? '✓' : i + 1}</b><span><b>${t}</b>${i === nu ? `<br><span class="klein zacht">${uitleg}</span>` : ''}</span></li>`).join('');
}

// ---------- einde van de gratis maand: een rustige kaart bovenaan (kwaliteitscontrole 31b) ----------
// Alleen in de laatste 7 dagen en daarna. Geen aftelklok en geen prijs; de knop springt naar het blok Abonnement.
function tekenEinde() {
  const { st } = ST, ab = st.abonnement, el = $('#eindeKaart');
  let t = '';
  if (ab && st.gratis && ab.betaald_tot) {
    const eind = +new Date(ab.betaald_tot), nu = Date.now();
    if (!st.toegang.ok) t = `<b>De gratis ${st.maandcode ? 'maand' : 'periode'} is voorbij.</b> Oefenen staat nu uit. De voortgang van uw ${ST.kinderen.length === 1 ? 'kind' : 'kinderen'} is bewaard en er is niets afgeschreven.`;
    else if (st.maandcode && nu >= eind) t = `<b>Uw gratis maand is voorbij.</b> De vakken blijven nog open tot en met ${datum(eind + COULANCE * 864e5)}. Er wordt niets afgeschreven.`;
    else if (st.maandcode && eind - nu <= 7 * 864e5) t = `<b>Uw gratis maand loopt tot en met ${datum(eind)}.</b> Er wordt niets afgeschreven. Daarna kiest u zelf of u verder wilt.`;
  }
  toon(el, !!t); if (!t) return;
  el.innerHTML = `<p class="m0">${t}</p><p class="m0 mt"><button type="button" class="knop zacht klein" id="eindeNaar">Bekijk wat u kunt kiezen</button></p>`;
  $('#eindeNaar').onclick = () => $('#abonnement').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- abonnement ----------
const STATUS = {
  proef: ['Gratis proefweek', 'ok'], actief: ['Actief', 'ok'], achterstand: ['Betaling mislukt', 'let'],
  opgezegd: ['Opgezegd', 'let'], beeindigd: ['Gestopt', 'uit'], wacht_op_betaling: ['Wacht op betaling', 'let'],
};
const extraVan = ab => (ab && Array.isArray(ab.extra) ? ab.extra : []).filter(x => EXTRA_NAAM[x] && x !== ab.pakket);
// welke apps horen bij het abonnement (pakket + extra's)
const appsVan = ab => ab ? (PAKKET[ab.pakket] || PAKKET.combi).apps.concat(extraVan(ab)) : [];
const kinderTekst = n => n === 1 ? '1 kind' : n + ' kinderen';
function tekenAbonnement() {
  const { st } = ST, ab = st.abonnement, el = $('#abonnement'), p = st.prijzen, n = Math.max(1, ST.kinderen.length);
  const loopt = ab && ['proef', 'actief', 'achterstand'].includes(ab.status) && st.toegang.ok;
  let h = '<h2>Abonnement</h2>' + herroepBewijs();
  // gratis account (door beheer gemaakt): geen bedragen, geen wijzigen of opzeggen
  if (ab && st.cadeau) {
    h += `<p class="rij"><span class="status ok">Cadeau</span><span><b>Compleet op Niveau</b> voor 1 kind</span></p>
      <p>Alle vakken staan open tot en met <b>${datum(new Date(st.cadeau.tot) - 864e5)}</b>. U betaalt niets en er wordt nooit iets afgeschreven. Daarna stopt het vanzelf; wilt u dan verder, dan kiest u hier zelf een abonnement.</p>
      <p class="klein zacht">Het cadeau is voor één kind. Wilt u een kind erbij? Mail ons via info@op-niveau.nl.</p>`;
  } else if (ab && st.cadeauGeweest && !st.toegang.ok) {
    h += '<p class="rij"><span class="status uit">Voorbij</span><span><b>Het jaar met het cadeau is voorbij.</b></span></p><p>De voortgang van uw kind is bewaard. Kies hieronder een abonnement om verder te gaan.</p>';
  } else if (ab && st.gratis && !st.toegang.ok) {
    h += `<p class="rij"><span class="status uit">Voorbij</span><span><b>Uw gratis periode is voorbij.</b></span></p><p>Er is niets afgeschreven. De voortgang van uw kinderen is bewaard. Wilt u verder? Kies hieronder een abonnement.</p>`;
  } else if (ab && st.gratis && st.maandcode) {
    h += `<p class="rij"><span class="status ok">Gratis</span><span><b>Gratis maand</b>: Compleet op Niveau voor ${kinderTekst(ST.kinderen.length || 1)}</span></p>
      <p>${+new Date(ab.betaald_tot) < Date.now() ? `Uw gratis maand is voorbij. De vakken blijven nog open tot en met <b>${datum(+new Date(ab.betaald_tot) + COULANCE * 864e5)}</b>.` : `Alle vakken staan open tot en met <b>${datum(ab.betaald_tot)}</b>.`} Tijdens de gratis maand betaalt u niets en wordt er niets afgeschreven. Daarna stopt het vanzelf. Verder oefenen na de gratis maand is betaald: dat kiest u alleen als u dat zelf wilt, hier in het portaal. Een kind erbij kost niets.</p>`
      + (st.maandVerder ? '<div id="maandTerugblik" class="maandterugblik" aria-live="polite"><p class="zacht klein">Uw maand wordt opgehaald…</p></div>' : agendaKnop('maand', ab.betaald_tot, ''));
  } else if (ab && st.gratis) {
    const eind = ab.betaald_tot && new Date(ab.betaald_tot).getFullYear() < 2100 ? `Het account is geldig tot en met <b>${datum(ab.betaald_tot)}</b>.` : 'Er is geen einddatum.';
    h += `<p class="rij"><span class="status ok">Gratis</span><span><b>Gratis account</b> voor ${kinderTekst(ST.kinderen.length || 1)}</span></p>
      <p>Alle apps staan open en u betaalt niets. ${eind} Een kind erbij kost ook niets. Er wordt nooit iets afgeschreven.</p>`;
  } else if (ab && ab.status !== 'beeindigd') {
    const [t, k] = STATUS[ab.status] || [ab.status, ''];
    const pk = PAKKET[ab.pakket] ? ab.pakket : 'combi', per = PER[ab.plan] || '';
    const ex = extraVan(ab);
    const bedrag = ab.bedrag ? euro(ab.bedrag) : euroC(gezinsprijs(pk, ab.plan, n, p.pakketten ? p : TARIEVEN, ex).totaal);
    const w = ab.wijziging && PAKKET[ab.wijziging.pakket] ? ab.wijziging : null;
    h += `<p class="rij"><span class="status ${k}">${esc(t)}</span><span><b>${keuzeNaam({ pakket: pk, extra: ex })}</b>${w ? '' : ` · ${bedrag} ${per}`} voor ${kinderTekst(ST.kinderen.length || 1)}</span></p>`;
    if (w) h += `<p class="concept">Vanaf <b>${datum(ab.betaald_tot)}</b>: ${esc(keuzeNaam(w))} · ${bedrag} ${PER[w.plan]}. Tot die datum blijft alles zoals het nu is.</p>`;
    if (ab.status === 'proef') h += `<p>Uw gratis proefweek loopt tot en met <b>${datum(ab.proef_eind)}</b>. Daarna wordt ${bedrag} ${per} automatisch afgeschreven. Zegt u voor die datum op, dan betaalt u niets.</p>`;
    if (ab.status === 'proef') h += agendaKnop('proef', ab.proef_eind, `${bedrag} ${per}`);
    if (ab.status === 'actief' && st.proefGeweigerd) h += `<p class="concept"><b>Uw bankrekening had al eens een gratis week.</b> Daarom is uw abonnement meteen gestart, zonder gratis week. Het eerste bedrag (${bedrag}) wordt binnen een paar dagen afgeschreven. Wilt u dat niet? Kies dan hieronder "Overeenkomst herroepen": u krijgt alles terug.</p>`;
    if (ab.status === 'actief' && !st.proefGeweigerd) h += `<p>Betaald tot ${datum(ab.betaald_tot)}. Daarna wordt het automatisch verlengd${w ? '.' : CADEAU_AAN ? `. <b>Volgende afschrijving: ${bedrag}</b> rond ${datum(ab.betaald_tot)}.` : ` (${bedrag} ${per}).`}</p>`;
    if (ab.status === 'actief' && !st.proefGeweigerd && (w ? w.plan : ab.plan) === 'jaar') h += agendaKnop('jaar', ab.betaald_tot, w ? '' : `${bedrag} ${per}`);
    if (ab.status === 'achterstand') h += st.toegang.ok
      ? `<p><b>De laatste betaling is niet gelukt.</b> Uw kinderen kunnen nog oefenen tot en met ${datum(st.toegang.tot - 864e5)}. Betaal hieronder met iDEAL om door te gaan.</p>`
      : '<p><b>De laatste betaling is niet gelukt</b>, daarom is het oefenen gepauzeerd. De voortgang van uw kinderen is bewaard. Betaal hieronder met iDEAL en ze kunnen direct verder.</p>';
    if (ab.status === 'opgezegd') h += st.toegang.ok ? `<p>U heeft opgezegd. Uw kinderen kunnen oefenen tot en met ${datum(ab.betaald_tot)}.</p>` : '<p>Uw abonnement is gestopt.</p>';
    if (ab.status === 'wacht_op_betaling') h += '<p class="concept" aria-live="polite"><b>Even geduld, we controleren uw betaling.</b> Deze pagina werkt zichzelf bij zodra de betaling binnen is; dat duurt meestal een paar seconden. U hoeft niets te doen. <button class="knop zacht klein" id="vernieuw">Nu controleren</button></p>';
    if (loopt) h += `<p class="klein zacht">Voegt u een kind toe of haalt u er een weg, dan past het bedrag zich aan vanaf de volgende afschrijving (2e kind 20% korting, 3e 30%, 4e 40%).</p>`;
    if (loopt && ['proef', 'actief'].includes(ab.status)) h += wijzigBlok(ab, pk, ex, n, p);
    // proefweek: opzeggen = de gratis week afmaken en daarna niets betalen (groot en bovenaan); herroepen staat kleiner eronder
    if (loopt && ab.status === 'proef') h += `<div class="concept stopkeuze"><h3>Niet verder na de gratis week?</h3><p>Zeg dan op. Uw kinderen oefenen gewoon door tot en met <b>${datum(ab.proef_eind)}</b>. Daarna stopt het vanzelf en betaalt u niets.</p><p><button class="knop klein" id="opzeggen">Opzeggen: gratis week afmaken, daarna niets betalen</button></p></div>`;
    else if (loopt) h += `<details><summary>Abonnement opzeggen</summary><p>${ab.plan === 'jaar'
      ? 'U kunt altijd opzeggen. Het jaar wordt dan niet verlengd en uw kinderen houden toegang tot het einde van het betaalde jaar. Het eerste jaar wordt niet terugbetaald. Is het jaar al eens automatisch verlengd, dan loopt de toegang nog één maand door en krijgt u de rest van het jaar vanzelf terug.'
      : 'U houdt toegang tot het einde van de periode die u al betaald heeft. Daarna wordt er niets meer afgeschreven.'}</p><p><button class="knop zacht klein" id="opzeggen">Abonnement opzeggen</button></p></details>`;
    // bedenktijd: alleen zichtbaar tot 14 dagen na aanmelden
    // bedenktijd (EU-herroepingsfunctie, sinds 19-6-2026): zichtbaar zolang de 14 dagen lopen, met een bevestigingsstap en een bewijs
    if (st.herroepenTot) h += `<div class="concept herroepvak" id="herroepVak"><h3>Overeenkomst herroepen</h3><p>U heeft bedenktijd tot en met <b>${datum(new Date(st.herroepenTot) - 864e5)}</b>. Herroept u, dan stopt het abonnement direct en krijgt u terug wat u betaald heeft voor de tijd na vandaag, ook de € 0,01 van het aanmelden. Dat staat meestal binnen een paar werkdagen op uw rekening. U hoeft geen reden te geven.</p>${ab.status === 'proef' ? '<p><b>Let op:</b> herroepen stopt vandaag al. Wilt u de gratis week afmaken? Kies dan hierboven <b>Opzeggen</b>.</p>' : ''}<p><button class="knop gevaar klein" id="herroepen">Overeenkomst herroepen</button></p></div>`;
  }
  if (!loopt || ab.status === 'achterstand' || st.maandVerder) {
    const naMaand = !!st.maandVerder, proef = st.proefMogelijk && !naMaand, geenKind = !ST.kinderen.length;
    const kPakket = [(ab && ab.status === 'achterstand' && ab.pakket) || KEUZE.pakket || 'compleet'].map(x => (KEUZES.includes(x) && zichtbaar(x)) || (ab && ab.status === 'achterstand') ? x : 'compleet')[0], kPlan = naMaand ? '' : (ab && ab.status === 'achterstand' && ab.plan) || KEUZE.plan || 'maand';   // na de gratis maand niets vooraf aangevinkt (keuring 16)
    const prijsVan = (id, plan) => euroC(gezinsprijs(id, plan, n, p).totaal);
    // prijs van een extra bij het gekozen pakket (Topo is goedkoper bij Rekenen of Taal: staffel)
    const extraTekst = (x, pk) => PAKKET[pk] && PAKKET[pk].alleenJaar ? `${euroC(gezinsprijs(pk, 'jaar', n, p, [x]).totaal - gezinsprijs(pk, 'jaar', n, p).totaal)} per jaar extra.` : `${euroC(gezinsprijs(pk, 'maand', n, p, [x]).totaal - gezinsprijs(pk, 'maand', n, p).totaal)} per maand of ${euroC(gezinsprijs(pk, 'jaar', n, p, [x]).totaal - gezinsprijs(pk, 'jaar', n, p).totaal)} per jaar extra.`;
    extraTekstNu = extraTekst;
    h += naMaand ? `<h3>Verder na uw gratis maand?</h3>
      <p>${+new Date(ab.betaald_tot) < Date.now() ? 'Uw gratis maand is voorbij. Kiest u nu een abonnement, dan gaat het meteen verder, zonder onderbreking. U betaalt nu met iDEAL het eerste bedrag; de betaalde periode begint vandaag.' : `Uw gratis maand loopt door tot en met <b>${datum(ab.betaald_tot)}</b>. Kiest u nu een abonnement, dan gaat het daarna verder zonder onderbreking. U betaalt nu met iDEAL het eerste bedrag; de betaalde periode begint pas na uw gratis maand.`} Er komt geen extra gratis week bij. Kiest u niets, dan stopt het vanzelf en wordt er niets afgeschreven.</p>`
      : `<p>${proef ? `<b>Probeer het ${p.proef.dagen} dagen gratis.</b> Kies wat er daarna gebeurt:` : 'Kies uw abonnement:'}</p>`;
    h += `
      ${geenKind ? '<p class="concept">Voeg eerst hieronder bij "Kinderen" uw kind toe. Daarna kunt u starten.</p>' : ''}
      <p class="label">Pakket <span class="zacht klein">(prijs voor ${kinderTekst(n)}${n > 1 ? ', met gezinskorting' : ''})</span></p>
      ${KEUZES.concat(KEUZES.includes(kPakket) ? [] : [kPakket]).filter(id => PAKKET[id] && p.pakketten && p.pakketten[id] && (zichtbaar(id) || id === kPakket)).map(id => `<label class="vink"><input type="radio" name="pakket" value="${id}" ${id === kPakket ? 'checked' : ''}> <span><b>${PAKKET[id].naam}</b>: ${p.pakketten[id].maand ? `${prijsVan(id, 'maand')} per maand of ` : ''}${prijsVan(id, 'jaar')} per jaar${id === 'compleet' ? ' <span class="status ok">aanbevolen</span> <span class="zacht klein">Nieuwe vakken komen er vanzelf bij.</span>' : ''}</span></label>`).join('')}
      ${Object.keys(EXTRA_INFO).filter(x => p.extra && p.extra[x] && zichtbaar(x) && ab && ab.status === 'achterstand' && extraVan(ab).includes(x)).map(x => `<label class="vink extraRij${PAKKET[kPakket].apps.includes(x) ? ' verborgen' : ''}" data-module="${x}"><input type="checkbox" class="vExtra" value="${x}" ${(KEUZE.extra || (ab && ab.status === 'achterstand' ? extraVan(ab) : [])).includes(x) ? 'checked' : ''}> <span><b>${EXTRA_NAAM[x]} erbij</b>: <span class="extraPrijs" data-module="${x}">${extraTekst(x, kPakket)}</span> <span class="zacht klein">${EXTRA_INFO[x].uitleg}.</span></span></label>`).join('')}
      <p class="label">Betalen</p>
      <label class="vink"><input type="radio" name="plan" value="maand" ${kPlan === 'maand' ? 'checked' : ''}> <span><b>Per maand</b>, elke maand opzegbaar</span></label>
      <label class="vink"><input type="radio" name="plan" value="jaar" ${kPlan === 'jaar' ? 'checked' : ''}> <span><b>Per jaar</b>, voordeliger. Opzeggen kan altijd. Na de bedenktijd van 14 dagen krijgt u het eerste jaar niet terug.</span></label>
      <label class="vink"><input type="checkbox" id="vAkkoord"> <span>Ik ga akkoord met de <a href="voorwaarden.html" target="_blank">algemene voorwaarden</a> en heb de <a href="privacy.html" target="_blank">privacyverklaring</a> gelezen.</span></label>
      <label class="vink"><input type="checkbox" id="vDirect"> <span>${naMaand ? 'Mijn abonnement sluit aan op mijn gratis maand. Bedenk ik me binnen 14 dagen, dan betaal ik alleen voor de betaalde dagen die al voorbij zijn' : 'Ik wil direct beginnen. Bedenk ik me binnen 14 dagen, dan betaal ik alleen voor de dagen die ik al gebruikte'}${proef ? ' na de gratis proefweek. Ik weet dat na de proefweek automatisch het gekozen bedrag wordt afgeschreven tot ik opzeg' : ''}.</span></label>
      ${naMaand ? '<p class="concept" id="verderBedrag" aria-live="polite"></p>' : ''}
      <p><button class="knop" id="startKnop" ${geenKind ? 'disabled' : ''}>${proef ? `Start ${p.proef.dagen} dagen gratis` : naMaand ? 'Verder na mijn gratis maand: betaal met iDEAL' : 'Betaal met iDEAL'}</button></p>
      <p class="klein zacht">${proef ? 'U gaat naar iDEAL en betaalt eenmalig €0,01. Daarmee bevestigt u uw bankrekening en geeft u toestemming voor de automatische incasso na de proefweek.' : 'U betaalt via Mollie met iDEAL. Daarmee geeft u ook toestemming voor de automatische incasso van de volgende periodes.'}</p>`;
  }
  if (CADEAU_AAN && (!loopt || ab.status === 'proef' || st.cadeau)) h += cadeauBlok();
  el.innerHTML = h;
  const k = $('#startKnop'); if (k) k.onclick = start;
  const ck = $('#cadeauKnop'); if (ck) ck.onclick = cadeauInwisselen;
  const bb = $('#bewijsBestand'); if (bb) bb.onclick = bewaarBewijs;
  const bp = $('#bewijsPrint'); if (bp) bp.onclick = () => { const d = $('details#herroepBewijs'); if (d) d.open = true; document.body.classList.add('bewijsprint'); window.print(); document.body.classList.remove('bewijsprint'); };
  const ag = $('#agendaKnop'); if (ag) ag.onclick = () => agendaBewaar(JSON.parse(ag.dataset.agenda));
  if ($('#maandTerugblik')) laadMaandTerugblik();
  for (const v of el.querySelectorAll('.wKeuze')) v.onchange = toonWijzigPrijs;
  if ($('#wijzigPrijs')) toonWijzigPrijs();
  const ao = $('#appsOpslaan'); if (ao) ao.onclick = appsOpslaan;
  const nc = $('#naarCompleet'); if (nc) nc.onclick = naarCompleet;
  const tk = $('#termijnKnop'); if (tk) tk.onclick = termijnWisselen;
  // Compleet kan alleen per jaar
  const planVoor = pk => { const m = el.querySelector('input[name=plan][value=maand]'), j = el.querySelector('input[name=plan][value=jaar]'); if (!m || !j) return; m.disabled = !!(PAKKET[pk] && PAKKET[pk].alleenJaar); if (m.disabled) j.checked = true; };
  for (const r of el.querySelectorAll('input[name=pakket]')) r.onchange = () => { for (const x of el.querySelectorAll('.extraRij')) x.classList.toggle('verborgen', PAKKET[r.value].apps.includes(x.dataset.module)); if (extraTekstNu) for (const x of el.querySelectorAll('.extraPrijs')) x.textContent = extraTekstNu(x.dataset.module, r.value); planVoor(r.value); };
  const gekozenPk = el.querySelector('input[name=pakket]:checked'); if (gekozenPk) planVoor(gekozenPk.value);
  // na de gratis maand: het totaalbedrag van nu (met gezinskorting) en de dag waarop de betaalde periode begint, vóór het betalen
  const vb = $('#verderBedrag');
  if (vb) { const toonVerder = () => { const pk = el.querySelector('input[name=pakket]:checked'), pl = el.querySelector('input[name=plan]:checked'); if (!pk) return;
      const n = Math.max(1, ST.kinderen.length), begin = +new Date(st.maandVerder) > Date.now() ? new Date(+new Date(st.maandVerder) + 864e5) : new Date();
      if (!pl) { vb.innerHTML = `Kies per maand of per jaar. Daarna ziet u hier het bedrag. De betaalde periode begint op <b>${datum(begin)}</b>.`; return; }
      vb.innerHTML = `U betaalt nu <b>${euroC(gezinsprijs(pk.value, pl.value, n, p).totaal)}</b> ${PER[pl.value]} voor ${kinderTekst(n)}${n > 1 ? ' (met gezinskorting)' : ''}. De betaalde periode begint op <b>${datum(begin)}</b>${pl.value === 'jaar' ? '; na dat jaar wordt het automatisch met een jaar verlengd, tot u opzegt. Opzeggen kan altijd, hier in uw account' : '; daarna wordt elke maand automatisch afgeschreven tot u opzegt'}.`; };
    for (const r of [...el.querySelectorAll('input[name=pakket]'), ...el.querySelectorAll('input[name=plan]')]) r.addEventListener('change', toonVerder);
    toonVerder(); }
  const o = $('#opzeggen'); if (o) o.onclick = opzeggen;
  const hr = $('#herroepen'); if (hr) hr.onclick = herroepen;
  const v = $('#vernieuw'); if (v) v.onclick = laad;
}
// ---------- herinnering in de agenda vóór een afschrijving ----------
// Er is geen e-mailadres, dus wij kunnen niets sturen. De ouder zet zelf een afspraak in de eigen agenda:
// het .ics-bestand wordt hier in de browser gemaakt en gaat nergens heen.
const AGENDA_DAGEN = 2;
// gratis maand: 5 dagen vooraf, zodat de ouder rustig kan kijken hoe het ging (wens 27, 29-12)
const COULANCE = 7;   // dagen dat de vakken na de gratis maand nog open blijven (COULANCE_DAGEN op de server)
const agendaDagen = soort => soort === 'maand' ? 5 : AGENDA_DAGEN;
function agendaKnop(soort, moment, bedragTekst) {
  if ((!CADEAU_AAN && soort !== 'maand') || !moment || +new Date(moment) - agendaDagen(soort) * 864e5 < Date.now()) return '';
  const g = { soort, moment, bedrag: bedragTekst };
  return `<p class="rij agenda"><button class="knop zacht klein" type="button" id="agendaKnop" data-agenda="${esc(JSON.stringify(g))}">Zet een herinnering in mijn agenda</button>
    <span class="klein zacht">${agendaDagen(soort)} dagen vóór ${soort === 'proef' ? 'het einde van de gratis week' : soort === 'maand' ? 'het einde van de gratis maand' : 'de verlenging'}. U ziet dan nog op tijd wat er gebeurt.</span></p>`;
}
const icsDatum = d => '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');   // de dag zoals de ouder hem ziet
// regels langer dan 75 tekens vouwen (RFC 5545), anders lezen sommige agenda's ze niet goed
const icsVouw = r => { const u = []; let s = r; while (s.length > 70) { u.push(s.slice(0, 70)); s = ' ' + s.slice(70); } return u.concat(s).join('\r\n'); };
const icsTekst = s => String(s).replace(/\\/g, '\\\\').replace(/[;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function agendaBestand({ soort, moment, bedrag }, nu = new Date()) {
  const dag = new Date(+new Date(moment) - agendaDagen(soort) * 864e5), volgende = new Date(+dag + 864e5);
  const titel = soort === 'proef' ? 'Op Niveau: gratis week stopt over 2 dagen' : soort === 'maand' ? 'Op Niveau: gratis maand stopt over 5 dagen' : 'Op Niveau: jaarabonnement wordt over 2 dagen verlengd';
  const tekst = (soort === 'maand'
    ? `De gratis maand loopt tot en met ${datum(moment)}. Daarna stopt het vanzelf en wordt er niets afgeschreven. In het portaal ziet u hoe uw kinderen oefenden en kunt u kiezen of u verder wilt.`
    : soort === 'proef'
    ? `De gratis week loopt tot en met ${datum(moment)}. Daarna wordt ${bedrag || 'het bedrag van uw abonnement'} automatisch afgeschreven. Wilt u niet verder? Zeg dan vóór die datum op.`
    : `Rond ${datum(moment)} wordt uw jaarabonnement verlengd${bedrag ? ` en ${bedrag} afgeschreven` : ''}. Wilt u niet verder? Zeg dan vóór die datum op.`)
    + '\nInloggen met uw accountcode: https://op-niveau.nl/account.html';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Op Niveau//Herinnering//NL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:opniveau-${soort}-${icsDatum(dag)}@op-niveau.nl`, `DTSTAMP:${nu.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${icsDatum(dag)}`, `DTEND;VALUE=DATE:${icsDatum(volgende)}`,
    `SUMMARY:${icsTekst(titel)}`, `DESCRIPTION:${icsTekst(tekst)}`, 'URL:https://op-niveau.nl/account.html',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${icsTekst(titel)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].map(icsVouw).join('\r\n') + '\r\n';
}
const agendaGezet = () => { try { return localStorage.getItem('opn-agenda-maand') === '1'; } catch (e) { return false; } };
function agendaBewaar(g) {
  if (g.soort === 'maand') { try { localStorage.setItem('opn-agenda-maand', '1'); } catch (e) {} if (ST) tekenStappen(); }
  const url = URL.createObjectURL(new Blob([agendaBestand(g)], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'op-niveau-herinnering.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  melding('Open het bestand om de herinnering in uw agenda te zetten.');
}

// ---------- cadeau inwisselen (ook voor wie al een account heeft) ----------
function cadeauBlok() {
  const uitLink = (location.hash.match(/[#&]c=([A-Za-z0-9-]{12,20})/) || [])[1] || '';
  return `<details class="wijzig" id="cadeauVak"${MET_CADEAU ? ' open' : ''}><summary><b>Heeft u een cadeaucode?</b></summary>
    <p class="klein">Met een cadeaucode krijgt één kind een jaar alle vakken van Compleet op Niveau. Er wordt niets afgeschreven.${ST.st.cadeau ? ' Een tweede code verlengt het cadeau met een jaar.' : ST.st.abonnement && ST.st.abonnement.status === 'proef' ? ' Uw gratis proefweek stopt dan; de incasso daarna gaat niet door.' : ''}</p>
    <label class="label" for="cadeauCode">Cadeaucode</label>
    <input type="text" id="cadeauCode" class="codeveld" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="OPN-XXXX-XXXX-XXXX" maxlength="30" value="${esc(uitLink.toUpperCase())}">
    <label class="vink"><input type="checkbox" id="cadeauAkkoord"> <span>Ik ga akkoord met de <a href="voorwaarden.html#cadeau" target="_blank">algemene voorwaarden</a>.</span></label>
    <p><button class="knop klein" type="button" id="cadeauKnop">Cadeau inwisselen</button></p></details>`;
}
async function cadeauInwisselen(e) {
  const code = $('#cadeauCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^OPN(?=.{12}$)/, '');
  if (code.length !== 12) return melding('Vul de cadeaucode in, bijvoorbeeld OPN-ABCD-EFGH-JKLM.', true);
  if (!$('#cadeauAkkoord').checked) return melding('Zet eerst het vinkje bij de voorwaarden.', true);
  e.target.disabled = true;
  try {
    await functie('ouder', { actie: 'cadeau_inwisselen', code, akkoord: ST.st.voorwaarden });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    melding('Gelukt, het cadeau is ingewisseld! Alle vakken staan open.', false, 9000);
    await laad();
  } catch (err) { e.target.disabled = false; melding(err.message, true, 9000); }
}
async function start(e) {
  if (!document.querySelector('input[name=plan]:checked')) return melding('Kies eerst per maand of per jaar.', true);
  if (!$('#vAkkoord').checked || !$('#vDirect').checked) return melding('Zet eerst beide vinkjes.', true);
  e.target.disabled = true;
  try {
    const plan = document.querySelector('input[name=plan]:checked').value, pakket = document.querySelector('input[name=pakket]:checked').value;
    const extra = [...document.querySelectorAll('.vExtra')].filter(v => v.checked && v.value !== pakket).map(v => v.value).sort();
    const j = await functie('ouder', { actie: 'start', pakket, plan, extra, akkoord: ST.st.voorwaarden, directStarten: true });
    if (!/^https:\/\/[a-z0-9.-]+\//i.test(j.betaalUrl)) throw new Error('Onverwachte betaallink');
    location.href = j.betaalUrl;
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
// ---------- typcursus: eenmalig kopen, 2 jaar toegang voor alle kinderen ----------
function tekenTypcursus() {
  const el = $('#typcursus'); if (!el) return;
  const { st } = ST, a = st.prijzen && st.prijzen.aankopen && st.prijzen.aankopen.typen;
  if (!a) { el.hidden = true; return; }
  el.hidden = false;
  const actief = (st.aankopen || []).find(x => x.product === 'typen');
  const inAbo = st.toegang.ok && appsVan(st.abonnement).includes('typen');
  let h = '<h2>Typcursus</h2>';
  if (actief) h += `<p class="rij"><span class="status ok">Gekocht</span><span><b>Typen op Niveau</b> voor al uw kinderen, tot en met ${datum(new Date(actief.tot) - 864e5)}.</span></p><p class="klein zacht">Koppel bij "Kinderen" het apparaat van uw kind aan Typen op Niveau. U koos bij het kopen op ${datum(actief.gekocht)} om direct te beginnen en zag daarmee af van de bedenktijd.</p>`;
  else if (inAbo) h += `<p>Typen op Niveau zit al in uw abonnement. U hoeft de cursus niet apart te kopen.${st.typenVanaf ? ` Typen gaat open op ${datum(st.typenVanaf)}, na de bedenktijd van 14 dagen.` : ''}</p>`;
  else {
    // los te koop, als extra: ingeklapt, zodat het niet lijkt alsof het bij het abonnement hoort (alleen open via de knop in de Typen-app)
    h = `<details class="wijzig typenaanbod"${START.get('kopen') === 'typen' ? ' open' : ''}><summary><b>Typcursus: ${euro(a.bedrag)} eenmalig, 2 jaar toegang</b><br><span class="klein">Geen abonnement. Heeft u Compleet? Dan zit Typen er al in.</span></summary>`;
    h += `<p><b>Leer blind typen met tien vingers</b>, van de thuisrij tot het typdiploma. Voor groep 5 tot volwassen.</p>
      <p class="rij"><span class="ruimte">Eenmalig, voor al uw kinderen, 2 jaar toegang</span><span class="prijs">${euro(a.bedrag)}</span></p>
      <p class="klein zacht">Geen abonnement: u betaalt één keer en er wordt daarna niets meer afgeschreven. De eerste les kan uw kind gratis proberen in de app.</p>
      <label class="vink"><input type="checkbox" id="tAkkoord"> <span>Ik ga akkoord met de <a href="voorwaarden.html" target="_blank">algemene voorwaarden</a> en heb de <a href="privacy.html" target="_blank">privacyverklaring</a> gelezen.</span></label>
      <label class="vink"><input type="checkbox" id="tAfstand"> <span>Ik wil dat de cursus direct na het betalen opengaat. Ik weet dat ik daarmee afzie van de bedenktijd van 14 dagen en het bedrag daarna niet terugkrijg.</span></label>
      <p><button class="knop" id="kopenKnop">Koop de typcursus met iDEAL</button></p></details>`;
  }
  el.innerHTML = h;
  const k = $('#kopenKnop'); if (k) k.onclick = kopen;
}
async function kopen(e) {
  if (!$('#tAkkoord').checked || !$('#tAfstand').checked) return melding('Zet eerst beide vinkjes.', true);
  e.target.disabled = true;
  try {
    const j = await functie('ouder', { actie: 'kopen', product: 'typen', akkoord: ST.st.voorwaarden, afstand: true });
    if (!/^https:\/\/[a-z0-9.-]+\//i.test(j.betaalUrl)) throw new Error('Onverwachte betaallink');
    try { sessionStorage.setItem('opniveau-kopen', 'typen'); } catch (_) {}
    location.href = j.betaalUrl;
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
// ---------- abonnement wijzigen: apps erbij of eraf, per maand of per jaar ----------
// zelfde volgorde en regels als pakketUitApps op de server (Rekenen + Taal samen is altijd het voordelige pakket)
const APP_VOLGORDE = ['rekenen', 'taal', 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur', 'burgerschap', 'lezen', 'digitaal'];
function keuzeUitApps(apps, plan) {
  const set = APP_VOLGORDE.filter(a => apps.includes(a));
  if (!set.length) return null;
  const r = set.includes('rekenen'), t = set.includes('taal');
  const pakket = ['rekenen', 'taal', 'topo'].every(a => set.includes(a)) ? 'compleet' : r && t ? 'combi' : r ? 'rekenen' : t ? 'taal' : set.find(a => PAKKET[a]);
  if (!pakket) return null;
  return { pakket, extra: set.filter(a => !PAKKET[pakket].apps.includes(a)) };
}
const keuzeApps = k => (PAKKET[k.pakket] || PAKKET.combi).apps.concat((k.extra || []).filter(x => EXTRA_NAAM[x] && !(PAKKET[k.pakket] || PAKKET.combi).apps.includes(x)));
const keuzeNaam = k => k.pakket === 'compleet' ? 'Compleet (alle vakken)' : keuzeApps(k).map(a => (APPNAAM[a] || a).replace(' op Niveau', '')).join(' + ');
let WZ = null;
function wijzigBlok(ab, pk, ex, n, p) {
  const proef = ab.status === 'proef', wanneer = datum(ab.betaald_tot);
  // vlak voor (of tijdens) een afschrijving kan de server even niets wijzigen: zeg dat meteen, in plaats van pas na "opslaan"
  const af = Math.max(+new Date(ab.betaald_tot || Date.now()), Date.now());
  if (!proef && (!ab.betaald_tot || new Date(ab.betaald_tot) - Date.now() < 2 * 864e5)) {
    // naar Compleet kan wel (Sander 15-12); minder, of wisselen tussen per maand en per jaar, pas als de afschrijving binnen is
    const al = pk === 'compleet' || (ab.wijziging && ab.wijziging.pakket === 'compleet');
    const plan = ab.plan === 'jaar' ? 'jaar' : 'maand', c = p.pakketten && p.pakketten.compleet && p.pakketten.compleet[plan] ? gezinsprijs('compleet', plan, n, p).totaal : 0;
    const verschil = plan === 'jaar' && c ? Math.max(0, c - gezinsprijs(pk, 'jaar', n, p, ex).totaal) : 0;
    WZ = { ab, n, p, proef, huidig: { pakket: pk, extra: ex }, volgend: { pakket: pk, extra: ex, plan: ab.plan } };
    return `<h3>Abonnement wijzigen</h3>
    <p class="concept"><b>De afschrijving van ${datum(af)} is onderweg.</b> Een vak eraf zetten of overstappen tussen per maand en per jaar kan weer zodra die binnen is (meestal binnen een week, rond ${datum(af + 7 * 864e5)}). Opzeggen of herroepen kan altijd.</p>
    ${al || !c ? '' : `<p class="klein">Naar <b>Compleet</b> kan wel meteen: uw kind kan dan direct alle vakken gebruiken. ${plan === 'jaar'
      ? `Het verschil voor het nieuwe jaar (${euroC(verschil)}) wordt eenmalig via de automatische incasso afgeschreven.`
      : `De afschrijving die nu onderweg is, heeft nog het oude bedrag. Daarna betaalt u ${euroC(c)} per maand.`}</p>
    <p><button class="knop klein" id="naarCompleet">Overstappen naar Compleet</button></p>`}`;
  }
  const volgend = ab.wijziging && PAKKET[ab.wijziging.pakket] ? ab.wijziging : { pakket: pk, extra: ex, plan: ab.plan };
  WZ = { ab, n, p, proef, huidig: { pakket: pk, extra: ex }, volgend };
  // Compleet of één vak (Sander 9-12); een oud pakket (bijv. Rekenen + Taal) staat erbij tot de ouder iets anders kiest
  const nuKeuze = !(volgend.extra || []).length && KEUZES.includes(volgend.pakket) ? volgend.pakket : 'oud';
  const lijst = KEUZES.filter(id => p.pakketten && p.pakketten[id] && zichtbaar(id));
  if (!lijst.includes(nuKeuze)) lijst.push(nuKeuze);
  const uitleg = proef ? 'U zit in de gratis proefweek: een wijziging gaat direct in.'
    : ab.plan === 'jaar' ? `Kiest u Compleet, dan kunt u alle vakken direct gebruiken. Voor de rest van dit jaar betaalt u het verschil naar rato, via de automatische incasso. Kiest u minder, dan kunt u alles gebruiken tot ${wanneer}; daarna betaalt u minder. Voor de rest van het jaar krijgt u niets terug.`
    : `Kiest u Compleet, dan kunt u alle vakken direct gebruiken; vanaf de volgende afschrijving op ${wanneer} betaalt u het nieuwe bedrag. Kiest u minder, dan kunt u alles gebruiken tot ${wanneer}; daarna betaalt u minder.`;
  const ander = volgend.plan === 'maand' ? 'jaar' : 'maand';
  const alleenJaar = !(p.pakketten[volgend.pakket] || {}).maand;
  const prijsNu = gezinsprijs(volgend.pakket, volgend.plan, n, p, volgend.extra).totaal, prijsAnder = alleenJaar ? 0 : gezinsprijs(volgend.pakket, ander, n, p, volgend.extra).totaal;
  const termijnTekst = alleenJaar ? 'Dit pakket kan alleen per jaar. Kies hierboven eerst Compleet of één vak.'
    : ander === 'jaar'
    ? `Per jaar betaalt u ${euroC(prijsAnder)} in plaats van ${euroC(prijsNu * 12)} (12 keer ${euroC(prijsNu)}). ${proef ? `Na de proefweek, op ${wanneer}, wordt ${euroC(prijsAnder)} afgeschreven voor een heel jaar.` : `Uw huidige maand loopt gewoon af. Op ${wanneer} wordt ${euroC(prijsAnder)} afgeschreven voor een heel jaar.`} Daarna wordt het elk jaar automatisch verlengd. Opzeggen kan altijd; na de bedenktijd van 14 dagen krijgt u het eerste jaar niet terug.`
    : `Per maand betaalt u ${euroC(prijsAnder)}. ${proef ? `Na de proefweek, op ${wanneer}, wordt de eerste maand afgeschreven.` : `Uw betaalde jaar loopt gewoon door tot ${wanneer}. Daarna wordt elke maand ${euroC(prijsAnder)} afgeschreven. Voor het lopende jaar krijgt u niets terug.`}`;
  return `<h3>Abonnement wijzigen</h3>
    <details class="wijzig"><summary><b>Ander pakket: Compleet of één vak</b></summary>
      <p class="klein zacht">${uitleg}</p>
      ${lijst.map(id => `<label class="vink"><input type="radio" name="wKeuze" class="wKeuze" value="${id}" ${id === nuKeuze ? 'checked' : ''}> <span><b>${id === 'oud' ? esc(keuzeNaam(volgend)) + ' (uw huidige pakket)' : PAKKET[id].naam}</b>${id === 'oud' ? '' : `: ${euroC(gezinsprijs(id, volgend.plan, n, p).totaal)} ${PER[volgend.plan]}`}${id === 'compleet' ? ' <span class="status ok">aanbevolen</span>' : ''}</span></label>`).join('')}
      <p class="klein" id="wijzigPrijs" aria-live="polite"></p>
      <p><button class="knop klein" id="appsOpslaan" disabled>Wijziging opslaan</button></p>
    </details>
    <details class="wijzig"><summary><b>${ander === 'jaar' ? 'Overstappen naar jaarbetaling' : 'Overstappen naar maandbetaling'}</b></summary>
      <p class="klein">${termijnTekst}</p>
      ${alleenJaar ? '' : `<p><button class="knop klein" id="termijnKnop" data-plan="${ander}">${ander === 'jaar' ? 'Overstappen naar per jaar' : 'Overstappen naar per maand'}</button></p>`}
    </details>`;
}
function wijzigKeuze() {
  const r = document.querySelector('.wKeuze:checked'); if (!r || !WZ) return null;
  return r.value === 'oud' ? { pakket: WZ.volgend.pakket, extra: WZ.volgend.extra || [] } : { pakket: r.value, extra: [] };
}
function toonWijzigPrijs() {
  const el = $('#wijzigPrijs'), knop = $('#appsOpslaan'); if (!el || !WZ) return;
  const k = wijzigKeuze(), { n, p, volgend, huidig, ab, proef } = WZ, per = PER[volgend.plan];
  if (!k) { el.textContent = 'Kies Compleet of één vak. Wilt u helemaal stoppen, zeg dan hieronder het abonnement op.'; knop.disabled = true; return; }
  const zelfde = keuzeApps(k).join() === keuzeApps(volgend).join();
  knop.disabled = zelfde;
  const nieuw = gezinsprijs(k.pakket, volgend.plan, n, p, k.extra).totaal, oud = gezinsprijs(volgend.pakket, volgend.plan, n, p, volgend.extra).totaal;
  let t = zelfde ? `Nu: ${keuzeNaam(volgend)}, ${euroC(oud)} ${per}.` : `Nieuw: ${keuzeNaam(k)}, ${euroC(nieuw)} ${per} (nu ${euroC(oud)}).`;
  // per jaar: schatting van de bijbetaling voor de rest van het lopende jaar
  const erbij = keuzeApps(k).filter(a => !keuzeApps(huidig).includes(a));
  if (!zelfde && !proef && ab.plan === 'jaar' && erbij.length) {
    const alle = keuzeUitApps(keuzeApps(huidig).concat(erbij), 'jaar'), eind = new Date(ab.betaald_tot), begin = new Date(eind); begin.setUTCFullYear(eind.getUTCFullYear() - 1);
    const deel = Math.max(0, Math.min(1, (eind - Date.now()) / (eind - begin)));
    const bij = Math.round((gezinsprijs(alle.pakket, 'jaar', n, p, alle.extra).totaal - gezinsprijs(huidig.pakket, 'jaar', n, p, huidig.extra).totaal) * deel);
    if (bij >= 50) t += ` Voor de rest van dit jaar wordt eenmalig ongeveer ${euroC(bij)} afgeschreven.`;
  }
  el.textContent = t;
}
async function appsOpslaan(e) {
  const k = wijzigKeuze(); if (!k) return;
  e.target.disabled = true;
  try {
    const j = await functie('ouder', { actie: 'apps', apps: keuzeApps(k) });
    const later = j.abonnement && j.abonnement.wijziging;
    melding('Opgeslagen.' + (j.bijbetaling ? ` Voor de rest van dit jaar wordt eenmalig € ${j.bijbetaling.replace('.', ',')} afgeschreven.` : '') + (later ? ` Wat eraf gaat, kunt u gebruiken tot ${datum(j.abonnement.betaald_tot)}.` : '') + (keuzeApps(k).some(a => !keuzeApps(WZ.huidig).includes(a)) ? ' Op een apparaat dat al gekoppeld is, komen de nieuwe vakken er vanzelf bij als uw kind de app opnieuw opent.' : ''), false, 9000);
    await laad();
    const kn = $('#koppelNu'); if (kn && !kn.classList.contains('verborgen')) kn.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
async function naarCompleet(e) {
  if (!confirm('Overstappen naar Compleet?')) return;
  e.target.disabled = true;
  try {
    const j = await functie('ouder', { actie: 'apps', apps: keuzeApps({ pakket: 'compleet', extra: [] }) });
    melding('Opgeslagen. Uw kind kan nu alle vakken gebruiken. Op een apparaat dat al gekoppeld is, komen de nieuwe vakken er vanzelf bij als uw kind de app opnieuw opent.' + (j.bijbetaling ? ` Er wordt eenmalig € ${j.bijbetaling.replace('.', ',')} afgeschreven.` : ''));
    await laad();
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
async function termijnWisselen(e) {
  const plan = e.target.dataset.plan; if (!PER[plan]) return;
  if (!confirm(plan === 'jaar' ? 'Overstappen naar betalen per jaar?' : 'Overstappen naar betalen per maand?')) return;
  e.target.disabled = true;
  try {
    const j = await functie('ouder', { actie: 'termijn', plan });
    melding(`Gelukt. Vanaf ${datum(j.abonnement.betaald_tot)} betaalt u ${euro(j.prijs)} ${PER[plan]}.`, false, 9000);
    await laad();
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
// bevestigen in gewone taal (in plaats van een kaal "Weet u het zeker?")
function vraag(titel, tekst, ja, gevaar) {
  return new Promise(klaar => {
    const d = document.createElement('dialog'); d.className = 'vraag';
    d.innerHTML = `<h2>${esc(titel)}</h2>${tekst}<p class="rij"><button class="knop${gevaar ? ' gevaar' : ''}" id="vraagJa">${esc(ja)}</button><button class="knop zacht" id="vraagNee">Nee, terug</button></p>`;
    document.body.appendChild(d);
    const sluit = v => { d.close(); d.remove(); klaar(v); };
    d.querySelector('#vraagJa').onclick = () => sluit(true); d.querySelector('#vraagNee').onclick = () => sluit(false);
    d.addEventListener('cancel', e => { e.preventDefault(); sluit(false); });
    d.showModal();
  });
}
// ontvangstbewijs na herroepen: wij hebben geen e-mailadres, dus de ouder bewaart het zelf (afdrukken of als PDF opslaan)
function herroepBewijs() {
  // net herroepen (deze sessie) of eerder: de server bewaart tijd en bedrag zolang het account bestaat
  const h = ST && ST.st && ST.st.herroepen, ab = (ST && ST.st && ST.st.abonnement) || {};
  const b = HERROEP_BEWIJS || (h && h.op ? { op: new Date(h.op), terug: h.terugbetaald || '0.00', pakket: (PAKKET[ab.pakket] || {}).naam || '' } : null);
  if (!b) return '';
  let acc = ''; try { acc = sessionStorage.getItem('opn-acc4') || ''; } catch (_) {}
  const tijd = b.op.toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const inhoud = `<h3>Bevestiging van herroepen</h3>
    <p>Op <b>${esc(tijd)}</b> heeft u de overeenkomst met Op Niveau${b.pakket ? ` (${esc(b.pakket)})` : ''} herroepen${/^[A-Z0-9]{4}$/.test(acc) ? `, account …${esc(acc)}` : ''}. Het abonnement is gestopt en er wordt niets meer afgeschreven.</p>
    <p>${b.terug !== '0.00' ? `U krijgt <b>€ ${esc(b.terug.replace('.', ','))}</b> terug op de rekening waarmee u betaalde, meestal binnen een paar werkdagen.` : 'Er hoeft niets terugbetaald te worden.'}</p>
    <p class="klein zacht">Op Niveau, Eikepage 14, 1906 DT Limmen, info@op-niveau.nl, KvK 42237456. Wij sturen geen e-mail, want wij kennen uw e-mailadres niet. Deze bevestiging staat hier zolang uw account bestaat. Wist u het account, dan verdwijnt ze ook. Bewaar haar daarom als bestand of druk haar af.</p>`;
  const knoppen = `<p class="geenprint"><button class="knop klein" type="button" id="bewijsBestand">Bewaar als bestand</button> <button class="knop klein zacht" type="button" id="bewijsPrint">Afdrukken</button></p>`;
  // later weer een abonnement gestart: de oude bevestiging staat ingeklapt bovenaan
  if (!HERROEP_BEWIJS && ab.status && ab.status !== 'beeindigd') return `<details class="kaart herroepbewijs" id="herroepBewijs"><summary>Bevestiging van eerder herroepen</summary><div id="herroepInhoud">${inhoud}</div>${knoppen}</details>`;
  return `<div class="kaart herroepbewijs" id="herroepBewijs"><div id="herroepInhoud">${inhoud}</div>${knoppen}</div>`;
}
// het bewijs als los html-bestand (opent in elke browser, ook zonder internet)
function bewaarBewijs() {
  const el = $('#herroepInhoud'); if (!el) return;
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Bevestiging van herroepen - Op Niveau</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:40em;margin:2em auto;padding:0 1em;color:#1b2a4a}</style></head><body>${el.innerHTML}</body></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = 'op-niveau-herroepen.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function herroepen(e) {
  const ab = ST.st.abonnement || {};
  if (!await vraag('Overeenkomst herroepen?', `<ul><li>Het abonnement stopt <b>vandaag</b>. Uw kinderen kunnen vanaf nu niet meer oefenen.</li><li>U krijgt terug wat u betaald heeft${ab.status === 'proef' ? ', ook de € 0,01 van het aanmelden' : ' voor de tijd na vandaag'}.</li><li>De voortgang van uw kinderen blijft bewaard.</li></ul>${ab.status === 'proef' ? `<p>Liever de gratis week afmaken (tot en met ${datum(ab.proef_eind)})? Kies dan <b>Nee, terug</b> en daarna <b>Opzeggen</b>.</p>` : ''}`, 'Bevestig herroepen', true)) return;
  e.target.disabled = true;
  try {
    const j = await functie('ouder', { actie: 'herroepen', bevestig: true });
    melding(j.terugbetaald && j.terugbetaald !== '0.00' ? `Herroepen gelukt. U krijgt € ${j.terugbetaald.replace('.', ',')} terug op uw rekening.` : 'Herroepen gelukt. Er wordt niets meer afgeschreven.');
    HERROEP_BEWIJS = { op: new Date(), terug: j.terugbetaald || '0.00', pakket: (PAKKET[ab.pakket] || {}).naam || '' };
    await laad();
  } catch (err) { e.target.disabled = false; melding(err.message, true); }
}
async function opzeggen(e) {
  const ab = ST.st.abonnement || {}, tot = ab.status === 'proef' ? ab.proef_eind : ab.betaald_tot;
  if (!await vraag('Abonnement opzeggen?', `<ul><li>Uw kinderen oefenen gewoon door tot en met <b>${datum(tot)}</b>.</li><li>Daarna stopt het vanzelf. ${ab.status === 'proef' ? 'U betaalt niets.' : 'Er wordt niets meer afgeschreven.'}</li><li>De voortgang van uw kinderen blijft bewaard. Later weer beginnen kan altijd.</li></ul>`, 'Ja, opzeggen')) return;
  e.target.disabled = true;
  try { const j = await functie('ouder', { actie: 'opzeggen' }); melding(`Opgezegd. Uw kinderen kunnen oefenen tot en met ${datum(tot)}. Daarna wordt er niets afgeschreven.` + (j.terugbetaald ? ` U krijgt € ${j.terugbetaald.replace('.', ',')} terug op uw rekening.` : '')); await laad(); }
  catch (err) { e.target.disabled = false; melding(err.message, true); }
}

// ---------- kinderen ----------
// vak-eigen getallen uit het leerlingdossier (vak.x): welke sleutels een vak stuurt en hoe ze heten. Ook in docent.js (Rekenen).
const DOSSIER_X = {
  lezen: [['lg', 'gelezen tekst', 'gelezen teksten']],
  engels: [['gs', 'gesprek', 'gesprekken'], ['sc', 'schrijfopdracht', 'schrijfopdrachten'], ['ex', 'examentekst', 'examenteksten']],
  natuur: [['lg', 'gelezen tekst', 'gelezen teksten'], ['pj', 'proefje gedaan', 'proefjes gedaan']],
  verkeer: [['ex', 'proefexamen gehaald', 'proefexamens gehaald']]
};
const dossierX = (app, x) => (DOSSIER_X[app] || []).filter(([k]) => x && +x[k] > 0).map(([k, een, meer]) => +x[k] + ' ' + (+x[k] === 1 ? een : meer));
function samenvatting(s, app, vak) {
  if (!s || (app === 'topo' && !s.upd)) return 'nog niet geoefend';   // Topo: alleen een overhoring uit het portaal is nog geen oefening
  if (app === 'woordjes') {
    const lijsten = Object.values(s.lijsten || {}).filter(l => l && !l.weg), weken = Object.keys(s.week || {}).sort(), wk = weken.length ? s.week[weken.at(-1)] : null;
    const proef = Array.isArray(s.proef) && s.proef.length ? s.proef[s.proef.length - 1] : null;
    return [lijsten.length === 1 ? '1 woordenlijst' : lijsten.length + ' woordenlijsten', (wk ? wk.aantal || 0 : 0) + ' woordjes geoefend in de laatste week',
      proef && proef.cijfer ? 'laatste proefoverhoring ' + String(proef.cijfer).replace('.', ',') : 'nog geen proefoverhoring'].join(' · ');
  }
  const weken = Object.keys(s.week || {}).sort(), dezeWeek = weken.length ? Math.round((s.week[weken.at(-1)] || 0) / 60) : 0;
  // leerlingdossier: de app stuurt bij het opslaan een kleine samenvatting mee (niveau, procent op weg, oefendagen)
  if (vak && vak.n) return ['niveau ' + vak.n + (vak.n < 12 ? ', ' + (vak.p || 0) + '% op weg naar niveau ' + (vak.n + 1) : ''),
    vak.od ? vak.od + (vak.od === 1 ? ' oefendag' : ' oefendagen') : '', ...dossierX(app, vak.x), weken.length ? dezeWeek + ' min. in de laatste week' : ''].filter(Boolean).join(' · ');
  return [s.niv ? 'niveau ' + s.niv : 'instaptoets nog niet gedaan', (s.aantal || 0) + ' opgaven', dezeWeek + ' min. in de laatste week'].join(' · ');
}
function tekenKinderen() {
  if (OV) ovBewaarVelden();
  const { kinderen, voortgang, apparaten, st } = ST, el = $('#kinderen');
  if (!kinderen.length) { el.innerHTML = '<p class="zacht">Nog geen kinderen toegevoegd.</p>'; return; }
  el.innerHTML = kinderen.map(k => {
    // apps van het abonnement, plus apps waarin het kind al eerder oefende
    const inAbo = appsVan(st.abonnement), gekocht = (st.aankopen || []).map(x => x.app);
    // zonder abonnement geen voorbeeldvakken tonen: dat leek alsof er al iets gekozen was
    const getoond = Object.keys(APPNAAM).filter(a => inAbo.includes(a) || gekocht.includes(a) || voortgang.some(x => x.kind_id === k.id && x.app === a));
    const apps = getoond.map(a => {
      const v = voortgang.find(x => x.kind_id === k.id && x.app === a);
      return `<p class="klein"><b>${APPNAAM[a]}:</b> ${esc(samenvatting(v && v.staat, a, v && v.vak))}${v ? ' · laatst ' + datum(v.bijgewerkt) : ''}
        ${a === 'typen' && st.typenVanaf && !gekocht.includes(a) ? `<span class="zacht">Gaat open op ${datum(st.typenVanaf)}, na de bedenktijd.</span>` : ''}</p>`;
    }).join('') || '<p class="klein zacht">Nog geen vakken open. Kies bij <b>Abonnement</b> een pakket.</p>';
    const ap = apparaten.filter(a => a.kind_id === k.id).map(a => `<li>${esc(a.omschrijving)} · gekoppeld ${datum(a.aangemaakt)}${a.laatst_gezien ? ' · laatst gebruikt ' + datum(a.laatst_gezien) : ''} <button class="knop zacht klein" data-intrek="${esc(a.id)}">Ontkoppelen</button></li>`).join('');
    return `<div class="kaart"><div class="rij"><h3 class="ruimte m0">${esc(k.bijnaam)} <span class="zacht klein">${esc(k.groep)}</span></h3>
      ${st.toegang.ok || gekocht.length ? `<button class="knop klein" data-link="${esc(k.id)}">Koppel een apparaat</button>` : ''}<button class="knop zacht klein" data-bewerk="${esc(k.id)}">Wijzigen</button><button class="knop zacht klein" data-wis="${esc(k.id)}">Verwijderen</button></div>
      ${apps}${getoond.includes('engels') ? sprekenBlok(k) : ''}${steunBlok(k)}${getoond.includes('topo') ? ovBlok(k) : ''}<div class="koppelHier" data-kind="${esc(k.id)}"></div>${ap ? '<p class="klein zacht">Gekoppelde apparaten:</p><ul class="klein">' + ap + '</ul>' : ''}</div>`;
  }).join('');  if (OV && topoLijst) ovTeken();
}
// ---------- Topo: overhoring van school klaarzetten ----------
// De ouder kiest de plekken van het werkblad van school. Ze komen in Topo op Niveau bovenaan als "Overhoring van school",
// met een aftelling naar de toets. De lijst met plekken (zonder kaarten) komt van topoopniveau.nl/data/lijst.json.
// We bewaren alleen plek-codes, een korte naam en de datum.
const TOPO_LIJST = 'https://topoopniveau.nl/data/lijst.json';
let topoLijst = null, OV = null;   // OV = het formulier dat open staat: { kind, gebied, set, gekozen: Set }
function laadTopoLijst() {
  if (!topoLijst) topoLijst = fetch(TOPO_LIJST, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('De lijst met plekken laadt niet.'); return r.json(); })
    .catch(e => { topoLijst = null; throw e; });
  return topoLijst;
}
function ovVan(k) {
  const v = ST.voortgang.find(x => x.kind_id === k.id && x.app === 'topo');
  return (v && v.staat && Array.isArray(v.staat.overhoringen) ? v.staat.overhoringen : []).filter(o => o && !o.weg && !o.klaar);
}
const OV_GEBIED = { nl: 'Nederland', eu: 'Europa', wereld: 'De wereld' };
function ovBlok(k) {
  const lijst = ovVan(k), open = OV && OV.kind === k.id;
  const rijen = lijst.map(o => `<li><b>${esc(o.naam)}</b> <span class="zacht">${esc(OV_GEBIED[o.gebied] || '')} · ${(o.items || []).length} plekken${o.datum ? ' · toets ' + datum(o.datum + 'T12:00') : ''}</span>
    <button class="knop zacht klein" data-ovwis="${esc(o.id)}" data-kind="${esc(k.id)}">Weghalen</button></li>`).join('');
  return `<details class="steun ov"${open || lijst.length ? ' open' : ''}><summary><b>Overhoring van school</b> <span class="zacht klein">Topo · ${lijst.length ? lijst.length + ' klaargezet' : 'plekken van het werkblad klaarzetten'}</span></summary>
    <p class="klein m0">Kies de plekken die op het werkblad van school staan. ${esc(k.bijnaam)} ziet ze in Topo op Niveau bovenaan als <b>Overhoring van school</b>, met de dagen tot de toets.</p>
    ${rijen ? `<ul class="klein ovlijst">${rijen}</ul>` : ''}
    ${open ? '<div class="ovform" id="ovForm"><p class="zacht klein">Even laden…</p></div>' : `<p class="rij"><button class="knop klein" data-ovnieuw="${esc(k.id)}">Nieuwe overhoring klaarzetten</button></p>`}
    <p class="klein zacht m0">De app haalt een nieuwe overhoring op zodra ${esc(k.bijnaam)} Topo op Niveau weer opent.</p></details>`;
}
async function ovOpen(kind) {
  OV = { kind, gebied: 'nl', set: '', gekozen: new Set(), naam: '', datum: '' };
  tekenKinderen();
  try { await laadTopoLijst(); } catch (e) { const f = $('#ovForm'); if (f) f.innerHTML = `<p class="melding fout">${esc(e.message)} Probeer het later opnieuw.</p>`; return; }
  ovTeken();
  const f = $('#ovForm'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function ovGebied(L) { return L.gebieden.find(g => g.id === OV.gebied) || L.gebieden[0]; }
function ovTeken() {
  const f = $('#ovForm'); if (!f || !OV) return;
  topoLijst.then(L => {
    const g = ovGebied(L), sets = g.lagen.flatMap(l => l.sets.map(s => Object.assign({ laag: l }, s)));
    if (!sets.some(s => s.id === OV.set)) OV.set = sets[0].id;
    const vandaag = new Date().toISOString().slice(0, 10);
    f.innerHTML = `<div class="rij ovkeus"><label class="klein">Kaart <select id="ovGebied">${L.gebieden.map(x => `<option value="${x.id}"${x.id === g.id ? ' selected' : ''}>${esc(x.naam)}</option>`).join('')}</select></label>
      <label class="klein">Onderdeel <select id="ovSet">${sets.map(s => `<option value="${esc(s.id)}"${s.id === OV.set ? ' selected' : ''}>${s.laag.nr}. ${esc(s.naam)}</option>`).join('')}</select></label></div>
      <div class="rij"><button type="button" class="knop zacht klein" id="ovAlle">Alles aan</button><button type="button" class="knop zacht klein" id="ovGeen">Alles uit</button>
        <input type="search" id="ovZoek" placeholder="Zoek een plek om toe te voegen" autocomplete="off" aria-label="Zoek een plek"></div>
      <div class="vinkjes" id="ovVinkjes"></div>
      <p class="klein" id="ovTel" aria-live="polite"></p>
      <label class="label" for="ovNaam">Naam van de overhoring</label><input type="text" id="ovNaam" maxlength="60" placeholder="Bijvoorbeeld: Topo blok 3" value="${esc(OV.naam)}" autocomplete="off">
      <label class="label" for="ovDatum">Datum van de toets (mag leeg)</label><input type="date" id="ovDatum" min="${vandaag}" value="${esc(OV.datum)}">
      <p class="klein zacht">Zet geen namen van leerkrachten of de school in de naam. Dat is niet nodig.</p>
      <p class="rij"><button type="button" class="knop" id="ovOpslaan">Klaarzetten</button><button type="button" class="knop zacht" id="ovAnnuleer">Annuleren</button></p>`;
    ovVinkjes(L);
  });
}
function ovVinkjes(L, zoek) {
  const g = ovGebied(L), el = $('#ovVinkjes'); if (!el) return;
  let ids;
  const q = String(zoek || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (q.length >= 2) ids = Object.keys(g.items).filter(i => g.items[i][0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)).slice(0, 40);
  else { const s = g.lagen.flatMap(l => l.sets).find(x => x.id === OV.set); ids = (s ? s.items : []).concat([...OV.gekozen].filter(i => g.items[i] && !(s && s.items.includes(i)))); }
  el.innerHTML = ids.length ? ids.map(i => `<label><input type="checkbox" data-ovi="${esc(i)}"${OV.gekozen.has(i) ? ' checked' : ''}> ${esc(g.items[i][0])}</label>`).join('') : '<p class="zacht klein">Niets gevonden.</p>';
  const n = OV.gekozen.size; $('#ovTel').textContent = n ? (n === 1 ? '1 plek gekozen.' : n + ' plekken gekozen.') : 'Nog geen plekken gekozen.';
}
async function ovOpslaan(knop) {
  if (!OV.gekozen.size) return melding('Kies eerst de plekken die op het werkblad staan.', true);
  knop.disabled = true;
  try {
    await functie('ouder', { actie: 'overhoring', kind: OV.kind, overhoring: { naam: $('#ovNaam').value.trim(), datum: $('#ovDatum').value || '', gebied: OV.gebied, items: [...OV.gekozen] } });
  } catch (e) { knop.disabled = false; return melding(e.message, true); }
  const k = ST.kinderen.find(x => x.id === OV.kind); OV = null;
  melding(`Klaargezet. ${k ? k.bijnaam : 'Uw kind'} ziet de overhoring zodra Topo op Niveau weer opent.`); await laad();
}
async function ovWis(id, kind) {
  if (!confirm('Deze overhoring weghalen? De voortgang op de plekken zelf blijft bewaard.')) return;
  try { await functie('ouder', { actie: 'overhoring', kind, wis: id }); } catch (e) { return melding(e.message, true); }
  melding('Weggehaald.'); await laad();
}
function ovKliks(e) {
  const b = e.target.closest('button'); if (!b) return false;
  if (b.dataset.ovnieuw) { ovOpen(b.dataset.ovnieuw); return true; }
  if (b.dataset.ovwis) { ovWis(b.dataset.ovwis, b.dataset.kind); return true; }
  if (!OV || !topoLijst) return false;
  if (b.id === 'ovAnnuleer') { OV = null; tekenKinderen(); return true; }
  if (b.id === 'ovOpslaan') { ovOpslaan(b); return true; }
  if (b.id === 'ovAlle' || b.id === 'ovGeen') {
    topoLijst.then(L => { const s = ovGebied(L).lagen.flatMap(l => l.sets).find(x => x.id === OV.set); if (s) s.items.forEach(i => b.id === 'ovAlle' ? OV.gekozen.add(i) : OV.gekozen.delete(i)); $('#ovZoek').value = ''; ovVinkjes(L); });
    return true;
  }
  return false;
}
function ovWijzig(e) {
  if (!OV || !topoLijst) return; const t = e.target;
  if (t.dataset && t.dataset.ovi) { t.checked ? OV.gekozen.add(t.dataset.ovi) : OV.gekozen.delete(t.dataset.ovi); const n = OV.gekozen.size; $('#ovTel').textContent = n ? (n === 1 ? '1 plek gekozen.' : n + ' plekken gekozen.') : 'Nog geen plekken gekozen.'; return; }
  if (t.id === 'ovGebied') { if (OV.gekozen.size && !confirm('Een andere kaart kiezen? De plekken die u nu heeft gekozen, vallen dan weg.')) { t.value = OV.gebied; return; } OV.gebied = t.value; OV.set = ''; OV.gekozen = new Set(); ovBewaarVelden(); ovTeken(); }
  if (t.id === 'ovSet') { OV.set = t.value; $('#ovZoek').value = ''; topoLijst.then(L => ovVinkjes(L)); }
}
function ovBewaarVelden() { const n = $('#ovNaam'), d = $('#ovDatum'); if (n) OV.naam = n.value; if (d) OV.datum = d.value; }

// ---------- dyslexiemodus en dyscalculiemodus ----------
// Twee vinkjes per kind. We slaan alleen aan of uit op (geen reden, geen verklaring). De apps nemen de stand over bij
// de volgende keer opslaan. Alleen hulpmiddelen uit de landelijke richtlijnen voor scholen (Rijksoverheid, Protocol ERWD).
const STEUN = [
  { veld: 'leessteun', naam: 'Dyslexiemodus', sub: 'extra leessteun', intro: 'Als u dit aanvinkt, krijgt uw kind:', punten: [
    'De vraag en de antwoorden worden vanzelf voorgelezen (Rekenen, Taal, Topo).',
    'Meer ruimte tussen letters, woorden en regels, in een gewoon lettertype.',
    'Extra tijd: 50% meer bij toetsen en bij de snelheidsrace in Topo. De klok staat standaard uit.',
    'Een kleine spelfout telt niet mee bij lezen en woordenschat (Taal) en bij Topo. Bij spelling wel.',
    'Typen op Niveau: geen snelheidsdoel, alleen nauwkeurig typen.'] },
  { veld: 'rekensteun', naam: 'Dyscalculiemodus', sub: 'extra rekensteun', intro: 'Als u dit aanvinkt, krijgt uw kind bij Rekenen:', punten: [
    '50% extra tijd bij toetsen. De klok staat standaard uit.',
    'Hulpkaarten die altijd open kunnen: tafelkaart, honderdveld en plaatswaarde.',
    'Getallen in een vaste kleur per plaats: eenheden, tientallen, honderdtallen, duizendtallen.',
    'Vaker eerst een voorbeeld, daarna de som in stapjes.',
    'Kortere rondes en vaker herhalen.'] },
];
function steunBlok(k) {
  const aan = STEUN.filter(x => k[x.veld]).map(x => x.naam);
  return `<details class="steun"${aan.length ? ' open' : ''}><summary><b>Extra steun</b> <span class="zacht klein">${aan.length ? esc(aan.join(' en ')) + ' staat aan' : 'dyslexiemodus en dyscalculiemodus'}</span></summary>
    ${STEUN.map(x => `<div class="steunblok"><label class="rij"><input type="checkbox" data-steun="${x.veld}" data-kind="${esc(k.id)}"${k[x.veld] ? ' checked' : ''}> <span><b>${x.naam}</b> <span class="zacht">(${x.sub})</span></span></label>
      <p class="klein m0">${x.intro}</p><ul class="klein">${x.punten.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('')}
    <p class="klein zacht">Deze hulpmiddelen komen uit de landelijke richtlijnen voor scholen (Rijksoverheid en Protocol ERWD). Een verklaring is niet nodig: u bepaalt zelf of het uw kind helpt. We slaan alleen op dát de stand aan is, niet waarom. U kunt het altijd weer uitzetten. De modus vervangt geen begeleiding of behandeling.</p></details>`;
}
// Hardop spreken bij Engels (keuze Sander 22-12, thread 19): thuis standaard uit, alleen de ouder zet het aan.
const SPREKEN = { veld: 'spreken', naam: 'Hardop spreken bij Engels' };
function sprekenBlok(k) {
  return `<div class="steunblok"><label class="rij"><input type="checkbox" data-steun="spreken" data-kind="${esc(k.id)}"${k.spreken ? ' checked' : ''}> <span><b>${SPREKEN.naam}</b></span></label>
    <p class="klein m0">Uw kind kan Engelse woorden hardop zeggen. De browser stuurt het geluid dan naar Google of Apple om er tekst van te maken; wij krijgen alleen of het goed was. Staat dit uit, dan krijgt uw kind dezelfde opgave met keuzes om aan te klikken.</p></div>`;
}
async function zetSteun(inp) {
  const k = ST.kinderen.find(x => x.id === inp.dataset.kind), veld = inp.dataset.steun, t = STEUN.concat(SPREKEN).find(x => x.veld === veld);
  if (!k || !t) return;
  inp.disabled = true;
  const r = await sb.from('kinderen').update({ [veld]: inp.checked }).eq('id', k.id);
  inp.disabled = false;
  if (r.error) { inp.checked = !inp.checked; return melding('Opslaan lukte niet: ' + r.error.message, true); }
  k[veld] = inp.checked;
  melding(`${t.naam} staat ${inp.checked ? 'aan' : 'uit'} voor ${k.bijnaam}. De app neemt het over bij de volgende keer oefenen.`);
}
// wat een kind erbij kost (gezinskorting), zodat de ouder het weet voordat hij opslaat
function kindPrijsTekst() {
  const { st } = ST, ab = st.abonnement, n = ST.kinderen.length;
  if (st.gratis && st.toegang.ok) return '';   // gratis account: een kind erbij kost niets
  if (!n || !ab || !['proef', 'actief', 'achterstand'].includes(ab.status) || !st.toegang.ok) return '';
  const p = st.prijzen && st.prijzen.pakketten ? st.prijzen : TARIEVEN, pk = PAKKET[ab.pakket] ? ab.pakket : 'combi', ex = extraVan(ab), per = PER[ab.plan] || '';
  const oud = gezinsprijs(pk, ab.plan, n, p, ex).totaal, nieuw = gezinsprijs(pk, ab.plan, n + 1, p, ex).totaal;
  if (nieuw <= oud) return '';
  return `Met dit kind erbij betaalt u ${euroC(nieuw)} ${per} in plaats van ${euroC(oud)}, vanaf de volgende afschrijving.`;
}
function kindFormulier(k) {
  KIND_BEWERK = k ? k.id : null;
  $('#kNaam').value = k ? k.bijnaam : ''; $('#kGroep').value = k ? k.groep : '';
  const pr = $('#kPrijs'); if (pr) { const t = k ? '' : kindPrijsTekst(); pr.textContent = t; toon('#kPrijs', !!t); }
  toon('#fKind'); $('#kNaam').focus();
}
async function bewaarKind(e) {
  e.preventDefault();
  const rij = { bijnaam: $('#kNaam').value.trim(), groep: $('#kGroep').value };
  if (!rij.bijnaam || rij.bijnaam.length > 20 || /[<>"&]/.test(rij.bijnaam)) return melding('Vul een bijnaam in van hooguit 20 tekens (zonder tekens als < en >).', true);
  if (!GROEPEN.includes(rij.groep)) return melding('Kies de groep of klas.', true);
  const knop = $('#fKind button[type=submit]'); if (knop.disabled) return;
  const prijs = KIND_BEWERK ? '' : kindPrijsTekst();
  if (prijs && !confirm(prijs + ' Kind toevoegen?')) return;
  knop.disabled = true;   // niet twee keer hetzelfde kind toevoegen
  try {
    if (KIND_BEWERK) { const r = await sb.from('kinderen').update(rij).eq('id', KIND_BEWERK); if (r.error) throw r.error; }
    else await functie('ouder', Object.assign({ actie: 'kind_toevoegen' }, rij));
  } catch (err) { knop.disabled = false; return melding('Opslaan lukte niet: ' + err.message, true); }
  knop.disabled = false;
  toon('#fKind', false); await laad();
}
async function wisKind(id) {
  const k = ST.kinderen.find(x => x.id === id);
  if (!confirm(`${k.bijnaam} en alle voortgang definitief verwijderen?`)) return;
  try { await functie('ouder', { actie: 'kind_verwijderen', kind: id }); } catch (err) { return melding(err.message, true); }
  melding('Verwijderd.'); await laad();
}
let klok = null;
async function koppel(kind, app) {
  try {
    const j = await functie('ouder', { actie: 'koppelcode', kind, app });
    $('#kpNaam').textContent = ST.kinderen.find(x => x.id === kind).bijnaam;
    $('#kpApp').textContent = APPNAAM[app];
    $('#kpCode').textContent = j.code; $('#kpCode').classList.remove('verlopen');
    $('#kpNieuw').onclick = () => koppel(kind, app);
    $('#koppelKaart').hidden = false; $('#koppelKaart').scrollIntoView({ behavior: 'smooth' });
    // aftellen; is de code verlopen, dan maakt de ouder met één klik een nieuwe
    clearInterval(klok);
    const tot = j.verloopt || Date.now() + 15 * 60e3;
    const tik = () => {
      const s = Math.max(0, Math.round((tot - Date.now()) / 1000));
      if (s > 0) { $('#kpGeldig').textContent = s > 3600 ? `Deze code werkt één keer en is geldig tot ${new Date(tot).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}.` : `Deze code werkt één keer en is nog ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} minuten geldig.`; $('#kpNieuw').textContent = 'Andere code maken'; return; }
      clearInterval(klok); $('#kpCode').classList.add('verlopen');
      $('#kpGeldig').textContent = 'Deze code is verlopen. Geen probleem: maak een nieuwe code en typ die in op het apparaat van uw kind.';
      $('#kpNieuw').textContent = 'Nieuwe code maken';
    };
    tik(); klok = setInterval(tik, 1000);
  } catch (e) { melding(e.message, true); }
}
// ---------- koppelen: per kind één link (met alle apps), te delen of te scannen ----------
const KOPPEL_KEY = 'opniveau-koppellinks';
function koppelAdres(k) {
  if (!k.links.length) return '';
  if (k.links.length === 1) return k.links[0].link;
  const h = new URLSearchParams({ n: k.bijnaam }); for (const l of k.links) h.set(l.app, l.link);
  return new URL('koppel.html', location.href).href + '#' + h.toString();
}
function koppelBlok(k) {
  const url = koppelAdres(k);
  if (!url) {
    // hooguit 3 apparaten per app per kind (MAX_APPARATEN op de server)
    const per = {}; for (const a of (ST && ST.apparaten) || []) if (a.kind_id === k.id) per[a.omschrijving] = (per[a.omschrijving] || 0) + 1;
    const vol = Object.values(per).some(n => n >= 3);
    return `<div class="koppelblok"><h3 class="m0">${esc(k.bijnaam)}</h3><p class="klein zacht">${vol ? 'Er zijn al 3 apparaten gekoppeld. Wilt u een nieuw apparaat koppelen? Klik dan eerst bij een oud apparaat op "Ontkoppelen".' : 'Er staat nu geen app open om te koppelen.'}</p></div>`;
  }
  let qr = ''; try { const c = qrcode(0, 'M'); c.addData(url); c.make(); qr = c.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {}
  return `<div class="koppelblok"><h3 class="m0">${esc(k.bijnaam)}</h3><p class="klein zacht m0">${opSchermVolgorde(k.links.map(l => l.app)).map(a => esc(APPNAAM[a] || a)).join(', ')}</p>
    <p class="klein m0 mt"><b>Tablet of telefoon:</b> scan deze QR-code met de camera van het apparaat van ${esc(k.bijnaam)}.</p><div class="qr" aria-label="QR-code voor ${esc(k.bijnaam)}">${qr}</div><div>
    ${k.code ? `<p class="klein m0"><b>Laptop of computer:</b> ga naar op-niveau.nl/app, klik rechtsboven op <b>Koppelen</b> en typ deze code: <b class="koppelcode">${esc(k.code)}</b> <span class="zacht">(geldt voor alle vakken, 7 dagen)</span></p>` : ''}
    <p class="klein zacht m0">Scan de QR-code niet met uw eigen telefoon. Anders wordt uw telefoon gekoppeld. Oefent uw kind op dit apparaat? Kies dan hierboven <b>Dit apparaat</b>.</p>
    ${MOBIEL ? `<p class="m0 mt"><a class="knop" href="${esc(url)}">Koppel dit apparaat voor ${esc(k.bijnaam)}</a></p><p class="klein zacht m0">Alleen als ${esc(k.bijnaam)} op deze telefoon of tablet oefent.</p>` : ''}</div></div>`;
}
// welk apparaat gebruikt het kind? Per apparaat de stappen om te koppelen en de app op het beginscherm te zetten
const APPARAAT_KEY = 'opniveau-apparaat';
// het menuknopje van Safari links naast het webadres: twee lange streepjes en een korte
const MENU_IOS = '<svg viewBox="0 0 24 24" width="20" height="20" aria-label="knopje met streepjes" style="vertical-align:-4px"><path d="M4 7h16M4 12h16M4 17h9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const APPARAAT_STAPPEN = {
  ios: ['iPad of iPhone', [
    'Pak de iPad of iPhone van uw kind. Open de <b>Camera</b> en richt die op de QR-code hieronder. Tik op de gele link die verschijnt.',
    `De app opent in Safari. Tik op het knopje met de streepjes ${MENU_IOS} links naast het webadres en kies <b>Deel</b>. Ziet u meteen het icoon om te delen (een vierkantje met een pijl omhoog)? Tik daar dan op.`,
    'Scrol omlaag en kies <b>Zet op beginscherm</b>. Tik daarna op <b>Voeg toe</b>.',
    'Open de app met het nieuwe icoon op het beginscherm. De app koppelt dan vanzelf alle vakken. Uw kind hoeft niets te typen.']],
  android: ['Android', [
    'Pak de tablet of telefoon van uw kind. Open de <b>Camera</b> (of Google Lens) en richt die op de QR-code hieronder. Tik op de link die verschijnt.',
    'De app opent in Chrome en koppelt meteen alle vakken.',
    'Zet de app op het startscherm: tik rechtsboven op het menu <b>⋮</b> en kies <b>Toevoegen aan startscherm</b> of <b>App installeren</b>. Tik daarna op <b>Installeren</b> of <b>Toevoegen</b>.']],
  laptop: ['Laptop of Chromebook', [
    'Ga op de laptop of computer van uw kind naar <b>op-niveau.nl/app</b>.',
    'Klik rechtsboven op <b>Koppelen</b> en kies <b>Ik heb een koppelcode</b>.',
    'Typ de koppelcode die hieronder bij uw kind staat en klik op <b>Koppel</b>. Alle vakken staan dan open.',
    'Handig voor de volgende keer: klik in Chrome of Edge rechts in de adresbalk op het icoon om te installeren en kies <b>Installeren</b>. Of maak een bladwijzer. Op een Mac in Safari: gebruik een bladwijzer en niet <b>Voeg toe aan Dock</b>, want dan raakt de koppeling kwijt.']],
  dit: ['Dit apparaat', [
    'Oefent uw kind op het apparaat waarop u nu dit portaal ziet? Schrijf dan de koppelcode over die hieronder bij uw kind staat.',
    'Open een nieuw tabblad en ga naar <b>op-niveau.nl/app</b>.',
    `Zet de app op het beginscherm. Op een iPad of iPhone: tik op het knopje met de streepjes ${MENU_IOS}, kies <b>Deel</b> en dan <b>Zet op beginscherm</b>. Op Android: tik op <b>⋮</b> en kies <b>Toevoegen aan startscherm</b>. Op een computer is een bladwijzer genoeg.`,
    'Open de app met het nieuwe icoon. Tik rechtsboven op <b>Koppelen</b>, kies <b>Ik heb een koppelcode</b>, typ de code en tik op <b>Koppel</b>. Alle vakken staan dan open.']],
};
// telefoon of tablet: het kind kan op dit apparaat oefenen, zonder een QR-code van het eigen scherm te scannen (actie 30-12)
const MOBIEL = /iPad|iPhone|iPod|Android/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function appHier() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const w = APP_WINKEL[ios ? 'ios' : 'android'], url = MOBIEL && w && typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS[w[0]] : '';
  if (!url || !/^https:\/\//.test(url)) return '';
  return `<ol class="klein apparaatlijst">
    <li>Zet de gratis app <b>Op Niveau</b> op deze ${ios ? 'iPhone of iPad' : 'telefoon of tablet'}.<br><a class="on-winkel" href="${esc(url)}" target="_blank" rel="noopener"><small>${w[1]}</small><b>${w[2]}</b></a></li>
    <li>Kom daarna terug naar deze pagina en tik hieronder bij uw kind op <b>Koppel dit apparaat</b>.</li>
    <li>Tik op <b>Open in de app</b>. De app koppelt alle vakken in één keer.</li></ol>`;
}
function apparaatGekozen() { try { const a = localStorage.getItem(APPARAAT_KEY); return APPARAAT_STAPPEN[a] ? a : ''; } catch (e) { return ''; } }
// Staat de Op Niveau-app in de winkel (adres in OP_NIVEAU_WINKELS, js/sociaal.js)? Dan eerst de app, het beginscherm als tweede keuze.
const APP_WINKEL = { ios: ['ios', 'Download in de', 'App Store', 'iPad of iPhone'], android: ['android', 'Ontdek het op', 'Google Play', 'tablet of telefoon'] };
function appStappen(a) {
  const w = APP_WINKEL[a], url = w && typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS[w[0]] : '';
  if (!url || !/^https:\/\//.test(url)) return '';
  return `<ol class="klein apparaatlijst">
    <li>Zet de gratis app <b>Op Niveau</b> op de ${w[3]} van uw kind.<br><a class="on-winkel" href="${esc(url)}" target="_blank" rel="noopener"><small>${w[1]}</small><b>${w[2]}</b></a></li>
    <li>Open op datzelfde apparaat de <b>Camera</b> en richt die op de QR-code hieronder. Tik op de link die verschijnt.</li>
    <li>De koppelpagina opent. Tik op <b>Open in de app</b>. De app koppelt alle vakken in één keer. Uw kind hoeft niets te typen.</li></ol>`;
}
function apparaatStappen(a) {
  const s = APPARAAT_STAPPEN[a];
  if (!s) return '<p class="klein zacht m0">Kies hierboven het apparaat. Dan ziet u precies wat u moet doen.</p>';
  const oud = `<ol class="klein apparaatlijst">${s[1].map(t => `<li>${t}</li>`).join('')}</ol>`, app = a === 'dit' ? appHier() : appStappen(a);
  return app ? app + `<details class="klein"><summary>Liever zonder app? Zet de website op het beginscherm</summary>${oud}</details>` : oud;
}
function apparaatKeuze() {
  const a = apparaatGekozen(), naam = 'app' + Math.random().toString(36).slice(2, 7);
  return `<div class="apparaatkeuze"><p class="m0"><b>Op welk apparaat gaat uw kind oefenen?</b></p>
    <div class="schakel" role="radiogroup" aria-label="Apparaat van uw kind">${Object.keys(APPARAAT_STAPPEN).map(k => `<label><input type="radio" name="${naam}" class="apparaatKies" value="${k}" ${a === k ? 'checked' : ''}><span>${APPARAAT_STAPPEN[k][0]}</span></label>`).join('')}</div>
    <div class="apparaatStappen" aria-live="polite">${apparaatStappen(a)}</div></div>`;
}
function apparaatWissel(e) {
  const r = e.target; if (!r.classList || !r.classList.contains('apparaatKies')) return;
  try { localStorage.setItem(APPARAAT_KEY, r.value); } catch (_) {}
  // alle keuzes op de pagina gelijk houden (bovenaan en bij elk kind)
  for (const x of document.querySelectorAll('.apparaatKies')) x.checked = x.value === r.value;
  for (const d of document.querySelectorAll('.apparaatStappen')) d.innerHTML = apparaatStappen(r.value);
}
document.addEventListener('change', apparaatWissel);
async function maakKoppellinks(kind) {
  const j = await functie('ouder', Object.assign({ actie: 'koppellinks' }, kind ? { kind } : {}));
  return j.kinderen.map(k => Object.assign({}, k, { links: (k.links || []).filter(l => APPNAAM[l.app]) }));
}
// bovenaan: na het aanmelden (of zolang er nog niets gekoppeld is) meteen voor elk kind een link
// Reviewkaartje (voorstel 13, getoetst door 16 op 21-12): één keer, alleen voor een betalende ouder van wie een apparaat
// al minstens 14 dagen gekoppeld is. Alleen winkels waar de app echt te zien is (OP_NIVEAU_WINKELS). Geen sterren vooraf,
// geen beloning, niets naar de server: weggeklikt of aangeklikt wordt alleen op dit apparaat onthouden.
const REVIEW_KEY = 'opniveau-review';
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
const REVIEW_WINKELS = [['android', 'Google Play'], ['ios', 'de App Store']];
function tekenReview() {
  const el = $('#reviewKaart'); if (!el) return;
  const { st, apparaten } = ST, ab = st.abonnement;
  let weg = false; try { weg = !!localStorage.getItem(REVIEW_KEY); } catch (_) { weg = true; }
  const w = typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS : {};
  const winkels = REVIEW_WINKELS.filter(([k]) => /^https:\/\//.test(w[k] || ''))
    .sort((a, b) => ((a[0] === 'ios') === APPLE ? -1 : 1) - ((b[0] === 'ios') === APPLE ? -1 : 1));   // de winkel van dit apparaat eerst
  const lang = (apparaten || []).some(a => !a.ingetrokken && Date.now() - new Date(a.aangemaakt) >= 14 * 864e5);
  const betalend = !!(ab && ab.status === 'actief' && st.toegang.ok && !st.gratis && !st.cadeau);
  if (weg || !winkels.length || !lang || !betalend) { toon('#reviewKaart', false); return; }
  el.innerHTML = `<div class="rij"><h2 class="ruimte m0">Tevreden over Op Niveau?</h2><button class="knop zacht klein" data-review="weg">Nu niet</button></div>
    <p>Een korte review helpt andere ouders kiezen. Het kost u een minuut.</p>
    <p class="rij">${winkels.map(([k, naam]) => `<a class="knop" data-review="ja" href="${esc(k === 'ios' ? w[k] + '?action=write-review' : w[k])}" target="_blank" rel="noopener">Schrijf een review in ${naam}</a>`).join('')}</p>`;
  toon('#reviewKaart');
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-review]'); if (!b) return;
  try { localStorage.setItem(REVIEW_KEY, b.dataset.review + ' ' + new Date().toISOString().slice(0, 10)); } catch (_) {}
  toon('#reviewKaart', false);
});
async function tekenKoppelNu() {
  const { st, kinderen, apparaten } = ST;
  // apps die nu open zijn: abonnement en gekochte cursussen
  const apps = [...new Set((st.toegang.ok ? appsVan(st.abonnement) : []).concat((st.aankopen || []).map(x => x.app)))].filter(a => APPNAAM[a] && !(a === 'typen' && st.typenVanaf && !(st.aankopen || []).some(x => x.app === 'typen'))).sort();
  // nog niets gekoppeld, of een app (bijvoorbeeld net erbij genomen) zonder gekoppeld apparaat
  const zonder = kinderen.filter(k => !apparaten.some(a => a.kind_id === k.id));
  const nodig = kinderen.length && apps.length && (!apparaten.length || zonder.length || apps.some(a => !apparaten.some(x => x.omschrijving === APPNAAM[a])));
  toon('#koppelNu', !!nodig); if (!nodig) return;
  toon('#koppelAl', apparaten.length > 0);   // al een apparaat gekoppeld: de nieuwe vakken komen er vanzelf bij (vakkenbij)
  const sleutel = apps.join() + '|' + kinderen.map(k => k.id).join();
  let l = null; try { l = JSON.parse(sessionStorage.getItem(KOPPEL_KEY) || 'null'); } catch (_) {}
  if (!l || l.tot < Date.now() || l.sleutel !== sleutel) {
    try { l = { kinderen: await maakKoppellinks(), tot: Date.now() + 6 * 864e5, sleutel }; sessionStorage.setItem(KOPPEL_KEY, JSON.stringify(l)); }
    catch (e) { $('#koppelLijst').innerHTML = `<p class="klein">${esc(e.message)}</p>`; return; }
  }
  // een kind gekoppeld en een ander nog niet: zeg dat bovenaan (kwaliteitscontrole 31b)
  const ook = apparaten.length && zonder.length ? `<p class="koppelook"><b>Koppel ook het apparaat van ${esc(zonder.map(k => k.bijnaam).join(' en '))}.</b></p>` : '';
  $('#koppelLijst').innerHTML = ook + apparaatKeuze() + l.kinderen.map(koppelBlok).join('');
}
async function koppelKind(kind, knop) {
  knop.disabled = true;
  try {
    const [k] = await maakKoppellinks(kind);
    const plek = document.querySelector(`.koppelHier[data-kind="${CSS.escape(kind)}"]`);
    plek.innerHTML = k ? apparaatKeuze() + koppelBlok(k) : '';
  } catch (e) { melding(e.message, true); }
  knop.disabled = false;
}
async function deelLink(url, naam) {
  const tekst = `Open deze link op het apparaat van ${naam} (iPad, tablet of laptop) om Op Niveau te koppelen.`;
  if (navigator.share) { try { await navigator.share({ title: 'Koppel ' + naam, text: tekst, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); melding('Link gekopieerd. Plak hem in een bericht aan het apparaat van ' + naam + '.'); } catch (e) { prompt('Kopieer deze link:', url); }
}
function koppelKliks(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.deel) deelLink(b.dataset.deel, b.dataset.naam);
  if (b.dataset.kopieer) navigator.clipboard.writeText(b.dataset.kopieer).then(() => melding('Link gekopieerd.'), () => prompt('Kopieer deze link:', b.dataset.kopieer));
}

async function trekIn(id) {
  if (!confirm('Dit apparaat ontkoppelen? Op dat apparaat wordt dan niets meer opgeslagen.')) return;
  const r = await sb.rpc('trek_apparaat_in', { apparaat: id });
  if (r.error) return melding(r.error.message, true);
  melding('Ontkoppeld.'); await laad();
}

// ---------- gegevens ----------
// leesbaar overzicht (inzagerecht AVG), af te drukken of op te slaan als pdf; het ruwe bestand kan ook nog
async function exporteer() {
  let x; try { x = (await functie('ouder', { actie: 'export' })).export; } catch (e) { return melding(e.message, true); }
  const ab = x.abonnement, rij = (k, v) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`, ja = v => v ? 'ja' : 'nee';
  const appNaam = a => esc(APPNAAM[a] || a);
  let h = `<div id="gegevensOverzicht"><h3>Wat we over u bewaren</h3><p class="klein zacht">Opgevraagd op ${datum(x.gemaakt)}.</p>
    <h4>Uw account</h4><table class="gegevens">${rij('Aangemaakt', datum(x.account.aangemaakt))}${rij('Akkoord met de voorwaarden', x.account.voorwaarden_akkoord ? datum(x.account.voorwaarden_akkoord) : '–')}${rij('Gratis week gebruikt', ja(x.account.proef_gebruikt))}${rij('Klantnummer bij Mollie (betalen)', esc(x.account.mollie_klant || '–'))}${rij('Naam of e-mailadres', 'niet bewaard')}</table>
    <h4>Abonnement</h4>${ab ? `<table class="gegevens">${rij('Apps', esc(keuzeNaam({ pakket: ab.pakket, extra: extraVan(ab) })))}${rij('Betalen', esc(PER[ab.plan] || ab.plan || '–'))}${rij('Stand', esc((STATUS[ab.status] || [ab.status])[0]))}${rij('Loopt tot', datum(ab.betaald_tot))}</table>` : '<p class="klein">Geen abonnement.</p>'}
    <h4>Betalingen</h4>${x.betalingen.length ? `<table class="gegevens"><tr><th>Datum</th><th>Bedrag</th><th>Stand</th></tr>${x.betalingen.map(b => `<tr><td>${datum(b.betaald_op || b.aangemaakt)}</td><td>${euro(b.bedrag)}</td><td>${b.status === 'paid' ? 'betaald' : esc(b.status)}</td></tr>`).join('')}</table>` : '<p class="klein">Nog geen betalingen.</p>'}
    <h4>Kinderen</h4>${x.kinderen.length ? x.kinderen.map(k => `<table class="gegevens">${rij('Bijnaam', esc(k.bijnaam))}${rij('Groep of klas', esc(k.groep))}${rij('Toegevoegd', datum(k.aangemaakt))}${rij('Geoefend in', (k.voortgang || []).length ? k.voortgang.map(v => `${appNaam(v.app)} (laatst ${datum(v.bijgewerkt)})`).join(', ') : 'nog niets')}${rij('Gekoppelde apparaten', String((k.apparaten || []).filter(a => !a.ingetrokken).length))}${rij('Antwoorden bewaard', String(k.aantal_antwoorden || 0))}</table>`).join('') : '<p class="klein">Nog geen kinderen.</p>'}
    </div><p class="rij geenprint"><button class="knop zacht klein" id="gegevensPrint">Afdrukken of opslaan als pdf</button><button class="knop zacht klein" id="gegevensBestand">Download als bestand (voor techneuten)</button></p>`;
  $('#gegevens').innerHTML = h;
  $('#gegevensPrint').onclick = () => {
    const v = document.createElement('div'); v.id = 'printVak'; v.innerHTML = $('#gegevensOverzicht').innerHTML; document.body.appendChild(v);
    document.body.classList.add('drukVak'); const weg = () => { document.body.classList.remove('drukVak'); v.remove(); window.removeEventListener('afterprint', weg); };
    window.addEventListener('afterprint', weg); window.print(); setTimeout(() => { if (!matchMedia('print').matches) weg(); }, 1000);
  };
  $('#gegevensBestand').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(x, null, 2)], { type: 'application/json' })); a.download = 'mijn-gegevens-op-niveau.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
}
// ---------- terugblik op de gratis maand (laatste 7 dagen, wens 27, 29-12) ----------
// Alleen wat er al is: oefentijd, opgaven en procent goed per vak. Een vak 'gaat goed' of 'vraagt nog oefening' pas vanaf 20 opgaven.
async function laadMaandTerugblik() {
  const el = $('#maandTerugblik'); if (!el) return;
  try {
    const j = await functie('ouder', { actie: 'maand_terugblik' });
    const vak = a => APPNAAM[a].replace(' op Niveau', '');
    el.innerHTML = '<h3>Zo ging uw gratis maand</h3>' + (j.kinderen.length ? j.kinderen.map(k => {
      const apps = k.apps.filter(a => APPNAAM[a.app] && a.cijfers.opgaven).sort((a, b) => schermPlek(a.app) - schermPlek(b.app));
      if (!apps.length) return `<div class="weekkind"><p><b>${esc(k.bijnaam)}</b> heeft in de gratis maand nog niet geoefend.</p></div>`;
      const min = apps.reduce((t, a) => t + a.cijfers.minuten, 0), opg = apps.reduce((t, a) => t + a.cijfers.opgaven, 0), dagen = k.dagen || 0;
      // per vak oefentijd en niveaus omhoog; 'vraagt nog oefening' pas onder 50% goed (60-75% is normaal in onze motor, keuring 16)
      const omhoog = apps.filter(a => (a.cijfers.gehaald || []).length), oefen = apps.filter(a => a.cijfers.pGoed !== null && a.cijfers.pGoed < 50);
      const perVak = apps.slice().sort((a, b) => b.cijfers.minuten - a.cijfers.minuten).map(a => `${vak(a.app)} ${a.cijfers.minuten} min`).join(', ');
      return `<div class="weekkind"><p><b>${esc(k.bijnaam)}</b> oefende ${dagen ? `op ${dagen} ${dagen === 1 ? 'dag' : 'dagen'}, ` : ''}samen <b>${min} minuten</b> en ${opg} opgaven.</p>
        <ul><li><b>Oefentijd per vak:</b> ${perVak}</li>${omhoog.length ? `<li><b>Een niveau omhoog:</b> ${omhoog.map(a => `${vak(a.app)}${a.cijfers.gehaald.length > 1 ? ` (${a.cijfers.gehaald.length} keer)` : ''}`).join(', ')}</li>` : ''}${oefen.length ? `<li><b>Vraagt nog oefening:</b> ${oefen.map(a => vak(a.app)).join(', ')}</li>` : ''}</ul></div>`;
    }).join('') : '<p class="zacht klein">Voeg eerst een kind toe.</p>') + '<p class="klein zacht">Over de dagen van uw gratis maand. Meer ziet u hierboven bij Resultaten en ouderplan.</p>';
  } catch (e) { el.innerHTML = ''; }
}
// ---------- weekoverzicht (vervangt de wekelijkse e-mail) ----------
// staafjes: minuten per dag (oudste links, vandaag rechts)
function grafiek(min, dagNaam) {
  const max = Math.max(15, ...min), B = 28, G = 12, H = 60;
  const staaf = (m, i) => { const h = m ? Math.max(3, Math.round(H * m / max)) : 0, x = i * (B + G);
    return `<g><title>${dagNaam(i)}: ${m} min</title><rect class="staaf${i === 6 ? ' vandaag' : ''}" x="${x}" y="${H - h + 14}" width="${B}" height="${h}" rx="4"></rect>${m ? `<text x="${x + B / 2}" y="${H - h + 10}" text-anchor="middle">${m}</text>` : ''}<text x="${x + B / 2}" y="${H + 30}" text-anchor="middle">${dagNaam(i)}</text></g>`; };
  return `<svg class="weekgrafiek" viewBox="0 0 ${7 * B + 6 * G} ${H + 34}" role="img" aria-label="Minuten geoefend per dag: ${min.map((m, i) => `${dagNaam(i)} ${m}`).join(', ')}">${min.map(staaf).join('')}</svg>`;
}
// Instaptoets opnieuw (Sander 28-12): met een account één keer per maand; de ouder kan het eerder toestaan.
const a0 = (apps, app) => apps.find(x => x.app === app) || {};
function instapRegel(kind, app, a) {
  if (a.instapVrij) return '<br><span class="klein zacht">De instaptoets mag uw kind nu opnieuw maken.</span>';
  if (!a.instapWacht) return '';
  const dag = new Date(a.instapWacht).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
  return `<br><span class="klein zacht">De instaptoets kan weer vanaf ${dag}.</span> <button type="button" class="knop zacht klein" data-instapvrij="${esc(kind)}|${esc(app)}">Nu al toestaan</button>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-instapvrij]'); if (!b) return;
  const [kind, app] = b.dataset.instapvrij.split('|'); b.disabled = true;
  try { await functie('ouder', { actie: 'instap_vrij', kind, app }); melding('Uw kind kan de instaptoets nu opnieuw maken. Het ziet de knop na het openen van het vak.'); laadWeek(); }
  catch (er) { b.disabled = false; melding(er.message, true); }
});
async function laadWeek() {
  // sinds 1-1-2027 staan de cijfers in Resultaten en ouderplan (js/resultaten.js)
  if (typeof laadResultaten === 'function' && $('#resultaten')) return laadResultaten();
  if (!$('#weekoverzicht')) return;
  try {
    const j = await functie('ouder', { actie: 'weekoverzicht' });
    const tot = j.tot ? new Date(j.tot) : new Date();
    const dagNaam = i => new Date(+tot - (6 - i) * 864e5).toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '');
    $('#weekoverzicht').innerHTML = j.kinderen.length ? j.kinderen.map(k => {
      const apps = k.apps.filter(a => APPNAAM[a.app]).sort((a, b) => schermPlek(a.app) - schermPlek(b.app));
      const totaal = apps.reduce((t, a) => t + (a.cijfers.minuten || 0), 0);
      // laatste 30 dagen (sinds 23-12-2026): alleen als minstens één vak die tijd echt bijhoudt, anders een streepje
      const maandApps = apps.filter(a => typeof a.cijfers.minutenMaand === 'number'), maand = maandApps.length ? apps.reduce((t, a) => t + (typeof a.cijfers.minutenMaand === 'number' ? a.cijfers.minutenMaand : (a.cijfers.minuten || 0)), 0) : null;
      const perDag = Array.from({ length: 7 }, (_, i) => apps.reduce((t, a) => t + ((a.cijfers.perDag || [])[i] || 0), 0));
      const regels = apps.map(({ app, cijfers: c }) => `<li><b>${APPNAAM[app].replace(' op Niveau', '')}:</b> ${c.minuten || c.opgaven ? `${c.minuten} min, ${c.opgaven} ${c.woordjes ? 'woordjes' : 'opgaven'}${c.pGoed !== null && !c.woordjes ? `, ${c.pGoed}% goed` : ''}` : 'de afgelopen 7 dagen niet geoefend'}${c.niveau ? ` · nu niveau ${c.niveau}` : ''}${(c.gehaald || []).length ? ' · <b>een niveau omhoog!</b>' : ''}${instapRegel(k.id, app, a0(apps, app))}</li>`).join('');
      return `<div class="weekkind"><h3>Zo oefende ${esc(k.bijnaam)} de afgelopen 7 dagen</h3>${apps.length ? `<p class="weektotaal"><b>${totaal} minuten</b> in de laatste 7 dagen · ${maand === null ? '<b>–</b>' : `<b>${Math.max(maand, totaal)} minuten</b>`} in de laatste 30 dagen</p>${grafiek(perDag, dagNaam)}<ul class="klein">${regels}</ul>` : '<p class="klein zacht">Nog niet geoefend.</p>'}</div>`;
    }).join('') + '<p class="klein zacht">De afgelopen 7 dagen. Meer ziet u bij Resultaten en ouderplan. We sturen dit overzicht niet per e-mail: zo hoeven we uw e-mailadres niet te bewaren.</p>'
      : '<p class="zacht klein">Voeg eerst een kind toe.</p>';
  } catch (e) { $('#weekoverzicht').innerHTML = '<p class="zacht klein">Het overzicht laden lukte nu niet.</p>'; }
}

// ---------- accountcode ----------
async function maakAccount() {
  const knop = $('#maakAccount'); knop.disabled = true;
  try {
    const codes = await functieOpen('ouder', { actie: 'account_maken' });
    toon('#aanmeldUitleg', false); toon('#fAccount', false); toon('#inlogUitleg', false);
    toonCodes(codes, async () => { await logInMetCode(codes.accountcode); location.hash = ''; await laad(); });
  } catch (e) { knop.disabled = false; melding(e.message, true); }
}
async function overstappen() {
  toon('#portaal', false);
  try {
    const codes = await functie('ouder', { actie: 'nieuwe_codes' });
    melding('We gebruiken geen e-mailadressen meer. U logt voortaan in met deze accountcode. Uw e-mailadres is verwijderd.', false, 9000);
    toonCodes(codes, async () => { await sb.auth.signOut(); await logInMetCode(codes.accountcode); await laad(); });
  } catch (e) {
    // bv. een beheeraccount: niet omzetten en NIET uitloggen (dat zou ook de sessie in beheer.html beëindigen); alleen een uitleg tonen
    toon('#portaal', false); melding(e.message, true, 15000);
  }
}
// codes nog niet bewaard: waarschuwen voordat de ouder de pagina verlaat of ververst
addEventListener('beforeunload', e => { if (window.CODES_OPEN) { e.preventDefault(); e.returnValue = ''; } });
async function nieuweCodes() {
  if (!confirm('Nieuwe codes maken? De oude accountcode en reservecode werken daarna niet meer.')) return;
  try {
    const codes = await functie('ouder', { actie: 'nieuwe_codes' });
    toon('#portaal', false);
    toonCodes(codes, async () => { await sb.auth.signOut(); await logInMetCode(codes.accountcode); await laad(); });
  } catch (e) { melding(e.message, true); }
}
async function verwijder() {
  if ($('#bevestig').value.trim() !== 'VERWIJDER') return melding('Typ VERWIJDER om te bevestigen.', true);
  try { await functie('ouder', { actie: 'verwijderen', bevestig: 'VERWIJDER' }); await sb.auth.signOut(); alert('Uw account en alle gegevens zijn verwijderd. Er wordt niets meer afgeschreven. De apps op de apparaten van uw kinderen stoppen zodra die weer online zijn.'); location.href = './'; }
  catch (e) { melding(e.message, true); }
}

// ---------- opstart ----------
(async function () {
  if (!LIVE) { toon('#nietLive'); return; }
  $('#kGroep').innerHTML = '<option value="">Kies…</option>' + GROEPEN.map(g => `<option>${g}</option>`).join('');
  const aanmelden = START.has('aanmelden');
  $('#inlogKop').textContent = aanmelden ? 'Aanmelden' : 'Inloggen';
  toon('#aanmeldUitleg', aanmelden); toon('#aanmeldVervolg', aanmelden); toon('#inlogUitleg', !aanmelden);
  toon('#fAccount', !aanmelden); toon('#herstelBlok', !aanmelden); toon('#oudInlog', !aanmelden && START.has('oud'));   // oude e-mailinlog alleen via account.html?oud=1
  if (KEUZE.pakket) $('#gekozen').textContent = `Uw keuze: ${PAKKET[KEUZE.pakket].naam}${(KEUZE.extra || []).filter(x => x !== KEUZE.pakket).map(x => ' + ' + EXTRA_INFO[x].kort).join('')}, ${PER[KEUZE.plan || 'maand']}. U kunt dit straks nog wijzigen.`;
  const hash = esc(location.hash || '');
  $('#wissel').innerHTML = MET_CADEAU ? (aanmelden ? `Heeft u al een account? <a href="account.html?cadeau=1${hash}">Log in</a> en wissel het cadeau daar in.` : `Nog geen account? <a href="account.html?aanmelden=1&amp;cadeau=1${hash}">Wissel uw cadeau in</a> (u krijgt dan een nieuw account).`)
    : aanmelden ? `Heeft u al een account? <a href="account.html${START.get('kopen') === 'typen' ? '?kopen=typen&amp;inloggen=1' : ''}">Inloggen</a>` : START.get('kopen') === 'typen' ? 'Nog geen account? <a href="account.html?aanmelden=1&amp;kopen=typen">Koop alleen de typcursus</a> of <a href="account.html?aanmelden=1">meld u aan</a> (eerst 7 dagen gratis)' : 'Nog geen account? <a href="account.html?aanmelden=1">Aanmelden</a> (eerst 7 dagen gratis)';
  if (START.has('maand') && !aanmelden) $('#wissel').innerHTML = `Nog geen account? <a href="account.html?aanmelden=1&amp;maand=${encodeURIComponent((START.get('maand') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 16))}">Start uw gratis maand</a> (u krijgt dan een nieuw account).`;
  if (MET_CADEAU && !aanmelden) $('#inlogUitleg').textContent = 'Log in met uw accountcode. Daarna wisselt u het cadeau in bij "Abonnement".';
  inlogFormulier(laad);
  $('#uitlog').onclick = uitloggen;
  $('#kindNieuwKnop').onclick = () => kindFormulier(null);
  $('#kindAnnuleer').onclick = () => toon('#fKind', false);
  $('#fKind').addEventListener('submit', bewaarKind);
  $('#export').onclick = exporteer;
  $('#nieuweCodes').onclick = nieuweCodes;
  if ($('#maakAccount')) $('#maakAccount').onclick = maakAccount;
  $('#koppelLijst').addEventListener('click', koppelKliks);
  $('#verwijder').onclick = verwijder;
  $('#kpSluit').onclick = () => { $('#koppelKaart').hidden = true; clearInterval(klok); };
  $('#kinderen').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.steun) zetSteun(e.target); });
  $('#kinderen').addEventListener('change', ovWijzig);
  $('#kinderen').addEventListener('input', e => { if (e.target.id === 'ovZoek' && OV && topoLijst) topoLijst.then(L => ovVinkjes(L, e.target.value)); });
  $('#kinderen').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (ovKliks(e)) return;
    if (b.dataset.koppel) koppel(b.dataset.koppel, b.dataset.app);
    if (b.dataset.link) koppelKind(b.dataset.link, b);
    koppelKliks(e);
    if (b.dataset.bewerk) kindFormulier(ST.kinderen.find(x => x.id === b.dataset.bewerk));
    if (b.dataset.wis) wisKind(b.dataset.wis);
    if (b.dataset.intrek) trekIn(b.dataset.intrek);
  });
  await laad();
  // net aangemeld en terug van iDEAL: eerst de accountcode laten bewaren (die staat alleen in deze browser), dan koppelen
  let nieuw = null; try { nieuw = JSON.parse(localStorage.getItem('opniveau-nieuw') || 'null'); } catch (_) {}
  // al vóór iDEAL bewaard (aanmelden.js): niet nog eens tonen
  if (nieuw && nieuw.getoond && ST) { try { localStorage.removeItem('opniveau-nieuw'); } catch (_) {} nieuw = null; }
  // ook na verversen: de codes blijven in beeld tot de ouder heeft aangevinkt dat ze bewaard zijn (keuring 31, 1-1-2027)
  if (nieuw && ST) {
    window.CODES_OPEN = true; toon('#portaal', false);
    if (/FBAN|FBAV|Instagram|musical_ly|BytedanceWebview/i.test(navigator.userAgent || '')) toon('#cInApp');
    toonCodes(nieuw, async () => { window.CODES_OPEN = false; try { localStorage.removeItem('opniveau-nieuw'); } catch (_) {} toon('#portaal'); const k = $('#koppelNu'); if (k && !k.classList.contains('verborgen')) k.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  // terug van Mollie: de webhook is meestal binnen een paar seconden verwerkt
  // en ook als de ouder later terugkomt terwijl de betaling nog loopt: zelf blijven controleren (hooguit 5 minuten)
  const terug = START.get('betaling') === 'terug';
  if (terug) history.replaceState(null, '', 'account.html');
  let koopt = null; try { koopt = sessionStorage.getItem('opniveau-kopen'); } catch (_) {}
  if (koopt && terug) {
    const binnen = () => ST && (ST.st.aankopen || []).some(x => x.product === koopt);
    for (let i = 0; i < 30 && !binnen(); i++) { await new Promise(r => setTimeout(r, 2000)); if (!document.hidden) await laad(); }
    if (binnen()) { melding('Gelukt, de typcursus staat klaar! Koppel nu bij "Kinderen" het apparaat van uw kind.', false, 9000); try { sessionStorage.removeItem('opniveau-kopen'); } catch (_) {} }
    else melding('We hebben uw betaling nog niet binnen. Vernieuw deze pagina over een paar minuten.', true);
  }
  if (MET_CADEAU && ST) { const c = $('#cadeauVak'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (START.get('kopen') === 'typen' && ST) { const t = $('#typcursus'); if (t && !t.hidden) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  const wacht = () => ST && ST.st.abonnement && ST.st.abonnement.status === 'wacht_op_betaling';
  if (wacht()) {
    for (let i = 0; i < 100 && wacht(); i++) { await new Promise(r => setTimeout(r, i < 20 ? 2000 : 5000)); if (!document.hidden) await laad(); }
    if (ST && ST.st.toegang.ok) { melding('Gelukt, uw betaling is binnen! Koppel nu het apparaat van uw kind.'); try { sessionStorage.removeItem('opniveau-keuze'); } catch (e) {} }
  }
})();
