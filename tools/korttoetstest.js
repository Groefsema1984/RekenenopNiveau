// Korte contextopgaven in eenvoudige taal (kort:true) zijn om te oefenen. Ze mogen nooit in een toets komen:
// niet in de instaptoets, de niveautoets (ook niet bij doortoetsen) en de oefentoetsen doorstroom, 2F en 3F.
// Gebruik: node tools/korttoetstest.js   (stopt met exitcode 1 bij een fout)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible',querySelector(){return null}},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{},
  SCHERMEN:{},go(){},volgendeItem(){},foto(){return ''},naRender(){}};
vm.createContext(ctx);
const files=['core.js','svg.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(require('./niveaubestanden.js')().map(f=>path.join(src,'niveaus',f)),['toets.js','oefentoets.js'].map(f=>path.join(src,f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
;S={toetsen:[],ld:{},dom:{},diplomas:{},fb:{}};globalThis.T={taalladder,taalladderBij,maakItem,LDS,LD,startToets,maakToetsItems,maakToetsVolgensWijzer,EXAMENS,instapLds,toetsLds,DOMEINEN,get SES(){return SES}};`,ctx,{filename:'alles.js'});
const T=ctx.T; let fouten=0; const meld=m=>{ if(fouten<20) console.log('✗',m); fouten++ };
const kort=new Set(T.LDS.filter(l=>l.kort).map(l=>l.id));
if(kort.size<10) meld('te weinig korte opgaven gevonden: '+kort.size);
const niveaus=[...new Set([...kort].map(id=>T.LD[id].niv))];
const check=(items,waar)=>items.forEach(it=>{ if(kort.has(it.ld)) meld(waar+': korte opgave '+it.ld) });
for(let r=0;r<40;r++){
  for(const n of niveaus){
    try{ T.startToets(n); check(T.SES.items,'niveautoets '+n) }catch(e){ meld('niveautoets '+n+': '+e.message); break }
    T.DOMEINEN.forEach(d=>check(T.instapLds(n,d.id).map(l=>({ld:l.id})),'instaptoets '+n));
  }
  check(T.maakToetsItems([6,7,8],30,'oefentoets'),'maakToetsItems');
  T.EXAMENS.forEach(e=>check(e.verdeling?T.maakToetsVolgensWijzer(e,'oefentoets'):T.maakToetsItems(e.niveaus,e.n,'oefentoets',e.rm),'oefentoets '+e.id));
}
// oefenen blijft wel kunnen: de korte opgaven bestaan nog gewoon als leerdoel
niveaus.forEach(n=>T.DOMEINEN.forEach(d=>{ if(!T.toetsLds(n,d.id).length) meld('geen toetsopgaven over op niveau '+n+' '+d.id) }));
// taalladder: pas na 3 keer goed de lange versie, alleen bij korte opgaven; zonder goede lange versie hoogstens 90
for(const id of kort){ const ld=T.LD[id];
  vm.runInContext(`S.ld[${JSON.stringify(id)}]={b:50,n:2,g3:2}`,ctx);
  let it=T.taalladder(T.maakItem(id,{seed:7,trede:3})); if(it.lang) meld(id+': lange versie al na 2 keer goed');
  vm.runInContext(`S.ld[${JSON.stringify(id)}]={b:70,n:3,g3:3}`,ctx);
  it=T.taalladder(T.maakItem(id,{seed:7,trede:3})); if(!it.lang||it.vraag!==ld.lang(it.v)) meld(id+': geen lange versie na 3 keer goed');
  const x={b:96}; T.taalladderBij(ld,{lang:false,trede:3},{goed:true},x); if(x.b!==90) meld(id+': korte versie mag niet boven 90');
  const y={b:96}; T.taalladderBij(ld,{lang:true,trede:3},{goed:true},y); if(y.b!==96||y.lg!==1) meld(id+': lange versie goed telt niet');
  const it1=T.taalladder(T.maakItem(id,{seed:7,trede:1})); if(it1.lang) meld(id+': lange versie bij uitgewerkt voorbeeld') }
const gewoon=T.LDS.find(l=>!l.kort&&l.niv===7); vm.runInContext(`S.ld[${JSON.stringify(gewoon.id)}]={b:70,n:9,g3:9}`,ctx);
const ig=T.taalladder(T.maakItem(gewoon.id,{seed:7,trede:3})); if(ig.lang) meld('taalladder raakt een gewoon leerdoel');
const gx={b:99}; T.taalladderBij(gewoon,{trede:3},{goed:true},gx); if(gx.b!==99) meld('taalladder begrenst een gewoon leerdoel');
if(fouten){ console.log(fouten+' fouten'); process.exit(1) }
console.log('Korte opgaven komen in geen enkele toets en de taalladder werkt: alles goed');
