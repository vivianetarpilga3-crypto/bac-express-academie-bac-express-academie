import {confirmContext} from "./chapter-lock.mjs";
// Explicit authored branches, never a guess about a handwritten copy.
const cases={
 tangent:[{prompt:"Pour f(x)=x² et a=1, que vaut f′(1) ?",choices:["1","2","0"],correct:1,explanation:"f′(x)=2x, donc f′(1)=2."},{prompt:"Quelle est l’ordonnée du point de contact ?",choices:["2","0","1"],correct:2,explanation:"f(1)=1, à distinguer de la pente."},{prompt:"Quelle équation utilise ces deux valeurs ?",choices:["y=2(x−1)+1","y=x−1","y=2x+1"],correct:0,explanation:"y=f′(a)(x−a)+f(a), soit y=2x−1."}],
 velocity:[{prompt:"x(t)=2t²+3t. Quelle grandeur faut-il dériver ?",choices:["La position","La vitesse","Le temps seul"],correct:0,explanation:"vₓ=dx/dt."},{prompt:"Quelle est la dérivée de 2t² ?",choices:["2t","4t","4t²"],correct:1,explanation:"On multiplie par 2 et diminue l’exposant de 1."},{prompt:"Quelle est l’expression finale de vₓ(t) ?",choices:["4t","4t²+3","4t+3"],correct:2,explanation:"La dérivée de 3t vaut 3 ; unité m/s."}],
 dream_desire:[{prompt:"Quel est le problème philosophique à examiner ?",choices:["La satisfaction d’un désir garantit-elle le bonheur ?","Combien de désirs avons-nous ?","Le bonheur est forcément matériel."],correct:0,explanation:"La première formulation ouvre une tension à argumenter."},{prompt:"Quel geste argumentatif faut-il ensuite effectuer ?",choices:["Répéter la conclusion","Justifier une distinction et examiner une objection","Affirmer sans exemple"],correct:1,explanation:"Une dissertation exige des raisons et leur examen, pas une affirmation isolée."}]
};
export function reasoningSteps(context){const c=confirmContext(context);return cases[c.topic]||[]}
export function replaySteps(context,choices){
 const steps=reasoningSteps(context);
 if(!steps.length||!Array.isArray(choices)||choices.length>steps.length||choices.some((v,i)=>!Number.isInteger(v)||v<0||v>=steps[i].choices.length))throw Error("Réponses invalides");
 const index=choices.findIndex((v,i)=>v!==steps[i].correct);
 return {first:index<0?null:{index,prompt:steps[index].prompt,selected:steps[index].choices[choices[index]],expected:steps[index].choices[steps[index].correct],explanation:steps[index].explanation},complete:choices.length===steps.length,masteryEvidence:false,kind:"structured_reasoning_only"};
}
