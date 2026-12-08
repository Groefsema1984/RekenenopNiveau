// ===== Schoolthema's: elke school haar eigen huisstijl in de eigen schoolomgeving =====
// Eén blok per school (sleutel = de twee letters van de schoolcode, zoals bij PILOTS). Het thema is actief:
//  - op de eigen schoolpagina (rekenenopniveau.nl/dekerkuil → ?school=KU), ook vóór het inloggen;
//  - bij een leerling die met een kaartje van die school is ingelogd.
// Op de hoofdsite (rekenenopniveau.nl zonder school) blijft altijd de gewone huisstijl van Rekenen op Niveau.
// Herbruikbaar: Taal op Niveau neemt dit bestand en de logo's in de schoolmappen over (zelfde sleutels, zelfde bestanden).
// Nieuwe school? Voeg een blok toe, zet het logo in <pad>/logo.webp (de map van de schoolpagina) en (optioneel) een lettertype in fonts/. Klaar.
//
// Leesbaarheid (kinderen, Chromebook-schermen): 'hoofd' en alle 'donker'-kleuren halen minstens 4,5:1 contrast op wit
// (WCAG AA). De lichte schoolkleuren ('palet') worden alleen gebruikt voor vlakken en strepen, nooit voor tekst.
// Het opvallende schoollettertype alleen voor grote koppen; gewone tekst blijft in de rustige systeemletter.
const SCHOOLTHEMAS = {
  KU: {
    naam: 'Kindcentrum De Kerkuil', kort: 'De Kerkuil', pad: 'dekerkuil',
    logo: 'dekerkuil/logo.webp', logoAlt: 'Logo Kindcentrum De Kerkuil',
    letter: { naam: 'Slackey', bestand: 'fonts/slackey-latin.woff2' },   // Google Fonts, Apache-licentie: ook de koppen op mijnkerkuil.nl
    hoofd: '#951b81', hoofdDonker: '#7d1a6c',                            // paars uit het logo: 7,6:1 op wit
    palet: ['#951b81', '#94c11f', '#00b4ec', '#f39200'],                 // paars, groen, blauw, oranje (mijnkerkuil.nl)
    donker: ['#7d1a6c', '#4e7a0f', '#0b6f93', '#a85f00'],                // dezelfde kleuren, donker genoeg voor tekst
    achtergrond: '#f8f4f8',
    welkom: 'Rekenen met de Kerkuil'
  },
  // Voorbeeldschool voor folders en promotie (rekenenopniveau.nl/uwschool, code DEMO): laat zien hoe een school
  // er in de eigen huisstijl uitziet, zonder echte schoolnaam. Geen pilot: alleen de demo werkt.
  VB: {
    naam: 'Uw school', kort: 'uw school', pad: 'uwschool', voorbeeld: true,
    logo: 'uwschool/logo.png', logoAlt: 'Voorbeeldlogo van een school',
    hoofd: '#1F6F5C', hoofdDonker: '#185747',                            // groen: 6,4:1 en 8,4:1 op wit
    palet: ['#1F6F5C', '#E0A526', '#3C8DBC', '#D9534F'],
    donker: ['#185747', '#7A5600', '#1F5F86', '#A8322E'],
    achtergrond: '#F3F7F5',
    welkom: 'Rekenen op onze school'
  }
};
function actiefSchoolthema(){
  const p = (typeof S !== 'undefined' && S && S.pilot) || '';
  const k = SCHOOLTHEMAS[p] ? p : (typeof SCHOOL !== 'undefined' ? SCHOOL : '');
  return SCHOOLTHEMAS[k] ? k : '';
}
const schoolthema = () => SCHOOLTHEMAS[actiefSchoolthema()] || null;
// logo als <img>, of niets als er geen schoolthema actief is
const schoolLogo = (klas = '') => { const t = schoolthema(); return t ? `<img class="schoollogo ${klas}" src="${t.logo}" alt="${t.logoAlt}" width="189" height="180" decoding="async">` : '' };
let THEMA_NU = null, THEMA_LOGO_ORIG = null;
function pasSchoolthemaToe(){
  const k = actiefSchoolthema(); if (k === THEMA_NU) return; THEMA_NU = k;
  const b = document.body, oud = document.getElementById('schoolthema-css'), logo = document.querySelector('.topnav .logo');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (logo && THEMA_LOGO_ORIG === null) THEMA_LOGO_ORIG = logo.innerHTML;
  if (oud) oud.remove();
  if (!k){ b.classList.remove('schoolthema'); delete b.dataset.school; if (logo) logo.innerHTML = THEMA_LOGO_ORIG; if (meta) meta.content = '#0C1D48'; return; }
  const t = SCHOOLTHEMAS[k], st = document.createElement('style'); st.id = 'schoolthema-css';
  st.textContent = (t.letter ? `@font-face{font-family:'${t.letter.naam}';font-style:normal;font-weight:400;font-display:swap;src:url(${t.letter.bestand}) format('woff2')}` : '') +
    `body.schoolthema{--acc:${t.hoofd};--knop:${t.hoofdDonker};--bg:${t.achtergrond};--school:${t.hoofd};` +
    t.palet.map((c, i) => `--p${i + 1}:${c};`).join('') + t.donker.map((c, i) => `--d${i + 1}:${c};`).join('') +
    `--display:${t.letter ? `'${t.letter.naam}',` : ''}var(--kop)}` +
    `body.schoolthema.th-nacht{--bg:#16121a;--knop:#e7a3dc;--acc:#d27cc6}`;
  document.head.appendChild(st);
  b.classList.add('schoolthema'); b.dataset.school = k.toLowerCase();
  if (meta) meta.content = t.hoofd;
  if (logo) logo.innerHTML = `<img src="${t.logo}" alt="" width="189" height="180"><span class="lw"><b>Rekenen op <i>Niveau</i></b><small>${t.naam}</small></span>`;
}
