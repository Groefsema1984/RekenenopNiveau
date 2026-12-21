import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'staven'; tientallen: number; eenheden: number; getal?: boolean };

// Rekenblokjes (MAB): een staaf = tien blokjes = een tiental, een los blokje = een eenheid.
// De staven verschijnen één voor één, daarna de losse blokjes. getal = true toont het getal eronder (nooit in de quiz).
export const Staven: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const blok = Math.min(56, Math.floor((h * 0.62) / 10));
  const gat = blok * 0.7;
  const nT = c.tientallen, nE = c.eenheden;
  const breed = nT * (blok + gat) + (nE ? gat + Math.ceil(nE / 5) * (blok + 8) : 0);
  const x0 = (b - breed) / 2, yOnder = h / 2 + blok * 5 - (c.getal && !quiz ? 40 : 0);
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const tT = (i: number) => t(0.05 + 0.35 * (i / Math.max(1, nT)));
  const tE = (j: number) => t(0.45 + 0.2 * (j / Math.max(1, nE)));
  const vierkant = (x: number, y: number, k: string, op: number, dy: number, key: string) => (
    <rect key={key} x={x} y={y + dy} width={blok} height={blok} rx={6} fill={k} stroke="#fff" strokeWidth={3} opacity={op} />
  );
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: nT }, (_, i) => Array.from({ length: 10 }, (_, r) =>
          vierkant(x0 + i * (blok + gat), yOnder - (r + 1) * blok, v.k, inF(f, tT(i)), schuif(f, tT(i), 30), `t${i}-${r}`)))}
        {Array.from({ length: nE }, (_, j) =>
          vierkant(x0 + nT * (blok + gat) + gat + Math.floor(j / 5) * (blok + 8), yOnder - ((j % 5) + 1) * (blok + 8), kleur.ink, inF(f, tE(j)), schuif(f, tE(j), 30), `e${j}`))}
      </svg>
      {c.getal && !quiz && (
        <div style={{ position: 'absolute', left: 0, width: b, top: yOnder + 24, textAlign: 'center', fontFamily: font.kop, fontWeight: 900,
          fontSize: 96, color: v.k, opacity: inF(f, t(0.72)), transform: `translateY(${schuif(f, t(0.72), 20)}px)` }}>{nT * 10 + nE}</div>
      )}
    </div>
  );
};
