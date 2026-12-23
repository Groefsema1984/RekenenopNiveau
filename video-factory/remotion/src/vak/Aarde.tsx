import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, lijn } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'aarde'; stand: 'dag' | 'nacht' | 'draai' | 'ochtend'; label?: boolean };

// Schema dag en nacht: de zon links, de aarde met een lichte kant (naar de zon) en een donkere kant,
// een pijl die laat zien hoe de aarde draait (van west naar oost) en een stip voor Nederland.
// stand 'draai': de stip schuift tijdens de stem van de lichte naar de donkere kant (dag wordt nacht).
export const Aarde: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const zx = b * 0.14, cy = h * 0.5, zr = Math.min(h * 0.17, 150);
  const ax = b * 0.62, r = Math.min(h * 0.33, b * 0.25);
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  // De aarde draait echt: land en stip draaien mee (van west naar oost: over de voorkant van links naar rechts).
  // hoek = lengte van Nederland t.o.v. het midden van de voorkant; -90 = rand aan de zonkant, +90 = rand aan de nachtkant.
  // draai: van dag naar nacht; ochtend: van nacht, achterlangs, terug naar de lichte kant.
  const hoek = c.stand === 'dag' ? -45 : c.stand === 'nacht' ? 50
    : c.stand === 'ochtend' ? lijn(f, t(0.15), t(0.9), 50, 315) : lijn(f, t(0.25), t(0.85), -60, 60);
  const rot = hoek + 45;                                     // hoe ver de aarde gedraaid is (land draait mee)
  const rad = (g: number) => (g * Math.PI) / 180;
  const breed = Math.cos(rad(52));                           // Nederland ligt op 52 graden noorderbreedte
  const px = ax + r * breed * Math.sin(rad(hoek)), py = cy - r * Math.sin(rad(52));
  const voor = Math.cos(rad(hoek));                          // > 0: stip aan de voorkant
  const land = [[-80, 0.35, 0.32, 0.22], [-20, -0.25, 0.3, 0.18], [40, 0.1, 0.28, 0.26], [110, -0.3, 0.3, 0.2], [190, 0.3, 0.34, 0.24], [260, -0.05, 0.26, 0.3]];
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
            {land.map(([lon, lat, rx, ry], i) => {
              const g = rad(lon + rot), c2 = Math.cos(g);
              return c2 <= 0 ? null : <ellipse key={i} cx={ax + r * Math.sin(g) * Math.sqrt(1 - lat * lat)} cy={cy - r * lat} rx={r * rx * c2} ry={r * ry} />;
            })}
            <rect x={ax} y={cy - r} width={r} height={2 * r} fill="#061029" opacity={0.72} />
          </g>
          <circle cx={ax} cy={cy} r={r} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={4} />
        </g>
        {/* draaipijl: over de voorkant van links (licht) naar rechts (donker) */}
        <path d={`M ${ax - r * 0.75} ${cy - r * 1.16} Q ${ax} ${cy - r * 1.42} ${ax + r * 0.75} ${cy - r * 1.16}`} fill="none" stroke={kleur.geel} strokeWidth={8}
          strokeLinecap="round" markerEnd="url(#pijlpunt)" opacity={ij(t(0.12))} />
        {/* Nederland */}
        <circle cx={px} cy={py} r={20} fill={kleur.oranje} stroke="#fff" strokeWidth={6} opacity={ij(t(0.18)) * Math.max(0, Math.min(1, voor * 4))} />
      </svg>
      {lbl ? (
        <>
          <div style={{ position: 'absolute', left: zx - 120, width: 240, top: cy + zr + 24, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 40, color: kleur.geel, opacity: ij(4) }}>zon</div>
          <div style={{ position: 'absolute', left: ax - r, width: r * 0.95, top: cy + r + 22, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 38, color: '#fff', opacity: ij(14) }}>dag</div>
          <div style={{ position: 'absolute', left: ax + r * 0.05, width: r * 0.95, top: cy + r + 22, textAlign: 'center', fontFamily: font.kop, fontWeight: 900, fontSize: 38, color: '#9AA6C4', opacity: ij(14) }}>nacht</div>
          <div style={{ position: 'absolute', left: px - 140, width: 280, top: py + 30, textAlign: 'center', fontFamily: font.tekst, fontWeight: 800, fontSize: 30,
            color: '#fff', textShadow: '0 2px 6px #061029, 0 0 3px #061029', opacity: ij(t(0.2)) * Math.max(0, Math.min(1, voor * 4)) }}>Nederland</div>
        </>
      ) : null}
    </div>
  );
};
