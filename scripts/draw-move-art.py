"""Draws assets/moves/*.svg and prints the move-to-drawing tables used by cardArt() in server/game-core.mjs.
Run after adding moves: python3 scripts/draw-move-art.py, then paste the printed tables if they changed."""
import math,random,os,re,json,subprocess
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W,H=320,220
P={'Fire':('#3a0f1e','#8e2323','#e8562a','#ff9a2e','#ffd95e','#fff6cf'),
'Water':('#0b1f4a','#14498c','#2b83d6','#58b8f2','#a6e6ff','#f2fdff'),
'Thunder':('#241a4d','#4b3392','#c98a12','#f7bd22','#ffe66b','#fffbdc'),
'Grass':('#0d2f2b','#1b5d45','#3a9a4e','#7ac74f','#c4ec76','#f7ffd9'),
'Dark':('#120f2b','#2d2459','#5c3fa3','#9166de','#c9a5ff','#f6edff'),
'Psychic':('#2c0f44','#6a2183','#c23f9e','#f277b6','#ffb7d8','#fff0f8'),
'Fight':('#33160f','#74361d','#b9622a','#e0934a','#f6c988','#fff3dd'),
'Steel':('#141f33','#33475f','#6b8299','#9fb4c6','#d3e0ea','#ffffff'),
'Incolor':('#2a2550','#51498a','#8d7fc4','#bcaee6','#e4dbfb','#ffffff')}
def rnd(s): return random.Random(s)
def flame(x,y,w,h,a,c,o=1,bend=.25):
  return f'<path transform="translate({x:.1f} {y:.1f}) rotate({a:.1f})" fill="{c}" opacity="{o}" d="M0 {w*.5:.1f}C{-w*.62:.1f} {w*.45:.1f} {-w*.62:.1f} {-h*.25:.1f} {-w*.2:.1f} {-h*.5:.1f}C{-w*.12:.1f} {-h*.7:.1f} {w*bend:.1f} {-h*.78:.1f} {w*bend:.1f} {-h:.1f}C{w*.62:.1f} {-h*.62:.1f} {w*.72:.1f} {-h*.05:.1f} {w*.42:.1f} {w*.3:.1f}C{w*.28:.1f} {w*.5:.1f} {w*.1:.1f} {w*.52:.1f} 0 {w*.5:.1f}Z"/>'
def bg(p,seed,cx=.5,cy=.5,rays=True):
  r=rnd(seed);s=f'<defs><radialGradient id="g" cx="{cx}" cy="{cy}" r=".78"><stop offset="0" stop-color="{p[2]}"/><stop offset=".42" stop-color="{p[1]}"/><stop offset="1" stop-color="{p[0]}"/></radialGradient><radialGradient id="h"><stop offset="0" stop-color="{p[5]}" stop-opacity=".95"/><stop offset=".35" stop-color="{p[4]}" stop-opacity=".55"/><stop offset="1" stop-color="{p[3]}" stop-opacity="0"/></radialGradient></defs><rect width="{W}" height="{H}" fill="url(#g)"/>'
  if rays:
    for i in range(16):
      a=i*22.5+r.uniform(-7,7);w=r.uniform(2,6);x,y=cx*W,cy*H
      q=[(x+math.cos(math.radians(a+d))*L,y+math.sin(math.radians(a+d))*L) for d,L in((0,30),(w,330),(-w,330))]
      s+=f'<path fill="{p[3]}" opacity=".1" d="M'+'L'.join(f'{u:.0f} {v:.0f}' for u,v in q)+'Z"/>'
  return s
def glow(x,y,r,o=1): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#h)" opacity="{o}"/>'
def sparks(p,seed,n=16,box=(0,0,W,H)):
  r=rnd(seed);s=''
  for i in range(n):
    x,y=r.uniform(box[0],box[2]),r.uniform(box[1],box[3]);k=r.uniform(1.5,4.5)
    s+=f'<path fill="{r.choice(p[3:])}" opacity="{r.uniform(.6,1):.2f}" d="M{x:.0f} {y-k*1.6:.0f}L{x+k:.0f} {y:.0f}L{x:.0f} {y+k*1.6:.0f}L{x-k:.0f} {y:.0f}Z"/>'
  return s
def slash(x1,y1,x2,y2,w,b,c,o=1):
  mx,my=(x1+x2)/2,(y1+y2)/2;dx,dy=x2-x1,y2-y1;L=math.hypot(dx,dy);nx,ny=-dy/L,dx/L
  return f'<path fill="{c}" opacity="{o}" d="M{x1:.0f} {y1:.0f}Q{mx+nx*(b+w):.0f} {my+ny*(b+w):.0f} {x2:.0f} {y2:.0f}Q{mx+nx*(b-w):.0f} {my+ny*(b-w):.0f} {x1:.0f} {y1:.0f}Z"/>'
def bolt(x1,y1,x2,y2,seed,w,c,n=6,j=13):
  r=rnd(seed);pts=[(x1,y1)]
  L=math.hypot(x2-x1,y2-y1);nx,ny=-(y2-y1)/L,(x2-x1)/L
  for i in range(1,n):
    t=i/n;k=r.uniform(-j,j);pts.append((x1+(x2-x1)*t+nx*k,y1+(y2-y1)*t+ny*k))
  pts.append((x2,y2));d='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in pts)
  return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="bevel" stroke-linecap="round"/>'
def star(x,y,R,r,n,c,rot=0,o=1):
  q=[]
  for i in range(n*2):
    k=R if i%2==0 else r;a=math.radians(rot+i*180/n);q.append(f'{x+math.cos(a)*k:.0f} {y+math.sin(a)*k:.0f}')
  return f'<path fill="{c}" opacity="{o}" d="M{"L".join(q)}Z"/>'
def shield(x,y,k,p):
  f=lambda s:f'M0 {-60*s}C{22*s} {-46*s} {38*s} {-42*s} {52*s} {-42*s}C{54*s} {8*s} {38*s} {44*s} 0 {66*s}C{-38*s} {44*s} {-54*s} {8*s} {-52*s} {-42*s}C{-38*s} {-42*s} {-22*s} {-46*s} 0 {-60*s}Z'
  return f'<g transform="translate({x} {y}) scale({k})"><path d="{f(1.12)}" fill="{p[5]}"/><path d="{f(1)}" fill="{p[2]}"/><path d="M0 -60C22 -46 38 -42 52 -42C54 8 38 44 0 66Z" fill="{p[1]}" opacity=".55"/><path d="{f(.72)}" fill="{p[3]}"/><path d="M0 -43C-16 -33 -27 -30 -37 -30C-39 6 -27 32 0 47Z" fill="{p[4]}"/></g>'
A={}
def flamewheel():
  p=P['Fire'];s=bg(p,1);cx,cy=160,112;s+=glow(cx,cy,140,.8)
  for R,n,w,h,c in((62,13,46,70,p[2]),(58,13,36,54,p[3]),(54,13,26,38,p[4])):
    for i in range(n):
      a=i*360/n+(0 if c==p[2] else 5);x=cx+math.cos(math.radians(a))*R;y=cy+math.sin(math.radians(a))*R
      s+=flame(x,y,w,h,a+90+48,c)
  s+=f'<circle cx="{cx}" cy="{cy}" r="47" fill="{p[0]}"/><circle cx="{cx}" cy="{cy}" r="47" fill="none" stroke="{p[5]}" stroke-width="6"/>'
  for i in range(3): s+=f'<g transform="rotate({i*120} {cx} {cy})">'+slash(cx-30,cy-22,cx+34,cy-18,5,-14,p[3])+'</g>'
  return s+star(cx,cy,19,7,4,p[4],45)+sparks(p,4,22)
def ember():
  p=P['Fire'];s=bg(p,2,.7,.62)
  for x,y,k in((228,140,1.15),(128,86,.78),(98,166,.55)):
    s+=glow(x,y,78*k,.8)
    for w,h,c in((66,150,p[2]),(48,108,p[3]),(32,70,p[4]),(17,34,p[5])): s+=flame(x,y,w*k,h*k,-62,c)
  return s+sparks(p,9,26)
