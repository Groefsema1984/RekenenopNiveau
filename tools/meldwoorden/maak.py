#!/usr/bin/env python3
"""Maakt de witte lijst voor het getypte antwoord bij een melding (keuring 16 MG-01 t/m MG-12, privacy 19; 25-12-2026).

Uitvoer (gelijk in alle vakken en op de server):
  meldwoorden.txt (in de hoofdmap)                         -> kopie als /meldwoorden.txt in elke app
  platform/supabase/functions/_shared/meldwoorden.js       -> dezelfde tekst, gzip + base64, voor de server

Opbouw van meldwoorden.txt (één woord per regel, alles in kleine letters):
  #blok  woorden die NOOIT mee mogen (tenzij ze in de vraag of de opties staan): voornamen, woonplaatsen,
         straatnamen, en een stoplijst (contact, social, school, familie, 'ik', 'mijn')
  #nl    Nederlandse woorden: OpenTaal, alleen de regels die al in kleine letters staan (nooit hoofdletterongevoelig
         zoeken, MG-12), plus woorden uit de lesstof van de vakken die in OpenTaal alleen met een hoofdletter staan
         (Romeinen, Grieken) en geen naam of plaats zijn
  #en    Engelse woorden (alleen voor Engels op Niveau)

Gebruik:
  python3 tools/meldwoorden/maak.py                      # opnieuw maken uit bron/
  python3 tools/meldwoorden/maak.py --vakken a.txt b.txt # eerst bron/vakwoorden.txt opnieuw maken uit lesstof
"""
import base64, gzip, json, os, re, sys

HIER = os.path.dirname(os.path.abspath(__file__))
BRON = os.path.join(HIER, 'bron')
ROOT = os.path.dirname(os.path.dirname(HIER))
WOORD = re.compile(r"[a-zà-öø-ÿ][a-zà-öø-ÿ'-]*")
KAP = re.compile(r"[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'-]+")
STRAAT = re.compile(r"(straat|laan|weg|plein|singel|dreef|gracht|kade|steeg|wal|dijk|park)$")

# Stoplijst (MG-04, MG-05, MG-06 en de invoerset van 16): nooit mee, ook niet als gewoon woord.
STOP = """
at punt dot apenstaartje gmail hotmail outlook live icloud yahoo mail email e-mail
insta instagram tiktok snap snapchat discord roblox ig whatsapp app youtube facebook fb twitter
telefoon telefoonnummer mobiel nummer bel bellen adres postcode huisnummer straat
school basisschool obs cbs pcbs groep klas juf juffrouw meester
mama papa mam pap oma opa broer broertje zus zusje zussen broers familie fam
heet heten naam woon woont wonen
groetjes groet liefs hoi hallo doei dag xx xxx xoxo
ik mijn mij me volg volgen account
com nl www http https org net be eu io ly
kerkuil
""".split()
# 'kerkuil': de naam van de pilotschool. Staat het woord in de vraag (een vraag over uilen), dan mag het wel.

# Voornamen die OOK een gewoon woord zijn en dus niet geblokkeerd worden (handmatig nagekeken, 25-12-2026).
# Alles wat hier niet staat en op de voornamenlijst staat, blijft geblokkeerd (roos, fleur, bram, iris, storm, ...).
GEWOON = set("""
adel adem alleen angel april art aster aura aurora bel bent berk bes bobine brandy bunny calypso camel candy
christen collie cookie daisy dahlia de dode doe door ebbe emir fan fancy faun fee frank free gates gay gene
gipsy glad gray gust happy harmonie harmony helder helen hope hortensia jade jet job joke juli junior kas kat
kelvin kip kit koren kristal largo lark lente lias lieve linde lira lot lucky madelief mag marine mei melodie
merci min mirre missie morgen muffin nanny nat nette ode page patience pen per pet petunia pier pol poppy raven
ree rein rim ros rover row roze ruby rune sari scout serene sharia shell sherry siena staf star sultan tarra
teddy tiara tilde tinne toon trui val vale van velvet viola violet wies winter wolf zander
""".split())

VOLK = re.compile(r"(ers|se|isch|ische|aan|anen|aans|aanse|ees|ezen|ese|iër|iërs|naren)$")
NIET_VAK = set("hitlers vitesse wessanen graafsebaan kerkakkers raatakkers middelbeers westelbeers oostelbeers".split())
VOLKEN = set("romeinen grieken kelten germanen bataven vikingen noormannen saksen ieren vlamingen spanjaarden friezen franken".split())

HOUD_PLAATS = set("""heide veen sluis dijken enter made waal herten linde linden meeuwen spier wier winde putten beek baars horn
lies balk graft grave rijen spui reek noorden zeeland marken""".split())

