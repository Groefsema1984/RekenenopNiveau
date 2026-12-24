// ---------- rapporten: weekrapport voor de leerkracht, vierwekenrapport en ijkmomenten voor de schoolleiding ----------
// Gebouwd op het leerlingdossier (DOC.dossier) met de wekelijkse momentopnamen van de server (l.hist[maandag][vak] = [niveau, %, oefendagen]).
// Alleen leerlingnummers en getallen. "Download pdf" gebruikt de printfunctie van de browser (Opslaan als pdf).
const RAP={soort:'',week:'',bewerk:false};
const rNl=v=>v==null?'–':v.toFixed(1).replace('.',',');
const RAP_VAKKEN=[['rekenen','Rekenen','#d96f0e'],['taal','Taal','#1a9585'],['lezen','Begrijpend lezen','#7b55d6']];
const MAANDNAAM=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const rDag=w=>new Date(w+'T12:00:00Z');
const rIso=d=>d.toISOString().slice(0,10);
function rMaandag(d){ const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12)); x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7); return rIso(x) }
function rPlus(w,weken){ const d=rDag(w); d.setUTCDate(d.getUTCDate()+7*weken); return rIso(d) }
function rWeekNr(w){ const d=rDag(w); d.setUTCDate(d.getUTCDate()+3-(d.getUTCDay()+6)%7); const j=new Date(Date.UTC(d.getUTCFullYear(),0,4)); return 1+Math.round(((d-j)/864e5-3+(j.getUTCDay()+6)%7)/7) }
function rDatum(w,metJaar){ const d=rDag(w); return d.getUTCDate()+' '+MAANDNAAM[d.getUTCMonth()]+(metJaar?' '+d.getUTCFullYear():'') }
function rPeriode(van,tot){ const z=rPlus(tot,1), e=rDag(z); e.setUTCDate(e.getUTCDate()-1); return rDatum(van,false)+' t/m '+rDatum(rIso(e),true) }
const rNuWeek=()=>(DOC.dossier&&DOC.dossier.week)||rMaandag(new Date());
// de weken die het dashboard bij de server opvraagt: de laatste 13 maandagen (genoeg voor weekrapporten en drie blokken van vier weken)
function rapportWeken(){ const nu=rMaandag(new Date()); return Array.from({length:13},(_,i)=>rPlus(nu,-i)) }
// stand van een leerling in een vak op een week: niveau + deel op weg (4,37); Algemeen = gemiddelde van Rekenen, Taal, Begrijpend lezen
function rWaarde(l,wk,id){ const h=l.hist&&l.hist[wk]; if(!h) return null;
  if(id==='alg'){ const w=RAP_VAKKEN.map(([v])=>h[v]?grWaarde({n:h[v][0],p:h[v][1]}):null).filter(x=>x!=null); return w.length?w.reduce((a,b)=>a+b,0)/w.length:null }
  return h[id]?grWaarde({n:h[id][0],p:h[id][1]}):null }
function rOefendagen(l,wk){ const h=l.hist&&l.hist[wk]; return h?Math.max(0,...Object.values(h).map(x=>x[2]||0)):0 }
function rVakkenVan(ll){ return GR_VAKKEN.filter(([id])=>ll.some(l=>l.hist&&Object.keys(l.hist).some(w=>rWaarde(l,w,id)!=null))) }
const rGemOp=(ll,wk,id)=>grGem(ll.map(l=>rWaarde(l,wk,id)).filter(x=>x!=null));
const rOpNiv=(ll,wk,id)=>{ const m=ll.filter(l=>grVerwacht(l.klas)!=null&&rWaarde(l,wk,id)!=null); return m.length?Math.round(100*m.filter(l=>rWaarde(l,wk,id)>=grVerwacht(l.klas)).length/m.length):null };
const rGroei=(a,b)=>a==null||b==null?'':(b-a>=0.005?'+':b-a<=-0.005?'−':'±')+Math.abs(b-a).toFixed(2).replace('.',',');
const rGroeiPct=(a,b)=>a==null||b==null?'':(Math.round(100*(b-a))>0?'+':Math.round(100*(b-a))<0?'−':'±')+Math.abs(Math.round(100*(b-a)));

