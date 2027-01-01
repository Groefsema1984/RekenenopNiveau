import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { font, kleur, maat, vakken } from '../brand';
import { inF, schuif, uitF, veer } from '../anim';
import type { LayoutProps } from '../Les';
import { Kaart, ONDERTITEL_STROOK, Vink, VLAK } from '../ui';
import { VakComponent } from '../vak/VakComponent';

const LETTERS = ['A', 'B', 'C', 'D'];
const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Quiz: vraag groot in beeld, rustige denkring, daarna het antwoord in groen
export const Quiz: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const opties = s.opties || [];
  const ant = s.antwoordStart ?? s.duur;
  const onthuld = f >= ant;
  const denkVan = s.denkStart ?? ant;
  const denkTot = denkVan + (s.denkFrames ?? 0);
  const rest = interpolate(f, [denkVan, denkTot], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sec = Math.max(0, Math.ceil(((denkTot - f) / maat.fps)));
  const goedIdx = opties.findIndex((o) => s.antwoord && norm(o) === norm(s.antwoord));
  const r = 70, omtrek = 2 * Math.PI * r;
  // met component (bijv. breuk of splitshuis): beeld rechts, opties links in één kolom
  const metBeeld = !!s.component;
  const optB = metBeeld ? Math.round(VLAK.b * 0.5) : VLAK.b;
  const beeldX = VLAK.x + optB + 48, beeldB = VLAK.b - optB - 48, beeldY = VLAK.y + 20, beeldH = VLAK.h - 20 - 170;  // beeld rechts over de volle hoogte; onderste 170 px: antwoordbalk, nooit over het beeld
  const vraagB = metBeeld ? optB : VLAK.b - 300;
  // keuring 16 (22-12): een lange vraag liep door de denkbalk; kies een lettergrootte waarbij de vraag in 3 regels past
  const vlen = (s.vraag ?? '').length;
  const vraagFs = [70, 62, 56, 50, 44, 40].find((fs) => fs <= (vlen > (metBeeld ? 40 : 70) ? 56 : 70) && Math.ceil(vlen / (vraagB / (fs * 0.78))) * fs * 1.15 <= 200) ?? 40;
  return (
    <AbsoluteFill style={{ opacity: uitF(f, s.duur) }}>
      <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y - 6, display: 'inline-block', fontFamily: font.kop, fontWeight: 800,
        fontSize: 36, color: '#fff', background: v.k, borderRadius: 999, padding: '10px 30px', opacity: inF(f, 2) }}>Nu jij!</div>
      <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y + 80, width: vraagB, fontFamily: font.kop, fontWeight: 800,
        fontSize: vraagFs, lineHeight: 1.15, color: kleur.ink, opacity: inF(f, 6), transform: `translateY(${schuif(f, 6)}px)` }}>{s.vraag}</div>
      {/* denkbalk: loopt leeg terwijl de vraag in beeld blijft */}
      <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y + 300, width: vraagB, height: 12, borderRadius: 6,
        background: kleur.ring, overflow: 'hidden', opacity: f >= denkVan && !onthuld ? inF(f, denkVan, 8) : 0 }}>
        <div style={{ width: `${rest * 100}%`, height: '100%', background: kleur.goed, borderRadius: 6 }} />
      </div>
      {/* denkring */}
      <div style={{ position: 'absolute', right: VLAK.x, top: VLAK.y + 40, width: 200, textAlign: 'center',
        opacity: f >= denkVan && !onthuld ? inF(f, denkVan, 8) : 0 }}>
        <svg width="180" height="180" viewBox="0 0 180 180">
          <circle cx="90" cy="90" r={r} fill="#fff" stroke={kleur.ring} strokeWidth="14" />
          <circle cx="90" cy="90" r={r} fill="none" stroke={v.banner} strokeWidth="14" strokeLinecap="round"
            strokeDasharray={omtrek} strokeDashoffset={omtrek * (1 - rest)} transform="rotate(-90 90 90)" />
          <text x="90" y="106" textAnchor="middle" fontFamily="Montserrat" fontWeight="800" fontSize="52" fill={kleur.ink}>{sec}</text>
        </svg>
        <div style={{ fontFamily: font.tekst, fontSize: 30, lineHeight: 1.25, color: kleur.zacht, marginTop: 8, whiteSpace: 'nowrap', marginLeft: -40, marginRight: -40 }}>Meer tijd?<br />Zet op pauze.</div>
      </div>
      {opties.length ? (
        <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y + 350, width: optB, display: 'grid',
          gridTemplateColumns: metBeeld ? '1fr' : '1fr 1fr', gap: metBeeld ? (opties.length >= 3 ? 14 : 20) : 28 }}>
          {opties.map((o, i) => {
            const klein = metBeeld && opties.length >= 3;
            const t = s.spreekStart + 10 + i * 6;
            const goed = onthuld && i === goedIdx;
            const dim = onthuld && i !== goedIdx;
            return (
              <Kaart key={i} style={{ display: 'flex', alignItems: 'center', gap: klein ? 20 : 28, padding: klein ? '14px 28px' : '26px 34px',
                borderColor: goed ? kleur.goed : kleur.lijn, borderWidth: goed ? 5 : 2, background: goed ? kleur.goedBg : kleur.kaart,
                opacity: inF(f, t) * (dim ? 0.45 : 1), transform: `translateY(${schuif(f, t, 24)}px) scale(${goed ? 1 + 0.03 * veer(f, ant) : 1})` }}>
                <div style={{ flex: 'none', width: klein ? 52 : 64, height: klein ? 52 : 64, borderRadius: 14, background: goed ? kleur.goed : kleur.bg, color: goed ? '#fff' : kleur.zacht,
                  fontFamily: font.kop, fontWeight: 800, fontSize: 32, display: 'grid', placeItems: 'center' }}>{LETTERS[i]}</div>
                <div style={{ fontFamily: font.tekst, fontSize: klein ? 38 : 44, color: kleur.ink }}>{o}</div>
              </Kaart>
            );
          })}
        </div>
      ) : null}
      {metBeeld ? (
        <div style={{ position: 'absolute', left: beeldX, top: beeldY, width: beeldB, height: beeldH, opacity: inF(f, 4, 10) }}>
          <Kaart style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
            {onthuld && s.onthul
              ? <VakComponent c={s.onthul} s={{ ...s, spreekStart: ant, audioFrames: Math.max(60, s.duur - ant - 20) }} les={les} b={beeldB} h={beeldH} />
              : <VakComponent c={s.component!} s={s} les={les} b={beeldB} h={beeldH} quiz />}
          </Kaart>
        </div>
      ) : null}
      {/* antwoord */}
      <Kaart style={{ position: 'absolute', ...(metBeeld ? { left: beeldX + 24, width: beeldB - 48, top: beeldY + beeldH + 20 } : { left: VLAK.x, right: VLAK.x, bottom: ONDERTITEL_STROOK }), padding: '30px 44px', display: 'flex', alignItems: 'center', gap: 30,
        background: kleur.goedBg, borderColor: kleur.goed, borderWidth: 4,
        opacity: onthuld && (metBeeld || goedIdx < 0) ? inF(f, ant, 10) : 0, transform: `translateY(${onthuld ? schuif(f, ant, 30) : 30}px)` }}>
        <Vink maat={72} voortgang={inF(f, ant + 4, 12)} />
        <div style={{ fontFamily: font.kop, fontWeight: 800, fontSize: 54, color: kleur.goed }}>{s.antwoord}</div>
      </Kaart>
    </AbsoluteFill>
  );
};
