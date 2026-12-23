import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { geoMercator, geoNaturalEarth1, geoPath, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import wereld110 from 'world-atlas/countries-110m.json';
import wereld50 from 'world-atlas/countries-50m.json';
import { font, kleur, vakken } from '../brand';
import { inF, lijn, veer } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'kaart'; gebied: 'wereld' | 'europa' | 'nederland'; route?: [number, number][]; punten?: { naam: string; lon: number; lat: number }[]; nl?: boolean };

const GEBIED: Record<C['gebied'], [[number, number], [number, number]]> = {
  wereld: [[-170, -50], [180, 75]],
  europa: [[-12, 35], [35, 62]],
  nederland: [[3.2, 50.7], [7.3, 53.6]],
};
const NL = '528'; // ISO-code Nederland in world-atlas

// Kaart (wereld, Europa of Nederland) met Nederland in de vakkleur, een route die zich tekent en plaatsnamen
export const Landkaart: React.FC<VakProps<C>> = ({ c, s, les, b, h }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const { paden, proj, routePunten } = useMemo(() => {
    const topo: any = c.gebied === 'wereld' ? wereld110 : wereld50;
    const landen: any = feature(topo, topo.objects.countries);
    let [[x0, y0], [x1, y1]] = GEBIED[c.gebied];
    const alle = [...(c.route || []), ...(c.punten || []).map((q) => [q.lon, q.lat] as [number, number])];
    if (alle.length >= 2 && c.gebied === 'wereld') {
      // uitsnede rond de route en de punten, met ruimte eromheen
      const lo = alle.map((q) => q[0]), la = alle.map((q) => q[1]);
      x0 = Math.max(-180, Math.min(...lo) - 18); x1 = Math.min(180, Math.max(...lo) + 18);
      y0 = Math.max(-60, Math.min(...la) - 12); y1 = Math.min(78, Math.max(...la) + 12);
    }
    const kader: any = { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[x0, y0], [x1, y1], [x0, y1], [x1, y0]] } };
    const p = (c.gebied === 'wereld' ? geoNaturalEarth1() : geoMercator()).fitExtent([[30, 30], [b - 30, h - 30]], kader);
    const g = geoPath(p);
    const paden = landen.features
      .filter((l: any) => l.id !== '010')
      .map((l: any) => ({ id: String(l.id), d: g(l) || '' }));
    // route verdichten langs grootcirkels, zodat de lijn mooi buigt
    const rp: [number, number][] = [];
    const r = c.route || [];
    for (let i = 0; i + 1 < r.length; i++) {
      const ip = geoInterpolate(r[i], r[i + 1]);
      for (let t = 0; t < 1; t += 0.05) rp.push(p(ip(t)) as [number, number]);
    }
    if (r.length) rp.push(p(r[r.length - 1]) as [number, number]);
    return { paden, proj: p, routePunten: rp };
  }, [c, b, h]);
  const t0 = s.spreekStart + 10;
  const deel = lijn(f, t0, t0 + Math.max(40, Math.round(s.audioFrames * 0.6)), 0, 1);
  const n = Math.max(1, Math.floor(deel * (routePunten.length - 1)));
  const zichtbaar = routePunten.slice(0, n + 1);
  const kop = zichtbaar[zichtbaar.length - 1];
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} style={{ background: '#EAF3F8' }}>
      {paden.map((l: { id: string; d: string }) => (
        <path key={l.id} d={l.d} fill={l.id === NL && c.nl !== false ? v.k : '#FFFFFF'} stroke="#C9D3DE" strokeWidth={0.8} opacity={inF(f, 0, 12)} />
      ))}
      {zichtbaar.length > 1 ? (
        <polyline points={zichtbaar.map((q) => q.join(',')).join(' ')} fill="none" stroke={kleur.navy} strokeWidth="5"
          strokeDasharray="14 10" strokeLinecap="round" />
      ) : null}
      {kop && routePunten.length > 1 ? <circle cx={kop[0]} cy={kop[1]} r={14} fill={v.banner} stroke="#fff" strokeWidth="4" /> : null}
      {(c.punten || []).map((pt, i) => {
        const [x, y] = proj([pt.lon, pt.lat]) as [number, number];
        const t = t0 + i * 16;
        return (
          <g key={i} opacity={inF(f, t)}>
            <circle cx={x} cy={y} r={11 * veer(f, t)} fill={kleur.navy} stroke="#fff" strokeWidth="4" />
            <text x={x > b - 260 ? x - 18 : x + 18} y={y - 14} textAnchor={x > b - 260 ? 'end' : 'start'} fontFamily={font.kop.split(',')[0].replace(/"/g, '')} fontWeight="800" fontSize="32" fill={kleur.navy}
              stroke="#fff" strokeWidth="8" paintOrder="stroke">{pt.naam}</text>
          </g>
        );
      })}
    </svg>
  );
};
