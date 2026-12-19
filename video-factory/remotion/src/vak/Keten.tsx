import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'keten'; stappen: string[] };

// Oorzaak-gevolg- of handelsketen: blokken met pijlen die één voor één verschijnen
export const Keten: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = c.stappen.length;
  const bh = Math.min(150, (h - 80 - (n - 1) * 60) / n);
  return (
    <div style={{ width: b, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0 }}>
      {c.stappen.map((t, i) => {
        const tm = moment(i, n, s.spreekStart, s.audioFrames);
        return (
          <React.Fragment key={i}>
            {i > 0 ? (
              <svg width="60" height="60" viewBox="0 0 60 60" style={{ opacity: inF(f, tm - 4) }}>
                <path d="M30 6 V46 M16 34 L30 50 L44 34" fill="none" stroke={v.k} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
            <div style={{ width: b - 260, height: bh, borderRadius: 20, background: i === n - 1 ? v.k : v.bg, border: `3px solid ${v.k}`,
              display: 'grid', placeItems: 'center', fontFamily: font.kop, fontWeight: 800, fontSize: 46,
              color: i === n - 1 ? '#fff' : kleur.ink, opacity: inF(f, tm), transform: `translateY(${schuif(f, tm, 24)}px)` }}>{t}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
