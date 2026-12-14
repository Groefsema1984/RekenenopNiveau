// ===== Ronde 5 (14-12-2026): groep 3 minder meerkeuze =====
// Tien leerdoelen van niveau 1 krijgen ook de vorm "tik op de getallenlijn". Jonge leerlingen tikken in hun eerste
// pogingen (invoerStap 'tik'); met een tikvorm erbij is dat niet meer altijd meerkeuze.
const tik92 = (a,b,n,elke,doel,vraag,uitleg,fig='') => { const s=(b-a)/n, labels={}; for(let k=0;k<=n;k+=elke) labels[k]=nl(a+k*s);
  return {a,b,n,labels,doel,tol:0.45,dec:0,doelTekst:nl(doel),vraag,uitleg,fig} };
const fig92 = (id,v) => LD[id]&&LD[id].fig?LD[id].fig(v):'';
[['G01.lijn20',v=>tik92(0,20,20,5,v.x,`Tik op de getallenlijn waar <b>${v.x}</b> staat.`,`Tel de streepjes vanaf ${v.x<10?0:v.x<15?10:15}. Kijk naar het groene pijltje.`)],
 ['G01.erbij10',v=>tik92(0,12,12,5,v.a+v.b,`Hoeveel is ${v.a} + ${v.b}? Tik het antwoord op de getallenlijn.`,`Begin bij ${v.a} en spring ${v.b} streepjes naar rechts. Dan kom je bij ${v.a+v.b}.`)],
 ['G01.eraf10',v=>tik92(0,12,12,5,v.a-v.b,`Hoeveel is ${v.a} − ${v.b}? Tik het antwoord op de getallenlijn.`,`Begin bij ${v.a} en spring ${v.b} streepjes naar links. Dan kom je bij ${v.a-v.b}.`)],
 ['G00.erna',v=>{ const d=v.t==='na'?v.x+1:v.x-1; return tik92(0,12,12,5,d,`Welk getal komt ${v.t==='na'?'na':'vóór'} ${v.x}? Tik het op de getallenlijn.`,`Zoek eerst ${v.x}. ${v.t==='na'?'Eén streepje naar rechts':'Eén streepje naar links'} is ${d}.`) }],
 ['G00.dobbel',v=>tik92(0,10,10,5,v.a,'Tel de ogen. Tik het aantal op de getallenlijn.',`Er zijn ${v.a} ogen. Tik bij ${v.a}.`,fig92('G00.dobbel',v))],
 ['G00.vingers',v=>tik92(0,12,12,5,v.n,'Tel de vingers. Tik het aantal op de getallenlijn.',`Er steken ${v.n} vingers omhoog. Tik bij ${v.n}.`,fig92('G00.vingers',v))],
 ['G01.dobbel',v=>tik92(0,15,15,5,v.a+v.b,'Tel de ogen samen. Tik het aantal op de getallenlijn.',`${v.a} + ${v.b} = ${v.a+v.b}. Tik bij ${v.a+v.b}.`,fig92('G01.dobbel',v))],
 ['G01.dubbel',v=>tik92(0,20,20,5,v.a+v.b,`Hoeveel is ${v.a} + ${v.b}? Tik het antwoord op de getallenlijn.`,`${v.a} + ${v.a} = ${2*v.a}${v.b>v.a?`, en 1 meer is ${v.a+v.b}`:''}. Tik bij ${v.a+v.b}.`)],
 ['G01.huisje',v=>tik92(0,12,12,5,v.t-v.a,'Welk getal hoort in het lege kamertje? Tik het op de getallenlijn.',`${v.a} en ${v.t-v.a} is samen ${v.t}. Tik bij ${v.t-v.a}.`,fig92('G01.huisje',v))],
 ['G01.splitsen',v=>tik92(0,20,20,5,v.t-v.a,`In de doos passen ${v.t} ${v.m}. Er zitten er ${v.a} in. Hoeveel passen er nog bij? Tik het op de getallenlijn.`,`${v.t} − ${v.a} = ${v.t-v.a}. Tik bij ${v.t-v.a}.`,fig92('G01.splitsen',v))]
].forEach(([id,f])=>{ if(LD[id]) LD[id].tiklijn=f });
