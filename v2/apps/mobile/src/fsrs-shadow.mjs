// Real FSRS-6 library, shadow mode only. No learner-facing schedule changes.
import {createEmptyCard,fsrs,generatorParameters,Rating} from "ts-fsrs";
import {confirmContext,lookup} from "../../../packages/learning-engine/chapter-lock.mjs";
import {find} from "../../../packages/learning-engine/guided-rescue.mjs";
import {extendedItems} from "../../../packages/learning-engine/extended-repair.mjs";
const scheduler=fsrs(generatorParameters({request_retention:0.9,enable_fuzz:false,enable_short_term:false,maximum_interval:365}));
export function fsrsShadow(context,attempts,now){
 const c=confirmContext(context);
 if(!Number.isFinite(now)||!Array.isArray(attempts))throw Error("Historique invalide");
 if(c.subject==="philo")return null;
 const known=new Set((find(c.topic)?.items||extendedItems(c.topic)).map(q=>q.id));
 const eligible=attempts.filter(a=>a.topic===c.topic&&a.phase==="delayed"&&known.has(a.itemId)&&typeof a.correct==="boolean"&&typeof a.assisted==="boolean"&&Number.isFinite(a.at)&&a.at<=now&&typeof a.operationId==="string").sort((a,b)=>a.at-b.at);
 const seen=new Set(),rows=[];let last=-Infinity;
 for(const a of eligible){if(seen.has(a.operationId)||a.at<=last)continue;seen.add(a.operationId);rows.push(a);last=a.at}
 if(!rows.length)return null;
 let card=createEmptyCard(new Date(rows[0].at));
 for(const a of rows){const grade=a.correct&&!a.assisted&&a.autonomous===true?Rating.Good:Rating.Again;card=scheduler.next(card,new Date(a.at),grade).card}
 if(!Number.isFinite(card.due.getTime())||!Number.isFinite(card.stability)||!Number.isFinite(card.difficulty))throw Error("FSRS résultat invalide");
 return {policy:"ts-fsrs@5.4.1-shadow",topic:c.topic,observations:rows.length,dueAt:card.due.getTime(),stability:card.stability,difficulty:card.difficulty,active:false};
}
