"""Schema van lesson.json (Pydantic). Wordt gebruikt door build_video.py en prep_prompt.py."""
from __future__ import annotations

import re
from typing import Annotated, Literal, Optional, Union

from pydantic import field_validator, BaseModel, ConfigDict, Field, model_validator

Vak = Literal['rekenen', 'taal', 'lezen', 'engels', 'topo', 'geschiedenis', 'natuur', 'burgerschap', 'verkeer', 'typen', 'economie']
Layout = Literal['titel', 'uitleg', 'stappen', 'vergelijk', 'quiz', 'samenvatting']

# Vaste regels Op Niveau: nooit "hangen" (altijd "onthouden"), geen emoji. Prijzen van Op Niveau staan in de prompt (euro's in rekensommen mogen wel).
VERBODEN = [
    (re.compile(r'hang|hing', re.I), 'gebruik "onthouden", nooit "hangen"'),
    (re.compile(r'[\U0001F300-\U0001FAFF\u2600-\u27BF]'), 'geen emoji'),
]


class Streng(BaseModel):
    model_config = ConfigDict(extra='forbid')


class Tijdbalk(Streng):
    type: Literal['tijdbalk']
    actief: int = Field(ge=1, le=10, description='tijdvak 1-10')
    label: Optional[str] = Field(None, max_length=40)


class Getallenlijn(Streng):
    type: Literal['getallenlijn']
    van: float
    tot: float
    stap: float = Field(gt=0)
    markeer: list[float] = []
    sprong: Optional[tuple[float, float]] = None
    sprongen: list[tuple[float, float]] = Field(default_factory=list, max_length=3, description='meerdere sprongen na elkaar, bijv. [[43,73],[73,78]]')

    @model_validator(mode='after')
    def _bereik(self):
        if self.tot <= self.van:
            raise ValueError('tot moet groter zijn dan van')
        if (self.tot - self.van) / self.stap > 60:
            raise ValueError('te veel streepjes (max 60)')
        return self


class Breuk(Streng):
    type: Literal['breuk']
    teller: int = Field(ge=0, le=24)
    noemer: int = Field(ge=1, le=24)
    vorm: Literal['cirkel', 'strook'] = 'cirkel'


class Markering(Streng):
    woord: str
    soort: Literal['pv', 'onderwerp', 'signaal', 'verwijs', 'verwezen', 'accent']
    label: Optional[str] = Field(None, max_length=24)


class Woorden(Streng):
    type: Literal['woorden']
    zin: str = Field(max_length=90)
    markeer: list[Markering] = []


class Punt(Streng):
    naam: str = Field(max_length=28)
    lon: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-90, le=90)


class Kaart(Streng):
    type: Literal['kaart']
    gebied: Literal['wereld', 'europa', 'nederland']
    route: list[tuple[float, float]] = []
    punten: list[Punt] = []
    nl: Optional[bool] = Field(None, description='false: Nederland niet inkleuren (als de les niet over Nederland gaat)')


PROVINCIES = ('Groningen', 'Friesland', 'Drenthe', 'Overijssel', 'Flevoland', 'Gelderland', 'Utrecht',
              'Noord-Holland', 'Zuid-Holland', 'Zeeland', 'Noord-Brabant', 'Limburg')


class Provincies(Streng):
    type: Literal['provincies']
    markeer: list[Literal[PROVINCIES]] = Field([], description='provincies die oplichten, met naam (echte provinciekaart)')
    vraag: Optional[Literal[PROVINCIES]] = Field(None, description='deze provincie krijgt een vraagteken (quiz)')
    namen: Optional[bool] = None


class Getal(Streng):
    type: Literal['getal']
    waarde: float
    voor: Optional[str] = Field(None, max_length=6, description="tekst vóór het getal, bijv. '€'; geen cijfers")
    na: Optional[str] = Field(None, max_length=10, description="eenheid achter het getal, bijv. '%' of 'cm'; geen cijfers")
    label: Optional[str] = Field(None, max_length=50)

    @model_validator(mode='after')
    def _geen_cijfers(self):
        for veld in (self.voor, self.na):
            if veld and re.search(r'\d', veld):
                raise ValueError('getal: "voor" en "na" zijn alleen een teken of eenheid, zonder cijfers. Eén getal per component.')
        return self


