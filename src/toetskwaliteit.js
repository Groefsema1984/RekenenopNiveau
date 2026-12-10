// Op Niveau © 2026. Kwaliteitsregels voor toetsen die een leerkracht zelf samenstelt ("Toets maken", toetsmaken.js).
// Overgenomen uit ToetsCirkel: kwaliteit.py (rekenbare kern), controle.js (controle vóór oplevering), analyse.py en
// itemkwaliteit.py (p, Rit, Rir, Cronbachs alfa, COTAN-grenzen) en vragenbank.oordeel (keurmerk).
// Zuivere functies zonder pagina: tools/toetskwaliteittest.js test ze in node met de testgevallen van ToetsCirkel.
const TK=(()=>{
  const MIN_VRAGEN=3, MIN_PUNTEN=4, MIN_N_RIT=5, MIN_N_ALFA=8, MIN_N_KEUR=10;
  // tempo en leeslast per niveau (niveau 1 = groep 3): minuten per vraag en het aantal woorden in één vraag
  const GRENS = niv => niv<=2?{min:1.5,woorden:25}:niv<=4?{min:2,woorden:40}:niv<=6?{min:2,woorden:55}:{min:2.5,woorden:75};
  const gem = a => a.reduce((s,x)=>s+x,0)/a.length;
  const pvar = a => { const m=gem(a); return gem(a.map(x=>(x-m)*(x-m))) };
  const r2 = x => x==null?null:Math.round(x*100)/100;
  function pearson(x,y){
    const n=x.length; if(n<3) return null;
    const mx=gem(x), my=gem(y); let sxx=0, syy=0, sxy=0;
    for(let i=0;i<n;i++){ const a=x[i]-mx, b=y[i]-my; sxx+=a*a; syy+=b*b; sxy+=a*b }
    if(sxx<=1e-12||syy<=1e-12) return null;   // geen spreiding: dan bestaat de correlatie niet
    return sxy/Math.sqrt(sxx*syy) }
  // Cronbachs alfa: hoe goed de vragen samen hetzelfde meten. Pas zinvol vanaf 8 leerlingen en 2 vragen.
  function alfa(m){
    if(!m||m.length<MIN_N_ALFA||!m[0]||m[0].length<2) return null;
    const k=m[0].length, vv=Array.from({length:k},(_,i)=>pvar(m.map(r=>r[i]))).reduce((s,x)=>s+x,0), vt=pvar(m.map(r=>r.reduce((s,x)=>s+x,0)));
    if(vt===0) return null;
    return r2(k/(k-1)*(1-vv/vt)) }
  // gangbare grenzen (COTAN) voor een toets waarop beslissingen over leerlingen vallen
  const betrouwbaarheid = a => a==null?'niet te berekenen':a>=.8?'goed':a>=.7?'voldoende':a>=.6?'matig':'laag';
  const BETR_UITLEG={goed:'Je kunt op deze uitslag bouwen.',voldoende:'Bruikbaar om groepjes te maken en werkbladen te kiezen.',matig:'Geschikt om te signaleren. Kijk bij twijfel zelf mee voordat je iets besluit.',laag:'Alleen geschikt om te signaleren. De vragen meten niet goed hetzelfde, of de toets is kort.','niet te berekenen':'Er zijn minder dan 8 leerlingen of te weinig verschillen tussen de antwoorden.'};
  // keurmerk voor een vraag (vragenbank.oordeel): p 0,35-0,85 en Rit vanaf 0,30, bij minstens 10 leerlingen
  function oordeel(a){
    if(!a||(a.n||0)<MIN_N_KEUR||a.p==null) return ['',''];
    const {p,rit}=a, red=[];
    if(rit!=null&&rit<0) red.push('negatieve Rit: sterke leerlingen scoren lager; controleer het goede antwoord');
    else if(rit!=null&&rit<.15) red.push('onderscheidt slecht');
    if(p<.3) red.push('te moeilijk'); else if(p>.9) red.push('te makkelijk');
    if(red.length) return ['herschrijven',red.join('; ')];
    if(p>=.35&&p<=.85&&rit!=null&&rit>=.3) return ['keurmerk',`p ${p}, Rit ${rit}, n ${a.n}`];
    return ['',''] }
  // per vraag: p-waarde, Rit, Rir en signalen. m: per leerling de scores per vraag; max: maximale score per vraag
  function itemanalyse(m,max){
    const k=m.length?m[0].length:0, tot=m.map(r=>r.reduce((s,x)=>s+x,0));
    return Array.from({length:k},(_,i)=>{
      const sc=m.map(r=>r[i]), mx=(max&&max[i])||1, n=sc.length;
      const p=n?gem(sc)/mx:null, rit=n>=MIN_N_RIT?pearson(sc,tot):null, rir=n>=MIN_N_RIT?pearson(sc,tot.map((t,j)=>t-sc[j])):null;
      const sig=[]; if(p!=null&&p<.3) sig.push('meer dan 70% van de punten gemist'); if(p!=null&&p>.9) sig.push('bijna iedereen goed');
      if(rit!=null&&rit<0) sig.push('negatieve Rit: sterke leerlingen scoren hier lager dan zwakke');
      const uit={nr:i+1,n,p:r2(p),rit:r2(rit),rir:r2(rir),signalen:sig}; uit.oordeel=oordeel(uit); return uit }) }
  // leerdoelen die met minder dan 3 vragen of 4 punten gemeten worden: de uitslag per leerling is dan onzeker
  function kleineLeerdoelen(vragen){
    const per={}; vragen.forEach(v=>{ if(!v.leerdoel) return; const a=per[v.leerdoel]=per[v.leerdoel]||{leerdoel:v.leerdoel,vragen:[],punten:0}; a.vragen.push(v.nr); a.punten+=v.max||0 });
    return Object.values(per).filter(a=>a.vragen.length<MIN_VRAGEN||a.punten<MIN_PUNTEN) }
  // De controles op een samengestelde toets. t = {niv, tijd, lds:[id], namen:{id:naam}, versies:{A:[vraag], B:[vraag]}}
  // vraag = {nr, ld, vorm:'open'|'mc', tekst, opties:[{t,goed}], antw}. Rood blokkeert het printen, oranje is een signaal.
  const CONTROLES=[['nummer','Nummering zonder lege of kapotte waarden'],['een','Precies één goed antwoord per meerkeuzevraag'],['dubbel','Geen dubbele vragen'],['mcrij','Nooit drie meerkeuzevragen op rij'],['tijd','Aantal vragen past bij de tijd'],['dekking','Elk gekozen leerdoel komt in de toets'],['klein','Elk leerdoel minstens 3 vragen en 4 punten'],['lees','Leeslast past bij de groep'],['verraad','Antwoord niet verraden'],['ab','Versie A en B gelijkwaardig']];
  function controleer(t){
    const uit=[], add=(c,niveau,tekst)=>uit.push({c,niveau,tekst}); const g=GRENS(t.niv), namen=t.namen||{}, vs=Object.entries(t.versies);
    vs.forEach(([naam,l])=>{
      const tag=vs.length>1?` (versie ${naam})`:'';
      l.forEach((v,i)=>{
        if(v.nr!==i+1) add('nummer','rood',`De nummering klopt niet bij vraag ${i+1}${tag}.`);
        const alles=[v.tekst,v.antw,...(v.opties||[]).map(o=>o.t)].join(' ');
        if(!String(v.tekst||'').trim()||/undefined|NaN|\[object|\bnull\b/.test(alles)) add('nummer','rood',`Vraag ${v.nr}${tag} bevat een lege of kapotte waarde.`);
        if(v.vorm==='mc'){
          const o=v.opties||[], goed=o.filter(x=>x.goed).length; if(goed!==1) add('een','rood',`Vraag ${v.nr}${tag} heeft ${goed} goede antwoorden in plaats van één.`);
          const ts=o.map(x=>String(x.t).trim()); if(new Set(ts).size!==ts.length) add('een','rood',`Vraag ${v.nr}${tag} heeft twee dezelfde antwoordkeuzes.`);
          const len=ts.map(x=>x.length), gl=len[o.findIndex(x=>x.goed)];
          if(o.length>2&&gl===Math.max(...len)&&len.filter(x=>x===gl).length===1&&gl>=2*Math.min(...len)+4) add('verraad','oranje',`Vraag ${v.nr}${tag}: het goede antwoord is de langste keuze. Dat kunnen leerlingen raden.`) }
        const w=String(v.tekst||'').split(/\s+/).filter(Boolean).length;
        if(w>g.woorden) add('lees','oranje',`Vraag ${v.nr}${tag} heeft ${w} woorden; voor deze groep is ${g.woorden} de grens. Dan telt lezen mee.`);
        if(v.vorm!=='mc'&&/^-?\d/.test(String(v.antw||''))){ const kern=String(v.antw).split(' ')[0].replace(/[.,]$/,'');
          if(kern.length>1&&new RegExp('(^|[^\\d,.])'+kern.replace(/[.,]/g,m=>'\\'+m)+'($|[^\\d,])').test(v.tekst)) add('verraad','oranje',`Vraag ${v.nr}${tag}: het antwoord (${kern}) staat al in de vraag.`) }
      });
      const gezien={}; l.forEach(v=>{ const s=v.tekst+'|'+(v.opties||[]).map(o=>o.t).sort().join('|'); if(gezien[s]) add('dubbel','rood',`Vraag ${gezien[s]} en ${v.nr}${tag} zijn hetzelfde.`); else gezien[s]=v.nr });
      let rij=0; l.forEach(v=>{ rij=v.vorm==='mc'?rij+1:0; if(rij===3) add('mcrij','rood',`Drie meerkeuzevragen achter elkaar${tag}, vanaf vraag ${v.nr-2}.`) });
      const min=l.length*g.min;
      if(min>t.tijd*1.1) add('tijd','rood',`${l.length} vragen kosten ongeveer ${Math.round(min)} minuten, en er is ${t.tijd} minuten${tag}.`);
      else if(min<t.tijd*.6) add('tijd','oranje',`${l.length} vragen kosten ongeveer ${Math.round(min)} minuten van de ${t.tijd}. Snelle leerlingen zijn ruim op tijd klaar.`);
    });
    const A=vs.length?vs[0][1]:[];
    (t.lds||[]).forEach(id=>{ if(!A.some(v=>v.ld===id)) add('dekking','rood',`Leerdoel "${namen[id]||id}" heeft geen vragen.`) });
    kleineLeerdoelen(A.map(v=>({nr:v.nr,leerdoel:v.ld,max:v.max||1}))).forEach(k=>add('klein','oranje',`"${namen[k.leerdoel]||k.leerdoel}" heeft ${k.vragen.length} ${k.vragen.length===1?'vraag':'vragen'}. Per leerling is de uitslag dan onzeker. Kies minder leerdoelen of meer tijd.`));
    if(vs.length>1){ const sig=l=>l.map(v=>v.ld+':'+v.vorm).join(',');
      vs.slice(1).forEach(([n,l])=>{ if(sig(l)!==sig(A)) add('ab','rood',`Versie ${n} meet niet precies hetzelfde als versie A.`);
        l.forEach((v,i)=>{ if(A[i]&&A[i].tekst===v.tekst) add('ab','rood',`Vraag ${v.nr} is in versie A en ${n} hetzelfde.`) }) }) }
    const rood=uit.filter(x=>x.niveau==='rood'), oranje=uit.filter(x=>x.niveau==='oranje');
    const rijen=CONTROLES.filter(([c])=>c!=='ab'||vs.length>1).map(([c,naam])=>{ const m=uit.filter(x=>x.c===c); return {c,naam,niveau:m.some(x=>x.niveau==='rood')?'rood':m.length?'oranje':'groen',meldingen:m.map(x=>x.tekst)} });
    return {ok:!rood.length,rood,oranje,rijen} }
  // beheersing per leerdoel: 80% of meer beheerst, 50% of meer bijna, daaronder nog niet
  const beheersing = f => f==null?'':f>=.8?'beheerst':f>=.5?'bijna':'nog niet';
  return {GRENS,pearson,alfa,betrouwbaarheid,BETR_UITLEG,oordeel,itemanalyse,kleineLeerdoelen,controleer,beheersing,MIN_N_ALFA};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=TK;
