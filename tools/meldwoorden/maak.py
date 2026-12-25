#!/usr/bin/env python3
"""Maakt per vak de witte lijst voor het getypte antwoord bij een melding (ronde 3, keuring 16 + privacy 19, 25-12-2026).

Ronde 3: de witte lijst is ALLEEN de woordenschat van het vak zelf. Een woord mag mee als het in de lesstof van dat vak
staat (vragen, opties, alternatieven, uitleg, lessen, begrippen), of een gewone vorm daarvan is (meervoud, verkleinwoord,
werkwoordsvorm, die rekent meldGegeven terug naar het woord). Geen algemene woordenlijst meer: een naam staat bijna nooit in de lesstof, lampje wel.

Regels:
  - alleen woorden die in de lesstof met een kleine letter voorkomen (een naam of plaats staat er met een hoofdletter);
  - Geschiedenis en Verkeer: ook geen woord dat midden in een zin met een hoofdletter staat (Willem, Alkmaar), zelfs als
    het ergens anders klein staat;
  - een voornaam of woonplaats (bron/voornamen-*.txt, bron/bag-woonplaatsen.txt) mag alleen als hij klein in een zin van de
    lesstof staat (een woonplaats bovendien niet vaker met een hoofdletter), nooit via een vorm of samenstelling;
  - de stoplijst (contact, social, school, familie, 'ik', 'mijn') en telwoorden mogen nooit, tenzij ze in de vraag of
    de opties van die melding staan (dat controleert meldGegeven).

Uitvoer:
  <repo van het vak>/meldwoorden.txt                       -> de app laadt hem (relatief pad) pas bij een melding
  platform/supabase/functions/_shared/meldwoorden.js       -> alle vakken, gzip + base64, voor de server

Gebruik (paden naar de repo's van de vakken):
  python3 tools/meldwoorden/maak.py rekenen=. taal=../taalopniveua engels=../engelsopniveau natuur=../natuurentechniekopniveau \\
      burgerschap=../burgerschapopniveau geschiedenis=../geschiedenisopniveau verkeer=../verkeeropniveau
"""
import base64, glob, gzip, json, os, re, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
WOORD = re.compile(r"[a-zà-öø-ÿ][a-zà-öø-ÿ'-]*[a-zà-öø-ÿ]|[a-zà-öø-ÿ]{2}")
TOKEN = re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]*")
# een woord met een hoofdletter midden in een zin: na een woord met een kleine letter of een komma en een spatie
MIDDEN = re.compile(r"(?:[a-zà-öø-ÿ,;:]) ([A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'-]+)")
TEKST = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`")

# Welke bestanden zijn lesstof (per repo, relatief). Code zelf telt niet mee: alleen de teksten tussen aanhalingstekens.
LESSTOF = ['src/**/*.js', 'src/**/*.json', 'begrippen/**/*.json', 'regio/**/*.js', 'film/films.js']
NIET = re.compile(r"(^|/)(app\.[0-9a-f]+\.js|sw\.js|vendor|.*\.min\.js|jsqr.*)$")
NAMEN_WEG = {'geschiedenis', 'verkeer'}
ENGELS = {'engels'}
VOLKEN = set('romeinen grieken kelten germanen bataven vikingen noormannen saksen ieren vlamingen spanjaarden friezen franken egyptenaren'.split())

# Stoplijst: nooit mee, behalve als het woord in de vraag of de opties staat.
STOP = """
at punt dot apenstaartje gmail hotmail outlook live icloud yahoo mail email e-mail
insta instagram tiktok snap snapchat discord roblox ig whatsapp app youtube facebook fb twitter
telefoon telefoonnummer mobiel nummer bel bellen adres postcode huisnummer straat
school basisschool obs cbs pcbs groep klas juf juffrouw meester
mama papa mam pap oma opa broer broertje zus zusje zussen broers familie fam
heet heten naam woon woont wonen
groetjes groet liefs hoi hallo doei xx xxx xoxo
ik mijn mij me volg volgen account
com nl www http https org net be eu io ly
kerkuil kerkuilen
vriend vriendje vriendin vriendinnetje oom tante neef nicht meneer mevrouw
directeur gebruikersnaam wachtwoord inlog
telegram mailtje mailen mailtjes whatsappen whatsappje appen appje appjes sms smsje smsen chatten chat followen volger volgers
vlogger vloggen vlog vlogs youtuber streamer gamer gamertag
""".split()
TEL = set("""nul één een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien
zeventien achttien negentien twintig dertig veertig vijftig zestig zeventig tachtig negentig honderd duizend miljoen
zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen
eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million""".split()) - {'een', 'one'}

def lees_namen():
    uit = set()
    for n in ('voornamen-zxcvbn.txt', 'voornamen-extra.txt'):
        with open(os.path.join(HIER, 'bron', n), encoding='utf-8') as f:
            uit |= {r.strip().lower() for r in f if r.strip() and not r.startswith('#')}
    return {w for w in uit if WOORD.fullmatch(w)}


NAMEN = lees_namen()
# woonplaatsen (BAG): ook alleen als het woord zelf in de lesstof staat (bergen, made), nooit via een samenstelling (koedijk)
with open(os.path.join(HIER, 'bron', 'bag-woonplaatsen.txt'), encoding='utf-8') as f:
    PLAATSEN = {r.strip().lower() for r in f if r.strip() and ' ' not in r.strip()}
PLAATSEN = {w for w in PLAATSEN if WOORD.fullmatch(w)}


CODE = re.compile(r'\bfunction\b|=>|\)\s*\{|;\s*\n|\b(const|let|var|return)\s|\.replace\(|\bif\s*\(')


def lesstof(repo):
    paden = set()
    for patroon in LESSTOF:
        paden |= {p for p in glob.glob(os.path.join(repo, patroon), recursive=True) if os.path.isfile(p)}
    teksten = []
    for p in sorted(paden):
        if NIET.search(os.path.relpath(p, repo).replace(os.sep, '/')):
            continue
        with open(p, encoding='utf-8', errors='ignore') as f:
            inhoud = f.read()
        if p.endswith('.json'):
            # elke tekst in de JSON los (anders telt het hele bestand als één zin)
            teksten += [a.encode('utf-8', 'ignore').decode('unicode_escape', 'ignore') if '\\u' in a else a for a in re.findall(r'"((?:[^"\\\n]|\\.)*)"', inhoud)]
        else:
            # een "tekst" die eigenlijk code is (de tekstzoeker raakte de weg kwijt op een vreemd aanhalingsteken) telt niet
            teksten += [t for t in (a or b or c for a, b, c in TEKST.findall(inhoud)) if not CODE.search(t)]
    return teksten


def vaklijst(app, repo):
    klein, hoofd, inzin = {}, {}, {}
    for t in lesstof(repo):
        t = re.sub(r"https?://\S+|www\.\S+|\S+@\S+", ' ', t)   # adressen van bronnen tellen niet als lesstof
        t = re.sub(r"<[^>]+>|\$\{[^}]*\}|\\[nt]", ' ', t)
        tok = TOKEN.findall(t)
        if len(tok) >= 3:
            for k in {x.strip("'-") for x in tok if x == x.lower()}:
                inzin[k] = inzin.get(k, 0) + 1
        for x in tok:
            if x == x.lower():   # helemaal klein: geen naam en geen code (#hId, innerHTML)
                k = x.strip("'-"); klein[k] = klein.get(k, 0) + 1
        for x in MIDDEN.findall(t):
            k = x.lower().strip("'-"); hoofd[k] = hoofd.get(k, 0) + 1
    basis = {w for w in klein if WOORD.fullmatch(w)}
    if app in NAMEN_WEG:
        # een woord dat midden in een zin vaker met een hoofdletter staat dan klein (Willem, Alkmaar), mag niet mee;
        # volken (Romeinen, Vikingen) wel
        basis = {w for w in basis if hoofd.get(w, 0) <= klein.get(w, 0)} | {w for w in VOLKEN if w in hoofd}
    # een voornaam of woonplaats telt alleen als hij klein in echte zinnen staat (niet als los woordje in code: 'daan')
    # en een woonplaats ook niet als hij vaker met een hoofdletter staat (Alkmaar) dan klein (bergen)
    basis = {w for w in basis if w not in NAMEN and w not in PLAATSEN or inzin.get(w, 0) >= 1 and (w not in PLAATSEN or hoofd.get(w, 0) <= klein.get(w, 0))}
    # alleen de woorden zelf: de vormen (meervoud, verkleinwoord, werkwoord) rekent meldGegeven terug naar dit woord
    return sorted(basis - set(STOP) - TEL)


def main():
    vakken = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
    if not vakken:
        print(__doc__)
        sys.exit(1)
    gz = {}
    for app, repo in sorted(vakken.items()):
        woorden = vaklijst(app, repo)
        # #naam: voornamen. Zo'n woord mag alleen mee als het zelf in de lesstof staat, nooit via een vorm (hidde -> hid)
        namen = sorted((NAMEN | PLAATSEN) - set(woorden))
        tekst = ('#meldwoorden 2 ' + app + '\n#blok\n' + '\n'.join(sorted(STOP)) + '\n#naam\n' + '\n'.join(namen) +
                 '\n#nl\n' + '\n'.join(woorden) + '\n')
        with open(os.path.join(repo, 'meldwoorden.txt'), 'w', encoding='utf-8') as f:
            f.write(tekst)
        gz[app] = base64.b64encode(gzip.compress(tekst.encode('utf-8'), 9, mtime=0)).decode('ascii')
        print(app, len(woorden), 'woorden,', len(tekst), 'tekens')
    js = ('// GEMAAKT door tools/meldwoorden/maak.py: niet met de hand wijzigen.\n'
          '// Witte lijst per vak voor het getypte antwoord bij een melding (gzip + base64 van meldwoorden.txt van dat vak).\n'
          'export const MELDWOORDEN_GZ = ' + json.dumps(gz, indent=0) + ';\n')
    with open(os.path.join(ROOT, 'platform', 'supabase', 'functions', '_shared', 'meldwoorden.js'), 'w') as f:
        f.write(js)


if __name__ == '__main__':
    main()
