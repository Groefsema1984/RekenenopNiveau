import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { font, kleur, vakken } from '../brand';
import { inF, moment, schuif, uitF } from '../anim';
import type { LayoutProps } from '../Les';
import { KenBurns, Kaart, Kop, VLAK } from '../ui';
import { VakComponent } from '../vak/VakComponent';

// Stappen: 2-4 genummerde kaarten die één voor één verschijnen, verdeeld over de spreektijd.
export const Stappen: React.FC<LayoutProps> = ({ s, les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const punten = s.punten || [];
  const zij = s.beeld || s.component ? 760 : 0;
  const lijstB = VLAK.b - (zij ? zij + 64 : 0);
  return (
    <AbsoluteFill style={{ opacity: uitF(f, s.duur) }}>
      {/* kop en stappen in één kolom: een kop van twee regels duwt de stappen omlaag in plaats van eroverheen te vallen */}
      <div style={{ position: 'absolute', left: VLAK.x, top: VLAK.y - 10, width: lijstB, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {s.kop ? <Kop kleur={v.k} style={{ opacity: inF(f, 4), marginBottom: 4 }}>{s.kop}</Kop> : null}
        {punten.map((p, i) => {
          const t = moment(i, punten.length, s.spreekStart, s.audioFrames);
          // begint een punt met een eigen nummer ("5. Ontdekkers")? Dan staat dat nummer in de badge en niet dubbel in de tekst
          const m = /^(\d{1,2})\.\s+(.*)$/.exec(p);
          const nr = m ? m[1] : String(i + 1), tekst = m ? m[2] : p;
          return (
            <Kaart key={i} style={{ display: 'flex', alignItems: 'center', gap: 34, padding: '28px 40px',
              opacity: inF(f, t), transform: `translateY(${schuif(f, t)}px)` }}>
              <div style={{ flex: 'none', width: 76, height: 76, borderRadius: 18, background: v.k, color: '#fff',
                fontFamily: font.kop, fontWeight: 800, fontSize: 42, display: 'grid', placeItems: 'center' }}>{nr}</div>
              <div style={{ fontFamily: font.tekst, fontSize: 44, lineHeight: 1.3, color: kleur.ink }}>{tekst}</div>
            </Kaart>
          );
        })}
      </div>
      {zij ? (
        <div style={{ position: 'absolute', left: VLAK.x + lijstB + 64, top: VLAK.y, width: zij, height: VLAK.h, opacity: inF(f, 0) }}>
          {s.beeld ? (
            <KenBurns src={s.beeld} f={f} duur={s.duur} richting={s.id} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Kaart style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
              <VakComponent c={s.component!} s={s} les={les} b={zij} h={VLAK.h} />
            </Kaart>
          )}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