// ---------- lijngrafiek: gemiddeld niveau per week of per ijkmoment, één lijn per vak ----------
function rLijnSvg(punten,labels,series,ref){
  // punten: [{id, naam, kleur, w:[waarde|null per label]}]; ref = niveau dat bij de groep hoort (gestippeld)
  const W=640,H=230,L=34,R=150,T=12,B=30, alle=series.flatMap(s=>s.w).filter(x=>x!=null).concat(ref?[ref]:[]);
  if(!alle.length) return '<p class="zacht klein">Nog geen gegevens.</p>';
  let lo=Math.max(0,Math.floor(Math.min(...alle)-.3)), hi=Math.ceil(Math.max(...alle)+.3); if(hi-lo<2) hi=lo+2;
  const sx=i=>L+(W-L-R)*(labels.length<2?.5:i/(labels.length-1)), sy=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  let g=''; for(let v=lo;v<=hi;v++) g+=`<line x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--lijn)" stroke-width="1"/><text x="${L-8}" y="${sy(v)+4}" text-anchor="end" font-size="11" fill="var(--zacht)">${v}</text>`;
  labels.forEach((t,i)=>{ if(labels.length<=9||(labels.length-1-i)%2===0) g+=`<text x="${sx(i)}" y="${H-10}" text-anchor="${labels.length>1&&i===0?'start':labels.length>1&&i===labels.length-1?'end':'middle'}" font-size="11" fill="var(--zacht)">${esc(t)}</text>` });
  if(ref) g+=`<line x1="${L}" x2="${W-R}" y1="${sy(ref)}" y2="${sy(ref)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  const eind=[];
  series.forEach(s=>{ let d='',aan=false; s.w.forEach((v,i)=>{ if(v==null){ aan=false; return } d+=(aan?'L':'M')+sx(i).toFixed(1)+' '+sy(v).toFixed(1); aan=true });
    g+=`<path d="${d}" fill="none" stroke="${s.kleur}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.w.forEach((v,i)=>{ if(v!=null) g+=`<circle cx="${sx(i)}" cy="${sy(v)}" r="4" fill="${s.kleur}" stroke="var(--kaart)" stroke-width="2"><title>${esc(s.naam)} · ${esc(labels[i])}: niveau ${rNl(v)}</title></circle>` });
    const li=s.w.map((v,i)=>v!=null?i:-1).filter(i=>i>=0).pop(); if(li!=null&&li>=0) eind.push({y:sy(s.w[li]),t:s.naam+' '+rNl(s.w[li])}) });
  eind.sort((a,b)=>a.y-b.y); for(let i=1;i<eind.length;i++) if(eind[i].y-eind[i-1].y<14) eind[i].y=eind[i-1].y+14;
  eind.forEach(e=>{ g+=`<text x="${W-R+6}" y="${e.y+4}" font-size="11.5" font-weight="700" fill="var(--ink)">${esc(e.t)}</text>` });
  const leg=series.map(s=>`<span><i style="background:${s.kleur}"></i>${esc(s.naam)}</span>`).join('');
  return `<div class="rlegenda">${leg}${ref?'<span><i class="streep"></i>niveau van de groep</span>':''}</div><svg class="grafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gemiddeld niveau per vak">${g}</svg>` }
function rSeries(ll,weken){ return RAP_VAKKEN.map(([id,naam,kleur])=>({id,naam,kleur,w:weken.map(wk=>rGemOp(ll,wk,id))})).filter(s=>s.w.some(x=>x!=null)) }

// ---------- kaart in het dashboard: welke rapporten klaarstaan ----------
function rapportenKaartHtml(){
  const d=DOC.dossier; if(!d||!Array.isArray(d.leerlingen)||!d.leerlingen.some(l=>l.hist)) return '';
  const nu=rNuWeek(), leiding=DOC.data&&(DOC.data.rol==='kwaliteit'||DOC.data.demo);
  const wkKnop=w=>`<button class="knop zacht klein" onclick="rapportOpen('week','${w}')">${w===nu?'Deze week (week '+rWeekNr(w)+')':'Week '+rWeekNr(w)+' · '+rDatum(w)}</button>`;
  const blok=i=>{ const e=rPlus(nu,-4*i), b=rPlus(e,-3); return `<button class="knop zacht klein" onclick="rapportOpen('vier','${e}')">Week ${rWeekNr(b)} t/m ${rWeekNr(e)}${i===0?' (tot nu)':''}</button>` };
  const ijk=(d.ijkmomenten||[]).map(m=>`<span class="chip zacht">${esc(m.titel)} · ${esc(rDatum(m.datum,true))}</span>`).join(' ');
  return `<div class="kaart rapportkaart"><h3>Rapporten om te printen of als pdf te bewaren</h3>
    <p class="klein zacht">Elke maandag staat het rapport van de afgelopen week klaar. Alleen leerlingnummers: koppel ze aan uw eigen naamlijst.</p>
    <div class="rknoppen"><b>Weekrapport${DOC.klas?' '+esc(DOC.klas):' per groep'}</b>${[0,1,2,3].map(i=>wkKnop(rPlus(nu,-i))).join('')}</div>
    ${leiding?`<div class="rknoppen"><b>Rapport per vier weken voor de schoolleiding</b>${[0,1,2].map(blok).join('')}</div>
    <div class="rknoppen"><b>IJkmomenten</b>${ijk||'<span class="zacht klein">nog geen</span>'} <button class="knop zacht klein" onclick="rapportOpen('ijk','')">Rapport ijkmomenten</button>${DOC.data.rol==='kwaliteit'||DOC.data.demo?`<button class="knop zacht klein" onclick="RAP.bewerk=!RAP.bewerk;go('docent')">${RAP.bewerk?'Sluiten':'Instellen'}</button>`:''}</div>
    ${RAP.bewerk?ijkInstellenHtml():''}`:''}
  </div>` }
function rapportOpen(soort,week){ RAP.soort=soort; RAP.week=week; go('rapport'); scrollTo(0,0) }

