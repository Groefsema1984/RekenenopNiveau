import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, lijn, veer } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'getallenlijn'; van: number; tot: number; stap: number; markeer?: number[]; sprong?: [number, number]; sprongen?: [number, number][] };

// Getallenlijn met streepjes, gemarkeerde getallen en een sprong-boog
export const Getallenlijn: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const pad = 80, w = b - 2 * pad, y = h * 0.6;
  // getal netjes tonen: geen afrondfouten zoals 0,30000000000000004
  const toon = (n: number) => String(Math.round(n * 1e6) / 1e6).replace('.', ',');
  const x = (n: number) => pad + ((n - c.van) / (c.tot - c.van)) * w;
  const ticks: number[] = [];
  for (let n = c.van; n <= c.tot + 1e-9; n += c.stap) ticks.push(Math.round(n * 1000) / 1000);
  const elke = ticks.length > 21 ? 5 : ticks.length > 11 ? 2 : 1;
  // label op ronde veelvouden (zodat 0 altijd een label krijgt, ook als de lijn bij -5 begint)
  const metLabel = (n: number, i: number) => elke === 1 || Math.abs(Math.round(n / c.stap) % elke) === 0;
  const teken = lijn(f, 2, 26, 0, 1);
  // één of meer sprongen na elkaar; elke boog komt op zijn eigen moment in de zin
  const sps: [number, number][] = c.sprongen && c.sprongen.length ? c.sprongen : c.sprong ? [c.sprong] : [];
  const spT = (k: number) => s.spreekStart + Math.round(s.audioFrames * (sps.length > 1 ? 0.25 + 0.3 * k : 0.35));
  const bogen = sps.map(([a0, b0], k) => {
    const ax = x(a0), bx = x(b0), top = Math.max(150, y - 50 - Math.min(260, Math.max(90, Math.abs(bx - ax) * 0.6)));  // label "getallenlijn" blijft vrij
    return { k, t: spT(k), ax, bx, top, pad: `M ${ax} ${y - 58} Q ${(ax + bx) / 2} ${top} ${bx} ${y - 58}`, verschil: b0 - a0 };
  });
  const stipT = (n: number, i: number) => {
    const start = sps.findIndex((p) => p[0] === n), eind = sps.findIndex((p) => p[1] === n);
    if (start === 0) return s.spreekStart + 10;            // startpunt eerst
    if (eind >= 0) return spT(eind) + 28;                    // eindpunt na zijn sprong
    if (start > 0) return spT(start - 1) + 28;
    return s.spreekStart + 10 + i * 12;
  };
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`}>
      <line x1={pad} y1={y} x2={pad + w * teken} y2={y} stroke={kleur.ink} strokeWidth="6" strokeLinecap="round" />
      {ticks.map((n, i) => (
        <g key={i} opacity={inF(f, 4 + i, 8)}>
          <line x1={x(n)} y1={y - 18} x2={x(n)} y2={y + 18} stroke={kleur.ink} strokeWidth={metLabel(n, i) ? 5 : 3} />
          {metLabel(n, i) ? (
            <text x={x(n)} y={y + 70} textAnchor="middle" fontFamily="Lexend" fontSize={Math.min(36, Math.round((w / Math.ceil(ticks.length / elke)) * 0.5))} fill={kleur.ink}>{toon(n)}</text>
          ) : null}
        </g>
      ))}
      {bogen.map((g) => (
        <g key={`b${g.k}`}>
          <path d={g.pad} fill="none" stroke={v.k} strokeWidth="7" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lijn(f, g.t, g.t + 30, 0, 1)} />
          <text x={(g.ax + g.bx) / 2} y={g.top - 6} textAnchor="middle" fontFamily="Montserrat" fontWeight="800" fontSize="48" fill={v.k}
            opacity={inF(f, g.t + 24)}>{g.verschil >= 0 ? '+' : '−'}{toon(Math.abs(g.verschil))}</text>
        </g>
      ))}
      {(c.markeer || []).map((n, i) => {
        const t = stipT(n, i);
        const k = veer(f, t);
        return (
          <g key={`m${i}`} transform={`translate(${x(n)} ${y}) scale(${k})`}>
            <line x1={0} y1={-22} x2={0} y2={-4} stroke={v.banner} strokeWidth={6} strokeLinecap="round" />
            <circle cy={-38} r="16" fill={v.banner} stroke="#fff" strokeWidth="4" />
          </g>
        );
      })}
      <text x={b / 2} y={70} textAnchor="middle" fontFamily={font.kop.split(',')[0].replace(/"/g, '')} fontWeight="700" fontSize="30" fill={kleur.zacht}
        opacity={inF(f, 2)}>getallenlijn</text>
    </svg>
  );
};
