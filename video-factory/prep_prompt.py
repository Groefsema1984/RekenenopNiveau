#!/usr/bin/env python3
"""Maakt een kant-en-klare kopieer-prompt voor je eigen Gemini-chat (gratis, geen API).

  python3 prep_prompt.py <slug>     prompt voor lesson.json + beeldprompts van één oude film
  python3 prep_prompt.py --stijl    prompt voor 3 stijlvoorstellen (style_reference.png)

De prompt wordt ook bewaard in inbox/<slug>/prompt.txt. Plak hem in Gemini, en zet het resultaat in
inbox/<slug>/: lesson.json en de plaatjes als 03.png, 07.png ... (het nummer is de scène-id).
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

VF = pathlib.Path(__file__).resolve().parent
REPO = VF.parent
sys.path.insert(0, str(VF))
from les_model import Les  # noqa: E402

VAKNAAM = {'rekenen': 'Rekenen', 'taal': 'Taal', 'lezen': 'Begrijpend Lezen', 'engels': 'Engels', 'topo': 'Topo',
           'geschiedenis': 'Geschiedenis', 'nt': 'Natuur & Techniek', 'natuur': 'Natuur & Techniek',
           'burgerschap': 'Burgerschap', 'verkeer': 'Verkeer', 'typen': 'Typen', 'economie': 'Economie'}
VAKKLEUR = {'rekenen': '#C8651A', 'taal': '#127F76', 'lezen': '#2F6BC4', 'engels': '#6544B8', 'topo': '#9A6B00',
            'geschiedenis': '#8A4B2A', 'natuur': '#2F7D45', 'burgerschap': '#B03A48', 'verkeer': '#B73A3A', 'typen': '#B23A6E', 'economie': '#5B6B1E'}
BOILER = ('Denk even na. Meer tijd nodig?', 'Had jij het ook goed?', 'Oefen dit in de app')

STIJL = """Vlakke, rustige illustratie in de huisstijl van Op Niveau (educatieve app voor kinderen van 6 tot 12 jaar).
- Kleuren: zachte lichte ondergrond (#F5F6F9), navy #0C1D48 voor lijnen en donkere vlakken, met oranje #F28C28, geel #F7C948,
  turkoois #22B8A7 en paars #7B55D6 als accenten, plus de vakkleur {vakkleur}. Gedempte tinten, nooit fel of fluorescerend.
- Eenvoudige vormen, dunne navy contourlijnen, zachte schaduwen, rustige achtergrond met veel lucht. Eén duidelijk onderwerp.
- Vriendelijke, realistische verhoudingen; mensen divers en herkenbaar, niet karikaturaal. Bij geschiedenis: kleding, gebouwen en
  voorwerpen kloppen met de tijd.
- GEEN tekst, letters, cijfers, logo's, watermerken of emoji in het beeld.
- Liggend 16:10, minstens 1536 x 960 pixels.
- Als je style_reference.png hebt: houd precies die tekenstijl aan."""


NORMEN = (VF / 'kwaliteitsnormen.md').read_text('utf-8').strip() if (VF / 'kwaliteitsnormen.md').exists() else ''


def norm_woorden(groep: int) -> int:
    """Leesnorm KWALITEITSNORMEN-NIEUW.md: max woorden per zin."""
    return 8 if groep <= 4 else 12 if groep <= 6 else 15


def film(slug: str) -> dict:
    js = f"const F=require('./films/films.js');process.stdout.write(JSON.stringify(F.find(f=>f.id==={json.dumps(slug)})||null))"
    f = json.loads(subprocess.run(['node', '-e', js], cwd=REPO, check=True, capture_output=True, text=True).stdout)
    if not f:
        sys.exit(f'Onbekende film: {slug} (zie films/films.js)')
    return f


def voorbeeld_tekst(slug: str, vak: str, groep: int) -> str:
    """Een al goedgekeurde les (zelfde vak, dichtstbijzijnde groep) als voorbeeld: zo ziet Gemini precies wat groen is."""
    try:
        q = json.loads((VF / 'queue.json').read_text('utf-8'))['films']
    except Exception:
        return ''
    kandidaten = []
    for s, v in q.items():
        j = VF / 'inbox' / s / 'lesson.json'
        if s == slug or v.get('status') != 'approved' or not j.exists():
            continue
        les = json.loads(j.read_text('utf-8'))
        kandidaten.append((les.get('vak') != vak, abs(les.get('groep', 0) - groep), s, les))
    if not kandidaten:
        return ''
    _, _, s, les = min(kandidaten, key=lambda k: k[:3])
    return ('VOORBEELD: deze les is door de keuring goedgekeurd (ander onderwerp). Volg dezelfde opbouw, toon en kwaliteit; '
            'neem de inhoud NIET over.\n' + json.dumps(les, ensure_ascii=False) + '\n\n')


def keuring_tekst(slug: str) -> str:
    k = VF / 'inbox' / slug / 'keuring.txt'
    if not k.exists():
        return ''
    return ('EEN KEURMEESTER KEURDE DE VORIGE VERSIE AF. Los ALLE punten hieronder op:\n' + k.read_text('utf-8').strip() + '\n\n')


def schema_compact() -> str:
    s = Les.model_json_schema()
    return json.dumps(s, ensure_ascii=False, separators=(',', ':'))


def prompt(slug: str, auto: bool = False) -> str:
    f = film(slug)
    vak = f.get('vak', 'rekenen')
    vak = 'natuur' if vak == 'nt' else vak
    groep = f['groep']
    jong = groep <= 4
    sec = (60, 80) if jong else (90, 110)
    # Aoede spreekt ~13,7 tekens per seconde; pauzes, denktijd en slot nemen ~20 seconden
    tekens = (550, 800) if jong else (1100, 1350)
    norm = norm_woorden(groep)
    oud = [s['zeg'] for s in f['stappen'] if not s.get('stil') and not s['zeg'].startswith(BOILER)]
    oud_txt = '\n'.join(f'- {z}' for z in oud)
    comp = {
        'geschiedenis': 'tijdbalk (actief 1-10: 1 jagers en boeren, 2 Grieken en Romeinen, 3 monniken en ridders, 4 steden en staten, 5 ontdekkers en hervormers, 6 regenten en vorsten, 7 pruiken en revoluties, 8 burgers en stoommachines, 9 wereldoorlogen, 10 televisie en computer), getal (jaartal dat optelt), keten (oorzaak en gevolg), kaart',
        'rekenen': 'tabel (verhoudingstabel: kop = twee rijnamen, kolommen = [boven, onder], pijlen = bewerking tussen kolommen zoals ": 3" of "× 5"; ELKE les over verhoudingen of de verhoudingstabel gebruikt deze tabel), staven (rekenblokjes: tientallen = staven van tien, eenheden = losse blokjes, getal true toont het getal; ELKE les over tientallen en eenheden gebruikt deze staven), groepjes (telbare rondjes, groepen bijv. [4,3], weg = aantal eraf; voor groep 3-4), splitshuis (dak, links, rechts; "?" = leeg vakje), kolom (kolomsom of positieschema: kolommen bijv. ["H","T","E"] of ["E",",","t","h"], rijen = getallen onder elkaar, teken "+"/"-"/"×", uitkomst onder de streep, onthouden = per kolom het cijfer boven de kolom; ELKE les cijferen of komma schuiven gebruikt deze kolommen), klok (wijzerklok: uur 1-12, minuut; van_uur/van_minuut laat de wijzers draaien; digitaal true toont ook 3:15; ELKE klokles gebruikt deze klok), getallenlijn (van, tot, stap, markeer, sprong, of sprongen = lijst van sprongen na elkaar; laat ruimte na het laatste getal: tot minstens één stap verder), breuk (teller, noemer, cirkel of strook), getal, keten (rekenstappen)',
        'taal': 'klanken (hakken en plakken: klanken = hokjes naast elkaar bijv. ["r","oo","s"], markeer = index van het hokje dat oplicht, plak true = hokjes schuiven samen en het woord verschijnt; ELKE les over klanken of hakken en plakken gebruikt deze hokjes), woorden (zin met markeer: pv, onderwerp, signaal, accent), keten (stappen van een spelregel)',
        'lezen': 'woorden (soort signaal = signaalwoord; verwijs = verwijswoord, verwezen = het woord waar het naar verwijst: markeer bij verwijswoorden ALTIJD allebei), keten (tekstopbouw)',
        'topo': 'kaart (gebied wereld, europa of nederland; punten met lon/lat; route)',
        'engels': 'woorden (Engelse zin met accent), keten',
    }.get(vak, 'keten, getal, kaart, woorden')
    return f"""Je bent onderwijsontwerper voor Op Niveau, een Nederlandse oefenapp voor de basisschool. Maak van de oude uitlegvideo hieronder een nieuwe, rijkere versie met meer diepgang, maar even duidelijk.

LES
- slug: {slug}
- vak: {vak} ({VAKNAAM.get(vak, vak)})
- groep: {groep}
- titel: {f['titel']}

TEKST VAN DE OUDE VIDEO (dit moet er in elk geval weer in, de feiten mag je niet veranderen)
{oud_txt}

REGELS
1. Lengte: {sec[0]} tot {sec[1]} seconden gesproken, dus samen ongeveer {tekens[0]} tot {tekens[1]} tekens in alle "stem"-velden.
2. Schrijf in de je-vorm, met korte zinnen op het leesniveau van groep {groep} (STRENG: max {norm} woorden per zin in "stem" en "antwoord_stem"; getallen tellen als woorden; maak liever twee zinnen). Rustig en vriendelijk, niet kinderachtig.
3. Feiten moeten kloppen. Gebruik alleen gewone lesstof (canon, kerndoelen) en de feiten uit de oude video. Twijfel je, laat het weg.
4. Nooit prijzen van Op Niveau of abonnementen. Nooit het woord "hangen" of "blijven hangen": zeg "onthouden". Geen emoji.
5. In "stem" schrijf je getallen en jaartallen voluit in woorden (zestienhonderdtwee). In beeld (kop, tekst, punten, opties) gebruik je cijfers (1602).{' Engelse woorden in "stem" zet je zo: {en:apple}.' if vak == 'engels' else ''}
6. Scène 1 is layout "titel" en begint met "Hoi! Vandaag leer je ...". Eindig NIET met "Oefen dit in de app Op Niveau." (die zin komt er vanzelf bij).
7. Precies één scène met layout "quiz": een vraag in beeld, 2 tot 4 opties, één goed antwoord dat letterlijk gelijk is aan een van de opties. De "stem" van de quiz eindigt met "Denk even na." en "antwoord_stem" legt het antwoord kort uit.
8. Neem een veelgemaakte fout op als scène met layout "vergelijk" (links soort "fout", rechts soort "goed"), als die er bij deze les is.
9. Eindig met layout "samenvatting" met 3 korte punten. De quiz staat direct vóór de samenvatting.
10. Totaal 8 tot 12 scènes. Layouts: titel, uitleg, stappen, vergelijk, quiz, samenvatting.
{'11. Gebruik GEEN plaatjes en geen beeld_prompt. Geef scènes waar dat helpt een component; andere uitlegscènes worden een rustige tekstkaart.' if auto else '11. Plaatjes: kies hooguit 4 scènes'} {'' if auto else '(layout uitleg of stappen) waar een illustratie echt helpt: mensen, plekken, voorwerpen, situaties. Geef daar een beeld_prompt in het Nederlands: wat er precies te zien is. Bij rekenen, taal, tijd en kaarten gebruik je liever een component (geanimeerd, geen plaatje nodig). Een scène met component krijgt geen beeld_prompt.'}
12. Componenten voor dit vak: {comp}.
13. Zeg in "stem" alleen "kijk" of "hier zie je" als die scène een component heeft die dat ook echt laat zien. Bij rekenen in groep 3 tot en met 5 krijgt elke uitleg- en stappenscène een component.
14. Verklap het antwoord van de quiz nergens vóór de quiz (ook niet in een component of de scène ervoor). De quizvraag gaat over een ander voorbeeld dan de uitleg.
15. Gaat een scène over iets ernstigs (slavernij, oorlog, geweld, armoede), zet daar "sfeer": "donker". Alle andere scènes laat je zonder sfeer.
16. Houd je aan de maximale lengtes in het schema (kop 40 tekens, tekst 110, punten 60, vraag 90, optie 40).
17. Gaat de quiz over iets wat je moet zien (klok, grafiek, breuk, getallenlijn, groepjes), geef de quizscène dat component, zonder het antwoord erin. Noem in de stem nooit iets wat niet in beeld staat. Legt "antwoord_stem" stappen uit (bijv. sprongen op de getallenlijn), geef de quiz dan ook "onthul": hetzelfde component mét die stappen; dat verschijnt pas na het antwoord.
18. In een "vergelijk"-scène staat links (soort "fout") alleen iets wat echt fout is, en rechts (soort "goed") de juiste vorm. Kies quizopties zo dat er precies één goed is: geen twee spellingen of vormen die allebei mogen.
19. Een "keten" staat in beeld van boven naar beneden: zeg in de stem "bovenaan" en "onderaan", nooit "links" of "rechts". Is het een kringloop (water, bloed, seizoenen)? Zet dan "kring": true, dan loopt er een pijl terug naar de eerste stap.
20. "woorden": soort "signaal" alleen voor signaalwoorden; voor iets anders kies je "accent" met een eigen label (bijv. "aankondiging"). Een markering mag meer woorden zijn ("de hond").
21. Een regel in de samenvatting moet altijd kloppen, ook voor de voorbeelden in de les en de quiz. Schrijf geen "altijd", "nooit" of "alleen" als er uitzonderingen zijn.
20. Een open plek in een zin (... in beeld) zeg je in "stem" als "puntje puntje puntje". Een regel moet voor ALLE gevallen kloppen; noem anders de uitzondering. Getallen in "stem" en in beeld zijn hetzelfde getal.
19. Spelling volgens het Groene Boekje: samenstellingen aan elkaar (vraagzin, klinkerklank). Breuken in beeld als 1/4, in stem als "een vierde". Klokken: de lange wijzer staat "op de drie", zeg niet "drie uur" als je een wijzerstand bedoelt.

KWALITEITSNORMEN VAN OP NIVEAU (dezelfde normen als voor alle vragen in de apps; de film wordt hierop gekeurd)
{NORMEN}

{voorbeeld_tekst(slug, vak, groep)}{keuring_tekst(slug)}UITVOER
Geef ALLEEN geldige JSON in één codeblok, volgens dit JSON-schema (Pydantic):
{schema_compact()}

""" + ('' if auto else f"""
Daarna (na de JSON): maak de plaatjes één voor één, voor elke scène met een beeld_prompt, in deze stijl:
{STIJL.format(vakkleur=VAKKLEUR.get(vak, '#0C1D48'))}
Bewaar elk plaatje als <scène-id met twee cijfers>.png, bijvoorbeeld 03.png voor scène 3.
""")


def stijl_prompt() -> str:
    return f"""Maak 3 verschillende stijlvoorstellen voor de illustraties in de uitlegvideo's van Op Niveau. Teken telkens hetzelfde onderwerp:
"Een drukke haven van Amsterdam rond 1650 met zeilschepen, sjouwers met tonnen op de kade en pakhuizen op de achtergrond."

Voorstel 1: vlak en strak (flat vector, dunne lijnen, weinig details).
Voorstel 2: zacht en warm (lichte korrel, papierachtige textuur, iets meer detail).
Voorstel 3: speels-informatief (iets dikkere lijnen, heldere vormen, als een goede schoolplaat van nu).

Voor alle drie geldt:
{STIJL.format(vakkleur='#8A4B2A (Geschiedenis)')}
Geef bij elk voorstel in één zin wat de stijl kenmerkt."""


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    if sys.argv[1] == '--stijl':
        print(stijl_prompt())
        return 0
    slug = sys.argv[1]
    p = prompt(slug)
    d = VF / 'inbox' / slug
    d.mkdir(parents=True, exist_ok=True)
    (d / 'prompt.txt').write_text(p, 'utf-8')
    print(p)
    print(f'\n[bewaard in inbox/{slug}/prompt.txt]', file=sys.stderr)
    return 0


if __name__ == '__main__':
    sys.exit(main())