// ---------- ijkmomenten instellen (schoolleiding) ----------
function ijkInstellenHtml(){
  const lijst=(DOC.dossier.ijkmomenten||[]).concat([{titel:'',datum:''}]).slice(0,8);
  return `<div class="ijkinstel"><p class="klein zacht">Kies de momenten waarop u de groepen wilt vergelijken, bijvoorbeeld rond uw eigen toetsmomenten. Hooguit acht. Een leeg vak telt niet mee.</p>
    ${lijst.map((m,i)=>`<div class="ijkrij"><input class="ijkt" maxlength="40" placeholder="Bijv. Na de herfstvakantie" value="${esc(m.titel)}" aria-label="Naam ijkmoment ${i+1}"><input class="ijkd" type="date" value="${esc(m.datum)}" aria-label="Datum ijkmoment ${i+1}"></div>`).join('')}
    <div class="voet" style="justify-content:flex-start;margin-top:8px"><button class="knop klein" onclick="ijkOpslaan()">Opslaan</button><button class="knop zacht klein" onclick="ijkRij()">Moment erbij</button></div></div>` }
function ijkRij(){ const r=[...document.querySelectorAll('.ijkrij')]; if(r.length>=8) return; const n=r[r.length-1].cloneNode(true); n.querySelectorAll('input').forEach(i=>i.value=''); r[r.length-1].after(n) }
async function ijkOpslaan(){
  const lijst=[...document.querySelectorAll('.ijkrij')].map(r=>({titel:r.querySelector('.ijkt').value.trim(),datum:r.querySelector('.ijkd').value})).filter(m=>m.titel&&m.datum);
  if(DOC.data.demo){ DOC.dossier.ijkmomenten=lijst.sort((a,b)=>a.datum.localeCompare(b.datum)); demoHist(DOC.dossier); RAP.bewerk=false; go('docent'); return }
  try{ const j=await api('ijkmomenten',{docentcode:DOC.code,ijkmomenten:lijst}); DOC.dossier.ijkmomenten=j.ijkmomenten; RAP.bewerk=false; await laadDossier(); go('docent') }catch(e){ melding(esc(e.message)) }
}


// ---------- actie voor de les: een instructiegroepje per groep en wie sterk groeit ----------
// Onderzoek (o.a. Knoop-van Campen & Molenaar 2020; meta-analyse datagebruik 2025): data helpt pas als de leraar er in de les
// iets mee doet. Daarom eindigt elk overzicht met één concrete actie: een groepje leerlingnummers met dezelfde denkfout + een tip.
function rNummerVan(id){ const l=((DOC.data&&DOC.data.leerlingen)||[]).find(x=>x['Leerling-ID']===id); if(!l) return null;
  return l.Nummer!=null&&l.Nummer!==''?+l.Nummer:+String(l['Leerling-ID']).replace(/\D/g,'').slice(-2)||null }
function rKlasVan(id){ const l=((DOC.data&&DOC.data.leerlingen)||[]).find(x=>x['Leerling-ID']===id); return l?l.Klas:null }
function rGroepje(k,bron){
  // denkfouten van de laatste weken (alleen Rekenen meet die nu), beperkt tot de leerlingen van deze groep
  const m=(bron||(DOC.data&&DOC.data.topmisc)||[]).map(t=>Object.assign({},t,{wie:(t.wie||[]).filter(w=>rKlasVan(w.id)===k)})).filter(t=>t.wie.length>=2);
  if(!m.length) return null;
  const beste=m.find(t=>t.wie.length>=3&&t.wie.length<=6)||m[0];
  return {naam:beste.naam,ids:beste.wie.slice(0,6).map(w=>w.id),nummers:beste.wie.slice(0,6).map(w=>rNummerVan(w.id)).filter(n=>n!=null).sort((a,b)=>a-b),meer:Math.max(0,beste.wie.length-6),tip:typeof misTip==='function'?misTip(beste.naam):'',kd:rKdDenkfout(beste)} }
// "Werkte het?": het groepje dat vorige week uit de denkfouten volgde, en hoeveel van die leerlingen de fout deze week nog maakten.
// Alleen voor de lopende week (de server geeft de denkfouten van vorige week en deze week). Geen opslag nodig: het voorstel is
// steeds opnieuw uit dezelfde gegevens af te leiden.
function rWerkteHet(k,ll,wk){
  const w=DOC.data&&DOC.data.topmiscWeken; if(!w||w.week!==wk) return null;
  const gr=rGroepje(k,w.vorige); if(!gr||!gr.ids.length) return null;
  const nu=(w.deze||[]).find(t=>t.naam===gr.naam), nog=new Set(nu?(nu.wie||[]).map(x=>x.id):[]);
  const vorig=rPlus(wk,-1), oefende=id=>{ const nr=rNummerVan(id), l=ll.find(x=>x.nummer===nr&&x.klas===k); return l?rOefendagen(l,wk)-rOefendagen(l,vorig)>0:null };
  const r=gr.ids.map(id=>({nr:rNummerVan(id),nog:nog.has(id),oef:oefende(id)})).filter(x=>x.nr!=null).sort((a,b)=>a.nr-b.nr);
  return {naam:gr.naam,alle:r,nog:r.filter(x=>x.nog),stil:r.filter(x=>!x.nog&&x.oef===false)} }
