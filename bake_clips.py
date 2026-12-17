"""Offline generator from v1.0 sprite assets, passed as argument."""
from PIL import Image
from pathlib import Path
import math,json,sys,io,cairosvg
ROOT=Path(__file__).parent
SRC=Path(sys.argv[1]); OUT=ROOT/'clips'; OUT.mkdir(exist_ok=True)
W,H=280,280; X,Y=25,25
COLORS={'black':'#080809','gray':'#777980','ginger':'#c96d32','white':'#f0efea','chocolate':'#50382c'}
SPECS={'idle':1,'breath':12,'blink':5,'tail':12,'left':9,'right':9,'upper_left':9,'upper_right':9,'lower_left':9,'lower_right':9,'mouse':12,'pet':24}
for skin in ('black','gray','ginger','white','chocolate'):
 p=SRC/skin; a=json.loads((p/'atlas.json').read_text()); pages=[Image.open(p/n).convert('RGBA') for n in a['pages']]; tail=Image.open(p/a['tail']['pages'][0]).convert('RGBA');
 static={n:Image.open(p/(n+'.png')).convert('RGBA').resize(sz,Image.Resampling.LANCZOS) for n,sz in [('pelvis',(165,104)),('chest',(113,132)),('head',(136,132)),('closed',(136,132))]}
 dest=OUT/skin;dest.mkdir(exist_ok=True);meta={}
 def stamp(im,src,x,y):im.alpha_composite(src,(round(x-X),round(y-Y)))
 for name,n in SPECS.items():
  cols=min(n,6); rows=math.ceil(n/cols); sheet=Image.new('RGBA',(cols*W,rows*H)); frames=[]
  for i in range(n):
   t=i/max(1,n-1); amp=math.sin(math.pi*t); lean=-30*amp if name=='mouse' else (2*math.sin(2*math.pi*t) if name=='pet' else 0); bob=round(2*amp if name not in ('idle','blink','tail') else 0)
   im=Image.new('RGBA',(W,H)); k=round(150+9*math.sin(2*math.pi*t)) if name=='tail' else 150
   _,u,v,w,h,ox,oy=a['tail']['frames'][str(k)];stamp(im,tail.crop((u,v,u+w,v+h)),24+ox,28+oy)
   stamp(im,static['pelvis'],102,155); stamp(im,static['chest'],120+lean*.65,109+bob)
   hx=round(lean);hy=bob; closed=(name=='blink' and 0<i<n-1) or (name=='pet' and 2<i<n-3)
   stamp(im,static['closed' if closed else 'head'],110+hx,30+hy)
   for side in (0,1):
    ex,ey=153+51*side,228
    if name=='mouse' and side==0: ex+=(66-ex)*amp;ey+=(271-ey)*amp
    elif name.endswith('left' if side==0 else 'right'):
     targetx=135 if side==0 else 235;targety=282 if name.startswith('upper') else 256 if name.startswith('lower') else 269
     ex+=(targetx-ex)*amp;ey+=(targety-ey)*amp
    sx=(143 if side==0 else 211)+lean*.85;sy=169+bob+max(0,ey-238)*.60
    dx,dy=ex-sx,ey-sy; sign=-1 if side==0 else 1
    # Render a continuous smooth curve offline, with a fixed maximum reach.
    length=math.hypot(dx,dy)
    if length>125:dx*=125/length;dy*=125/length
    ex,ey=sx+dx,sy+dy; elbow=sx+dx/2+sign*13; color=COLORS[skin]
    path=f'M{sx} {sy} C{elbow} {sy+22} {elbow} {ey-14} {ex} {ey}'
    body=''.join(f'<path d="{path}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linecap="round"/>' for width,col in ((27,'#444448'),(24,color)))
    body+=f'<ellipse cx="{ex}" cy="{ey+1.5}" rx="15" ry="11.5" fill="{color}"/>'
    body+=''.join(f'<path d="M{ex+j} {ey+5} l1 5" stroke="#656568" stroke-width="1.1" stroke-linecap="round"/>' for j in (-6,2,10))
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="{X} {Y} {W} {H}">{body}</svg>'
    im.alpha_composite(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert('RGBA'))
   u=i%cols*W;v=i//cols*H;sheet.paste(im,(u,v));frames.append([u,v,hx,hy,closed])
  sheet.save(dest/f'{name}.png',optimize=True);meta[name]=frames
 (dest/'clips.json').write_text(json.dumps(meta,separators=(',',':')))
 print(skin,sum(SPECS.values()),flush=True)
for name in ('keyboard','mouse','pupil','smile'):
 im=Image.open(SRC/(name+'.png'));im.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS).save(OUT/(name+'.png'))
