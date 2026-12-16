// Maakt src/kerndoelen.js: per vak en niveau de kerndoelen en referentieniveaus, afgeleid uit kerndoelen/koppeling.json
// en de leerdoelen (LDS) van dat vak. Gebruik: node tools/kerndoelen-per-niveau.js rekenen=<repo> taal=<repo> ...
// Opnieuw draaien als een koppeling of de leerdoelen van een vak veranderen.
const vm=require('vm'),fs=require('fs'),path=require('path');
function lds(repo){
  const src=path.join(repo,'src'), b=fs.readFileSync(path.join(src,'build.py'),'utf8');
  const basis=eval(b.match(/basis=(\[[^\]]*\])/)[1]), map=(b.match(/glob\(os\.path\.join\(d,'(\w+)','[^']*'\)\)/)||[])[1];
  const vj=path.join(src,'niveaus','volgorde.json');
  const inh=fs.existsSync(vj)?JSON.parse(fs.readFileSync(vj,'utf8')).bestanden.map(f=>path.join(src,'niveaus',f))
    :fs.readdirSync(path.join(src,map)).filter(f=>f.endsWith('.js')).sort().map(f=>path.join(src,map,f));
  const js=[...basis.map(f=>path.join(src,f)),...inh].map(f=>fs.readFileSync(f,'utf8')).join('\n');
  const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':stub,apply:()=>stub,construct:()=>stub});
  const ctx={console:{log(){},warn(){},error(){}},Math,Date,JSON,Object,Array,String,Number,RegExp,Set,Map,Promise,URLSearchParams,encodeURIComponent,decodeURIComponent,parseInt,parseFloat,isNaN,
    window:stub,document:stub,navigator:stub,location:{search:'',hash:'',pathname:'/',hostname:'x',href:'x'},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},
    fetch:()=>new Promise(()=>{}),addEventListener(){},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},matchMedia:()=>({matches:false,addEventListener(){}}),history:stub,screen:stub,performance:{now:()=>0},MutationObserver:function(){return{observe(){}}}};
  ctx.self=ctx; vm.createContext(ctx);
  vm.runInContext(js+'\n;this.__L=LDS.map(l=>({id:l.id,niv:l.niv}));',ctx);
  return ctx.__L;
}
const controle=process.argv.includes('--controle');
const uit={};
for(const a of process.argv.slice(2).filter(a=>a!=='--controle')){
  const [vak,repo]=a.split('='), k=JSON.parse(fs.readFileSync(path.join(repo,'kerndoelen','koppeling.json'),'utf8'));
  const per={};
  for(const l of lds(repo)){ const m=k.leerdoelen[l.id]; if(!m||!l.niv) continue; const p=per[l.niv]=per[l.niv]||{kd:{},ref:{}};
    m.kd.forEach(c=>p.kd[c]=(p.kd[c]||0)+1); if(m.ref) p.ref[m.ref]=(p.ref[m.ref]||0)+1 }
  const niv={}; for(const [n,p] of Object.entries(per)){ const s=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    niv[n]={kd:s(p.kd).sort((a,b)=>a.localeCompare(b,'nl',{numeric:true})),ref:s(p.ref)} }
  const ld=vak==='rekenen'?Object.fromEntries(Object.entries(k.leerdoelen).filter(([,m])=>m.kd.length).map(([i,m])=>[i,m.kd])):undefined;
  uit[vak]={bron:k.bron,niv,ld,kerndoelen:Object.fromEntries(Object.entries(k.kerndoelen).filter(([c])=>Object.values(niv).some(x=>x.kd.includes(c))))};
}
const doel=path.join(__dirname,'..','src','kerndoelen.js');
if(controle){ // CI: alleen de opgegeven vakken nakijken tegen het bestaande bestand
  const ctx={}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(doel,'utf8')+';this.K=KERNDOELEN;',ctx);
  const fout=Object.keys(uit).filter(v=>JSON.stringify(ctx.K[v])!==JSON.stringify(uit[v]));
  if(fout.length){ console.log('src/kerndoelen.js is verouderd voor: '+fout.join(', ')+'. Draai: node tools/kerndoelen-per-niveau.js rekenen=. taal=<map van TaalopNiveau>'); process.exit(1) }
  console.log('src/kerndoelen.js klopt met kerndoelen/koppeling.json ('+Object.keys(uit).join(', ')+')'); process.exit(0);
}
fs.writeFileSync(doel,'// Gemaakt met tools/kerndoelen-per-niveau.js uit kerndoelen/koppeling.json van elk vak. Niet met de hand bewerken.\nconst KERNDOELEN='+JSON.stringify(uit)+';\n');
for(const [v,x] of Object.entries(uit)) console.log(v, Object.entries(x.niv).map(([n,p])=>n+':'+p.kd.join('+')+'/'+p.ref.join('|')).join('  '));
