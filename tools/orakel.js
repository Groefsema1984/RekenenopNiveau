// Inhoudscontrole (orakel): rekent risicovolle leerdoelen onafhankelijk na en controleert realisme en taal.
// controleer.js checkt de vorm; dit script checkt of de opgave in de echte wereld klopt.
// Gebruik: node tools/orakel.js   (exitcode 1 bij een fout)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','svg.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(require('./niveaubestanden.js')().map(f=>path.join(src,'niveaus',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;globalThis.LD=LD;globalThis.parseGetal=parseGetal;globalThis.vormMelding=vormMelding;globalThis.rekenLabels=rekenLabels;',ctx,{filename:'alles.js'});
const {LDS,maakItem,LD,parseGetal,vormMelding,rekenLabels}=ctx; let fouten=0;
const meld=(id,m)=>{ if(fouten<80) console.log('✗',id,m); fouten++ };
const tekst=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ');
const N=300;
const items=(id,vorm='open',n=N)=>{ const l=[]; for(let s=1;s<=n;s++){ try{ l.push(maakItem(id,{seed:s*104729+7,vorm,trede:3})) }catch(e){} } return l };
// 1. taal en labels in alle vraagteksten
for(const ld of LDS){ if(!ld.antw&&!ld.opties) continue;
  for(const it of items(ld.id,ld.antw?"open":"mc",40)){ const t2=String(it.vraag||'').replace(/<[^>]+>/g,' '); const t=tekst(it.vraag)+' '+(it.sab?tekst(it.sab.intro)+' '+(it.sab.stappen||[]).map(tekst).join(' '):'');
    if(/\bgroep [1-8]\b|\b[1-6] ?(vwo|havo|vmbo)\b|\bbrugklas\b/i.test(t)) { meld(ld.id,'klaslabel: '+t.slice(0,90)); break }
    if(/\belke (jaar|uur)\b/.test(t)) { meld(ld.id,'"elke jaar/uur": '+t.slice(0,90)); break }
    if(/&amp;(lt|gt|amp);/.test(t)) { meld(ld.id,'dubbel ge-escaped teken'); break }
    if(/\d \./.test(t)) { meld(ld.id,'spatie voor punt: '+t.slice(0,90)); break }
    if(/[a-z0-9)]\. [a-z]/.test(t.replace(/\b(bv|bijv|o\.a|ca|nr)\. /g,''))) { meld(ld.id,'kleine letter na punt: '+t.slice(0,110)); break }
    if(/(^|[\s(])-\d/.test(t)) { meld(ld.id,'koppelteken als minteken: '+t.slice(0,90)); break }
     if(/[a-z0-9²³] [.,?!](\s|$)/i.test(t)) { meld(ld.id,'spatie voor een leesteken: '+t.slice(0,110)); break }
    if(/\b(de|elke) (zwembad|klimbos|klaslokaal|flatgebouw|shirt|museum|stadion|boek|feest|kamp|schoolplein|park|recept|bedrag|getal|kaartje|ticket)\b/i.test(t)) { meld(ld.id,'lidwoord (het-woord): '+t.slice(0,110)); break }
    if(/\b(\w+) \1\b/i.test(t2.replace(/\d/g,''))) { meld(ld.id,'dubbel woord: '+t.slice(0,110)); break }
  } }
// 1b. meerkeuze-opties: notatie en niveau
for(const ld of LDS){ if(!ld.antw||!ld.fouten||ld.opties) continue;
  for(let s=1;s<=60;s++){ let it; try{ it=maakItem(ld.id,{seed:s*7349+11,vorm:'mc',trede:3}) }catch(e){ continue }
    const fout=it.opties.find(o=>{ const t=tekst(o.t); return /\d\.\d{1,2}(?!\d)/.test(t)||/(^|[^\d,])1 (weken|minuten|dagen|jaren|bezoeken|films|personen|graden)\b/.test(t)||/\d °(?!C)/.test(t) });
    if(fout){ meld(ld.id,'notatie in een optie: '+tekst(fout.t)); break }
    if(it.antw>0&&!ld.negatief){ const neg=it.opties.find(o=>/^[−-]|€ −/.test(tekst(o.t))); if(neg){ meld(ld.id,'negatieve afleider bij een positief antwoord: '+tekst(neg.t)); break } }
    if(ld.niv<=6&&Number.isInteger(it.antw)){ const k=it.opties.find(o=>!o.goed&&!o.fb&&/\d,\d/.test(tekst(o.t))); if(k){ meld(ld.id,'kommagetal als opvul-afleider op Niveau '+ld.niv+': '+tekst(k.t)); break } }
  } }
