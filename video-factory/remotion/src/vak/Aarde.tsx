import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, lijn } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'aarde'; stand: 'dag' | 'nacht' | 'draai'; label?: boolean };

// Schema dag en nacht: de zon links, de aarde met een lichte kant (naar de zon) en een donkere kant,
// een pijl die laat zien hoe de aarde draait (van west naar oost) en een stip voor Nederland.
// stand 'draai': de stip schuift tijdens de stem van de lichte naar de donkere kant (dag wordt nacht).
export const Aarde: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const zx = b * 0.14, cy = h * 0.5, zr = Math.min(h * 0.17, 150);
  const ax = b * 0.62, r = Math.min(h * 0.33, b * 0.25);
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  // hoek van de stip: -70 graden = op de lichte kant, +70 = op de donkere kant (0 = midden voor)
  const hoek = c.stand === 'dag' ? -45 : c.stand === 'nacht' ? 50 : lijn(f, t(0.25), t(0.85), -60, 60);
  const px = ax + r * 0.92 * Math.sin((hoek * Math.PI) / 180), py = cy - r * 0.18;
  const straal = Array.from({ length: 6 }, (_, i) => cy - zr * 1.1 + (i * zr * 2.2) / 5);
  const ij = (n: number) => inF(f, n);
  const lbl = c.label !== false && !quiz;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#0E1A3A' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <radialGradient id="zon"><stop offset="0%" stopColor="#FFF4C2" /><stop offset="70%" stopColor={kleur.geel} /><stop offset="100%" stopColor={kleur.oranje} /></radialGradient>
          <clipPath id="bol"><circle cx={ax} cy={cy} r={r} /></clipPath>
          <marker id="pijlpunt" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={kleur.geel} /></marker>
        </defs>
        {/* zonnestralen naar de aarde */}
        {straal.map((y, i) => (
          <line key={i} x1={zx + zr + 20} y1={y} x2={ax - r - 30} y2={cy - r * 0.9 + (i * r * 1.8) / 5} stroke={kleur.geel} strokeWidth={4} strokeDasharray="14 14"
            strokeDashoffset={-f * 2} opacity={0.5 * ij(10 + i * 2)} />
        ))}
        <circle cx={zx} cy={cy} r={zr} fill="url(#zon)" opacity={ij(2)} />
        {/* aarde: oceaan + groene vlekken, rechterhelft donker */}
        <g opacity={ij(6)}>
          <circle cx={ax} cy={cy} r={r} fill="#3A8FD6" />
          <g clipPath="url(#bol)" fill="#4CAF6A">
            <ellipse cx={ax - r * 0.35} cy={cy - r * 0.35} rx={r * 0.32} ry={r * 0.22} />
            <ellipse cx={ax + r * 0.25} cy={cy - r * 0.2} rx={r * 0.38} ry={r * 0.18} />
            <ellipse cx={ax - r * 0.1} cy={cy + r * 0.4} rx={r * 0.25} ry={r * 0.3} />
            <rect x={ax} y={cy - r} width={r} height={2 * r} fill="#061029" opacity={0.72} />
          </g>
          <circle cx={ax} cy={cy} r={r} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={4} />
        </g>
        {/* draaipijl: over de voorkant van links (licht) naar rechts (donker) */}
        <path d={`M ${ax - r * 0.75} ${cy - r * 1.16} Q ${ax} ${cy - r * 1.42} ${ax + r * 0.75} ${cy - r * 1.16}`} fill="none" stroke={kleur.geel} strokeWidth={8}
          strokeLinecap="round" markerEnd="url(#pijlpunt)" opacity={ij(t(0.12))} />
        {/* Nederland */}
        <circle cx={px} cy={py} r={20} fill={kleur.oranje} stroke="#fff" strokeWidth={6} opacity={ij(t(0.18))} />
      </svg>
      {lbl ? (
        <>
          <div style={{ position: 'absolute', left: zx - 120, width: 240, top: cy + zr + 24, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 40, color: kleur.geel, opacity: ij(4) }}>zon</div>
          <div style={{ position: 'absolute', left: ax - r, width: r * 0.95, top: cy + r + 22, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 38, color: '#fff', opacity: ij(14) }}>dag</div>
          <div style={{ position: 'absolute', left: ax + r * 0.05, width: r * 0.95, top: cy + r + 22, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 38, color: '#9AA6C4', opacity: ij(14) }}>nacht</div>
          <div style={{ position: 'absolute', left: px - 140, width: 280, top: py + 30, textAlign: 'center', fontFamily: font.tekst, fontWeight: 800, fontSize: 30,
            color: '#fff', textShadow: '0 2px 6px #061029, 0 0 3px #061029', opacity: ij(t(0.2)) }}>Nederland</div>
        </>
      ) : null}
    </div>
  );
};
