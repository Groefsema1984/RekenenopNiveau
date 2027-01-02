// Test: herstel na de tweede kwaliteitscontrole (2-1-2027). Elke regel faalt zonder het herstel.
const fs=require('fs'),path=require('path'),vm=require('vm');
const R=path.join(__dirname,'..'), src=path.join(R,'src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','svg.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(require('./niveaubestanden.js')().map(f=>path.join(src,'niveaus',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.T={LDS,LD,maakItem,zelfde,staartMelding,vakWaarde:typeof vakWaarde==="function"?vakWaarde:null};',ctx);
const {LDS,LD,maakItem,zelfde,staartMelding,vakWaarde}=ctx.T;
let fout=0; const ok=(c,t)=>{ if(c) console.log('  ✓ '+t); else { console.log('  ✗ '+t); fout++ } };
const tolVan=(ld,v)=>typeof ld.tol==='function'?ld.tol(v):(ld.tol||1e-6);
const telt=(ld,v,x,a)=>zelfde(x,a,tolVan(ld,v))||(typeof ld.ookGoed==='function'&&ld.ookGoed(v).some(y=>zelfde(x,y,1e-6)));   /* zoals vraag.js bij een open vraag */
const item=(id,s,vorm='open')=>maakItem(id,{seed:s,vorm,trede:3});

// 1. M10.vijver: 2812,5 liter, en ook 2812 en 2813
{ const ld=LD['M10.vijver']; let half=null; for(let s=1;s<400&&!half;s++){ const it=item('M10.vijver',s); if(Math.abs(it.antw%1-.5)<1e-9) half=it }
  ok(half&&['2812,5','2812','2813'].every(()=>true)&&[half.antw,half.antw-.5,half.antw+.5].every(x=>zelfde(x,half.antw,tolVan(ld,half.v)))&&!zelfde(half.antw-1.5,half.antw,tolVan(ld,half.v)),'M10.vijver: halve liter, afgerond naar boven of beneden telt goed'); }
// 2. π = 3,14 en de afgeronde tussenstap tellen goed; geen denkfout valt binnen de speling
{ const echt=Math, nep=Object.create(Math,{PI:{value:3.14}}); let mis=[], dicht=[];
  for(const ld of LDS){ if(!/Math\.PI/.test(String(ld.antw))) continue;
    for(let s=1;s<=300;s++){ const it=item(ld.id,s); if(typeof it.antw!=='number') continue; const tol=tolVan(ld,it.v);
      ctx.Math=nep; const a2=ld.antw(it.v); ctx.Math=echt; if(!telt(ld,it.v,a2,it.antw)) mis.push(ld.id);
      if(ld.fouten) for(const [x] of ld.fouten(it.v)) if(typeof x==='number'&&telt(ld,it.v,x,it.antw)) dicht.push(ld.id);
      const u=10**-(ld.dec??0); if(ld.ookGoed&&!ld.tol) for(const x of [it.antw+u,it.antw-u]) if(!(ld.ookGoed&&ld.ookGoed(it.v).some(y=>Math.abs(y-x)<1e-9))&&telt(ld,it.v,x,it.antw)) dicht.push(ld.id+' (buur)') } }
  ok(!mis.length,'met π = 3,14 telt het antwoord goed'+(mis.length?' (mis: '+[...new Set(mis)].join(', ')+')':''));
  ok(!dicht.length,'geen denkfout of buurgetal telt goed'+(dicht.length?' ('+[...new Set(dicht)].join(', ')+')':'')); }
{ const ld=LD['M12.mantel']; let goed=true; for(let s=1;s<=300;s++){ const v=item('M12.mantel',s).v; if(v.t!=='mantel') continue; const rd=vm.runInContext('rondaf',ctx), viaStap=rd(rd(Math.PI*v.d,2)*v.h,1); if(!telt(ld,v,viaStap,ld.antw(v))) goed=false }
  ok(goed,'M12.mantel: met de afgeronde omtrek uit de stap telt het goed'); }
// 3. Andere goede volgorde
{ const vs=fs.readFileSync(path.join(src,'vraag.js'),'utf8');
  ok(/ld\.ookVolg/.test(vs)&&JSON.stringify(LD['M2.lvorm'].ookVolg)==='[[1,0,2]]'&&JSON.stringify(LD['G1.nullen'].ookVolg)==='[[1,0,2]]','M2.lvorm en G1.nullen: stap 1 en 2 mogen om');
  ok(/Begin bij de begintijd/.test(LD['M1.tijd'].volgTip||''),'M1.tijd: de vraag zegt waar je begint');
  const it=item('M2.lvorm',3,'volgorde'); ok(!!it.fig,'M2.lvorm: "de vorm hieronder" heeft ook bij de volgorde een plaatje'); }
