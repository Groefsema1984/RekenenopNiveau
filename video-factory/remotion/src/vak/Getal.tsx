import React from 'react';
import { interpolate, Easing, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif } from '../anim';
import type { VakProps } from './VakComponent';

type C = { type: 'getal'; waarde: number; voor?: string; na?: string; label?: string };

// Groot getal of jaartal dat optelt naar zijn waarde
export const Getal: React.FC<VakProps<C>> = ({ c, s, les, b, h, quiz }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  // een jaartal telt niet op (anders flitsen er andere jaren voorbij); gewone getallen wel
  const jaartal = Number.isInteger(c.waarde) && c.waarde >= 1000 && c.waarde <= 2100 && !c.voor && !c.na;
  // een geldbedrag telt ook niet op en heeft altijd twee cijfers achter de komma (€ 0,50), behalve hele euro's (€ 5)
  const geld = c.voor === '€';
  const van = jaartal || geld ? c.waarde : Math.abs(c.waarde) >= 1000 ? Math.round(c.waarde * 0.9) : 0;
  const dec = geld ? (Number.isInteger(c.waarde) ? 0 : 2) : (String(c.waarde).split('.')[1] || '').length;  // Nederlandse komma
  const ruw = interpolate(f, [s.spreekStart, s.spreekStart + 40], [van, c.waarde],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const n = ruw.toFixed(dec).replace('.', ',');
  return (
    <div style={{ width: b, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: v.bg }}>
      <div style={{ fontFamily: font.kop, fontWeight: 900, fontSize: 210, color: v.k, lineHeight: 1, opacity: inF(f, 2) }}>
        {quiz ? '?' : `${c.voor ? c.voor + '\u202F' : ''}${n}${c.na ? (c.na === '%' ? '' : '\u202F') + c.na : ''}`}
      </div>
      {c.label ? (
        <div style={{ fontFamily: font.tekst, fontSize: 48, color: kleur.ink, marginTop: 40, opacity: inF(f, s.spreekStart + 30),
          transform: `translateY(${schuif(f, s.spreekStart + 30)}px)` }}>{c.label}</div>
      ) : null}
    </div>
  );
};
