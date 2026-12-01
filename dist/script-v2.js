history.scrollRestoration='manual';
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
window.scrollTo(0,0);
addEventListener('pageshow',()=>window.scrollTo({top:0,behavior:'instant'}));
const ASSET='./assets/';
const hero=document.querySelector('.hero');
const heroTrack=document.querySelector('.hero-track');
const portfolioBody=document.querySelector('.portfolio-body');
const transitionCanvas=document.getElementById('heroTransition');
const transitionCtx=transitionCanvas.getContext('2d');
const rainCanvas=document.getElementById('rainOverlay');
const rainCtx=rainCanvas.getContext('2d');
const hello=document.getElementById('hello');
const helloWrap=document.getElementById('helloWrap');
const hctx=hello.getContext('2d',{alpha:true});
const shardCanvas=document.getElementById('shardCanvas');
const shardCtx=shardCanvas.getContext('2d');
const lightCanvas=document.getElementById('lightCanvas');
const lightCtx=lightCanvas.getContext('2d');
const hint=document.getElementById('hint');
const hintText=document.getElementById('hintText');
const soundButton=document.getElementById('sound');
const motionButton=document.getElementById('motion');
const resetButton=document.getElementById('reset');
const W=1672,H=941,U=12,PAD=460;
hello.width=W+2*PAD;hello.height=H+2*PAD;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const input={pointer:{x:innerWidth*.54,y:innerHeight*.58,inside:false},scroll:{top:0,progress:0,velocity:0}};
const motion={enabled:false,seen:false,origin:null,anchorX:.54,anchorY:.58};
if(coarse)motionButton.hidden=false;
addEventListener('deviceorientation',e=>{
  if(!motion.enabled||!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
  if(!motion.origin)motion.origin={gamma:e.gamma,beta:e.beta};
  motion.seen=true;motionButton.textContent='LIGHT[TILT]';
  const dx=Math.max(-1,Math.min(1,(e.gamma-motion.origin.gamma)/24));
  const dy=Math.max(-1,Math.min(1,(e.beta-motion.origin.beta)/24));
  input.pointer.x=vw*Math.max(.12,Math.min(.88,motion.anchorX+dx*.34));
  input.pointer.y=vh*Math.max(.12,Math.min(.88,motion.anchorY+dy*.3));
},{passive:true});
motionButton.addEventListener('click',async()=>{
  if(motion.enabled){motion.enabled=false;motion.origin=null;motionButton.textContent='LIGHT[MOVE]';return;}
  try{
    if(typeof DeviceOrientationEvent==='undefined')throw Error('unsupported');
    if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('denied');
    motion.enabled=true;motion.origin=null;motion.anchorX=input.pointer.x/vw;motion.anchorY=input.pointer.y/vh;motion.seen=false;motionButton.textContent='LIGHT[READY]';
    setTimeout(()=>{if(motion.enabled&&!motion.seen){motion.enabled=false;motionButton.textContent='LIGHT[TOUCH]';}},1800);
  }catch{motionButton.textContent='LIGHT[TOUCH]';}
});
function setPointer(e){if(motion.enabled)return;input.pointer.x=e.clientX;input.pointer.y=e.clientY;input.pointer.inside=true;}
function resetPointer(){input.pointer.inside=false;}
addEventListener('pointermove',setPointer,{passive:true});addEventListener('pointerdown',setPointer,{passive:true});
document.addEventListener('pointerleave',resetPointer);addEventListener('blur',resetPointer);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPointer();});
addEventListener('orientationchange',()=>{motion.anchorX=input.pointer.x/vw;motion.anchorY=input.pointer.y/vh;motion.origin=null;});
if(coarse)hintText.innerHTML='Touch &amp; glide across Hello<br><small>Crack the shell, then feel it spring back</small>';
const st={before:null,after:null,body:null,active:[],centers:[],broken:new Set(),cracks:new Map(),fragments:[],pressing:false,pressAt:0,lastBreak:0,lastSound:0,sound:false,soft:false,helloDirty:true,pressX:W/2,pressY:H/2,grabX:W/2,grabY:H/2,dragX:0,dragY:0,elasticX:0,elasticY:0,elasticVX:0,elasticVY:0,pressure:0,velocity:0,interacted:false};
const music=new Audio(ASSET+'study-with-me-loop.mp3');music.preload='none';music.loop=true;music.volume=.22;
let audioContext;
let audioMaster,noiseBuffer,frictionGain;
function audioInit(){
  if(audioContext)return;
  audioContext=new (window.AudioContext||window.webkitAudioContext)();
  const limiter=audioContext.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=8;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.12;
  audioMaster=audioContext.createGain();audioMaster.gain.value=.65;audioMaster.connect(limiter).connect(audioContext.destination);
  const length=Math.floor(audioContext.sampleRate*.25);noiseBuffer=audioContext.createBuffer(1,length,audioContext.sampleRate);
  const data=noiseBuffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
  const friction=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter();friction.buffer=noiseBuffer;friction.loop=true;filter.type='bandpass';filter.frequency.value=2300;filter.Q.value=.6;
  frictionGain=audioContext.createGain();frictionGain.gain.value=0;friction.connect(filter).connect(frictionGain).connect(audioMaster);friction.start();
}
function setFriction(speed=0){
  if(!audioContext||!frictionGain)return;
  frictionGain.gain.setTargetAtTime(Math.min(.004,Math.max(0,speed*.00006)),audioContext.currentTime,.04);
}
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}
function random(n){const x=Math.sin(n*127.317+9.13)*43758.5453;return x-Math.floor(x);}
function nearestBody(x,y){
  if(!st.body)return null;
  if(x<-26||x>W+26||y<-26||y>H+26)return null;
  const ix=Math.round(x),iy=Math.round(y),steps=[[0,0],[12,0],[-12,0],[0,12],[0,-12],[18,18],[-18,18],[18,-18],[-18,-18],[26,0],[-26,0],[0,26],[0,-26],[38,0],[-38,0],[0,38],[0,-38],[34,26],[-34,26],[34,-26],[-34,-26]];
  for(const [dx,dy] of steps){const px=Math.max(0,Math.min(W-1,ix+dx)),py=Math.max(0,Math.min(H-1,iy+dy));if(st.body[(py*W+px)*4+3]>80)return [px,py];}
  return null;
}
function halfPlane(poly,nx,ny,k){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-k,db=b[0]*nx+b[1]*ny-k;if(da<=0)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
const seeds=[];
for(let row=0;row<9;row++)for(let col=0;col<19;col++){const i=row*19+col;seeds.push([65+col*87+(random(i+9)-.5)*28,130+row*82+(random(i+789)-.5)*25]);}
const cells=seeds.map((s,i)=>{let p=[[0,0],[W,0],[W,H],[0,H]];for(let j=0;j<seeds.length;j++)if(i!==j){const t=seeds[j],nx=t[0]-s[0],ny=t[1]-s[1],k=(t[0]**2+t[1]**2-s[0]**2-s[1]**2)/2;p=halfPlane(p,nx,ny,k);if(!p.length)break;}return p;});
function polygon(c,p,scale=1){if(!p.length)return;c.beginPath();c.moveTo(p[0][0]*scale,p[0][1]*scale);for(let i=1;i<p.length;i++)c.lineTo(p[i][0]*scale,p[i][1]*scale);c.closePath();}
const mask=document.createElement('canvas');mask.width=W;mask.height=H;const mctx=mask.getContext('2d');
const shell=document.createElement('canvas');shell.width=W;shell.height=H;const sctx=shell.getContext('2d');
const shellFeather=document.createElement('canvas');shellFeather.width=W;shellFeather.height=H;
const featherCtx=shellFeather.getContext('2d',{willReadFrequently:true});
function updateShell(){
  sctx.clearRect(0,0,W,H);
  if(!st.soft){
    mctx.clearRect(0,0,W,H);
    mctx.fillStyle='white';
    mctx.fillRect(0,0,W,H);
    mctx.globalCompositeOperation='destination-out';
    for(const i of st.broken){polygon(mctx,cells[i]);mctx.fill();}
    mctx.globalCompositeOperation='source-over';

    sctx.drawImage(st.before,0,0,W,H);
    sctx.globalCompositeOperation='destination-in';
    sctx.drawImage(mask,0,0);
    // Draw the rim inside the remaining shell alpha, including around letter holes.
    sctx.globalCompositeOperation='source-atop';
    sctx.lineJoin='round';
    sctx.lineWidth=5;
    sctx.strokeStyle='#b8d9f1';
    for(const i of st.broken){polygon(sctx,cells[i]);sctx.stroke();}
    sctx.globalCompositeOperation='source-over';
  }
  shellCoverage=st.soft||!st.broken.size?null:sctx.getImageData(0,0,W,H).data;
  shellFeatherAlpha=null;
  if(shellCoverage){
    featherCtx.clearRect(0,0,W,H);
    featherCtx.filter='blur(13px)';
    featherCtx.drawImage(shell,0,0);
    shellFeatherAlpha=featherCtx.getImageData(0,0,W,H).data;
  }
  if(st.cracks.size){
    sctx.save();
    sctx.globalCompositeOperation='source-atop';
    sctx.lineWidth=3;
    sctx.strokeStyle='#729dc7';
    for(const i of st.cracks.keys()) {polygon(sctx,cells[i]);sctx.stroke();}
    sctx.restore();
  }
  st.helloDirty=true;
}
function viewportPoint(x,y){const r=helloWrap.getBoundingClientRect(),hr=hero.getBoundingClientRect();return [r.left-hr.left+x/W*r.width,r.top-hr.top+y/H*r.height];}
function fragmentAt(x,y,i,batch){
  if(reduced)return;
  const [cx,cy]=viewportPoint(x,y);
  for(let j=0;j<3;j++){const r=j===0?25+random(i*9+j+19)*23:j===1?12+random(i*9+j+19)*12:4+random(i*9+j+19)*8;
    batch.remaining++;
    st.fragments.push({batch,x:cx+(random(i*17+j+3)-.5)*34,y:cy+(random(i*21+j+7)-.5)*20,vx:(random(i*13+j+31)-.5)*160,vy:-80-random(i*22+j+11)*130,rot:random(i*19+j+12)*6,vr:(random(i*11+j+81)-.5)*4,r,shape:j,alpha:1});
  }
}
function shellTick(at,frequency,volume,decay){
  const tone=audioContext.createOscillator(),gain=audioContext.createGain();
  tone.type='sine';
  tone.frequency.setValueAtTime(frequency,at);
  tone.frequency.exponentialRampToValueAtTime(frequency*.82,at+decay);
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.linearRampToValueAtTime(volume,at+.0015);
  gain.gain.exponentialRampToValueAtTime(.0001,at+decay);
  tone.connect(gain).connect(audioMaster);
  tone.start(at);tone.stop(at+decay+.002);
}
const quickCrackAudio=new Audio(ASSET+'hello-quick-crack.m4a');
const waxFallAudio=new Audio(ASSET+'hello-wax-fall.m4a');
const slowDragAudio=new Audio(ASSET+'hello-slow-drag.m4a');
const softStretchAudio=new Audio(ASSET+'hello-soft-stretch.m4a');
const waxHoldAudio=new Audio(ASSET+'hello-wax-hold.m4a');
const helloRecordings=[quickCrackAudio,waxFallAudio,slowDragAudio,softStretchAudio,waxHoldAudio];
for(const clip of helloRecordings){clip.preload='auto';clip.volume=.5;}
function playHelloRecording(clip){
  if(!st.sound||reduced||clip.paused===false)return;
  clip.currentTime=0;
  clip.play().catch(()=>{});
}
function crackSound(){playHelloRecording(quickCrackAudio);}
function holdCrackSound(){playHelloRecording(waxHoldAudio);}
let shellGestureAudio=null;
function shellDragSound(speed){
  const threshold=shellGestureAudio===quickCrackAudio?.53:.78;
  const clip=speed>=threshold?quickCrackAudio:slowDragAudio;
  if(shellGestureAudio===clip)return;
  shellGestureAudio?.pause();
  waxHoldAudio.pause();
  shellGestureAudio=clip;
  playHelloRecording(clip);
}
function shedSound(){playHelloRecording(waxFallAudio);}
function butterflySound(){
  if(!st.sound||reduced)return;
  audioInit();
  const at=audioContext.currentTime;
  for(const [pitch,delay,volume] of [[659,0,.025],[880,.062,.018],[1319,.126,.012]]){
    const start=at+delay,tone=audioContext.createOscillator(),gain=audioContext.createGain();
    tone.type='sine';tone.frequency.setValueAtTime(pitch,start);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.03);
    gain.gain.exponentialRampToValueAtTime(.0001,start+.41);
    tone.connect(gain).connect(audioMaster);tone.start(start);tone.stop(start+.42);
  }
}
function softSound(release=false,strength=.4){
  if(!st.sound||reduced)return;
  audioInit();const at=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(release?145+strength*40:285,at);osc.frequency.exponentialRampToValueAtTime(release?310+strength*95:165,at+.045);
  if(release)osc.frequency.exponentialRampToValueAtTime(155,at+.15);
  gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(.018+strength*.036,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+.17);
  osc.connect(gain).connect(audioMaster);osc.start(at);osc.stop(at+.18);
  if(release&&strength>.58){
    shellTick(at+.067,255+strength*95,.035*strength,.075);
  }
}
let playedDragRecording=false;
function pullSound(){
  if(playedDragRecording||!st.sound||Math.hypot(st.dragX,st.dragY)<35)return;
  playedDragRecording=true;
  playHelloRecording(softStretchAudio);
}
function crackAt(x,y,defer=false,mode="tap"){
  const body=nearestBody(x,y);if(!body)return false;
  const sorted=st.active.map(i=>({i,d:(st.centers[i][0]-body[0])**2+(st.centers[i][1]-body[1])**2})).filter(v=>!st.broken.has(v.i)&&!st.cracks.has(v.i)&&v.d<125**2).sort((a,b)=>a.d-b.d);
  if(!sorted.length)return false;
  const now=performance.now();
  for(const cell of sorted.slice(0,3))st.cracks.set(cell.i,{at:now+90+random(cell.i+11)*160,mode});
  if(!defer)finishCrack(mode);
  return true;
}
function shedCracks(now){
  let detached=false;
  const batch={remaining:0};
  for(const [i,{at}] of st.cracks){
    if(now<at)continue;
    st.cracks.delete(i);
    st.broken.add(i);
    fragmentAt(...st.centers[i],i,batch);
    detached=true;
  }
  if(!detached)return;
  st.soft=st.broken.size===st.active.length;
  if(st.pressing&&st.soft)st.grabbing=true;
  updateShell();
}
function finishCrack(mode){updateShell();if(mode==="tap"&&!st.pressing)crackSound();hideHint();}
function exposedAt(x,y){
  let nearest=-1,best=Infinity;
  for(let i=0;i<seeds.length;i++){
    const d=(seeds[i][0]-x)**2+(seeds[i][1]-y)**2;
    if(d<best){best=d;nearest=i;}
  }
  return st.soft||st.broken.has(nearest);
}
function coords(e){const r=helloWrap.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H];}
function crackSegment(a,b,speed){
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const count=Math.min(28,Math.max(1,Math.ceil(distance/24)));
  let changed=false;
  for(let k=1;k<=count;k++){const t=k/count;changed=crackAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,true,"slide")||changed;}
  if(changed){finishCrack("slide");shellDragSound(speed);}
}
function hideHint(){hint.classList.remove('is-visible');st.interacted=true;}

