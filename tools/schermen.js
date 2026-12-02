// Schermafbeeldingen voor voorpagina, installeerscherm (manifest) en Google Play, in de huisstijl Op Niveau.
// Start eerst: python3 -m http.server 8765 --bind 127.0.0.1 (in de hoofdmap), dan: node tools/schermen.js [uitmap]
// Werkt in Rekenen en Taal (zelfde motor): de app-naam komt uit de pagina. Demo-code DEMO6: er gaat niets naar een server.
const {chromium}=require('playwright'); const fs=require('fs'); const path=require('path');
const BASE=process.env.BASE||'http://127.0.0.1:8765'; const APP=BASE+'/index.html'; const UIT=process.argv[2]||'.';
const TAAL=fs.readFileSync(path.join(__dirname,'..','src','shell.html'),'utf8').includes('data-vak="taal"');
(async()=>{
  const b=await chromium.launch();
  const sessie=async(opt)=>{ const c=await b.newContext(opt); await c.route(/unsplash|script\.google|elevenlabs/,r=>r.abort());
    await c.addInitScript(()=>{ try{ window.speechSynthesis&&(window.speechSynthesis.speak=()=>{}) }catch(e){} });
    const p=await c.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto(APP+'?school=geen'); await p.waitForTimeout(700); return p };
  const css=`.melding{display:none!important} *{caret-color:transparent!important}`;
  const login=async p=>{ await p.evaluate(()=>{ try{localStorage.clear()}catch(e){} ; try{ go('pilotWelkom') }catch(e){} }); await p.waitForTimeout(300); if(await p.locator('#pCode').count()){ await p.fill('#pCode','DEMO6'); await p.fill('#pNaam','Noor'); await p.check('#pToe'); await p.click('#pStart') } else { await p.evaluate(()=>{ demoStart(); S.naam='Noor'; S.klas='groep 6' }) } await p.waitForTimeout(400);
    await p.evaluate(()=>{ SES=null; S.niv=4;S.max=4; S.diplomas={1:{tijd:Date.now()-60*864e5,score:88,poging:1},2:{tijd:Date.now()-40*864e5,score:85,poging:1},3:{tijd:Date.now()-20*864e5,score:82,poging:2}};
      for(const n of [1,2,3]) for(const l of LDS.filter(l=>l.niv===n)) S.ld[l.id]={b:90,n:6,tr:3,rij:3,frij:0,l:Date.now()-5*864e5,u:0};
      const lds=LDS.filter(l=>l.niv===4&&!l.opties); let i=0;
      for(const l of lds){ for(let k=0;k<6;k++){ try{ const it=maakItem(l.id,{trede:3}); const goed=((i++)%4)!==0; verwerk(it,{goed,zeker:true,gegeven:goed?String(it.antw):'?',juist:String(it.antw)}) }catch(e){} } }
      const bs=[72,55,64,40,80,50,68,58]; LDS.filter(l=>l.niv===4).forEach((l,j)=>{ const x=S.ld[l.id]; if(!x||!x.b) S.ld[l.id]=Object.assign(x||{},{b:bs[j%bs.length],n:5,tr:3,rij:1,frij:0,l:Date.now()-2*864e5,u:0}) });
      S.week[weekId()]=38*60; S.tijd=(S.tijd||0)+9*3600; bewaar(false); go('home'); scrollTo(0,0) });
    await p.addStyleTag({content:css}); await p.waitForTimeout(400); };
  const ga=async(p,s,pa)=>{ await p.evaluate(([s,pa])=>{ go(s,pa||{}); scrollTo(0,0) },[s,pa]); await p.waitForTimeout(500) };
  const quiz=async(p,metHint)=>{ await p.evaluate(()=>{ startOefen({modus:'slim'}) }); await p.waitForTimeout(500);
    if(metHint){ const open=await p.locator('#antw').count(); if(open){ await p.fill('#antw','7'); await p.locator('.zekerknop').click() } else { await p.locator('#qbody .optie').first().click(); await p.locator('.zekerknop').click().catch(()=>{}) } await p.waitForTimeout(600) } };
  const jpg=async(p,f,opt={})=>{ const tmp=f+'.png'; await p.screenshot({path:tmp,...opt}); require('child_process').execFileSync('python3',['-c',`from PIL import Image;import sys;im=Image.open(sys.argv[1]).convert('RGB');w,h=[int(x) for x in sys.argv[3].split('x')] if sys.argv[3]!='-' else im.size;im=im.resize((w,h),Image.LANCZOS) if (w,h)!=im.size else im;im.save(sys.argv[2],quality=86)`,tmp,f,opt.maat||'-']); fs.unlinkSync(tmp) };
  const vp=path.join(UIT,'voorpagina'), sc=path.join(UIT,'screenshots'), st=path.join(UIT,'play','store'); for(const d of [vp,sc,st]) fs.mkdirSync(d,{recursive:true});
  // voorpagina: 1200x800 -> 960x640
  let p=await sessie({viewport:{width:1200,height:800}}); await login(p);
  const lijst=fs.readdirSync(path.join(__dirname,'..','voorpagina')).filter(f=>f.endsWith('.jpg')).map(f=>f.slice(0,-4));
  const doe={dashboard:()=>ga(p,'home'), niveaus:()=>ga(p,'niveaus'), ouders:()=>ga(p,'ouders'), oefentoets:()=>ga(p,'oefentoets'),
    instaptoets:async()=>{ await ga(p,'instapIntro'); await p.locator('text=Start de instaptoets').click().catch(()=>{}); await p.waitForTimeout(500) },
    hint:async()=>{ await ga(p,'home'); await quiz(p,true) }, fouten:()=>ga(p,'fouten'), planning:()=>ga(p,'planning'),
    oefenen:async()=>{ await ga(p,'home'); await quiz(p,false) }, uitleg:async()=>{ await ga(p,'home'); await quiz(p,true) },
    lezen:async()=>{ await ga(p,'home'); await p.evaluate(()=>{ startOefen({modus:'domein',dom:'L',niv:S.niv}) }); await p.waitForTimeout(600) } };
  for(const n of lijst){ if(!doe[n]){ console.log('onbekend scherm',n); continue } await doe[n](); await p.waitForTimeout(300); await jpg(p,path.join(vp,n+'.jpg'),{maat:'960x640'}); await ga(p,'home') }
  // installeerscherm (manifest): breed 1280x800, smal 412x915
  p=await sessie({viewport:{width:1280,height:800}}); await jpg(p,path.join(sc,'breed-1.jpg')); await login(p); await jpg(p,path.join(sc,'breed-2.jpg'));
  p=await sessie({viewport:{width:412,height:915}}); await p.addStyleTag({content:css}); await jpg(p,path.join(sc,'smal-1.jpg')); await login(p); await jpg(p,path.join(sc,'smal-2.jpg'));
  // Google Play: telefoon 1082x1922, tablet 2560x1600
  p=await sessie({viewport:{width:412,height:732},deviceScaleFactor:2.626}); await p.addStyleTag({content:css}); await jpg(p,path.join(st,'telefoon-1.jpg'),{maat:'1082x1922'}); await login(p); await jpg(p,path.join(st,'telefoon-2.jpg'),{maat:'1082x1922'}); await quiz(p,false); await jpg(p,path.join(st,'telefoon-3.jpg'),{maat:'1082x1922'});
  p=await sessie({viewport:{width:1280,height:800},deviceScaleFactor:2}); await login(p); await jpg(p,path.join(st,'tablet-2.jpg'),{maat:'2560x1600'}); await quiz(p,true); await jpg(p,path.join(st,'tablet-3.jpg'),{maat:'2560x1600'});
  // Google Play: feature graphic 1024x500
  const vak=TAAL?'taal':'rekenen', zin=TAAL?'Lezen, spelling en woordenschat op je eigen niveau':'Rekenen oefenen op je eigen niveau';
  p=await b.newPage({viewport:{width:1024,height:500}});
  await p.setContent(`<style>@font-face{font-family:MS;src:url(${BASE}/huisstijl/fonts/montserrat-latin.woff2);font-weight:600 800}@font-face{font-family:LX;src:url(${BASE}/huisstijl/fonts/lexend-latin.woff2)}
    body{margin:0}.w{width:1024px;height:500px;position:relative;overflow:hidden;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(120deg,#0C1D48,#16307A);background-size:50px 50px,50px 50px,auto;color:#fff}
    .g{position:absolute;right:-30px;bottom:-30px;width:560px}.m{position:absolute;left:70px;top:120px;height:110px}.t{position:absolute;left:74px;top:270px;width:520px;font:800 34px/1.2 MS,sans-serif}.k{position:absolute;left:74px;top:400px;font:600 20px LX,sans-serif;color:#F7C948}</style>
    <div class="w"><img class="g" src="${BASE}/huisstijl/logo/golfpijl.svg"><img class="m" src="${BASE}/huisstijl/logo/woordmerk-${vak}-licht.svg"><div class="t">${zin}</div><div class="k">Van groep 3 tot vwo</div></div>`,{waitUntil:'domcontentloaded'});
  await p.waitForTimeout(600); await p.screenshot({path:path.join(st,'feature-graphic.png')});
  await b.close(); console.log('klaar', lijst.join(','));
})();
