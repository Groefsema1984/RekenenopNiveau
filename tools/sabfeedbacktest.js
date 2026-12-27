// Op Niveau © 2026. Test denkfout-vraag (sab), keuring 16 (25-12): na een foute stap of een foute verbetering
// staat het goede antwoord in de uitleg ("Het goede antwoord is …"), in de bron en in de gebouwde bundel.
// Draai: node tools/sabfeedbacktest.js
const fs=require('fs'), path=require('path');
const root=path.join(__dirname,'..');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const zin='Het goede antwoord is <b>${nl(it.sab.juist)}</b>.';
const bron=fs.readFileSync(path.join(root,'src','vraag.js'),'utf8');
const blok=(bron.split("case 'sab': {").pop()||'').split('break;')[0];
ok(/if\(!stapGoed\) fb=`[^`]*Het goede antwoord is <b>\$\{nl\(it\.sab\.juist\)\}<\/b>\.`/.test(blok),'foute stap gekozen: het goede antwoord staat erbij');
ok(/else if\(!valGoed\) fb=`[^`]*Het goede antwoord is <b>\$\{nl\(it\.sab\.juist\)\}<\/b>\.`/.test(blok),'goede stap, foute verbetering: het goede antwoord staat erbij');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'), m=/src="(app\.[0-9a-f]+\.js)"/.exec(html);
const bundel=m?fs.readFileSync(path.join(root,m[1]),'utf8'):'';
ok(bundel.split(zin).length-1>=2,'de bundel heeft de nieuwe uitleg (opnieuw gebouwd)');
if(fouten){ console.log(fouten+' fout(en)'); process.exit(1) } else console.log('sabfeedbacktest geslaagd');
