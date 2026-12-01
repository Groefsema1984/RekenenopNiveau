// Rooktest van de ouderwebsite: alle pagina's laden zonder fouten en zonder overtredingen van de Content-Security-Policy.
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0;
const browser = await chromium.launch();
for (const p of ['index.html', 'prijzen.html', 'account.html', 'beheer.html', 'privacy.html', 'voorwaarden.html', 'contact.html']) {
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
    if (!(await page.isVisible('video source[src="media/uitleg.mp4"]').catch(() => false)) && !(await page.$('video source[src="media/uitleg.mp4"]'))) meld.push('filmpje ontbreekt');
    if (/€\s?\d/.test(await page.textContent('main'))) meld.push('op de voorpagina horen geen prijzen');
    for (const a of ['prijzen.html', 'account.html', 'account.html?aanmelden=1']) if (!(await page.$(`header nav a[href="${a}"]`))) meld.push('kop mist link naar ' + a);
    const kapot = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).length);
    if (kapot) { await page.evaluate(() => [...document.images].forEach(i => i.loading = 'eager')); await page.waitForTimeout(500); }
    if (await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth).length)) meld.push('afbeelding laadt niet');
  }
  if (['privacy.html', 'voorwaarden.html', 'contact.html'].includes(p)) {
    const tekst = await page.textContent('main');
    if (/\[[^\]]*\]|concept|jurist/i.test(tekst)) meld.push('nog een invulplek of concepttekst op de pagina');
    if (!tekst.includes('info@taalenrekenenopniveau.nl')) meld.push('contactadres ontbreekt');
  }
  if (!(await page.$('footer a[href="contact.html"]')) && p !== 'beheer.html') meld.push('voettekst mist link naar contact');
  if (p === 'prijzen.html') {
    const t = async () => (await page.textContent('#totaal')).replace(/\s+/g, ' ').trim();
    if (await t() !== '€4 per maand') meld.push('standaard Rekenen + Taal per maand €4, kreeg ' + await t());
    await page.click('label:has(input[name=n][value="2"])'); if (await t() !== '€6,40 per maand') meld.push('2 kinderen combi: €6,40, kreeg ' + await t());
    await page.click('label:has(input[value=jaar])'); await page.click('label:has(input[name=n][value="4"])');
    if (await t() !== '€87,50 per jaar') meld.push('4 kinderen combi per jaar: €87,50, kreeg ' + await t());
    await page.click('label:has(input[value=rekenen])'); await page.click('label:has(input[name=n][value="1"])');
    if (await t() !== '€20 per jaar') meld.push('Rekenen per jaar: €20, kreeg ' + await t());
    if (await page.getAttribute('#aanmelden', 'href') !== 'account.html?aanmelden=1&pakket=rekenen&plan=jaar') meld.push('aanmeldknop geeft keuze niet mee');
    if (!(await page.textContent('main')).includes('niet terugbetaald')) meld.push('jaar: geen terugbetaling moet erbij staan');
  }
  if (p === 'account.html' && !(await page.isVisible('#nietLive'))) meld.push('zonder instellingen hoort "Binnenkort beschikbaar" te staan');
  console.log((meld.length ? '✗ ' : '✓ ') + p + (meld.length ? ': ' + meld.join(' | ') : ''));
  fouten += meld.length; await page.close();
}
await browser.close();
process.exit(fouten ? 1 : 0);
