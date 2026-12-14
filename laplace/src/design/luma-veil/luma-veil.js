const defaultParams = {
  speed: 0.76,
  noiseScale: 2.3,
  waveScale: 5.8,
  veilWidth: 0.46,
  warp: 23,
  spacing: 7.8,
  minRadius: 0.075,
  maxRadius: 0.30,
  colorSpread: 0.037,
  saturation: 0.86,
  brightness: 0.78,
  contrast: 1.62,
  fog: 0.24,
  highlight: 0.22,
  chroma: 0.014,
  flowAngle: 35,
  latticeAngle: 8,
  resolutionScale: 1.35,
  hueShift: 0
};

const controlSections = [
  ['光场流动', [
    ['speed', '流动速度', 0.15, 2.2, 0.01],
    ['noiseScale', '噪声尺度', 0.8, 4.5, 0.01],
    ['waveScale', '丝缎频率', 2.0, 9.0, 0.01],
    ['veilWidth', '面纱宽度', 0.18, 0.9, 0.01],
    ['flowAngle', '流动角度', -30, 90, 0.5],
    ['contrast', '明暗对比', 0.6, 2.6, 0.01]
  ]],
  ['半调点阵', [
    ['spacing', '点距', 5.0, 12.0, 0.05],
    ['minRadius', '暗处半径', 0.03, 0.2, 0.005],
    ['maxRadius', '亮处半径', 0.18, 0.43, 0.005],
    ['warp', '流体扭曲', 0, 28, 0.1],
    ['latticeAngle', '点阵角度', -25, 25, 0.1],
    ['resolutionScale', '渲染精度', 0.75, 2.2, 0.05],
    ['chroma', '色散偏移', 0, 0.03, 0.0005]
  ]],
  ['颜色与曝光', [
    ['colorSpread', '色彩变化', 0.005, 0.12, 0.001],
    ['hueShift', '色相偏移', 0, 1, 0.005],
    ['saturation', '色彩饱和度', 0, 1, 0.01],
    ['brightness', '点阵亮度', 0.2, 1.5, 0.01],
    ['fog', '雾光强度', 0, 0.5, 0.005],
    ['highlight', '丝缎高光', 0, 1, 0.01]
  ]]
];

const params = { ...defaultParams };
window.lumaVeilParams = params;

class LumaVeilLoader extends HTMLElement {
  static observedAttributes = ['data-phase'];

  connectedCallback() {
    this.canvas = document.createElement('canvas');
    this.appendChild(this.canvas);
    this.gl = this.canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.phase = this.getAttribute('data-phase') || 'loading';
    this.phaseStarted = performance.now();
    this.start();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
  }

  attributeChangedCallback() {
    this.setPhase(this.getAttribute('data-phase') || 'loading');
  }

  setPhase(phase) {
    if (phase === this.phase) return;
    this.phase = phase;
    this.phaseStarted = performance.now();
  }

