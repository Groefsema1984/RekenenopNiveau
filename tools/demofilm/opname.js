// Informatief demofilmpje voor ouders (zonder stem, met tekst in beeld). Schrijft video/… en tijden.json
const {chromium}=require('playwright'); const fs=require('fs');
const APP='http://127.0.0.1:8765/index.html';
eval(fs.readFileSync(__dirname+'/basis.js','utf8').replace(/^const /gm,'var '));
const TEKST=`(()=>{ if(document.getElementById('filmtekst')) return; const st=document.createElement('style'); st.textContent=\`
@font-face{font-family:MS;src:url(/huisstijl/fonts/montserrat-latin.woff2);font-weight:600 800}@font-face{font-family:LX;src:url(/huisstijl/fonts/lexend-latin.woff2);font-weight:300 700}
html{padding-left:430px!important}
#filmtekst{position:fixed;left:0;top:0;bottom:0;width:430px;z-index:2147483600;background-color:#0C1D48;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(160deg,#0C1D48,#16307A);background-size:44px 44px,44px 44px,auto;color:#fff;padding:40px 34px;font-family:LX,sans-serif;display:flex;flex-direction:column;justify-content:center;box-shadow:inset -6px 0 0 #F28C28}#filmtekst::after{content:'';position:absolute;right:-10px;bottom:70px;width:260px;height:130px;background:url(/huisstijl/logo/golfpijl.svg) center/contain no-repeat;opacity:.55;pointer-events:none}
#filmtekst .logo{position:absolute;top:28px;left:34px}#filmtekst .logo img{height:46px;display:block}
#filmtekst .in{transition:opacity .35s,transform .35s}#filmtekst.weg .in{opacity:0;transform:translateY(14px)}
#filmtekst .nr{font-family:MS,sans-serif;font-weight:700;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:#F7C948}
#filmtekst h2{margin:8px 0 14px;font-family:MS,sans-serif;font-size:31px;line-height:1.12;font-weight:800}
#filmtekst p{margin:0;font-size:20px;line-height:1.55;color:#C9D2EA}
#filmtekst .stip{position:absolute;bottom:34px;left:34px;display:flex;gap:7px}#filmtekst .stip i{width:26px;height:5px;border-radius:3px;background:rgba(255,255,255,.18)}#filmtekst .stip i.aan{background:#F28C28}
.filmlicht{outline:4px solid #F28C28!important;outline-offset:4px;border-radius:10px}\`; document.documentElement.appendChild(st);
 const d=document.createElement('div'); d.id='filmtekst'; d.className='weg'; d.innerHTML='<div class="logo"><img src="/huisstijl/logo/woordmerk-rekenen-licht.svg" alt=""></div><div class="in"></div><div class="stip"></div>'; document.documentElement.appendChild(d);
 if(window.__film) { d.querySelector('.in').innerHTML=window.__film; d.querySelector('.stip').innerHTML=window.__stip||''; d.classList.remove('weg') } })()`;
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:1600,height:900},recordVideo:{dir:'video',size:{width:1600,height:900}}});
  await c.route(/unsplash|script\.google|elevenlabs/,r=>r.abort());
  await c.addInitScript(()=>{ try{ window.speechSynthesis&&(window.speechSynthesis.speak=()=>{}) }catch(e){} });
  const p=await c.newPage(); const T0=Date.now();
  p.on('dialog',d=>d.accept()); p.on('pageerror',e=>console.log('ERR',e.message));
  const w=ms=>p.waitForTimeout(ms);
  const prep=async()=>{ await p.evaluate(CUR); await p.evaluate(TEKST); };
  const lees=t=>Math.max(3500, 1500+t.length*48);   // leestijd: ±16 tekens per seconde + rust
  const uitleg=async(nr,titel,tekst,extra=0)=>{ await p.evaluate(([nr,titel,tekst])=>{ const d=document.getElementById('filmtekst'); d.classList.add('weg');
      const k=(nr.match(/\d/)||[8])[0]*1; const stip=Array.from({length:8},(_,i)=>'<i class="'+(i<k?'aan':'')+'"></i>').join('');
      setTimeout(()=>{ window.__film=(nr?'<div class="nr">'+nr+'</div>':'')+'<h2>'+titel+'</h2><p>'+tekst+'</p>'; window.__stip=stip; d.querySelector('.in').innerHTML=window.__film; d.querySelector('.stip').innerHTML=stip; d.classList.remove('weg') },380) },[nr,titel,tekst]);
    await w(400); return lees(titel+tekst)+extra; };
  const weg=async()=>{ await p.evaluate(()=>{ document.getElementById('filmtekst').classList.add('weg'); window.__film='' }); await w(400) };
  const licht=async(sel,aan=true)=>p.evaluate(([s,a])=>{ document.querySelectorAll('.filmlicht').forEach(e=>e.classList.remove('filmlicht')); if(a){ const e=document.querySelector(s); if(e) e.classList.add('filmlicht') } },[sel,aan]);
  const muis=async(sel,klik=true)=>{ const el=p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); const bx=await el.boundingBox();
    await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2,{steps:24}); await w(220); if(klik){ await p.mouse.down(); await w(90); await p.mouse.up(); } await w(250); };
  const typ=async(sel,t,d=260)=>{ await muis(sel); await p.locator(sel).fill(''); for(const ch of t){ await p.keyboard.type(ch); await w(d) } };
  const scroll=async(y,ms=1000)=>{ await p.evaluate(([y,ms])=>new Promise(r=>{ const s=scrollY,t0=performance.now(); const f=t=>{ const a=Math.min(1,(t-t0)/ms), e=a<.5?2*a*a:1-Math.pow(-2*a+2,2)/2; scrollTo(0,s+(y-s)*e); a<1?requestAnimationFrame(f):r() }; requestAnimationFrame(f) }),[y,ms]) };
  const gaNaar=async(scherm,param)=>{ await p.evaluate(([s,pa])=>{ go(s,pa||{}); scrollTo(0,0) },[scherm,param]); await w(350) };
  const tijden=[]; const merk=t=>tijden.push([t,(Date.now()-T0)/1000]);

  // 0. titel: een kaart over de app heen, zodat het inloggen en klaarzetten niet in beeld komt (geen flits);
  // Overgang via donker: eerst verdwijnt de titeltekst (alleen het donkere vlak blijft), daarna komt de app op.
  // Zo staan titel en app nooit half door elkaar in beeld.
  const dekHtml=(html,zicht)=>`<div id="filmdek" style="pointer-events:none;position:fixed;inset:0;z-index:2147483647;background:#0C1D48;transition:opacity .8s ease;opacity:${zicht?1:0}"><iframe style="pointer-events:none;border:0;width:100%;height:100%;display:block;transition:opacity .5s ease;opacity:${zicht?1:0}" srcdoc="${html.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"></iframe></div>`;
  const begin=dekHtml(kaart('Zo werkt Rekenen op Niveau','Een korte uitleg voor ouders: hoe uw kind op het eigen niveau oefent, fouten herstelt en stap voor stap een niveau hoger komt.','Van groep 3 tot vwo'),true);
  await p.addInitScript(h=>{ if(window.top!==window) return; const zet=()=>{ if(document.getElementById('filmdek')||!document.documentElement) return; const t=document.createElement('template'); t.innerHTML=h; document.documentElement.appendChild(t.content.firstChild) }; zet(); document.addEventListener('DOMContentLoaded',zet) },begin);
  await p.goto(APP); await w(400); merk('begin'); const tBegin=Date.now();
  await p.evaluate(()=>{ try{localStorage.clear()}catch(e){} }); await p.evaluate(()=>go('pilotWelkom'));
  await p.fill('#pCode','DEMO6'); await p.fill('#pNaam','Noor'); await p.check('#pToe'); await p.click('#pStart'); await w(300); await prep();
  // 1. instaptoets
  let t0=Date.now(); let t=await uitleg('Stap 1','Een korte instaptoets','Uw kind begint met een instaptoets op het niveau van de eigen groep. Is een antwoord fout, dan volgt een makkelijkere opgave; na twee goede een moeilijkere.');
  await w(Math.max(0,5500-(Date.now()-tBegin))); await p.evaluate(()=>{ const d=document.getElementById('filmdek'); d.querySelector('iframe').style.opacity=0; setTimeout(()=>{ d.style.opacity=0; setTimeout(()=>d.remove(),900) },700) }); await w(1700); t0=Date.now();
  await w(1500); await muis('text=Start de instaptoets'); await prep(); await w(800);
  await licht('.top .chip'); await w(1800);
  // fout antwoord geven
  const fout=async()=>{ const v=await p.evaluate(()=>Q.it.vorm); if(v==='mc'){ const i=await p.evaluate(()=>{ const num=t=>{ const m=t.replace(/^\s*[A-D]\s*/,'').replace(/\./g,'').replace(',','.').match(/-?\d+(\.\d+)?/); return m?parseFloat(m[0]):NaN }; return [...document.querySelectorAll('#qbody .optie')].findIndex(x=>num(x.innerText)!==Number(Q.it.antw)) }); await muis(`#qbody .optie >> nth=${i}`) } else await typ('#antw','1') };
  await fout(); await muis('.gokknop'); await prep(); await w(600); await licht('.top .chip'); await w(Math.max(0,t-7000));
  await uitleg('Stap 1','Het niveau past zich aan','Na de fout springt de toets naar Niveau 3. Zo vindt de app in ongeveer twintig minuten precies het niveau waar uw kind staat.'); await w(5200); await licht('',false);

  // voortgang van een paar weken
  await p.evaluate(()=>{ SES=null; S.niv=4;S.max=4; S.diplomas={1:{tijd:Date.now()-60*864e5,score:88,poging:1},2:{tijd:Date.now()-40*864e5,score:85,poging:1},3:{tijd:Date.now()-20*864e5,score:82,poging:2}};
    for(const n of [1,2,3]) for(const l of LDS.filter(l=>l.niv===n)) S.ld[l.id]={b:90,n:6,tr:3,rij:3,frij:0,l:Date.now()-5*864e5,u:0};
    const lds=LDS.filter(l=>l.niv===4&&!l.opties); let i=0;
    for(const l of lds){ for(let k=0;k<6;k++){ try{ const it=maakItem(l.id,{trede:3,vorm:'open'}); const goed=((i++)%4)!==0; verwerk(it,{goed,zeker:true,gegeven:goed?String(it.antw):String(Math.round(Number(it.antw)*1.5)||'?'),juist:String(it.antw)}) }catch(e){} } }
    S.week[weekId()]=38*60; S.tijd=(S.tijd||0)+9*3600; bewaar(false) });

  // 2. dashboard
  await gaNaar('home'); await prep();
  t=await uitleg('Stap 2','Oefenen op het eigen niveau','Twaalf niveaus, van groep 3 tot vwo. Uw kind werkt aan zijn eigen niveau, niet aan dat van de klas. Per domein ziet het hoe ver het is.');
  await licht('.held .niv, .niveaustrook, .held [class*=niv]'); await w(2500); await licht('',false); await scroll(330,1400); await w(Math.max(0,t-4400)); await scroll(0,800);
  // niveaus
  await gaNaar('niveaus'); await prep();
  t=await uitleg('Stap 2','Niveau voor niveau groeien','De niveaus die al gehaald zijn, staan op een rij. Het volgende niveau gaat pas open als de toets van het huidige niveau gehaald is.');
  await w(1200); await scroll(420,1600); await w(Math.max(0,t-3500)); await scroll(0,700);

  // 3. oefenen: fout, hint, uitleg, spiegelvraag
  await gaNaar('home'); await p.evaluate(()=>{ startOefen({modus:'ld',ld:'B04.taxi'}); let it,i=0; do{ it=maakItem('B04.taxi',{trede:3,vorm:'open'}) }while(i++<500&&!(it.antw===27&&/feestje/.test(JSON.stringify(it))&&/€ 4 per/.test(JSON.stringify(it)))); toonItem(it) });
  await prep(); await p.evaluate(()=>{ window.naarSpiegel=function(){ const vorig=Q.it; let sp,i=0; do{ sp=spiegelVan(vorig) }while(i++<400&&!(sp.antw===40&&/€ 20 vast/.test(JSON.stringify(sp))&&/€ 5 per/.test(JSON.stringify(sp)))); Q={it:sp,keuze:null,klaar:false,vorigeFout:vorig.key}; go('quiz') } });
  t=await uitleg('Stap 3','Oefenen in korte rondes','Rondes van tien opgaven, met kale sommen en verhaalsommen. Bij elke opgave kiest uw kind: weet ik het zeker, of gok ik?');
  await w(2500); await typ('#antw','12',380); await w(Math.max(0,t-4500)); await muis('.zekerknop'); await w(300);
  t=await uitleg('Stap 3','Fout? Eerst een hint','Uw kind krijgt niet meteen het antwoord, maar een hint die past bij de denkfout. Daarna mag het nog één keer proberen.');
  await licht('#qfb .fb'); await w(t-1500); await licht('',false);
  await typ('#antw','19',380); await muis('.gokknop'); await prep();
  t=await uitleg('Stap 3','Daarna uitleg, stap voor stap','Lukt het weer niet, dan volgt een andere uitleg en de uitwerking stap voor stap.');
  const fb=await p.evaluate(()=>document.querySelector('.anders').getBoundingClientRect().top+scrollY); await scroll(fb-200,1400); await licht('.anders'); await w(t); await licht('',false);
  await muis('text=Probeer een spiegelvraag'); await prep(); await p.evaluate(()=>scrollTo(0,0));
  t=await uitleg('Stap 3','Meteen een herhalingsvraag','Direct daarna komt dezelfde soort som met andere getallen. Zo ziet uw kind zelf of het kwartje gevallen is.');
  await w(2600); await typ('#antw','40',420); await w(Math.max(0,t-4200)); await muis('.zekerknop'); await licht('#qfb .fb'); await w(2600); await licht('',false);

  // 4. foutenbank + herhaalplanning
  await gaNaar('fouten'); await prep();
  t=await uitleg('Stap 4','Fouten komen terug','Elke fout gaat naar de foutenbank. De som komt terug met andere getallen, tot uw kind hem twee keer achter elkaar goed heeft.');
  await w(1500); await scroll(260,1400); await w(Math.max(0,t-2900)); await scroll(0,600);
  await gaNaar('planning'); await prep();
  t=await uitleg('Stap 4','Herhalen op het juiste moment','Wat uw kind al beheerst, komt na 2 dagen, 1 week, 2 weken en 1 maand terug. Zo onthoudt uw kind het en gaat het rekenen steeds foutlozer.');
  await w(t);

  // 5. niveautoets
  await p.evaluate(()=>{ for(const l of LDS.filter(l=>l.niv===4)) S.ld[l.id]=Object.assign({},S.ld[l.id]||{},{b:86,n:8,tr:3,rij:2,frij:0,l:Date.now()-864e5}); bewaar(false) });
  await gaNaar('home'); await prep();
  t=await uitleg('Stap 5','Klaar voor de niveautoets','Staan alle vier de domeinen op 80%, dan gaat de toets voor dit niveau open. Uw kind ziet precies hoe dichtbij het is.');
  const rk=await p.evaluate(()=>{ const h=[...document.querySelectorAll('h3,.sectie,h2')].find(x=>/rekentoets/i.test(x.textContent)); return h?h.getBoundingClientRect().top+scrollY:0 });
  if(rk) await scroll(Math.max(0,rk-250),1400); await w(Math.max(0,t-1400));
  await gaNaar('toetsIntro',{niv:4}); await prep();
  t=await uitleg('Stap 5','Een echte toets','Een gemengde toets over alle domeinen, zonder hulp tussendoor. Gehaald bij 80% per domein; zit uw kind er net onder, dan volgen eerst een paar extra vragen.');
  await w(t);
  // uitslag: nog niet gehaald
  await p.evaluate(()=>{ const antw=Array.from({length:28},(_,i)=>({it:{dom:'G'},res:{goed:i%5!==0}})); SES={soort:'toets',niv:4,antw,ri:0,uitslag:{niveau:4,totaal:79,perDomein:{G:83,V:67,M:83,B:100},geslaagd:false,terug:['V'],verlengd:['V']}}; toonToetsUitslag(); scrollTo(0,0) });
  await prep();
  t=await uitleg('Stap 5','Nog niet gehaald? Gericht verder oefenen','Uw kind oefent dan alleen verder in de onderdelen die nog niet lukten, hier Verhoudingen. Daarna volgt een herkansing met alleen dat domein.');
  await w(t);
  await p.evaluate(()=>{ SES.uitslag={niveau:4,totaal:88,perDomein:{V:88},geslaagd:true,terug:[],verlengd:[]}; SES.antw=SES.antw.slice(0,8).map(a=>({it:a.it,res:{goed:true}})); toonToetsUitslag(); scrollTo(0,0) });
  await prep();
  t=await uitleg('Stap 5','Gehaald: een niveau hoger','Na de herkansing is het gelukt. Niveau 5 gaat open, en het oefenen begint weer op maat.');
  await w(t);

  // 6. oefentoetsen
  await p.evaluate(()=>{ S.diplomas[4]={tijd:Date.now(),score:88,poging:2}; S.niv=5; S.max=5; bewaar(false) });
  await gaNaar('oefentoets'); await prep();
  t=await uitleg('Stap 6','Oefentoetsen','Oefenen onder toetsomstandigheden: de doorstroomtoets van groep 8 en de rekentoetsen op 1F, 2F en 3F, met een toetsklok en een uitslag per domein.');
  await licht('#app .kaart'); await w(t); await licht('',false);

  // 7. ouders
  await p.evaluate(()=>{ S.niv=4; bewaar(false) }); await gaNaar('ouders'); await prep();
  t=await uitleg('Stap 7','Meekijken als ouder','Onder "Ouders" ziet u hoeveel uw kind oefent, wat goed gaat, wat nog moeite kost, en krijgt u een tip om thuis samen te doen.');
  await w(1500); await scroll(330,1600); await w(Math.max(0,t-3100)); await scroll(0,600);

  // 8. extra
  await gaNaar('home'); await p.evaluate(()=>{ startOefen({modus:'ld',ld:'G04.breukvan',niv:4}); let it=maakItem('G04.breukvan',{trede:3,vorm:'open'}); toonItem(it) }); await prep();
  try{ await muis('text=Model'); }catch(e){}
  t=await uitleg('En verder','Hulpmiddelen bij elke opgave','Een strook of getallenlijn om de som uit te tekenen, voorlezen voor kinderen die moeite hebben met lezen, en een rekenmachine alleen waar dat mag.');
  await w(t);
  await weg();
  merk('einde-app');
  // slot
  await p.evaluate(h=>{ const t=document.createElement('template'); t.innerHTML=h; const d=t.content.firstChild; document.documentElement.appendChild(d); requestAnimationFrame(()=>requestAnimationFrame(()=>{ d.style.opacity=1; setTimeout(()=>{ d.querySelector('iframe').style.opacity=1 },900) })) },dekHtml(kaart('Elke dag een beetje sterker','Op school of thuis, op computer, Chromebook of tablet. Zonder reclame en zonder tracking.','rekenenopniveau.nl'),false)); await w(6400);
  merk('einde');
  const pad=await p.video().path(); await c.close(); await b.close();
  fs.writeFileSync('tijden.json',JSON.stringify(tijden)); fs.renameSync(pad,'opname.webm'); console.log(tijden);
})();
