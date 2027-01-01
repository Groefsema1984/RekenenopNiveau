import re,subprocess,os,sys
exec(open('/tmp/kf/frag12_tijd.py').read())
M='/home/user/op-niveau-media/uitleg/films/'
def ts(t):
  h,m,s=t.split(':'); return int(h)*3600+int(m)*60+float(s)
def fm(x):
  x=max(0,x); h=int(x//3600); m=int(x%3600//60); s=x%60; return f'{h:02d}:{m:02d}:{s:06.3f}'
for id_,bron,vak,g,tit,a,b,vr in F:
  os.makedirs(f'out12/{vak}',exist_ok=True)
  e=b-0.45
  subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(a),'-to',str(e),'-i',f'{M}{vak}/{bron}.mp4','-c:v','libx264','-crf','30','-preset','medium','-c:a','aac','-b:a','64k','-ac','1','-movflags','+faststart',f'out12/{vak}/{id_}.mp4'],check=True)
  subprocess.run(['ffmpeg','-loglevel','error','-y','-ss','2','-i',f'out12/{vak}/{id_}.mp4','-frames:v','1','-q:v','4',f'out12/{vak}/{id_}-poster.jpg'],check=True)
  src=open(f'{M}{vak}/{bron}.vtt').read().split('\n\n'); out=['WEBVTT']
  for blk in src[1:]:
    ls=blk.strip().split('\n')
    if not ls or '-->' not in ls[0]: continue
    m=re.match(r'(\S+) --> (\S+)(.*)',ls[0]); s0,s1=ts(m.group(1)),ts(m.group(2))
    if s1<=a or s0>=e: continue
    out.append(f'{fm(max(s0,a)-a)} --> {fm(min(s1,e)-a)}{m.group(3)}\n'+'\n'.join(ls[1:]))
  open(f'out12/{vak}/{id_}.vtt','w').write('\n\n'.join(out)+'\n')
  print(id_, os.path.getsize(f'out12/{vak}/{id_}.mp4')//1024,'KB', len(out)-1,'cues')
