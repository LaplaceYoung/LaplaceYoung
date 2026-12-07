import re
s = open('layouts.html').read()
css = open('build/pages.css').read()
html = open('build/pages.html').read()
js = open('build/pages.js').read()
st, en = s.index('<style>'), s.index('</style>')
style = s[st:en]
style = re.sub(r'#d(?=[ {.:,\[])', ':is(#d,.pg)', style)
style += '\n.dev{flex-wrap:wrap;max-width:calc(100vw - 32px)}\nbody.shot .dev{display:none}\n'
s = s[:st] + style + css + s[en:]
# home corner -> shared head
i = s.index('<section class="concept" id="d">')
a = s.index('<div class="corner mono">', i); b = s.index('</div>', s.index('</nav>', a)) + 6
s = s[:a] + '<div data-head="home"></div>' + s[b:]
s = s.replace('<h1 class="big boil" id="mastd"><span class="slot" data-id="T01">站点名占位</span></h1>', '<h1 class="big boil" id="mastd"><span class="nm">laplace</span></h1>')
# home links
d0 = s.index('id="d"'); d1 = s.index('</section>', s.index('class="mailband"', d0))
sec = s[d0:d1]
sec = sec.replace('data-k="posts" style', 'data-k="posts" data-h style').replace('href="#d" data-k="posts"', 'href="#posts" data-k="posts"') \
         .replace('href="#d" data-k="ideas"', 'href="#ideas" data-k="ideas"').replace('href="#d" data-k="mail"', 'href="#guestbook" data-k="mail"') \
         .replace('<a class="cta" href="#d"', '<a class="cta" href="#guestbook"').replace('href="#d"', 'href="#posts"')
s = s[:d0] + sec + s[d1:]
fa = s.index('<footer class="foot mono">', d0); fb = s.index('</footer>', fa) + 9
s = s[:fa] + '<div data-foot></div>' + s[fb:]
s = s.replace("`<a class=\"prow\" href=\"#d\"", "`<a class=\"prow\" href=\"#post\"")
s = s.replace("`<div class=\"note rough\">${mk('tape', 'tp')}${icon(n)}<span class=\"slot data\" data-id=\"MD\">一条奇思</span></div>`",
              "`<a class=\"note rough\" href=\"#idea\">${mk('tape', 'tp')}${icon(n)}<span class=\"slot data\" data-id=\"MD\">一条奇思</span></a>`")
# pages markup before script
s = s.replace('<script src="gen/assets.js"></script>', html + '\n<script src="gen/assets.js"></script>', 1)
k = s.index("  document.querySelectorAll('[data-mk]')")
s = s[:k] + js + s[k:]
s = s.replace('<nav class="dev" aria-label="构图切换"><a href="#d">D 综合长页</a>',
  '<nav class="dev" aria-label="页面切换"><a href="#d">首页</a><a href="#posts">文章</a><a href="#post">文章详情</a><a href="#ideas">奇思</a><a href="#idea">奇思详情</a><a href="#guestbook">留言</a><a href="#about">关于</a><a href="#nf">404</a>')
s = s.replace("const id = ['a', 'b', 'c', 'd'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'd';",
  "const PAGES = ['a', 'b', 'c', 'd', 'posts', 'post', 'ideas', 'idea', 'guestbook', 'about', 'nf'], h = location.hash.slice(1).split('?')[0] || 'd';\n    const id = h === 'home' ? 'd' : PAGES.includes(h) ? h : 'nf'; document.querySelector('.prog').classList.toggle('on', id === 'post' || id === 'idea');")
s = s.replace("document.fonts.ready.then(show); show();", "if (/shot/.test(location.search)) document.body.classList.add('shot'); document.fonts.ready.then(show); show();")
open('index.html', 'w').write(s)
print(len(s))
