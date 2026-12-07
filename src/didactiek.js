// ===== Rekendidactiek: handelingsniveau, model bij vastlopen, automatiseren met tempo =====
// Handelingsmodel (drieslag): concreet (plaatje van echte dingen: rekenrek, geld, klok) → model (strook, getallenlijn,
// verhoudingstabel, schema) → formeel (kale som of tekst). Bij vastlopen zakt de leerling eerst een stap terug naar
// het model, voordat de volledige uitwerking komt.
//
// Het handelingsniveau wordt per leerdoel afgeleid (zie handelingsniveau()); HANDELING legt het vast waar de afleiding
// niet klopt. Een rekencoördinator kan deze lijst aanvullen zonder de leerdoelen zelf te veranderen.
const HANDELING = {
  'G01.tellen':'concreet','G01.splitsen':'concreet','G01.dubbel':'concreet','V01.dubbel':'concreet','V01.eerlijk':'concreet','V01.groepjes':'concreet',
  'M01.klok':'concreet','M01.geld':'concreet','M01.lengte':'concreet'
};
const HANDELING_NAAM = {concreet:'Concreet',model:'Model',formeel:'Formeel'};
// Automatiseren: deze leerdoelen moeten op den duur snel én goed gaan. Tempo wordt los van de beheersing bijgehouden.
const AUTOMATISEREN = ['G01.plusmin','G01.splitsen','G01.dubbel','G02.tafels','V02.keerverdelen','G02.tot100'];
function heeftModel(ld){
  if(ld.tabel) return true;
  if(!ld.anders) return false;
  try{ const a=ld.anders(ld.gen(RNG(7))); return !!(a&&a.svg) }catch(e){ return false }
}
function handelingsniveau(ld){
  if(HANDELING[ld.id]) return HANDELING[ld.id];
  if(ld.niv<=3&&ld.fig&&['getalbegrip','tijd','vtabel','eenheden'].includes(ld.sub)) return 'concreet';
  if(heeftModel(ld)) return 'model';
  return 'formeel';
}
function didactiekLabels(){
  LDS.forEach(ld=>{ ld.handeling=handelingsniveau(ld); if(AUTOMATISEREN.includes(ld.id)) ld.auto=true });
}
// Stap terug naar het model: na een fout op trede 3 (zelf doen) staat bij de volgende opgave van dit leerdoel het model
// er meteen bij. Alleen bij oefenen, niet in toetsen.
function modelSteun(it){
  try{
    if(!SES||SES.soort!=='oefen'||it.trede!==3||it.bron==='spiegel') return '';
    const x=ldS(it.ld); if(!(x.frij>=1)) return '';
    const m=modelHtml(it)||vormModel(it); if(!m) return '';
    return `<div class="uitlegblok modelsteun"><span class="eyebrow">Vorige keer ging het mis · gebruik het model</span>${m}</div>`;
  }catch(e){ return '' }
}
// ----- docent: tempo bij automatiseren, handelingsniveau van de lastigste leerdoelen, opdrachten -----
function docentExtraHtml(){
  const auto=LDS.filter(l=>l.auto&&ldS(l.id).tempo);
  const tempo=auto.length?`<p class="klein"><b>Automatiseren (tempo bij goede antwoorden):</b> ${auto.map(l=>{ const x=ldS(l.id); return `${esc(l.naam)} ${nl(x.tempo,1)} s${x.tempo<=AUTO_SEC?' ✓ geautomatiseerd':''}` }).join(' · ')}</p>`:'';
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&ldS(l.id).b<50);
  const per={}; zwak.forEach(l=>{ per[l.handeling]=(per[l.handeling]||0)+1 });
  const hand=zwak.length?`<p class="klein"><b>Lastige leerdoelen op dit niveau naar handelingsniveau:</b> ${Object.entries(per).map(([k,v])=>`${HANDELING_NAAM[k]||k} ${v}`).join(' · ')}. ${per.formeel>=2?'Tip: laat bij deze onderdelen eerst een model tekenen (strook, getallenlijn, verhoudingstabel).':''}</p>`:'';
  const op=Object.entries(S.opdr||{}); const opd=op.length?`<p class="klein"><b>Opdrachten:</b> ${op.map(([k,v])=>`${v.g} van ${v.n} goed (${datumKort(v.u)})`).join(' · ')}</p>`:'';
  const vast=S.vast&&Object.keys(S.vast).length?`<p class="klein"><b>Vastgelopen op:</b> ${Object.entries(S.vast).map(([n,t])=>`Niveau ${n} (${datumKort(t)})`).join(', ')}</p>`:'';
  const hulp=(S.tafelkaart||S.rustig||S.leessteun||S.rekensteun)?`<p class="klein"><b>Hulpmiddelen aan:</b> ${[S.leessteun?'dyslexiemodus':'',S.rekensteun?'dyscalculiemodus':'',S.tafelkaart?'tafelkaart':'',S.rustig?'rustige modus':'',extraTijd()?'50% extra tijd bij toetsen':''].filter(x=>x).join(', ')}</p>`:'';
  return tempo+hand+opd+vast+hulp;
}
didactiekLabels();
// ----- hulpmiddel tafelkaart (Protocol ERWD): aan te zetten bij Account, vooral voor leerlingen met dyscalculie -----
// Alleen bij oefenen en op niveaus zonder rekenmachine; in toetsen niet. Gebruik wordt bij de opgave bewaard.
function tafelkaartKnop(it){
  if(!(S.tafelkaart||rekenSteun())||it.rm||!SES||SES.soort!=='oefen') return '';
  if(rekenSteun()) return `<button class="rmknop" onclick="toonHulpkaart('tafel')" title="Tafelkaart, honderdveld en plaatswaarde">📋 Hulpkaart</button>`;
  return `<button class="rmknop" onclick="toonTafelkaart()" title="Tafelkaart">✖️ Tafelkaart</button>`;
}
function toonTafelkaart(){
  const el=$('#rekenmachine'); if(!el) return; if(!el.hidden&&el.dataset.soort==='tk'){ el.hidden=true; return }
  if(Q&&Q.it) Q.it.tkGebruikt=true;
  const r=[...Array(10)].map((_,i)=>`<tr><th>${i+1}</th>${[...Array(10)].map((_,j)=>`<td>${(i+1)*(j+1)}</td>`).join('')}</tr>`).join('');
  el.dataset.soort='tk'; el.hidden=false;
  el.innerHTML=`<div class="kaart tafelkaart"><div class="mkop"><b>Tafelkaart</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><div class="tabelwrap"><table><thead><tr><th>×</th>${[...Array(10)].map((_,j)=>`<th>${j+1}</th>`).join('')}</tr></thead><tbody>${r}</tbody></table></div></div>`;
}
function zetTafelkaart(aan){ S.tafelkaart=aan; bewaar(); melding(aan?'De tafelkaart staat aan bij het oefenen.':'De tafelkaart staat uit.'); if(scherm==='account') go('account') }