setTimeout(()=>hint.classList.remove('is-visible'),7500);
hello.addEventListener('pointerdown',e=>{
  const [x,y]=coords(e),body=nearestBody(x,y);if(!body)return;
  hello.setPointerCapture(e.pointerId);st.pressing=true;st.pressAt=performance.now();st.pressX=body[0];st.pressY=body[1];st.grabX=body[0];st.grabY=body[1];st.dragX=0;st.dragY=0;playedDragRecording=false;st.holdPlayed=false;st.shellMoved=false;st.lastDragAt=st.pressAt;st.lastDrag=[body[0],body[1]];helloWrap.classList.add('pressed');hideHint();
  if(st.sound){audioInit();audioContext.resume();music.volume=.12;}
  st.grabbing=exposedAt(...body);
  if(!st.grabbing){
    crackAt(...body);
    st.grabbing=exposedAt(...body);
  }else softSound();
});
hello.addEventListener('pointermove',e=>{
  const [x,y]=coords(e);helloWrap.style.setProperty('--rx',`${x/W*100}%`);helloWrap.style.setProperty('--ry',`${y/H*100}%`);helloWrap.style.setProperty('--ro',nearestBody(x,y)?'.4':'0');
  if(!st.pressing)return;
  const previous=st.lastDrag??[x,y],now=performance.now();
  const distance=Math.hypot(x-previous[0],y-previous[1]);
  if(distance<2)return;
  const speed=distance*helloWrap.getBoundingClientRect().width/W/Math.max(8,now-st.lastDragAt);
  st.pressX=x;st.pressY=y;st.lastDrag=[x,y];st.lastDragAt=now;
  if(st.grabbing){
    shellGestureAudio?.pause();shellGestureAudio=null;
    waxHoldAudio.pause();
    st.dragX=Math.max(-550,Math.min(550,x-st.grabX));
    st.dragY=Math.max(-460,Math.min(460,y-st.grabY));
    pullSound();
  }else{st.shellMoved=true;crackSegment(previous,[x,y],speed);}

});
function release(){
  if(st.pressing){
    for(const clip of [quickCrackAudio,slowDragAudio,softStretchAudio,waxHoldAudio])clip.pause();
    shellGestureAudio=null;
  }
  if(st.pressing&&st.grabbing)softSound(true,Math.min(1,.22+Math.max(Math.hypot(st.elasticX,st.elasticY),Math.hypot(st.dragX,st.dragY)*.72)/270));st.pressing=false;st.lastDrag=null;helloWrap.classList.remove('pressed');setFriction(0);music.volume=.22;}
