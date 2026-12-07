import subprocess, re, json, sys
from PIL import Image, ImageDraw
D='/home/ubuntu/repos/personal-site-design/gen/'
def trace(im, name, thr=150):
    g=im.convert('L').point(lambda v:0 if v<thr else 255).convert('1')
    g.save(D+'tmp.pbm')
    subprocess.run(['potrace','-b','svg','-t','6','-a','1.1','-O','0.6','--flat','-o',D+'tmp.svg',D+'tmp.pbm'],check=True)
    s=open(D+'tmp.svg').read()
    tr=re.search(r'<g transform="([^"]+)"',s).group(1)
    ds=re.findall(r' d="([^"]+)"',s)
    w,h=im.size
    out={'w':w,'h':h,'t':tr,'d':' '.join(x.replace('\n',' ') for x in ds)}
    json.dump(out,open(D+'svg/'+name+'.json','w'))
    open(D+'svg/'+name+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><g transform="{tr}"><path d="{out["d"]}"/></g></svg>')
    return out
def white(im, boxes):
    im=im.copy(); dr=ImageDraw.Draw(im)
    for b in boxes: dr.rectangle(b,fill='white')
    return im

# ROOM
room=Image.open(D+'room.png').convert('RGB')
R={'window':(35,118,518,582),'lamp':(655,8,875,282),'frame':(1025,192,1205,404),
   'kid':(596,318,892,646),'books':(928,555,1082,646),'plant':(1150,648,1322,892),'mail':(1258,388,1508,868)}
for k,b in R.items(): trace(room.crop(b),'room-'+k)
trace(white(room,list(R.values())),'room-base')
json.dump(R,open(D+'svg/room-boxes.json','w'))

# STREET
st=Image.open(D+'street.png').convert('RGB').crop((0,200,1536,700))
trace(st,'street')

# KID: erase eyes + pearls, redraw in code
kid=Image.open(D+'kid.png').convert('RGB')
trace(kid,'kid-full')
k2=white(kid,[(392,366,425,400),(527,401,560,436),(325,718,430,785)])
trace(k2,'kid-body')

# ICONS: 4x3 grid
ic=Image.open(D+'icons.png').convert('RGB'); W,H=ic.size
names=['tea','pencil','plane','bulb','book','mail','eye','hand','note','spiral','cloud','star']
for i,n in enumerate(names):
    c,r=i%4,i//4
    trace(ic.crop((c*W//4,r*H//3,(c+1)*W//4,(r+1)*H//3)),'ic-'+n)
print('ok')
# STILL: erase pearls + steam, redraw in code
still=Image.open(D+'still.png').convert('RGB')
trace(white(still,[(330,510,505,632),(1085,210,1235,365)]),'still-body')
# KID silhouette (white backing so it occludes what's behind)
b=kid.convert('L').point(lambda v:0 if v<150 else 255)
dr=ImageDraw.Draw(b); dr.line((270,905,760,905),fill=0,width=8)
for c in [(0,0),(1023,0),(0,1023),(1023,1023)]: ImageDraw.floodfill(b,c,128)
sil=b.point(lambda v:255 if v==128 else 0).convert('RGB')
sil.save(D+'kid-sil.png'); trace(sil,'kid-sil')

def sil_of(im,name,close=None):
    b=im.convert('L').point(lambda v:0 if v<150 else 255)
    if close: ImageDraw.Draw(b).line(close,fill=0,width=8)
    W,H=b.size
    for c in [(0,0),(W-1,0),(0,H-1),(W-1,H-1)]: ImageDraw.floodfill(b,c,128)
    trace(b.point(lambda v:255 if v==128 else 0).convert('RGB'),name)
walk=Image.open(D+'walk.png').convert('RGB'); trace(walk,'walk'); sil_of(walk,'walk-sil')
think=Image.open(D+'think.png').convert('RGB'); trace(think,'think')
tb=think.copy(); ImageDraw.Draw(tb).rectangle((0,0,1535,320),fill='white'); ImageDraw.Draw(tb).rectangle((0,0,480,1023),fill='white')
sil_of(tb,'think-sil',(150,915,1320,880))
mk=Image.open(D+'marks.png').convert('RGB'); W,H=mk.size
for i,n in enumerate(['loop','curl','wave','burst','aster','stamp','tape','darrow','bracket','dash','check','sun']):
    c,r=i%4,i//4; trace(mk.crop((c*W//4,r*H//3,(c+1)*W//4,(r+1)*H//3)),'mk-'+n)
