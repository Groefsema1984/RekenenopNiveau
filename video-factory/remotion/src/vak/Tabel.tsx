import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'tabel'; kop: string[]; kolommen: string[][]; pijlen?: string[] };

// Verhoudingstabel: twee rijen (bijv. pakken / euro), kolommen verschijnen één voor één.
// pijlen[i] staat boven én onder tussen kolom i en i+1: wat je boven doet, doe je ook onder. "?" = nog onbekend (knippert).
export const Tabel: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const n = c.kolommen.length;
  const kopB = 200, cel = Math.min(180, Math.floor((b * 0.78 - kopB) / n)), rij = 110;
  const x0 = (b - kopB - n * cel) / 2, y0 = h / 2 - rij;
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const kT = (i: number) => t(0.05 + 0.75 * (i / Math.max(1, n)));
  const pT = (i: number) => kT(i + 1) - 12;
  const waarde = (txt: string, op: number) => txt.trim() === '?'
    ? <span style={{ color: v.k, opacity: op * (0.35 + 0.65 * Math.abs(Math.sin(f / 10))) }}>?</span>
    : <span style={{ opacity: op }}>{txt}</span>;
  const vak = (x: number, y: number, w: number, inhoud: React.ReactNode, kop: boolean, key: string, op = 1) => (
    <div key={key} style={{ position: 'absolute', left: x, top: y, width: w, height: rij, boxSizing: 'border-box', border: `4px solid ${v.k}`,
      background: kop ? v.k : '#fff', color: kop ? '#fff' : kleur.ink, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: font.kop, fontWeight: 900, fontSize: kop ? 40 : 64, opacity: op }}>{inhoud}</div>
  );
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      {c.kop.map((k, r) => vak(x0, y0 + r * rij, kopB, k, true, 'k' + r, inF(f, 2)))}
      {c.kolommen.map((kol, i) => kol.map((w, r) => vak(x0 + kopB + i * cel, y0 + r * rij, cel, waarde(w, 1), false, `c${i}-${r}`, inF(f, kT(i)))))}
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {(c.pijlen ?? []).map((p, i) => {
          if (!p || i >= n - 1) return null;
          const xa = x0 + kopB + i * cel + cel * 0.62, xb = xa + cel * 0.76, op = inF(f, pT(i));  // bogen raken elkaar niet
          const boog = (y: number, op1: number, d: number) => (
            <path d={`M${xa} ${y} Q${(xa + xb) / 2} ${y + d} ${xb - 8} ${y}`} fill="none" stroke={v.k} strokeWidth={6} opacity={op1} markerEnd="url(#pijlkop)" />
          );
          return (
            <g key={'p' + i}>
              {boog(y0 - 6, op, -50)}
              {boog(y0 + 2 * rij + 6, op, 50)}
              <text x={(xa + xb) / 2} y={y0 - 44} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={44} fill={v.k} opacity={op}>{p}</text>
              <text x={(xa + xb) / 2} y={y0 + 2 * rij + 78} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={44} fill={v.k} opacity={op}>{p}</text>
            </g>
          );
        })}
        <defs>
          <marker id="pijlkop" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill={v.k} />
          </marker>
        </defs>
      </svg>
    </div>
  );
};
