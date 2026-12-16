// Maakt kerndoelen/koppeling.json: per leerdoel de kerndoelen rekenen-wiskunde (Besluit vernieuwde kerndoelen, Stb. 2026, 198; codes gelijk aan de conceptkerndoelen 2025)
// en het referentieniveau. Start eerst een webserver in de repo (python3 -m http.server 8765), draai dan: node tools/kerndoelen.js
// Niveau 1-6 = basisschool (po), 7-8 = onderbouw vo, 9-12 = bovenbouw (daar gelden examenprogramma's, geen kerndoelen).
const fs=require('fs');const {chromium}=require('playwright');
const KD={
 'PO-10A':'Gehele en decimale getallen: rekenen, ordenen, getalrelaties en rekenvormen',
 'PO-10B':'Breuken als getal, verhouding en deling, met decimalen en procenten',
 'PO-10C':'Verhoudingen, procenten, schaal en samengestelde grootheden',
 'PO-11A':'Meten en rekenen met grootheden en eenheden, omtrek, oppervlakte en inhoud',
 'PO-12A':'Data in tabellen, gemiddelden en grafieken interpreteren en weergeven',
 'PO-13A':'Patronen en verbanden herkennen, beschrijven en voortzetten',
 'PO-14A':'Meetkundige figuren, plaatsbepaling, plattegronden, draaien en spiegelen',
 'VO-10A':'Redeneren en rekenen met getallen en grootheden, ook machten en eenheden',
 'VO-10B':'Vergelijkingen opstellen en oplossen',
 'VO-11A':'Data interpreteren en analyseren: gemiddelde, modus, mediaan, spreiding',
 'VO-12A':'Patronen en verbanden: formules, functies en standaardverbanden',
 'VO-13A':'Redeneren over twee- en driedimensionale figuren, transformaties en hoeken'};
const PO={getalbegrip:['10A'],bewerkingen:['10A'],komma:['10A'],negatief:['10A'],breuken:['10B'],vtabel:['10C'],procent:['10C'],schaal:['10C'],pverandering:['10C'],groei:['10C','13A'],
 eenheden:['11A'],tijd:['11A'],oppervlak:['11A'],inhoud:['11A'],meetkunde:['14A'],tabellen:['12A'],grafieken:['12A'],statistiek:['12A'],formules:['13A']};
const VO={getalbegrip:['10A'],bewerkingen:['10A'],komma:['10A'],negatief:['10A'],breuken:['10A'],vtabel:['10A'],procent:['10A'],schaal:['10A'],pverandering:['10A'],groei:['12A'],
 eenheden:['10A'],tijd:['10A'],oppervlak:['10A','13A'],inhoud:['10A','13A'],meetkunde:['13A'],tabellen:['11A'],grafieken:['11A','12A'],statistiek:['11A'],formules:['12A','10B']};
const REF={1:'op weg naar 1F',2:'op weg naar 1F',3:'op weg naar 1F',4:'op weg naar 1F',5:'1F',6:'1S',7:'2F',8:'2F',9:'3F',10:'3F',11:'3F',12:'3F'};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(1500);
 const lds=await p.evaluate(()=>LDS.map(l=>({id:l.id,sub:l.sub,niv:l.niv,oefen:!!l.oefen})));await b.close();
 const out={versie:'2026',vak:'rekenen-wiskunde',bron:'Besluit vernieuwde kerndoelen Nederlands en rekenen-wiskunde, Stb. 2026, 198 (https://zoek.officielebekendmakingen.nl/stb-2026-198.html)',
  toelichting:'Niveau 1-6 basisschool (PO-codes), 7-8 onderbouw vo (VO-codes), 9-12 bovenbouw: examenprogramma, geen kerndoelen.',leerdoelen:{},kerndoelen:KD};
 const mis=[];for(const l of lds){const t=l.niv<=6?PO:l.niv<=8?VO:null;const pre=l.niv<=6?'PO-':'VO-';
  const kd=t?(t[l.sub]||(mis.push(l.id),[])).map(c=>pre+c):[];out.leerdoelen[l.id]={kd,ref:REF[l.niv]||''}}
 fs.writeFileSync('kerndoelen/koppeling.json',JSON.stringify(out,null,1)+'\n');
 console.log(lds.length+' leerdoelen, zonder koppeling (po/vo): '+mis.length+(mis.length?' '+mis.join(' '):''));if(mis.length)process.exit(1)})();
