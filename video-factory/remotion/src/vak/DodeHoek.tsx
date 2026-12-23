import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'dodehoek'; voertuig?: 'vrachtwagen' | 'bus'; zones?: ('rechts' | 'rechtsvoor' | 'voor' | 'achter' | 'links')[]; fiets?: 'rechts' | 'achter-dicht' | 'veilig'; afstand?: boolean };

// Bovenaanzicht van een vrachtwagen (of bus) die naar boven rijdt. De gekozen dode hoeken worden rood gekleurd.
// fiets: rechts = fietser rechts naast de cabine (gevaar), achter-dicht = vlak achter, veilig = 3 meter achter en schuin links, met maatlijn bij afstand.
export const DodeHoek: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const k = Math.min(b / 520, h / 900);
  const L = 430 * k, W = 120 * k;              // lengte en breedte voertuig
  const cx = b * 0.42, top = h * 0.5 - 330 * k; // voorkant boven; onder de wagen is ruimte voor 3 meter
  const bus = c.voertuig === 'bus';
  const zones = c.zones ?? ['rechts', 'rechtsvoor', 'voor', 'achter'];
  const z = (n: string) => zones.includes(n as never);
  const rood = 'rgba(214,52,40,0.45)';
  const zoneT = (i: number) => t(0.05 + i * 0.12);
  const lbl = (x: number, y: number, txt: string, kl: string = kleur.fout, op = 1) => (
    <div style={{ position: 'absolute', left: x - 150, top: y - 22, width: 300, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 30 * Math.max(0.9, k), color: kl, opacity: op,
      textShadow: '0 0 6px #fff, 0 0 6px #fff' }}>{txt}</div>
  );
  const fietsPos: Record<string, [number, number]> = {
    rechts: [cx + W / 2 + 55 * k, top + 70 * k],
    'achter-dicht': [cx, top + L + 45 * k],
    veilig: [cx, top + L + 190 * k],
  };
  const fp = c.fiets ? fietsPos[c.fiets] : null;
  let i = 0;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#E9ECEF' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* weg */}
        <rect x={cx - W / 2 - 110 * k} y={0} width={W + 300 * k} height={h} fill="#5E6672" />
        {/* zones */}
        {z('rechts') ? <rect x={cx + W / 2} y={top + 10 * k} width={180 * k} height={L * 0.75} fill={rood} opacity={inF(f, zoneT(i++))} /> : null}
        {z('rechtsvoor') ? <polygon points={`${cx + W / 2},${top} ${cx + W / 2 + 180 * k},${top - 40 * k} ${cx + W / 2 + 180 * k},${top + 10 * k} ${cx + W / 2},${top + 10 * k}`} fill={rood} opacity={inF(f, zoneT(i++))} /> : null}
        {z('voor') ? <rect x={cx - W / 2} y={top - 95 * k} width={W} height={95 * k} fill={rood} opacity={inF(f, zoneT(i++))} /> : null}
        {z('achter') ? <rect x={cx - W / 2} y={top + L} width={W} height={110 * k} fill={rood} opacity={inF(f, zoneT(i++))} /> : null}
        {z('links') ? <rect x={cx - W / 2 - 60 * k} y={top + 20 * k} width={60 * k} height={L * 0.3} fill={rood} opacity={inF(f, zoneT(i++))} /> : null}
        {/* voertuig */}
        {bus ? (
          <rect x={cx - W / 2} y={top} width={W} height={L} rx={22 * k} fill="#F2B233" stroke="#26324F" strokeWidth={4} />
        ) : (
          <>
            <rect x={cx - W / 2} y={top + 95 * k} width={W} height={L - 95 * k} rx={8 * k} fill="#D8DDE5" stroke="#26324F" strokeWidth={4} />
            <rect x={cx - W / 2} y={top} width={W} height={88 * k} rx={18 * k} fill={kleur.oranje} stroke="#26324F" strokeWidth={4} />
          </>
        )}
        <rect x={cx - W / 2 + 12 * k} y={top + 10 * k} width={W - 24 * k} height={22 * k} rx={6 * k} fill="#9CC9E8" />
        {/* spiegels */}
        <rect x={cx - W / 2 - 22 * k} y={top + 24 * k} width={18 * k} height={30 * k} rx={4} fill="#26324F" />
        <rect x={cx + W / 2 + 4 * k} y={top + 24 * k} width={18 * k} height={30 * k} rx={4} fill="#26324F" />
        {/* rijrichting */}
        <path d={`M ${cx - W / 2 - 70 * k} ${top + L * 0.55} v ${-90 * k} l -14 18 m 14 -18 l 14 18`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.8} />
        {/* fietser */}
        {fp ? (
          <g transform={`translate(${fp[0]} ${fp[1]})`} opacity={inF(f, t(0.15))}>
            <rect x={-9 * k} y={-38 * k} width={18 * k} height={76 * k} rx={9 * k} fill="#26324F" />
            <circle cx={0} cy={0} r={17 * k} fill={c.fiets === 'veilig' ? kleur.goed : kleur.paars} stroke="#fff" strokeWidth={3} />
          </g>
        ) : null}
        {/* maatlijn 3 meter */}
        {c.afstand && !quiz ? (
          <g opacity={inF(f, t(0.45))}>
            <line x1={cx - W / 2 - 40 * k} y1={top + L} x2={cx - W / 2 - 40 * k} y2={top + L + 150 * k} stroke={kleur.goed} strokeWidth={5} />
            <line x1={cx - W / 2 - 55 * k} y1={top + L} x2={cx - W / 2 - 25 * k} y2={top + L} stroke={kleur.goed} strokeWidth={5} />
            <line x1={cx - W / 2 - 55 * k} y1={top + L + 150 * k} x2={cx - W / 2 - 25 * k} y2={top + L + 150 * k} stroke={kleur.goed} strokeWidth={5} />
          </g>
        ) : null}
      </svg>
      {!quiz && z('rechts') ? lbl(cx + W / 2 + 90 * k, top + L * 0.42, 'dode hoek', '#8E1F17', inF(f, zoneT(0))) : null}
      {c.afstand && !quiz ? lbl(cx - W / 2 - 150 * k, top + L + 75 * k, '3 meter', kleur.goed, inF(f, t(0.45))) : null}
    </div>
  );
};
