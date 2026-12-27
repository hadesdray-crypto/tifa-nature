import sys;sys.path.insert(0,'.');from lib import *
sc=sys.argv[1];Q=float(sys.argv[2]);SP=int(sys.argv[3]);q=random.Random(9)
def T(w,h,e=0): return neuf(int(w*Q),int(h*Q),SP,e)
def serre(nuit=False):
    T(780,1688,.25 if not nuit else .5)
    if nuit: ciel('#2d5c86','#0c1f45',.7);soleil(38,150,.9,'#8fb8ff',1)
    else: ciel('#ffe6b0','#4fa6ea',1.05,.42);soleil(27,160,8.5,'#ffc878',1.2);aire((0,-4,3.4),(0,2,.8),3,70,'#dcebff')
    fer=mat('#f2efe6' if not nuit else '#dfe6e6',.35);W=2.05
    for i in range(9):
        y=-1.5+i*1.35;P=[(W*math.cos(a),y,2.15+1.75*math.sin(a)) for a in np.linspace(0,pi,15)];tube([(W,y,0),(W,y,1.1)]+[tuple(map(float,p)) for p in P]+[(-W,y,1.1),(-W,y,0)],.035,fer,res=3)
    for a in np.linspace(0,pi,9): x,z=W*math.cos(a),2.15+1.75*math.sin(a);tube([(x,-2,z),(x,9.4,z)],.016 if a not in(0,pi) else .035,fer,res=2)
    for z in(1.0,): 
        for x in(-W,W): tube([(x,-2,z),(x,9.4,z)],.02,fer,res=2)
    # fond : verriere en eventail
    for a in np.linspace(0,pi,9): tube([(0,9.3,2.15),(W*math.cos(a),9.3,2.15+1.75*math.sin(a))],.02,fer,res=2)
    for x in np.linspace(-W,W,7): tube([(float(x),9.3,0),(float(x),9.3,2.15)],.022,fer,res=2)
    tube([(-W,9.3,2.15),(W,9.3,2.15)],.03,fer,res=2)
    # allee de pierre
    dal=[mat(c,.75,c2=d,ech=9,bump=.25) for c,d in[('#d8c9ae','#bfae90'),('#cfc0a6','#b3a184'),('#e0d3bb','#c7b798')]]
    V=[(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0),(-.47,-.47,.06),(.47,-.47,.06),(.47,.47,.06),(-.47,.47,.06)];F=[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];pav=[maille(V,F,m,lisse=False) for m in dal]
    y=-2.6;k=0
    while y<9.3:
        for x in(-.36,.0,.36): obj(q.choice(pav),Matrix.Translation((x+(k%2)*.09-.045,y,q.uniform(-.006,.006)))@Matrix.Rotation(q.uniform(-.02,.02),4,'Z')@Matrix.Diagonal((.345,.42,1,1)))
        y+=.44;k+=1
    obj(maille([(-6,-5,.01),(6,-5,.01),(6,14,.01),(-6,14,.01)],[(0,1,2,3)],mat('#3d2a1a',.95,c2='#241710',ech=20,bump=.8)))
    # exterieur : masse d'arbres flous
    A=[arbre(k,not nuit) for k in(1,2,3)]
    for i in range(20): a=-1.0+2.0*i/19;d=q.uniform(12,16);inst(q.choice(A),(math.sin(a)*d*.95,math.cos(a)*d+1.5,-.6),q.random()*6,q.uniform(.75,1.15))
    for s in(-1,1):
        for y in np.arange(.2,9,1.5): inst(A[0],(s*4.6,float(y),-.4),q.random()*6,.9)
    gl=coll('grimpe');m=mat_tex('ovale',.5,.4);f=lame(.15,.11,m,.6,.2,seed=1,nu=6,nv=5);gp=rosette('ovale',1,.1,.1)
    fl=pivoine('blanche',21,.9,.05,(5,6,6))
    for i in(1,3,5):
        y=-1.5+i*1.35
        for s in(-1,1):
            for k in range(230):
                a=q.random()**1.4*1.35;x,z=(W*math.cos(a)*s,2.15+1.75*math.sin(a)) if k%3 else (W*s,q.uniform(.6,2.15));p=(x+q.uniform(-.09,.09),y+q.uniform(-.1,.1),z+q.uniform(-.12,.07));obj(f,dirm(p,q.random()*6.3,q.uniform(-1.2,.3),q.uniform(-.5,.5),q.uniform(.7,1.25)))
                if k%13==0: inst(fl,(p[0]-s*.05,p[1]-.05,p[2]-.03),q.random()*6,q.uniform(.8,1.3),1.1)
    M=[monstera(13,1.15,1),monstera(11,1.0,2)];B=[rosette('large',11,1.75,.5,k,.9,1.5,.75,.55,.05,.12,.03) for k in(3,4)];Fg=[fougere(16,.9,1),fougere(18,.75,2)];PV=[massif('pivoine',8,1),massif('pivoine',8,2)];PC=[massif('peche',8,3)];L=[lavande(30,1),lavande(26,2)];G=[rosette('gris',22,.42,.17,5,.6,1.4,.1,.35,.06)]
    for s in(-1,1):
        y=-.2
        while y<9.2:
            inst(q.choice(B),(s*q.uniform(1.65,1.9),y+q.uniform(-.2,.2),0),q.random()*6,q.uniform(.85,1.2));y+=1.25
        y=-.75
        while y<9:
            inst(q.choice(M+Fg),(s*q.uniform(1.2,1.42),y,0),q.random()*6,q.uniform(.8,1.08));y+=.8
        y=-.9 if s<0 else -.6;i=0
        while y<9:
            inst([PV[0],L[0],PC[0],Fg[1],PV[1],L[1],G[0]][(i+(3 if s>0 else 0))%7],(s*q.uniform(.78,.9),y,0),q.random()*6,q.uniform(.72,.92));y+=.58;i+=1
    # suspensions
    for x,y,z,c,sc2 in[(-.95,1.5,2.75,Fg[0],.8),(.95,2.7,2.85,Fg[1],.95),(-.8,4.6,2.9,Fg[1],.8),(.75,6,2.9,Fg[0],.7)]:
        pot(.17,.2,'#b9673c','#9c5230',p=(x,y,z));inst(c,(x,y,z+.18),q.random()*6,sc2)
        for a in(0,2.1,4.2): tube([(x+.16*math.cos(a),y+.16*math.sin(a),z+.2),(x,y,z+.95)],.004,mat('#caa66a',.4,1),res=2)
    # feuilles de premier plan, floues
    m=mat_tex('monstera',.38,.3);l=lame(.8,.76,m,.8,.16,0,.02,26,17)
    for p,az,el,r in[((-1.05,-2.55,2.35),-1.2,-.5,.5),((1.12,-2.5,2.5),1.35,-.55,-.4)]: obj(l,dirm(p,az,el,r))
    if nuit:
        for i in range(8):
            for s in(-1,1):
                y=.1+i*1.15;p=(s*.52,y,.16);obj(_billes(mat('#ffb765',.5,emit=9)),Matrix.Translation(p)@Matrix.Scale(.028,4))
                g=bpy.data.lights.new('l','POINT');g.energy=7;g.color=lin('#ffac5e')[:3];g.shadow_soft_size=.05;o=bpy.data.objects.new('l',g);o.location=(p[0]*.93,y,.3);bpy.context.scene.collection.objects.link(o)
        P=[(-1.7,0,3.1)]
        for r in range(4):
            y0=1+r*2;pts=[(x,y0,3.25-.5*(1-(x/1.6)**2)) for x in np.linspace(-1.6,1.6,15)];tube([tuple(map(float,p)) for p in pts],.004,mat('#24302f',.5),res=2)
            for p in pts: obj(_billes(mat('#ffcf8a',.5,emit=9)),Matrix.Translation(tuple(map(float,p)))@Matrix.Scale(.016,4))
        obj(_billes(mat('#fff3d2',.6,emit=3.2)),Matrix.Translation((8.5,60,24))@Matrix.Scale(2.6,4))
    cam((0,-3.7,1.75),(0,3,.95),30,2.6,4.4)
