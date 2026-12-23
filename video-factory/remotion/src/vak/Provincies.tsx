import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';
import NL from './nl-provincies.json';

type C = { type: 'provincies'; markeer?: string[]; vraag?: string; namen?: boolean };

// Echte provinciekaart van Nederland (zelfde lijnen als Topo op Niveau), met IJsselmeer en buurlanden.
// markeer: provincies die oplichten in de vakkleur, met naam. vraag: één provincie krijgt een vraagteken (quiz).
// namen: false = geen namen bij de gemarkeerde provincies.
const P = NL.prov as Record<string, { d: string; c: number[] }>;
export const Provincies: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const A = s.audioFrames;
  const [vx, vy, vw, vh] = NL.vb;
  const M = c.markeer || [];
  const fs = 30;
  return (
    <svg width={b} height={h} viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid meet">
      <path d={NL.buur} fill="#EEF1F5" stroke="#D5DCE5" strokeWidth={1} />
      {Object.entries(P).map(([n, p]) => {
        const i = M.indexOf(n);
        const aan = i >= 0 ? inF(f, s.spreekStart + Math.round((A * (i + 0.5)) / (M.length + 1))) : 0;
        const vr = c.vraag === n;
        return (
          <g key={n}>
            <path d={p.d} fill="#FFFFFF" stroke="#8A97A8" strokeWidth={1.6} strokeLinejoin="round" />
            {aan > 0 ? <path d={p.d} fill={v.k} opacity={aan * 0.9} stroke="#8A97A8" strokeWidth={1.6} /> : null}
            {vr ? <path d={p.d} fill={kleur.paars} opacity={0.85 * inF(f, 6)} stroke="#8A97A8" strokeWidth={1.6} /> : null}
          </g>
        );
      })}
      <path d={NL.water} fill="#BFE0F2" stroke="#8FBCD8" strokeWidth={1} />
      {Object.entries(P).map(([n, p]) => {
        const i = M.indexOf(n);
        if (c.vraag === n)
          return <text key={n} x={p.c[0] - 70} y={p.c[1] + 30} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={110} fill={kleur.paars} stroke="#fff" strokeWidth={8} paintOrder="stroke" opacity={inF(f, 8)}>?</text>;
        if (i < 0 || c.namen === false || quiz) return null;
        const op = inF(f, s.spreekStart + Math.round((A * (i + 0.5)) / (M.length + 1)) + 4);
        return (
          <text key={n} x={p.c[0]} y={p.c[1] + 10} textAnchor="middle" fontFamily={font.kop} fontWeight={800} fontSize={fs}
            fill={kleur.ink} stroke="#fff" strokeWidth={6} paintOrder="stroke" opacity={op}>{n}</text>
        );
      })}
    </svg>
  );
};
