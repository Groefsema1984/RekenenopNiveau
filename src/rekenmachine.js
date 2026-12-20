// ===== Rekenmachine (alleen bij opgaven waar die in de rekentoets ook mag) =====
let RM={uit:'',hist:''};
function toonRekenmachine(){
  if(!Q||!Q.it.rm) return; Q.it.rmGebruikt=true;
  const el=$('#rekenmachine'); el.hidden=!el.hidden; if(el.hidden) return;
  const t=['C','(',')','÷','7','8','9','×','4','5','6','−','1','2','3','+','0',',','%','='];
  el.innerHTML=`<div class="rm"><div class="rmkop"><b>🧮 Rekenmachine</b><button onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><div class="rmhist">${esc(RM.hist)}</div><div class="rmscherm" id="rmScherm">${esc(RM.uit)||'0'}</div>
    <div class="rmtoetsen">${t.map(k=>`<button class="${/[÷×−+=]/.test(k)?'op':k==='C'?'wis':''}" onclick="rmToets('${k}')">${k}</button>`).join('')}<button onclick="rmToets('√')">√</button><button onclick="rmToets('π')">π</button><button onclick="rmToets('^')">xʸ</button><button onclick="rmToets('⌫')">⌫</button><button class="op" onclick="rmNaarAntw()" title="Zet in antwoordvak">→ vak</button></div></div>`;
}
// De rekenlogica staat in rekenmachine-kern.js (OPN_RM, zelfde bestand als in Pabo op Niveau).
// Na = rekent een rekenteken door met de uitkomst; een cijfer begint een nieuwe som.
function rmToets(k){
  if(!RM.rm) RM.rm=OPN_RM.nieuw();
  const voor=RM.rm.scherm();
  RM.rm.druk(k);
  if(k==='C') RM.hist=''; else if(k==='=' && voor && RM.rm.klaar) RM.hist=voor+' =';
  RM.uit=RM.rm.scherm();
  const sch=$('#rmScherm'); sch.textContent=RM.uit||'0'; sch.scrollLeft=sch.scrollWidth; $('.rmhist').textContent=RM.hist;
}
// In het antwoordvak komt de uitkomst zonder duizendtallenpunt (500000), zodat het nakijken hem altijd goed leest.
function rmNaarAntw(){
  const a=$('#antw'); if(!a||a.disabled||!RM.rm) return;
  if(!RM.rm.klaar) rmToets('=');
  if(!RM.rm.klaar) return;
  a.value=OPN_RM.kaal(RM.rm.ans); $('#rekenmachine').hidden=true;
}
