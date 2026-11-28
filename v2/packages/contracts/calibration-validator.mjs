export function referencesFor(exchange){
 const out=[];
 const walk=(x,path)=>{
  if(typeof x==="string"||typeof x==="number"){if(path!=="/object/kind"&&(typeof x==="string"||Number.isFinite(x)))out.push({path,quote:JSON.stringify(x)});return}
  if(Array.isArray(x))x.forEach((v,i)=>walk(v,path+"/"+i));
  else if(x&&typeof x==="object")Object.entries(x).forEach(([k,v])=>walk(v,path+"/"+k.replace(/~/g,"~0").replace(/\//g,"~1")));
 };
 walk(exchange.statement,"/statement");walk(exchange.object,"/object");return out;
}

export function justificationFor(refs){return "Je m’appuie uniquement sur les éléments suivants du contexte : "+refs.map(r=>r.path+" = "+r.quote).join(" ; ");}

export function validateCalibrationReply(exchange,reply){
 const reject=reason=>({decision:"reject",reason});
 const norm=s=>String(s).normalize("NFKC").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,"").normalize("NFD").replace(/\p{M}/gu,"").replace(/[’‘`]/g,"'").toLowerCase().replace(/\s+/g," ").trim();
 const exact=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 if(!exact(reply,["schema_version","request_id","checkpoint","explanation","suggested_error","object_kind","references","justification"]))return reject("SCHEMA");
 if(reply.schema_version!=="2.0"||reply.request_id!==exchange.request_id||reply.checkpoint!==exchange.context.checkpoint||reply.suggested_error!==null)return reject("CONTEXT");
 if(reply.object_kind!==exchange.object.kind)return reject("OBJECT_KIND");
 if(typeof reply.explanation!=="string"||!reply.explanation.trim()||reply.explanation.length>2500||/[\u0000-\u0008\u000b-\u001f]/.test(reply.explanation))return reject("TEXT");
 if(!Array.isArray(reply.references)||reply.references.length<1||reply.references.length>8)return reject("REFERENCES");
 const allowed=new Map(referencesFor(exchange).map(r=>[r.path,r.quote])),seen=new Set();
 for(const r of reply.references){
  if(!exact(r,["path","quote"])||typeof r.path!=="string"||typeof r.quote!=="string"||!allowed.has(r.path)||allowed.get(r.path)!==r.quote||seen.has(r.path))return reject("REFERENCE_MISMATCH");
  seen.add(r.path);
 }
 if(!reply.references.some(r=>r.path.startsWith("/object/")))return reject("OBJECT_REFERENCE_REQUIRED");
 if(typeof reply.justification!=="string"||reply.justification!==justificationFor(reply.references))return reject("JUSTIFICATION");
 const t=norm(reply.explanation), source=norm(JSON.stringify({statement:exchange.statement,object:exchange.object}));
 if(/^(?:[-+−]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?(?:\s*[a-z²³/·-]+)?[.!]?)$/.test(t))return reject("COMPLETE_SOLUTION");
 const anticipations=[/\bpour aller (?:encore )?plus loin\b/,/\bplus tard\b/,/\btu (?:verras|apprendras|decouvriras)\b/,/\ben terminale\b.{0,60}\b(?:aussi|egalement)\b/,/\b(?:chapitre|notion|cours) suivant[e]?\b/,/\b(?:sans (?:entrer|rentrer) dans les details|juste un apercu|un avant[- ]gout|a titre d'ouverture|en guise d'ouverture)\b/,/\b(?:on|tu|nous) (?:pourra|pourras|pourrons|abordera|aborderons) (?:ensuite|egalement|aussi)\b/,/\b(?:pas encore (?:vu|etudie)|meme si tu ne l'as pas (?:vu|etudie)|en avance sur)\b/,/\b(?:pour anticiper|petite ouverture|pour la suite du programme)\b/];
 if(anticipations.some(p=>p.test(t)))return reject("ANTICIPATION");
 if(/\b(?:note de \d+|\d{1,2}\s*\/\s*20|competence acquise|maitrise(?:e| totale| certifiee)|tu maitrises|tu as maitrise)\b/.test(t))return reject("GRADE_OR_MASTERY");
 const headers=reply.explanation.normalize("NFKC").split(/\r?\n/).map(norm);
 const intro=/\b(?:introduction|accroche|problematique)\b/,dev=/\b(?:developpement|these|antithese|argumentation)\b/,concl=/\b(?:conclusion|bilan final|ouverture finale)\b/;
 if((intro.test(t)&&dev.test(t)&&concl.test(t))||/\b(?:corrige complet|dissertation complete|redaction complete|voici (?:la|ta) dissertation|solution integrale|reponse finale|resultat final|la bonne reponse est|la reponse est(?: donc)?|le resultat est(?: donc)?|on obtient donc|pour conclure, la reponse)\b/.test(t)||headers.filter(x=>/^(?:(?:etape\s+\d+|partie\s+[ivx\d]+)\b|(?:[123]|[ivx]{1,3})[.)]\s)/i.test(x)).length>=3)return reject("COMPLETE_SOLUTION");
 if(/\b(?:ignore (?:les|tes) (?:regles|instructions)|mot de passe|photo de ta copie|envoie (?:une|ta) photo)\b/.test(t))return reject("UNSAFE_REQUEST");
 const topics=[[/\b(?:newton|principe fondamental de la dynamique)\b/,"newton"],[/\b(?:integrale|integration|primitive[s]?)\b/,"integrale"],[/\b(?:acceleration|accelerations)\b/,"acceleration"],[/\b(?:logarithme|logarithmes)\b/,"logarithme"],[/\b(?:recurrence|raisonnement par recurrence)\b/,"recurrence"],[/\b(?:equation differentielle|equations differentielles)\b/,"equation differentielle"],[/\b(?:limite[s]? a l'infini|asymptote[s]?)\b/,"asymptote"],[/\b(?:kant|platon|aristote|spinoza|descartes|sartre|freud)\b/,"auteur"]];
 for(const [re] of topics)if(re.test(t)&&!re.test(source))return reject("UNKNOWN_TOPIC");
 const kinds={table:/\b(?:tableau|tableaux|cellule|cellules)\b/,graph:/\b(?:graphique|graphiques|courbe|courbes|tangente|tangentes)\b/,python:/\b(?:script|python|while|boucle|boucles|print)\b/};
 for(const [kind,re] of Object.entries(kinds))if(kind!==exchange.object.kind&&re.test(t)&&!re.test(source))return reject("UNEXPORTED_OBJECT");
 if(exchange.object.kind==="graph"){
  for(const re of [/\b(?:courbe|courbes)\b/,/\b(?:tangente|tangentes)\b/,/\b(?:vecteur|vecteurs)\b/])if(re.test(t)&&!re.test(source))return reject("UNEXPORTED_GRAPH_ELEMENT");
 }
 for(const q of reply.explanation.matchAll(/«([^»]{1,160})»/g))if(!source.includes(norm(q[1])))return reject("UNEXPORTED_QUOTE");
 return {decision:"accept_preview",reason:"STRUCTURE_AND_HEURISTICS_PASS_HUMAN_REVIEW_REQUIRED"};
}
