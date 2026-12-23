import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'kringloop'; stap?: number; labels?: boolean };

// Plaat van de waterkringloop (zijaanzicht): zee links, land met een berg rechts, de zon.
// 1 verdampen (damp stijgt op uit zee), 2 condenseren (wolk ontstaat), 3 neerslag (regen op de berg), 4 rivier terug naar zee.
// stap = 1-4: tot en met die stap is te zien en die stap licht op; zonder stap verschijnt alles na elkaar.
const NAMEN = ['verdampen', 'condenseren', 'neerslag', 'rivier naar zee'];

export const Kringloop: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const st = c.stap && c.stap >= 1 && c.stap <= 4 ? c.stap : 0;
  const zie = (i: number) => (st ? (i < st ? 1 : i === st ? inF(f, t(0.15)) : 0) : inF(f, t(0.05 + 0.2 * (i - 1))));
  const fel = (i: number) => (st ? (i === st ? 1 : 0.45) : 1);
  const zeeY = h * 0.74;
  const lbl = c.labels !== false && !quiz;
  const label = (i: number, x: number, y: number) => lbl ? (
    <div style={{ position: 'absolute', left: x - 150, top: y, width: 300, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 36,
      color: '#0C1D48', textShadow: '0 0 6px #fff, 0 0 3px #fff, 0 0 12px #fff', opacity: zie(i) * fel(i) }}>{i}. {NAMEN[i - 1]}</div>
  ) : null;
  const golf = Math.sin(f / 12) * 6;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: 'linear-gradient(#6FB7F0, #CFE9FB)' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs><marker id="wpijl" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z" fill="#fff" /></marker></defs>
        <circle cx={b * 0.1} cy={h * 0.14} r={Math.min(b, h) * 0.09} fill={kleur.geel} />
        {/* land en berg */}
        <path d={`M ${b * 0.45} ${h} L ${b * 0.45} ${zeeY} Q ${b * 0.55} ${zeeY - 20} ${b * 0.62} ${zeeY - 60} L ${b * 0.8} ${h * 0.3} L ${b * 0.98} ${zeeY - 80} L ${b} ${zeeY - 70} L ${b} ${h} Z`} fill="#5E9E52" />
        <path d={`M ${b * 0.76} ${h * 0.36} L ${b * 0.8} ${h * 0.3} L ${b * 0.84} ${h * 0.36} Z`} fill="#fff" />
        {/* zee */}
        <path d={`M 0 ${zeeY + golf} Q ${b * 0.12} ${zeeY - 14 + golf} ${b * 0.24} ${zeeY + golf} T ${b * 0.48} ${zeeY + golf} L ${b * 0.48} ${h} L 0 ${h} Z`} fill="#2B6FB6" />
        {/* 1 verdampen: golvende pijlen omhoog uit zee */}
        <g opacity={zie(1) * fel(1)}>
          {[0.12, 0.22, 0.32].map((x, i) => (
            <path key={i} d={`M ${b * x} ${zeeY - 20} q 18 -40 0 -80 q -18 -40 0 -80`} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round"
              strokeDasharray="16 14" strokeDashoffset={f * 1.5} markerEnd="url(#wpijl)" />
          ))}
        </g>
        {/* 2 condenseren: wolk */}
        <g opacity={zie(2) * fel(2)}>
          {[[0.48, 0.16, 70], [0.56, 0.12, 85], [0.64, 0.16, 70], [0.56, 0.2, 75]].map(([x, y, r], i) => (
            <circle key={i} cx={b * x} cy={h * y} r={r} fill="#fff" />
          ))}
          <path d={`M ${b * 0.36} ${h * 0.24} Q ${b * 0.4} ${h * 0.15} ${b * 0.43} ${h * 0.17}`} fill="none" stroke="#fff" strokeWidth={8} markerEnd="url(#wpijl)" />
        </g>
        {/* 3 neerslag: regen op de berg */}
        <g opacity={zie(3) * fel(3)}>
          {Array.from({ length: 9 }, (_, i) => {
            const x = b * (0.6 + (i % 5) * 0.05), y0 = h * 0.28 + ((f * 6 + i * 37) % 120);
            return <line key={i} x1={x} y1={y0} x2={x - 8} y2={y0 + 30} stroke="#2B6FB6" strokeWidth={6} strokeLinecap="round" />;
          })}
        </g>
        {/* 4 rivier terug naar zee */}
        <g opacity={zie(4) * fel(4)}>
          <path d={`M ${b * 0.8} ${h * 0.52} Q ${b * 0.7} ${h * 0.66} ${b * 0.62} ${zeeY - 30} T ${b * 0.47} ${zeeY + 10}`} fill="none" stroke="#2B6FB6" strokeWidth={22} strokeLinecap="round" />
          <path d={`M ${b * 0.7} ${h * 0.6} Q ${b * 0.64} ${h * 0.68} ${b * 0.56} ${zeeY - 10}`} fill="none" stroke="#fff" strokeWidth={6} strokeDasharray="14 14" strokeDashoffset={-f * 1.5} markerEnd="url(#wpijl)" />
        </g>
      </svg>
      {label(1, b * 0.22, zeeY - 250)}
      {label(2, b * 0.33, h * 0.03)}
      {label(3, b * 0.82, h * 0.48)}
      {label(4, b * 0.62, zeeY + 40)}
    </div>
  );
};
