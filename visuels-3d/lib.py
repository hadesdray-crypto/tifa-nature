import bpy,math,random,os,sys
import numpy as np
from mathutils import Matrix,Vector,Euler
R=random.Random(5);pi=math.pi;D=os.path.dirname(os.path.abspath(__file__))
def neuf(w,hh,spp,exp=0):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True
    c.max_bounces=7;c.diffuse_bounces=3;c.glossy_bounces=3;c.transmission_bounces=5;c.transparent_max_bounces=14;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6
    s.render.resolution_x=w;s.render.resolution_y=hh;s.render.film_transparent=False;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Punchy';s.view_settings.exposure=exp;s.render.use_persistent_data=False
    s.world=bpy.data.worlds.new('w');return s
_m={}
def nt(name):
    m=bpy.data.materials.new(name)
    try:m.use_nodes=True
    except Exception:pass
    m.node_tree.nodes.clear();return m,m.node_tree.nodes,m.node_tree.links
def mat_tex(t,trans=.45,rough=.42,var=.06,bump=.35,sat=1.0,val=1.0,spec=.5):
    k=(t,trans,rough,sat,val)
    if k in _m:return _m[k]
    m,n,l=nt(t);o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled');tr=n.new('ShaderNodeBsdfTranslucent');mx=n.new('ShaderNodeMixShader');tp=n.new('ShaderNodeBsdfTransparent');ma=n.new('ShaderNodeMixShader')
    i=n.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{D}/tex/{t}.png',check_existing=True);i.extension='CLIP'
    b=n.new('ShaderNodeTexImage');b.image=bpy.data.images.load(f'{D}/tex/{t}_h.png',check_existing=True);b.image.colorspace_settings.name='Non-Color'
    bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.02
    h=n.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=sat;oi=n.new('ShaderNodeObjectInfo');mr=n.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.5-var*.35;mr.inputs['To Max'].default_value=.5+var*.35;mv=n.new('ShaderNodeMapRange');mv.inputs['To Min'].default_value=val*(1-var*4);mv.inputs['To Max'].default_value=val*(1+var*3)
    l.new(oi.outputs['Random'],mr.inputs['Value']);l.new(oi.outputs['Random'],mv.inputs['Value']);l.new(mr.outputs[0],h.inputs['Hue']);l.new(mv.outputs[0],h.inputs['Value'])
    l.new(i.outputs['Color'],h.inputs['Color']);l.new(h.outputs[0],p.inputs['Base Color']);l.new(h.outputs[0],tr.inputs['Color']);l.new(b.outputs['Color'],bu.inputs['Height']);l.new(bu.outputs[0],p.inputs['Normal']);p.inputs['Roughness'].default_value=rough;p.inputs['Specular IOR Level'].default_value=spec
    mx.inputs[0].default_value=trans;l.new(p.outputs[0],mx.inputs[1]);l.new(tr.outputs[0],mx.inputs[2]);l.new(i.outputs['Alpha'],ma.inputs[0]);l.new(tp.outputs[0],ma.inputs[1]);l.new(mx.outputs[0],ma.inputs[2]);l.new(ma.outputs[0],o.inputs['Surface']);_m[k]=m;return m
def lin(c): 
    v=[int(c[i:i+2],16)/255 for i in(1,3,5)];return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in v)+(1,)
