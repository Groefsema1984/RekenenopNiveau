import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'splitshuis'; dak: string; links: string; rechts: string };

// Splitshuis uit de rekenmethodes: dak met het hele getal, twee kamers met de delen. "?" = leeg vakje.
export const Splitshuis: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const w = 520, kamer = 220, dakH = 170;
  const x = (b - w) / 2, y = (h - dakH - kamer) / 2;
  const t1 = s.spreekStart, t2 = s.spreekStart + Math.round(s.audioFrames * 0.35), t3 = s.spreekStart + Math.round(s.audioFrames * 0.6);
  const vak = (txt: string, t: number) => txt.trim() === '?'
    ? <span style={{ color: v.k, opacity: 0.35 + 0.65 * Math.abs(Math.sin(f / 10)) }}>?</span>
    : <span style={{ opacity: inF(f, t), display: 'inline-block', transform: `translateY(${schuif(f, t, 20)}px)` }}>{txt}</span>;
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={`M${x - 20} ${y + dakH} L${x + w / 2} ${y} L${x + w + 20} ${y + dakH} Z`} fill={v.k} opacity={inF(f, 2)} />
        <rect x={x} y={y + dakH} width={w} height={kamer} fill="#fff" stroke={v.k} strokeWidth={8} rx={6} opacity={inF(f, 6)} />
        <line x1={x + w / 2} y1={y + dakH} x2={x + w / 2} y2={y + dakH + kamer} stroke={v.k} strokeWidth={8} opacity={inF(f, 6)} />
      </svg>
      <div style={{ position: 'absolute', left: x, width: w, top: y + 50, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 92, color: '#fff' }}>{vak(c.dak, t1)}</div>
      <div style={{ position: 'absolute', left: x, width: w / 2, top: y + dakH + 52, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 104, color: kleur.ink }}>{vak(c.links, t2)}</div>
      <div style={{ position: 'absolute', left: x + w / 2, width: w / 2, top: y + dakH + 52, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 104, color: kleur.ink }}>{vak(c.rechts, t3)}</div>
    </div>
  );
};
