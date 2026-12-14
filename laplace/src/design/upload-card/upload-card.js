(() => {
  const defaultParams = {
    flowSpeed: 0.52,
    noiseScale: 2.35,
    waveScale: 8.4,
    warp: 1.35,
    contrast: 2.65,
    dotPitch: 4.4,
    dotBoost: 0.82,
    dotOpacity: 0.74,
    brightness: 0.18,
    ambient: 0.68,
    hue: 228,
    mouseInfluence: 0.24,
    follow: 0.12,
    glass: 0.24,
    radius: 34,
    border: 0.2,
    uploadTime: 1.15,
    entrance: 0.62
  };

  const controlSections = [
    ['点阵波纹', [
      ['flowSpeed', '流动速度', 0, 1.5, 0.01],
      ['noiseScale', '漂移尺度', 1.0, 4.5, 0.01],
      ['waveScale', '波纹密度', 3, 14, 0.1],
      ['warp', '涟漪强度', 0, 2.8, 0.01],
      ['contrast', '衰减锐度', 1, 5, 0.01]
    ]],
    ['半调点阵', [
      ['dotPitch', '点阵间距', 4, 12, 0.1],
      ['dotBoost', '波峰点径', 0.2, 1.4, 0.01],
      ['dotOpacity', '点阵亮度', 0.05, 1, 0.01],
      ['brightness', '基础亮度', 0, 0.6, 0.01]
    ]],
    ['光场与玻璃', [
      ['ambient', '环境光强度', 0, 1.2, 0.01],
      ['hue', '环境光色相', 205, 270, 1],
      ['mouseInfluence', '指针涟漪', 0, 0.65, 0.01],
      ['follow', '跟随惯性', 0.03, 0.35, 0.005],
      ['glass', '玻璃透明度', 0.05, 0.65, 0.01],
      ['radius', '卡片圆角', 12, 48, 1],
      ['border', '边缘光强度', 0.02, 0.8, 0.01]
    ]],
    ['演示节奏', [
      ['uploadTime', '上传时长', 0.5, 3.0, 0.05],
      ['entrance', '入场时长', 0.2, 1.6, 0.01]
    ]]
  ];

  const params = { ...defaultParams };
  window.uploadCardParams = params;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  class UploadCardShader {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!this.gl) return;
      const gl = this.gl;

      const bgVertex = `attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}`;
      const bgFragment = `precision highp float;
uniform vec2 uRes;uniform float uTime,uBoost,uAmbient,uFlowSpeed,uNoiseScale;
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),mix(dot(hash(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(hash(i+vec2(1.,1.)),f-vec2(1.,1.)),u.x),u.y)+.5;}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;
 float aspect=uRes.x/uRes.y;
 vec2 p=(uv-.5)*vec2(aspect,1.);
 float side=uv.x*.38+uv.y*.54;
 vec3 col=mix(vec3(.058,.088,.15),vec3(.13,.125,.205),smoothstep(0.,1.,side));
 vec2 d1=p-vec2(-.34,.12);vec2 d2=p-vec2(.36,-.28);vec2 d3=p-vec2(.12,.38);
 col+=vec3(.038,.052,.095)*exp(-dot(d1,d1)*2.8)*uAmbient;
 col+=vec3(.075,.055,.125)*exp(-dot(d2,d2)*3.4)*uAmbient;
 col+=vec3(.02,.04,.095)*exp(-dot(d3,d3)*4.2)*uAmbient;
 float bottomLight=smoothstep(-.08,.55,-p.y);
 col+=vec3(.25,.22,.17)*bottomLight*uAmbient;
 float mist=fbm(p*uNoiseScale+vec2(uTime*uFlowSpeed*.035,-uTime*uFlowSpeed*.018));
 col+=vec3(.025,.035,.07)*(mist-.5)*uAmbient;
 float scan=exp(-abs(uv.y-fract(uTime*.55))*28.)*max(uBoost-.18,0.)*.45;
 col+=vec3(.16,.20,.31)*scan;
 float vig=smoothstep(1.08,.28,length(p));
 col*=mix(.72,1.04,vig);
 gl_FragColor=vec4(col,1.);
}`;

      const pointVertex = `precision highp float;
attribute vec2 aPos;
uniform vec2 uRes;uniform vec2 uM1,uM2,uM3;
uniform float uTime,uFlowSpeed,uNoiseScale,uWaveScale,uWarp,uContrast,uDotPitch,uDotBoost,uBrightness,uMouseInfluence,uBoost,uMotion;
varying float vEnergy;varying float vBase;
vec2 ripple(vec2 pos,vec2 center,float amp,float weight){
 vec2 d=pos-center;
 float r=length(d)+.001;
 float sigma=max(110.,380.-uContrast*54.);
 float envelope=exp(-(r*r)/(2.*sigma*sigma));
 float wave=sin(r*uWaveScale*.032-uTime*(1.7+uFlowSpeed*2.2));
 float angle=atan(d.y,d.x);
 float wobble=1.+.15*sin(angle*3.+uTime*.62)+.07*sin(angle*5.-uTime*.38);
 return (d/r)*wave*envelope*amp*weight*wobble;
}
void main(){
 vec2 pos=aPos;
 float amp=uWarp*28.*uMouseInfluence*(.18+uMotion);
 vec2 c1=uM1*uRes;
 vec2 c2=uM2*uRes;
 vec2 c3=uM3*uRes;
 vec2 disp=(ripple(pos,c1,amp,1.)+ripple(pos,c2,amp,.35)+ripple(pos,c3,amp,.16))/1.51;
 vec2 ambient=vec2(
  sin(pos.y*.018*uNoiseScale+uTime*uFlowSpeed*1.15)+sin((pos.x+pos.y)*.009*uNoiseScale-uTime*.42),
  cos(pos.x*.015*uNoiseScale-uTime*uFlowSpeed*.9)+cos((pos.x-pos.y)*.008*uNoiseScale+uTime*.35)
 )*uWarp*.10;
 pos+=disp+ambient;
 vec2 uv=aPos/uRes;
 vec2 centered=(uv-.5)*vec2(uRes.x/uRes.y,1.);
 float centerClear=smoothstep(.10,.54,length(centered*vec2(.78,1.05)));
 float energy=clamp(length(disp)/(max(amp,1.)*.9)+uBrightness+uBoost,0.,1.);
 vEnergy=energy*mix(.68,1.,centerClear);
 vBase=mix(.55,1.,centerClear)*mix(.45,1.,uv.y);
 vec2 clip=vec2(pos.x/uRes.x*2.-1.,1.-pos.y/uRes.y*2.);
 gl_Position=vec4(clip,0.,1.);
 float baseSize=max(1.1,uDotPitch*.17);
 gl_PointSize=baseSize*(1.+vEnergy*uDotBoost*.45);
}`;
      const pointFragment = `precision mediump float;
uniform float uDotOpacity,uHue;
varying float vEnergy;varying float vBase;
vec3 hsl2rgb(vec3 c){vec3 rgb=clamp(abs(mod(c.x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return c.z+c.y*(rgb-.5)*(1.-abs(2.*c.z-1.));}
void main(){
 vec2 pc=gl_PointCoord-.5;
 float mask=smoothstep(.5,.27,length(pc));
 vec3 color=hsl2rgb(vec3(uHue/360.,.04,.56));
 float alpha=mask*(.13*vBase+.9*pow(vEnergy,1.18))*uDotOpacity;
 gl_FragColor=vec4(color,alpha);
}`;

      const compile = (type, source) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const program = (vs, fs) => {
        const p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
        gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        return p;
      };
      this.bgProgram = program(bgVertex, bgFragment);
      this.pointProgram = program(pointVertex, pointFragment);
      this.bgBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bgBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.pointBuffer = gl.createBuffer();
      this.locations = { bg: {}, point: {} };
      for (const name of ['uRes','uTime','uBoost','uAmbient','uFlowSpeed','uNoiseScale']) this.locations.bg[name] = gl.getUniformLocation(this.bgProgram, name);
      for (const name of ['uRes','uM1','uM2','uM3','uTime','uFlowSpeed','uNoiseScale','uWaveScale','uWarp','uContrast','uDotPitch','uDotBoost','uBrightness','uMouseInfluence','uBoost','uMotion','uDotOpacity','uHue']) this.locations.point[name] = gl.getUniformLocation(this.pointProgram, name);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.gridPitch = 0;
      this.pointCount = 0;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(devicePixelRatio || 1, 1.7);
      const width = Math.max(2, Math.round(rect.width * this.dpr));
      const height = Math.max(2, Math.round(rect.height * this.dpr));
      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
        this.gl.viewport(0, 0, width, height);
        this.gridPitch = 0;
      }
      const pitch = params.dotPitch * this.dpr;
      if (Math.abs(pitch - this.gridPitch) > .01) this.makeGrid(pitch);
    }
    makeGrid(pitch) {
      const positions = [];
      for (let y = pitch * .52; y < this.canvas.height; y += pitch) {
        for (let x = pitch * .52; x < this.canvas.width; x += pitch) positions.push(x, y);
      }
      this.gridPitch = pitch;
      this.pointCount = positions.length / 2;
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.pointBuffer);
      this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);
    }
    render(time, mouseTrail, boost, motion) {
      const gl = this.gl;
      if (!gl) return;
      this.resize();
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.bgProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bgBuffer);
      const bgPos = gl.getAttribLocation(this.bgProgram, 'aPos');
      gl.enableVertexAttribArray(bgPos);
      gl.vertexAttribPointer(bgPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(this.locations.bg.uRes, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.locations.bg.uTime, time);
      gl.uniform1f(this.locations.bg.uBoost, boost);
      gl.uniform1f(this.locations.bg.uAmbient, params.ambient);
      gl.uniform1f(this.locations.bg.uFlowSpeed, params.flowSpeed);
      gl.uniform1f(this.locations.bg.uNoiseScale, params.noiseScale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(this.pointProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuffer);
      const pointPos = gl.getAttribLocation(this.pointProgram, 'aPos');
      gl.enableVertexAttribArray(pointPos);
      gl.vertexAttribPointer(pointPos, 2, gl.FLOAT, false, 0, 0);
      const L = this.locations.point;
      gl.uniform2f(L.uRes, this.canvas.width, this.canvas.height);
      gl.uniform2f(L.uM1, mouseTrail[0], mouseTrail[1]);
      gl.uniform2f(L.uM2, mouseTrail[2], mouseTrail[3]);
      gl.uniform2f(L.uM3, mouseTrail[4], mouseTrail[5]);
      gl.uniform1f(L.uTime, time);
      gl.uniform1f(L.uFlowSpeed, params.flowSpeed);
      gl.uniform1f(L.uNoiseScale, params.noiseScale);
      gl.uniform1f(L.uWaveScale, params.waveScale);
      gl.uniform1f(L.uWarp, params.warp);
      gl.uniform1f(L.uContrast, params.contrast);
      gl.uniform1f(L.uDotPitch, params.dotPitch * this.dpr);
      gl.uniform1f(L.uDotBoost, params.dotBoost);
      gl.uniform1f(L.uBrightness, params.brightness);
      gl.uniform1f(L.uMouseInfluence, params.mouseInfluence);
      gl.uniform1f(L.uBoost, boost);
      gl.uniform1f(L.uMotion, motion);
      gl.uniform1f(L.uDotOpacity, params.dotOpacity);
      gl.uniform1f(L.uHue, params.hue);
      gl.drawArrays(gl.POINTS, 0, this.pointCount);
    }
  }

  function initUploadCardApp() {
    const root = document.querySelector('[data-upload-card-app]');
    if (!root) return;
    const scene = root.querySelector('[data-upload-scene]');
    const card = root.querySelector('[data-upload-card]');
    const canvas = root.querySelector('[data-upload-canvas]');
    const title = root.querySelector('[data-upload-title]');
    const sub = root.querySelector('[data-upload-sub]');
    const result = root.querySelector('[data-upload-result]');
    const progress = root.querySelector('[data-upload-progress]');
    if (!scene || !card) return;

    let shader = null;
    try {
      if (canvas) {
        shader = new UploadCardShader(canvas);
        if (shader.gl) card.classList.add('canvas-active');
      }
    } catch (error) {
      console.warn('upload-card shader fallback', error);
      shader = null;
    }

    let targetX = 68, targetY = 76, x = 68, y = 76, x2 = 68, y2 = 76, x3 = 68, y3 = 76;
    let boost = 0, boostTarget = 0, velocity = 0;
    let uploadTimer, cycleTimer, cycling = false;
    const start = performance.now();

    function applyParams() {
      for (const [key, value] of Object.entries(params)) {
        const unit = key === 'dotPitch' || key === 'radius' ? 'px' : key === 'uploadTime' || key === 'entrance' ? 's' : '';
        root.style.setProperty('--up-' + key.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), value + unit);
      }
    }

    function centerTarget() {
      targetX = 68;
      targetY = 76;
    }

    function moveTarget(clientX, clientY) {
      const rect = card.getBoundingClientRect();
      targetX = Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100));
      targetY = Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100));
    }

    scene.addEventListener('pointermove', e => moveTarget(e.clientX, e.clientY));
    scene.addEventListener('pointerleave', centerTarget);
    centerTarget();

    function tick(now) {
      const ease = reduce ? 1 : params.follow;
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      const stepX = x - (tick.prevX ?? x);
      const stepY = y - (tick.prevY ?? y);
      tick.prevX = x;
      tick.prevY = y;
      const speed = Math.hypot(stepX, stepY);
      velocity += (Math.min(1, speed / 2.4) - velocity) * .075;
      x2 += (x - x2) * ease * .58;
      y2 += (y - y2) * ease * .58;
      x3 += (x2 - x3) * ease * .36;
      y3 += (y2 - y3) * ease * .36;
      boost += (boostTarget - boost) * 0.08;
      card.style.setProperty('--gx', x.toFixed(2) + '%');
      card.style.setProperty('--gy', y.toFixed(2) + '%');
      if (shader) shader.render((now - start) / 1000, [x / 100, y / 100, x2 / 100, y2 / 100, x3 / 100, y3 / 100], boost, Math.min(1, velocity + boost * 1.5));
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    const copy = {
      idle: ['提出想法或上传照片', '描述你想生成的内容，或直接拖放一张照片'],
      drag: ['提出想法或上传照片', '描述你想生成的内容，或直接拖放一张照片'],
      upload: ['正在上传照片', '点阵光带扫过玻璃，模拟上传进度'],
      complete: ['上传完成', '结果图像替换上传提示，重新拖入可再次演示']
    };
    const boosts = { idle: 0, drag: 0.24, upload: 0.2, complete: 0.06 };

    function setPhase(phase) {
      clearTimeout(uploadTimer);
      scene.dataset.state = phase;
      boostTarget = boosts[phase] || 0;
      root.querySelectorAll('[data-upload-phase]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.uploadPhase === phase)));
      if (title) title.textContent = copy[phase][0];
      if (sub) sub.textContent = copy[phase][1];
      if (progress) {
        progress.style.animation = 'none';
        progress.offsetHeight;
        progress.style.animation = '';
      }
      if (phase === 'upload') uploadTimer = setTimeout(() => setPhase('complete'), params.uploadTime * 1000 + 160);
    }

    root.querySelectorAll('[data-upload-phase]').forEach(button => button.addEventListener('click', () => setPhase(button.dataset.uploadPhase)));

    const cycle = root.querySelector('[data-upload-cycle]');
    if (cycle) cycle.addEventListener('click', () => {
      cycling = !cycling;
      cycle.setAttribute('aria-pressed', String(cycling));
      clearTimeout(cycleTimer);
      if (!cycling) return;
      const sequence = ['idle', 'drag', 'upload', 'complete'];
      let index = 0;
      const step = () => {
        if (!cycling) return;
        setPhase(sequence[index % sequence.length]);
        index += 1;
        cycleTimer = setTimeout(step, sequence[(index - 1) % sequence.length] === 'upload' ? params.uploadTime * 1000 + 500 : 1150);
      };
      step();
    });

    ['dragenter', 'dragover'].forEach(type => scene.addEventListener(type, e => {
      e.preventDefault();
      setPhase('drag');
    }));
    scene.addEventListener('dragleave', e => {
      if (!scene.contains(e.relatedTarget)) setPhase('idle');
    });
    scene.addEventListener('drop', e => {
      e.preventDefault();
      const file = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith('image/'));
      if (file && result) {
        result.classList.add('has-image');
        result.style.backgroundImage = `url(${URL.createObjectURL(file)})`;
      }
      setPhase('upload');
    });

    const controlsRoot = root.querySelector('[data-upload-controls]');
    if (!controlsRoot) return;
    const inputs = {};
    for (const [sectionTitle, controls] of controlSections) {
      const section = document.createElement('section');
      section.className = 'luma-section';
      const heading = document.createElement('div');
      heading.className = 'luma-section-title mono';
      heading.textContent = sectionTitle;
      section.appendChild(heading);
      for (const [key, label, min, max, step] of controls) {
        const row = document.createElement('div');
        row.className = 'luma-control';
        const labelEl = document.createElement('label');
        labelEl.htmlFor = `upload-control-${key}`;
        labelEl.textContent = label;
        const output = document.createElement('output');
        output.value = params[key].toFixed(step < 0.01 ? 3 : step < 0.1 ? 2 : 1);
        const input = document.createElement('input');
        input.id = `upload-control-${key}`;
        input.type = 'range';
        input.min = min;
        input.max = max;
        input.step = step;
        input.value = params[key];
        input.addEventListener('input', () => {
          params[key] = Number(input.value);
          output.value = params[key].toFixed(step < 0.01 ? 3 : step < 0.1 ? 2 : 1);
          applyParams();
        });
        inputs[key] = { input, output, step };
        row.append(labelEl, output, input);
        section.appendChild(row);
      }
      controlsRoot.appendChild(section);
    }

    const state = root.querySelector('[data-upload-state]');
    function say(message) { if (state) state.textContent = message; }
    function syncPanel() {
      for (const [key, control] of Object.entries(inputs)) {
        control.input.value = params[key];
        control.output.value = Number(params[key]).toFixed(control.step < 0.01 ? 3 : control.step < 0.1 ? 2 : 1);
      }
      applyParams();
    }
    const reset = root.querySelector('[data-upload-reset]');
    if (reset) reset.addEventListener('click', () => {
      Object.assign(params, defaultParams);
      syncPanel();
      say('已重置默认参数');
    });
    const preset = root.querySelector('[data-upload-preset]');
    if (preset) preset.addEventListener('click', () => {
      Object.assign(params, defaultParams, { flowSpeed: 0.46, noiseScale: 2.5, waveScale: 9.2, warp: 1.55, contrast: 3.1, dotPitch: 4.5, dotBoost: 0.88, dotOpacity: 0.62, brightness: 0.17, ambient: 0.48, hue: 234 });
      syncPanel();
      say('已应用参考视频预设');
    });
    const copyButton = root.querySelector('[data-upload-copy]');
    if (copyButton) copyButton.addEventListener('click', async () => {
      const json = JSON.stringify(params, null, 2);
      try {
        await navigator.clipboard.writeText(json);
        say('参数 JSON 已复制');
      } catch {
        say(json);
      }
    });

    applyParams();
    setPhase('idle');
  }

  initUploadCardApp();
})();
