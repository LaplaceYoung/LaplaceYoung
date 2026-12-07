  /* ===== site pages ===== */
  const NAV = [['posts', 'T02', '导航1'], ['ideas', 'T03', '导航2'], ['guestbook', 'T04', '导航3'], ['about', 'T27', '导航4']];
  const GH = 'https://github.com/laplaceyoung';
  document.querySelectorAll('[data-head]').forEach(e => { const id = e.dataset.head;
    e.outerHTML = `<div class="corner mono"><a class="logo" href="#home">laplace</a><nav>${NAV.map((n, i) => `<a href="#${n[0]}" class="${n[0] === id ? 'cur' : ''}"><i>0${i + 1}</i><span class="slot" data-id="${n[1]}">${n[2]}</span></a>`).join('')}</nav></div>`; });
  document.querySelectorAll('[data-foot]').forEach(e => e.outerHTML = `<footer class="foot mono"><span class="lft"><span class="slot" data-id="T20">页脚</span>
    <span class="soc"><a href="${GH}" aria-label="GitHub" target="_blank" rel="noopener"><svg class="ink"><use href="#d-gh"/></svg></a><a href="#home" aria-label="RSS"><svg class="ink"><use href="#d-rss"/></svg></a></span></span>
    <svg class="art sun" data-mk="sun"></svg><button class="up" data-top aria-label="top"><svg class="art" data-mk="curl"></svg></button></footer>`);
  document.addEventListener('click', e => { if (e.target.closest('[data-top]')) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  document.querySelectorAll('[data-art]').forEach(e => { const n = e.dataset.art, a = ART[n];
    e.setAttribute('viewBox', e.dataset.vb || `0 0 ${a.w} ${a.h}`); e.innerHTML = (ART[n + '-sil'] ? art(n + '-sil', 'sil') : '') + art(n); });
  const lines = (k, w = 100) => Array.from({ length: k }, (_, i) => { const L = i === k - 1 ? 40 + Math.random() * 40 : w - Math.random() * 6;
    return `<svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M1 5 C${L * .3} ${5 + r(1.5)} ${L * .7} ${5 + r(1.5)} ${L} ${5 + r(1)}"/></svg>`; }).join('');
  const mkI = (n, cls = '') => `<svg class="art ${cls}" viewBox="0 0 ${ART['mk-' + n].w} ${ART['mk-' + n].h}">${art('mk-' + n)}</svg>`;
  const MD = (t, cls = 'data') => `<span class="slot ${cls}" data-id="MD">${t}</span>`, IS = t => `<span class="slot data" data-id="IS">${t}</span>`;
  const pk = ['d-cup', 'd-pencil', 'd-eye', 'd-plane', 'd-bulb', 'd-note'];
  /* posts list */
  document.querySelector('[data-chips]').innerHTML = `<span class="chip on"><span class="slot" data-id="T29">全部</span></span>` + [0, 1, 2, 3].map(() => `<span class="chip">${MD('标签')}</span>`).join('');
  document.querySelector('[data-years]').innerHTML = [[0, 3], [3, 2]].map(([s, k]) => `<div class="yr"><div class="y">${MD('年份')}</div><div>${Array.from({ length: k }, (_, i) =>
    `<a class="prow" href="#post" data-peek="${pk[(s + i) % 6]}"><span class="n">${String(s + i + 1).padStart(2, '0')}</span><span class="t big">${MD('文章标题')}</span><span class="m mono">${MD('日期')}</span>${mkI('check', 'chk')}</a>`).join('')}</div></div>`).join('');
  /* post detail */
  document.querySelector('[data-toc]').innerHTML = [0, 1, 2].map(i => `<a href="#post" class="${i ? '' : 'on'}"><i>${i + 1}</i>${MD('小标题')}</a>`).join('');
  const h2 = i => `<h2><i>0${i}</i>${MD('二级标题')}</h2>`;
  document.querySelector('[data-body]').innerHTML = `<div class="para">${lines(5)}</div>${h2(1)}<div class="para">${lines(4)}</div>
    <blockquote class="rough"><svg class="ink q"><use href="#d-quote"/></svg>${MD('引用')}</blockquote><div class="para">${lines(3)}</div>
    <figure class="rough">${mkI('tape', 'tp')}<svg class="art" viewBox="60 60 1420 920">${art('still-body')}</svg><figcaption class="mono">${MD('图注')}</figcaption></figure>
    ${h2(2)}<ul>${[0, 1, 2].map(() => `<li>${icon('star')}${MD('列表项')}</li>`).join('')}</ul>
    <pre class="rough"><div class="dots"><b></b><b></b><b></b></div>${MD('代码块')}<br><br><br></pre>${h2(3)}<div class="para">${lines(4)}</div>`;
  const avatar = `<svg class="art" viewBox="200 60 680 680">${art('kid-sil', 'sil')}${art('kid-body')}</svg>`;
  const anon = `<svg class="ink" viewBox="0 0 64 64"><circle cx="32" cy="26" r="11"/><path d="M12 60 C14 44 50 44 52 60"/></svg>`;
  document.querySelector('[data-cmts]').innerHTML = [0, 1, 2].map(i => `<div class="bub ${i === 1 ? 're' : ''}"><div class="ava">${i === 1 ? avatar : anon}</div>
    <div class="bx rough"><div class="who2 mono">${IS('用户名')}${IS('时间')}</div><div>${IS('评论内容')}</div></div></div>`).join('');
  /* ideas */
  const isz = ['lg', '', '', 'wd', '', '', 'lg', '', ''], iic = ['bulb', 'spiral', 'plane', 'cloud', 'star', 'eye', 'note', 'tea', 'pencil'];
  document.querySelector('[data-ideagrid]').innerHTML = isz.map((s, i) => `<a class="note rough ${s}" href="#idea">${mkI('tape', 'tp')}${icon(iic[i])}${MD('一条奇思')}<span class="sc2">${lines(s === 'lg' ? 4 : 2)}</span></a>`).join('');
  document.querySelector('[data-ideabig]').innerHTML = `${mkI('tape', 'tp')}${icon('bulb')}<h1>${MD('奇思标题')}</h1><div class="para">${lines(5)}</div><span class="mono">${MD('日期')}</span>`;
  /* guestbook */
  document.querySelector('[data-gbwall]').innerHTML = [0, 1, 2, 3, 4, 5].map(i => `<div class="gbn rough"><b class="pin"></b><div class="who2 mono"><span class="ava">${anon}</span>${IS('用户名')}${IS('时间')}</div>
    <div>${IS('留言内容')}</div>${i % 3 === 1 ? `<div class="rep">${mkI('curl')}<div>${IS('我的回复')}</div></div>` : ''}</div>`).join('');
  /* about */
  document.querySelector('[data-path]').innerHTML = [['whu', '1536 1024', 'T40', 'T45'], ['ovc', '1536 1024', 'T41', 'T46'], ['chj', '1536 1024', 'T42', 'T47']].map(([k, vb, t, t2]) =>
    `<li><svg viewBox="0 0 ${vb}" aria-hidden="true"><use href="#lm-${k}" width="1536" height="1024"/></svg><span class="yr2"><span class="slot" data-id="${t}">年份</span></span><span class="slot muted" data-id="${t2}">经历</span></li>`).join('')
    ;
  document.querySelector('[data-links]').innerHTML = [['d-gh', GH, 'GitHub'], ['d-rss', '#home', 'RSS'], ['d-env', '#guestbook', 'Mail']].map(([s, h, l]) => `<a class="rough wiggle" href="${h}" aria-label="${l}"><svg class="ink"><use href="#${s}"/></svg></a>`).join('');
  /* reading progress */
  const prog = document.createElement('div'); prog.className = 'prog';
  prog.innerHTML = '<svg class="ink" viewBox="0 0 1000 14" preserveAspectRatio="none" style="width:100%;height:100%"><path pathLength="1" d="M0 7 C200 3 400 11 600 6 C800 2 900 10 1000 7" style="stroke-width:4"/></svg>';
  document.body.appendChild(prog);
  addEventListener('scroll', () => { if (!prog.classList.contains('on')) return; const h = document.documentElement.scrollHeight - innerHeight; prog.style.setProperty('--p', Math.min(1, scrollY / h).toFixed(3)); }, { passive: true });
