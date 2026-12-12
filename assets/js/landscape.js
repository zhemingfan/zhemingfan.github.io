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

  // Use the same particle budget for each scene.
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
  let frame, lastDraw = 0;
  let width = 0, height = 0;
  let gl;

  // Render the same round particles when WebGL is unavailable. Each sample
  // uses the physical pixel centre and the same edge profile as the shader.
  function canvasRenderer(ctx) {
    const coverage = Float32Array.from({length:1025}, (_,i) =>
      1-smooth(clamp((sqrt(i/1024)*.5-.345)/.155)));
    // pixels and outgoing store one byte of opacity per pixel.
    let image, pixels, outgoing, lastPointer, direction;
    let scene = -1, lastTravel = 0;
    function paint(x,y,force,left,top,right,bottom) {
      const dots = scenes[current], sx = width/W, sy = height/H;
      for (let row=top; row<bottom; row++) {
        pixels.fill(0,row*width+left,row*width+right);
      }
      for (let i=0; i<dots.length; i+=5) {
        let u = dots[i], v = dots[i+1], d = dots[i+3]*scale;
        const alpha = dots[i+4];
        if (alpha <= 0) continue;
        // Keep mouse movement local to avoid repainting millions of pixels.
        if (force) {
          const dx = u-x, dy = v-y;
          const r2 = dx*dx+dy*dy;
          if (r2 < 160*160) {
            const local = (1-smooth(sqrt(r2)/160))*force;
            u += dx*local*.32;
            v += dy*local*.32;
            d *= 1+local*.35;
          }
        }
        const cx = u*sx-.5, cy = v*sy-.5, r = d*.5;
        const x0 = max(left,Math.ceil(cx-r)), x1 = min(right-1,floor(cx+r));
        if (x0 > x1) continue;
        const y0 = max(top,Math.ceil(cy-r)), y1 = min(bottom-1,floor(cy+r));
        const k = 1024/(r*r);
        for (let row=y0; row<=y1; row++) {
          const yy = (row-cy)*(row-cy);
          let p = row*width+x0;
          for (let col=x0; col<=x1; col++,p++) {
            const distance = ((col-cx)*(col-cx)+yy)*k;
            if (distance >= 1024) continue;
            pixels[p] += (255-pixels[p])*alpha*coverage[floor(distance)];
          }
        }
      }
    }
    // All points have one colour. During the sweep only their opacity changes.
    // Cache the two end states so we do not redraw 180,000 dots every frame.
    function sweep(progress) {
      const data = image.data;
      const extent = width*.22, travelled = progress*(width+extent*2);
      const tilt = width*.094;
      for (let row=0; row<height; row++) {
        const offset = direction*(row/height-.5)*tilt;
        const edge = travelled-extent*.5+offset;
        const stop = min(width,Math.ceil(edge));
        // Pixels behind the trailing edge already have their final opacity.
        const start = max(0,floor(lastTravel-1.5*extent+offset));
        let p = row*width+(direction===1 ? start : width-1-start);
        for (let col=start; col<stop; col++,p+=direction) {
          const t = min(1,(edge-col)/extent);
          data[4*p+3] = mix(outgoing[p],pixels[p],smooth(t));
        }
      }
      const start = max(0,floor(lastTravel-1.5*extent-tilt*.5));
      const stop = min(width,Math.ceil(travelled-.5*extent+tilt*.5));
      if (stop>start) ctx.putImageData(image,0,0,direction===1 ? start : width-stop,0,stop-start,height);
      lastTravel = travelled;
    }
    return {
      setScene(from) {
        direction = (from+1)%scenes.length === current ? 1 : -1;
      },
      draw(progress,x,y,force) {
        if (!image || image.width !== width || image.height !== height) {
          image = ctx.createImageData(width,height);
          pixels = new Uint8ClampedArray(width*height);
          for (let p=0; p<image.data.length; p+=4) {
            image.data[p] = 117;
            image.data[p+1] = 156;
            image.data[p+2] = 255;
          }
          outgoing = lastPointer = null;
          scene = -1;
        }
        const changed = scene !== current;
        if (changed) {
          if (scene >= 0 && progress < 1) {
            // Only read back a blend when the user interrupted another sweep.
            if (outgoing) {
              for (let i=0; i<pixels.length; i++) outgoing[i] = image.data[4*i+3];
            } else {
              outgoing = pixels;
              pixels = new Uint8ClampedArray(width*height);
            }
            lastTravel = 0;
          }
          paint(0,0,0,0,0,width,height);
          lastPointer = null;
          scene = current;
          // Start the timer after the first rasterization, even on a slow CPU.
          if (outgoing && progress < 1) {
            changedAt = performance.now();
            return;
          }
        }
        if (outgoing && progress < 1) {
          sweep(progress);
          return;
        }
        let left = 0, top = 0, right = width, bottom = height;
        if (!changed && !outgoing && (force || lastPointer)) {
          const oldX = lastPointer?.x ?? x, oldY = lastPointer?.y ?? y;
          left = max(0,floor((min(oldX,x)-170)*width/W));
          right = min(width,Math.ceil((max(oldX,x)+170)*width/W));
          top = max(0,floor((min(oldY,y)-170)*height/H));
          bottom = min(height,Math.ceil((max(oldY,y)+170)*height/H));
        }
        if (force || lastPointer) paint(x,y,force,left,top,right,bottom);
        lastPointer = force ? {x,y} : null;
        outgoing = null;
        for (let row=top; row<bottom; row++) {
          for (let p=row*width+left; p<row*width+right; p++) image.data[p*4+3] = pixels[p];
        }
        ctx.putImageData(image,0,0,left,top,right-left,bottom-top);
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
    attribute vec3 point;
    attribute vec2 ink;
    uniform float scale, progress, incoming, direction;
    uniform vec2 cursor;
    uniform float force;
    varying float alpha;
    void main(){
      vec3 pos = point;
      float visible = 1.;
      // Only move the narrow band where the two illustrations meet.
      if (progress < 1.) {
        float seed = fract(point.x*.413 + point.y*.73);
        float u = (point.x - .18*(point.y-375.)) / 1440.;
        float delay = clamp(.5 + direction*(u-.5) + .055*(seed-.5), 0., 1.);
        float reveal = smoothstep(0., .24, progress - .76*delay);
        visible = mix(1.-reveal, reveal, incoming);
        if (visible == 0.) {
          gl_Position = vec4(2.,2.,0.,1.);
          gl_PointSize = 1.;
          alpha = 0.;
          return;
        }
        pos.xy += (1.-visible)*vec2(direction*(incoming-.5)*32., (seed-.5)*24.);
      }
      vec2 delta = pos.xy - cursor;
      float local = 1.-smoothstep(0.,160.,length(delta));
      pos.xy += force * (delta * local * .32 + (cursor-vec2(800.,400.))*(pos.z-.38)*.027);
      gl_Position = vec4(pos.x/720.0-1.,1.-pos.y/375.,0.,1.);
      gl_PointSize = ink.x*scale*(1.+local*force*.35);
      alpha = ink.y*visible;
    }`;
  const fragment = `
    precision mediump float;
    varying float alpha;
    uniform vec3 color;
    void main(){
      float a = (1.0-smoothstep(.345,.5,length(gl_PointCoord-.5)))*alpha;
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
    for (const key of ['scale','progress','cursor','force','color','incoming','direction']) {
      uniforms[key] = gl.getUniformLocation(program,key);
    }
    const point = gl.getAttribLocation(program,'point');
    const ink = gl.getAttribLocation(program,'ink');
    gl.enableVertexAttribArray(point);
    gl.enableVertexAttribArray(ink);
    function layer(index, incoming) {
      if (!buffers[index]) {
        buffers[index] = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[index]);
        gl.bufferData(gl.ARRAY_BUFFER,scenes[index],gl.STATIC_DRAW);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[index]);
      }
      gl.vertexAttribPointer(point,3,gl.FLOAT,false,20,0);
      gl.vertexAttribPointer(ink,2,gl.FLOAT,false,20,12);
      gl.uniform1f(uniforms.incoming,incoming);
      gl.drawArrays(gl.POINTS,0,count);
    }
    let previous = current;
    return {
      setScene(from) {
        previous = from;
        gl.uniform1f(uniforms.direction,(from+1)%scenes.length === current ? 1 : -1);
      },
      draw(progress,x,y,force) {
        gl.viewport(0,0,width,height);
        gl.uniform1f(uniforms.scale,scale);
        gl.uniform1f(uniforms.progress,progress);
        gl.uniform2f(uniforms.cursor,x,y);
        gl.uniform1f(uniforms.force,force);
        gl.uniform3fv(uniforms.color,[.46,.61,1.]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (progress < 1) layer(previous,0);
        layer(current,1);
      }
    };
  }

  const cursor = {x:800,y:400,force:0};
  const target = {...cursor};
  let renderer;
  let changedAt = -Infinity;
  function setup() {
    try {
      gl = canvas.getContext('webgl', {alpha:true, antialias:false});
      renderer = gl && gpuRenderer();
    } catch {
      renderer = null;
    }
    if (!renderer) useCanvas2D();
  }
  // A lost graphics context must not leave the page blank.
  function useCanvas2D() {
    cancelAnimationFrame(frame);
    frame = null;
    observer.disconnect();
    const fallback = canvas.cloneNode();
    canvas.replaceWith(fallback);
    canvas = fallback;
    renderer = canvasRenderer(canvas.getContext('2d'));
    changedAt = -Infinity;
    width = height = 0;
    observer.observe(canvas);
  }
  function draw() {
    frame = null;
    if (!width || !canvas.clientWidth) return;
    const now = performance.now();
    const progress = reduced.matches ? 1 : clamp((now-changedAt)/720);
    // Keep the same response time even on slower or high-refresh displays.
    const follow = 1 - Math.exp(-min(now-lastDraw,64)/85);
    lastDraw = now;
    let moving = false;
    for (const key of ['x','y','force']) {
      const delta = target[key]-cursor[key];
      if (abs(delta) < (key === 'force' ? .002 : .25) || reduced.matches) cursor[key] = target[key];
      else {
        cursor[key] += delta*follow;
        moving = true;
      }
    }
    renderer.draw(progress,cursor.x,cursor.y,reduced.matches ? 0 : cursor.force);
    if (progress < 1 || moving) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Supersample 1x displays. Preserve native phone and desktop detail while
    // keeping oversized canvases below 12 megapixels and 6144px on either axis.
    const dpr = min(max(2,devicePixelRatio), sqrt(12000000/(rect.width*rect.height)),
      6144/max(rect.width,rect.height));
    const w = Math.round(rect.width*dpr), h = Math.round(rect.height*dpr);
    if (width !== w || height !== h) {
      width = canvas.width = w;
      height = canvas.height = h;
      scale = max(.54*dpr,width/W);
    }
    cancelAnimationFrame(frame);
    draw();
  }
  const observer = new ResizeObserver(resize);
  canvas.addEventListener('webglcontextlost', useCanvas2D, {once:true});
  setup();
  observer.observe(canvas);
  function watchDensity() {
    matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
      watchDensity();
      resize();
    },{once:true});
  }
  watchDensity();
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', e => {
    if (!canvas.clientWidth || e.pointerType === 'touch' || reduced.matches) return;
    if (e.target.closest('.controls, .print-controls')) {
      if (target.force) { target.force = 0; schedule(); }
      return;
    }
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
    renderer.setScene(previous);
    changedAt = performance.now();
    schedule();
  }
  return {selectScene, capture(ctx) {
    // Saving during a transition should still give a clean, complete scene.
    if (!width) resize();
    renderer.draw(1,800,400,0);
    const r = canvas.getBoundingClientRect(), h = hero.getBoundingClientRect();
    ctx.drawImage(canvas, r.left-h.left, r.top-h.top, r.width, r.height);
    schedule();
  }};
}

// A still ribbon of points along the foot of the About page.
(() => {
  const tide = document.getElementById('tide');
  function paint() {
    const w = tide.clientWidth, h = tide.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(3, devicePixelRatio);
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
    const scale = Math.min(Math.max(2,devicePixelRatio),3600/hero.clientWidth,3600/hero.clientHeight);
    file.width = Math.round(hero.clientWidth*scale);
    file.height = Math.round(hero.clientHeight*scale);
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
