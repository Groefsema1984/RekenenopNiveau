import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'boekkaft'; titel?: string; beeld: 'kat-boom' | 'zee' | 'bos' | 'stad'; toon?: 'titel' | 'plaatje' | 'beide' };

// Een eenvoudige boekkaft: titel bovenaan, getekend plaatje eronder. toon bepaalt wat oplicht.
const Plaatje: React.FC<{ beeld: C['beeld']; w: number; h: number }> = ({ beeld, w, h }) => {
  if (beeld === 'kat-boom') return (
    <g>
      <rect width={w} height={h} fill="#CFE8F7" />
      <rect y={h * 0.82} width={w} height={h * 0.18} fill="#8BC56A" />
      <rect x={w * 0.44} y={h * 0.4} width={w * 0.12} height={h * 0.45} fill="#8A5A2B" />
      <line x1={w * 0.5} y1={h * 0.5} x2={w * 0.75} y2={h * 0.38} stroke="#8A5A2B" strokeWidth={w * 0.035} strokeLinecap="round" />
      <circle cx={w * 0.5} cy={h * 0.3} r={w * 0.28} fill="#4E9A3E" />
      <circle cx={w * 0.3} cy={h * 0.38} r={w * 0.16} fill="#5AAA48" />
      <circle cx={w * 0.7} cy={h * 0.36} r={w * 0.17} fill="#5AAA48" />
      {/* kat op de tak */}
      <ellipse cx={w * 0.72} cy={h * 0.33} rx={w * 0.08} ry={w * 0.05} fill="#F28C28" />
      <circle cx={w * 0.79} cy={h * 0.29} r={w * 0.045} fill="#F28C28" />
      <polygon points={`${w * 0.765},${h * 0.265} ${w * 0.775},${h * 0.23} ${w * 0.79},${h * 0.26}`} fill="#F28C28" />
      <polygon points={`${w * 0.795},${h * 0.26} ${w * 0.81},${h * 0.23} ${w * 0.82},${h * 0.27}`} fill="#F28C28" />
      <circle cx={w * 0.785} cy={h * 0.285} r={w * 0.007} fill="#17213C" />
      <circle cx={w * 0.805} cy={h * 0.285} r={w * 0.007} fill="#17213C" />
      <path d={`M ${w * 0.64} ${h * 0.33} q ${-w * 0.06} ${h * 0.02} ${-w * 0.04} ${h * 0.09}`} stroke="#F28C28" strokeWidth={w * 0.02} fill="none" strokeLinecap="round" />
    </g>
  );
  if (beeld === 'zee') return (
    <g>
      <rect width={w} height={h} fill="#CFE8F7" />
      <circle cx={w * 0.78} cy={h * 0.2} r={w * 0.1} fill="#F7C948" />
      <rect y={h * 0.45} width={w} height={h * 0.25} fill="#3D8FD1" />
      <path d={`M 0 ${h * 0.5} q ${w * 0.1} ${-h * 0.04} ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.2} 0`} stroke="#fff" strokeWidth={4} fill="none" />
      <rect y={h * 0.7} width={w} height={h * 0.3} fill="#F1D49A" />
      <line x1={w * 0.3} y1={h * 0.92} x2={w * 0.3} y2={h * 0.62} stroke="#8A5A2B" strokeWidth={5} />
      <path d={`M ${w * 0.14} ${h * 0.64} Q ${w * 0.3} ${h * 0.5} ${w * 0.46} ${h * 0.64} Z`} fill="#E0584A" />
    </g>
  );
  if (beeld === 'bos') return (
    <g>
      <rect width={w} height={h} fill="#DDEFD6" />
      {[0.2, 0.45, 0.7].map((x, i) => (
        <g key={i}><rect x={w * x - w * 0.03} y={h * 0.6} width={w * 0.06} height={h * 0.3} fill="#8A5A2B" />
          <polygon points={`${w * x},${h * 0.15} ${w * (x - 0.13)},${h * 0.65} ${w * (x + 0.13)},${h * 0.65}`} fill="#3E8A3A" /></g>
      ))}
    </g>
  );
  return (
    <g>
      <rect width={w} height={h} fill="#D9E2EE" />
      {[0.08, 0.3, 0.55, 0.76].map((x, i) => <rect key={i} x={w * x} y={h * (0.25 + (i % 2) * 0.12)} width={w * 0.18} height={h * 0.75} fill={['#7B8AA8', '#5E6B87', '#8E9BB6', '#6A7896'][i]} />)}
    </g>
  );
};

export const Boekkaft: React.FC<VakProps<C>> = ({ c, s, b, h }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const W = Math.min(b * 0.7, h * 0.62), H = W * 1.3;
  const x = (b - W) / 2, y = (h - H) / 2;
  const toon = c.toon ?? 'beide';
  const tOp = toon === 'plaatje' ? 0.35 : 1, pOp = toon === 'titel' ? 0.35 : 1;
  const ring = (yy: number, hh: number, aan: boolean) => aan ? <rect x={x - 10} y={yy - 10} width={W + 20} height={hh + 20} rx={18} fill="none" stroke={kleur.geel} strokeWidth={8} opacity={inF(f, t(0.15))} /> : null;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F4EFE6' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={x} y={y} width={W} height={H} rx={14} fill="#FFFFFF" stroke="#D5D9E0" strokeWidth={3} />
        <g transform={`translate(${x + W * 0.08} ${y + H * 0.26})`} opacity={pOp}><Plaatje beeld={c.beeld} w={W * 0.84} h={H * 0.66} /></g>
        {c.titel ? <text x={x + W / 2} y={y + H * 0.15} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={Math.min(W * 0.1, 64, (W * 0.88) / Math.max(1, c.titel.length * 0.58))} fill={kleur.ink} opacity={tOp}>{c.titel}</text> : null}
        {ring(y + H * 0.04, H * 0.17, toon === 'titel')}
        {ring(y + H * 0.26, H * 0.66, toon === 'plaatje')}
      </svg>
    </div>
  );
};
