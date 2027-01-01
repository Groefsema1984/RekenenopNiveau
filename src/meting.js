// ===== Start- en eindmeting (intern: voormeting en nameting; zelfde opgavesoorten, andere getallen) met rapportage =====
// De voormeting legt vast welke leerdoelen en welk niveau gemeten zijn; de nameting gebruikt precies dezelfde leerdoelen,
// met nieuwe getallen. Zo zijn de twee metingen vergelijkbaar. Geen feedback tijdens de meting, wel een tijdslimiet.
const METING = {n:20, min:30, minDagen:28};
const metingStaat = () => S.meting||{};
// De sleutels blijven 'Voormeting' en 'Nameting' (zo staan ze in de opgeslagen gegevens en op de server);
// in beeld heet het overal startmeting en eindmeting (één term, ook in de schoolpilot).
const metingNaam = soort => soort==='Voormeting'?'Startmeting':soort==='Nameting'?'Eindmeting':soort;
// Groep 3 en 4 (niveau 1-2) krijgen een kortere meting.
const metingAantal = niv => niv<=2?12:METING.n;
// Leerdoelen voor de startmeting; de eindmeting neemt precies dezelfde over. Plafond voorkomen: per domein komt één
// opgave van één niveau hoger, zodat ook sterke leerlingen bij de eindmeting nog kunnen laten zien dat ze gegroeid zijn.
function metingLeerdoelen(niv,doms,mag){
  const k=Math.max(1,Math.round(metingAantal(niv)/doms.length)), lds=[];
  doms.forEach(d=>{
    const eigen=shuffle(LDS.filter(x=>x.niv===niv&&x.dom===d.id&&mag(x))), hoger=shuffle(LDS.filter(x=>x.niv===niv+1&&x.dom===d.id&&mag(x)));
    const nh=hoger.length&&k>=3?1:0;
    for(let i=0;i<k-nh&&eigen.length;i++) lds.push(eigen[i%eigen.length].id);
    if(nh) lds.push(hoger[0].id);
  });
  return lds;
}
function startMeting(soort){
  const m=metingStaat(); let niv, lds;
  if(soort==='Voormeting'){ niv=S.niv; lds=metingLeerdoelen(niv,DOMEINEN,x=>x.antw||x.opties) }
  else { if(!m.voor){ melding('Maak eerst de startmeting.'); return } niv=m.voor.niv; lds=m.voor.lds }
  const items=lds.map(id=>{ let it=maakItem(id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron:'toets'}); return it });
  SES={soort:'toets',meting:{id:soort.toLowerCase(),naam:soort,soort,lds},titel:metingNaam(soort)+' · niveau '+niv,niv,herk:null,items:geenDrieMc(shuffle(zonderTweelingen(items)),'toets'),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+METING.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
function metingKlaar(t){
  const m=Object.assign({},metingStaat()); const reg={tijd:t.tijd,niv:t.niveau,totaal:t.totaal,per:t.perDomein,lds:SES.meting.lds};
  // per leerdoel: aantal opgaven en aantal goed, en hoe vaak het kind dat leerdoel al zelf oefende (controle binnen het kind)
  try{ reg.perLd={}; (SES.antw||[]).forEach(a=>{ if(a&&a.it&&a.it.ld){ const p=reg.perLd[a.it.ld]||[0,0]; p[0]++; if(a.res&&a.res.goed) p[1]++; reg.perLd[a.it.ld]=p } });
    reg.oef=Object.fromEntries(reg.lds.map(id=>[id,(S.ld&&S.ld[id]&&S.ld[id].p3)||0])) }catch(e){}
  if(t.soort==='Voormeting') m.voor=reg; else { m.na=reg; try{ const e=metingEffect(m.voor,reg); if(e) event(e) }catch(e){} }
  S.meting=m; bewaar();
  go('meting');
}
// Leereffect binnen hetzelfde kind (rapport 22-12 §5.2, keuring 16 LE-4): groei per leerdoel uit de meting, ingedeeld naar hoe vaak
// het kind dat leerdoel tussen start- en eindmeting zelf oefende (0, 1-2, 3-5, 6 of meer keer). Leerdoelen die bij de start al
// helemaal goed waren, tellen niet mee (die kunnen niet groeien). Dit is een samenhang, geen bewijs van effect: een kind oefent vooral
// wat het nog niet kon. Alleen getallen naar de server (gepseudonimiseerd bij het kind, alleen als groepsgetal gerapporteerd).
const METING_DOSIS = [[0,0,'0'],[1,2,'12'],[3,5,'35'],[6,1e9,'6']];
function metingEffect(voor,na){
  if(!voor||!voor.perLd||!voor.oef||!na||!na.perLd||!na.oef) return null;
  const gr={};
  for(const id of Object.keys(na.perLd)){ const pv=voor.perLd[id], pn=na.perLd[id]; if(!pv||!pv[0]||!pn[0]||pv[1]>=pv[0]) continue;
    const k=Math.max(0,(na.oef[id]||0)-(voor.oef[id]||0)), d=METING_DOSIS.find(([a,b])=>k>=a&&k<=b)[2];
    const x=gr[d]||(gr[d]={n:0,v:0,a:0}); x.n++; x.v+=pv[1]/pv[0]; x.a+=pn[1]/pn[0] }
  const groepen={}; for(const [d,x] of Object.entries(gr)) groepen[d]={n:x.n,voor:Math.round(100*x.v/x.n),na:Math.round(100*x.a/x.n)};
  if(!Object.keys(groepen).length) return null;
  return {t:'metingeffect',niv:na.niv,dagen:Math.round((na.tijd-voor.tijd)/864e5),groepen};
}
SCHERMEN.meting=function(){
  const m=metingStaat(), dagen=m.voor?Math.floor((Date.now()-m.voor.tijd)/864e5):0;
  const rij=(x,l)=>x?`<div class="minirij"><span>${l}</span>${balk(x.totaal,'var(--knop)')}<b>${x.totaal}%</b></div>`:'';
  return `<div class="wrap smal"><div class="top"><h1>Start- en eindmeting</h1></div>
   <div class="kaart"><p style="margin-top:0">Met een startmeting en later een eindmeting zie je hoeveel je vooruit bent gegaan. Beide metingen hebben ${metingAantal(m.voor?m.voor.niv:S.niv)} opgaven van dezelfde soort (met andere getallen) en duren maximaal ${Math.round(METING.min*(extraTijd()?1.5:1))} minuten. Tijdens de meting krijg je geen uitleg.</p>
    ${rij(m.voor,'Startmeting')}${rij(m.na,'Eindmeting')}
    ${m.voor&&m.na?`<p><b>${m.na.totaal-m.voor.totaal>=0?'+':''}${m.na.totaal-m.voor.totaal} procentpunt</b> ${m.na.totaal>m.voor.totaal?'vooruit. Goed gedaan!':m.na.totaal===m.voor.totaal?'gelijk gebleven.':'achteruit. Bespreek dit met je docent.'}</p>`:''}
    <div class="voet" style="justify-content:flex-start">
     ${S.pilot?(m.na?'':`<p class="zacht klein" style="margin:0 12px 0 0">De eindmeting komt vanzelf als je leerkracht hem openzet.</p>`):!m.voor?`<button class="knop" onclick="startMeting('Voormeting')">Start startmeting (niveau ${S.niv})</button>`:
       `<button class="knop ${dagen<METING.minDagen?'zacht':''}" onclick="${dagen<METING.minDagen?`if(confirm('De startmeting is pas ${dagen} dagen geleden. Een eindmeting zegt meer na minstens ${METING.minDagen} dagen. Toch starten?'))`:''}startMeting('Nameting')">Start eindmeting (niveau ${m.voor.niv})</button>`}
     <button class="knop zacht" onclick="go('oefentoets')">Terug</button></div>
    ${m.voor?`<p class="zacht klein">Startmeting gemaakt op ${datumKort(m.voor.tijd)} (${dagen} dagen geleden).</p>`:''}</div></div>`;
};
// link vanaf het oefentoetsscherm
const _oefentoetsScherm=SCHERMEN.oefentoets;
SCHERMEN.oefentoets=function(){ return _oefentoetsScherm().replace(/<\/div>$/,`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Groei meten</span><h2 style="margin:6px 0">Start- en eindmeting</h2><p>Meet waar je nu staat, en kijk na een paar weken oefenen hoeveel je vooruit bent gegaan.</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="go('meting')">Naar de start- en eindmeting</button></div></div></div>`) };

// ----- docent: rapportage -----
async function docEffect(){
  if(DOC.data&&DOC.data.lokaal){ melding('De rapportage werkt alleen met de server.'); return }
  try{ DOC.effect=await api('effect',{docentcode:DOC.code,klas:DOC.klas}); go('docentEffect') }catch(e){ melding(/Onbekende actie/i.test(e.message)?'De server kent dit nog niet. Meld het via info@op-niveau.nl.':esc(e.message)) }
}
const METING_WEINIG = 15;   // onder zoveel leerlingen met beide metingen: voorzichtig met de groeimaat
SCHERMEN.docentEffect=function(){
  const e=DOC.effect||{leerlingen:[]}, s=e.stat; const f=x=>x==null?"–":nl(Math.round(x*10)/10);
  const oordeel=d=>d==null?'':d>=.8?'grote groei':d>=.5?'duidelijke groei':d>=.2?'kleine groei':'nauwelijks groei';
  // Kleine groepen: de groeimaat schommelt sterk, dus voorzichtig formuleren (zelfde grens als het kwaliteitsdashboard).
  const weinig=s&&s.n<METING_WEINIG;
  return `<div class="wrap"><div class="top"><h1>Groei: start- en eindmeting${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button><button class="knop zacht klein" onclick="exportEffect()">CSV</button></div>
   <div class="kaart">${s?`<div class="statstrook"><div><span>Leerlingen met start- én eindmeting</span><b>${s.n}</b></div><div><span>Gemiddeld bij startmeting</span><b>${f(s.voor)}%</b></div><div><span>Gemiddelde winst</span><b>${s.winst>=0?'+':''}${f(s.winst)} pp</b></div>${weinig?`<div><span>Vooruitgegaan</span><b>${s.beter} van ${s.n}</b></div>`:`<div><span>Groeimaat (d)</span><b>${s.d==null?'–':nl(Math.round(s.d*100)/100)}</b></div>`}</div>
    <p>${s.beter} van de ${s.n} leerlingen gingen vooruit. ${weinig?`Bij minder dan ${METING_WEINIG} leerlingen met beide metingen geven we geen groeimaat voor de groep: dat getal schommelt dan te sterk. Kijk naar de groei per leerling in de tabel hieronder.`:''}${!weinig&&s.d!=null?`Groeimaat d = ${nl(Math.round(s.d*100)/100)}: <b>${oordeel(s.d)}</b>. De groeimaat is de gemiddelde winst gedeeld door de spreiding bij de startmeting; vanaf 0,2 klein, 0,5 duidelijk, 0,8 groot. Ter vergelijking: een jaar gewoon rekenonderwijs geeft vaak al een groei van rond de 0,4.`:''}</p>
    <div class="kaart" style="margin-top:10px;border-left:4px solid #B4570F"><b>Wat dit wel en niet zegt</b><p class="klein" style="margin:6px 0 0">Dit is de groei tussen twee metingen. Er is geen vergelijkingsgroep, dus het is geen bewijs dat de app die groei veroorzaakt. Ook gewone lessen, ouder worden en het opnieuw maken van dezelfde soort opgaven geven groei. Wilt u meer weten, vergelijk dan met de groei van vorig jaar of met een groep die de app niet gebruikt.</p></div>`:'<p class="zacht">Nog geen leerlingen met zowel een start- als een eindmeting.</p>'}</div>
   <div class="kaart tabelwrap" style="margin-top:14px"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>Startmeting</th><th>Eindmeting</th><th>Verschil</th></tr></thead><tbody>${e.leerlingen.map(l=>`<tr><td>${esc(l.naam)}</td><td>${esc(l.klas)}</td><td>${l.voor?l.voor.niveau:'–'}</td><td>${l.voor?l.voor.totaal+'% <span class="zacht klein">'+datumKort(l.voor.tijd)+'</span>':'–'}</td><td>${l.na?l.na.totaal+'% <span class="zacht klein">'+datumKort(l.na.tijd)+'</span>':'–'}</td><td>${l.voor&&l.na?`<b>${l.na.totaal-l.voor.totaal>=0?'+':''}${l.na.totaal-l.voor.totaal}</b>`:'–'}</td></tr>`).join('')||'<tr><td colspan="6" class="zacht">Nog geen metingen.</td></tr>'}</tbody></table></div></div>`;
};
function exportEffect(){
  const e=DOC.effect||{leerlingen:[]}; const r=[['Naam','Klas','Niveau','Startmeting %','Datum start','Eindmeting %','Datum eind','Verschil']].concat(e.leerlingen.map(l=>[l.naam,l.klas,l.voor?l.voor.niveau:'',l.voor?l.voor.totaal:'',l.voor?new Date(l.voor.tijd).toLocaleDateString('nl-NL'):'',l.na?l.na.totaal:'',l.na?new Date(l.na.tijd).toLocaleDateString('nl-NL'):'',l.voor&&l.na?l.na.totaal-l.voor.totaal:'']));
  const csv=r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='groei-start-eindmeting.csv'; a.click();
}
// ===== Schoolpilot: meting voor en na, anoniem per groep (kwaliteitsdashboard, onderdeel Effect) =====
// Na de instaptoets maakt elke pilotleerling één keer de startmeting (= voormeting), aan het begin van de VOLGENDE sessie:
// zo blijft elke sessie kort (instaptoets en startmeting samen zijn voor groep 3 en 4 te lang) en is er nog niet geoefend. De eindmeting (= nameting, dezelfde
// soorten opgaven met andere getallen) gaat open als de leerkracht hem voor de groep openzet, of vanzelf in de laatste
// 14 dagen van de pilot. Alleen getallen gaan naar de school; geen namen.
const PILOT_EIND_DAGEN = 14, INSTAP_RUST_UUR = 3;
const instapNet = () => !!(S&&S.plaatsing&&S.plaatsing.tijd&&Date.now()-S.plaatsing.tijd<INSTAP_RUST_UUR*36e5);
function pilotMetingNodig(){
  if(!S||!S.pilot||!S.niv||S.metingBezig) return null;
  const m=metingStaat();
  if(!m.voor) return 'Voormeting';
  if(m.na) return null;
  const dagen=Math.floor((Date.now()-m.voor.tijd)/864e5);
  if(dagen<METING.minDagen) return null;
  const open=S.klasinst&&S.klasinst.nameting===true;
  const eind=S.pilotEind?Math.floor((new Date(S.pilotEind+'T23:59:59')-Date.now())/864e5):null;
  return (open||(eind!==null&&eind<=PILOT_EIND_DAGEN))?'Nameting':null;
}
function metingEerst(naam){ if(naam!=='home') return naam; const m=pilotMetingNodig(); if(!m) return naam; return (m==='Voormeting'&&instapNet())?'pilotMetingLater':'pilotMeting' }
SCHERMEN.pilotMetingLater=function(){
  return `<div class="wrap smal"><div class="top"><h1>Goed gedaan!</h1></div>
   <div class="kaart"><p style="margin-top:0">Je instaptoets is klaar. Nu weten we op welk niveau je begint.</p>
    <p>De volgende keer begin je met de <b>startmeting</b>. Dat is geen cijfer. Daarna ga je oefenen op je eigen niveau.</p>
    <p class="zacht klein">Je mag nu stoppen. Leg je kaartje weer op een veilige plek.</p></div></div>`;
};
SCHERMEN.pilotMeting=function(){
  const soort=pilotMetingNodig()||'Voormeting', start=soort==='Voormeting';
  return `<div class="wrap smal"><div class="top"><h1>${start?'Startmeting':'Eindmeting'}</h1></div>
   <div class="kaart"><p style="margin-top:0">${start
     ?'Laat zien wat je al kunt! Voordat je gaat oefenen, maak je één keer de startmeting. Het is geen toets en je krijgt geen cijfer. Zo kunnen we later zien hoeveel je groeit.'
     :'Je hebt een tijd geoefend. Maak nu de eindmeting. Dan zie je hoeveel je vooruit bent gegaan.'}</p>
    <ul><li>${metingAantal(start?S.niv:(metingStaat().voor||{}).niv||S.niv)} opgaven. Je hebt genoeg tijd.</li><li>Je krijgt geen uitleg tussendoor. Doe gewoon je best.</li><li>Weet je iets niet? Dat is niet erg. Kies dan wat je denkt.</li></ul>
    <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startPilotMeting('${soort}')">Start de ${start?'startmeting':'eindmeting'}</button></div></div></div>`;
};
function startPilotMeting(soort){ startMeting(soort) }
