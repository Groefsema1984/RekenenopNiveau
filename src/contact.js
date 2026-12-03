// Rekenen op Niveau © 2026 Op Niveau. Contactformulier en demofilmpje.
// Contact: het bericht gaat via het eigen mailprogramma naar info@ (mailto). De app bewaart niets: geen naam, geen e-mailadres.
const CONTACT_APP = 'rekenen';
const CONTACT_MAIL = 'info@taalenrekenenopniveau.nl';
const DEMOFILM = { src:'demo/uitleg-v4.mp4', poster:'demo/poster-v4.jpg', duur:'3 minuten' };

SCHERMEN.contact = function(){
  const rol = (S&&S.naam)?'leerling':'';
  const opt = (w,t)=>`<option value="${w}" ${w===rol?'selected':''}>${t}</option>`;
  return `<section class="foto held klein"><div class="in"><div><span class="eyebrow">Contact</span><h1>Stel je vraag</h1>
     <p>Een vraag over de app, een idee, of wilt u met uw school meedoen? Stuur ons een mail. U krijgt binnen een paar werkdagen antwoord.</p></div></div></section>
   <div class="wrap" style="max-width:680px"><div class="kaart" id="contactKaart">
    <form id="contactForm" onsubmit="contactVerstuur(event)" novalidate>
     <label class="label" for="cRol">Ik ben</label>
     <select id="cRol">${opt('','Kies…')}${opt('ouder','Ouder of verzorger')}${opt('leerkracht','Leerkracht of docent')}${opt('schoolleiding','Schoolleiding of bestuur')}${opt('leerling','Leerling')}${opt('anders','Iets anders')}</select>
     <label class="label" for="cOnderwerp">Onderwerp</label><input type="text" id="cOnderwerp" maxlength="120">
     <label class="label" for="cBericht">Bericht</label><textarea id="cBericht" rows="6" maxlength="3000"></textarea>
     <p class="zacht klein" style="margin:12px 0 0">Na een klik op de knop opent uw eigen mailprogramma met het bericht erin. De app bewaart niets. Uw mail beantwoorden we en daarna verwijderen we hem. Leerlingen: vraag het eerst aan je ouder of leerkracht.</p>
     <div class="voet"><button class="knop vol" id="cKnop" type="submit">Open mijn mailprogramma</button></div>
    </form></div>
    <p class="mid zacht klein" style="margin-top:16px">Liever mailen? <a href="mailto:${CONTACT_MAIL}">${CONTACT_MAIL}</a></p>
    <p class="mid"><a href="#" onclick="go(S&&S.niv?'home':'welkom');return false">← Terug</a></p></div>${VOET()}`;
};

function contactMailto(v){
  const tekst = `${v.bericht}${v.rol?'\n\n('+v.rol+')':''}`;
  return `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent(v.onderwerp||'Vraag over '+(CONTACT_APP==='taal'?'Taal':'Rekenen')+' op Niveau')}&body=${encodeURIComponent(tekst)}`;
}
function contactVerstuur(e){
  if(e) e.preventDefault();
  const v = { rol:$('#cRol').value, onderwerp:$('#cOnderwerp').value.trim(), bericht:$('#cBericht').value.trim() };
  if(!v.rol){ melding('Kies wie u bent.'); return }
  if(v.bericht.length<5){ melding('Vul uw bericht in.'); return }
  location.href=contactMailto(v);
  $('#contactKaart').insertAdjacentHTML('beforeend',`<div class="fb hint" style="margin-top:16px"><b>Uw mailprogramma opent nu.</b><p>Opent er niets? Mail dan naar <a href="mailto:${CONTACT_MAIL}">${CONTACT_MAIL}</a>. U kunt uw tekst hierboven kopiëren.</p></div>`);
}

// ---------- demofilmpje ----------
function demoFilm(){
  if(document.getElementById('filmVenster')) return;
  const d=document.createElement('div'); d.id='filmVenster'; d.className='filmvenster'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','Uitlegfilmpje: zo werkt het');
  d.innerHTML=`<div class="filmkader"><button class="filmsluit" onclick="demoFilmSluit()" aria-label="Sluiten">✕</button>
    <video id="demoVideo" controls playsinline preload="metadata" poster="${DEMOFILM.poster}"><source src="${DEMOFILM.src}" type="video/mp4"></video>
    <p class="filmonder">Uitleg voor ouders in zeven stappen: instaptoets, oefenen op eigen niveau, hulp bij fouten, herhalen, de niveautoets, oefentoetsen en meekijken. Zonder geluid.</p></div>`;
  d.addEventListener('click',e=>{ if(e.target===d) demoFilmSluit() });
  document.body.appendChild(d); document.addEventListener('keydown',demoFilmToets);
  const v=$('#demoVideo'); try{ v.play().catch(()=>{}) }catch(e){} v.focus();
}
function demoFilmToets(e){ if(e.key==='Escape') demoFilmSluit() }
function demoFilmSluit(){ const d=document.getElementById('filmVenster'); if(!d) return; try{ $('#demoVideo').pause() }catch(e){} d.remove(); document.removeEventListener('keydown',demoFilmToets) }
const demoFilmKnop=(licht)=>`<button class="knop groot ${licht?'':'filmknop'}" onclick="demoFilm()" type="button">▶ Bekijk hoe het werkt <span style="opacity:.75;font-weight:600">(${DEMOFILM.duur})</span></button>`;
