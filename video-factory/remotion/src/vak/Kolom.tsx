import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'kolom'; kolommen: string[]; rijen: string[]; teken?: string; uitkomst?: string; onthouden?: string[] };

// Zet een getal in de kolommen: de cijfers vóór de komma eindigen bij E (of de kolom vóór ','), de cijfers erna staan rechts van ','.
export const plaats = (kolommen: string[], getal: string): (string | null)[] => {
  const uit: (string | null)[] = kolommen.map(() => null);
  const ki = kolommen.indexOf(',');
  const ei = kolommen.indexOf('E') >= 0 ? kolommen.indexOf('E') : (ki >= 0 ? ki - 1 : kolommen.length - 1);
  const [heel, deel = ''] = getal.replace('.', ',').split(',');
  [...heel].reverse().forEach((d, i) => { if (ei - i >= 0) uit[ei - i] = d; });
  if (ki >= 0) {
    if (getal.includes(',')) uit[ki] = ',';
    [...deel].forEach((d, i) => { if (ki + 1 + i < kolommen.length) uit[ki + 1 + i] = d; });
  }
  return uit;
};

// Kolomsom of positieschema (H T E, of met komma): rijen verschijnen na elkaar, de onthouden cijfers boven de kolom,
// dan de streep en de uitkomst van rechts naar links (zoals je cijfert). In de quiz blijft de uitkomst een '?'.
export const Kolom: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = c.kolommen.length;
  const cel = Math.min(150, Math.floor((b * (n >= 5 ? 0.9 : 0.62)) / (n + 1)));
  const fs = Math.round(cel * 0.72);
  const aantalRijen = c.rijen.length + (c.uitkomst ? 1 : 0);
  const x0 = (b - cel * (n + 1)) / 2 + cel;           // eerste kolom; links daarvan staat het teken
  const yKop = (h - cel * (aantalRijen + 1.6)) / 2;
  const yRij = (i: number) => yKop + cel * 1.25 + i * cel;
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const rijT0 = (i: number) => t(0.05 + 0.5 * (i / Math.max(1, c.rijen.length)));
  const tOnth0 = t(0.6), tStreep0 = t(0.62);
  // Vervolgstap: stond dezelfde som al in de vorige scène, dan blijft wat er al stond meteen staan
  // en verschijnt alleen het nieuwe cijfer (de som bouwt niet opnieuw op vanaf leeg).
  const si = les.scenes.findIndex((x) => x.id === s.id);
  const vc = si > 0 ? (les.scenes[si - 1].component as C | undefined) : undefined;
  const zelfde = !quiz && !!vc && vc.type === 'kolom' && vc.kolommen.join('|') === c.kolommen.join('|') && vc.rijen.join('|') === c.rijen.join('|');
  const al = -100;   // al zichtbaar vanaf het eerste beeld
  const vUitk = zelfde && vc!.uitkomst ? plaats(c.kolommen, vc!.uitkomst) : [];
  const uitk = c.uitkomst ? plaats(c.kolommen, c.uitkomst) : [];
  const rijT = (i: number) => (zelfde ? al : rijT0(i));
  const tStreep = zelfde && vc!.uitkomst ? al : tStreep0;
  const onthT = (j: number) => (zelfde && (vc!.onthouden?.[j] ?? '').trim() === (c.onthouden?.[j] ?? '').trim() ? al : (zelfde ? t(0.2) : tOnth0));
  const nieuw = uitk.map((d, j) => d !== null && vUitk[j] !== d);
  const aantalNieuw = Math.max(1, nieuw.filter(Boolean).length);
  const cijferT = (j: number) => {
    if (zelfde && !nieuw[j]) return al;
    if (zelfde) { const k = nieuw.slice(j + 1).filter(Boolean).length; return t(0.3 + 0.3 * (k / aantalNieuw)); }
    return t(0.64 + 0.3 * ((n - 1 - j) / Math.max(1, n)));
  };
  const tekst = (txt: string, x: number, y: number, op: number, dy: number, kl: string = kleur.ink, groot = fs) => (
    <div style={{ position: 'absolute', left: x, top: y, width: cel, height: cel, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: font.kop, fontWeight: 900, fontSize: groot, color: kl, opacity: op, transform: `translateY(${dy}px)` }}>{txt}</div>
  );
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      {c.kolommen.map((k, j) => (
        <div key={'k' + j} style={{ position: 'absolute', left: x0 + j * cel + Math.round(cel * 0.05), top: yKop, width: Math.round(cel * 0.9), height: cel * 0.8, borderRadius: 18,
          background: k === ',' ? 'transparent' : v.k, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: font.kop, fontWeight: 900, fontSize: Math.round(cel * (k.length >= 3 ? 0.3 : k.length === 2 ? 0.36 : 0.42)), opacity: inF(f, 2 + j * 3) }}>{k === ',' ? '' : k}</div>
      ))}
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {c.kolommen.map((k, j) => j === 0 ? null : (
          <line key={'l' + j} x1={x0 + j * cel} y1={yKop + cel * 0.95} x2={x0 + j * cel} y2={yRij(aantalRijen - 1) + cel}
            stroke={v.k} strokeWidth={3} opacity={0.25 * inF(f, 4)} />
        ))}
        {c.uitkomst && (
          <line x1={x0 - cel * 0.9} y1={yRij(c.rijen.length) + 4} x2={x0 + n * cel} y2={yRij(c.rijen.length) + 4}
            stroke={kleur.ink} strokeWidth={8} strokeLinecap="round" opacity={inF(f, tStreep)} />
        )}
      </svg>
      {c.onthouden && c.onthouden.map((d, j) => d && d.trim() ? (
        <React.Fragment key={'o' + j}>{tekst(d.trim(), x0 + j * cel + cel * 0.28, yRij(0) - cel * 0.62, inF(f, onthT(j)), schuif(f, onthT(j), 16), v.k, Math.round(fs * 0.5))}</React.Fragment>
      ) : null)}
      {c.rijen.map((r, i) => (
        <React.Fragment key={'r' + i}>
          {plaats(c.kolommen, r).map((d, j) => d === null ? null : (
            <React.Fragment key={j}>{tekst(d, x0 + j * cel, yRij(i), inF(f, rijT(i)), schuif(f, rijT(i), 18))}</React.Fragment>
          ))}
          {c.teken && i === c.rijen.length - 1 && i > 0 ? tekst(c.teken, x0 - cel, yRij(i), inF(f, rijT(i)), 0, v.k) : null}
        </React.Fragment>
      ))}
      {c.uitkomst && (quiz
        ? tekst('?', x0 + (n - 1) * cel, yRij(c.rijen.length), 0.35 + 0.65 * Math.abs(Math.sin(f / 10)), 0, v.k)
        : uitk.map((d, j) => d === null ? null : (
          <React.Fragment key={'u' + j}>{tekst(d, x0 + j * cel, yRij(c.rijen.length), inF(f, cijferT(j)), schuif(f, cijferT(j), 18), v.k)}</React.Fragment>
        )))}
    </div>
  );
};