// 2. onafhankelijk narekenen en realisme
const check=(id,f)=>{ if(!LD[id]) return meld(id,'leerdoel bestaat niet'); for(const it of items(id)){ const m=f(it.v,it,tekst(it.vraag)); if(m){ meld(id,m+' · '+tekst(it.vraag).slice(0,100)); break } } };
check('G3.breukoptellen',v=>v.op==='+'&&v.a/v.b+v.c/v.d>1?'samen meer dan één geheel':null);
check('G3.kommadelen',(v,it,t)=>/sok/.test(t)&&!/paar sport/.test(t)?'sokken niet per paar':Math.abs(it.antw*v.n-v.tot/100)>1e-9?'narekenen klopt niet':/pizza/.test(t)&&it.antw<4?'pizza te goedkoop':null);
check('V3.snelheid',(v,it,t)=>{ const s=v.km*60/v.min; if(Math.abs(s-it.antw)>1e-9) return 'narekenen klopt niet'; if(/loop/.test(t)&&(s<3||s>7)) return 'wandelen '+s+' km/u'; if(/fiets/.test(t)&&(s<10||s>30)) return 'fietsen '+s+' km/u'; if(/skeeler/.test(t)&&(s<8||s>25)) return 'skeeleren '+s+' km/u'; return null });
check('M1.tijd',(v,it,t)=>/film.*komt aan|bus.*afgelopen|bus.*eindigt|training.*komt aan/.test(t)?'begin- en eindzin passen niet':null);
check('B6.gemhalen',(v,it)=>it.antw<5.5||it.antw>9.5?'benodigd cijfer '+it.antw:null);
// Saboteur G1.cijferen: precies één fout (alleen de eenheden lenen)
for(let s=1;s<=N;s++){ let it; try{ it=maakItem('G1.cijferen',{seed:s*31+5,vorm:'sab',trede:3}) }catch(e){ continue } const sb=it.sab; const t=sb.stappen.map(tekst).join(' ');
  const m=t.match(/Tientallen: (\d) en (\d)/); if(m&&+m[1]-1<+m[2]){ meld('G1.cijferen','saboteur met twee fouten: '+t.slice(0,120)); break } }
// zelfuitleg bij het voorbeeld (fase 1): drie verschillende opties, precies één goed
for(const ld of LDS){ if(!ld.stappen) continue; for(let s=1;s<=30;s++){ let it; try{ it=maakItem(ld.id,{seed:s*977+3,vorm:'faded1',trede:1}) }catch(e){ meld(ld.id,'faded1: '+e.message); break }
  const o=it.check.opties.map(x=>tekst(x.t)); if(new Set(o).size!==o.length||o.some(x=>!x.trim())||it.check.opties.filter(x=>x.goed).length!==1){ meld(ld.id,'checkvraag: '+tekst(it.check.vraag)+' | '+o.join(' | ')); break } } }
// invoer
[['1 1/6',7/6],['12,5',12.5],['12.5',12.5],[' 3 ',3],['€ 4,50',4.5],['1.250',1250],['0,125',.125],['−2',-2],['2 3/4 kg',2.75],['1½',1.5],['1 en 1/2',1.5],['€ 35,-',35],['27.800,-',27800],['58°',58],['−3 °C',-3],['50 m2',50],['2 1/2 m2',2.5],['1 op 3',1/3],['12 of 3',NaN],['4 en een half uur',4.5],['2 en een kwart',2.25],['1 en driekwart',1.75],['4 en een halve',4.5],['4 en een kwartier',4.25],['4 en half',4.5],['3 en een derde',10/3],['4 en wat',NaN],['€ 4 en een half',4.5],['4en een half',4.5],['€ 4 en wat',NaN],['5 op 2',2.5]].forEach(([s,w])=>{ const x=parseGetal(s); if(isNaN(w)?!isNaN(x):!(Math.abs(x-w)<=1e-9)) meld('parseGetal',`"${s}" → ${x}, verwacht ${w}`) });
// nieuwe leerdoelen niveau 1–5: onafhankelijk narekenen
check('M04.tijdsduur',(v,it)=>((v.eu*60+v.em)-(v.u*60+v.m))!==it.antw?'tijdsduur klopt niet':v.em>59||v.eu>23?'onmogelijke tijd':null);
check('V05.schaal',(v,it)=>Math.abs(v.c*v.s/100/1000-it.antw)>1e-9?'schaal klopt niet':it.antw>20?'wandelroute '+it.antw+' km':null);
check('M05.aquarium',(v,it)=>Math.abs(v.l*v.b*v.h/1000-it.antw)>1e-9?'inhoud klopt niet':null);
check('X5.traktatie',(v,it)=>{ const z=Math.ceil(v.k*v.p/v.z); return z*v.z<v.k*v.p||(z-1)*v.z>=v.k*v.p?'aantal zakken klopt niet':Math.abs(z*v.pr-it.antw)>0.005?'prijs klopt niet':null });
check('B05.gemiddelde',(v,it)=>it.antw<1||it.antw>10?'benodigd cijfer '+it.antw:Math.abs((v.w.reduce((a,b)=>a+b,0)+it.antw)/5-v.g)>1e-9?'gemiddelde klopt niet':null);
check('G05.negatief',(v,it)=>it.antw!==(v.op==='kouder'?-v.a-v.b:v.b-v.a)?'temperatuur klopt niet':null);