function rWerkteHetHtml(k,ll,wk){
  const w=rWerkteHet(k,ll,wk); if(!w) return '';
  const n=w.alle.length, m=w.nog.length;
  return `<p class="rwerkte"><b>Werkte het?</b> Vorige week was het voorstel: leerlingnummers ${w.alle.map(x=>x.nr).join(', ')} · denkfout <b>${esc(w.naam)}</b>. `+
    (m?`Deze week ${m===1?'maakte':'maakten'} ${m} van de ${n} deze fout nog (${w.nog.map(x=>x.nr).join(', ')}).`:`Deze week maakte geen van de ${n} deze fout meer.`)+
    (w.stil.length?` Let op: ${w.stil.map(x=>x.nr).join(', ')} ${w.stil.length===1?'heeft':'hebben'} deze week niet geoefend, dus daar zegt het nog niets over.`:'')+
    ` Of het aan de instructie lag, kunt u zelf het best beoordelen.</p>` }
function rSterk(ll,van,tot){
  const g=ll.map(l=>({l,g:rWaarde(l,tot,'alg')!=null&&rWaarde(l,van,'alg')!=null?rWaarde(l,tot,'alg')-rWaarde(l,van,'alg'):null})).filter(x=>x.g!=null);
  if(!g.length) return []; const s=g.map(x=>x.g).sort((a,b)=>a-b), med=s[Math.floor(s.length/2)];
  return g.filter(x=>x.g>=Math.max(.03,1.5*med)).sort((a,b)=>b.g-a.g).slice(0,6).map(x=>x.l) }
// ---------- kerndoelen en referentieniveau (KERNDOELEN uit src/kerndoelen.js) ----------
const RKD_VAKKEN=[['rekenen','Rekenen'],['taal','Taal']];
function rKdVan(vak,niv){ const k=typeof KERNDOELEN!=='undefined'&&KERNDOELEN[vak]; return k&&niv?k.niv[Math.max(1,Math.min(12,Math.round(niv)))]||null:null }
// Kerndoelcode met leergebied ervoor (RW-PO-10A, NL-PO-3B). Codes met een eigen leergebied (BU-, DG-, MM-) blijven zo; koppeling.json blijft ongewijzigd.
const RKD_PREFIX={rekenen:'RW',taal:'NL',nederlands:'NL','begrijpend-lezen':'NL',lezen:'NL',natuur:'NT','natuur en techniek':'NT',engels:'EN'};
function rKdCode(vak,c){ c=String(c); if(/^(BU|DG|MM|NL|RW|NT|EN)-/.test(c)) return c; const p=RKD_PREFIX[vak]; return p?p+'-'+c:c }
function rKdCodes(codes,vak){ return codes.map(c=>`<span class="rkd">${esc(rKdCode(vak,c))}</span>`).join(' ') }
// Per vak: kerndoelen en referentieniveau op groepsniveau, en hoeveel leerlingen op of boven dat niveau zitten.
function rKerndoelenHtml(k,ll,wk){
  const verw=grVerwacht(k); if(verw==null) return '';
  const rij=RKD_VAKKEN.map(([id,naam])=>{ const kd=rKdVan(id,verw); if(!kd||!ll.some(l=>rWaarde(l,wk,id)!=null)) return '';
    const op=rOpNiv(ll,wk,id);
    return `<tr><td><b>${esc(naam)}</b></td><td>${kd.kd.length?rKdCodes(kd.kd,id):'<span class="zacht">examenprogramma</span>'}</td><td>${esc(kd.ref[0]||'')}</td><td>${op!=null?op+'%':'–'}</td></tr>` }).join('');
  if(!rij) return '';
  return `<div class="kaart rkerndoelen"><h3>Kerndoelen en referentieniveau (groep ${grGroep(k)})</h3>
    <table class="rtabel"><thead><tr><th>Vak</th><th>Kerndoelen op dit niveau</th><th>Referentieniveau</th><th>Op of boven groepsniveau</th></tr></thead><tbody>${rij}</tbody></table>
    <p class="klein zacht rkduitleg">${RKD_VAKKEN.map(([id,naam])=>rKdVan(id,verw)?`${esc(naam)}: `+(rKdVan(id,verw).kd.map(c=>{ const t=KERNDOELEN[id].kerndoelen[c]; return t?`<b>${esc(rKdCode(id,c))}</b> ${esc(t)}`:'' }).filter(Boolean).join(' · ')):'').filter(Boolean).join('<br>')}</p>
    <p class="klein zacht">"Op of boven groepsniveau": het deel van de leerlingen dat in Op Niveau op of boven het niveau van de groep oefent. Dat is geen behaald referentieniveau; dat meet de doorstroomtoets. Kerndoelen Nederlands en rekenen-wiskunde volgens het Besluit vernieuwde kerndoelen (Staatsblad 2026, 198). Begrijpend lezen valt onder de kerndoelen Nederlands; de koppeling per tekst volgt nog.</p></div>` }
