import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, schuif, uitF } from '../anim';
import type { LayoutProps } from '../Les';
import { KenBurns, Kaart, Kop, Tekst, VLAK } from '../ui';
import { VakComponent } from '../vak/VakComponent';

// Uitleg: plaatje (Ken Burns) of vakcomponent links, kop + kernzin rechts. Zonder beide: grote typografie.
export const Uitleg: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const o = uitF(f, s.duur);
  const linksB = 1060;
  const heeftLinks = !!s.beeld || !!s.component;
  const donker = s.sfeer === 'donker';
  const kaartDonker: React.CSSProperties = donker ? { background: '#1E2A44', borderColor: '#2C3A5A' } : {};
  const tekstDonker: React.CSSProperties = donker ? { color: '#E8ECF4' } : {};
  const kopKleur = donker ? kleur.geel : v.k;
  if (!heeftLinks) {
    return (
      <AbsoluteFill style={{ opacity: o, justifyContent: 'center', alignItems: 'center', paddingTop: VLAK.y - 40, paddingBottom: 40 }}>
        <Kaart style={{ width: VLAK.b - 240, padding: '80px 96px', boxSizing: 'border-box',
          borderTop: `10px solid ${v.banner}`, ...kaartDonker, opacity: inF(f, 2), transform: `translateY(${schuif(f, 2)}px)` }}>
          {s.kop ? <Kop kleur={kopKleur} style={{ fontSize: 78 }}>{s.kop}</Kop> : null}
          {s.tekst ? <Tekst style={{ fontSize: 54, marginTop: 36, ...tekstDonker, opacity: inF(f, s.spreekStart + 8) }}>{s.tekst}</Tekst> : null}
          {(s.punten || []).map((p, i) => {
            const t = s.spreekStart + 20 + (i * Math.max(30, s.audioFrames - 40)) / Math.max(1, (s.punten || []).length);
            return (
              <Tekst key={i} style={{ fontSize: 50, marginTop: i === 0 ? 40 : 16, fontWeight: 700, ...tekstDonker, opacity: inF(f, t), transform: `translateY(${schuif(f, t, 20)}px)` }}>
                <span style={{ color: kopKleur, marginRight: 18 }}>•</span>{p}
              </Tekst>
            );
          })}
        </Kaart>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y, width: linksB, height: VLAK.h, opacity: inF(f, 0, 12) }}>
        {s.beeld ? (
          <>
            <KenBurns src={s.beeld} f={f} duur={s.duur} richting={s.id} style={{ width: '100%', height: '100%' }} />
            {s.credit ? (
              <div style={{ position: 'absolute', left: 0, bottom: 0, maxWidth: '100%', padding: '8px 16px', boxSizing: 'border-box',
                background: 'rgba(14,22,40,0.62)', color: '#FFFFFF', fontFamily: font.tekst, fontSize: 20, lineHeight: 1.3, borderTopRightRadius: 12 }}>
                Foto: {s.credit}
              </div>
            ) : null}
          </>
        ) : (
          <Kaart style={{ width: '100%', height: '100%', overflow: 'hidden', ...kaartDonker }}>
            <VakComponent c={s.component!} s={s} les={les} b={linksB} h={VLAK.h} />
          </Kaart>
        )}
      </div>
      <div style={{ position: 'absolute', left: VLAK.x + linksB + 72, top: VLAK.y + 30, width: VLAK.b - linksB - 72 }}>
        {s.kop ? (
          <Kop kleur={kopKleur} style={{ opacity: inF(f, 6), transform: `translateY(${schuif(f, 6)}px)` }}>{s.kop}</Kop>
        ) : null}
        <div style={{ width: 90, height: 8, borderRadius: 4, background: v.banner, margin: '34px 0', opacity: inF(f, 10) }} />
        {s.tekst ? (
          <Tekst style={{ ...tekstDonker, opacity: inF(f, s.spreekStart + 6), transform: `translateY(${schuif(f, s.spreekStart + 6, 24)}px)` }}>{s.tekst}</Tekst>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
