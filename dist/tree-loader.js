(()=>{
const visitKey='portfolio-tree-loaded';
try{if(sessionStorage.getItem(visitKey)==='yes')return;}catch{}
const css=document.createElement('style');css.textContent='html.tree-loading{overflow:hidden}#tree-loader{position:fixed;inset:0;z-index:2147483647;background:#fffefa;display:grid;place-content:center;justify-items:center;transition:opacity .3s}#tree-loader canvas{width:175px;height:175px;image-rendering:pixelated}#tree-loader p{font:12px monospace;color:#526971;margin:0}';document.head.append(css);document.documentElement.classList.add('tree-loading');
const sheet=new Image();sheet.src='./assets/loading-tree-frames.png';let progress=0,ctx,gate,animationFrame=0;
function paint(){if(!ctx||!sheet.complete||!sheet.naturalWidth)return;const f=Math.min(47,animationFrame);ctx.clearRect(0,0,175,175);ctx.drawImage(sheet,(f%8)*175,Math.floor(f/8)*175,175,175,0,0,175,175);const data=ctx.getImageData(0,0,175,175);for(let i=0;i<data.data.length;i+=4){if(data.data[i]>237&&data.data[i+1]>237&&data.data[i+2]>237)data.data[i+3]=0;}ctx.putImageData(data,0,0);gate.querySelector('p').textContent=Math.round(progress*100)+'%';}
sheet.onload=paint;
function start(){gate=document.createElement('div');gate.id='tree-loader';gate.setAttribute('role','status');gate.setAttribute('aria-label','首页加载中');gate.innerHTML='<canvas width="175" height="175" aria-hidden="true"></canvas><p>0%</p>';document.body.append(gate);ctx=gate.querySelector('canvas').getContext('2d',{willReadFrequently:true});paint();
const imgs=[...document.querySelectorAll('.hero img')];let done=0;const total=imgs.length+2;
const tick=()=>{done++;progress=Math.min(1,done/total);};
const wait=img=>img.complete&&img.naturalWidth?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});
const bg=new Image();bg.src='./assets/background.png';
const tasks=[...imgs.map(wait),wait(bg),new Promise(resolve=>{if(document.readyState==='complete')resolve();else addEventListener('load',resolve,{once:true});})].map(p=>p.then(tick));
function finish(){try{sessionStorage.setItem(visitKey,'yes');}catch{}progress=1;paint();setTimeout(()=>{gate.style.opacity='0';document.documentElement.classList.remove('tree-loading');setTimeout(()=>gate.remove(),320);},180);}
const durations=[80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80];
const animation=new Promise(resolve=>{
 const play=()=>{let index=0;animationFrame=0;paint();function next(){setTimeout(()=>{index++;if(index>=durations.length){resolve();return;}animationFrame=index;paint();next();},durations[index]*2);}next();};
 if(sheet.complete&&sheet.naturalWidth)play();else{sheet.addEventListener('load',play,{once:true});sheet.addEventListener('error',resolve,{once:true});}
});
Promise.all([animation,Promise.race([Promise.all(tasks),new Promise(resolve=>setTimeout(resolve,12000))])]).then(finish);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();