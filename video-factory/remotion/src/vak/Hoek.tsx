import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'hoek'; soort: 'lijn' | 'recht'; bekend: number; toon?: boolean };

// Twee hoeken naast elkaar: samen een rechte lijn (180°) of een rechte hoek (90°). De bekende hoek staat erbij,
// de andere krijgt een vraagteken. toon: de uitkomst verschijnt (nooit in de quiz).
export const Hoek: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const tot = c.soort === 'lijn' ? 180 : 90;
  const rest = tot - c.bekend;
  const cx = c.soort === 'lijn' ? b / 2 : b * 0.3, cy = h * 0.72, R = Math.min(b * 0.38, h * 0.55);
  const pt = (gr: number, r: number) => [cx + r * Math.cos((gr * Math.PI) / 180), cy - r * Math.sin((gr * Math.PI) / 180)];
  const boog = (van: number, tot2: number, r: number) => {
    const [x1, y1] = pt(van, r), [x2, y2] = pt(tot2, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 0 ${x2} ${y2}`;
  };
  // bekende hoek rechts (vanaf 0°), onbekende hoek links ervan tot tot°
  const [sx, sy] = pt(c.bekend, R);
  const [ex, ey] = pt(tot, R);
  const lab = (gr: number, txt: string, kl: string, op: number, span: number) => {
    const [x, y] = pt(gr, span < 60 ? R * 0.74 : R * 0.42); // kleine hoek: label verder naar buiten, los van de benen
    return <text x={x} y={y + 16} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={Math.min(56, R * 0.2)} fill={kl} opacity={op}>{txt}</text>;
  };
  const uit = c.toon && !quiz ? inF(f, t(0.5)) : 0;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F3F5FA' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={boog(0, c.bekend, R * 0.3)} fill="none" stroke={kleur.oranje} strokeWidth={8} />
        <path d={boog(c.bekend, tot, R * 0.24)} fill="none" stroke={kleur.paars} strokeWidth={8} />
        {c.soort === 'recht' ? <rect x={cx} y={cy - R * 0.12} width={R * 0.12} height={R * 0.12} fill="none" stroke={kleur.zacht} strokeWidth={3} opacity={0.6} /> : null}
        <line x1={cx} y1={cy} x2={cx + R} y2={cy} stroke={kleur.navy} strokeWidth={7} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={kleur.navy} strokeWidth={7} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={sx} y2={sy} stroke={kleur.oranje} strokeWidth={7} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={8} fill={kleur.navy} />
        {lab(c.bekend / 2, `${c.bekend}°`, kleur.oranje, inF(f, 6), c.bekend)}
        {lab((c.bekend + tot) / 2, uit > 0.5 ? `${rest}°` : '?', kleur.paars, inF(f, 10), rest)}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: h * 0.8, textAlign: 'center', fontFamily: font.kop, fontWeight: 800,
        fontSize: Math.min(40, b * 0.06), color: kleur.ink, opacity: inF(f, t(0.2)) }}>
        {c.soort === 'lijn' ? 'samen 180°: een rechte lijn' : 'samen 90°: een rechte hoek'}
      </div>
    </div>
  );
};
