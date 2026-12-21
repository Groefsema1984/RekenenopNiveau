/* Op Niveau-rekenmachine (Pabo op Niveau en Rekenen op Niveau, later ook Medisch Rekenen).
 * Dit bestand is in alle apps HETZELFDE: pas het in één app aan en kopieer het naar de andere.
 * Werkt zoals een gewone schoolrekenmachine:
 * - Intern rekent hij met kale getallen (komma als decimaalteken, geen punten).
 *   Op het scherm staan duizendtallen met een punt (500.000), maar die punt telt nooit mee.
 * - Na = rekent een rekenteken door met de uitkomst (500.000 : 100). Een cijfer begint een nieuwe som.
 * - √ zet meteen een haakje open, net als op een Casio: √(9 + 16) = 5.
 * - Voorrang: haakjes, dan macht en wortel, dan × en :, dan + en −. Rekenen van links naar rechts.
 * - 2π en 3(4 + 1) betekenen keer, en dat gaat voor × en : (8 : 2(2 + 2) = 1, zoals op een Casio). Een open haakje aan het eind wordt vanzelf gesloten.
 * - % (alleen in Rekenen op Niveau): 200 × 15% = 30, 200 + 15% = 230 en 200 − 15% = 170.
 * - Twee komma's in één getal, delen door 0 en de wortel van een negatief getal geven "Fout".
 * Test: node tools/pabo-rekenmachinetest.js */
(function (W) {
  'use strict';
  const MAX = 1e12;   // vanaf 13 cijfers voor de komma: Fout (geen stille afronding)

  function berekenen(t, ans) {
    const s = String(t).replace(/×/g, '*').replace(/[:÷]/g, '/').replace(/[−–]/g, '-').replace(/,/g, '.').replace(/π/g, 'p');
    let i = 0;
    const kijk = () => s[i], neem = () => s[i++];
    const startPrim = c => c != null && /[0-9.(p√A]/.test(c);
    function getal() {
      const b = i; let komma = 0;
      while (/[0-9.]/.test(s[i] || '')) { if (s[i] === '.') komma++; i++; }
      const stuk = s.slice(b, i);
      if (!stuk || stuk === '.' || komma > 1) throw new Error('getal');
      return parseFloat(stuk.startsWith('.') ? '0' + stuk : stuk);
    }
    function prim() {
      const c = kijk();
      if (c === '(') { neem(); const v = som(); if (kijk() === ')') neem(); else if (i < s.length) throw new Error('haakje'); return v; }
      if (c === 'p') { neem(); return Math.PI; }
      if (c === 'A') { neem(); if (ans == null) throw new Error('ans'); return ans; }
      if (c === '√') { neem(); const w = unair(); if (w < 0) throw new Error('wortel'); return Math.sqrt(w); }
      return getal();
    }
    function macht() {
      let v = prim();
      for (;;) {
        if (kijk() === '%') { neem(); v = v / 100; }        // 15% = 0,15
        else if (kijk() === '²') { neem(); v = v * v; }      // 3² = 9 (en 3²5 = 45, zoals op een Casio)
        else break;
      }
      if (kijk() === '^') { neem(); const e = unair(); const r = Math.pow(v, e); if (!isFinite(r) || isNaN(r)) throw new Error('macht'); return r; }
      return v;
    }
    function unair() {
      if (kijk() === '-') { neem(); return -unair(); }
      if (kijk() === '+') { neem(); return unair(); }
      return macht();
    }
    // Keer zonder teken gaat voor × en :, zoals op een Casio: 8 : 2(2 + 2) = 1 en 1 : 2π = 0,159.
    function impliciet() {
      let v = unair();
      while (startPrim(kijk())) v = v * unair();
      return v;
    }
    function term() {
      let v = impliciet();
      while (kijk() === '*' || kijk() === '/') { const c = neem(), w = impliciet(); if (c === '/' && w === 0) throw new Error('nul'); v = c === '*' ? v * w : v / w; }
      return v;
    }
    function som() {
      let v = term();
      while (kijk() === '+' || kijk() === '-') {
        const o = neem(), b = i; let w = term();
        if (/^[0-9.]+%$/.test(s.slice(b, i))) w = v * w;   // 200 + 15% = 200 + 30 = 230, zoals op een rekenmachine
        v = o === '+' ? v + w : v - w;
      }
      return v;
    }
    if (!s) throw new Error('leeg');
    const v = som();
    if (i !== s.length || !isFinite(v) || isNaN(v) || Math.abs(v) >= MAX) throw new Error('rest');
    return v;
  }

  // Uitkomst als kale tekst: komma, geen duizendtallenpunt, hooguit 12 cijfers nauwkeurig (0,1 + 0,2 = 0,3).
  function kaal(v) {
    let r = Number(v.toPrecision(12));
    if (Math.abs(r) < 1e-10) r = 0;
    let s = Math.abs(r) < 1e-6 && r !== 0 ? r.toFixed(12).replace(/0+$/, '') : String(r);
    return s.replace('-', '−').replace('.', ',');
  }

  // Schermtekst: duizendtallen met een punt (vanaf 5 cijfers, zoals in de opgaven), komma blijft komma.
  function toon(t, ans) {
    if (t === 'Fout') return t;
    if (ans != null) t = t.replace(/A/g, ansTekst(t, ans));
    return t.replace(/\d+/g, (d, pos, all) => (all[pos - 1] === ',' || d.length <= 4) ? d : d.replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  }

  // Een negatieve vorige uitkomst staat tussen haakjes zodra je doorrekent: (−5)^2 = 25.
  function ansTekst(t, ans) { const k = kaal(ans); return t !== 'A' && ans < 0 ? '(' + k + ')' : k; }

  function nieuw() {
    // t = wat je typte; A = de vorige uitkomst, die exact bewaard blijft (1 : 3 = × 3 = geeft 1).
    const st = { t: '', klaar: false, ans: null };
    st.druk = function (k) {
      if (k === 'C') { st.t = ''; st.klaar = false; return st; }
      if (st.t === 'Fout') { st.t = ''; st.klaar = false; if (k === '⌫' || k === '=') return st; }
      if (k === '⌫') {
        if (st.t.endsWith('A')) st.t = st.t.replace(/A/g, () => ansTekst(st.t, st.ans));   // alleen dan wordt de vorige uitkomst tekst
        st.t = st.t.endsWith('√(') ? st.t.slice(0, -2) : st.t.slice(0, -1);   // √( in één keer weg
        st.klaar = false; return st;
      }
      if (k === '=') {
        st.t = st.t.replace(/[+−×:÷^]+$/, '');   // 5 + = rekent gewoon 5 uit
        if (!st.t) return st;
        try { st.ans = berekenen(st.t, st.ans); st.t = 'A'; st.klaar = true; } catch (e) { st.t = 'Fout'; st.klaar = false; }
        return st;
      }
      if (st.klaar && /^[0-9,π(√]$/.test(k)) { st.t = ''; }   // een cijfer na = begint een nieuwe som
      st.klaar = false;
      if (k === ',') {
        const laatste = (st.t.match(/[0-9,]*$/) || [''])[0];
        if (laatste.includes(',')) return st;            // geen tweede komma in hetzelfde getal
        if (!laatste) { st.t += '0,'; return st; }
      }
      st.t += k === '√' ? '√(' : k;
      return st;
    };
    st.scherm = () => toon(st.t, st.ans);
    return st;
  }

  W.OPN_RM = { berekenen, kaal, toon, nieuw };
})(typeof window !== 'undefined' ? window : globalThis);
