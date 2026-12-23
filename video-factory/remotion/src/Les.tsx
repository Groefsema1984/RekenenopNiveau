import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, interpolate } from 'remotion';
import { font, kleur, maat, vakken } from './brand';
import { useFonts } from './Fonts';
import type { LesProps, Scene } from './types';
import { Titel } from './layouts/Titel';
import { Uitleg } from './layouts/Uitleg';
import { Stappen } from './layouts/Stappen';
import { Vergelijk } from './layouts/Vergelijk';
import { Quiz } from './layouts/Quiz';
import { Samenvatting } from './layouts/Samenvatting';
import { Outro } from './layouts/Outro';

export type LayoutProps = { s: Scene; les: LesProps };

const LAYOUT: Record<Scene['layout'], React.FC<LayoutProps>> = {
  titel: Titel,
  uitleg: Uitleg,
  stappen: Stappen,
  vergelijk: Vergelijk,
  quiz: Quiz,
  samenvatting: Samenvatting,
  outro: Outro,
};

const Kopbalk: React.FC<{ les: LesProps }> = ({ les }) => {
  const v = vakken[les.vak];
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: maat.kopbalk, background: kleur.navy,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${maat.marge}px` }}>
      <Img src={staticFile(`logo/woordmerk-${v.wm}-licht.svg`)} style={{ height: 66 }} />
      <div style={{ fontFamily: font.kop, fontWeight: 700, fontSize: 30, color: kleur.bannerTekst }}>
        {les.titel} · {les.groep > 8 ? `Klas ${les.groep - 8}` : `Groep ${les.groep}`}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: -6, height: 6, background: v.banner }} />
    </div>
  );
};

const Voortgang: React.FC<{ les: LesProps }> = ({ les }) => {
  const f = useCurrentFrame();
  const v = vakken[les.vak];
  const p = interpolate(f, [0, les.totaal], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: maat.voortgang, background: kleur.ring }}>
      <div style={{ width: `${p * 100}%`, height: '100%', background: v.banner }} />
    </div>
  );
};

// Sfeerwissel: ernstige scènes krijgen een rustige donkere leisteen-achtergrond
const Donker: React.FC<{ duur: number }> = ({ duur }) => {
  const f = useCurrentFrame();
  const o = Math.min(1, f / 12, (duur - f) / 12);
  return <AbsoluteFill style={{ background: kleur.leisteen, opacity: Math.max(0, o) }} />;
};

export const Les: React.FC<LesProps> = (les) => {
  useFonts();
  const f = useCurrentFrame();
  const nu = les.scenes.find((s) => f >= s.start && f < s.start + s.duur);
  const metBalk = nu && nu.layout !== 'titel' && nu.layout !== 'outro';
  return (
    <AbsoluteFill style={{ background: kleur.bg, fontFamily: font.tekst, color: kleur.ink }}>
      {les.scenes.map((s, i) => {
        const L = LAYOUT[s.layout];
        return (
          <Sequence key={s.id} from={s.start} durationInFrames={s.duur} name={`${s.id} ${s.layout}`}>
            {s.sfeer === 'donker' && s.layout === 'uitleg' ? <Donker duur={s.duur} /> : null}
            <L s={s} les={les} />
            <Sequence from={s.spreekStart} name="stem">
              <Audio src={staticFile(s.audio)} />
            </Sequence>
            {s.antwoordAudio && s.antwoordStart !== undefined ? (
              <Sequence from={s.antwoordStart} name="antwoord">
                <Audio src={staticFile(s.antwoordAudio)} />
              </Sequence>
            ) : null}
            {les.sfx && i > 0 ? <Audio src={staticFile('sfx/overgang.wav')} volume={0.18} /> : null}
            {les.sfx && s.antwoordStart !== undefined ? (
              <Sequence from={s.antwoordStart - 4} name="ding">
                <Audio src={staticFile('sfx/goed.wav')} volume={0.22} />
              </Sequence>
            ) : null}
          </Sequence>
        );
      })}
      {metBalk ? <Kopbalk les={les} /> : null}
      <Voortgang les={les} />
    </AbsoluteFill>
  );
};
