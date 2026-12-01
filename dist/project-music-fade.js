(()=>{
 let state;try{state=JSON.parse(sessionStorage.getItem('portfolio-music-handoff'));sessionStorage.removeItem('portfolio-music-handoff');}catch{return;}
 if(!state||Date.now()-state.at>15000)return;
 const src=new URL('./assets/study-with-me-loop.mp3',document.currentScript.src).href;
 const audio=new Audio(src);audio.preload='auto';audio.volume=Math.max(0,Math.min(1,state.volume));
 audio.addEventListener('loadedmetadata',()=>{
  audio.currentTime=(state.time+(Date.now()-state.at)/1000)%audio.duration;
  audio.play().then(()=>{
   const start=performance.now(),volume=audio.volume;
   function fade(now){const progress=Math.max(0,Math.min(1,(now-start)/7000));audio.volume=volume*(.5+.5*Math.cos(Math.PI*progress));if(progress<1)requestAnimationFrame(fade);else{audio.pause();audio.src='';}}
   requestAnimationFrame(fade);
  }).catch(()=>{});
 },{once:true});
 addEventListener('pagehide',()=>audio.pause(),{once:true});
})();