TEL_NL = set("""nul één twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien
zeventien achttien negentien twintig dertig veertig vijftig zestig zeventig tachtig negentig honderd duizend miljoen
zero two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen
eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million""".split())


def lees(naam):
    p = os.path.join(BRON, naam)
    o = gzip.open(p, 'rt', encoding='utf-8') if naam.endswith('.gz') else open(p, encoding='utf-8')
    with o as f:
        return f.read().split('\n')


def opentaal():
    alles = lees('opentaal-wordlist.txt.gz')
    klein = {w for w in alles if WOORD.fullmatch(w)}
    kap = {w for w in alles if KAP.fullmatch(w)}
    return klein, kap


def vakwoorden(paden, klein, kap, blok):
    """Woorden uit de lesstof die in OpenTaal alleen met hoofdletter staan (Romeinen) en geen naam of plaats zijn."""
    fam = {x.split(',')[0].strip().lower() for x in lees('familienamen.txt.gz') if x.strip()}
    gezien = set()
    for p in paden:
        with open(p, encoding='utf-8', errors='ignore') as f:
            for t in re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ'-]+", f.read()):
                gezien.add(t.lower())
    # alleen bijvoeglijke naamwoorden en namen van volken (Romeinse, Romeinen, Brabanders): geen plaatsen of personen
    uit = sorted(w for w in gezien if WOORD.fullmatch(w) and w not in klein and (w[0].upper() + w[1:]) in kap
                 and w not in blok and w not in fam and not STRAAT.search(w) and len(w) >= 5
                 and (VOLK.search(w) or w in VOLKEN) and w not in NIET_VAK)
    with open(os.path.join(BRON, 'vakwoorden.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(uit) + '\n')
    print('vakwoorden:', len(uit))


def main():
    klein, kap = opentaal()
    voornamen = {w for w in lees('voornamen-zxcvbn.txt') if w} | {w for w in lees('voornamen-extra.txt') if w and not w.startswith('#')}
    # woonplaatsen: allemaal geblokkeerd, behalve als de naam ook een veelgebruikt woord is (een, best, oranje, dieren:
    # top 10.000 van de woordfrequentielijst) of een vakwoord uit HOUD_PLAATS (heide, veen, sluis)
    vaak = set(json.load(open(os.path.join(BRON, 'veelgebruikt-zxcvbn-nl.json'), encoding='utf-8'))[:10000])
    plaatsen = {w.lower() for w in lees('bag-woonplaatsen.txt') if w and ' ' not in w}
    plaatsen = {w for w in plaatsen if not (w in klein and (w in vaak or w in HOUD_PLAATS))}
    # straatnamen: in OpenTaal met hoofdletter (Kerkstraat, Lindelaan, Dorpsweg) en met een straat-uitgang
    straten = {w.lower() for w in kap if STRAAT.search(w.lower())}
    blok = set(STOP) | (voornamen - GEWOON) | plaatsen | straten
    if '--vakken' in sys.argv:
        vakwoorden(sys.argv[sys.argv.index('--vakken') + 1:], klein, kap, blok)
    vak = {w for w in lees('vakwoorden.txt') if w}
    nl = sorted((klein | vak) - blok - TEL_NL)
    en = sorted({w for w in (x.strip() for x in lees('engels-word-list.txt.gz')) if WOORD.fullmatch(w)} - blok - TEL_NL - set(nl))
    tekst = '#meldwoorden 1\n#blok\n' + '\n'.join(sorted(blok)) + '\n#nl\n' + '\n'.join(nl) + '\n#en\n' + '\n'.join(en) + '\n'
    with open(os.path.join(ROOT, 'meldwoorden.txt'), 'w', encoding='utf-8') as f:
        f.write(tekst)
    gz = gzip.compress(tekst.encode('utf-8'), 9, mtime=0)
    b64 = base64.b64encode(gz).decode('ascii')
    js = ('// GEMAAKT door tools/meldwoorden/maak.py: niet met de hand wijzigen.\n'
          '// Witte lijst voor het getypte antwoord bij een melding (gzip + base64 van meldwoorden.txt).\n'
          'export const MELDWOORDEN_GZ = "' + b64 + '";\n')
    with open(os.path.join(ROOT, 'platform', 'supabase', 'functions', '_shared', 'meldwoorden.js'), 'w') as f:
        f.write(js)
    print('blok', len(blok), 'nl', len(nl), 'en', len(en), 'txt', len(tekst), 'gz', len(gz))


if __name__ == '__main__':
    main()
