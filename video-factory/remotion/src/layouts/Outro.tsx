import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif, veer } from '../anim';
import type { LayoutProps } from '../Les';

export const Outro: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  return (
    <AbsoluteFill style={{ background: kleur.navy, alignItems: 'center', justifyContent: 'center', opacity: inF(f, 0, 10) }}>
      <Img src={staticFile('logo/golfpijl.svg')} style={{ width: 360, transform: `scale(${0.8 + 0.2 * veer(f, 2)})`, opacity: veer(f, 2) }} />
      <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 76, color: '#fff', marginTop: 40,
        opacity: inF(f, 10), transform: `translateY(${schuif(f, 10)}px)` }}>
        {s.kop || 'Oefen dit in de app Op Niveau.'}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 50, opacity: inF(f, 20) }}>
        <Img src={staticFile(`logo/woordmerk-${v.wm}-licht.svg`)} style={{ height: 64 }} />
        <div style={{ fontFamily: font.tekst, fontSize: 40, color: kleur.bannerTekst }}>op-niveau.nl</div>
      </div>
    </AbsoluteFill>
  );
};
