const CUR=`(()=>{ if(document.getElementById('nepmuis')) return; const m=document.createElement('div'); m.id='nepmuis';
 m.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#171C24" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
 m.style.cssText='position:fixed;left:'+(window.__mx||640)+'px;top:'+(window.__my||400)+'px;z-index:2147483647;pointer-events:none;transform:translate(-4px,-2px);transition:transform .12s;display:'+(window.__mx?'block':'none');
 document.documentElement.appendChild(m);
 addEventListener('mousemove',e=>{m.style.display='block';window.__mx=e.clientX;window.__my=e.clientY;m.style.left=e.clientX+'px';m.style.top=e.clientY+'px'},true);
 addEventListener('mousedown',e=>{m.style.transform='translate(-4px,-2px) scale(.8)'; const r=document.createElement('div'); r.style.cssText='position:fixed;left:'+(e.clientX-22)+'px;top:'+(e.clientY-22)+'px;width:44px;height:44px;border-radius:50%;background:rgba(242,140,40,.45);z-index:2147483646;pointer-events:none;transition:all .45s ease-out'; document.documentElement.appendChild(r); requestAnimationFrame(()=>{r.style.transform='scale(1.8)';r.style.opacity='0'}); setTimeout(()=>r.remove(),600)},true);
 addEventListener('mouseup',()=>{m.style.transform='translate(-4px,-2px)'},true);
 const st=document.createElement('style'); st.textContent='.melding{display:none!important} *{cursor:none!important}'; document.documentElement.appendChild(st);
})()`;
const kaart=(titel,sub,klein)=>`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:MS;src:url(http://127.0.0.1:8765/huisstijl/fonts/montserrat-latin.woff2);font-weight:600 800}@font-face{font-family:LX;src:url(http://127.0.0.1:8765/huisstijl/fonts/lexend-latin.woff2);font-weight:300 700}
html,body{margin:0;height:100%;background:#0C1D48;color:#fff;font-family:LX,sans-serif}
.w{position:relative;overflow:hidden;height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 140px;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(120deg,#0C1D48,#16307A);background-size:60px 60px,60px 60px,auto}.w::after{content:'';position:absolute;right:-40px;bottom:-40px;width:720px;height:360px;background:url(http://127.0.0.1:8765/huisstijl/logo/golfpijl.svg) center/contain no-repeat}.w>*{position:relative;z-index:1}
.l img{height:84px;display:block}
h1{font-family:MS,sans-serif;font-weight:800;font-size:76px;line-height:1.05;margin:34px 0 18px;letter-spacing:-.01em;max-width:950px}p{font-size:30px;max-width:900px;color:#C9D2EA;margin:0}
.k{margin-top:30px;font-family:MS,sans-serif;font-size:22px;color:#F7C948;font-weight:700;letter-spacing:.08em;text-transform:uppercase}</style></head><body><div class="w">
<div class="l"><img src="http://127.0.0.1:8765/huisstijl/logo/woordmerk-rekenen-licht.svg" alt=""></div>
<h1>${titel}</h1><p>${sub}</p>${klein?`<div class="k">${klein}</div>`:''}</div></body></html>`;
