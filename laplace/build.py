#!/usr/bin/env python3
"""laplace static site generator.

content/posts/*.md + content/ideas/*.md + GitHub Issues (guestbook / comment) -> _site/
Env: SITE_BASE (default /LaplaceYoung/), GITHUB_TOKEN (optional, raises API rate limit), OFFLINE=1 (skip API).
"""
import datetime as dt
import hashlib
import html
import json
import os
import pathlib
import re
import shutil
import urllib.parse
import urllib.request

import markdown
import yaml

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / '_site'
BASE = os.environ.get('SITE_BASE', '/LaplaceYoung/')
SITE_URL = 'https://laplaceyoung.github.io'
REPO = 'LaplaceYoung/LaplaceYoung'
OWNER = 'laplaceyoung'
GH = 'https://github.com/' + OWNER
FONT_SRC = ROOT / '.cache/fonts/NotoSerifSC-Black.otf'
FONT_URL = 'https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/SubsetOTF/SC/NotoSerifSC-Black.otf'

C = {  # site copy
    'title': 'laplace',
    'desc': 'laplace 的草稿本：一个 AI 产品经理写下的文章、奇思和留言。相信 AGI 应该带来平权、自由，和正常的生产力解放。',
    'nav': [('posts', '文章'), ('ideas', '奇思'), ('design', '设计'), ('guestbook', '留言'), ('about', '关于')],
    'hero_h': '在做 AI 产品，<br>也在想 AI 之后的世界',
    'hero_p': '我是 laplace，一名 AI 产品经理。相信 AGI 应该带来平权、自由，和正常的生产力解放。',
    'hero_btn': '读最新一篇',
    'tag_posts': '翻翻文章', 'tag_ideas': '亮着的念头', 'tag_mail': '投一封信',
    'run_label': '跑酷小游戏：点击或按空格开始，再按跳跃，躲开牌坊、坑、光谷和漕河泾。',
    'posts_h': '最近写的', 'all': '全部文章',
    'ideas_h': '随手记下的念头', 'ideas_all': '全部奇思',
    'mail_h': '来信',
    'mail_p': '想说什么都可以：问题、反驳、一个你最近在想的点子。',
    'mail_btn': '写留言',
    'foot': '© {y} laplace · 用手和 AI 一起画的',
    'posts_page': '文章', 'posts_sub': '关于模型、产品，以及 AGI 之后普通人的生活。目前 {n} 篇，写得慢，但都认真。', 'all_tags': '全部',
    'back': '返回文章', 'prev': '上一篇', 'next': '下一篇',
    'cmt_h': '评论', 'cmt_btn': '去 GitHub 评论', 'cmt_empty': '还没有评论，来留下第一句。',
    'ideas_page': '奇思', 'prev_idea': '上一条', 'next_idea': '下一条',
    'gb_h': '留言墙',
    'gb_p': '用 GitHub Issue 留言。提交后大约两分钟，会作为一张便签出现在这面墙上。',
    'gb_btn': '写一张便签', 'gb_empty': '墙上还空着，来贴第一张便签吧。',
    'about_h': '让 AGI 成为每个人的杠杆',
    'about_t': '你好，我是 laplace',
    'about_p': [
        '我是一名 <b>AI 产品经理</b>，每天在模型能力和真实需求之间来回翻译：哪些事模型已经能做好，哪些事人还离不开，哪些事值得被重新设计。',
        '我希望 AGI 不只服务少数人，而是让老人、孩子、农人、行动不便的人都能用上它，把人从重复劳动里解放出来，去做真正想做的事。',
        '这个网站是我的草稿本。文章写得慢一点，奇思记得快一点，留言墙随时欢迎你。',
    ],
    'believe': [
        ('eye', '平权', '好工具不该只属于会写提示词的人。能力越强，门槛越该低。'),
        ('plane', '自由', '省下来的时间，应该还给人自己，而不是换成更多的工作。'),
        ('bulb', '正常的生产力解放', '不神话，不恐慌。像电和水一样，安静地让每个人多一点余裕。'),
    ],
    'path_h': '一路走来',
    'path': [
        ('whu', '武汉', '武汉大学', '在珞珈山下读书，第一次认真想：技术到底为谁服务。'),
        ('ovc', '光谷', '模态跃迁', '在光谷做 AI 产品，把多模态模型变成人能用上的东西。'),
        ('chj', '漕河泾', '模思智能', '来到上海漕河泾，继续做 AI PM，离 AGI 更近一点。'),
    ],
    'nf': '这里什么都没有，只有一个洞。', 'nf_btn': '回首页',
}
ICONS = ['tea', 'pencil', 'eye', 'plane', 'bulb', 'note', 'spiral', 'cloud', 'star']
PEEK = ['d-cup', 'd-pencil', 'd-eye', 'd-plane', 'd-bulb', 'd-note']
esc = html.escape


