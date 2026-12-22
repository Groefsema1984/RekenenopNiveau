// Oude Safari (iPad/iPhone onder iOS 16.4) kent geen terugkijkende regexen.
// vervangZonderVoor(s,re,voor,f): vervang elke treffer van re (vlag g), behalve waar de tekst ervóór op voor eindigt.
// Zo'n treffer wordt niet opgeslokt: het zoeken gaat 1 teken verder, net als bij een regex die terugkijkt.
function vervangZonderVoor(s,re,voor,f){ let uit='', laatst=0, m; re.lastIndex=0;
  while((m=re.exec(s))){ if(voor.test(s.slice(Math.max(0,m.index-40),m.index))){ re.lastIndex=m.index+1; continue }
    uit+=s.slice(laatst,m.index)+f(...m); laatst=m.index+m[0].length; if(!m[0]) re.lastIndex++ }
  return uit+s.slice(laatst) }
// ===== Taalsteun: voorlezen en woordenlijst =====
// Rekenopgaven zijn vaak talig. Voorlezen (Nederlandse stem van het apparaat) en uitleg bij rekenwoorden
// helpen taalzwakke leerlingen en NT2-leerlingen, zonder het rekenwerk over te nemen.
const WOORDEN = {
  'procent':'Procent betekent "per honderd". 25% = 25 van de 100 = een kwart.',
  'procentpunt':'Het verschil tussen twee percentages. Van 40% naar 50% = 10 procentpunt.',
  'korting':'Het bedrag dat van de prijs af gaat.',
  'verbruik':'Hoeveel een apparaat of voertuig gebruikt, bijvoorbeeld hoeveel kilometer een scooter rijdt op 1 liter benzine.',
  'afronden':'Een getal vervangen door een rond getal dat er dichtbij ligt. € 3,95 afgerond op hele euro’s is € 4.',
  'voordeligst':'Het goedkoopst als je kijkt naar de prijs per stuk, per kilo of per liter.',
  'gemiddeld':'Wat je krijgt als je alles eerlijk verdeelt: alles optellen en delen door het aantal.',
  'kwh':'Kilowattuur: de eenheid voor stroomverbruik. 1000 watt die 1 uur aanstaat, is 1 kWh.',
  'btw':'Belasting die bij de prijs zit. In Nederland meestal 21% (of 9% op eten). De btw is een percentage van de prijs zónder btw.',
  'inclusief':'Met iets erbij inbegrepen. Inclusief btw = de btw zit al in de prijs.',
  'exclusief':'Zonder. Exclusief btw = de btw zit er nog niet in.',
  'rente':'Geld dat je krijgt (sparen) of betaalt (lenen), als percentage van het bedrag.',
  'groeifactor':'Het getal waarmee je elke periode vermenigvuldigt. 5% erbij = × 1,05. 5% eraf = × 0,95.',
  'indexcijfer':'Een getal dat een waarde vergelijkt met een basisjaar (dat is 100). Index 120 = 20% hoger.',
  'inflatie':'Het stijgen van de prijzen, in procenten per jaar.',
  'verhouding':'Hoe twee hoeveelheden bij elkaar horen, bijvoorbeeld 1 : 3.',
  'schaal':'Hoeveel keer kleiner een kaart of tekening is. Schaal 1 : 1000 = 1 cm op de kaart is 1000 cm in het echt.',
  'gemiddelde':'Alle getallen optellen en delen door het aantal getallen.',
  'mediaan':'Het middelste getal als je alle getallen op volgorde zet.',
  'kwartiel':'Getallen op volgorde in vier gelijke groepen. Q1 = de grens van het laagste kwart, Q3 = van het hoogste kwart.',
  'frequentie':'Hoe vaak iets voorkomt.',
  'omtrek':'De lengte van de rand rondom een figuur.',
  'oppervlakte':'Hoeveel ruimte een plat vlak inneemt, in m² of cm².',
  'inhoud':'Hoeveel er in een ruimte past, in m³, liter of cm³.',
  'straal':'De afstand van het midden van een cirkel tot de rand. De helft van de diameter.',
  'diameter':'De afstand dwars door het midden van een cirkel, van rand tot rand. Twee keer de straal.',
  'grondvlak':'Het vlak waarop een ruimtelijke figuur staat.',
  'schuine zijde':'De langste zijde van een rechthoekige driehoek, tegenover de rechte hoek.',
  'rechthoekig':'Met een hoek van precies 90 graden.',
  'evenredig':'Als het ene twee keer zo groot wordt, wordt het andere ook twee keer zo groot.',
  'lineair':'Er komt steeds hetzelfde bij (of af). De grafiek is een rechte lijn.',
  'exponentieel':'Het wordt steeds met hetzelfde getal vermenigvuldigd. Het gaat steeds sneller.',
  'halveringstijd':'De tijd waarin iets de helft kleiner wordt.',
  'formule':'Een rekenregel met letters, bijvoorbeeld K = 3 × u + 12.',
  'gelijkvormig':'Dezelfde vorm, maar groter of kleiner. Alle lengtes zijn met hetzelfde getal vermenigvuldigd.',
  'dichtheid':'Hoeveel gram 1 cm³ van een stof weegt.',
  'vermogen':'Hoeveel energie een apparaat per seconde gebruikt, in watt (W).',
  'kwh':'Kilowattuur: de energie die een apparaat van 1000 watt in 1 uur gebruikt.',
  'aanbetaling':'Het bedrag dat je meteen betaalt als je iets op afbetaling koopt.',
  'termijn':'Eén van de bedragen die je elke maand betaalt bij afbetalen.',
  'contant':'In één keer betalen.',
  'vastrecht':'Een vast bedrag dat je elke maand betaalt, hoeveel je ook gebruikt.',
  'netto':'Wat overblijft na aftrek (bijvoorbeeld na belasting of verpakking).',
  'bruto':'Het totaal, vóór aftrek.',
  'wisselkoers':'Hoeveel je van een andere munt krijgt voor 1 euro.',
  'gemiddelde snelheid':'Totale afstand gedeeld door totale tijd.',
  'snijverlies':'Het stuk materiaal dat je weggooit bij het op maat maken.',
  'kwartielafstand':'Q3 − Q1: hoe ver het middelste deel van de getallen uit elkaar ligt.',
  'spreidingsbreedte':'Grootste getal − kleinste getal.',
  'klassenmidden':'Het getal precies in het midden van een klasse, bijvoorbeeld 15 bij 10 – < 20.'
};
const WOORD_RE = new RegExp('\\b('+Object.keys(WOORDEN).sort((a,b)=>b.length-a.length).map(w=>w.replace(/ /g,'\\s')).join('|')+')\\b','i');
function woordenMarkeren(root){
  if(!root) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest('button,abbr,.term,svg,input,select,textarea,script')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
  const gehad=new Set();
  nodes.forEach(n=>{ const m=n.nodeValue.match(WOORD_RE); if(!m) return; const k=m[1].toLowerCase().replace(/\s+/g,' '); if(gehad.has(k)||!WOORDEN[k]) return; gehad.add(k);
    const r=document.createRange(); r.setStart(n,m.index); r.setEnd(n,m.index+m[1].length);
    const s=document.createElement('button'); s.type='button'; s.className='term'; s.textContent=m[1]; s.title=WOORDEN[k]; s.onclick=e=>{ e.preventDefault(); toonWoord(k) }; r.deleteContents(); r.insertNode(s) });
}
function toonWoord(k){ melding(`<b>${esc(k)}</b>: ${esc(WOORDEN[k])}`) }
// voorlezen: met de stem Aoede (Google, via de server van Op Niveau, zie aoede.js), anders met de Nederlandse stem van het apparaat.
// Alleen de opgavetekst gaat naar de server, nooit gegevens van de leerling. Elke zin wordt maar één keer opgenomen.
let STEM={uit:false,audio:null,bezig:false,actief:(()=>{ try{ return localStorage.getItem('ron-stem-actief')==='1' }catch(e){ return false } })()};
// noemer als rangtelwoord: 8 -> achtste, 3 -> derde, 2 -> half/halven
function breukWoorden(t,n){
  const T=['','één','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf','dertien','veertien','vijftien','zestien','zeventien','achttien','negentien'];
  const TT={20:'twintig',30:'dertig',40:'veertig',50:'vijftig',60:'zestig',70:'zeventig',80:'tachtig',90:'negentig',100:'honderd',1000:'duizend'};
  const N=+n; if(!/^\d+$/.test(n)||!/^\d+$/.test(t)) return t+' gedeeld door '+n;
  if(N===2) return t==='1'?'een half':t+' halven';
  if(N===4&&+t<4) return t==='1'?'een kwart':t+' kwart';
  let w; if(N<2) return t+' gedeeld door '+n; if(N===3) w='derde'; else if(N===8) w='achtste'; else if(N<20) w=T[N]+'de'; else if(TT[N]) w=TT[N]+'ste'; else if(N<100){ const e=T[N%10].replace('één','een'); w=e+(/e$/.test(e)?'ën':'en')+TT[N-N%10]+'ste' } else return t+' gedeeld door '+n;
  return (t==='1'?'een':t)+' '+w;
}
function voorleesTekst(){
  // Standaard voor alle vakken (onderwijskwaliteit/ronde/VOORLEZEN-STANDAARD.md): wat het kind ziet, één keer, in losse stukjes.
  const el=document.querySelector('#qbody'); if(!el) return '';
  const kloon=el.cloneNode(true);
  // geen plaatjes, invoer, verborgen tekst, eenheid naast het invulvak (staat al in de vraag) of tekst die het kind zelf moet lezen (.zelflezen)
  // lege invulstap: op de plek van het vakje "hoeveel" zeggen, anders hoort het kind "12 plus is 20" (blinde controle 16, 14-12)
  kloon.querySelectorAll('.leegstap').forEach(li=>{ const tn=[...li.childNodes].filter(n=>n.nodeType===3); const m=tn.find(n=>n.nodeValue.includes('…'));
    const eh=li.querySelector('.eh'); const e=eh&&eh.textContent.trim()!=='€'?eh.textContent.trim()+' ':''; if(m) m.nodeValue=m.nodeValue.replace(/€\s?…/,' hoeveel euro ').replace('…',' hoeveel '+e); else { const t=tn[tn.length-1]; if(t) t.nodeValue=t.nodeValue.replace(/\s*$/,' hoeveel ') } });
  // rekenteken tussen twee plaatjes (blokjes + blokjes) niet los voorlezen
  kloon.querySelectorAll('.figuur b').forEach(b=>{ if(/^[+−=×:]$/.test(b.textContent.trim())) b.remove() });
  // afgekorte dagen in een tabel voluit
  const EENH={km:'kilometer',hm:'hectometer',dam:'decameter',dm:'decimeter',cm:'centimeter',mm:'millimeter',kg:'kilogram',hg:'hectogram',mg:'milligram',kl:'kiloliter',hl:'hectoliter',dl:'deciliter',cl:'centiliter',ml:'milliliter',m:'meter',g:'gram',l:'liter'};
  const DAG={ma:'maandag',di:'dinsdag',wo:'woensdag',do:'donderdag',vr:'vrijdag',za:'zaterdag',zo:'zondag'};
  kloon.querySelectorAll('td,th').forEach(c=>{ const k=c.textContent.trim().toLowerCase().replace(/\.$/,''); if(DAG[k]) c.textContent=DAG[k] });
  kloon.querySelectorAll('svg,.tlijn,.strookschaal,.minknop,input,select,.schat,.schema,#modelpaneel,.cijferpad,#padTerug,.l,.eh,.zelflezen,[hidden],[aria-hidden="true"],.verborgen').forEach(x=>x.remove());
  kloon.querySelectorAll('br').forEach(x=>x.replaceWith(' '));
  kloon.querySelectorAll('.cijfergroep').forEach(x=>{ x.textContent=' '+x.textContent.trim().split('.').join(' punt ')+' ' }); // groot getal in groepjes: de stem zegt anders het antwoord al ("drie miljard")
  kloon.querySelectorAll('td').forEach(c=>{ if(c.classList.contains('leeg')&&/^\s*…?\s*$/.test(c.textContent)) c.textContent='leeg' }); // lege vakjes niet overslaan (checkronde 17-12)
  // breuken (teller boven, noemer onder) uitspreken als "7 achtste", niet als "78" (kijkboek/thread 16, 14-12); na een heel getal: "2 en 3 vierde"
  kloon.querySelectorAll('.breuk').forEach(b=>{ const t=(b.querySelector('sup')||{}).textContent, n=(b.querySelector('sub')||{}).textContent;
    const voor=b.previousSibling&&/\d\s*$/.test(b.previousSibling.textContent||'');
    if(t==null||n==null) return; b.replaceWith(' '+(voor?'en ':'')+breukWoorden(t.trim(),n.trim())+' ') });
  // machten in <sup> (na de breuken): 10<sup>?</sup> wordt "10 tot de macht hoeveel", 0,9<sup>t</sup> "0,9 tot de macht t"
  kloon.querySelectorAll('sup').forEach(x=>{ const e=x.textContent.trim(); x.replaceWith(e==='2'?' kwadraat ':' tot de macht '+(/^[?…]$/.test(e)?'hoeveel':e.replace(/^[−-]/,'min '))+' ') });
  kloon.querySelectorAll('.nr').forEach(x=>{ x.textContent=' '+x.textContent.trim().replace(/[.)]?$/,'. ') });
  // meerkeuze: eerst zeggen dat er keuzes komen, anders klinkt een keuze als het antwoord (Sander 14-12, weegschaal: "Ze zijn even zwaar")
  kloon.querySelectorAll('.opties:not(.tegels)').forEach(d=>{ if(d.querySelectorAll('.optie').length>1) d.prepend(' Kies een antwoord. ') });
  // losse stukjes met een pauze: keuzes, koppelvakjes, lijstjes, tabelcellen, knoppen, stappen
  kloon.querySelectorAll('.optie,.kp,.sabstap,li,td,th,button:not(.term)').forEach(o=>{ const t=o.textContent.replace(/\s+/g,' ').trim(); o.textContent=t?' '+(/[=+−×:]\s*\?$/.test(t)?t+' ':t.replace(/[.?!:]?$/,m=>m==='?'||m==='!'?m+' ':'. ')):' ' });
  kloon.querySelectorAll('.eyebrow,.bronkop,.vkaart').forEach(e=>e.append('. '));
  kloon.querySelectorAll('.bronvoet').forEach(e=>{ if(!/[.?!:]\s*$/.test(e.textContent)) e.append('. ') });
  // na de vraag een pauze, anders plakt de som aan de eerste stap ("52 keer 32 52 keer 30")
  kloon.querySelectorAll('.vraag').forEach(e=>{ if(!/[.?!:]\s*$/.test(e.textContent)) e.append('. ') }); kloon.querySelectorAll('.bronkop>span').forEach(e=>e.prepend('. '));
  kloon.querySelectorAll('p,div,h2,h3,tr,caption').forEach(e=>e.append(' '));
  return kloon.textContent.replace(/[★☆]{3,5}/g,m=>' '+[...m].filter(c=>c==='★').length+' van de '+[...m].length+' sterren ').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu,' ').replace(/(\bschaal\s+)(\d[\d .]*?) : (\d[\d .]*\d|\d)/gi,'$1$2 op $3').replace(/(\d)\s*:\s*…?\s*(?=[.?!]|$)/g,'$1 op hoeveel').replace(/(\d)\s?min\b/g,'$1 minuten').replace(/\^\s*\(([^)]*)\)/g,' tot de macht $1 ').replace(/\^\s*(−?[\d,]+)/g,' tot de macht $1 ').replace(/\b([Kk]olom)\s+(ma|di|wo|do|vr|za|zo)\b/g,(m,k,d)=>k+' '+DAG[d]).replace(/(\d)\s*([½¼¾⅓⅔⅛])/g,'$1 en $2').replace(/½/g,' een half ').replace(/¼/g,' een kwart ').replace(/¾/g,' driekwart ').replace(/⅓/g,' een derde ').replace(/⅔/g,' twee derde ').replace(/⅛/g,' een achtste ').replace(/\?(?=\s*[=+−×:<>])/gu,(m,i,s)=>/\p{L}\s*$/u.test(s.slice(Math.max(0,i-40),i))?m:' hoeveel ').replace(/([=+−×:]\s*)\?/g,'$1 hoeveel? ').replace(/€\s?…/g,' hoeveel euro ').replace(/=\s*…/g,'= hoeveel ').replace(/(\d)…/g,'$1, enzovoort. ').replace(/…/g,' ').replace(/€\s?(−?\d{1,3}(?:\.\d{3})+|−?\d+)(?:,(-|\d{1,2}))?/g,(m,e,c)=>{ const ct=c&&c!=='-'?Number(c.padEnd(2,'0')):0; return e==='0'&&ct?' '+ct+' cent ':' '+e+' euro'+(ct?(ct<10?' en '+ct+' cent':' '+ct):'')+' ' }).replace(/𝍸|\|{1,5}(?=[\s.,]|$)/gu,(m,i,s)=>m==='𝍸'||/[\s.]$/.test(s.slice(Math.max(0,i-1),i))?' ':m).replace(/\bt\/m\b/g,'tot en met').replace(/\bkm\/u\b/g,'kilometer per uur').replace(/\bm\/s\b/g,'meter per seconde').replace(/\bMbit\/s\b/g,'megabit per seconde').replace(/\bkB\/s\b/g,'kilobyte per seconde').replace(/(km|hm|dam|dm|cm|mm|kg|hg|mg|kl|hl|dl|cl|ml|m|g|l)\b(?![²³\/\p{L}])/gu,(e,_,i,s)=>/(?:\d\s?|\b(?:[Hh]oeveel|in|naar|per|halve|hele)\s)$/.test(s.slice(Math.max(0,i-40),i))?' '+EENH[e]+' ':e).replace(/(mm|cm|dm|m|km)²/gu,(m,e,i,s)=>/[\p{L}\d]$/u.test(s.slice(Math.max(0,i-2),i))?m:' vierkante '+({mm:'millimeter',cm:'centimeter',dm:'decimeter',m:'meter',km:'kilometer'})[e]+' ').replace(/(mm|cm|dm|m)³/gu,(m,e,i,s)=>/[\p{L}\d]$/u.test(s.slice(Math.max(0,i-2),i))?m:' kubieke '+({mm:'millimeter',cm:'centimeter',dm:'decimeter',m:'meter'})[e]+' ').replace(/(\d|\))(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(m,d,mi,e)=>{ const n=[...e].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''); return !mi&&n==='2'?d+' kwadraat ':d+' tot de macht '+(mi?'min ':'')+n+' ' }).replace(/(\d+,\d+)\s?\/\s?(\d+)/g,'$1 gedeeld door $2').replace(/^[\s\S]*$/,s=>vervangZonderVoor(s,/(\d{1,3})\s?\/\s?(\d{1,3})(?![\d\/]|,\d)/g,/[\d\/.,]$/,(m,t,n)=>' '+breukWoorden(t,n)+' ')).replace(/een half\s+deel/g,'de helft').replace(/(\d)\s*–\s*<?\s*(\d)/g,'$1 tot $2').replace(/\s–\s/g,', ').replace(/–/g,' ').replace(/(\p{L})\s?\/\s?(?=\p{L})/gu,'$1 per ').replace(/→/g,' naar ').replace(/≈/g,' is ongeveer ').replace(/√\s?/g,' de wortel van ').replace(/·/g,', ').replace(/\s?=\s?/g,' is ').replace(/\s?\+\s?/g,' plus ').replace(/\s≤\s/g,' kleiner dan of gelijk aan ').replace(/\s≥\s/g,' groter dan of gelijk aan ').replace(/\s<\s/g,' kleiner dan ').replace(/\s>\s/g,' groter dan ').replace(/(^|[^\d,.])([−-]?\s?1)\s?°C/g,'$1$2 graad Celsius').replace(/°C/g,' graden Celsius').replace(/°/g,' graden').replace(/×/g,' keer ').replace(/(verhouding\s+)(\d+(?:\s*:\s*\d+)+)/g,(m,a,b)=>a+b.replace(/\s*:\s*/g,' staat tot ')).replace(/\s+:\s+(?=[\d(−-]|hoeveel)/g,' gedeeld door ').replace(/\s+:(?=\s+\p{L})/gu,':').replace(/\sof\s:\)/g,' of gedeeld door)').replace(/\(−\s?(\d+)\)\s?kwadraat/g,' min $1 tussen haakjes, kwadraat').replace(/(^|[^\d)\p{L}]\s?)−\s?(\d+)\s?kwadraat/gu,'$1min, $2 kwadraat, zonder haakjes').replace(/−/g,' min ').replace(/€\s?/g,'euro ').replace(/%/g,' procent').replace(/²/g,' kwadraat').replace(/³/g,' tot de derde').replace(/\s+([.,?!])/g,'$1').replace(/([.?!])(\s*[.?!])+/g,'$1').replace(/\s+/g,' ').trim()
}
function stopVoorlezen(){ try{ aoedeStop() }catch(e){} try{ if(STEM.audio){ STEM.audio.pause(); STEM.audio=null } }catch(e){} try{ speechSynthesis.cancel() }catch(e){} STEM.bezig=false }
const bezigMetVoorlezen=()=>STEM.bezig||AOEDE.bezig||!!(window.speechSynthesis&&speechSynthesis.speaking);
function voorlezen(){
  if(bezigMetVoorlezen()){ stopVoorlezen(); return }
  const t=voorleesTekst(); if(!t) return;
  // stem Aoede (aoede.js); nooit de computerstem (vaste regel Sander 12-12)
  aoedeLees([{taal:'nl',t}],{tempo:leesTempo(),aoedeTempo:roosTempo(),stem:()=>_stem||besteStem()});
}
const STEM_SLEUTEL='ron-stem';
// ----- stem van het apparaat: altijd een Nederlandse (nl-NL) stem, rustig tempo -----
// Veel apparaten hebben ook een Vlaamse stem (nl-BE, bv. "Ellen" op iPad/Mac, "Arnaud"/"Dena" in Edge). Die kwam vaak als eerste
// uit de lijst. We geven daarom elke stem punten en kiezen de beste uit Nederland. Chrome laadt de stemmen pas na een moment in.
const STEM_VL=/belg|vlaams|flemish|ellen|arnaud|dena\b/i;
const STEM_GEK=/\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
function stemScore(v){
  const lang=String(v.lang||'').replace('_','-').toLowerCase(), naam=String(v.name||'');
  if(!/^nl/.test(lang)&&!/dutch|nederlands/i.test(naam)) return -1;
  if(STEM_GEK.test(naam)) return -1;   // zing- en grapstemmen van de Mac (Bells, Organ, Cellos...): klinken als muziek, nooit kiezen
  let p=10;
  if(lang==='nl-nl') p+=100; else if(lang!=='nl-be') p+=40;
  if(lang==='nl-be'||STEM_VL.test(naam)) p-=8;     // Vlaams: alleen als er niets anders is
  if(/natural|online|neural|premium|enhanced|verbeterd/i.test(naam)) p+=25;     // Edge/Safari: de mooiere stemmen
  if(/google/i.test(naam)) p+=20;                                               // Chrome en Chromebook: "Google Nederlands"
  if(/xander|claire|fenna|colette|maarten|laura|frank|hanna|ruben/i.test(naam)) p+=8;
  return p;
}
let _stem=null, _stemGezocht=false;
function besteStem(){
  if(!('speechSynthesis' in window)) return null;
  const lijst=speechSynthesis.getVoices()||[]; if(!lijst.length) return null;
  let beste=null, top=-1; lijst.forEach(v=>{ const p=stemScore(v); if(p>top){ top=p; beste=v } });
  _stemGezocht=true; _stem=top>=0?beste:null; return _stem;
}
function stemmenKlaar(){
  return new Promise(ok=>{
    if(!('speechSynthesis' in window)) return ok(null);
    if(speechSynthesis.getVoices().length) return ok(besteStem());
    let klaar=false; const af=()=>{ if(klaar) return; klaar=true; ok(besteStem()) };
    try{ speechSynthesis.addEventListener('voiceschanged',af,{once:true}) }catch(e){}
    setTimeout(af,1200);
  });
}
try{ if('speechSynthesis' in window){ speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged',()=>{ _stem=null; besteStem() }) } }catch(e){}
// tempo: groep 3–4 (niveau 1–2) het rustigst, daarna iets sneller. Met de knop 🐢 kan het nog langzamer.
const leesLangzaam=()=>{ try{ if(typeof S!=='undefined'&&S&&S.leesLangzaam!==undefined) return !!S.leesLangzaam; return localStorage.getItem(STEM_SLEUTEL+'-langzaam')==='1' }catch(e){ return false } };
function zetLeesLangzaam(aan){
  try{ if(typeof S!=='undefined'&&S){ S.leesLangzaam=aan; bewaar(false) } }catch(e){}
  try{ localStorage.setItem(STEM_SLEUTEL+'-langzaam',aan?'1':'0') }catch(e){}
  const b=document.getElementById('tempoKnop'); if(b){ b.textContent=aan?'🐢 Langzaam':'🐇 Gewoon tempo'; b.classList.toggle('aan',aan) }
  if(bezigMetVoorlezen()){ stopVoorlezen(); setTimeout(()=>{ try{ voorlezen() }catch(e){} },150) }
}
function leesNiveau(){ try{ if(typeof Q!=='undefined'&&Q&&Q.it&&Q.it.niv) return Q.it.niv; if(typeof S!=='undefined'&&S&&S.niv) return S.niv }catch(e){} return 6 }
function leesTempo(){ const n=leesNiveau(); const t=n<=2?.75:n<=4?.85:.95; return leesLangzaam()?Math.round(t*.8*100)/100:t }
// ElevenLabs-stem: dezelfde verhouding, maar die stem praat van zichzelf al rustiger
const roosTempo=()=>Math.max(.7,Math.min(1,leesTempo()+.1));
function zinnen(t){ return String(t).replace(/([.!?])\s+/g,'$1\n').split('\n').map(z=>z.trim()).filter(Boolean) }   // alleen bij punt + spatie: 1.000 blijft heel
function apparaatStem(t,tempo){
  if(!('speechSynthesis' in window)){ melding('Voorlezen werkt niet in deze browser.'); return }
  const s=window.speechSynthesis; s.cancel();
  const r=tempo||leesTempo();
  STEM.bezig=true;
  stemmenKlaar().then(stem=>{
    if(!STEM.bezig) return;   // intussen gestopt
    STEM.bezig=false;
    // zin voor zin: geeft een korte rustpauze en voorkomt dat Chrome lange teksten halverwege afbreekt
    zinnen(t).forEach(z=>{ const u=new SpeechSynthesisUtterance(z); u.lang=stem?stem.lang:'nl-NL'; if(stem) try{ u.voice=stem }catch(e){} u.rate=r; u.pitch=1; s.speak(u) });
  });
}
async function stemSleutel(t){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('roos|'+t)); return [...new Uint8Array(b)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('') }
async function stemRoos(t){
  if(STEM.uit||!serverModus()||t.length>400||!window.crypto||!crypto.subtle) return false;
  try{
    const k=await stemSleutel(t), url='https://stem.rekenen-op-niveau.local/'+k; let blob=null, cache=null;
    try{ cache=await caches.open('ron-stem'); const hit=await cache.match(url); if(hit) blob=await hit.blob() }catch(e){}
    if(!blob){
      const j=await fetch(serverUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({actie:'tts',tekst:t,id:S&&S.id,code:S&&S.code})}).then(r=>r.json());
      if(!j.ok||!j.audio){ if(j.uit||j.op||/Onbekende actie/i.test(j.fout||'')){ STEM.uit=true; if(j.uit){ STEM.actief=false; try{ localStorage.removeItem('ron-stem-actief') }catch(e){} } } return false }
      const bin=atob(j.audio), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
      blob=new Blob([u8],{type:j.mime||'audio/mpeg'});
      try{ if(cache) await cache.put(url,new Response(blob.slice(0),{headers:{'Content-Type':blob.type}})) }catch(e){}
    }
    if(!STEM.bezig) return true;   // intussen gestopt
    const a=new Audio(URL.createObjectURL(blob)); STEM.audio=a; try{ a.preservesPitch=true; a.playbackRate=roosTempo() }catch(e){} a.onended=()=>{ STEM.bezig=false; STEM.audio=null };
    await a.play(); if(!STEM.actief){ STEM.actief=true; try{ localStorage.setItem('ron-stem-actief','1') }catch(e){} } return true;
  }catch(e){ return false }
}
// ----- docent: voorleesstem aan/uit en verbruik -----
async function docStem(aan){
  if(DOC.data&&DOC.data.lokaal){ melding('Dit werkt alleen met de server.'); return }
  try{ DOC.stem=await api('steminstelling',Object.assign({docentcode:DOC.code},aan===undefined?{}:{aan})); if(aan!==undefined){ STEM.uit=!aan } go('docentStem') }
  catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentStem=function(){
  const s=DOC.stem||{}; const pct=s.max?Math.round(100*s.gebruikt/s.max):0;
  return `<div class="wrap smal"><div class="top"><h1>Voorleesstem</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button></div><div class="kaart">
   <p style="margin-top:0">Status: <b>${!s.ingesteld?'nog niet ingesteld':s.aan?'aan (stem van ElevenLabs)':'uit (stem van het apparaat)'}</b></p>
   ${s.ingesteld?`<p>Verbruik deze maand: <b>${s.gebruikt} van ${s.max}</b> tekens (${pct}%).</p>${balk(pct,'var(--knop)')}<p class="zacht klein">Is het maximum bereikt, dan leest de app voor met de stem van het apparaat. Een zin die al eens is voorgelezen, kost op hetzelfde apparaat geen tekens meer.</p>`:
   `<p class="zacht">Vul in Apps Script bij Projectinstellingen › Scripteigenschappen <b>ELEVENLABS_KEY</b> en <b>ELEVENLABS_VOICE</b> in en implementeer opnieuw.</p>`}
   ${s.fout?`<p class="zacht klein">Laatste melding van ElevenLabs: ${esc(s.fout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start">${s.ingesteld?(s.aan?`<button class="knop zacht" onclick="docStem(false)">Stem uitzetten</button>`:`<button class="knop" onclick="docStem(true)">Stem aanzetten</button>`):''}<button class="knop zacht" onclick="docStem()">Vernieuwen</button></div></div></div>`;
};
