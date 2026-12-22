// ===== Voorpagina en inlogpagina =====
// rekenenopniveau.nl opent met een gewone voorpagina: wat is het, voor wie, hoe ziet het eruit.
// Rechtsboven staat de knop Inloggen. Die opent de inlogpagina (#inloggen) met alle manieren om in te loggen.
// Leerlingen die al ingelogd zijn gaan meteen naar hun dashboard; een schoollink (/dekerkuil) opent meteen het inlogscherm van de school.
// Vaste opbouw van elke vakpagina (zelfde in Rekenen, Taal en Topo; keuze Sander 2-12, "format A"):
// kop zoals op-niveau.nl · hero · filmpje · wat oefent uw kind · zo werkt het (4 vaste kaarten) · zo ziet het eruit (6)
// · voor wie en welke niveaus · aan de slag (alles via op-niveau.nl) · ook Op Niveau (de andere vakken) · voettekst.
// Alleen het VP-blok hieronder verschilt per vak. Aanmelden, prijzen, inloggen, scholen, contact en privacy staan op op-niveau.nl.
const VP = {
  app: 'Rekenen op Niveau', vak: 'rekenen',
  basis: 'https://op-niveau.nl/',
  doelgroep: 'groep 3 tot en met 6 vwo',
  kop: 'Rekenen oefenen op precies het goede niveau',
  intro: 'Rekenen op Niveau groeit met uw kind mee, van groep 3 tot en met 6 vwo. Een korte instaptoets laat zien waar uw kind staat. Daarna oefent het precies wat nog lastig is: uitdagend, maar niet te moeilijk. Met uitleg bij elke fout en slim herhalen, zodat uw kind blijvend onthoudt wat het leert.',
  usp: ['Groeit mee', 'Leren van fouten', 'Blijvend onthouden', 'Klaar voor de rekentoets'],
  film: { src: 'demo/uitleg-v4.mp4', poster: 'demo/poster-v5.jpg', tekst: 'Zo werkt Rekenen op Niveau, in drie minuten (zonder geluid, met uitleg in beeld).' },
  onderdelen: [
    ['Getallen', 'Tellen, splitsen, optellen en aftrekken, tafels, delen en cijferen. Later negatieve getallen, machten en wortels.'],
    ['Verhoudingen', 'Breuken, procenten, kommagetallen en verhoudingstabellen, vaak in een situatie uit het dagelijks leven.'],
    ['Meten en meetkunde', 'Lengte, gewicht, inhoud, tijd en geld. Omtrek, oppervlakte, schaal en ruimtefiguren.'],
    ['Verbanden', 'Tabellen, grafieken en diagrammen lezen en maken, tot formules en verbanden in het voortgezet onderwijs.']
  ],
  werkt: [
    'Een korte instaptoets bepaalt waar uw kind begint. Gaat het goed, dan worden de opgaven moeilijker; gaat het mis, dan makkelijker. Een niveau is pas gehaald na een niveautoets.',
    'Bij een fout krijgt uw kind eerst een hint, vaak bij de denkfout die erachter zit, bijvoorbeeld bij breuken. Daarna volgt uitleg stap voor stap en meteen een vergelijkbare opgave.',
    'Wat uw kind beheerst, komt terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden. Fouten gaan naar de foutenbank en komen later opnieuw.',
    'Per onderdeel ziet uw kind hoe ver het is. Voor groep 7 en 8 zijn er oefentoetsen voor de doorstroomtoets, in het voortgezet onderwijs voor 1F, 2F en 3F.'
  ],
  schermen: [
    ['instaptoets', 'Korte instaptoets', 'De toets past zich aan: na een fout komt een makkelijkere opgave, na twee goede een moeilijkere.'],
    ['dashboard', 'Het eigen dashboard', 'Per onderdeel ziet uw kind hoe ver het is en wat nog aandacht nodig heeft.'],
    ['hint', 'Hulp bij een fout', 'Eerst een hint bij de denkfout, daarna uitleg stap voor stap.'],
    ['oefentoets', 'Oefentoetsen', 'Oefenen voor de doorstroomtoets in groep 8 en voor de rekentoets 1F, 2F en 3F.'],
    ['ouders', 'Meekijken als ouder', 'Hoeveel er is geoefend, wat goed gaat en wat nog moeite kost, met een tip voor thuis.'],
    ['niveaus', 'Twaalf niveaus', 'Van tellen in groep 3 tot het eindniveau van het vwo. Elk kind gaat in zijn eigen tempo omhoog.']
  ],
  niveaus: 'Twaalf niveaus, van de eerste sommen in groep 3 tot het eindniveau van 6 vwo. Uw kind begint op het niveau dat past, niet op het niveau van de klas.'
};
// Alle tien vakken, in dezelfde volgorde en met dezelfde tekst als op op-niveau.nl
const VP_VAKKEN = [
  ['rekenen', 'Rekenen op Niveau', 'Groep 3 tot en met 6 vwo', 'Getallen, verhoudingen, meten en meetkunde, verbanden.', 'https://rekenenopniveau.nl/'],
  ['taal', 'Taal op Niveau', 'Groep 3 tot en met 6 vwo', 'Lezen, woordenschat, spelling en grammatica, met voorleesknop.', 'https://taal-op-niveau.nl/'],
  ['topo', 'Topo op Niveau', 'Groep 4 tot en met de brugklas', 'Nederland, Europa en de wereld op een echte kaart.', 'https://topoopniveau.nl/'],
  ['engels', 'Engels op Niveau', 'Groep 3 tot en met 6 vwo', 'Woorden, grammatica, lezen en luisteren, met een Britse voorleesstem.', 'https://engelsopniveau.nl/'],
  ['lezen', 'Begrijpend Lezen op Niveau', 'Groep 3 tot en met 6 vwo', 'Teksten begrijpen met vaste leesstrategieën, stap voor stap.', 'https://op-niveau.nl/begrijpend-lezen/uitleg/'],
  ['natuur', 'Natuur & Techniek op Niveau', 'Groep 3 tot en met klas 3', 'Planten, dieren, het lichaam, techniek en proefjes om zelf te doen.', 'https://natuurentechniekopniveau.nl/uitleg/'],
  ['burgerschap', 'Burgerschap op Niveau', 'Groep 3 tot en met 6 vwo', 'Samenleven, democratie, rechten en mediawijsheid.', 'https://burgerschapopniveau.nl/uitleg/'],
  ['geschiedenis', 'Geschiedenis op Niveau', 'Groep 5 tot en met klas 3', 'De tien tijdvakken en de canon, met tijdlijnen en bronnen.', 'https://geschiedenisopniveau.nl/uitleg/'],
  ['verkeer', 'Verkeer op Niveau', 'Groep 3 tot en met klas 4', 'Borden, voorrang en veilig fietsen, tot verkeersexamen en brommertheorie.', 'https://verkeeropniveau.nl/uitleg/'],
  ['typen', 'Typen op Niveau', 'Groep 5 tot volwassen', 'Blind typen met tien vingers, tot het typdiploma.', 'https://typenopniveau.nl/']
];
// Vier vaste kaarten "Zo werkt het" (koppen en iconen zijn in elk vak gelijk)
const VP_WERKT = [
  ['Groeit met uw kind mee', '<path d="M4 18h4v-4h4v-4h4V6h4"/><path d="M16 6h4v4"/>'],
  ['Leren van fouten', '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/><path d="M9.5 19h5M10.5 21.5h3"/>'],
  ['Blijvend onthouden', '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>'],
  ['Zelf zien dat je groeit', '<path d="M4 20h16"/><path d="M7 16v-3M12 16V9M17 16V5"/>']
];
const vpIcoon = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const vpSchool = () => typeof SCHOOL !== 'undefined' && !!SCHOOL;
// de terugknop van de browser regelt terug.js
const vpNaarInloggen = () => go('inloggen');
const vpNaarVoorpagina = () => go('welkom');
// menu bovenaan (zoals op op-niveau.nl): springt naar een blok op de voorpagina
function vpNaar(id) {
  if (scherm !== 'welkom') go('welkom');
  const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Slimme Start: een kwartier oefenen dat de app zelf kiest, op het startscherm van Op Niveau (op-niveau.nl/app en de app)
function vpSlim() {
  const vak = VP.app.replace(' op Niveau', ''), typen = VP.vak === 'typen';
  return `<div class="kaart vpslim"><div class="vpslimkop"><span class="vpslimic" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="22" r="14" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M20 22V14M20 22l6 4M15 4h10" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg></span>
     <div><span class="eyebrow vpslimey">Nieuw</span><h3>Slimme Start: de app kiest wat uw kind oefent</h3></div></div>
     <p>Met Slimme Start kiest de app zelf wat uw kind het beste kan oefenen. Uw kind oefent ${typen ? 'met de toetsen die nog lastig zijn' : 'met vragen die het bijna kan, en met vragen die het eerder fout had'}. Een klokje laat zien hoeveel minuten er nog over zijn.</p>
     <ul><li><b>Slimme Start bij ${esc(vak)}:</b> 15 minuten oefenen in dit vak.</li>
      <li><b>Slimme Start voor alle vakken:</b> 20 minuten. Eerst 10 minuten herhalen in het vak waar het meeste klaarstaat om te herhalen, daarna 10 minuten nieuwe stof in een ander vak.</li>
      <li><b>Niveau en voortgang:</b> op het startscherm ziet uw kind per vak het niveau (van 1 tot 12), hoeveel procent het al op weg is naar het volgende niveau, en per onderdeel een cirkel die zich vult.</li></ul>
     <p class="klein zacht">U vindt Slimme Start op het startscherm van Op Niveau: <a href="https://op-niveau.nl/app/">op-niveau.nl/app</a>.</p></div>`;
}

SCHERMEN.welkom = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  // ouders kennen 1F, 1S, 2F en 3F vaak niet: per niveau ook ongeveer welke groep of klas (zie de kop van src/niveaus/n*.js)
  const ONGEVEER = { 5: 'groep 7', 6: 'groep 8', 7: 'klas 1', 8: 'klas 2', 9: 'klas 3', 10: 'klas 4', 11: 'klas 5', 12: 'havo/vwo' };
  const ladder = NIVEAUS.map(x => `<li><b>${x.n}</b><span>${esc(ONGEVEER[x.n] ? ONGEVEER[x.n].replace(/^./, c => c.toUpperCase()) : x.ref)}</span>${ONGEVEER[x.n] ? `<span class="vpref">${esc(x.ref)}</span>` : ''}</li>`).join('');
  const B = VP.basis;
  return `<section class="foto held vpheld" style="${foto('start', 1800)}"><div class="in"><div>
    <span class="eyebrow">${esc(VP.app)} · ${esc(VP.doelgroep)}</span>
    <h1>${esc(VP.kop)}</h1>
    <p>${esc(VP.intro)}</p>
    <div class="heldknoppen"><a class="knop groot vpactie" href="${B}account.html?aanmelden=1">Probeer 7 dagen gratis</a><a class="knop groot demoknop" href="https://op-niveau.nl/demo/?vak=${VP.vak}">Probeer een paar vragen</a>${VP.film ? `<button class="knop groot filmknop paarsknop" type="button" onclick="vpNaar('filmpje')">▶ Bekijk het filmpje</button>` : ''}</div>
    <ul class="usp">${VP.usp.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div></div></section>
   <main class="vp">
   ${VP.film ? `<section class="vpblok" id="filmpje"><div class="vpin vpfilmblok">
    <span class="eyebrow vpey">Het filmpje</span>
    <h2>Zo werkt ${esc(VP.app)}</h2>
    <figure class="kaart vpvideo"><video controls playsinline preload="metadata" poster="${VP.film.poster}"><source src="${VP.film.src}" type="video/mp4"></video><figcaption>${esc(VP.film.tekst)}</figcaption></figure>
   </div></section>` : ''}
   <section class="vpblok vpgrijs"><div class="vpin">
    <span class="eyebrow vpey">Wat oefent uw kind?</span>
    <h2>${VP.onderdelen.length === 3 ? 'Drie' : 'Vier'} onderdelen</h2>
    <div class="vponderdelen">${VP.onderdelen.map(([t, x]) => `<div class="kaart vponderdeel"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>
   </div></section>
   <section class="vpblok" id="zo-werkt-het"><div class="vpin">
    <span class="eyebrow vpey">Zo werkt het</span>
    <h2>Elke app werkt op dezelfde slimme manier</h2>
    <div class="vpkenmerken">${VP_WERKT.map(([t, ic], i) => `<div class="kaart vpkenmerk"><span class="vpicoon">${vpIcoon(ic)}</span><h3>${esc(t)}</h3><p>${esc(VP.werkt[i])}</p></div>`).join('')}</div>
    ${vpSlim()}
   </div></section>
   <section class="vpblok vpgrijs" id="zo-ziet-het-eruit"><div class="vpin">
    <span class="eyebrow vpey">Zo ziet het eruit</span>
    <h2>Een kijkje in de app</h2>
    <div class="vpschermen">${VP.schermen.map(([f, t, x], i) => `<figure class="kaart"><img src="voorpagina/${f}.jpg" alt="${esc(t)}" loading="lazy" width="960" height="640"><figcaption><b>${i + 1}. ${esc(t)}</b>${esc(x)}</figcaption></figure>`).join('')}</div>
   </div></section>
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Voor wie en welke niveaus?</span>
    <h2>Van ${esc(VP.doelgroep)}</h2>
    <p class="vplead">${esc(VP.niveaus)}</p>
    <ol class="vpladder" aria-label="De twaalf niveaus">${ladder}</ol>
    ${NIVEAUS.some(x => /F$/.test(x.ref)) ? '<p class="klein zacht" style="margin-top:10px">De groep of klas is een richtlijn: uw kind begint op het eigen niveau. 1F, 2F en 3F zijn de landelijke rekenniveaus. 1F hoort bij het eind van de basisschool, 1S is het streefniveau voor groep 8, 2F hoort bij het vmbo en de onderbouw, 3F bij havo en vwo. In het voortgezet onderwijs oefent uw kind rekenen, geen volledige wiskunde zoals algebra en meetkunde van havo en vwo.</p>' : ''}
   </div></section>
   <section class="vpblok vpgrijs" id="aan-de-slag"><div class="vpin">
    <div class="kaart vpstartblok"><div><span class="eyebrow vpey">Aan de slag</span><h2>Probeer 7 dagen gratis</h2>
     <p>U regelt alles op op-niveau.nl: een ouderaccount maken, een of meer apps kiezen en uw kind toevoegen. De eerste 7 dagen zijn gratis. Alle prijzen vindt u op op-niveau.nl. Uw kind heeft geen e-mailadres of wachtwoord nodig: na het inloggen koppelt u het apparaat met een QR-code of link.</p></div>
     <div class="vprij"><a class="knop vpactie" href="${B}account.html?aanmelden=1">Aanmelden</a><a class="knop zacht" href="${B}prijzen.html">Prijzen</a><a class="knop zacht" href="${B}account.html">Inloggen</a></div>${typeof winkelKnoppen === 'function' && winkelKnoppen() ? `<p class="klein" style="margin:14px 0 6px">Of download de gratis app Op Niveau:</p>${winkelKnoppen()}` : ''}</div>
   </div></section>
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Ook Op Niveau</span>
    <h2>Combineer met een andere app</h2>
    <div class="vpzussen">${VP_VAKKEN.filter(v => v[0] !== VP.vak).map(([k, n, g, x, u]) => `<a class="kaart vpzuskaart" data-vak="${k}" href="${u}"><span class="eyebrow">${esc(g)}</span><h3>${esc(n)}</h3><p>${esc(x)}</p><b>Meer over ${esc(n.replace(' op Niveau', ''))} →</b></a>`).join('')}</div>
    <div class="kaart vpstart"><div><h3>Al een account?</h3><p class="zacht">Log in op op-niveau.nl. Daar koppelt u ook de iPad of laptop van uw kind, met een QR-code of link.</p></div><a class="knop" href="${VP.basis}account.html">Inloggen</a></div>
    ${installLink()}
   </div></section></main>${VOET()}`;
};

// Inlogpagina: alle manieren om binnen te komen op één plek.
SCHERMEN.inloggen = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  if (location.hash === '#school') window.VP_SCHOOLINLOG = true;
  if (!window.VP_SCHOOLINLOG && typeof GEZIN !== 'undefined' && GEZIN.url) return `<div class="wrap vpinlog" style="max-width:640px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1>
   <div class="kaart"><h3 style="margin-top:0">Met een ouderaccount</h3>
    <p>Uw ouderaccount regelt u op op-niveau.nl. Daar koppelt u ook dit apparaat: scan de QR-code of open de koppellink op dit apparaat. Dan gaat ${esc(typeof INST_APP !== 'undefined' ? INST_APP : 'de app')} vanzelf open.</p>
    <div class="vprij"><a class="knop" href="${VP.basis}account.html">Inloggen op op-niveau.nl</a><a class="knop zacht" href="${VP.basis}account.html?aanmelden=1">Aanmelden</a></div>
    <p class="klein zacht" style="margin-bottom:0">Heb je een koppelcode gekregen? <a href="#" onclick="go('gezinKoppel');return false">Typ hem hier in</a>.</p></div>
   ${installLink()}</div>${VOET()}`;
  const tegel = (ey, t, x, knop, actie) => `<div class="kaart vptegel"><span class="eyebrow vpey">${ey}</span><h3>${t}</h3><p class="zacht">${x}</p><button class="knop vol" onclick="${actie}">${knop}</button></div>`;
  const tegels = [
    typeof PILOTS !== 'undefined' ? tegel('School', 'Ik heb een kaartje van school', 'Log in met de code op je kaartje.', 'Inloggen met kaartje', "go('pilotWelkom')") : '',
    typeof GEZIN !== 'undefined' && GEZIN.url ? tegel('Thuis', 'Thuis met een ouderaccount', 'Je ouder stuurt je een koppellink van op-niveau.nl. Open die op dit apparaat, of typ hier de code.', 'Koppel dit apparaat', "go('gezinKoppel')") : '',
    typeof demoStart === 'function' ? tegel('Demo', 'Eerst rondkijken', 'Probeer de app zonder account. Er wordt niets bewaard.', 'Bekijk de demo', 'demoStart()') : ''
  ].filter(Boolean);
  return `<div class="wrap vpinlog" style="max-width:1000px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1><p class="zacht vplead">Kies hoe je wilt inloggen.</p>
   ${tegels.length ? `<div class="vptegels">${tegels.join('')}</div>` : ''}
   <div class="welkom-grid" id="aanmelden" style="margin-top:22px">
   ${serverModus() ? `<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Terugkomen</span><h3 style="margin:6px 0 0">Ik heb al een account</h3>
    <p class="zacht" style="margin:6px 0 0;font-size:15px">Nieuw apparaat, of de app opnieuw geopend? Vul je leerling-ID en herstelcode in. Je voortgang komt terug.</p>
    <label class="label" for="hId">Leerling-ID</label><input type="text" id="hId" autocapitalize="characters" placeholder="bijv. K1-K7QM">
    <label class="label" for="hCode">Herstelcode (6 cijfers)</label><input type="text" id="hCode" inputmode="numeric" maxlength="6" onkeydown="if(event.key==='Enter')herstelAccount()">
    <div class="voet"><button class="knop vol" onclick="herstelAccount()">Herstel mijn voortgang</button></div></div>` :
    `<div class="kaart"><h3 style="margin-top:0">Testmodus</h3><p class="zacht" style="margin:0">Er is nog geen server ingesteld. De voortgang staat alleen op dit apparaat.</p></div>`}
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Eerste keer</span><h3 style="margin:6px 0 0">Ik ben nieuw</h3>
    <label class="label" for="wNaam">Je voor- en achternaam</label><input type="text" id="wNaam" autocomplete="name">
    <label class="label" for="wKlas">Je groep of klas</label>${klasSelect('wKlas')}
    ${serverModus() ? `<label class="label" for="wCode">Inschrijfcode</label><input type="text" id="wCode" autocomplete="off" autocapitalize="characters">
    <p class="zacht" style="margin:6px 0 0;font-size:14px">Een nieuw account maken kan alleen met een inschrijfcode. Die krijg je van je leerkracht. Thuis oefenen? Dan maakt je ouder een <a href="${VP.basis}">ouderaccount</a>.</p>` : ''}
    <div class="voet"><button class="knop zacht vol" id="wMaak" onclick="nieuwAccount()">Account maken</button></div></div></div>
   <p class="mid zacht" style="margin-top:22px">Ben je leerkracht? <a href="#" onclick="go('docentLogin');return false">Log hier in als docent</a>.</p>
   ${installLink()}</div>${VOET()}`;
};

// Kop en hero van de voorpagina als één vlak (zoals op op-niveau.nl): de hoogtes gaan naar CSS, zodat raster en kleurverloop doorlopen.
function vpNaad() {
  const k = document.querySelector('.topnav'), h = document.querySelector('.vpheld');
  if (!k || !h) { document.body.classList.remove('vpnaad'); return; }
  document.body.style.setProperty('--kopH', k.offsetHeight + 'px');
  document.body.style.setProperty('--heldH', h.offsetHeight + 'px');
  document.body.classList.add('vpnaad');
}
(function () {
  const app = document.getElementById('app');
  if (app && window.MutationObserver) new MutationObserver(vpNaad).observe(app, { childList: true });
  window.addEventListener('resize', vpNaad);
  const k = document.querySelector('.topnav');
  if (window.ResizeObserver) { const ro = new ResizeObserver(vpNaad); if (k) ro.observe(k); if (app) ro.observe(app); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(vpNaad);
})();