def fang(p,fl=True,seed=5):
  s=bg(p,seed);s+=glow(160,110,150,.7)
  if fl:
    r=rnd(3)
    for i in range(9):
      x=22+i*35;s+=flame(x,212,52,r.uniform(80,135),r.uniform(-10,10),p[2])+flame(x+6,214,34,r.uniform(50,84),r.uniform(-8,8),p[3])
    for i in range(8): s+=flame(40+i*35,2,48,r.uniform(60,96),180+r.uniform(-10,10),p[2],.95)
  def tooth(x,y,w,h,d): 
    return f'<path fill="{p[5]}" d="M{x-w/2} {y}C{x-w/2} {y+d*h*.45} {x-w*.12} {y+d*h*.8} {x+w*.05} {y+d*h}C{x+w*.3} {y+d*h*.7} {x+w/2} {y+d*h*.4} {x+w/2} {y}Z"/><path fill="{p[4]}" opacity=".75" d="M{x+w*.12} {y}C{x+w*.2} {y+d*h*.45} {x+w*.12} {y+d*h*.8} {x+w*.05} {y+d*h}C{x+w*.3} {y+d*h*.7} {x+w/2} {y+d*h*.4} {x+w/2} {y}Z"/>'
  s+=f'<path fill="{p[0]}" d="M20 0H300C290 40 240 56 160 56S30 40 20 0Z"/><path fill="{p[0]}" d="M36 220H284C274 184 230 172 160 172S46 184 36 220Z"/>'
  for x,y,w,h in((78,40,34,72),(118,50,24,38),(160,53,24,34),(202,50,24,38),(242,40,34,72)): s+=tooth(x,y,w,h,1)
  for x,y,w,h in((100,184,30,56),(138,177,22,30),(182,177,22,30),(220,184,30,56)): s+=tooth(x,y,w,h,-1)
  return s+sparks(p,7,14)
def howl():
  p=P['Incolor'];s=bg(p,3,.72,.36,False)+f'<circle cx="226" cy="78" r="52" fill="{p[5]}"/><circle cx="244" cy="66" r="9" fill="{p[4]}"/><circle cx="212" cy="94" r="13" fill="{p[4]}"/><circle cx="206" cy="58" r="6" fill="{p[4]}"/>'
  s+=f'<path fill="{p[1]}" d="M0 176C60 132 108 176 160 158S260 128 320 164V220H0Z"/><path fill="{p[0]}" d="M0 220V150C34 146 52 168 78 184C108 202 150 196 200 206L320 220Z"/>'
  for i,r in enumerate((44,76,108,142)):
    a0,a1=math.radians(-70),math.radians(-8);x,y=52,152
    s+=f'<path d="M{x+math.cos(a0)*r:.0f} {y+math.sin(a0)*r:.0f}A{r} {r} 0 0 1 {x+math.cos(a1)*r:.0f} {y+math.sin(a1)*r:.0f}" fill="none" stroke="#ffd36a" stroke-width="{11-i*2}" stroke-linecap="round" opacity="{1-i*.17:.2f}"/>'
  return s+sparks(p,12,12,(0,0,180,90))
def claws(p,seed,n=3):
  s=bg(p,seed)+glow(165,110,130,.6)
  for i in range(n):
    d=(i-(n-1)/2)*50;s+=slash(228+d,16+abs(d)*.2,84+d,204-abs(d)*.2,15,-14,p[0],.55)+slash(224+d,14+abs(d)*.2,80+d,202-abs(d)*.2,14,-14,p[3])+slash(220+d,22,90+d,192,7,-13,p[5])
  return s+sparks(p,seed,20)
def pounce():
  p=P['Fight'];s=bg(p,6,.56,.55)
  s+=star(178,120,104,52,9,p[3],8)+star(178,120,78,40,9,p[4],20)+star(178,120,48,24,9,p[5],4)
  for i in range(7):
    y=18+i*29;s+=slash(-10,y,70+((i*37)%50),y+8,4,0,p[5],.75)
  def pad(x,y,k,a): return f'<g transform="translate({x} {y}) rotate({a}) scale({k})" fill="{p[0]}"><path d="M0 -6C16 -6 28 10 26 22C24 34 10 30 0 30S-24 34 -26 22C-28 10 -16 -6 0 -6Z"/><ellipse cx="-27" cy="-12" rx="8" ry="12" transform="rotate(-24 -27 -12)"/><ellipse cx="-10" cy="-26" rx="8.500" ry="13"/><ellipse cx="10" cy="-26" rx="8.500" ry="13"/><ellipse cx="27" cy="-12" rx="8" ry="12" transform="rotate(24 27 -12)"/></g>'
  return s+pad(178,124,1.25,64)
def guard(t,seed):
  p=P[t];s=bg(p,seed)+glow(160,110,140,.9)
  for r in(92,112): s+=f'<circle cx="160" cy="110" r="{r}" fill="none" stroke="{p[4]}" stroke-width="3" stroke-dasharray="{r*.7:.0f} {r*.35:.0f}" opacity=".7"/>'
  s+=shield(160,112,1.28,p)
  return s+star(232,42,18,4,4,p[5],0)+star(92,166,12,3,4,p[5],0)+sparks(p,seed,12)
def growl():
  p=P['Dark'];q=P['Fire'];s=bg(p,8,.5,.5)
  s+=f'<path fill="{p[0]}" d="M20 220C24 130 50 70 74 22C96 34 112 46 124 58C146 50 174 50 196 58C208 46 224 34 246 22C270 70 296 130 300 220Z"/>'
  for m in(1,-1):
    s+=f'<g transform="translate(160 0) scale({m} 1)"><path fill="{q[2]}" d="M22 116C40 90 72 84 92 88C88 114 60 130 34 128Z"/><path fill="{q[4]}" d="M32 114C46 96 68 92 82 95C78 112 58 122 40 121Z"/><ellipse cx="58" cy="107" rx="4.500" ry="13" fill="{p[0]}"/></g>'
  for i in range(3): s+=f'<path d="M{116+i*4} {164+i*15}Q160 {182+i*15} {204-i*4} {164+i*15}" fill="none" stroke="{p[3]}" stroke-width="4" stroke-linecap="round" opacity="{.8-i*.2:.1f}"/>'
  return s
def web():
  p=P['Thunder'];s=bg(p,10)+glow(160,110,140,.9);cx,cy=160,110;sp=[i*45+12 for i in range(8)]
  pt=lambda a,r:(cx+math.cos(math.radians(a))*r*1.18,cy+math.sin(math.radians(a))*r*.92)
  for w,c in((9,p[3]),(4,p[5])):
    for i,a in enumerate(sp):
      x,y=pt(a,170);s+=bolt(cx,cy,x,y,i+3,w*.8,c,7,7)
    for r in(34,66,100):
      d=''
      for i,a in enumerate(sp):
        x,y=pt(a,r);x2,y2=pt(a+45,r);mx,my=pt(a+22.5,r*.78);d+=f'M{x:.0f} {y:.0f}Q{mx:.0f} {my:.0f} {x2:.0f} {y2:.0f}'
      s+=f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w*.75}" stroke-linecap="round"/>'
  return s+star(cx,cy,30,9,4,p[5],45)+sparks(p,11,16)
def bubbles():
  p=P['Water'];s=bg(p,14,.25,.7);r=rnd(8)
  for i in range(5): s+=slash(-20,190-i*16,330,60-i*22,7-i*.7,-16,p[3],.35)
  for i in range(17):
    t=i/16;x=30+t*265+r.uniform(-12,12);y=182-t*130+r.uniform(-34,34);k=9+t*21*r.uniform(.6,1.2)
    s+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{k:.0f}" fill="{p[3]}" opacity=".55"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{k:.0f}" fill="none" stroke="{p[5]}" stroke-width="2.500"/><ellipse cx="{x-k*.35:.0f}" cy="{y-k*.4:.0f}" rx="{k*.28:.1f}" ry="{k*.18:.1f}" fill="{p[5]}" transform="rotate(-35 {x-k*.35:.0f} {y-k*.4:.0f})"/>'
  return s
def slam():
  p=P['Fight'];s=bg(p,15,.5,.8);r=rnd(21)
  s+=star(160,176,130,60,11,p[3],0)+star(160,176,92,40,11,p[4],14)+f'<path fill="{p[0]}" d="M0 220V182L58 170L96 186L128 176L160 198L190 174L230 188L268 168L320 184V220Z"/>'
  for x,y,k,a in((160,84,44,10),(70,92,25,40),(252,84,27,-20),(112,36,15,60),(218,30,14,10),(36,142,15,0),(288,136,14,30)):
    q=[(x+math.cos(math.radians(a+i*60))*k*r.uniform(.85,1.12),y+math.sin(math.radians(a+i*60))*k*r.uniform(.85,1.12)) for i in range(6)]
    f=lambda z:'M'+'L'.join(f'{u:.0f} {v:.0f}' for u,v in z)+'Z'
    s+=f'<path d="{f(q)}" fill="{p[1]}"/><path d="{f([q[3],q[4],q[5],(x,y)])}" fill="{p[3]}"/><path d="{f([q[2],q[3],(x,y)])}" fill="{p[2]}"/>'
  return s
def crescent():
  p=P['Dark'];s=bg(p,17)+glow(160,110,130,.7)
  s+=slash(60,30,270,176,22,48,p[3])+slash(66,36,262,172,11,46,p[5])+slash(256,24,62,186,20,44,p[2],.95)+slash(250,32,70,180,9,43,p[4])
  return s+star(160,108,46,9,4,p[5],0)+star(160,108,26,8,4,p[4],45)+sparks(p,18,20)
