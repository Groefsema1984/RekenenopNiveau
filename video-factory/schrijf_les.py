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
import prep_prompt as pp  # noqa: E402
import build_video as bv  # noqa: E402

MODEL_VOORKEUR = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash')
URL = 'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent'
LIJST = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200'
UIT: set[str] = set()   # modellen waarvan de gratis daglimiet op is
_MODELLEN: dict[str, list[str]] = {}
KOSTEN = VF / 'kosten.json'   # betaald niveau (Sander 21-12): kosten bijhouden, stoppen bij het budget
HUIDIG = {'slug': '-'}
ZONDER_DENK: set[str] = set()
MAX_PER_LES = 0.60  # duurder dan dit: les parkeren, niet blijven proberen (apart bekijken)


def prijs(model: str) -> tuple[float, float]:
    """USD per 1M tokens (in, uit incl. denken), Google-prijslijst 21-12. Onbekend model: voorzichtig hoog rekenen."""
    na_2026 = time.strftime('%Y') >= '2027'
    if 'flash' in model and 'lite' not in model:
        return (1.50, 7.50) if na_2026 else (0.75, 3.75)
    return (2.50, 15.0)


def lees_kosten() -> dict:
    if KOSTEN.exists():
        return json.loads(KOSTEN.read_text())
    return {'budget_usd': 25.0, 'totaal_usd': 0.0, 'vragen': 0, 'tokens_in': 0, 'tokens_uit': 0, 'per_les': {}}


def tel_kosten(model: str, j: dict) -> None:
    u = j.get('usageMetadata', {})
    t_in = u.get('promptTokenCount', 0)
    t_uit = u.get('candidatesTokenCount', 0) + u.get('thoughtsTokenCount', 0)
    pi, pu = prijs(model)
    usd = t_in / 1e6 * pi + t_uit / 1e6 * pu
    k = lees_kosten()
    k['totaal_usd'] = round(k['totaal_usd'] + usd, 4)
    k['vragen'] += 1
    k['tokens_in'] += t_in
    k['tokens_uit'] += t_uit
    k['per_les'][HUIDIG['slug']] = round(k['per_les'].get(HUIDIG['slug'], 0) + usd, 4)
    KOSTEN.write_text(json.dumps(k, indent=1, ensure_ascii=False) + '\n')
    print(f'  {model}: {t_in} in / {t_uit} uit = ${usd:.3f} (totaal ${k["totaal_usd"]:.2f} van ${k["budget_usd"]:.0f})', flush=True)


def _get(url: str, sleutel: str) -> dict:
    req = urllib.request.Request(url, headers={'x-goog-api-key': sleutel})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def modellen(sleutel: str, soort: str = 'schrijf') -> list[str]:
    """Flash eerst (Pro heeft op het gratis niveau meestal geen tegoed; VF_PRO_EERST=1 zet Pro voorop). Nooit 'lite' (te zwak voor lesinhoud)."""
    if soort not in _MODELLEN:
        namen: list[str] = []
        try:
            for m in _get(LIJST, sleutel).get('models', []):
                n = m.get('name', '').removeprefix('models/')
                if 'generateContent' in m.get('supportedGenerationMethods', []) and ('flash' in n or 'pro' in n) \
                        and not any(x in n for x in ('lite', 'image', 'tts', 'audio', 'live', 'embedding', 'thinking', 'exp', 'vision')):
                    namen.append(n)
        except Exception as e:  # lijst niet op te halen: alleen het voorkeursmodel
            print(f'  modellenlijst niet op te halen: {e}', flush=True)
        def rang(n: str):
            versie = re.findall(r'(\d+(?:\.\d+)?)', n)
            pro_eerst = ('pro' not in n) if soort == 'schrijf' and os.environ.get('VF_PRO_EERST') else ('pro' in n)
            return (pro_eerst, -float(versie[0]) if versie else 0, 'preview' in n, n)
        namen = sorted(set(namen), key=rang)
        if soort == 'keur':
            namen = [n for n in namen if 'pro' not in n] or namen
        _MODELLEN[soort] = namen or [MODEL_VOORKEUR]
        print(f'  modellen ({soort}): ' + ', '.join(_MODELLEN[soort][:8]), flush=True)
    return _MODELLEN[soort]


