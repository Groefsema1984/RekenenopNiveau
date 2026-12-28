import React from 'react';
import { useCurrentFrame } from 'remotion';
import { font, kleur } from '../brand';
import { inF, schuif, veer } from '../anim';
import type { VakProps } from './VakComponent';

type Soort = 'pv' | 'onderwerp' | 'signaal' | 'verwijs' | 'verwezen' | 'accent';
type C = { type: 'woorden'; zin: string; markeer?: { woord: string; soort: Soort; label?: string }[] };

const SOORT: Record<Soort, { bg: string; rand: string; label: string }> = {
  pv: { bg: '#FDEBD8', rand: '#F28C28', label: 'persoonsvorm' },
  onderwerp: { bg: '#DDF3F0', rand: '#22B8A7', label: 'onderwerp' },
  signaal: { bg: '#ECE6FA', rand: '#7B55D6', label: 'signaalwoord' },
  verwijs: { bg: '#ECE6FA', rand: '#7B55D6', label: 'verwijswoord' },
  verwezen: { bg: '#DDF3F0', rand: '#22B8A7', label: 'hier verwijst het naar' },
  accent: { bg: '#FEF4D6', rand: '#E0A800', label: '' },
};
const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Zin in woordblokken; gemarkeerde woorden krijgen een kleur en een label erboven
export const Woorden: React.FC<VakProps<C>> = ({ c, s, b, h }) => {
  const f = useCurrentFrame();
  const woorden = c.zin.split(/\s+/).filter(Boolean);
  const markeer = c.markeer || [];
  const markT = s.spreekStart + Math.round(s.audioFrames * 0.35);
  // markering mag meer woorden beslaan ("de hond", "Tom en Ali"): zoek de reeks in de zin
  const plek: { mi: number; eerste: boolean }[] = woorden.map(() => ({ mi: -1, eerste: false }));
  markeer.forEach((m, mi) => {
    const delen = m.woord.split(/\s+/).map(norm).filter(Boolean);
    for (let i = 0; i + delen.length <= woorden.length; i++) {
      if (delen.every((d, j) => norm(woorden[i + j]) === d) && plek.slice(i, i + delen.length).every((p) => p.mi < 0)) {
        delen.forEach((_, j) => { plek[i + j] = { mi, eerste: j === 0 }; });
        break;
      }
    }
  });
  let labelNr = 0;
  // keuring 28-12: in een quiz (kleiner vlak) liep een lange zin onder de kaart uit; kies een lettergrootte die past
  const rijen = (fs: number) => {
    let r = 1, x = 0; const max = b - 120;
    woorden.forEach((w) => { const bw = w.length * fs * 0.56 + 50; if (x > 0 && x + 22 + bw > max) { r++; x = bw; } else { x += (x > 0 ? 22 : 0) + bw; } });
    return r;
  };
  const fs = [62, 54, 46, 40, 34].find((z) => rijen(z) * (z * 1.25 + 26 + 64) - 64 <= h - 40) ?? 34;
  return (
    <div style={{ width: b, height: h, display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center',
      gap: '64px 22px', padding: '0 60px', boxSizing: 'border-box' }}>
      {woorden.map((w, i) => {
        const mi = plek[i].mi;
        const metLabel = mi >= 0 && plek[i].eerste;
        const onder = metLabel ? (labelNr++ % 2 === 1) : false;  // labels om en om boven en onder: ze vallen nooit over elkaar
        const m = mi >= 0 ? markeer[mi] : null;
        const st = m ? SOORT[m.soort] : null;
        const t = markT + Math.max(0, mi) * 14;
        const aan = m ? inF(f, t, 10) : 0;
        return (
          <div key={i} style={{ position: 'relative', opacity: inF(f, 4 + i * 3, 10), transform: `translateY(${schuif(f, 4 + i * 3, 20)}px)` }}>
            {m && metLabel && (m.label || st!.label) ? (
              <div style={{ position: 'absolute', left: '50%', ...(onder ? { bottom: -46 } : { top: -46 }), transform: `translateX(-50%) scale(${veer(f, t)})`, whiteSpace: 'nowrap',
                fontFamily: font.kop, fontWeight: 700, fontSize: 26, color: st!.rand }}>{m.label || st!.label}</div>
            ) : null}
            <div style={{ fontFamily: font.tekst, fontSize: fs, padding: '10px 22px', borderRadius: 14, color: kleur.ink,
              background: m ? `color-mix(in srgb, ${st!.bg} ${aan * 100}%, ${kleur.kaart})` : kleur.kaart,
              border: `3px solid ${m && aan > 0.5 ? st!.rand : kleur.lijn}`, fontWeight: m && aan > 0.5 ? 600 : 400 }}>{w}</div>
          </div>
        );
      })}
    </div>
  );
};
