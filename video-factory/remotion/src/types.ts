// Props die build_video.py klaarzet (public/lessons/<slug>/props.json). Alle tijden zijn in beelden (30 per seconde).
import type { Vak } from './brand';

export type Component =
  | { type: 'groepjes'; groepen: number[]; weg?: number; label?: string }
  | { type: 'splitshuis'; dak: string; links: string; rechts: string }
  | { type: 'tijdlijn'; punten: string[]; onder?: string[]; markeer?: number }
  | { type: 'aarde'; stand: 'dag' | 'nacht' | 'draai' | 'ochtend'; label?: boolean }
  | { type: 'kruispunt'; jij: 'fiets' | 'auto' | 'lopen'; anderen: { van: 'links' | 'rechts' | 'boven'; soort: 'auto' | 'fiets' | 'tram' }[]; voor?: 'jij' | 'links' | 'rechts' | 'boven'; haaientanden?: boolean }
  | { type: 'straat'; stap: 'plek' | 'stop' | 'kijk' | 'over'; zebrapad?: boolean; auto?: 'links' | 'rechts'; geparkeerd?: boolean }
  | { type: 'kringloop'; stap?: number; labels?: boolean }
  | { type: 'toetsenbord'; links?: string; rechts?: string; duimen?: boolean; streepjes?: boolean; vraag?: string }
  | { type: 'staafgrafiek'; staven: { naam: string; waarde: number }[]; stap: number; markeer?: string; vraag?: string; getallen?: boolean; titel?: string }
  | { type: 'boekkaft'; titel?: string; beeld: 'kat-boom' | 'zee' | 'bos' | 'stad'; toon?: 'titel' | 'plaatje' | 'beide' }
  | { type: 'hoek'; soort: 'lijn' | 'recht'; bekend: number; toon?: boolean }
  | { type: 'munten'; munten: number[]; totaal?: boolean }
  | { type: 'kleuren'; kleuren: { woord: string; kleur: string }[] }
  | { type: 'stroomkring'; schakelaar: 'open' | 'dicht'; los?: boolean; labels?: boolean }
  | { type: 'bord'; borden: ('verbod' | 'verbod-fiets' | 'max30' | 'max50' | 'inrijverbod' | 'gebod-rechtdoor' | 'fietspad')[]; labels?: boolean }
  | { type: 'dodehoek'; voertuig?: 'vrachtwagen' | 'bus'; zones?: ('rechts' | 'rechtsvoor' | 'voor' | 'achter' | 'links')[]; fiets?: 'rechts' | 'achter-dicht' | 'veilig'; afstand?: boolean }
  | { type: 'tabel'; kop: string[]; kolommen: string[][]; pijlen?: string[] }
  | { type: 'staven'; honderdtallen?: number; tientallen: number; eenheden: number; getal?: boolean }
  | { type: 'klanken'; klanken: string[]; markeer?: number; plak?: boolean }
  | { type: 'kolom'; kolommen: string[]; rijen: string[]; teken?: string; uitkomst?: string; onthouden?: string[] }
  | { type: 'klok'; uur: number; minuut: number; van_uur?: number; van_minuut?: number; digitaal?: boolean }
  | { type: 'tijdbalk'; actief: number; label?: string }
  | { type: 'getallenlijn'; van: number; tot: number; stap: number; markeer?: number[]; sprong?: [number, number]; sprongen?: [number, number][] }
  | { type: 'breuk'; teller: number; noemer: number; vorm?: 'cirkel' | 'strook' }
  | { type: 'woorden'; zin: string; markeer?: { woord: string; soort: 'pv' | 'onderwerp' | 'signaal' | 'verwijs' | 'verwezen' | 'accent'; label?: string }[] }
  | { type: 'provincies'; markeer?: string[]; vraag?: string; namen?: boolean }
  | { type: 'kaart'; gebied: 'wereld' | 'europa' | 'nederland'; route?: [number, number][]; punten?: { naam: string; lon: number; lat: number }[]; nl?: boolean }
  | { type: 'getal'; waarde: number; voor?: string; na?: string; label?: string }
  | { type: 'keten'; stappen: string[]; kring?: boolean };

export type Kant = { kop: string; tekst: string; soort: 'fout' | 'goed' | 'neutraal' };

export type Scene = {
  id: number;
  layout: 'titel' | 'uitleg' | 'stappen' | 'vergelijk' | 'quiz' | 'samenvatting' | 'outro';
  stem: string;
  kop?: string;
  tekst?: string;
  credit?: string;
  punten?: string[];
  links?: Kant;
  rechts?: Kant;
  vraag?: string;
  opties?: string[];
  antwoord?: string;
  component?: Component;
  onthul?: Component;
  sfeer?: 'licht' | 'donker';
  // door build_video.py ingevuld
  beeld?: string | null;
  audio: string;
  audioFrames: number;
  start: number;
  duur: number;
  spreekStart: number; // beeld in de scène waarop de stem begint
  denkStart?: number; // quiz: begin denktijd
  denkFrames?: number;
  antwoordStart?: number; // quiz: beeld waarop het antwoord verschijnt
  antwoordAudio?: string;
};

export type LesProps = {
  slug: string;
  vak: Vak;
  groep: number;
  titel: string;
  sfx: boolean;
  totaal: number;
  scenes: Scene[];
};
