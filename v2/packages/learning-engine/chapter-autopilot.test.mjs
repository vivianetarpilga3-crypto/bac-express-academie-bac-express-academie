import {confirmContext,lookup} from "./chapter-lock.mjs";
import {chapterAction,reviewAssisted,validateAction} from "./chapter-autopilot.mjs";
const results=[];function test(n,f){if(!f())throw Error(n);results.push(n)}
const make=id=>{const t=lookup(id);return confirmContext({topic:id,subject:t.subject,chapter:t.chapter,point:t.point,session:2027,confirmed:true,method:"selection"})};
const now=1000000000, state={repairs:{},lockedContext:make("power")},reject=f=>{try{f();return false}catch{return true}};
test("no course no plan",()=>chapterAction({repairs:{}},now).kind==="course_required");
test("math starts guided rescue",()=>chapterAction(state,now).kind==="rescue");
test("physics exact point",()=>chapterAction({...state,lockedContext:make("velocity")},now).kind==="extended_rescue"&&chapterAction({...state,lockedContext:make("velocity")},now).topic==="velocity");
test("philo stays on written repair",()=>chapterAction({...state,lockedContext:make("dream_desire")},now).topic==="dream_desire");
test("ignore stale course",()=>chapterAction({...state,course:{topic:"geo"}},now).topic==="power");
test("no unrelated due review",()=>chapterAction({...state,repairs:{geo:{state:"review",dueAt:0,used:[]}}},now).topic==="power");
const due={...state,repairs:{power:{state:"review",dueAt:now,used:["power-0","power-1","power-2"]}}};
test("due review",()=>chapterAction(due,now).itemId==="power-3");
test("early wait",()=>chapterAction(due,now-1).kind==="wait");
test("finished no practice loop",()=>chapterAction({...state,repairs:{power:{state:"consolidated"}}},now).kind==="consolidated");
test("missing variants stops",()=>chapterAction({...state,repairs:{power:{state:"needs_content"}}},now).kind==="needs_content");
test("stale click refused",()=>reject(()=>validateAction({...state,lockedContext:make("geo")},chapterAction(state,now),now)));
test("forged review refused",()=>reject(()=>validateAction(due,{...chapterAction(due,now),itemId:"geo-3"},now)));
test("recent study counted assisted",()=>reviewAssisted({...state,lastStudyAt:{power:now-1}},"power",now));
test("other chapter not counted",()=>!reviewAssisted({...state,lastStudyAt:{geo:now-1}},"power",now));
test("clock rollback conservative",()=>reviewAssisted({...state,lastStudyAt:{power:now+1}},"power",now));
test("24h elapsed independent possible",()=>!reviewAssisted({...state,lastStudyAt:{power:now-86400000}},"power",now));
test("no mastery from action selection",()=>!Object.hasOwn(chapterAction(state,now),"masteryEvidence"));

console.log(results.length+" autopilot tests passed");
