// Geeft de niveaubestanden in laadvolgorde (src/niveaus/volgorde.json), net als build.py.
// Gebruik: const niveauBestanden=require('./niveaubestanden.js'); niveauBestanden() → ['n0.js', ...]
const fs=require('fs'),path=require('path');
module.exports=function(){ return JSON.parse(fs.readFileSync(path.join(__dirname,'..','src','niveaus','volgorde.json'),'utf8')).bestanden };
