// Controleert alle leerdoelen: voor elk leerdoel 400 keer een opgave maken en nagaan of alles klopt.
// Gebruik: node tools/controleer.js   (stopt met exitcode 1 bij een fout)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','svg.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(require('./niveaubestanden.js')().map(f=>path.join(src,'niveaus',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;globalThis.vtabModelRijen=vtabModelRijen;globalThis.vormen=vormen;globalThis.SUBDOMEINEN=SUBDOMEINEN;globalThis.LD=LD;globalThis.NIVEAUS=NIVEAUS;',ctx,{filename:'alles.js'});
const {LDS,maakItem,vormen,SUBDOMEINEN,LD,NIVEAUS}=ctx; let fouten=0; const meld=(ld,m)=>{ if(fouten<60) console.log('✗',ld.id,m); fouten++ };
const dec=x=>{ const s=String(Math.abs(x)); return s.includes('e')?9:(s.split('.')[1]||'').length };
const tekst=s=>String(s).replace(/<[^>]+>/g,'');
for(const ld of LDS){
  if(!SUBDOMEINEN[ld.dom]||!SUBDOMEINEN[ld.dom].some(s=>s.id===ld.sub)) meld(ld,'onbekend subdomein '+ld.sub);
  (ld.verwar||[]).forEach(id=>{ if(!LD[id]) meld(ld,'verwar naar onbekend leerdoel '+id) });
  // leesnorm (KWALITEIT.md): de vraagzin onder een kaartje of tabel is hoogstens 10 woorden (groep 3-4), 12 (groep 5-6), 15 (groep 7-8), 20 (vo)
  { const max=ld.niv<=2?10:ld.niv<=4?12:ld.niv<=6?15:20;
    for(let s=1;s<=30;s++){ let it; try{ it=maakItem(ld.id,{seed:s*977+3,vorm:ld.opties?'mc':(ld.antw?'open':undefined),trede:3}) }catch(e){ break }
      let h=String(it.vraag); const i=h.lastIndexOf('</div>'); if(h.includes('class="bron"')&&i>=0) h=h.slice(i+6);
      h=h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<table[\s\S]*?<\/table>/g,' ').replace(/<[^>]+>/g,' ');
      const lang=h.split(/[.?!:](?:\s|$)/).map(z=>z.trim()).filter(Boolean).find(z=>z.split(/\s+/).filter(w=>/[a-zà-ÿ]/i.test(w)).length>max);
      if(lang){ meld(ld,'zin langer dan '+max+' woorden (leesnorm niveau '+ld.niv+'): '+lang); break } } }
  // eenvoudige taal (kort:true): de info staat in het kaartje, de vraag eronder heeft hoogstens 12 woorden per zin
  if(ld.kort){ if(!ld.ctx) meld(ld,'kort zonder ctx');
    const zinnen=it=>{ const h=String(it.vraag), i=h.lastIndexOf('</div>'); return tekst(i>=0?h.slice(i+6):h).split(/[.?!](?:\s|$)/).map(z=>z.trim()).filter(Boolean) };
    for(let s=1;s<=60;s++){ const it=maakItem(ld.id,{seed:s*7919+41,vorm:ld.opties?'mc':'open',trede:3});
      const lang=zinnen(it).find(z=>z.split(/\s+/).filter(w=>/[a-zà-ÿ]/i.test(w)).length>12); if(lang){ meld(ld,'zin te lang voor eenvoudige taal: '+lang); break } }
    // taalladder: elke korte opgave heeft een lange versie (gewone toetstekst) met dezelfde getallen
    if(typeof ld.lang!=='function') meld(ld,'kort zonder lange versie (lang)');
    else for(let s=1;s<=60;s++){ const it=maakItem(ld.id,{seed:s*7919+43,vorm:ld.opties?'mc':'open',trede:3}); let h; try{ h=ld.lang(it.v) }catch(e){ meld(ld,'lang: '+e.message); break }
      if(/undefined|NaN/.test(tekst(h))) { meld(ld,'lang tekst: '+tekst(h)); break }
      const i=h.lastIndexOf('</div>'); const vr=tekst(i>=0?h.slice(i+6):h); const max=ld.niv<=6?15:20;
      const lang=vr.split(/[.?!](?:\s|$)/).map(z=>z.trim()).filter(Boolean).find(z=>z.split(/\s+/).filter(w=>/[a-zà-ÿ]/i.test(w)).length>max); if(lang){ meld(ld,'lange versie: zin langer dan '+max+' woorden: '+lang); break }
      if(vr.length<=tekst(String(it.vraag).slice(String(it.vraag).lastIndexOf('</div>')+6)).length) { meld(ld,'lange versie is niet langer dan de korte'); break } }
    [].concat(ld.uitleg||[]).join(' ').split(/[.?!](?:\s|$)/).map(z=>z.trim()).filter(Boolean).forEach(z=>{ if(z.split(/\s+/).filter(w=>/[a-zà-ÿ]/i.test(w)).length>15) meld(ld,'uitlegzin te lang: '+z) }); }
  const vs=[...new Set(vormen(ld).concat(ld.stappen?['faded1','faded2']:[]))];
  for(let s=1;s<=400;s++){
    for(const vorm of vs){
      let it; try{ it=maakItem(ld.id,{seed:s*7919+13,vorm,trede:vorm==='faded1'?1:vorm==='faded2'?2:3}) }catch(e){ meld(ld,vorm+' seed '+s+': '+e.message); continue }
      const v=it.v;
      if(vorm==='open'||vorm==='mc'){
        if(ld.antw){ const a=it.antw; if(typeof a!=='number'||!isFinite(a)) { meld(ld,'antwoord geen getal: '+a+' '+JSON.stringify(v)); break }
          if(!ld.toon&&dec(a)>(ld.dec??2)) { meld(ld,'te veel decimalen: '+a+' '+JSON.stringify(v)); break }
          if(a<0&&!ld.negatief) { meld(ld,'negatief antwoord: '+a); break } }
        if(/undefined|NaN|Infinity/.test(tekst(it.vraag))) { meld(ld,'vraagtekst: '+tekst(it.vraag)); break }
      }
      if(vorm==='mc'){ if(it.opties.length<3) { meld(ld,'mc heeft maar '+it.opties.length+' opties '+JSON.stringify(v)); break }
        const t=it.opties.map(o=>tekst(o.t)); if(new Set(t).size!==t.length) { meld(ld,'dubbele mc-opties: '+t.join(' | ')); break }
        if(it.opties.filter(o=>o.goed).length!==1) { meld(ld,'mc niet precies 1 goed'); break } }
      if(vorm==='faded1'||vorm==='faded2'){ const stp=it.stappen; const laatste=[...stp].reverse().find(x=>typeof x[1]==='number');
        if(ld.antw&&laatste&&Math.abs(laatste[1]-it.antw)>1e-6&&!ld.stapVrij) { meld(ld,'laatste stap ('+laatste[1]+') ≠ antwoord ('+it.antw+') '+JSON.stringify(v)); break }
        if(stp.some(x=>/undefined|NaN/.test(tekst(x[0])))) { meld(ld,'staptekst: '+stp.map(x=>x[0]).join(' / ')); break }
        if(vorm==='faded2'&&it.leeg==null) { meld(ld,'geen lege stap'); break } }
      if(vorm==='sab'){ const sb=it.sab; if(!(sb.fout>=0&&sb.fout<sb.stappen.length)) { meld(ld,'sab fout-index'); break }
        if(!isFinite(sb.juist)) { meld(ld,'sab juist '+sb.juist); break }
        if(sb.stappen.length<3||sb.stappen.length>6) { meld(ld,'sab aantal stappen '+sb.stappen.length); break }
        if(sb.stappen.some(x=>/undefined|NaN/.test(tekst(x)))) { meld(ld,'sab tekst '+sb.stappen.join(' / ')); break }
        if(sb.check!=null&&Math.abs(sb.check-sb.juist)<1e-9) { meld(ld,'saboteur-uitkomst is per ongeluk goed '+JSON.stringify(v)); break } }
      if(vorm==='tabel'){ for(const [c,r] of it.tab.leeg){ const x=it.tab.rijen[c][r]; if(typeof x!=='number'||!isFinite(x)||dec(x)>(ld.dec??2)) { meld(ld,'tabelvak '+x); break } } }
      if(vorm==='koppel'){ const l=it.paren.map(p=>p[0]),r=it.paren.map(p=>p[1]); if(new Set(l).size!==l.length||new Set(r).size!==r.length) { meld(ld,'koppel niet uniek '+JSON.stringify(it.paren)); break } }
    }
  }
  // nieuwe vormen groep 5-8 (10-12): kleuren, tikken, denkvragen, cijferen, model
  for(let s=1;s<=300;s++){ const seed=s*7919+29;
    for(const vorm of ['kleur','tiklijn','kies2','nietbij','vergelijk','cijfer'].filter(k=>ld[k])){
      let it; try{ it=maakItem(ld.id,{seed,vorm,trede:3}) }catch(e){ meld(ld,vorm+': '+e.message); break }
      const k=it[vorm], v=it.v; if(/undefined|NaN|Infinity|\[object/.test(JSON.stringify(k))) { meld(ld,vorm+' tekst: '+JSON.stringify(k).slice(0,160)); break }
      if(vorm==='kleur'&&!(k.doel>0&&k.doel<k.n&&k.n<=20)) { meld(ld,'kleur doel '+k.doel+' van '+k.n); break }
      if(vorm==='tiklijn'){ const sp=(k.b-k.a)/k.n; if(!(k.doel>k.a&&k.doel<k.b)) { meld(ld,'tiklijn doel buiten de lijn '+k.doel); break } if(k.tol>=sp/2) { meld(ld,'tiklijn: marge '+k.tol+' te groot voor streepjes van '+sp); break } }
      if(vorm==='kies2'){ const w=k.getallen.map(g=>g.w); let n=0; for(let i=0;i<w.length;i++) for(let j=i+1;j<w.length;j++) if(Math.abs(w[i]+w[j]-k.doel)<1e-9) n++;
        if(n!==1||Math.abs(w[k.paar[0]]+w[k.paar[1]]-k.doel)>1e-9) { meld(ld,'kies2 niet precies één goed paar: '+w.join(',')); break }
        if(new Set(k.getallen.map(g=>g.t)).size!==w.length) { meld(ld,'kies2 dubbele tegel'); break } }
      if(vorm==='nietbij'){ const wv=v.waarden; const anders=wv.filter((x,i)=>i!==k.fout); if(k.kaarten.length!==4||new Set(k.kaarten).size!==4||anders.some(x=>Math.abs(x-anders[0])>1e-9)||Math.abs(wv[k.fout]-anders[0])<1e-9) { meld(ld,'nietbij klopt niet: '+tekst(k.kaarten.join(' | '))+' '+wv.join(',')); break } }
      if(vorm==='vergelijk'){ const j=Math.abs(v.wl-v.wr)<1e-9?1:v.wl>v.wr?0:2; if(j!==k.juist) { meld(ld,'vergelijk: verkeerd antwoord'); break } }
      if(vorm==='cijfer'){ const nv=(k.html.match(/class="cvak/g)||[]).length; if(nv!==k.velden.length||k.velden.some(f=>typeof f.juist!=='number'||!isFinite(f.juist))) { meld(ld,'cijfer: vakjes '+nv+' / velden '+k.velden.length); break }
        const last=k.velden[k.velden.length-1].juist, digits=+k.velden.map(f=>f.juist).reverse().join('');
        if(!(Math.abs(last-it.antw)<1e-9||digits===it.antw)) { meld(ld,'cijfer: vakjes geven niet de uitkomst '+it.antw); break } }
    }
    if(ld.model){ const it=maakItem(ld.id,{seed,vorm:ld.opties?'mc':'open',trede:3,beeldStap:1}); if(!it.model) { meld(ld,'model ontbreekt'); break }
      if(/undefined|NaN/.test(it.fig)) { meld(ld,'model tekst '+tekst(it.fig).slice(0,100)); break }
      // verhoudingstabel als model: staat het antwoord al in dezelfde rij als het lege vakje met het antwoord?
      if(ld.tabel&&it.antw!=null){ const t=ld.tabel(it.v), rij=t.leeg.filter(l=>Math.abs(t.rijen[l[0]][l[1]]-it.antw)<1e-9).map(l=>l[1]);
        const m=ctx.vtabModelRijen(ld,it.v); if(rij.some(ri=>m.some(c=>c[ri]!==null&&Math.abs(c[ri]-it.antw)<1e-9))) { meld(ld,'model verraadt het antwoord '+it.antw+': '+JSON.stringify(m)); break } } }
  }
  if(ld.fouten){ let weinig=0; for(let s=1;s<=200;s++){ const it=maakItem(ld.id,{seed:s*31+5,vorm:'mc'}); if(it.opties.length<3) weinig++ } if(weinig) meld(ld,'mc met < 3 opties in '+weinig+'/200'); }
}
// .map(nl) geeft de plek in de lijst mee als aantal decimalen: het eerste getal wordt dan afgerond (8,5 werd 9, melding Sander 14-12)
for(const f of ['src',path.join('src','niveaus')].flatMap(m=>fs.readdirSync(path.join(__dirname,'..',m)).filter(x=>x.endsWith('.js')).map(x=>path.join(__dirname,'..',m,x))))
  if(/\.(map|flatMap)\(nl\)/.test(fs.readFileSync(f,'utf8'))){ console.log('✗',path.basename(f),'gebruikt .map(nl): schrijf .map(x=>nl(x))'); fouten++ }
// dekking: elk niveau elk domein minstens 3 leerdoelen
const tel={}; LDS.forEach(l=>{ const k=l.niv+'.'+l.dom; tel[k]=(tel[k]||0)+1 });
for(let n=1;n<=NIVEAUS.length;n++) for(const d of ['G','V','M','B']){ if((tel[n+'.'+d]||0)<3) console.log('… nog niet compleet: Niveau '+n+' '+d+' ('+(tel[n+'.'+d]||0)+' leerdoelen)') }
console.log(LDS.length+' leerdoelen gecontroleerd, '+fouten+' fouten');
process.exit(fouten?1:0);
