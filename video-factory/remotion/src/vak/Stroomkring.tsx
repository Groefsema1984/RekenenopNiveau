import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'stroomkring'; schakelaar: 'open' | 'dicht'; los?: boolean; labels?: boolean };

// Schema van een stroomkring: batterij (+ boven, − onder) links, lampje boven, schakelaar rechts, draden rond.
// Dicht en geen losse draad: het lampje brandt en stippen laten zien hoe de stroom van + via lampje en schakelaar naar − gaat.
// los: onderaan zit een draad los (gat in de kring).
export const Stroomkring: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const x0 = b * 0.24, x1 = b * 0.8, y0 = h * 0.22, y1 = h * 0.78;
  const rond = c.schakelaar === 'dicht' && !c.los && !quiz;
  const aan = rond ? inF(f, t(0.2)) : 0;
  const lx = (x0 + x1) / 2, sy = (y0 + y1) / 2;
  const draad = '#B5651D', dik = 10;
  const lbl = c.labels !== false;
  // pad van de stroom (rechthoek, met de klok mee vanaf + van de batterij): + boven links -> lampje -> schakelaar -> onder -> − 
  const omtrek = 2 * (x1 - x0) + 2 * (y1 - y0);
  const punt = (d: number) => {
    let p = ((d % omtrek) + omtrek) % omtrek;
    const W = x1 - x0, H = y1 - y0;
    if (p < W) return [x0 + p, y0]; p -= W;
    if (p < H) return [x1, y0 + p]; p -= H;
    if (p < W) return [x1 - p, y1]; p -= W;
    return [x0, y1 - p];
  };
  const tx = (x: number, y: number, txt: string, kl: string = kleur.ink, fs = 34, uitlijn: 'center' | 'left' | 'right' = 'center') => (
    <div style={{ position: 'absolute', left: uitlijn === 'left' ? x : uitlijn === 'right' ? x - 280 : x - 140, top: y, width: 280, textAlign: uitlijn, fontFamily: font.kop, fontWeight: 900, fontSize: fs, color: kl, opacity: inF(f, 8) }}>{txt}</div>
  );
  const gatX = lx + 40;
  const fs = Math.round(Math.min(34, b * 0.058));
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F1F4F8' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* draden */}
        <polyline points={`${x0},${sy - 70} ${x0},${y0} ${lx - 50},${y0}`} fill="none" stroke={draad} strokeWidth={dik} strokeLinecap="round" />
        <polyline points={`${lx + 50},${y0} ${x1},${y0} ${x1},${sy - 70}`} fill="none" stroke={draad} strokeWidth={dik} strokeLinecap="round" />
        <polyline points={`${x1},${sy + 40} ${x1},${y1} ${c.los ? gatX + 50 : lx},${y1}`} fill="none" stroke={draad} strokeWidth={dik} strokeLinecap="round" />
        <polyline points={`${c.los ? gatX - 30 : lx},${y1 + (c.los ? 26 : 0)} ${c.los ? gatX - 30 : lx},${y1} ${x0},${y1} ${x0},${sy + 70}`} fill="none" stroke={draad} strokeWidth={dik} strokeLinecap="round" />
        {c.los ? <polyline points={`${gatX - 30},${y1} ${gatX - 10},${y1 + 40}`} fill="none" stroke={draad} strokeWidth={dik} strokeLinecap="round" /> : null}
        {/* batterij */}
        <rect x={x0 - 45} y={sy - 70} width={90} height={140} rx={14} fill="#26324F" />
        <rect x={x0 - 45} y={sy - 70} width={90} height={50} rx={14} fill="#E0A21F" />
        <rect x={x0 - 18} y={sy - 86} width={36} height={18} rx={4} fill="#9AA1AE" />
        <text x={x0 - 62} y={sy - 30} textAnchor="end" fontFamily={font.kop} fontWeight={900} fontSize={54} fill={kleur.fout}>+</text>
        <text x={x0 - 62} y={sy + 66} textAnchor="end" fontFamily={font.kop} fontWeight={900} fontSize={54} fill="#2B6FB6">−</text>
        {/* lampje */}
        <circle cx={lx} cy={y0} r={90} fill={kleur.geel} opacity={0.35 * aan} />
        <circle cx={lx} cy={y0} r={50} fill={aan > 0.5 ? '#FFE680' : '#FFFFFF'} stroke="#26324F" strokeWidth={6} />
        {quiz
          ? <text x={lx} y={y0 + 18} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={50} fill="#26324F">?</text>
          : <path d={`M ${lx - 24} ${y0 + 8} q 12 -30 24 0 q 12 -30 24 0`} fill="none" stroke={aan > 0.5 ? kleur.oranje : '#9AA1AE'} strokeWidth={5} />}
        {/* schakelaar */}
        <circle cx={x1} cy={sy - 70} r={10} fill="#26324F" />
        <circle cx={x1} cy={sy + 40} r={10} fill="#26324F" />
        {c.schakelaar === 'dicht'
          ? <line x1={x1} y1={sy - 70} x2={x1} y2={sy + 40} stroke="#26324F" strokeWidth={12} strokeLinecap="round" />
          : <line x1={x1} y1={sy + 40} x2={x1 + 80} y2={sy - 50} stroke="#26324F" strokeWidth={12} strokeLinecap="round" />}
        {/* stroom */}
        {rond ? Array.from({ length: 14 }, (_, i) => {
          const [px, py] = punt(i * (omtrek / 14) + f * 6 + (x0 - x0));
          return <circle key={i} cx={px} cy={py} r={9} fill={kleur.geel} stroke="#fff" strokeWidth={2} opacity={aan} />;
        }) : null}
      </svg>
      {lbl ? (
        <>
          {tx(x0 + 16, sy + 84, 'batterij', kleur.ink, fs, 'left')}
          {tx(lx, y0 - 58 - fs * 1.3, 'lampje', kleur.ink, fs)}
          {tx(x1 - 26, sy - 150, 'schakelaar', kleur.ink, fs, 'right')}
          {tx(x1 - 26, sy - 150 + fs * 1.2, c.schakelaar === 'open' ? 'open' : 'dicht', c.schakelaar === 'open' ? kleur.fout : kleur.goed, fs, 'right')}
          {c.los ? tx(gatX, y1 + 48, 'draad los!', kleur.fout) : null}
        </>
      ) : null}
    </div>
  );
};
