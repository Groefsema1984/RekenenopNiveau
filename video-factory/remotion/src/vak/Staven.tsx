import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'staven'; honderdtallen?: number; tientallen: number; eenheden: number; getal?: boolean };

// Rekenblokjes (MAB): een staaf = tien blokjes = een tiental, een los blokje = een eenheid.
// De staven verschijnen één voor één, daarna de losse blokjes. getal = true toont het getal eronder (nooit in de quiz).
export const Staven: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const nH = c.honderdtallen || 0, nT = c.tientallen, nE = c.eenheden;
  // alles op schaal: een staaf is 1 x 10 blokjes, een plak 10 x 10
  const eenhedenB = (u: number) => (nE ? u * 0.7 + Math.ceil(nE / 5) * (u + 8) : 0);
  let blok = Math.min(56, Math.floor((h * 0.62) / 10));
  while (blok > 6 && nH * (blok * 10 + blok * 0.7) + nT * (blok * 1.7) + eenhedenB(blok) > b * 0.92) blok -= 1;
  const gat = blok * 0.7;
  const plakB = nH * (blok * 10 + gat);
  const breed = plakB + nT * (blok + gat) + eenhedenB(blok);
  const x0 = (b - breed) / 2 + plakB, yOnder = h / 2 + blok * 5 - (c.getal && !quiz ? 40 : 0);
  const tH = (i: number) => t(0.02 + 0.2 * (i / Math.max(1, nH)));
  const tT = (i: number) => t((nH ? 0.25 : 0.05) + (nH ? 0.2 : 0.35) * (i / Math.max(1, nT)));
  const tE = (j: number) => t(0.45 + 0.2 * (j / Math.max(1, nE)));
  const vierkant = (x: number, y: number, k: string, op: number, dy: number, key: string) => (
    <rect key={key} x={x} y={y + dy} width={blok} height={blok} rx={6} fill={k} stroke="#fff" strokeWidth={3} opacity={op} />
  );
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: nH }, (_, i) => {
          const x = x0 - plakB + i * (blok * 10 + gat), y = yOnder - blok * 10;
          return (
            <g key={`h${i}`} opacity={inF(f, tH(i))} transform={`translate(0 ${schuif(f, tH(i), 30)})`}>
              <rect x={x} y={y} width={blok * 10} height={blok * 10} rx={6} fill={kleur.paars} />
              {Array.from({ length: 9 }, (_, r) => <line key={`a${r}`} x1={x + (r + 1) * blok} y1={y} x2={x + (r + 1) * blok} y2={y + blok * 10} stroke="#fff" strokeWidth={Math.max(1, blok * 0.08)} opacity={0.7} />)}
              {Array.from({ length: 9 }, (_, r) => <line key={`b${r}`} x1={x} y1={y + (r + 1) * blok} x2={x + blok * 10} y2={y + (r + 1) * blok} stroke="#fff" strokeWidth={Math.max(1, blok * 0.08)} opacity={0.7} />)}
            </g>
          );
        })}
        {Array.from({ length: nT }, (_, i) => Array.from({ length: 10 }, (_, r) =>
          vierkant(x0 + i * (blok + gat), yOnder - (r + 1) * blok, v.k, inF(f, tT(i)), schuif(f, tT(i), 30), `t${i}-${r}`)))}
        {Array.from({ length: nE }, (_, j) =>
          vierkant(x0 + nT * (blok + gat) + gat + Math.floor(j / 5) * (blok + 8), yOnder - ((j % 5) + 1) * (blok + 8), kleur.ink, inF(f, tE(j)), schuif(f, tE(j), 30), `e${j}`))}
      </svg>
      {c.getal && !quiz && (
        <div style={{ position: 'absolute', left: 0, width: b, top: yOnder + 24, textAlign: 'center', fontFamily: font.kop, fontWeight: 900,
          fontSize: 96, color: v.k, opacity: inF(f, t(0.72)), transform: `translateY(${schuif(f, t(0.72), 20)}px)` }}>{nH * 100 + nT * 10 + nE}</div>
      )}
    </div>
  );
};
