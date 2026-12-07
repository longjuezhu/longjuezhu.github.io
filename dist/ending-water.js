(() => {
  const section = document.getElementById('ending');
  const canvas = section.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cloud = [[.23,.55,.34,.32],[.42,.39,.31,.31],[.60,.44,.35,.35],[.78,.58,.28,.28]];
  const yellowLeaves=["autumn_a_02", "autumn_a_05", "autumn_b_01", "autumn_b_02", "autumn_b_03", "autumn_b_04", "autumn_b_05", "autumn_b_06", "autumn_b_07", "autumn_b_09", "autumn_b_11", "autumn_b_12", "autumn_b_13", "autumn_b_16", "autumn_b_20", "autumn_b_23", "autumn_b_25", "spring_a_12"];
  const redLeaves=['autumn_a_01','autumn_b_08','autumn_b_17','autumn_b_27','autumn_b_28'];
  let leafPaletteBag=[];
  function nextLeafPalette(){
    if(!leafPaletteBag.length){leafPaletteBag=[yellowLeaves,yellowLeaves,yellowLeaves,redLeaves];
      for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[leafPaletteBag[i],leafPaletteBag[j]]=[leafPaletteBag[j],leafPaletteBag[i]];}}
    return yellowLeaves;
  }
  const thresholds=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const transitionMask=document.createElement('canvas');
  const maskCtx=transitionMask.getContext('2d');
  let previousMask='';
  function updateTransition(){
    const rect=section.getBoundingClientRect();
    const reach=Math.max(1,Math.round(section.clientHeight*.28));
    const entered=Math.max(0,Math.min(1,(innerHeight-rect.top)/Math.min(innerHeight,section.clientHeight)));
    const depth=Math.max(21,Math.ceil(reach*(1-entered)/7)*7);
    if(rect.top>=innerHeight)return;
    if(!depth){section.style.maskImage="none";previousMask="";return;}
    const width=Math.round(section.clientWidth),height=Math.round(section.clientHeight);
    const key=width+','+height+','+depth;
    if(key===previousMask||!maskCtx)return;
    previousMask=key;
    transitionMask.width=width;transitionMask.height=height;
    maskCtx.fillStyle='#000';
    maskCtx.fillRect(0,depth,width,height-depth);
    for(let y=0;y<depth;y+=7){
      const density=Math.min(1,(y+3.5)/Math.max(1,depth));
      for(let x=0;x<width;x+=7){
        if(random(Math.floor(y/7)*967+Math.floor(x/7)*23)<density*density)maskCtx.fillRect(x,y,7,7);
      }
    }
    section.style.maskImage='url("'+transitionMask.toDataURL()+'")';
    section.style.maskSize='100% 100%';
  }
  let maskFrame=0;
  addEventListener('scroll',()=>{
    if(!maskFrame)maskFrame=requestAnimationFrame(()=>{maskFrame=0;updateTransition();});
  },{passive:true});
  addEventListener('resize',updateTransition);
  updateTransition();
  const tones = ['#ffe3ac','#ffedc9','#fff4d9','#fff9e9','#fffef8'];
  let pointer = null;
  let ripple = null;
  let visible = false;
  let frame = 0;
  let lastPaint = -Infinity;
  let endingField=null;

  // Short-lived cloud reflections share one bounded canvas and one animation loop.
  const reflections=document.createElement('canvas');reflections.className='cloud-click-reflections';section.append(reflections);
  const reflectionCtx=reflections.getContext('2d');let glints=[],glintFrame=0;
  const cloudColors=['#ffd0e3','#c6f4f1','#fff0b7','#dbcef8'];
  section.addEventListener('pointerdown',event=>{
    if(event.target.closest('a,button,.ending-leaf'))return;
    const rect=section.getBoundingClientRect(),onText=!!event.target.closest('.thanks-lettering');
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    for(let i=0;i<(onText?55:38);i++){
      const angle=Math.random()*Math.PI*2,radius=8+Math.random()*40;
      glints.push({x,y,angle,radius,speed:onText?60+Math.random()*50:10+Math.random()*22,
        size:2+Math.floor(Math.random()*3),color:cloudColors[i%4],at:performance.now()+Math.random()*100,life:1600+Math.random()*800});
    }
    glints=glints.slice(-180);if(!glintFrame)glintFrame=requestAnimationFrame(paintGlints);
  });
  function paintGlints(now){
    glintFrame=0;const w=section.clientWidth,h=section.clientHeight;
    if(reflections.width!==w||reflections.height!==h){reflections.width=w;reflections.height=h;}
    reflectionCtx.clearRect(0,0,w,h);
    glints=glints.filter(p=>now-p.at<p.life);
    for(const p of glints){
      const age=(now-p.at)/1000;if(age<0)continue;
      const fade=Math.min(1,age*7)*Math.max(0,1-age*1000/p.life);
      const radius=p.radius+p.speed*age;
      const x=p.x+Math.cos(p.angle)*radius+Math.sin(age*2+p.angle)*5;
      const y=p.y+Math.sin(p.angle)*radius*.55-age*5;
      reflectionCtx.globalAlpha=fade*.75;reflectionCtx.fillStyle=p.color;
      reflectionCtx.fillRect(Math.round(x/p.size)*p.size,Math.round(y/p.size)*p.size,p.size,p.size);
    }
    reflectionCtx.globalAlpha=1;if(glints.length)glintFrame=requestAnimationFrame(paintGlints);
  }

  const leafLayer=document.createElement('div');
  leafLayer.className='ending-leaves';
  leafLayer.setAttribute('aria-hidden','true');
  section.append(leafLayer);
  const falling=[];
  const pile=[];
  let nextLeaf=0,lastTick=0;
  const stepSounds=[new Audio(ASSET+'leaf-step-1.m4a'),new Audio(ASSET+'leaf-step-2.m4a')];
  const dragSound=new Audio(ASSET+'leaf-drag.m4a');
  for(const clip of [...stepSounds,dragSound]){clip.preload='auto';clip.volume=.38;}
  dragSound.loop=false;dragSound.playbackRate=1;dragSound.defaultPlaybackRate=1;
  let gesture=null,dragTimer=0;
  function stopDrag(){
    dragSound.pause();
    clearTimeout(dragTimer);
  }
  function finishGesture(){
    gesture=null;
    stopDrag();
  }
  leafLayer.addEventListener('pointerdown',event=>{
    if(!event.target.closest('.is-settled')||event.button!==0)return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false,played:true};
    const nearby=pile.map(item=>({item,rect:item.img.getBoundingClientRect()}))
      .map(entry=>({...entry,distance:Math.hypot(entry.rect.left+entry.rect.width/2-event.clientX,entry.rect.top+entry.rect.height/2-event.clientY)}))
      .filter(entry=>entry.distance<150).sort((a,b)=>a.distance-b.distance).slice(0,9);
    for(const {item,rect} of nearby){
      const node=item.img,base=node.style.transform;
      const dx=rect.left+rect.width/2-event.clientX,side=dx<0?-1:1;
      const jump=12+Math.random()*24,travel=side*(12+Math.random()*27),spin=side*(8+Math.random()*18);
      node.getAnimations().forEach(a=>a.cancel());
      node.animate([
        {transform:base,offset:0},
        {transform:base+` translate(${travel*.45}px,${-jump}px) rotate(${spin*.6}deg)`,offset:.28},
        {transform:base+` translate(${travel}px,${-jump*.35}px) rotate(${spin}deg)`,offset:.65},
        {transform:base,offset:1}
      ],{duration:650+Math.random()*250,easing:'cubic-bezier(.2,.65,.35,1)'});
    }

    if(st.sound){const clip=stepSounds[Math.floor(Math.random()*stepSounds.length)];for(const sound of stepSounds)sound.pause();clip.currentTime=0;clip.play().catch(()=>{});}
  });
  addEventListener('pointermove',event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<5)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    gesture.dragged=true;
    if(!gesture.kickAt||performance.now()-gesture.kickAt>95){
      gesture.kickAt=performance.now();
      const side=dx<0?-1:1;
      const candidates=pile.filter(item=>!item.kicking).map(item=>({item,r:item.img.getBoundingClientRect()}))
        .filter(({r})=>Math.hypot(r.left+r.width/2-event.clientX,r.top+r.height/2-event.clientY)<125).slice(-6);
      for(const {item,r} of candidates){
        item.kicking=true;const node=item.img,base=node.style.transform;
        const distance=side*Math.min(160,35+Math.abs(dx)*2+Math.random()*40),height=35+Math.random()*75;
        const spin=side*(40+Math.random()*75);
        node.getAnimations().forEach(a=>a.cancel());
        // Ballistic motion; settle using the rotated visible silhouette bounds.
        const startX=node.offsetLeft,startBottom=parseFloat(node.style.bottom)||0;
        let px=0,py=0,vx=distance*1.25,vy=-Math.sqrt(2*720*height),rotation=0,last=performance.now();
        const initialAngle=Number((base.match(/rotate\(([-.\d]+)deg\)/)||[])[1]||0);
        function flight(now){
          if(!node.isConnected)return;
          const dt=Math.min(.035,(now-last)/1000);last=now;
          vy+=720*dt;px+=vx*dt;py+=vy*dt;vx*=Math.exp(-dt*.7);rotation+=spin*dt;
          const radians=(initialAngle+rotation)*Math.PI/180;
          const w=node.offsetWidth,h=node.offsetHeight;
          const support=(Math.abs(w*Math.sin(radians))+Math.abs(h*Math.cos(radians)))/2-h/2;
          const groundY=startBottom-support+h*.12+4;
          const x=Math.max(w*.15,Math.min(section.clientWidth-w*.15,startX+px));
          if(py>=groundY&&vy>0){
            node.style.left=x+'px';node.style.bottom=(support-h*.12-4)+'px';
            node.style.transform='translateX(-50%) rotate('+(initialAngle+rotation)+'deg)';
            item.column=Math.floor(x/55);item.kicking=false;return;
          }
          // Translation precedes rotation: world coordinates match the settled pose.
          node.style.transform=`translateX(-50%) translate(${x-startX}px,${py}px) rotate(${initialAngle+rotation}deg)`;
          requestAnimationFrame(flight);
        }
        requestAnimationFrame(flight);
      }
      gesture.x=event.clientX;gesture.y=event.clientY;
    }
    const overPile=document.elementFromPoint(event.clientX,event.clientY)?.closest('.is-settled');
    if(!overPile||!st.sound){stopDrag();return;}
    if(!gesture.played&&st.sound){
      gesture.played=true;
      const clip=stepSounds[Math.floor(Math.random()*stepSounds.length)];
      for(const sound of stepSounds)sound.pause();clip.currentTime=0;clip.play().catch(()=>{});
    }
  });
  addEventListener('pointerup',event=>{if(gesture?.id===event.pointerId)finishGesture();});
  addEventListener('pointercancel',()=>{gesture=null;stopDrag();});
  addEventListener('blur',()=>{gesture=null;stopDrag();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){gesture=null;stopDrag();}});
  soundButton.addEventListener('click',()=>{
    if(!st.sound){stopDrag();for(const clip of stepSounds)clip.pause();}
  });

  const birds=[];let birdFrame=0;
  function spawnFlock(x,y,count,size){
    for(let i=0;i<count;i++){
      const el=document.createElement('div');el.className='ending-bird';
      el.innerHTML='<svg viewBox="0 0 64 40" shape-rendering="crispEdges"><path class="wing-left" d="M32 26H28V22H24V18H20V14H14V10H6V6H2V10H6V14H10V18H16V22H20V26H26V30H32Z"/><path class="wing-right" d="M30 26H34V22H38V18H42V14H48V10H56V6H62V10H58V14H54V18H48V22H44V26H38V30H30Z"/><path d="M26 26H30V22H36V24H44V26H38V30H34V34H28V38H22V34H26Z"/></svg>' ;
      document.body.append(el);
      const spread=(i-(count-1)/2)*Math.min(18,size/Math.max(1,count));
      const start={x:x+spread,y:y+(Math.random()-.5)*size*.28};
      const direction=(x<innerWidth/2?1:-1);
      birds.push({el,wings:el.querySelectorAll('.wing-left,.wing-right'),start,
        c1:{x:start.x+direction*(40+Math.random()*100),y:start.y-90-Math.random()*60},
        c2:{x:start.x+direction*(150+Math.random()*180),y:Math.min(start.y-100,innerHeight*.2)},
        end:{x:start.x+direction*(240+Math.random()*300),y:-100},
        at:performance.now()+i*65,duration:6500+Math.random()*2200,phase:Math.random()*6.28});
    }
    if(!birdFrame)birdFrame=requestAnimationFrame(updateBirds);
  }
  function updateBirds(now){
    birdFrame=0;
    for(let i=birds.length-1;i>=0;i--){
      const b=birds[i],elapsed=(now-b.at)/1000,t=Math.max(0,(now-b.at)/b.duration);
      if(t>=1){b.el.remove();birds.splice(i,1);continue;}
      const q=1-t;
      const x=q*q*q*b.start.x+3*q*q*t*b.c1.x+3*q*t*t*b.c2.x+t*t*t*b.end.x;
      const y=q*q*q*b.start.y+3*q*q*t*b.c1.y+3*q*t*t*b.c2.y+t*t*t*b.end.y;
      const dx=3*q*q*(b.c1.x-b.start.x)+6*q*t*(b.c2.x-b.c1.x)+3*t*t*(b.end.x-b.c2.x);
      const sway=Math.sin(t*6.28+b.phase)*12*Math.sin(t*Math.PI);
      // Wing silhouette morphs through extension, downstroke and folded recovery.
      const glideMix=Math.max(0,Math.min(1,(Math.sin(elapsed*1.7+b.phase)-.25)*2));
      const phase=((elapsed*(2.5+.12*Math.sin(b.phase))+b.phase)%1+1)%1;
      const stroke=phase<.42?Math.cos(phase/.42*Math.PI): -Math.cos((phase-.42)/.58*Math.PI);
      const lift=stroke*(1-glideMix)+.12*glideMix;
      const recovery=phase>.42?(Math.sin((phase-.42)/.58*Math.PI))*(1-glideMix):0;
      const span=29-recovery*9;
      const wingPath=(side)=>{
        const root=32,tipX=root+side*span,tipY=23-lift*19;
        const pts=[[root,26],[root+side*9,21-lift*7],[tipX,tipY],[tipX-side*4,tipY+5],[root+side*13,28-lift*5],[root,30]];
        // Quantize vertices to the pixel grid, while keeping articulated outlines.
        return 'M'+pts.map(p=>p.map(v=>Math.round(v/2)*2).join(' ')).join('L')+'Z';
      };
      b.wings.forEach((wingEl,j)=>{wingEl.style.transform='none';wingEl.setAttribute('d',wingPath(j?1:-1));});
      const dy=3*q*q*(b.c1.y-b.start.y)+6*q*t*(b.c2.y-b.c1.y)+3*t*t*(b.end.y-b.c2.y);
      const ddx=6*q*(b.c2.x-2*b.c1.x+b.start.x)+6*t*(b.end.x-2*b.c2.x+b.c1.x);
      const ddy=6*q*(b.c2.y-2*b.c1.y+b.start.y)+6*t*(b.end.y-2*b.c2.y+b.c1.y);
      const bank=Math.max(-18,Math.min(18,(dx*ddy-dy*ddx)/Math.max(1,dx*dx+dy*dy)*12));
      const bob=-lift*1.4*(1-glideMix);
      b.el.style.transform=`translate3d(${x-26+sway}px,${y-17+bob}px,0) rotate(${bank}deg) scale(${1-t*.18})`;
      b.el.style.opacity=String(Math.min(1,Math.max(0,elapsed*4)));
    }
    if(birds.length)birdFrame=requestAnimationFrame(updateBirds);
  }

  function updateLeaves(now){
    const dt=Math.min(.06,(now-(lastTick||now))/1000);
    lastTick=now;
    if(now>=nextLeaf&&falling.length<8){
      const img=new Image();
      img.alt='';img.draggable=false;
      const palette=nextLeafPalette();
      img.src=ASSET+'leaves-11/'+palette[Math.floor(Math.random()*palette.length)]+'.png';
      const node=document.createElement('span');node.className='ending-leaf';node.append(img);leafLayer.append(node);
      img.addEventListener('load',()=>{
        const ratio=img.naturalHeight/Math.max(1,img.naturalWidth);
        node.style.aspectRatio=img.naturalWidth+'/'+img.naturalHeight;
        const item=falling.find(l=>l.img===node);if(item){item.width=item.size/Math.max(1,ratio);node.style.width=item.width+'px';}
      });
      node.style.setProperty('--leaf-image','url("'+img.src+'")');
      node.addEventListener('pointerenter',()=>node.classList.add('is-lit'));
      node.addEventListener('pointerleave',()=>node.classList.remove('is-lit'));
      node.addEventListener('click',()=>{
        if(node.classList.contains('is-settled'))return;
        const r=node.getBoundingClientRect(),i=falling.findIndex(l=>l.img===node);
        const leaf=falling[i];if(i>=0)falling.splice(i,1);
        // Estimate visible leaf area from alpha, rather than its rotated bounding box.
        const sample=document.createElement('canvas');sample.width=sample.height=40;
        const sc=sample.getContext('2d');let coverage=.55;
        try{sc.drawImage(img,0,0,40,40);const pixels=sc.getImageData(0,0,40,40).data;let sum=0;for(let j=3;j<pixels.length;j+=4)sum+=pixels[j]/255;coverage=sum/1600;}catch{}
        const size=leaf?.size??node.offsetWidth,ratio=img.naturalHeight/Math.max(1,img.naturalWidth);
        const area=size*size*ratio*coverage;
        const count=Math.max(2,Math.min(5,Math.round(area/1400)));
        spawnFlock(r.left+r.width/2,r.top+r.height/2,count,size);
        node.remove();
      });
      falling.push({img:node,x:.04+Math.random()*.92,y:-190,angle:Math.random()*90-45,
        speed:95+Math.random()*85,size:(56+Math.random()*56)*1.4,phase:Math.random()*6});
      nextLeaf=now+520;
    }
    for(let i=falling.length-1;i>=0;i--){
      const leaf=falling[i];
      leaf.y+=leaf.speed*dt;
      leaf.angle+=dt*23;
      const x=leaf.x*section.clientWidth+Math.sin(leaf.y*.018+leaf.phase)*17;
      const column=Math.floor(Math.max(0,x)/55);
      const stack=pile.filter(item=>item.column===column).length;
      const ground=section.clientHeight-leaf.size*.65-Math.min(90,stack*11);
      leaf.img.style.width=(leaf.width??leaf.size)+'px';
      leaf.img.style.transform='translate3d('+x+'px,'+Math.min(leaf.y,ground)+'px,0) translateX(-50%) rotate('+leaf.angle+'deg)';
      if(leaf.y<ground)continue;
      leaf.img.style.transform='translateX(-50%) rotate('+leaf.angle+'deg)';
      leaf.img.style.left=Math.max(0,Math.min(100,x/section.clientWidth*100))+'%';
      leaf.img.style.top='auto';
      const actualHeight=leaf.img.offsetHeight,actualWidth=leaf.img.offsetWidth;
      const angle=leaf.angle*Math.PI/180;
      const rotatedHeight=Math.abs(actualHeight*Math.cos(angle))+Math.abs(actualWidth*Math.sin(angle));
      leaf.img.style.transformOrigin='50% 50%';
      // Anchor the visible alpha silhouette, not the image's transparent rectangle.
      const source=leaf.img.querySelector('img'),sample=document.createElement('canvas');sample.width=sample.height=48;
      const c=sample.getContext('2d');let visibleBottom=actualHeight;
      if(source?.complete&&source.naturalWidth){
        c.drawImage(source,0,0,48,48);const pixels=c.getImageData(0,0,48,48).data;
        visibleBottom=-Infinity;
        for(let sy=0;sy<48;sy++)for(let sx=0;sx<48;sx++)if(pixels[(sy*48+sx)*4+3]>40){
          const px=(sx+.5)/48*actualWidth-actualWidth/2,py=(sy+.5)/48*actualHeight-actualHeight/2;
          visibleBottom=Math.max(visibleBottom,actualHeight/2+px*Math.sin(angle)+py*Math.cos(angle));
        }
        if(!Number.isFinite(visibleBottom))visibleBottom=actualHeight;
      }
      leaf.img.style.bottom=(visibleBottom-actualHeight+Math.min(55,stack*6)-5)+'px';
      leaf.img.classList.add('is-settled');
      pile.push({img:leaf.img,column});
      falling.splice(i,1);
      if(pile.length>100)pile.shift().img.remove();
    }
  }

  const endingLightCanvas=document.createElement('canvas');
  const endingLightCtx=endingLightCanvas.getContext('2d');
  function draw(now) {
    frame = 0;
    if (!visible) return;
    if(!reduced.matches)updateLeaves(now);
    if (now-lastPaint < 50 && !reduced.matches) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastPaint = now;
    const pixelSize=section.clientWidth<700?4:5;
    const width = Math.max(1,Math.ceil(section.clientWidth/pixelSize));
    const height = Math.max(1,Math.ceil(section.clientHeight/pixelSize));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.clearRect(0,0,width,height);
    const t = reduced.matches ? 0 : now/1000;
    if(section.dataset.light!=='home'){

    for (let row=0;row<height;row++) {
      const v = row/height;
      const drift = .023*Math.sin(v*86-t*2.1)+.009*Math.sin(v*153+t*1.6);
      for (let col=0;col<width;col++) {
        const u = col/width;
        const seed=(thresholds[(row%4)*4+col%4]+.5)/16;
        let push = 0;
        if (ripple && !reduced.matches) {
          const age = (now-ripple.at)/1000;
          const radius = Math.hypot(u-ripple.x,(v-ripple.y)*.76);
          const front = radius-age*.39;
          push = Math.sin(front*110)*Math.exp(-front*front*210)*Math.max(0,1-age/1.5)*.034;
        }
        let glow = 0;
        for (const [x,y,rx,ry] of cloud) {
          const dx=(u+drift+push-x)/rx,dy=(v-y)/ry;
          glow += Math.exp(-2*(dx*dx+dy*dy));
        }
        const glitter = .78+.16*Math.sin(v*116+t*2.5+u*15+push*29)+.06*Math.sin(v*173-u*21-t);
        const light = Math.min(1,glow*.83)*glitter;
        if (light<.12 || seed>light*.73) continue;
        ctx.fillStyle=tones[Math.min(4,Math.floor(light*4.8))];
        ctx.globalAlpha=Math.min(1,.39+light*.68);
        ctx.fillRect(col,row,1,1);
      }
    }
    }
    if(section.dataset.light==='home'){
      ctx.globalAlpha=1;
      ctx.clearRect(0,0,width,height);
      // Reuse the exact home light renderer at ending-local dimensions and pointer.
      const saved={canvas:lightCanvas,ctx:lightCtx,vw,vh,x:light.x,y:light.y,px:input.pointer.x,py:input.pointer.y,field:lightField,drift:heroDrift};
      lightCanvas=endingLightCanvas;lightCtx=endingLightCtx;
      if(lightCanvas.width!==saved.canvas.width)lightCanvas.width=saved.canvas.width;
      if(lightCanvas.height!==saved.canvas.height)lightCanvas.height=saved.canvas.height;
      vw=section.clientWidth;vh=section.clientHeight;heroDrift=0;lightField=endingField;
      const rect=section.getBoundingClientRect();
      const target=pointer??{x:.54,y:.58};
      light.x=target.x*vw;light.y=target.y*vh;
      input.pointer.x=light.x;input.pointer.y=light.y;
      const oldTransform=lightCtx.getTransform();
      lightCtx.setTransform(1,0,0,1,0,0);
      drawLight(t,.05);
      endingField=lightField;
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(lightCanvas,0,0,vw,vh,0,0,width,height);
      lightCtx.setTransform(oldTransform);
      lightCanvas=saved.canvas;lightCtx=saved.ctx;vw=saved.vw;vh=saved.vh;light.x=saved.x;light.y=saved.y;
      input.pointer.x=saved.px;input.pointer.y=saved.py;lightField=saved.field;heroDrift=saved.drift;
    }
    ctx.globalAlpha=1;
    if (!reduced.matches) frame=requestAnimationFrame(draw);
  }
  function schedule() {
    if (visible&&!frame) frame=requestAnimationFrame(draw);
  }
  section.addEventListener('pointermove',event=>{
    if (reduced.matches) return;
    const bounds=section.getBoundingClientRect();
    const x=(event.clientX-bounds.left)/bounds.width;
    const y=(event.clientY-bounds.top)/bounds.height;
    if (pointer&&Math.hypot(x-pointer.x,y-pointer.y)<.07) return;
    pointer={x,y};
    ripple={x,y,at:performance.now()};
    schedule();
  });
  section.addEventListener('pointerleave',()=>{pointer=null;});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    schedule();
  }).observe(section);
  addEventListener('resize',()=>{endingField=null;schedule();});
  reduced.addEventListener('change',schedule);
})();

