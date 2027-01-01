// Zoekpagina's voor ouders: één losse, statische pagina per zoekvraag (bijvoorbeeld /tafels-oefenen/).
// Gewone HTML zonder JavaScript, zodat Google alles meteen kan lezen.
// De inhoud staat in tools/zoekpaginas/inhoud.mjs; dit bestand maakt er pagina's van.
// Opnieuw bouwen na een tekstwijziging: node tools/zoekpaginas/bouw.mjs
// Vaste regels: geen prijzen, ouder = "u", Op Niveau als merk, schrijf "onthouden" (vaste regel 7-12).
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, PAGINAS } from './inhoud.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const B = 'https://op-niveau.nl/';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// in de teksten mag **vet** staan; verder geen HTML
const opmaak = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const VAKKEN = [
  ['rekenen', 'Rekenen', 'https://rekenenopniveau.nl/uitleg/'], ['taal', 'Taal', 'https://taal-op-niveau.nl/uitleg/'],
  ['topo', 'Topo', 'https://topoopniveau.nl/uitleg/'], ['engels', 'Engels', 'https://engelsopniveau.nl/uitleg/'],
  ['lezen', 'Begrijpend Lezen', 'https://op-niveau.nl/begrijpend-lezen/uitleg/'], ['natuur', 'Natuur & Techniek', 'https://natuurentechniekopniveau.nl/uitleg/'],
  ['geschiedenis', 'Geschiedenis', 'https://geschiedenisopniveau.nl/uitleg/'], ['verkeer', 'Verkeer', 'https://verkeeropniveau.nl/uitleg/'],
  ['burgerschap', 'Burgerschap', 'https://burgerschapopniveau.nl/uitleg/'], ['typen', 'Typen', 'https://typenopniveau.nl/uitleg/']
];
// kop en voet komen uit de uitlegpagina (/uitleg/), zodat de zoekpagina's er hetzelfde uitzien (Sander 15-12-2026)
const UITLEG = readFileSync(join(ROOT, 'uitleg', 'index.html'), 'utf8');
const stukUit = (re, naam) => { const m = UITLEG.match(re); if (!m) throw new Error('uitleg/index.html: ' + naam + ' niet gevonden'); return m[0]; };
const BODY = stukUit(/<body[^>]*>/, 'body');
const KOP = stukUit(/<header[\s\S]*?<\/header>/, 'header');
const VOET = stukUit(/<footer[\s\S]*?<\/footer>/, 'footer');
const STIJL = (UITLEG.match(/<link rel="stylesheet"[^>]*>/g) || []).map(l => l.replace(/href="(?!\.\.\/|https?:)([^"]+)"/, 'href="../uitleg/$1"')).join('\n');
const SCRIPTS = (UITLEG.slice(UITLEG.indexOf('</footer>')).match(/<script src="[^"]+"[^>]*><\/script>/g) || [])
  // nieuwjaarsactie (1-1): actie.js staat in de kop van de uitlegpagina; ook op de zoekpagina's laden, anders blijft "7 dagen gratis" staan
  .concat(UITLEG.match(/<script src="[^"]*actie\.js[^"]*"[^>]*><\/script>/g) || []).filter((x, i, l) => l.indexOf(x) === i).join('\n');
// knoppen: wit "Probeer een paar vragen" + oranje "Probeer 7 dagen gratis" (Sander 15-12-2026); Typen houdt de eigen knoppen
const KNOPPEN = (p, onder) => p.knoppen
  ? p.knoppen(p, onder).replace(/class="knop oranje"/g, 'class="on-knop on-knop-actie vp-groot"').replace(/class="knop (?:rand|demo)"/g, 'class="on-knop on-knop-rand vp-groot"')
  : SITE.demo
  ? `<a class="on-knop on-knop-rand vp-groot" href="${SITE.demo}">Probeer een paar vragen</a><a class="on-knop on-knop-actie vp-groot" href="${B}account.html?aanmelden=1">Probeer 7 dagen gratis</a>`
  : `<a class="on-knop on-knop-actie vp-groot" href="../">Probeer de eerste les gratis</a><a class="on-knop on-knop-rand vp-groot" href="${B}account.html?aanmelden=1">Aanmelden</a>`;

function css() {
  return `main.zoek{--vak:${SITE.kleur};--a:#17213C;--g:#5B6478;--l:#E2E5EC;--bg:#F5F6F9;--n:#0C1D48}
main.zoek .in{max-width:900px;margin:0 auto;padding:0 20px}
main.zoek section{padding:38px 0 6px}main.zoek h2{font-size:clamp(24px,3.2vw,30px);line-height:1.2;margin:0 0 12px}main.zoek h3{font-size:19px;margin:0 0 6px}
main.zoek p{margin:0 0 14px}main.zoek ul,main.zoek ol{padding-left:22px;margin:0 0 14px}main.zoek li{margin:4px 0}
.kaarten{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin-top:8px}
.kaart{background:#fff;border:1px solid var(--l);border-radius:14px;padding:18px 20px}
main.zoek .grijs{background:var(--bg)}.grijs .kaart{border-color:#fff}
.voorbeeld{border-left:6px solid #F7C948}.voorbeeld .vraag{font-weight:700;margin:4px 0 8px}
.kaart .klein,main.zoek .klein{font-size:15px;color:var(--g)}
main.zoek details{background:#fff;border:1px solid var(--l);border-radius:12px;padding:12px 16px;margin:0 0 10px}
main.zoek details summary{cursor:pointer;font-weight:700;font-family:Montserrat,sans-serif}main.zoek details p{margin:10px 0 2px}
.voorbeeld details{border:0;padding:0;margin:6px 0 0;background:none}.voorbeeld summary{color:var(--vak)}
.zoek-knop{margin-top:16px}
.cta{background:var(--n);color:#fff;border-radius:18px;padding:28px;margin-top:10px}main.zoek .cta h2{color:#fff}main.zoek .cta p{color:#D5DCEE}
.cta .on-knop-rand{background:transparent;color:#fff;border-color:#C9D2EA}
.links{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;padding:0!important;list-style:none}
.links a{display:block;background:#fff;border:1px solid var(--l);border-radius:12px;padding:12px 16px;text-decoration:none;font-weight:700;color:var(--a)}.links a:hover{border-color:var(--vak)}
.links span{display:block;font-weight:400;font-size:14px;color:var(--g)}
.zoek-ook{margin-top:28px!important}
.kruimel{font-size:14px;color:#5B6478;margin:0 0 12px}.kruimel a{color:#B4570F}
main .filmblok{display:grid;grid-template-columns:1fr 270px;gap:28px;align-items:center}.filmblok video{width:100%;height:auto;border-radius:16px;background:#0C1D48;box-shadow:0 8px 24px rgba(12,29,72,.18)}
@media (max-width:700px){main .filmblok{grid-template-columns:1fr}.filmblok video{max-width:300px;margin:0 auto;display:block}}`;
}

function pagina(p) {
  const url = SITE.url + p.slug + '/';
  const titel = `${p.titel} · ${SITE.app}`;
  const demo = SITE.demo;
  const anderen = PAGINAS.filter(x => x.slug !== p.slug);
  const faq = p.vragen || [];
  const schema = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE.app, item: SITE.url },
      { '@type': 'ListItem', position: 2, name: p.kruimel, item: url }] },
    p.film ? { '@context': 'https://schema.org', '@type': 'VideoObject', name: p.film.kop, description: p.film.tekst.replace(/\*\*/g, ''), thumbnailUrl: new URL(p.film.poster, url).href, contentUrl: new URL(p.film.bron, url).href, uploadDate: SITE.datum, inLanguage: 'nl' } : null,
    p.cursus ? { '@context': 'https://schema.org', '@type': 'Course', name: SITE.app, description: p.omschrijving, inLanguage: 'nl', provider: { '@type': 'Organization', name: 'Op Niveau', url: 'https://op-niveau.nl/' } } : null,
    faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([v, a]) => ({ '@type': 'Question', name: v, acceptedAnswer: { '@type': 'Answer', text: a.replace(/\*\*/g, '') } })) } : null
  ].filter(Boolean);
  const blok = (s, i) => `<section${i % 2 ? ' class="grijs"' : ''}><div class="in">
<h2>${esc(s.kop)}</h2>
${(s.tekst || []).map(t => `<p>${opmaak(t)}</p>`).join('\n')}
${s.lijst ? `<ul>${s.lijst.map(l => `<li>${opmaak(l)}</li>`).join('')}</ul>` : ''}
${s.kaarten ? `<div class="kaarten">${s.kaarten.map(([k, t]) => `<div class="kaart"><h3>${esc(k)}</h3><p class="klein">${opmaak(t)}</p></div>`).join('')}</div>` : ''}
${s.na ? `<p>${opmaak(s.na)}</p>` : ''}
</div></section>`;
  const voorbeelden = p.voorbeelden ? `<section class="grijs"><div class="in">
<h2>${esc(p.voorbeelden.kop || 'Zo ziet een opgave eruit')}</h2>
${p.voorbeelden.tekst ? `<p>${opmaak(p.voorbeelden.tekst)}</p>` : ''}
<div class="kaarten">${p.voorbeelden.lijst.map(([niveau, vraag, antwoord]) => `<div class="kaart voorbeeld"><span class="klein">${esc(niveau)}</span><p class="vraag">${opmaak(vraag)}</p><details><summary>${esc(p.voorbeelden.knop || 'Bekijk het antwoord')}</summary><p>${opmaak(antwoord)}</p></details></div>`).join('')}</div>
${demo ? `<p class="zoek-knop"><a class="on-knop on-knop-rand" href="${demo}">Probeer meteen een paar vragen</a></p>` : ''}
</div></section>` : '';
  // filmpje (staand) bovenaan, met poster; laadt pas als je op afspelen drukt
  const film = p.film ? `<section><div class="in filmblok"><div><h2>${esc(p.film.kop)}</h2><p>${opmaak(p.film.tekst)}</p></div>
<video controls playsinline preload="none" poster="${p.film.poster}" width="270" height="480"><source src="${p.film.bron}" type="video/mp4">Uw browser kan dit filmpje niet afspelen.</video>
</div></section>` : '';
  const html = `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(p.omschrijving)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Op Niveau">
<meta property="og:locale" content="nl_NL">
<meta property="og:title" content="${esc(p.titel)}">
<meta property="og:description" content="${esc(p.omschrijving)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.ogAfbeelding}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0C1D48">
<link rel="icon" href="../huisstijl/logo/icoon.svg" type="image/svg+xml">
${schema.map(ld).join('\n')}
${STIJL}
<style>
${css()}
</style></head>
${BODY}
${KOP}
<section class="licht-held" aria-label="Inleiding">
  <div class="held held-toestel">
    <div>
    <p class="kruimel"><a href="../uitleg/">Zo werkt ${esc(SITE.kort)}</a> › ${esc(p.kruimel)}</p>
    <div class="on-label geel">${esc(p.eyebrow)}</div>
    <h1>${esc(p.kop)}</h1>
    <p class="held-sub">${opmaak(p.intro)}</p>
    <div class="vp-knoppen">${KNOPPEN(p)}</div>
    </div>
    <div class="vp-toestellen" aria-hidden="true">
      <div class="vp-ipad"><img src="../uitleg/held-tablet.jpg" alt="" width="900" height="600"></div>
      <div class="vp-tel"><img src="../uitleg/held-telefoon.jpg" alt="" width="585" height="1170"></div>
    </div>
  </div>
  <div class="vp-golf"></div>
</section>
<main class="zoek">
${film}
${p.blokken.slice(0, p.voorbeeldNa ?? 1).map(blok).join('\n')}
${voorbeelden}
${p.blokken.slice(p.voorbeeldNa ?? 1).map((s, i) => blok(s, i + (p.voorbeeldNa ?? 1) + 1)).join('\n')}
<section><div class="in">
<h2>${esc(p.helptKop || SITE.helptKop)}</h2>
<div class="kaarten">${(p.helpt || SITE.helpt).map(([k, t]) => `<div class="kaart"><h3>${esc(k)}</h3><p class="klein">${opmaak(t)}</p></div>`).join('')}</div>
</div></section>
${faq.length ? `<section class="grijs"><div class="in">
<h2>Veelgestelde vragen</h2>
${faq.map(([v, a]) => `<details><summary>${esc(v)}</summary><p>${opmaak(a)}</p></details>`).join('\n')}
</div></section>` : ''}
<section><div class="in">
<div class="cta"><h2>${esc(p.ctaKop || SITE.ctaKop)}</h2><p>${opmaak(p.ctaTekst || SITE.ctaTekst)}</p><div class="vp-knoppen">${KNOPPEN(p, true)}</div></div>
</div></section>
<section><div class="in">
<h2>Meer oefenen met ${esc(SITE.kort.toLowerCase())}</h2>
<ul class="links">${anderen.map(x => `<li><a href="../${x.slug}/">${esc(x.kruimel)}<span>${esc(x.kort)}</span></a></li>`).join('')}<li><a href="../uitleg/">Zo werkt ${esc(SITE.kort)}<span>Alles over ${esc(SITE.app)}</span></a></li></ul>
<h2 class="zoek-ook">Ook Op Niveau</h2>
<ul class="links">${VAKKEN.filter(v => v[0] !== SITE.vak).map(([, n, u]) => `<li><a href="${u}">Zo werkt ${esc(n)}</a></li>`).join('')}<li><a href="${B}">Alle vakken op op-niveau.nl</a></li></ul>
</div></section>
</main>
${VOET}
${SCRIPTS}
</body></html>
`;
  mkdirSync(join(ROOT, p.slug), { recursive: true });
  writeFileSync(join(ROOT, p.slug, 'index.html'), html);
}

