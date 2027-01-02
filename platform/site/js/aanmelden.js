// Aanmelden in drie stappen (account.html?aanmelden=1):
// 1. apps, per maand of per jaar en per kind een bijnaam en groep  2. uitleg (geen e-mailadres), codes bewaren en €0,01 met iDEAL
// 3. terug van iDEAL: per kind één koppellink delen (portaal.js). © 2026 Op Niveau
'use strict';
(function () {
  const f = document.getElementById('kiezer'); if (!f || !new URLSearchParams(location.search).has('aanmelden')) return;
  // ingebouwde browser van Facebook, Instagram of TikTok (via een advertentie): daar gaat terugkomen na iDEAL vaak mis
  if (/FBAN|FBAV|Instagram|musical_ly|BytedanceWebview/i.test(navigator.userAgent || '')) { toon('#inAppBrowser'); toon('#cInApp'); }   // ook op het codescherm, ook bij de gratis maand (keuring 31)
  const rijen = $('#kindRijen'), opties = '<option value="">Groep of klas…</option>' + GROEPEN.map(g => `<option>${g}</option>`).join('');
  const kies = naam => (f.querySelector(`input[name=${naam}]:checked`) || {}).value;
  // de bijnamen blijven staan als de ouder het aantal kinderen verandert
  function tekenRijen() {
    const n = +kies('kN') || 1, oud = [...rijen.querySelectorAll('.kindrij')].map(r => ({ b: $('.kBijnaam', r).value, g: $('.kGroepKeuze', r).value }));
    rijen.innerHTML = Array.from({ length: n }, (_, i) => `<div class="kindrij rij">
      <label class="ruimte"><span class="label">${n > 1 ? `Bijnaam kind ${i + 1}` : 'Bijnaam'}</span><input type="text" class="kBijnaam" maxlength="20" autocomplete="off" placeholder="bijvoorbeeld Vos"></label>
      <label><span class="label">Groep of klas</span><select class="kGroepKeuze">${opties}</select></label></div>`).join('');
    [...rijen.querySelectorAll('.kindrij')].forEach((r, i) => { if (oud[i]) { $('.kBijnaam', r).value = oud[i].b; $('.kGroepKeuze', r).value = oud[i].g; } });
  }
  f.addEventListener('change', e => { if (e.target.name === 'kN') tekenRijen(); });
  tekenRijen();
  // prijzen.js zet het aantal kinderen uit het adres (n=2) pas daarna, zonder change-event
  document.addEventListener('DOMContentLoaded', tekenRijen);

  // een fout bij het veld zelf laten zien: rode rand, de uitleg eronder en de cursor erin
  const veldFout = (el, tekst) => Object.assign(new Error(tekst), { veld: el });
  function toonFout(err) {
    for (const x of document.querySelectorAll('.veldmelding')) x.remove();
    for (const x of document.querySelectorAll('.veldfout')) x.classList.remove('veldfout');
    const el = err && err.veld;
    if (!el) return melding(err.message, true);
    el.classList.add('veldfout');
    const p = document.createElement('p'); p.className = 'veldmelding'; p.setAttribute('role', 'alert'); p.textContent = err.message;
    (el.closest('label') || el).after(p);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); try { el.focus({ preventScroll: true }); } catch (_) {}
    const weg = () => { el.classList.remove('veldfout'); p.remove(); el.removeEventListener('input', weg); el.removeEventListener('change', weg); };
    el.addEventListener('input', weg); el.addEventListener('change', weg);
  }
  function kinderen() {
    const app = document.querySelector('input[name=kApp]');
    if (app && !document.querySelector('input[name=kApp]:checked')) throw veldFout(app, 'Kies eerst minstens één app.');
    const r = [...rijen.querySelectorAll('.kindrij')], l = r.map(x => ({ bijnaam: $('.kBijnaam', x).value.trim(), groep: $('.kGroepKeuze', x).value }));
    l.forEach((k, i) => {
      if (!k.bijnaam || k.bijnaam.length > 20 || /[<>"&]/.test(k.bijnaam)) throw veldFout($('.kBijnaam', r[i]), k.bijnaam ? 'Een bijnaam is hooguit 20 tekens, zonder tekens als < en >.' : 'Vul een bijnaam in, bijvoorbeeld Vos.');
      if (!GROEPEN.includes(k.groep)) throw veldFout($('.kGroepKeuze', r[i]), `Kies de groep of klas van ${k.bijnaam}.`);
    });
    const namen = l.map(k => k.bijnaam.toLowerCase()), dubbel = namen.findIndex((n, i) => namen.indexOf(n) !== i);
    if (dubbel >= 0) throw veldFout($('.kBijnaam', r[dubbel]), 'Geef elk kind een eigen bijnaam.');
    return l;
  }
  // account maken (of hetzelfde account opnieuw gebruiken als iDEAL eerder werd afgebroken) en kinderen toevoegen
  async function accountEnKinderen(l) {
    let nieuw = null; try { nieuw = JSON.parse(localStorage.getItem('opniveau-nieuw') || 'null'); } catch (_) {}
    const { data } = await sb.auth.getSession();
    if (!(nieuw && data.session)) {
      nieuw = await functieOpen('ouder', { actie: 'account_maken' });
      // de codes tonen we na het betalen; tot dan bewaart deze browser ze (alleen hier, niet bij ons)
      try { localStorage.setItem('opniveau-nieuw', JSON.stringify({ accountcode: nieuw.accountcode, reservecode: nieuw.reservecode })); } catch (_) {}
      await logInMetCode(nieuw.accountcode);
    }
    const r = await sb.from('kinderen').select('bijnaam'); if (r.error) throw r.error;
    const er = r.data.map(k => k.bijnaam.toLowerCase());
    for (const k of l) if (!er.includes(k.bijnaam.toLowerCase())) await functie('ouder', Object.assign({ actie: 'kind_toevoegen' }, k));
    return functie('ouder', { actie: 'status' });
  }
  // Eerst de codes laten bewaren, dan pas naar iDEAL. Na het betalen komt de ouder soms in een andere browser terug
  // (bank-app → Safari, of aangemeld in de Facebook-browser); daar staan de codes niet, maar de ouder heeft ze dan al.
  function eerstCodes() {
    let nieuw = null; try { nieuw = JSON.parse(localStorage.getItem('opniveau-nieuw') || 'null'); } catch (_) {}
    if (!nieuw || nieuw.getoond) return Promise.resolve();
    return new Promise(klaar => {
      $('#cKop').textContent = 'Bewaar eerst uw codes';
      toon('#cVoorBetalen'); $('#cVerder').textContent = 'Verder naar iDEAL';
      toon('#inlog', false); window.CODES_OPEN = true;
      toonCodes(nieuw, async () => {
        window.CODES_OPEN = false; nieuw.getoond = true; try { localStorage.setItem('opniveau-nieuw', JSON.stringify(nieuw)); } catch (_) {}
        toon('#inlog'); klaar();
      });
    });
  }
  // alleen de typcursus (€39 eenmalig): geen abonnement
  if (new URLSearchParams(location.search).get('kopen') === 'typen') {
    toon('#kiesStap', false); toon('#aanmeldVervolg', false); toon('#stapTypen');
    $('#tGroep').innerHTML = opties;
    $('#typenKnop').onclick = async e => {
      const k = { bijnaam: $('#tBijnaam').value.trim(), groep: $('#tGroep').value };
      if (!k.bijnaam || k.bijnaam.length > 20 || /[<>"&]/.test(k.bijnaam)) return toonFout(veldFout($('#tBijnaam'), k.bijnaam ? 'Een bijnaam is hooguit 20 tekens, zonder tekens als < en >.' : 'Vul een bijnaam in, bijvoorbeeld Vos.'));
      if (!GROEPEN.includes(k.groep)) return toonFout(veldFout($('#tGroep'), 'Kies de groep of klas.'));
      if (!$('#tbAkkoord').checked) return toonFout(veldFout($('#tbAkkoord'), 'Zet hier een vinkje om verder te gaan.'));
      if (!$('#tbAfstand').checked) return toonFout(veldFout($('#tbAfstand'), 'Zet hier een vinkje om verder te gaan.'));
      const knop = e.target; knop.disabled = true; knop.textContent = 'Even geduld…';
      try {
        const st = await accountEnKinderen([k]);
        await eerstCodes();
        const j = await functie('ouder', { actie: 'kopen', product: 'typen', akkoord: st.voorwaarden, afstand: true });
        if (!/^https:\/\/[a-z0-9.-]+\//i.test(j.betaalUrl)) throw new Error('Onverwachte betaallink');
        try { sessionStorage.setItem('opniveau-kopen', 'typen'); } catch (_) {}
        location.href = j.betaalUrl;
      } catch (err) { knop.disabled = false; knop.textContent = 'Betaal €39 met iDEAL'; melding(err.message, true, 9000); }
    };
  }
  // een cadeau inwisselen (account.html?aanmelden=1&cadeau=1#c=CODE): account maken met één kind, geen betaling
  if (new URLSearchParams(location.search).has('cadeau')) {
    toon('#kiesStap', false); toon('#aanmeldVervolg', false); toon('#stapCadeau');
    $('#cdGroep').innerHTML = opties;
    const uitLink = (location.hash.match(/[#&]c=([A-Za-z0-9-]{12,20})/) || [])[1];
    if (uitLink) $('#cdCode').value = uitLink.toUpperCase();
    $('#cdKnop').onclick = async e => {
      const code = $('#cdCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^OPN(?=.{12}$)/, '');
      if (code.length !== 12) return toonFout(veldFout($('#cdCode'), 'Vul de cadeaucode in, bijvoorbeeld OPN-ABCD-EFGH-JKLM.'));
      const k = { bijnaam: $('#cdBijnaam').value.trim(), groep: $('#cdGroep').value };
      if (!k.bijnaam || k.bijnaam.length > 20 || /[<>"&]/.test(k.bijnaam)) return toonFout(veldFout($('#cdBijnaam'), k.bijnaam ? 'Een bijnaam is hooguit 20 tekens, zonder tekens als < en >.' : 'Vul een bijnaam in, bijvoorbeeld Vos.'));
      if (!GROEPEN.includes(k.groep)) return toonFout(veldFout($('#cdGroep'), 'Kies de groep of klas.'));
      if (!$('#cdAkkoord').checked) return toonFout(veldFout($('#cdAkkoord'), 'Zet hier een vinkje om verder te gaan.'));
      const knop = e.target; knop.disabled = true; knop.textContent = 'Even geduld…';
      try {
        const st = await accountEnKinderen([k]);
        await functie('ouder', { actie: 'cadeau_inwisselen', code, akkoord: st.voorwaarden });
        // net als na iDEAL: eerst de accountcode laten bewaren, dan koppelen
        location.href = 'account.html?betaling=terug';
      } catch (err) { knop.disabled = false; knop.textContent = 'Cadeau inwisselen'; melding(err.message, true, 9000); }
    };
  }
  // een maand gratis met een maandcode (account.html?aanmelden=1&maand=CODE): account maken met één kind, geen betaling.
  // Actie (config.js actie: { code, tot, kop, tekst }): tot en met de datum 'tot' krijgt elke gewone aanmelding die maand, zonder dat de ouder een code ziet
  const ZOEK = new URLSearchParams(location.search), ACTIE = (() => {
    const a = (window.OPNIVEAU || {}).actie;
    return a && /^[A-Z0-9]{4,16}$/.test(a.code || '') && /^\d{4}-\d{2}-\d{2}$/.test(a.tot || '') && Date.now() <= +new Date(a.tot + 'T23:59:59+01:00') ? a : null;
  })();
  const metActie = !ZOEK.has('maand') && !ZOEK.has('cadeau') && !ZOEK.has('kopen') && !!ACTIE;
  if (ZOEK.has('maand') || metActie) {
    toon('#kiesStap', false); toon('#aanmeldVervolg', false); toon('#stapMaand');
    // gratis maand: geen iDEAL, dus de tip over betalen in de ingebouwde browser is niet nodig
    toon('#inAppBrowser', false);
    $('#mdGroep').innerHTML = opties;
    $('#mdCode').value = (metActie ? ACTIE.code : ZOEK.get('maand') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
    // staat de code al in de link (actie of bijvoorbeeld ?maand=JANUARI2027), dan hoeft de ouder hem niet te zien
    const codeVeld = aan => { toon('#mdCode', aan); toon('label[for="mdCode"]', aan); };
    if ($('#mdCode').value.length >= 4) codeVeld(false);
    // tijdens de actie dezelfde kop en uitleg, ook via een link met eigen code (advertentie, vrienden)
    if (ACTIE) {
      if (ACTIE.kop) $('#stapMaand h2').textContent = ACTIE.kop;
      if (ACTIE.tekst) $('#stapMaand h2 + p').textContent = ACTIE.tekst;
    }
    // via "Eén vak" op de prijzenpagina: zeg dat de gratis maand alle vakken geeft en de keuze daarna komt (kwaliteitscontrole 31b)
    if (/^[a-z]+$/.test(ZOEK.get('pakket') || '') && ZOEK.get('pakket') !== 'compleet' && !$('#mdLosVak')) {
      const p = document.createElement('p'); p.id = 'mdLosVak'; p.className = 'klein';
      p.textContent = 'U probeert nu alle vakken. Daarna kiest u zelf: één vak, Compleet of niets.';
      $('#stapMaand h2 + p').after(p);
    }
    $('#mdKnop').onclick = async e => {
      const code = $('#mdCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 4 || code.length > 16) { codeVeld(true); return toonFout(veldFout($('#mdCode'), 'Vul de code in die u heeft gekregen.')); }
      const k = { bijnaam: $('#mdBijnaam').value.trim(), groep: $('#mdGroep').value };
      if (!k.bijnaam || k.bijnaam.length > 20 || /[<>"&]/.test(k.bijnaam)) return toonFout(veldFout($('#mdBijnaam'), k.bijnaam ? 'Een bijnaam is hooguit 20 tekens, zonder tekens als < en >.' : 'Vul een bijnaam in, bijvoorbeeld Vos.'));
      if (!GROEPEN.includes(k.groep)) return toonFout(veldFout($('#mdGroep'), 'Kies de groep of klas.'));
      if (!$('#mdAkkoord').checked) return toonFout(veldFout($('#mdAkkoord'), 'Zet hier een vinkje om verder te gaan.'));
      const knop = e.target; knop.disabled = true; knop.textContent = 'Even geduld…';
      try {
        const st = await accountEnKinderen([k]);
        await functie('ouder', { actie: 'maandcode_inwisselen', code, akkoord: st.voorwaarden });
        // net als na iDEAL: eerst de accountcode laten bewaren, dan koppelen
        location.href = 'account.html?betaling=terug';
      } catch (err) { knop.disabled = false; knop.textContent = 'Start de gratis maand'; codeVeld(true); melding(err.message, true, 9000); }
    };
  }
  // stap 1 → 2
  $('#naarUitleg').onclick = () => {
    let l; try { l = kinderen(); } catch (e) { return toonFout(e); }
    const keuze = $('#keuzeTekst').textContent, totaal = $('#totaal').textContent;
    $('#betaalSamenvatting').innerHTML = `${esc(keuze)}<br>Voor: <b>${l.map(k => esc(k.bijnaam)).join(', ')}</b><br>Eerste 7 dagen gratis, daarna <b>${esc(totaal)}</b>.`;
    toon('#kiesStap', false); toon('#aanmeldVervolg', false); toon('#stapBetalen'); $('#inlog').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('#terugKiezen').onclick = $('#terugAanpassen').onclick = () => { toon('#stapBetalen', false); toon('#kiesStap'); toon('#aanmeldVervolg'); $('#kiezer').scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  // stap 2: account maken, kinderen toevoegen, abonnement starten en naar iDEAL
  $('#betaalKnop').onclick = async e => {
    if (!$('#bAkkoord').checked) return toonFout(veldFout($('#bAkkoord'), 'Zet hier een vinkje om verder te gaan.'));
    if (!$('#bDirect').checked) return toonFout(veldFout($('#bDirect'), 'Zet hier een vinkje om verder te gaan.'));
    let l; try { l = kinderen(); } catch (err) { return toonFout(err); }
    const knop = e.target; knop.disabled = true; knop.textContent = 'Even geduld…';
    try {
      const st = await accountEnKinderen(l);
      await eerstCodes();
      const pakket = kies('kPakket'), plan = kies('kPlan');
      const extra = [...f.querySelectorAll('input[name=kExtra]')].filter(v => v.checked && v.value !== pakket).map(v => v.value).sort();
      const j = await functie('ouder', { actie: 'start', pakket, plan, extra, akkoord: st.voorwaarden, directStarten: true });
      if (!/^https:\/\/[a-z0-9.-]+\//i.test(j.betaalUrl)) throw new Error('Onverwachte betaallink');
      location.href = j.betaalUrl;
    } catch (err) { knop.disabled = false; knop.textContent = 'Betaal €0,01 met iDEAL'; melding(err.message, true, 9000); }
  };
})();
