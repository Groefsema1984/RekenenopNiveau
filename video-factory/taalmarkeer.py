#!/usr/bin/env python3
"""Na de taalcheck: lessen in de inbox met nieuwe taalmeldingen krijgen status 'taal' (eerst nakijken, dan pas keuring).

  node tools/taalcheck/taalcheck.mjs || python3 video-factory/taalmarkeer.py
Leest taalcheck-rapport.txt. Meldingen die echt geen fout zijn: --akkoord in de taalcheck, daarna status terug.
"""
from __future__ import annotations

import pathlib
import re
import sys

VF = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(VF))
import build_video as bv  # noqa: E402

rapport = VF.parent / 'taalcheck-rapport.txt'
if not rapport.exists():
    print('geen taalcheck-rapport: niets te markeren')
    sys.exit(0)
per: dict[str, list[str]] = {}
blokken = rapport.read_text('utf-8').split('\n\n')
for blok in blokken:
    m = re.search(r'video-factory/inbox/([^/]+)/teksten\.js:\d+\n\s+(\S+): ("[^"]*")', blok)
    if m:
        per.setdefault(m.group(1), []).append(f'{m.group(2)} {m.group(3)}')
q = bv.lees_queue()['films']
for slug, lijst in sorted(per.items()):
    if slug in q and q[slug].get('status') not in ('approved',):
        bv.zet_status(slug, 'taal', f'{len(lijst)} taalmeldingen: ' + '; '.join(lijst[:4]))
        print(f'taal {slug}: {len(lijst)} meldingen')
print(f'{len(per)} lessen met taalmeldingen')
