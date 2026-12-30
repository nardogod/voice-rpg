import tempfile,subprocess,base64,json,io,sys,os
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
"""Photographs every skin of Jacinto and turns the photos into the sheets of public/skins. Run again after changing a costume:
python3 tools/bake-skins/bake.py [skin_abyss ...]   (needs playwright, pillow, numpy and Chrome)"""
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')); V=tempfile.mkdtemp(); O=R+'/public/skins'; os.makedirs(O,exist_ok=True)
subprocess.check_call(['npx','esbuild',R+'/tools/bake-skins/bake.ts','--bundle','--minify','--format=iife','--target=es2022','--outfile='+V+'/bake.js','--define:import.meta.env={"BASE_URL":"/"}','--alias:three='+R+'/node_modules/three','--log-level=error'],cwd=R)
glb={n:base64.b64encode(open(f'{R}/public/albion/{n}.glb','rb').read()).decode() for n in ['knight','rogue','mage','hooded','barbarian','props']}
open(V+'/bake.html','w').write('<!DOCTYPE html><title>x</title><body></body><script>window.GLB='+json.dumps(glb)+'</script><script src="bake.js"></script>')
p=sync_playwright().start()
b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
g=b.new_page();g.on("pageerror",lambda e:print("ERR",str(e)[:300]))
g.goto("file://"+V+"/bake.html");g.wait_for_function("document.title==='ready'",timeout=60000)
OV=3
def shot(i,girl,tone):
  for _ in range(20):
    u=g.evaluate("([i,g,t])=>window.bake(i,g,t)",[i,girl,tone])
    if u: return np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')).astype(np.float32)
    g.wait_for_timeout(200)
def small(a):
  h,w=a.shape[0]//OV,a.shape[1]//OV
  al=a[...,3:]/255; pre=np.concatenate([a[...,:3]*al,al],2).reshape(h,OV,w,OV,4).mean((1,3))
  rgb=pre[...,:3]/np.maximum(pre[...,3:],1e-4); return rgb,pre[...,3]
only=sys.argv[1:] 
for i in g.evaluate("window.ids"):
  if only and i not in only: continue
  for girl in (True,False):
    rgb,al=small(shot(i,girl,1)); rgb2,_=small(shot(i,girl,5))
    solid=al>.45
    skin=solid&(np.abs(rgb-rgb2).sum(2)>46)
    # a touch more contrast, as drawn things have
    m=rgb.mean(2,keepdims=True); rgb=np.clip(m+(rgb-m)*1.12,0,255); rgb=np.clip((rgb-128)*1.08+126,0,255)
    H,W=solid.shape
    im=Image.fromarray(rgb.astype(np.uint8)).quantize(56,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
    own=rgb.copy(); rgb=np.asarray(im).copy()
    # bare skin keeps shades of its own, or the clothes would lend it theirs
    if skin.any():
      t=np.clip(own[skin],0,255).astype(np.uint8)[None]
      rgb[skin]=np.asarray(Image.fromarray(t).quantize(10,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB'))[0]
    out=np.zeros((H,W,4),np.uint8); out[solid,:3]=rgb[solid]; out[solid,3]=255
    # outline: the darkened colour of whoever is beside it
    C=128
    for r in range(H//C):
      for c in range(W//C):
        y0,x0=r*C,c*C; s=solid[y0:y0+C,x0:x0+C]; o=out[y0:y0+C,x0:x0+C]
        near=np.zeros_like(s); col=np.zeros((C,C,3),np.float32); n=np.zeros((C,C),np.float32)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
          t=np.zeros_like(s); q=np.zeros((C,C,3),np.float32)
          ys=slice(max(0,dy),C+min(0,dy)); xs=slice(max(0,dx),C+min(0,dx)); yt=slice(max(0,-dy),C+min(0,-dy)); xt=slice(max(0,-dx),C+min(0,-dx))
          t[ys,xs]=s[yt,xt]; q[ys,xs]=o[yt,xt,:3]*s[yt,xt,None]; near|=t; col+=q; n+=t
        edge=near&~s; o[edge,:3]=(col[edge]/n[edge][:,None]*.28+np.array([10,6,16])).astype(np.uint8); o[edge,3]=255
    n=f"{O}/{i[5:]}_{'f' if girl else 'm'}"
    f=Image.fromarray(out)
    pal=f.convert('RGB').quantize(200,dither=Image.Dither.NONE); idx=np.asarray(pal).copy(); idx[out[...,3]==0]=255
    q=Image.fromarray(idx,'P'); pp=pal.getpalette()[:600]; q.putpalette((pp+[0]*768)[:768]); q.save(n+'.png',transparency=255,optimize=True)
    Image.fromarray((skin*255).astype(np.uint8)).convert('1').save(n+'_skin.png',optimize=True)
    print(n[-12:],os.path.getsize(n+'.png')//1024,'KB',int(skin.sum()))
