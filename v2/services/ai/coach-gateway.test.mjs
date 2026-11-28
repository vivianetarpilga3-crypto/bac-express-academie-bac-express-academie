import {confirmContext,lookup} from "../../packages/learning-engine/chapter-lock.mjs";
import {prepareContext,buildProviderRequest,validateReply,coachDryRun} from "./coach-gateway.mjs";
const t=lookup("velocity"),c=confirmContext({topic:t.id,subject:t.subject,chapter:t.chapter,point:t.point,session:2027,confirmed:true,method:"selection"});
const request={topic:"velocity",intent:"explain",style:"visual"},ctx=prepareContext(c,request),valid={topic:"velocity",intent:"explain",source_id:"local:velocity",explanation:"Dérive la position."};
const tests=[];function test(n,f){if(!f())throw Error(n);tests.push(n)}const reject=f=>{try{f();return false}catch{return true}};
test("no profile or raw data",()=>!JSON.stringify(ctx).includes("photo_manual")&&reject(()=>prepareContext(c,{...request,raw:"private"})));
test("wrong point",()=>reject(()=>prepareContext(c,{...request,topic:"acceleration"})));
test("unknown intent",()=>reject(()=>prepareContext(c,{...request,intent:"grade"})));
test("unknown provider",()=>reject(()=>buildProviderRequest("other","fixture",ctx)));
test("OpenAI schema",()=>buildProviderRequest("openai","fixture",ctx).body.text.format.strict===true);
test("Claude schema",()=>buildProviderRequest("anthropic","fixture",ctx).body.output_config.format.type==="json_schema");
test("Gemini schema",()=>buildProviderRequest("gemini","fixture",ctx).body.response_format.mime_type==="application/json");
test("no stored response requested",()=>!buildProviderRequest("openai","fixture",ctx).body.store&&!buildProviderRequest("gemini","fixture",ctx).body.store);
test("wrong source",()=>reject(()=>validateReply(JSON.stringify({...valid,source_id:"annale:fake"}),ctx)));
test("wrong topic reply",()=>reject(()=>validateReply(JSON.stringify({...valid,topic:"acceleration"}),ctx)));
test("extra mastery rejected",()=>reject(()=>validateReply(JSON.stringify({...valid,mastery:true}),ctx)));
test("malformed json rejected",()=>reject(()=>validateReply("no",ctx)));
test("no auto mastery",()=>!validateReply(JSON.stringify(valid),ctx).masteryEvidence);
test("not fact validated",()=>validateReply(JSON.stringify(valid),ctx).verification==="unreviewed");
async function run(){
 const x=await coachDryRun({verifiedContext:c,request,provider:"openai",model:"fixture"});
 test("off default",()=>x.status==="disabled");
 for(const provider of ["openai","anthropic","gemini"]){const y=await coachDryRun({verifiedContext:c,request,provider,model:"fixture",fixture:async()=>JSON.stringify(valid)});test(provider+" synthetic exchange",()=>y.status==="fixture_only")}
 console.log(tests.length+" coach gateway tests passed");
}
await run();
