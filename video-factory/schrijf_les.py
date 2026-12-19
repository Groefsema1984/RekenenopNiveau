#!/usr/bin/env python3
"""Schrijft lesson.json automatisch met het GRATIS niveau van de Gemini API (alleen tekst, geen plaatjes).

  GEMINI_API_KEY=... python3 schrijf_les.py <slug>
  GEMINI_API_KEY=... python3 schrijf_les.py --batch 10      de volgende 10 films met status todo zonder lesson.json

De sleutel komt uit Google AI Studio zonder betaalgegevens: dan kan er niets betaald worden (gratis niveau).
Gemini krijgt dezelfde prompt als prep_prompt.py (zonder plaatjes). Het antwoord wordt met Pydantic gecontroleerd;
klopt het niet, dan krijgt Gemini de foutmelding terug en mag het tot 3 keer opnieuw.
"""
from __future__ import annotations

import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request

VF = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(VF))
from les_model import Les  # noqa: E402
from prep_prompt import prompt  # noqa: E402
import build_video as bv  # noqa: E402

MODEL = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash')
URL = 'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent'


def vraag(tekst: str) -> str:
    sleutel = os.environ.get('GEMINI_API_KEY')
    if not sleutel:
        raise bv.Fout('GEMINI_API_KEY ontbreekt')
    body = {'contents': [{'role': 'user', 'parts': [{'text': tekst}]}],
            'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.4}}
    for poging in range(6):
        req = urllib.request.Request(URL.format(m=MODEL), method='POST', data=json.dumps(body).encode('utf-8'),
                                     headers={'Content-Type': 'application/json', 'x-goog-api-key': sleutel})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                j = json.loads(r.read().decode('utf-8'))
            return ''.join(p.get('text', '') for p in j['candidates'][0]['content']['parts'])
        except urllib.error.HTTPError as e:
            info = e.read().decode('utf-8', 'replace')[:300]
            if e.code in (429, 500, 502, 503, 504):  # gratis niveau of drukte bij Google: even wachten
                print(f'  Gemini {e.code}, poging {poging + 1}: even wachten', flush=True)
                time.sleep(min(30 * (poging + 1), 120))
                continue
            raise bv.Fout(f'Gemini HTTP {e.code}: {info}')
        except (urllib.error.URLError, TimeoutError, KeyError, IndexError) as e:
            time.sleep(10)
            laatste = str(e)
    raise bv.Fout('Gemini gaf geen antwoord (gratis limiet?)')


def schrijf(slug: str) -> str:
    basis = prompt(slug, auto=True)
    tekst, fout = basis, ''
    for ronde in range(3):
        ruw = vraag(tekst)
        ruw = re.sub(r'^```(?:json)?\s*|\s*```$', '', ruw.strip())
        try:
            les = Les.model_validate_json(ruw)
            if les.slug != slug:
                raise ValueError(f'slug moet "{slug}" zijn')
            if any(s.beeld_prompt for s in les.scenes):
                les = Les.model_validate({**json.loads(les.model_dump_json()),
                                          'scenes': [{**s.model_dump(), 'beeld_prompt': None} for s in les.scenes]})
            d = VF / 'inbox' / slug
            d.mkdir(parents=True, exist_ok=True)
            (d / 'lesson.json').write_text(json.dumps(json.loads(les.model_dump_json(exclude_none=True)), ensure_ascii=False, indent=1) + '\n', 'utf-8')
            tekens = sum(len(s.stem) + len(s.antwoord_stem or '') for s in les.scenes)
            return f'les {slug}: {len(les.scenes)} scènes, {tekens} tekens stem (ronde {ronde + 1})'
        except Exception as e:  # terug naar Gemini met de fout
            fout = str(e)[:1500]
            tekst = basis + f'\n\nJe vorige antwoord klopte niet met het schema of de regels:\n{fout}\nGeef de verbeterde JSON, en alleen de JSON.'
    raise bv.Fout(f'lesson.json bleef ongeldig na 3 rondes: {fout[:300]}')


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    if sys.argv[1] == '--batch':
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 10
        q = bv.lees_queue()['films']
        wacht = sum(1 for k, v in q.items() if v.get('status') == 'todo' and (VF / 'inbox' / k / 'lesson.json').exists())
        n = max(0, n - wacht)  # niet verder vooruit schrijven dan er gebouwd kan worden
        open_ = [k for k, v in q.items() if v.get('status') == 'todo' and not (VF / 'inbox' / k / 'lesson.json').exists()][:n]
        fouten = 0
        for slug in open_:
            try:
                print(schrijf(slug), flush=True)
            except bv.Fout as e:
                fouten += 1
                print(f'FOUT {slug}: {e}', flush=True)
            time.sleep(8)  # rustig voor het gratis niveau
        return 1 if fouten and fouten == len(open_) else 0
    try:
        print(schrijf(sys.argv[1]))
        return 0
    except bv.Fout as e:
        print(f'FOUT {sys.argv[1]}: {e}')
        return 1


if __name__ == '__main__':
    sys.exit(main())
