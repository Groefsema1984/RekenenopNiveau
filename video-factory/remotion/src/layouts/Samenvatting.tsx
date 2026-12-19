import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment, schuif, uitF } from '../anim';
import type { LayoutProps } from '../Les';
import { Kaart, Kop, Vink, VLAK } from '../ui';

// Samenvatting: 'Dit heb je geleerd' met vinkjes die één voor één verschijnen
export const Samenvatting: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const punten = s.punten || [];
  return (
    <AbsoluteFill style={{ opacity: uitF(f, s.duur), justifyContent: 'center', alignItems: 'center', paddingTop: VLAK.y - 40, paddingBottom: 40 }}>
      <Kaart style={{ width: VLAK.b - 320, padding: '64px 80px', boxSizing: 'border-box',
        borderTop: `10px solid ${v.banner}`, opacity: inF(f, 2) }}>
        <Kop kleur={v.k}>{s.kop || 'Dit heb je geleerd'}</Kop>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 30, marginTop: 46 }}>
          {punten.map((p, i) => {
            const t = moment(i, punten.length, s.spreekStart, s.audioFrames);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 30, opacity: inF(f, t), transform: `translateY(${schuif(f, t, 24)}px)` }}>
                <div style={{ flex: 'none' }}><Vink maat={58} voortgang={inF(f, t + 4, 12)} /></div>
                <div style={{ fontFamily: font.tekst, fontSize: 46, lineHeight: 1.3, color: kleur.ink }}>{p}</div>
              </div>
            );
          })}
        </div>
      </Kaart>
    </AbsoluteFill>
  );
};
