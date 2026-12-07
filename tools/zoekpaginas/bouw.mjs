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
  ['rekenen', 'Rekenen op Niveau', 'https://rekenenopniveau.nl/'],
  ['taal', 'Taal op Niveau', 'https://taal-op-niveau.nl/'],
  ['topo', 'Topo op Niveau', 'https://topoopniveau.nl/'],
  ['typen', 'Typen op Niveau', 'https://typenopniveau.nl/']
];

function css() {
  return `@font-face{font-family:'Montserrat';font-weight:600 800;font-display:swap;src:url(../huisstijl/fonts/montserrat-latin.woff2) format('woff2')}@font-face{font-family:'Lexend';font-weight:300 700;font-display:swap;src:url(../huisstijl/fonts/lexend-latin.woff2) format('woff2')}
:root{--vak:${SITE.kleur};--vakl:${SITE.licht};--a:#17213C;--g:#5B6478;--l:#E2E5EC;--bg:#F5F6F9;--n:#0C1D48}
*{box-sizing:border-box}body{margin:0;font:17px/1.65 Lexend,system-ui,sans-serif;color:var(--a);background:#fff}
a{color:var(--vak)}.in{max-width:900px;margin:0 auto;padding:0 20px}.breed{max-width:1120px}
h1,h2,h3,.knop,.eyebrow{font-family:Montserrat,system-ui,sans-serif}
header{background:linear-gradient(120deg,#0C1D48,#16307A)}header .in{display:flex;align-items:center;gap:12px;min-height:72px;flex-wrap:wrap}
header .logo img{height:40px;width:auto;display:block}header nav{margin-left:auto;display:flex;gap:18px;font-weight:700;font-size:15px;flex-wrap:wrap}
header nav a{color:#DCE3F5;text-decoration:none;font-family:Montserrat,sans-serif}header nav a:hover{color:#fff}
.held{position:relative;overflow:hidden;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(120deg,#0C1D48,#16307A);background-size:44px 44px,44px 44px,auto;color:#fff;padding:34px 0 56px}
.held::after{content:'';position:absolute;right:-20px;bottom:-30px;width:min(38%,420px);height:210px;background:url(../huisstijl/logo/golfpijl.svg) right bottom/contain no-repeat;opacity:.9}.held .in{position:relative;z-index:1}
.kruimel{font-size:14px;color:#AEB8D6;margin:0 0 18px}.kruimel a{color:#DCE3F5}
.eyebrow{display:block;font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:13px;color:var(--vakl)}
h1{font-size:clamp(30px,4.6vw,46px);line-height:1.1;margin:10px 0 16px;letter-spacing:-.01em}
.held p{font-size:19px;color:#D5DCEE;margin:0;max-width:700px}
.knoppen{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.knop{display:inline-block;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:12px;border:2px solid transparent;font-size:16px;line-height:1.3}
.knop.oranje{background:#F28C28;color:#1B1206}.knop.demo{background:#22B8A7;color:#0C1D48}.knop.rand{border-color:#C9D2EA;color:#fff}
.knop:hover{filter:brightness(1.06)}.knop:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #F7C948;outline-offset:2px}
main section{padding:38px 0 6px}h2{font-size:clamp(24px,3.2vw,30px);line-height:1.2;margin:0 0 12px}h3{font-size:19px;margin:0 0 6px}
main p{margin:0 0 14px}main ul,main ol{padding-left:22px;margin:0 0 14px}main li{margin:4px 0}
.kaarten{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin-top:8px}
.kaart{background:#fff;border:1px solid var(--l);border-radius:14px;padding:18px 20px}
.grijs{background:var(--bg)}.grijs .kaart{border-color:#fff}
.voorbeeld{border-left:6px solid var(--vakl)}.voorbeeld .vraag{font-weight:700;margin:4px 0 8px}
.kaart .klein,.klein{font-size:15px;color:var(--g)}
details{background:#fff;border:1px solid var(--l);border-radius:12px;padding:12px 16px;margin:0 0 10px}
details summary{cursor:pointer;font-weight:700;font-family:Montserrat,sans-serif}details p{margin:10px 0 2px}
.voorbeeld details{border:0;padding:0;margin:6px 0 0;background:none}.voorbeeld summary{color:var(--vak)}
.cta{background:var(--n);color:#fff;border-radius:18px;padding:28px;margin-top:10px}.cta h2{color:#fff}.cta p{color:#D5DCEE}.cta .knoppen{margin-top:14px}
.links{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;padding:0;list-style:none}
.links a{display:block;background:#fff;border:1px solid var(--l);border-radius:12px;padding:12px 16px;text-decoration:none;font-weight:700;color:var(--a)}.links a:hover{border-color:var(--vak)}
.links span{display:block;font-weight:400;font-size:14px;color:var(--g)}
footer{margin-top:56px;background:var(--n);color:#AEB8D6;font-size:14px;padding:0 0 26px}footer::before{content:'';display:block;height:14px;background:url(../huisstijl/logo/draad.svg) center/100% 100% no-repeat;margin-bottom:22px}
footer .in{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center}footer a{color:#DCE3F5}footer b{color:#fff}
@media (max-width:700px){header nav{display:none}.held{padding:26px 0 44px}.held p{font-size:17px}.knop{width:100%;text-align:center}}
@media print{header nav,.knoppen,footer::before{display:none}}`;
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
${demo ? `<p style="margin-top:16px"><a class="knop demo" href="${demo}">Probeer meteen een paar vragen</a></p>` : ''}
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
<style>
${css()}
</style></head>
<body>
<header><div class="in breed"><a class="logo" href="../"><img src="../huisstijl/logo/${SITE.woordmerk}" alt="${esc(SITE.app)}" width="230" height="56"></a>
<nav aria-label="Hoofdmenu"><a href="../">${esc(SITE.kort)}</a>${demo ? `<a href="${demo}">Probeer gratis</a>` : ''}<a href="${B}">Alle vakken</a><a href="${B}account.html">Inloggen</a></nav></div></header>
<div class="held"><div class="in">
<p class="kruimel"><a href="../">${esc(SITE.app)}</a> › ${esc(p.kruimel)}</p>
<span class="eyebrow">${esc(p.eyebrow)}</span>
<h1>${esc(p.kop)}</h1>
<p>${opmaak(p.intro)}</p>
<div class="knoppen">${SITE.knoppen(p)}</div>
</div></div>
<main>
${p.blokken.slice(0, p.voorbeeldNa ?? 1).map(blok).join('\n')}
${voorbeelden}
${p.blokken.slice(p.voorbeeldNa ?? 1).map((s, i) => blok(s, i + (p.voorbeeldNa ?? 1) + 1)).join('\n')}
<section><div class="in">
<h2>${esc(SITE.helptKop)}</h2>
<div class="kaarten">${SITE.helpt.map(([k, t]) => `<div class="kaart"><h3>${esc(k)}</h3><p class="klein">${opmaak(t)}</p></div>`).join('')}</div>
</div></section>
${faq.length ? `<section class="grijs"><div class="in">
<h2>Veelgestelde vragen</h2>
${faq.map(([v, a]) => `<details><summary>${esc(v)}</summary><p>${opmaak(a)}</p></details>`).join('\n')}
</div></section>` : ''}
<section><div class="in">
<div class="cta"><h2>${esc(SITE.ctaKop)}</h2><p>${opmaak(SITE.ctaTekst)}</p><div class="knoppen">${SITE.knoppen(p, true)}</div></div>
</div></section>
<section><div class="in">
<h2>Meer oefenen met ${esc(SITE.kort.toLowerCase())}</h2>
<ul class="links">${anderen.map(x => `<li><a href="../${x.slug}/">${esc(x.kruimel)}<span>${esc(x.kort)}</span></a></li>`).join('')}<li><a href="../">${esc(SITE.app)}<span>Alles over de app</span></a></li></ul>
<h2 style="margin-top:28px">Ook Op Niveau</h2>
<ul class="links">${VAKKEN.filter(v => v[0] !== SITE.vak).map(([, n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}<li><a href="${B}">Alle vakken op op-niveau.nl</a></li></ul>
</div></section>
</main>
<footer><div class="in breed"><b>© 2026 Op Niveau</b><a href="${B}over.html">Over Op Niveau</a><a href="${B}scholen.html">Voor scholen</a><a href="${B}contact.html">Contact</a><a href="${B}privacy.html">Privacy</a><a href="${B}voorwaarden.html">Voorwaarden</a></div></footer>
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
