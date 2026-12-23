import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'toetsenbord'; links?: string; rechts?: string; duimen?: boolean; streepjes?: boolean; vraag?: string };

// Toetsenbord (qwerty, drie letterrijen + spatiebalk). links/rechts: toetsen die oplichten voor de linker- en rechterhand.
// streepjes: de voelbare streepjes op f en j worden extra aangewezen. vraag: één toets krijgt een vraagteken (quiz).
const RIJEN = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
export const Toetsenbord: React.FC<VakProps<C>> = ({ c, s, b, h }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const k = Math.min((b * 0.92) / 11.2, (h * 0.8) / 5.2); // toetsmaat
  const x0 = (b - k * 11.2) / 2, y0 = (h - k * 4.6) / 2;
  const L = (c.links || '').toLowerCase(), R = (c.rechts || '').toLowerCase();
  const toets = (ch: string, x: number, y: number, w = k * 0.92) => {
    const l = L.includes(ch), r = R.includes(ch), q = c.vraag && c.vraag.toLowerCase() === ch;
    const op = l ? inF(f, t(0.05)) : r ? inF(f, t(0.3)) : 0;
    const vul = l ? kleur.oranje : r ? kleur.turkoois : '#FFFFFF';
    return (
      <g key={ch + x}>
        <rect x={x} y={y} width={w} height={k * 0.92} rx={k * 0.14} fill="#FFFFFF" stroke="#C9CED8" strokeWidth={2} />
        <rect x={x} y={y} width={w} height={k * 0.92} rx={k * 0.14} fill={vul} opacity={op} />
        <text x={x + w / 2} y={y + k * 0.62} textAnchor="middle" fontFamily={font.kop} fontWeight={800} fontSize={k * 0.46}
          fill={op > 0.5 ? '#fff' : kleur.ink}>{q ? '?' : ch === ' ' ? '' : ch.toUpperCase()}</text>
        {(ch === 'f' || ch === 'j') ? <rect x={x + w / 2 - k * 0.14} y={y + k * 0.74} width={k * 0.28} height={k * 0.06} rx={2} fill={op > 0.5 ? '#fff' : kleur.ink} /> : null}
      </g>
    );
  };
  const spatie = c.duimen ? inF(f, t(0.55)) : 0;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#EEF1F6' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {RIJEN.map((rij, ri) => rij.split('').map((ch, i) => toets(ch, x0 + (ri * 0.35 + i) * k, y0 + ri * k)))}
        <rect x={x0 + 2.6 * k} y={y0 + 3.1 * k} width={k * 5.6} height={k * 0.92} rx={k * 0.14} fill="#FFFFFF" stroke="#C9CED8" strokeWidth={2} />
        <rect x={x0 + 2.6 * k} y={y0 + 3.1 * k} width={k * 5.6} height={k * 0.92} rx={k * 0.14} fill={kleur.paars} opacity={spatie * 0.7} />
        {c.streepjes ? ['f', 'j'].map((ch) => {
          const i = RIJEN[1].indexOf(ch), x = x0 + (0.35 + i) * k + k * 0.46, y = y0 + k * 1.92;
          return <circle key={ch} cx={x} cy={y - k * 0.46} r={k * 0.62} fill="none" stroke={kleur.geel} strokeWidth={6} opacity={inF(f, t(0.15))} />;
        }) : null}
      </svg>
    </div>
  );
};
