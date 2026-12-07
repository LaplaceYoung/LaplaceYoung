import json,re,subprocess,glob,os
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
D=os.path.dirname(os.path.abspath(__file__))+'/'
def trace(im, name, thr=150):
    g=im.convert('L').point(lambda v:0 if v<thr else 255).convert('1'); g.save(D+'tmp.pbm')
    subprocess.run(['potrace','-b','svg','-t','6','-a','1.1','-O','0.6','--flat','-o',D+'tmp.svg',D+'tmp.pbm'],check=True)
    s=open(D+'tmp.svg').read(); tr=re.search(r'<g transform="([^"]+)"',s).group(1)
    ds=re.findall(r' d="([^"]+)"',s); w,h=im.size
    json.dump({'w':w,'h':h,'t':tr,'d':' '.join(x.replace('\n',' ') for x in ds)},open(D+'svg/'+name+'.json','w'))
def sil(bimg,name):
    W,H=bimg.size; b=bimg.copy()
    for c in [(0,0),(W-1,0),(0,H-1),(W-1,H-1)]: ImageDraw.floodfill(b,c,128)
    trace(b.point(lambda v:255 if v==128 else 0).convert('RGB'),name)
# sprite frames
im=np.array(Image.open(D+'sprite.png').convert('L'))<140
lab,n=ndimage.label(ndimage.binary_dilation(im,iterations=3))
centers=[150,385,615,850,1100,1390]
frames=[np.zeros_like(im) for _ in centers]
for i,sl in enumerate(ndimage.find_objects(lab),1):
    m=(lab==i)
    ys,xs=np.nonzero(m); 
    if len(xs)<30 or xs.min()<=2 or xs.max()>=im.shape[1]-3 or ys.min()<=2 or ys.max()>=im.shape[0]-3: continue
    k=int(np.argmin([abs(xs.mean()-c) for c in centers])); frames[k]|=(m&im)
boxes=[]
for f in frames:
    ys,xs=np.nonzero(f); top=ys.min(); hx=xs[ys<top+120].mean()
    boxes.append((xs.min(),ys.min(),xs.max(),ys.max(),hx))
L=int(max(b[4]-b[0] for b in boxes))+20; R=int(max(b[2]-b[4] for b in boxes))+20; Hh=int(max(b[3]-b[1] for b in boxes))+20
for k,(f,b) in enumerate(zip(frames,boxes)):
    c=Image.new('L',(L+R,Hh),255); P=600; src=Image.fromarray(np.pad(np.where(f,0,255).astype('uint8'),P,constant_values=255))
    crop=src.crop((int(b[4]-L)+P,b[3]-Hh+10+P,int(b[4]+R)+P,b[3]+10+P)); c.paste(crop,(0,0))
    trace(c.convert('RGB'),f'sp{k}'); sil(c.point(lambda v:0 if v<140 else 255),f'sp{k}-sil')
print('sprite',L+R,Hh)
for n in ['whu','ovc','chj']:
    trace(Image.open(D+n+'.png').convert('RGB'),'lm-'+n)
A={}
for f in sorted(glob.glob(D+'svg/*.json')):
    k=os.path.basename(f)[:-5]
    if k!='room-boxes': A[k]=json.load(open(f))
A['_room']=json.load(open(D+'svg/room-boxes.json'))
open(D+'assets.js','w').write('window.ART='+json.dumps(A,separators=(',',':'))+';')
print(os.path.getsize(D+'assets.js'))