hello.addEventListener('pointerup',release);hello.addEventListener('pointercancel',release);hello.addEventListener('pointerleave',()=>helloWrap.style.setProperty('--ro','0'));
addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
hello.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const i=st.active.find(i=>!st.broken.has(i));if(i!==undefined)crackAt(...st.centers[i]);else if(st.soft){st.pressX=W/2;st.pressY=H/2;st.pressing=true;setTimeout(release,200);}}});
let displayedTemperature=-12;
function updateThermometer(progress){
  const thawed=st.active.length?st.broken.size/st.active.length:0;
  const cooling=Math.max(0,Math.min(1,(progress-.30)/.58));
  const thawTemperature=-12+28*thawed;
  const temperature=Math.round(thawTemperature+(1-thawTemperature)*cooling);
  if(temperature===displayedTemperature)return;
  displayedTemperature=temperature;
  const value=(temperature<0?'−':'')+Math.abs(temperature)+'°C';
  resetButton.style.setProperty('--mercury-level',.16+(temperature+12)/28*.84);
  resetButton.title=value+' · Refreeze Hello';
  resetButton.setAttribute('aria-label','Refreeze Hello, temperature '+value);
}
resetButton.addEventListener('click',()=>{
  st.broken.clear();st.cracks.clear();softSource=null;
  st.pressing=false;st.grabbing=false;st.soft=false;
  st.fragments.length=0;st.pressure=0;st.velocity=0;
  st.dragX=st.dragY=st.elasticX=st.elasticY=st.elasticVX=st.elasticVY=0;
  helloWrap.classList.remove('pressed');
  updateShell();
  updateThermometer(0);
  if(rainProgress>0)window.scrollTo({top:0,behavior:'instant'});
});
let soundWanted=true,musicAttempt=0;
function showSound(enabled){
  st.sound=enabled;
  soundButton.textContent=enabled?'SOUND[OFF]':'SOUND[ON]';
  soundButton.setAttribute('aria-pressed',String(enabled));
}
function tryMusic(){
  const attempt=++musicAttempt;
  music.play().then(()=>{
    if(attempt===musicAttempt&&soundWanted)showSound(true);
  },()=>{
    if(attempt===musicAttempt)showSound(false);
  });
}
function unlockSound(event){
  if(soundButton.contains(event.target)||!soundWanted)return;
  if(!st.sound)tryMusic();
  audioInit();
  audioContext.resume().catch(()=>{});
  document.removeEventListener('click',unlockSound,true);
}
document.addEventListener('click',unlockSound,true);
soundButton.addEventListener('click',()=>{
  if(st.sound){
    soundWanted=false;musicAttempt++;showSound(false);music.pause();for(const clip of helloRecordings)clip.pause();setFriction(0);
    return;
  }
  soundWanted=true;audioInit();audioContext.resume().catch(()=>{});tryMusic();
});
tryMusic();


