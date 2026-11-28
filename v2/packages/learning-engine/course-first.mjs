import {TOPICS,find} from "./guided-rescue.mjs";
const PDF="https://www.education.gouv.fr/sites/default/files/document/baccalaureat-general-2026-mathematiques-jour-1-517442.pdf";
export const PROGRAMMES={
 maths:"https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt",
 physique:"https://eduscol.education.gouv.fr/5829/programmes-et-ressources-en-physique-chimie-voie-gt",
 philo:"https://eduscol.education.gouv.fr/5826/programmes-et-ressources-en-philosophie-voie-gt"
};
export const ANNALES={
 variation:{session:2026,code:"26-MATJ1JA1",page:6,question:"4.1b",url:PDF+"#page=6",kind:"official_link",relation:"Signe de la dérivée et justification des variations",prerequisites:"Signe du sinus et dérivation du produit",review:"mapping_draft"},
 geo:{session:2026,code:"26-MATJ1JA1",page:2,question:"1.4b",url:PDF+"#page=2",kind:"official_link",relation:"Expression explicite d’une suite géométrique",prerequisites:"Suite définie à partir d’une récurrence ; indice initial 1",review:"mapping_draft"}
};
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const patterns={power:/\b(derivee? d.une puissance|deriver une puissance|regle des puissances)\b/,sum:/\b(derivee? d.une somme|deriver une somme|derivee d.une constante)\b/,image:/\b(calculer une image|calcul d.image|image d.un nombre)\b/,variation:/\b(tableau de variations|signe de la derivee|sens de variation)\b/,arith:/\bsuite[s]? arithmetique[s]?\b/,geo:/\bsuite[s]? geometrique[s]?\b/};
export function suggest(excerpt){
 if(typeof excerpt!=="string"||excerpt.length>2000)throw Error("Extrait limité à 2000 caractères");
 const t=norm(excerpt);
 // Keyword suggestion only; never assert comprehension of text or photo.
 if(/\b(physique|chimie|philosophie|dissertation|mouvement|titrage|acide|base de bronsted|quotient|produit de fonctions|derivee composee|recurrence affine)\b/.test(t))return {status:"unsupported",topics:[]};
 const topics=TOPICS.filter(q=>patterns[q.id]?.test(t)).map(q=>q.id);
 return {status:topics.length===1?"suggestion":topics.length>1?"ambiguous":"unknown",topics};
}
export function selectCourse(topic,method){
 if(!find(topic)||!["selection","excerpt_confirmed","photo_manual"].includes(method))throw Error("Chapitre non pris en charge");
 return {topic,method,session:2027,subject:"maths",scope:"guided_topic_only"};
}
export function nextCourseAction(state,now){
 const context=state.course;
 if(!context||context.session!==2027||context.subject!=="maths"||!find(context.topic))return {kind:"course_required"};
 if(!Number.isFinite(now))throw Error("Date invalide");
 const topic=find(context.topic),repair=state.repairs[topic.id],annale=ANNALES[topic.id]||null;
 if(!repair)return {kind:"start",topic:topic.id,annale};
 if(repair.state==="consolidated")return {kind:"consolidated",topic:topic.id,annale};
 if(repair.state==="needs_content")return {kind:"needs_content",topic:topic.id,annale};
 if(repair.dueAt>now)return {kind:"wait",topic:topic.id,dueAt:repair.dueAt,annale};
 const q=topic.items.find(i=>!repair.used.includes(i.id));
 return q?{kind:"review",topic:topic.id,itemId:q.id,annale}:{kind:"needs_content",topic:topic.id,annale};
}
