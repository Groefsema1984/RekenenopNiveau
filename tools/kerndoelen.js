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
 'VO-13A':'Redeneren over twee- en driedimensionale figuren, transformaties en hoeken',
 // denk-werkwijzen, wiskundetaal en toepassen (grote ronde 22-12). 17A/18B (PO) en 16A/17B (VO) zijn schooltaken: niet per leerdoel.
 'PO-15A':'Problemen oplossen, ook toepassingsproblemen, en terugkijken op de aanpak',
 'PO-15B':'Wiskundige modellen maken en gebruiken',
 'PO-15C':'Algoritmes (vaste rekenprocedures) uitvoeren en beschrijven',
 'PO-16A':'Wiskundige taal, symbolen en representaties gebruiken',
 'PO-16B':'Meetinstrumenten en andere wiskundige instrumenten gebruiken',
 'PO-18A':'Wiskunde herkennen en gebruiken in alledaagse en maatschappelijke situaties',
 'VO-11B':'Kansen berekenen en inschatten',
 'VO-14A':'Niet-routinematige problemen aanpakken en de aanpak evalueren',
 'VO-14B':'Situaties modelleren met schema\'s en modellen',
 'VO-14C':'Beweringen onderbouwen met redeneringen',
 'VO-14D':'Algoritmes uitvoeren, beschrijven en beoordelen',
 'VO-15A':'Wiskundige symbolen, notaties en representaties gebruiken',
 'VO-15B':'Meetinstrumenten en hulpmiddelen gebruiken',
 'VO-17A':'Wiskunde toepassen in dagelijkse, maatschappelijke en beroepssituaties'};
const PO={getalbegrip:['10A'],bewerkingen:['10A'],komma:['10A'],negatief:['10A'],breuken:['10B'],vtabel:['10C'],procent:['10C'],schaal:['10C'],pverandering:['10C'],groei:['10C','13A'],
 eenheden:['11A'],tijd:['11A'],oppervlak:['11A'],inhoud:['11A'],meetkunde:['14A'],tabellen:['12A'],grafieken:['12A'],statistiek:['12A'],formules:['13A']};
const VO={getalbegrip:['10A'],bewerkingen:['10A'],komma:['10A'],negatief:['10A'],breuken:['10A'],vtabel:['10A'],procent:['10A'],schaal:['10A'],pverandering:['10A'],groei:['12A'],
 eenheden:['10A'],tijd:['10A'],oppervlak:['10A','13A'],inhoud:['10A','13A'],meetkunde:['13A'],tabellen:['11A'],grafieken:['11A','12A'],statistiek:['11A'],formules:['12A','10B'],kans:['11B']};
const REF={1:'op weg naar 1F',2:'op weg naar 1F',3:'op weg naar 1F',4:'op weg naar 1F',5:'1F',6:'1S',7:'2F',8:'2F',9:'3F',10:'3F',11:'3F',12:'3F'};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(1500);
 // kenmerken per leerdoel voor de denk-werkwijzen: context, model, saboteur/waarom, cijferen, aflezen van een instrument
 const lds=await p.evaluate(()=>LDS.map(l=>{ let fig=String(l.fig||'')+String(l.beeld||''),nst=0; try{ const it=maakItem(l.id,{seed:7}); nst=l.stappen?l.stappen(it.v).length:0 }catch(e){}
  return {id:l.id,sub:l.sub,niv:l.niv,oefen:!!l.oefen,ctx:!!l.ctx||/^X/.test(l.id),model:!!l.model||l.sub==='vtabel',sab:!!l.sab||!!l.waarom,kans:!!l.kans,cijfer:!!l.cijfer||/cijfer/i.test(l.id),
   instr:/FIG\.(klok|meetlat|thermo|gradenboog|weegschaal|maatbeker)|klokdraai/.test(fig),graf:l.sub==='grafieken'||l.sub==='tabellen',kd:l.kd||[],nst} }));await b.close();
 const extra=(l,po)=>{ const k=[]; if(po){ if(l.ctx&&l.nst>=2) k.push('PO-15A'); else if(l.sab) k.push('PO-15A'); if(l.model) k.push('PO-15B'); if(l.cijfer) k.push('PO-15C'); if(l.model||l.graf) k.push('PO-16A'); if(l.instr) k.push('PO-16B'); if(l.ctx) k.push('PO-18A'); l.kd.filter(c=>c.startsWith('PO-')).forEach(c=>k.push(c)) }
  else { if(l.ctx&&l.nst>=3) k.push('VO-14A'); if(l.kans) k.push('VO-11B'); if(l.model) k.push('VO-14B'); if(l.sab) k.push('VO-14C'); if(l.cijfer) k.push('VO-14D'); if(l.model||l.graf) k.push('VO-15A'); if(l.instr) k.push('VO-15B'); if(l.ctx) k.push('VO-17A'); l.kd.filter(c=>c.startsWith('VO-')).forEach(c=>k.push(c)) } return [...new Set(k)] };
 const out={versie:'2026',vak:'rekenen-wiskunde',bron:'Besluit vernieuwde kerndoelen Nederlands en rekenen-wiskunde, Stb. 2026, 198 (https://zoek.officielebekendmakingen.nl/stb-2026-198.html)',
  toelichting:'Niveau 1-6 basisschool (PO-codes), 7-8 onderbouw vo (VO-codes), 9-12 bovenbouw: examenprogramma, geen kerndoelen. Denk-werkwijzen (PO-15/16, VO-14/15) en toepassen (PO-18A, VO-17A) volgen uit kenmerken van het leerdoel: context, model, saboteur of waaromvraag, cijferen, aflezen. Attitude en gebruik in andere leergebieden (PO-17A/18B, VO-16A/17B) zijn taken van de school.',leerdoelen:{},kerndoelen:KD};
 const mis=[];for(const l of lds){const t=l.niv<=6?PO:l.niv<=8?VO:null;const pre=l.niv<=6?'PO-':'VO-';
  const kd=t?[...new Set([...(t[l.sub]||(mis.push(l.id),[])).map(c=>pre+c),...extra(l,l.niv<=6)])]:[];out.leerdoelen[l.id]={kd,ref:REF[l.niv]||''}}
 fs.writeFileSync('kerndoelen/koppeling.json',JSON.stringify(out,null,1)+'\n');
 console.log(lds.length+' leerdoelen, zonder koppeling (po/vo): '+mis.length+(mis.length?' '+mis.join(' '):''));if(mis.length)process.exit(1)})();