class Keten(Streng):
    type: Literal['keten']
    stappen: list[Annotated[str, Field(max_length=32)]] = Field(min_length=2, max_length=4)
    kring: bool = Field(False, description='true bij een kringloop: pijl van de laatste stap terug naar de eerste')


class Groepjes(Streng):
    type: Literal['groepjes']
    groepen: list[int] = Field(min_length=1, max_length=4, description='aantallen rondjes per groepje, samen hooguit 20')
    weg: Optional[int] = Field(None, ge=1, le=20, description='aantal rondjes dat eraf gaat (doorgestreept)')
    label: Optional[str] = Field(None, max_length=30)

    @model_validator(mode='after')
    def _max(self):
        if sum(self.groepen) > 20 or min(self.groepen) < 0:
            raise ValueError('groepjes: samen hooguit 20 rondjes')
        if self.weg and self.weg > sum(self.groepen):
            raise ValueError('groepjes: weg is groter dan het aantal rondjes')
        return self


class Splitshuis(Streng):
    type: Literal['splitshuis']
    dak: str = Field(max_length=4)
    links: str = Field(max_length=4)
    rechts: str = Field(max_length=4)


class Tabel(Streng):
    type: Literal['tabel']
    kop: list[Annotated[str, Field(max_length=10)]] = Field(min_length=2, max_length=2, description="namen van de twee rijen, bijv. ['pakken','euro']")
    kolommen: list[list[Annotated[str, Field(max_length=6)]]] = Field(min_length=2, max_length=5, description="per kolom [boven, onder]; '?' = onbekend")
    pijlen: Optional[list[str]] = Field(None, description="bewerking tussen kolom i en i+1, bijv. [': 3', '× 5']; '' = geen pijl")

    @model_validator(mode='after')
    def _ok(self):
        if any(len(k) != 2 for k in self.kolommen):
            raise ValueError('tabel: elke kolom heeft precies twee vakjes [boven, onder]')
        if self.pijlen is not None and len(self.pijlen) > len(self.kolommen) - 1:
            raise ValueError('tabel: er zijn hooguit evenveel pijlen als kolommen min één')
        if self.pijlen and any(len(p) > 8 for p in self.pijlen):
            raise ValueError('tabel: een pijl is kort, bijv. ": 3" of "× 5"')
        return self


class Staven(Streng):
    type: Literal['staven']
    honderdtallen: Optional[int] = Field(None, ge=0, le=4, description='aantal plakken van honderd')
    tientallen: int = Field(ge=0, le=9, description='aantal staven van tien blokjes')
    eenheden: int = Field(ge=0, le=9, description='aantal losse blokjes')
    getal: Optional[bool] = Field(None, description='true: het getal verschijnt eronder (nooit in de quiz)')


class Klanken(Streng):
    type: Literal['klanken']
    klanken: list[Annotated[str, Field(min_length=1, max_length=4)]] = Field(min_length=2, max_length=7,
        description="de klanken van één woord, links naar rechts, bijv. ['r','oo','s']")
    markeer: Optional[int] = Field(None, ge=0, description='index van het hokje dat oplicht (0 = eerste)')
    plak: Optional[bool] = Field(None, description='true: hokjes schuiven tegen elkaar en het woord verschijnt')

    @model_validator(mode='after')
    def _ok(self):
        if self.markeer is not None and self.markeer >= len(self.klanken):
            raise ValueError('klanken: markeer wijst naar een hokje dat niet bestaat')
        if any(' ' in k for k in self.klanken):
            raise ValueError('klanken: één klank per hokje, zonder spaties')
        return self


