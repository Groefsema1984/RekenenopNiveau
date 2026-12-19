---
description: Bouw een uitlegvideo opnieuw met de gratis video-factory (lokaal, geen API-kosten)
argument-hint: <slug> | --batch 5 | --status | prompt <slug> | <slug> --zet keuring
allowed-tools: Bash(python3 video-factory/build_video.py:*), Bash(python3 video-factory/prep_prompt.py:*)
---

Voer precies één commando uit en lees verder niets in (geen mp4, png, wav, props.json of lesson.json):

- Begint `$ARGUMENTS` met `prompt `: draai `python3 video-factory/prep_prompt.py <slug>` en zeg alleen dat de prompt in `video-factory/inbox/<slug>/prompt.txt` staat (niet de hele prompt herhalen).
- Anders: draai `python3 video-factory/build_video.py $ARGUMENTS`.

Geef daarna in het Nederlands, in hooguit 4 regels: de regel(s) die met OK of FOUT beginnen, het pad naar de mp4 en de map met controlebeelden, en de waarschuwingen. Zet nooit zelf een status op `approved`: dat doet Sander, na de keuring.
