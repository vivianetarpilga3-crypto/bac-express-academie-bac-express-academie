// SERVER ONLY. No network transport, secrets or production endpoint in this sprint.
import {confirmContext,lookup} from "../../packages/learning-engine/chapter-lock.mjs";
const providers=["openai","anthropic","gemini"];
const intents=["explain","method","hint"];
const styles=["step_by_step","concise","visual","examples",null];
const keys=(o,allowed)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===allowed.length&&allowed.every(k=>Object.hasOwn(o,k));
export function prepareContext(verifiedContext,request){
 const c=confirmContext(verifiedContext),t=lookup(c.topic);
 if(!keys(request,["topic","intent","style"])||request.topic!==c.topic||!intents.includes(request.intent)||!styles.includes(request.style))throw Error("Requête hors contexte");
 return {topic:c.topic,subject:c.subject,chapter:c.chapter,point:c.point,session:c.session,intent:request.intent,style:request.style,source:{id:"local:"+c.topic,rule:t.rule,method:t.method}};
}
const schema={type:"object",additionalProperties:false,required:["topic","intent","source_id","explanation"],properties:{topic:{type:"string"},intent:{type:"string"},source_id:{type:"string"},explanation:{type:"string"}}};
const instruction="Tu aides un élève de Terminale. Reste dans la notion confirmée et les faits de la source. N'ajoute ni autre chapitre, ni note, ni preuve de maîtrise, ni annale inventée. Si les faits sont insuffisants, indique-le. Retourne seulement le JSON demandé. Le texte est une proposition à relire.";
export function buildProviderRequest(provider,model,context){
 if(!providers.includes(provider)||typeof model!=="string"||!model||model.length>100)throw Error("Fournisseur ou modèle invalide");
 const input=JSON.stringify(context);
 if(provider==="openai")return {path:"https://api.openai.com/v1/responses",body:{model,store:false,instructions:instruction,input,max_output_tokens:600,text:{format:{type:"json_schema",name:"bac_express_coach",strict:true,schema}}}};
 if(provider==="anthropic")return {path:"https://api.anthropic.com/v1/messages",body:{model,max_tokens:600,system:instruction,messages:[{role:"user",content:input}],output_config:{format:{type:"json_schema",schema}}}};
 return {path:"https://generativelanguage.googleapis.com/v1beta/interactions",body:{model,input:instruction+"\n"+input,store:false,response_format:{type:"text",mime_type:"application/json",schema}}};
}
export function validateReply(raw,context){
 if(typeof raw!=="string"||raw.length>4000)throw Error("Réponse trop longue ou invalide");
 const r=JSON.parse(raw);
 if(!keys(r,schema.required)||r.topic!==context.topic||r.intent!==context.intent||r.source_id!==context.source.id||typeof r.explanation!=="string"||!r.explanation.trim()||r.explanation.length>2500)throw Error("Réponse non conforme");
 return {topic:r.topic,intent:r.intent,source_id:r.source_id,explanation:r.explanation,verification:"unreviewed",masteryEvidence:false};
}
// Deliberately fail closed. Transport injection reserved for synthetic fixtures only.
export async function coachDryRun({verifiedContext,request,provider,model,fixture}){
 const context=prepareContext(verifiedContext,request),descriptor=buildProviderRequest(provider,model,context);
 if(typeof fixture!=="function")return {status:"disabled",reason:"Budget IA 0 EUR",topic:context.topic};
 const raw=await fixture(descriptor,context);
 return {status:"fixture_only",reply:validateReply(raw,context)};
}