// Schoolleiding: per groep het referentieniveau en hoeveel leerlingen op of boven groepsniveau zitten.
function rKdSchoolHtml(klassen,ll,wk){
  const vk=RKD_VAKKEN.filter(([id])=>ll.some(l=>rWaarde(l,wk,id)!=null)); if(!vk.length||typeof KERNDOELEN==='undefined') return '';
  const rij=k=>{ const v=grVerwacht(k), m=ll.filter(l=>l.klas===k); if(v==null) return '';
    return `<tr><td><b>${esc(k)}</b></td>${vk.map(([id])=>{ const kd=rKdVan(id,v), op=rOpNiv(m,wk,id); return `<td>${kd?esc(kd.ref[0]||''):'–'}</td><td>${op!=null?op+'%':'–'}</td>` }).join('')}</tr>` };
  return `<div class="kaart tabelwrap rkerndoelen"><h3>Referentieniveaus per groep</h3><table class="rtabel"><thead><tr><th rowspan="2">Groep</th>${vk.map(([,n])=>`<th colspan="2">${esc(n)}</th>`).join('')}</tr><tr>${vk.map(()=>'<th>Werkt aan</th><th>Op of boven groepsniveau</th>').join('')}</tr></thead><tbody>${klassen.map(rij).join('')}</tbody></table>
    <p class="klein zacht">"Werkt aan": het referentieniveau dat bij de stof van deze groep hoort. Rekenen streeft in groep 8 naar 1S, Taal naar 2F. "Op of boven groepsniveau" is geen behaald referentieniveau; dat meet de doorstroomtoets. Bron: Besluit vernieuwde kerndoelen (Staatsblad 2026, 198) en de referentieniveaus.</p></div>` }
// Kerndoelenkaart per school (kerndoelen-advies 24-12): per kerndoel en per groep hoeveel leerlingen er dit schooljaar
// minstens één leerdoel van oefenden, over alle apps. Invoer: het antwoord van de server-actie 'kerndoelkaart'.
// De server telt alleen per groep en verbergt kleine aantallen: 'w' = minder dan 5, 'b' = bijna allemaal (op minder dan 5 na).
function kdCel(v,g){ if(g.klein) return '<td class="zacht">–</td>';
  if(v==='w') return '<td>minder dan 5</td>'; if(v==='b') return '<td><b>bijna allemaal</b></td>';
  return `<td>${+v>0?`<b>${+v}</b> van ${+g.totaal}`:'<span class="zacht">0</span>'}</td>` }
function kdKaartHtml(k){
  if(!k||!k.kerndoelen||!Array.isArray(k.groepen)||!k.groepen.length) return '';
  const lg=k.leergebieden||{}, wet=k.wet||[], gr=k.groepen;
  // basisschool: alleen po-kerndoelen; vo-school: alleen vo-kerndoelen; beide soorten groepen: allebei
  const po=gr.some(g=>/^groep\s*\d/i.test(String(g.groep||g.naam||''))), vo=gr.some(g=>!/^groep\s*\d/i.test(String(g.groep||g.naam||'')));
  const codes=Object.keys(k.kerndoelen).filter(c=>(po&&c.includes('-PO-'))||(vo&&c.includes('-VO-')));
  const kop=`<tr><th>Kerndoel</th>${gr.map(g=>`<th>${esc(g.naam)}${g.klein?'<br><span class="klein zacht">minder dan 5 leerlingen</span>':`<br><span class="klein zacht">${+g.totaal} leerlingen</span>`}</th>`).join('')}</tr>`;
  const blok=Object.keys(lg).map(l=>{ const eigen=codes.filter(c=>c.startsWith(l+'-')); if(!eigen.length) return '';
    const st=wet.includes(l)?'wet sinds 1-8-2026':'conceptkerndoelen (SLO 2025), beoogd vanaf 1-8-2027';
    return `<tr class="kdlg"><th colspan="${gr.length+1}">${esc(lg[l])} <span class="klein zacht">${esc(st)}</span></th></tr>`+eigen.map(c=>{ const x=k.kerndoelen[c], code=c.replace(/^[A-Z]{2}-/,'').replace('-',' ');
      if(!x.ld) return `<tr class="zacht"><td><b>${esc(code)}</b> ${esc(x.t)}<br><span class="klein">nog niet in Op Niveau</span></td>${gr.map(()=>'<td>–</td>').join('')}</tr>`;
      return `<tr><td><b>${esc(code)}</b> ${esc(x.t)}<br><span class="klein zacht">${+x.ld} ${+x.ld===1?'leerdoel':'leerdoelen'} in Op Niveau</span></td>${gr.map(g=>kdCel(g.cel&&g.cel[c],g)).join('')}</tr>` }).join('') }).join('');
  return `<div class="kaart tabelwrap kdkaart"><h3>Kerndoelenkaart</h3>
    <p class="klein zacht">Per kerndoel: hoeveel leerlingen van de groep er sinds ${esc(String(k.sinds||'').split('-').reverse().map(x=>String(+x)).join('-'))} minstens één leerdoel van oefenden, in alle vakken van Op Niveau samen. Alleen opgeteld per groep, zonder namen. Kleine aantallen staan er niet als getal.</p>
    <table class="rtabel"><thead>${kop}</thead><tbody>${blok}</tbody></table>
    <p class="klein zacht">Gekoppeld aan de conceptkerndoelen (SLO 2025); de nummers volgen de AMvB. Nederlands en rekenen-wiskunde zijn sinds 1-8-2026 wet. Geteld: ${esc((k.apps||[]).join(', '))}. Verkeer, Begrijpend Lezen en Typen tellen nog niet mee.</p></div>` }
