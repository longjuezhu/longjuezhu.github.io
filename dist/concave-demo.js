(() => {
  const strength = document.getElementById('strength');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const edgeZone = .125;
  const marks = 96;
  const vertices = new Float32Array((marks + 1) * 4);
  for (let row = 0; row <= marks; row++) {
    const y = 2 * row / marks - 1;
    vertices.set([-1, y, 1, y], row * 4);
  }
  const vertexSource = `
    attribute vec2 point;
    uniform vec2 viewportMap;
    uniform float edgeZone;
    uniform float bendStrength;
    varying vec2 uv;
    void main(){
      float screenY = viewportMap.x + (1.0-point.y)*0.5*viewportMap.y;
      float top = 1.0-smoothstep(0.0,edgeZone,screenY);
      float bottom = smoothstep(1.0-edgeZone,1.0,screenY);
      float depth = bendStrength*(top+bottom);
      gl_Position = vec4(point / 1.12, depth, 1.0 + depth);
      uv = vec2((point.x+1.0)*0.5, (1.0-point.y)*0.5);
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D photo;uniform float rippleAge,aspect;
    void main(){
      vec2 d=(uv-.5)*vec2(aspect,1.0);float radius=length(d);
      float front=radius-rippleAge*.52;
      float wave=sin(front*62.0)*exp(-front*front*110.0)*max(0.0,1.0-rippleAge/1.65)*.008;
      vec2 p=uv+d/max(.001,radius)*vec2(1.0/aspect,1.0)*wave;
      gl_FragColor=texture2D(photo,clamp(p,0.0,1.0));
    }`;
  function prepare(surface) {
    const image = surface.querySelector('img');
    const key = image.getAttribute('src').split('/').pop().split('.')[0];
    const texture = new Image();
    texture.src = window.projectTextures[key];
    const canvas = document.createElement('canvas');
    canvas.className = 'project-curl';
    canvas.hidden = true;
    canvas.setAttribute('aria-hidden','true');
    const gl = canvas.getContext('webgl', {antialias:true});
    if (!gl) throw Error('WebGL unavailable');
    const program = gl.createProgram();
    for (const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for (const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    for (const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
    surface.append(canvas);
    return {surface,texture,canvas,gl,viewportMap:gl.getUniformLocation(program,'viewportMap'),zone:gl.getUniformLocation(program,'edgeZone'),strength:gl.getUniformLocation(program,'bendStrength'),rippleAge:gl.getUniformLocation(program,'rippleAge'),aspect:gl.getUniformLocation(program,'aspect'),rippleAt:-Infinity,ready:false};
  }

  const images = [];
  for (const surface of document.querySelectorAll('.surface, .project-image-link')) {
    try { images.push(prepare(surface)); }
    catch { const status = document.getElementById('status'); if(status)status.hidden=false; }
  }
  function smooth(value) {
    const t = Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  }
  let frame = 0;
  function render(now) {
    let animating=false;
    frame = 0;
    for (const item of images) {
      const {surface,texture,canvas,gl,viewportMap,zone:zoneUniform,strength:strengthUniform} = item;
      const box = surface.getBoundingClientRect();
      const zone = innerHeight * edgeZone;
      const top = smooth(1-box.top/zone)*Number(strength?.value ?? .09);
      const bottom = smooth(1-(innerHeight-box.bottom)/zone)*Number(strength?.value ?? .09);
      const active = !reduced.matches && box.bottom > 0 && box.top < innerHeight
        && (now-item.rippleAt<1650) && texture.complete && texture.naturalWidth && !gl.isContextLost();
      surface.classList.toggle('bent',Boolean(active));
      canvas.hidden = !active;
      const visibleHeight = Math.max(0,Math.min(box.bottom,innerHeight)-Math.max(box.top,0));
      const edgeFade=smooth(visibleHeight/Math.max(1,Math.min(box.height,innerHeight/8)));
      canvas.style.opacity = String(edgeFade);
      if (!active) continue;
      if (!item.ready) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
        item.ready = true;
      }
      const ratio = Math.min(devicePixelRatio || 1,2);
      const width = Math.max(1,Math.round(box.width*1.12*ratio));
      const height = Math.max(1,Math.round(box.height*1.12*ratio));
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0,0,width,height);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(viewportMap,box.top/innerHeight,box.height/innerHeight);
      gl.uniform1f(item.rippleAge,(now-item.rippleAt)/1000);
      gl.uniform1f(item.aspect,box.width/box.height);
      if(now-item.rippleAt<1650)animating=true;
      gl.uniform1f(zoneUniform,edgeZone);
      gl.uniform1f(strengthUniform,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,vertices.length/2);
    }
    if(animating&&!frame)frame=requestAnimationFrame(render);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  let lastRipple=-Infinity;
  addEventListener('scroll',()=>{
    const now=performance.now();
    if(now-lastRipple>650){
      for(const item of images){const box=item.surface.getBoundingClientRect();if(box.bottom>0&&box.top<innerHeight)item.rippleAt=now;}
      lastRipple=now;
    }
    schedule();
  },{passive:true});
  addEventListener('resize',schedule);
  strength?.addEventListener('input',schedule);
  reduced.addEventListener('change',schedule);
  for (const {texture,canvas} of images) {
    texture.addEventListener('load',schedule);
    canvas.addEventListener('webglcontextlost',schedule);
  }
  schedule();
})();
