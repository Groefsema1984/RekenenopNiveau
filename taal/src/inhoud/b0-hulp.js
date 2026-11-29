// ===== Vragenbank: hulpfuncties om leerdoelen compact te beschrijven =====
// De vragenbank bestaat uit lijsten (woorden, zinnen, teksten) en een paar "fabrieken" die daar leerdoelen van maken.
// Notatie in de lijsten:
//   meerkeuze  'vraag|goed antwoord|fout§feedback§denkfout|fout§feedback|…|uitleg:waarom het goede antwoord goed is'
//   aantikken  'opdracht|zin met *doelwoorden* tussen sterretjes|uitleg'
//   saboteur   'inleiding|zin # zin met {fout→goed} # zin|uitleg|denkfout'
//   volgorde   'opdracht|deel # deel # deel (in de goede volgorde)|ook=1,0,2,3' (andere goede volgorde, optioneel)
//   vergelijk  'opdracht|goed antwoord|bijna goed|fout|kijkwijzer;kijkwijzer'
const Cap = s => s.charAt(0).toUpperCase()+s.slice(1);
function splitOpt(x){ const [t,fb,tag]=String(x).split('§'); return [t.trim(),(fb||'').trim(),(tag||'').trim()] }
function parseMC(regel){
  const d=regel.split('|').map(x=>x.trim()); let uitleg='';
  if(/^uitleg:/.test(d[d.length-1])) uitleg=d.pop().slice(7).trim();
  const [vraag,goed,...fout]=d; return {vraag,goed,fout:fout.map(splitOpt),uitleg};
}
// meerkeuze uit een lijst; def.vraag kan de vraag aankleden (v.vraag is het eerste veld)
function P(def,regels){
  const alg=regels.filter(x=>/^uitleg:/.test(x)).map(x=>x.slice(7).trim()).join(' ');
  const pool=regels.filter(x=>!/^uitleg:/.test(x)).map(parseMC); if(alg) pool.forEach(q=>{ if(!q.uitleg) q.uitleg=alg });
  return L(Object.assign({
    gen:r=>Object.assign({},r.pick(pool)),
    vraag:v=>v.vraag,
    opties:v=>[[v.goed,true]].concat(v.fout.map(f=>[f[0],false,f[1],f[2]||def.tag||''])),
    goedUitleg:v=>v.uitleg
  },def,{pool}));
}
// meerkeuze én zelf schrijven: het goede antwoord kan ook getypt worden (bv. het goede woord in een zin)
function PO(def,regels){ return P(Object.assign({antw:v=>v.goed.replace(/<[^>]+>/g,''),fouten:v=>v.fout.map(f=>[f[0].replace(/<[^>]+>/g,''),f[1],f[2]||def.tag||''])},def),regels) }

