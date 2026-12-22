import React from 'react';
import { interpolate, Easing, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'groepjes'; groepen: number[]; weg?: number; label?: string };

// Telbare rondjes (groep 3-5): eerst één rij die je kunt tellen, dan schuiven ze uit elkaar in groepjes.
// weg = aantal rondjes dat aan het eind wordt doorgestreept (eraf).
export const Groepjes: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const totaal = c.groepen.reduce((a, x) => a + x, 0);
  const kleuren = [v.k, kleur.turkoois, kleur.paars, kleur.geel];
  const r = Math.max(12, Math.min(54,  // klein genoeg dat alle rondjes in het paneel passen
    (b - 200) / (totaal * 2.6 + (c.groepen.length - 1) * 2)));
  const gat = r * 2.4;
  const tik = Math.max(3, Math.min(8, Math.floor((s.audioFrames * 0.35) / totaal)));
  const splitsVan = s.spreekStart + totaal * tik + 10;
  const sp = interpolate(f, [splitsVan, splitsVan + 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const wegVan = splitsVan + 40;
  // posities: per groep een eigen blok; tijdens het splitsen schuift elk volgend blok naar rechts
  const breedte = totaal * r * 2.6 + sp * (c.groepen.length - 1) * gat;
  let x0 = (b - breedte) / 2 + r * 1.3;
  const rondjes: React.ReactNode[] = [];
  let i = 0;
  c.groepen.forEach((n, g) => {
    for (let k = 0; k < n; k++) {
      const x = x0 + (i * r * 2.6) + g * gat * sp;
      const t = s.spreekStart + i * tik;
      const isWeg = c.weg ? i >= totaal - c.weg : false;
      const wegT = isWeg ? interpolate(f, [wegVan + (i - (totaal - (c.weg || 0))) * 4, wegVan + (i - (totaal - (c.weg || 0))) * 4 + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
      rondjes.push(
        <g key={i} opacity={inF(f, t, 6) * (1 - 0.65 * wegT)}>
          <circle cx={x} cy={h / 2 - 20} r={r} fill={sp > 0.5 || c.groepen.length === 1 ? kleuren[g % 4] : v.k} />
          {wegT > 0 ? <path d={`M${x - r} ${h / 2 - 20 + r} L${x - r + 2 * r * wegT} ${h / 2 - 20 - r + 2 * r * (1 - wegT)}`} stroke={kleur.ink} strokeWidth={8} strokeLinecap="round" /> : null}
        </g>,
      );
      i++;
    }
  });
  const getallen = c.groepen.map((n, g) => {
    const start = c.groepen.slice(0, g).reduce((a, x) => a + x, 0);
    const midden = x0 + (start + (n - 1) / 2) * r * 2.6 + g * gat * sp;
    return <text key={g} x={midden} y={h / 2 + r + 70} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={64}
      fill={kleuren[g % 4]} opacity={c.groepen.length > 1 && !quiz ? inF(f, splitsVan + 20, 10) : 0}>{n}</text>;
  });
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      <svg width={b} height={h}>{rondjes}{getallen}</svg>
      <div style={{ position: 'absolute', top: 60, width: '100%', textAlign: 'center', fontFamily: font.kop, fontWeight: 800, fontSize: 56,
        color: kleur.ink, opacity: quiz ? 0 : inF(f, s.spreekStart + totaal * tik, 8) }}>{c.label || totaal}</div>
    </div>
  );
};
