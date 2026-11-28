// Bac Express V2 — deterministic domain kernel; no network, no student data.
export const POLICY_VERSION = "planner-0.1";
const DAY=86400000;
function check(condition,message){if(!condition)throw new RangeError(message)}
function dateValue(value){
 check(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value),"Expected ISO calendar date");
 const t=Date.parse(value+"T00:00:00Z");
 check(Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value,"Invalid date");
 return t;
}
function addDays(date,n){return new Date(dateValue(date)+n*DAY).toISOString().slice(0,10)}
function distance(a,b){return (dateValue(b)-dateValue(a))/DAY}
function id(value){check(typeof value==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(value),"Invalid identifier");return value}
function state(s){
 check(s&&typeof s==="object","Missing mastery");
 check(s.mastery===null||Number.isFinite(s.mastery)&&s.mastery>=0&&s.mastery<=1,"Invalid mastery");
 check(Number.isInteger(s.evidenceCount)&&s.evidenceCount>=0,"Invalid evidence count");
 check(Number.isInteger(s.successRun)&&s.successRun>=0&&s.successRun<=5,"Invalid success run");
 if(s.nextReview!==null)dateValue(s.nextReview);
 if(s.lastPractice!==null)dateValue(s.lastPractice);
 check(s.evidenceCount!==0||s.mastery===null,"No evidence must not imply mastery");
 return s;
}
export function emptyMastery(){return {mastery:null,evidenceCount:0,successRun:0,nextReview:null,lastPractice:null}}
/** Input score must be verified by a deterministic rubric or a reviewed grader.
 * A database transaction must deduplicate attempt IDs before calling this function.
 * Mastery is a heuristic, not a predicted Bac grade. */
export function applyEvidence(previous,attempt){
 state(previous);dateValue(attempt.date);
 check(Number.isFinite(attempt.score)&&attempt.score>=0&&attempt.score<=1,"Invalid score");
 check(typeof attempt.withHint==="boolean","Missing hint indicator");
 check(!previous.lastPractice||distance(previous.lastPractice,attempt.date)>=0,"Out-of-order evidence requires replay");
 const quality=attempt.withHint?Math.min(attempt.score,0.65):attempt.score;
 const success=quality>=0.8;
 const successRun=success?Math.min(previous.successRun+1,5):0;
 const mastery=Math.round((0.7*(previous.mastery??0.5)+0.3*quality)*1000)/1000;
 const interval=success?[1,3,7,14,30][successRun-1]:1;
 return {mastery,evidenceCount:previous.evidenceCount+1,successRun,nextReview:addDays(attempt.date,interval),lastPractice:attempt.date};
}
/** Propose only. No persistence, auth, notifications or external side effects.
 * Accept one verified availability slot per day, up to 14 days ahead.
 * All dates use the learner's previously normalized calendar date. */
export function proposePlan({today,baseVersion,skills,slots}){
 dateValue(today);
 check(Number.isSafeInteger(baseVersion)&&baseVersion>=0,"Invalid base version");
 check(Array.isArray(skills)&&skills.length>=1&&skills.length<=200,"Invalid skills");
 check(Array.isArray(slots)&&slots.length<=14,"Invalid slots");
 const seen=new Set(),days=new Set(),slotIds=new Set(),counts=new Map();
 for(const s of skills){
  id(s.id);check(!seen.has(s.id),"Duplicate skill");seen.add(s.id);
  check(typeof s.subject==="string"&&s.subject.length>=1&&s.subject.length<=80,"Invalid subject");
  dateValue(s.examDate);check(Number.isFinite(s.coefficient)&&s.coefficient>0&&s.coefficient<=100,"Invalid coefficient");state(s.evidence);
 }
 for(const slot of slots){
  id(slot.id);check(!slotIds.has(slot.id),"Duplicate slot ID");slotIds.add(slot.id);dateValue(slot.date);check(distance(today,slot.date)>=0&&distance(today,slot.date)<=13,"Slot outside horizon");
  check(!days.has(slot.date),"One slot per day in V0");days.add(slot.date);
  check(Number.isInteger(slot.minutes)&&slot.minutes>=10&&slot.minutes<=90,"Invalid minutes");
 }
 const tasks=[],skipped=[],last=new Map();
 for(const slot of [...slots].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))){
  const eligible=skills.filter(s=>distance(slot.date,s.examDate)>0);
  const maxCoef=Math.max(1,...eligible.map(s=>s.coefficient));
  let candidates=eligible.map(s=>{
   let gap=1-(s.evidence.mastery??0.5),until=distance(slot.date,s.examDate);
   let review=s.evidence.nextReview!==null&&distance(s.evidence.nextReview,slot.date)>=0;
   let unseen=s.evidence.evidenceCount===0;
   let recency=last.has(s.id)?Math.max(0,2-distance(last.get(s.id),slot.date))*0.13:0;
   let priority=0.35*gap+0.25/(1+until/14)+0.20*s.coefficient/maxCoef+0.20*(review?1:unseen?0.5:0)-recency-0.04*(counts.get(s.id)||0);
   return{s,priority,review,unseen};
  }).sort((a,b)=>b.priority-a.priority||a.s.id.localeCompare(b.s.id));
  let best=candidates[0];
  if(!best){skipped.push({slotId:slot.id,reason:"NO_UPCOMING_EXAM"});continue}
  let mode=best.unseen?"diagnostic":best.review?"retrieval":"practice";
  if(counts.has(best.s.id)&&mode==="diagnostic")mode="practice";
  tasks.push({slotId:slot.id,date:slot.date,minutes:slot.minutes,skillId:best.s.id,mode,reason:{masteryGap:Math.round((1-(best.s.evidence.mastery??0.5))*1000)/1000,examDate:best.s.examDate,coefficient:best.s.coefficient,reviewDue:best.review,unseen:best.unseen,priority:Math.round(best.priority*1000)/1000}});
  counts.set(best.s.id,(counts.get(best.s.id)||0)+1);last.set(best.s.id,slot.date);
 }
 return{policyVersion:POLICY_VERSION,baseVersion,tasks,skipped,requiresApproval:true};
}
export function canApprove(proposal,currentVersion){
 return proposal?.requiresApproval===true&&Number.isSafeInteger(currentVersion)&&proposal.baseVersion===currentVersion;
}