let softSource,softFrame,shellCoverage,shellFeatherAlpha;
function drawSoftBody(p,px,py){
  if(!softSource){
    const source=document.createElement('canvas');
    source.width=W;source.height=H;
    const ctx=source.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(st.after,0,0,W,H);

    softSource=ctx.getImageData(0,0,W,H).data;
    for(let i=3;i<softSource.length;i+=4)if(softSource[i]<8)softSource[i]=0;
    softFrame=hctx.createImageData(W+2*PAD,H+2*PAD);
  }
  const radius=570;
  // Limit the inverse displacement so a hard pull cannot fold the sampling field.
  const pull=Math.hypot(st.elasticX,st.elasticY);
  const travel=Math.min(.91,245/Math.max(1,pull));
  const pullX=st.elasticX*travel,pullY=st.elasticY*travel;
  const left=Math.max(-PAD,Math.floor(px-radius)),right=Math.min(W+PAD,Math.ceil(px+radius));
  const top=Math.max(-PAD,Math.floor(py-radius)),bottom=Math.min(H+PAD,Math.ceil(py+radius));
  const out=softFrame.data;
  const stride=W+2*PAD;
  out.fill(0);
  for(let y=0;y<H;y++)out.set(softSource.subarray(y*W*4,(y+1)*W*4),((y+PAD)*stride+PAD)*4);
  for(let y=top;y<bottom;y++){
    const dy=y-py,anchor=Math.max(0,Math.min(1,(H-42-y)/120));
    for(let x=left;x<right;x++){
      const dx=x-px,q=1-(dx*dx+dy*dy)/(radius*radius);
      if(q<=0)continue;
      const weight=q*q*(.76+.24*anchor);
      const inside=x>=0&&x<W&&y>=0&&y<H;
      const pixel=(y*W+x)*4+3;
      const attached=inside&&shellCoverage?shellCoverage[pixel]/255:0;
      if(attached>.95)continue;
      const nearShell=inside&&shellFeatherAlpha?shellFeatherAlpha[pixel]/255:0;
      const give=weight*(1-attached)*(1-.92*nearShell);
      const sx=x+(dx*.16*p-pullX)*give;
      const sy=y+(dy*.08*p-40*p-pullY)*give;
      const dest=((y+PAD)*stride+x+PAD)*4;
      if(sx<0||sx>W-1||sy<0||sy>H-1){out[dest+3]=0;continue;}
      const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
      const i=(iy*W+ix)*4,j=i+(ix<W-1?4:0),k=iy<H-1?W*4:0;
      const a=(1-fx)*(1-fy)*softSource[i+3],b=fx*(1-fy)*softSource[j+3];
      const c=(1-fx)*fy*softSource[i+k+3],d=fx*fy*softSource[j+k+3];
      const alpha=a+b+c+d;
      out[dest+3]=alpha;
      if(alpha>0)for(let channel=0;channel<3;channel++){
        out[dest+channel]=(a*softSource[i+channel]+b*softSource[j+channel]+c*softSource[i+k+channel]+d*softSource[j+k+channel])/alpha;
      }
    }
  }
  hctx.putImageData(softFrame,0,0);
  if(!st.soft)hctx.drawImage(shell,0,0,W,H);
}
function drawHello(dt){
  if(!st.after)return;
  const softDrag=st.grabbing||st.soft;
  const target=st.pressing?1:0;st.velocity+=(target-st.pressure)*(softDrag?80:54)*dt;st.velocity*=Math.exp(-(softDrag?8.5:10)*dt);st.pressure+=st.velocity*dt;
  if(softDrag){const stiffness=st.pressing?142:174;st.elasticVX+=((st.pressing?(st.dragX||0):0)-st.elasticX)*stiffness*dt;st.elasticVY+=((st.pressing?(st.dragY||0):0)-st.elasticY)*stiffness*dt;const damp=Math.exp(-(st.pressing?13:12)*dt);st.elasticVX*=damp;st.elasticVY*=damp;st.elasticX+=st.elasticVX*dt;st.elasticY+=st.elasticVY*dt;}
  if(!st.helloDirty&&!st.pressing&&Math.abs(st.pressure)<.005&&Math.abs(st.velocity)<.005&&Math.abs(st.elasticX||0)<.5&&Math.abs(st.elasticY||0)<.5)return;
  hctx.clearRect(0,0,hello.width,hello.height);hctx.save();hctx.translate(PAD,PAD);
  const px=st.pressX,py=st.pressY,p=Math.max(-.2,Math.min(1.25,st.pressure));
  if(softDrag&&(Math.abs(p)>=.01||Math.abs(st.elasticX)>=.5||Math.abs(st.elasticY)>=.5))drawSoftBody(p,st.grabX,st.grabY);
  else{hctx.translate(px,py);hctx.scale(1-.027*p,1+.014*p);hctx.translate(-px,-py);hctx.drawImage(st.after,0,0,W,H);if(!st.soft)hctx.drawImage(shell,0,0,W,H);}
  hctx.restore();
  if(softDrag&&(st.pressing||Math.abs(p)>=.01||Math.abs(st.elasticX)>=.5||Math.abs(st.elasticY)>=.5))hello.classList.add('is-rebounding');
  else hello.classList.remove('is-rebounding');
  st.helloDirty=false;
}
function sizeCanvas(c,ctx){const r=hero.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);return [r.width,r.height];}
let vw=innerWidth,vh=innerHeight,lightField=null;function resize(){[vw,vh]=sizeCanvas(shardCanvas,shardCtx);sizeCanvas(lightCanvas,lightCtx);sizeCanvas(transitionCanvas,transitionCtx);sizeCanvas(rainCanvas,rainCtx);lightField=null;}addEventListener('resize',resize);visualViewport?.addEventListener('resize',resize);resize();
function drawFragments(dt){shardCtx.clearRect(0,0,vw,vh);for(const f of st.fragments){
  if(!reduced){f.vy+=480*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;}
  const shellThickness=Math.max(2,Math.round(helloWrap.getBoundingClientRect().width/W*U));
  const unit=shellThickness,x=Math.round(f.x/unit)*unit,y=Math.round(f.y/unit)*unit;
  const blocks=f.r>=35?[[-1,-3],[0,-3],[-2,-2],[-1,-2],[0,-2],[1,-2],[-3,-1],[-2,-1],[-1,-1],[0,-1],[1,-1],[2,-1],[-3,0],[-2,0],[-1,0],[0,0],[1,0],[2,0],[-2,1],[-1,1],[0,1],[1,1],[-1,2],[0,2]]:f.shape===0?[[-2,-1],[-1,-2],[0,-2],[1,-1],[-2,0],[-1,0],[0,0],[1,0],[-1,1],[0,1]]:f.shape===1?[[-1,-1],[0,-1],[1,-1],[-2,0],[-1,0],[0,0],[1,0],[-1,1],[0,1]]:[[-1,-2],[0,-2],[-2,-1],[-1,-1],[0,-1],[-2,0],[-1,0],[-1,1]];
  const count=f.r>22?blocks.length:f.r>12?Math.ceil(blocks.length*.65):Math.ceil(blocks.length*.28);
  const darkEdge=Math.max(1,Math.round(unit*.58));
  for(const [bx,by] of blocks.slice(0,count)){
    const left=x+bx*unit,top=y+by*unit;
    shardCtx.fillStyle=by===-2?'#f4ffff':'#c9e9f4';
    shardCtx.fillRect(left,top,unit,unit);
    if(by===1||bx===1){
      shardCtx.fillStyle='#83aed0';
      if(by===1)shardCtx.fillRect(left,top+unit-darkEdge,unit,darkEdge);
      else shardCtx.fillRect(left+unit-darkEdge,top,darkEdge,unit);
    }
  }
}st.fragments=st.fragments.filter(f=>{
  if(f.y-f.r<vh+12&&f.x>-80&&f.x<vw+80)return true;
  if(--f.batch.remaining===0)shedSound();
  return false;
});}

