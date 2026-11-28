import {confirmContext} from "./chapter-lock.mjs";
// All examples are original. No dynamic code evaluation or external URLs.
const table=(id,topic,title,rows,prompt,choices,correct,feedback)=>({id,topic,kind:"table",title,rows,prompt,choices,correct,feedback});
const graph=(id,topic,title,axes,series,prompt,choices,correct,feedback)=>({id,topic,kind:"graph",title,axes,series,prompt,choices,correct,feedback});
const line=(label,points)=>({label,points});
export const MEDIA=[
 table("values","image","Tableau de valeurs : f(x)=x²",[["x","−2","0","2"],["f(x)","4","0","?"]],"Quelle valeur manque ?",["−4","2","4"],2,"2²=4."),
 table("signs","sign","Signe de f(x)=2x−4",[["x","< 2","2","> 2"],["f(x)","−","0","?"]],"Quel signe à droite de 2 ?",["−","+","0"],1,"2x−4 est positif si x>2."),
 table("variations","variation","Variations de f(x)=x²",[["x","−2 → 0","0 → 2"],["f′(x)","−","+ "],["f(x)","4 ↘ 0","?"]],"Complète la dernière case.",["0 ↗ 4","4 ↘ 0","0 → 0"],0,"La dérivée positive sur ]0;2] implique une croissance."),
 graph("curve","image","Courbe de f(x)=x²",["x","f(x)"],[line("f",Array.from({length:17},(_,i)=>{const x=-2+i/4;return [x,x*x]}))],"Lis l'image de 2.",["0","4","2"],1,"Le point de coordonnées (2;4) appartient à la courbe."),
 graph("tangent","tangent","Courbe f(x)=x² et tangente en 1",["x","y"],[line("Courbe",Array.from({length:25},(_,i)=>{const x=-1+i/8;return[x,x*x]})),line("Tangente",[[0,-1],[1,1],[2,3]])],"Quel est le coefficient directeur de la tangente ?",["1","−1","2"],2,"Entre (0;−1) et (2;3), Δy/Δx=4/2=2."),
 table("measure","velocity","Mesures de position",[["t (s)","0","1","2","3"],["x (m)","0","3","6","9"]],"Quelle est la vitesse moyenne entre 1 et 3 s ?",["6 m/s","3 m/s","9 m/s"],1,"(9−3)/(3−1)=3 m/s. Ce n'est pas à lui seul une vitesse instantanée."),
 graph("trajectory","position","Positions dans un repère",["x (m)","y (m)"],[line("Positions",[[0,0],[1,1],[2,2],[3,3]]),{label:"Vecteur OM",points:[[0,0],[3,3]],arrow:true}],"Quelle est la norme du vecteur position pour M(3;3), dans un repère orthonormé ?",["6 m","√18 m","3 m"],1,"OM=√(3²+3²)."),
 graph("speed","acceleration","Vitesse selon le temps",["t (s)","vₓ (m/s)"],[line("vₓ",[[0,2],[1,5],[2,8],[3,11]])],"Quelle est la composante de l'accélération ?",["3 m/s²","2 m/s²","11 m/s²"],0,"La pente de vₓ(t) vaut 3 m/s²."),
 {id:"python-motion",topic:"velocity",kind:"python",title:"Python : positions à intervalles égaux",program:{initial:0,op:"add",step:3,loops:4},prompt:"Que contient u après 4 pas de 1 s si la position augmente de 3 m à chaque pas ?",choices:["3 m","12 m","4 m"],correct:1,feedback:"La position vaut 0+4×3=12 m. Les pas représentent des positions successives."},
 {id:"python-arith",topic:"arith",kind:"python",title:"Python : suite arithmétique",program:{initial:2,op:"add",step:3,loops:4},prompt:"Que contient u après la boucle ?",choices:["11","14","17"],correct:1,feedback:"Quatre additions de 3 à partir de 2 donnent 14."},
 {id:"python-geo",topic:"geo",kind:"python",title:"Python : suite géométrique",program:{initial:2,op:"multiply",step:3,loops:3},prompt:"Que contient u après la boucle ?",choices:["54","18","27"],correct:0,feedback:"Trois multiplications par 3 à partir de 2 donnent 54."}
];
export function traceProgram(p){
 if(!p||!Number.isInteger(p.initial)||!Number.isInteger(p.step)||Math.abs(p.initial)>100||Math.abs(p.step)>10||!Number.isInteger(p.loops)||p.loops<0||p.loops>20||!["add","multiply"].includes(p.op))throw Error("Algorithme hors format");
 let u=p.initial;const rows=[[0,u]];
 for(let i=0;i<p.loops;i++){u=p.op==="add"?u+p.step:u*p.step;if(!Number.isSafeInteger(u))throw Error("Valeur hors limites");rows.push([i+1,u])}return rows;
}
export function pythonSource(p){traceProgram(p);return "u = "+p.initial+"\nfor i in range("+p.loops+"):\n    u = u "+(p.op==="add"?"+":"*")+" "+p.step+"\nprint(u)"}
export function mediaFor(context,mode,{pythonConfirmed=false}={}){
 const c=confirmContext(context);
 if(mode!=="practice")return [];
 return MEDIA.filter(m=>m.topic===c.topic&&(m.kind!=="python"||pythonConfirmed===true));
}
export function gradeMedia(context,id,selected,options){
 const m=mediaFor(context,"practice",options).find(x=>x.id===id);
 if(!m||!Number.isInteger(selected)||selected<0||selected>=m.choices.length)throw Error("Support hors contexte");
 return {correct:selected===m.correct,feedback:m.feedback,masteryEvidence:false};
}
