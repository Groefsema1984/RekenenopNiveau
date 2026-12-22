// Rekenen op Niveau © 2026 Op Niveau. Contactformulier en demofilmpje.
// Contact: er is geen formulierserver meer (de oude Google-server is uit, anoniem door ontwerp). Het bericht gaat via het
// eigen mailprogramma naar CONTACT_MAIL, met de tekst al ingevuld. Alleen tests (RON_GS_TEST) gebruiken nog de oude server.
// Demofilm: een uitlegfilmpje voor ouders (demo/uitleg-v4.mp4, zonder geluid, met tekst in beeld) in een venster boven de pagina.
const CONTACT_APP = 'rekenen';
const CONTACT_MAIL = 'info@op-niveau.nl';
const DEMOFILM = { src:'demo/uitleg-v4.mp4', poster:'demo/poster-v5.jpg', duur:'3 minuten' };
let contactStart = 0;

SCHERMEN.contact = function(){
  contactStart = Date.now();
  const rol = (S&&S.naam)?'leerling':'';
  const opt = (w,t)=>`<option value="${w}" ${w===rol?'selected':''}>${t}</option>`;
  return `<section class="foto held klein"><div class="in"><div><span class="eyebrow">Contact</span><h1>Stel je vraag</h1>
     <p>Een vraag over de app, een idee, of wilt u met uw school meedoen? Laat een bericht achter. U krijgt binnen een paar werkdagen antwoord per e-mail.</p></div></div></section>
   <div class="wrap" style="max-width:680px"><div class="kaart" id="contactKaart">
    <form id="contactForm" onsubmit="contactVerstuur(event)" novalidate>
     <label class="label" for="cRol">Ik ben</label>
     <select id="cRol">${opt('','Kies…')}${opt('ouder','Ouder of verzorger')}${opt('leerkracht','Leerkracht of docent')}${opt('schoolleiding','Schoolleiding of bestuur')}${opt('leerling','Leerling')}${opt('anders','Iets anders')}</select>
     <label class="label" for="cNaam">Naam</label><input type="text" id="cNaam" autocomplete="name" maxlength="60" value="${S&&S.naam?esc(S.naam):''}">
     ${DATA_ENDPOINT_URL?`<label class="label" for="cMail">E-mailadres <span class="zacht">(om u te antwoorden)</span></label><input type="email" id="cMail" autocomplete="email" maxlength="120" inputmode="email">`:''}
     <label class="label" for="cOnderwerp">Onderwerp</label><input type="text" id="cOnderwerp" maxlength="120">
     <label class="label" for="cBericht">Bericht</label><textarea id="cBericht" rows="6" maxlength="3000"></textarea>
     <div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label>Laat dit leeg <input type="text" id="cWebsite" tabindex="-1" autocomplete="off"></label></div>
     <p class="zacht klein" style="margin:12px 0 0">${DATA_ENDPOINT_URL?'We gebruiken uw naam en e-mailadres alleen om dit bericht te beantwoorden. Na afhandeling worden ze binnen twaalf maanden gewist.':'Uw bericht gaat via uw eigen mailprogramma naar '+CONTACT_MAIL+'. Wij slaan niets op in de app. We gebruiken uw e-mailadres alleen om te antwoorden.'} Leerlingen: vraag het eerst aan je ouder of leerkracht.</p>
     <div class="voet"><button class="knop vol" id="cKnop" type="submit">${DATA_ENDPOINT_URL?'Verstuur bericht':'Open mijn mailprogramma'}</button></div>
    </form></div>
    <p class="mid zacht klein" style="margin-top:16px">Liever mailen? <a href="mailto:${CONTACT_MAIL}">${CONTACT_MAIL}</a></p>
    <p class="mid"><a href="#" onclick="go(S&&S.niv?'home':'welkom');return false">← Terug</a></p></div>${VOET()}`;
};

function openMail(url){ location.href=url }   // los, zodat de test het kan nabootsen
function contactMailto(v){
  const tekst = `${v.bericht}\n\n${v.naam}${v.rol?' ('+v.rol+')':''}`;
  return `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent(v.onderwerp||'Vraag over '+(CONTACT_APP==='taal'?'Taal':'Rekenen')+' op Niveau')}&body=${encodeURIComponent(tekst)}`;
}
async function contactVerstuur(e){
  if(e) e.preventDefault();
  const v = { rol:$('#cRol').value, naam:$('#cNaam').value.trim(), email:$('#cMail')?$('#cMail').value.trim():'', onderwerp:$('#cOnderwerp').value.trim(), bericht:$('#cBericht').value.trim() };
  if(!v.rol){ melding('Kies wie u bent.'); return }
  if(v.naam.length<2){ melding('Vul uw naam in.'); return }
  if(DATA_ENDPOINT_URL&&!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(v.email)){ melding('Vul een geldig e-mailadres in, dan kunnen we u antwoorden.'); return }
  if(v.bericht.length<5){ melding('Vul uw bericht in.'); return }
  const knop=$('#cKnop'); knop.disabled=true; knop.textContent='Bezig met versturen…';
  try{
    if(!DATA_ENDPOINT_URL){   // geen formulierserver (anoniem door ontwerp): het bericht gaat via uw eigen mailprogramma naar info@
      knop.disabled=false; knop.textContent='Open mijn mailprogramma'; openMail(contactMailto(v));
      const oud=$('#mailHint'); if(oud) oud.remove();
      $('#contactKaart').insertAdjacentHTML('beforeend',`<div class="fb hint" id="mailHint" style="margin-top:16px"><b>Uw mailprogramma gaat open.</b><p>Uw tekst staat er al in. Gaat het niet open? Mail dan naar <a href="${esc(contactMailto(v))}">${esc(CONTACT_MAIL)}</a>.</p></div>`); return }
    await api('contact', Object.assign({app:CONTACT_APP, website:$('#cWebsite').value, ms:Date.now()-contactStart}, v), DATA_ENDPOINT_URL);
    $('#contactKaart').innerHTML=`<div class="mid"><div class="groot">✉️</div><h2 style="margin-top:0">Bedankt voor uw bericht</h2>
      <p>We hebben het goed ontvangen en antwoorden zo snel mogelijk op <b>${esc(v.email)}</b>.</p>
      <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S&&S.niv?'home':'welkom')">Terug naar de app</button></div></div>`;
  }catch(err){
    knop.disabled=false; knop.textContent='Verstuur bericht';
    if(/te veel/i.test(err.message||'')){ melding(esc(err.message),6000); return }
    if(/naam|e-mail|bericht/i.test(err.message||'')&&!/server|verbinding/i.test(err.message)){ melding(esc(err.message)); return }
    // geen verbinding of de server kent het contactformulier nog niet: via het mailprogramma
    $('#contactKaart').insertAdjacentHTML('beforeend',`<div class="fb hint" style="margin-top:16px"><b>Versturen lukte nu niet.</b><p>Stuur uw bericht dan per e-mail. Uw tekst staat er al in: <a href="${esc(contactMailto(v))}">open uw mailprogramma</a>, of mail naar ${CONTACT_MAIL}.</p></div>`);
  }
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
