// Only generate the point cloud when its first scene is selected.
function initLandscape() {
  'use strict';
  let canvas = document.getElementById('landscape');
  const W = 1440, H = 750;
  const { min, max, abs, sin, cos, PI, sqrt, floor } = Math;
  const clamp = n => min(1, max(0, n));
  const smooth = x => x*x*(3 - 2*x);
  const mix = (a,b,t) => a + (b-a)*t;
  function randomStream(seed) {
    return () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const random = randomStream(824);
  const field = Float32Array.from({length:65536}, random);
  function noise(x,y) {
    const i = floor(x), j = floor(y);
    const a = (i & 255) + ((j & 255) << 8);
    const b = ((i+1) & 255) + ((j & 255) << 8);
    const s = smooth(x-i), t = smooth(y-j);
    return mix(mix(field[a],field[b],s),mix(field[(a+256)&65535],field[(b+256)&65535],s),t);
  }

  function elevation(x,z) {
    let a = x + 80*noise(x*.006,z*.005) - 30;
    let b = z + 67*noise(x*.008,z*.006) - 25;
    const cone = (u,v,k,h) => h - sqrt((a-u)*(a-u)+(b-v)*(b-v))*k;
    let h = max(
      cone(1140,330,1.27,452), cone(1030,316,1.24,382), cone(976,335,1.05,330),
      cone(1237,298,1.16,365),cone(1290,325,1.28,326),
      cone(1380,269,1.2,218), cone(1550,300,.92,390),
      cone(864,404,1.04,242), cone(739,341,.99,151),
      cone(1510,595,.71,321), cone(1180,735,.49,202),
      cone(550,740,.6,238), cone(276,750,.6,165),
      7+76*sin(x*.005+z*.004)
    );
    let u = (a - b*.45 + .47*abs(a-1110)*sin(b*.005)) * .0078, v = b*.0044;
    let weight = 117;
    for(let i=0;i<6;i++) {
      const ridge = 1-abs(2*noise(u,v)-1);
      h += (ridge-.63)*weight;
      const tmp = u;
      u = u*1.96 + v*.58 + 12.8;
      v = v*1.96 - tmp*.58;
      weight *= .495;
    }
    const t = smooth(clamp((x-385)/585));
    return h*(.52+t*.48)-(1-t)*188;
  }
  function mountain() {
    const dots = [];
    const step = 1.7;
    const skyline = new Float32Array(1700).fill(2000);
    const prev = new Float32Array(1700);
    for (let z = 1120; z >= 0; z -= 1.3) {
      let last = 0;
      for (let i=0; i<1640/step; i++) {
        const x = i*step-100;
        if (z>750 && x<340) continue;
        const h = elevation(x,z);
        const y = 527+z*.345 - h;
        const dx = (h-last)/step, dz = (h-prev[i])/1.3;
        last = prev[i] = h;
        if (y > H+24 || y > skyline[i]+1) continue;
        skyline[i] = min(skyline[i], y);
        const light = (dx*.92 + .39 - dz*.18) / sqrt(dx*dx+dz*dz+1);
        const shadow = smooth(clamp(.6 - light*.64));
        const mist = 1 - .82*smooth(clamp((y - 350)/389))*(1-smooth(clamp((z-490)/155)));
        const contrast = mist * (.55+.45*smooth(clamp((x-300)/490)));
        let alpha = (.145 + shadow*.88) * contrast;
        const spread = .55 + 48*Math.pow(random(),25);
        const size = (1.19 + random()*1.43) * (1.01+z/1480);
        dots.push(x+(random()-.5)*spread, y+(random()-.5)*spread, z/1000, size, alpha*(.72+random()*.5));
      }
    }
    for(let i = 0;i<1640/step;i++){
      const x = i*step-100;
      const hill = 709-347*smooth(clamp((x-406)/422)) + 18*sin(x*.019) - 127*smooth(clamp((x-1160)/220));
      const top = hill + 125*(noise(x*.012,10)-.5)+39*(noise(x*.037,38)-.5)+16*(noise(x*.082,76)-.5);
      for(let y=top;y<min(skyline[i],top+210);y+=1.6) {
        const k = 1-(y-top)/210;
        dots.push(x+random()*2,y+random()*3,.05,1.1+1.3*random(),(.11+.26*random())*k*k*smooth(clamp((x-365)/345)));
      }
    }
    for (let i=0;i<3150;i++) {
      const x = random()*1240+260;
      const y = 70 + random()*680;
      const amount = 1 - smooth(clamp((skyline[floor((x+100)/step)]-y)/291));
      if (x+y>1155 && amount>0) dots.push(x,y,random(),1.1+random()*2,min(.7,amount)*random()*smooth(clamp((y-72)/138)));
    }
    return new Float32Array(dots);
  }

  // Reuse the same point count so every dot has somewhere to go on a scene change.
  function helix(count) {
    const data = new Float32Array(count*5);
    const rand = randomStream(772);
    for (let i=0;i<data.length;i+=5) {
      const rung = rand() < .26;
      const t = rung ? floor(rand()*48)/48 : rand();
      const angle = t*PI*4.25 - .85;
      const radius = 86 + 92*t;
      const r = rung ? (rand()*2-1)*radius : (rand()<.5 ? -1 : 1)*radius;
      const a = rand()*PI*2;
      const width = (rung ? 7 : 15+18*t) * sqrt(rand()) + Math.pow(rand(),25)*100;
      const depth = r*sin(angle) / radius;
      const across = r*cos(angle) + width*cos(a);
      const x = 320 + t*1340;
      const y = 888 - 620*t - 112*t*t;
      const k = smooth(clamp((t-.02)/.41))*(.6+.4*depth);
      data[i] = x + .51*across + width*sin(a);
      data[i+1] = y + .85*across - width*sin(a)*.55;
      data[i+2] = depth*.42+.5;
      data[i+3] = (1.2+rand()*1.6)*(1+.24*depth);
      data[i+4] = k*(.4+.8*rand());
    }
    return data;
  }

  function waves(count) {
    const data = new Float32Array(count*5);
    const rand = randomStream(48);
    const rows = 250;
    for (let i=0;i<data.length;i+=5) {
      const t = floor(i/5%rows)/rows;
      const x = 1580 * i/data.length - 70;
      const rise = smooth(clamp((x-425)/655));
      const crest = 105 + 205*sin((x-92)*.0056+t*5+1.74) + 73*sin((x-92)*.009+t*2.7);
      const ripple = sin(t*31.4 + x*.003)*14;
      const y = 726 + 61*sin(x*.006 + t*5) + ripple - rise*crest + (t-.54)*(140+290*rise);
      const scatter = 1+42*Math.pow(rand(),18);
      data[i] = x + (rand()-.5)*scatter;
      data[i+1] = y + (rand()-.5)*scatter;
      data[i+2] = t;
      data[i+3] = 1.2+t*1.55+rand()*.55;
      data[i+4] = (.15+t*.5+rand()*.23)*(.38+.62*rise);
    }
    return data;
  }

  const terrain = mountain();
  const count = terrain.length/5;
  const scenes = [terrain, null, null];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let scale;
  let frame;
  let width, height;
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false});

  // WebGL is optional. A single static canvas draw also works with hardware
  // acceleration disabled, including when switching illustrations.
  function flatRenderer(ctx) {
    return {
      draw() {
        const dots = scenes[current];
        ctx.clearRect(0,0,width,height);
        ctx.fillStyle = '#759aff';
        for(let i=0;i<dots.length;i+=5) {
          ctx.globalAlpha = clamp(dots[i+4]);
          const d = dots[i+3]*scale*.78;
          ctx.fillRect(dots[i]*width/W-d/2, dots[i+1]*height/H-d/2, d,d);
        }
      }
    };
  }

  function shader(type,src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  const vertex = `
    attribute vec3 start, end;
    attribute vec2 startInk, endInk;
    uniform float scale, progress;
    uniform vec2 cursor;
    uniform float force;
    varying float alpha;
    void main(){
      float seed = fract(start.x*.413 + start.y*.73);
      float t = smoothstep(0.,.78,progress-.21*seed);
      vec3 pos = mix(start,end,t);
      vec2 ink = mix(startInk,endInk,t);
      float air = 4.*t*(1.-t);
      pos.xy += air*vec2(130.*(seed-.5), 160.*(fract(seed*47.)-.8));
      vec2 delta = pos.xy - cursor;
      float local = 1.-smoothstep(0.,160.,length(delta));
      pos.xy += force * (delta * local * .32 + (cursor-vec2(800.,400.))*(pos.z-.38)*.027);
      gl_Position = vec4(pos.x/720.0-1.,1.-pos.y/375.,0.,1.);
      gl_PointSize = ink.x*scale*(1.+local*force*.35);
      alpha = ink.y*(1.-.26*air);
    }`;
  const fragment = `
    precision mediump float;
    varying float alpha;
    uniform vec3 color;
    void main(){
      float a = (1.0-smoothstep(.29,.5,length(gl_PointCoord-.5)))*alpha;
      gl_FragColor=vec4(color,a);
    }`;

  function gpuRenderer() {
    const program = gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const buffers = {};
    const uniforms = {};
    for (const key of ['scale','progress','cursor','force','color']) {
      uniforms[key] = gl.getUniformLocation(program,key);
    }
    function bind(key, index) {
      if (!buffers[index]) {
        buffers[index] = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[index]);
        gl.bufferData(gl.ARRAY_BUFFER,scenes[index],gl.STATIC_DRAW);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[index]);
      }
      for (const [name,size,offset] of [[key,3,0],[key+'Ink',2,12]]) {
        const loc = gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset);
      }
    }
    bind('start',current);
    bind('end',current);
    return {
      setScene(previous) {
        bind('start',previous);
        bind('end',current);
      },
      draw(progress,x,y,force) {
        gl.viewport(0,0,width,height);
        gl.uniform1f(uniforms.scale,scale);
        gl.uniform1f(uniforms.progress,progress);
        gl.uniform2f(uniforms.cursor,x,y);
        gl.uniform1f(uniforms.force,force);
        gl.uniform3fv(uniforms.color,[.46,.61,1.]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS,0,count);
      }
    };
  }

  const cursor = {x:800,y:400,force:0};
  const target = {...cursor};
  let renderer;
  let changedAt = -Infinity;
  function setup() {
    try {
      renderer = gl && gpuRenderer();
    } catch {
      renderer = null;
    }
    if (!renderer) {
      const fallback = canvas.cloneNode();
      canvas.replaceWith(fallback);
      canvas = fallback;
      renderer = flatRenderer(canvas.getContext('2d'));
    }
    resize();
  }
  function draw() {
    frame = null;
    if (!canvas.clientWidth) return;
    const progress = reduced.matches ? 1 : clamp((performance.now()-changedAt)/1100);
    let moving = false;
    for (const key of ['x','y','force']) {
      const delta = target[key]-cursor[key];
      if (abs(delta) < .001 || reduced.matches) cursor[key] = target[key];
      else {
        cursor[key] += delta*.16;
        moving = true;
      }
    }
    renderer.draw(progress,cursor.x,cursor.y,reduced.matches ? 0 : cursor.force);
    if (renderer.setScene && (progress < 1 || moving)) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (!canvas.clientWidth) return;
    const dpr = min(2, max(1.5,devicePixelRatio), 3600/canvas.clientWidth);
    width = canvas.width = Math.round(canvas.clientWidth*dpr);
    height = canvas.height = Math.round(canvas.clientHeight*dpr);
    scale = dpr*max(.54,canvas.clientWidth/W);
    draw();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(frame); });
  canvas.addEventListener('webglcontextrestored', setup);
  setup();
  new ResizeObserver(resize).observe(canvas);
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', e => {
    if (!canvas.clientWidth || !renderer.setScene || e.pointerType === 'touch' || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    target.x = W*(e.clientX-rect.left)/rect.width;
    target.y = H*(e.clientY-rect.top)/rect.height;
    target.force = 1;
    schedule();
  });
  hero.addEventListener('pointerleave', () => {
    if (target.force) { target.force = 0; schedule(); }
  });
  function selectScene(index) {
    if (index===current) return;
    const previous = current;
    current = index;
    if (!scenes[index]) scenes[index] = index===1 ? helix(count) : waves(count);
    renderer.setScene?.(previous);
    changedAt = performance.now();
    schedule();
  }
  return {selectScene, capture(ctx) {
    // Read WebGL while the frame is still available, before compositing.
    cancelAnimationFrame(frame);
    draw();
    const r = canvas.getBoundingClientRect(), h = hero.getBoundingClientRect();
    ctx.drawImage(canvas, r.left-h.left, r.top-h.top, r.width, r.height);
  }};
}

