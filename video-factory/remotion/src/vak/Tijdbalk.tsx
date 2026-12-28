import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, tijdvakken, vakken } from '../brand';
import { inF, lijn, schuif, veer } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'tijdbalk'; actief: number; label?: string };

// Tijdbalk met de 10 tijdvakken; zoomt in op het actieve tijdvak (1-10)
export const Tijdbalk: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const a = Math.min(10, Math.max(1, c.actief)) - 1;
  const pad = 50, bw = b - 2 * pad, seg = bw / 10, bh = 150, y = h * 0.2;
  const zoomStart = s.spreekStart + 8;
  const z = lijn(f, zoomStart, zoomStart + 36, 1, 2.2);
  const cx = pad + seg * (a + 0.5);
  const tx = lijn(f, zoomStart, zoomStart + 36, 0, b / 2 - cx);
  const tv = tijdvakken[a];
  const kaartIn = zoomStart + 30;
  // keuring 16 (28-12): op een donkere scène waren de jaartallen donkerblauw op donker, onleesbaar
  const donker = s.sfeer === 'donker';
  return (
    <div style={{ position: 'relative', width: b, height: h, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: y, width: b, height: bh, transformOrigin: `${cx}px ${bh / 2}px`,
        transform: `translateX(${tx}px) scale(${z})` }}>
        {tijdvakken.map((t, i) => {
          const act = i === a;
          const kom = inF(f, 2 + i * 2, 10);
          return (
            <div key={i} style={{ position: 'absolute', left: pad + i * seg + 2, top: act ? -6 * veer(f, zoomStart + 20) : 0, width: seg - 4, height: bh,
              background: t.kleur, borderRadius: 10, opacity: kom * (act || f < zoomStart ? 1 : 0.55),
              outline: act && f > zoomStart + 20 ? `3px solid ${v.k}` : 'none', display: 'grid', placeItems: 'center',
              fontFamily: font.kop, fontWeight: 800, fontSize: 40, color: kleur.navy }}>{i + 1}</div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: y + bh / 2 + bh * 1.1 + 70, textAlign: 'center',
        opacity: inF(f, kaartIn), transform: `translateY(${schuif(f, kaartIn)}px)` }}>
        <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 52, color: donker ? kleur.geel : v.k }}>{c.label || tv.naam}</div>
        <div style={{ fontFamily: font.tekst, fontSize: 44, color: donker ? '#E8ECF4' : kleur.ink, marginTop: 14 }}>{tv.jaar}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 40, textAlign: 'center', fontFamily: font.tekst, fontSize: 30, color: donker ? '#B8C2D6' : kleur.zacht,
        opacity: inF(f, 2) * (1 - inF(f, zoomStart, 10)) }}>De tien tijdvakken</div>
    </div>
  );
};
