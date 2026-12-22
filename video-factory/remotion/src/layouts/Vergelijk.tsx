import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment, schuif, uitF, veer } from '../anim';
import type { LayoutProps } from '../Les';
import type { Kant } from '../types';
import { Kaart, Kop, Kruis, Vink, VLAK } from '../ui';
import { VakComponent } from '../vak/VakComponent';

const stijl = (k: Kant) =>
  k.soort === 'fout' ? { rand: kleur.fout, bg: kleur.foutBg } : k.soort === 'goed' ? { rand: kleur.goed, bg: kleur.goedBg } : { rand: kleur.lijn, bg: kleur.kaart };

// Vergelijk of veelgemaakte fout: twee kaarten naast elkaar (fout rood, goed groen)
export const Vergelijk: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const kanten = [s.links, s.rechts].filter(Boolean) as Kant[];
  // met component: kaarten onder elkaar links, beeld rechts (anders praat de stem over iets wat niet in beeld staat)
  const metBeeld = !!s.component;
  const b = metBeeld ? Math.round(VLAK.b * 0.52) : (VLAK.b - 56) / 2;
  const kaartH = metBeeld ? Math.round((VLAK.h - 200 - 36) / 2) : 360;
  const beeldX = VLAK.x + b + 56, beeldB = VLAK.b - b - 56, beeldY = VLAK.y + 160, beeldH = VLAK.h - 160;
  return (
    <AbsoluteFill style={{ opacity: uitF(f, s.duur) }}>
      {s.kop ? <Kop kleur={v.k} style={{ position: 'absolute', left: VLAK.x, top: VLAK.y + 40, opacity: inF(f, 4) }}>{s.kop}</Kop> : null}
      {kanten.map((k, i) => {
        const t = moment(i, 2, s.spreekStart, s.audioFrames);
        const st = stijl(k);
        return (
          <Kaart key={i} style={{ position: 'absolute', left: metBeeld ? VLAK.x : VLAK.x + i * (b + 56), top: metBeeld ? VLAK.y + 200 + i * (kaartH + 36) : VLAK.y + 200, width: b, minHeight: kaartH,
            background: st.bg, borderColor: st.rand, borderWidth: 4, padding: metBeeld ? '32px 44px' : '48px 56px', boxSizing: 'border-box',
            opacity: inF(f, t), transform: `translateY(${schuif(f, t, 40)}px) scale(${0.96 + 0.04 * veer(f, t)})` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              {k.soort === 'fout' ? <Kruis maat={64} /> : k.soort === 'goed' ? <Vink maat={64} /> : null}
              <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 52, color: k.soort === 'neutraal' ? v.k : st.rand }}>{k.kop}</div>
            </div>
            <div style={{ fontFamily: font.tekst, fontSize: metBeeld ? 46 : 56, lineHeight: 1.3, color: kleur.ink, marginTop: metBeeld ? 20 : 40 }}>{k.tekst}</div>
          </Kaart>
        );
      })}
      {metBeeld ? (
        <Kaart style={{ position: 'absolute', left: beeldX, top: beeldY, width: beeldB, height: beeldH, padding: 0, overflow: 'hidden', opacity: inF(f, 6) }}>
          <VakComponent c={s.component!} s={s} les={les} b={beeldB} h={beeldH} />
        </Kaart>
      ) : null}
    </AbsoluteFill>
  );
};
