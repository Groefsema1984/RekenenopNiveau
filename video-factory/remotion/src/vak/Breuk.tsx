import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'breuk'; teller: number; noemer: number; vorm?: 'cirkel' | 'strook' };

// Breukencirkel of breukenstrook: de delen kleuren één voor één in
export const Breuk: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = Math.max(1, c.noemer);
  const vol = (i: number) => (i < c.teller ? inF(f, moment(i, Math.max(1, c.teller), s.spreekStart + 6, s.audioFrames * 0.7), 10) : 0);
  const cx = b * 0.38, cy = h / 2, r = Math.min(h * 0.36, b * 0.28);
  const sector = (i: number) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const groot = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${groot} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`;
  };
  const strookB = b * 0.62, sx = b * 0.07, sy = h / 2 - 70;
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`}>
      {c.vorm === 'strook'
        ? Array.from({ length: n }, (_, i) => (
          <g key={i}>
            <rect x={sx + (i * strookB) / n} y={sy} width={strookB / n} height={140} fill={kleur.ring} stroke="#fff" strokeWidth="6" />
            <rect x={sx + (i * strookB) / n} y={sy} width={strookB / n} height={140} fill={v.banner} opacity={vol(i)} stroke="#fff" strokeWidth="6" />
          </g>
        ))
        : Array.from({ length: n }, (_, i) => (
          <g key={i}>
            <path d={sector(i)} fill={kleur.ring} stroke="#fff" strokeWidth="6" />
            <path d={sector(i)} fill={v.banner} opacity={vol(i)} stroke="#fff" strokeWidth="6" />
          </g>
        ))}
      <g opacity={quiz ? 0 : inF(f, s.spreekStart + Math.round(s.audioFrames * 0.6))} fontFamily={font.kop.split(',')[0].replace(/"/g, '')} fontWeight="900" fill={v.k}>
        <text x={b * 0.84} y={h / 2 - 24} textAnchor="middle" fontSize="120">{c.teller}</text>
        <line x1={b * 0.84 - 80} y1={h / 2} x2={b * 0.84 + 80} y2={h / 2} stroke={v.k} strokeWidth="10" strokeLinecap="round" />
        <text x={b * 0.84} y={h / 2 + 118} textAnchor="middle" fontSize="120">{c.noemer}</text>
      </g>
    </svg>
  );
};
