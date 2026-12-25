// Op Niveau © 2026. Gedeeld door de app (docentdashboard, rapport) en het kwaliteitsdashboard (kwaliteit/index.html laadt ../src/kdkaart.js).
// Gebruikt alleen esc() van de pagina die dit bestand laadt.
// Kerndoelenkaart per school (kerndoelen-advies 24-12): per kerndoel en per groep hoeveel leerlingen er dit schooljaar
// minstens één leerdoel van oefenden, over alle apps. Invoer: het antwoord van de server-actie 'kerndoelkaart'.
// De server telt alleen per groep en verbergt kleine aantallen: 'w' = 1 tot 4, [lo,hi] = vaste klasse van 5 (nooit een exact getal).
const KD_VAKNAAM={rekenen:'Rekenen',taal:'Taal',lezen:'Begrijpend Lezen',engels:'Engels',topo:'Topo',typen:'Typen',geschiedenis:'Geschiedenis',natuur:'Natuur & Techniek',verkeer:'Verkeer',burgerschap:'Burgerschap',digitaal:'Digitaal op Niveau'};
// Kleine aantallen staan er nooit als getal: 'w' (1-4) = lege cel; [lo,hi] = vaste klasse (hi niet boven de groepsgrootte tonen).
function kdCel(v,g){ if(g.klein) return '<td class="zacht">–</td>';
  if(v==='w') return '<td aria-label="minder dan 5"></td>';
  if(Array.isArray(v)){ const lo=+v[0], hi=Math.min(+v[1],+g.totaal); return `<td><b>${hi>lo?`${lo} tot ${hi}`:lo}</b> van ${+g.totaal}</td>` } // K5: vaste klassen [5,9], [10,14] …, nooit een exact getal
  return `<td>${+v>0?`<b>${+v}</b> van ${+g.totaal}`:'<span class="zacht">0</span>'}</td>` }
function kdKaartHtml(k){
  if(!k||!k.kerndoelen||!Array.isArray(k.groepen)||!k.groepen.length) return '';
  const lg=k.leergebieden||{}, wet=k.wet||[], gr=k.groepen;
  // Welke apps tellen bij deze school mee (server: geteld = getelde apps die de school heeft). Een kerndoel met alleen leerdoelen uit apps die niet tellen: "nog niet geteld", nooit 0.
  const geteld=Array.isArray(k.geteld)?k.geteld:(k.apps||[]);
  const telt=x=>!Array.isArray(x.apps)||x.apps.some(a=>geteld.includes(a));
  // basisschool: alleen po-kerndoelen; vo-school: alleen vo-kerndoelen; beide soorten groepen: allebei
  const po=gr.some(g=>/^groep\s*\d/i.test(String(g.groep||g.naam||''))), vo=gr.some(g=>!/^groep\s*\d/i.test(String(g.groep||g.naam||'')));
  const codes=Object.keys(k.kerndoelen).filter(c=>(po&&c.includes('-PO-'))||(vo&&c.includes('-VO-')));
  const kop=`<tr><th>Kerndoel</th>${gr.map(g=>`<th>${esc(g.naam)}${g.klein?'<br><span class="klein zacht">minder dan 5 leerlingen</span>':`<br><span class="klein zacht">${+g.totaal} leerlingen</span>`}</th>`).join('')}</tr>`;
  const leeg=t=>gr.map(()=>`<td class="zacht">${t}</td>`).join('');
  const blok=Object.keys(lg).map(l=>{ const eigen=codes.filter(c=>c.startsWith(l+'-')); if(!eigen.length) return '';
    const st=wet.includes(l)?'wet sinds 1-8-2026':'conceptkerndoelen (SLO 2025), beoogd vanaf 1-8-2027';
    return `<tr class="kdlg"><th colspan="${gr.length+1}">${esc(lg[l])} <span class="klein zacht">${esc(st)}</span></th></tr>`+eigen.map(c=>{ const x=k.kerndoelen[c], code=c.replace(/^[A-Z]{2}-/,'').replace('-',' ');
      if(!x.ld) return `<tr class="zacht"><td><b>${esc(code)}</b> ${esc(x.t)}<br><span class="klein">nog niet in Op Niveau</span></td>${leeg('–')}</tr>`;
      if(!telt(x)){ const pakket=Array.isArray(k.geteld)&&x.apps.some(a=>(k.apps||[]).includes(a)), w=pakket?'niet in uw pakket':'nog niet geteld';
        return `<tr class="zacht"><td><b>${esc(code)}</b> ${esc(x.t)}<br><span class="klein">${w} (${esc(x.apps.map(a=>KD_VAKNAAM[a]||a).join(', '))})</span></td>${leeg(w)}</tr>` }
      return `<tr><td><b>${esc(code)}</b> ${esc(x.t)}<br><span class="klein zacht">${+(x.ldGeteld??x.ld)} ${+(x.ldGeteld??x.ld)===1?'leerdoel':'leerdoelen'} in Op Niveau</span></td>${gr.map(g=>kdCel(g.cel&&g.cel[c],g)).join('')}</tr>` }).join('') }).join('');
  const namen=geteld.map(a=>KD_VAKNAAM[a]||a);
  const niet=(k.nietIn||[]).filter(l=>lg[l]).map(l=>lg[l]);
  const topo=k.uitleg&&k.uitleg.topo&&geteld.includes('topo')?' '+esc(k.uitleg.topo):'';
  return `<div class="kaart tabelwrap kdkaart"><h3>Kerndoelenkaart</h3>
    <p class="klein zacht">Per kerndoel: hoeveel leerlingen van de groep er sinds ${esc(String(k.sinds||'').split('-').reverse().map(x=>String(+x)).join('-'))} minstens één leerdoel van oefenden, in de vakken van Op Niveau samen. Opgeteld per groep, zonder namen. Bij minder dan 5 leerlingen laten we de cel leeg. Kleine aantallen tonen we als bereik, zodat niemand herkenbaar is. Dit is een beeld van het oefenen in Op Niveau. Het is geen toets en geen oordeel over de groep.</p>
    <table class="rtabel"><thead>${kop}</thead><tbody>${blok}${niet.length?`<tr class="zacht"><td colspan="${gr.length+1}">${esc(niet.join(' en '))}: nog niet in Op Niveau</td></tr>`:''}</tbody></table>
    <p class="klein zacht">Nederlands en rekenen en wiskunde: Besluit vernieuwde kerndoelen (Stb. 2026, 198), wet sinds 1-8-2026. Andere vakken: conceptkerndoelen (SLO 2025); de nummers volgen de AMvB. Geteld: ${esc(namen.join(', ')||'geen')}.${topo}${Array.isArray(k.geteld)?'':' Verkeer, Begrijpend Lezen en Typen tellen nog niet mee.'}</p></div>` }