def lav():
    T(780,1040,.35);ciel('#ffb06a','#8f9df0',1.0,.42);soleil(14,152,8,'#ffb060',1.5);aire((0,-3,2),(0,0,.6),3,45,'#e3dcff')
    obj(maille([(-60,-5,0),(60,-5,0),(60,120,0),(-60,120,0)],[(0,1,2,3)],mat('#7a6a4a',.95,c2='#5d6b3c',ech=3,bump=.6)))
    L=[lavande(46,k,.72,.45) for k in range(4)]
    for r in range(13):
        for x in range(-4-r,5+r):
            y=r*(.62+.1*r)+.1;inst(q.choice(L),(x*.62+(r%2)*.3+q.uniform(-.08,.08),y+q.uniform(-.1,.1),0),q.random()*6,q.uniform(.88,1.15))
    ar=mat('#5a6a8e',.9,c2='#7f86b0',ech=2)
    for i in range(13): obj(_billes(ar),Matrix.Translation((-42+i*7,66+q.uniform(-5,5),-1))@Matrix.Diagonal((13,4,q.uniform(4,7),1)))
    cam((0,-2.0,.93),(0,1.2,.71),50,1.7,2.25)
def mur(c,c2): 
    obj(maille([(-8,1.15,-1),(8,1.15,-1),(8,1.15,8),(-8,1.15,8)],[(0,1,2,3)],mat(c,.9,c2=c2,ech=3,bump=.06)));obj(maille([(-8,-8,0),(8,-8,0),(8,1.2,0),(-8,1.2,0)],[(0,1,2,3)],mat('#c89b6a',.4,c2='#b28454',ech=4,bump=.05)))
