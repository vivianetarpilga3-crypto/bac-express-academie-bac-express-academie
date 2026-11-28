// Mobile vertical slice. No I/O, no LLM, no personal data. Not FSRS.
export const SKILLS=[
{id:"derive",subject:"Mathématiques",title:"Dérivation",coefficient:16,lesson:"Dériver terme à terme : (x²)' = 2x, (ax)' = a. Une constante a pour dérivée 0.",hint:"Dérive chaque terme séparément.",items:[
["d1","Dérive x² − 4x + 3.",["2x − 4","2x − 1","x − 4"],0,"La constante 3 disparaît."],
["d2","Dérive 3x² + 2x − 7.",["3x + 2","6x + 2","6x − 7"],1,"(3x²)' = 6x, (2x)' = 2."],
["d3","Dérive −2x² + 5x.",["−4x","−2x + 5","−4x + 5"],2,"On dérive chaque terme."]]},
{id:"meiose",subject:"SVT",title:"Méiose",coefficient:16,lesson:"Une réplication précède deux divisions. En méiose I, les homologues se séparent ; en méiose II, les chromatides sœurs se séparent.",hint:"En première division, les chromosomes restent dupliqués.",items:[
["s1","Que sépare la méiose I ?",["Chromatides sœurs","Chromosomes homologues","Nucléotides"],1,"Les homologues se séparent en première division."],
["s2","Combien de réplications entre les deux divisions ?",["Aucune","Une","Deux"],0,"La réplication a lieu avant la méiose I."],
["s3","Quel événement réduit le nombre de lots chromosomiques ?",["Réplication","Séparation des chromatides sœurs","Séparation des homologues"],2,"La première division réduit la ploïdie."]]},
{id:"argument",subject:"Philosophie",title:"Argumentation",coefficient:8,lesson:"Une dissertation construit une réponse au problème. Une raison soutient une thèse ; un exemple l'éclaire et une objection en teste les limites.",hint:"Cherche une justification, pas une simple affirmation.",items:[
["p1","Quel rôle joue une objection ?",["Décorer le texte","Tester les limites d'une thèse","Remplacer le problème"],1,"Une objection met à l'épreuve le raisonnement."],
["p2","Que doit faire un exemple ?",["Éclairer un argument","Remplacer toute justification","Prouver toute thèse à lui seul"],0,"L'exemple sert l'argument, il ne dispense pas de le justifier."],
["p3","Que doit faire une conclusion ?",["Introduire un sujet nouveau","Recopier l'introduction","Répondre au problème par le raisonnement"],2,"Elle synthétise la réponse argumentée."]]}];
const DAY=86400000;
export const dateKey=(t)=>new Date(t).toISOString().slice(0,10);
export const initial=()=>({version:0,attempts:[],repairs:{},events:[],last:null});
const skillOf=id=>SKILLS.find(s=>s.id===id);
export function recommend(state,minutes,energy,now){
 if(![5,15,30].includes(minutes)||!["low","normal"].includes(energy)||!Number.isFinite(now))throw Error("Invalid session input");
 const ranked=SKILLS.map(s=>{
 const tries=state.attempts.filter(a=>a.skillId===s.id),repair=state.repairs[s.id];
 const due=repair?.dueAt<=now&&repair?.state!=="consolidated";
 const recent=tries.filter(a=>now-a.at<DAY&&now>=a.at).length;
 const waiting=repair&&repair.state!=="consolidated"&&repair.dueAt>now;
 const priority=(due?100:0)+(repair&&repair.state!=="consolidated"&&!waiting?25:0)+(tries.length===0?18:0)+s.coefficient/2-(waiting?40:0);
 const available=recent<2;
 return{s,tries,repair,due,priority,available}
 }).filter(x=>x.available).sort((a,b)=>b.priority-a.priority||a.s.id.localeCompare(b.s.id));
 if(!ranked.length)return null;
 const {s,tries,repair,due}=ranked[0];
 const last=tries.at(-1),used=new Set(tries.map(a=>a.itemId));
 const item=s.items.find(q=>!used.has(q[0]))||s.items.find(q=>q[0]!==last?.itemId)||s.items[0];
 const steps=minutes===5?[2,2,1]:minutes===15?(energy==="low"?[5,7,3]:[3,9,3]):[8,17,5];
 return{skillId:s.id,itemId:item[0],minutes,energy,steps,reason:due?"Vérification différée arrivée à échéance":repair&&repair.state!=="consolidated"?"Difficulté à retravailler":tries.length===0?"Première vérification de cette compétence":"Révision ciblée",baseVersion:state.version};
}
export function recordAttempt(state,action){
 if(typeof action.operationId!=="string"||!action.operationId||action.operationId.length>100)throw Error("Invalid operation");
 const previous=state.attempts.find(a=>a.operationId===action.operationId);
 if(previous){if(previous.skillId!==action.skillId||previous.itemId!==action.itemId||previous.selected!==action.selected||previous.hint!==action.hint)throw Error("Operation conflict");return state}
 const s=skillOf(action.skillId),q=s?.items.find(i=>i[0]===action.itemId);
 if(!q||!Number.isInteger(action.selected)||action.selected<0||action.selected>=q[2].length||typeof action.hint!=="boolean"||!Number.isFinite(action.now)||action.now<0)throw Error("Invalid attempt");
 if(state.attempts.some(a=>a.at>action.now))throw Error("Clock moved backwards");
 const correct=action.selected===q[3],autonomous=correct&&!action.hint,old=state.repairs[s.id];
 let repair=old;
 if(!autonomous){repair={state:"repair",dueAt:action.now+DAY,verified:0,lastItem:q[0]}}
 else if(old&&old.state!=="consolidated"){
 const qualifies=action.now>=old.dueAt&&q[0]!==old.lastItem;
 const verified=old.verified+(qualifies?1:0);
 repair={state:verified>=2?"consolidated":"review",dueAt:qualifies?action.now+3*DAY:old.dueAt,verified,lastItem:qualifies?q[0]:old.lastItem};
 }
 const entry={operationId:action.operationId,skillId:s.id,itemId:q[0],selected:action.selected,hint:action.hint,correct,autonomous,at:action.now};
 const event={id:"attempt:"+action.operationId,type:repair&&repair.state!=="consolidated"?"repair.review_scheduled":"attempt.graded",skillId:s.id,at:action.now};
 return{...state,version:state.version+1,attempts:[...state.attempts,entry],repairs:repair?{...state.repairs,[s.id]:repair}:state.repairs,events:[...state.events,event],last:entry};
}
export function startSampleRescue(state,skillId,now){
 if(!skillOf(skillId)||!Number.isFinite(now))throw Error("Invalid rescue");
 if(state.repairs[skillId]&&state.repairs[skillId].state!=="consolidated")return state;
 return{...state,version:state.version+1,repairs:{...state.repairs,[skillId]:{state:"suspected",dueAt:now,verified:0,lastItem:null}},events:[...state.events,{id:"sample:"+state.version,type:"rescue.sample_confirmed",skillId,at:now}]};
}
export function summarize(state){return SKILLS.map(s=>{const a=state.attempts.filter(t=>t.skillId===s.id);return{...s,count:a.length,autonomous:a.filter(t=>t.autonomous).length,repair:state.repairs[s.id]||null}})}
