import React from 'react';
import type { LesProps, Scene, Component } from '../types';
import { Tijdbalk } from './Tijdbalk';
import { Getallenlijn } from './Getallenlijn';
import { Breuk } from './Breuk';
import { Woorden } from './Woorden';
import { Landkaart } from './Landkaart';
import { Provincies } from './Provincies';
import { Getal } from './Getal';
import { Keten } from './Keten';
import { Groepjes } from './Groepjes';
import { Splitshuis } from './Splitshuis';
import { Klok } from './Klok';
import { Kolom } from './Kolom';
import { Klanken } from './Klanken';
import { Staven } from './Staven';
import { Tabel } from './Tabel';
import { Tijdlijn } from './Tijdlijn';
import { Aarde } from './Aarde';
import { Kruispunt } from './Kruispunt';
import { Straat } from './Straat';
import { Kringloop } from './Kringloop';
import { Munten } from './Munten';
import { Kleuren } from './Kleuren';
import { Stroomkring } from './Stroomkring';
import { DodeHoek } from './DodeHoek';
import { Bord } from './Bord';
import { Toetsenbord } from './Toetsenbord';
import { Hoek } from './Hoek';
import { Boekkaft } from './Boekkaft';
import { Staafgrafiek } from './Staafgrafiek';

// quiz = true: de component staat bij een quizvraag en verklapt het antwoord niet (geen getallen/labels)
export type VakProps<T> = { c: T; s: Scene; les: LesProps; b: number; h: number; quiz?: boolean };

// Kiest de geanimeerde vakcomponent voor een scène zonder plaatje
export const VakComponent: React.FC<VakProps<Component>> = (p) => {
  const c = p.c;
  switch (c.type) {
    case 'tijdbalk': return <Tijdbalk {...p} c={c} />;
    case 'getallenlijn': return <Getallenlijn {...p} c={c} />;
    case 'breuk': return <Breuk {...p} c={c} />;
    case 'woorden': return <Woorden {...p} c={c} />;
    case 'kaart': return <Landkaart {...p} c={c} />;
    case 'provincies': return <Provincies {...p} c={c} />;
    case 'getal': return <Getal {...p} c={c} />;
    case 'keten': return <Keten {...p} c={c} />;
    case 'groepjes': return <Groepjes {...p} c={c} />;
    case 'splitshuis': return <Splitshuis {...p} c={c} />;
    case 'klok': return <Klok {...p} c={c} />;
    case 'kolom': return <Kolom {...p} c={c} />;
    case 'klanken': return <Klanken {...p} c={c} />;
    case 'staven': return <Staven {...p} c={c} />;
    case 'tabel': return <Tabel {...p} c={c} />;
    case 'tijdlijn': return <Tijdlijn {...p} c={c} />;
    case 'aarde': return <Aarde {...p} c={c} />;
    case 'kruispunt': return <Kruispunt {...p} c={c} />;
    case 'straat': return <Straat {...p} c={c} />;
    case 'kringloop': return <Kringloop {...p} c={c} />;
    case 'munten': return <Munten {...p} c={c} />;
    case 'kleuren': return <Kleuren {...p} c={c} />;
    case 'stroomkring': return <Stroomkring {...p} c={c} />;
    case 'dodehoek': return <DodeHoek {...p} c={c} />;
    case 'bord': return <Bord {...p} c={c} />;
    case 'toetsenbord': return <Toetsenbord {...p} c={c} />;
    case 'hoek': return <Hoek {...p} c={c} />;
    case 'boekkaft': return <Boekkaft {...p} c={c} />;
    case 'staafgrafiek': return <Staafgrafiek {...p} c={c} />;
    default: return null;
  }
};
