(()=>{
const visitKey='portfolio-tree-loaded';
try{if(sessionStorage.getItem(visitKey)==='yes'){document.documentElement.classList.add('portfolio-ready');return;}}catch{}
const css=document.createElement('style');css.textContent='html:not(.portfolio-ready),html:not(.portfolio-ready) body,html:not(.portfolio-ready) body *{cursor:auto!important}html:not(.portfolio-ready) #tree-loader button{cursor:pointer!important}html.tree-loading{overflow:hidden;background:#fffefa}html.tree-loading body{visibility:hidden}html.tree-loading #tree-loader{visibility:visible}#tree-loader{position:fixed;inset:0;z-index:2147483647;background:#fffefa;display:grid;place-content:center;justify-items:center;transition:opacity .3s}#tree-loader canvas{width:175px;height:175px;image-rendering:pixelated}#tree-loader p{font:12px monospace;color:#526971;margin:0}';document.head.append(css);document.documentElement.classList.add('tree-loading');
const sheet=new Image();sheet.src='./assets/loading-tree-frames.png';let progress=0,ctx,gate,animationFrame=0,animationProgress=0,resourceProgress=0;
function sync(){progress=Math.min(animationProgress,resourceProgress);animationFrame=Math.floor(progress*47);paint();}
function paint(){if(!ctx||!sheet.complete||!sheet.naturalWidth)return;const f=Math.min(47,animationFrame);ctx.clearRect(0,0,175,175);ctx.drawImage(sheet,(f%8)*175,Math.floor(f/8)*175,175,175,0,0,175,175);const data=ctx.getImageData(0,0,175,175);for(let i=0;i<data.data.length;i+=4){if(data.data[i]>237&&data.data[i+1]>237&&data.data[i+2]>237)data.data[i+3]=0;}ctx.putImageData(data,0,0);gate.querySelector('p').textContent=Math.round(progress*100)+'%';}
sheet.onload=paint;
function start(){gate=document.createElement('div');gate.id='tree-loader';gate.setAttribute('role','status');gate.setAttribute('aria-label','首页加载中');gate.innerHTML='<canvas width="175" height="175" aria-hidden="true"></canvas><p>0%</p>';document.body.append(gate);ctx=gate.querySelector('canvas').getContext('2d',{willReadFrequently:true});paint();
const imgs=[...document.querySelectorAll('.hero img')];let done=0;const audioFiles=['study-with-me-loop.mp3','hello-quick-crack.m4a','hello-wax-fall.m4a','hello-slow-drag.m4a','hello-soft-stretch.m4a','hello-wax-hold.m4a','leaf-step-1.m4a','leaf-step-2.m4a','thanks-drop-1.mp3','thanks-drop-2.mp3'];const total=imgs.length+2+audioFiles.length;
const tick=()=>{done++;resourceProgress=Math.min(1,done/total);sync();};
const wait=img=>img.complete&&img.naturalWidth?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});
const bg=new Image();bg.src='./assets/background.png';
const tasks=[...audioFiles.map(name=>fetch('./assets/'+name).then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();})),...imgs.map(wait),wait(bg),new Promise(resolve=>{if(document.readyState==='complete')resolve();else addEventListener('load',resolve,{once:true});})].map(p=>p.then(tick));
function finish(){try{sessionStorage.setItem(visitKey,'yes');}catch{}progress=1;paint();setTimeout(()=>{gate.style.opacity='0';document.documentElement.classList.add('portfolio-ready');document.documentElement.classList.remove('tree-loading');setTimeout(()=>gate.remove(),320);},180);}
const durations=[80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80];
const animation=new Promise(resolve=>{
 const play=()=>{let index=0;animationFrame=0;paint();function next(){setTimeout(()=>{index++;if(index>=durations.length){animationProgress=1;sync();resolve();return;}animationProgress=index/48;sync();next();},durations[index]*2);}next();};
 if(sheet.complete&&sheet.naturalWidth)play();else{sheet.addEventListener('load',play,{once:true});sheet.addEventListener('error',resolve,{once:true});}
});
function enter(){Promise.resolve().then(()=>window.portfolioStartAudio?.()).then(finish,()=>{
const button=document.createElement('button');button.textContent='进入';button.style.cssText='border:0;background:transparent;color:#263c50;padding:16px 32px;min-width:100px;min-height:48px;font:16px/1.5 Arial,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent';gate.querySelector('p').textContent='';gate.append(button);button.onclick=()=>{const result=window.portfolioStartAudio?.();Promise.resolve(result).then(finish,()=>{gate.querySelector('p').textContent='声音未能启动，请再次点击';});};
});}
Promise.all([animation,Promise.all(tasks)]).then(enter,()=>{gate.querySelector('p').textContent='部分资源加载失败，请重试';const b=document.createElement('button');b.textContent='重新加载';b.onclick=()=>location.reload();gate.append(b);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();