def fen(el,az):
    # croisée devant le soleil : ombre de fenêtre sur le mur
    d=Vector((math.sin(math.radians(az)),-math.cos(math.radians(az)),0))*-1
def mon():
    T(780,1040,.65);ciel('#fff4e2','#dfeaf5',.9);mur('#a9cdb9','#9cc3ae');soleil(36,-52,5.2,'#ffd9a0',1);aire((3,-3,3),(0,0,.8),3,45,'#e6f1ff')
    n=mat('#ffffff',.9);S=Vector((-math.sin(math.radians(52)),-math.cos(math.radians(52)),math.tan(math.radians(36))));ce=Vector((.1,1.15,1.35))+S*3.2;u=Vector((math.cos(math.radians(52)),-math.sin(math.radians(52)),0));v=Vector((0,0,1))
    def pan(x0,x1,z0,z1):
        o=obj(maille([ce+u*x0+v*z0,ce+u*x1+v*z0,ce+u*x1+v*z1,ce+u*x0+v*z1],[(0,1,2,3)],n));o.visible_camera=False;o.visible_diffuse=False;o.visible_glossy=False
    pan(-9,-1.0,-6,8);pan(1.0,9,-6,8);pan(-1,1,1.35,8);pan(-1,1,-6,-1.7);pan(-.03,.03,-2,2);[pan(-1,1,z-.025,z+.025) for z in(-.75,.3)]
    pot(.34,.5,'#f3eee4','#ddd5c6',p=(0,.15,0));inst(monstera(15,1.2,4),(0,.15,.46),.6,1.0)
    pot(.16,.22,'#c9653f','#ab4f2d',p=(.82,-.25,0));inst(rosette('gris',20,.3,.13,5,.6,1.4,.1,.35,.05),(.82,-.25,.2),0)
    cam((0,-4.6,1.25),(0,.2,.93),50,5)
