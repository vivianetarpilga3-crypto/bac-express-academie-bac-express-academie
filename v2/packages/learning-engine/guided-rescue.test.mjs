import { TOPICS,CHAPTERS,initial,find,begin,itemFor,advance,finish,recommend,review } from "./guided-rescue.mjs";
const D=86400000,t=Date.UTC(2026,10,28),checks=[];
function test(n,f){if(!f())throw Error(n);checks.push(n)}
const a=initial();
function run(topic,id){let f=begin(topic,id);for(const action of [{type:"answer",selected:0},{type:"continue"},{type:"answer",selected:0},{type:"continue"},{type:"answer",selected:2}])f=advance(f,action);return f}
test("math only",()=>CHAPTERS.length===3&&TOPICS.length===8);
test("40 unique items",()=>new Set(TOPICS.flatMap(t=>t.items.map(i=>i.id))).size===40);
test("eight full flows",()=>TOPICS.every(t=>run(t.id,t.id).phase==="done"));
const f=run("power","r1"),b=finish(a,f,t);
test("visible rule assisted",()=>f.responses[1].assisted&&!f.responses[1].autonomous);
test("immediate check not proof",()=>f.responses[2].correct&&!f.responses[2].autonomous);
test("finish once",()=>finish(b,f,t)===b);
test("due tomorrow",()=>b.repairs.power.dueAt===t+D);
test("no premature mastery",()=>b.repairs.power.verified===0);
test("no immediate reloop",()=>recommend(b,5,"low",t).topic!=="power");
test("due review first",()=>recommend(b,15,"low",t+D).itemId==="power-3");
const act={id:"v1",topic:"power",itemId:"power-3",selected:0,assisted:false,now:t+D};
test("early reject",()=>{try{review(b,{...act,now:t});return false}catch{return true}});
const c=review(b,act);
test("first delayed proof",()=>c.repairs.power.verified===1);
test("review duplicate",()=>review(c,act)===c);
test("review conflict",()=>{try{review(c,{...act,selected:1});return false}catch{return true}});
test("used variant reject",()=>{try{review(c,{...act,id:"new",now:t+4*D});return false}catch{return true}});
const e=review(c,{...act,id:"v2",itemId:"power-4",selected:1,now:t+4*D});
test("two distinct delayed proofs",()=>e.repairs.power.state==="consolidated");
test("assisted delayed not proof",()=>review(b,{...act,assisted:true}).repairs.power.verified===0);
test("failed delayed not proof",()=>review(b,{...act,selected:1}).repairs.power.verified===0);
test("exhausted variants honest",()=>review(c,{...act,id:"v2",itemId:"power-4",selected:0,now:t+4*D}).repairs.power.state==="needs_content");
test("hint diagnostic not autonomous",()=>!advance(advance(begin("power","x"),{type:"hint"}),{type:"answer",selected:1}).responses[0].autonomous);
test("invalid transition",()=>{try{advance(begin("power","x"),{type:"continue"});return false}catch{return true}});
test("invalid selection",()=>{try{advance(begin("power","x"),{type:"answer",selected:9});return false}catch{return true}});
test("initial unchanged",()=>a.version===0&&a.attempts.length===0);
test("serializable",()=>JSON.stringify(e)===JSON.stringify(JSON.parse(JSON.stringify(e))));
test("unfinished cannot save",()=>{try{finish(a,begin("power","x"),t);return false}catch{return true}});
test("no repeated review immediately",()=>recommend(c,15,"low",t+D).topic!=="power");
test("completed topic not recycled",()=>{try{finish(b,run("power","r2"),t);return false}catch{return true}});

test("rescue conflicting replay refused",()=>{try{finish(b,{...f,responses:f.responses.map((r,i)=>i===0?{...r,selected:1}:r)},t);return false}catch{return true}});
console.log(checks.length+" tests passed");