// ---------- aantikken ----------
function tikParse(zin){
  zin=zin.replace(/\*([^*]+)\*/g,(m,x)=>x.trim().split(/\s+/).map(w=>'*'+w+'*').join(' '));
  const woorden=[],goed=[];
  zin.trim().split(/\s+/).forEach(w=>{ const m=w.match(/^\*(.+?)\*([.,!?:;"]*)$/); if(m){ goed.push(woorden.length); woorden.push(m[1]+m[2]) } else woorden.push(w) });
  return {woorden,goed};
}
function T(def,regels){
  const pool=regels.map(x=>{ const [opdracht,zin,uitleg,tag]=x.split('|').map(y=>(y||'').trim()); const t=tikParse(zin); return {opdracht,zin:t.woorden.join(' '),woorden:t.woorden,goed:t.goed,uitleg,tag} });
  return L(Object.assign({
    gen:r=>Object.assign({},r.pick(pool)),
    vraag:v=>`${v.opdracht}<br><i>${esc(v.zin)}</i>`,
    tik:v=>({vraag:v.opdracht,woorden:v.woorden,goed:v.goed,uitleg:v.uitleg,tag:v.tag||def.tag||''}),
    opties:v=>{ const g=v.goed.map(i=>v.woorden[i]).join(' ').replace(/[.,!?:;"]+$/,''); const rest=[...new Set(v.woorden.filter((w,i)=>!v.goed.includes(i)).map(w=>w.replace(/[.,!?:;"]+$/,'')))].filter(w=>w&&w.toLowerCase()!==g.toLowerCase());
      const kies=RNG(v.woorden.length*7+v.goed[0]).shuffle(rest).slice(0,3); return [[g,true]].concat(kies.map(w=>[w,false,v.uitleg,v.tag||def.tag||''])) },
    goedUitleg:v=>v.uitleg
  },def,{pool}));
}
// ---------- zinsdelen: zinnen met haakjes, bv. '[o:Mijn broer] [pv:speelt] [bb:elke dag] [lv:voetbal].' ----------
const ROLNAAM={o:'het onderwerp',pv:'de persoonsvorm',lv:'het lijdend voorwerp',mv:'het meewerkend voorwerp',bb:'de bijwoordelijke bepaling',wg:'het werkwoordelijk gezegde',ng:'het naamwoordelijk gezegde',vv:'het voorzetselvoorwerp',bz:'de bijzin'};
function zinParse(z){
  const tok=[]; const re=/\[(\w+):([^\]]+)\]|([^\s\[\]]+)/g; let m, groep=0;
  while((m=re.exec(z))){
    if(m[1]){ groep++; m[2].trim().split(/\s+/).forEach(w=>tok.push({w,rol:m[1],g:groep})) }
    else if(/^[.,!?:;"]+$/.test(m[3])&&tok.length) tok[tok.length-1].w+=m[3];
    else { groep++; tok.push({w:m[3],rol:'',g:groep}) }
  }
  return tok;
}
// rollen: welke rol(len) aangetikt moeten worden; 'wg' = alle werkwoorden van het gezegde (pv + wg), 'ng' = pv + ng
function ZD(def,rol,zinnen){
  const doel=rol==='wg'?['pv','wg']:rol==='ng'?['pv','ng']:[rol];
  const pool=zinnen.map(zinParse).filter(t=>t.some(x=>x.rol===rol||(rol==='wg'&&x.rol==='pv')));
  const naam=def.rolnaam||ROLNAAM[rol];
  return L(Object.assign({
    gen:r=>({t:r.pick(pool)}),
    vraag:v=>`Tik ${naam} aan.<br><i>${esc(v.t.map(x=>x.w).join(' '))}</i>`,
    tik:v=>({vraag:`Tik ${naam} aan.`,woorden:v.t.map(x=>x.w),goed:v.t.map((x,i)=>doel.includes(x.rol)?i:-1).filter(i=>i>=0),uitleg:def.uitleg,tag:'zinsdeel'}),
    opties:v=>{ const groepen={}; v.t.forEach(x=>{ (groepen[x.g]=groepen[x.g]||{rol:x.rol,w:[]}).w.push(x.w.replace(/[.,!?:;"]+$/,'')) });
      const g=v.t.filter(x=>doel.includes(x.rol)).map(x=>x.w.replace(/[.,!?:;"]+$/,'')).join(' ');
      const rest=Object.values(groepen).filter(x=>!doel.includes(x.rol)).map(x=>x.w.join(' ')).filter(x=>x&&x.toLowerCase()!==g.toLowerCase());
      return [[g,true]].concat([...new Set(rest)].slice(0,3).map(x=>[x,false,def.uitleg,'zinsdeel'])) },
    goedUitleg:()=>def.uitleg
  },def));
}
// ---------- saboteur: een korte tekst met één fout ----------
function parseSab(regel){
  const [intro,zinnen,uitleg,tag]=regel.split('|').map(x=>(x||'').trim());
  const z=zinnen.split('#').map(x=>x.trim()); let fout=-1, juist='', fw='';
  const toon=z.map((s,i)=>s.replace(/\{([^}→]*)→([^}]*)\}/,(m,a,b)=>{ fout=i; fw=a; juist=b; return a }));
  const goed=z.map(s=>s.replace(/\{([^}→]*)→([^}]*)\}/,(m,a,b)=>`<b>${b}</b>`));
  return {intro,zinnen:toon,goed,fout,juist,fw,uitleg,tag};
}
// ook goed: de hele verbeterde zin, of alleen de woorden die veranderen (gemeenschappelijk begin en eind weggelaten)
function sabAlt(v){
  const zin=v.goed[v.fout].replace(/<[^>]+>/g,'').replace(/[.!?]+$/,''), alt=[zin];
  const a=v.fw.split(/\s+/), b=v.juist.split(/\s+/); let i=0; while(i<a.length&&i<b.length&&a[i]===b[i]) i++;
  let j=0; while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j]) j++;
  const kern=b.slice(i,b.length-j).join(' ').replace(/[,.;:]+$/,''); if(kern&&kern!==v.juist) alt.push(kern);
  return alt;
}
function SB(def,regels){
  const pool=regels.map(parseSab);
  return L(Object.assign({
    gen:r=>Object.assign({},r.pick(pool)),
    vraag:v=>`${v.intro}<br>${v.zinnen.map((z,i)=>`<span class="nr">${i+1}</span>${esc(z)}`).join('<br>')}<br><b>In welke zin staat een fout?</b>`,
    opties:v=>v.zinnen.map((z,i)=>[`Zin ${i+1}`,i===v.fout,i===v.fout?'':'Deze zin is goed. '+v.uitleg,v.tag||def.tag||'']),
    sab:v=>({intro:v.intro,stappen:v.zinnen.map(esc),fout:v.fout,juist:v.juist,alt:sabAlt(v),vrij:!!def.vrij,fw:v.fw,vraag:def.vrij?`Herschrijf "${v.fw}" zodat het goed is.`:`Hoe moet "${v.fw}" wel?`,uitleg:v.uitleg,goed:v.goed,tag:v.tag||def.tag||''}),
    goedUitleg:v=>`Het moet zijn: <b>${esc(v.juist)}</b>. ${v.uitleg}`
  },def,{pool}));
}
// ---------- volgorde ----------
function VG(def,regels){
  const pool=regels.map(x=>{ const [vraag,delen,ook]=x.split('|').map(y=>(y||'').trim()); return {vraag,delen:delen.split('#').map(y=>y.trim()),ook:ook?ook.replace(/^ook=/,'').split(';').map(o=>o.split(',').map(Number)):[]} });
  return L(Object.assign({
    gen:r=>Object.assign({},r.pick(pool)),
    vraag:v=>`${v.vraag}<br>${RNG(v.delen.join('').length).shuffle(v.delen).map(d=>`• ${esc(d)}`).join('<br>')}<br><b>Wat komt eerst?</b>`,
    opties:v=>v.delen.slice(0,4).map((d,i)=>[esc(d),i===0,i===0?'':'Dit deel komt later. Zoek het deel dat het begin vormt: het noemt het onderwerp of het eerste wat er gebeurt.','verband']),
    volg:v=>({vraag:v.vraag,delen:v.delen.map(esc),ook:v.ook}),
  },def,{pool}));
}
// ---------- drie antwoorden vergelijken (schrijven) ----------
function V3(def,regels){
  const pool=regels.map(x=>{ const [vraag,goed,bijna,fout,kijk,tekst]=x.split('|').map(y=>(y||'').trim()); return {vraag,goed,bijna,fout,kijk:kijk.split(';').map(k=>k.trim()),tekst} });
  return L(Object.assign({
    gen:r=>Object.assign({},r.pick(pool)),
    tekst:v=>v.tekst?`<p>${v.tekst}</p>`:'',
    vraag:v=>`${v.vraag} Welk antwoord is het best?`,
    opties:v=>[[esc(v.goed),true],[esc(v.bijna),false,'Dit antwoord is bijna goed. '+v.kijk[0],'stijl'],[esc(v.fout),false,'Dit antwoord voldoet niet. '+v.kijk.join(' '),'stijl']],
    v3:v=>({vraag:v.vraag,goed:esc(v.goed),bijna:esc(v.bijna),fout:esc(v.fout),kijkwijzer:v.kijk}),
    goedUitleg:v=>v.kijk.join(' ')
  },def,{pool}));
}
// ---------- woordenschat: één lijst per niveau, drie leerdoelen ----------
// regel: 'woord|betekenis|voorbeeldzin met ~ op de plek van het woord|synoniem|tegenstelling'
function parseWoord(x){ const [w,bet,zin,syn,teg]=x.split('|').map(y=>(y||'').trim()); return {w,bet,zin,syn,teg} }
function woordenschat(niv,regels){
  const lijst=regels.map(parseWoord);
  const anderen=(r,e,veld,n=3)=>r.shuffle(lijst.filter(x=>x!==e&&x[veld]&&x[veld]!==e[veld]&&x.w!==e[veld]&&x[veld]!==e.syn&&x[veld]!==e.teg)).slice(0,n).map(x=>x[veld]);
  const gat=e=>e.zin.replace('~',`<span class="gat">${esc(e.w[0])}…</span>`);
  L({id:`W${niv}.betekenis`,niv,dom:'W',sub:'betekenis',naam:'Wat betekent het woord?',flits:true,
    uitleg:'Lees het woord en denk aan een zin waarin je het gebruikt. Kies dan de betekenis die in die zin past. Twijfel je? Strepen eerst weg wat zeker niet kan.',
    gen:r=>{ const e=r.pick(lijst); return {e,f:anderen(r,e,'bet')} },
    vraag:v=>`Wat betekent <b>${esc(v.e.w)}</b>?`,
    opties:v=>[[esc(v.e.bet),true]].concat(v.f.map(b=>[esc(b),false,`Dat is de betekenis van een ander woord. "${v.e.w}" betekent: ${v.e.bet}.`,'woord'])),
    koppel:(v,r)=>({vraag:'Koppel elk woord aan de betekenis.',paren:r.shuffle(lijst).slice(0,4).map(x=>[esc(x.w),esc(x.bet)])}),
    goedUitleg:v=>`Bijvoorbeeld: ${esc(v.e.zin.replace('~',v.e.w))}`});
  L({id:`W${niv}.context`,niv,dom:'W',sub:'context',naam:'Het goede woord in de zin',
    uitleg:'Lees de hele zin. Welk woord past bij de betekenis van de zin? De eerste letter staat er al.',
    gen:r=>{ const e=r.pick(lijst.filter(x=>x.zin.includes('~'))); return {e,f:anderen(r,e,'w')} },
    vraag:v=>`Welk woord past op de open plek?<br>${gat(v.e)}`,
    opties:v=>[[esc(v.e.w),true]].concat(v.f.map(w=>[esc(w),false,`"${w}" past hier niet. Kijk naar de betekenis van de hele zin.`,'woord'])),
    antw:v=>v.e.w, fouten:v=>v.f.map(w=>[w,`"${w}" past hier niet. Het goede woord betekent: ${v.e.bet}.`,'woord']),
    goedUitleg:v=>`${esc(v.e.w)}: ${esc(v.e.bet)}.`});
  const rel=lijst.filter(x=>x.syn||x.teg);
  if(rel.length>=4) L({id:`W${niv}.relaties`,niv,dom:'W',sub:'relaties',naam:'Hetzelfde of juist het tegenovergestelde',flits:true,
    uitleg:'Een synoniem betekent (bijna) hetzelfde. Een tegenstelling betekent het omgekeerde. Vervang het woord in een zin: klopt de zin dan nog (synoniem) of zegt hij het omgekeerde (tegenstelling)?',
    gen:r=>{ const e=r.pick(rel); const soort=e.syn&&(!e.teg||r.ja())?'syn':'teg'; return {e,soort,f:anderen(r,e,soort).concat(anderen(r,e,soort==='syn'?'teg':'syn')).filter(x=>x!==e[soort]).slice(0,3)} },
    vraag:v=>v.soort==='syn'?`Welk woord betekent ongeveer hetzelfde als <b>${esc(v.e.w)}</b>?`:`Wat is het tegenovergestelde van <b>${esc(v.e.w)}</b>?`,
    opties:v=>[[esc(v.e[v.soort]),true]].concat(v.f.map(w=>[esc(w),false,v.soort==='syn'?`"${w}" betekent iets anders. "${v.e.w}" betekent: ${v.e.bet}.`:`"${w}" is niet het omgekeerde van "${v.e.w}".`,'woord'])),
    goedUitleg:v=>`${esc(v.e.w)}: ${esc(v.e.bet)}.`});
  return lijst;
}

// ---------- spelling: woorden per categorie (dictee + kiezen) ----------
// regel: 'woord|zin met ~|fout,fout,fout|extra (bv. klankgroepen of verlengde vorm)'
function parseSp(x){ const [w,zin,f,extra]=x.split('|').map(y=>(y||'').trim()); return {w,zin,f:f?f.split(',').map(y=>y.trim()).filter(Boolean):[],extra:extra||''} }
function SP(def,cat,regels){
  const lijst=regels.map(parseSp);
  return L(Object.assign({
    uitleg:cat.uitleg, flits:true,
    gen:r=>Object.assign({},r.pick(lijst)),
    vraag:v=>`Luister en schrijf het woord op.<br><i>${esc(v.zin).replace('~','<span class="gat"></span>')}</i>`,
    dictee:v=>`${v.w}. ${v.zin.replace('~',v.w)}`,
    antw:v=>v.w,
    fouten:v=>v.f.map(x=>{ const [t,fb]=splitOpt(x); return [t,fb||cat.fb(v,t),cat.tag] }),
    opties:v=>[[esc(v.w),true]].concat(v.f.slice(0,3).map(x=>{ const [t,fb]=splitOpt(x); return [esc(t),false,fb||cat.fb(v,t),cat.tag] })),
    stappen:cat.stappen?v=>cat.stappen(v):undefined,
    waarom:cat.waarom,
    goedUitleg:v=>cat.goed?cat.goed(v):''
  },def,{lijst}));
}
// in de flits en bij meerkeuze is de vraag: welk woord is goed geschreven? (dictee alleen bij open)
const _maakItemSp=maakItem;
maakItem=function(id,opt={}){ const it=_maakItemSp(id,opt); const ld=LD[id]; if(ld&&ld.lijst&&ld.dictee&&it.vorm!=='open'&&it.vorm!=='faded2'){ it.dictee=''; it.vraag=`Welk woord is goed geschreven?<br><i>${esc(it.v.zin).replace('~','<span class="gat"></span>')}</i>` } return it };

// ---------- werkwoordspelling: werkwoorden met hun vormen, zinnen worden gebouwd ----------
// regel: 'hele werkwoord|stam|verleden tijd (enkelvoud)|voltooid deelwoord|hulpwerkwoord h/z|aanvulling|bijvoeglijk: zelfst. naamwoord'
function parseWW(x){ const [inf,stam,vt,vd,hulp,aanv,bn]=x.split('|').map(y=>(y||'').trim()); return {inf,stam,vt,vd,hulp,aanv,bn} }
const metT = s => /t$/.test(s)?s:s+'t';
const PERS = [
  {s:'ik',p:'ik'},{s:'jij',p:'jij'},{s:'je',p:'jij'},{s:'hij',p:'hij'},{s:'Fatima',p:'hij'},{s:'Noor',p:'hij'},{s:'Daan',p:'hij'},{s:'mijn moeder',p:'hij'},{s:'het meisje',p:'hij'},{s:'u',p:'u'},
  {s:'wij',p:'mv'},{s:'jullie',p:'mv'},{s:'de kinderen',p:'mv'},{s:'Sem en Aya',p:'mv'}];
const TIJDWOORD = ['Morgen','Vandaag','Nu','Elke dag','Straks','Soms'];
const VERLEDEN = ['Gisteren','Vorige week','Toen','Vroeger'];
function vormTT(w,p,inv){ if(p==='ik') return w.stam; if(p==='jij') return inv?w.stam:metT(w.stam); if(p==='mv') return w.inf; return metT(w.stam) }
// de letter die bepaalt of het -te of -de wordt: de laatste klank van de stam, met v en z uit het hele werkwoord
function kofLetter(w){ const b=w.inf.replace(/en$/,''); if(/ch$/.test(b)) return 'ch'; return b.slice(-1) }
const inKofschip = l => ['t','k','f','s','ch','p'].includes(l);
// regels die over zinnen gaan
function zinTT(w,ps,r){
  const v=r.pick(['gewoon','inversie','vraag']); const inf=`(${w.inf})`;
  if(v==='gewoon') return {tekst:`${Cap(ps.s)} ___ ${inf} ${w.aanv}.`,inv:false};
  if(v==='inversie') return {tekst:`${r.pick(TIJDWOORD)} ___ ${inf} ${ps.s} ${w.aanv}.`,inv:true};
  return {tekst:`___ ${inf} ${ps.s} ${w.aanv}?`,inv:true};
}
function ttFouten(w,ps,inv,goed){
  const f=[]; const t=metT(w.stam);
  const regel = ps.p==='ik'?'Bij ik schrijf je alleen de stam, zonder t.' : ps.p==='mv'?'Het onderwerp is meervoud: dan schrijf je het hele werkwoord.' : ps.p==='jij'&&inv?'Staat jij of je achter de persoonsvorm? Dan geen t: alleen de stam.' : ps.p==='jij'?'Staat jij of je vóór de persoonsvorm? Dan stam + t.' : `Bij ${ps.s} is het stam + t.`;
  [w.stam,t,w.inf].forEach(x=>{ if(x!==goed) f.push([x,regel+(x===w.inf&&ps.p!=='mv'?' Het onderwerp is enkelvoud: dus niet het hele werkwoord.':''),'dt']) });
  if(/d$/.test(w.stam)){ const fout=w.stam.slice(0,-1)+'t'; if(fout!==goed) f.push([fout,`De stam van ${w.inf} is ${w.stam}, met een d. Die d blijft staan${goed===t?', en daar komt een t achter: '+goed:''}.`,'dt']) }
  return f;
}
function WWT(def,regels,personen=PERS){
  const lijst=regels.map(parseWW);
  return L(Object.assign({sub:'werkwoorden',flits:true,
    uitleg:'Tegenwoordige tijd: zoek het onderwerp. Bij <b>ik</b> schrijf je de stam. Bij <b>jij/je</b> (vóór de persoonsvorm), <b>hij, zij, het, u</b> en een naam: stam + t. Staat <b>jij/je</b> áchter de persoonsvorm: alleen de stam. Meervoud: het hele werkwoord.',
    gen:r=>{ const w=r.pick(lijst), ps=r.pick(personen), z=zinTT(w,ps,r); return {w,ps,z,goed:vormTT(w,ps.p,z.inv)} },
    vraag:v=>`Schrijf de goede vorm van het werkwoord.<br><i>${esc(v.z.tekst)}</i>`,
    antw:v=>v.goed, fouten:v=>ttFouten(v.w,v.ps,v.z.inv,v.goed),
    opties:v=>[[v.goed,true]].concat(ttFouten(v.w,v.ps,v.z.inv,v.goed).slice(0,3).map(f=>[f[0],false,f[1],f[2]])),
    stappen:v=>[st(`Het werkwoord is <b>${esc(v.w.inf)}</b>. De zin staat in de tegenwoordige tijd.`),st(`Het onderwerp is <b>${esc(v.ps.s)}</b>${v.z.inv&&v.ps.p==='jij'?', en dat staat áchter de persoonsvorm':''}.`),st(`De stam is het hele werkwoord min -en: {?}`,v.w.stam),
      st(v.ps.p==='ik'?'Bij ik: alleen de stam.':v.ps.p==='mv'?'Meervoud: het hele werkwoord.':v.ps.p==='jij'&&v.z.inv?'jij of je áchter de persoonsvorm: geen t.':`Bij ${esc(v.ps.s)}: stam + t${/t$/.test(v.w.stam)?' (de stam eindigt al op t, dus geen extra t)':''}.`),st('Dus: {?}',v.goed)],
    waarom:{vraag:'Hoe vind je de stam van een werkwoord?',opties:['Het hele werkwoord min -en (lopen → loop, worden → word).','Je schrijft op wat je hoort.','Je zet altijd een t achter het werkwoord.']},
    goedUitleg:v=>`${esc(v.z.tekst.replace('___',v.goed).replace(/ \([^)]*\)/,''))}`
  },def,{lijst}));
}
function WWV(def,regels){ // verleden tijd van zwakke werkwoorden: 't kofschip
  const lijst=regels.map(parseWW);
  return L(Object.assign({sub:'werkwoorden',flits:true,
    uitleg:'Verleden tijd van een zwak werkwoord: neem de stam. Zit de laatste letter van de stam in <b>\'t kofschip</b> (t, k, f, s, ch, p)? Dan stam + <b>te</b>. Anders stam + <b>de</b>. Meervoud: -ten of -den. Let op v en z: kijk naar het hele werkwoord (leven → leefde, verhuizen → verhuisde).',
    gen:r=>{ const w=r.pick(lijst), ps=r.pick(PERS.filter(x=>x.p!=='u')), mv=ps.p==='mv', inv=r.ja(); return {w,ps,mv,inv,goed:mv?w.vt+'n':w.vt,tw:r.pick(VERLEDEN)} },
    vraag:v=>`Schrijf de verleden tijd.<br><i>${v.inv?`${v.tw} ___ (${esc(v.w.inf)}) ${esc(v.ps.s)} ${esc(v.w.aanv)}.`:`${esc(Cap(v.ps.s))} ___ (${esc(v.w.inf)}) ${esc(v.w.aanv)}.`}</i>`,
    antw:v=>v.goed,
    fouten:v=>{ const l=kofLetter(v.w), k=inKofschip(l), s=v.w.stam, n=v.mv?'n':''; const fb=`De laatste letter van de stam is ${l}${['v','z'].includes(l)?' (kijk bij v en z naar het hele werkwoord)':''}. Die zit ${k?'wél':'niet'} in 't kofschip, dus -${k?'te':'de'}${n}.`;
      return [s+'te'+n,s+'de'+n,s+'e'+n,s+(k?'tte':'dde')+n,metT(s)].filter((x,i,a)=>x!==v.goed&&a.indexOf(x)===i).slice(0,3).map(x=>[x,x===metT(s)?'Dit is de tegenwoordige tijd. De zin gaat over vroeger: verleden tijd.':fb,'kofschip']) },
    opties:v=>[[v.goed,true]].concat(LD[def.id].fouten(v).map(f=>[f[0],false,f[1],f[2]])),
    stappen:v=>{ const l=kofLetter(v.w), k=inKofschip(l); return [st(`Het werkwoord is <b>${esc(v.w.inf)}</b>, de zin gaat over vroeger: verleden tijd.`),st('De stam is {?}',v.w.stam),st(`Laatste letter: ${l}. Zit die in 't kofschip? ${k?'Ja':'Nee'}.`),st(`Dus stam + ${k?'te':'de'}${v.mv?'n (meervoud)':''}: {?}`,v.goed)] },
    waarom:{vraag:"Wanneer schrijf je -te in de verleden tijd?",opties:["Als de laatste letter van de stam in 't kofschip zit (t, k, f, s, ch, p).",'Als je een t hoort aan het eind van het woord.','Altijd bij hij, zij en het.']},
  },def,{lijst}));
}
function WWD(def,regels){ // voltooid deelwoord
  const lijst=regels.map(parseWW);
  return L(Object.assign({sub:'werkwoorden',flits:true,
    uitleg:'Voltooid deelwoord: meestal ge + stam + t of d. Gebruik \'t kofschip (t, k, f, s, ch, p → t, anders d) of verleng het woord: gefietst → de gefietste route (t), verhuisd → de verhuisde kast (d). Begint het werkwoord met be-, ge-, ver-, her-, ont- of er-? Dan komt er geen ge- voor.',
    gen:r=>{ const w=r.pick(lijst); const ps=r.pick(PERS.filter(x=>['ik','hij','mv'].includes(x.p))); return {w,ps,goed:w.vd} },
    vraag:v=>{ const h=v.w.hulp==='z'?{ik:'ben',hij:'is',mv:'zijn'}[v.ps.p]:{ik:'heb',hij:'heeft',mv:'hebben'}[v.ps.p]; return `Schrijf het voltooid deelwoord.<br><i>${esc(Cap(v.ps.s))} ${h} ${esc(v.w.aanv)} ___ (${esc(v.w.inf)}).</i>` },
    antw:v=>v.goed,
    fouten:v=>{ const g=v.goed, f=[]; const t=g.replace(/[dt]$/,m=>m==='d'?'t':'d'); f.push([t,`Verleng het woord: ${/d$/.test(g)?'de '+g+'e … (je hoort een d)':'de '+g+'e … (je hoort een t)'}. Of gebruik 't kofschip: ${kofLetter(v.w)} zit ${inKofschip(kofLetter(v.w))?'wél':'niet'} in 't kofschip.`,'kofschip']);
      if(/d$/.test(g)) f.push([g+'t','Achter een voltooid deelwoord komt nooit -dt. Verleng het woord om te horen of het een d of t is.','kofschip']);
      if(!/^ge/.test(g)) f.push(['ge'+g,'Begint het werkwoord met be-, ge-, ver-, her-, ont- of er-, dan komt er geen ge- voor.','kofschip']); else f.push([g.replace(/^ge/,''),'Het voltooid deelwoord begint hier met ge-.','kofschip']);
      return f.filter(x=>x[0]!==g) },
    opties:v=>[[v.goed,true]].concat(LD[def.id].fouten(v).slice(0,3).map(f=>[f[0],false,f[1],f[2]])),
    stappen:v=>[st(`Na <b>${v.w.hulp==='z'?'zijn':'hebben'}</b> staat het voltooid deelwoord van <b>${esc(v.w.inf)}</b>.`),st('De stam is {?}',v.w.stam),st(/^ge/.test(v.goed)?'Er komt ge- voor.':'Het werkwoord begint met be-, ver-, her-, ont-, ge- of er-: géén extra ge-.'),st(`Verlengen: de ${esc(v.goed)}e … Je hoort een ${v.goed.slice(-1)}.`),st('Dus: {?}',v.goed)],
    waarom:{vraag:'Hoe controleer je of een voltooid deelwoord op d of t eindigt?',opties:['Verleng het woord: de verhuisde kast → d, de gefietste route → t.','Je kijkt of het onderwerp hij of zij is.','Achter een voltooid deelwoord staat altijd dt.']},
  },def,{lijst}));
}
function WWB(def,regels){ // voltooid deelwoord als bijvoeglijk naamwoord, of verleden tijd: beantwoorde of beantwoordde?
  const lijst=regels.map(parseWW).filter(w=>w.bn);
  return L(Object.assign({sub:'werkwoorden',
    uitleg:'Staat de vorm vóór een zelfstandig naamwoord (de <b>verhuisde</b> kast)? Dan is het een voltooid deelwoord als bijvoeglijk naamwoord: voltooid deelwoord + e. Is het de persoonsvorm in de verleden tijd (hij <b>verhuisde</b>)? Dan stam + te/de. Let op: het beantwoorde formulier (beantwoord + e), maar hij beantwoordde (beantwoord + de).',
    gen:r=>{ const w=r.pick(lijst); const bn=r.ja(.6); return {w,bn,goed:bn?w.vd+'e':w.vt,naam:r.naam()} },
    vraag:v=>v.bn?`Schrijf de goede vorm.<br><i>Op tafel lag ${v.w.bn.replace(/^(de|het|een) /,'$1 ___ ('+v.w.inf+') ')}.</i>`:`Schrijf de goede vorm (verleden tijd).<br><i>Gisteren ___ (${esc(v.w.inf)}) ${v.naam} ${esc(v.w.aanv)}.</i>`,
    antw:v=>v.goed,
    fouten:v=>{ const f=[]; const vd=v.w.vd, vt=v.w.vt;
      if(v.bn){ if(vt!==v.goed) f.push([vt,'Dit is de verleden tijd. Hier staat het woord vóór een zelfstandig naamwoord: voltooid deelwoord + e.','kofschip']); f.push([vd,'Vóór een zelfstandig naamwoord komt er een -e achter het voltooid deelwoord.','kofschip']); f.push([vd+'de','Eén d of t te veel: het voltooid deelwoord ('+vd+') + e.','kofschip']) }
      else { if(vd+'e'!==v.goed) f.push([vd+'e','Dit is het voltooid deelwoord met -e. Hier is het de persoonsvorm in de verleden tijd: stam + te/de.','kofschip']); f.push([metT(v.w.stam),'Dit is de tegenwoordige tijd. De zin gaat over gisteren.','kofschip']); f.push([v.w.stam+(inKofschip(kofLetter(v.w))?'de':'te'),"Kijk naar 't kofschip: de laatste letter van de stam bepaalt -te of -de.",'kofschip']) }
      return f.filter((x,i,a)=>x[0]!==v.goed&&a.findIndex(y=>y[0]===x[0])===i) },
    opties:v=>[[v.goed,true]].concat(LD[def.id].fouten(v).slice(0,3).map(f=>[f[0],false,f[1],f[2]])),
    stappen:v=>v.bn?[st('De vorm staat vóór een zelfstandig naamwoord: het is een bijvoeglijk naamwoord.'),st(`Voltooid deelwoord van ${esc(v.w.inf)}: {?}`,v.w.vd),st('Plus -e: {?}',v.goed)]:[st('De vorm is de persoonsvorm: verleden tijd.'),st('Stam: {?}',v.w.stam),st(`'t kofschip: ${kofLetter(v.w)} → ${inKofschip(kofLetter(v.w))?'-te':'-de'}.`),st('Dus: {?}',v.goed)],
    waarom:{vraag:'Waarom schrijf je "het beantwoorde formulier" met één d?',opties:['Het is het voltooid deelwoord (beantwoord) + e, geen verleden tijd.','Omdat het formulier een het-woord is.','Omdat je maar één d hoort.']},
  },def,{lijst}));
}

// ---------- lezen: teksten met vragen ----------
// TEKST(niv,{titel, tekst:[alinea's], vragen:[[soort, vraag, goed, fout§feedback, …, 'uitleg:…'], …]})
// soort: letterlijk, afleiden, hoofdzaak, verbanden, kritisch, woordlezen
const TEKSTEN=[];
function TEKST(niv,t){ t.niv=niv; t.id=niv+'.'+(TEKSTEN.filter(x=>x.niv===niv).length+1); TEKSTEN.push(t); return t }
function tekstHtml(t,nummer){ return `<h4>${esc(t.titel)}</h4>${t.tekst.map((a,i)=>`<p>${nummer&&t.tekst.length>2?`<span class="nr">${i+1}</span>`:''}${a}</p>`).join('')}` }
const LEESNAAM={woordlezen:'Woorden en zinnen lezen',letterlijk:'Letterlijk begrijpen: wat staat er?',afleiden:'Tussen de regels lezen',hoofdzaak:'Onderwerp, hoofdgedachte en opbouw',verbanden:'Verwijswoorden en signaalwoorden',kritisch:'Tekstdoel, feit en mening, argumenten'};
const LEESUITLEG={
  woordlezen:'Lees het woord of de zin rustig, klank voor klank of in stukjes. Lees daarna nog een keer vlot.',
  letterlijk:'Lees eerst de vraag. Zoek in de tekst het stukje waar het over gaat. Lees dat stukje nog eens precies en kies dan het antwoord dat er echt staat.',
  afleiden:'Het antwoord staat er niet letterlijk. Zoek aanwijzingen in de tekst en combineer ze met wat je al weet. Kies het antwoord dat je met de tekst kunt bewijzen.',
  hoofdzaak:'Het onderwerp is waar de hele tekst over gaat (een paar woorden). De hoofdgedachte is het belangrijkste wat de schrijver erover zegt (een zin). Kijk naar de titel, de eerste en de laatste alinea. Een antwoord dat maar bij één alinea past, is een detail.',
  verbanden:'Een verwijswoord (hij, die, dat, dit, daar) verwijst naar iets wat eerder staat: zoek terug. Een signaalwoord laat zien hoe zinnen met elkaar te maken hebben: maar (tegenstelling), want/omdat (reden), daardoor (gevolg), dus (conclusie), ook/bovendien (opsomming).',
  kritisch:'Vraag je af: waarom schreef iemand dit (informeren, overtuigen, amuseren, instrueren)? Een feit kun je controleren, een mening is wat iemand vindt. Een standpunt is een mening die de schrijver verdedigt; een argument is de reden.'
};
// maakt per niveau per soort een leerdoel van alle vragen van die soort
function leesLeerdoelen(){
  const soorten=['woordlezen','letterlijk','afleiden','hoofdzaak','verbanden','kritisch'];
  for(let niv=1;niv<=12;niv++){
   const pools={}; soorten.forEach(s=>pools[s]=[]);
   TEKSTEN.filter(t=>t.niv===niv).forEach(t=>t.vragen.forEach(q=>pools[q[0]].push({t,q:parseMC(q.slice(1).join('|'))})));
   // een soort met minder dan 3 vragen is te eentonig als eigen leerdoel: die vragen gaan naar de grootste leesvaardigheid van dit niveau
   const klein=soorten.filter(s=>pools[s].length&&pools[s].length<3), groot=soorten.filter(s=>s!=='woordlezen'&&pools[s].length>=3).sort((a,b)=>pools[b].length-pools[a].length)[0];
   if(groot) klein.filter(s=>s!=='woordlezen').forEach(s=>{ pools[groot].push(...pools[s]); pools[s]=[] });
   soorten.forEach(s=>{
    const pool=pools[s];
    if(!pool.length) return;
    L({id:`L${niv}.${s}`,niv,dom:'L',sub:s,naam:LEESNAAM[s],uitleg:LEESUITLEG[s],ctx:true,
      gen:r=>{ const p=r.pick(pool); return {tid:p.t.id,q:p.q} },
      tekst:v=>{ const t=TEKSTEN.find(x=>x.id===v.tid); return t.tekst.length?tekstHtml(t,niv>=5):'' },
      vraag:v=>v.q.vraag,
      opties:v=>[[v.q.goed,true]].concat(v.q.fout.map(f=>[f[0],false,f[1]||(s==='letterlijk'?'Dat staat niet in de tekst. Zoek terug.':s==='afleiden'?'Daar is in de tekst geen aanwijzing voor.':''),f[2]||({letterlijk:'letterlijk',afleiden:'afleiden',hoofdzaak:'hoofdzaak',verbanden:'verband',kritisch:'mening',woordlezen:'letterlijk'})[s]])),
      goedUitleg:v=>v.q.uitleg});
   });
  }
}
