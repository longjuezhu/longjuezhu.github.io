(() => {
  const lettering=document.querySelector('.thanks-lettering');
  const image=lettering.querySelector('img'),canvas=lettering.querySelector('canvas');
  canvas.hidden=true;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl)return;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 uv;void main(){uv=(a+1.0)*.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
    precision mediump float;varying vec2 uv;uniform sampler2D source;
    uniform float time,age,aspect,dragging,swipe;uniform vec2 center,grab,stretch,flow,drift;uniform vec4 traces[16];
    void main(){
      vec2 p=uv;
      vec2 delta=(uv-grab)*vec2(aspect,1.0);
      float influence=exp(-dot(delta,delta)*5.0);
      // No displacement tied to the initial grab: water has no elastic rest position.
      // Fast strokes push a broad body of water, with curling shear at its edge.
      float flowSpeed=length(flow);
      float energy=swipe*(.65+.35*swipe)*smoothstep(.025,.18,flowSpeed);
      vec2 local=(uv-grab)*vec2(aspect,1.0);
      float body=exp(-dot(local,local)*2.5);
      vec2 physicalFlow=flow*vec2(aspect,1.0);
      vec2 direction=physicalFlow/max(.12,length(physicalFlow));
      vec2 side=vec2(-direction.y,direction.x);
      float across=dot(local,side),along=dot(local,direction);
      float curl=sin(across*7.0-time*1.5+along*2.0)*body*energy;
      p-=flow*vec2(1.0,1.4)*body*energy*.29;
      p-=drift*exp(-dot(local,local)*1.5);
      p+=side/vec2(aspect,1.0)*curl*.10;
      p+=direction/vec2(aspect,1.0)*sin(across*11.0+along*3.0-time*2.2)*body*energy*.06;
      for(int i=0;i<16;i++){
        vec2 d=(uv-traces[i].xy)*vec2(aspect,1.0);
        float radius=length(d),ageTrail=(1.0-traces[i].z)*1.8;
        float front=radius-ageTrail*.13;
        float wake=sin(front*80.0)*exp(-front*front*190.0)*traces[i].z*.02*traces[i].w*dragging;
        p+=d/max(radius,.001)/vec2(aspect,1.0)*wake;
      }

      // Surface slopes of travelling waves, in aspect-correct coordinates.
      vec2 q=uv*vec2(aspect,1.0);
      q+=vec2(time*.039,time*.014);
      q+=vec2(sin(q.y*5.0-time*.4),cos(q.x*4.0+time*.3))*.045;
      float a=dot(q,vec2(.34,.94))*19.0-time*1.12;
      float b=dot(q,vec2(-.62,.78))*28.0-time*1.63;
      float c=dot(q,vec2(.89,.45))*43.0-time*1.91;
      float d=dot(q,vec2(-.24,.97))*67.0-time*2.43;
      vec2 slope=vec2(.34,.94)*cos(a)*.014
                +vec2(-.62,.78)*cos(b)*.007
                +vec2(.89,.45)*cos(c)*.0025
                +vec2(-.24,.97)*cos(d)*.0011;
      p+=slope/vec2(aspect,1.0);
      if(age>=0.0&&age<2.8){
        vec2 d=(uv-center)*vec2(aspect,1.0);
        float r=length(d),front=r-age*.46;
        float ring=sin(front*82.0)*exp(-front*front*125.0)*max(0.0,1.0-age/2.8)*.009;
        p+=d/max(.001,r)*vec2(1.0/aspect,1.0)*ring;
      }
      if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0)gl_FragColor=vec4(0.0);
      else {
        vec4 ink=texture2D(source,p);
        if(age>=0.0&&age<2.8){
          vec2 tile=floor(uv*vec2(360.0,140.0));
          float seed=fract(sin(dot(tile,vec2(127.1,311.7)))*43758.5453);
          float radius=length((uv-center)*vec2(aspect,1.0));
          float front=radius-age*.46;
          float light=exp(-front*front*100.0)*max(0.0,1.0-age/2.8);
          vec3 tint=.82+.17*cos(vec3(0.,2.1,4.2)+tile.x*.11+tile.y*.13-age*.8);
          if(seed>.67)ink.rgb=mix(ink.rgb,tint,light*.65);
        }
        vec2 tile=floor(uv*vec2(360.0,140.0));
        float speck=fract(sin(dot(tile,vec2(127.1,311.7)))*43758.5453);
        float trailLight=0.0;
        for(int i=0;i<16;i++){
          vec2 d=(uv-traces[i].xy)*vec2(aspect,1.0);
          trailLight=max(trailLight,exp(-dot(d,d)*180.0)*traces[i].z);
        }
        vec3 reflection=.8+.19*cos(vec3(0.,2.1,4.2)+tile.x*.18+tile.y*.16-time*.4);
        if(speck>.56)ink.rgb=mix(ink.rgb,reflection,trailLight*.8);
        gl_FragColor=vec4(ink.rgb*ink.a,ink.a);
      }
    }`));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  const uniforms=Object.fromEntries(['time','age','aspect','center','grab','stretch','flow','drift','dragging','swipe','traces[0]'].map(n=>[n,gl.getUniformLocation(program,n)]));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const raster=document.createElement('canvas'),ctx=raster.getContext('2d');
  let visible=false,frame=0,ripple=null,key='';
  let swipe=0,flow={x:0,y:0},drift={x:0,y:0};
  let gesture=null,lastTime=0,grab={x:.5,y:.5},stretch={x:0,y:0},velocity={x:0,y:0};
  const trails=[];
  function position(event){const r=canvas.getBoundingClientRect();return {x:(event.clientX-r.left)/r.width,y:1-(event.clientY-r.top)/r.height};}

  function draw(now){
    frame=0;if(!visible||document.hidden||!image.naturalWidth||reduced.matches){canvas.hidden=true;lettering.classList.remove('is-flowing');return;}
    const rect=lettering.getBoundingClientRect(),dpr=Math.min(1.25,devicePixelRatio||1);
    const w=Math.round(rect.width*1.06*dpr),h=Math.round(rect.height*1.08*dpr);if(!w||!h)return;
    if(key!==w+','+h){
      key=w+','+h;canvas.width=raster.width=w;canvas.height=raster.height=h;
      const ratio=image.naturalWidth/image.naturalHeight,width=Math.min(w/1.06,h/1.08*ratio),height=width/ratio;
      ctx.clearRect(0,0,w,h);ctx.drawImage(image,(w-width)/2,(h-height)/2,width,height);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,raster);gl.viewport(0,0,w,h);
    }
    const dt=Math.min(.033,Math.max(.001,(now-(lastTime||now-16))/1000));lastTime=now;
    swipe+=((gesture?.dragging?(gesture.speed??0):0)-swipe)*(1-Math.exp(-dt*(gesture?.dragging?38:3.2)));
    const moving=gesture?.dragging&&performance.now()-gesture.lastAt<100;
    for(const axis of ['x','y'])flow[axis]+=((moving?(gesture.flow?.[axis]??0):0)-flow[axis])*(1-Math.exp(-dt*(moving?45:3.2)));
    for(const axis of ['x','y']){
      drift[axis]+=flow[axis]*dt*.14;
      drift[axis]*=Math.exp(-dt*.45);
      drift[axis]=Math.max(-.18,Math.min(.18,drift[axis]));
    }
    gl.uniform2f(uniforms.drift,drift.x,drift.y);
    gl.uniform2f(uniforms.flow,flow.x,flow.y);
    gl.uniform1f(uniforms.swipe,swipe);
    const target=gesture?.dragging?gesture.offset:{x:0,y:0};
    for(const axis of ['x','y']){
      stretch[axis]+=(target[axis]-stretch[axis])*(1-Math.exp(-dt*35));
    }
    gl.uniform2f(uniforms.grab,grab.x,grab.y);gl.uniform2f(uniforms.stretch,stretch.x,stretch.y);
    const traceData=new Float32Array(64);
    for(let i=trails.length-1;i>=0;i--)if(now-trails[i].at>1800)trails.splice(i,1);
    trails.slice(-16).forEach((t,i)=>{traceData[i*4]=t.x;traceData[i*4+1]=t.y;traceData[i*4+2]=Math.max(0,1-(now-t.at)/1800);traceData[i*4+3]=t.drag?1:0;});
    gl.uniform4fv(uniforms['traces[0]'],traceData);gl.uniform1f(uniforms.dragging,gesture?.dragging?1:0);
    gl.uniform1f(uniforms.time,now/1000);gl.uniform1f(uniforms.aspect,w/h);
    gl.uniform1f(uniforms.age,ripple?(now-ripple.at)/1000:-1);gl.uniform2f(uniforms.center,ripple?.x??.5,ripple?.y??.5);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.hidden=false;lettering.classList.add('is-flowing');frame=requestAnimationFrame(draw);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
  lettering.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;const p=position(event);
    gesture={id:event.pointerId,start:p,at:performance.now(),dragging:false,last:p,lastAt:performance.now(),speed:0,offset:{x:0,y:0}};
    grab=p;lettering.setPointerCapture(event.pointerId);schedule();
  });
  lettering.addEventListener('pointermove',event=>{
    if(gesture&&event.buttons===1&&performance.now()-gesture.at>25)gesture.dragging=true;
    const hover=position(event);
    const recent=trails[trails.length-1];if(!recent||Math.hypot(hover.x-recent.x,hover.y-recent.y)>.012){trails.push({...hover,at:performance.now(),drag:!!gesture?.dragging});if(trails.length>16)trails.shift();}
    if(!gesture||gesture.id!==event.pointerId)return;
    const p=position(event),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y;
    if(performance.now()-gesture.at>25&&Math.hypot(dx,dy)>.008)gesture.dragging=true;
    if(!gesture.dragging)return;
    const elapsed=Math.max(4,performance.now()-gesture.lastAt);
    const speed=Math.hypot((p.x-gesture.last.x)*canvas.clientWidth,(p.y-gesture.last.y)*canvas.clientHeight)/elapsed*1000;
    gesture.speed=(gesture.speed??0)*.2+Math.max(0,Math.min(1,(speed-260)/1000))*.8;
    gesture.flow={x:Math.max(-1.4,Math.min(1.4,(p.x-gesture.last.x)/elapsed*600)),y:Math.max(-1.4,Math.min(1.4,(p.y-gesture.last.y)/elapsed*600))};
    grab={x:p.x,y:p.y};gesture.last=p;gesture.lastAt=performance.now();
    gesture.offset={x:Math.max(-.22,Math.min(.22,dx)),y:Math.max(-.25,Math.min(.25,dy))};
    const last=trails[trails.length-1];if(!last||Math.hypot(p.x-last.x,p.y-last.y)>.012){trails.push({...p,at:performance.now(),drag:true});if(trails.length>16)trails.shift();}
  });
  const dropClips=[new Audio('./assets/thanks-drop-1.mp3'),new Audio('./assets/thanks-drop-2.mp3')];
  for(const clip of dropClips){clip.preload='auto';clip.volume=.45;clip.playbackRate=1;}
  function stopDrops(){for(const clip of dropClips){clip.pause();clip.currentTime=0;}}
  function dropSound(){
    if(!st.sound)return;stopDrops();
    const clip=dropClips[Math.floor(Math.random()*dropClips.length)];
    clip.play().catch(()=>{});
  }
  soundButton.addEventListener('click',()=>{if(!st.sound)stopDrops();});
  function finish(event){
    if(!gesture||gesture.id!==event.pointerId)return;
    if(!gesture.dragging&&event.type!=='pointercancel'){ripple={...position(event),at:performance.now()};dropSound();}
    gesture=null;if(lettering.hasPointerCapture(event.pointerId))lettering.releasePointerCapture(event.pointerId);
  }
  lettering.addEventListener('pointerup',finish);lettering.addEventListener('pointercancel',finish);
  lettering.addEventListener('lostpointercapture',()=>{gesture=null;});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(lettering);
  image.addEventListener('load',()=>{key='';schedule();});reduced.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
})();
