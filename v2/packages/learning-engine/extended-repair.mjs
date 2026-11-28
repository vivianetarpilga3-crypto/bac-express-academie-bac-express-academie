import {confirmContext,lookup} from "./chapter-lock.mjs";
const DAY=86400000;
// Original variants: not reproduced annales. Written work is never graded automatically.
const bank={
 reference:[["Un vélo roule. Son guidon est immobile par rapport à…",["La route","Le cadre du vélo","Un poteau"],1,"Le cadre et le guidon se déplacent ensemble."],["Un livre posé sur un bateau avance avec lui. Référence où il est immobile ?",["La rive","Le quai","La table du bateau"],2,"La table est solidaire du bateau."],["Pour étudier la course d'un élève dans la cour, quel référentiel est adapté ?",["Le sol de la cour","Le coureur lui-même","Un véhicule passant"],0,"Le sol permet de décrire son déplacement."]],
 position:[["M(5;12) en mètres, repère orthonormé. OM ?",["17 m","13 m","169 m"],1,"√(25+144)=13 m."],["M(−8;6) en mètres. OM ?",["2 m","−10 m","10 m"],2,"√(64+36)=10 m."],["M(0;−7) en mètres. OM ?",["7 m","−7 m","49 m"],0,"Une norme est positive ou nulle."]],
 velocity:[["x(t)=2t²+3t, en SI. vₓ(t) ?",["2t+3","4t+3","4t²+3"],1,"On dérive x(t) : 4t+3 m·s⁻¹."],["x(t)=5t²−2t, y(t)=3t, en SI. vₓ(2) ?",["8 m·s⁻¹","20 m·s⁻¹","18 m·s⁻¹"],2,"vₓ(t)=10t−2, donc vₓ(2)=18 m·s⁻¹."],["Dans un repère orthonormé, vₓ=−3 et vᵧ=4 m·s⁻¹. Norme ?",["5 m·s⁻¹","1 m·s⁻¹","25 m·s⁻¹"],0,"√(9+16)=5 m·s⁻¹."]],
 acceleration:[["vₓ(t)=6t+4, en SI. aₓ ?",["6t","6 m·s⁻²","4 m·s⁻²"],1,"Dérivée de vₓ : 6 m·s⁻²."],["vₓ(t)=2t², en SI. aₓ(3) ?",["6","18","12"],2,"aₓ(t)=4t, donc 12 m·s⁻²."],["aₓ=−6 et aᵧ=8 m·s⁻². Norme en repère orthonormé ?",["10 m·s⁻²","2 m·s⁻²","100 m·s⁻²"],0,"√(36+64)=10 m·s⁻²."]],
 uniform:[["Sur une droite, x=1,5,9 m aux dates 0,1,2 s. Les positions seules indiquent…",["Des vitesses moyennes égales","Une accélération certaine","Une trajectoire circulaire"],0,"Les vitesses moyennes sur ces intervalles sont égales ; sans hypothèse supplémentaire, cela ne prouve pas une vitesse instantanée constante."],["Un mouvement rectiligne est uniforme. Son accélération vaut…",["Sa vitesse","Zéro","Une constante non nulle"],1,"Le vecteur vitesse constant a une dérivée nulle."],["x(t)=2+7t, y=0, SI. Quelle est la vitesse ?",["2 m·s⁻¹","7t m·s⁻¹","7 m·s⁻¹"],2,"La dérivée de x est constante."]],
 uniform_accel:[["vₓ(t)=2+4t en SI, t≥0. aₓ ?",["2","4","4t"],1,"aₓ=4 m·s⁻², même sens que la vitesse."],["vₓ=3 puis 9 m·s⁻¹ à 2 s d'intervalle, aₓ constante. aₓ ?",["12","6","3"],2,"(9−3)/2=3 m·s⁻²."],["vₓ(t)=1+2t pour t≥0, en SI. À t=4 s ?",["9 m·s⁻¹","8 m·s⁻¹","3 m·s⁻¹"],0,"1+2×4=9 m·s⁻¹."]]
};
const writing={
 freedom:["Donne un exemple où une règle rend un choix possible, puis explique le lien avec l'autonomie.","Construis une objection à l'idée que toute contrainte supprime la liberté.","Rédige un paragraphe nuancé distinguant liberté et absence de contraintes."],
 dream_freedom:["Distingue un souhait d'un projet et justifie cette distinction.","Explique pourquoi une difficulté ne rend pas nécessairement un projet impossible.","Construis une objection à l'idée que se projeter suffit pour être libre."],
 dream_desire:["Explique pourquoi satisfaire un désir ne garantit pas un bonheur durable.","Compare un argument sur le manque à un argument sur la limitation des désirs.","Rédige une objection argumentée à l'idée que la tranquillité suffit au bonheur."],
 dream_virtue:["Explique le rapport entre habitude et vertu dans un raisonnement.","Distingue une amitié d'utilité d'une amitié fondée sur la vertu.","Rédige un argument reliant bonheur et activité vertueuse, puis nuance-le."]
};
export function extendedItems(topic){
 const t=lookup(topic);if(!t||t.subject==="maths")return [];
 if(t.subject==="physics")return [{...t.exercise,id:topic+"-ext-0"},...(bank[topic]||[]).map(([prompt,choices,correct,feedback],i)=>({id:topic+"-ext-"+(i+1),kind:"original",prompt,choices,correct,feedback}))];
 return (writing[topic]||[]).map((prompt,i)=>({id:topic+"-ext-"+i,kind:"written",prompt,checklist:["J'ai défini les notions utiles.","J'ai justifié mon argument ou objection.","J'ai relié mon raisonnement au point du cours."]}));
}
export function extendedAction(state,context,now){
 const c=confirmContext(context),items=extendedItems(c.topic);
 if(!Number.isFinite(now)||!items.length)throw Error("Parcours indisponible");
 const r=state.extendedRepairs?.[c.topic];
 if(!r)return {kind:"extended_rescue",itemId:items[0].id};
 if(["consolidated","method_reviewed","needs_content"].includes(r.state))return {kind:r.state};
 if(r.dueAt>now)return {kind:"wait",dueAt:r.dueAt};
 const item=items.find(i=>!r.used.includes(i.id));
 return item?{kind:"extended_review",itemId:item.id}:{kind:"needs_content"};
}
export function submitExtended(state,a){
 const c=confirmContext(state.lockedContext),items=extendedItems(c.topic),item=items.find(i=>i.id===a.itemId);
 if(a.topic!==c.topic||!item||!Number.isFinite(a.now)||typeof a.id!=="string"||!a.id||typeof a.assisted!=="boolean")throw Error("Action invalide");
 const value=item.kind==="written"?a.checked:a.selected;
 if(item.kind==="written"?(!Array.isArray(value)||value.length!==3||!value.every(v=>typeof v==="boolean")||a.writtenConfirmed!==true):(!Number.isInteger(value)||value<0||value>=item.choices.length))throw Error("Réponse incomplète");
 const signature=JSON.stringify([a.topic,a.itemId,value,a.assisted]);
 const oldEvent=state.events.find(e=>e.id===a.id);
 if(oldEvent){if(oldEvent.signature!==signature)throw Error("Conflit");return state}
 const plan=extendedAction(state,c,a.now);
 if(!["extended_rescue","extended_review"].includes(plan.kind)||plan.itemId!==a.itemId)throw Error("Action périmée ou trop tôt");
 const r=state.extendedRepairs?.[c.topic],delayed=plan.kind==="extended_review",written=item.kind==="written";
 const correct=written?null:value===item.correct;
 const autonomous=!written&&delayed&&correct&&!a.assisted;
 const selfCheck=written&&value.every(Boolean);
 const verified=autonomous?(r?.verified||0)+1:0;
 const completed=(r?.completed||0)+(delayed&&written&&selfCheck&&!a.assisted?1:0);
 const used=[...(r?.used||[]),item.id],remaining=items.some(i=>!used.includes(i.id));
 const status=verified>=2?"consolidated":written&&completed>=2?"method_reviewed":remaining?"review":"needs_content";
 const next={state:status,dueAt:a.now+(delayed&&(autonomous||selfCheck)?3:1)*DAY,verified,completed,used};
 const event={id:a.id,type:written?"written.self_check":"extended.graded",topic:c.topic,at:a.now,signature};
 const attempt={operationId:a.id,topic:c.topic,itemId:item.id,at:a.now,phase:delayed?"delayed":"guided",selected:written?null:value,correct,autonomous,assisted:a.assisted||!delayed,selfCheck:written?selfCheck:null};
 return {...state,version:state.version+1,extendedRepairs:{...state.extendedRepairs,[c.topic]:next},attempts:[...state.attempts,attempt],events:[...state.events,event]};
}
