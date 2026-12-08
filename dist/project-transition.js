(()=>{
 let projectFrame=null,fadeFrame=0,savedScroll=0,homeMusicVolume=.22;
 function closeProject(){
   if(fadeFrame)cancelAnimationFrame(fadeFrame);fadeFrame=0;
   projectFrame?.remove();projectFrame=null;document.body.classList.remove('viewing-project');
   window.scrollTo({top:savedScroll,behavior:'instant'});busy=false;
   if(st.sound){music.volume=homeMusicVolume;music.play().catch(()=>{});}else music.pause();
 }
 addEventListener('popstate',closeProject);
 function enterProject(link){
   const url=new URL(link.href,location.href);
   if(url.origin!==location.origin){location.assign(link.href);return;}
   sessionStorage.removeItem('portfolio-music-handoff');
   savedScroll=scrollY;homeMusicVolume=music.volume||.22;
   const frame=document.createElement('iframe');frame.className='portfolio-project-frame';frame.title=link.querySelector('img')?.alt||'项目详情';
   frame.src=link.href;projectFrame=frame;document.body.append(frame);
   document.querySelectorAll('.project-ripple-transition').forEach(el=>el.remove());
   document.body.classList.add('viewing-project');
   history.pushState({portfolioProject:true},'',location.pathname+location.search+'#project');
   frame.addEventListener('load',()=>{
     if(projectFrame!==frame)return;
     try{
       const doc=frame.contentDocument;let swipeStart=null,backSwipe=false;
       doc.addEventListener('touchstart',event=>{
         if(event.touches.length!==1)return;
         const t=event.touches[0];swipeStart=t.clientX<36?{x:t.clientX,y:t.clientY}:null;backSwipe=false;
       },{passive:true});
       doc.addEventListener('touchmove',event=>{
         if(!swipeStart||event.touches.length!==1)return;
         const t=event.touches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;
         if(Math.abs(dy)>35&&Math.abs(dy)>Math.abs(dx)){swipeStart=null;return;}
         if(dx>20&&dx>Math.abs(dy)*1.8){backSwipe=dx>85;if(event.cancelable)event.preventDefault();}
       },{passive:false});
       doc.addEventListener('touchend',()=>{if(backSwipe&&projectFrame===frame){closeProject();if(history.state?.portfolioProject)history.back();}swipeStart=null;backSwipe=false;},{passive:true});
       doc.addEventListener('click',event=>{
         const a=event.target.closest('a');if(!a)return;
         const target=new URL(a.href,location.href);
         if(target.origin===location.origin&&(target.pathname==='/'||target.pathname==='/index.html')){
           event.preventDefault();closeProject();if(history.state?.portfolioProject)history.back();
         }
       });
     }catch{}

     if(st.sound&&!music.paused){
       const start=performance.now(),volume=music.volume;
       function fade(now){
         const p=Math.min(1,(now-start)/7000);
         music.volume=st.sound?volume*(.5+.5*Math.cos(Math.PI*p)):0;
         if(p<1)fadeFrame=requestAnimationFrame(fade);else{music.pause();music.volume=volume;fadeFrame=0;}
       }
       fadeFrame=requestAnimationFrame(fade);
     }
   },{once:true});
 }
 let busy=false;
 document.querySelectorAll('.project-image-link').forEach(link=>link.addEventListener('click',event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank')return;
  event.preventDefault();if(busy)return;busy=true;
  enterProject(link);
 }));
 addEventListener('pageshow',()=>{busy=false;document.querySelectorAll('.project-ripple-transition').forEach(el=>el.remove());});
})();