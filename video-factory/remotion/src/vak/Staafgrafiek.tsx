import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'staafgrafiek'; staven: { naam: string; waarde: number }[]; stap: number; markeer?: string; vraag?: string; getallen?: boolean; titel?: string };

// Staafgrafiek met een getallenas links (streepjes per stap). De staven groeien op.
// markeer: die staaf licht op met een stippellijn naar de as. vraag: bij die staaf geen getal (quiz). getallen: waarde boven de staaf.
export const Staafgrafiek: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const max = Math.ceil(Math.max(...c.staven.map((x) => x.waarde)) / c.stap) * c.stap + c.stap;
  const L = b * 0.17, R = b * 0.95, T = h * (c.titel ? 0.17 : 0.1), B = h * 0.82;
  const yv = (w: number) => B - ((B - T) * w) / max;
  const n = c.staven.length, sw = ((R - L) / n) * 0.55;
  const fs = Math.min(30, b * 0.05);
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F6F7FB' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: max / c.stap + 1 }, (_, i) => {
          const w = i * c.stap, y = yv(w);
          return (
            <g key={i}>
              <line x1={L} y1={y} x2={R} y2={y} stroke="#DDE1EA" strokeWidth={2} />
              <line x1={L - 10} y1={y} x2={L} y2={y} stroke={kleur.ink} strokeWidth={3} />
              <text x={L - 16} y={y + fs * 0.35} textAnchor="end" fontFamily={font.kop} fontWeight={700} fontSize={fs} fill={kleur.ink}>{w}</text>
            </g>
          );
        })}
        {c.titel ? <text x={L} y={h * 0.08} fontFamily={font.kop} fontWeight={800} fontSize={fs * 1.05} fill={kleur.ink}>{c.titel}</text> : null}
        <line x1={L} y1={T - 10} x2={L} y2={B} stroke={kleur.ink} strokeWidth={4} />
        <line x1={L} y1={B} x2={R} y2={B} stroke={kleur.ink} strokeWidth={4} />
        {c.staven.map((st, i) => {
          const g = interpolate(f, [t(0.02) + i * 8, t(0.02) + i * 8 + 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
          const cx = L + ((R - L) / n) * (i + 0.5), top = yv(st.waarde * g);
          const aan = c.markeer === st.naam;
          return (
            <g key={st.naam}>
              <rect x={cx - sw / 2} y={top} width={sw} height={B - top} rx={6} fill={aan ? kleur.oranje : v.k} opacity={c.markeer && !aan ? 0.45 : 1} />
              {aan && !quiz ? <line x1={L} y1={yv(st.waarde)} x2={cx - sw / 2} y2={yv(st.waarde)} stroke={kleur.oranje} strokeWidth={4} strokeDasharray="10 8" opacity={inF(f, t(0.35))} /> : null}
              {(c.getallen || (aan && !quiz)) && c.vraag !== st.naam ? (
                <text x={cx} y={yv(st.waarde) - 12} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={fs * 1.2} fill={kleur.ink} opacity={inF(f, t(0.4))}>{st.waarde}</text>
              ) : null}
              {c.vraag === st.naam ? <text x={cx} y={yv(st.waarde) - 12} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={fs * 1.3} fill={kleur.paars}>?</text> : null}
              <text x={cx} y={B + fs * 1.4} textAnchor="middle" fontFamily={font.kop} fontWeight={700} fontSize={fs} fill={kleur.ink}>{st.naam}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
