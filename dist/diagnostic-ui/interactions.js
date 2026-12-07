(()=>{
const body=document.body, sidebar=document.getElementById('case-sidebar'), sidebarToggle=document.querySelector('.sidebar-toggle');
const scrollTrack=document.createElement('div'),scrollThumb=document.createElement('div');
scrollTrack.className='case-scroll-track';scrollThumb.className='case-scroll-thumb';scrollTrack.append(scrollThumb);body.append(scrollTrack);
function updateScrollThumb(){const doc=document.documentElement,range=Math.max(0,doc.scrollHeight-innerHeight),track=scrollTrack.clientHeight;const height=Math.max(24,Math.min(track*.5,track*innerHeight/doc.scrollHeight*.5));scrollThumb.style.height=height+'px';scrollThumb.style.transform=`translateY(${range?scrollY/range*(track-height):0}px)`;scrollTrack.hidden=!range}
addEventListener('scroll',updateScrollThumb,{passive:true});addEventListener('resize',updateScrollThumb);addEventListener('load',updateScrollThumb);new ResizeObserver(updateScrollThumb).observe(document.documentElement);updateScrollThumb();
let scrollDrag=null;scrollTrack.addEventListener('pointerdown',e=>{e.preventDefault();scrollTrack.setPointerCapture(e.pointerId);scrollDrag={y:e.clientY,scrollY};if(e.target!==scrollThumb){const ratio=(e.clientY-scrollTrack.getBoundingClientRect().top-scrollThumb.offsetHeight/2)/(scrollTrack.clientHeight-scrollThumb.offsetHeight);scrollTo(0,Math.max(0,Math.min(1,ratio))*(document.documentElement.scrollHeight-innerHeight));scrollDrag={y:e.clientY,scrollY}}});scrollTrack.addEventListener('pointermove',e=>{if(!scrollDrag)return;const ratio=(e.clientY-scrollDrag.y)/(scrollTrack.clientHeight-scrollThumb.offsetHeight);scrollTo(0,scrollDrag.scrollY+ratio*(document.documentElement.scrollHeight-innerHeight))});scrollTrack.addEventListener('pointerup',()=>scrollDrag=null);scrollTrack.addEventListener('pointercancel',()=>scrollDrag=null);
sidebarToggle.textContent='';
const mobile=matchMedia('(max-width:1050px)');
let userToggled=false;
function setSidebar(open){body.classList.toggle('sidebar-closed',!open);sidebarToggle.setAttribute('aria-expanded',String(open));sidebarToggle.setAttribute('aria-label',open?'收起侧边导航':'展开侧边导航');sidebarToggle.textContent=mobile.matches?'目录':(open?'收起目录':'展开目录');sidebar.setAttribute('aria-hidden',String(!open));}
setSidebar(false);
mobile.addEventListener('change',()=>{if(!userToggled)setSidebar(false)});
sidebarToggle.addEventListener('click',()=>{userToggled=true;setSidebar(body.classList.contains('sidebar-closed'))});
for(const group of document.querySelectorAll('.nav-group')){const row=group.querySelector('.nav-row'),button=group.querySelector('.nav-expand'),link=group.querySelector('.nav-primary');row.addEventListener('click',e=>{e.preventDefault();const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',(open?'收起':'展开')+link.textContent+'的子目录');document.getElementById(button.getAttribute('aria-controls')).hidden=!open})}
const links=[...document.querySelectorAll('.nav-link')];
links.forEach(link=>link.addEventListener('click',()=>{if(mobile.matches&&!link.closest('.nav-row'))setSidebar(false)}));
document.addEventListener('click',e=>{if(!body.classList.contains('sidebar-closed')&&!sidebar.contains(e.target)&&!sidebarToggle.contains(e.target)&&!e.target.closest('.image-viewer'))setSidebar(false)});
const targets=links.map(a=>({a,node:document.getElementById(a.dataset.target)})).filter(x=>x.node);
let ticking=false;
function updateCurrent(){ticking=false;let selected=targets[0];for(const t of targets){if(t.node.getBoundingClientRect().top<=Math.max(110,innerHeight*.28))selected=t;else break}for(const {a} of targets)a.removeAttribute('aria-current');if(selected)selected.a.setAttribute('aria-current','location')}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(updateCurrent)}},{passive:true});updateCurrent();
const viewer=document.getElementById('image-viewer'), viewImage=document.getElementById('viewer-image');let scale=1,x=0,y=0,oldFocus=null,dragged=false,wasMulti=false,pinch=null;const pointers=new Map();
function paint(){viewImage.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale('+scale+')'}
function open(src,alt){oldFocus=document.activeElement;viewImage.src=src;viewImage.alt=alt||'放大图片';scale=1;x=0;y=0;dragged=false;wasMulti=false;pinch=null;pointers.clear();paint();viewer.hidden=false;body.style.overflow='hidden';viewer.focus()}
function close(){viewer.hidden=true;body.style.overflow='';viewImage.removeAttribute('src');pointers.clear();if(oldFocus?.focus)oldFocus.focus()}
viewer.tabIndex=-1;
for(const img of document.querySelectorAll('main .figures img')){img.tabIndex=0;img.addEventListener('click',()=>open(img.currentSrc||img.src,img.alt));img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(img.currentSrc||img.src,img.alt)}})}
function point(e){return {x:e.clientX,y:e.clientY}}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function midpoint(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
viewer.addEventListener('pointerdown',e=>{e.preventDefault();viewer.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:distance(a,b),scale,x,y,mid:midpoint(a,b)};wasMulti=true}else if(pointers.size===1){dragged=false}viewer.classList.add('is-dragging')});
viewer.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),next=point(e);pointers.set(e.pointerId,next);if(pointers.size===2&&pinch){const [a,b]=[...pointers.values()],mid=midpoint(a,b);scale=Math.min(6,Math.max(1,pinch.scale*distance(a,b)/Math.max(1,pinch.distance)));x=pinch.x+mid.x-pinch.mid.x;y=pinch.y+mid.y-pinch.mid.y;dragged=true}else if(pointers.size===1){const dx=next.x-old.x,dy=next.y-old.y;if(Math.hypot(dx,dy)>1){x+=dx;y+=dy;dragged=true}}paint()});
function end(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(pointers.size===0){viewer.classList.remove('is-dragging');if(!dragged&&!wasMulti)close();dragged=false;wasMulti=false}}
viewer.addEventListener('pointerup',end);viewer.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(!pointers.size)viewer.classList.remove('is-dragging')});
viewer.addEventListener('wheel',e=>{e.preventDefault();const prev=scale;scale=Math.min(6,Math.max(1,scale*Math.exp(-e.deltaY*.0015)));const cx=e.clientX-innerWidth/2,cy=e.clientY-innerHeight/2;const ratio=scale/prev;x=cx-(cx-x)*ratio;y=cy-(cy-y)*ratio;paint()},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!viewer.hidden)close();else if(mobile.matches)setSidebar(false)}});
})();



const homeLink=document.createElement('a');homeLink.className='mobile-home-link';homeLink.href='https://longjuezhu.github.io/';homeLink.textContent='返回首页';document.body.append(homeLink);