// Kerndoelen bij een denkfout (alleen Rekenen): codes van de leerdoelen waar de denkfout bij voorkomt.
function rKdDenkfout(t){ const m=typeof KERNDOELEN!=='undefined'&&KERNDOELEN.rekenen&&KERNDOELEN.rekenen.ld; if(!m||!t||!t.leerdoelen) return [];
  return [...new Set(t.leerdoelen.flatMap(x=>m[x]||[]))].sort((a,b)=>a.localeCompare(b,'nl',{numeric:true})) }
function rActieHtml(k,ll,van,tot){
  const gr=rGroepje(k), sterk=rSterk(ll,van,tot), verw=grVerwacht(k);
  const onder=ll.filter(l=>verw!=null&&RAP_VAKKEN.filter(([id])=>{ const w=rWaarde(l,tot,id); return w!=null&&w<verw }).length>=2);
  const zwak=!gr&&onder.length?onder.filter(l=>!sterk.includes(l)).slice(0,6):[];
  return `<div class="kaart ractie"><h3>Actie voor deze week</h3>${rWerkteHetHtml(k,ll,tot)}
    ${gr?`<p><b>Instructiegroepje:</b> leerlingnummers ${gr.nummers.join(', ')}${gr.meer?` en nog ${gr.meer}`:''} · denkfout <b>${esc(gr.naam)}</b> (Rekenen${gr.kd&&gr.kd.length?', kerndoel '+gr.kd.map(c=>rKdCode('rekenen',c)).join(', '):''}).</p>${gr.tip?`<p class="klein">Tip: ${esc(gr.tip)}</p>`:''}`
      :zwak.length?`<p><b>Extra instructie:</b> leerlingnummers ${zwak.map(l=>l.nummer).join(', ')}. Ze zitten in twee of meer vakken onder groepsniveau en groeien niet sneller dan de groep.</p>`
      :'<p>Geen groepje nodig: er is geen denkfout die bij meerdere leerlingen terugkomt.</p>'}
    ${sterk.length?`<p><b>Sterke groei</b> <span class="rplus">+</span> leerlingnummers ${sterk.map(l=>l.nummer+(onder.includes(l)?' (nog onder groepsniveau, maar haalt in)':'')).join(', ')}. Geef deze leerlingen een compliment.</p>`:''}
  </div>` }
// ---------- het rapport zelf ----------
SCHERMEN.rapport=function(){
  if(!DOC.dossier||!RAP.soort) return SCHERMEN.docent();
  const school=(DOC.data&&DOC.data.pilot&&DOC.data.pilot.school)||'';
  const inhoud=RAP.soort==='week'?weekrapportHtml(school):RAP.soort==='vier'?vierwekenHtml(school):ijkrapportHtml(school);
  return `<div class="wrap rapportwrap"><div class="top geenprint"><button class="knop zacht klein" onclick="go('docent')">← Terug naar het dashboard</button><button class="knop klein" onclick="window.print()">Download pdf</button><span class="klein zacht">Kies bij printen "Opslaan als pdf" om het bestand te bewaren.</span></div>${inhoud}</div>` };
function rKop(titel,sub,school){ return `<div class="rkop"><div><div class="eyebrow">${esc(school||'Op Niveau')}</div><h1>${esc(titel)}</h1><p>${sub}</p></div><div class="rlogo">Op Niveau</div></div>` }
function rVoet(){ return `<p class="rvoet">Gemaakt op ${rDatum(rIso(new Date()),true)} met Op Niveau. Alleen leerlingnummers en getallen: Op Niveau bewaart geen namen. Niveau 4,5 = niveau 4 en halverwege op weg naar niveau 5. Groep 3 hoort bij niveau 1, groep 8 bij niveau 6.</p>` }
function rTegels(ll,van,tot,vk,groeiTekst){ return `<div class="statstrook grtegels">${vk.map(([id,naam])=>{ const a=rGemOp(ll,van,id), b=rGemOp(ll,tot,id), op=rOpNiv(ll,tot,id);
  return `<div><small>${esc(naam)}</small><span class="getal">${rNl(b)}</span><span class="klein ${b!=null&&a!=null&&b-a>0?'goedtekst':'zacht'}">${b!=null&&a!=null?rGroei(a,b)+' '+groeiTekst:''}</span><span class="klein zacht">${op!=null?op+'% op of boven groepsniveau':''}</span></div>` }).join('')}</div>` }

