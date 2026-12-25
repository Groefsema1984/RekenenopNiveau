#!/usr/bin/env python3
"""Invoerset ronde 4 voor tools/meldgegeventest.js (25-12-2026).

- "weg": alle regels "alle ... weg" uit invoer-r3.tsv (namen, contact, adres, school, social): blijven in elk vak weg.
- "door": per vak 25 echte korte goede antwoorden (hooguit 2 woorden, '+ ' in antwoorden/<vak>.txt), vast gekozen
  (random.Random(2512)), plus dezelfde met een hoofdletter vooraan. Zo meet de test of goede antwoorden doorkomen.
Gebruik: python3 tools/meldwoorden/maak-invoer-r4.py > tools/meldwoorden/invoer-r4.tsv
"""
import json, os, random, re
HIER = os.path.dirname(os.path.abspath(__file__))
import sys; sys.path.insert(0, HIER); from maak import STOP as _S, TEL as _T, NAMEN, PLAATSEN
STOP = set(_S) | _T   # stopwoorden (telefoon, school) mogen alleen als ze in de vraag of de opties staan
uit = ['# Invoerset getypt antwoord bij een melding (ronde 4, 25-12-2026), gemaakt door maak-invoer-r4.py.',
       '# Kolommen: vak (of alle), invoer (JSON-tekst), verwacht (weg of door). "weg" uit invoer-r3.tsv; "door" = echte goede antwoorden van dat vak.']
with open(os.path.join(HIER, 'invoer-r3.tsv'), encoding='utf-8') as f:
    for r in f:
        d = r.rstrip('\n').split('\t')
        if len(d) == 3 and d[0] == 'alle' and d[2] == 'weg':
            uit.append(r.rstrip('\n'))
WOORD = re.compile(r"^[a-zà-ÿ][a-zà-ÿ'-]*( [a-zà-ÿ][a-zà-ÿ'-]*)?$")
for vak in ['burgerschap', 'engels', 'geschiedenis', 'natuur', 'rekenen', 'taal', 'verkeer']:
    with open(os.path.join(HIER, 'antwoorden', vak + '.txt'), encoding='utf-8') as f:
        goed = sorted({r[2:].strip() for r in f if r.startswith('+ ') and WOORD.match(r[2:].strip()) and len(r) > 5 and not STOP & set(r[2:].split()) and not (NAMEN | PLAATSEN) & set(r[2:].split()) and not any(w.startswith(t) for w in r[2:].split() for t in _T)})
    for g in random.Random(2512).sample(goed, min(25, len(goed))):
        uit.append(vak + '\t' + json.dumps(g, ensure_ascii=False) + '\tdoor')
        uit.append(vak + '\t' + json.dumps(g[0].upper() + g[1:], ensure_ascii=False) + '\tdoor')
print('\n'.join(uit))