def gears():
  p=P['Steel'];q=P['Fire'];s=bg(p,19,.4,.5)
  for w,h,c in((92,190,q[2]),(66,140,q[3]),(40,92,q[4])): s+=flame(206,128,w,h,84,c)
  def gear(x,y,R,n,a,c1,c2):
    t=''.join(f'<rect x="{x-R*.17:.0f}" y="{y-R*1.2:.0f}" width="{R*.34:.0f}" height="{R*.5:.0f}" rx="3" transform="rotate({a+i*360/n:.0f} {x} {y})"/>' for i in range(n))
    return f'<g fill="{c1}">{t}<circle cx="{x}" cy="{y}" r="{R}"/></g><circle cx="{x}" cy="{y}" r="{R*.76:.0f}" fill="{c2}"/><circle cx="{x}" cy="{y}" r="{R*.36:.0f}" fill="{p[0]}"/>'
  s+=gear(130,112,66,10,0,p[4],p[3])+gear(60,54,32,8,12,p[3],p[2])
  return s+star(130,112,16,5,4,p[5],20)+sparks(q,20,18,(150,40,320,200))
def dew():
  p=P['Psychic'];w=P['Water'];s=bg(p,22)+glow(160,112,150,1)
  for r in(66,92,118): s+=f'<ellipse cx="160" cy="180" rx="{r}" ry="{r*.22:.0f}" fill="none" stroke="{p[4]}" stroke-width="4" opacity="{1.2-r/118:.2f}"/>'
  d=lambda x,y,k,a,b:f'<g transform="translate({x} {y}) scale({k})"><path fill="{a}" d="M0 -62C12 -32 42 -4 42 26A42 42 0 0 1 -42 26C-42 -4 -12 -32 0 -62Z"/><path fill="{b}" d="M-4 -34C-14 -12 -28 4 -28 26A28 28 0 0 0 -8 52C-20 30 -12 0 -4 -34Z"/></g>'
  s+=d(160,106,1.3,w[3],w[5])+d(74,92,.5,w[4],w[5])+d(250,74,.42,w[4],w[5])
  return s+star(222,132,18,4,4,p[5])+star(110,46,13,3,4,p[5])+sparks(p,23,14)
def guardflame():
  p=P['Fire'];s=bg(p,41)+glow(160,110,150,.9)
  for m in(-1,1):
    for i,(dx,h) in enumerate(((104,120),(82,160),(58,185))):
      for w,k,c in((60,1,p[2]),(42,.72,p[3]),(24,.42,p[4])): s+=flame(160+m*dx,190,w,h*k,m*(16-i*5),c)
  return s+shield(160,112,1.15,p)+sparks(p,42,18)
def wildfire():
  p=P['Fire'];s=bg(p,43,.5,.9)+glow(160,190,190,1);r=rnd(5)
  for w,h,c,n in((74,185,p[1],8),(66,150,p[2],7),(52,108,p[3],7),(34,66,p[4],8)):
    for i in range(n): s+=flame(10+i*300/(n-1)+r.uniform(-10,10),206,w,h*r.uniform(.7,1.05),r.uniform(-9,14),c)
  return s+f'<path fill="{p[0]}" d="M0 206C60 192 110 214 170 202S280 194 320 206V220H0Z"/>'+sparks(p,44,26,(0,0,320,130))
def helping():
  p=P['Incolor'];q=P['Thunder'];s=bg(p,51)+glow(160,110,150,.9)
  def ch(x,y,k,c): return f'<path transform="translate({x} {y}) scale({k})" fill="{c}" d="M0 -40L52 14V44L0 -8L-52 44V14Z"/>'
  for y,k in((64,1.25),(112,1.25),(160,1.25)): s+=ch(160,y+7,k,p[0])+ch(160,y,k,q[4] if y<100 else q[3] if y<150 else q[2])
  for x,y in((62,120),(258,120)): s+=ch(x,y,.55,p[4])+ch(x,y+36,.55,p[3])
  return s+star(74,58,18,4,4,p[5])+star(250,60,14,4,4,p[5])+sparks(p,52,16)
P['Dragon']=('#171a4d','#2f3591','#5b57d6','#8b83f0','#c3bcff','#f5f3ff')
Q=P
def sd(p): return sum(map(ord,p[2]))
def pl(pts): return 'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in pts)+'Z'
def m_ember(p):
  s=bg(p,sd(p),.7,.62)
  for x,y,k in((228,140,1.15),(128,86,.78),(98,166,.55)):
    s+=glow(x,y,78*k,.8)
    for w,h,c in((66,150,p[2]),(48,108,p[3]),(32,70,p[4]),(17,34,p[5])): s+=flame(x,y,w*k,h*k,-62,c)
  return s+sparks(p,9,26)
def m_flames(p):
  s=bg(p,43,.5,.9)+glow(160,190,190,1);r=rnd(5)
  for w,h,c,n in((74,185,p[2],8),(60,140,p[3],7),(42,90,p[4],7),(24,48,p[5],7)):
    for i in range(n): s+=flame(10+i*300/(n-1)+r.uniform(-10,10),206,w,h*r.uniform(.7,1.05),r.uniform(-9,14),c)
  return s+f'<path fill="{p[0]}" d="M0 206C60 192 110 214 170 202S280 194 320 206V220H0Z"/>'+sparks(p,44,22,(0,0,320,120))
def m_fang(p): return fang(p,p is P['Fire'],sd(p))
def m_roar(p):
  s=bg(p,sd(p)+1,.2,.75);s+=glow(52,160,110,1)
  for i,r in enumerate((52,92,134,178,224)):
    a0,a1=math.radians(-78+i*2),math.radians(4-i*2);x,y=40,172
    for c,w in((p[0],20-i*2),(p[4] if i%2 else p[5],12-i*1.4)): s+=f'<path d="M{x+math.cos(a0)*r:.0f} {y+math.sin(a0)*r:.0f}A{r} {r} 0 0 1 {x+math.cos(a1)*r:.0f} {y+math.sin(a1)*r:.0f}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
  return s+star(40,172,44,20,9,p[4],10)+star(40,172,26,12,9,p[5],0)+sparks(p,12,16,(90,0,320,220))
def m_tackle(p):
  s=bg(p,6,.6,.55)+star(196,116,108,54,9,p[2],8)+star(196,116,84,42,9,p[3],20)+star(196,116,58,29,9,p[4],4)+star(196,116,32,16,9,p[5],14)
  for i in range(8):
    y=12+i*27;L=90+((i*53)%70);s+=slash(-14,y,L,y+(116-y)*.22,5,0,p[5],.8)
  return s+sparks(p,sd(p),14)
def m_punch(p):
  s=bg(p,7,.62,.5)+star(206,108,104,58,10,p[3],6)+star(206,108,76,44,10,p[4],22)
  for i in range(6): s+=slash(-14,30+i*32,70+((i*41)%40),40+i*28,5,0,p[5],.75)
  s+=f'<g transform="translate(168 112) rotate(-6)"><path fill="{p[0]}" d="M-96 -40H-26C-22 -62 0 -66 14 -60C30 -70 52 -60 54 -44C68 -40 72 -22 62 -10C74 2 70 20 56 26C52 44 34 52 16 46H-22C-40 52 -60 44 -96 44Z"/><path fill="{p[5]}" d="M-96 -30H-20C-16 -52 4 -54 12 -48C28 -58 44 -50 44 -38C58 -34 60 -20 50 -10C62 0 58 14 46 18C42 34 28 40 14 36H-22C-40 42 -58 34 -96 34Z"/><path fill="none" stroke="{p[2]}" stroke-width="5" stroke-linecap="round" d="M14 -34C24 -36 34 -34 40 -30M18 -10C30 -12 40 -10 46 -8M14 14C26 14 36 14 42 14M-18 -30C-26 -10 -20 6 -2 6C8 6 12 0 10 -8"/></g>'
  return s
def m_claw(p): return claws(p,sd(p))
def m_slash(p):
  s=bg(p,17)+glow(160,110,130,.7)+slash(60,30,270,176,22,48,p[3])+slash(66,36,262,172,11,46,p[5])+slash(256,24,62,186,20,44,p[2],.95)+slash(250,32,70,180,9,43,p[4])
  return s+star(160,108,46,9,4,p[5],0)+star(160,108,26,8,4,p[4],45)+sparks(p,18,20)
def m_sword(p):
  s=bg(p,27)+glow(160,110,140,.9)
  for a in(-32,32): s+=f'<g transform="translate(160 118) rotate({a})"><path fill="{p[0]}" d="M0 -112L17 -88V46H-17V-88Z"/><path fill="{p[5]}" d="M0 -102L11 -84V44H0Z"/><path fill="{p[4]}" d="M0 -102L-11 -84V44H0Z"/><rect x="-32" y="42" width="64" height="14" rx="7" fill="{p[3]}"/><rect x="-7" y="54" width="14" height="32" rx="6" fill="{p[2]}"/><circle cy="90" r="10" fill="{p[3]}"/></g>'
  return s+star(160,78,34,8,4,p[5],0)+sparks(p,28,14)
