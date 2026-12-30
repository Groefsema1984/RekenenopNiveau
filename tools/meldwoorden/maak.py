#!/usr/bin/env python3
"""Maakt per vak de witte lijst voor het getypte antwoord bij een melding (ronde 4, keuring 16 + privacy 19, 25-12-2026).

Ronde 4: ALLEEN de woorden uit de antwoorden van de vragen van dat vak (antwoorden/<vak>.txt, gemaakt door antwoorden.js).
De tekst hieronder over ronde 3 (lesstof) geldt niet meer voor de bron van de woorden; de stoplijst en de namenregel wel.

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

  vak=@pad/meldwoorden.txt  neemt een lijst over die het vak zelf al heeft gemaakt (Digitaal).
  --bijvoegen               laat de vakken die niet genoemd zijn op de server staan zoals ze waren.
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


FUNCTIE = set('de het een van der den ten ter te in op aan bij met en of the a an and of to in on at'.split())


def antwoordteksten(app):
    """De antwoorden van de vragen van dit vak (antwoorden/<vak>.txt, gemaakt door antwoorden.js)."""
    pad = os.path.join(HIER, 'antwoorden', app + '.txt')
    with open(pad, encoding='utf-8') as f:
        return [r.rstrip('\n') for r in f if r.strip()]


def vaklijst(app, repo):
    """Ronde 4 (keuring 16, 25-12): alleen woorden uit de ANTWOORDEN van het vak zelf (goede antwoorden, alternatieven,
    opties, bekende fouten, invulstappen), niet uit de lesstof of de uitleg. Een naam komt er alleen door als hij zelf een
    antwoordwoord is en dan klein geschreven (roos de bloem); een voornaam of woonplaats die alleen met een hoofdletter in
    een antwoord staat (Jeroen Bosch, Willem van Oranje) mag niet."""
    klein, hoofd, goedklein, naamgebruik = set(), set(), set(), set()
    for r in antwoordteksten(app):
        goed, t = r[:2] == '+ ', r[2:]
        t = re.sub(r"https?://\S+|www\.\S+|\S+@\S+", ' ', t)
        # code en getallen eruit (bord:max30, 0 N): daar komt nooit een woord uit (keuring R4-01 d)
        t = re.sub(r"\S*[:\d_=/]\S*", ' ', t)
        tok = TOKEN.findall(t)
        for i, x in enumerate(tok):
            k = x.lower().strip("'-")
            if not WOORD.fullmatch(k):
                continue
            # als naam gebruikt: met een hoofdletter midden in de tekst (Tom zegt...), of vooraan gevolgd door nog een
            # woord met een hoofdletter (Neil Armstrong, Annie M.G. Schmidt)
            if x[0].isupper() and (i > 0 or (len(tok) > 1 and tok[1][0].isupper())):
                naamgebruik.add(k)
            (klein if x == x.lower() else hoofd).add(k)
            if goed and x == x.lower():
                goedklein.add(k)
    basis = klein | hoofd
    # voornaam of woonplaats: alleen als hij klein in een GOED antwoord staat (niet uit een foute optie als "Mijn juf heet sanne.")
    # en nergens in de antwoorden als naam gebruikt (dan is "neil armstrong" klein geschreven nog steeds een naam)
    # lidwoorden en voorzetsels ('de', 'een', 'van') staan ook in de namenlijsten (plaatsnamen, tussenvoegsels): die tellen gewoon
    basis = {w for w in basis if w in FUNCTIE or (w not in NAMEN and w not in PLAATSEN) or (w in goedklein and w not in naamgebruik)}
    # elk ander woord dat in de antwoorden alleen als naam staat (dat Priya ..., Karel de Grote) en nooit klein in een goed
    # antwoord, mag ook niet: een eigennaam is nooit nodig om een melding te begrijpen. Volken (de Romeinen) wel.
    basis = {w for w in basis if w in FUNCTIE or w in VOLKEN or w in goedklein or w not in naamgebruik}
    return sorted(basis - set(STOP) - TEL)


LIDWOORD = re.compile(r"^(?:de|het|een|'t|the|an|a) ")
GROEP = re.compile(r"[a-zà-öø-ÿ'-]+(?: [a-zà-öø-ÿ'-]+){1,3}")


def groeplijst(app):
    """Ronde 5 (keuring 16, 25-12): woordgroepen die letterlijk zo een GOED antwoord van het vak zijn (tweede kamer).
    Een getypt antwoord van meer woorden mag alleen mee als het precies zo'n woordgroep is (zonder lidwoord vooraan)."""
    uit = set()
    for r in antwoordteksten(app):
        if r[:2] != '+ ':
            continue
        t = r[2:].strip()
        if re.search(r"[:\d_=/@<>]", t):
            continue
        t = re.sub(r"\s+", ' ', t.lower()).strip().rstrip('.!?,;')
        t = LIDWOORD.sub('', t)
        if len(t) <= 30 and GROEP.fullmatch(t) and not any(w in STOP for w in t.split(' ')):
            uit.add(t)
    return sorted(uit)


def main():
    vakken = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
    if not vakken:
        print(__doc__)
        sys.exit(1)
    gz = {}
    uit = os.path.join(ROOT, 'platform', 'supabase', 'functions', '_shared', 'meldwoorden.js')
    if '--bijvoegen' in sys.argv and os.path.exists(uit):
        with open(uit, encoding='utf-8') as f:
            gz = json.loads(re.search(r'MELDWOORDEN_GZ = (\{.*\});', f.read(), re.S).group(1))
    for app, repo in sorted(vakken.items()):
        if repo.startswith('@'):
            with open(repo[1:], encoding='utf-8') as f:
                tekst = f.read()
            if not tekst.startswith('#meldwoorden') or app not in tekst.split('\n', 1)[0]:
                sys.exit(repo + ': geen meldwoordenlijst van ' + app)
            gz[app] = base64.b64encode(gzip.compress(tekst.encode('utf-8'), 9, mtime=0)).decode('ascii')
            print(app, 'overgenomen,', len(tekst), 'tekens')
            continue
        woorden = vaklijst(app, repo)
        # #naam: voornamen. Zo'n woord mag alleen mee als het zelf in de lesstof staat, nooit via een vorm (hidde -> hid)
        # ronde 5: de hele namenlijst (ook namen die antwoordwoord zijn): zo'n woord mag alleen precies zo mee, nooit als vorm
        namen = sorted(NAMEN | PLAATSEN)
        groepen = groeplijst(app)
        tekst = ('#meldwoorden 3 ' + app + '\n#blok\n' + '\n'.join(sorted(STOP)) + '\n#naam\n' + '\n'.join(namen) +
                 '\n#nl\n' + '\n'.join(woorden) + '\n#groep\n' + '\n'.join(groepen) + '\n')
        with open(os.path.join(repo, 'meldwoorden.txt'), 'w', encoding='utf-8') as f:
            f.write(tekst)
        gz[app] = base64.b64encode(gzip.compress(tekst.encode('utf-8'), 9, mtime=0)).decode('ascii')
        print(app, len(woorden), 'woorden,', len(groepen), 'woordgroepen,', len(tekst), 'tekens')
    js = ('// GEMAAKT door tools/meldwoorden/maak.py: niet met de hand wijzigen.\n'
          '// Witte lijst per vak voor het getypte antwoord bij een melding (gzip + base64 van meldwoorden.txt van dat vak).\n'
          'export const MELDWOORDEN_GZ = ' + json.dumps(dict(sorted(gz.items())), indent=0) + ';\n')
    with open(uit, 'w') as f:
        f.write(js)


if __name__ == '__main__':
    main()