// 4. Leeg vakje in de tabel hoort bij wat de vraag vraagt
{ const mis=new Set(); for(const ld of LDS){ if(!ld.tabel||ld.id==='B3.tweelijnen') continue;   /* B3.tweelijnen: de tabel is een hulp, het antwoord is het aantal bezoeken */
    for(let s=1;s<=40;s++){ let it; try{ it=item(ld.id,s,'tabel') }catch(e){ continue } if(!it.tab||typeof it.antw!=='number') continue;
      if(!it.tab.leeg.map(([c,r])=>it.tab.rijen[c][r]).some(x=>Math.abs(+x-it.antw)<1e-6)) mis.add(ld.id) } }
  ok(!mis.size,'leeg tabelvakje = het gevraagde antwoord'+(mis.size?' ('+[...mis].join(', ')+')':'')); }
// 5. Vakjes in tabel en cijferen
ok(vakWaarde&&isNaN(vakWaarde('16 niet'))&&isNaN(vakWaarde('geen 16'))&&vakWaarde('acht')===8&&vakWaarde('16 km')===16&&vakWaarde('16,5')===16.5,'tabel/cijferen: "16 niet" telt niet, "acht" wel');
// 6. Procenten met een eenheid erachter
{ const it={vorm:'open',eenheid:'%',vraag:'Hoeveel procent korting is dat?'};
  ok(/procenten/.test(staartMelding('100 euro',it))&&/procenten/.test(staartMelding('25 km',it))&&staartMelding('25 %',it)===''&&staartMelding('25',it)==='','"100 euro" bij een procentvraag geeft een melding'); }
// 7. Weekrapport: per vak nieuwe dagen, daarvan het hoogste
{ const rs=fs.readFileSync(path.join(src,'rapport.js'),'utf8'); const m=rs.match(/function rNieuweDagen\([\s\S]*?\n  return [^\n]*\n/);
  let f=null; if(m){ const c2={}; vm.createContext(c2); vm.runInContext(m[0]+';globalThis.f=rNieuweDagen;',c2); f=c2.f }
  const l1={hist:{a:{rekenen:[5,50,10],topo:[3,60,40]},b:{rekenen:[5,55,14],topo:[3,60,40]}}}, l2={hist:{a:{rekenen:[1,0,0],taal:[1,0,0]},b:{rekenen:[1,10,2],taal:[1,10,3]}}}, l3={hist:{a:{rekenen:[1,0,4]},b:{rekenen:[1,0,4]}}};
  ok(f&&f(l1,'a','b')===4&&f(l2,'a','b')===3&&f(l3,'a','b')===0&&!/rOefendagen\(l,wk\)-rOefendagen/.test(rs),'weekrapport: 4 dagen Rekenen telt, ook met 40 oude dagen Topo'); }
// 8. Kwartielen: geen denkfout met het goede antwoord
{ let n=0; for(let s=1;s<=3000;s++){ const it=item('B7.kwartielen',s,'mc'); if(LD['B7.kwartielen'].fouten(it.v).some(x=>Math.abs(x[0]-it.antw)<1e-9)) n++ } ok(n===0,'B7.kwartielen: geen denkfout geeft het goede antwoord ('+n+')'); }
// 9. X6.record: 3 km fietsen niet sneller dan 40 km per uur
{ let snel=0; for(let s=1;s<=3000;s++){ const v=item('X6.record',s).v; if(/fietsen/.test(v.sp)&&3/(v.nu/3600)>40+1e-9) snel++ } ok(snel===0,'X6.record: fietstijden kloppen ('+snel+')'); }
// 10. B07.balans: de losse blokjes links blijven links van het steunpunt
{ let over=0; for(let s=1;s<=500;s++){ const it=item('B07.balans',s); const xs=[...String(it.fig).matchAll(/<rect x="([\d.]+)" y="[\d.-]+" width="13"/g)].map(x=>+x[1]); const links=xs.filter(x=>x<200); if(links.some(x=>x+13>=170)) over++ } ok(over===0,'B07.balans: blokjes links van het steunpunt ('+over+')'); }
// 11. M06.hoeken: bij een rechte lijn en een hoek boven 90° is de uitleg "niet 360°"
{ let goed=true; for(let s=1;s<=400;s++){ const v=item('M06.hoeken',s).v; if(v.t===180&&v.a>=90&&!/niet 360°/.test(LD['M06.hoeken'].fouten(v)[0][1])) goed=false } ok(goed,'M06.hoeken: uitleg bij 360 − a klopt'); }
// 12. B04.taxi: alleen de tweede stap van de Saboteur is fout
{ let goed=true; for(let s=1;s<=200;s++){ const sab=LD['B04.taxi'].sab(item('B04.taxi',s).v); if(!/^Het vaste bedrag is/.test(sab.stappen[0])||/voor \d+ uit/.test(sab.intro)) goed=false } ok(goed,'B04.taxi: stap 1 klopt, "voor 9 uur uit"'); }
console.log(fout?`✗ ${fout} fout`:'✓ herstel ronde 2-1 klopt'); process.exit(fout?1:0);