def u(path=''):
    return BASE + path


# ---------- content ----------
def read_md(p):
    raw = p.read_text('utf-8')
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', raw, re.S)
    meta, body = (yaml.safe_load(m.group(1)) or {}, m.group(2)) if m else ({}, raw)
    return meta, body


def md_html(src):
    h = markdown.markdown(src, extensions=['fenced_code', 'tables', 'sane_lists'], output_format='html')
    toc, n = [], [0]

    def h2(m):
        n[0] += 1
        toc.append(re.sub('<[^>]+>', '', m.group(1)))
        return f'<h2 id="s{n[0]}"><i>{n[0]:02d}</i>{m.group(1)}</h2>'
    h = re.sub(r'<h2>(.*?)</h2>', h2, h)
    h = h.replace('<blockquote>', '<blockquote class="rough"><svg class="ink q"><use href="#d-quote"/></svg>')
    h = h.replace('<pre>', '<pre class="rough"><div class="dots"><b></b><b></b><b></b></div>')
    h = re.sub(r'<ul>(.*?)</ul>', lambda m: '<ul>' + m.group(1).replace('<li>', '<li><svg class="art i" data-ic="star"></svg><div>').replace('</li>', '</div></li>') + '</ul>', h, flags=re.S)
    h = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', h)
    return h, toc


