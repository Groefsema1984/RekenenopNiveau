// Neemt het demofilmpje op en schrijft tijden.json (begin van elk stemfragment, in seconden vanaf de start van de video)
const {chromium}=require('playwright'); const fs=require('fs'); const {execSync}=require('child_process');
const duur=k=>parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${k}.wav`).toString());
const APP='http://127.0.0.1:8765/index.html';
const CUR=`(()=>{ if(document.getElementById('nepmuis')) return; const m=document.createElement('div'); m.id='nepmuis';
 m.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#171C24" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
 m.style.cssText='position:fixed;left:'+(window.__mx||640)+'px;top:'+(window.__my||400)+'px;z-index:2147483647;pointer-events:none;transform:translate(-4px,-2px);transition:transform .12s';
 document.documentElement.appendChild(m);
 addEventListener('mousemove',e=>{window.__mx=e.clientX;window.__my=e.clientY;m.style.left=e.clientX+'px';m.style.top=e.clientY+'px'},true);
 addEventListener('mousedown',e=>{m.style.transform='translate(-4px,-2px) scale(.8)'; const r=document.createElement('div'); r.style.cssText='position:fixed;left:'+(e.clientX-22)+'px;top:'+(e.clientY-22)+'px;width:44px;height:44px;border-radius:50%;background:rgba(240,138,9,.45);z-index:2147483646;pointer-events:none;transition:all .45s ease-out'; document.documentElement.appendChild(r); requestAnimationFrame(()=>{r.style.transform='scale(1.8)';r.style.opacity='0'}); setTimeout(()=>r.remove(),600)},true);
 addEventListener('mouseup',()=>{m.style.transform='translate(-4px,-2px)'},true);
 const st=document.createElement('style'); st.textContent='.melding{display:none!important} *{cursor:none!important}'; document.documentElement.appendChild(st);
})()`;
const kaart=(titel,sub,klein)=>`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:R;src:url(http://127.0.0.1:8765/fonts/raleway-latin.woff2)}
html,body{margin:0;height:100%;background:#171C24;color:#fff;font-family:R,sans-serif}
.w{height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 110px;background:radial-gradient(circle at 85% 20%,rgba(240,138,9,.25),transparent 55%)}
.l{display:flex;align-items:center;gap:16px;font-weight:800;font-size:30px}.l i{width:52px;height:52px;border-radius:12px;background:#F08A09;display:grid;place-items:center}
.l b{color:#F08A09}h1{font-size:64px;line-height:1.05;margin:34px 0 18px;text-transform:uppercase;letter-spacing:-.01em;max-width:950px}p{font-size:26px;color:#cfd4dc;margin:0}
.k{margin-top:30px;font-size:22px;color:#F08A09;font-weight:700;letter-spacing:.08em;text-transform:uppercase}</style></head><body><div class="w">
<div class="l"><i><svg width="30" height="30" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></i>Rekenen op <b>Niveau</b></div>
<h1>${titel}</h1><p>${sub}</p>${klein?`<div class="k">${klein}</div>`:''}</div></body></html>`;
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5,recordVideo:{dir:'video',size:{width:1920,height:1080}}});
  await c.route(/unsplash|script\.google|elevenlabs/,r=>r.abort());
  await c.addInitScript(()=>{ try{ window.speechSynthesis&&(window.speechSynthesis.speak=()=>{}) }catch(e){} });
  const p=await c.newPage(); const T0=Date.now(); const tijden={};
  p.on('dialog',d=>d.accept()); p.on('pageerror',e=>console.log('ERR',e.message));
  const cur=()=>p.evaluate(CUR); const w=ms=>p.waitForTimeout(ms);
  let segEind=0;
  const zeg=async k=>{ const nu=(Date.now()-T0)/1000; tijden[k]=nu; segEind=Date.now()+duur(k)*1000; };
  const wachtStem=async(extra=400)=>{ const r=segEind-Date.now(); if(r>0) await w(r); await w(extra); };
  const muis=async(sel,klik=true)=>{ const t0=Date.now(); try{ return await muis0(sel,klik) } finally { console.log('muis',sel,Date.now()-t0) } }; const muis0=async(sel,klik=true)=>{ const el=p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); const bx=await el.boundingBox();
    await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2,{steps:28}); await w(250); if(klik){ await p.mouse.down(); await w(90); await p.mouse.up(); } await w(300); };
  const typ=async(sel,t,d=140)=>{ await muis(sel); await p.locator(sel).fill(''); for(const ch of t){ await p.keyboard.type(ch); await w(d) } };
  const scroll=async(y,ms=900)=>{ await p.evaluate(([y,ms])=>new Promise(r=>{ const s=scrollY,t0=performance.now(); const f=t=>{ const a=Math.min(1,(t-t0)/ms), e=a<.5?2*a*a:1-Math.pow(-2*a+2,2)/2; scrollTo(0,s+(y-s)*e); a<1?requestAnimationFrame(f):r() }; requestAnimationFrame(f) }),[y,ms]) };

  // 1. intro
  await p.setContent(kaart('Zo werkt Rekenen op Niveau','Noor uit groep 6 laat zien hoe zij oefent.','Demo · 1,5 minuut')); await w(900);
  await zeg('intro'); await wachtStem(500);
  // 2. inloggen met het kaartje
  await p.goto(APP); await w(300); await p.evaluate(()=>{ try{localStorage.clear()}catch(e){} }); await p.evaluate(()=>go('pilotWelkom')); await cur(); await w(500);
  await zeg('inlog'); await w(400);
  await typ('#pCode','DEMO6',190); await typ('#pNaam','Noor',170);
  await muis('#pToe'); await p.check('#pToe'); await w(300);
  await muis('#pStart'); await w(200); await cur(); await wachtStem(200);
  // 3. instaptoets
  await zeg('instap'); await w(1800);
  await muis('text=Start de instaptoets'); await w(400); await cur(); await w(900);
  const goedeKnop=async()=>{ const it=await p.evaluate(()=>({vorm:Q.it.vorm,antw:Q.it.antw}));
    if(it.vorm==='mc'){ const i=await p.evaluate(()=>{ const o=[...document.querySelectorAll('#qbody .optie')]; const num=t=>{ const m=t.replace(/^\s*[A-D]\s*/,'').replace(/\./g,'').replace(',','.').match(/-?\d+(\.\d+)?/); return m?parseFloat(m[0]):NaN }; const j=o.findIndex(x=>num(x.innerText)===Number(Q.it.antw)); return j<0?0:j }); await muis(`#qbody .optie >> nth=${i}`); }
    else if(document) { const a=String(it.antw).replace('.',','); await typ('#antw',a,220); } };
  await goedeKnop(); await muis('.zekerknop'); await w(700); await cur();
  await goedeKnop(); await muis('.zekerknop'); await w(500);
  await wachtStem(300);
  // 4. dashboard (voortgang van een paar weken oefenen)
  await p.evaluate(()=>{ SES=null; S.niv=4;S.max=4; const b={'G':[85,70,60,90,40,75],'V':[60,55,80,30],'M':[70,85,50,65,40],'B':[50,65,80,45,35]};
    for(const l of LDS.filter(l=>l.niv===4)){ const a=b[l.dom]; const v=a.shift()||50; a.push(v); S.ld[l.id]={b:v,n:6,tr:3,rij:1,frij:0,l:Date.now()-86400000,u:0} }
    for(const n of [1,2,3]) for(const l of LDS.filter(l=>l.niv===n)) S.ld[l.id]={b:90,n:6,tr:3,rij:3,frij:0,l:Date.now()-5*86400000,u:0};
    S.diplomas={1:Date.now(),2:Date.now(),3:Date.now()}; bewaar(false); go('home'); scrollTo(0,0) });
  await cur(); await w(300);
  await zeg('dashboard'); await w(1500); await scroll(330,1600); await w(600);
  for(const s of ['text=Getallen','text=Verhoudingen','text=Meten en','text=Verbanden']){ const el=p.locator('#app h3, #app .kaart *').filter({hasText:new RegExp('^'+s.slice(5))}).first(); try{ const bx=await el.boundingBox(); if(bx) await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2,{steps:20}); }catch(e){} await w(700) }
  await wachtStem(0); await scroll(0,700); await muis('text=Verder oefenen'); await w(200);
  // 5. oefenen: fout, hint, uitleg
  await p.evaluate(()=>{ startOefen({modus:'ld',ld:'B04.taxi'}); let it,i=0; do{ it=maakItem('B04.taxi',{trede:3,vorm:'open'}) }while(i++<500&&!(it.antw===27&&/feestje/.test(JSON.stringify(it))&&/€ 4 per/.test(JSON.stringify(it)))); toonItem(it) });
  await cur(); await w(500);
  await zeg('vraag'); await w(3600); await typ('#antw','12',350); await w(300); await wachtStem(-600); await muis('.zekerknop'); await w(300);
  await zeg('hint'); await wachtStem(200);
  await typ('#antw','19',350); await w(300); await muis('.gokknop'); await w(400); await cur();
  await zeg('uitleg'); await w(800); const fb=await p.evaluate(()=>document.querySelector('.anders').getBoundingClientRect().top+scrollY); await scroll(fb-260,1400); await w(1200);
  try{ const st=p.locator('.anders li, .anders .stap, .anders details > *').last(); const bx=await st.boundingBox(); if(bx) await p.mouse.move(bx.x+60,bx.y+bx.height/2,{steps:25}) }catch(e){}
  await wachtStem(200);
  // 6. spiegelvraag
  await p.evaluate(()=>{ window.naarSpiegel=function(){ const vorig=Q.it; let sp,i=0; do{ sp=spiegelVan(vorig) }while(i++<400&&!(sp.antw===40&&/€ 20 vast/.test(JSON.stringify(sp))&&/€ 5 per/.test(JSON.stringify(sp)))); Q={it:sp,keuze:null,klaar:false,vorigeFout:vorig.key}; go('quiz') } });
  await muis('text=Probeer een spiegelvraag'); await w(300); await cur(); await p.evaluate(()=>scrollTo(0,0)); await w(300);
  await zeg('spiegel'); await w(6800); await typ('#antw',String(await p.evaluate(()=>Q.it.antw)),330); await wachtStem(-400); await muis('.zekerknop'); await w(200);
  await zeg('goed'); await wachtStem(700);
  // 7. slot
  await p.setContent(kaart('Elke dag een beetje sterker','Twaalf niveaus, van groep 3 tot vwo. Op school of thuis.','rekenenopniveau.nl')); await w(600);
  await zeg('outro'); await wachtStem(1500);
  tijden.einde=(Date.now()-T0)/1000;
  const pad=await p.video().path(); await c.close(); await b.close();
  fs.writeFileSync('tijden.json',JSON.stringify(tijden,null,1)); fs.renameSync(pad,'opname.webm'); console.log(tijden);
})();