def macro(k):
    T(480,480,.4)
    if k=='t1':
        ciel('#a9d79a','#3f8a5c',.9);soleil(38,150,5,'#ffe2b8',2);aire((-1,-1.5,1),(0,0,0),1,38,'#fff0f0')
        mo=mat_tex('large',.5,.35)
        for a in range(16): obj(lame(.7,.4,mo,.7,.2,0,.02,seed=a),dirm((q.uniform(-.6,.6),q.uniform(.7,1.1),q.uniform(-.7,.2)),q.uniform(-1.6,1.6),q.uniform(.2,1.2),q.uniform(-.7,.7)))
        inst(pivoine('pivoine',3,.95,.17,(6,8,9,10,10,9)),(0,0,0),0,1,.95);inst(pivoine('pivoine',4,.7),(.34,.42,-.1),1,.9,.8);inst(pivoine('peche',5,.8),(-.38,.5,.12),2,.9,.8)
        m=mat_tex('ovale',.45,.35)
        for a in range(9): obj(lame(.3,.16,m,.6,.2,0,.02,seed=a),dirm((math.cos(a*.7)*.12,.12,math.sin(a*.7)*.12),a*.7-1.57,.2,0,1))
        cam((0,-1.0,.10),(0,0,.03),70,2.2,.92)
    if k=='t2':
        ciel('#cfe39a','#4f8a4e',.8);soleil(40,155,5.5,'#ffe2a8',2);aire((-1,-1.4,1),(0,0,0),1,26,'#ffffff')
        mo=mat_tex('ovale',.5,.35)
        for a in range(22): obj(lame(.5,.3,mo,.7,.2,0,.02,seed=a),dirm((q.uniform(-.7,.7),q.uniform(.45,1.1),q.uniform(-.7,.25)),q.uniform(-1.8,1.8),q.uniform(.1,1.2),q.uniform(-.7,.7)));m=mat_tex('malade',.5,.4)
        for i,(p,az,el,r,s) in enumerate([((-.33,0,-.2),-1.05,.55,.95,1.62),((-.02,.22,-.42),.25,1.15,-.4,1.35)]): obj(lame(.42,.25,m,.7,.18,0,.03,24,13,seed=i),dirm(p,az,el,r,s))
        cam((0,-1.25,.1),(.02,0,.02),62,2.4,1.18)
    if k=='t3':
        ciel('#fff4e2','#dfeaf5',.8);mur('#cfe0ee','#c3d6e8');soleil(40,-50,4.6,'#ffdca6',1.5);aire((2,-3,2),(0,0,.4),2,30,'#ffffff')
        for x,c,a,b,s in[(-.52,rosette('fine',13,.55,.12,2,.25,1.5,1.0,.4),'#e8b04a','#cf9634',1),(0,massif('blanche',7,3,.34,1),'#4e86a8','#3d6f8f',.9),(.52,rosette('gris',22,.32,.14,5,.6,1.4,.1,.35,.05),'#d06a4a','#b45436',1)]: pot(.19,.27,a,b,p=(x,0,0));inst(c,(x,0,.25),1,s)
        cam((0,-3.1,.62),(0,0,.4),68,5)
    if k=='t4':
        ciel('#ffcba6','#8fbdf0',.95);soleil(22,160,4.5,'#ffd2a0',1.5);aire((-1,-2,1.4),(0,0,.2),2,14,'#dbe8ff');ne=mat('#f4f8ff',.6,c2='#e6eefb',ech=14,bump=.5);V=[];F=[];N=60
        for i in range(N):
            for j in range(N): x,y=(j/N-.5)*5,i/N*6-1;V.append((x,y,.05*math.sin(x*3+y)+.04*math.sin(y*4-x*2)))
        for i in range(N-1):
            for j in range(N-1): a=i*N+j;F.append((a,a+1,a+N+1,a+N))
        obj(maille(V,F,ne));m=mat_tex('blanche',.5,.5,.02);p6=lame(.17,.075,m,-.5,0,.5,.01,14,9,fin=.4);b=mat_tex('fine',.45,.45);fe=lame(.42,.055,b,.5,.25,0,0,14,5)
        for i in range(9):
            x,y=q.uniform(-.55,.55),q.uniform(-.1,1.2);H=q.uniform(.36,.5);tip=(x+.07,y-.05,H);tube([(x,y,0),(x,y,H*.8),(x+.03,y-.02,H+.03),tip],.0055,VT(),r2=.003)
            for r in range(6): obj(p6,dirm(tip,r*pi/3+i,-1.05+(r%2)*.12,0,.95))
            for r in range(3): obj(fe,dirm((x,y,-.03),i+r*2.1,1.3,0,q.uniform(.7,1)))
        cam((0,-1.35,.4),(0,.2,.27),58,2.2,1.45)