def plain(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', h))).strip()


def as_date(v):
    return v if isinstance(v, dt.date) else dt.date.fromisoformat(str(v))


def load(kind):
    items = []
    for p in sorted((ROOT / 'content' / kind).glob('*.md')):
        meta, body = read_md(p)
        if meta.get('draft'):
            continue
        h, toc = md_html(body)
        slug = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', p.stem)
        txt = plain(h)
        items.append(dict(meta, slug=slug, date=as_date(meta['date']), html=h, toc=toc, text=txt,
                          tags=meta.get('tags') or [], mins=max(1, round(len(txt) / 400))))
    return sorted(items, key=lambda x: (x['date'], x['slug']), reverse=True)


# ---------- GitHub issues ----------
def gh_get(path):
    hd = {'Accept': 'application/vnd.github+json', 'User-Agent': 'laplace-build'}
    if os.environ.get('GITHUB_TOKEN'):
        hd['Authorization'] = 'Bearer ' + os.environ['GITHUB_TOKEN']
    with urllib.request.urlopen(urllib.request.Request('https://api.github.com/' + path, headers=hd), timeout=20) as r:
        return json.load(r)


def clean_body(s):
    s = re.sub(r'<!--.*?-->', '', s or '', flags=re.S)
    s = re.sub(r'^###\s.*$', '', s, flags=re.M).replace('_No response_', '')
    return s.strip()


def person(x):
    login = x['user']['login']
    return dict(user=login, me=login.lower() == OWNER, date=x['created_at'][:10], body=clean_body(x.get('body')))


def issues(label):
    if os.environ.get('OFFLINE'):
        return []
    try:
        out = []
        for it in gh_get(f'repos/{REPO}/issues?labels={label}&state=open&per_page=100&sort=created&direction=desc'):
            if 'pull_request' in it or any(l['name'] == 'hidden' for l in it['labels']):
                continue
            cs = gh_get(f'repos/{REPO}/issues/{it["number"]}/comments?per_page=100') if it['comments'] else []
            out.append(dict(person(it), title=it['title'], url=it['html_url'], replies=[person(c) for c in cs]))
        return out
    except Exception as e:  # build must not fail because the API is down / rate-limited
        print(f'warn: issues({label}) skipped: {e}')
        return []


def text(s):
    return f'<p>{esc(s)}</p>'


ANON = '<svg class="ink" viewBox="0 0 64 64"><circle cx="32" cy="26" r="11"/><path d="M12 60 C14 44 50 44 52 60"/></svg>'


def ava(p):
    return '<svg class="art" data-ava></svg>' if p['me'] else ANON


def who(p):
    return f'<div class="who2 mono"><b>@{esc(p["user"])}</b><span>{p["date"]}</span></div>'


# ---------- layout ----------
def mk(n, cls=''):
    return f'<svg class="art {cls}" data-mk="{n}" aria-hidden="true"></svg>'


def ic(n, cls='i'):
    return f'<svg class="art {cls}" data-ic="{n}" aria-hidden="true"></svg>'


def head(cur):
    nav = ''.join(f'<a href="{u(k + "/")}" class="{"cur" if k == cur else ""}"><i>0{i + 1}</i><span>{t}</span></a>' for i, (k, t) in enumerate(C['nav']))
    return f'<header class="corner mono"><a class="logo" href="{u()}" aria-label="laplace">{LOGO}</a><nav>{nav}</nav></header>'


def foot():
    return f'''<footer class="foot mono"><span class="lft"><span>{C['foot'].format(y=dt.date.today().year)}</span>
<span class="soc"><a href="{GH}" aria-label="GitHub" target="_blank" rel="noopener"><svg class="ink"><use href="#d-gh"/></svg></a><a href="{u('rss.xml')}" aria-label="RSS"><svg class="ink"><use href="#d-rss"/></svg></a></span></span>
{mk('sun', 'sun')}<button class="up" data-top aria-label="回到顶部">{mk('curl')}</button></footer>'''


DEFS = (ROOT / 'src/defs.svg').read_text('utf-8')
_w = (ROOT / 'src/laplace.svg').read_text('utf-8')
WORD_W, WORD_H = (int(round(float(x) / 19)) for x in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', _w).groups())
WORD = _w.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg class="word" aria-hidden="true"').strip()
FAV = "data:image/svg+xml," + urllib.parse.quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#111"/><path d="M32 8 C34 26 38 30 56 32 C38 34 34 38 32 56 C30 38 26 34 8 32 C26 30 30 26 32 8 Z" fill="#fff"/></svg>')
VER = {}


def page(path, title, body, cur='', desc=None, home=False):
    desc = desc or C['desc']
    full = 'laplace' if home else f'{title} · laplace'
    canon = SITE_URL + u(path)
    doc = f'''<!doctype html>
<html lang="zh-CN" data-base="{BASE}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(full)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="{'website' if home else 'article'}"><meta property="og:site_name" content="laplace">
<meta property="og:title" content="{esc(full)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE_URL + u('og.png')}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="{FAV}">
<link rel="alternate" type="application/rss+xml" title="laplace" href="{u('rss.xml')}">
<link rel="preload" href="{u('assets/fonts/serif-black.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{u('assets/site.css')}?v={VER['css']}">
</head>
<body>
{DEFS}
<div class="peek rough" id="peek" aria-hidden="true"><svg class="ink d"><use href="#d-bulb"/></svg></div>
<main class="pg">
{head(cur)}
{body}
</main>
<script src="{u('assets/art.js')}?v={VER['art']}"></script>
<script src="{u('assets/site.js')}?v={VER['js']}"></script>
</body>
</html>
'''
    dst = OUT / path / 'index.html' if not path.endswith('.html') else OUT / path
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(doc, 'utf-8')
    return doc


def prow(i, p, tags=False):
    t = f' data-tags="{esc(",".join(p["tags"]))}"' if tags else ''
    ex = ''
    if tags:
        ex = (f'<span class="ex">{esc(p.get("summary") or p["text"][:60])}</span>'
              f'<span class="tg mono">{"".join(f"<i>#{esc(x)}</i>" for x in p["tags"])}<i>约 {p["mins"]} 分钟</i></span>')
    return (f'<a class="prow{" full" if tags else ""}" href="{u("posts/" + p["slug"] + "/")}" data-peek="{PEEK[i % 6]}"{t}><span class="n">{i + 1:02d}</span>'
            f'<span class="tx"><span class="t big">{esc(p["title"])}</span>{ex}</span><span class="m mono">{p["date"]:%Y.%m.%d}</span>{mk("check", "chk")}</a>')


def note(i, x, cls='', ex=0):
    icn = x.get('icon') or ICONS[i % len(ICONS)]
    e = x['text'][:ex] + ('…' if len(x['text']) > ex else '') if ex else ''
    return (f'<a class="note rough {cls}" href="{u("ideas/" + x["slug"] + "/")}">{mk("tape", "tp")}{ic(icn)}<h3>{esc(x["title"])}</h3>'
            + (f'<p class="ex">{esc(e)}</p>' if e else '') + '</a>')


def tagline(s):
    return f'<svg class="ink u" viewBox="0 0 100 10" preserveAspectRatio="none"><path pathLength="1" d="M2 6 C30 2 60 9 98 4"/></svg>'


# ---------- pages ----------
def build_home(posts, ideas):
    rows = ''.join(prow(i, p) for i, p in enumerate(posts[:5]))
    notes = ''.join(note(i, x) for i, x in enumerate(ideas[:4]))
    first = u('posts/' + posts[0]['slug'] + '/') if posts else u('posts/')
    tag = lambda k, l, s: f'<a class="tag" href="{u(l)}" data-k="{k}" style="{s}">{C["tag_" + k]}{tagline("")}</a>'
    body = f'''<div class="mastd">
<h1 class="big boil" id="mastd" aria-label="laplace">{WORD}</h1>
<div class="who"><svg class="art" viewBox="200 60 680 880" data-kidart aria-hidden="true"></svg></div>
</div>
<div class="wrap">
<div class="hero">
<div class="room"><div class="scene-in"><svg class="art" viewBox="0 0 1536 900" data-room aria-hidden="true"></svg>
{tag('posts', 'posts/', 'left:60%;top:54%')}{tag('ideas', 'ideas/', 'left:58%;top:15%')}{tag('mail', 'guestbook/', 'left:82%;top:34%')}
</div></div>
<div class="pitch">
<h2 class="big">{C['hero_h']}</h2>
<p>{C['hero_p']}</p>
{mk('curl', 'mk-curl')}
<div class="btnwrap">{mk('loop', 'loop')}<a class="btn rough wiggle" href="{first}"><svg class="ink"><use href="#d-pencil"/></svg><span>{C['hero_btn']}</span></a></div>
</div>
</div>
</div>
<div class="run boil" data-run tabindex="0" role="application" aria-label="{C['run_label']}"><svg></svg></div>
<div class="wrap">
<section class="posts">
<aside>
<div class="big0">01</div>
<h2>{C['posts_h']}</h2>
<div class="pic rough">{mk('tape', 'tape')}<svg class="art" viewBox="60 60 1420 920" data-still aria-hidden="true"></svg></div>
<a class="all mono" href="{u('posts/')}">{C['all']}{mk('curl')}</a>
</aside>
<div style="border-top:var(--rule)">{rows}</div>
</section>
<section class="ideasd">
<div class="hd"><h2>{C['ideas_h']}</h2>{mk('wave', 'wave')}</div>
<div class="wall">
<div class="think"><svg class="art" viewBox="120 0 1400 1000" data-art="think" data-vb="120 0 1400 1000" aria-hidden="true"></svg></div>
<div class="notes">{notes}</div>
</div>
</section>
<section class="mailband">
<div><h2>{C['mail_h']}</h2><p>{C['mail_p']}</p></div>
<a class="cta" href="{u('guestbook/')}">{mk('burst')}<b>{C['mail_btn']}</b></a>
<div class="mbx"><svg class="art" data-room-mail aria-hidden="true"></svg></div>
</section>
{foot()}
</div>'''
    page('', 'laplace', body, home=True)


def phead(no, h, artn, vb, sub=''):
    sub = f'<p class="sub">{sub}</p>' if sub else ''
    return f'''<div class="phead"><div><div class="no">{no}</div><h1 class="big">{h}</h1>{sub}</div>
<div class="pic"><svg class="art" data-art="{artn}" data-vb="{vb}" aria-hidden="true"></svg></div></div>'''


def build_posts(posts):
    tags = []
    for p in posts:
        tags += [t for t in p['tags'] if t not in tags]
    chips = f'<button class="chip on" data-tag="">{C["all_tags"]}</button>' + ''.join(f'<button class="chip" data-tag="{esc(t)}">{esc(t)}</button>' for t in tags)
    years, i = '', 0
    for y in sorted({p['date'].year for p in posts}, reverse=True):
        rows = ''
        for p in [p for p in posts if p['date'].year == y]:
            rows += prow(i, p, tags=True)
            i += 1
        years += f'<div class="yr"><div class="y">{y}</div><div>{rows}</div></div>'
    body = f'''<div class="wrap">
{phead('01', C['posts_page'], 'write', '230 100 720 840', C['posts_sub'].format(n=len(posts)))}
<div class="chips mono" data-chips>{chips}</div>
{years}
<div class="endmk">{mk('aster')}</div>
{foot()}
</div>'''
    page('posts/', C['posts_page'], body, 'posts')


def comments_for(p, cmts):
    key = f'[{p["slug"]}]'
    mine = [c for c in cmts if c['title'].strip().startswith(key)]
    out = ''
    for c in mine:
        for k, x in enumerate([c] + c['replies']):
            if not x['body']:
                continue
            out += f'<div class="bub {"re" if k else ""}"><div class="ava">{ava(x)}</div><div class="bx rough">{who(x)}{text(x["body"])}</div></div>'
    return out or f'<p class="empty">{C["cmt_empty"]}</p>'


def build_post(i, p, posts, cmts):
    newer = posts[i - 1] if i > 0 else None
    older = posts[i + 1] if i + 1 < len(posts) else None
    nav = lambda q, lab: (f'<a class="rough wiggle" href="{u("posts/" + q["slug"] + "/")}">{mk("curl", "ar")}<span class="mono">{lab}</span><span class="t">{esc(q["title"])}</span></a>'
                          if q else '<span class="none"></span>')
    toc = ''.join(f'<a href="#s{k + 1}" class="{"" if k else "on"}"><i>{k + 1}</i>{esc(t)}</a>' for k, t in enumerate(p['toc']))
    tags = ''.join(f'<a href="{u("posts/")}">#{esc(t)}</a>' for t in p['tags'])
    issue = f'https://github.com/{REPO}/issues/new?' + urllib.parse.urlencode({'template': 'comment.yml', 'title': f'[{p["slug"]}] {p["title"]}', 'labels': 'comment'})
    lede = f'<p class="lede">{esc(p["summary"])}</p>' if p.get('summary') else ''
    meta = f'<span>{p["date"]:%Y.%m.%d}</span>{tags}<span>约 {p["mins"]} 分钟</span>'
    ncm = comments_for(p, cmts)
    body = f'''<div class="wrap">
<div class="post">
<header class="art-h"><a class="back mono" href="{u('posts/')}">{mk('curl')}<span>{C['back']}</span></a>
<h1 class="big">{esc(p['title'])}</h1>{lede}
<div class="meta mono">{meta}</div></header>
<nav class="toc mono" data-toc aria-label="目录"><b>目录</b>{toc}</nav>
<article>
<div class="body">{p['html']}</div>
<div class="pnav">{nav(older, C['prev'])}{nav(newer, C['next'])}</div>
<section class="cmts" id="comments">
<div class="hd"><h2>{C['cmt_h']}</h2><a class="btn rough wiggle" href="{esc(issue)}" target="_blank" rel="noopener"><svg class="ink"><use href="#d-gh"/></svg><span>{C['cmt_btn']}</span></a></div>
{ncm}
</section>
</article>
<aside class="side mono"><div class="card rough"><dl><dt>日期</dt><dd>{p['date']:%Y.%m.%d}</dd><dt>阅读</dt><dd>约 {p['mins']} 分钟</dd><dt>标签</dt><dd>{tags}</dd></dl>
<a class="go" href="#comments">{mk('curl')}<span>{C['cmt_h']}</span></a></div></aside>
</div>
{foot()}
</div>'''
    page(f'posts/{p["slug"]}/', p['title'], body, 'posts', desc=p.get('summary') or p['text'][:110])


SIZES = ['lg', '', '', 'wd', '', '', 'lg', '', '']


def build_ideas(ideas):
    grid = ''.join(note(i, x, x.get('size') or SIZES[i % len(SIZES)], ex=90 if (x.get('size') or SIZES[i % len(SIZES)]) else 46) for i, x in enumerate(ideas))
    body = f'''<div class="wrap">
{phead('02', C['ideas_page'], 'think', '120 0 1400 1000')}
<div class="ideagrid">{grid}</div>
{foot()}
</div>'''
    page('ideas/', C['ideas_page'], body, 'ideas')


def design_card(i, x):
    cat = x.get('category') or '未分类'
    tags = ''.join(f'<i>#{esc(t)}</i>' for t in x['tags'])
    summary = esc(x.get('summary') or x['text'][:72])
    demo = x.get('demo')
    live = demo in {'luma-veil', 'upload-card'}
    if demo == 'luma-veil':
        thumb = '<luma-veil-loader class="thumb-loader" data-phase="loading" aria-hidden="true"></luma-veil-loader>'
    elif demo == 'upload-card':
        thumb = '<span class="upload-thumb-card" aria-hidden="true"><i></i><b></b></span>'
    else:
        thumb = ''
    return f'''<a class="design-card rough" href="{u('design/' + x['slug'] + '/')}" data-cat="{esc(cat)}">
<div class="dthumb{" live" if live else ""}">{thumb}<span class="dno">{(x.get('number') or i + 1):03d}</span><span class="dstatus mono">{esc(x.get('status') or '实验')}</span></div>
<div class="dmeta mono"><span>{esc(cat)}</span><span>{x['date']:%Y.%m.%d}</span></div>
<h2>{esc(x['title'])}</h2><p>{summary}</p><div class="tg mono">{tags}</div>
</a>'''


def build_design(items):
    cats = []
    for x in items:
        cat = x.get('category') or '未分类'
        if cat not in cats:
            cats.append(cat)
    chips = f'<button class="chip on" data-tag="">{C["all_tags"]}</button>' + ''.join(f'<button class="chip" data-tag="{esc(cat)}">{esc(cat)}</button>' for cat in cats)
    cards = ''.join(design_card(i, x) for i, x in enumerate(items))
    scripts = ''.join(
        f'<script src="{u("assets/design/" + demo + "/" + demo + ".js")}"></script>'
        for demo in ['luma-veil', 'upload-card']
        if any(x.get('demo') == demo for x in items)
    )
    body = f'''<div class="wrap designindex">
<aside class="designrail" aria-hidden="true"><div class="railno mono">No. {len(items):03d} / EXP</div><div class="railword">DESIGN</div><div class="railfoot mono">设计实验<br>Since 2026</div></aside>
<div class="designcontent">
<header class="designindexhead"><div><h1>设计</h1><p>收集值得拆解和复刻的界面动效、交互细节与视觉实验。先看效果，再看它是怎么被做出来的。</p></div><div class="designcount">{len(items):03d}</div></header>
<div class="chips mono" data-chips>{chips}</div>
<div class="designgrid">{cards}</div>
<div class="endmk">{mk('aster')}</div>
</div>
{scripts}
{foot()}
</div>'''
    page('design/', '设计', body, 'design', desc='laplace 的设计实验：复刻和拆解优秀的界面动效、交互细节与视觉效果。')


def build_design_item(i, x, items):
    newer = items[i - 1] if i > 0 else None
    older = items[i + 1] if i + 1 < len(items) else None
    nav = lambda q, lab: (f'<a class="rough wiggle" href="{u("design/" + q["slug"] + "/")}">{mk("curl", "ar")}<span class="mono">{lab}</span><span class="t">{esc(q["title"])}</span></a>'
                          if q else '<span class="none"></span>')
    cat = x.get('category') or '未分类'
    tags = ''.join(f'<span>#{esc(t)}</span>' for t in x['tags'])
    source = f'<a href="{esc(x["source"])}" target="_blank" rel="noopener">参考来源</a>' if x.get('source') else ''
    demo = x.get('demo')
    if demo == 'luma-veil':
        frame = f'''<div class="luma-app rough" data-luma-app>
<div class="playbar mono"><span>Live interactive demo</span><span>WebGL / Canvas</span></div>
<div class="image-gen-shimmer-placeholder" data-luma-stage data-phase="loading" aria-label="图像生成加载占位">
<div class="result-image"></div><luma-veil-loader data-phase="loading"></luma-veil-loader>
</div>
<div class="phasebar mono" aria-label="动画阶段控制">
<button data-luma-phase="loading" aria-pressed="true">loading</button>
<button data-luma-phase="transitioning" aria-pressed="false">transitioning</button>
<button data-luma-phase="complete" aria-pressed="false">complete</button>
<button data-luma-cycle aria-pressed="false">循环演示</button>
</div>
<div class="luma-panel">
<div class="panelhead"><b>参数面板</b><span class="mono">光场 / 点阵 / 颜色</span></div>
<div class="luma-controls" data-luma-controls></div>
<div class="luma-actions mono">
<button data-luma-copy>复制参数 JSON</button><button data-luma-preset>参考预设</button><button data-luma-reset>重置默认</button>
<div class="copy-state" data-luma-state></div>
</div>
</div>
<script src="{u('assets/design/luma-veil/luma-veil.js')}"></script>
</div>'''
    elif demo == 'upload-card':
        frame = f'''<div class="upload-app rough" data-upload-card-app>
<div class="playbar mono"><span>Live interactive demo</span><span>Pointer / Drag & drop</span></div>
<div class="upload-scene" data-upload-scene data-state="idle">
<div class="upload-card" data-upload-card>
<div class="upload-aurora a"></div><div class="upload-aurora b"></div><div class="upload-aurora c"></div>
<canvas class="upload-canvas" data-upload-canvas aria-hidden="true"></canvas>
<div class="upload-spotlight"></div><div class="upload-dots"></div>
<div class="upload-content">
<svg class="upload-icon" viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="12" width="30" height="26" rx="5"/><circle cx="19" cy="22" r="3"/><path d="M12 35 L22 27 L29 33 L34 29 L39 35"/><path d="M34 15v8M30 19h8"/></svg>
<h3 data-upload-title>提出想法或上传照片</h3>
<p data-upload-sub>描述你想生成的内容，或直接拖放一张照片</p>
<div class="upload-progress" data-upload-progress><i></i></div>
</div>
</div>
<div class="upload-refstack" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="upload-results" data-upload-results><i></i><i data-upload-result></i><i></i></div>
<div class="upload-prompt mono"><span>+</span><em>描述你的图片</em><span>图片</span></div>
</div>
<div class="phasebar mono" aria-label="上传状态控制">
<button data-upload-phase="idle" aria-pressed="true">idle</button>
<button data-upload-phase="drag" aria-pressed="false">drag</button>
<button data-upload-phase="upload" aria-pressed="false">upload</button>
<button data-upload-phase="complete" aria-pressed="false">complete</button>
<button data-upload-cycle aria-pressed="false">循环演示</button>
</div>
<div class="luma-panel">
<div class="panelhead"><b>参数面板</b><span class="mono">涟漪 / 点阵 / 光场</span></div>
<div class="luma-controls" data-upload-controls></div>
<div class="luma-actions mono">
<button data-upload-copy>复制参数 JSON</button><button data-upload-preset>参考预设</button><button data-upload-reset>重置默认</button>
<div class="copy-state" data-upload-state></div>
</div>
</div>
<script src="{u('assets/design/upload-card/upload-card.js')}"></script>
</div>'''
    else:
        frame = '<p class="empty">这个实验还没有可交互 demo。</p>'
    meta = f'<span>{x["date"]:%Y.%m.%d}</span><span>{esc(cat)}</span><span>{esc(x.get("status") or "实验")}</span>{tags}{source}'
    body = f'''<div class="wrap designpage">
<header class="designhead"><a class="back mono" href="{u('design/')}">{mk('curl')}<span>返回设计</span></a>
<div class="designno">{(x.get('number') or i + 1):03d}</div><h1 class="big">{esc(x['title'])}</h1>
<p class="lede">{esc(x.get('summary') or x['text'][:90])}</p><div class="designmeta mono">{meta}</div></header>
<div class="designlab">
<section class="playground rough" aria-label="可交互 demo">{frame}</section>
<article class="designnotes"><div class="body">{x['html']}</div></article>
</div>
<div class="pnav designpnav">{nav(older, C['prev'])}{nav(newer, C['next'])}</div>
{foot()}
</div>'''
    page(f'design/{x["slug"]}/', x['title'], body, 'design', desc=x.get('summary') or x['text'][:110])


def build_idea(i, x, ideas):
    newer = ideas[i - 1] if i > 0 else None
    older = ideas[i + 1] if i + 1 < len(ideas) else None
    nx = lambda q, lab, cls: (f'<a class="nx {cls} mono" href="{u("ideas/" + q["slug"] + "/")}">{mk("curl")}<span>{lab}</span></a>' if q else f'<span class="nx {cls} none"></span>')
    icn = x.get('icon') or ICONS[i % len(ICONS)]
    body = f'''<div class="wrap">
<div class="ideaview">
{nx(older, C['prev_idea'], 'l')}
<article class="big rough">{mk('tape', 'tp')}{ic(icn)}<h1>{esc(x['title'])}</h1><div class="ib">{x['html']}</div><span class="mono">{x['date']:%Y.%m.%d}</span></article>
{nx(newer, C['next_idea'], '')}
</div>
{foot()}
</div>'''
    page(f'ideas/{x["slug"]}/', x['title'], body, 'ideas', desc=x['text'][:110])


def build_guestbook(gb):
    new = f'https://github.com/{REPO}/issues/new?template=guestbook.yml'
    notes = ''
    for g in gb:
        if not g['body']:
            continue
        reps = ''.join(f'<div class="rep">{mk("curl")}<div>{who(r)}{text(r["body"])}</div></div>' for r in g['replies'] if r['body'])
        notes += f'<div class="gbn rough"><b class="pin"></b><div class="who2 mono"><span class="ava">{ava(g)}</span><b>@{esc(g["user"])}</b><span>{g["date"]}</span></div>{text(g["body"])}{reps}</div>'
    body = f'''<div class="wrap">
<div class="gbhead">
<div class="txt"><h1 class="big">{C['gb_h']}</h1><p>{C['gb_p']}</p>
<a class="btnw" href="{new}" target="_blank" rel="noopener"><svg class="ink"><use href="#d-gh"/></svg><span>{C['gb_btn']}</span></a></div>
<div class="pic"><svg class="art" data-art="wall" data-vb="40 30 1470 960" aria-hidden="true"></svg></div>
</div>
{f'<div class="gbwall">{notes}</div>' if notes else f'<p class="empty">{C["gb_empty"]}</p>'}
{foot()}
</div>'''
    page('guestbook/', C['gb_h'], body, 'guestbook')


def build_about():
    ps = ''.join(f'<p>{p}</p>' for p in C['about_p'])
    bel = ''.join(f'<div>{ic(i)}<b>{t}</b><p>{d}</p></div>' for i, t, d in C['believe'])
    path = ''.join(f'<li><svg viewBox="0 0 1536 1024" aria-hidden="true"><use href="#lm-{k}" width="1536" height="1024"/></svg><span class="yr2">{y}</span><b>{t}</b><p>{d}</p></li>' for k, y, t, d in C['path'])
    links = ''.join(f'<a class="rough wiggle" href="{h}" aria-label="{l}"{" target=_blank rel=noopener" if h.startswith("http") else ""}><svg class="ink"><use href="#{s}"/></svg></a>'
                    for s, h, l in [('d-gh', GH, 'GitHub'), ('d-rss', u('rss.xml'), 'RSS'), ('d-env', u('guestbook/'), '留言')])
    body = f'''<div class="wrap">
<div class="manifesto"><svg class="ink q"><use href="#d-quote"/></svg><h1 class="big">{C['about_h']}</h1></div>
<div class="abart"><svg class="art" data-art="about" data-vb="0 40 1536 984" aria-hidden="true"></svg></div>
<div class="believe">{bel}</div>
<div class="abgrid">
<div><h2>{C['about_t']}</h2>{ps}</div>
<div class="path"><h2>{C['path_h']}</h2><ol>{path}</ol></div>
</div>
<div class="links">{links}</div>
{foot()}
</div>'''
    page('about/', '关于', body, 'about')


def build_404():
    body = f'''<div class="wrap">
<div class="lost">
<div class="n4">404</div>
<div class="pic"><svg class="art" data-art="lost" data-vb="60 120 920 800" aria-hidden="true"></svg></div>
<div class="acts"><p>{C['nf']}</p>
<a class="btn rough wiggle" href="{u()}"><svg class="ink"><use href="#d-arrow-r"/></svg><span>{C['nf_btn']}</span></a></div>
</div>
{foot()}
</div>'''
    page('404.html', '404', body)


def build_rss(posts):
    items = ''.join(f'''<item><title>{esc(p['title'])}</title><link>{SITE_URL + u('posts/' + p['slug'] + '/')}</link><guid>{SITE_URL + u('posts/' + p['slug'] + '/')}</guid>
<pubDate>{dt.datetime.combine(p['date'], dt.time(12)).strftime('%a, %d %b %Y %H:%M:%S +0800')}</pubDate><description>{esc(p['html'])}</description></item>''' for p in posts[:20])
    (OUT / 'rss.xml').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>laplace</title><link>{SITE_URL + u()}</link><description>{esc(C['desc'])}</description><language>zh-CN</language>{items}</channel></rss>
''', 'utf-8')


def build_sitemap(paths):
    urls = ''.join(f'<url><loc>{SITE_URL + u(p)}</loc></url>' for p in paths)
    (OUT / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', 'utf-8')


def build_font(docs):
    from fontTools import subset
    if not FONT_SRC.exists():
        FONT_SRC.parent.mkdir(parents=True, exist_ok=True)
        print('downloading', FONT_URL)
        urllib.request.urlretrieve(FONT_URL, FONT_SRC)
    chars = set(''.join(html.unescape(re.sub(r'<script.*?</script>|<[^>]+>', ' ', d, flags=re.S)) for d in docs))
    chars |= set(map(chr, range(0x20, 0x7f))) | set('，。、：；！？“”‘’（）《》—…·「」')
    dst = OUT / 'assets/fonts/serif-black.woff2'
    dst.parent.mkdir(parents=True, exist_ok=True)
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    f = subset.load_font(str(FONT_SRC), opt)
    s = subset.Subsetter(opt); s.populate(text=''.join(sorted(chars))); s.subset(f)
    subset.save_font(f, str(dst), opt)
    print(f'font: {len(chars)} chars, {dst.stat().st_size // 1024} KB')


def main():
    global LOGO
    LOGO = f'<img class="boil" src="{u("assets/laplace.svg")}" alt="laplace" width="{WORD_W}" height="{WORD_H}">'
    shutil.rmtree(OUT, ignore_errors=True)
    (OUT / 'assets').mkdir(parents=True)
    for src, dst, k in [('src/site.css', 'site.css', 'css'), ('src/site.js', 'site.js', 'js'), ('gen/assets.js', 'art.js', 'art')]:
        b = (ROOT / src).read_bytes()
        (OUT / 'assets' / dst).write_bytes(b)
        VER[k] = hashlib.sha1(b).hexdigest()[:8]
    shutil.copy(ROOT / 'src/laplace.svg', OUT / 'assets/laplace.svg')
    if (ROOT / 'src/design').exists():
        shutil.copytree(ROOT / 'src/design', OUT / 'assets/design', dirs_exist_ok=True)
    if (ROOT / 'src/og.png').exists():
        shutil.copy(ROOT / 'src/og.png', OUT / 'og.png')
    (OUT / '.nojekyll').write_text('')
    (OUT / 'laplace').mkdir()
    (OUT / 'laplace/index.html').write_text(f'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url={u()}"><link rel="canonical" href="{u()}">', 'utf-8')

    posts, ideas, design = load('posts'), load('ideas'), load('design')
    gb, cmts = issues('guestbook'), issues('comment')
    build_home(posts, ideas)
    build_posts(posts)
    for i, p in enumerate(posts):
        build_post(i, p, posts, cmts)
    build_ideas(ideas)
    for i, x in enumerate(ideas):
        build_idea(i, x, ideas)
    build_design(design)
    for i, x in enumerate(design):
        build_design_item(i, x, design)
    build_guestbook(gb)
    build_about()
    build_404()
    build_rss(posts)
    paths = ['', 'posts/', 'ideas/', 'design/', 'guestbook/', 'about/'] + [f'posts/{p["slug"]}/' for p in posts] + [f'ideas/{x["slug"]}/' for x in ideas] + [f'design/{x["slug"]}/' for x in design]
    build_sitemap(paths)
    build_font([f.read_text('utf-8') for f in OUT.rglob('*.html')])
    print(f'built {len(posts)} posts, {len(ideas)} ideas, {len(design)} design experiments, {len(gb)} guestbook notes, {len(cmts)} comment threads -> {OUT}')


if __name__ == '__main__':
    main()
