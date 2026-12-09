// Rooktest van de ouderwebsite: alle pagina's laden zonder fouten en zonder overtredingen van de Content-Security-Policy.
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0;
const browser = await chromium.launch();
for (const p of ['index.html', 'prijzen.html', 'account.html', 'beheer.html', 'school.html', 'privacy.html', 'voorwaarden.html', 'contact.html']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const meld = [];
  // de echte config.js wijst naar Supabase; deze rooktest bekijkt de site zonder instellingen (geen netwerk naar buiten)
  await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.OPNIVEAU={supabaseUrl:'',supabaseAnonKey:'',apps:{}};" }));
  page.on('pageerror', e => meld.push(e.message));
  page.on('console', m => { if (m.type() === 'error') meld.push(m.text()); });
  // een filmpje laadt de browser in stukjes en breekt het eerste verzoek bewust af; dat is geen fout
  page.on('requestfailed', r => { if (!(/\.mp4$/.test(r.url()) && /ABORTED/.test(r.failure().errorText))) meld.push('laden mislukt: ' + r.url()); });
  await page.goto('http://127.0.0.1:8766/' + p, { waitUntil: 'networkidle' });
  const breed = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (breed) meld.push('horizontaal scrollen op telefoonbreedte');
  if (p === 'index.html') {
    if (!(await page.isVisible('video source[src^="media/uitleg"]').catch(() => false)) && !(await page.$('video source[src^="media/uitleg"]'))) meld.push('filmpje ontbreekt');
    if (/€\s?\d/.test(await page.textContent('main'))) meld.push('op de voorpagina horen geen prijzen');
    for (const a of ['prijzen.html', 'account.html', 'account.html?aanmelden=1']) if (!(await page.$(`header nav a[href="${a}"]`))) meld.push('kop mist link naar ' + a);
    const kapot = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).length);
    if (kapot) { await page.evaluate(() => [...document.images].forEach(i => i.loading = 'eager')); await page.waitForTimeout(500); }
    if (await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth).length)) meld.push('afbeelding laadt niet');
  }
  if (['privacy.html', 'voorwaarden.html', 'contact.html'].includes(p)) {
    const tekst = await page.textContent('main');
    if (/\[[^\]]*\]|concept|jurist/i.test(tekst)) meld.push('nog een invulplek of concepttekst op de pagina');
    if (!tekst.includes('info@op-niveau.nl')) meld.push('contactadres ontbreekt');
  }
  if (!(await page.$('footer a[href="contact.html"]')) && !['beheer.html', 'school.html'].includes(p)) meld.push('voettekst mist link naar contact');
  if (p === 'prijzen.html') {
    const tekst = (await page.textContent('main')).replace(/\s+/g, ' ');
    for (const t of ['€3,95 per maand', '€29 per jaar', '€7,95 per maand', '€49 per jaar', 'Compleet', 'één vak', '20% korting', '30% korting', '40% korting', '7 dagen gratis', 'niet terugbetaald', 'bedenktijd'])
      if (!tekst.includes(t)) meld.push('prijzentabel mist: ' + t);
    // de tabel moet gelijk zijn aan de tarieven die de site en de server gebruiken
    const tarief = (() => { try { const vm = createRequire(import.meta.url)('node:vm'), fs = createRequire(import.meta.url)('node:fs'); const c = {}; vm.runInNewContext(fs.readFileSync(new URL('../site/js/tarieven.js', import.meta.url), 'utf8') + ';this.p=TARIEVEN.pakketten', c); return c; } catch (e) { return null; } })();
    if (!tarief) meld.push('tarieven.js niet te lezen');
    else for (const [id, pr] of Object.entries(tarief.p).filter(([id]) => ['compleet', 'rekenen', 'taal', 'topo', 'engels', 'lezen'].includes(id))) for (const plan of ['maand', 'jaar'].filter(x => pr[x])) {
      const bedrag = '€' + parseFloat(pr[plan]).toFixed(2).replace('.', ',').replace(/,00$/, '');
      const cel = await page.textContent(`a[href="account.html?aanmelden=1&pakket=${id}&plan=${plan}"]`).catch(() => '');
      if (!cel.includes(bedrag)) meld.push(`prijs ${id} ${plan} hoort ${bedrag} te zijn, tabel zegt ${cel}`);
    }
    if (!(await page.$('#aanmelden[href="account.html?aanmelden=1"]'))) meld.push('knop Aanmelden ontbreekt');
  }
  if (p === 'account.html' && !(await page.isVisible('#nietLive'))) meld.push('zonder instellingen hoort "Binnenkort beschikbaar" te staan');
  console.log((meld.length ? '✗ ' : '✓ ') + p + (meld.length ? ': ' + meld.join(' | ') : ''));
  fouten += meld.length; await page.close();
}
await browser.close();
process.exit(fouten ? 1 : 0);
