import { interpolate, spring, Easing } from 'remotion';
import { maat } from './brand';

const klem = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Zacht verschijnen: 0 -> 1 vanaf beeld `van`, over `duur` beelden
export const inF = (f: number, van = 0, duur = 14) =>
  interpolate(f, [van, van + duur], [0, 1], { ...klem, easing: Easing.out(Easing.cubic) });

// Omhoog schuiven bij verschijnen (px)
export const schuif = (f: number, van = 0, afstand = 36, duur = 16) =>
  interpolate(f, [van, van + duur], [afstand, 0], { ...klem, easing: Easing.out(Easing.cubic) });

// Uitfaden aan het eind van de scène
export const uitF = (f: number, duur: number, lengte = 10) =>
  interpolate(f, [duur - lengte, duur], [1, 0], klem);

export const veer = (f: number, van = 0) =>
  spring({ frame: f - van, fps: maat.fps, config: { damping: 18, stiffness: 120, mass: 0.8 } });

export const lijn = (f: number, a: number, b: number, x: number, y: number) =>
  interpolate(f, [a, b], [x, y], { ...klem, easing: Easing.inOut(Easing.cubic) });

// Verdeel n onderdelen gelijk over de spreektijd van een scène
export const moment = (i: number, n: number, spreekStart: number, audioFrames: number) =>
  spreekStart + Math.round((audioFrames * i) / Math.max(1, n));