def mat(c,rough=.5,metal=0,trans=0,bruit=0,ech=6,emit=0,coat=0,c2=None,bump=0):
    k=('u',c,rough,metal,trans,bruit,emit,coat,c2)
    if k in _m:return _m[k]
    m,n,l=nt(c);o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled');p.inputs['Base Color'].default_value=lin(c);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Transmission Weight'].default_value=trans;p.inputs['Coat Weight'].default_value=coat
    if emit:p.inputs['Emission Color'].default_value=lin(c);p.inputs['Emission Strength'].default_value=emit
    if c2 or bump:
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=ech;t.inputs['Detail'].default_value=6;tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],t.inputs['Vector'])
        if c2:
            r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin(c);r.color_ramp.elements[1].color=lin(c2);r.color_ramp.elements[0].position=.38;r.color_ramp.elements[1].position=.64;l.new(t.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
        if bump:
            b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.03;l.new(t.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
    l.new(p.outputs[0],o.inputs[0]);_m[k]=m;return m
def maille(V,F,m,uv=None,lisse=True,nom='o'):
    me=bpy.data.meshes.new(nom);me.from_pydata([tuple(v) for v in V],[],F);me.materials.append(m)
    if uv is not None:
        u=me.uv_layers.new();ix=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',ix);u.data.foreach_set('uv',np.asarray(uv,np.float32)[ix].ravel())
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.update();return me
def lame(L,W,m,bend=.6,pli=.15,coupe=0,onde=.0,nu=22,nv=11,fin=0,seed=0):
    """lame souple : base à l'origine, pousse vers +Y, dessus vers +Z ; bend : retombée ; coupe : creux (pétale)"""
    q=random.Random(seed);ph=q.random()*6;V=[];U=[];F=[];y=z=0;st=L/(nu-1)
    for i in range(nu):
        t=i/(nu-1);a=-bend*t*t*1.0+fin*max(0,t-.7)*3
        if i: y+=math.cos(a)*st;z+=math.sin(a)*st
        for j in range(nv):
            s=j/(nv-1)*2-1;x=s*W/2;zz=pli*abs(x)*(1-t*.4)+coupe*(x*x)/(W/2)*1.0+onde*W*math.sin(t*9+ph+s*2)*abs(s)
            V.append((x*(1-.12*abs(coupe)),y-math.sin(a)*zz,z+math.cos(a)*zz));U.append((j/(nv-1),t))
    for i in range(nu-1):
        for j in range(nv-1): k=i*nv+j;F.append((k,k+1,k+nv+1,k+nv))
    return maille(V,F,m,U)
def obj(me,M=Matrix(),col=None,nom='o'):
    o=bpy.data.objects.new(nom,me);o.matrix_world=M;(col or bpy.context.scene.collection).objects.link(o);return o
def dirm(p,az,el,roul=0,s=1): # Y local -> direction (az,el)
    return Matrix.Translation(Vector(p))@Matrix.Rotation(az,4,'Z')@Matrix.Rotation(el,4,'X')@Matrix.Rotation(roul,4,'Y')@Matrix.Scale(s,4)
def tube(pts,r,m,col=None,r2=None,res=5):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=res;c.resolution_u=4;sp=c.splines.new('NURBS' if len(pts)>2 else 'POLY');sp.points.add(len(pts)-1)
    if len(pts)>2: sp.use_endpoint_u=True;sp.order_u=min(4,len(pts))
    for i,(p,q) in enumerate(zip(sp.points,pts)): p.co=(*q,1);p.radius=r+(((r if r2 is None else r2)-r)*i/(len(pts)-1))
    c.use_fill_caps=True;c.materials.append(m);o=bpy.data.objects.new('t',c);(col or bpy.context.scene.collection).objects.link(o);return o
def tour(prof,m,M=Matrix(),col=None,n=64):
    V=[];F=[]
    for r,z in prof:
        for k in range(n):a=2*pi*k/n;V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for k in range(n):F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    return obj(maille(V,F,m),M,col)
def coll(n): return bpy.data.collections.new(n)
def inst(c,p,rz=0,s=1,rx=0,ry=0,col=None):
    o=bpy.data.objects.new('i',None);o.instance_type='COLLECTION';o.instance_collection=c;o.matrix_world=Matrix.Translation(Vector(p))@Euler((rx,ry,rz)).to_matrix().to_4x4()@Matrix.Scale(s,4);(col or bpy.context.scene.collection).objects.link(o);return o
VT=lambda:mat('#4c8a3f',.5);
# ---- plantes
def monstera(n=11,h=1.0,seed=1):
    q=random.Random(seed);c=coll('monstera');m=mat_tex('monstera',.38,.3);ls=[lame(.62,.6,m,.7+q.random()*.5,.16,0,.02,26,17,seed=k) for k in range(4)]
    for i in range(n):
        az=i*2.4+q.random()*.5;t=i/n;r=.16+.5*(1-t)*q.uniform(.7,1.1);z=h*(.45+.6*t)*q.uniform(.9,1.1);p=Vector((-math.sin(az)*r,math.cos(az)*r,z));tube([(0,0,0),(p.x*.25,p.y*.25,z*.6),(p.x*.8,p.y*.8,z*.98),tuple(p)],.012,VT(),c,.007)
        obj(q.choice(ls),dirm(p,az+q.uniform(-.3,.3),.25-.6*(1-t)+q.uniform(-.2,.2),q.uniform(-.35,.35),q.uniform(.7,1.05)),c)
    return c
def rosette(tex,n,L,W,seed=1,bend=1.2,el0=1.35,el1=.35,trans=.45,base=.03,pli=.2,onde=.02,z=0):
    q=random.Random(seed);c=coll(tex);m=mat_tex(tex,trans,.4);ls=[lame(L,W,m,bend*q.uniform(.75,1.25),pli,0,onde,24,9,seed=k) for k in range(5)]
    for i in range(n):
        t=(i+.5)/n;az=i*2.4+q.random()*.4;obj(q.choice(ls),dirm((-math.sin(az)*base*t,math.cos(az)*base*t,z),az,el0+(el1-el0)*t+q.uniform(-.1,.1),q.uniform(-.2,.2),q.uniform(.75,1.05)*(1-.1*t)),c)
    return c
def fougere(n=15,L=.9,seed=1):
    q=random.Random(seed);c=coll('fougere');m=mat_tex('fine',.5,.5);pl=lame(.2,.085,m,.35,.1,0,0,7,5);fr=coll('fronde');N=26;pts=[];y=z=0
    for i in range(N+1):
        t=i/N;a=.35-1.5*t*t;pts.append((0,y,z,a));y+=math.cos(a)*L/N;z+=math.sin(a)*L/N
    tube([p[:3] for p in pts[::4]]+[pts[-1][:3]],.006,VT(),fr,.002)
    for i in range(2,N+1):
        t=i/N;s=math.sin(pi*min(1,t*.86+.12))**.8
        for d in(-1,1): obj(pl,Matrix.Translation(Vector(pts[i][:3]))@Matrix.Rotation(pts[i][3],4,'X')@Matrix.Rotation(d*(1.2-.5*t),4,'Z')@Matrix.Scale(max(.15,s),4),fr)
    for i in range(n): az=i*2.4+q.random()*.3;t=i/n;inst(fr,(0,0,0),az,q.uniform(.75,1.05),0.95-.95*t+q.uniform(-.1,.1),q.uniform(-.15,.15),c)
    return c
def pivoine(tex='pivoine',seed=1,ouv=1.0,r=.17,n=(6,7,8,9,9,8)):
    q=random.Random(seed);c=coll('piv');m=mat_tex(tex,.42,.55,.03,.25,spec=.25);c2=[lame(r,r*1.0,m,-.9+.2*k,.0,.62,.035,16,13,fin=-.5,seed=k) for k in range(6)]
    for g,k in enumerate(n):
        t=g/(len(n)-1)
        for i in range(k):
            az=i*2*pi/k+g*.7+q.uniform(-.18,.18);el=1.5-(1.25*ouv)*t+q.uniform(-.1,.1);obj(q.choice(c2),dirm((-math.sin(az)*.02*t,math.cos(az)*.02*t,-.03*t),az,el,q.uniform(-.2,.2),(.55+.5*t)*q.uniform(.92,1.08)),c)
    for i in range(26): a=q.random()*6.3;w=q.random()*.022;obj(_bille(),Matrix.Translation((math.cos(a)*w,math.sin(a)*w,r*.35+q.random()*.02))@Matrix.Scale(.0055,4),c)
    return c
def _bille(c='#f4b22c',k={}):
    m=mat(c,.5)
    if (id(m)) not in k:
        V=[];F=[];n=28
        for i in range(17):
            f=pi*i/16
            for j in range(n):V.append((math.sin(f)*math.cos(2*pi*j/n),math.sin(f)*math.sin(2*pi*j/n),math.cos(f)))
        for i in range(16):
            for j in range(n):F.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
        k[id(m)]=maille(V,F,m)
    return k[id(m)]
def massif(tex,nf=7,seed=1,h=.62,ouv=1.0):
    q=random.Random(seed);c=coll('massif');fl=[pivoine(tex,seed*7+k,ouv*q.uniform(.75,1.05)) for k in range(2)];m=mat_tex('ovale',.4,.4);f=[lame(.24,.13,m,.7,.2,0,.02,12,7,seed=k) for k in range(3)]
    for i in range(nf):
        az=i*2.4;r=.38*math.sqrt((i+.4)/nf);z=h*q.uniform(.85,1.12)*(1-.25*r);p=(math.cos(az)*r,math.sin(az)*r,z);tube([(p[0]*.25,p[1]*.25,0),(p[0]*.6,p[1]*.6,z*.55),p],.009,VT(),c)
        inst(q.choice(fl),p,q.random()*6,q.uniform(.8,1.1),q.uniform(-.1,.5)*math.sin(az)*-1,q.uniform(.1,.5)*math.cos(az),c)
        for j in range(16):
            t=q.uniform(.15,.88);a=q.random()*6.3;obj(q.choice(f),dirm((p[0]*(.25+.7*t),p[1]*(.25+.7*t),z*t),a,q.uniform(-.1,.7),q.uniform(-.3,.3),q.uniform(.7,1.15)),c)
    return c
def lavande(n=26,seed=1,h=.75,ev=.42):
    q=random.Random(seed);c=coll('lav');m=[mat('#7440c0',.6),mat('#9a63de',.6),mat('#c7a2f5',.6)];fl=mat_tex('fine',.4,.6,.05,.2,.55,1.1);f=lame(.17,.035,fl,.25,.1,0,0,6,3);ep=[]
    for v in range(3):
        e=coll('epi')
        for k in range(17):
            z=k*.0125+(0 if k>1 else -.028+.006*k);rr=.017*(1-.62*(k/16)**1.6)
            for j in range(7):
                a=j*2*pi/7+k*.45+q.random()*.3;x=.0085*q.uniform(.8,1.25)*(1-.3*k/16);obj(_billes(m[q.choice([0,0,1,1,2])]),Matrix.Translation((math.cos(a)*rr,math.sin(a)*rr,z+q.uniform(-.002,.002)))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(.75,4,'Y')@Matrix.Diagonal((x*.7,x*.7,x*1.6,1)),e)
        ep.append(e)
    for i in range(n):
        az=i*2.4;r=ev*math.sqrt((i+.3)/n);H=h*q.uniform(.8,1.1);p=(math.cos(az)*r,math.sin(az)*r,H*(1-.3*r));b=(p[0]*.22,p[1]*.22,0);tube([b,(p[0]*.5,p[1]*.5,H*.5),p],.0042,mat('#6f9a68',.6),c,.003)
        inst(q.choice(ep),p,q.random()*6,q.uniform(.9,1.15),-p[1]*.9,p[0]*.9,c)
        for j in range(5): t=q.uniform(.02,.5);inv=q.random()*6.3;obj(f,dirm((b[0]+(p[0]-b[0])*t,b[1]+(p[1]-b[1])*t,H*t),inv,q.uniform(.7,1.2),0,q.uniform(.7,1.2)),c)
    return c
def _billes(m,k={}):
    if m.name not in k: b=_bille().copy();b.materials.clear();b.materials.append(m);k[m.name]=b
    return k[m.name]
def pot(r=.2,h=.3,c='#d9d2c4',c2='#c2b8a6',col=None,p=(0,0,0),brill=.3,plein=True):
    M=Matrix.Translation(Vector(p));tour([(0,0),(r*.72,0),(r*.78,.012),(r*.97,h*.86),(r,h*.95),(r*1.02,h),(r*.98,h*1.01),(r*.9,h*.99),(r*.88,h*.9)],mat(c,brill,coat=.3,c2=c2,ech=5,bump=.05),M,col)
    if plein: tour([(0,h*.91),(r*.9,h*.9)],mat('#3a2616',.95,c2='#1f140b',ech=40,bump=.9),M,col)
def arbre(seed=1,clair=False,n=650):
    q=random.Random(seed);c=coll('arbre');m=mat_tex('ovale',.5,.5,.1,.2,.95,1.15 if clair else .85);f=[lame(.5,.3,m,.7,.2,seed=k,nu=6,nv=5) for k in range(3)];tube([(0,0,0),(.1,0,1.4),(0,.1,3)],.16,mat('#6b4d33',.9),c,.05)
    B=[(q.uniform(-1,1),q.uniform(-1,1),q.uniform(1.8,4),q.uniform(.7,1.15)) for _ in range(8)]
    for i in range(n):
        x,y,z,r=q.choice(B);a=q.random()*6.3;e=math.asin(q.uniform(-.7,1));p=(x+r*math.cos(a)*math.cos(e),y+r*math.sin(a)*math.cos(e),z+r*math.sin(e));obj(q.choice(f),dirm(p,a-1.57,q.uniform(-.9,.4),q.uniform(-.6,.6),q.uniform(.6,1.1)),c)
    return c
def cam(p,v,f=50,ouv=2.0,foc=None):
    c=bpy.data.cameras.new('c');c.lens=f;c.sensor_fit='VERTICAL';c.sensor_height=36;o=bpy.data.objects.new('c',c);bpy.context.scene.collection.objects.link(o);d=Vector(v)-Vector(p);o.location=p;o.rotation_euler=d.to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o
    c.dof.use_dof=True;c.dof.aperture_fstop=ouv;c.dof.focus_distance=foc or d.length;return o
def soleil(el,az,f,c,ang=1.2):
    l=bpy.data.lights.new('s','SUN');l.energy=f;l.color=lin(c)[:3];l.angle=math.radians(ang);o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(90-el),0,math.radians(az));bpy.context.scene.collection.objects.link(o)
def aire(p,v,t,f,c):
    l=bpy.data.lights.new('a','AREA');l.energy=f;l.color=lin(c)[:3];l.size=t;o=bpy.data.objects.new('a',l);o.location=p;o.rotation_euler=(Vector(v)-Vector(p)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o)
def ciel(bas,haut,f=1,pos=.75):
    w=bpy.context.scene.world
    try:w.use_nodes=True
    except Exception:pass
    n=w.node_tree.nodes;l=w.node_tree.links;n.clear();o=n.new('ShaderNodeOutputWorld');b=n.new('ShaderNodeBackground');t=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin(bas);r.color_ramp.elements[1].color=lin(haut);r.color_ramp.elements[0].position=.0;r.color_ramp.elements[1].position=pos;l.new(t.outputs['Generated'],s.inputs[0]);l.new(s.outputs[2],r.inputs[0]);l.new(r.outputs[0],b.inputs[0]);b.inputs[1].default_value=f;l.new(b.outputs[0],o.inputs[0])
def rendu(f): 
    s=bpy.context.scene;s.render.filepath=f'{D}/{f}.png';s.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
