import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'munten'; munten: number[]; totaal?: boolean };

// Echte euromunten (bovenaanzicht): 1 en 2 euro tweekleurig, 10/20/50 cent goud, 1/2/5 cent koper.
// Het getal staat groot op de munt. totaal: na de munten verschijnt "= € x" (nooit in de quiz).
const ZILVER = '#C7CCD4', GOUD = '#D8B04A', KOPER = '#C0703A';
const Munt: React.FC<{ w: number; r: number }> = ({ w, r }) => {
  const euro = w >= 1;
  const rand = w === 2 ? GOUD : w === 1 ? ZILVER : w >= 0.1 ? GOUD : KOPER;
  const kern = w === 2 ? ZILVER : w === 1 ? GOUD : rand;
  const getal = euro ? String(w) : String(Math.round(w * 100));
  return (
    <g>
      <circle r={r} fill={rand} stroke="#7A6A3A" strokeOpacity={0.5} strokeWidth={3} />
      <circle r={euro ? r * 0.72 : r * 0.86} fill={kern} stroke="#fff" strokeOpacity={0.35} strokeWidth={3} />
      <text x={0} y={r * 0.18} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={r * 0.9} fill="#3A2E12">{getal}</text>
      <text x={0} y={r * 0.52} textAnchor="middle" fontFamily={font.kop} fontWeight={800} fontSize={r * 0.26} fill="#3A2E12">{euro ? 'EURO' : 'CENT'}</text>
    </g>
  );
};

export const Munten: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const n = c.munten.length;
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const toon = c.totaal && !quiz;
  const r = Math.min(110, (b * 0.8) / n / 2.3, h * 0.2);
  const y = h * (toon ? 0.4 : 0.48);
  const muntT = (i: number) => t(0.05 + 0.55 * (i / Math.max(1, n)));
  const som = c.munten.reduce((a, x) => a + x, 0);
  const bedrag = som >= 1 && Number.isInteger(som) ? `€ ${som}` : `€ ${som.toFixed(2).replace('.', ',')}`;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F3EEE2' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {c.munten.map((w, i) => {
          const x = b / 2 + (i - (n - 1) / 2) * r * 2.35;
          return <g key={i} transform={`translate(${x} ${y + schuif(f, muntT(i), 30)})`} opacity={inF(f, muntT(i))}><Munt w={w} r={r} /></g>;
        })}
      </svg>
      {toon ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: y + r + 50, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 84,
          color: kleur.ink, opacity: inF(f, t(0.7)), transform: `translateY(${schuif(f, t(0.7), 20)}px)` }}>= {bedrag}</div>
      ) : null}
    </div>
  );
};
