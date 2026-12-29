import json,os
L=[]
def les(slug,vak,groep,titel,leerdoel,scenes):
    for i,s in enumerate(scenes,1): s['id']=i; s.setdefault('sfeer','licht')
    L.append(dict(slug=slug,vak=vak,groep=groep,titel=titel,leerdoel=leerdoel,scenes=scenes))
T=lambda stem,kop,tekst:dict(layout='titel',stem=stem,kop=kop,tekst=tekst)
U=lambda stem,kop,tekst,c=None,**k:dict(layout='uitleg',stem=stem,kop=kop,tekst=tekst,**({'component':c} if c else {}),**k)
S=lambda stem,kop,punten,c=None:dict(layout='stappen',stem=stem,kop=kop,punten=punten,**({'component':c} if c else {}))
V=lambda stem,l,r:dict(layout='vergelijk',stem=stem,links=l,rechts=r)
Q=lambda stem,vraag,opties,antw,astem,c=None,**k:dict(layout='quiz',stem=stem,vraag=vraag,opties=opties,antwoord=antw,antwoord_stem=astem,**({'component':c} if c else {}),**k)
Z=lambda stem,punten:dict(layout='samenvatting',stem=' '.join(p if p.endswith(('?','!')) else p.rstrip('.')+'.' for p in punten),kop='Dit weet je nu',punten=punten)
K=lambda kop,tekst,soort:dict(kop=kop,tekst=tekst,soort=soort)

