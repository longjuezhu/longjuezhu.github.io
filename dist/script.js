const A = './assets/';
const canvas = document.getElementById('hello');
const wrap = document.getElementById('helloWrap');
const ctx = canvas.getContext('2d', { alpha: true });
const W = canvas.width, H = canvas.height, U = 12;
const resetButton = document.getElementById('reset');
const gesture = document.getElementById('gesture');
const soundButton = document.getElementById('sound');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { broken: new Set(), shards: [], pressing: false, sound: false, pointer: null, clock: 0, holdTimer: null };
let before, after, bodyData, audioContext;

function image(src) { return new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; }); }
function seeded(i) { const x = Math.sin(i * 921.317 + 17.19) * 43758.5453; return x - Math.floor(x); }
function clipHalf(poly, nx, ny, limit) {
  const result = [];
  for (let i=0; i<poly.length; i++) {
    const a=poly[i], b=poly[(i+1)%poly.length];
    const da=a[0]*nx+a[1]*ny-limit, db=b[0]*nx+b[1]*ny-limit;
    if (da<=0) result.push(a);
    if ((da<0&&db>0)||(da>0&&db<0)) {
      const t=da/(da-db); result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}
const seeds=[];
for(let row=0;row<4;row++) for(let col=0;col<8;col++) {
  const i=row*8+col;
  seeds.push([105+col*205+(seeded(i+10)-.5)*95, 175+row*165+(seeded(i+70)-.5)*70]);
}
const cells=seeds.map((s,i)=>{
  let p=[[0,0],[W,0],[W,H],[0,H]];
  for(let j=0;j<seeds.length;j++) if(j!==i) {
    const t=seeds[j],nx=t[0]-s[0],ny=t[1]-s[1],limit=(t[0]*t[0]+t[1]*t[1]-s[0]*s[0]-s[1]*s[1])/2;
    p=clipHalf(p,nx,ny,limit); if(!p.length) break;
  }
  return p.map(v=>[Math.round(v[0]/U),Math.round(v[1]/U)]);
});
const smallW=Math.ceil(W/U),smallH=Math.ceil(H/U);
const maskCanvas=document.createElement('canvas'); maskCanvas.width=smallW;maskCanvas.height=smallH;
const maskCtx=maskCanvas.getContext('2d');
const shellCanvas=document.createElement('canvas');shellCanvas.width=W;shellCanvas.height=H;
const shellCtx=shellCanvas.getContext('2d');

function path(c, points, scale=1) {
  if(!points.length)return;
  c.beginPath();c.moveTo(points[0][0]*scale,points[0][1]*scale);
  for(let i=1;i<points.length;i++)c.lineTo(points[i][0]*scale,points[i][1]*scale);
  c.closePath();
}
function maskFor(indices) {
  maskCtx.clearRect(0,0,smallW,smallH);
  maskCtx.fillStyle='#fff';maskCtx.fillRect(0,0,smallW,smallH);
  maskCtx.globalCompositeOperation='destination-out';maskCtx.fillStyle='#000';
  for(const i of indices){path(maskCtx,cells[i]);maskCtx.fill();}
  maskCtx.globalCompositeOperation='source-over';
  shellCtx.clearRect(0,0,W,H);shellCtx.globalCompositeOperation='source-over';shellCtx.drawImage(before,0,0,W,H);
  shellCtx.globalCompositeOperation='destination-in';shellCtx.imageSmoothingEnabled=false;
  shellCtx.drawImage(maskCanvas,0,0,W,H);shellCtx.globalCompositeOperation='source-over';
}
function makeShard(i) {
  const p=cells[i];if(!p.length)return null;
  const xs=p.map(q=>q[0]*U),ys=p.map(q=>q[1]*U);
  const x=Math.max(0,Math.floor(Math.min(...xs))),y=Math.max(0,Math.floor(Math.min(...ys)));
  const w=Math.min(W-x,Math.ceil(Math.max(...xs)-x)),h=Math.min(H-y,Math.ceil(Math.max(...ys)-y));
  if(w<15||h<15)return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const cc=c.getContext('2d');cc.save();cc.translate(-x,-y);path(cc,p,U);cc.clip();cc.drawImage(before,0,0,W,H);cc.restore();
  return {image:c,x,y,vx:(seeded(i+100)-.5)*6,vy:-2-seeded(i+200)*3,rot:0,vr:(seeded(i+300)-.5)*.05,life:1};
}
function playCrack() {
  if(!state.sound||reduceMotion)return;
  audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
  const now=audioContext.currentTime;
  for(let j=0;j<3;j++){
    const length=Math.floor(audioContext.sampleRate*.11),buffer=audioContext.createBuffer(1,length,audioContext.sampleRate),data=buffer.getChannelData(0);
    for(let k=0;k<length;k++){const env=Math.exp(-k/(length*(.12+j*.05)));data[k]=(Math.random()*2-1)*env*.42;}
    const src=audioContext.createBufferSource();src.buffer=buffer;
    const filter=audioContext.createBiquadFilter();filter.type='highpass';filter.frequency.value=920+j*420;
    const gain=audioContext.createGain();gain.gain.value=.38;
    src.connect(filter).connect(gain).connect(audioContext.destination);src.start(now+j*.042);
  }
}
function hit(x,y) {
  if(!bodyData)return false;
  const ix=Math.max(0,Math.min(W-1,Math.floor(x))),iy=Math.max(0,Math.min(H-1,Math.floor(y)));
  return bodyData[(iy*W+ix)*4+3]>80;
}
function crack(x,y) {
  if(!hit(x,y))return;
  const sorted=seeds.map((s,i)=>({i,d:(s[0]-x)**2+(s[1]-y)**2})).sort((a,b)=>a.d-b.d);
  const next=sorted.find(v=>!state.broken.has(v.i));if(!next)return;
  const count=state.broken.size===0?2:1;
  for(const cell of sorted.filter(v=>!state.broken.has(v.i)).slice(0,count)){
    state.broken.add(cell.i);
    const shard=makeShard(cell.i);if(shard)state.shards.push(shard);
  }
  maskFor(state.broken);playCrack();
  gesture.textContent=state.broken.size>16?'SOFT AGAIN':'KEEP SQUEEZING ↗';
  resetButton.hidden=false;
}
function coords(e) { const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]; }
canvas.addEventListener('pointerdown',e=>{const [x,y]=coords(e);if(!hit(x,y))return;canvas.setPointerCapture(e.pointerId);state.pressing=true;state.pointer=[x,y];wrap.classList.remove('bounce');wrap.classList.add('pressed');crack(x,y);state.holdTimer=setInterval(()=>{if(state.pressing&&state.pointer)crack(...state.pointer)},340);});
canvas.addEventListener('pointermove',e=>{const [x,y]=coords(e);wrap.style.setProperty('--rx',`${x/W*100}%`);wrap.style.setProperty('--ry',`${y/H*100}%`);wrap.style.setProperty('--ro',hit(x,y)?'.45':'0');if(state.pressing)state.pointer=[x,y];});
function release(){if(!state.pressing)return;state.pressing=false;clearInterval(state.holdTimer);wrap.classList.remove('pressed');wrap.classList.add('bounce');setTimeout(()=>wrap.classList.remove('bounce'),600);}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('pointerleave',()=>wrap.style.setProperty('--ro','0'));
canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();crack(W*(.25+seeded(state.broken.size+12)*.5),H*(.3+seeded(state.broken.size+40)*.45));}});
resetButton.addEventListener('click',()=>{state.broken.clear();state.shards=[];maskFor(state.broken);resetButton.hidden=true;gesture.innerHTML='PRESS &amp; HOLD TO CRACK <span>↗</span>';});
soundButton.addEventListener('click',()=>{state.sound=!state.sound;soundButton.setAttribute('aria-pressed',String(state.sound));soundButton.textContent=state.sound?'SOUND[✓]':'SOUND[\\]';});

