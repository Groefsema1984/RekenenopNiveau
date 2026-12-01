// Rooktest van de ouderwebsite: alle pagina's laden zonder fouten en zonder overtredingen van de Content-Security-Policy.
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0;
const browser = await chromium.launch();
for (const p of ['index.html', 'account.html', 'beheer.html', 'privacy.html', 'voorwaarden.html']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  const meld = [];
  // de echte config.js wijst naar Supabase; deze rooktest bekijkt de site zonder instellingen (geen netwerk naar buiten)
  await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.OPNIVEAU={supabaseUrl:'',supabaseAnonKey:'',apps:{}};" }));
  page.on('pageerror', e => meld.push(e.message));
  page.on('console', m => { if (m.type() === 'error') meld.push(m.text()); });
  page.on('requestfailed', r => meld.push('laden mislukt: ' + r.url()));
  await page.goto('http://127.0.0.1:8766/' + p, { waitUntil: 'networkidle' });
  const breed = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (breed) meld.push('horizontaal scrollen op telefoonbreedte');
  if (p === 'account.html' && !(await page.isVisible('#nietLive'))) meld.push('zonder instellingen hoort "Binnenkort beschikbaar" te staan');
  console.log((meld.length ? '✗ ' : '✓ ') + p + (meld.length ? ': ' + meld.join(' | ') : ''));
  fouten += meld.length; await page.close();
}
await browser.close();
process.exit(fouten ? 1 : 0);
