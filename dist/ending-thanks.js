(() => {
  const lettering=document.querySelector('.thanks-lettering');
  const image=lettering.querySelector('img');
  const canvas=lettering.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let pointer=null,visible=false,frame=0;
  function draw(now){
    frame=0;
    if(!visible||reduced.matches||!image.naturalWidth){
      lettering.classList.remove('is-flowing');
      canvas.hidden=true;
      return;
    }
    const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);
    if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const width=image.clientWidth,height=image.clientHeight;
    const x=(w-width)/2,y=(h-height)/2,t=now/1000;
    ctx.clearRect(0,0,w,h);
    for(let row=0;row<height;row+=2){
      const v=row/height,band=Math.min(2,height-row);
      const local=pointer?Math.exp(-20*(v-pointer.y)**2):0;
      const offset=Math.sin(v*16-t*1.5)*(2+local*9)+Math.sin(v*7+t)*2;
      ctx.drawImage(image,0,v*image.naturalHeight,image.naturalWidth,band/height*image.naturalHeight,x+offset,y+row,width,band);
    }
    canvas.hidden=false;
    lettering.classList.add('is-flowing');
    frame=requestAnimationFrame(draw);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
  lettering.addEventListener('pointermove',event=>{
    const rect=lettering.getBoundingClientRect();
    pointer={y:(event.clientY-rect.top)/rect.height};
  });
  lettering.addEventListener('pointerleave',()=>{pointer=null;});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(lettering);
  image.addEventListener('load',schedule);
  reduced.addEventListener('change',schedule);
})();
