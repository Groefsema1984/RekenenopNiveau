// ===== Werkbladen per leerling of groep, IEP-resultaten en voortgangsgrafiek (docentendashboard) =====

// ---------- IEP ----------
// IEP (Bureau ICE) heeft geen openbare koppeling: de leerkracht neemt niveau en ontwikkelscore over (typen of plakken uit Excel).
// IEP-niveaus gaan per leerjaar: 5a = halverwege groep 5, 5b = eind groep 5. In de app is Niveau 1 = groep 3, dus groep g
// hoort bij Niveau g−2. Op de grafiek is y = Niveau − 1 + het deel van dat niveau dat af is (eind Niveau 3 = 3 = eind groep 5).
const IEP_NIVEAUS=['3a','3b','4a','4b','5a','5b','6a','6b','7a','7b','8a','8b','1F','1S','2F'];
function iepNorm(x){ const t=String(x||'').trim().replace(/\s+/g,' '); const m=t.match(/^(op weg naar )?([3-8][ab]|[12][fs])$/i); if(!m) return '';
  return (m[1]?'op weg naar ':'')+(/^[12]/.test(m[2])?m[2].toUpperCase():m[2].toLowerCase()) }
function iepY(niv){ const t=iepNorm(niv); if(!t) return null; const k=t.replace('op weg naar ',''); const g=k.match(/^([3-8])([ab])$/);
  const y=g?(+g[1]-2)-(g[2]==='a'?.5:0):{'1F':5,'1S':6,'2F':8}[k]; return y==null?null:y-(/^op weg/.test(t)?.25:0) }
// het niveau in de app waar een IEP-niveau het best bij past (5a en 5b → Niveau 3, 1F → Niveau 5)
const iepNiv = niv => { const y=iepY(niv); return y==null?0:Math.max(1,Math.min(NIVEAUS.length,Math.ceil(y-1e-9))) };
const iepTekst = r => r&&r.niveau?esc(r.niveau)+(r.score!==''&&r.score!=null?' · '+esc(r.score):''):'–';
function iepVergelijk(app,r){ const n=r&&iepNiv(r.niveau); if(!n||!app) return ''; const d=app-n;
  return d<=-1?`<span class="chip rood" title="Oefent in de app lager dan de toets aangeeft (toets past bij Niveau ${n})">app lager</span>`:d>=2?`<span class="chip zacht" title="Oefent in de app hoger dan de toets aangeeft (toets past bij Niveau ${n})">app hoger</span>`:'' }
const momentTijd = m => { const x=String(m||'').match(/^(\d{4})-(\d{2})$/); return x?new Date(+x[1],+x[2]-1,15).getTime():0 };
const momentNaam = m => { const t=momentTijd(m); return t?new Date(t).toLocaleDateString('nl-NL',{month:'short',year:'numeric'}):esc(m) };
function standaardMoment(){ const d=new Date(), j=d.getFullYear(), m=d.getMonth()+1; return m>=6?j+'-06':m>=1&&m<2?(j-1)+'-06':j+'-01' }

