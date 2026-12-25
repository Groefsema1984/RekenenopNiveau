// Huisstijl op-niveau.nl (bron: huisstijl/op-niveau.css en de vakkleuren van op-niveau.nl).
// Eén plek voor alle kleuren, fonts en maten in de uitlegvideo's.

export const kleur = {
  navy: '#0C1D48',
  leisteen: '#131C2E',
  oranje: '#F28C28',
  geel: '#F7C948',
  turkoois: '#22B8A7',
  paars: '#7B55D6',
  bg: '#F5F6F9',
  kaart: '#FFFFFF',
  ink: '#17213C',
  zacht: '#5B6478',
  lijn: '#E2E5EC',
  ring: '#ECEEF3',
  goed: '#2E8B57',
  goedBg: '#EAF6EF',
  fout: '#C2453D',
  foutBg: '#FBEDEC',
  bannerTekst: '#C9D2EA',
} as const;

export type Vak =
  | 'rekenen' | 'taal' | 'lezen' | 'engels' | 'topo' | 'geschiedenis'
  | 'natuur' | 'burgerschap' | 'verkeer' | 'typen' | 'economie';

// k = vakkleur (tekst, accenten), banner = lichtere bannerkleur, bg = zachte vlakkleur, wm = woordmerk-bestand
export const vakken: Record<Vak, { naam: string; k: string; banner: string; bg: string; wm: string }> = {
  rekenen: { naam: 'Rekenen', k: '#C8651A', banner: '#F28C28', bg: '#FBEFE5', wm: 'rekenen' },
  taal: { naam: 'Taal', k: '#127F76', banner: '#22B8A7', bg: '#E6F4F2', wm: 'taal' },
  lezen: { naam: 'Begrijpend Lezen', k: '#2F6BC4', banner: '#7FA8E6', bg: '#E9F0FA', wm: 'lezen' },
  engels: { naam: 'Engels', k: '#6544B8', banner: '#A98BF0', bg: '#F0ECFA', wm: 'engels' },
  topo: { naam: 'Topo', k: '#9A6B00', banner: '#F7C948', bg: '#FBF4E1', wm: 'topo' },
  geschiedenis: { naam: 'Geschiedenis', k: '#8A4B2A', banner: '#E39A6B', bg: '#F8EDE6', wm: 'geschiedenis' },
  natuur: { naam: 'Natuur & Techniek', k: '#2F7D45', banner: '#8FD67E', bg: '#EAF4EC', wm: 'natuur' },
  burgerschap: { naam: 'Burgerschap', k: '#B03A48', banner: '#E8848F', bg: '#F9EBED', wm: 'burgerschap' },
  verkeer: { naam: 'Verkeer', k: '#B73A3A', banner: '#E88A8A', bg: '#F9EBEB', wm: 'verkeer' },
  typen: { naam: 'Typen', k: '#B23A6E', banner: '#E58AB2', bg: '#F9EBF1', wm: 'typen' },
  economie: { naam: 'Economie', k: '#5B6B1E', banner: '#B5C95A', bg: '#F3F6E4', wm: 'algemeen' },
};

export const font = {
  kop: '"Montserrat", system-ui, sans-serif',
  tekst: '"Lexend", system-ui, sans-serif',
};

export const maat = {
  breed: 1920,
  hoog: 1080,
  fps: 30,
  radius: 24, // 12px op de site, x2 voor 1080p
  radiusKlein: 16,
  kopbalk: 96,
  voortgang: 12,
  marge: 96,
};

export const schaduw = '0 2px 4px rgba(12,29,72,.06), 0 12px 36px -24px rgba(12,29,72,.35)';

// Tijdbalk geschiedenis: de 10 tijdvakken (kleuren uit de bestaande films)
export const tijdvakken: { naam: string; jaar: string; kleur: string }[] = [
  { naam: 'Jagers en boeren', jaar: 'tot 3000 v.Chr.', kleur: '#E9D8A6' },
  { naam: 'Grieken en Romeinen', jaar: '3000 v.Chr. – 500', kleur: '#F4C7A1' },
  { naam: 'Monniken en ridders', jaar: '500 – 1000', kleur: '#BFD7EA' },
  { naam: 'Steden en staten', jaar: '1000 – 1500', kleur: '#C8DCEB' },
  { naam: 'Ontdekkers en hervormers', jaar: '1500 – 1600', kleur: '#D5E8F0' },
  { naam: 'Regenten en vorsten', jaar: '1600 – 1700', kleur: '#F7E08A' },
  { naam: 'Pruiken en revoluties', jaar: '1700 – 1800', kleur: '#F2D3A0' },
  { naam: 'Burgers en stoommachines', jaar: '1800 – 1900', kleur: '#C9C2E8' },
  { naam: 'Wereldoorlogen', jaar: '1900 – 1950', kleur: '#E8B4B4' },
  { naam: 'Televisie en computer', jaar: '1950 – nu', kleur: '#BEE3C4' },
];