def m_beam(p):
  s=bg(p,31,.16,.82)
  for w,c in((78,p[2]),(54,p[3]),(32,p[4]),(14,p[5])): s+=f'<path d="M{40-w*.1:.0f} {184}L340 {20}" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
  for r,c in((56,p[3]),(40,p[4]),(24,p[5])): s+=f'<circle cx="50" cy="178" r="{r}" fill="{c}"/>'
  for i in range(3):
    x=120+i*62;y=140-i*34;s+=f'<ellipse cx="{x}" cy="{y}" rx="14" ry="{54-i*4}" fill="none" stroke="{p[5]}" stroke-width="5" opacity=".75" transform="rotate(-28 {x} {y})"/>'
  return s+sparks(p,32,16)
def m_orb(p):
  s=bg(p,33)+glow(160,110,160,1)
  for r,c in((74,p[2]),(60,p[3]),(42,p[4]),(22,p[5])): s+=f'<circle cx="160" cy="110" r="{r}" fill="{c}"/>'
  for a in(20,80,140): s+=f'<ellipse cx="160" cy="110" rx="108" ry="28" fill="none" stroke="{p[5]}" stroke-width="5" opacity=".8" transform="rotate({a} 160 110)"/>'
  return s+f'<ellipse cx="138" cy="84" rx="16" ry="9" fill="{p[5]}" transform="rotate(-35 138 84)"/>'+sparks(p,34,18)
def m_rocks(p):
  s=bg(p,15,.5,.8);r=rnd(21)
  s+=star(160,176,130,60,11,p[3],0)+star(160,176,92,40,11,p[4],14)+f'<path fill="{p[0]}" d="M0 220V182L58 170L96 186L128 176L160 198L190 174L230 188L268 168L320 184V220Z"/>'
  for x,y,k,a in((160,84,44,10),(70,92,25,40),(252,84,27,-20),(112,36,15,60),(218,30,14,10),(36,142,15,0),(288,136,14,30)):
    q=[(x+math.cos(math.radians(a+i*60))*k*r.uniform(.85,1.12),y+math.sin(math.radians(a+i*60))*k*r.uniform(.85,1.12)) for i in range(6)]
    s+=f'<path d="{pl(q)}" fill="{p[1]}"/><path d="{pl([q[3],q[4],q[5],(x,y)])}" fill="{p[3]}"/><path d="{pl([q[2],q[3],(x,y)])}" fill="{p[2]}"/>'
  return s
def m_quake(p):
  s=bg(p,35,.5,.5)+f'<path fill="{p[2]}" d="M0 92L70 84L130 100L160 88L220 98L320 82V220H0Z"/><path fill="{p[3]}" d="M0 92L70 84L130 100L160 88L220 98L320 82V104L220 120L160 108L130 122L70 106L0 114Z"/>'
  for d in('M160 88L146 124L170 146L150 182L166 220H126L130 186L108 160L128 130Z','M70 84L62 118L78 140L52 178L60 220H34L36 176L52 146L44 116Z','M250 92L262 124L244 150L270 184L258 220H290L292 178L268 148L282 118Z'): s+=f'<path fill="{p[0]}" d="{d}"/><path fill="{p[4]}" opacity=".9" transform="translate(4 8) scale(.985)" d="{d}" style="clip-path:inset(0 60% 0 0)"/>'
  r=rnd(8)
  for i in range(9):
    x,y,k=20+i*35,r.uniform(20,74),r.uniform(7,15);q=[(x+math.cos(i+a*1.257)*k,y+math.sin(i+a*1.257)*k) for a in range(5)];s+=f'<path fill="{p[4] if i%2 else p[3]}" d="{pl(q)}"/>'
  return s
def m_web(p):
  s=bg(p,10)+glow(160,110,140,.9);cx,cy=160,110;sp=[i*45+12 for i in range(8)]
  pt=lambda a,r:(cx+math.cos(math.radians(a))*r*1.18,cy+math.sin(math.radians(a))*r*.92)
  for w,c in((9,p[2]),(4,p[5])):
    for i,a in enumerate(sp):
      x,y=pt(a,170);s+=f'<path d="M{cx} {cy}L{x:.0f} {y:.0f}" stroke="{c}" stroke-width="{w*.8}"/>'
    for r in(34,66,100):
      d=''
      for a in sp:
        x,y=pt(a,r);x2,y2=pt(a+45,r);mx,my=pt(a+22.5,r*.78);d+=f'M{x:.0f} {y:.0f}Q{mx:.0f} {my:.0f} {x2:.0f} {y2:.0f}'
      s+=f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w*.75}" stroke-linecap="round"/>'
  return s+star(cx,cy,30,9,4,p[5],45)+sparks(p,11,16)
def m_whip(p):
  s=bg(p,37,.7,.4)+star(236,72,54,24,9,p[4],0)+star(236,72,32,14,9,p[5],14)
  for w,c in((34,p[0]),(24,p[2]),(10,p[4])): s+=f'<path d="M-10 196C60 210 120 190 118 142S60 84 104 62S190 104 240 72" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
  for x,y,a in(((38,184,-40),(112,120,30),(150,72,-30)) if p is P['Grass'] else ()): s+=f'<path transform="translate({x} {y}) rotate({a}) scale(1.5)" fill="{p[3]}" d="M0 0C4 -18 20 -22 30 -18C26 -4 14 4 0 0Z"/>'
  return s+sparks(p,38,12)
def m_needles(p):
  s=bg(p,39,.8,.3)
  for x,y,k in((190,60,1.1),(96,70,.8),(228,140,1),(120,150,1.15),(50,136,.7),(170,200,.75)):
    s+=f'<g transform="translate({x} {y}) rotate(-32) scale({k})"><path fill="{p[4]}" opacity=".45" d="M-110 0L-10 -7V7Z"/><path fill="{p[0]}" d="M-26 -13H18L56 0L18 13H-26L-14 0Z"/><path fill="{p[5]}" d="M-16 -7H16L44 0H-9Z"/><path fill="{p[3]}" d="M-9 0H44L16 7H-16Z"/></g>'
  return s+sparks(p,40,14)
def m_wind(p):
  s=bg(p,45,.5,.5,False)
  def g(y,e,k,w,c,x0): 
    d=f'M{x0} {y}C{e*.35:.0f} {y-20*k:.0f} {e*.65:.0f} {y+16*k:.0f} {e} {y}C{e+40*k:.0f} {y-14*k:.0f} {e+38*k:.0f} {y-58*k:.0f} {e+2*k:.0f} {y-52*k:.0f}C{e-22*k:.0f} {y-46*k:.0f} {e-16*k:.0f} {y-18*k:.0f} {e+6*k:.0f} {y-24*k:.0f}'
    return f'<path d="{d}" fill="none" stroke="{p[0]}" stroke-width="{w+8}" stroke-linecap="round" opacity=".6"/><path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
  return s+g(76,120,.8,11,p[3],-20)+g(122,236,1.25,18,p[5],-20)+g(168,150,.55,10,p[4],-20)+g(200,270,.7,12,p[3],40)+sparks(p,46,18)
def m_spores(p):
  s=bg(p,47)+glow(160,120,150,.8);r=rnd(5)
  for x,y,k in((90,140,44),(150,116,56),(214,136,48),(260,162,34),(52,170,30),(160,168,50)): s+=f'<circle cx="{x}" cy="{y}" r="{k}" fill="{p[2]}"/>'
  for x,y,k in((92,132,32),(152,106,42),(212,128,35),(160,158,34)): s+=f'<circle cx="{x}" cy="{y}" r="{k}" fill="{p[3]}"/>'
  for i in range(26):
    x,y,k=r.uniform(24,296),r.uniform(18,196),r.uniform(3,9);s+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{k+2.5:.1f}" fill="{p[4]}" opacity=".45"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{k:.1f}" fill="{p[5]}"/>'
  return s
def m_dodge(p):
  s=bg(p,49,.75,.4)
  z='M-30 196L96 150L44 104L214 58'
  for w,c in((44,p[0]),(32,p[2]),(16,p[4])): s+=f'<path d="{z}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
  for dx,o in((-54,.35),(-28,.6),(0,1)): s+=f'<g transform="translate({242+dx} {52-dx*.27:.0f}) rotate(-15)" opacity="{o}"><path fill="{p[0]}" d="M-44 -46L52 0L-44 46L-22 0Z"/><path fill="{p[5]}" d="M-32 -32L38 0H-14Z"/><path fill="{p[3]}" d="M-32 32L38 0H-14Z"/></g>'
  for i in range(6): s+=slash(150+i*18,196-i*12,250+i*14,176-i*13,3,0,p[4],.6)
  return s+sparks(p,50,16)
