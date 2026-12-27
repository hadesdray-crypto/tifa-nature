import json,os,re,sys
MIC='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'
G="font-family:'Gloock',Georgia,serif;font-weight:400";V='#10392a';I='#fffaf0'
def im(n,st,alt=''): return f'<img src="@{n}@" alt="{alt}" style="position:absolute;{st}">'
def bt(st,x): return f'<button type="button" style="border:0;margin:0;font:inherit;cursor:pointer;{st}">{x}</button>'
def root(x,bg=I,c=V): return f'<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{bg};color:{c};font-family:\'Figtree\',system-ui,sans-serif;font-size:16px;line-height:1.4">{x}</div>'
def nav(on,nuit=0):
    b,c,ob,oc=(('#0f2233','#d5dfe2','#ffd9a0','#12202c') if nuit else (I,'#41584c',V,I))
    return f'<nav aria-label="Menu principal" style="position:absolute;left:12px;right:12px;bottom:12px;height:62px;padding:6px;border-radius:31px;background:{b};box-shadow:0 8px 24px rgba(8,28,20,.32);display:flex">'+''.join(bt(f'flex:{1.25 if i==2 else 1} 1 0;padding:0;border-radius:25px;font-size:14px;font-weight:700;background:{ob if i==on else "transparent"};color:{oc if i==on else c}',n) for i,n in enumerate(['Accueil','Trouver','Mon jardin','Conseils','Plus']))+'</nav>'
def retour(): return bt(f'position:absolute;left:16px;top:18px;height:48px;padding:0 20px;border-radius:24px;background:{I};color:{V};font-weight:700;box-shadow:0 4px 14px rgba(8,28,20,.25)','Retour')
def mic(s,c='#e8553f'): return f'<span style="flex:none;width:{s}px;height:{s}px;border-radius:50%;background:{c};color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 2px 3px rgba(255,255,255,.4),0 4px 10px rgba(120,30,10,.35)">{MIC}</span>'
def med(n,p,z):
    a,b=[float(v.strip('%'))/100 for v in p.split()];t=82*z/100;return im(n,f'left:{(82-t)*a:.1f}px;top:{(82-t)*b:.1f}px;width:{t:.1f}px;height:{t:.1f}px;max-width:none')
def tuile(n,t,x,p='center',z=100): return bt(f'position:absolute;left:{x}px;top:614px;width:92px;height:134px;padding:0;background:none;color:#fff;text-align:center',f'<span style="display:block;position:relative;width:88px;height:88px;margin:0 auto;border-radius:50%;overflow:hidden;border:3px solid {I};box-shadow:0 8px 18px rgba(4,18,12,.5)">{med(n,p,z)}</span><span style="display:block;margin-top:9px;font-size:16px;font-weight:700;line-height:1.1;text-shadow:0 1px 4px rgba(0,0,0,.8)">{t}</span>')
def accueil(nuit):
    c='#fff6e2' if nuit else V
    return root(im('nuit' if nuit else 'serre','left:0;top:0;width:390px;height:844px;object-fit:cover')+
     f'<div style="position:absolute;left:0;right:0;top:0;height:190px;background:linear-gradient(180deg,{"rgba(6,22,42,.75),rgba(6,22,42,0)" if nuit else "rgba(255,250,240,.96),rgba(255,250,240,.72) 55%,rgba(255,250,240,0)"})"></div>'
     '<div style="position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(180deg,rgba(6,24,17,0),rgba(6,24,17,.78) 62%)"></div>'
     f'<h1 style="position:absolute;left:24px;top:44px;margin:0;{G};font-size:50px;line-height:1;color:{c}">{"Bonsoir" if nuit else "Bonjour"}</h1><p style="position:absolute;left:25px;top:100px;margin:0;font-size:18px;font-weight:600;color:{c}">{"Le jardin dort. Rien d’urgent." if nuit else "C’est l’hiver, tout se repose."}</p>'
     +bt(f'position:absolute;left:12px;top:524px;width:366px;height:72px;border-radius:36px;background:{I};color:{V};display:flex;align-items:center;padding:0 8px 0 100px;text-align:left;box-shadow:0 10px 26px rgba(8,28,20,.38)',f'<span style="flex:1;line-height:1.15"><span style="{G};font-size:22px;display:block">Demandez-moi</span><span style="font-size:15px;font-weight:600;color:#41584c">Je vous guide partout</span></span>{mic(56)}')
     +im('feu','left:8px;top:474px;width:104px;filter:drop-shadow(0 6px 8px rgba(8,28,20,.4))','Feuille')
     +tuile('t1','Reconnaître',7,'50% 42%',118)+tuile('t2','Soigner',101,'34% 60%',190)+tuile('t3','Mes plantes',195,'50% 78%',165)+tuile('t4','Ce mois-ci',289,'30% 55%',190)+nav(0,nuit))
