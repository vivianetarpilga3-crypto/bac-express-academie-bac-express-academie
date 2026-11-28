// AI Bridge V2: structured exercise exchange, distinct from V1 learning profile.
// No transport; never accept an external statement, object or skill as curriculum truth.
import {confirmContext,lookup} from "../learning-engine/chapter-lock.mjs";
import {mediaFor,traceProgram} from "../learning-engine/exam-media.mjs";
const exact=(x,fields)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const text=(x,max)=>typeof x==="string"&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u0008\u000b-\u001f]/.test(x);
export function validateObject(o){
 if(!o||typeof o!=="object")throw Error("Objet invalide");
 if(o.kind==="table"){
 if(!exact(o,["kind","headers","rows"])||!Array.isArray(o.headers)||o.headers.length<2||o.headers.length>12||!o.headers.every(x=>text(x,100))||!Array.isArray(o.rows)||o.rows.length<1||o.rows.length>40||!o.rows.every(r=>Array.isArray(r)&&r.length===o.headers.length&&r.every(x=>text(x,160)||typeof x==="number"&&Number.isFinite(x))))throw Error("Tableau invalide");
 }else if(o.kind==="graph"){
 if(!exact(o,["kind","xLabel","yLabel","series","range"])||!text(o.xLabel,60)||!text(o.yLabel,60)||!Array.isArray(o.range)||o.range.length!==4||!o.range.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000000)||o.range[0]>=o.range[1]||o.range[2]>=o.range[3]||!Array.isArray(o.series)||o.series.length<1||o.series.length>4)throw Error("Graphique invalide");
 for(const s of o.series)if(!exact(s,["label","points","arrow"])||!text(s.label,60)||typeof s.arrow!=="boolean"||!Array.isArray(s.points)||s.points.length<2||s.points.length>120||!s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=o.range[0]&&p[0]<=o.range[1]&&p[1]>=o.range[2]&&p[1]<=o.range[3]))throw Error("Série invalide");
 }else if(o.kind==="python"){
 if(!exact(o,["kind","program"])||!o.program||!exact(o.program,o.program.op==="threshold"?["initial","op","step","loops","threshold"]:["initial","op","step","loops"]))throw Error("Python invalide");
 traceProgram(o.program);
 }else if(o.kind==="text"){
 if(!exact(o,["kind","text"])||!text(o.text,1500))throw Error("Texte invalide");
 }else throw Error("Type inconnu");
 return o;
}
function objectFor(m){
 if(m.kind==="table")return {kind:"table",headers:m.rows[0],rows:m.rows.slice(1)};
 if(m.kind==="python")return {kind:"python",program:m.program};
 if(m.kind==="graph"){
 const series=m.series.map(s=>({label:s.label,points:s.points,arrow:!!s.arrow})),pts=series.flatMap(s=>s.points),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 return {kind:"graph",xLabel:m.axes[0],yLabel:m.axes[1],series,range:[Math.min(0,...xs),Math.max(1,...xs),Math.min(0,...ys),Math.max(1,...ys)]};
 }throw Error("Support inconnu");
}
export function buildExchange(state,{requestId,mediaId=null,pythonConfirmed=false}){
 const c=confirmContext(state.lockedContext),revision=state.contextRevision??0;
 if(!Number.isSafeInteger(revision)||revision<0||!text(requestId,120)||!/^[a-zA-Z0-9:_-]+$/.test(requestId)||typeof pythonConfirmed!=="boolean")throw Error("Requête invalide");
 const m=mediaId===null?null:mediaFor(c,"practice",{pythonConfirmed}).find(x=>x.id===mediaId);
 if(mediaId!==null&&!m)throw Error("Support hors contexte");
 const t=lookup(c.topic),statement=m?m.prompt:t.exercise.prompt,object=m?objectFor(m):{kind:"text",text:t.rule};
 return {schema_version:"2.0",context:{subject:c.subject,chapter:c.chapter,checkpoint:c.topic,revision},validated_skills:[],recent_errors:[],statement,object:validateObject(object),curriculum:{level:"terminale",source:"local:"+c.topic,allowed_codes:[c.topic],no_future_content:true},request_id:requestId};
}
export function acceptExchange(state,expected,raw,{pendingRequestId}={}){
 const c=confirmContext(state.lockedContext),revision=state.contextRevision??0;
 if(expected?.schema_version!=="2.0"||!expected.context||expected.context.subject!==c.subject||expected.context.chapter!==c.chapter||expected.context.checkpoint!==c.topic||expected.context.revision!==revision||expected.request_id!==pendingRequestId)throw Error("Contexte périmé");
 if(typeof raw!=="string"||raw.length>4096)throw Error("Réponse invalide");
 const r=JSON.parse(raw);
 if(!exact(r,["schema_version","request_id","checkpoint","explanation","suggested_error"])||r.schema_version!=="2.0"||r.request_id!==pendingRequestId||r.checkpoint!==c.topic||!text(r.explanation,2500)||r.suggested_error!==null)throw Error("Réponse externe non autorisée");
 return {explanation:r.explanation,verification:"unreviewed",masteryEvidence:false,action:"preview_only"};
}