def m_charge(p):
  s=bg(p,53)+glow(160,110,160,1)
  for i in range(8):
    a=i*45+20;x,y=160+math.cos(math.radians(a))*150,110+math.sin(math.radians(a))*110;s+=bolt(160,110,x,y,i+2,9,p[3],6,15)+bolt(160,110,x,y,i+2,4,p[5],6,15)
  z='M20 -78L-42 12H-6L-22 78L46 -18H8Z'
  return s+f'<g transform="translate(160 110)"><path d="{z}" fill="{p[0]}" stroke="{p[0]}" stroke-width="18" stroke-linejoin="round"/><path d="{z}" fill="{p[4]}"/><path d="M20 -78L-42 12H-6L-10 28L-2 0H-22Z" fill="{p[5]}"/></g>'+sparks(p,54,14)
def m_wisps(p):
  s=bg(p,55,.5,.6)
  for x,y,k in((160,140,1.25),(76,104,.8),(248,108,.85),(44,190,.5),(284,194,.55)):
    s+=glow(x,y-10,80*k,.7)
    for w,h,c in((74,96,p[2]),(54,68,p[3]),(32,38,p[4])): s+=flame(x,y,w*k,h*k,0,c,1,-.3)
    if k>.7: s+=f'<ellipse cx="{x-11*k:.0f}" cy="{y+2:.0f}" rx="{5*k:.1f}" ry="{8*k:.1f}" fill="{p[0]}"/><ellipse cx="{x+11*k:.0f}" cy="{y+2:.0f}" rx="{5*k:.1f}" ry="{8*k:.1f}" fill="{p[0]}"/>'
  return s+sparks(p,56,14)
def m_shield(p):
  s=bg(p,sd(p)+3)+glow(160,110,140,.9)
  for r in(92,112): s+=f'<circle cx="160" cy="110" r="{r}" fill="none" stroke="{p[4]}" stroke-width="3" stroke-dasharray="{r*.7:.0f} {r*.35:.0f}" opacity=".7"/>'
  return s+shield(160,112,1.28,p)+star(232,42,18,4,4,p[5],0)+star(92,166,12,3,4,p[5],0)+sparks(p,sd(p),12)
def m_screen(p):
  s=bg(p,57)+glow(160,110,150,.8)
  for r in range(-2,3):
    for q in range(-3,4):
      x=160+q*54+(27 if r%2 else 0);y=110+r*47
      d=math.hypot(x-160,(y-110)*1.2)
      if d>150: continue
      h=pl([(x+math.cos(math.radians(30+60*i))*28,y+math.sin(math.radians(30+60*i))*28) for i in range(6)]);s+=f'<path d="{h}" fill="{p[4] if (q+r)%3==0 else p[3]}" fill-opacity="{max(.2,.85-d/200):.2f}" stroke="{p[5]}" stroke-width="3.500" stroke-opacity="{max(.3,1-d/190):.2f}"/>'
  return s+star(116,70,20,5,4,p[5],0)+sparks(p,58,12)
def m_leaves(p):
  s=bg(p,59,.4,.6);r=rnd(7)
  for i in range(5): s+=slash(-20,190-i*24,340,40+i*26,5,-26,p[3],.35)
  for x,y,k,a in((166,108,1.7,-28),(82,64,1.1,20),(246,60,1.15,-60),(70,158,1.2,-10),(252,158,1.2,30),(150,190,.8,60),(168,26,.75,-80)):
    s+=f'<g transform="translate({x} {y}) rotate({a}) scale({k})"><path fill="{p[0]}" d="M-42 4C-24 -34 20 -34 46 -4C24 32 -20 34 -42 4Z"/><path fill="{p[3]}" d="M-36 3C-20 -26 18 -26 39 -3C18 24 -16 27 -36 3Z"/><path fill="{p[4]}" d="M-36 3C-20 -26 18 -26 39 -3Z"/><path d="M-46 8L30 -3" stroke="{p[1]}" stroke-width="3" stroke-linecap="round"/></g>'
  return s+sparks(p,60,12)
def m_flower(p):
  s=bg(p,61)+glow(160,110,150,.9)
  def fl(x,y,k,a): return f'<g transform="translate({x} {y}) rotate({a}) scale({k})">'+''.join(f'<ellipse rx="19" ry="36" cy="-38" transform="rotate({i*72})" fill="{p[4]}" stroke="{p[2]}" stroke-width="4"/>' for i in range(5))+f'<circle r="21" fill="{p[2]}"/><circle r="14" fill="{p[5]}"/></g>'
  return s+fl(160,112,1.15,10)+fl(62,60,.5,30)+fl(258,64,.55,0)+fl(64,172,.45,14)+fl(262,172,.5,40)+sparks(p,62,14)
def m_ice(p):
  s=bg(p,63)+glow(160,110,150,.9)
  for x,y,k,a in((160,116,1.35,0),(92,130,.95,-26),(228,130,.95,26),(48,158,.6,-44),(272,158,.6,44)):
    s+=f'<g transform="translate({x} {y+40}) rotate({a}) scale({k})"><path fill="{p[0]}" d="M0 -124L32 -78L24 30H-24L-32 -78Z"/><path fill="{p[4]}" d="M0 -114L-24 -75L-18 24H0Z"/><path fill="{p[3]}" d="M0 -114L24 -75L18 24H0Z"/><path fill="{p[5]}" d="M0 -114L-24 -75L-6 -62Z"/></g>'
  return s+star(110,44,16,4,4,p[5])+star(232,40,12,3,4,p[5])+sparks(p,64,18)
def m_wave(p):
  s=bg(p,65,.6,.3)
  s+=f'<path fill="{p[2]}" d="M-10 230V128C30 60 110 16 182 40C236 58 246 112 206 128C184 136 168 118 178 104C140 100 120 138 142 166C180 210 270 196 330 170V230Z"/><path fill="{p[3]}" d="M-10 230V158C40 86 108 52 170 66C130 74 98 120 118 168C150 220 260 214 330 190V230Z"/><path fill="none" stroke="{p[5]}" stroke-width="9" stroke-linecap="round" d="M14 108C54 54 124 28 180 48C224 64 232 104 206 118"/><path fill="none" stroke="{p[4]}" stroke-width="6" stroke-linecap="round" d="M20 150C56 104 96 84 128 82M34 190C54 160 76 146 98 138"/>'
  for x,y,k in((226,40,9),(252,66,6),(262,108,8),(240,140,5),(286,78,5),(210,18,5)): s+=f'<circle cx="{x}" cy="{y}" r="{k}" fill="{p[5]}"/>'
  return s
def m_heal(p):
  w=p if p in(P['Water'],) else P['Water'];s=bg(p,22)+glow(160,112,150,1)
  for r in(66,92,118): s+=f'<ellipse cx="160" cy="186" rx="{r}" ry="{r*.2:.0f}" fill="none" stroke="{p[4]}" stroke-width="4" opacity="{1.2-r/118:.2f}"/>'
  h='M0 58C-44 26 -66 0 -66 -26C-66 -48 -50 -60 -32 -60C-16 -60 -6 -50 0 -38C6 -50 16 -60 32 -60C50 -60 66 -48 66 -26C66 0 44 26 0 58Z'
  s+=f'<g transform="translate(160 106)"><path d="{h}" fill="{p[5]}" transform="scale(1.24)"/><path d="{h}" fill="{p[2]}" transform="scale(1.08)"/><path d="{h}" fill="{p[3]}" transform="scale(.86)"/><path fill="#ffffff" d="M-10 -30H10V-10H30V10H10V30H-10V10H-30V-10H-10Z"/></g>'
  return s+star(62,70,18,4,4,p[5])+star(262,64,15,4,4,p[5])+star(256,154,11,3,4,p[5])+sparks(p,23,14)
def m_boost(p):
  q=P['Thunder'] if p is not P['Thunder'] else P['Fire'];s=bg(p,51)+glow(160,110,150,.9)
  def ch(x,y,k,c): return f'<path transform="translate({x} {y}) scale({k})" fill="{c}" d="M0 -40L52 14V44L0 -8L-52 44V14Z"/>'
  for i,y in enumerate((64,112,160)): s+=ch(160,y+7,1.25,p[0])+ch(160,y,1.25,q[4-i])
  for x in(62,258): s+=ch(x,120,.55,p[4])+ch(x,156,.55,p[3])
  return s+star(74,58,18,4,4,p[5])+star(250,60,14,4,4,p[5])+sparks(p,52,16)
