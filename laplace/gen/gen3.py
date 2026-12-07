import sys,os,json,glob
sys.argv=['x']; D=os.path.dirname(os.path.abspath(__file__))+'/'
src=open(D+'gen2.py').read(); head=src[:src.index('# sprite frames')]
exec(head)
for n in ['about','lost','wall','write']:
    im=Image.open(D+n+'.png').convert('RGB'); trace(im,n); sil(im.convert('L').point(lambda v:0 if v<150 else 255),n+'-sil')
A={}
for f in sorted(glob.glob(D+'svg/*.json')):
    k=os.path.basename(f)[:-5]
    if k!='room-boxes': A[k]=json.load(open(f))
A['_room']=json.load(open(D+'svg/room-boxes.json'))
open(D+'assets.js','w').write('window.ART='+json.dumps(A,separators=(',',':'))+';')
print(os.path.getsize(D+'assets.js'))
