from PIL import Image, ImageDraw
W,H=1600,1200; BG='#FBEFE5'; K='#C8651A'; LICHT='#F28C28'; INK='#1F2A44'; BL='#2E6BD6'
def blokjes(d,x0,y,n,s=150):
  for i in range(n):
    d.rounded_rectangle([x0+i*s+6,y,x0+(i+1)*s-6,y+s-12],radius=14,fill=BL,outline=INK,width=6)
def potlood(d,x0,y,L,h=110):
  d.rectangle([x0,y,x0+L-140,y+h],fill=LICHT,outline=INK,width=8)
  d.rectangle([x0,y,x0+40,y+h],fill='#E9A7A0',outline=INK,width=8)
  d.polygon([(x0+L-140,y),(x0+L,y+h/2),(x0+L-140,y+h)],fill='#F5D7B5',outline=INK,width=8)
  d.polygon([(x0+L-40,y+h/2-16),(x0+L,y+h/2),(x0+L-40,y+h/2+16)],fill=INK)
def gum(d,x0,y,L,h=140):
  d.rounded_rectangle([x0,y,x0+L,y+h],radius=20,fill='#F2B8C6',outline=INK,width=8)
  d.rectangle([x0+L*0.55,y,x0+L,y+h],fill='#FFFFFF',outline=INK,width=8)
x0=350
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
potlood(d,x0,380,900); blokjes(d,x0,560,6); d.line([(x0,300),(x0,760)],fill=K,width=8)
im.save('/tmp/vf/video-factory/inbox/g3-lengte/06.png')
im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
potlood(d,x0,200,900); blokjes(d,x0,360,6)
gum(d,x0,640,450); blokjes(d,x0,820,3); d.line([(x0,160),(x0,1000)],fill=K,width=8)
im.save('/tmp/vf/video-factory/inbox/g3-lengte/07.png')