def val(t,x,b,c): return f'<div style="flex:1 1 0;border-radius:22px;background:{b};color:{c};padding:13px 12px 14px"><div style="{G};font-size:20px;line-height:1.1">{t}</div><div style="font-size:15px;font-weight:600;line-height:1.25;margin-top:5px">{x}</div></div>'
def feuillet(y,x): return f'<div style="position:absolute;left:0;right:0;top:{y}px;bottom:0;border-radius:38px 38px 0 0;background:{I};box-shadow:0 -10px 30px rgba(8,28,20,.25)">{x}</div>'
def gros(x,b,c,f=1): return bt(f'flex:{f} 1 0;height:58px;border-radius:29px;background:{b};color:{c};font-weight:700;font-size:17px;padding:0;box-shadow:inset 0 2px 2px rgba(255,255,255,.28),0 5px 12px rgba(8,28,20,.2)',x)
E={}
E['Main']=('Accueil, le jour',accueil(0))
E['Fiche']=('La fiche d’une plante',root(im('lav','left:0;top:-20px;width:390px;height:520px','Champ de lavande au soleil')+f'<div style="position:absolute;left:0;right:0;top:270px;height:180px;background:linear-gradient(180deg,rgba(35,14,60,0),rgba(35,14,60,.72))"></div>'+retour()+
 f'<h1 style="position:absolute;left:24px;top:338px;margin:0;{G};font-size:56px;line-height:1;color:#fff">Lavande</h1>'+feuillet(414,
 f'<p style="margin:22px 24px 0;font-size:17px;line-height:1.4">Arbrisseau parfumé, adoré des abeilles. En ce moment, elle dort : coussin gris, sans fleurs.</p><div style="display:flex;gap:9px;margin:16px 16px 0">{val("Eau","Très peu","#cfe5f3","#123d5a")}{val("Soleil","Toute la journée","#ffe0a0","#573a00")}{val("Froid","Jusqu’à −15 degrés","#dcd2f5","#3a2270")}</div><div style="display:flex;gap:9px;margin:16px 16px 0">{gros("Ajouter chez moi",V,"#fff")}{gros("Elle est malade","#e8553f","#fff")}</div><p style="margin:15px 24px 0;font-size:16px;font-weight:700">Suite : saisons, maladies, plantes amies</p>')+nav(1)))
def ch(x): return bt(f'min-height:50px;padding:0 19px;border-radius:25px;background:#dcead9;color:{V};font-weight:700;font-size:17px',x)
E['Parler']=('Parler à Feuille',root(im('mon','left:0;top:0;width:390px;height:520px','Monstera près d’une fenêtre')+retour()+f'<div style="position:absolute;right:16px;top:20px;background:{V};color:#fff;border-radius:24px 24px 6px 24px;padding:10px 18px;font-size:17px;font-weight:600">C’est un monstera</div>'+feuillet(438,
 f'<div style="padding:26px 22px 0 118px"><div style="{G};font-size:27px;line-height:1.1">Je la connais !</div><p style="margin:7px 0 0;font-size:17px;line-height:1.35">Que voulez-vous faire avec elle\u00a0?</p></div><div style="display:flex;flex-wrap:wrap;gap:9px;margin:20px 16px 0">{ch("L’arroser")}{ch("Où la mettre")}{ch("La soigner")}{ch("L’ajouter chez moi")}</div><div style="margin:12px 12px 0;height:66px;border-radius:33px;background:#fff;border:2px solid #c9d8c9;display:flex;align-items:center;padding:0 5px 0 22px;font-size:17px;color:#41584c;box-sizing:border-box"><span style="flex:1">Écrivez ou parlez</span>{mic(52)}</div>')+im('feu','left:4px;top:394px;width:118px;filter:drop-shadow(0 6px 8px rgba(8,28,20,.35))','Feuille')+nav(0)))
E['Photo']=('Reconnue en photo',root(im('t1','left:-60px;top:-20px;width:510px;height:510px','Pivoine rose')+retour()+feuillet(436,
 f'<div style="padding:24px 24px 0"><span style="display:inline-block;background:#2f7d47;color:#fff;border-radius:16px;padding:5px 14px;font-weight:700;font-size:15px">Certaine, 2 photos d’accord</span><h1 style="{G};font-size:48px;line-height:1;margin:12px 0 0">Pivoine</h1><p style="margin:10px 0 0;font-size:17px;line-height:1.4">Une vivace qui revient chaque printemps. Ne pas confondre avec une rose : ses tiges n’ont pas d’épines.</p></div><div style="display:flex;gap:9px;margin:20px 16px 0">{gros("Que faire avec elle\u00a0?",V,"#fff",1.35)}{gros("Autre photo","#ffd3dc","#6b1230")}</div>')+nav(1)))
E['Nuit']=('Accueil, le soir',accueil(1))
F=['gloock/400','figtree/500','figtree/600','figtree/700']
GF='https://fonts.googleapis.com/css2?family=Gloock&family=Figtree:wght@500;600;700&display=swap'
U=json.load(open('v2/urls.json')) if os.path.exists('v2/urls.json') else None
fic=lambda n:f'../r3d/f_{n}.'+('png' if n=='feu' else 'jpg')
open('v2.html','w').write(''.join(f'<link rel="stylesheet" href="node_modules/@fontsource/{a}.css">' for a in F)+'<style>*{box-sizing:border-box}</style><body style="margin:0;display:flex;gap:16px;background:#e9e4d8">'+''.join(re.sub(r'@(\w+)@',lambda m:fic(m[1]),h) for _,h in E.values()))
if U:
    os.makedirs('v2/project',exist_ok=True);B={};O=[]
    for i,(k,(t,h)) in enumerate(E.items()):
        f='V2'+k+'.dc.html';B[f]={'x':i*470,'y':0,'w':390,'h':844,'title':t,'page':'nouveau'};O.append(f)
        open('v2/project/'+f,'w').write(f'<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>{t}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="{GF.replace("&","&amp;")}">\n<style>body{{margin:0}}button,div,span{{box-sizing:border-box}}a{{color:#10392a}}a:hover{{color:#000}}</style>\n</helmet>\n'+re.sub(r'@(\w+)@',lambda m:U[m[1]],h)+f'\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":390,"height":844}}}}\'>\nclass Component extends DCLogic {{\nrenderVals() {{ return {{}}; }}\n}}\n</script>\n</body>\n</html>\n')
    json.dump({'B':B,'O':O},open('v2/b.json','w'))
