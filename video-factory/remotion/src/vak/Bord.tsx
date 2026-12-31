import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF } from '../anim';
import type { VakProps } from './VakComponent';

type Soort = 'verbod' | 'verbod-fiets' | 'max30' | 'max50' | 'inrijverbod' | 'gebod-rechtdoor' | 'fietspad';
type C = { type: 'bord'; borden: Soort[]; labels?: boolean };

const ROOD = '#D52B1E', BLAUW = '#1C4FA1', WIT = '#FFFFFF', ZWART = '#1A1A1A';
const NAAM: Record<Soort, string> = {
  verbod: 'verbodsbord', 'verbod-fiets': 'geen fietsers', max30: 'niet harder dan 30', max50: 'niet harder dan 50',
  inrijverbod: 'niet inrijden', 'gebod-rechtdoor': 'alleen rechtdoor', fietspad: 'verplicht fietspad',
};

// Eenvoudige fiets in een vak van 200 x 120 rond (0,0)
const Fiets: React.FC<{ kl: string }> = ({ kl }) => (
  <g fill="none" stroke={kl} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round">
    <circle cx={-58} cy={22} r={36} />
    <circle cx={58} cy={22} r={36} />
    <path d="M -58 22 L -18 -30 L 38 -30 L 58 22 M -18 -30 L 6 22 L 38 -30 M 6 22 L -58 22 M -26 -46 L -6 -46 M 38 -30 L 30 -50 L 46 -54" />
  </g>
);

const Een: React.FC<{ soort: Soort; r: number }> = ({ soort, r }) => {
  const rand = r * 0.17;
  if (soort === 'inrijverbod') return (
    <g><circle r={r} fill={ROOD} stroke={WIT} strokeWidth={r * 0.04} /><rect x={-r * 0.72} y={-r * 0.17} width={r * 1.44} height={r * 0.34} fill={WIT} /></g>
  );
  if (soort === 'fietspad' || soort === 'gebod-rechtdoor') return (
    <g><circle r={r} fill={BLAUW} stroke={WIT} strokeWidth={r * 0.04} />
      {soort === 'fietspad'
        ? <g transform={`scale(${r / 150})`}><Fiets kl={WIT} /></g>
        : <path d={`M 0 ${r * 0.6} L 0 ${-r * 0.3} M ${-r * 0.32} ${-r * 0.05} L 0 ${-r * 0.5} L ${r * 0.32} ${-r * 0.05}`} stroke={WIT} strokeWidth={r * 0.16} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
  return (
    <g><circle r={r - rand / 2} fill={WIT} stroke={ROOD} strokeWidth={rand} />
      {soort === 'verbod-fiets' ? <g transform={`scale(${r / 170})`}><Fiets kl={ZWART} /></g> : null}
      {soort === 'max30' || soort === 'max50' ? <text x={0} y={r * 0.26} textAnchor="middle" fontFamily={font.kop} fontWeight={900} fontSize={r * 0.78} fill={ZWART}>{soort === 'max30' ? '30' : '50'}</text> : null}
    </g>
  );
};

// Verkeersborden naast elkaar. labels: de betekenis staat eronder (nooit in de quiz).
export const Bord: React.FC<VakProps<C>> = ({ c, s, b, h, quiz }) => {
  const f = useCurrentFrame();
  const A = s.audioFrames, t = (p: number) => s.spreekStart + Math.round(A * p);
  const n = c.borden.length;
  const toonLbl = !!c.labels && !quiz;
  const r = Math.min(b / n / 2 * 0.72, h * (toonLbl ? 0.3 : 0.36));
  const cy = toonLbl ? h * 0.42 : h * 0.5;
  return (
    <div style={{ position: 'relative', width: b, height: h, background: '#F3F5FA' }}>
      <svg width={b} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        {c.borden.map((bd, i) => {
          const cx = (b / n) * (i + 0.5);
          const op = inF(f, 4 + i * 8);
          return (
            <g key={i} opacity={op}>
              <line x1={cx} y1={cy + r} x2={cx} y2={h} stroke="#8A93A6" strokeWidth={r * 0.1} />
              <g transform={`translate(${cx} ${cy})`}><Een soort={bd} r={r} /></g>
              {toonLbl ? <text x={cx} y={cy + r + 70} textAnchor="middle" fontFamily={font.kop} fontWeight={800} fontSize={Math.min(42, b / n * 0.11)} fill={kleur.ink} opacity={inF(f, t(0.3) + i * 6)}
                stroke="#F3F5FA" strokeWidth={10} paintOrder="stroke">{NAAM[bd]}</text> : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
