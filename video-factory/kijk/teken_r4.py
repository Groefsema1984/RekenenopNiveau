from PIL import Image, ImageDraw
W,H=1600,1200; BG='#FBEFE5'; INK='#1F2A44'; LICHT='#F28C28'; K='#C8651A'
def potlood(d,x0,y,L,h=120,kleur=LICHT):
  d.rectangle([x0,y,x0+L-150,y+h],fill=kleur,outline=INK,width=8)
  d.rectangle([x0,y,x0+44,y+h],fill='#E9A7A0',outline=INK,width=8)
  d.polygon([(x0+L-150,y),(x0+L,y+h/2),(x0+L-150,y+h)],fill='#F5D7B5',outline=INK,width=8)
  d.polygon([(x0+L-45,y+h/2-17),(x0+L,y+h/2),(x0+L-45,y+h/2+17)],fill=INK)
V='/tmp/vf/video-factory/inbox/'
for nr,lijn in [('02',False),('04',True)]:
  im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
  potlood(d,300,380,1050); potlood(d,300,640,600,kleur='#2E6BD6')
  if lijn: d.line([(300,300),(300,840)],fill=K,width=8); d.line([(1350,300),(1350,560)],fill='#2E9E5B',width=10)
  im.save(V+f'g3-lengte/{nr}.png')
# v6 borden
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); cx,cy,r=800,560,420
p=[(cx-r,cy-r*0.6),(cx+r,cy-r*0.6),(cx,cy+r*0.95)]
d.polygon(p,fill='#D7262E'); 
q=[(cx-r*0.68,cy-r*0.42),(cx+r*0.68,cy-r*0.42),(cx,cy+r*0.58)]
d.polygon(q,fill='white'); d.line(p+[p[0]],fill=INK,width=6)
im.save(V+'v6-haaientanden/04.png')
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); r=430
ruit=lambda r:[(cx,cy-r),(cx+r,cy),(cx,cy+r),(cx-r,cy)]
d.polygon(ruit(r),fill=INK); d.polygon(ruit(r-14),fill='white'); d.polygon(ruit(r-110),fill='#F6C400'); d.polygon(ruit(r-110),outline=INK,width=6)
im.save(V+'v6-haaientanden/05.png')