def m_glare(p):
  q=P['Fire'];s=bg(p,8,.5,.5)
  s+=f'<path fill="{p[0]}" d="M20 220C24 130 50 70 74 22C96 34 112 46 124 58C146 50 174 50 196 58C208 46 224 34 246 22C270 70 296 130 300 220Z"/>'
  for m in(1,-1): s+=f'<g transform="translate(160 0) scale({m} 1)"><path fill="{q[2]}" d="M22 116C40 90 72 84 92 88C88 114 60 130 34 128Z"/><path fill="{q[4]}" d="M32 114C46 96 68 92 82 95C78 112 58 122 40 121Z"/><ellipse cx="58" cy="107" rx="4.500" ry="13" fill="{p[0]}"/></g>'
  for i in range(3): s+=f'<path d="M{116+i*4} {164+i*15}Q160 {182+i*15} {204-i*4} {164+i*15}" fill="none" stroke="{p[3]}" stroke-width="4" stroke-linecap="round" opacity="{.8-i*.2:.1f}"/>'
  return s
def m_mind(p):
  s=bg(p,67)+glow(160,110,150,.9)
  for k,c,w in((1,p[0],20),(1,p[4],11)):
    d='M160 110';
    for i in range(1,96):
      a=i*.19;r=i*1.12;d+=f'L{160+math.cos(a)*r*1.25:.0f} {110+math.sin(a)*r*.95:.0f}'
    s+=f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
  return s+star(160,110,26,7,4,p[5],0)+star(58,42,17,4,4,p[5])+star(268,52,14,4,4,p[5])+star(262,178,18,4,4,p[5])+sparks(p,68,14)
def m_moon(p):
  s=bg(p,69,.6,.4,False)+glow(176,96,150,1)+f'<path fill="{p[5]}" d="M206 22A82 82 0 1 0 250 142A66 66 0 1 1 206 22Z"/><path fill="{p[4]}" d="M150 60A82 82 0 0 0 250 142A78 78 0 0 1 150 60Z"/>'
  return s+star(248,68,30,8,4,p[5],0)+star(70,54,15,4,4,p[4])+star(288,140,12,3,4,p[5])+star(56,152,20,5,4,p[5])+sparks(p,70,24)
def m_stars(p):
  s=bg(p,71,.75,.25)
  for x,y,k in((222,72,1.25),(112,102,.9),(196,166,.7),(56,52,.55)):
    for w,c,o in((44,p[3],.5),(24,p[4],.8)): s+=f'<path d="M{x-150*k:.0f} {y+104*k:.0f}L{x} {y}" stroke="{c}" stroke-width="{w*k:.0f}" stroke-linecap="round" opacity="{o}"/>'
    s+=star(x,y,46*k,20*k,5,p[2],-18)+star(x,y,38*k,17*k,5,p[4],-18)+star(x,y,20*k,9*k,5,p[5],-18)
  return s+sparks(p,72,16)
def m_wing(p):
  s=bg(p,73,.35,.8)+glow(90,170,170,.8)
  n=7
  for t,(L,w,c1,c2) in enumerate(((1,1,p[2],p[3]),(.72,.95,p[3],p[4]),(.44,.9,p[4],p[5]))):
    for i in range(n):
      a=-84+i*13.5;k=L*(1-i*.055);l=236*k;h=25*w
      s+=f'<path transform="translate(66 190) rotate({a:.0f})" fill="{c1}" stroke="{p[0]}" stroke-width="4" stroke-linejoin="round" d="M0 -8C{l*.4:.0f} {-h:.0f} {l*.8:.0f} {-h*.95:.0f} {l:.0f} 0C{l*.8:.0f} {h*.7:.0f} {l*.4:.0f} {h*.6:.0f} 0 8Z"/><path transform="translate(66 190) rotate({a:.0f})" fill="{c2}" d="M{l*.12:.0f} -7C{l*.42:.0f} {-h*.75:.0f} {l*.78:.0f} {-h*.7:.0f} {l*.94:.0f} -2Z"/>'
  return s+f'<circle cx="66" cy="190" r="22" fill="{p[5]}" stroke="{p[0]}" stroke-width="4"/>'+star(270,48,20,5,4,p[5])+sparks(p,74,14)
def m_notes(p):
  s=bg(p,75,.5,.6)
  for i in range(5): s+=f'<path d="M-10 {76+i*20}C80 {30+i*20} 220 {136+i*20} 330 {70+i*20}" fill="none" stroke="{p[4]}" stroke-width="3.500" opacity=".55"/>'
  def n(x,y,k,b): 
    return f'<g transform="translate({x} {y}) scale({k})" fill="{p[5]}" stroke="{p[0]}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">'+('<path d="M-16 34A17 13 -20 1 1 -6 18V-42L52 -56V20A17 13 -20 1 1 42 4V-24L4 -14V34Z"/>' if b else '<path d="M-14 34A18 14 -20 1 1 -4 18V-50C10 -30 34 -26 28 2C22 -10 12 -14 6 -16V34Z"/>')+'</g>'
  return s+n(136,108,1.25,1)+n(54,86,.75,0)+n(256,82,.9,0)+n(240,172,.55,1)+sparks(p,76,14)
def m_mist(p):
  s=bg(p,77,.5,.5,False)
  for y,c,o in((60,p[2],.9),(104,p[3],.8),(150,p[4],.75),(190,p[5],.6)):
    s+=f'<g fill="{c}" opacity="{o}">'+''.join(f'<ellipse cx="{(i*74+y*1.7)%380-30:.0f}" cy="{y+((i*29)%18)}" rx="58" ry="24"/>' for i in range(6))+'</g>'
  return s+sparks(p,78,10)
def m_rift(p):
  s=bg(p,79)
  for rx,ry,c,a in((132,92,p[1],0),(112,76,p[2],14),(90,60,p[3],28),(68,44,p[4],42),(48,30,p[0],56)): s+=f'<ellipse cx="160" cy="110" rx="{rx}" ry="{ry}" fill="{c}" transform="rotate({a-20} 160 110)"/>'
  for i in range(7):
    a=i*51;s+=slash(160+math.cos(math.radians(a))*56,110+math.sin(math.radians(a))*38,160+math.cos(math.radians(a+38))*150,110+math.sin(math.radians(a+38))*104,6,-12,p[4],.9)
  return s+star(160,110,20,6,4,p[5],0)+sparks(p,80,18)
def m_meteor(p):
  s=bg(p,81,.7,.6);f=P['Fire']
  for x,y,k in((214,140,1.2),(96,78,.75),(250,48,.5)):
    for w,h,c in((82,190,p[2]),(60,136,p[3]),(40,88,p[4])): s+=flame(x,y,w*k,h*k,-52 if 0 else 52-104,c)
    q=[(x+math.cos(math.radians(i*51))*30*k*(1+.12*(i%2)),y+math.sin(math.radians(i*51))*30*k*(1+.12*(i%2))) for i in range(7)];s+=f'<path d="{pl(q)}" fill="{p[0]}"/><circle cx="{x-8*k:.0f}" cy="{y-6*k:.0f}" r="{7*k:.0f}" fill="{p[2]}"/><circle cx="{x+10*k:.0f}" cy="{y+8*k:.0f}" r="{4*k:.0f}" fill="{p[2]}"/>'
  return s+sparks(p,82,18)
def m_gears(p):
  s=bg(p,19,.5,.5)+glow(160,110,140,.7)
  def gear(x,y,R,n,a,c1,c2): return f'<g fill="{c1}">'+''.join(f'<rect x="{x-R*.17:.0f}" y="{y-R*1.2:.0f}" width="{R*.34:.0f}" height="{R*.5:.0f}" rx="3" transform="rotate({a+i*360/n:.0f} {x} {y})"/>' for i in range(n))+f'<circle cx="{x}" cy="{y}" r="{R}"/></g><circle cx="{x}" cy="{y}" r="{R*.76:.0f}" fill="{c2}"/><circle cx="{x}" cy="{y}" r="{R*.36:.0f}" fill="{p[0]}"/>'
  return s+gear(200,122,64,10,0,p[4],p[3])+gear(94,82,48,8,14,p[5],p[3])+gear(98,182,26,7,4,p[3],p[2])+star(200,122,16,5,4,p[5],20)+sparks(p,20,14)
def m_engine(p):
  q=P['Fire'];s=bg(p,83,.3,.6)
  for x,y,k in((64,150,1),(64,96,.72)):
    for w,h,c in((58,210,q[2]),(42,160,q[3]),(24,104,q[4])): s+=flame(x,y,w*k,h*k,82,c)
    s+=f'<rect x="{x-60}" y="{y-24*k:.0f}" width="72" height="{48*k:.0f}" rx="8" fill="{p[0]}"/><rect x="{x-60}" y="{y-17*k:.0f}" width="64" height="{34*k:.0f}" rx="6" fill="{p[4]}"/><rect x="{x-60}" y="{y-17*k:.0f}" width="64" height="{12*k:.0f}" rx="6" fill="{p[5]}"/>'
  return s+sparks(q,84,22,(130,20,320,210))
