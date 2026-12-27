# textures peintes : feuilles et pétales (couleur + transparence)
import numpy as np,cv2,math
rng=np.random.default_rng(4);N=1024
def bruit(n,s,o=4):
    a=np.zeros((n,n),np.float32);k=1
    for i in range(o):
        m=max(2,int(s*2**i));a+=cv2.resize(rng.random((m,m)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)*k;k*=.5
    a-=a.min();return a/a.max()
def h(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],np.float32)
def poly(pts):
    m=np.zeros((N,N),np.uint8);cv2.fillPoly(m,[np.round(np.array(pts)*16).astype(np.int32)],255,cv2.LINE_AA,4);return m.astype(np.float32)/255
def bez(p,n=24):
    t=np.linspace(0,1,n)[:,None];p=np.array(p,float);return (1-t)**3*p[0]+3*t*(1-t)**2*p[1]+3*t*t*(1-t)*p[2]+t**3*p[3]
def veines(lat,mid=9,ep=4,courbe=.16,dens=0):
    v=np.zeros((N,N),np.float32);u=np.zeros((N,N),np.uint8)
    for i in range(lat):
        y=N*(.93-.86*i/lat)
        for s in(-1,1):
            p=np.array([[N/2+s*N*.52*t,y-N*courbe*(t**1.25)-N*.03*t] for t in np.linspace(0,1,20)]);cv2.polylines(u,[np.round(p*16).astype(np.int32)],False,255,ep,cv2.LINE_AA,4)
    cv2.line(u,(N//2,N),(N//2,20),255,mid,cv2.LINE_AA);return u.astype(np.float32)/255
def feuille(nom,alpha,v,sombre,clair,nerv,tache=None,force=.75):
    b=bruit(N,3);f=bruit(N,40,3);d=cv2.GaussianBlur(v,(0,0),16);d/=d.max()+1e-6
    t=np.clip(.25+.5*b+.18*(f-.5)-.25*d,0,1)[...,None];c=h(sombre)*(1-t)+h(clair)*t
    vv=np.clip(cv2.GaussianBlur(v,(0,0),1.2)*force,0,1)[...,None];c=c*(1-vv)+h(nerv)*vv
    if tache is not None: c=tache(c,b,f,v)
    im=np.dstack([c[...,::-1],alpha*255]).clip(0,255).astype(np.uint8);cv2.imwrite(f'tex/{nom}.png',im)
    H=.5+.25*(f-.5)-.45*cv2.GaussianBlur(v,(0,0),3)+.3*(cv2.GaussianBlur(v,(0,0),22)-cv2.GaussianBlur(v,(0,0),8));cv2.imwrite(f'tex/{nom}_h.png',(H.clip(0,1)*255).astype(np.uint8))
def ovale(w=.42,p=.55,pt=1.0):
    y=np.linspace(0,1,120);r=w*np.sin(np.pi*y**p)**pt;L=[(N*(.5-a),N*(1-b)) for a,b in zip(r,y)];R=[(N*(.5+a),N*(1-b)) for a,b in zip(r,y)];return poly(L+R[::-1])
# monstera
c=[];
def cote(s): 
    return np.vstack([bez([(512,980),(512+s*230,1040),(512+s*500,900),(512+s*490,600)]),bez([(512+s*490,600),(512+s*470,300),(512+s*170,150),(512,10)])])
A=poly(np.vstack([cote(1),cote(-1)[::-1]]));k=np.zeros((N,N),np.uint8)
for s in(-1,1):
    for i,y in enumerate([840,705,570,440,320]):
        L=[(512+s*q,y-yy) for q,yy in[(130,40),(230,62),(360,100),(560,200)]];g=[8,17,25,40]
        P=[(x,y0-e) for (x,y0),e in zip(L,g)]+[(x,y0+e) for (x,y0),e in zip(L[::-1],g[::-1])];cv2.fillPoly(k,[np.array(P,np.int32)],255);cv2.circle(k,(int(L[0][0]),int(L[0][1])),13,255,-1)
        if i<4: cv2.ellipse(k,(512+s*78,y-88),(30,12),-s*28,0,360,255,-1,cv2.LINE_AA)
k=cv2.GaussianBlur(k,(0,0),5);A=A*(1-np.clip((k.astype(np.float32)/255-.35)*4,0,1))
u=np.zeros((N,N),np.uint8);cv2.line(u,(512,1024),(512,30),255,13,cv2.LINE_AA)
for s in(-1,1):
    for y in[905,770,640,505,380,265]:
        p=np.array([[512+s*q,y-q*.33-q*q*.00012] for q in np.linspace(0,480,16)]);cv2.polylines(u,[p.astype(np.int32)],False,235,6,cv2.LINE_AA)
feuille('monstera',A,u.astype(np.float32)/255,'#0a3d22','#2f7f3c','#a9cf86')
feuille('ovale',ovale(.36,.62),veines(13),'#174f24','#4f9a3f','#c3dc8c')
feuille('large',ovale(.44,.7,.8),veines(26,14,3,.05),'#14532b','#58a548','#d3e59a')
feuille('fine',ovale(.2,.6),veines(4,8,2),'#2b6a35','#7fb65a','#cfe39f')
feuille('gris',ovale(.42,.6),veines(9,7,3),'#4f8577','#9cc7ae','#dcebd6')
def mal(c,b,f,v):
    j=np.clip((b-.35)*2.6,0,1)[...,None];c=c*(1-j)+h('#e3c440')*j;s=np.clip((bruit(N,9,3)-.66)*9,0,1)[...,None];return c*(1-s)+h('#6d3d17')*s
feuille('malade',ovale(.4,.66),veines(12),'#2f6d2b','#79ab3d','#e0dd8f',mal)
# pétales
def petale(nom,bas,mil,haut,w=.47):
    y=np.linspace(0,1,140);r=w*np.sin(np.pi*np.clip(y,0,.93)**.95*.93)**.62*np.where(y<.45,(y/.45)**.55,1);r=np.maximum(r,.05)
    r=r+.007*np.sin(y*60);t=np.linspace(-1,1,60);top=[(N*(.5+a*r[-1]*1.0),N*(.03+.03*a*a+.012*math.sin(a*11)+.02*abs(math.sin(a*3)))) for a in t]
    A=poly([(N*(.5-a),N*(1-.95*b)) for a,b in zip(r,y)]+top+[(N*(.5+a),N*(1-.95*b)) for a,b in zip(r,y)][::-1])
    Y=np.linspace(1,0,N)[:,None]*np.ones((1,N));f=bruit(N,3);st=cv2.resize(rng.random((3,170)).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC)
    q=np.clip(Y+.18*(f-.5),0,1)[...,None];c=np.where(q<.5,h(bas)*(1-q*2)+h(mil)*q*2,h(mil)*(2-q*2)+h(haut)*(q*2-1));c=c*(1+.10*(st[...,None]-.5))
    cv2.imwrite(f'tex/{nom}.png',np.dstack([c[...,::-1],A*255]).clip(0,255).astype(np.uint8));cv2.imwrite(f'tex/{nom}_h.png',((.4+.35*st).clip(0,1)*255).astype(np.uint8))
petale('pivoine','#d8436f','#f48fa9','#ffdfe2');petale('peche','#e8743f','#ffb487','#fff0dc');petale('blanche','#e9e3a5','#fffaf0','#ffffff',.3);petale('mauve','#6b3fb0','#a07be6','#dccdff')
feuille('perso',np.ones((N,N),np.float32),veines(6,13,6,.2)*.8,'#3f9b3a','#7ccb4f','#c4ec94',force=.55)
