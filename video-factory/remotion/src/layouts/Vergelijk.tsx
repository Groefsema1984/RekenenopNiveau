import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment, schuif, uitF, veer } from '../anim';
import type { LayoutProps } from '../Les';
import type { Kant } from '../types';
import { Kaart, Kop, Kruis, Vink, VLAK } from '../ui';

const stijl = (k: Kant) =>
  k.soort === 'fout' ? { rand: kleur.fout, bg: kleur.foutBg } : k.soort === 'goed' ? { rand: kleur.goed, bg: kleur.goedBg } : { rand: kleur.lijn, bg: kleur.kaart };

// Vergelijk of veelgemaakte fout: twee kaarten naast elkaar (fout rood, goed groen)
export const Vergelijk: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const kanten = [s.links, s.rechts].filter(Boolean) as Kant[];
  const b = (VLAK.b - 56) / 2;
  return (
    <AbsoluteFill style={{ opacity: uitF(f, s.duur) }}>
      {s.kop ? <Kop kleur={v.k} style={{ position: 'absolute', left: VLAK.x, top: VLAK.y + 40, opacity: inF(f, 4) }}>{s.kop}</Kop> : null}
      {kanten.map((k, i) => {
        const t = moment(i, 2, s.spreekStart, s.audioFrames);
        const st = stijl(k);
        return (
          <Kaart key={i} style={{ position: 'absolute', left: VLAK.x + i * (b + 56), top: VLAK.y + 200, width: b, minHeight: 360,
            background: st.bg, borderColor: st.rand, borderWidth: 4, padding: '48px 56px', boxSizing: 'border-box',
            opacity: inF(f, t), transform: `translateY(${schuif(f, t, 40)}px) scale(${0.96 + 0.04 * veer(f, t)})` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              {k.soort === 'fout' ? <Kruis maat={64} /> : k.soort === 'goed' ? <Vink maat={64} /> : null}
              <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 52, color: k.soort === 'neutraal' ? v.k : st.rand }}>{k.kop}</div>
            </div>
            <div style={{ fontFamily: font.tekst, fontSize: 56, lineHeight: 1.32, color: kleur.ink, marginTop: 40 }}>{k.tekst}</div>
          </Kaart>
        );
      })}
    </AbsoluteFill>
  );
};
