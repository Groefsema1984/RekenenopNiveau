import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, lijn, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'tijdlijn'; punten: string[]; onder?: string[]; markeer?: number };

// Een echte tijdlijn: een lijn met een pijl naar rechts (later), streepjes met een stip en een label per gebeurtenis.
// De gebeurtenissen verschijnen van links naar rechts terwijl de stem ze noemt; markeer (1-n) licht er één op.
export const Tijdlijn: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = c.punten.length;
  const pad = 110, y = h * 0.48, x0 = pad, x1 = b - pad;
  const xs = (i: number) => x0 + 70 + ((x1 - x0 - 160) * (n === 1 ? 0.5 : i / (n - 1)));
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const pt = (i: number) => t(0.08 + 0.7 * (i / Math.max(1, n)));
  const lijnEind = lijn(f, 2, 26, x0, x1);
  const fs = Math.min(46, Math.max(30, Math.floor((x1 - x0) / n / 7.5)));
  return (
    <div style={{ position: 'relative', width: b, height: h, background: v.bg }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={x0} y1={y} x2={lijnEind} y2={y} stroke={kleur.ink} strokeWidth={10} strokeLinecap="round" />
        <polygon points={`${x1 + 8},${y} ${x1 - 30},${y - 24} ${x1 - 30},${y + 24}`} fill={kleur.ink} opacity={inF(f, 24, 8)} />
        {c.punten.map((_, i) => {
          const act = c.markeer === i + 1;
          return (
            <g key={i} opacity={inF(f, pt(i))}>
              <line x1={xs(i)} y1={y - 34} x2={xs(i)} y2={y + 34} stroke={kleur.ink} strokeWidth={6} strokeLinecap="round" />
              <circle cx={xs(i)} cy={y} r={act ? 26 : 18} fill={act ? kleur.oranje : v.k} stroke="#fff" strokeWidth={5} />
            </g>
          );
        })}
      </svg>
      {c.punten.map((p, i) => {
        const act = c.markeer === i + 1;
        const w = Math.min(340, (x1 - x0) / n + 40);
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: xs(i) - w / 2, width: w, top: y - 70 - fs * 2.6, height: fs * 2.6, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
              textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: fs, lineHeight: 1.15, color: act ? kleur.oranje : kleur.ink,
              opacity: inF(f, pt(i)), transform: `translateY(${schuif(f, pt(i), 20)}px)` }}>{p}</div>
            {c.onder?.[i] ? (
              <div style={{ position: 'absolute', left: xs(i) - w / 2, width: w, top: y + 60, textAlign: 'center', fontFamily: font.tekst, fontWeight: 700,
                fontSize: Math.round(fs * 0.8), color: kleur.zacht, opacity: inF(f, pt(i) + 6) }}>{c.onder[i]}</div>
            ) : null}
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: x0, top: y + 150, fontFamily: font.tekst, fontSize: 32, color: kleur.zacht, opacity: inF(f, 20) }}>eerder</div>
      <div style={{ position: 'absolute', right: pad - 10, top: y + 150, fontFamily: font.tekst, fontSize: 32, color: kleur.zacht, opacity: inF(f, 20) }}>later</div>
    </div>
  );
};
