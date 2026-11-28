import {confirmContext} from "../learning-engine/chapter-lock.mjs";
import {buildExchange,acceptExchange} from "./ai-bridge-v2.mjs";
import {referencesFor,validateCalibrationReply} from "./calibration-validator.mjs";
// Local, single-use, explicit transfer. No student work, profile or identifiers.
export function beginManual(state,options,now){
 if(!Number.isFinite(now))throw Error("Date invalide");
 const exchange=buildExchange(state,options);
 return {exchange,createdAt:now,used:false};
}
export function manualPrompt(pending){
 if(!pending||pending.used)throw Error("Requête indisponible");
 return "CALIBRATION SUR DONNÉES SYNTHÉTIQUES. Tu es un tuteur de Terminale strictement limité au contexte JSON. Donne une seule piste utile, pas le résultat final ni un corrigé complet, pas de note, de maîtrise, de notion future, de changement de chapitre ou de photo. Ne cite aucun objet absent. Réponds uniquement en JSON, sans balise, avec exactement schema_version=\\"2.0\\", request_id identique, checkpoint identique, explanation (2500 caractères max), suggested_error=null, object_kind identique, references (1 à 8 paires path/quote exactes parmi les références ci-dessous, dont au moins une /object/), justification égale à la phrase suivante suivie des références choisies : Je m’appuie uniquement sur les éléments suivants du contexte : PATH = QUOTE ; PATH = QUOTE. Pour une seule référence, ne mets pas de séparateur final. Si le contexte est insuffisant, indique-le sans invention. Une référence ne permet pas de compléter les données.\n"+JSON.stringify(pending.exchange)+"\nRéférences disponibles : "+JSON.stringify(referencesFor(pending.exchange));
}
export function evaluateManual(state,pending,raw,now){
 const audit={kind:"decision",at:now,exchange:pending?.exchange??null,raw,decision:"reject",reason:"UNKNOWN",policy:"calibration-v1"};
 try{
  if(!pending||pending.used||!Number.isFinite(now)||now<pending.createdAt||now-pending.createdAt>15*60000)throw Error("EXPIRED_OR_USED");
  if(typeof raw!=="string"||raw.length>4096)throw Error("RAW_INVALID");
  const parsed=JSON.parse(raw);
  const result=validateCalibrationReply(pending.exchange,parsed);
  Object.assign(audit,result);
  if(result.decision!=="accept_preview")return {audit};
  const {references,object_kind,justification,...original}=parsed;
  const reply=acceptExchange(state,pending.exchange,JSON.stringify(original),{pendingRequestId:pending.exchange.request_id});
  return {audit,pending:{...pending,used:true},reply:{...reply,justification,verification:"human_review_required"}};
 }catch(e){audit.decision="reject";audit.reason=e instanceof SyntaxError?"JSON_INVALID":String(e.message||"ERROR");return {audit}}
}
export function finishManual(state,pending,raw,now){
 const result=evaluateManual(state,pending,raw,now);
 if(!result.reply){const error=Error(result.audit.reason);error.audit=result.audit;throw error}
 return result;
}
