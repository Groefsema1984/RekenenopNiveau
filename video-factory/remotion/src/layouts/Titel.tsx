import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif, uitF, veer } from '../anim';
import type { LayoutProps } from '../Les';

export const Titel: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const pijl = veer(f, 4);
  return (
    <AbsoluteFill style={{ background: kleur.navy, opacity: uitF(f, s.duur, 8) }}>
      <Img src={staticFile('logo/golfpijl.svg')}
        style={{ position: 'absolute', right: -40, bottom: 40, width: 760, opacity: 0.9 * pijl, transform: `translateX(${(1 - pijl) * 120}px)` }} />
      <div style={{ position: 'absolute', left: 140, top: 250, width: 1150 }}>
        <div style={{ display: 'inline-block', fontFamily: font.kop, fontWeight: 800, fontSize: 34, color: kleur.navy,
          background: v.banner, borderRadius: 999, padding: '10px 30px', opacity: inF(f, 6), transform: `translateY(${schuif(f, 6)}px)` }}>
          {v.naam} · {les.groep > 8 ? `Klas ${les.groep - 8}` : `Groep ${les.groep}`}
        </div>
        <div style={{ fontFamily: font.kop, fontWeight: 900, fontSize: 120, lineHeight: 1.04, color: '#fff', marginTop: 40,
          letterSpacing: '-0.02em', opacity: inF(f, 12), transform: `translateY(${schuif(f, 12, 50)}px)` }}>
          {s.kop || les.titel}
        </div>
        {s.tekst ? (
          <div style={{ fontFamily: font.tekst, fontSize: 44, color: kleur.bannerTekst, marginTop: 34, opacity: inF(f, 22) }}>{s.tekst}</div>
        ) : null}
      </div>
      <Img src={staticFile(`logo/woordmerk-${v.wm}-licht.svg`)} style={{ position: 'absolute', left: 140, bottom: 110, height: 72, opacity: inF(f, 24) }} />
    </AbsoluteFill>
  );
};
