// Op Niveau © 2026. Gedeeld door de app (docentdashboard, rapport) en het kwaliteitsdashboard (kwaliteit/index.html laadt ../src/kdkaart.js).
// Gebruikt alleen esc() van de pagina die dit bestand laadt.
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
