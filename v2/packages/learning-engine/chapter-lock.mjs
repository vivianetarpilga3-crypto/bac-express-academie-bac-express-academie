import {TOPICS} from "./guided-rescue.mjs";
import {ANNALES} from "./course-first.mjs";
import {COURSE_EXTENSIONS,COURSE_ORDER,visiblePrefix} from "./course-extensions.mjs";
export const MODES=[["understand","Comprendre le cours"],["memorize","Formules et notions"],["practice","S’entraîner"],["repair","Réparer / prochain DST"]];
const mathExtras={
 tangent:["Lire la pente et le point de contact","f(x)=x². Tangente en 2 ?",["y=4x+4","y=4x−4","y=2x"],1,"4+4(x−2)=4x−4."],
 sign:["Repérer le zéro et les signes","f(x)=x+4. Quel est son zéro ?",["−4","4","0"],0,"x+4=0."],
 power:["La règle des puissances","Dériver 7x².",["7x","14x","14x²"],1,"7 × 2x = 14x."],
 sum:["Linéarité de la dérivation","Dériver x²+8x−6.",["2x+8","2x−6","x+8"],0,"On dérive chaque terme ; la constante disparaît."],
 image:["Substitution et parenthèses","f(x)=x²−2x. Calculer f(−1).",["−1","3","−3"],1,"(−1)²−2(−1)=3."],
 variation:["Lien entre signe de f′ et variations","f′(x)<0 sur [3;5]. Que conclure ?",["f est négative","f croît","f décroît"],2,"Le signe de f′ donne le sens de variation, pas le signe de f."],
 arith:["Forme explicite d’une suite arithmétique","u₀=6, r=4. u₃ ?",["18","24","10"],0,"6+3×4=18."],
 geo:["Forme explicite d’une suite géométrique","u₀=3, q=3. u₂ ?",["9","27","12"],1,"3×3²=27."]
};
export const CATALOG=[
 ...COURSE_EXTENSIONS,
 ...TOPICS.map(t=>{const [summary,prompt,choices,correct,feedback]=mathExtras[t.id];return {id:t.id,subject:"maths",chapter:t.chapter,chapterTitle:t.chapterTitle,point:t.title,summary,rule:t.rule,method:"Appliquer la règle puis vérifier chaque étape.",exercise:{prompt,choices,correct,feedback,kind:"original"},repair:"guided_math",annale:ANNALES[t.id]||null}}),
 {id:"velocity",subject:"physics",chapter:"kinematics",chapterTitle:"Cinématique",point:"Vecteur vitesse",summary:"Dans un référentiel choisi, le vecteur vitesse décrit la variation temporelle du vecteur position.",rule:"v⃗(t) = dOM⃗/dt ; en coordonnées cartésiennes fixes, vₓ = dx/dt et vᵧ = dy/dt. Norme v = √(vₓ²+vᵧ²) dans un repère orthonormé. Unité : m·s⁻¹.",method:"Identifier le référentiel, dériver les coordonnées de position, préciser les unités.",exercise:{prompt:"Dans un repère fixe, x(t)=3t²+2 (SI). Quelle est vₓ(t) ?",choices:["3t","6t","3t²"],correct:1,feedback:"La dérivée de 3t²+2 est 6t, en m·s⁻¹.",kind:"original"},repair:"self_report",annale:null},
 {id:"acceleration",subject:"physics",chapter:"kinematics",chapterTitle:"Cinématique",point:"Vecteur accélération",summary:"L’accélération décrit la variation temporelle du vecteur vitesse dans le référentiel choisi.",rule:"a⃗=dv⃗/dt ; aₓ=dvₓ/dt dans un repère cartésien fixe. Norme a = √(aₓ²+aᵧ²) dans un repère orthonormé. Unité : m·s⁻².",method:"Dériver les composantes de la vitesse, vérifier les unités et interpréter le résultat.",exercise:{prompt:"vₓ(t)=4t+2 (SI). Quelle est aₓ(t) ?",choices:["4","4t","2"],correct:0,feedback:"La dérivée de 4t+2 est 4 m·s⁻².",kind:"original"},repair:"self_report",annale:null},
 {id:"freedom",subject:"philo",chapter:"liberte",chapterTitle:"La liberté",point:"Liberté et contraintes",summary:"Distinguer absence de contraintes, capacité de choisir et autonomie. Une contrainte peut limiter la liberté ; certaines règles peuvent aussi rendre possible son exercice.",rule:"Notions à distinguer : liberté, contrainte, autonomie, responsabilité. Ne pas attribuer une thèse à un auteur sans source.",method:"Dissertation : définir les termes, identifier une tension, construire des arguments et objections. Explication : identifier le problème et la thèse du texte, expliquer ses articulations en citant précisément le passage.",exercise:{kind:"open",prompt:"Dissertation — Les contraintes empêchent-elles toujours d’être libre ?",checklist:["J’ai défini liberté et contrainte.","J’ai formulé une tension réelle.","J’ai proposé un argument justifié et une objection."]},repair:"self_report",annale:null}
];
export const SUBJECTS=[["maths","Mathématiques"],["physics","Physique-chimie"],["philo","Philosophie"]];
export const lookup=id=>CATALOG.find(t=>t.id===id);
export function confirmContext(input){
 const t=lookup(input.topic);
 if(!t||input.subject!==t.subject||input.chapter!==t.chapter||input.point!==t.point||input.session!==2027||input.confirmed!==true||!["photo_manual","excerpt_manual","selection"].includes(input.method))throw Error("Contexte non confirmé ou incohérent");
 return {subject:t.subject,chapter:t.chapter,topic:t.id,point:t.point,session:2027,method:input.method,confirmed:true};
}
export function lockedPlan(context,mode){
 const c=confirmContext(context),t=lookup(c.topic);
 if(!MODES.some(x=>x[0]===mode))throw Error("Parcours inconnu");
 const base={context:c,mode,source:"original_reference_not_student_summary",review:"draft"};
 if(mode==="understand")return {...base,summary:t.summary,method:t.method};
 if(mode==="memorize")return {...base,rule:t.rule,method:t.method};
 if(mode==="practice")return {...base,exercise:t.exercise,annale:t.annale?{...t.annale,eligible:false,reason:"Prérequis de l’annale non confirmés."}:null};
 return {...base,repair:t.repair,method:t.method,exercise:t.exercise};
}
export function coach(context,mode,intent,tone="neutral"){
 const p=lockedPlan(context,mode),t=lookup(context.topic);
 if(!["rule","method","next","error"].includes(intent)||!["neutral","fun"].includes(tone))throw Error("Demande non prise en charge");
 const prefix=tone==="fun"&&intent==="error"?"Le piège a fait son petit show. On reprend calmement. ":"";
 return prefix+({rule:t.rule,method:t.method,next:mode==="practice"?"Essaie l’exercice avant de lire la correction.":mode==="repair"?"Repère l’étape qui bloque avant de passer à une variante.":"Reformule la notion avec tes mots.",error:"Reviens à la règle : "+t.rule})[intent];
}
export function gradePractice(context,mode,selected){
 const p=lockedPlan(context,mode);
 if(!["practice","repair"].includes(mode)||p.exercise?.kind!=="original"||!Number.isInteger(selected)||selected<0||selected>=p.exercise.choices.length)throw Error("Réponse non évaluable automatiquement");
 return {correct:selected===p.exercise.correct,feedback:p.exercise.feedback,masteryEvidence:false};
}

export function scopedTopics(context){const c=confirmContext(context);return COURSE_ORDER[c.chapter]?visiblePrefix(c.chapter,c.topic):[c.topic]}
export function lockedSubplan(context,topic,mode){const c=confirmContext(context);if(!scopedTopics(c).includes(topic))throw Error("Notion au-delà du point d’arrêt");const t=lookup(topic);return lockedPlan({...c,topic,point:t.point},mode)}
