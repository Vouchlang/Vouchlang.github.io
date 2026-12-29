// Modern only: light / dark as a portal. Light is a world inside a ring of fire: it
// opens out of the theme button, and for dark it is drawn back into it like an eclipse.
// main.js (melt) changes the page and this file moves the ring: the page inside it is a
// round clip on the browser's own picture of the page, and the fire, the sparks and the
// small rocks are drawn here on one canvas. Without WebGL the page simply melts.
(() => {
  const root = document.documentElement, btn = document.getElementById('themeBtn');
  if (root.dataset.look === 'minimal' || !btn || !root.classList.contains('has-scene')) return;
  const TIME = 1150, SPARKS = 620, TAIL = 5, ROCKS = 26;
  let gl = null, canvas = null, fire, dots, raf = 0, moves = [], W = 0, H = 0, S = 1;

  const HEAD = 'precision highp float; uniform vec2 uC,uV; uniform float uR,uT,uP,uS;';
  const FIRE = `${HEAD}
    void main(){
      vec2 d=gl_FragCoord.xy-uC; float r=length(d), x=(r-uR)/uS;
      if(x>190.||x<-120.) discard;
      float a=atan(d.y,d.x);
      float w=5.*sin(a*13.+uT*5.)+4.*sin(a*29.-uT*7.)+2.2*sin(a*71.+uT*11.);
      float run=.6+.4*sin(a*11.-uT*6.)*sin(a*5.+uT*3.);
      float core=exp(-abs(x-w*.35)/2.4)+.75*exp(-abs(x-w-5.)/1.5)+.6*exp(-abs(x+w*.8+7.)/1.3)+.4*exp(-abs(x-w*1.7-14.)/1.2);
      float halo=x>0.?.62*exp(-x/44.)+.16*exp(-x/110.):.5*exp(x/20.);
      halo*=smoothstep(188.,80.,x);
      float k=clamp(core*(.7+.3*run)+halo*run,0.,1.)*uP;
      vec3 c=mix(vec3(.95,.45,.08),vec3(1.,.78,.36),clamp(halo*.6+core*.7,0.,1.));
      c=mix(c,vec3(1.,.97,.86),clamp(core-.55,0.,1.));
      gl_FragColor=vec4(c*k,k);
    }`;
  // Sparks leave the ring along its edge with a short tail; rocks are carried round on it.
  const DOTS_V = `${HEAD} attribute vec4 aS; attribute float aK; varying float vA,vK,vZ;
    void main(){
      float a=aS.x; vec2 p; vK=aK; vZ=aS.y;
      if(aK<0.){
        float turn=a+(uT*(.5+aS.z*.8))*(aS.w>.5?1.:-1.)*min(1.,260.*uS/max(uR,1.));
        vec2 e=vec2(cos(turn),sin(turn));
        p=uC+e*(uR+uS*(34.+aS.y*90.+12.*sin(uT*3.+a*9.)));
        gl_PointSize=uS*(9.+aS.z*aS.z*30.)*uP; vA=1.;
      } else {
        float dur=.3+aS.z*.55, t=uT/dur+aS.y, life=fract(t), n=floor(t);
        float age=max(0.,life*dur-aK*.016);
        float th=a+n*2.399; th=a<-.05?-fract(th/3.1416)*3.1416:th;
        vec2 e=vec2(cos(th),sin(th)), g=vec2(-e.y,e.x)*(aS.w>.5?1.:-1.);
        p=uC+e*(uR+uS*(aS.w-.12)*330.*age)+g*uS*(120.+420.*fract(aS.z*7.3+n*.37))*(age-.5*age*age);
        p.y-=uS*260.*age*age;
        vA=pow(1.-life,1.3)*(1.-aK/6.)*uP;
        gl_PointSize=uS*(1.6+2.6*fract(aS.y*9.1))*(1.-aK*.1);
      }
      gl_Position=vec4(p/uV*2.-1.,0.,1.);
    }`;
  const DOTS_F = `${HEAD} varying float vA,vK,vZ;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){
      vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float r=length(q);
      if(vK<0.){
        float t=uT*2.+vZ*20., cs=cos(t), sn=sin(t); vec2 m=mat2(cs,sn,-sn,cs)*q;
        float edge=.62+.36*n(m*1.6+vZ*31.); if(r>edge) discard;
        float z=sqrt(max(0.,1.-r*r/(edge*edge)));
        vec2 l=normalize(uC-gl_FragCoord.xy); // lit by the ring behind it
        float day=clamp(dot(q/edge,l)*.8+z*.32,0.,1.), g=.7+.5*n(m*5.+vZ*9.);
        vec3 c=vec3(.62,.54,.43)*g*(.22+day)+vec3(1.,.6,.2)*pow(day,3.)*.4;
        float k=smoothstep(edge,edge-.12,r); gl_FragColor=vec4(c*k,k); return;
      }
      float k=smoothstep(1.,.2,r)*vA; gl_FragColor=vec4(mix(vec3(1.,.5,.1),vec3(1.,.9,.62),vA)*k,k);
    }`;

  function make() {
    if (canvas) return !!gl;
    canvas = document.createElement('canvas');
    canvas.className = 'rim';
    canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
    if (!gl) return false;
    const program = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        gl.attachShader(p, o);
      }
      gl.bindAttribLocation(p, 0, 'aS');
      gl.bindAttribLocation(p, 1, 'aK');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {};
      for (const k of ['uC', 'uV', 'uR', 'uT', 'uP', 'uS']) u[k] = gl.getUniformLocation(p, k);
      return { p, u };
    };
    fire = program('attribute vec4 aS; void main(){ gl_Position=vec4(aS.xy,0.,1.); }', FIRE);
    dots = program(DOTS_V, DOTS_F);
    if (!fire || !dots) return !!(gl = null);
    // The button is at the top of the window, so most sparks fly on the lower half of the ring.
    const data = [-1, -1, 0, 0, 0, 3, -1, 0, 0, 0, -1, 3, 0, 0, 0];
    for (let i = 0; i < SPARKS; i++) {
      const s = [i % 6 ? -0.06 - Math.random() * 3.02 : Math.random() * 3.14, Math.random(), Math.random(), Math.random()];
      for (let k = 0; k < TAIL; k++) data.push(...s, k);
    }
    for (let i = 0; i < ROCKS; i++) data.push(-((i + Math.random() * 0.8) / ROCKS) * 3.14, Math.random(), Math.random(), Math.random(), -1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener('webglcontextlost', () => (gl = null));
    return true;
  }
  function draw(x, y, r, t, p) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [q, from, count, mode] of [[fire, 0, 3, gl.TRIANGLES], [dots, 3, SPARKS * TAIL + ROCKS, gl.POINTS]]) {
      gl.useProgram(q.p);
      gl.uniform2f(q.u.uC, x * S, H - y * S);
      gl.uniform2f(q.u.uV, W, H);
      gl.uniform1f(q.u.uR, r * S);
      gl.uniform1f(q.u.uT, t);
      gl.uniform1f(q.u.uP, p);
      gl.uniform1f(q.u.uS, S * (innerWidth < 700 ? 0.72 : 1));
      gl.drawArrays(mode, from, count);
    }
  }

  // main.js calls these: mount with the new colours, play when the browser is ready, end.
  window.nvShift = {
    time: TIME,
    ready: make,
    mount(toLight) {
      root.dataset.shift = toLight ? 'light' : 'dark';
      S = Math.min(devicePixelRatio || 1, 1.25);
      W = canvas.width = Math.round(innerWidth * S);
      H = canvas.height = Math.round(innerHeight * S);
      gl.viewport(0, 0, W, H);
      root.append(canvas);
    },
    play(toLight) {
      const b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24;
      const at = (r) => `circle(${r}px at ${x}px ${y}px)`;
      const o = { duration: TIME, fill: 'both' };
      // The light world is always the round one; the dark world lies under it and comes a little closer.
      const light = root.animate({ clipPath: toLight ? [at(0), at(end)] : [at(end), at(0)] }, { ...o, easing: toLight ? 'cubic-bezier(.45,.05,.6,.85)' : 'cubic-bezier(.3,.2,.5,1)', pseudoElement: `::view-transition-${toLight ? 'new' : 'old'}(root)` });
      const under = root.animate({ transform: toLight ? ['scale(1)', 'scale(1.025)'] : ['scale(1.025)', 'scale(1)'], transformOrigin: [`${x}px ${y}px`, `${x}px ${y}px`] }, { ...o, easing: 'ease-in-out', pseudoElement: `::view-transition-${toLight ? 'old' : 'new'}(root)` });
      moves = [light, under];
      const step = () => {
        raf = 0;
        const c = light.effect?.getComputedTiming(), q = c?.progress;
        if (!gl || q == null || !canvas.isConnected) return;
        const s = Math.min(1, light.currentTime / TIME), r = end * (toLight ? q : 1 - q);
        const p = Math.min(1, s * 9) * Math.min(1, (1 - s) * 9);
        draw(x, y, r, light.currentTime / 1000 + 3, p);
        if (s < 1) raf = requestAnimationFrame(step);
      };
      step();
    },
    end() {
      cancelAnimationFrame(raf);
      canvas?.remove();
      moves.forEach((m) => m.cancel()); // or they would hold on to the next change too
      moves = [];
      delete root.dataset.shift;
    },
  };
  // Made before it is needed, so the first click does not wait for it.
  for (const e of ['pointerenter', 'focus', 'touchstart']) btn.addEventListener(e, make, { once: true, passive: true });
})();
