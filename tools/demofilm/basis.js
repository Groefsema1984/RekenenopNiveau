const CUR=`(()=>{ if(document.getElementById('nepmuis')) return; const m=document.createElement('div'); m.id='nepmuis';
 m.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#171C24" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
 m.style.cssText='position:fixed;left:'+(window.__mx||640)+'px;top:'+(window.__my||400)+'px;z-index:2147483647;pointer-events:none;transform:translate(-4px,-2px);transition:transform .12s;display:'+(window.__mx?'block':'none');
 document.documentElement.appendChild(m);
 addEventListener('mousemove',e=>{m.style.display='block';window.__mx=e.clientX;window.__my=e.clientY;m.style.left=e.clientX+'px';m.style.top=e.clientY+'px'},true);
 addEventListener('mousedown',e=>{m.style.transform='translate(-4px,-2px) scale(.8)'; const r=document.createElement('div'); r.style.cssText='position:fixed;left:'+(e.clientX-22)+'px;top:'+(e.clientY-22)+'px;width:44px;height:44px;border-radius:50%;background:rgba(240,138,9,.45);z-index:2147483646;pointer-events:none;transition:all .45s ease-out'; document.documentElement.appendChild(r); requestAnimationFrame(()=>{r.style.transform='scale(1.8)';r.style.opacity='0'}); setTimeout(()=>r.remove(),600)},true);
 addEventListener('mouseup',()=>{m.style.transform='translate(-4px,-2px)'},true);
 const st=document.createElement('style'); st.textContent='.melding{display:none!important} *{cursor:none!important}'; document.documentElement.appendChild(st);
})()`;
const kaart=(titel,sub,klein)=>`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:R;src:url(http://127.0.0.1:8765/fonts/raleway-latin.woff2)}
html,body{margin:0;height:100%;background:#171C24;color:#fff;font-family:R,sans-serif}
.w{height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 140px;background:radial-gradient(circle at 85% 20%,rgba(240,138,9,.25),transparent 55%)}
.l{display:flex;align-items:center;gap:16px;font-weight:800;font-size:30px}.l i{width:52px;height:52px;border-radius:12px;background:#F08A09;display:grid;place-items:center}
.l b{color:#F08A09}h1{font-size:78px;line-height:1.05;margin:34px 0 18px;text-transform:uppercase;letter-spacing:-.01em;max-width:950px}p{font-size:30px;max-width:1100px;color:#cfd4dc;margin:0}
.k{margin-top:30px;font-size:22px;color:#F08A09;font-weight:700;letter-spacing:.08em;text-transform:uppercase}</style></head><body><div class="w">
<div class="l"><i><svg width="30" height="30" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></i>Rekenen op <b>Niveau</b></div>
<h1>${titel}</h1><p>${sub}</p>${klein?`<div class="k">${klein}</div>`:''}</div></body></html>`;
