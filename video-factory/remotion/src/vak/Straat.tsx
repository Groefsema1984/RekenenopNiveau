import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, lijn } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'straat'; stap: 'plek' | 'stop' | 'kijk' | 'over'; zebrapad?: boolean; auto?: 'links' | 'rechts'; geparkeerd?: boolean };

// Bovenaanzicht van een straat om over te steken (groep 3). Het kind staat onderaan op de stoep en kijkt naar de overkant.
// plek: het kind loopt naar het zebrapad; stop: het kind stopt bij de stoeprand (rode streep licht op);
// kijk: ogen-pijlen links, rechts, links; over: het kind steekt recht over. auto: er rijdt een auto langs (van links = dichtbij).
export const Straat: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const k = Math.min(b, h) / 760;
  const wegY0 = h * 0.12, wegY1 = h * 0.64, mid = (wegY0 + wegY1) / 2;
  const zx = b * 0.5, zb = 200 * k;
  const kx = c.stap === 'plek' ? lijn(f, t(0.15), t(0.7), b * 0.18, zx) : zx;
  const ky = c.stap === 'over' && !quiz ? lijn(f, t(0.35), t(0.9), wegY1 + 46 * k, wegY0 - 46 * k) : wegY1 + 46 * k;
  // auto: van links rijdt op de rijbaan dichtbij (onder), van rechts op de rijbaan ver weg (boven)
  // keuring 28-12: in een quiz reed de auto weg terwijl het antwoord zei "de weg is nog niet vrij"; nu komt hij aanrijden en blijft hij in beeld
  const autoX = quiz
    ? (c.auto === 'links' ? lijn(f, 0, Math.max(60, A + s.spreekStart), b * 0.04, b * 0.26) : lijn(f, 0, Math.max(60, A + s.spreekStart), b * 0.96, b * 0.74))
    : c.auto === 'links' ? lijn(f, 0, Math.max(60, A + s.spreekStart), b * 0.06, b + 150 * k) : lijn(f, 0, Math.max(60, A + s.spreekStart), b * 0.94, -150 * k);
  const autoY = c.auto === 'links' ? mid + (wegY1 - mid) / 2 : wegY0 + (mid - wegY0) / 2;
  const kijk = c.stap === 'kijk' ? [t(0.1), t(0.38), t(0.66)] : [];
  const kijkNu = kijk.filter((k) => f >= k).length;           // 1 = links, 2 = rechts, 3 = links
  const richting = kijkNu === 2 ? 1 : kijkNu ? -1 : 0;
  const tx = (x: number, y: number, txt: string, kl: string = kleur.ink, fs = 36) => (
    <div style={{ position: 'absolute', left: x - 150, top: y, width: 300, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: fs, color: kl, opacity: inF(f, 6) }}>{txt}</div>
  );
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#D9DCE3' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={0} y={wegY0} width={b} height={wegY1 - wegY0} fill="#4A5568" />
        <line x1={0} y1={mid} x2={b} y2={mid} stroke="#fff" strokeWidth={6} strokeDasharray="40 30" opacity={0.8} />
        {c.zebrapad ? Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={zx - zb / 2} y={wegY0 + 14 + i * ((wegY1 - wegY0 - 28) / 7)} width={zb} height={(wegY1 - wegY0 - 28) / 7 * 0.55} fill="#fff" />
        )) : null}
        {/* stoeprand: licht rood op bij 'stop' */}
        <rect x={0} y={wegY1} width={b} height={12} fill={c.stap === 'stop' ? kleur.fout : '#9AA1AE'} opacity={c.stap === 'stop' ? 0.5 + 0.5 * Math.abs(Math.sin(f / 8)) : 1} />
        <rect x={0} y={wegY0 - 12} width={b} height={12} fill="#9AA1AE" />
        {c.geparkeerd ? [b * 0.3, b * 0.62].map((x, i) => (
          <g key={i} transform={`translate(${x} ${wegY1 - 50 * k}) rotate(90) scale(${k})`}>
            <rect x={-30} y={-60} width={60} height={120} rx={16} fill="#8A93A6" stroke="#fff" strokeWidth={4} />
          </g>
        )) : null}
        {c.auto ? (
          <g transform={`translate(${autoX} ${autoY}) rotate(${c.auto === 'links' ? 90 : -90}) scale(${k})`}>
            <rect x={-32} y={-58} width={64} height={116} rx={16} fill={kleur.paars} stroke="#fff" strokeWidth={5} />
            <rect x={-22} y={-40} width={44} height={26} rx={6} fill="#26324F" opacity={0.75} />
          </g>
        ) : null}
        {/* kind (bovenaanzicht) met kijkrichting */}
        <g transform={`translate(${kx} ${ky}) scale(${k})`}>
          <circle r={34} fill={kleur.oranje} stroke="#fff" strokeWidth={6} />
          <circle cx={0} cy={-14} r={14} fill="#6B3F1D" />
          {richting !== 0 ? (
            <g>
              <line x1={richting * 44} y1={0} x2={richting * 150} y2={0} stroke={kleur.geel} strokeWidth={12} strokeLinecap="round" />
              <polygon points={`${richting * 175},0 ${richting * 140},-22 ${richting * 140},22`} fill={kleur.geel} />
            </g>
          ) : null}
        </g>
      </svg>
      {tx(b * 0.16, wegY1 + 90 * k, 'stoep', kleur.zacht, Math.round(30 * k))}
      {!quiz && c.stap === 'kijk' && kijkNu ? tx(kx, wegY1 + 110 * k, ['1. links', '2. rechts', '3. nog eens links'][kijkNu - 1], kleur.ink, Math.round(46 * k)) : null}
      {!quiz && c.stap === 'stop' ? tx(kx, wegY1 + 110 * k, 'stop!', kleur.fout, Math.round(50 * k)) : null}
    </div>
  );
};
