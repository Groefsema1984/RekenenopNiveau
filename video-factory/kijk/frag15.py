import json,sys
sys.path.insert(0,'/tmp/vq'); exec(open('/tmp/vq/dump.py').read().split("if __name__")[0])
VFI='/tmp/vf/video-factory/inbox/'
F5=[
('kf-bs6-stemmen-tellen','bs6-democratie','burgerschap',6,'Kijk: zo stemt de klas',2,4,[
 'Hoeveel kinderen kiezen de dierentuin?|Zeventien|Elf|Achtentwintig|S3|Zeventien kinderen kiezen de dierentuin. Elf kinderen kiezen het bos.',
 'Wat doe je nadat iedereen heeft gestemd?|Je telt de stemmen|Je stemt nog een keer|De juf kiest toch zelf|S4|Eerst stemt iedereen. Daarna tel je de stemmen. Zo beslis je samen.']),
('kf-gs5-tijdvak-namen','gs5-tien-tijdvakken','geschiedenis',5,'Kijk: de namen van de tijdvakken',2,5,[
 'Welk tijdvak komt na Grieken en Romeinen?|Monniken en ridders|Jagers en boeren|Steden en staten|S3|Na Grieken en Romeinen komt het tijdvak monniken en ridders.',
 'Hoe heet tijdvak 9?|Wereldoorlogen|Regenten en vorsten|Televisie en computer|S5|Tijdvak 9 heet wereldoorlogen. Daarna komt televisie en computer.']),
('kf-gs6-primair-secundair','gs6-bronnen','geschiedenis',6,'Kijk: twee soorten bronnen',3,4,[
 'Wie maakte een primaire bron?|Iemand die er toen zelf bij was|Iemand die het later opzocht|Een schrijver van nu|S3|Een primaire bron komt uit de tijd zelf. De maker was er toen zelf bij.',
 'Welk voorbeeld van een secundaire bron noemt het filmpje?|Een schoolboek van nu|Een oude munt|Een dagboek van vroeger|S4|Een schoolboek van nu is een secundaire bron. De maker was er zelf niet bij.']),
('kf-n3-schaduw-maken','n3-licht','nt',3,'Kijk: zo maak je een schaduw',4,7,[
 'Wat zie je achter je hand als je er licht op schijnt?|Een schaduw|Een regenboog|Een lamp|S5|Achter je hand wordt het donker. Dat is een schaduw.',
 'Waar mag je nooit recht in kijken?|In de zon|In een spiegel|In een boek|S7|Kijk nooit recht in de zon. Dat is slecht voor je ogen.']),
('kf-bs5-rechten-voor-iedereen','bs5-mensenrechten','burgerschap',5,'Kijk: rechten voor alle mensen',2,5,[
 'In welk jaar werden de mensenrechten opgeschreven?|In 1948|In 1848|In 2008|S3|Na de Tweede Wereldoorlog schreven landen de mensenrechten op. Dat was in 1948.',
 'Welk recht van kinderen noemt het filmpje?|Naar school gaan|Elke dag snoep krijgen|Een eigen telefoon|S5|Kinderen hebben ook eigen rechten. Bijvoorbeeld het recht om naar school te gaan.']),
]
F=[]
for id_,bron,vak,g,tit,a,b,vr in F5:
    L=json.load(open(VFI+bron+'/lesson.json')); st=starts(bron,L)
    t0=st[a-1]; t1=st[b] if b<len(st) else None
    nv=[]
    for v in vr:
        p=v.split('|'); k=int(p[-2][1:]); p[-2]=str(round(st[k-1]-t0)); nv.append('|'.join(p))
    F.append((id_,bron,vak,g,tit,t0,t1,nv)); print(id_,t0,t1,round(t1-t0-0.45,1),[v.split('|')[-2] for v in nv])
open('/tmp/kf/frag15_tijd.py','w').write('F='+repr(F)+'\n')
