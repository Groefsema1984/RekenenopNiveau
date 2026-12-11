// Kijkmap voor Sander: zet alle opgenomen uitlegfilmpjes per vak in één map en maakt een overzichtspagina.
// Gebruik: node films/overzicht.js [opnamemap] [doelmap]   (standaard /tmp/films-uit -> /home/user/filmkijker)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const FILMS = require('./films.js');
const bron = process.argv[2] || '/tmp/films-uit', doel = process.argv[3] || '/home/user/filmkijker';
const KIJKMAP = '/mnt/project-files/filmpjes/Uitlegfilmpjes';
const VAK = { rekenen: 'Rekenen', taal: 'Taal', lezen: 'Begrijpend Lezen', nt: 'Natuur en Techniek', geschiedenis: 'Geschiedenis', burgerschap: 'Burgerschap', engels: 'Engels', verkeer: 'Verkeer', topo: 'Topo', typen: 'Typen' };
const mp3 = s => path.join(__dirname, 'stem', crypto.createHash('sha1').update((s.en ? 'en:' : '') + s.zeg).digest('hex').slice(0, 16) + '.mp3');
const lijst = [];
for (const f of FILMS) {
  const vak = f.vak || 'rekenen', mist = f.stappen.filter(s => !s.stil && !fs.existsSync(mp3(s))).length;
  const mp4 = path.join(bron, f.id + '.mp4'); const er = fs.existsSync(mp4);
  const klaar = er && mist === 0 && fs.statSync(mp4).mtimeMs >= Math.max(...f.stappen.filter(s => fs.existsSync(mp3(s))).map(s => fs.statSync(mp3(s)).mtimeMs), 0) - 1;
  if (klaar) { const m = path.join(doel, vak); fs.mkdirSync(m, { recursive: true });
    for (const x of ['.mp4', '.vtt', '-poster.jpg']) fs.copyFileSync(path.join(bron, f.id + x), path.join(m, f.id + x));
    // ook in de gedeelde kijkmap van Sander (alleen de mp4, map per vak)
    const km = path.join(KIJKMAP, VAK[vak] || vak); if (fs.existsSync(path.dirname(km))) { fs.mkdirSync(km, { recursive: true }); fs.copyFileSync(mp4, path.join(km, f.id + '.mp4')); } }
  lijst.push({ id: f.id, vak, groep: f.groep, titel: f.titel, klaar, mist });
}
fs.writeFileSync(path.join(doel, 'films.json'), '[\n' + lijst.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
const n = lijst.filter(x => x.klaar).length; console.log(n, 'klaar van', lijst.length);