function weekrapportHtml(school){
  const d=DOC.dossier, wk=RAP.week, vorig=rPlus(wk,-1), weken=Array.from({length:8},(_,i)=>rPlus(wk,i-7));
  const klassen=(DOC.klas?[DOC.klas]:d.klassen).filter(k=>d.leerlingen.some(l=>l.klas===k));
  return klassen.map(k=>{ const ll=d.leerlingen.filter(l=>l.klas===k).sort((a,b)=>a.nummer-b.nummer), vk=rVakkenVan(ll), alleVk=DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.hist&&l.hist[wk]&&l.hist[wk][id]));
    const sterk=rSterk(ll,vorig,wk), verw=grVerwacht(k), niet=ll.filter(l=>rOefendagen(l,wk)-rOefendagen(l,vorig)<=0), onder=ll.filter(l=>verw!=null&&RAP_VAKKEN.filter(([id])=>{ const w=rWaarde(l,wk,id); return w!=null&&w<verw }).length>=2);
    const cel=(l,id)=>{ const b=l.hist&&l.hist[wk]&&l.hist[wk][id]; if(!b) return '<td class="zacht">–</td>'; const a=rWaarde(l,vorig,id), w=rWaarde(l,wk,id), g=rGroeiPct(a,w);
      return `<td><b>${b[0]}</b> <span class="zacht">${b[0]<12?b[1]+'%':''}</span>${g&&g!=='±0'?` <span class="rgroei ${g[0]==='+'?'plus':'min'}">${g}</span>`:''}</td>` };
    return `<section class="rapportblad">${rKop('Weekrapport '+k,'Week '+rWeekNr(wk)+' · '+rPeriode(wk,wk),school)}
      ${rTegels(ll,vorig,wk,vk,'deze week')}
      ${rActieHtml(k,ll,vorig,wk)}
      ${rKerndoelenHtml(k,ll,wk)}
      <div class="kaart"><h3>Gemiddeld niveau per week</h3>${rLijnSvg(null,weken.map(w=>'wk '+rWeekNr(w)),rSeries(ll,weken),verw)}</div>
      <div class="rtwee"><div class="kaart"><h3>Niet geoefend deze week</h3><p>${niet.length?'Leerlingnummers '+niet.map(l=>l.nummer).join(', '):'Iedereen heeft geoefend.'}</p></div>
      <div class="kaart"><h3>Onder groepsniveau in twee of meer vakken</h3><p>${onder.length?'Leerlingnummers '+onder.map(l=>l.nummer).join(', '):'Geen leerlingen.'}</p></div></div>
      <div class="kaart tabelwrap"><table class="rtabel"><thead><tr><th>Nr</th>${alleVk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Oefendagen deze week</th></tr></thead><tbody>
      ${ll.map(l=>`<tr><td><b>${l.nummer}</b>${sterk.includes(l)?' <span class="rplus" title="Sterke groei deze week">+</span>':''}</td>${alleVk.map(([id])=>cel(l,id)).join('')}<td>${Math.max(0,rOefendagen(l,wk)-rOefendagen(l,vorig))}</td></tr>`).join('')}</tbody></table>
      <p class="klein zacht">Per vak: niveau, procent op weg naar het volgende niveau en (in kleur) hoeveel procent de leerling deze week is opgeschoten. Een + bij het nummer: sterke groei deze week.</p></div>
      ${rVoet()}</section>` }).join('') }

function vierwekenHtml(school){
  const d=DOC.dossier, eind=RAP.week, begin=rPlus(eind,-4), weken=Array.from({length:12},(_,i)=>rPlus(eind,i-11)), ll=d.leerlingen, vk=rVakkenVan(ll);
  const klassen=d.klassen.filter(k=>ll.some(l=>l.klas===k)).sort((a,b)=>grGroep(a)-grGroep(b)||a.localeCompare(b)), max=Math.max(6,...klassen.map(k=>(grVerwacht(k)||0)+2));
  const panelen=vk.map(([id,naam])=>`<div class="kaart grpaneel"><h3>${esc(naam)}</h3>${grPerGroepSvg(klassen.map(k=>{ const m=ll.filter(l=>l.klas===k); return {naam:k,gem:rGemOp(m,eind,id),n:m.filter(l=>rWaarde(l,eind,id)!=null).length,verw:grVerwacht(k),op:rOpNiv(m,eind,id)} }),max)}</div>`).join('');
  const rij=k=>{ const m=ll.filter(l=>l.klas===k), od=grGem(m.map(l=>rOefendagen(l,eind)-rOefendagen(l,begin)));
    return `<tr><td><b>${esc(k)}</b></td><td>${m.length}</td>${vk.map(([id])=>{ const a=rGemOp(m,begin,id), b=rGemOp(m,eind,id); return `<td>${b!=null?'<b>'+rNl(b)+'</b>':'–'} ${a!=null&&b!=null?`<span class="rgroei ${b-a>0?'plus':'min'}">${rGroei(a,b)}</span>`:''}</td>` }).join('')}<td>${rOpNiv(m,eind,'alg')!=null?rOpNiv(m,eind,'alg')+'%':'–'}</td><td>${od!=null?nl(od,1):'–'}</td></tr>` };
  return `<section class="rapportblad">${rKop('Rapport per vier weken voor de schoolleiding','Week '+rWeekNr(rPlus(begin,1))+' t/m '+rWeekNr(eind)+' · '+rPeriode(rPlus(begin,1),eind),school)}
    ${rTegels(ll,begin,eind,vk,'in vier weken')}
    <div class="kaart"><h3>Gemiddeld niveau van de school per week</h3>${rLijnSvg(null,weken.map(w=>'wk '+rWeekNr(w)),rSeries(ll,weken),null)}</div>
    <div class="kaart tabelwrap"><h3>Per groep</h3><table class="rtabel"><thead><tr><th>Groep</th><th>Leerlingen</th>${vk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Op groepsniveau</th><th>Oefendagen per leerling</th></tr></thead><tbody>${klassen.map(rij).join('')}</tbody></table>
    <p class="klein zacht">Gemiddeld niveau aan het eind van de periode en (in kleur) de groei in deze vier weken. "Op groepsniveau" gaat over Algemeen: het gemiddelde van Rekenen, Taal en Begrijpend lezen.</p></div>
    ${rKdSchoolHtml(klassen,ll,eind)}
    <div class="grpanelen">${panelen}</div>${rVoet()}</section>` }

