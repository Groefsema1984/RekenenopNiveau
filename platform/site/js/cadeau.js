// Cadeau kopen en de cadeaukaart tonen (cadeau.html). © 2026 Op Niveau
// De koper heeft geen account. De server geeft een geheim terug; dat bewaart alleen deze browser (localStorage),
// zodat de koper de kaart na iDEAL en later opnieuw kan openen. Op de server staat alleen een hash van dat geheim.
'use strict';
(function () {
  if (!LIVE) { toon('#nietLive'); toon('#kopen', false); return; }
  const SLEUTEL = 'opniveau-cadeaus', VOORWAARDEN = '2026-12-11-cadeau';
  const lees = () => { try { const l = JSON.parse(localStorage.getItem(SLEUTEL) || '[]'); return Array.isArray(l) ? l.filter(x => x && /^gz_/.test(x.g)) : []; } catch (_) { return []; } };
  const bewaar = l => { try { localStorage.setItem(SLEUTEL, JSON.stringify(l.slice(-20))); } catch (_) {} };
  const inwisselLink = code => 'https://op-niveau.nl/account.html?aanmelden=1&cadeau=1#c=' + encodeURIComponent(code);

  // ---------- kopen ----------
  $('#koopKnop').onclick = async e => {
    if (!$('#kAkkoord').checked) return melding('Zet eerst het vinkje bij de voorwaarden.', true);
    const knop = e.target; knop.disabled = true; knop.textContent = 'Even geduld…';
    try {
      const j = await functieOpen('ouder', { actie: 'cadeau_kopen', akkoord: VOORWAARDEN });
      if (!/^https:\/\/[a-z0-9.-]+\//i.test(j.betaalUrl)) throw new Error('Onverwachte betaallink');
      const l = lees(); l.push({ g: j.geheim, t: Date.now() }); bewaar(l);
      location.href = j.betaalUrl;
    } catch (err) { knop.disabled = false; knop.textContent = 'Koop het cadeau met iDEAL'; melding(err.message, true, 9000); }
  };

  // ---------- de kaart ----------
  function qr(el, tekst) {
    try { const q = qrcode(0, 'M'); q.addData(tekst); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    catch (_) { el.innerHTML = ''; }
  }
  function toonKaart(c, geheim) {
    toon('#kopen', false); toon('#wacht', false); toon('#kaartVak'); toon('#inwisselUitleg', false);
    $('#ckCode').textContent = c.code;
    qr($('#ckQr'), inwisselLink(c.code));
    $('#ckGeldig').textContent = c.geldigTot ? `In te wisselen tot en met ${datum(new Date(c.geldigTot) - 864e5)}. Het jaar begint bij het inwisselen. Er wordt nooit iets afgeschreven.` : '';
    toon('#ckIngewisseld', !!c.ingewisseld);
    toon('#ckTerug', !!c.herroepenTot);
    if (c.herroepenTot) $('#ckTerugTot').textContent = datum(new Date(c.herroepenTot) - 864e5);
    $('#ckPrint').onclick = () => window.print();
    $('#ckDeel').onclick = async () => {
      const tekst = `Een jaar Op Niveau, voor jou! Cadeaucode: ${c.code}. Inwisselen: ${inwisselLink(c.code)}`;
      try { if (navigator.share) await navigator.share({ title: 'Cadeau: een jaar Op Niveau', text: tekst }); else { await navigator.clipboard.writeText(tekst); melding('Code en link gekopieerd.'); } } catch (_) {}
    };
    $('#ckTerugKnop').onclick = async e => {
      if (!confirm('Bevestig herroepen: u krijgt het hele bedrag terug en de cadeaucode werkt daarna niet meer.')) return;
      e.target.disabled = true;
      try {
        const j = await functieOpen('ouder', { actie: 'cadeau_herroepen', geheim, bevestig: true });
        melding('Herroepen gelukt. U krijgt het bedrag binnen een paar werkdagen terug.', false, 9000); toon('#kaartVak', false);
        // ontvangstbewijs: wij hebben geen e-mailadres, dus de koper bewaart het zelf
        const tijd = new Date().toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const b = $('#ckBewijs'), bedrag = String(j.terugbetaald || c.bedrag || '').replace('.', ',');
        b.innerHTML = `<h3>Bevestiging van herroepen</h3><p>Op <b>${tijd}</b> heeft u het cadeau van Op Niveau herroepen. De cadeaucode werkt niet meer.</p><p>U krijgt <b>€ ${bedrag}</b> terug op de rekening waarmee u betaalde, meestal binnen een paar werkdagen.</p><p class="klein zacht">Op Niveau, Eikepage 14, 1906 DT Limmen, info@op-niveau.nl, KvK 42237456. Bewaar deze bevestiging; wij sturen geen e-mail.</p><p class="geenprint"><button class="knop klein" type="button" id="ckBewijsPrint">Afdrukken of als pdf bewaren</button></p>`;
        toon('#ckBewijs');
        $('#ckBewijsPrint').onclick = () => { document.body.classList.add('cadeaubewijs'); window.print(); document.body.classList.remove('cadeaubewijs'); };
        b.scrollIntoView({ behavior: 'smooth', block: 'start' });
        await lijst();
      }
      catch (err) { e.target.disabled = false; melding(err.message, true, 9000); }
    };
    $('#kaartVak').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function haal(geheim) { return functieOpen('ouder', { actie: 'cadeau_ophalen', geheim }); }

  // terug van iDEAL: de nieuwste aankoop in deze browser; blijven kijken tot de betaling binnen is (hooguit 3 minuten)
  async function terugVanBetalen() {
    const l = lees(), laatste = l[l.length - 1]; if (!laatste) return;
    history.replaceState(null, '', 'cadeau.html');
    toon('#kopen', false); toon('#wacht');
    for (let i = 0; i < 60; i++) {
      let c; try { c = await haal(laatste.g); } catch (e) { break; }
      if (c.code) return toonKaart(c, laatste.g);
      if (['mislukt', 'herroepen', 'teruggeboekt'].includes(c.status)) { toon('#wacht', false); toon('#kopen'); return melding('De betaling is niet gelukt. Er is niets afgeschreven.', true, 9000); }
      await new Promise(r => setTimeout(r, 3000));
    }
    toon('#wacht', false); toon('#kopen');
    melding('De betaling is nog niet binnen. Kijk straks nog eens op deze pagina: uw cadeau staat dan onder "Uw cadeaus in deze browser".', true, 12000);
  }
  // eerder gekochte cadeaus in deze browser
  async function lijst() {
    const l = lees(), uit = [];
    for (const x of l.slice().reverse()) { try { const c = await haal(x.g); if (c.code) uit.push({ c, g: x.g }); } catch (_) {} }
    toon('#mijnCadeaus', uit.length > 0);
    $('#cadeauLijst').innerHTML = uit.map((x, i) => `<li><button class="knop zacht klein" type="button" data-i="${i}">Kaart openen</button> <span class="klein">${esc(x.c.code)} · ${x.c.ingewisseld ? 'ingewisseld' : 'nog niet gebruikt'}</span></li>`).join('');
    for (const b of document.querySelectorAll('#cadeauLijst button')) b.onclick = () => toonKaart(uit[+b.dataset.i].c, uit[+b.dataset.i].g);
  }
  if (new URLSearchParams(location.search).get('betaling') === 'terug') terugVanBetalen().then(lijst); else lijst();
})();