class Kolom(Streng):
    type: Literal['kolom']
    kolommen: list[Annotated[str, Field(max_length=3)]] = Field(min_length=2, max_length=8,
        description="kolomkoppen van links naar rechts, bijv. ['H','T','E'] of ['T','E',',','t','h']")
    rijen: list[Annotated[str, Field(max_length=9)]] = Field(default_factory=list, max_length=3, description="getallen onder elkaar, bijv. ['236','159'] of ['3,45']; leeg = alleen de kolomkoppen")
    teken: Optional[Literal['+', '-', '×']] = None
    uitkomst: Optional[str] = Field(None, max_length=9)
    onthouden: Optional[list[str]] = Field(None, description="per kolom het cijfer dat je onthoudt ('' = niets), even lang als kolommen")

    @model_validator(mode='after')
    def _past(self):
        ko = self.kolommen
        ki = ko.index(',') if ',' in ko else -1
        ei = ko.index('E') if 'E' in ko else (ki - 1 if ki >= 0 else len(ko) - 1)
        for g in self.rijen + ([self.uitkomst] if self.uitkomst else []):
            if not re.fullmatch(r'\d+(,\d+)?', g):
                raise ValueError(f'kolom: "{g}" is geen getal (alleen cijfers en hooguit één komma)')
            heel, _, deel = g.partition(',')
            if len(heel) > ei + 1 or (deel and (ki < 0 or len(deel) > len(ko) - ki - 1)):
                raise ValueError(f'kolom: "{g}" past niet in de kolommen {ko}')
        if self.onthouden is not None and len(self.onthouden) != len(ko):
            raise ValueError('kolom: onthouden moet even lang zijn als kolommen')
        if self.teken and len(self.rijen) < 2:
            raise ValueError('kolom: een teken hoort bij minstens twee rijen')
        return self


class Klok(Streng):
    type: Literal['klok']
    uur: int = Field(ge=1, le=12)
    minuut: int = Field(ge=0, le=59)
    van_uur: Optional[int] = Field(None, ge=1, le=12)
    van_minuut: Optional[int] = Field(None, ge=0, le=59)
    digitaal: Optional[bool] = None


class Tijdlijn(Streng):
    type: Literal['tijdlijn']
    punten: list[Annotated[str, Field(max_length=24)]] = Field(min_length=2, max_length=5, description='gebeurtenissen van vroeg naar laat')
    onder: Optional[list[Annotated[str, Field(max_length=20)]]] = Field(None, description='korte tekst onder elk punt, bijv. een leeftijd of jaartal')
    markeer: Optional[int] = Field(None, ge=1, le=5)


class Aarde(Streng):
    type: Literal['aarde']
    stand: Literal['dag', 'nacht', 'draai', 'ochtend'] = Field(description="waar Nederland staat: lichte kant, donkere kant, 'draai' (dag wordt nacht) of 'ochtend' (nacht wordt weer dag)")
    label: Optional[bool] = None


class Weg(Streng):
    van: Literal['links', 'rechts', 'boven']
    soort: Literal['auto', 'fiets', 'tram']


class Kruispunt(Streng):
    type: Literal['kruispunt']
    jij: Literal['fiets', 'auto', 'lopen'] = 'fiets'
    anderen: list[Weg] = Field(min_length=1, max_length=3)
    voor: Optional[Literal['jij', 'links', 'rechts', 'boven']] = Field(None, description='wie er eerst mag; die rijdt als eerste (niet in de quiz)')
    haaientanden: Optional[bool] = None


class Straat(Streng):
    type: Literal['straat']
    stap: Literal['plek', 'stop', 'kijk', 'over']
    zebrapad: Optional[bool] = None
    auto: Optional[Literal['links', 'rechts']] = None
    geparkeerd: Optional[bool] = None


class Kringloop(Streng):
    type: Literal['kringloop']
    stap: Optional[int] = Field(None, ge=1, le=4, description='1 verdampen, 2 condenseren, 3 neerslag, 4 rivier naar zee; leeg = alles na elkaar')
    labels: Optional[bool] = None


class Toetsenbord(Streng):
    type: Literal['toetsenbord']
    links: Optional[str] = Field(None, max_length=12, description='toetsen die oplichten voor de linkerhand, bijv. asdf')
    rechts: Optional[str] = Field(None, max_length=12, description='toetsen voor de rechterhand, bijv. jkl;')
    duimen: Optional[bool] = None
    streepjes: Optional[bool] = None
    vraag: Optional[str] = Field(None, max_length=1, description='deze toets krijgt een vraagteken (quiz)')


