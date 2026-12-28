import React from 'react';
import { Img, staticFile, interpolate } from 'remotion';
import { font, kleur, maat, schaduw } from './brand';

// keuring 16 (28-12): ondertitels vielen over vakken en lijsten omdat het beeld tot onderaan vol stond.
// Onderaan blijft nu een vrije strook van 176 px voor de ondertitel.
export const ONDERTITEL_STROOK = 176;
export const VLAK = { x: maat.marge, y: maat.kopbalk + 6 + 72, b: maat.breed - 2 * maat.marge, h: maat.hoog - (maat.kopbalk + 6 + 72) - ONDERTITEL_STROOK };

export const Kaart: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{ background: kleur.kaart, border: `2px solid ${kleur.lijn}`, borderRadius: maat.radius, boxShadow: schaduw, ...style }}>
    {children}
  </div>
);

export const Kop: React.FC<{ kleur: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ kleur: k, style, children }) => (
  <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 64, lineHeight: 1.12, color: k, letterSpacing: '-0.01em', ...style }}>{children}</div>
);

export const Tekst: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{ fontFamily: font.tekst, fontWeight: 400, fontSize: 46, lineHeight: 1.38, color: kleur.ink, whiteSpace: 'pre-line', ...style }}>{children}</div>
);

export const Vink: React.FC<{ maat?: number; kleur?: string; voortgang?: number }> = ({ maat: m = 48, kleur: k = kleur.goed, voortgang = 1 }) => (
  <svg width={m} height={m} viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="22" fill={k} />
    <path d="M14 25 l7 7 l13 -15" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray="40" strokeDashoffset={40 * (1 - voortgang)} />
  </svg>
);

export const Kruis: React.FC<{ maat?: number }> = ({ maat: m = 48 }) => (
  <svg width={m} height={m} viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="22" fill={kleur.fout} />
    <path d="M16 16 L32 32 M32 16 L16 32" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

// Illustratie met een rustige Ken Burns-beweging (inzoomen 1,00 -> 1,08 en licht schuiven)
export const KenBurns: React.FC<{ src: string; f: number; duur: number; richting: number; style?: React.CSSProperties }> = ({ src, f, duur, richting, style }) => {
  const s = interpolate(f, [0, duur], [1.0, 1.08]);
  const dx = interpolate(f, [0, duur], [0, richting % 2 ? -22 : 22]);
  const dy = interpolate(f, [0, duur], [0, richting % 3 ? -12 : 12]);
  return (
    <div style={{ overflow: 'hidden', borderRadius: maat.radius, boxShadow: schaduw, background: kleur.ring, ...style }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${dx}px, ${dy}px) scale(${s})` }} />
    </div>
  );
};