def feu():
    s=T(520,640,.1);s.render.film_transparent=True;ciel('#ffffff','#dff0ff',.75);soleil(48,-28,3,'#fff0d2',4);aire((2,-2,.3),(0,0,0),2,40,'#d9ffe2')
    m=mat_tex('perso',.15,.24,0,.15,1.0,1.1);V=[];U=[];F=[];n=50;k=60
    for i in range(n+1):
        t=i/n;w=.36*math.sin(pi*t**.62)**.72 if 0<t<1 else .001
        for j in range(k): a=2*pi*j/k;V.append((w*math.cos(a),-.17*(w/.36)*math.sin(a)*(1 if math.sin(a)>0 else .8),t*1.0-.45));U.append((.5+math.cos(a)*w/.88,t*.98+.01))
    for i in range(n):
        for j in range(k): F.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    obj(maille(V,F,m,U));tube([(0,0,-.44),(.0,0,-.52),(.05,0,-.6)],.022,VT(),r2=.03);tube([(0,0,.54),(-.02,0,.6),(-.1,0,.66),(-.16,0,.63)],.014,VT(),r2=.006)
    bl=mat('#ffffff',.08,coat=1);ir=mat('#5b3413',.1,coat=1);no=mat('#0d0706',.06,coat=1);ec=mat('#ffffff',.2,emit=2.5);ro=mat('#ff9d8f',.6);br=mat('#143d1d',.5)
    for x in(-.135,.135):
        obj(_billes(bl),Matrix.Translation((x,-.135,.05))@Matrix.Diagonal((.092,.05,.108,1)));obj(_billes(ir),Matrix.Translation((x*.93,-.168,.045))@Matrix.Diagonal((.058,.026,.07,1)));obj(_billes(no),Matrix.Translation((x*.93,-.182,.045))@Matrix.Diagonal((.037,.017,.046,1)));obj(_billes(ec),Matrix.Translation((x*.93-.02,-.199,.075))@Matrix.Scale(.013,4))
        obj(_billes(ro),Matrix.Translation((x*1.42,-.118,-.075))@Matrix.Diagonal((.045,.016,.027,1)))
        for z in range(3): s2=1 if x>0 else -1;tube([(x+s2*(.05+.018*z),-.155,.13-.02*z),(x+s2*(.085+.026*z),-.185,.165-.028*z)],.007,no,r2=.002)
        tube([(x-.06,-.13,.19),(x,-.14,.215),(x+.06,-.13,.19)],.008,br)
    tube([(-.085,-.158,-.085),(-.05,-.178,-.145),(.05,-.178,-.145),(.085,-.158,-.085)],.012,mat('#7a1f2b',.3))
    cam((.0,-3.2,.12),(0,0,.06),78,11)
import lib;_billes=lib._billes
{'serre':serre,'nuit':lambda:serre(True),'lav':lav,'mon':mon,'feu':feu}.get(sc,lambda:macro(sc))()
rendu('o_'+sc)