def m_smoke(p):
  s=bg(p,85,.5,.7)
  for x,y,k,c in((70,170,54,p[1]),(150,176,62,p[1]),(240,172,58,p[1]),(108,120,46,p[2]),(196,116,54,p[2]),(256,96,30,p[2]),(148,76,38,p[3]),(214,56,26,p[3]),(96,58,20,p[3])): s+=f'<circle cx="{x}" cy="{y}" r="{k}" fill="{c}"/><circle cx="{x-k*.24:.0f}" cy="{y-k*.24:.0f}" r="{k*.6:.0f}" fill="{p[4]}" opacity=".28"/>'
  return s+sparks(p,86,10)
def m_book(p):
  s=bg(p,87)+glow(160,110,150,.9)
  return s+f'<path fill="{p[0]}" d="M40 66C80 50 128 52 160 74C192 52 240 50 280 66V180C240 164 192 166 160 188C128 166 80 164 40 180Z"/><path fill="{p[5]}" d="M50 72C86 60 126 62 155 82V176C126 158 86 156 50 168ZM270 72C234 60 194 62 165 82V176C194 158 234 156 270 168Z"/><g stroke="{p[3]}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M66 92C92 86 118 90 140 100M66 114C92 108 118 112 140 122M66 136C88 131 104 133 118 138M254 92C228 86 202 90 180 100M254 114C234 110 220 111 206 116"/></g>'+star(230,142,16,5,4,'#e8562a')+sparks(p,88,12)
def m_paw(p): return pounce()
def m_bubbles(p): return bubbles()
def m_wheel(p): return flamewheel()
def m_curse(p):
  s=bg(p,89)+f'<g transform="translate(160 108)"><path fill="{p[0]}" d="M0 -78C50 -78 76 -44 70 0C68 20 54 28 44 34V62H-44V34C-54 28 -68 20 -70 0C-76 -44 -50 -78 0 -78Z"/><path fill="{p[4]}" d="M0 -68C42 -68 64 -40 60 -2C58 14 44 20 34 26V52H16V38H6V52H-6V38H-16V52H-34V26C-44 20 -58 14 -60 -2C-64 -40 -42 -68 0 -68Z"/><circle cx="-24" cy="-8" r="16" fill="{p[0]}"/><circle cx="24" cy="-8" r="16" fill="{p[0]}"/><path fill="{p[0]}" d="M0 10L9 26H-9Z"/></g>'
  return s+sparks(p,90,12)
def m_drill(p):
  s=bg(p,91,.8,.5)+star(262,110,74,34,10,p[4],0)
  s+=f'<g transform="translate(150 110)"><path fill="{p[0]}" d="M-120 -66L126 0L-120 66Z"/><path fill="{p[4]}" d="M-110 -54L104 0L-110 54Z"/>'
  for x in(-96,-52,-8,36): 
    h=54*(104-x)/214;s+=f'<path fill="{p[2]}" d="M{x} {-h:.0f}L{x+20} {-h*.86:.0f}L{x+4} {h*.94:.0f}L{x-16} {min(54,h*1.06):.0f}Z"/>'
  return s+'</g>'+sparks(p,92,12)
def m_mask(p):
  s=bg(p,95)+glow(160,110,150,.8)
  for x,c1,c2,m,a in((112,p[3],p[2],1,-12),(210,p[5],p[4],-1,12)):
    s+=f'<g transform="translate({x} {104 if m>0 else 116}) rotate({a}) scale(1.05)"><path fill="{p[0]}" d="M0 -72C34 -72 60 -58 62 -26C64 22 34 72 0 74C-34 72 -64 22 -62 -26C-60 -58 -34 -72 0 -72Z"/><path fill="{c1}" d="M0 -62C30 -62 50 -50 52 -24C54 16 28 60 0 63C-28 60 -54 16 -52 -24C-50 -50 -30 -62 0 -62Z"/><path fill="{c2}" d="M0 -62C30 -62 50 -50 52 -24C54 16 28 60 0 63Z"/><path fill="{p[0]}" d="M-40 -18C-30 -32 -14 -28 -8 -14C-18 -8 -32 -8 -40 -18ZM40 -18C30 -32 14 -28 8 -14C18 -8 32 -8 40 -18Z"/><path fill="none" stroke="{p[0]}" stroke-width="6" stroke-linecap="round" d="M-22 {24 if m>0 else 34}Q0 {44 if m>0 else 14} 22 {24 if m>0 else 34}"/></g>'
  return s+star(58,40,16,4,4,p[5])+star(272,42,14,4,4,p[5])+sparks(p,96,14)
def m_roots(p):
  s=bg(p,97,.5,.3)+glow(160,70,130,.8)+f'<path fill="{p[0]}" d="M0 220V150C60 132 110 150 160 142S270 132 320 150V220Z"/>'
  for d,w in(('M160 150C150 110 180 90 166 40',26),('M160 160C120 140 110 100 74 84',18),('M160 160C204 144 214 104 252 92',18),('M100 168C76 150 64 130 34 128',13),('M222 168C246 152 262 136 292 136',13)):
    s+=f'<path d="{d}" fill="none" stroke="{p[0]}" stroke-width="{w+9}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{p[2]}" stroke-width="{w}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{p[4]}" stroke-width="{w*.35:.0f}" stroke-linecap="round" transform="translate(-3 -2)"/>'
  for x,y,k in((166,36,1.5),(70,80,1.1),(256,88,1.1),(30,124,.8),(296,132,.8)): s+=f'<g transform="translate({x} {y}) scale({k})"><path fill="{p[0]}" d="M0 8C-26 6 -32 -18 -22 -32C-6 -28 2 -14 0 8Z M0 8C26 6 32 -18 22 -32C6 -28 -2 -14 0 8Z"/><path fill="{p[4]}" d="M-3 2C-20 0 -25 -14 -19 -25C-8 -21 -2 -12 -3 2Z M3 2C20 0 25 -14 19 -25C8 -21 2 -12 3 2Z"/></g>'
  return s+sparks(p,98,14,(0,0,320,140))
def m_link(p):
  s=bg(p,99)+glow(160,110,150,.8)
  pt=[(160,58),(74,156),(246,156)]
  for w,c in((20,p[0]),(11,p[4]),(4,p[5])):
    for a in range(3):
      (x,y),(u,v)=pt[a],pt[(a+1)%3];s+=f'<path d="M{x} {y}Q{(x+u)/2+(160-(x+u)/2)*-.35:.0f} {(y+v)/2+(118-(y+v)/2)*-.35:.0f} {u} {v}" fill="none" stroke="{c}" stroke-width="{w}"/>'
  for x,y in pt: s+=f'<circle cx="{x}" cy="{y}" r="36" fill="{p[0]}"/><circle cx="{x}" cy="{y}" r="29" fill="{p[3]}"/><circle cx="{x}" cy="{y}" r="18" fill="{p[5]}"/><ellipse cx="{x-9}" cy="{y-13}" rx="8" ry="5" fill="#fff"/>'
  return s+star(160,122,24,7,4,p[5])+sparks(p,100,16)
def m_eye(p):
  s=bg(p,101)+glow(160,110,160,1)
  for i in range(12): s+=f'<path fill="{p[4]}" transform="translate(160 110) rotate({i*30})" d="M0 -106L7 -76H-7Z"/>'
  return s+f'<path fill="{p[0]}" d="M38 110C82 40 238 40 282 110C238 180 82 180 38 110Z"/><path fill="{p[5]}" d="M52 110C92 54 228 54 268 110C228 166 92 166 52 110Z"/><circle cx="160" cy="110" r="46" fill="{p[2]}"/><circle cx="160" cy="110" r="36" fill="{p[3]}"/><circle cx="160" cy="110" r="20" fill="{p[0]}"/>'+star(160,110,15,5,4,p[5])+f'<circle cx="142" cy="92" r="9" fill="#fff"/>'+sparks(p,102,14)
