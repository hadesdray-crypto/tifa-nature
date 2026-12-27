import cv2,numpy as np,sys
def go(n,halo=.35,sat=1.12,soleil=None,gam=1):
    im=cv2.imread(f'o_{n}.png',-1);al=im[...,3:] if im.shape[2]==4 else None;f=im[...,:3].astype(np.float32)/255;h,w=f.shape[:2];s=cv2.resize(f,(w//4,h//4),interpolation=cv2.INTER_AREA);b=np.clip(s-.62,0,1);B=sum(cv2.GaussianBlur(b,(0,0),k*w/780) for k in(4,14,40))
    f=f+cv2.resize(B,(w,h))*halo
    if soleil:
        x,y,r,g=soleil;Y,X=np.mgrid[0:h,0:w].astype(np.float32);d=np.hypot((X/w-x),(Y/h-y)*h/w);k=np.exp(-(d/r)**1.1)*g;an=np.arctan2((Y/h-y)*h/w,X/w-x);ra=.5+.5*np.sin(an*17)*np.sin(an*29+1);k=k*(.93+.07*ra);f=1-(1-np.clip(f,0,1))*(1-np.clip(k[...,None]*np.array([.55,.83,1.],np.float32),0,1))
    f=np.clip(f,0,1)**gam;l=f.mean(2,keepdims=True);f=np.clip(l+(f-l)*sat,0,1)
    if al is not None and al.min()<255: cv2.imwrite(f'f_{n}.png',np.dstack([f*255,al]).astype(np.uint8))
    else: cv2.imwrite(f'f_{n}.jpg',(f*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
P={'serre':dict(soleil=(.74,.2,.32,.6),sat=1.2,gam=.8),'nuit':dict(halo=.7,gam=.85,sat=1.15),'lav':dict(soleil=(.78,.24,.3,.75)),'mon':dict(halo=.2),'t1':dict(gam=.88,sat=1.2),'t2':dict(gam=.85,sat=1.2),'feu':dict(halo=0,sat=1.05)}
for n in sys.argv[1:]: go(n,**P.get(n,{}))