let IEPS={klas:'',moment:''};
function docIep(klas){ const d=DOC.data; IEPS.klas=klas!==undefined?klas:(DOC.klas||(d.klassen.length===1?d.klassen[0]:'')); IEPS.moment=IEPS.moment||standaardMoment(); go('iepInvoer') }
const iepLl = () => DOC.data.leerlingen.filter(l=>l.Klas===IEPS.klas).sort((a,b)=>String(a['Leerling-ID']).localeCompare(String(b['Leerling-ID'])));
SCHERMEN.iepInvoer=function(){
  const d=DOC.data; if(!d) return SCHERMEN.docentLogin();
  const kop=`<div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>Toetsresultaten${IEPS.klas?' · '+esc(IEPS.klas):''}</h1></div>`;
  const kies=`<div class="nivkeuze klassen">${d.klassen.map(k=>`<button class="${IEPS.klas===k?'aan':''}" onclick="docIep('${esc(k)}')">${esc(k)}</button>`).join('')}</div>`;
  if(!IEPS.klas) return `<div class="wrap">${kop}<p>Kies eerst een groep.</p>${kies}</div>`;
  const ll=iepLl(), oud=!d.demo&&!d.lokaal&&!d.iep;
  return `<div class="wrap">${kop}${kies}
   <div class="kaart" style="margin:14px 0"><p style="margin-top:0">Neem de rekenresultaten van de toets uit uw leerlingvolgsysteem over: het <b>niveau</b> (bijvoorbeeld 5a, 6b, 1F of "op weg naar 5b") en de <b>ontwikkelscore</b>. Je vindt ze in het groepsoverzicht van die toets. Er is geen koppeling met andere programma's, daarom gaat het zo. Alleen het nummer van de leerling gaat naar de server, geen naam.</p>
   <p class="klein zacht">De app gebruikt het toetsniveau om te laten zien of een leerling in de app op het goede niveau oefent, om werkbladen aan te vullen en voor de voortgangsgrafiek.</p>
   ${oud?'<p class="klein" style="color:var(--fout)">De server is nog niet bijgewerkt voor toetsresultaten. Meld het via info@op-niveau.nl.</p>':''}
   <label class="label" for="iepMoment">Toetsmoment</label><input type="month" id="iepMoment" value="${esc(IEPS.moment)}" onchange="IEPS.moment=this.value" style="max-width:220px">
   <details style="margin-top:12px"><summary><b>Plakken uit Excel</b></summary><p class="klein zacht">Eén leerling per regel: nummer, niveau, ontwikkelscore. Bijvoorbeeld <code>3	5b	48</code>. Het nummer is het nummer van het codekaartje.</p><textarea id="iepPlak" rows="5" style="width:100%" placeholder="1	5a	41&#10;2	op weg naar 5b	45"></textarea><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="iepPlakken()">Overnemen in de tabel</button></div></details></div>
   <datalist id="iepLijst">${IEP_NIVEAUS.map(x=>`<option value="${x}">`).join('')}${IEP_NIVEAUS.slice(0,12).map(x=>`<option value="op weg naar ${x}">`).join('')}</datalist>
   <div class="kaart tabelwrap"><table class="ieptabel"><thead><tr><th>Leerling</th><th>Niveau in de app</th><th>Laatste toets</th><th>Toetsniveau</th><th>Ontwikkelscore</th></tr></thead><tbody>
   ${ll.map((l,i)=>{ const r=l.IEP&&l.IEP.moment===IEPS.moment?l.IEP:null; return `<tr><td><b>${esc(l.Naam)}</b><br><small class="zacht">${esc(l['Leerling-ID'])}</small></td><td>${l['Huidig niveau']||'–'}</td><td>${l.IEP?iepTekst(l.IEP)+' <small class="zacht">('+momentNaam(l.IEP.moment)+')</small>':'–'}</td>
     <td><input id="iepN-${i}" list="iepLijst" value="${r?esc(r.niveau):''}" data-oud="${r?1:''}" style="width:150px" autocomplete="off" aria-label="Toetsniveau ${esc(l.Naam)}"></td><td><input id="iepS-${i}" type="number" min="0" max="150" value="${r&&r.score!==''?esc(r.score):''}" style="width:90px" aria-label="Ontwikkelscore ${esc(l.Naam)}"></td></tr>` }).join('')||'<tr><td colspan="5" class="zacht">Nog geen leerlingen in deze groep.</td></tr>'}
   </tbody></table></div>
   <div class="voet" style="justify-content:flex-start"><button class="knop vol" id="iepOpslaan" onclick="iepOpslaan()">Opslaan</button><button class="knop zacht" onclick="go('docent')">Annuleren</button></div></div>`;
};
// nummer → rij: "3", "nr 3", "G5-03" of het hele leerling-ID
function iepPlakken(){
  const ll=iepLl(); let n=0, mis=[];
  String($('#iepPlak').value||'').split(/\r?\n/).map(r=>r.trim()).filter(r=>r).forEach(r=>{
    const delen=r.split(/\t|;|,(?!\d)/).map(x=>x.trim()).filter(x=>x!==''); if(delen.length<2){ mis.push(r); return }
    const wie=delen[0].toUpperCase(), nr=(wie.match(/(\d{1,2})$/)||[])[1];
    const i=ll.findIndex(l=>String(l['Leerling-ID']).toUpperCase()===wie||(nr&&+String(l['Leerling-ID']).split('-').pop()===+nr&&/^\D*\d{1,2}$/.test(wie.replace(/^G\d-/,''))));
    const niv=delen.slice(1).find(x=>iepNorm(x)), sc=delen.slice(1).find(x=>/^\d{1,3}$/.test(x)&&!iepNorm(x));
    if(i<0||(!niv&&!sc)){ mis.push(r); return }
    if(niv) $('#iepN-'+i).value=iepNorm(niv); if(sc) $('#iepS-'+i).value=sc; n++ });
  melding(`${n} leerling${n===1?'':'en'} overgenomen.${mis.length?' Niet herkend: '+mis.slice(0,4).map(esc).join(' | '):''} Controleer de tabel en kies Opslaan.`,mis.length?9000:4000);
}
async function iepOpslaan(){
  const ll=iepLl(), moment=$('#iepMoment').value; if(!/^\d{4}-\d{2}$/.test(moment)) return melding('Kies het toetsmoment (maand en jaar).');
  const rijen=[], fout=[];
  ll.forEach((l,i)=>{ const nv=$('#iepN-'+i).value.trim(), sc=$('#iepS-'+i).value.trim(), oud=$('#iepN-'+i).dataset.oud;
    if(nv&&!iepNorm(nv)) fout.push(esc(l.Naam)+': '+esc(nv));
    if(nv||sc||oud) rijen.push({id:l['Leerling-ID'],moment,onderdeel:'Rekenen',niveau:iepNorm(nv),score:sc===''?'':+sc}) });
  if(fout.length) return melding('Onbekend niveau bij '+fout.join(', ')+'. Gebruik bijvoorbeeld 5a, 6b, 1F of "op weg naar 5b".',8000);
  if(!rijen.length) return melding('Er is nog niets ingevuld.');
  if(DOC.data.demo){ rijen.forEach(r=>{ const l=DOC.data.leerlingen.find(x=>x['Leerling-ID']===r.id); if(l) l.IEP=r.niveau||r.score!==''?r:null }); melding('Opgeslagen (alleen in deze demo).'); return go('docent') }
  try{ const j=await api('iep',{docentcode:DOC.code,rijen}); IEPS.moment=moment; melding(j.bewaard+' resultaten opgeslagen.'); await docentVernieuw() }catch(e){ melding(esc(e.message)) }
}