// A still ribbon of points along the foot of the About page.
(() => {
  const tide = document.getElementById('tide');
  function paint() {
    const w = tide.clientWidth, h = tide.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(2, devicePixelRatio);
    tide.width = w * scale;
    tide.height = h * scale;
    const ctx = tide.getContext('2d');
    ctx.scale(scale,scale);
    ctx.fillStyle = getComputedStyle(tide).getPropertyValue('--blue');
    const lines = Math.ceil(h/3);
    for (let i=0; i<lines; i++) {
      const t = i/lines;
      ctx.globalAlpha = .26 + .24*t;
      for (let x=0; x<w; x+=3) {
        const u = x/w;
        const y = .55 + .47*t - .28*Math.cos(5.8*u + .2 + 1.8*t)
          - .13*Math.sin(10*u + .9 - 2.5*t) + .08*Math.sin(16*u - 4*t);
        ctx.fillRect(x+.3*Math.sin(i/9),y*h,1.2,1.2);
      }
    }
  }
  new ResizeObserver(paint).observe(tide);
})();

// Defer the point cloud when opening a deep link to another page.
(() => {
  const hero = document.getElementById('home');
  const expand = hero.querySelector('.expand');
  const tools = hero.querySelector('.print-controls');
  const title = hero.querySelector('.scene-title');
  const names = [title.textContent, 'Double helix', 'Waves'];
  let index = 0;
  let points;

  function choose(step) {
    index = (index + step + names.length) % names.length;
    title.textContent = names[index];
    points.selectScene(index);
  }

  function view(on) {
    hero.classList.toggle('print-view', on);
    tools.hidden = !on;
    expand.setAttribute('aria-label', on ? 'Return to portfolio' : 'View artwork');
    expand.querySelector('use').setAttribute('href', on ? '#shrink' : '#expand');
    if (!hero.hidden) expand.focus({preventScroll:true});
  }

  function onPageChange() {
    if (!hero.hidden) points ||= initLandscape();
    else if (!tools.hidden) view(false);
  }
  onPageChange();
  new MutationObserver(onPageChange).observe(hero,{attributeFilter:['hidden']});
  hero.querySelector('.previous').addEventListener('click',()=>choose(-1));
  hero.querySelector('.next').addEventListener('click',()=>choose(1));
  expand.addEventListener('click',()=>view(tools.hidden));
  document.addEventListener('keydown',e=>{
    if (tools.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') view(false);
    if (e.key === 'ArrowRight') choose(1);
    if (e.key === 'ArrowLeft') choose(-1);
  });

  hero.querySelector('.save').addEventListener('click',()=>{
    const file = document.createElement('canvas');
    const scale = Math.min(2,3600/hero.clientWidth);
    file.width = hero.clientWidth*scale;
    file.height = hero.clientHeight*scale;
    const ctx = file.getContext('2d');
    ctx.fillStyle = getComputedStyle(hero).backgroundColor;
    ctx.fillRect(0,0,file.width,file.height);
    ctx.scale(scale,scale);
    points.capture(ctx);
    const filename = names[index].toLowerCase().replaceAll(' ','-')+'.png';
    file.toBlob(blob=>{
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    });
  });
})();