class Staaf(Streng):
    naam: str = Field(max_length=14)
    waarde: int = Field(ge=0, le=100)


class Staafgrafiek(Streng):
    type: Literal['staafgrafiek']
    staven: list[Staaf] = Field(..., min_length=2, max_length=5)
    stap: int = Field(..., gt=0, description='afstand tussen de streepjes op de as')
    markeer: Optional[str] = Field(None, description='naam van de staaf die oplicht')
    vraag: Optional[str] = Field(None, description='naam van de staaf waarvan het getal verborgen blijft (quiz)')
    getallen: Optional[bool] = Field(None, description='true: het getal staat boven elke staaf')
    titel: Optional[str] = Field(None, max_length=34, description='wat de staven tellen, met eenheid (bijv. "bakjes aardbeien (x 1000)")')


class Boekkaft(Streng):
    type: Literal['boekkaft']
    titel: Optional[str] = Field(None, max_length=30)
    beeld: Literal['kat-boom', 'zee', 'bos', 'stad']
    toon: Optional[Literal['titel', 'plaatje', 'beide']] = None


class Hoek(Streng):
    type: Literal['hoek']
    soort: Literal['lijn', 'recht']
    bekend: int = Field(..., gt=0, lt=180)
    toon: Optional[bool] = None


class Munten(Streng):
    type: Literal['munten']
    munten: list[float] = Field(..., min_length=1, max_length=6, description='echte euromunten: 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01')
    totaal: Optional[bool] = None

    @field_validator('munten')
    @classmethod
    def _echt(cls, v):
        for m in v:
            if m not in (2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01):
                raise ValueError(f'{m} is geen euromunt')
        return v


class Kleur(Streng):
    woord: str = Field(max_length=16)
    kleur: Literal['rood', 'blauw', 'geel', 'groen', 'zwart', 'wit', 'oranje', 'paars', 'roze', 'bruin', 'grijs']


class Kleuren(Streng):
    type: Literal['kleuren']
    kleuren: list[Kleur] = Field(..., min_length=1, max_length=4, description='kleurvlak met het woord eronder')


class Stroomkring(Streng):
    type: Literal['stroomkring']
    schakelaar: Literal['open', 'dicht']
    los: Optional[bool] = None
    labels: Optional[bool] = None


class DodeHoek(Streng):
    type: Literal['dodehoek']
    voertuig: Optional[Literal['vrachtwagen', 'bus']] = None
    zones: Optional[list[Literal['rechts', 'rechtsvoor', 'voor', 'achter', 'links']]] = None
    fiets: Optional[Literal['rechts', 'achter-dicht', 'veilig']] = None
    afstand: Optional[bool] = None


class Bord(Streng):
    type: Literal['bord']
    borden: list[Literal['verbod', 'verbod-fiets', 'max30', 'max50', 'inrijverbod', 'gebod-rechtdoor', 'fietspad']] = Field(..., min_length=1, max_length=3)
    labels: Optional[bool] = None


Component = Annotated[Union[Kleuren, Bord, Provincies, Staafgrafiek, Boekkaft, Toetsenbord, Hoek, Munten, Stroomkring, DodeHoek, Tijdbalk, Tijdlijn, Aarde, Kruispunt, Straat, Kringloop, Getallenlijn, Breuk, Woorden, Kaart, Getal, Keten, Groepjes, Splitshuis, Kolom, Klanken, Staven, Tabel, Klok], Field(discriminator='type')]


class Kant(Streng):
    kop: str = Field(max_length=24)
    tekst: str = Field(max_length=90)
    soort: Literal['fout', 'goed', 'neutraal'] = 'neutraal'