const light={x:innerWidth*.54,y:innerHeight*.58};
// Ordered thresholds keep the pixel lattice fixed as the light field moves.
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function rebuildLightField(){
  const rx=vw*.73,ry=vh*.65,step=vw<700?4:5;
  const cells=[];
  for(let y=-Math.ceil(ry*1.8/step);y<=Math.ceil(ry*1.8/step);y++){
    for(let x=-Math.ceil(rx*1.5/step);x<=Math.ceil(rx*1.5/step);x++){
      const seed=x*71+y*181;
      cells.push({x:x*step,y:y*step,u:(x*.82+y*.57)*step/rx,v:(-x*.57+y*.82)*step/ry,threshold:(bayer[(y&3)*4+(x&3)]+.5)/16,spark:random(seed+42)});
    }
  }
  lightField={cells,step};
}
function drawLight(t,dt){
  if(!lightField)rebuildLightField();
  const follow=1-Math.exp(-18*dt);
  light.x+=(input.pointer.x-light.x)*follow;light.y+=(input.pointer.y-light.y)*follow;
  lightCtx.clearRect(0,0,vw,vh);
  const {cells,step}=lightField;
  const ox=Math.round(vw*.51/step)*step,oy=Math.round((vh*.49+heroDrift*.38)/step)*step;
  const pointerX=(light.x-ox)/vw,pointerY=(light.y-oy)/vh;
  const sunlight=['#ffe3ac','#ffedc9','#fff4d9','#fff9e9','#fffef8'];
  for(const cell of cells){
    const {x,y,u,v:baseV,threshold,spark}=cell;
    if(ox+x<-step||ox+x>vw+step||oy+y<-step||oy+y>vh+step)continue;
    const dx=x/vw-pointerX,dy=y/vh-pointerY;
    const bend=Math.max(0,1-(dx*dx+dy*dy)*8)**2;
    const v=baseV;
    if(cell.envelope===undefined){
      const ridge=v-.19*Math.sin(u*3.8)-.08*Math.sin(u*7.2);
      const branch=v+.49+.15*Math.sin(u*4.2);
      cell.envelope=Math.max(Math.exp(-1.08*u*u-2.1*ridge*ridge),.69*Math.exp(-1.7*(u+.23)**2-5.2*branch*branch));
    }
    const envelope=cell.envelope;
    const ray=.88+.12*Math.cos(v*23+u*3-t*.86);
    const shimmer=.96+.04*Math.sin(u*9-v*12+t*.59);
    const lift=reduced?0:bend*(.065+.04*Math.cos(v*20+u*4-t*1.2));
    const power=envelope*(ray*shimmer+lift);
    const density=Math.min(.79,Math.max(0,(power-.095)/.86));
    const core=Math.min(1,Math.max(0,(power-.72)/.17));
    if(threshold>=density+(1-density)*core*.62)continue;
    const pulse=reduced||spark>.15?0:Math.max(0,Math.sin(t*(2.5+spark*27)+threshold*49))**10;
    lightCtx.fillStyle=sunlight[Math.min(4,Math.floor(power*4.2+pulse))];
    lightCtx.globalAlpha=Math.min(1,.39+power*.68+core*.18+pulse*.43);
    const left=ox+x,top=oy+y;
    const transition=(spark-.5)*.12;
    if(density>=.43+transition){
      lightCtx.fillRect(left,top,step,step);
    }else if(density>=.19+transition){
      const arm=step>=5?1:0;
      const span=step-2*arm;
      const mid=Math.floor(step/2);
      lightCtx.fillRect(left+arm,top+mid,span,1);
      lightCtx.fillRect(left+mid,top+arm,1,span);
    }else{
      lightCtx.fillRect(left+Math.floor(step/2),top+Math.floor(step/2),1,1);
    }
  }
  lightCtx.globalAlpha=1;
}

const leavesRoot=document.getElementById('leaves');const leaves=[];
const leafIds=["autumn_a_01", "autumn_a_02", "autumn_a_03", "autumn_a_04", "autumn_a_05", "autumn_a_07", "autumn_a_10", "autumn_a_11", "autumn_a_12", "autumn_b_01", "autumn_b_02", "autumn_b_03", "autumn_b_04", "autumn_b_05", "autumn_b_06", "autumn_b_07", "autumn_b_08", "autumn_b_09", "autumn_b_10", "autumn_b_11", "autumn_b_12", "autumn_b_13", "autumn_b_15", "autumn_b_16", "autumn_b_17", "autumn_b_18", "autumn_b_20", "autumn_b_22", "autumn_b_23", "autumn_b_24", "autumn_b_25", "autumn_b_26", "autumn_b_27", "autumn_b_28", "autumn_b_29", "spring_a_02", "spring_a_04", "spring_a_05", "spring_a_06", "spring_a_07", "spring_a_08", "spring_a_09", "spring_a_10", "spring_a_11", "spring_a_12", "spring_a_13", "spring_a_14", "spring_b_01", "spring_b_02", "spring_b_03", "spring_b_04", "spring_b_05", "spring_b_06", "spring_b_07", "spring_b_08", "spring_b_09", "spring_b_10", "spring_b_11", "spring_b_12", "spring_b_13", "spring_b_14", "spring_b_15", "spring_b_16", "spring_b_17", "spring_b_18", "spring_b_19", "spring_b_20"];
function placeLeaf(o){
  const x=o.baseX+Math.sin(o.y/130+o.phase)*o.sway;
  o.el.style.transform=`translate3d(${x}px,${o.y}px,0) rotate(${o.rotation}deg)`;
}
function spawnLeaf(o,initial){
  const occupied=new Set(leaves.filter(v=>v!==o).map(v=>v.id));
  const choices=leafIds.filter(id=>!occupied.has(id));
  const id=choices[Math.floor(Math.random()*choices.length)],size=coarse?82:110;
  o.id=id;
  o.img.onload=()=>{
    const scale=coarse?.42:.5;
    o.size=Math.max(o.img.naturalWidth,o.img.naturalHeight)*scale;
    o.el.style.width=`${o.el.naturalWidth*scale}px`;
  };
  o.size=size;o.baseX=Math.random()*vw;o.y=initial?Math.random()*(vh+size)-size:-size*1.5;o.speed=(coarse?35:42)+Math.random()*43;o.phase=Math.random()*6.28;o.sway=10+Math.random()*25;o.rotation=(Math.random()-.5)*55;o.spin=(Math.random()-.5)*17;
  placeLeaf(o);
  const src=ASSET+'leaves-11/'+id+'.png';
  o.img.src=src;
  const [opacity,palette]=globalThis.leafLighting?.[id]??[.76,['#fff9d7','#ffe490','#efba63']];
  o.lightPalette=palette;
  o.edge.innerHTML=(globalThis.leafEdges?.[id]??[]).map(([x,y,dx,dy,color],i)=>
    '<b style="left:'+x+'%;top:'+y+'%;--dx:'+dx+'px;--dy:'+dy+'px;--delay:'+i%4*16+'ms;--edge-size:'+(i%5===0?7:i%3===0?3:4)+'px;background:'+color+'"></b>').join('');
  o.el.style.setProperty('--leaf-light-opacity',opacity);
  o.el.style.setProperty('--leaf-mask','url("'+(globalThis.leafMasks?.[id]??src)+'")');
}
for(let i=0;i<(coarse?3:6);i++){const el=document.createElement('span'),img=new Image();
  el.className='leaf';img.draggable=false;img.alt='';el.append(img);
  const sparks=document.createElement('i');sparks.className='leaf-sparks';el.append(sparks);leavesRoot.append(el);
  const glint=document.createElement('canvas');glint.className='leaf-glint';el.append(glint);
  const edge=document.createElement('span');edge.className='leaf-edge-flicker';el.append(edge);
  const o={el,img,glint,edge};spawnLeaf(o,true);leaves.push(o);}
