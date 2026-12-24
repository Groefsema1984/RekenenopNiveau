// Rekenen op Niveau © 2026 Op Niveau. Test van de gedeelde docentweergave en de oefentijd in de samenvatting:
// - oefentijd telt alle apparaten op (S.tpa), ook als een ander apparaat later synchroniseert;
// - de docentsignalen (Vastgelopen, Herhalen te laat, Zeker én fout) staan met vaste kolomnamen in samenvattingRij;
// - "Signalen per vak" in Alle vakken toont alleen leerlingen met een signaal, en voor Verkeer "x van y kent 70% of meer van de examenvragen".
// Start eerst: python3 -m http.server 8765, dan: node tools/signaaltest.js
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{
    S=devStaat(4); const d=vandaag(); const gisteren=(()=>{ const x=new Date(); x.setDate(x.getDate()-1); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0') })();
    // school-iPad 30 min vandaag, thuis-laptop 20 min vandaag + 10 min gisteren; S.dag (oude teller) kent alleen de iPad
    S.tpa={a1:{[d]:1800},a2:{[d]:1200,[gisteren]:600}}; S.dag={[d]:1800}; S.tijd=1800; S.week={};
    const nu=Date.now(); S.vast={4:nu-3*864e5,3:nu-30*864e5};
    const [k1,k2]=Object.keys(LD); S.fb={[k1]:{ld:k1,zf:true,dueT:nu-9*864e5,keer:1},[k2]:{ld:k2,zf:false,dueT:nu-864e5,keer:1}};
    const sam=samenvattingRij(); return {sam,maandag:new Date().getDay()===1};
  });
  ok(r.sam['Oefentijd totaal (min)']===60,'totaal telt beide apparaten op: '+r.sam['Oefentijd totaal (min)']+' min (verwacht 60)');
  ok(r.sam['Oefentijd deze week (min)']===(r.maandag?50:60),'deze week: '+r.sam['Oefentijd deze week (min)']+' min');
  ok(r.sam['Oefentijd 4 weken (min)']===60,'4 weken: '+r.sam['Oefentijd 4 weken (min)']+' min');
  ok(r.sam['Vastgelopen']===1,'vastgelopen telt alleen de laatste 14 dagen');
  ok(r.sam['Herhalen te laat']===1,'herhalen te laat: fout van 9 dagen geleden telt ('+r.sam['Herhalen te laat']+')');
  ok('Zeker én fout (open)' in r.sam,'zeker-fout-kolom blijft bestaan');
  // weergave
  const html=await p.evaluate(()=>{
    DOC={code:'X',klas:'',data:{klassen:['Groep 7A'],leerlingen:[],topfouten:[],klasinst:{}},dossier:{klassen:['Groep 7A'],leerlingen:[
      {nummer:1,klas:'Groep 7A',vakken:{rekenen:{n:4,p:30,od:3}},signalen:{rekenen:{v:1,z:2,h:0}}},
      {nummer:2,klas:'Groep 7A',vakken:{},signalen:{verkeer:{t:2,h:0,e:1}}},
      {nummer:3,klas:'Groep 7A',vakken:{rekenen:{n:5,p:10,od:1}},signalen:{rekenen:{v:0,z:0,h:4},verkeer:{t:0,h:0,e:0}}},
      {nummer:4,klas:'Groep 7A',vakken:{},signalen:{verkeer:{t:0,h:0,e:1},typen:{d:1}}}]}};
    return dossierHtml(); });
  const t=html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  ok(/Signalen per vak/.test(t),'kopje Signalen per vak');
  ok(/1 leerling\(en\) vastgelopen/.test(t)&&/1 leerling\(en\) zeker-fout/.test(t)&&/1 leerling\(en\) herhalen te laat/.test(t),'telling per signaal');
  ok(/Verkeer: 2 van 3 kent 70% of meer van de examenvragen/.test(t),'Verkeer: x van y kent 70% of meer');
  ok(/Typen: 1 leerling\(en\) haalde het typediploma in de klas/.test(t),'Typen: diploma in de klas geteld');
  ok(/1 leerling\(en\) terugval/.test(t)&&/Terugval 2/.test(t),'Verkeer: terugval met eigen label');
  ok(!/oefenen zonder vast te lopen/.test(t),'geen te grote belofte');
  ok(!/Nr 4 /.test(t.split('Signalen per vak')[1].split('Meer per vak')[0]),'leerling zonder signaal staat niet in de signalentabel');
  ok(!/geslaagd|haalt het examen/i.test(t),'nooit "geslaagd" of "haalt het examen"');
  ok(!errs.length,'geen fouten op de pagina '+errs.join(' | '));
  await b.close(); console.log(fouten?fouten+' fout(en)':'signaaltest: alles goed'); process.exit(fouten?1:0);
})();
