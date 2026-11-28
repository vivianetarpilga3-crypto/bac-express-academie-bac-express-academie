// Explicit transfer, not account login or access to personal AI memory.
import {confirmContext,lookup} from "../learning-engine/chapter-lock.mjs";
const codes=["maths.derive.power","maths.derive.sum","maths.functions.image","maths.functions.variation","maths.suites.arith","maths.suites.geo","physics.kinematics.reference","physics.kinematics.position","physics.kinematics.velocity","physics.kinematics.acceleration","physics.kinematics.uniform","physics.kinematics.uniform_accel","philo.liberte.freedom","philo.reve-avenir.dream_freedom","philo.reve-avenir.dream_desire","philo.reve-avenir.dream_virtue","maths.derive.tangent","maths.functions.sign"];
const enums={source:["chatgpt","claude","gemini","other","unknown"],explanation_style:["step_by_step","concise","visual","examples",null],session_minutes:[5,15,30,null],tone:["neutral","fun",null]};
export function parseProfile(raw){
 if(typeof raw!=="string"||raw.length>4096)throw Error("Profil trop volumineux");
 const p=JSON.parse(raw),allowed=["schema_version","source","explanation_style","session_minutes","tone","difficulty_codes"];
 if(!p||Array.isArray(p)||typeof p!=="object"||Object.keys(p).length!==allowed.length||!allowed.every(k=>Object.hasOwn(p,k))||p.schema_version!==1)throw Error("Profil non conforme");
 for(const [k,v] of Object.entries(enums))if(!v.includes(p[k]))throw Error("Préférence inconnue");
 if(!Array.isArray(p.difficulty_codes)||p.difficulty_codes.length>codes.length||new Set(p.difficulty_codes).size!==p.difficulty_codes.length||!p.difficulty_codes.every(x=>codes.includes(x)))throw Error("Code de difficulté non reconnu");
 return {...p,difficulty_codes:[...p.difficulty_codes]};
}
export function profileForPoint(context,raw){
 const c=confirmContext(context),p=parseProfile(raw),code=c.subject+"."+c.chapter+"."+c.topic;
 return {style:p.explanation_style,minutes:p.session_minutes,tone:p.tone,hypotheses:p.difficulty_codes.filter(x=>x===code),masteryEvidence:false};
}
export function universalPrompt(){
 return "Prépare uniquement un JSON pour Bac Express avec schema_version=1, source (chatgpt/claude/gemini/other/unknown), explanation_style (step_by_step/concise/visual/examples/null), session_minutes (5/15/30/null), tone (neutral/fun/null), difficulty_codes (codes autorisés ci-dessous, ou []). Ne déduis rien d'une simple discussion d'un chapitre. Si inconnu, utilise null ou []. N'inclus ni nom, note, identifiant, texte libre, historique, santé ou autre donnée personnelle. L'élève confirmera avant transfert. Codes : "+codes.join(", ");
}
