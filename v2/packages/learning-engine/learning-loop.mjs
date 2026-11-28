import {confirmContext,lookup,scopedTopics} from "./chapter-lock.mjs";
import {chapterAction} from "./chapter-autopilot.mjs";
import {find} from "./guided-rescue.mjs";
import {extendedItems} from "./extended-repair.mjs";
const DAY=86400000;
const prerequisites={velocity:"position",acceleration:"velocity",uniform:"velocity",uniform_accel:"acceleration",dream_desire:"dream_freedom",dream_virtue:"dream_desire"};
const capsules={
 position:{prompt:"Dans un repère orthonormé, M(3;4). Quelle est la norme OM ?",choices:["7 m","5 m","25 m"],correct:1,feedback:"√(9+16)=5 m."},
 velocity:{prompt:"x(t)=4t² (SI). Quelle est vₓ(t) ?",choices:["4t","8t","8t²"],correct:1,feedback:"Dériver la position donne 8t m/s."},
 acceleration:{prompt:"vₓ(t)=3t+2 (SI). Quelle est aₓ ?",choices:["3 m/s²","2 m/s²","3t"],correct:0,feedback:"Dériver la vitesse donne 3 m/s²."},
 dream_freedom:{prompt:"Explique la différence entre un souhait et un projet, puis donne un exemple argumenté.",kind:"written"},
 dream_desire:{prompt:"Explique pourquoi satisfaire un désir ne garantit pas un bonheur durable.",kind:"written"}
};
export function firstError(context,attempts){
 const c=confirmContext(context);
 const rows=attempts.filter(a=>a.topic===c.topic&&a.correct===false&&typeof a.itemId==="string");
 const a=rows[0];if(!a)return null;
 const q=find(c.topic)?.items.find(x=>x.id===a.itemId)||extendedItems(c.topic).find(x=>x.id===a.itemId);
 if(!q||!Number.isInteger(a.selected)||!q.choices?.[a.selected])return null;
 return {topic:c.topic,itemId:q.id,prompt:q.prompt,selected:q.choices[a.selected],expected:q.choices[q.correct],feedback:q.explanation||q.feedback,kind:"first_observed_wrong_answer",cause:"unknown"};
}
export function gapRadar(context,attempts){
 const c=confirmContext(context),prior=prerequisites[c.topic],observed=firstError(c,attempts);
 if(!observed||!prior||!scopedTopics(c).includes(prior)||!capsules[prior])return null;
 return {target:c.topic,prerequisite:prior,status:"hypothesis",trigger:observed.itemId};
}
export function startTimeTravel(context,attempts){
 const c=confirmContext(context),g=gapRadar(c,attempts);
 if(!g)return null;
 const t=lookup(g.prerequisite);
 return {...g,chapter:c.chapter,subject:c.subject,point:t.point,rule:t.rule,capsule:capsules[t.id]};
}
export function finishTimeTravel(context,attempts,submission){
 const p=startTimeTravel(context,attempts);
 if(!p||submission.prerequisite!==p.prerequisite||submission.target!==p.target||submission.trigger!==p.trigger)throw Error("Prérequis hors contexte");
 if(p.capsule.kind==="written"){
 if(submission.selfChecked!==true)throw Error("Autoévaluation requise");
 return {returnTo:p.target,outcome:"self_checked",masteryEvidence:false};
 }
 if(!Number.isInteger(submission.selected)||submission.selected<0||submission.selected>=p.capsule.choices.length)throw Error("Réponse invalide");
 return {returnTo:p.target,outcome:submission.selected===p.capsule.correct?"guided_success":"guided_error",feedback:p.capsule.feedback,masteryEvidence:false};
}
// Only observable actions. No prediction of exam points or stress.
export function pointEngine(state,now,{minutes=15,energy="normal"}={}){
 if(![5,15,30].includes(minutes)||!["low","normal"].includes(energy))throw Error("Préférence invalide");
 const action=chapterAction(state,now);
 if(action.kind==="course_required")return {...action,minutes,energy};
 const c=confirmContext(state.lockedContext),gap=gapRadar(c,state.attempts||[]);
 const due=["review","extended_review"].includes(action.kind);
 const isShort=energy==="low"||minutes===5;
 return {...action,minutes,energy,priority:due?100:["rescue","extended_rescue"].includes(action.kind)?70:0,format:isShort?"short":"standard",gap:gap?{status:"hypothesis",prerequisite:gap.prerequisite}:null};
}
const explicitFamilies={"velocity-ext-0":"symbolic","velocity-ext-1":"symbolic","velocity-ext-2":"evaluate_component","velocity-ext-3":"vector_norm","acceleration-ext-0":"symbolic","acceleration-ext-1":"symbolic","acceleration-ext-2":"evaluate_component","acceleration-ext-3":"vector_norm","uniform-ext-0":"model","uniform-ext-1":"observations","uniform-ext-2":"definition","uniform-ext-3":"calculate_speed","uniform_accel-ext-0":"rate","uniform_accel-ext-1":"symbolic","uniform_accel-ext-2":"rate","uniform_accel-ext-3":"evaluate_speed","tangent-0":"slope","tangent-1":"equation","tangent-2":"equation","tangent-3":"equation","tangent-4":"equation","sign-0":"root","sign-1":"sign","sign-2":"sign","sign-3":"root","sign-4":"sign"};
export function masteryAudit(context,attempts,now){
 const c=confirmContext(context);
 if(!Number.isFinite(now))throw Error("Date invalide");
 const rows=attempts.filter(a=>a.topic===c.topic&&a.phase==="delayed"&&Number.isFinite(a.at)&&a.at<=now).sort((a,b)=>a.at-b.at);
 const evidence=[];let last=null;const known=new Set((find(c.topic)?.items||extendedItems(c.topic)).map(q=>q.id));
 for(const a of rows){
 if(a.correct!==true||a.assisted!==false||a.autonomous!==true){evidence.length=0;last=null;continue}
 if(!known.has(a.itemId)||evidence.some(x=>x.itemId===a.itemId)||(last!==null&&a.at-last<DAY))continue;
 evidence.push({itemId:a.itemId,at:a.at,family:explicitFamilies[a.itemId]||null});last=a.at;
 }
 const families=[...new Set(evidence.map(x=>x.family).filter(Boolean))];return {status:c.subject==="philo"?"human_review_required":evidence.length>=2?(families.length>=2?"two_distinct_families":"two_distinct_delayed_items"):"insufficient",evidence:c.subject==="philo"?[]:evidence,families,certified:false};
}
// Scheduler interface for future FSRS adapter. No invented FSRS algorithm.
export function reviewObservation(context,attempt){
 const c=confirmContext(context);
 if(attempt.topic!==c.topic||attempt.phase!=="delayed"||typeof attempt.correct!=="boolean"||typeof attempt.assisted!=="boolean"||!Number.isFinite(attempt.at))return null;
 return {cardId:c.subject+"."+c.chapter+"."+c.topic,reviewedAt:attempt.at,rating:attempt.correct&&!attempt.assisted?3:1,policy:"fixed_interval_observation_v1"};
}
