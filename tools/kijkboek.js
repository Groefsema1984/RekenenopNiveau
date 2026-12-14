// Rekenen op Niveau © 2026 Op Niveau. Kijkboek (ronde 7, Sander 14-12): per leerdoel één voorbeeld op één pagina, zodat een mens
// elk sjabloon kan nakijken: vraag met plaatje, goed antwoord, uitwerking en wat de stem voorleest. Automatische controles zien
// niet alles (de gemiddelde-fout van 14-12 kwam er langs); een mens ziet het wel.
// Start eerst een webserver op poort 8765, dan: node tools/kijkboek.js [uitvoer.html]
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
(async()=>{const uit=process.argv[2]||'kijkboek.html';const b=await chromium.launch();const p=await b.newPage();
await p.route(/supabase|google|unsplash|texttospeech/,r=>r.abort());await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(1500);
const rijen=await p.evaluate(()=>{const o=[];const lds=LDS.slice().sort((a,b)=>a.niv-b.niv||String(a.dom).localeCompare(b.dom)||a.id.localeCompare(b.id));
 for(const ld of lds){let it;try{it=maakItem(ld.id,{seed:7,trede:3,vorm:ld.opties?'mc':ld.koppel&&!ld.antw?'koppel':'open'})}catch(e){o.push({id:ld.id,niv:ld.niv,dom:ld.dom,naam:ld.naam,fout:String(e)});continue}
  let d=document.getElementById('qbody');if(d)d.remove();document.body.insertAdjacentHTML('beforeend','<div id="qbody">'+itemHtml(it)+'</div>');window.Q=Object.assign(window.Q||{},{it});
  let lees='';try{lees=voorleesTekst()}catch(e){lees='(fout: '+e+')'} const html=document.getElementById('qbody').innerHTML;document.getElementById('qbody').remove();
  let goed='';try{goed=it.opties?it.opties.filter(x=>x.goed).map(x=>x.t).join(' / '):it.paren?it.paren.map(x=>x[0]).join(' · '):it.antw!=null?antwTekst(ld,it.v,it.antw):''}catch(e){goed='?'}
  let uitw='';try{uitw=uitwerkingHtml(it)}catch(e){} if(!uitw){try{uitw=andersHtml(it)}catch(e){}}
  o.push({id:ld.id,niv:ld.niv,dom:ld.dom,sub:ld.sub,naam:ld.naam,html,goed,uitw,lees})} return o});
await b.close();
const css=['app-basis.css','huisstijl.css','app.css'].map(f=>{try{return fs.readFileSync(path.join(__dirname,'..','src',f),'utf8')}catch(e){return ''}}).join('\n');
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const DOMN={G:'Getallen',V:'Verhoudingen',M:'Meten en meetkunde',B:'Verbanden'};
let h=`<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kijkboek Rekenen op Niveau</title><style>${css}
body{background:#f6f4ef;padding:16px} .kb{max-width:900px;margin:0 auto} .kbitem{background:#fff;border-radius:12px;padding:16px;margin:14px 0;box-shadow:0 1px 3px #0002}
.kbkop{font:600 13px system-ui;color:#555;margin-bottom:8px} .kbmeta{display:grid;grid-template-columns:130px 1fr;gap:6px 12px;margin-top:12px;font:14px system-ui;border-top:1px solid #eee;padding-top:10px}
.kbmeta b{color:#333} .kblees{color:#444;font-style:italic} .kbitem button{pointer-events:none} h2.kbgroep{margin-top:32px}</style></head><body><div class="kb">
<h1>Kijkboek Rekenen op Niveau</h1><p>Per leerdoel één voorbeeld (${rijen.length} leerdoelen), gemaakt op ${new Date().toISOString().slice(0,10)}. Klopt de vraag, het goede antwoord en de uitwerking? Klopt wat de stem voorleest? Noteer het nummer van het leerdoel bij een fout.</p>`;
let g=null;
for(const r of rijen){ const groep=r.niv+2; if(groep!==g){ g=groep; h+=`<h2 class="kbgroep">${groep<=8?'Groep '+groep:'Voortgezet onderwijs, niveau '+r.niv}</h2>` }
 h+=`<div class="kbitem"><div class="kbkop">${esc(r.id)} · ${esc(DOMN[r.dom]||r.dom)} · ${esc(r.naam)}</div>${r.fout?'<p>Fout: '+esc(r.fout)+'</p>':r.html}
 <div class="kbmeta"><b>Goed antwoord</b><div>${r.goed||''}</div><b>Uitwerking</b><div>${r.uitw||'<i>geen</i>'}</div><b>Stem leest voor</b><div class="kblees">${esc(r.lees)}</div></div></div>` }
h+='</div></body></html>';fs.writeFileSync(uit,h);console.log('kijkboek:',rijen.length,'leerdoelen →',uit,(h.length/1e6).toFixed(1)+' MB')})();
