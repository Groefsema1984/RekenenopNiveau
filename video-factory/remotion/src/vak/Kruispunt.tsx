import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, lijn } from '../anim';
import type { VakProps } from './VakComponent';

type Weg = { van: 'links' | 'rechts' | 'boven'; soort: 'auto' | 'fiets' | 'tram' };
type C = { type: 'kruispunt'; jij: 'fiets' | 'auto' | 'lopen'; anderen: Weg[]; voor?: 'jij' | 'links' | 'rechts' | 'boven'; haaientanden?: boolean };

// Bovenaanzicht van een kruispunt. "Jij" komt van onderen en rijdt omhoog; de anderen komen van links, rechts of boven.
// voor: wie er eerst mag. Die krijgt een groene pijl en rijdt als eerste over het kruispunt; de rest wacht (rode stip).
// In de quiz rijdt niemand en is er geen groene pijl, zodat het antwoord niet in beeld staat.
const Voertuig: React.FC<{ soort: string; jij?: boolean }> = ({ soort, jij }) => {
  const kl = jij ? kleur.oranje : soort === 'tram' ? '#E2B33C' : soort === 'fiets' ? kleur.turkoois : kleur.paars;
  if (soort === 'fiets' || soort === 'lopen') return (
    <g>
      <rect x={-9} y={-34} width={18} height={68} rx={9} fill="#26324F" />
      <circle cx={0} cy={0} r={17} fill={kl} stroke="#fff" strokeWidth={4} />
    </g>
  );
  if (soort === 'tram') return (
    <g>
      <rect x={-34} y={-130} width={68} height={260} rx={22} fill={kl} stroke="#fff" strokeWidth={5} />
      <rect x={-24} y={-118} width={48} height={30} rx={8} fill="#26324F" opacity={0.7} />
      {[-60, -10, 40, 90].map((y) => <rect key={y} x={-26} y={y} width={52} height={6} rx={3} fill="#fff" opacity={0.5} />)}
    </g>
  );
  return (
    <g>
      <rect x={-30} y={-52} width={60} height={104} rx={16} fill={kl} stroke="#fff" strokeWidth={5} />
      <rect x={-21} y={-36} width={42} height={24} rx={6} fill="#26324F" opacity={0.75} />
      <rect x={-21} y={18} width={42} height={18} rx={6} fill="#26324F" opacity={0.5} />
    </g>
  );
};

export const Kruispunt: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const k = Math.min(b, h) / 760;                                  // schaal van de voertuigen
  const cx = b / 2, cy = h / 2, w = Math.min(b, h) * 0.2;       // halve breedte van de weg
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const rijT0 = t(0.45), rijT1 = t(0.8);
  const rijdt = (wie: string) => !quiz && c.voor === wie;
  // posities: wachten net voor het kruispunt, rijden er overheen (rechts houden: jij rijdt op de rechterhelft omhoog)
  const pos = (wie: string, soort: string) => {
    const lane = w * 0.5, wacht = w + (soort === 'tram' ? 140 : 70) * k;
    const d = rijdt(wie) ? lijn(f, rijT0, rijT1, 0, w * 2 + 150 * k) : 0;
    if (wie === 'jij') return { x: cx + lane, y: cy + wacht - d, r: 0 };
    if (wie === 'links') return { x: cx - wacht + d, y: cy + lane, r: 90 };
    if (wie === 'rechts') return { x: cx + wacht - d, y: cy - lane, r: -90 };
    return { x: cx - lane, y: cy - wacht + d, r: 180 };
  };
  const pijl = (wie: string) => {
    const p = pos(wie, 'auto'); const r = (p.r * Math.PI) / 180;
    const dx = Math.sin(r), dy = -Math.cos(r);
    return <line x1={p.x + dx * 75 * k} y1={p.y + dy * 75 * k} x2={p.x + dx * 165 * k} y2={p.y + dy * 165 * k} stroke={kleur.goed} strokeWidth={14} strokeLinecap="round" markerEnd="url(#kpijl)" />;
  };
  const tekst = (x: number, y: number, txt: string, kl = '#fff') => (
    <div style={{ position: 'absolute', left: x - 120, top: y, width: 240, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: Math.round(32 * k), color: kl,
      textShadow: '0 2px 6px rgba(0,0,0,.45)', opacity: inF(f, t(0.1)) }}>{txt}</div>
  );
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#7FBF6A' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs><marker id="kpijl" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z" fill={kleur.goed} /></marker></defs>
        <rect x={cx - w} y={0} width={w * 2} height={h} fill="#4A5568" />
        <rect x={0} y={cy - w} width={b} height={w * 2} fill="#4A5568" />
        {/* middenstrepen, niet op het kruispunt zelf */}
        {[[cx, 0, cx, cy - w], [cx, cy + w, cx, h], [0, cy, cx - w, cy], [cx + w, cy, b, cy]].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={6} strokeDasharray="30 26" opacity={0.8} />
        ))}
        {c.haaientanden ? Array.from({ length: 6 }, (_, i) => (
          <polygon key={i} points={`${cx + (i / 6) * w},${cy + w + 8} ${cx + ((i + 1) / 6) * w},${cy + w + 8} ${cx + ((i + 0.5) / 6) * w},${cy + w + 40}`} fill="#fff" />
        )) : null}
        {c.anderen.map((a, i) => { const p = pos(a.van, a.soort); return (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${k})`} opacity={inF(f, 4 + i * 4)}><Voertuig soort={a.soort} /></g>
        ); })}
        {(() => { const p = pos('jij', c.jij); return <g transform={`translate(${p.x} ${p.y}) scale(${k})`} opacity={inF(f, 2)}><Voertuig soort={c.jij} jij /></g>; })()}
        {!quiz && c.voor ? <g opacity={inF(f, t(0.3))}>{pijl(c.voor)}</g> : null}
      </svg>
      {(() => { const p = pos('jij', c.jij); return tekst(p.x + 90 * k, p.y - 20 * k, 'jij'); })()}
      {c.anderen.map((a, i) => { const p = pos(a.van, a.soort); const lbl = a.soort === 'auto' ? 'auto' : a.soort === 'tram' ? 'tram' : 'fietser';
        return <React.Fragment key={i}>{a.van === 'boven' ? tekst(p.x - 90 * k, p.y - 20 * k, lbl) : tekst(p.x, p.y + (a.van === 'links' ? 45 : -85) * k, lbl)}</React.Fragment>; })}
    </div>
  );
};
