from PIL import Image, ImageDraw, ImageFont
import math,glob
W,H=1600,1200; BG='#FBEFE5'; K='#C8651A'; LICHT='#F28C28'; INK='#1F2A44'
FONT=(glob.glob('/tmp/vf/video-factory/remotion/public/fonts/*lack*')+glob.glob('/tmp/vf/video-factory/remotion/public/fonts/*old*')+['/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'])[0]
def canvas(): im=Image.new('RGB',(W,H),BG); return im,ImageDraw.Draw(im)
def stippel(d,p1,p2,kl=INK,w=10,s=34):
  (x1,y1),(x2,y2)=p1,p2; L=math.hypot(x2-x1,y2-y1); n=int(L//s)
  for i in range(0,n,2):
    a=i/n; b=min(1,(i+1)/n); d.line([(x1+(x2-x1)*a,y1+(y2-y1)*a),(x1+(x2-x1)*b,y1+(y2-y1)*b)],fill=kl,width=w)
def vlinder(as_=True,label=False):
  im,d=canvas(); cx=W//2
  for sgn in (1,-1):
    up=[(cx,560),(cx+sgn*120,330),(cx+sgn*380,220),(cx+sgn*470,330),(cx+sgn*400,560)]
    dn=[(cx,600),(cx+sgn*360,620),(cx+sgn*400,820),(cx+sgn*260,920),(cx+sgn*90,820)]
    d.polygon(up,fill=LICHT,outline=K,width=10); d.polygon(dn,fill=K,outline=K,width=10)
    d.ellipse([cx+sgn*300-55,380-55,cx+sgn*300+55,380+55],fill=BG)
    d.ellipse([cx+sgn*230-38,760-38,cx+sgn*230+38,760+38],fill=BG)
  d.rounded_rectangle([cx-26,300,cx+26,920],radius=26,fill=INK)
  d.line([(cx,300),(cx-90,200)],fill=INK,width=10); d.line([(cx,300),(cx+90,200)],fill=INK,width=10)
  if as_: stippel(d,(cx,110),(cx,1100),kl='#2E6BD6',w=12)
  if label:
    f=ImageFont.truetype(FONT,64); d.text((cx+40,1040),'spiegelas',font=f,fill='#2E6BD6')
  return im
def vierkant():
  im,d=canvas(); a=380; cx,cy=W//2,H//2
  d.rectangle([cx-a,cy-a,cx+a,cy+a],fill=LICHT,outline=K,width=14)
  for p,q in [((cx,cy-a-80),(cx,cy+a+80)),((cx-a-80,cy),(cx+a+80,cy)),((cx-a-60,cy-a-60),(cx+a+60,cy+a+60)),((cx-a-60,cy+a+60),(cx+a+60,cy-a-60))]:
    stippel(d,p,q,kl='#2E6BD6',w=10)
  return im
def letters(ls,assen):
  im,d=canvas(); f=ImageFont.truetype(FONT,560); n=len(ls); sp=W//n
  for i,(l,a) in enumerate(zip(ls,assen)):
    cx=sp*i+sp//2; bb=d.textbbox((0,0),l,font=f); w=bb[2]-bb[0]
    d.text((cx-w/2-bb[0],H/2-(bb[3]-bb[1])/2-bb[1]),l,font=f,fill=K)
    if a: stippel(d,(cx,130),(cx,1070),kl='#2E6BD6',w=12)
  return im
import sys; out=sys.argv[1]
vlinder(False).save(f'{out}/02.png'); vlinder(True,False).save(f'{out}/03.png'); vierkant().save(f'{out}/05.png')
letters(['A'],[True]).save(f'{out}/06.png'); letters(['T','F','G'],[True,False,False]).save(f'{out}/07.png')
