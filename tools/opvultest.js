// Test: de eigen uitleg bij een opvul-keuze past bij hoe ver het getal van het antwoord ligt (kwaliteitscontrole 1-1, keuring 16).
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=fs.readFileSync(path.join(__dirname,'..','src','vraag.js'),'utf8');
const m=src.match(/function opvulUitleg\([\s\S]*?\n}\n/); if(!m){ console.error('✗ opvulUitleg niet gevonden'); process.exit(1) }
const ctx={}; vm.createContext(ctx); vm.runInContext('const rondaf=(x,d=2)=>Math.round(x*10**d)/10**d;'+m[0]+';globalThis.f=opvulUitleg;',ctx); const f=ctx.f;
const T=[
  // [fout, goed, niveau, stap, tellen, moet bevatten, mag niet bevatten]
  [2,12,1,1,true,'klopt niet','Bijna'],            // G01.tellen: ver weg
  [8,18,1,1,false,'klopt niet','Bijna'],           // G01.plusmin
  [1,4,2,1,false,'klopt niet','Bijna'],            // M01.geld € 1 bij € 4
  [11,12,1,1,true,'Bijna. Tel','Kijk'],            // dichtbij, tellen
  [13,12,1,1,false,'Bijna. Kijk','Tel'],           // dichtbij, geen tellen (M02.meten)
  [120,12,2,1,true,'10 keer te veel','Bijna'],     // 10 keer eerst, ook jong
  [24,12,3,1,false,'twee keer te veel','Bijna'],
  [1,4,5,1,false,'klopt niet','dicht bij'],        // G1.breukvan
  [-1,-4,6,1,false,'klopt niet','dicht bij'],      // M3.temperatuur
  [0.25,2.49,6,0.1,false,'10 keer te klein','dicht bij'],
  [0.42,4.2,10,0.1,false,'10 keer te klein','dicht bij'],
  [4.3,4.2,10,0.1,false,'dicht bij','klopt niet'],
  [46,45,7,1,false,'dicht bij','klopt niet'],
  [60,45,7,1,false,'klopt niet','dicht bij'],
  [22.5,45,7,1,false,'helft','dicht bij'],
  [0.03,0.25,8,0.01,false,'10 keer te klein','dicht bij',2],   // M08.dikte: 0,025 afgerond
  [0.01,0.09,8,0.01,false,'10 keer te klein','dicht bij',2],
  [0.11,1.11,12,0.1,false,'10 keer te klein','dicht bij',2],   // B12.gemverandering
  [0.5,1.5,8,0.1,false,'klopt niet','dicht bij'],             // V05.schaal
  [2.7,1.7,6,0.1,false,'klopt niet','dicht bij'],             // G06.midden
  [2,3,9,1,false,'dicht bij','klopt niet']                    // 3,0% en 2,0%: één stap ernaast
];
let fout=0; for(const [x,a,niv,stap,tel,moet,niet,dec] of T){ const u=f(x,a,niv,stap,tel,dec??2); if(!u.includes(moet)||u.includes(niet)){ fout++; console.log(`✗ fout ${x} bij goed ${a} (niveau ${niv}): "${u}"`) } }
console.log(`opvultest: ${T.length} gevallen, ${fout} fout`); process.exit(fout?1:0);