// data met een boodschap en strategiekeuze (n88): onafhankelijk narekenen
check('B2.lijngrafiek',v=>{ const m=Math.max(...v.w), k=v.w.indexOf(m); return v.w.filter(x=>x===m).length!==1?'geen unieke warmste tijd':(k<4||k>5)?'warmst om '+v.t[k]+':00, niet rond 14:00-16:00':(v.w[0]>=m-3||v.w[7]>=m-1)?'ochtend of avond niet koeler':v.w.some(x=>!Number.isInteger(x))?'waarde niet op een lijn of halverwege (raster 2)':/ys:2,/.test(String(LD['B2.lijngrafiek'].fig))?null:'raster niet 2' });
check('B05.asnul',v=>(v.b-v.y0)!==2*(v.a-v.y0)?'staaf niet twee keer zo lang':v.y0<=0?'as begint bij 0':null);
check('B06.periode',v=>{ let n=0; for(let t=0;t<=8;t++) if(v.y[t]<v.y[t+1]&&v.y[t+1]<v.y[t+2]&&v.y[t+2]<v.y[t+3]) n++; return n!==1?n+' stijgende perioden':null });
check('B06.nietzien',v=>v.w.filter(x=>x===Math.max(...v.w)).length!==1?'geen unieke hoogste dag':v.w.length!==5?'niet vijf schooldagen':null);
check('G04.aanpak',v=>v.t===3&&(v.k2%10===0||v.k2%25===0||v.k1%10===0||v.k1%100<10||v.k1%100>90)?'getallen te makkelijk voor op papier':null);
check('G05.kanhet',(v,it)=>{ const s=Math.round(v.a/10)*10*Math.round(v.b/10)*10, u=v.a*v.b*v.f; return Math.abs(v.a*v.b/s-1)>0.35?'schatting wijkt te ver af':null });

// opdracht past bij de vorm: bij keuzes geen "Schrijf", "Typ" of "Vul in" (opdrachtscan 25-12)
for(const ld of LDS){ for(let s=1;s<=20;s++){ let it; try{ it=maakItem(ld.id,{seed:s*131+7,vorm:'mc',trede:3}) }catch(e){ continue } if(!['mc','nietbij','vergelijk','kies2'].includes(it.vorm)) continue; const t=tekst(it.vraag); if(/\b(schrijf|typ|vul in)\b/i.test(t)){ meld(ld.id,'opdracht "schrijf/typ/vul in" bij keuzes: '+t.slice(0,90)); break } } }

