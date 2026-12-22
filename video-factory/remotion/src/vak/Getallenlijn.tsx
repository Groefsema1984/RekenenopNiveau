import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, lijn, veer } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'getallenlijn'; van: number; tot: number; stap: number; markeer?: number[]; sprong?: [number, number] };

// Getallenlijn met streepjes, gemarkeerde getallen en een sprong-boog
export const Getallenlijn: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const pad = 80, w = b - 2 * pad, y = h * 0.6;
  const x = (n: number) => pad + ((n - c.van) / (c.tot - c.van)) * w;
  const ticks: number[] = [];
  for (let n = c.van; n <= c.tot + 1e-9; n += c.stap) ticks.push(Math.round(n * 1000) / 1000);
  const elke = ticks.length > 21 ? 5 : ticks.length > 11 ? 2 : 1;
  const teken = lijn(f, 2, 26, 0, 1);
  const sp = c.sprong;
  const spT = s.spreekStart + Math.round(s.audioFrames * 0.35);
  const boog = sp ? lijn(f, spT, spT + 30, 0, 1) : 0;
  const ax = sp ? x(sp[0]) : 0, bx = sp ? x(sp[1]) : 0, top = y - Math.min(260, Math.abs(bx - ax) * 0.6);
  const boogPad = sp ? `M ${ax} ${y - 10} Q ${(ax + bx) / 2} ${top} ${bx} ${y - 10}` : '';
  const verschil = sp ? sp[1] - sp[0] : 0;
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`}>
      <line x1={pad} y1={y} x2={pad + w * teken} y2={y} stroke={kleur.ink} strokeWidth="6" strokeLinecap="round" />
      {ticks.map((n, i) => (
        <g key={i} opacity={inF(f, 4 + i, 8)}>
          <line x1={x(n)} y1={y - 18} x2={x(n)} y2={y + 18} stroke={kleur.ink} strokeWidth={i % elke === 0 ? 5 : 3} />
          {i % elke === 0 ? (
            <text x={x(n)} y={y + 70} textAnchor="middle" fontFamily="Lexend" fontSize="36" fill={kleur.ink}>{String(n).replace('.', ',')}</text>
          ) : null}
        </g>
      ))}
      {sp ? (
        <g>
          <path d={boogPad} fill="none" stroke={v.k} strokeWidth="7" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - boog} />
          <text x={(ax + bx) / 2} y={top - 6} textAnchor="middle" fontFamily="Montserrat" fontWeight="800" fontSize="48" fill={v.k}
            opacity={inF(f, spT + 24)}>{verschil >= 0 ? '+' : '−'}{String(Math.abs(verschil)).replace('.', ',')}</text>
        </g>
      ) : null}
      {(c.markeer || []).map((n, i) => {
        const t = sp && n === sp[0] ? s.spreekStart + 10 : sp && n === sp[1] ? spT + 28 : s.spreekStart + 10 + i * 12;  // startpunt eerst, eindpunt na de sprong
        const k = veer(f, t);
        return (
          <g key={`m${i}`} transform={`translate(${x(n)} ${y}) scale(${k})`}>
            <circle r="22" fill={v.banner} stroke="#fff" strokeWidth="5" />
          </g>
        );
      })}
      <text x={b / 2} y={70} textAnchor="middle" fontFamily={font.kop.split(',')[0].replace(/"/g, '')} fontWeight="700" fontSize="30" fill={kleur.zacht}
        opacity={inF(f, 2)}>getallenlijn</text>
    </svg>
  );
};
