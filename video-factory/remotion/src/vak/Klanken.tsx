import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'klanken'; klanken: string[]; markeer?: number; plak?: boolean };

// Hakken en plakken: klankhokjes naast elkaar, van links naar rechts. markeer = welk hokje oplicht (bijv. 'oo').
// plak = de hokjes schuiven aan het eind tegen elkaar en het hele woord staat eronder.
// In de quiz (quiz = true) staat alleen het hele woord: het aantal hokjes zou het antwoord verklappen.
export const Klanken: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = c.klanken.length;
  const hok = Math.min(220, Math.floor((b * 0.8) / (n + (n - 1) * 0.25)));
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const tPlak = t(0.62), tWoord = tPlak + 24;
  const gat = c.plak ? interpolate(f, [tPlak, tPlak + 20], [hok * 0.25, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }) : hok * 0.25;
  const breed = n * hok + (n - 1) * gat;
  const x0 = (b - breed) / 2, y0 = h / 2 - hok * (c.plak ? 0.85 : 0.5);
  const woord = c.klanken.join('');
  if (quiz) {
    return (
      <div style={{ width: b, height: h, position: 'relative', background: v.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: font.kop, fontWeight: 900, fontSize: Math.round(Math.min(b, h) * 0.28), color: kleur.ink, opacity: inF(f, 2) }}>{woord}</div>
    );
  }
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      {c.klanken.map((k, i) => {
        const ti = t(0.05 + 0.35 * (i / Math.max(1, n)));
        const aan = c.markeer === i;
        const licht = aan ? 0.5 + 0.5 * Math.abs(Math.sin((f - t(0.4)) / 9)) : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x0 + i * (hok + gat), top: y0, width: hok, height: hok,
            background: aan && f > t(0.4) ? `rgba(255,255,255,1)` : '#fff', border: `10px solid ${aan && f > t(0.4) ? v.k : kleur.ink}`,
            boxShadow: aan && f > t(0.4) ? `0 0 ${30 * licht}px ${v.k}` : 'none', borderRadius: 22, boxSizing: 'border-box',
            display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: inF(f, ti), transform: `translateY(${schuif(f, ti, 24)}px)`,
            fontFamily: font.kop, fontWeight: 900, fontSize: Math.round(hok * (k.length >= 3 ? 0.34 : k.length === 2 ? 0.44 : 0.5)), color: aan && f > t(0.4) ? v.k : kleur.ink }}>
            {k}
          </div>
        );
      })}
      {c.plak && (
        <div style={{ position: 'absolute', left: 0, width: b, top: y0 + hok + 40, textAlign: 'center', fontFamily: font.kop, fontWeight: 900,
          fontSize: Math.round(hok * 0.6), color: v.k, opacity: inF(f, tWoord), transform: `translateY(${schuif(f, tWoord, 20)}px)` }}>{woord}</div>
      )}
    </div>
  );
};
