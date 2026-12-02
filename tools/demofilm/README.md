# Uitlegfilmpje voor ouders maken

`demo/uitleg-v4.mp4` (±3 minuten, zonder geluid) laat in zeven stappen zien hoe de app werkt: instaptoets, oefenen op eigen niveau,
hint en uitleg bij een fout, foutenbank en herhaalplanning, de niveautoets (niet gehaald → gericht oefenen → gehaald),
oefentoetsen en het oudersscherm. Links in beeld staat de uitleg, rechts de echte app (demo-code DEMO6, er gaat niets naar een server).

Opnieuw maken (bijv. na een grote wijziging in het uiterlijk):

1. In de hoofdmap: `python3 src/build.py && python3 -m http.server 8765`
2. In deze map: `node opname.js` (Playwright) → `opname.webm`
3. `ffmpeg -ss <begin uit tijden.json> -i opname.webm -vf fps=30 -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart -an ../../demo/uitleg-vN.mp4` (nieuwe versie = nieuw nummer, zodat browsers niet de oude uit hun cache tonen; pas ook src/contact.js, start/index.html en media/uitleg-vN.mp4 in repo OpNiveau aan)

De teksten staan in `opname.js` bij elke `uitleg(...)`.