  start() {
    if (!this.gl) return this.fallback2d();
    const gl = this.gl;
    const vertex = `#version 300 es
      in vec2 position;
      void main(){ gl_Position = vec4(position,0.,1.); }
    `;
    const fragment = `#version 300 es
      precision highp float;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uPhase;
      uniform float uPhaseTime;
      uniform float uSpeed;
      uniform float uNoiseScale;
      uniform float uWaveScale;
      uniform float uVeilWidth;
      uniform float uWarp;
      uniform float uSpacing;
      uniform float uMinRadius;
      uniform float uMaxRadius;
      uniform float uColorSpread;
      uniform float uSaturation;
      uniform float uBrightness;
      uniform float uContrast;
      uniform float uFog;
      uniform float uHighlight;
      uniform float uChroma;
      uniform float uFlowAngle;
      uniform float uLatticeAngle;
      uniform float uHueShift;
      out vec4 outColor;

      float hash(vec2 p){
        p = fract(p*vec2(123.34,456.21));
        p += dot(p,p+45.32);
        return fract(p.x*p.y);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
      }
      float fbm(vec2 p){
        float v=0., amp=.5;
        for(int i=0;i<3;i++){
          v += noise(p)*amp;
          p = mat2(1.62,1.18,-1.18,1.62)*p + 17.7;
          amp *= .52;
        }
        return v;
      }

      float veil(vec2 uv, float t, float chroma, float n){
        vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);
        float angle=radians(uFlowAngle)+.24*sin(t*.17)+chroma*.025;
        vec2 normal=vec2(cos(angle),sin(angle));
        float d=dot(p,normal);

        float curtainWave=sin(d*1.28-t*.34+n*1.9);
        float curtain=smoothstep(-.18,.68,curtainWave);
        float silkA=pow(.5+.5*sin(d*uWaveScale-t*1.05+n*3.7+chroma*.16),1.55);
        float silkB=pow(.5+.5*sin((p.x*1.35-p.y*.72)*uWaveScale*.62+t*.72-n*2.6-chroma*.12),1.8);
        float ribbon=silkA*.68+silkB*.32;

        float bandCenter=.44*sin(t*.27)+.18*cos(t*.19);
        float band=exp(-pow((d-bandCenter)/(uVeilWidth*.72),2.));
        float filament=exp(-pow(abs(sin(d*uWaveScale*.53-t*.48+n*2.2)),1.7));
        float field=curtain*(ribbon*.62+band*.42+filament*.12);
        return clamp(field,0.,1.28);
      }

      vec3 broadTint(float x){
        return .54+.46*cos(6.28318*(x+vec3(0.,.33,.67)));
      }

      void main(){
        vec2 uv=gl_FragCoord.xy/uResolution.xy;
        float aspect=uResolution.x/uResolution.y;
        vec2 centered=(uv-.5)*vec2(aspect,1.);
        float t=uTime*uSpeed;

        float transition=uPhase==1.?clamp(uPhaseTime/1.05,0.,1.):0.;
        float complete=uPhase==2.?1.:0.;
        float master=1.-smoothstep(.05,1.,transition)-complete;
        if(master<=.001){ outColor=vec4(0.); return; }

        float fieldNoise=fbm(centered*uNoiseScale+vec2(t*.16,-t*.1));
        float f0=veil(uv,t,0.,fieldNoise);
        float f1=veil(uv+vec2(uChroma,uChroma*.35),t,1.,fieldNoise);
        float f2=veil(uv-vec2(uChroma*.85,uChroma*.55),t,-1.,fieldNoise);
        f0=pow(f0,uContrast);
        f1=pow(max(f1,0.),uContrast);
        f2=pow(max(f2,0.),uContrast);
        vec2 grad=vec2(f1-f0,f2-f0)*28.;

        float dpr=max(1.,uResolution.y/708.);
        float spacing=uSpacing*dpr;
        vec2 pixel=gl_FragCoord.xy;
        vec2 warp=vec2(
          sin(centered.y*4.1+fieldNoise*5.6+t*.66),
          cos(centered.x*3.6-fieldNoise*4.8-t*.57)
        )*uWarp*dpr + grad*3.8*dpr;
        float curl=sin((centered.x+centered.y)*3.5+fieldNoise*4.4+t*.5);
        warp+=vec2(-centered.y,centered.x)*curl*uWarp*.75*dpr;

        vec2 latticeP=pixel-uResolution.xy*.5;
        float latticeRadians=radians(uLatticeAngle);
        float latticeCos=cos(latticeRadians);
        float latticeSin=sin(latticeRadians);
        latticeP=mat2(latticeCos,-latticeSin,latticeSin,latticeCos)*latticeP+uResolution.xy*.5;
        vec2 q=(latticeP+warp)/spacing;
        vec2 cell=fract(q)-.5;
        float radius=mix(uMinRadius,uMaxRadius,pow(clamp(f0,0.,1.),1.22))*spacing;
        float dotShape=1.-smoothstep(radius*.7,radius,length(cell*spacing));
        float fineSparkle=.87+.13*noise(q*.32+t*.35);

        float colorPhase=q.x*uColorSpread+q.y*uColorSpread*1.08+fieldNoise*.56+f0*.18+t*.018+uHueShift;
        vec3 pureHue=.5+.5*cos(6.28318*(colorPhase+vec3(0.,.33,.67)));
        float hueLuma=dot(pureHue,vec3(.3333));
        vec3 hue=mix(vec3(hueLuma),pureHue,uSaturation);
        float optical=pow(clamp(f0,0.,1.),1.55);
        vec3 ink=mix(hue,vec3(.88),.035+pow(f0,2.7)*uHighlight*.32);
        vec3 spectral=vec3(f1,f0,f2);
        float dotEnergy=(.07+.93*optical)*uBrightness;
        vec3 dotColor=dotShape*ink*(dotEnergy+spectral*.045)*fineSparkle;

        float smoke=fbm(centered*(uNoiseScale*1.35)-vec2(t*.06,t*.04));
        vec3 base=vec3(.021,.022,.026)+smoke*vec3(.022,.023,.027);
        vec3 fogHue=broadTint(f0*.48+uv.x*.12-uv.y*.1+t*.018);
        vec3 broad=fogHue*pow(f0,1.8)*uFog*.32+vec3(.58,.6,.58)*pow(f0,2.45)*uFog;
        float sheen=pow(f0,3.4)*uHighlight*.16;
        broad += fogHue*sheen;

        float vignette=smoothstep(.98,.28,length(centered*vec2(.76,1.)));
        float edge=smoothstep(1.05,.7,abs(centered.x)*1.12+abs(centered.y)*.9);
        float reveal=smoothstep(.16,.9,transition+(uv.x*.22-uv.y*.08));
        float localMaster=master*(1.-reveal*.82);

        vec3 color=base+broad+dotColor;
        color*= (.4+.6*vignette)*edge;
        color*=localMaster;
        outColor=vec4(color,1.);
      }
    `;

    const compile=(type,src)=>{
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);

    this.uniforms={};
    ['resolution','time','phase','phaseTime','speed','noiseScale','waveScale','veilWidth','warp','spacing','minRadius','maxRadius','colorSpread','saturation','brightness','contrast','fog','highlight','chroma','flowAngle','latticeAngle','hueShift'].forEach(name=>{
      const uniformName='u'+name.charAt(0).toUpperCase()+name.slice(1);
      this.uniforms[name]=gl.getUniformLocation(program,uniformName);
    });

    this.resize();
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(this);
    const tick=now=>{
      this.render(now);
      this.raf=requestAnimationFrame(tick);
    };
    this.raf=requestAnimationFrame(tick);
  }

