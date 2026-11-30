# Demofilmpje maken

Het filmpje in `demo/` (Noor, groep 6, ±1,5 minuut) is automatisch gemaakt:

1. **Stem**: de teksten in `tekst.json` worden voorgelezen met Piper (gratis, offline, stem `nl-mls_5809-low`, CC BY 4.0), iets hoger gezet zodat het jonger klinkt. Wil je een mooiere stem (bijv. Roos van ElevenLabs): maak per tekst een wav met dezelfde naam (`intro.wav`, `inlog.wav`, …).
2. **Beeld**: `node opname.js` (in deze map, met `python3 -m http.server 8765` in de hoofdmap) speelt de app af met de code DEMO6 en neemt alles op. Er gaat niets naar een server. De tijden komen in `tijden.json`.
3. **Samenvoegen**: stem op die tijden + ondertiteling (`demo/ondertitels.vtt`) met ffmpeg naar `demo/demo.mp4`.

Na een grote wijziging in het uiterlijk van de app kan het filmpje zo opnieuw gemaakt worden.
