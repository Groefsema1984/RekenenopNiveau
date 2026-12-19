# Video-factory: uitlegvideo's in de huisstijl van op-niveau.nl

Gratis en lokaal: er zijn geen betaalde API's. Het script en de plaatjes maak je zelf in je eigen Gemini-chat. Daarna doet dit script de rest.

## Zo werkt het per les

1. `python3 video-factory/prep_prompt.py gs6-gouden-eeuw` maakt een kopieer-prompt, ook bewaard in `inbox/<slug>/prompt.txt`.
2. Plak de prompt in Gemini. Zet het antwoord als `inbox/<slug>/lesson.json`, en de plaatjes als `03.png`, `07.png` enz. (het nummer is de scène).
3. `python3 video-factory/build_video.py gs6-gouden-eeuw` doet dan het volgende:
   - controleert `lesson.json` (Pydantic, `les_model.py`);
   - leest de stem Aoede in via onze stemserver (al bekende zinnen uit `films/stem/` worden hergebruikt);
   - rendert met Remotion naar `preview/<slug>.mp4`, met ondertitels in `preview/<slug>.vtt`;
   - maakt 5 controlebeelden in `preview/<slug>_qa/` en een rapport in `preview/<slug>-rapport.json`.
4. Kijk de video en de controlebeelden na. Daarna `build_video.py <slug> --zet keuring`. Keurt 16 hem goed, dan zet Sander hem op `approved`. Pas dan gaat hij live.

Heeft een scène geen plaatje? Dan toont Remotion vanzelf een geanimeerde vakcomponent (tijdbalk, kaart, getallenlijn, breuk, woorden, getal, keten) of een tekstkaart.

## Wachtrij

`queue.json`: todo → rendered → qa_ok → keuring → approved.
- `build_video.py --status` geeft het overzicht.
- `build_video.py --batch 5` bouwt de volgende 5 lessen met status todo die al een `lesson.json` hebben.

## Opties

- `--geen-sfx` zet de zachte geluidjes uit. De geluidjes maken we zelf met `maak_sfx.py`.
- `--zonder-stem` maakt een stille proefversie als de stemserver vol zit (daglimiet).
- `--concurrency N` bepaalt hoeveel beelden tegelijk worden gerenderd.

## Eenmalig installeren (Mac)

```
brew install node python ffmpeg
pip3 install pydantic
cd video-factory/remotion && npm ci
```

In Claude Code: `/upgrade-video gs6-gouden-eeuw` draait alleen het script. Claude leest geen zware bestanden in.

## Onderdelen

- `remotion/src/brand.ts`: kleuren, fonts, maten en tijdvakken uit de huisstijl.
- `remotion/src/layouts/`: titel, uitleg, stappen, vergelijk, quiz, samenvatting, outro.
- `remotion/src/vak/`: vakcomponenten.
- `remotion/public/`: fonts, woordmerken, geluidjes. `public/lessons/` wordt per build gemaakt en staat niet in git.
