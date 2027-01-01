#!/usr/bin/env python3
"""Bouwt een uitlegvideo volledig lokaal, zonder betaalde API's.

Gebruik:
  python3 build_video.py <slug>              één les uit inbox/<slug>/ bouwen
  python3 build_video.py --batch 5           de volgende 5 lessen met status todo die een lesson.json hebben
  python3 build_video.py --status            overzicht van de wachtrij
  python3 build_video.py --zet <slug> keuring    status zetten (todo, rendered, qa_ok, keuring, approved)
Opties: --geen-sfx, --concurrency N, --zonder-stem (stille proef als de stemserver vol is)

Per les: lesson.json controleren (Pydantic) -> stem Aoede per scène via de stemserver van Op Niveau
-> exacte duur in beelden -> Remotion-render naar preview/<slug>.mp4 -> 5 controlebeelden in preview/<slug>_qa/.
De uitvoer blijft kort (één regel per film), zodat Claude geen zware bestanden hoeft te lezen.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import urllib.request
import wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from les_model import Les  # noqa: E402

VF = pathlib.Path(__file__).resolve().parent
REPO = VF.parent
REM = VF / 'remotion'
INBOX = VF / 'inbox'
PREVIEW = VF / 'preview'
CACHE = VF / 'cache' / 'stem'
FILMSTEM = REPO / 'films' / 'stem'
QUEUE = VF / 'queue.json'

FPS = 30
RATE = 24000  # Aoede levert 24 kHz
STEM_URL = 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/stem'
STEM_ORIGIN = 'https://rekenenopniveau.nl'
PAUZE_ZIN = 0.28  # seconden stilte tussen zinnen
SLOTZIN = 'Oefen dit in de app Op Niveau.'
STATUSSEN = ['todo', 'rendered', 'qa_ok', 'taal', 'keuring', 'approved']  # taal = taalcheck vond iets: eerst nakijken


class Fout(Exception):
    pass


# ---------- stem ----------

def zinnen(tekst: str) -> list[tuple[str, str]]:
    """Splitst een stemtekst in zinnen (max 290 tekens). {en:...} wordt met de Engelse stem gelezen."""
    delen: list[tuple[str, str]] = []
    for m in re.finditer(r'\{en:(.*?)\}|([^{}]+)', tekst):
        if m.group(1):
            delen.append(('en', m.group(1).strip()))
        elif m.group(2) and m.group(2).strip():
            for z in re.split(r'(?<=[.!?])\s+', m.group(2).strip()):
                while len(z) > 290:
                    knip = z.rfind(',', 0, 290)
                    knip = knip if knip > 40 else 290
                    delen.append(('nl', z[:knip + 1].strip()))
                    z = z[knip + 1:].strip()
                if z:
                    delen.append(('nl', z))
    # losse leestekens (bijv. de punt na {en:...}) worden niet apart voorgelezen
    return [(t, z) for t, z in delen if re.search(r'\w', z)]


def zinnen_toon(tekst: str) -> list[tuple[str, str, str]]:
    """Zoals zinnen(), met per zin ook de ondertiteltekst. Leestekens direct na {en:...} (de komma of punt
    die niet apart wordt voorgelezen) komen in de ondertitel achter het Engelse stuk (kwaliteitscontrole 1-1)."""
    uit: list[list[str]] = []
    vorige_en = False
    for m in re.finditer(r'\{en:(.*?)\}|([^{}]+)', tekst):
        if m.group(1):
            for t, z in zinnen('{en:' + m.group(1) + '}'):
                uit.append([t, z, z])
            vorige_en = bool(uit) and uit[-1][0] == 'en'
            continue
        rest = m.group(2) or ''
        lt = re.match(r'\s*([,.;:!?…]+)', rest) if vorige_en and uit else None
        if lt:
            uit[-1][2] += lt.group(1)
        vorige_en = False
        for j, (t, z) in enumerate(zinnen(rest)):  # de stem leest precies wat zinnen() geeft (zelfde opnames)
            toon = re.sub(r'^[,.;:!?…]+\s*', '', z) if (lt and j == 0) else z
            uit.append([t, z, toon])
    # een Engels stuk zonder leesteken aan het eind van een zin krijgt in de ondertitel een punt
    for i, x in enumerate(uit):
        if x[0] == 'en' and not re.search(r'[,.;:!?…]$', x[2]) and (i + 1 == len(uit) or uit[i + 1][2][:1].isupper()):
            x[2] += '.'
    return [tuple(x) for x in uit]  # type: ignore[misc]


def stem_mp3(zin: str, taal: str) -> pathlib.Path:
    """mp3 van één zin; hergebruikt de opnames van de oude films (zelfde sleutel als films/opname.js)."""
    sleutel_tekst = ('en:' + zin) if taal == 'en' else zin
    k = hashlib.sha1(sleutel_tekst.encode('utf-8')).hexdigest()[:16]
    for pad in (FILMSTEM / f'{k}.mp3', CACHE / f'{k}.mp3'):
        if pad.exists() and pad.stat().st_size > 500:
            return pad
    CACHE.mkdir(parents=True, exist_ok=True)
    laatste = ''
    for poging in range(3):
        try:
            req = urllib.request.Request(STEM_URL, method='POST',
                                         data=json.dumps({'t': zin, 'taal': taal}).encode('utf-8'),
                                         headers={'Content-Type': 'text/plain;charset=utf-8', 'Origin': STEM_ORIGIN})
            with urllib.request.urlopen(req, timeout=40) as r:
                j = json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:  # type: ignore[attr-defined]
            try:
                j = json.loads(e.read().decode('utf-8'))
            except Exception:
                j = {'fout': f'HTTP {e.code}'}
        except Exception as e:  # netwerk
            j = {'fout': str(e)}
        if j.get('fout') == 'vol':
            raise Fout('stemserver: daglimiet bereikt, morgen opnieuw proberen')
        if j.get('url'):
            with urllib.request.urlopen(j['url'], timeout=60) as r:
                data = r.read()
            uit = CACHE / f'{k}.mp3'
            uit.write_bytes(data)
            return uit
        laatste = str(j)
        time.sleep(3)
    raise Fout(f'stem lukt niet voor "{zin[:40]}...": {laatste}')


def pcm(mp3: pathlib.Path) -> bytes:
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(mp3), '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'],
                          check=True, capture_output=True).stdout


ZONDER_STEM = False  # --zonder-stem: stille proefversie met geschatte duur (als de stemserver vol is)


def scene_audio(tekst: str, uit: pathlib.Path) -> tuple[float, list[tuple[float, float, str]]]:
    """Leest alle zinnen in, plakt ze met korte pauzes aan elkaar; geeft duur (s) en zin-tijden voor ondertitels."""
    stilte = b'\x00\x00' * int(RATE * PAUZE_ZIN)
    stukken, cues, t = [], [], 0.0
    for i, (taal, z, toon) in enumerate(zinnen_toon(tekst)):
        if i:
            stukken.append(stilte)
            t += PAUZE_ZIN
        if ZONDER_STEM:
            data = b'\x00\x00' * int(RATE * max(1.2, len(z) / 13.7))
        else:
            data = pcm(stem_mp3(z, taal))
        d = len(data) / 2 / RATE
        stukken.append(data)
        cues.append((t, t + d, toon))
        t += d
    uit.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(uit), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(stukken))
    return t, cues


# ---------- wachtrij ----------

def lees_queue() -> dict:
    if QUEUE.exists():
        return json.loads(QUEUE.read_text('utf-8'))
    ids = json.loads(subprocess.run(['node', '-e', "process.stdout.write(JSON.stringify(require('./films/films.js').map(f=>f.id)))"],
                                    cwd=REPO, check=True, capture_output=True, text=True).stdout)
    q = {'uitleg': 'Status per film: todo -> rendered -> qa_ok -> keuring (16) -> approved (Sander). Alleen approved gaat live.',
         'films': {i: {'status': 'todo'} for i in ids}}
    schrijf_queue(q)
    return q


def schrijf_queue(q: dict) -> None:
    QUEUE.write_text(json.dumps(q, ensure_ascii=False, indent=1) + '\n', 'utf-8')


def zet_status(slug: str, status: str, notitie: str | None = None) -> None:
    if status not in STATUSSEN:
        raise Fout(f'onbekende status {status}; kies uit {", ".join(STATUSSEN)}')
    q = lees_queue()
    item = q['films'].setdefault(slug, {})
    item['status'] = status
    item['bijgewerkt'] = dt.datetime.now().isoformat(timespec='minutes')
    if notitie is not None:
        item['notitie'] = notitie
    schrijf_queue(q)


# ---------- bouwen ----------

def vind_beeld(map_: pathlib.Path, sid: int) -> pathlib.Path | None:
    for naam in (f'{sid:02d}', str(sid)):
        for ext in ('png', 'jpg', 'jpeg', 'webp'):
            p = map_ / f'{naam}.{ext}'
            if p.exists():
                return p
    return None


def schrijf_teksten(les: Les, map_: pathlib.Path) -> None:
    """Zet alle teksten van de les in teksten.js, zodat de taalcheck van de repo (LanguageTool) ze meeneemt."""
    t: list[str] = [les.titel] + ([les.leerdoel] if les.leerdoel else [])
    for sc in les.scenes:
        t += [x for x in (sc.stem, sc.kop, sc.tekst, sc.vraag, sc.antwoord, sc.antwoord_stem) if x]
        t += list(sc.punten or []) + list(sc.opties or [])
        t += [k.tekst for k in (sc.links, sc.rechts) if k]
        if sc.component and sc.component.type == 'woorden':
            t.append(sc.component.zin)
    t = [re.sub(r'\{en:(.*?)\}', r'\1', x) for x in t]
    regels = ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in t)
    (map_ / 'teksten.js').write_text(f'// Automatisch gemaakt door build_video.py voor de taalcheck. Niet met de hand aanpassen.\nconst TEKSTEN_LES = [\n{regels}\n];\n', 'utf-8')


def tijd(s: float) -> str:
    return f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'


def bouw(slug: str, sfx: bool = True, concurrency: int | None = None) -> str:
    bron = INBOX / slug
    jpad = bron / 'lesson.json'
    if not jpad.exists():
        raise Fout(f'{jpad.relative_to(VF)} ontbreekt; maak eerst de prompt met prep_prompt.py {slug}')
    try:
        les = Les.model_validate_json(jpad.read_text('utf-8'))
    except Exception as e:
        raise Fout(f'lesson.json klopt niet:\n{e}')
    if les.slug != slug:
        raise Fout(f'slug in lesson.json ({les.slug}) is niet gelijk aan de map ({slug})')
    schrijf_teksten(les, bron)

    pub = REM / 'public' / 'lessons' / slug
    if pub.exists():
        shutil.rmtree(pub)
    pub.mkdir(parents=True)
    waarsch: list[str] = []
    denk = (6 if les.groep <= 4 else 5) * FPS
    scenes, vtt, start = [], [], 0

    def frames(sec: float) -> int:
        return int(math.ceil(sec * FPS))

    kijk = les.soort == 'kijk'
    alle = [s.model_dump() for s in les.scenes] + ([] if kijk else [{'id': len(les.scenes) + 1, 'layout': 'outro', 'stem': SLOTZIN, 'kop': SLOTZIN}])
    for s in alle:
        if isinstance(s.get('component'), dict):  # lege velden weg: null is in TypeScript niet 'ontbreekt' (klok sprong naar 12:00)
            s['component'] = {k: v for k, v in s['component'].items() if v is not None}
        sid = s['id']
        dur, cues = scene_audio(s['stem'], pub / f's{sid:02d}.wav')
        a = frames(dur)
        sc = {k: v for k, v in s.items() if v is not None and k not in ('beeld_prompt', 'antwoord_stem', 'verberg')}
        sc.update(audio=f'lessons/{slug}/s{sid:02d}.wav', audioFrames=a, start=start, beeld=None)
        lay = s['layout']
        if lay == 'titel':
            sp = 14
            duur = max(sp + a + 24, 4 * FPS)
        elif lay == 'quiz':
            sp = 12
            # keuring 16 (28-12): bij een luisterquiz verklapte de ondertitel het woord; verberg het in de vraagregels
            for w in s.get('verberg') or []:
                # 'hoed>hoe…' toont 'hoe…' in plaats van '...' (keuring 16, 1-1: het kind moet weten welk woord bedoeld is)
                w, _, vervang = w.partition('>')
                vervang = vervang or '...'
                cues = [(c0, c1, re.sub(r'…\.', '…', re.sub(r'\.{4,}', '...', re.sub(r'\b' + re.escape(w) + r'\b', vervang, z, flags=re.I)))) for c0, c1, z in cues]
            ad, acues = scene_audio(s['antwoord_stem'], pub / f's{sid:02d}a.wav')
            sc['denkStart'] = sp + a + 8
            sc['denkFrames'] = denk
            sc['antwoordStart'] = sc['denkStart'] + denk
            sc['antwoordAudio'] = f'lessons/{slug}/s{sid:02d}a.wav'
            duur = sc['antwoordStart'] + frames(ad) + 36
            cues = cues + [(sc['antwoordStart'] / FPS - sp / FPS + c0, sc['antwoordStart'] / FPS - sp / FPS + c1, z) for c0, c1, z in acues]
        elif lay == 'outro':
            sp = 16
            duur = sp + a + 50
        else:
            sp = 14
            duur = sp + a + (28 if lay in ('stappen', 'samenvatting', 'vergelijk') else 18)
            # keuring 16 (22-12): samenvatting stond maar 2 s in beeld; minstens 2,5 s per punt om mee te lezen
            if lay == 'samenvatting':
                duur = max(duur, sp + 75 * len(sc.get('punten') or []) + 45)
            # een complete kring moet even blijven staan (de pijl terug komt pas aan het eind)
            if (sc.get('component') or {}).get('kring'):
                duur += 45
        sc['spreekStart'] = sp
        sc['duur'] = duur
        if lay not in ('titel', 'outro', 'quiz', 'samenvatting', 'vergelijk'):
            b = vind_beeld(bron, sid)
            if b:
                doel = pub / f'b{sid:02d}{b.suffix.lower()}'
                shutil.copy(b, doel)
                sc['beeld'] = f'lessons/{slug}/{doel.name}'
                w = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', str(b)],
                                   capture_output=True, text=True).stdout.strip()
                if w.isdigit() and int(w) < 900:
                    waarsch.append(f'scène {sid}: plaatje is maar {w} px breed (liever 1024 of meer)')
            elif s.get('beeld_prompt') and not s.get('component'):
                waarsch.append(f'scène {sid}: plaatje ontbreekt ({sid:02d}.png), nu met tekstkaart')
        for c0, c1, z in cues:
            t0 = (start + sp) / FPS + c0
            vtt.append((t0, (start + sp) / FPS + c1, re.sub(r'\{en:(.*?)\}', r'\1', z)))
        scenes.append(sc)
        start += duur

    props = {'slug': slug, 'vak': les.vak, 'groep': les.groep, 'titel': les.titel, 'sfx': sfx, 'totaal': start, 'scenes': scenes}
    ppad = pub / 'props.json'
    ppad.write_text(json.dumps(props, ensure_ascii=False), 'utf-8')

    sec = start / FPS
    band = (18, 45) if kijk else (55, 90) if les.groep <= 4 else (80, 125)
    if not band[0] <= sec <= band[1]:
        waarsch.append(f'lengte {sec:.0f} s valt buiten {band[0]}-{band[1]} s voor groep {les.groep}')

    # render
    PREVIEW.mkdir(exist_ok=True)
    mp4 = PREVIEW / f'{slug}.mp4'
    if not (REM / 'node_modules').exists():
        subprocess.run(['npm', 'ci', '--no-audit', '--no-fund'], cwd=REM, check=True)
    cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Les', str(mp4), f'--props={ppad}', '--log=error']
    if concurrency:
        cmd.append(f'--concurrency={concurrency}')
    if os.environ.get('REMOTION_BROWSER_EXECUTABLE'):
        cmd.append(f'--browser-executable={os.environ["REMOTION_BROWSER_EXECUTABLE"]}')
    if os.environ.get('VF_HERGEBRUIK_MP4') and mp4.exists():
        r = subprocess.CompletedProcess(cmd, 0, '', '')   # alleen ondertitels opnieuw maken bij een bestaande film
    else:
        r = subprocess.run(cmd, cwd=REM, capture_output=True, text=True)
    if r.returncode != 0 or not mp4.exists():
        (PREVIEW / f'{slug}-render.log').write_text(r.stdout + r.stderr, 'utf-8')
        raise Fout(f'render mislukt, zie preview/{slug}-render.log')

    # ondertitels
    regels = ['WEBVTT', '']
    for t0, t1, z in vtt:
        regels += [f'{tijd(t0)} --> {tijd(t1)}', z, '']
    (PREVIEW / f'{slug}.vtt').write_text('\n'.join(regels), 'utf-8')
    # Sinds 28-12 houdt de renderer onderaan een vrije strook vrij (ui.tsx ONDERTITEL_STROOK), dus de
    # ondertitel blijft gewoon onderaan. vtt_plek.py is alleen nog voor films van vóór die strook.
    if os.environ.get('VF_VTT_PLEK'):
        import vtt_plek
        vtt_plek.verwerk(str(mp4), str(PREVIEW / f'{slug}.vtt'))

    # 5 controlebeelden: titel, eerste uitleg, quizvraag, quizantwoord, laatste scène voor de outro
    qa = PREVIEW / f'{slug}_qa'
    if qa.exists():
        shutil.rmtree(qa)
    qa.mkdir()
    momenten: list[tuple[str, int]] = []
    tit = scenes[0]
    momenten.append(('1-titel', tit['start'] + tit['duur'] // 2))
    uitleg = next((s for s in scenes if s['layout'] in ('uitleg', 'stappen')), scenes[1])
    momenten.append(('2-uitleg', uitleg['start'] + uitleg['duur'] - 15))
    quiz = next((s for s in scenes if s['layout'] == 'quiz'), None)
    if quiz:
        momenten.append(('3-quizvraag', quiz['start'] + quiz['denkStart'] + quiz['denkFrames'] // 2))
        momenten.append(('4-antwoord', quiz['start'] + quiz['antwoordStart'] + 25))
    else:
        for i, m in enumerate(scenes[2:-1][:2]):
            momenten.append((f'{3 + i}-beeld', m['start'] + m['duur'] // 2))
    laatste = scenes[-1] if kijk else scenes[-2]
    momenten.append(('5-slot', laatste['start'] + laatste['duur'] - 15))
    for naam, fr in momenten:
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{fr / FPS:.3f}', '-i', str(mp4), '-frames:v', '1', str(qa / f'{naam}.png')], check=True)

    rapport = {'slug': slug, 'seconden': round(sec, 1), 'scenes': len(scenes), 'plaatjes': sum(1 for s in scenes if s['beeld']),
               'waarschuwingen': waarsch, 'mp4': str(mp4.relative_to(VF)), 'qa': str(qa.relative_to(VF))}
    (PREVIEW / f'{slug}-rapport.json').write_text(json.dumps(rapport, ensure_ascii=False, indent=1), 'utf-8')
    if ZONDER_STEM:
        waarsch.append('proefversie zonder stem: opnieuw bouwen zonder --zonder-stem')
    status = 'qa_ok' if not waarsch else 'rendered'
    zet_status(slug, status, '; '.join(waarsch) if waarsch else '')
    return (f'OK {slug} {int(sec // 60)}:{int(sec % 60):02d} {rapport["mp4"]} qa={rapport["qa"]}/ '
            f'plaatjes={rapport["plaatjes"]} status={status} waarschuwingen={len(waarsch)}'
            + (''.join(f'\n   - {w}' for w in waarsch)))


def main() -> int:
    ap = argparse.ArgumentParser(description='Bouw uitlegvideo\'s lokaal (zonder betaalde API\'s).')
    ap.add_argument('slug', nargs='?')
    ap.add_argument('--batch', type=int)
    ap.add_argument('--status', action='store_true')
    ap.add_argument('--zet', metavar='STATUS')
    ap.add_argument('--geen-sfx', action='store_true')
    ap.add_argument('--concurrency', type=int)
    ap.add_argument('--zonder-stem', action='store_true', help='stille proefversie met geschatte duur')
    a = ap.parse_args()
    global ZONDER_STEM
    ZONDER_STEM = a.zonder_stem
    try:
        if a.status:
            q = lees_queue()['films']
            telling = {s: sum(1 for v in q.values() if v.get('status') == s) for s in STATUSSEN}
            print(' · '.join(f'{k} {v}' for k, v in telling.items()))
            for k, v in q.items():
                if v.get('status') != 'todo':
                    print(f'  {k}: {v["status"]}' + (f' ({v["notitie"]})' if v.get('notitie') else ''))
            return 0
        if a.zet:
            if not a.slug:
                raise Fout('geef de slug: build_video.py <slug> --zet keuring')
            zet_status(a.slug, a.zet)
            print(f'{a.slug}: {a.zet}')
            return 0
        if a.batch:
            q = lees_queue()['films']
            klaar = [k for k, v in q.items() if v.get('status') == 'todo' and (INBOX / k / 'lesson.json').exists()][:a.batch]
            if not klaar:
                print('geen lessen met status todo en een lesson.json in de inbox')
                return 0
            fouten = 0
            for slug in klaar:
                try:
                    print(bouw(slug, not a.geen_sfx, a.concurrency), flush=True)
                except Fout as e:
                    fouten += 1
                    print(f'FOUT {slug}: {e}', flush=True)
            return 1 if fouten else 0
        if not a.slug:
            ap.print_help()
            return 2
        print(bouw(a.slug, not a.geen_sfx, a.concurrency))
        return 0
    except Fout as e:
        print(f'FOUT {a.slug or ""}: {e}')
        return 1


if __name__ == '__main__':
    sys.exit(main())