let hoveredLeaf=null;
function leafAt(x,y){
  for(const node of document.elementsFromPoint(x,y)){
    if(node===hello){
      if(st.pressing||nearestBody(...coords({clientX:x,clientY:y})))return null;
    }
    if(node.classList.contains('leaf'))return leaves.find(o=>o.el===node)??null;
    if(node.closest('.topbar, .reset'))return null;
  }
  return null;
}
function highlightLeaf(o){
  if(o===hoveredLeaf)return;
  hoveredLeaf?.el.classList.remove('is-lit');
  hoveredLeaf=o;
  hoveredLeaf?.el.classList.add('is-lit');
}
let leafPointer=null;
function updateLeafLight(){
  const o=leafPointer&&leafAt(leafPointer.x,leafPointer.y);
  highlightLeaf(o);
  if(!o)return;
  const rect=o.el.getBoundingClientRect();
  const dx=leafPointer.x-(rect.left+rect.width/2);
  const dy=leafPointer.y-(rect.top+rect.height/2);
  const angle=o.rotation*Math.PI/180,c=Math.cos(angle),d=Math.sin(angle);
  const u=.5+(dx*c+dy*d)/o.el.offsetWidth,v=.5+(-dx*d+dy*c)/o.el.offsetHeight;
  const width=o.el.offsetWidth,height=o.el.offsetHeight;
  drawLeafGlint(o,width,height,u,v,performance.now());

}
function drawLeafGlint(o,width,height,u,v,now){
  if(!width||!height||now-(o.glintAt??-Infinity)<70)return;
  o.glintAt=now;
  const canvas=o.glint;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,width,height);
  const centerX=.5+(u-.5)*.45,centerY=.5+(v-.5)*.45;
  const t=reduced?0:now/1250;
  const size=2.5;
  for(let y=0;y<height;y+=size)for(let x=0;x<width;x+=size){
    const dx=(x+1)/width-centerX,dy=(y+1)/height-centerY;
    const angle=Math.atan2(dy,dx);
    const reach=.57+.075*Math.sin(angle*3+t)+.045*Math.cos(angle*5-t*.6);
    const edge=Math.max(0,1-Math.hypot(dx,dy)/reach);
    const density=edge*edge*(3-2*edge);
    if(random(x*17+y*101)>=Math.min(1,density*1.35))continue;
    ctx.fillStyle=o.lightPalette[density>.69?0:density>.32?1:2];
    ctx.globalAlpha=.22+density*.64;
    ctx.fillRect(x,y,size,size);
  }
  ctx.globalAlpha=1;
}
function clearLeafLight(){leafPointer=null;highlightLeaf(null);}
addEventListener('pointermove',e=>{leafPointer={x:e.clientX,y:e.clientY};updateLeafLight();});
addEventListener('blur',clearLeafLight);
document.addEventListener('pointerleave',clearLeafLight);
function flyButterfly(o,x,y){
  butterflySound();
  highlightLeaf(null);
  const count=Math.max(1,Math.min(4,Math.round(o.el.offsetWidth*o.el.offsetHeight/2400)));
  for(let i=0;i<count;i++)launchButterfly(x,y,i);
  spawnLeaf(o,false);
}
function launchButterfly(x,y,index){
  const butterfly=document.createElement('div');
  butterfly.className='leaf-butterfly';
  butterfly.setAttribute('aria-hidden','true');
  butterfly.innerHTML='<svg viewBox="0 0 72 60" shape-rendering="crispEdges"><g class="wing wing-left"><path d="M36 27H32V21H28V15H24V10H18V6H7V10H3V21H7V27H12V31H24V34H15V38H11V48H16V52H25V48H30V42H34V35H36Z"/><path fill="#fff" stroke="none" d="M7 10H16V13H7ZM11 23H18V26H11Z"/></g><g class="wing wing-right"><g transform="translate(72 0) scale(-1 1)"><path d="M36 27H32V21H28V15H24V10H18V6H7V10H3V21H7V27H12V31H24V34H15V38H11V48H16V52H25V48H30V42H34V35H36Z"/><path fill="#fff" stroke="none" d="M7 10H16V13H7ZM11 23H18V26H11Z"/></g></g><path fill="#fff" d="M35 22h2v22h-2zM31 17h2v4h-2zM33 21h2v3h-2zM39 17h2v4h-2zM37 21h2v3h-2z"/></svg>';
  butterfly.style.left=x+'px';
  butterfly.style.top=y+'px';
  document.body.append(butterfly);
  const direction=(x<innerWidth/2?-1:1)*(index%2?-1:1);
  const exitX=direction<0?-x-80:innerWidth-x+80;
  const phase=index*1.8;
  // Separate body travel from wing strokes. Short climbs alternate with flatter glides.
  const path=t=>{
    const arc=Math.sin(Math.PI*t);
    const advance=t*t*(3-2*t);
    const flutter=Math.sin(2*Math.PI*(3*t+.24*Math.sin(5*t))+phase)*arc;
    const lateral=(Math.sin(t*8.5+phase)-Math.sin(phase))*arc;
    return [exitX*advance+lateral*(48+index*10),-(y+86)*advance+flutter*(17+index*3)];
  };
  const keys=Array.from({length:61},(_,i)=>{
    const t=i/60,[dx,dy]=path(t);
    const [nextX]=path(Math.min(1,t+.018));
    const [prevX]=path(Math.max(0,t-.018));
    const bank=Math.max(-25,Math.min(25,(nextX-prevX)*1.3));
    return {offset:t,transform:'translate('+dx+'px,'+dy+'px) translate(-50%,-50%) rotate('+bank+'deg) scale('+(.52+.43*Math.sin(Math.PI*t**.7))+')',
      opacity:Math.min(1,t*15,(1-t)*16)};
  });
  butterfly.style.setProperty('--wing-tempo',(.43+index*.044)+'s');
  butterfly.animate(keys,{duration:reduced?240:6100+index*430,delay:reduced?0:index*170,fill:'backwards'})
    .finished.then(()=>butterfly.remove(),()=>butterfly.remove());
}
document.addEventListener('click',e=>{
  const o=leafAt(e.clientX,e.clientY);
  if(o)flyButterfly(o,e.clientX,e.clientY);
},true);
function drawLeaves(dt){
  if(reduced)return;
  for(const o of leaves){
    o.y+=o.speed*dt;o.rotation+=o.spin*dt;placeLeaf(o);
    if(o.y>vh+o.size)spawnLeaf(o,false);
  }
  if(leafPointer)updateLeafLight();
}

let rainProgress=0,rainVisible=false,heroDrift=0,umbrellaPoint=null,syncHeroCursor=()=>{};
let rainPixels=[],cloudHello=null,lastRainTap=-Infinity;
loadImage(ASSET+'hello-cloud-aligned.png').then(image=>{cloudHello=image;},()=>{});
const rainAmbience=new Audio(ASSET+'rain-ambience.m4a');
rainAmbience.loop=false;
rainAmbience.preload='auto';
rainAmbience.volume=0;
function rainTap(now,seed){
  if(!st.sound||reduced||now-lastRainTap<86)return;
  audioInit();
  if(audioContext.state!=='running')return;
  lastRainTap=now;
  const at=audioContext.currentTime;
  shellTick(at,950+seed*480,.057,.055);
  shellTick(at+.005,1780+seed*350,.019,.035);
}
// Map the audible portion of the recording to the rain's scroll range.
const rainAudioEnd=6.4;
let rainAudioProgress=0,previousRainAudioProgress=0,rainPlaying=false;
let rainMotionUntil=0,rainSeekAt=0;
function updateRainAudio(dt){
  const progress=rainAudioProgress,advance=progress-previousRainAudioProgress;
  previousRainAudioProgress=progress;
  const now=performance.now(),target=progress*rainAudioEnd;
  if(advance>.00001)rainMotionUntil=now+100;
  const moving=st.sound&&rainVisible&&now<rainMotionUntil&&progress>0&&progress<1&&!document.hidden;
  const fadeIn=Math.min(1,progress/.035),fadeOut=Math.min(1,(1-progress)/.23);
  const wanted=moving?.28*fadeIn*fadeOut*fadeOut:0;
  rainAmbience.volume+=(wanted-rainAmbience.volume)*(1-Math.exp(-dt/(moving?.07:.13)));
  if(!moving){
    if(rainPlaying&&rainAmbience.volume<.001){rainAmbience.pause();rainPlaying=false;rainAmbience.volume=0;}
    return;
  }
  // Smooth rate and correct only substantial drift; repeated audio seeks cause clicks.
  const rate=Math.min(2,Math.max(.65,advance>0?advance*rainAudioEnd/Math.max(dt,.001):rainAmbience.playbackRate));
  rainAmbience.playbackRate+=(rate-rainAmbience.playbackRate)*(1-Math.exp(-dt*7));
  if(rainAmbience.readyState>=1&&(!rainPlaying||(now-rainSeekAt>650&&Math.abs(rainAmbience.currentTime-target)>.8))){
    rainAmbience.currentTime=target;rainSeekAt=now;
  }
  if(!rainPlaying){rainPlaying=true;rainAmbience.play().catch(()=>{rainPlaying=false;});}
}

