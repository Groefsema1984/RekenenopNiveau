import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'klok'; uur: number; minuut: number; van_uur?: number | null; van_minuut?: number | null; digitaal?: boolean | null };

// Wijzerklok: korte wijzer (uren) en lange wijzer (minuten). Met van_uur/van_minuut draaien de wijzers naar de eindtijd.
// In de quiz (quiz = true) staat er geen digitale tijd bij, anders verklapt de klok het antwoord.
export const Klok: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const r = Math.min(b, h) * 0.46;
  const cx = b / 2, cy = h / 2 - (c.digitaal && !quiz ? 30 : 0);
  const eind = (c.uur % 12) * 60 + c.minuut;
  const start = c.van_uur != null ? (c.van_uur % 12) * 60 + (c.van_minuut ?? 0) : eind;
  const t0 = s.spreekStart + Math.round(s.audioFrames * 0.45), t1 = t0 + 75;
  const tot = interpolate(f, [t0, t1], [start, eind < start ? eind + 720 : eind], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const hoekMin = (tot % 60) * 6, hoekUur = (tot / 60) * 30;
  const wijzer = (hoek: number, lengte: number, dik: number, k: string) => {
    const rad = (hoek - 90) * Math.PI / 180;
    return <line x1={cx} y1={cy} x2={cx + Math.cos(rad) * lengte} y2={cy + Math.sin(rad) * lengte} stroke={k} strokeWidth={dik} strokeLinecap="round" />;
  };
  const twee = (n: number) => String(n).padStart(2, '0');
  return (
    <div style={{ width: b, height: h, position: 'relative', background: v.bg }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0, opacity: inF(f, 2) }}>
        <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={v.k} strokeWidth={14} />
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i * 6 - 90) * Math.PI / 180, groot = i % 5 === 0;
          return <line key={i} x1={cx + Math.cos(a) * (r * (groot ? 0.86 : 0.92))} y1={cy + Math.sin(a) * (r * (groot ? 0.86 : 0.92))}
            x2={cx + Math.cos(a) * (r * 0.97)} y2={cy + Math.sin(a) * (r * 0.97)} stroke={kleur.ink} strokeWidth={groot ? 6 : 2} />;
        })}
        {wijzer(hoekUur, r * 0.36, 18, kleur.ink)}
        {wijzer(hoekMin, r * 0.54, 10, v.k)}  {/* korter dan de cijferring (0,7 r): wijzer loopt nooit door een cijfer */}
        <circle cx={cx} cy={cy} r={14} fill={kleur.ink} />
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1, a = (n * 30 - 90) * Math.PI / 180;
          return <text key={n} x={cx + Math.cos(a) * (r * 0.7)} y={cy + Math.sin(a) * (r * 0.7) + r * 0.07} textAnchor="middle"
            fontFamily={font.kop} fontWeight={800} fontSize={r * 0.2} fill={kleur.ink} stroke="#fff" strokeWidth={r * 0.03} paintOrder="stroke">{n}</text>;
        })}
      </svg>
      {c.digitaal && !quiz && (
        <div style={{ position: 'absolute', left: 0, width: b, top: cy + r + 18, textAlign: 'center', fontFamily: font.kop, fontWeight: 900,
          fontSize: 56, color: kleur.ink, opacity: inF(f, t1) }}>{c.uur}:{twee(c.minuut)}</div>
      )}
    </div>
  );
};