  resize() {
    const rect=this.getBoundingClientRect();
    const dpr=Math.min(2.8,(window.devicePixelRatio||1)*(params.resolutionScale||1.35));
    const width=Math.max(1,Math.round(rect.width*dpr));
    const height=Math.max(1,Math.round(rect.height*dpr));
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.canvas.width=width;
      this.canvas.height=height;
      this.gl.viewport(0,0,width,height);
    }
  }

  render(now) {
    const gl=this.gl;
    const phaseNumber=this.phase==='transitioning'?1:this.phase==='complete'?2:0;
    gl.uniform2f(this.uniforms.resolution,this.canvas.width,this.canvas.height);
    gl.uniform1f(this.uniforms.time,now/1000);
    gl.uniform1f(this.uniforms.phase,phaseNumber);
    gl.uniform1f(this.uniforms.phaseTime,(now-this.phaseStarted)/1000);
    for(const key of Object.keys(params)) if(this.uniforms[key]) gl.uniform1f(this.uniforms[key],params[key]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(this.phase==='complete') this.style.opacity='0';
    else if(this.phase==='transitioning') this.style.opacity=String(Math.max(0,1-(now-this.phaseStarted)/1050));
    else this.style.opacity='1';
  }

  fallback2d() {
    const ctx=this.canvas.getContext('2d');
    const draw=now=>{
      const rect=this.getBoundingClientRect();
      const dpr=Math.min(2,devicePixelRatio||1);
      this.canvas.width=rect.width*dpr;
      this.canvas.height=rect.height*dpr;
      ctx.fillStyle='#070709';
      ctx.fillRect(0,0,this.canvas.width,this.canvas.height);
      const step=params.spacing*dpr;
      for(let y=0;y<this.canvas.height;y+=step){
        for(let x=0;x<this.canvas.width;x+=step){
          const wave=Math.sin(x*.009-y*.013+now*.0008*params.speed)*.5+.5;
          const light=Math.max(0,wave-.22)*params.brightness;
          const hue=(x*.021+y*.013+now*.00002)%1;
          ctx.fillStyle=`hsl(${hue*360} 70% ${18+light*42}%)`;
          ctx.globalAlpha=.08+light*.72;
          ctx.beginPath();
          ctx.arc(x+Math.sin(y*.018+now*.0008)*params.warp*dpr,y,(params.minRadius+light*params.maxRadius)*step*.48,0,7);
          ctx.fill();
        }
      }
      ctx.globalAlpha=1;
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }
}
customElements.define('luma-veil-loader',LumaVeilLoader);

function initLumaVeilApp(){
  const root=document.querySelector('[data-luma-app]');
  if(!root) return;
  const holder=root.querySelector('[data-luma-stage]');
  const loader=holder&&holder.querySelector('luma-veil-loader');
  if(!holder||!loader) return;
  const phaseButtons=[...root.querySelectorAll('[data-luma-phase]')];
  let transitionTimer;
  function setPhase(phase){
    clearTimeout(transitionTimer);
    holder.dataset.phase=phase;
    loader.setPhase(phase);
    phaseButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lumaPhase===phase)));
    if(phase==='transitioning') transitionTimer=setTimeout(()=>setPhase('complete'),1120);
  }
  phaseButtons.forEach(button=>button.addEventListener('click',()=>setPhase(button.dataset.lumaPhase)));

  let cycling=false,timer;
  const cycle=root.querySelector('[data-luma-cycle]');
  if(cycle) cycle.addEventListener('click',()=>{
    cycling=!cycling;
    cycle.setAttribute('aria-pressed',String(cycling));
    clearTimeout(timer);
    if(!cycling)return;
    const sequence=['loading','transitioning','complete'];
    let index=0;
    const step=()=>{
      if(!cycling)return;
      setPhase(sequence[index%sequence.length]);
      index++;
      timer=setTimeout(step,index%3===1?2300:1450);
    };
    step();
  });

  const controlsRoot=root.querySelector('[data-luma-controls]');
  if(!controlsRoot) return;
  const inputs={};
  for(const [sectionTitle,controls] of controlSections){
    const section=document.createElement('section');
    section.className='luma-section';
    const title=document.createElement('div');
    title.className='luma-section-title mono';
    title.textContent=sectionTitle;
    section.appendChild(title);
    for(const [key,label,min,max,step] of controls){
      const row=document.createElement('div');
      row.className='luma-control';
      const labelEl=document.createElement('label');
      labelEl.htmlFor=`control-${key}`;
      labelEl.textContent=label;
      const output=document.createElement('output');
      output.value=params[key].toFixed(step<0.01?3:step<0.1?2:1);
      const input=document.createElement('input');
      input.id=`control-${key}`;
      input.type='range';
      input.min=min;
      input.max=max;
      input.step=step;
      input.value=params[key];
      input.addEventListener('input',()=>{
        params[key]=Number(input.value);
        output.value=params[key].toFixed(step<0.01?3:step<0.1?2:1);
        if(key==='resolutionScale') loader.resize();
      });
      inputs[key]={input,output,step};
      row.append(labelEl,output,input);
      section.appendChild(row);
    }
    controlsRoot.appendChild(section);
  }

  const state=root.querySelector('[data-luma-state]');
  function say(message){ if(state) state.textContent=message; }
  function syncPanel(){
    for(const [key,control] of Object.entries(inputs)){
      control.input.value=params[key];
      control.output.value=Number(params[key]).toFixed(control.step<0.01?3:control.step<0.1?2:1);
    }
    loader.resize();
  }
  const reset=root.querySelector('[data-luma-reset]');
  if(reset) reset.addEventListener('click',()=>{
    Object.assign(params,defaultParams);
    syncPanel();
    say('已重置默认参数');
  });
  const preset=root.querySelector('[data-luma-preset]');
  if(preset) preset.addEventListener('click',()=>{
    Object.assign(params,{
      speed:.76,noiseScale:2.3,waveScale:5.8,veilWidth:.46,warp:23,spacing:7.8,
      minRadius:.075,maxRadius:.30,colorSpread:.037,saturation:.86,brightness:.78,
      contrast:1.62,fog:.24,highlight:.22,chroma:.014,flowAngle:35,latticeAngle:8,resolutionScale:1.35,hueShift:0
    });
    syncPanel();
    say('已应用参考视频预设');
  });
  const copy=root.querySelector('[data-luma-copy]');
  if(copy) copy.addEventListener('click',async()=>{
    const json=JSON.stringify(params,null,2);
    try{
      await navigator.clipboard.writeText(json);
      say('参数 JSON 已复制');
    }catch{
      say(json);
    }
  });
}
initLumaVeilApp();