function ijkrapportHtml(school){
  const d=DOC.dossier, nu=rNuWeek(), ll=d.leerlingen, ijk=(d.ijkmomenten||[]).map(m=>Object.assign({wk:rMaandag(rDag(m.datum))},m)), voorbij=ijk.filter(m=>m.wk<=nu), vk=rVakkenVan(ll);
  const klassen=d.klassen.filter(k=>ll.some(l=>l.klas===k)).sort((a,b)=>grGroep(a)-grGroep(b)||a.localeCompare(b));
  const tabel=(id,naam)=>`<div class="kaart tabelwrap"><h3>${esc(naam)}</h3><table class="rtabel"><thead><tr><th>Groep</th>${ijk.map(m=>`<th>${esc(m.titel)}<br><span class="zacht">${esc(rDatum(m.datum))}</span></th>`).join('')}<th>Groei</th></tr></thead><tbody>
    ${klassen.map(k=>{ const m=ll.filter(l=>l.klas===k), w=ijk.map(x=>x.wk<=nu?rGemOp(m,x.wk,id):null), eerste=w.find(x=>x!=null), laatste=w.filter(x=>x!=null).pop();
      return `<tr><td><b>${esc(k)}</b></td>${w.map((v,i)=>`<td>${ijk[i].wk>nu?'<span class="zacht">nog niet</span>':v!=null?rNl(v):'–'}</td>`).join('')}<td>${eerste!=null&&laatste!=null&&w.filter(x=>x!=null).length>1?`<span class="rgroei ${laatste-eerste>0?'plus':'min'}">${rGroei(eerste,laatste)}</span>`:'–'}</td></tr>` }).join('')}</tbody></table></div>`;
  return `<section class="rapportblad">${rKop('Rapport ijkmomenten','Schooljaar '+(ijk.length?rDag(ijk[0].datum).getUTCFullYear()+'-'+(rDag(ijk[0].datum).getUTCFullYear()+1):'')+' · '+voorbij.length+' van de '+ijk.length+' momenten voorbij',school)}
    <div class="kaart"><h3>Gemiddeld niveau van de school per ijkmoment</h3>${voorbij.length?rLijnSvg(null,voorbij.map(m=>m.titel),rSeries(ll,voorbij.map(m=>m.wk)),null):'<p class="zacht">Het eerste ijkmoment moet nog komen.</p>'}</div>
    ${vk.map(([id,naam])=>tabel(id,naam)).join('')}
    <p class="klein zacht">Per ijkmoment de stand aan het eind van die week. Groei = verschil tussen het eerste en het laatste ijkmoment dat voorbij is.</p>${rVoet()}</section>` }

// ---------- demo: verzonnen geschiedenis per week ----------
function demoHist(dos){
  let z=7; const rnd=()=>(z=(z*9301+49297)%233280)/233280, nu=rMaandag(new Date());
  if(!dos.ijkmomenten||!dos.ijkmomenten.length){ const j=new Date().getMonth()>=7?new Date().getFullYear():new Date().getFullYear()-1;
    dos.ijkmomenten=[{titel:'Begin schooljaar',datum:j+'-09-15'},{titel:'Na de herfstvakantie',datum:j+'-11-02'},{titel:'Midden schooljaar',datum:(j+1)+'-02-01'},{titel:'Eind schooljaar',datum:(j+1)+'-06-15'}] }
  dos.week=nu; const weken=rapportWeken().concat(dos.ijkmomenten.map(m=>rMaandag(rDag(m.datum))).filter(w=>w<=nu));
  dos.leerlingen.forEach(l=>{ l.hist={}; const tempo={}; Object.keys(l.vakken).forEach(v=>tempo[v]=.008+Math.pow(rnd(),2)*.11);
    weken.forEach(wk=>{ const terug=Math.round((rDag(nu)-rDag(wk))/6048e5), h={};
      Object.entries(l.vakken).forEach(([v,x])=>{ const w=Math.max(1,x.n+x.p/100-tempo[v]*terug); h[v]=[Math.floor(w),Math.min(99,Math.round(100*(w-Math.floor(w)))),Math.max(0,x.od-Math.round(terug*(1.5+rnd())))] });
      l.hist[wk]=h }) });
  return dos }
