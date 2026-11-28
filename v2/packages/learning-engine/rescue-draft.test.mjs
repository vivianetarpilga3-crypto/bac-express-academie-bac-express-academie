import assert from "node:assert/strict";
import {initial} from "./guided-rescue.mjs";
import {lookup,confirmContext} from "./chapter-lock.mjs";
import {selectCourse} from "./course-first.mjs";
import {startDraft,stepDraft,recoverDraft,completeDraft,abandonDraft,bindPreview,activePreview,activePreviews,previewFromAsset,validatePreviews,MAX_COURSE_PHOTOS} from "./rescue-draft.mjs";
const t=lookup("power"),c=confirmContext({topic:t.id,subject:t.subject,chapter:t.chapter,point:t.point,session:2027,confirmed:true,method:"selection"});
const s={...initial(),lockedContext:c,contextRevision:1,course:selectCourse(c.topic,"selection")};
const reload=x=>JSON.parse(JSON.stringify(x));
let a=startDraft(s,"power","r");
assert.equal(recoverDraft(reload(a)).phase,"diagnostic");
a=stepDraft(a,"r","diagnostic",{type:"hint"});
assert.equal(recoverDraft(reload(a)).assisted,true);
a=stepDraft(a,"r","diagnostic",{type:"answer",selected:0});
assert.equal(recoverDraft(reload(a)).phase,"lesson");
assert.equal(recoverDraft(reload(a)).responses[0].selected,0);
assert.throws(()=>stepDraft(a,"r","diagnostic",{type:"answer",selected:0}));
assert.throws(()=>recoverDraft({...a,contextRevision:2}));
a=stepDraft(a,"r","lesson",{type:"continue"});
a=stepDraft(a,"r","practice",{type:"answer",selected:0});
a=stepDraft(a,"r","feedback",{type:"continue"});
a=stepDraft(a,"r","check",{type:"hint"});
a=stepDraft(a,"r","check",{type:"answer",selected:2});
assert.equal(recoverDraft(reload(a)).phase,"done");
assert.equal(recoverDraft(reload(a)).responses.length,3);
const done=completeDraft(reload(a),"r",Date.UTC(2026,10,28));
assert.equal(recoverDraft(done),null);
assert.equal(done.attempts.length,3);
assert.throws(()=>completeDraft(done,"r",Date.UTC(2026,10,28)));
assert.equal(recoverDraft(abandonDraft(a,"r")),null);
assert.equal(abandonDraft(a,"r").attempts.length,0);
const uri=previewFromAsset({base64:"YWJj"});
const p={...s,coursePreview:bindPreview(c,1,uri)};
assert.equal(activePreview(reload(p)),uri);
assert.equal(activePreview({...p,contextRevision:2}),null);
assert.equal(activePreview({...p,lockedContext:{...c,topic:"sum"}}),null);
assert.throws(()=>bindPreview(c,1,"https://example.com/image.jpg"));
assert.throws(()=>previewFromAsset({uri:"data:image/svg+xml;base64,YQ=="}));
assert.throws(()=>previewFromAsset({base64:"A".repeat(1500001)}));
assert.equal(bindPreview(c,2,null),null);
console.log("20 rescue/preview assertions passed");

for(const id of ["tangent","sign","power","sum","image","variation","arith","geo"]){
 const topic=lookup(id),ctx=confirmContext({topic:id,subject:topic.subject,chapter:topic.chapter,point:topic.point,session:2027,confirmed:true,method:"selection"});
 let state=startDraft({...initial(),lockedContext:ctx,contextRevision:1,course:selectCourse(id,"selection")},id,"draft-"+id);
 for(const [phase,action,nextPhase] of [["diagnostic",{type:"hint"},"diagnostic"],["diagnostic",{type:"answer",selected:1},"lesson"],["lesson",{type:"continue"},"practice"],["practice",{type:"answer",selected:2},"feedback"],["feedback",{type:"continue"},"check"],["check",{type:"hint"},"check"],["check",{type:"answer",selected:0},"done"]]){
  state=reload(stepDraft(reload(state),"draft-"+id,phase,action));
  assert.equal(recoverDraft(state).phase,nextPhase);
 }
 const completed=completeDraft(state,"draft-"+id,Date.UTC(2026,10,28));
 assert.equal(recoverDraft(reload(completed)),null);
 assert.equal(completed.attempts.length,3);
}
console.log("All 8 guided maths topics: serialized recovery at every stage");

// Multiple local pages: preserve order, old single-page data, and context scoping.
const multiPages=[uri,previewFromAsset({base64:"ZGVm"}),previewFromAsset({base64:"Z2hp"})];
const multiState={...s,coursePreview:bindPreview(c,1,multiPages)};
assert.deepEqual(activePreviews(reload(multiState)),multiPages);
assert.deepEqual(activePreviews(reload(p)),[uri]);
assert.deepEqual(activePreviews({...multiState,contextRevision:2}),[]);
assert.deepEqual(activePreviews({...multiState,coursePreview:null}),[]);
assert.equal(activePreview(multiState),uri);
assert.deepEqual(activePreviews({...s,coursePreview:bindPreview(c,1,[uri])}),[uri]);
assert.throws(()=>validatePreviews([]));
assert.throws(()=>validatePreviews(Array(MAX_COURSE_PHOTOS+1).fill(uri)));
assert.throws(()=>validatePreviews([uri,"https://example.com/image.jpg"]));
assert.throws(()=>validatePreviews(Array(2).fill("data:image/jpeg;base64,"+"A".repeat(800000))));
assert.deepEqual(validatePreviews(Array(MAX_COURSE_PHOTOS).fill(uri)),Array(MAX_COURSE_PHOTOS).fill(uri));
console.log("Multi-page preview: serialization, ordering, legacy migration and limits passed");
