(()=>{
const key='portfolio-access-v2';
try{if(sessionStorage.getItem(key)==='granted')return;}catch{}
const style=document.createElement('style');style.textContent=`html{overflow:hidden!important}body{visibility:hidden!important;position:fixed!important;inset:0!important;overflow:hidden!important}#portfolio-access{visibility:visible!important;position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#d9e9f7;color:#151b1d;font:16px/1.6 Arial,sans-serif;padding:24px;box-sizing:border-box}#portfolio-access form{width:min(100%,340px)}#portfolio-access h1{font-size:25px;letter-spacing:-1px;margin:0 0 12px}#portfolio-access label{display:block;margin-bottom:8px}#portfolio-access input{box-sizing:border-box;width:100%;padding:14px;border:1px solid #94adc2;background:#fffefa;font:inherit;border-radius:0}#portfolio-access button{width:100%;margin-top:14px;padding:12px;background:#151b1d;color:white;border:0;font:inherit;cursor:pointer}#portfolio-access p{min-height:26px;margin:10px 0;color:#904644}#portfolio-access input:focus-visible,#portfolio-access button:focus-visible{outline:2px solid #396b9a;outline-offset:3px}`;document.head.append(style);
function mount(){
const gate=document.createElement('section');gate.id='portfolio-access';gate.setAttribute('aria-label','作品集访问验证');
gate.innerHTML='<form><h1>JUEJUEZI.DESIGN</h1><label for="portfolio-password">请输入访问密码</label><input id="portfolio-password" type="password" autocomplete="current-password" required aria-describedby="portfolio-access-error"><button type="submit">进入作品集</button><p id="portfolio-access-error" role="status" aria-live="polite"></p></form>';
document.body.append(gate);const input=gate.querySelector('input');
gate.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const error=gate.querySelector('p');try{
const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input.value));
const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
if(hash!=='46f49d091f363e178735bf21688c989bab23fafad4af2cd01b818b944084c4cf'){error.textContent='密码不正确，请再试一次';input.select();return;}
try{sessionStorage.setItem(key,'granted');}catch{}
input.blur();gate.remove();style.remove();window.scrollTo({top:0,left:0,behavior:'instant'});requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));dispatchEvent(new Event('resize'));
}catch{error.textContent='暂时无法验证，请刷新后重试';}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
