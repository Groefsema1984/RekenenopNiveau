import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

// Kleurvlakken met het woord eronder (Engels e5-kleuren). Elk vlak verschijnt tijdens de zin.
type C = { type: 'kleuren'; kleuren: { woord: string; kleur: string }[] };
const HEX: Record<string, string> = {
  rood: '#D7263D', blauw: '#1F5FBF', geel: '#F4C20D', groen: '#2E9C4A', zwart: '#1A1A1A', wit: '#FFFFFF',
  oranje: '#F08A24', paars: '#7B3FA0', roze: '#F29CC0', bruin: '#8A5A2B', grijs: '#8E939B',
};

export const Kleuren: React.FC<VakProps<C>> = ({ c, s, b, h }) => {
  const f = useCurrentFrame();
  const n = c.kleuren.length;
  const A = s.audioFrames, t = (i: number) => s.spreekStart + Math.round(A * (0.08 + 0.6 * (i / Math.max(1, n))));
  const w = Math.min(260, (b * 0.86) / n - 30), gap = 30;
  const x0 = (b - (n * w + (n - 1) * gap)) / 2, y = h * 0.5 - w * 0.62;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F6F7FA' }}>
      {c.kleuren.map((k, i) => (
        <div key={i} style={{ position: 'absolute', left: x0 + i * (w + gap), top: y, width: w, opacity: inF(f, t(i)), transform: `translateY(${schuif(f, t(i), 24)}px)`, textAlign: 'center' }}>
          <div style={{ width: w, height: w * 0.9, borderRadius: 24, background: HEX[k.kleur] ?? k.kleur, border: `4px solid ${k.kleur === 'wit' ? '#C9CED8' : 'rgba(0,0,0,.12)'}` }} />
          <div style={{ marginTop: 18, fontFamily: font.kop, fontWeight: 900, fontSize: 56, color: kleur.ink }}>{k.woord}</div>
        </div>
      ))}
    </div>
  );
};