class Scene(Streng):
    id: int = Field(ge=1, le=20)
    layout: Layout
    stem: str = Field(min_length=3, max_length=600, description='wat Aoede zegt; getallen en jaartallen voluit in woorden')
    kop: Optional[str] = Field(None, max_length=40)
    tekst: Optional[str] = Field(None, max_length=110)
    credit: Optional[str] = Field(None, max_length=140, description='bij een foto van Wikimedia Commons e.d.: maker en licentie, klein op het beeld')
    punten: Optional[list[Annotated[str, Field(max_length=60)]]] = Field(None, max_length=4)
    links: Optional[Kant] = None
    rechts: Optional[Kant] = None
    vraag: Optional[str] = Field(None, max_length=90)
    opties: Optional[list[Annotated[str, Field(max_length=40)]]] = Field(None, min_length=2, max_length=4)
    antwoord: Optional[str] = Field(None, max_length=60)
    antwoord_stem: Optional[str] = Field(None, max_length=300)
    verberg: Optional[list[Annotated[str, Field(max_length=30)]]] = Field(None, max_length=4, description='alleen bij quiz: woorden die in de ondertitel van de vraag als ... staan (luisterquiz: het kind moet het woord horen, niet lezen)')
    component: Optional[Component] = None
    onthul: Optional[Component] = Field(None, description='alleen bij quiz: beeld na het antwoord, bijv. de getallenlijn mét sprongen')
    sfeer: Literal['licht', 'donker'] = Field('licht', description="'donker' alleen voor ernstige onderwerpen (bijv. slavernij, oorlog)")
    beeld_prompt: Optional[str] = Field(None, max_length=900, description='alleen voor de maker; build negeert dit')

    @model_validator(mode='after')
    def _per_layout(self):
        L = self.layout
        if L == 'quiz':
            for veld in ('vraag', 'antwoord', 'antwoord_stem'):
                if not getattr(self, veld):
                    raise ValueError(f'scène {self.id}: quiz mist "{veld}"')
            if self.opties and self.antwoord not in self.opties:
                raise ValueError(f'scène {self.id}: antwoord staat niet letterlijk tussen de opties')
        if L in ('stappen', 'samenvatting') and not self.punten:
            raise ValueError(f'scène {self.id}: {L} heeft "punten" nodig')
        if L == 'vergelijk' and not (self.links and self.rechts):
            raise ValueError(f'scène {self.id}: vergelijk heeft "links" en "rechts" nodig')
        if L == 'uitleg' and not (self.kop or self.tekst):
            raise ValueError(f'scène {self.id}: uitleg heeft "kop" of "tekst" nodig')
        return self


class Les(Streng):
    slug: str = Field(pattern=r'^[a-z0-9]+(-[a-z0-9]+)*$')
    vak: Vak
    groep: int = Field(ge=1, le=17)
    titel: str = Field(max_length=40)
    leerdoel: Optional[str] = Field(None, max_length=200)
    soort: Literal['uitleg', 'kijk'] = Field('uitleg', description='kijk = kort kijkfilmpje (20-40 s) zonder quiz; de app stelt de vraag erna')
    scenes: list[Scene] = Field(min_length=2, max_length=16)

    @model_validator(mode='after')
    def _geheel(self):
        ids = [s.id for s in self.scenes]
        if ids != list(range(1, len(ids) + 1)):
            raise ValueError('scène-id\'s moeten 1, 2, 3 ... zijn, op volgorde')
        if self.scenes[0].layout != 'titel':
            raise ValueError('scène 1 moet layout "titel" hebben')
        if self.soort == 'kijk':
            if any(s.layout in ('quiz', 'samenvatting') for s in self.scenes):
                raise ValueError('een kijkfilm heeft geen quiz of samenvatting: de app stelt de vraag erna')
        else:
            if len(self.scenes) < 3:
                raise ValueError('een uitlegfilm heeft minstens 3 scènes')
            if sum(s.layout == 'quiz' for s in self.scenes) < 1:
                raise ValueError('er moet minstens één quizscène zijn')
        if any(s.layout == 'titel' for s in self.scenes[1:]):
            raise ValueError('alleen scène 1 is een titel')
        for s in self.scenes:
            for veld, waarde in s.model_dump(exclude={'beeld_prompt'}).items():
                tekst = str(waarde)
                for patroon, uitleg in VERBODEN:
                    if waarde and patroon.search(tekst):
                        raise ValueError(f'scène {s.id}, veld {veld}: {uitleg}')
            if re.search(r'oefen dit in de app', s.stem, re.I):
                raise ValueError(f'scène {s.id}: de slotzin "Oefen dit in de app Op Niveau." komt er vanzelf bij; laat hem weg')
        return self