function render(){
  ctx.clearRect(0,0,W,H);
  if(after){ctx.drawImage(after,0,0,W,H);ctx.drawImage(shellCanvas,0,0,W,H);}
  if(!reduceMotion){
    for(const s of state.shards){s.vy+=.085;s.x+=s.vx;s.y+=s.vy;s.rot+=s.vr;s.life-=.004;
      if(s.life>0){ctx.save();ctx.globalAlpha=Math.min(1,s.life*1.8);ctx.translate(s.x+s.image.width/2,s.y+s.image.height/2);ctx.rotate(s.rot);ctx.drawImage(s.image,-s.image.width/2,-s.image.height/2);ctx.restore();}}
    state.shards=state.shards.filter(s=>s.life>0&&s.y<H+200);
  }
  requestAnimationFrame(render);
}
Promise.all([image(A+'hello-before.png'),image(A+'hello-after.png')]).then(([b,a])=>{
  before=b;after=a;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(before,0,0,W,H);bodyData=x.getImageData(0,0,W,H).data;maskFor(state.broken);render();
}).catch(()=>{gesture.textContent='HELLO IMAGE COULD NOT LOAD';});

const leafPlacements=[
  [8,-4,62,-19,8],[14,74,108,23,23],[35,18,38,24,1],[47,89,96,-28,40],[69,3,103,20,14],[87,17,85,-33,35],[95,60,129,15,8],[78,73,61,24,45],[25,40,45,34,13],[55,59,28,-12,6],[3,52,51,25,11],[62,22,37,9,28]
];
const leaves=document.getElementById('leaves');
leafPlacements.forEach(([x,y,size,rot,id],i)=>{const im=new Image();im.className='leaf';im.src=A+`leaf_${String(id).padStart(2,'0')}.png`;im.style.cssText=`left:${x}%;top:${y}%;--size:${size}px;--rot:${rot}deg;--dur:${5+seeded(i)*8}s;--delay:${-seeded(i+50)*5}s`;leaves.append(im);});
const hero=document.querySelector('.hero'),light=document.querySelector('.sunlight');
function onScroll(){const track=document.querySelector('.hero-track');const p=Math.max(0,Math.min(1,-track.getBoundingClientRect().top/(track.offsetHeight-innerHeight||1)));hero.style.transform=`scale(${1-p*.075}) translateY(${-p*28}px)`;hero.style.opacity=String(1-p*.55);light.style.translate=`${p*10}% ${p*6}%`;}
addEventListener('scroll',onScroll,{passive:true});onScroll();
function clock(){document.getElementById('clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());}clock();setInterval(clock,60000);