// rekenLabels: P-U bij getallen als keuze en een letter in de tekening (ronde 28-12)
[['<svg><text>A</text></svg>',[{t:'7'},{t:'12'}],'PQRSTU'],['<svg><text>A</text><text>P</text></svg>',[{t:'7'}],'123456'],['<p>Tarief A</p>',[{t:'€ 7,50'}],'PQRSTU'],['<p>Toren A</p>',[{t:'Toren B'}],'123456'],['<p>Hoeveel?</p>',[{t:'7'}],'ABCDEF']].forEach(([h,o,w])=>{ const r=rekenLabels(h,o); if(r!==w) meld('rekenLabels',h+' -> '+r+', verwacht '+w) });
// vormMelding: vraag om één vorm (keuring 25-12 R6). Moet melden én mag niet onterecht melden.
{ const B={vorm:'open',vraag:'Hoe groot is de kans? Geef je antwoord als breuk.'}, K={vorm:'open',vraag:'Schrijf <b>3/4</b> als kommagetal.'}, M={vorm:'mc',vraag:B.vraag}, O={vorm:'open',vraag:'Hoeveel is 3 × 4?'}; const E={vorm:'open',vraag:'Een gum is 70 mm lang. Hoeveel cm is dat?'}, E2={vorm:'open',vraag:'8000 m = … km'}, A={vorm:'open',vraag:'Het veld is 9 meter lang en 7 meter breed. Hoeveel m² is dat?'}, P={vorm:'open',vraag:'In een beker gaat 200 ml. Hoeveel bekers kun je vullen?'}, G={vorm:'open',vraag:'Een kaartje kost € 7. Hoeveel euro betaal je?'};   /* eenheid en woord achter het getal (ronde 28-12) */
  [[B,'0,75',1],[B,',75',1],[B,'0.75',1],[B,'3/4',0],[B,'1 1/2',0],[B,'1',0],[K,'3/4',1],[K,'0,75',0],[M,'0,75',0],[O,'0,75',0],[O,'3/4',0],[E,'7 m',1],[E,'7 cm',0],[E,'7',0],[E,'7 centimeter',0],[E,'7 niet',1],[E,'7 huis',1],[O,'12 niet',1],[O,'12',0],[E2,'8 m',1],[E2,'8 km',0],[A,'5 m',1],[A,'5 m2',0],[A,'5 m²',0],[P,'5 bekers',0],[P,'5 stuks',0],[P,'5 glazen',1],[G,'5 euro',0],[G,'€ 5',0],[G,'5 cent',1]]
    .forEach(([it,w,moet])=>{ const m=!!vormMelding(w,it); if(m!==!!moet) meld('vormMelding',`"${w}" bij "${tekst(it.vraag).slice(0,40)}": ${m?'melding':'geen melding'}, verwacht ${moet?'melding':'geen'}`) }) }

// uitwerking hoort bij de vraag: de laatste stap geeft het antwoord (melding 14/16, 28-12, B05.gemiddelde)
{ let ok=0; const niet=[]; for(const ld of LDS){ if(!ld.stappen||!ld.antw) continue; let getest=false;
  for(let s=1;s<=40;s++){ let it,S,a; try{ it=maakItem(ld.id,{seed:s*613+7,vorm:'open',trede:3}); if(it.vorm==='sab') continue; a=ld.antw(it.v); S=ld.stappen(it.v) }catch(e){ continue }
    if(typeof a!=='number'||!Array.isArray(S)||!S.length) continue; const w=S[S.length-1][1]; if(typeof w!=='number') continue; getest=true;
    if(Math.abs(w-a)>1e-6*Math.max(1,Math.abs(a))){ meld(ld.id,'laatste stap ('+w+') is niet het antwoord ('+a+')'); break } }
  if(getest) ok++; else niet.push(ld.id) }
  console.log(`Uitwerking = antwoord: ${ok} leerdoelen gecontroleerd, ${niet.length} niet (laatste stap geen getal of geen getal-antwoord)${niet.length?': '+niet.slice(0,15).join(', ')+(niet.length>15?' …':''):''}`) }

// ---------- kwaliteitssignalen (waarschuwing, geen fout) ----------
// a) meerkeuze zonder echte denkfout: gemiddeld 1 of meer opgevulde afleiders zonder feedback
const zwak=[]; for(const ld of LDS){ if(!ld.antw||!ld.fouten||ld.opties) continue; let fill=0,n=0; for(let s=1;s<=30;s++){ try{ const it=maakItem(ld.id,{seed:s*97+1,vorm:'mc',trede:3}); fill+=it.opties.filter(o=>!o.goed&&!o.fb).length; n++ }catch(e){} } if(n&&fill/n>=1) zwak.push(ld.id) }
if(zwak.length) console.log(`⚠ ${zwak.length} leerdoel(en) met meestal een opvul-afleider zonder denkfout: ${zwak.join(', ')}`);
// b) dekking: elk niveau minstens 3 leerdoelen per domein
const SUBD=ctx.SUBDOMEINEN||{}; const perNiv={}; LDS.forEach(l=>{ const k=perNiv[l.niv]=perNiv[l.niv]||{G:0,V:0,M:0,B:0}; k[l.dom]++ });
Object.entries(perNiv).forEach(([n,k])=>{ const dun=Object.entries(k).filter(([d,x])=>x<3).map(([d,x])=>d+':'+x); if(dun.length) console.log(`⚠ niveau ${n}: weinig leerdoelen in domein ${dun.join(', ')}`) });

console.log(fouten?`${fouten} inhoudsfout(en) gevonden.`:'Orakel: geen inhoudsfouten gevonden.'); process.exit(fouten?1:0);