PAGINAS.forEach(pagina);

// sitemap.xml: de zoekpagina's erbij zetten (of bijwerken), de rest laten staan
const sm = join(ROOT, 'sitemap.xml');
if (existsSync(sm)) {
  let x = readFileSync(sm, 'utf8');
  const vandaag = SITE.datum;
  for (const p of PAGINAS) {
    const loc = `${SITE.url}${p.slug}/`;
    const regel = `  <url><loc>${loc}</loc><lastmod>${vandaag}</lastmod><priority>0.8</priority></url>`;
    const re = new RegExp(`^.*<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>.*$`, 'm');
    x = re.test(x) ? x.replace(re, regel) : x.replace('</urlset>', regel + '\n</urlset>');
  }
  writeFileSync(sm, x);
}
console.log(`${PAGINAS.length} zoekpagina's gebouwd voor ${SITE.app}`);

// uitlegpagina: blok "Onderwerpen" met links naar alle zoekpagina's, vlak boven de knoppen onderaan (Sander 15-12-2026)
{
  const f = join(ROOT, 'uitleg', 'index.html');
  let u = readFileSync(f, 'utf8');
  const blok = `<!-- onderwerpen: gemaakt door tools/zoekpaginas/bouw.mjs -->
  <h2 id="onderwerpen">Onderwerpen</h2>
  <p>Meer weten over één onderwerp? Hier leest u wat uw kind leert, met tips voor thuis en voorbeelden van opgaven.</p>
  <ul class="onderwerpen">${PAGINAS.map(x => `<li><a href="../${x.slug}/">${esc(x.kruimel)}<span>${esc(x.kort)}</span></a></li>`).join('')}</ul>
  <!-- /onderwerpen -->`;
  const re = /<!-- onderwerpen:[\s\S]*?<!-- \/onderwerpen -->/;
  if (re.test(u)) u = u.replace(re, blok);
  else {
    const i = u.lastIndexOf('<div class="knoppen vp-knoppen">');
    if (i < 0) throw new Error('uitleg/index.html: knoppen onderaan niet gevonden');
    u = u.slice(0, i) + blok + '\n\n  ' + u.slice(i);
  }
  writeFileSync(f, u);
  const cf = join(ROOT, 'uitleg', 'site.css');
  const c = readFileSync(cf, 'utf8');
  if (!c.includes('ul.onderwerpen{')) writeFileSync(cf, c + `
/* Onderwerpen op de uitlegpagina (links naar de zoekpagina's) */
.verhaal ul.onderwerpen,ul.onderwerpen{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;padding:0;margin:0 0 1.6rem;list-style:none}
ul.onderwerpen li{margin:0;padding:0}ul.onderwerpen li::before{content:none}
.verhaal ul.onderwerpen a,ul.onderwerpen a{display:block;background:#fff;border:1px solid #E2E5EC;border-radius:12px;padding:12px 16px;text-decoration:none;font-weight:700;color:#17213C}
ul.onderwerpen a:hover{border-color:#F0892B}
ul.onderwerpen span{display:block;font-weight:400;font-size:14px;color:#5B6478}
`);
}
