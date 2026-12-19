import { useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

// Montserrat (koppen) en Lexend (tekst) uit de huisstijl; render wacht tot ze geladen zijn.
let geladen = false;
export const useFonts = () => {
  const [handle] = useState(() => (geladen ? null : delayRender('fonts')));
  if (handle !== null && !geladen) {
    geladen = true;
    const fonts = [
      new FontFace('Montserrat', `url(${staticFile('fonts/montserrat-latin.woff2')})`, { weight: '400 900' }),
      new FontFace('Lexend', `url(${staticFile('fonts/lexend-latin.woff2')})`, { weight: '300 800' }),
    ];
    Promise.all(fonts.map((f) => f.load().then((x) => document.fonts.add(x))))
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }
};
