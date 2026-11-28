import {confirmContext} from "../learning-engine/chapter-lock.mjs";
import {buildExchange,acceptExchange} from "./ai-bridge-v2.mjs";
// Local, single-use, explicit transfer. No student work, profile or identifiers.
export function beginManual(state,options,now){
 if(!Number.isFinite(now))throw Error("Date invalide");
 const exchange=buildExchange(state,options);
 return {exchange,createdAt:now,used:false};
}
export function manualPrompt(pending){
 if(!pending||pending.used)throw Error("Requête indisponible");
 return "Tu es un tuteur de Terminale. Le JSON suivant contient un exercice original et le contexte pédagogique autorisé. Explique uniquement la méthode utile à cet exercice, avec les données fournies. Ne change pas de chapitre, n'invente aucune compétence, aucune source ou note. Si les données sont insuffisantes, dis-le. Réponds uniquement en JSON, sans balise Markdown, avec exactement schema_version=\"2.0\", request_id identique, checkpoint identique, explanation (2500 caractères maximum), suggested_error=null. Ne demande pas de données personnelles.\n"+JSON.stringify(pending.exchange);
}
export function finishManual(state,pending,raw,now){
 if(!pending||pending.used||!Number.isFinite(now)||now<pending.createdAt||now-pending.createdAt>15*60000)throw Error("Échange expiré ou déjà utilisé");
 const reply=acceptExchange(state,pending.exchange,raw,{pendingRequestId:pending.exchange.request_id});
 return {pending:{...pending,used:true},reply};
}