function collectRainPixels(body){
  const pixels=[];
  for(let y=18;y<H;y+=37)for(let x=18;x<W;x+=37){
    const i=(y*W+x)*4;
    if(body[i+3]<150)continue;
    const seed=random(i+3);
    pixels.push({x:x/W,y:y/H,seed,delay:random(i+7)*.31,color:'rgb('+body[i]+','+body[i+1]+','+body[i+2]+')',prevY:null,hit:null});
  }
  return pixels;
}
function paintRainDrop(x,y,unit,shape){
  const left=Math.round(x),top=Math.round(y);
  if(shape>=.82){
    rainCtx.fillRect(left,top,unit,unit);
    return;
  }
  const belly=shape<.46?2:1;
  rainCtx.fillRect(left,top,unit,unit);
  rainCtx.fillRect(left-unit,top+unit,unit*3,unit*belly);
  rainCtx.fillRect(left,top+unit*(belly+1),unit,unit);
}
function drawHeroTransition(p,now){
  rainVisible=false;
  rainAudioProgress=0;
  rainCtx.clearRect(0,0,vw,vh);
  transitionCtx.clearRect(0,0,vw,vh);
  const paper=Math.max(0,Math.min(1,(p-.33)/.67));
  const tile=7,rows=Math.ceil((24+paper*vh*.73)/tile);
  transitionCtx.fillStyle='#fffefa';
  for(let row=0;row<rows;row++)for(let col=0;col*tile<vw;col++){
    const density=Math.max(0,1-row/rows);
    if(row===0||random(row*967+col*23)<density*density){
      transitionCtx.fillRect(col*tile,vh-(row+1)*tile,tile,tile+1);
    }
  }
  if(p<=.09||reduced){
    for(const drop of rainPixels){drop.hit=null;drop.prevY=null;}
    return;
  }
  const rect=helloWrap.getBoundingClientRect(),bounds=hero.getBoundingClientRect();
  const umbrella=umbrellaPoint&&{x:umbrellaPoint.x-bounds.left,y:umbrellaPoint.y-bounds.top};
  if(cloudHello&&p>.105&&p<.61){
    const appear=Math.max(0,Math.min(1,(p-.105)/.19));
    const disappear=Math.max(0,Math.min(1,(p-.34)/.27));
    const left=rect.left-bounds.left,top=rect.top-bounds.top;
    if(appear<1){
      const columns=128,rows=72;
      const cellW=rect.width/columns,cellH=rect.height/rows;
      for(const revealCloud of [false,true]){
        transitionCtx.save();
        transitionCtx.beginPath();
        for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
          const timing=.22*(col/(columns-1))+.78*random(row*53+col*79);
          if((appear>timing)===revealCloud)transitionCtx.rect(left+col*cellW,top+row*cellH,cellW,cellH);
        }
        transitionCtx.clip();
        if(revealCloud)transitionCtx.drawImage(cloudHello,left,top,rect.width,rect.height);
        else transitionCtx.drawImage(hello,PAD,PAD,W,H,left,top,rect.width,rect.height);
        transitionCtx.restore();
      }
    }else{
      transitionCtx.globalAlpha=1-disappear*disappear*(3-2*disappear);
      transitionCtx.drawImage(cloudHello,left,top,rect.width,rect.height);
      transitionCtx.globalAlpha=1;
    }
  }
  // Let the last drops fall as the hero scrolls out of the viewport.
  const exitProgress=Math.max(0,Math.min(1,(.82-portfolioBody.getBoundingClientRect().top/vh)/1.32));
  const fallProgress=p*.66+exitProgress*.34;
  rainAudioProgress=Math.max(0,Math.min(1,(fallProgress-.225)/.775));
  if(fallProgress>=1)return;
  rainCtx.save();
  rainCtx.translate(bounds.left,bounds.top);
  for(const drop of rainPixels){
    const lateDrop=drop.seed>.84;
    const releaseAt=.225+drop.delay*.44;
    const duration=lateDrop ? .68-drop.delay*.30 : .39-drop.delay*.23;
    const travel=(fallProgress-releaseAt)/duration;
    const q=Math.max(0,Math.min(1,travel));
    if(q===0)continue;
    const pixel=Math.max(0,Math.min(1,(q-.31)/.53));
    let x=rect.left-bounds.left+drop.x*rect.width+(drop.seed-.5)*100*q;
    const originY=rect.top-bounds.top+drop.y*rect.height;
    const endY=vh*(lateDrop?1.40+drop.seed*.11:1.13+drop.seed*.12);
    const y=originY+(endY-originY)*q*q;
    const unit=Math.max(1,Math.round(1+(2.2+drop.seed*1.9)*(1-pixel)));
    const dx=umbrella?x-umbrella.x:0;
    const canopy=umbrella?umbrella.y-25+Math.abs(dx)*.38:0;
    if(!drop.hit&&umbrella&&travel<1.035&&q>.12&&Math.abs(dx)<28&&drop.prevY!==null&&drop.prevY<canopy&&y>=canopy){
      drop.hit={at:now,x,y:canopy,dx,unit,shape:pixel};
      rainTap(now,drop.seed);
    }
    drop.prevY=y;
    const fallFade=lateDrop?1:Math.max(0,1-Math.max(0,travel-.91)*8);
    let opacity=Math.min(1,q*9,Math.max(0,(1-fallProgress)/.13))*fallFade;
    if(drop.hit){
      const age=(now-drop.hit.at)/1000;
      if(age>.54)continue;
      rainVisible=true;
      const {x,y,unit,shape,dx}=drop.hit;
      rainCtx.fillStyle=drop.color;
      rainCtx.globalAlpha=Math.min(1,(.54-age)*4);
      if(age<.042){
        rainCtx.fillRect(Math.round(x-unit),Math.round(y-unit),unit*3,unit);
        continue;
      }
      const t=age-.042;
      const outward=dx<0?-1:1;
      for(let i=0;i<3;i++){
        const side=i===2?-outward:outward;
        const vx=(46+i*25+Math.abs(dx))*side;
        const vy=78+drop.seed*28-i*13;
        const u=Math.max(1,Math.round(unit*(i===0?.84:.55)*(1-t*.55)));
        const phase=i===0?Math.max(.46,shape,t*2.4):1;
        paintRainDrop(x+vx*t,y-vy*t+210*t*t,u,phase);
      }
      continue;
    }
    if(y+bounds.top>vh||y+bounds.top<0||opacity<=0)continue;
    rainVisible=true;
    rainCtx.globalAlpha=opacity;
    rainCtx.fillStyle=drop.color;
    paintRainDrop(x,y,unit,pixel);
  }
  rainCtx.restore();
}
let last=performance.now(),previousScroll=0;
function updateScroll(dt){
  const top=window.scrollY,max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  input.scroll.top=top;input.scroll.velocity=(top-previousScroll)/Math.max(dt,.001);input.scroll.progress=Math.min(1,Math.max(0,top/max));previousScroll=top;
  const p=Math.max(0,Math.min(1,-heroTrack.getBoundingClientRect().top/Math.max(1,heroTrack.offsetHeight-innerHeight+innerHeight*.18)));
  if(p<rainProgress)for(const drop of rainPixels){drop.hit=null;drop.prevY=null;}
  rainProgress=p;
  updateThermometer(p);
  const dissolve=Math.max(0,Math.min(1,cloudHello&&!reduced?(p-.105)/.19:(p-.25)/.39));
  const melt=dissolve*dissolve*(3-2*dissolve);
  helloWrap.style.opacity=cloudHello&&!reduced&&p>.105?'0':String(1-melt);
  hero.style.setProperty('--hello-rise',reduced?'0px':-Math.min(p,.64)*vh*.55+'px');
  heroDrift=reduced?0:Math.min(p,.8)*vh*.29;
  hero.style.setProperty('--hero-drift',heroDrift+'px');
  helloWrap.style.pointerEvents=p>(cloudHello&&!reduced ? .105 : .28)?'none':'';

}
let lastLightFrame=-Infinity;
function updateShellHold(now){
  if(!st.pressing||st.grabbing||st.soft||st.shellMoved||now-st.lastDragAt<190)return;
  if(!st.holdPlayed){
    st.holdPlayed=true;
    shellGestureAudio?.pause();shellGestureAudio=null;
    holdCrackSound();
  }
  if(now-st.lastBreak>145&&crackAt(st.pressX,st.pressY,false,"hold"))st.lastBreak=now;
}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;updateScroll(dt);drawHeroTransition(rainProgress,now);updateRainAudio(dt);syncHeroCursor();if(heroTrack.getBoundingClientRect().bottom>0&&!document.hidden){shedCracks(now);updateShellHold(now);if(st.pressing&&now-(st.lastDragAt??0)>90)setFriction(0);drawHello(dt);drawFragments(dt);drawLeaves(dt);if(now-lastLightFrame>=30){drawLight(reduced?0:now/1000,Math.min(.08,(now-lastLightFrame)/1000));lastLightFrame=now;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);
const helloImages=globalThis.localHelloImages??[ASSET+'hello-before.png',ASSET+'hello-after.png'];
Promise.all(helloImages.map(loadImage)).then(([before,after])=>{
  const sample=document.createElement('canvas');sample.width=W;sample.height=H;const c=sample.getContext('2d');c.drawImage(after,0,0,W,H);st.body=c.getImageData(0,0,W,H).data;
  st.before=before;st.after=after;rainPixels=collectRainPixels(st.body);
  const hits=seeds.map(()=>({x:0,y:0,n:0}));
  for(let y=0;y<H;y+=12)for(let x=0;x<W;x+=12){
    if(st.body[(y*W+x)*4+3]<80)continue;
    let nearest=0,best=Infinity;
    for(let i=0;i<seeds.length;i++){const d=(seeds[i][0]-x)**2+(seeds[i][1]-y)**2;if(d<best){best=d;nearest=i;}}
    hits[nearest].x+=x;hits[nearest].y+=y;hits[nearest].n++;
  }
  st.active=hits.map((v,i)=>v.n?i:-1).filter(i=>i>=0);
  st.centers=hits.map((v,i)=>v.n?[v.x/v.n,v.y/v.n]:seeds[i]);
  updateShell();
}).catch(()=>{hintText.textContent='Hello image could not load';hint.classList.add('is-visible');});
function clock(){document.getElementById('clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());}clock();setInterval(clock,60000);

const weather=document.getElementById('weather');
const weatherConditions={
  0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Cloudy',
  45:'Fog',48:'Freezing fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',
  56:'Light freezing drizzle',57:'Freezing drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',
  66:'Light freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',
  80:'Light showers',81:'Showers',82:'Heavy showers',85:'Snow showers',86:'Heavy snow showers',
  95:'Thunderstorms',96:'Thunderstorms with hail',99:'Thunderstorms with hail'
};
async function refreshWeather(){
  try{
    const params=new URLSearchParams({
      latitude:'39.9042',longitude:'116.4074',timezone:'Asia/Shanghai',forecast_days:'1',
      daily:'weather_code,temperature_2m_min,temperature_2m_max'
    });
    const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params);
    if(!response.ok)throw Error('Weather request failed');
    const {daily}=await response.json();
    const low=daily?.temperature_2m_min?.[0],high=daily?.temperature_2m_max?.[0];
    const condition=weatherConditions[daily?.weather_code?.[0]];
    if(!condition||!Number.isFinite(low)||!Number.isFinite(high))throw Error('Weather data incomplete');
    weather.textContent=condition+' '+Math.round(low)+'°–'+Math.round(high)+'°C';
  }catch{
    weather.textContent='Weather unavailable';
  }
}
refreshWeather();
setInterval(refreshWeather,30*60*1000);

if(matchMedia('(hover: hover) and (pointer: fine)').matches){
  const cursor=document.createElement('div');
  cursor.className='pixel-pointer';
  cursor.setAttribute('aria-hidden','true');
  const trail=Array.from({length:reduced?1:13},(_,i)=>{
    const dot=document.createElement('i');
    dot.style.opacity=i===0?"1":"0";
    cursor.append(dot);
    return {dot,x:0,y:0};
  });
  document.body.append(cursor);
  cursor.hidden=true;
  let pointer=null,frameId=0,lastPointerMove=0;
  syncHeroCursor=()=>{
    const rect=hero.getBoundingClientRect();
    const control=pointer&&document.elementFromPoint(pointer.x,pointer.y)?.closest("a[href],button,input,select,textarea,[role=link]");
    const transitioning=!reduced&&rainProgress>.07&&portfolioBody.getBoundingClientRect().top>innerHeight*.56;
    const inHero=rainProgress<=.07&&pointer&&pointer.y>=rect.top&&pointer.y<rect.bottom&&pointer.x>=rect.left&&pointer.x<rect.right;
    const sunnyLeaf=pointer&&rainProgress>.34&&!rainVisible&&pointer.y>=rect.top&&pointer.y<rect.bottom&&leafAt(pointer.x,pointer.y);
    const er=document.getElementById("ending").getBoundingClientRect();const inEnding=pointer&&pointer.y>=er.top&&pointer.y<er.bottom;
    const active=pointer&&!control&&(transitioning||inHero||sunnyLeaf||inEnding);cursor.classList.toggle("is-cloud",Boolean(inEnding));cursor.classList.toggle("is-shoes",Boolean(inEnding&&pointer&&document.elementFromPoint(pointer.x,pointer.y)?.closest(".is-settled")));
    const umbrella=active&&transitioning&&!sunnyLeaf;
    cursor.hidden=!active;
    cursor.classList.toggle('is-umbrella',Boolean(umbrella));
    document.documentElement.classList.toggle('has-pixel-pointer',Boolean(active));
    umbrellaPoint=umbrella?pointer:null;
    if(active&&!frameId)frameId=requestAnimationFrame(paintPointer);
  };
  function paintPointer(now){
    frameId=0;
    if(!pointer||cursor.hidden)return;
    let target=pointer,moving=false;
    for(const [i,point] of trail.entries()){
      const factor=i===0?1:.29;
      point.x+=(target.x-point.x)*factor;
      point.y+=(target.y-point.y)*factor;
      const size=i===0?(cursor.classList.contains('is-cloud')?86:umbrellaPoint?68:108):Math.max(2,Math.round(23-i*1.65));
      const linger=Math.max(0,1-(now-lastPointerMove-i*17)/540);
      point.dot.style.opacity=i===0?'1':String(Math.max(0,linger)*(1-i/14)*.83);
      moving ||= i>0&&linger>0;
      point.dot.style.transform='translate('+Math.round(point.x-size/2)+'px,'+Math.round(point.y-size/2)+'px)';
      point.dot.style.width=point.dot.style.height=size+'px';
      moving ||= Math.hypot(target.x-point.x,target.y-point.y)>.45;
      target=point;
    }
    if(moving)frameId=requestAnimationFrame(paintPointer);
  }
  addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse')return;
    if(!pointer)for(const point of trail){point.x=event.clientX;point.y=event.clientY;}
    pointer={x:event.clientX,y:event.clientY};
    lastPointerMove=performance.now();
    syncHeroCursor();
  });
  function hidePointer(){
    pointer=null;umbrellaPoint=null;cursor.hidden=true;
    document.documentElement.classList.remove('has-pixel-pointer');
  }
  document.documentElement.addEventListener('pointerleave',hidePointer);
  addEventListener('blur',hidePointer);
}
