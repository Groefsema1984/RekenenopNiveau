import json,sys
sys.path.insert(0,'/tmp/vq'); exec(open('/tmp/vq/dump.py').read().split("if __name__")[0])
VFI='/tmp/vf/video-factory/inbox/'
F5=[
('kf-bs7-vooroordeel','bs7-diversiteit','burgerschap',7,'Kijk: verschillen en vooroordelen',5,7,[
 'Wat kun je volgens het filmpje leren van verschillen?|Nieuw eten proeven en nieuwe verhalen horen|Dat iedereen hetzelfde moet zijn|Dat je beter alleen kunt spelen|S5|Verschillen kunnen fijn zijn. Je proeft nieuw eten of hoort nieuwe verhalen.',
 'Wat is een vooroordeel?|Een mening over een groep die je niet kent|Een mening die je eerst goed hebt uitgezocht|Een regel uit de Grondwet|S7|Een vooroordeel is een mening over een groep, terwijl je de mensen niet kent. Vaak klopt die niet.']),
('kf-bs6-wet-en-straf','bs6-regels','burgerschap',6,'Kijk: wetten en straffen',5,7,[
 'Wie maakt de wetten samen met de regering?|De Tweede en de Eerste Kamer|De burgemeester en de politie|De koning helemaal alleen|S5|De regering maakt de wetten samen met de Tweede en de Eerste Kamer.',
 'Welke straf noemt het filmpje als voorbeeld?|Een boete|Een week geen school|Een brief aan je ouders|S6|Houd je je niet aan de wet? Dan kun je een straf krijgen, bijvoorbeeld een boete.']),
('kf-gs3-vensters','gs3-canon','geschiedenis',3,'Kijk: de vensters van de canon',2,7,[
 'Hoeveel verhalen staan er op de lijst?|Vijftig|Tien|Honderd|S4|Er staan vijftig verhalen op de lijst.',
 'Welk venster noemt het filmpje?|De hunebedden|De ridders|De treinen|S6|Een venster gaat over de hunebedden. Een ander over de Romeinen.']),
('kf-bs3-anders-zijn','bs3-iedereen-anders','burgerschap',3,'Kijk: iedereen is anders',2,6,[
 'Wat doen sommige kinderen thuis?|Een andere taal spreken|Nooit slapen|Alleen soep eten|S5|Sommige kinderen spreken thuis een andere taal.',
 'Wat maakt de klas juist leuk?|Dat iedereen anders is|Dat iedereen hetzelfde is|Dat niemand praat|S6|Anders zijn is niet raar. Het maakt de klas juist leuk.']),
('kf-bs4-zo-help-je-mee','bs4-meedoen','burgerschap',4,'Kijk: zo help je mee',2,5,[
 'Wat doe je als iemand iets niet snapt?|Je helpt hem|Je lacht om hem|Je loopt weg|S3|Zo help je mee: je helpt als iemand iets niet snapt.',
 'Wie staat er alleen op het plein?|Noor|Bram|Sam|S4|Staat Noor alleen op het plein? Vraag of ze meedoet.']),
]
F=[]
for id_,bron,vak,g,tit,a,b,vr in F5:
    L=json.load(open(VFI+bron+'/lesson.json')); st=starts(bron,L)
    t0=st[a-1]; t1=st[b] if b<len(st) else None
    nv=[]
    for v in vr:
        p=v.split('|'); k=int(p[-2][1:]); p[-2]=str(round(st[k-1]-t0)); nv.append('|'.join(p))
    F.append((id_,bron,vak,g,tit,t0,t1,nv)); print(id_,t0,t1,round(t1-t0-0.45,1),[v.split('|')[-2] for v in nv])
open('/tmp/kf/frag16_tijd.py','w').write('F='+repr(F)+'\n')