G={k[2:]:v for k,v in list(globals().items()) if k.startswith('m_')}
# name patterns, first match wins
R=[(r'Thread Volley|Nest Guard','web'),(r'Ice Wall','ice'),(r'Riptide','wave'),(r'Mirror Step','dodge'),(r'Borrowed Face','mask'),(r'Sinkhole','quake'),(r'Fault Line II|Fault Line$(?<=x)','rocks'),(r'Pit Stop','heal'),(r'Burnout','engine'),(r'Night Watch','moon'),(r'Grave Roots','roots'),(r'Mind Link','link'),(r'Foresight','eye'),(r'Rocket Trouble','curse'),(r'Body Slam|Torque Slam|Heavy Slam|Drum Slam','tackle'),(r'Mind Shatter','mind'),(r'Petal','flower'),(r'Spin Out','gears'),(r'Wind-Up','boost'),(r'^Alpha .*(Wildfire)','flames'),(r'^Alpha .*(Riptide)','wave'),(r'^Alpha .*(Life Bloom)','flower'),(r'^Alpha .*(Stormbolt)','charge'),(r'^Alpha .*(Mind Crush)','mind'),(r'^Alpha .*(Breakthrough)','punch'),(r'^Alpha .*(Iron Wall)','shield'),(r'^Alpha .*(Pursuit)','claw'),(r'^Alpha .*(Dragonfall)','meteor'),(r'^Alpha .*(Second Wind)','wind'),
(r'Flame Wheel|Fire Spin|Sunny Flare','wheel'),(r'^Pounce','paw'),(r'Bubble','bubbles'),(r'Drill|Rapid Spin|Gyro','drill'),
(r'Fang|Bite|Crunch','fang'),(r'Mud Shot|Water Gun|Hydro Pump|Hydro Cannon|Cannon|Beam|Psybeam|Dragon Breath|Dragon Pulse|Frost Breath|Lock-On|Incinerate|Roar of Time','beam'),
(r'Roar|Growl|Howl|Uproar|Voice|Boom|Snarl|Supersonic|Sound|Screech','roar'),(r'Song|Echoed|Notes?$(?<!Professor’s Notes)','notes'),(r'Professor','book'),
(r'Glare|Leer|Taunt|Nasty|Fake Tears|Disable|Mind Reader|Torment','glare'),
(r'Shadow Claw|Dragon Claw|Metal Claw|Scratch|Swipes|Hone Claws|Shadow Sneak|Throat Chop','claw'),
(r'Sword|Sacred Blade|Swords|Oathguard|Counter Cut','sword'),(r'Slash|Leaf Blade|Cutter|Psycut|Psycho Cut|Chop|Cross|Low Sweep|Night Daze|Illusory|Pursuit|Assurance|Sucker|Feint|Spacial','slash'),
(r'Punch|Close Combat|Palm|Barrage|Arm Thrust|Meteor Mash|Karate|Brick|Focus Punch|Mountain|Belly','punch'),
(r'Web|String','web'),(r'Whip|Tail(?!wind)|Vine|Lash|Bind','whip'),(r'Missile|Pin|Horn|Peck|Poke|Needle|Spike','needles'),
(r'Will-O|Curse|Hex|Astonish|Shadow Force|Phantom|Nightmare$|Dark Flame|Foul','wisps'),
(r'Rift|Void|Gravity|Distort','rift'),(r'Ice Shard|Ice Beam|Icy|Frost|Blizzard|Glacial','ice'),
(r'Surf|Tidal|Whirlpool|Muddy|Maelstrom|Aqua Jet|Brine|Splash|Water Pulse|Hydro Volt|Wave$(?<!Heat Wave)(?<!Vacuum Wave)(?<!Thunder Wave)(?<!Extrasensory Wave)','wave'),
(r'Ember|Fire(?! Fang)|Sacred Fire|Flash.*point','ember'),(r'Wildfire|Inferno|Heat Wave|Lava|Magma|Eruption|Flame|Flare|Sky Burn|Blaz','flames'),
(r'Meteor|Comet|Draco|Outrage|Dragon Rush|Dragon Rage','meteor'),
(r'Rock|Stone|Tomb|Slam$|Ancient|Power Gem|Pitfall|Sledge','rocks'),(r'quake|Quake|Magnitude|Earth|Bulldoze|Fault|Dig$|Burrow|Trap|Shatter|Sand|Mud','quake'),
(r'Leaf|Leaves|Seed|Hammer|Ingrain|Growth','leaves'),(r'Petal|Bloom|Grove|Sweet|Quiver|Synthesis','flower'),(r'Powder|Spore|Sludge|Poison|Venom|Smog','spores'),
(r'Smoke|Exhaust|Haze(?!)|Cloud','smoke'),(r'Mist|Haze|Yawn|Hypnosis|Amnesia','mist'),
(r'Wind|wind|Gust|Air|Tailwind|Aeroblast|Vacuum|Gale|Whirl','wind'),(r'Wing|Aerial|Feather|Brave|Sky','wing'),
(r'Moon|Lunar|Night$|Midnight|Dream|Rest$|Snore','moon'),(r'Star|Swift|Gleam|Wish|Cosmic|Astral|Future|Charm|Play Rough','stars'),
(r'Screen|Barrier|Cotton|Mirror|Time Guard|Magnetic Guard|Beacon','screen'),
(r'Pulse|Aura|Ball(?!ed)|Orb|Sphere|Bomb|Flash|Moonblast|Relic','orb'),
(r'Gear|Magnet|Lock|Shift|Iron Head|Steel Roller','gears'),(r'Nitro|Rev|Throttle|Fuel|Overdrive|Torque|Turbo|Pit Stop|Burnout','engine'),
(r'Shock|Spark|Volt|Bolt|bolt|Thunder|Charge|Discharge|Overload|Static|Electric|Power Relay|Lightning|Parabolic','charge'),
(r'Confus|Psy|Mind|Extrasensory|Calm|Focus|Stored|Future|Hypno','mind'),
(r'Rocket Trouble','curse'),(r'Agility|Sidestep|Detect|Pivot|Step|Quick|U-turn|Dash|Smoke Ball|Endeavor','dodge'),
(r'Potion|Supplies|Heal|Recover|Aqua Ring|Life Dew|Absorb|Drain|Leech|Blessing','heal'),
(r'Guard|Defense|Harden|Brace|Protect|Withdraw|Shelter|Cover|Shell|Iron|Bastion','shield'),
(r'Bulk|Dance|Rally|X Attack|Dire|Helping|Work Up|Stoke|Spirit|Ether|Boost|Notes','boost')]
card=json.loads(subprocess.check_output(['node','--input-type=module','-e',"const {cards}=await import('"+ROOT+"/server/game-core.mjs');const o={};for(const c of Object.values(cards))if(c.name)o[c.name+'|'+c.type]=[c.damage?1:0,(c.heal||c.healAll||c.healLowestAlly)?1:0,(c.reduction||c.guardAll)?1:0,(c.weak||c.teamWeak)?1:0,c.burn?1:0,c.dodge?1:0,(c.strength||c.temp||c.teamStrength)?1:0];console.log(JSON.stringify(o))"],text=True))
def pick(n,t):
  k=n.rstrip('+')
  for r,m in R:
    if re.search(r,k): return m
  d,h,g,w,b,o,s_=card[f'{n}|{t}']
  return 'tackle' if d else 'heal' if h else 'dodge' if o else 'shield' if g else 'boost' if s_ else 'glare' if w else 'stars'
if __name__=='__main__':
  out=ROOT+'/assets/moves/';os.makedirs(out,exist_ok=True)
  for f in os.listdir(out): os.remove(out+f)
  M={};use={}
  for key in card:
    n,t=key.split('|');m=pick(n,t);M[key]=m;use.setdefault((m,t),[]).append(n)
  wrap=lambda v:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="640" height="440" preserveAspectRatio="xMidYMid slice">{v}</svg>'
  uni=dict(flameWheel=flamewheel(),electroWeb=web(),bubbleBeam=bubbles(),pitfallSlam=slam(),shadowClaw=claws(P['Dark'],16),illusoryStrike=crescent(),fullThrottle=gears(),lifeDew=dew(),guardianFlame=guardflame(),howl=howl(),wildfire=wildfire())
  for k,v in uni.items(): open(out+k+'.svg','w').write(wrap(v))
  for (m,t) in use: open(f'{out}{m}-{t.lower()}.svg','w').write(wrap(G[m](P[t])))
  first={'Flame Wheel':'flameWheel','Electro Web':'electroWeb','Bubble Beam':'bubbleBeam','Pitfall Slam':'pitfallSlam','Full Throttle':'fullThrottle','Life Dew':'lifeDew','Guardian Flame':'guardianFlame','Wildfire':'wildfire','Howl':'howl'}
  groups={}
  for k_,m in M.items():
    n=k_.split('|')[0]
    if n.endswith('+') or n.endswith(' II') or n in first: continue
    if n not in groups.setdefault(m,[]): groups[m].append(n)
  def js(x): return "'"+x+"'"
  js_='const uniqueMoveArt={'+','.join(f"{js(k)}:{js(v)}" for k,v in first.items())+'};\n'
  js_+='const moveArtGroups={\n'+',\n'.join('  '+m+':'+js('|'.join(sorted(v))) for m,v in sorted(groups.items()))+'\n};\n'
  print(js_)
  for f in list(os.listdir(out)):
    b=f[:-4]
    if b in('shadowClaw','illusoryStrike'): os.remove(out+f)
  s=bg(('#123a86','#2463c9','#4f9cf0','#8cc4ff','#cfe6ff','#ffffff'),201)+glow(160,110,150,.7)
  open(out+'item.svg','w').write(wrap(s))
