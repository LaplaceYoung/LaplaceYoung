import os, glob, sys
from playwright.sync_api import sync_playwright
BIN=sorted(glob.glob('/opt/.devin/chrome/chrome/linux-*/chrome-linux64/chrome'))[-1]
d=os.path.dirname(os.path.abspath(__file__)); url="file://"+d+"/index.html?shot"
pages=sys.argv[1].split(',') if len(sys.argv)>1 else ['d','posts','post','ideas','idea','guestbook','about','nf','zzz']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=BIN,args=["--no-sandbox"])
    for name,vp,scale in [("desk",{"width":1440,"height":900},1),("mob",{"width":390,"height":844},2)]:
        pg=b.new_page(viewport=vp,device_scale_factor=scale)
        pg.on("pageerror", lambda e: print("ERR:",e)); pg.on("console", lambda m: print("console:",m.text) if m.type=='error' else None)
        pg.goto(url+"#d"); pg.wait_for_timeout(800)
        for id in pages:
            pg.evaluate(f"location.hash='{id}'"); pg.wait_for_timeout(900)
            pg.evaluate("document.querySelectorAll('.io').forEach(e=>e.classList.add('in'))"); pg.wait_for_timeout(400)
            ov=pg.evaluate("document.documentElement.scrollWidth-innerWidth"); on=pg.evaluate("document.querySelector('.concept.on').id")
            print(name,id,'->',on,'overflow',ov)
            pg.screenshot(path=f"{d}/shots/{name}-{id}.png",full_page=True)
        pg.close()
    b.close()
print("ok")