class Druk(bv.Fout):
    """Google is tijdelijk overbelast; later opnieuw proberen."""


def vraag(tekst: str, soort: str = 'schrijf') -> str:
    sleutel = os.environ.get('GEMINI_API_KEY')
    if not sleutel:
        raise bv.Fout('GEMINI_API_KEY ontbreekt')
    body = {'contents': [{'role': 'user', 'parts': [{'text': tekst}]}],
            'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.4}}
    k = lees_kosten()
    if k['totaal_usd'] >= k['budget_usd']:
        raise bv.Fout(f'budget op: ${k["totaal_usd"]:.2f} van ${k["budget_usd"]:.0f} uitgegeven')
    druk = False
    for model in modellen(sleutel, soort):
        if model in UIT:
            continue
        for poging in range(5):
            b2 = dict(body, generationConfig=dict(body['generationConfig']))
            if model not in ZONDER_DENK:  # zuinig denken: denk-tokens waren ~85% van de kosten (21-12)
                b2['generationConfig']['thinkingConfig'] = {'thinkingLevel': 'low'} if re.search(r'gemini-[3-9]', model) else {'thinkingBudget': 1024}
            req = urllib.request.Request(URL.format(m=model), method='POST', data=json.dumps(b2).encode('utf-8'),
                                         headers={'Content-Type': 'application/json', 'x-goog-api-key': sleutel})
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    j = json.loads(r.read().decode('utf-8'))
                tel_kosten(model, j)
                return ''.join(p.get('text', '') for p in j['candidates'][0]['content']['parts'])
            except urllib.error.HTTPError as e:
                info = e.read().decode('utf-8', 'replace')
                if e.code == 429 and ('PerDay' in info or 'per day' in info.lower()):
                    print(f'  {model}: gratis daglimiet op, volgend model', flush=True)
                    UIT.add(model)
                    break
                if e.code in (429, 500, 502, 503, 504):  # per-minuutlimiet of drukte bij Google: even wachten
                    print(f'  {model} {e.code}, poging {poging + 1}: even wachten', flush=True)
                    if poging == 0 and e.code == 429:
                        print('  ' + re.sub(r'\s+', ' ', info)[:400], flush=True)
                    time.sleep(min(30 * (poging + 1), 90))
                    continue
                if e.code == 400 and 'think' in info.lower() and model not in ZONDER_DENK:
                    print(f'  {model}: denkinstelling niet ondersteund, zonder opnieuw', flush=True)
                    ZONDER_DENK.add(model)
                    continue
                if e.code in (400, 403, 404):  # model niet beschikbaar voor deze sleutel
                    print(f'  {model} {e.code}: overslaan', flush=True)
                    UIT.add(model)
                    break
                raise bv.Fout(f'Gemini HTTP {e.code}: {info[:300]}')
            except (urllib.error.URLError, TimeoutError, KeyError, IndexError):
                time.sleep(10)
        else:
            druk = True  # 5x drukte: dit model nu overslaan, maar niet voor de hele run uitzetten
    if druk:
        raise Druk('Gemini is nu te druk (503)')
    raise bv.Fout('alle gratis Gemini-modellen zitten aan hun limiet')


def controleer(les: Les, groep: int) -> None:
    """Automatische keuring vóór het bouwen (advies thread 16, 20-12): leesnorm, quiz vlak voor de samenvatting, niet verklappen."""
    norm = pp.norm_woorden(groep)
    fouten = []
    for sc in les.scenes:
        for tekst in (sc.stem, sc.antwoord_stem or '', sc.tekst or '', getattr(sc, 'vraag', None) or '', *(sc.punten or [])):
            for zin in re.split(r'(?<=[.!?])\s+', tekst):
                n = len([w for w in re.findall(r"[\w'’-]+", zin) if re.search(r'[^\W\d_]', w)])  # getallen tellen niet als woord
                if n > norm:
                    fouten.append(f'scène {sc.id}: zin van {n} woorden (max {norm}): "{zin}"')
    lay = [s.layout for s in les.scenes]
    if 'quiz' in lay and 'samenvatting' in lay and lay.index('samenvatting') - lay.index('quiz') != 1:
        fouten.append('de quiz moet direct vóór de samenvatting staan')
    if 'quiz' in lay:
        q = les.scenes[lay.index('quiz')]
        ant = (q.antwoord or '').strip().lower()
        if len(ant) >= 3 and ant not in les.titel.lower():  # het onderwerp zelf (word/wordt) mag wel eerder vallen
            for sc in les.scenes[:lay.index('quiz')]:
                if ant in ' '.join(x for x in (sc.stem, sc.kop, sc.tekst) if x).lower():
                    fouten.append(f'scène {sc.id} verklapt het quizantwoord "{q.antwoord}"; kies een ander voorbeeld voor de quiz')
                    break
    for sc in les.scenes:  # keuring 16 (22-12): een 'Nu jij!' buiten de quiz geeft het antwoord zonder denktijd
        if sc.layout != 'quiz' and re.search(r'\bnu jij\b', sc.stem.lower()):
            fouten.append(f'scène {sc.id}: "Nu jij!" hoort alleen in de quiz (met denktijd); maak hier een gewoon voorbeeld van')
    for sc in les.scenes:  # keuring 16 (22-12): "kijk naar de kaart/tijdbalk" terwijl er niets te zien is
        zichtbaar = sc.component is not None and sc.layout not in ('titel', 'outro', 'samenvatting')
        if re.search(r'\bkijk (eens |goed |maar )?(naar|op)\b', sc.stem.lower()) and not zichtbaar:
            fouten.append(f'scène {sc.id}: de stem zegt "kijk naar…", maar in deze scène staat geen component of plaatje (een titel toont geen component)')
        if sc.component is not None and getattr(sc.component, 'type', '') == 'keten' and re.search(r'\b(rondje|kring|terug naar het begin)\b', sc.stem.lower()) and not getattr(sc.component, 'kring', False):
            fouten.append(f'scène {sc.id}: de stem noemt een rondje/kringloop: zet "kring": true in de keten')
    for sc in les.scenes:  # keuring 16 (22-12): de samenvatting moet de punten ook echt voorlezen
        if sc.layout == 'samenvatting' and sc.punten:
            woorden = lambda t: set(w for w in re.findall(r'\w+', t.lower()) if len(w) > 3)
            gemist = [p for p in sc.punten if woorden(p) and len(woorden(p) & woorden(sc.stem)) < max(1, -(-len(woorden(p)) * 2 // 3))]
            if gemist:
                fouten.append(f'scène {sc.id}: de stem van de samenvatting leest niet alle punten voor (mist: {"; ".join(gemist)}); zeg elk punt in de stem')
    # lengte (keuring 16, 21-12: te lange films): schatting uit eerdere films, ~0,068 s per teken stem + ~3,3 s per scène (marge 3 s)
    tekens = sum(len(sc.stem) + len(sc.antwoord_stem or '') for sc in les.scenes)
    sec = (0.082 if les.vak == 'engels' else 0.072) * tekens + 3.3 * (len(les.scenes) + 1)  # Engelse stukken spreekt Aoede trager
    maxi = 90 if groep <= 4 else 125
    if sec > maxi + 3:
        fouten.append(f'de film wordt ongeveer {sec:.0f} s, maximaal {maxi} s voor groep {groep}: maak de stem korter (nu {tekens} tekens)')
    if fouten:
        raise ValueError('Automatische keuring:\n' + '\n'.join(fouten[:15]))


def herstel(ruw: str) -> str:
    """Kleine, veilige reparaties vóór de validatie: komma's te veel, stappen zonder punten, te veel rondjes."""
    ruw = re.sub(r'^```(?:json)?\s*|\s*```$', '', ruw.strip())
    ruw = re.sub(r',(\s*[}\]])', r'\1', ruw)
    try:
        j = json.loads(ruw)
    except json.JSONDecodeError:
        return ruw
    for sc in j.get('scenes', []) if isinstance(j, dict) else []:
        if not isinstance(sc, dict):
            continue
        if sc.get('layout') == 'stappen' and not sc.get('punten'):
            sc['layout'] = 'uitleg'
        c = sc.get('component')
        if isinstance(c, dict) and c.get('type') == 'groepjes' and sum(x for x in c.get('groepen', []) if isinstance(x, int)) > 20:
            sc.pop('component')
        if sc.get('beeld_prompt'):
            sc['beeld_prompt'] = None
        if isinstance(sc.get('vraag'), str):  # "Denk even na." hoort in de stem, niet in beeld
            sc['vraag'] = re.sub(r'\s*Denk even na\.?\s*$', '', sc['vraag']).strip()
        for k in ('stem', 'antwoord_stem'):
            if isinstance(sc.get(k), str):
                sc[k] = re.sub(r'(?<!puntje )\b(puntje puntje)\b(?! puntje)', lambda m: m.group(1) + ' puntje', sc[k], flags=re.I)
    return json.dumps(j, ensure_ascii=False)


KEUR = '''Je bent een strenge, onafhankelijke onderwijskeurmeester (didacticus + vakexpert basisonderwijs).
Keur deze uitlegvideo (lesson.json) voor groep {groep}, vak {vak}, volgens de kwaliteitsnormen hieronder.
Controleer vooral:
1. Feiten en regels: klopt elke bewering voor ALLE gevallen (geen te ruime regel zoals "alleen metalen geleiden" of "stam = hele werkwoord min en")? Kloppen alle getallen en berekeningen?
2. Quiz: precies één goed antwoord; vraag en opties passen bij elkaar; afleiders zijn echte denkfouten en bestaan niet als goed antwoord; het antwoord wordt nergens vóór de quiz al genoemd.
3. "vergelijk": links staat echt iets fouts, rechts het goede; geen bestaand goed woord als fout.
4. Uitleg volledig en begrijpelijk voor groep {groep}; stem en beeld zeggen hetzelfde (een getal in stem = hetzelfde getal in beeld).
5. Spelling en taal (Groene Boekje), "puntje puntje puntje" voor een open plek.
6. Beeld: noemt de stem iets wat je moet zien (een trap, staven, appels, een klok, een kaart), dan moet de component van die scène dat ook echt laten zien. Anders afkeuren.
7. De quizvraag gebruikt een ander voorbeeld dan de uitleg (niet bijna dezelfde som).
NORMEN:
{normen}

LESSON.JSON:
{les}

Antwoord ALLEEN met JSON: {{"groen": true of false, "punten": ["concreet probleem + hoe het beter moet", ...]}}. Groen alleen als er geen enkel inhoudelijk probleem is.'''


def keur(les: Les, groep: int) -> list[str]:
    """Tweede, aparte Gemini-vraag als keurmeester (gratis niveau). Geeft de punten terug; leeg = groen."""
    ruw = vraag(soort='keur', tekst=KEUR.format(groep=groep, vak=les.vak, normen=pp.NORMEN, les=les.model_dump_json(exclude_none=True)))
    try:
        j = json.loads(re.sub(r'^```(?:json)?\s*|\s*```$', '', ruw.strip()))
    except json.JSONDecodeError:
        return []  # onleesbaar oordeel: niet blokkeren, de keuring door 16 volgt toch
    return [] if j.get('groen') else [str(x) for x in j.get('punten', [])][:12] or ['keurmeester gaf geen groen']


def schrijf(slug: str) -> str:
    groep = pp.film(slug)['groep']
    # minimale gesproken lengte: groep 3-4 ~55 s, groep 5-8 ~80 s (Aoede ~13,7 tekens/s, plus ~20 s pauzes en slot)
    min_tekens = 480 if groep <= 4 else 830
    d = VF / 'inbox' / slug
    d.mkdir(parents=True, exist_ok=True)
    poging = d / 'poging.json'
    basis = prompt(slug, auto=True)
    tekst, fout = basis, ''
    if poging.exists():  # vorige nacht bijna goed: verder verbeteren in plaats van opnieuw beginnen
        tekst = basis + '\n\nJe vorige versie (nog niet goed genoeg) staat hieronder. Verbeter DIE versie; houd wat goed is.\n' + poging.read_text('utf-8')
    for ronde in range(4):
        ruw = herstel(vraag(tekst))
        try:
            les = Les.model_validate_json(ruw)
            if les.slug != slug:
                raise ValueError(f'slug moet "{slug}" zijn')
            controleer(les, groep)
            totaal = sum(len(x.stem) + len(x.antwoord_stem or '') for x in les.scenes)
            if totaal < min_tekens:
                raise ValueError(f'te kort: samen {totaal} tekens in alle "stem"-velden, minimaal {min_tekens}. '
                                 f'Voeg een of twee scènes toe met een extra voorbeeld of uitleg (korte zinnen).')
            punten = keur(les, groep)
            if punten:
                raise ValueError('De keurmeester keurde af:\n' + '\n'.join('- ' + p for p in punten))
            (d / 'lesson.json').write_text(json.dumps(json.loads(les.model_dump_json(exclude_none=True)), ensure_ascii=False, indent=1) + '\n', 'utf-8')
            poging.unlink(missing_ok=True)
            return f'les {slug}: {len(les.scenes)} scènes, {totaal} tekens stem (ronde {ronde + 1})'
        except bv.Fout:  # limiet of drukte bij de keurmeester: niet als inhoudsfout terugsturen
            if ruw.lstrip().startswith('{'):
                poging.write_text(ruw, 'utf-8')
            raise
        except Exception as e:  # terug naar Gemini met de fout én de vorige versie, zodat hij gericht verbetert
            fout = str(e)[:1500]
            if ruw.lstrip().startswith('{'):
                poging.write_text(ruw, 'utf-8')
            tekst = (basis + f'\n\nJe vorige versie:\n{ruw[:9000]}\n\nDie klopte nog niet:\n{fout}\n'
                     'Verbeter alleen wat niet klopt en geef de volledige verbeterde JSON, en alleen de JSON.')
    raise bv.Fout(f'lesson.json bleef ongeldig na 4 rondes: {fout[:300]}')


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    if sys.argv[1] == '--batch':
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 10
        q = bv.lees_queue()['films']
        wacht = sum(1 for k, v in q.items() if v.get('status') == 'todo' and (VF / 'inbox' / k / 'lesson.json').exists())
        n = max(0, n - wacht)  # niet verder vooruit schrijven dan er gebouwd kan worden
        open_ = [k for k, v in q.items() if v.get('status') == 'todo' and not (VF / 'inbox' / k / 'lesson.json').exists()]
        # bijna-klare lessen eerst (vorige versie + keuringspunten): die kosten de minste gratis vragen per goedgekeurde film
        open_.sort(key=lambda k: (not (VF / 'inbox' / k / 'poging.json').exists(), not (VF / 'inbox' / k / 'keuring.txt').exists()))
        per_les = lees_kosten().get('per_les', {})
        duur = [k for k in open_ if per_les.get(k, 0) >= MAX_PER_LES]
        if duur:
            print('geparkeerd (te duur, apart bekijken): ' + ', '.join(duur), flush=True)
        open_ = [k for k in open_ if per_les.get(k, 0) < MAX_PER_LES][:n]
        fouten = 0
        for slug in open_:
            HUIDIG['slug'] = slug
            try:
                for keer in range(3):  # bij drukte bij Google: wachten en dezelfde les opnieuw
                    try:
                        print(schrijf(slug), flush=True)
                        break
                    except Druk:
                        if keer == 2:
                            raise
                        print(f'  {slug}: Gemini te druk, 5 minuten wachten', flush=True)
                        time.sleep(300)
            except bv.Fout as e:
                fouten += 1
                print(f'FOUT {slug}: {e}', flush=True)
                if 'budget op' in str(e):
                    print('stop: budget bereikt, Sander beslist over meer', flush=True)
                    break
                if 'alle gratis' in str(e):
                    print('stop: gratis limiet van vandaag is op, de rest volgt de volgende run', flush=True)
                    break
            time.sleep(8)  # rustig voor het gratis niveau
        return 1 if fouten and fouten == len(open_) else 0
    HUIDIG['slug'] = sys.argv[1]
    try:
        print(schrijf(sys.argv[1]))
        return 0
    except bv.Fout as e:
        print(f'FOUT {sys.argv[1]}: {e}')
        return 1


if __name__ == '__main__':
    sys.exit(main())
