// Opname uitlegfilm: node films/opname.js <film-id> [uitmap]
// Neemt films/site/film.html op met Playwright (1280x720) en zet de stem Aoede eronder (films/stem/<sha1>.mp3).
// Zonder mp3 wordt de duur van een zin geschat en blijft de film stil (alleen ondertitels).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { execFileSync } = require('child_process'); const crypto = require('crypto');
const FILMS = require('./films.js');
const id = process.argv[2], uit = process.argv[3] || '/tmp/films-uit';
const F = FILMS.find(f => f.id === id); if (!F) { console.log('onbekende film', id); process.exit(1); }
fs.mkdirSync(uit, { recursive: true });
const mp3 = t => path.join(__dirname, 'stem', crypto.createHash('sha1').update(t).digest('hex').slice(0, 16) + '.mp3');
const sl = s => (s.en ? 'en:' : '') + s.zeg;   // Engelse zinnen krijgen de Engelse stem (sleutel met en:)
const duur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const tijden = F.stappen.map(s => fs.existsSync(mp3(sl(s))) ? duur(mp3(sl(s))) : 0);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: uit + '/ruw', size: { width: 1280, height: 720 } } });
  const p = await c.newPage(); const T0 = Date.now();
  p.on('pageerror', e => console.log('FOUT', e.message));
  await p.goto('file://' + path.join(__dirname, 'site/film.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  const start = (Date.now() - T0) / 1000;
  const log = await p.evaluate(([f, t]) => START(f, t), [id, tijden]);
  const eind = (Date.now() - T0) / 1000;
  const v = p.video(); await c.close(); const ruw = await v.path(); await b.close();
  // geluid: elke zin op zijn eigen moment
  const zinnen = F.stappen.map((s, i) => ({ f: mp3(sl(s)), t: log[i].t + 0.25 })).filter(z => fs.existsSync(z.f));
  const args = ['-y', '-loglevel', 'error', '-ss', String(start), '-t', String(eind - start), '-i', ruw];
  zinnen.forEach(z => args.push('-i', z.f));
  if (zinnen.length) {
    const fl = zinnen.map((z, i) => `[${i + 1}:a]adelay=${Math.round(z.t * 1000)}|${Math.round(z.t * 1000)}[a${i}]`).join(';') + ';' + zinnen.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${zinnen.length}:normalize=0[a]`;
    args.push('-filter_complex', fl, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k');
  }
  args.push('-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', path.join(uit, id + '.mp4'));
  execFileSync('ffmpeg', args);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '4', '-i', path.join(uit, id + '.mp4'), '-frames:v', '1', path.join(uit, id + '-poster.jpg')]);
  // ondertitels als los bestand (WebVTT), zodat ze aan en uit kunnen
  const tc = x => { const ms = Math.max(0, Math.round(x * 1000)); const h = n => String(n).padStart(2, '0');
    return `${h(Math.floor(ms / 3600000))}:${h(Math.floor(ms / 60000) % 60)}:${h(Math.floor(ms / 1000) % 60)}.${String(ms % 1000).padStart(3, '0')}`; };
  let vtt = 'WEBVTT\n\n';
  F.stappen.forEach((s, i) => { if (i === 0) return; const a = log[i].t + 0.2, b = i + 1 < log.length ? log[i + 1].t : eind - start;
    vtt += `${i}\n${tc(a)} --> ${tc(b)}\n${s.zeg}\n\n`; });
  fs.writeFileSync(path.join(uit, id + '.vtt'), vtt);
  fs.rmSync(ruw);
  console.log(id, (eind - start).toFixed(1) + 's', zinnen.length + '/' + F.stappen.length + ' zinnen met stem');
})();
