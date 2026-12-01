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