(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg', html = document.documentElement, B = html.dataset.base || '/';
  const $$ = (q, el = document) => el.querySelectorAll(q), $1 = q => document.querySelector(q);
  let b = 0; html.classList.add('b0');
  if (!reduce) setInterval(() => { html.classList.remove('b' + b); b = (b + 1) % 3; html.classList.add('b' + b); }, 125);
  const r = a => (Math.random() * 2 - 1) * a;

  /* traced artwork (generated images -> potrace -> SVG paths) */
  const ART = window.ART;
  const art = (n, cls = '') => `<g class="${cls}"><g transform="${ART[n].t}"><path d="${ART[n].d}"/></g></g>`;
  const place = (n, x, y, w, cls = '') => { const a = ART[n], h = w * a.h / a.w;
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${a.w} ${a.h}" overflow="visible">${art(n, cls)}</svg>`; };
  const at = (n, k, cls = '') => { const [x0, y0, x1, y1] = ART._room[k]; return place(n, x0, y0, x1 - x0, cls); };
  const vb = (e, n) => e.setAttribute('viewBox', e.dataset.vb || `0 0 ${ART[n].w} ${ART[n].h}`);
  const nav = k => (document.querySelector(`.tag[data-k="${k}"]`) || {}).textContent || '';

  $$('[data-room]').forEach(e => e.innerHTML = art('room-base')
    + at('room-window', 'window') + at('room-frame', 'frame') + at('room-kid', 'kid', 'kidbob')
    + `<a href="${B}ideas/" class="obj" data-k="ideas" aria-label="${nav('ideas')}"><g class="swing">${at('room-lamp', 'lamp', 'layer')}</g></a>`
    + `<a href="${B}posts/" class="obj" data-k="posts" aria-label="${nav('posts')}">${at('room-books', 'books', 'layer')}</a>`
    + at('room-plant', 'plant', 'sway')
    + `<a href="${B}guestbook/" class="obj" data-k="mail" aria-label="${nav('mail')}">${at('room-mail', 'mail', 'layer')}</a>`
    + `<g transform="translate(560 90)"><g class="float">${place('ic-star', 0, 0, 120)}</g></g>`
    + `<g transform="translate(1250 150)"><g class="float s2">${place('ic-note', 0, 0, 130)}</g></g>`
    + `<g transform="translate(70 640)"><g class="float s3">${place('ic-spiral', 0, 0, 110)}</g></g>`);
  const eyes = `<g class="blink"><ellipse cx="408" cy="383" rx="13" ry="14"/></g><g class="blink"><ellipse cx="543" cy="418" rx="13" ry="14"/></g>`;
  const pearls = `<g class="pearl">${[[343, 737], [379, 736], [411, 749], [353, 767], [388, 771]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12.5"/>`).join('')}</g>`;
  $$('[data-kidart]').forEach(e => e.innerHTML = `<g class="kidsip">${art('kid-sil', 'sil')}${art('kid-body')}<g class="fillc">${eyes}${pearls}</g></g>`
    + `<g transform="translate(700 70)">${place('ic-bulb', 0, 0, 190, 'glow')}</g>`
    + `<g transform="translate(190 160)"><g class="float s2">${place('ic-star', 0, 0, 120)}</g></g>`);
  $$('[data-ava]').forEach(e => { e.setAttribute('viewBox', '200 60 680 680'); e.innerHTML = art('kid-sil', 'sil') + art('kid-body'); });

  const sign = (k, x, y, s, t) => `<text class="sign" x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${t}</text>`;
  const SIGN = { whu: sign(0, 767, 333, 72, '国立武汉大学'), ovc: sign(0, 592, 116, 64, '模态跃迁'), chj: sign(0, 1048, 582, 88, '模思智能') };
  const sym = (id, v, inner) => `<symbol class="pa" id="${id}" viewBox="${v}" overflow="visible">${inner}</symbol>`;
  const isym = n => sym(n + '-s', `0 0 ${ART[n].w} ${ART[n].h}`, art(n));
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${[0, 1, 2, 3, 4, 5].map(k => sym('sp' + k, `0 0 ${ART.sp0.w} ${ART.sp0.h}`, art(`sp${k}-sil`, 'sil') + art('sp' + k))).join('')}
    ${['whu', 'ovc', 'chj'].map(k => sym('lm-' + k, '0 0 1536 1024', art('lm-' + k) + SIGN[k])).join('')}
    ${sym('ob-whu', '120 30 1290 900', art('lm-whu') + SIGN.whu)}${sym('ob-ovc', '375 40 445 900', art('lm-ovc') + SIGN.ovc)}${sym('ob-chj', '720 450 640 480', art('lm-chj') + SIGN.chj)}
    ${isym('ic-hand')}${isym('ic-star')}${isym('mk-curl')}</defs></svg>`);

  const pr = [[357, 565], [395, 530], [435, 562], [472, 542], [397, 585], [480, 582], [355, 613], [435, 605]];
  $$('[data-still]').forEach(e => e.innerHTML = art('still-body')
    + `<g class="pearl">${pr.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="19"/>`).join('')}</g>`
    + `<g class="ink steam" style="stroke-width:13">${[1105, 1160, 1215].map((x, k) => `<path style="--k:${k}" d="M${x} 360 C${x - 22} 330 ${x + 22} 300 ${x} 270 C${x - 22} 245 ${x + 14} 225 ${x} 210"/>`).join('')}</g>`);
  $$('[data-mk]').forEach(e => { const n = 'mk-' + e.dataset.mk; vb(e, n); e.innerHTML = art(n); });
  $$('[data-ic]').forEach(e => { const n = 'ic-' + e.dataset.ic; vb(e, n); e.innerHTML = art(n); });
  $$('[data-room-mail]').forEach(e => { vb(e, 'room-mail'); e.innerHTML = art('room-mail') + '<rect x="0" y="252" width="100" height="240" fill="#eee"/>'; });
  $$('[data-art]').forEach(e => { const n = e.dataset.art; vb(e, n); e.innerHTML = (ART[n + '-sil'] ? art(n + '-sil', 'sil') : '') + art(n); });

  /* rough boxes */
  const seg = (x1, y1, x2, y2, j) => `M${(x1 + r(j / 2)).toFixed(1)} ${(y1 + r(j / 2)).toFixed(1)} Q${((x1 + x2) / 2 + r(j)).toFixed(1)} ${((y1 + y2) / 2 + r(j)).toFixed(1)} ${(x2 + r(j / 2)).toFixed(1)} ${(y2 + r(j / 2)).toFixed(1)}`;
  function roughPath(w, h) { const p = 6, j = 2.6, o = 4; let d = '';
    for (let k = 0; k < 2; k++) d += seg(p - r(o), p, w - p + r(o), p + r(1), j) + seg(w - p, p - r(o), w - p + r(1), h - p + r(o), j) + seg(w - p + r(o), h - p, p - r(o), h - p + r(1), j) + seg(p, h - p + r(o), p + r(1), p - r(o), j);
    return d; }
  function paint(el) { let s = el.querySelector(':scope>.rough-svg');
    if (!s) { s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'ink rough-svg'); s.setAttribute('aria-hidden', 'true'); s.appendChild(document.createElementNS(NS, 'path')); el.prepend(s); }
    const w = el.offsetWidth + 12, h = el.offsetHeight + 12; if (w < 13) return;
    s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.firstChild.setAttribute('d', roughPath(w, h)); }
  const ro = new ResizeObserver(es => es.forEach(e => paint(e.target)));
  $$('.rough').forEach(el => { paint(el); ro.observe(el); });
  $$('.wiggle').forEach(el => { let t;
    el.addEventListener('mouseenter', () => { if (!reduce) t = setInterval(() => paint(el), 110); });
    el.addEventListener('mouseleave', () => { clearInterval(t); paint(el); }); });

  /* hover peek thumbnail */
  const peek = $1('#peek'), puse = peek && peek.querySelector('use');
  if (peek) $$('[data-peek]').forEach(a => {
    a.addEventListener('mouseenter', () => { puse.setAttribute('href', '#' + a.dataset.peek); peek.classList.add('on'); paint(peek); });
    a.addEventListener('mouseleave', () => peek.classList.remove('on'));
    a.addEventListener('mousemove', e => { peek.style.transform = `translate(${e.clientX + 24}px,${e.clientY - 120}px) rotate(${r(3)}deg)`; }); });

  /* room label <-> object */
  $$('[data-k]').forEach(el => {
    const mates = () => $$(`[data-k="${el.dataset.k}"]`);
    el.addEventListener('mouseenter', () => mates().forEach(m => m.classList.add('hot')));
    el.addEventListener('mouseleave', () => mates().forEach(m => m.classList.remove('hot'))); });

  /* ink burst on click */
  if (!reduce) addEventListener('pointerdown', e => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'ink burst'); s.setAttribute('viewBox', '0 0 60 60');
    s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + r(.3), p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${30 + Math.cos(a) * 8} ${30 + Math.sin(a) * 8} L${30 + Math.cos(a) * 26} ${30 + Math.sin(a) * 26}`); p.setAttribute('class', 'thin'); s.appendChild(p); }
    document.body.appendChild(s); setTimeout(() => s.remove(), 500); });
  document.addEventListener('click', e => { if (e.target.closest('[data-top]')) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* masthead fit */
  const mastd = $1('#mastd');
  function fitD() { if (!mastd) return; mastd.style.fontSize = '100px';
    mastd.style.fontSize = Math.min(360, 100 * mastd.clientWidth / mastd.firstElementChild.getBoundingClientRect().width) + 'px'; }
  addEventListener('resize', fitD);

  /* posts: tag filter */
  const chips = $1('[data-chips]');
  if (chips) chips.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return;
    $$('.chip', chips).forEach(x => x.classList.toggle('on', x === c)); const t = c.dataset.tag;
    $$('.prow[data-tags]').forEach(p => p.hidden = !!t && !p.dataset.tags.split(',').includes(t));
    $$('.yr').forEach(y => y.hidden = ![...$$('.prow', y)].some(p => !p.hidden)); });

  /* post: reading progress + toc */
  const body = $1('.post .body');
  if (body) {
    const prog = document.createElement('div'); prog.className = 'prog on';
    prog.innerHTML = '<svg class="ink" viewBox="0 0 1000 14" preserveAspectRatio="none" style="width:100%;height:100%"><path pathLength="1" d="M0 7 C200 3 400 11 600 6 C800 2 900 10 1000 7" style="stroke-width:4"/></svg>';
    document.body.appendChild(prog);
    const hs = [...$$('h2[id]', body)], ts = [...$$('[data-toc] a')];
    addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.setProperty('--p', Math.min(1, scrollY / h).toFixed(3));
      let k = 0; hs.forEach((x, i) => { if (x.getBoundingClientRect().top < innerHeight * .35) k = i; }); ts.forEach((a, i) => a.classList.toggle('on', i === k)); }, { passive: true });
  }

  /* runner game */
  const host = $1('[data-run]');
  if (host) (() => {
    const svg = host.querySelector('svg'), SPH = ART.sp0.h, SPW = ART.sp0.w;
    const OB = { whu: { h: 74, ar: 1290 / 900 }, ovc: { h: 116, ar: 445 / 900 }, chj: { h: 84, ar: 640 / 480 }, pit: { h: 0, w: 92 } };
    const SEQ = ['whu', 'pit', 'ovc', 'pit', 'chj'];
    let W = 1200, H = 400, GY = 350, PH = 150, PX = 120, mode = 'demo', dist = 0, speed = 4, y = 0, vy = 0, obs = [], next = 600, seqI = 0, score = 0, hi = +(localStorage.getItem('runhi') || 0), overAt = 0, fallY = 0, visible = false, last = 0;
    const hash = x => { const s = Math.sin(x * 12.9898) * 43758.5453; return s - Math.floor(s); };
    svg.innerHTML = `<g class="bgl"></g><path class="ground"/><g class="obs"></g><g class="pits"></g>
      <use class="pl" href="#sp0"/><use class="hint" href="#ic-hand-s" width="54" height="54"/>
      <g class="sc"><use href="#ic-star-s" class="hi" width="20" height="20"/><text class="score hi" text-anchor="end"></text><text class="score cur" text-anchor="end"></text></g>
      <use class="again" href="#mk-curl-s" width="90" height="80" style="display:none"/>`;
    const $ = q => svg.querySelector(q), pl = $('.pl'), gnd = $('.ground'), og = $('.obs'), pg = $('.pits'), bgl = $('.bgl'), hint = $('.hint'), again = $('.again');
    const BGH = () => H * .74, BGW = () => BGH() * 1.5, GAP = 200;
    function size() {
      W = host.clientWidth || 1200; H = host.clientHeight || 400; GY = H - 44; PH = Math.min(150, H * .4); PX = Math.max(40, W * .1);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const L = 3 * (BGW() + GAP), n = Math.ceil(W / L) + 1; let h = '';
      for (let c = 0; c < n; c++) ['whu', 'ovc', 'chj'].forEach((k, i) => { h += `<use class="bg" href="#lm-${k}" x="${c * L + i * (BGW() + GAP)}" y="${GY - BGH() + 4}" width="${BGW()}" height="${BGH()}"/>`; });
      bgl.innerHTML = h; bgl.dataset.l = L;
      $('.sc').setAttribute('transform', `translate(${W - 24} 34)`); $('.sc .hi').setAttribute('x', -200); $('.sc .hi').setAttribute('y', -16);
      $('.score.hi').setAttribute('x', -96); $('.score.cur').setAttribute('x', 0);
      again.setAttribute('x', W / 2 - 45); again.setAttribute('y', H * .3);
      render();
    }
    function spawn() {
      while (next < dist + W + 200) {
        const k = mode === 'demo' ? SEQ[seqI++ % SEQ.length] : ['whu', 'pit', 'ovc', 'chj', 'pit', 'whu'][Math.floor(Math.random() * 6)];
        const o = OB[k], h = o.h, w = k === 'pit' ? o.w : h * o.ar; obs.push({ k, x: next, w, h });
        next += w + (mode === 'demo' ? 520 : 300 + Math.random() * 360 + speed * 22);
      }
      obs = obs.filter(o => o.x + o.w > dist - 50);
    }
    function reset() { obs = []; next = dist + W * .9; speed = 6.5; score = 0; y = 0; vy = 0; fallY = 0; seqI = 0; mode = 'play'; again.style.display = 'none'; hint.style.display = 'none'; }
    function jump() { if (y === 0 && mode !== 'over') vy = 15.5; }
    function act(e) {
      if (e) e.preventDefault();
      if (mode === 'demo') { reset(); return; }
      if (mode === 'play') return jump();
      if (performance.now() - overAt > 450) reset();
    }
    host.addEventListener('pointerdown', act);
    addEventListener('keydown', e => {
      if (!(e.code === 'Space' || e.code === 'ArrowUp')) return;
      if (document.activeElement === host || (visible && mode !== 'demo')) act(e);
    });
    function die() { mode = 'over'; overAt = performance.now(); hi = Math.max(hi, Math.floor(score)); localStorage.setItem('runhi', hi); again.style.display = ''; }
    function step(dt) {
      if (mode !== 'over') { dist += speed * dt; if (mode === 'play') { speed = Math.min(12, speed + .0016 * dt); score += speed * dt / 12; } }
      spawn();
      const pL = PX + PH * SPW / SPH * .34, pR = PX + PH * SPW / SPH * .66;
      if (mode === 'demo') { const o = obs.find(o => o.x - dist + o.w > pL); if (o && y === 0 && o.x - dist - pR < 26 + speed * 7) jump(); }
      if (vy || y > 0) { y += vy * dt; vy -= .72 * dt; if (y <= 0) { y = 0; vy = 0; } }
      if (mode === 'play') for (const o of obs) {
        const ox = o.x - dist;
        if (o.k === 'pit') { if (y === 0 && (pL + pR) / 2 > ox + 14 && (pL + pR) / 2 < ox + o.w - 14) { fallY = 1; die(); } }
        else if (pR - 10 > ox + 6 && pL + 10 < ox + o.w - 6 && y < o.h - 8) die();
      }
      if (mode === 'over' && fallY) fallY = Math.min(70, fallY + 4 * dt);
    }
    function render() {
      const L = +bgl.dataset.l || 1; bgl.setAttribute('transform', `translate(${-((dist * .35) % L)} 0)`);
      let d = '', segs = [], cur = -10;
      obs.filter(o => o.k === 'pit').map(o => [o.x - dist, o.x - dist + o.w]).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { segs.push([cur, a]); cur = b; });
      segs.push([cur, W + 10]);
      segs.forEach(([a, b]) => { if (b <= a) return; d += `M${a} ${GY + (hash(a + dist) - .5) * 3}`; for (let x = Math.ceil((a + dist) / 40) * 40 - dist; x < b; x += 40) d += ` L${x} ${GY + (hash(x + dist) - .5) * 3}`; d += ` L${b} ${GY}`; });
      gnd.setAttribute('d', d);
      og.innerHTML = obs.filter(o => o.k !== 'pit').map(o => `<use href="#ob-${o.k}" x="${o.x - dist}" y="${GY - o.h + 3}" width="${o.w}" height="${o.h}"/>`).join('');
      pg.innerHTML = obs.filter(o => o.k === 'pit').map(o => { const a = o.x - dist, b = a + o.w;
        return `<path class="pit" d="M${a} ${GY} C${a + 6} ${GY + 30} ${b - 6} ${GY + 34} ${b} ${GY} M${a + 22} ${GY + 14} l10 8 M${a + 44} ${GY + 18} l10 8 M${a + 66} ${GY + 12} l8 7"/>`; }).join('');
      const f = mode === 'over' ? 5 : y > 0 ? 4 : Math.floor(dist / 26) % 4, pw = PH * SPW / SPH;
      pl.setAttribute('href', '#sp' + f); pl.setAttribute('x', PX); pl.setAttribute('y', GY - PH - y + fallY + 6); pl.setAttribute('width', pw); pl.setAttribute('height', PH);
      hint.setAttribute('x', PX + pw * .8); hint.setAttribute('y', GY - PH - 46);
      $('.score.cur').textContent = String(Math.floor(score)).padStart(5, '0'); $('.score.hi').textContent = String(hi).padStart(5, '0');
    }
    function loop(t) {
      const dt = Math.min(2, (t - last) / 16.67 || 1); last = t;
      if (visible && !(reduce && mode === 'demo')) { step(dt); render(); }
      requestAnimationFrame(loop);
    }
    new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting)).observe(host);
    addEventListener('resize', size); window.RUN = { size };
    spawn(); size(); requestAnimationFrame(loop);
  })();

  const settle = () => { fitD(); const rd = $1('.pg .room'); if (rd) rd.scrollLeft = (rd.scrollWidth - rd.clientWidth) * .5; window.RUN && RUN.size(); $$('.rough').forEach(paint); };
  requestAnimationFrame(settle); document.fonts.ready.then(settle);
})();
