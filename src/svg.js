// ===== Functionele figuren (SVG): verhoudingsbalk, -tabel, getallenlijn, breukstrook, meetkunde en grafieken =====
const FIG = {
  wrap:(inner,w,h,extra='')=>`<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" ${extra} xmlns="http://www.w3.org/2000/svg">${inner}</svg>`,
  t:(x,y,s,o={})=>`<text x="${x}" y="${y}" text-anchor="${o.a||'middle'}" class="${o.c||''}" ${o.fs?`font-size="${o.fs}"`:''}>${esc(s)}</text>`,

  // verhoudingsbalk: delen [{w:aandeel,label,k:'acc'|'zacht'|'goed'|'fout'}], boven: label boven totale balk
  balk(delen,boven=''){
    const W=560,H=boven?110:84,x0=10,bw=540; const tot=delen.reduce((s,d)=>s+d.w,0); let x=x0,o='';
    if(boven) o+=`<path d="M${x0} 28 v-8 h${bw} v8" class="lijn"/>`+FIG.t(x0+bw/2,14,boven);
    const y=boven?34:10;
    delen.forEach((d,i)=>{ const w=bw*d.w/tot; o+=`<rect x="${x}" y="${y}" width="${w}" height="44" class="vlak ${d.k||(i%2?'b':'a')}"/>`+FIG.t(x+w/2,y+27,d.label||'',{c:'op'}); if(d.onder) o+=FIG.t(x+w/2,y+66,d.onder,{c:'zacht'}); x+=w });
    return FIG.wrap(o,W,H+(delen.some(d=>d.onder)?18:0));
  },
  // breukstrook: n gelijke stukken, k gekleurd
  strook(k,n,label=''){
    const W=560,bw=540,w=bw/n; let o='';
    for(let i=0;i<n;i++) o+=`<rect x="${10+i*w}" y="10" width="${w}" height="40" class="vlak ${i<k?'a':'leeg'}"/>`;
    if(label) o+=FIG.t(280,74,label,{c:'zacht'});
    return FIG.wrap(o,W,label?84:60);
  },
  // getallenlijn van a tot b met streepjes elke s; punten [{x,label,k}]
  lijn(a,b,s,punten=[],labelsElke=1){
    const W=580,x0=20,x1=560,X=v=>x0+(v-a)/(b-a)*(x1-x0); let o=`<line x1="${x0}" y1="40" x2="${x1}" y2="40" class="ax"/>`;
    let i=0; for(let v=a; v<=b+1e-9; v=rondaf(v+s,6),i++){ o+=`<line x1="${X(v)}" y1="32" x2="${X(v)}" y2="48" class="ax"/>`; if(i%labelsElke===0) o+=FIG.t(X(v),70,nl(v),{c:'zacht',fs:15}) }
    punten.forEach(p=>{ o+=`<circle cx="${X(p.x)}" cy="40" r="7" class="pt ${p.k||''}"/>`+(p.label?FIG.t(X(p.x),20,p.label,{fs:16}):'') });
    return FIG.wrap(o,W,82);
  },
  // rechthoek met maten
  rechthoek(b,h,lb,lh,opt={}){
    const sc=Math.min(360/b,170/h), w=b*sc, hh=h*sc, x=(460-w)/2, y=20;
    let o=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" class="vlak ${opt.leeg?'leeg':'a'}"/>`;
    o+=FIG.t(x+w/2,y+hh+26,lb)+FIG.t(x+w+10,y+hh/2+6,lh,{a:'start'});
    return FIG.wrap(o,460,hh+56);
  },
  // L-vorm: buitenmaat B×H met een rechthoek bw×bh weggesneden rechtsboven
  lvorm(B,H,bw,bh,lab){
    const sc=Math.min(360/B,190/H), X=v=>50+v*sc, Y=v=>20+v*sc;
    const p=`M${X(0)} ${Y(0)} H${X(B-bw)} V${Y(bh)} H${X(B)} V${Y(H)} H${X(0)} Z`;
    let o=`<path d="${p}" class="vlak a"/>`;
    o+=FIG.t((X(0)+X(B))/2,Y(H)+26,lab.B)+FIG.t(X(0)-10,(Y(0)+Y(H))/2+6,lab.H,{a:'end'})+FIG.t((X(0)+X(B-bw))/2,Y(0)-6,lab.top||'')+FIG.t(X(B)+10,(Y(bh)+Y(H))/2+6,lab.r||'',{a:'start'});
    return FIG.wrap(o,480,H*sc+60);
  },
  // samengestelde vorm: rechthoek b×h met een driehoek (dak) van hoogte t erop (referentiesets 1-1)
  huis(b,h,t,lb,lh,lt){
    const sc=Math.min(300/b,200/(h+t)), w=b*sc, hh=h*sc, tt=t*sc, x=90, y=20+tt;
    let o=`<path d="M${x} ${y} h${w} v${hh} h-${w} Z" class="vlak a"/><path d="M${x} ${y} L${x+w/2} ${y-tt} L${x+w} ${y} Z" class="vlak b"/>`;
    o+=`<line x1="${x+w/2}" y1="${y-tt}" x2="${x+w/2}" y2="${y}" class="lijn" stroke-dasharray="6 5"/>`;
    o+=FIG.t(x+w/2,y+hh+26,lb)+FIG.t(x-10,y+hh/2+6,lh,{a:'end'})+FIG.t(x+w/2+8,y-tt/2+6,lt,{a:'start'});
    return FIG.wrap(o,x+w+60,y+hh+40);
  },
  // rechthoekige driehoek met rechthoekszijden a (horizontaal) en b (verticaal)
  driehoek(a,b,la,lb,lc){
    const sc=Math.min(320/a,180/b), w=a*sc, h=b*sc, x=70, y=20;
    let o=`<path d="M${x} ${y} L${x} ${y+h} L${x+w} ${y+h} Z" class="vlak a"/><path d="M${x} ${y+h-16} h16 v16" class="lijn"/>`;
    o+=FIG.t(x+w/2,y+h+26,la)+FIG.t(x-10,y+h/2+6,lb,{a:'end'})+FIG.t(x+w/2+14,y+h/2-8,lc,{a:'start'});
    return FIG.wrap(o,460,h+56);
  },
  cirkel(r,label){
    return FIG.wrap(`<circle cx="120" cy="100" r="80" class="vlak a"/><line x1="120" y1="100" x2="200" y2="100" class="lijn"/><circle cx="120" cy="100" r="4" class="pt"/>`+FIG.t(160,92,label),260,200);
  },
  // balk (3D) l×b×h
  doos(l,b,h,ll,lb,lh){
    // maten in verhouding (figuurkeuring 22-12: 60 cm hoog stond lager dan 30 cm lang); labels met ruimte links, zodat "0,8 m" heel blijft
    const sc=Math.min(220/(l||1),150/(h||1)); const w=Math.max(70,Math.min(220,(l||1)*sc)),hh=Math.max(50,Math.min(150,(h||1)*sc)),d=Math.max(18,Math.min(50,(b||1)*sc*.45)),x=100,y=d+20;
    let o=`<path d="M${x} ${y} h${w} v${hh} h-${w} Z" class="vlak a"/><path d="M${x} ${y} l${d} -${d} h${w} l-${d} ${d} Z" class="vlak b"/><path d="M${x+w} ${y} l${d} -${d} v${hh} l-${d} ${d} Z" class="vlak c"/>`;
    o+=FIG.t(x+w/2,y+hh+26,ll)+FIG.t(x+w+d/2+12,y+hh-6,lb,{a:'start'})+FIG.t(x-10,y+hh/2+6,lh,{a:'end'});
    return FIG.wrap(o,x+w+d+110,y+hh+40);
  },
  // ===== schetsen bij VO-meetkunde (ronde 28-12): alleen gegeven maten, het gevraagde is een '?' =====
  // cilinder: diameter- of straallabel boven, hoogte links
  cilinder(lr,lh,opt={}){
    const q=opt.verh||0.75, w=q>1?Math.max(70,Math.round(200/q)):200, h=q>1?200:Math.max(60,Math.round(200*q)), x=110+(200-w)/2, y=54, ry=Math.max(10,Math.round(w*0.11));   /* op verhouding: hoogte : diameter (ronde 1-1) */
    let o=`<path d="M${x} ${y} v${h} a${w/2} ${ry} 0 0 0 ${w} 0 v-${h}" class="vlak a"/><ellipse cx="${x+w/2}" cy="${y}" rx="${w/2}" ry="${ry}" class="vlak b"/>`;
    o+=opt.diameter?`<line x1="${x}" y1="${y}" x2="${x+w}" y2="${y}" class="lijn"/>`+FIG.t(x+w/2,y-ry-8,lr):`<line x1="${x+w/2}" y1="${y}" x2="${x+w}" y2="${y}" class="lijn"/><circle cx="${x+w/2}" cy="${y}" r="3.5" class="pt"/>`+FIG.t(x+w*.75,y-ry-8,lr);
    o+=`<path d="M${x-14} ${y} v${h}" class="lijn"/><path d="M${x-19} ${y} h10 M${x-19} ${y+h} h10" class="lijn"/>`+FIG.t(x-24,y+h/2+6,lh,{a:'end'});
    return FIG.wrap(o,350,y+h+ry+16);
  },
  // cirkel of bol met de middellijn getekend (ronde 28-12 deel 2): label boven de middellijn
  middellijn(label,bol){
    const cx=130,cy=110,r=86; let o=`<circle cx="${cx}" cy="${cy}" r="${r}" class="vlak a"/>`;
    if(bol) o+=`<path d="M${cx-r} ${cy} a${r} 32 0 0 0 ${2*r} 0" class="lijn"/><path d="M${cx-r} ${cy} a${r} 32 0 0 1 ${2*r} 0" class="lijn" stroke-dasharray="6 5"/>`;
    o+=`<line x1="${cx-r}" y1="${cy}" x2="${cx+r}" y2="${cy}" class="lijn"/><circle cx="${cx-r}" cy="${cy}" r="3.5" class="pt"/><circle cx="${cx+r}" cy="${cy}" r="3.5" class="pt"/>`+FIG.t(cx,bol?cy-7:cy-10,label);
    return FIG.wrap(o,260,220);
  },
  // piramide met vierkant grondvlak: zijde onder, hoogte als stippellijn
  piramide(la,lh){
    const x=90,y=200,w=220,d=60,tx=x+w/2+d/2,ty=40, cx=x+w/2+d/2, cy=y-d/2;
    let o=`<path d="M${x} ${y} h${w} l${d} -${d} h-${w} Z" class="vlak leeg"/><path d="M${x} ${y} L${tx} ${ty} L${x+w} ${y} Z" class="vlak a"/><path d="M${x+w} ${y} L${tx} ${ty} L${x+w+d} ${y-d} Z" class="vlak c"/>`;
    o+=`<line x1="${tx}" y1="${ty}" x2="${cx}" y2="${cy}" class="lijn" stroke-dasharray="6 5"/><path d="M${cx} ${cy-12} h12 v12" class="lijn"/>`+FIG.t(cx-8,(ty+cy)/2+20,lh,{a:'end',c:'op'});
    o+=FIG.t(x+w/2,y+26,la)+FIG.t(x+w+d/2+10,y-d/2+20,la,{a:'start'});
    return FIG.wrap(o,x+w+d+90,y+40);
  },
  // driehoekig prisma: driehoek voor (basis, hoogte), lengte naar achter
  prisma(lb,lh,ll){
    const x=70,y=190,b=150,h=120,d=150,e=60;
    let o=`<path d="M${x+b/2} ${y-h} l${d} -${e} L${x+b+d} ${y-e} L${x+b} ${y} Z" class="vlak c"/><path d="M${x} ${y} L${x+b/2} ${y-h} L${x+b} ${y} Z" class="vlak a"/>`;
    o+=`<line x1="${x+b/2}" y1="${y-h}" x2="${x+b/2}" y2="${y}" class="lijn" stroke-dasharray="6 5"/><path d="M${x+b/2} ${y-12} h12 v12" class="lijn"/>`;
    o+=FIG.t(x+b/2,y+26,lb)+FIG.t(x+b/2-8,y-h/2+6,lh,{a:'end'})+FIG.t(x+b+d/2+12,y-e/2+16,ll,{a:'start'});
    return FIG.wrap(o,x+b+d+100,y+40);
  },
  // zijaanzicht van een bad met een ondiep en een diep deel (vlakke bodems)
  badZij(a,b,d1,d2,la,lb,ld1,ld2){
    const sx=Math.min(380/(a+b),40), sy=Math.min(120/d2,60), x=60, y=30, wa=a*sx, wb=b*sx, h1=d1*sy, h2=d2*sy;
    let o=`<path d="M${x} ${y} h${wa+wb} v${h2} h-${wb} V${y+h1} H${x} Z" class="vlak b"/><line x1="${x+wa}" y1="${y}" x2="${x+wa}" y2="${y+h1}" class="lijn" stroke-dasharray="5 5"/>`;
    o+=FIG.t(x+wa/2,y-8,la)+FIG.t(x+wa+wb/2,y-8,lb)+FIG.t(x-8,y+h1/2+6,ld1,{a:'end'})+FIG.t(x+wa+wb+8,y+h2/2+6,ld2,{a:'start'});
    return FIG.wrap(o,x+wa+wb+80,y+h2+24);
  },
  // rechthoek met aan beide korte kanten een halve cirkel
  stadion(ll,ld){
    const x=110,y=30,w=260,h=120,r=h/2;
    let o=`<path d="M${x} ${y} h${w} a${r} ${r} 0 0 1 0 ${h} h-${w} a${r} ${r} 0 0 1 0 -${h} Z" class="vlak c"/><path d="M${x} ${y} v${h} M${x+w} ${y} v${h}" class="lijn" stroke-dasharray="5 5"/>`;
    o+=`<path d="M${x} ${y+h+14} h${w}" class="lijn"/>`+FIG.t(x+w/2,y+h+36,ll)+FIG.t(x+w+r+10,y+h/2+6,ld,{a:'start'})+`<path d="M${x+w+r-4} ${y} v${h}" class="lijn" stroke-dasharray="2 4"/>`;
    return FIG.wrap(o,x+w+r+110,y+h+48);
  },
  // twee gelijkvormige driehoeken (paal en schaduw), niet op schaal
  schaduw(lh1,ls1,lh2,ls2,naam2){
    const tri=(x,y,w,h,lh,ls,nm)=>`<path d="M${x} ${y} v-${h}" class="dik"/><path d="M${x} ${y-h} L${x+w} ${y}" class="lijn" stroke-dasharray="6 5"/><rect x="${x}" y="${y-3}" width="${w}" height="6" class="vlak zacht"/><path d="M${x} ${y-12} h12 v12" class="lijn"/>`+FIG.t(x-8,y-h/2+6,lh,{a:'end'})+FIG.t(x+w/2,y+26,ls)+FIG.t(x,y-h-10,nm);
    const o=tri(70,166,70,55,lh1,ls1,'paal')+tri(290,166,180,130,lh2,ls2,naam2)+FIG.t(470,206,'(niet op schaal)',{c:'zacht',fs:13,a:'end'});   /* 16 lager: naam boven de lichtmast valt niet meer af (ronde 1-1) */
    return FIG.wrap(o,490,216);
  },
  // lijngrafiek: series [{punten:[[x,y]...],naam,k}], as {xmax,ymax,xs,ys,xl,yl}
  grafiek(series,as){
    const W=560,H=320,L=60,R=20,T=20,B=50, X=v=>L+(v-(as.xmin||0))/(as.xmax-(as.xmin||0))*(W-L-R), Y=v=>H-B-(v-(as.ymin||0))/(as.ymax-(as.ymin||0))*(H-T-B);
    let o='';
    for(let v=as.ymin||0; v<=as.ymax+1e-9; v=rondaf(v+as.ys,6)) o+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="rast"/>`+FIG.t(L-8,Y(v)+5,nl(v),{a:'end',c:'zacht',fs:14});
    for(let v=as.xmin||0; v<=as.xmax+1e-9; v=rondaf(v+as.xs,6)) o+=`<line x1="${X(v)}" y1="${T}" x2="${X(v)}" y2="${H-B}" class="rast"/>`+FIG.t(X(v),H-B+20,as.xlab?as.xlab(v):nl(v),{c:'zacht',fs:14});
    o+=`<line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" class="ax"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" class="ax"/>`;
    o+=FIG.t((L+W-R)/2,H-8,as.xl||'',{fs:15})+`<text x="14" y="${(T+H-B)/2}" transform="rotate(-90 14 ${(T+H-B)/2})" text-anchor="middle" font-size="15">${esc(as.yl||'')}</text>`;
    series.forEach((s,i)=>{ o+=`<polyline points="${s.punten.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" class="serie s${i}" fill="none"/>`+s.punten.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" class="pt s${i}"/>`).join('') });
    if(series.length>1) o+=series.map((s,i)=>`<rect x="${L+10+i*240}" y="${T+4}" width="14" height="14" class="leg s${i}"/>`+FIG.t(L+30+i*240,T+16,s.naam,{a:'start',fs:14})).join('');
    return FIG.wrap(o,W,H);
  },
  staaf(labels,waarden,as){
    const W=560,H=300,L=56,R=16,T=16,B=46,n=labels.length,bw=(W-L-R)/n,y0=as.ymin||0, Y=v=>H-B-(v-y0)/(as.ymax-y0)*(H-T-B);
    let o='';
    for(let v=y0; v<=as.ymax+1e-9; v=rondaf(v+as.ys,6)) o+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="rast"/>`+FIG.t(L-8,Y(v)+5,nl(v),{a:'end',c:'zacht',fs:14});
    labels.forEach((l,i)=>{ o+=`<rect x="${L+i*bw+bw*.18}" y="${Y(waarden[i])}" width="${bw*.64}" height="${Y(y0)-Y(waarden[i])}" class="vlak a"/>`+FIG.t(L+i*bw+bw/2,H-B+20,l,{fs:14}) });
    o+=`<line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" class="ax"/>`+`<text x="14" y="${(T+H-B)/2}" transform="rotate(-90 14 ${(T+H-B)/2})" text-anchor="middle" font-size="15">${esc(as.yl||'')}</text>`;
    return FIG.wrap(o,W,H);
  },
  taart(delen){ // [{w,label}]
    const tot=delen.reduce((s,d)=>s+d.w,0); let a=-Math.PI/2,o='';
    delen.forEach((d,i)=>{ const b=a+2*Math.PI*d.w/tot, gr=b-a>Math.PI?1:0, x1=130+100*Math.cos(a),y1=120+100*Math.sin(a),x2=130+100*Math.cos(b),y2=120+100*Math.sin(b);
      o+=`<path d="M130 120 L${x1} ${y1} A100 100 0 ${gr} 1 ${x2} ${y2} Z" class="vlak t${i%5}"/>`; const m=(a+b)/2; o+=FIG.t(130+64*Math.cos(m),120+64*Math.sin(m)+5,d.kort||'',{c:'op',fs:14}); a=b });
    o+=delen.map((d,i)=>`<rect x="260" y="${30+i*28}" width="16" height="16" class="vlak t${i%5}"/>`+FIG.t(284,43+i*28,d.label,{a:'start',fs:15})).join('');
    return FIG.wrap(o,480,240);
  },
  // schaallijn: lijnstuk met label
  // dubbele getallenlijn: twee grootheden boven elkaar, kolommen = [[waarde boven, waarde onder], ...]
  dubbel(kop,kol){
    const W=600,x0=120,x1=575; kol=kol.filter((c,i)=>kol.findIndex(d=>d[0]===c[0])===i);
    const max=Math.max(...kol.map(c=>Math.abs(Number(c[0]))||0))||1; const X=v=>x0+(Number(v)/max)*(x1-x0);
    const lab=v=>v===null?'?':typeof v==='number'?nl(v):String(v);
    let o=`<line x1="${x0}" y1="44" x2="${x1}" y2="44" class="ax"/><line x1="${x0}" y1="96" x2="${x1}" y2="96" class="ax"/>`+FIG.t(8,49,kop[0],{a:'start',c:'zacht',fs:14})+FIG.t(8,101,kop[1],{a:'start',c:'zacht',fs:14});
    o+=`<line x1="${x0}" y1="38" x2="${x0}" y2="102" class="lijn"/>`+FIG.t(x0,30,'0',{fs:14})+FIG.t(x0,122,'0',{fs:14});
    kol.forEach((c,i)=>{ const x=X(c[0]); o+=`<line x1="${x}" y1="38" x2="${x}" y2="102" class="${i===kol.length-1?'dik':'lijn'}"/>`+FIG.t(x,30,lab(c[0]),{fs:15})+FIG.t(x,122,lab(c[1]),{fs:15}) });
    return FIG.wrap(o,W,134);
  },
  meetlat(cm,label){
    const w=Math.min(500,cm*40), W=Math.max(260,w+40), x0=(W-w)/2; let o=`<line x1="${x0}" y1="30" x2="${x0+w}" y2="30" class="dik"/>`; // label in het midden, niet afgesneden (figuurkeuring 22-12)
    for(let i=0;i<=cm;i++) o+=`<line x1="${x0+i*w/cm}" y1="22" x2="${x0+i*w/cm}" y2="38" class="lijn"/>`;
    return FIG.wrap(o+FIG.t(W/2,62,label),W,74);
  }
};
// verhoudingstabel als html-tabel; cellen met null worden een invulvak (data-i volgnummer)
function vtabelHtml(kop,rijen,invul=false){
  let i=0;
  // in een rij met euro's: geld met twee cijfers achter de komma (7,70 en niet 7,7)
  const cel=(v,geld)=>v===null?(invul?`<td><input type="text" inputmode="decimal" class="tvak" data-i="${i++}" autocomplete="off"></td>`:'<td class="leeg">…</td>'):`<td>${typeof v==='number'?(geld&&!Number.isInteger(v)?nl(v,2).replace(/,(\d)$/,',$10'):nl(v)):esc(v)}</td>`;
  return `<table class="vtab"><tbody>${kop.map((k,r)=>`<tr><th>${esc(k)}</th>${rijen.map(c=>cel(c[r],/€|euro/i.test(k))).join('')}</tr>`).join('')}</tbody></table>`;
}
