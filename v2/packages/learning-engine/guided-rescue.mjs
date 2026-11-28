// Mobile 0.3, maths only. Pure deterministic engine; fixed intervals, not FSRS.
const entries=[
["derive","Dérivation","tangent","Équation d'une tangente","La tangente à la courbe de f en a a pour équation y=f(a)+f′(a)(x−a), si f est dérivable en a.",[
["f(x)=x². Pente de la tangente en 2 ?","2","4","8",1,"f′(2)=4."],["f(x)=x². Tangente en 1 ?","y=2x−1","y=2x+1","y=x−1",0,"1+2(x−1)=2x−1."],["f(x)=x². Tangente en 0 ?","y=x","y=1","y=0",2,"f(0)=f′(0)=0."],["f(x)=x². Tangente en 3 ?","y=6x−9","y=3x","y=6x+9",0,"9+6(x−3)=6x−9."],["f(x)=x². Tangente en −1 ?","y=−2x+1","y=−2x−1","y=2x−1",1,"1−2(x+1)=−2x−1."]]],
["functions","Fonctions","sign","Signe d'une fonction affine","Une fonction affine ax+b avec a non nul s’annule en −b/a ; son signe change au zéro.",[
["f(x)=2x−4. Zéro ?","−2","2","4",1,"2x=4 donc x=2."],["f(x)=x−3. Signe si x<3 ?","Négatif","Positif","Nul",0,"x−3<0."],["f(x)=−2x+6. Signe si x>3 ?","Positif","Nul","Négatif",2,"−2x+6<0."],["f(x)=3x+9. Zéro ?","−3","3","9",0,"3x=−9."],["f(x)=−x+2. Signe si x<2 ?","Négatif","Positif","Nul",1,"2−x>0."]]],
["derive","Dérivation","power","Dériver une puissance","(xⁿ)' = nxⁿ⁻¹ pour n entier positif. Un coefficient multiplicatif reste.",[
["Dérive x³.","x²","3x²","3x³",1,"L'exposant devient un coefficient et diminue de 1."],["Dérive 2x⁴.","8x³","2x³","8x⁴",0,"2×4x³=8x³."],["Dérive 5x².","5x","10x²","10x",2,"5×2x=10x."],["Dérive 3x⁵.","15x⁴","3x⁴","15x⁵",0,"3×5x⁴=15x⁴."],["Dérive 4x³.","4x²","12x²","12x³",1,"4×3x²=12x²."]]],
["derive","Dérivation","sum","Dériver une somme","Dérive terme à terme. La dérivée d'une constante est nulle.",[
["Dérive x²−4x+3.","2x−4","2x−1","x−4",0,"La constante 3 disparaît."],["Dérive 3x²+2x−7.","3x+2","6x+2","6x−7",1,"6x+2+0."],["Dérive −2x²+5x.","−4x","−2x+5","−4x+5",2,"Dérive chaque terme."],["Dérive x³+7.","3x²+7","3x²","x²",1,"La constante disparaît."],["Dérive 4x²−x+8.","8x−1","8x+8","4x−1",0,"8x−1+0."]]],
["functions","Fonctions","image","Calculer une image","Remplace chaque x par la valeur demandée, avec des parenthèses si elle est négative.",[
["f(x)=x²+2x. f(−3) ?","−15","3","15",1,"9−6=3."],["f(x)=2x−5. f(4) ?","3","8","−1",0,"8−5=3."],["f(x)=x²−1. f(−2) ?","−5","−3","3",2,"4−1=3."],["f(x)=3x+1. f(−2) ?","−5","7","−7",0,"−6+1=−5."],["f(x)=x²+3. f(−4) ?","−13","19","−1",1,"16+3=19."]]],
["functions","Fonctions","variation","Signe de la dérivée et variations","Une dérivée strictement positive sur un intervalle implique une fonction strictement croissante ; une dérivée strictement négative implique une fonction strictement décroissante.",[
["f′>0 sur [1;4]. f est…","Décroissante","Croissante","Constante",1,"Le signe positif de f′ indique la croissance."],["f′<0 sur [0;2]. f est…","Décroissante","Croissante","Positive",0,"Le signe négatif indique la décroissance."],["f′=0 partout sur [2;5]. f est…","Croissante","Décroissante","Constante",2,"La dérivée nulle partout implique une fonction constante."],["f(x)=−2x+3 sur ℝ. f est…","Décroissante","Croissante","Constante",0,"f′=−2."],["f(x)=4x−7 sur ℝ. f est…","Toujours positive","Croissante","Décroissante",1,"f′=4."]]],
["suites","Suites","arith","Suite arithmétique","On ajoute r à chaque étape : uₙ=u₀+nr lorsque l'indice initial est 0.",[
["u₀=4, r=3. u₅ ?","15","19","16",1,"4+15=19."],["u₀=7, r=−2. u₃ ?","1","13","5",0,"7−6=1."],["u₀=2, r=5. u₄ ?","20","7","22",2,"2+20=22."],["u₀=10, r=−3. u₂ ?","4","7","16",0,"10−6=4."],["u₀=−2, r=4. u₃ ?","12","10","6",1,"−2+12=10."]]],
["suites","Suites","geo","Suite géométrique","On multiplie par q : uₙ=u₀×qⁿ lorsque l'indice initial est 0.",[
["u₀=3, q=2. u₄ ?","24","48","11",1,"3×16=48."],["u₀=2, q=3. u₃ ?","54","18","11",0,"2×27=54."],["u₀=8, q=1/2. u₂ ?","4","16","2",2,"8×1/4=2."],["u₀=5, q=2. u₃ ?","40","15","10",0,"5×8=40."],["u₀=4, q=3. u₂ ?","12","36","10",1,"4×9=36."]]]];
export const TOPICS=entries.map(([chapter,chapterTitle,id,title,rule,rows])=>({chapter,chapterTitle,id,title,rule,items:rows.map(([prompt,a,b,c,correct,explanation],i)=>({id:id+"-"+i,prompt,choices:[a,b,c],correct,explanation}))}));
export const CHAPTERS=[...new Map(TOPICS.map(t=>[t.chapter,{id:t.chapter,title:t.chapterTitle}])).values()];
export const find=id=>TOPICS.find(t=>t.id===id);
const DAY=86400000;
export const initial=()=>({schema:3,version:0,attempts:[],repairs:{},events:[]});
export function begin(topic,id){if(!find(topic)||typeof id!=="string"||!id)throw Error("Choix invalide");return {id,topic,phase:"diagnostic",assisted:false,responses:[]}}
const index={diagnostic:0,practice:1,check:2};
export const itemFor=f=>find(f.topic)?.items[index[f.phase]];
export function advance(f,a){
 if(a.type==="continue"&&f.phase==="lesson")return {...f,phase:"practice",assisted:true};
 if(a.type==="continue"&&f.phase==="feedback")return {...f,phase:"check",assisted:false};
 if(a.type==="hint"&&["diagnostic","check"].includes(f.phase))return {...f,assisted:true};
 const q=itemFor(f);
 if(a.type!=="answer"||!q||!Number.isInteger(a.selected)||a.selected<0||a.selected>=3)throw Error("Étape invalide");
 const correct=a.selected===q.correct,assisted=f.assisted||f.phase==="practice";
 // No immediate post-lesson answer is independent evidence, even after hiding the rule.
 const row={itemId:q.id,phase:f.phase,selected:a.selected,correct,assisted,autonomous:correct&&!assisted&&f.phase==="diagnostic",feedback:q.explanation};
 return {...f,responses:[...f.responses,row],phase:f.phase==="diagnostic"?"lesson":f.phase==="practice"?"feedback":"done",assisted:false};
}
export function finish(s,f,now){
 if(f.phase!=="done"||f.responses.length!==3||!Number.isFinite(now)||!find(f.topic))throw Error("Parcours incomplet");
 const fingerprint=JSON.stringify(f.responses.map(r=>[r.itemId,r.phase,r.selected,r.assisted]));
 const old=s.events.find(e=>e.id===f.id);
 if(old){if(old.type!=="rescue.completed"||old.topic!==f.topic||old.fingerprint!==fingerprint)throw Error("Conflit");return s}
 if(s.repairs[f.topic])throw Error("Mission déjà enregistrée : utilise la révision prévue.");
 return {...s,version:s.version+1,attempts:[...s.attempts,...f.responses.map(r=>({...r,topic:f.topic,at:now,operationId:f.id+":"+r.phase}))],repairs:{...s.repairs,[f.topic]:{state:"review",dueAt:now+DAY,verified:0,used:f.responses.map(r=>r.itemId)}},events:[...s.events,{id:f.id,type:"rescue.completed",topic:f.topic,fingerprint,at:now}]};
}
export function recommend(s,minutes,energy,now){
 if(![5,15,30].includes(minutes)||!["low","normal"].includes(energy)||!Number.isFinite(now))throw Error("Choix invalide");
 return TOPICS.map(t=>{const r=s.repairs[t.id],q=r?.state==="review"&&r.dueAt<=now?t.items.find(i=>!r.used.includes(i.id)):null;return {topic:t.id,review:!!q,itemId:q?.id,priority:q?100:!r?20:0,available:!!q||!r,minutes,energy}}).filter(x=>x.available).sort((a,b)=>b.priority-a.priority||a.topic.localeCompare(b.topic))[0]||null;
}
export function review(s,a){
 const {id,topic,itemId,selected,assisted,now}=a;
 if(typeof id!=="string"||!id||typeof assisted!=="boolean"||!Number.isFinite(now))throw Error("Révision invalide");
 const old=s.events.find(e=>e.id===id);
 if(old){if(old.type!=="review.graded"||old.topic!==topic||old.itemId!==itemId||old.selected!==selected||old.assisted!==assisted)throw Error("Conflit");return s}
 const r=s.repairs[topic],q=find(topic)?.items.find(i=>i.id===itemId);
 if(!r||r.state!=="review"||now<r.dueAt||!q||r.used.includes(itemId)||!Number.isInteger(selected)||selected<0||selected>=3)throw Error("Révision non disponible");
 const correct=selected===q.correct,autonomous=correct&&!assisted,verified=autonomous?r.verified+1:0,used=[...r.used,itemId],remaining=find(topic).items.some(i=>!used.includes(i.id));
 const next={state:verified>=2?"consolidated":remaining?"review":"needs_content",dueAt:now+(autonomous?3:1)*DAY,verified,used};
 return {...s,version:s.version+1,attempts:[...s.attempts,{operationId:id,topic,itemId,selected,assisted,correct,autonomous,at:now,phase:"delayed"}],repairs:{...s.repairs,[topic]:next},events:[...s.events,{id,type:"review.graded",topic,itemId,selected,assisted,at:now}]};
}
