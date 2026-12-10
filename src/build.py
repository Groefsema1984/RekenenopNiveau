import os,sys,glob,hashlib,json,re
d=os.path.dirname(os.path.abspath(__file__))
r=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
# volgorde: kern, figuren, vraagmodel, engine, dan de vragenbanken per niveau, dan de schermen
basis=['opnapp.js','master.js','core.js','sociaal.js','schoolthema.js','svg.js','vraag.js','adaptief.js','grafiek.js']
niveaus=sorted(glob.glob(os.path.join(d,'niveaus','n*.js')))
app=['didactiek.js','hulpstand.js','opdracht.js','ui.js','gezin.js','installeren.js','jong.js','kwaliteit.js','herhalen.js','motivatie.js','toets.js','fit.js','schatten.js','model.js','schema.js','misconcepties.js','aoede.js','taal.js','rekenmachine.js','kerndoelen.js','docent.js','rapport.js','werkblad.js','ouders.js','oudergrafiek.js','oefentoets.js','meting.js','dev.js','contact.js','voorpagina.js','terug.js','schil.js','opnvak.js']
js='\n'.join([r(f) for f in basis]+[open(f,encoding='utf-8').read() for f in niveaus]+[r(f) for f in app])
css=r('app-basis.css')+'\n'+r('app.css')+'\n'+r('huisstijl.css')
shell=r('shell.html').replace('/*CSS*/',css)
url=os.environ.get('ENDPOINT','')
if url: js=js.replace('const DATA_ENDPOINT_URL = "";','const DATA_ENDPOINT_URL = "%s";'%url)
bouw=hashlib.sha1((shell+js).encode('utf-8')).hexdigest()[:10]
js=js.replace("const BOUW = '/*BOUW*/';","const BOUW = '%s';"%bouw)
# De app-code staat in een los bestand met de bouwcode in de naam (app.<bouw>.js). Voordeel op trage Chromebooks:
# de browser bewaart de gecompileerde code van een los script (niet van een script in de pagina), de service worker
# kan het bestand altijd direct uit de cache geven (de naam verandert bij elke nieuwe versie) en bij een nieuwe
# versie hoeft alleen de kleine index.html opnieuw gecontroleerd te worden.
naam='app.%s.js'%bouw
out=shell.replace('<script>\n/*JS*/\n','<script src="%s"></script>\n<script>\n'%naam,1)
assert naam in out, 'shell.html: <script> met /*JS*/ niet gevonden'
dest=sys.argv[1] if len(sys.argv)>1 else os.path.join(d,'..','index.html')
map_=os.path.dirname(os.path.abspath(dest))
for oud in glob.glob(os.path.join(map_,'app.*.js')):
    if re.fullmatch(r'app\.[0-9a-f]{10}\.js',os.path.basename(oud)) and os.path.basename(oud)!=naam: os.remove(oud)
open(os.path.join(map_,naam),'w',encoding='utf-8').write(js)
open(dest,'w',encoding='utf-8').write(out); print(dest,len(out),naam,len(js))