// ---------- voortgangsgrafiek: het niveau in de app over de tijd, met de IEP-resultaten erbij ----------
const groeiNu = () => S&&S.niv?Math.round((S.niv-1+nivB(S.niv)/100)*100)/100:0;
// punten uit de staat van de leerling (aanroepen binnen metStaat)
function groeiPunten(){ const p=[];
  if(S.plaatsing&&S.plaatsing.tijd) p.push({t:S.plaatsing.tijd,y:S.plaatsing.niv-1,s:'Instaptoets: start op Niveau '+S.plaatsing.niv});
  Object.entries(S.diplomas||{}).forEach(([n,d])=>{ if(d&&d.tijd) p.push({t:d.tijd,y:+n,s:'Toets Niveau '+n+' gehaald'}) });
  Object.entries(S.gr||{}).forEach(([w,g])=>{ if(g&&g.u&&typeof g.y==='number') p.push({t:g.u,y:g.y,s:'Week '+(w.split('-W')[1]||w)}) });
  if(S.niv) p.push({t:Math.max(S.upd||0,...p.map(x=>x.t)),y:groeiNu(),s:'Nu: Niveau '+S.niv+', '+nivB(S.niv)+'% af'});
  return p.sort((a,b)=>a.t-b.t) }
function voortgangSvg(app,iep){
  const ip=(iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen'&&iepY(r.niveau)!=null&&momentTijd(r.moment)).map(r=>({t:momentTijd(r.moment),y:iepY(r.niveau),s:'Toets '+momentNaam(r.moment)+': '+r.niveau+(r.score!==''&&r.score!=null?' (ontwikkelscore '+r.score+')':'')}));
  const alle=app.concat(ip); if(!alle.length) return '<p class="zacht klein">Nog geen gegevens: de grafiek verschijnt na de instaptoets.</p>';
  const W=680,H=270,L=118,R=14,T=12,B=34;
  let t0=Math.min(...alle.map(p=>p.t)), t1=Math.max(Date.now(),...alle.map(p=>p.t)); if(t1-t0<60*DAG) t0=t1-60*DAG;
  const y0=Math.max(0,Math.floor(Math.min(...alle.map(p=>p.y))-.01)), y1=Math.min(NIVEAUS.length,Math.max(y0+2,Math.ceil(Math.max(...alle.map(p=>p.y))+.01)));
  const X=t=>L+(W-L-R)*(t-t0)/(t1-t0), Y=y=>T+(H-T-B)*(1-(y-y0)/(y1-y0));
  let o='';
  for(let k=y0;k<y1;k++){ const nv=NIVEAUS[k]; o+=`<rect x="${L}" y="${Y(k+1).toFixed(1)}" width="${W-L-R}" height="${(Y(k)-Y(k+1)).toFixed(1)}" fill="${k%2?'var(--bg)':'transparent'}"/><text x="${L-8}" y="${((Y(k)+Y(k+1))/2+4).toFixed(1)}" text-anchor="end" class="vg-as">N${nv.n} · ${esc(nv.ref)}</text>` }
  for(let k=y0;k<=y1;k++) o+=`<line x1="${L}" x2="${W-R}" y1="${Y(k).toFixed(1)}" y2="${Y(k).toFixed(1)}" stroke="var(--lijn)"/>`;
  // maanden op de x-as
  const maanden=Math.round((t1-t0)/(30.4*DAG)), stap=maanden>20?3:maanden>10?2:1; const d=new Date(t0); d.setDate(1); d.setMonth(d.getMonth()+1);
  for(let i=0;d.getTime()<=t1&&i<60;i++,d.setMonth(d.getMonth()+1)){ if(d.getMonth()%stap) continue; const x=X(d.getTime());
    o+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${T}" y2="${H-B+4}" stroke="var(--lijn)" stroke-dasharray="2 3"/><text x="${x.toFixed(1)}" y="${H-B+18}" text-anchor="middle" class="vg-as">${d.toLocaleDateString('nl-NL',{month:'short'})}${d.getMonth()===0||i===0?' '+String(d.getFullYear()).slice(2):''}</text>` }
  const lijn=(p,k,vorm)=>p.length?`<polyline points="${p.map(q=>X(q.t).toFixed(1)+','+Y(q.y).toFixed(1)).join(' ')}" fill="none" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>`+p.map(q=>{ const x=X(q.t).toFixed(1), y=Y(q.y).toFixed(1);
    return (vorm==='vierkant'?`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${k}">`:`<circle cx="${x}" cy="${y}" r="4.5" fill="${k}">`)+`<title>${esc(datumKort(q.t))}: ${esc(q.s)}</title>`+(vorm==='vierkant'?'</rect>':'</circle>') }).join(''):'';
  o+=lijn(app,'var(--acc)','rond')+lijn(ip,'var(--ink)','vierkant');
  return `<svg class="vgrafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Voortgangsgrafiek: niveau in de app${ip.length?' en toetsresultaten':''} over de tijd">${o}</svg>
   <div class="legenda"><span><i style="background:var(--acc)"></i>Rekenen op Niveau</span>${ip.length?'<span><i style="background:var(--ink)"></i>Toets rekenen (omgerekend)</span>':''}</div>`;
}
function voortgangKaartHtml(j){
  const iep=(j.iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen'), laatst=iep[iep.length-1];
  return `<div class="kaart" style="margin:16px 0"><h3 class="kaartkop">Voortgangsgrafiek</h3>
   <p class="klein zacht" style="margin:0 0 8px">Het niveau in de app over de tijd (een stap omhoog = een niveau verder). De toetsresultaten staan erbij, omgerekend naar dezelfde schaal: 5a is halverwege groep 5, 5b eind groep 5 (= eind Niveau 3). Beweeg over een punt voor de details.</p>
   ${voortgangSvg(groeiPunten(),iep)}
   ${iep.length?`<div class="tabelwrap" style="margin-top:10px"><table><thead><tr><th>Toets rekenen</th>${iep.map(r=>`<th>${momentNaam(r.moment)}</th>`).join('')}</tr></thead><tbody><tr><td>Niveau</td>${iep.map(r=>`<td><b>${esc(r.niveau||'–')}</b></td>`).join('')}</tr><tr><td>Ontwikkelscore</td>${iep.map(r=>`<td>${r.score===''||r.score==null?'–':esc(r.score)}</td>`).join('')}</tr><tr><td>Past bij</td>${iep.map(r=>`<td>${iepNiv(r.niveau)?'Niveau '+iepNiv(r.niveau):'–'}</td>`).join('')}</tr></tbody></table></div>
     ${laatst&&S.niv&&iepNiv(laatst.niveau)&&S.niv<iepNiv(laatst.niveau)?`<p class="klein" style="margin-bottom:0"><b>Let op:</b> deze leerling oefent in de app op Niveau ${S.niv}, maar het laatste toetsresultaat (${esc(laatst.niveau)}) past bij Niveau ${iepNiv(laatst.niveau)}. Bekijk of de leerling te laag zit of in de app nog gaten dicht.</p>`:''}`
    :'<p class="klein zacht" style="margin-bottom:0">Nog geen toetsresultaten. Voer ze in via <b>Toetsresultaten</b> in het klassenoverzicht.</p>'}</div>`;
}

// ---------- werkbladen ----------
let WB={klas:'',data:null,kies:null,modus:'leerling',per:4,doelen:3,voorbeeld:true,antw:true,opIep:false,enkel:false};
// wat een werkblad nodig heeft uit de staat: open fouten (eerst "zeker én fout") en zwakke leerdoelen (zelfde regels als werkbladKern_ in Code.gs)
function wbKern(st){
  const fb=Object.entries(st.fb||{}).filter(([k,f])=>f&&!f.opgelost).sort((a,b)=>((b[1].zf?1:0)-(a[1].zf?1:0))||((b[1].keer||1)-(a[1].keer||1))).slice(0,12).map(([k,f])=>({k,keer:f.keer||1,zf:f.zf?1:0}));
  const zwak=Object.entries(st.ld||{}).map(([id,x])=>({id,b:Math.round(+(x&&x.b)||0),n:+(x&&x.n)||0})).filter(x=>x.n>0&&x.b<60).sort((a,b)=>a.b-b.b).slice(0,12).map(x=>({id:x.id,b:x.b}));
  return {niv:+st.niv||0,fb,zwak} }
const wbBruikbaar = ld => !!(ld&&ld.vraag&&(ld.antw||ld.opties)&&!ld.oefen);
// welke leerdoelen op het werkblad van één leerling komen, met de reden
function wbDoelen(x,max){ const uit=[]; const add=(id,soort,extra)=>{ if(uit.length<max&&wbBruikbaar(LD[id])&&!uit.some(u=>u.id===id)) uit.push(Object.assign({id,soort},extra||{})) };
  (x.fb||[]).forEach(f=>add(f.k,f.zf?'zeker':'fout',{keer:f.keer}));
  (x.zwak||[]).forEach(z=>add(z.id,'zwak',{b:z.b}));
  const n=(WB.opIep&&x.iep&&iepNiv(x.iep.niveau))||x.niv||(x.iep&&iepNiv(x.iep.niveau))||startNiveau(x.klas)||1;
  const r=RNG(String(x.id).split('').reduce((s,c)=>s*31+c.charCodeAt(0)>>>0,7)+Math.floor(Date.now()/DAG));
  r.shuffle(ldsVan(n).filter(l=>wbBruikbaar(l))).forEach(l=>add(l.id,'niveau',{niv:n}));
  return uit }
const WB_REDEN={zeker:'zeker van het antwoord, maar fout',fout:'fout gemaakt',zwak:'gaat nog niet goed',niveau:'aanvulling op niveau'};
function wbGroepDoelen(lijst,max){ const tel={};
  lijst.forEach(x=>{ (x.fb||[]).forEach(f=>{ const t=tel[f.k]=tel[f.k]||{p:0,wie:new Set()}; t.p+=2+(f.zf?1:0); t.wie.add(x.id) }); (x.zwak||[]).forEach(z=>{ const t=tel[z.id]=tel[z.id]||{p:0,wie:new Set()}; t.p+=1; t.wie.add(x.id) }) });
  const top=Object.entries(tel).filter(([k])=>wbBruikbaar(LD[k])).sort((a,b)=>b[1].wie.size-a[1].wie.size||b[1].p-a[1].p).slice(0,max).map(([id,t])=>({id,soort:'groep',wie:t.wie.size}));
  if(top.length<max){ const n=Math.round(lijst.reduce((s,x)=>s+(x.niv||0),0)/Math.max(1,lijst.filter(x=>x.niv).length))||1; ldsVan(n).filter(wbBruikbaar).forEach(l=>{ if(top.length<max&&!top.some(t=>t.id===l.id)) top.push({id:l.id,soort:'niveau',niv:n}) }) }
  return top }
function wbItem(id){ const ld=LD[id]; const it=maakItem(id,{trede:3,vorm:ld.opties?'mc':'open',bron:'werkblad'});
  const juist=it.vorm==='mc'?(()=>{ const i=it.opties.findIndex(o=>o.goed); return rekenLabels([it.vraag,it.fig,it.tekst].join(' '),it.opties)[i]+' ('+String(it.opties[i].t).replace(/<[^>]+>/g,'')+')' })():antwTekst(ld,it.v);
  return Object.assign(it,{juist:String(juist).replace(/<[^>]+>/g,'')}) }
const wbSchoon = h => String(h||'').replace(/\son\w+="[^"]*"/g,'').replace(/<(input|button|select|textarea)\b[^>]*>/g,'_____');
function wbOpgaveHtml(it,nr){ const e=it.eenheid;
  return `<div class="wb-opg"><span class="wb-nr">${nr}</span><div><div class="wb-vraag">${wbSchoon(it.vraag)}</div>${it.fig?`<div class="figuur wb-fig">${wbSchoon(it.fig)}</div>`:''}
   ${it.vorm==='mc'?`<ol type="${rekenLabels([it.vraag,it.fig,it.tekst].join(' '),it.opties)[0]==='1'?'1':'A'}"${rekenLabels([it.vraag,it.fig,it.tekst].join(' '),it.opties)[0]==='P'?' start="16"':''} class="wb-mc">${it.opties.map(o=>`<li><span class="wb-hokje"></span>${wbSchoon(o.t)}</li>`).join('')}</ol>`:`<div class="wb-lijn">Antwoord: ${e==='€'?'€ ':''}<span></span>${e&&e!=='€'?' '+esc(e):''}</div>`}</div></div>` }
function wbVoorbeeldHtml(it){ let u=''; try{ u=uitwerkingHtml(it) }catch(e){ u='' } if(!u) return '';
  return `<div class="wb-vb"><span class="eyebrow">Voorbeeld</span><div class="wb-vraag">${wbSchoon(it.vraag)}</div>${it.fig?`<div class="figuur wb-fig">${wbSchoon(it.fig)}</div>`:''}${wbSchoon(u)}<p class="klein" style="margin:4px 0 0"><b>Antwoord: ${esc(it.juist)}</b></p></div>` }
// één werkblad (A4): kop, per leerdoel een voorbeeld en opgaven; geeft ook de antwoorden terug
function wbBlad(titel,sub,doelen){ let nr=0; const antw=[];
  const delen=doelen.map((d,i)=>{ const ld=LD[d.id]; let vb='';
    if(WB.voorbeeld&&ld.stappen){ try{ vb=wbVoorbeeldHtml(wbItem(d.id)) }catch(e){ vb='' } }
    const its=[]; for(let k=0;k<WB.per;k++){ try{ its.push(wbItem(d.id)) }catch(e){} }
    const html=its.map(it=>{ nr++; antw.push(nr+'. '+it.juist); return wbOpgaveHtml(it,nr) }).join('');
    return `<div class="wb-deel"><h3>${i+1}. ${esc(ld.naam)} <small>Niveau ${ld.niv}</small></h3>${vb}<div class="wb-opgaven">${html}</div></div>` }).join('');
  return {html:`<section class="werkblad"><div class="wb-kop"><div><b>Rekenen op <span>Niveau</span></b><small>Werkblad</small></div><div class="wb-wie"><b>${esc(titel)}</b>${sub?'<br><small>'+esc(sub)+'</small>':''}</div><div class="wb-naam">Naam: <span></span><br><small>Datum: ${new Date().toLocaleDateString('nl-NL')}</small></div></div>
    <p class="wb-intro">${WB.voorbeeld?'Lees eerst het voorbeeld. Maak daarna de opgaven. ':'Maak de opgaven. '}Schrijf je berekening ernaast of eronder.</p>${delen||'<p>Geen opgaven gevonden.</p>'}</section>`,antw} }
async function docWerkbladen(klas){
  const d=DOC.data; klas=klas!==undefined?klas:(DOC.klas||(d.klassen.length===1||d.lokaal?d.klassen.find(k=>d.leerlingen.some(l=>l.Klas===k))||'':''));
  WB.klas=klas; WB.data=null; WB.enkel=false;
  if(klas) try{ melding('Gegevens ophalen…',1500); WB.data=await wbLaad(klas) }catch(e){ return melding(esc(e.message)) }
  WB.kies=new Set((WB.data||[]).map(x=>x.id)); go('werkbladen') }
function docWerkbladLeerling(){ const j=DOC.detail; const iep=(j.iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen');
  WB.data=[Object.assign({id:j.leerling.id,naam:j.leerling.naam,klas:j.leerling.klas,iep:iep[iep.length-1]||null},wbKern(j.staat||{}))]; WB.klas=j.leerling.klas; WB.kies=new Set([j.leerling.id]); WB.enkel=true; WB.modus='leerling'; go('werkbladen') }
async function wbLaad(klas){
  const d=DOC.data, ll=d.leerlingen.filter(l=>l.Klas===klas);
  if(d.demo) return ll.map(l=>Object.assign({id:l['Leerling-ID'],naam:l.Naam,klas:l.Klas,iep:l.IEP||null},wbKern(demoStaat(l))));
  if(d.lokaal) return S&&S.klas===klas?[Object.assign({id:S.id,naam:S.naam,klas:S.klas,iep:null},wbKern(S))]:[];
  try{ return (await api('werkbladdata',{docentcode:DOC.code,klas})).leerlingen }
  catch(e){ if(serverVersie>=8) throw e }
  // oudere server: leerling voor leerling ophalen
  const uit=[]; for(const l of ll){ const j=await api('leerling',{docentcode:DOC.code,id:l['Leerling-ID']}); uit.push(Object.assign({id:l['Leerling-ID'],naam:l.Naam,klas:l.Klas,iep:l.IEP||null},wbKern(j.staat||{}))) } return uit;
}
SCHERMEN.werkbladen=function(){
  const d=DOC.data; if(!d) return SCHERMEN.docentLogin();
  const terug=WB.enkel?`<button class="terug" onclick="go('docentLeerling')">← ${esc((DOC.detail||{leerling:{}}).leerling.naam||'Leerling')}</button>`:`<button class="terug" onclick="go('docent')">← Klassenoverzicht</button>`;
  const kop=`<div class="top">${terug}<h1>Werkbladen${WB.klas?' · '+esc(WB.klas):''}</h1></div>`;
  const kies=WB.enkel?'':`<div class="nivkeuze klassen">${d.klassen.map(k=>`<button class="${WB.klas===k?'aan':''}" onclick="docWerkbladen('${esc(k)}')">${esc(k)}</button>`).join('')}</div>`;
  if(!WB.data) return `<div class="wrap">${kop}<p>Kies een groep.</p>${kies}</div>`;
  const lijst=WB.data.filter(x=>WB.kies.has(x.id)), heeftIep=WB.data.some(x=>x.iep);
  const opt=(naam,waarden,huidig,label)=>`<label class="klein">${label} <select onchange="WB.${naam}=+this.value;go('werkbladen')">${waarden.map(v=>`<option ${v===huidig?'selected':''}>${v}</option>`).join('')}</select></label>`;
  const vink=(naam,label)=>`<label class="klein"><input type="checkbox" ${WB[naam]?'checked':''} onchange="WB.${naam}=this.checked;go('werkbladen')"> ${label}</label>`;
  // de bladen zelf
  let bladen='', antw=[];
  if(WB.modus==='groep'&&!WB.enkel){ const b=wbBlad(WB.klas,`Oefenblad voor de groep (${lijst.length} leerlingen)`,wbGroepDoelen(lijst,WB.doelen)); bladen=b.html; antw.push({wie:WB.klas,doelen:wbGroepDoelen(lijst,WB.doelen),a:b.antw}) }
  else lijst.forEach(x=>{ const doelen=wbDoelen(x,WB.doelen); const b=wbBlad(x.naam,x.klas+(x.niv?' · Niveau '+x.niv:'')+(x.iep&&x.iep.niveau?' · toets '+x.iep.niveau:''),doelen); bladen+=b.html; antw.push({wie:x.naam,doelen,a:b.antw}) });
  const antwBlad=WB.antw&&antw.length?`<section class="werkblad wb-antwoorden"><div class="wb-kop"><div><b>Rekenen op <span>Niveau</span></b><small>Antwoorden</small></div><div class="wb-wie"><b>Voor de leerkracht</b><br><small>${esc(WB.klas)} · ${new Date().toLocaleDateString('nl-NL')}</small></div></div>
    ${antw.map(x=>`<div class="wb-antw"><b>${esc(x.wie)}</b> <small class="zacht">${x.doelen.map(dl=>esc(LD[dl.id].naam)+' ('+(dl.soort==='groep'?dl.wie+' leerl.':WB_REDEN[dl.soort])+')').join(' · ')}</small><br>${x.a.map(esc).join(' &nbsp; ')}</div>`).join('')}</section>`:'';
  return `<div class="wrap geenprint">${kop}${kies}
   <div class="kaart" style="margin:14px 0"><p style="margin-top:0">${WB.enkel?'Een werkblad met de onderdelen waar deze leerling op vastloopt':'Werkbladen met de onderdelen waar leerlingen op vastlopen'}: eerst de fouten waarbij ze zeker waren van hun antwoord, dan andere open fouten, dan leerdoelen die nog niet goed gaan. Is dat te weinig, dan vult de app aan met leerdoelen van het niveau. Elke keer dat je dit scherm opent, krijg je nieuwe getallen.</p>
    ${WB.enkel?'':`<div class="nivkeuze" style="margin:6px 0 10px"><button class="${WB.modus==='leerling'?'aan':''}" onclick="WB.modus='leerling';go('werkbladen')">Eigen werkblad per leerling</button><button class="${WB.modus==='groep'?'aan':''}" onclick="WB.modus='groep';go('werkbladen')">Eén werkblad voor de groep</button></div>`}
    <div class="wb-opties">${opt('doelen',[1,2,3,4,5],WB.doelen,'Onderdelen per blad')}${opt('per',[2,3,4,6,8],WB.per,'Opgaven per onderdeel')}${vink('voorbeeld','Met uitgewerkt voorbeeld')}${vink('antw','Antwoordblad erbij')}${heeftIep?vink('opIep','Aanvullen op toetsniveau'):''}</div>
    <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="window.print()" ${lijst.length?'':'disabled'}>Afdrukken (${WB.modus==='groep'&&!WB.enkel?1:lijst.length} werkblad${(WB.modus==='groep'&&!WB.enkel?1:lijst.length)===1?'':'en'}${WB.antw?' + antwoorden':''})</button><button class="knop zacht" onclick="go('werkbladen')">Nieuwe getallen</button></div></div>
   ${WB.enkel?'':`<h2 class="sectie">Waar lopen ze vast?</h2><div class="kaart tabelwrap"><table><thead><tr><th><input type="checkbox" aria-label="Iedereen" ${lijst.length===WB.data.length?'checked':''} onchange="WB.kies=new Set(this.checked?WB.data.map(x=>x.id):[]);go('werkbladen')"></th><th>Leerling</th><th>Niveau</th><th>Toets</th><th>Onderdelen op het werkblad</th></tr></thead><tbody>
    ${WB.data.map(x=>`<tr><td><input type="checkbox" ${WB.kies.has(x.id)?'checked':''} aria-label="${esc(x.naam)}" onchange="WB.kies[this.checked?'add':'delete']('${esc(x.id)}');go('werkbladen')"></td><td><b>${esc(x.naam)}</b></td><td>${x.niv||'–'}</td><td>${iepTekst(x.iep)} ${iepVergelijk(x.niv,x.iep)}</td><td class="klein">${wbDoelen(x,WB.doelen).map(dl=>`<span class="chip ${dl.soort==='zeker'?'rood':dl.soort==='niveau'?'zacht':''}" title="${esc(WB_REDEN[dl.soort])}">${esc(LD[dl.id].naam)}</span>`).join(' ')||'<span class="zacht">nog geen gegevens</span>'}</td></tr>`).join('')||'<tr><td colspan="5" class="zacht">Nog geen leerlingen in deze groep.</td></tr>'}
   </tbody></table></div><p class="klein zacht">Rood = zeker van het antwoord, maar fout (hardnekkige denkfout). Grijs = aanvulling op niveau.</p>`}
   <h2 class="sectie">Voorbeeld van de afdruk</h2></div>
   <div class="wb-print">${bladen}${antwBlad}</div>`;
};

// ---------- demo: verzonnen voortgang voor een verzonnen leerling (presentatie) ----------
function demoStaat(l){
  let z=String(l['Leerling-ID']).split('').reduce((s,c)=>(s*31+c.charCodeAt(0))%233280,5); const rnd=()=>(z=(z*9301+49297)%233280)/233280;
  const niv=+l['Huidig niveau']||1, st=nieuweStaat(), nu=Date.now(), start=nu-16*7*DAG; st.id=l['Leerling-ID']; st.naam=l.Naam; st.klas=l.Klas; st.niv=niv; st.max=niv; st.aantal=+l['Opgaven gemaakt']||0; st.upd=nu;
  const p=niv; st.plaatsing={niv:p,tijd:start,vragen:20,goed:12};
  LDS.filter(x=>x.niv<niv).forEach(x=>{ st.ld[x.id]={b:80+Math.round(rnd()*20),n:6,tr:3,rij:0,frij:0,l:nu,u:nu} });
  LDS.filter(x=>x.niv===niv).forEach(x=>{ const b=Math.round(rnd()*100); st.ld[x.id]={b,n:b?3+Math.round(rnd()*8):0,tr:3,rij:0,frij:0,l:nu,u:nu} });
  const zwak=LDS.filter(x=>x.niv===niv&&wbBruikbaar(x)&&st.ld[x.id].n&&st.ld[x.id].b<55);
  zwak.slice(0,2+Math.floor(rnd()*3)).forEach((x,i)=>{ st.fb[x.id]={keer:1+Math.floor(rnd()*3),zf:i===0&&rnd()<.5,gegeven:'',juist:'',rij:0,nodig:3,niv} });
  // groeilijn: per week een stukje verder, met een niveau omhoog na de toets
  const eindY=metStaat(st,()=>groeiNu());
  for(let w=1;w<=15;w++){ const t=start+w*7*DAG, f=w/15; const y=Math.round(((p-1)+(eindY-(p-1))*f+(rnd()-.5)*.08)*100)/100; st.gr[weekId(new Date(t))]={y:Math.min(y,eindY),u:t} }
  return st }
function demoIep(l){ const g=+String(l.Klas).split(' ')[1]||5; let z=String(l['Leerling-ID']).split('').reduce((s,c)=>(s*17+c.charCodeAt(0))%233280,3); const rnd=()=>(z=(z*9301+49297)%233280)/233280;
  const nu=new Date(), Y=nu.getMonth()>=6?nu.getFullYear():nu.getFullYear()-1, rel=Math.max(-1,Math.min(1,(+l['Huidig niveau']||g-2)-(g-2)));
  return [[Y-1,'-06',g-2,'b'],[Y,'-01',g-1,'a'],[Y,'-06',g-1,'b']].filter(x=>x[2]+rel>=3).map(([j,m,gr,ab])=>{ const n=Math.min(8,gr+rel)+ab, w=rnd()<.2?'op weg naar ':'';
    return {moment:j+m,onderdeel:'Rekenen',niveau:w+n,score:Math.round(iepY(w+n)*11+4+rnd()*5)} }) }
