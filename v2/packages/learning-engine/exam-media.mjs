import {confirmContext} from "./chapter-lock.mjs";
// All examples are original. No dynamic code evaluation or external URLs.
const table=(id,topic,title,rows,prompt,choices,correct,feedback)=>({id,topic,kind:"table",title,rows,prompt,choices,correct,feedback});
const graph=(id,topic,title,axes,series,prompt,choices,correct,feedback)=>({id,topic,kind:"graph",title,axes,series,prompt,choices,correct,feedback});
const line=(label,points)=>({label,points});
export const MEDIA=[
 table("values","image","Tableau de valeurs : f(x)=x²",[["x","−2","0","2"],["f(x)","4","0","?"]],"Quelle valeur manque ?",["−4","2","4"],2,"2²=4."),
 table("signs","sign","Signe de f(x)=2x−4",[["x","< 2","2","> 2"],["f(x)","−","0","?"]],"Quel signe à droite de 2 ?",["−","+","0"],1,"2x−4 est positif si x>2."),
 table("variations","variation","Variations de f(x)=x²",[["x","−2 → 0","0 → 2"],["f′(x)","−","+ "],["f(x)","4 ↘ 0","?"]],"Complète la dernière case.",["0 ↗ 4","4 ↘ 0","0 → 0"],0,"La dérivée positive sur ]0;2] implique une croissance."),
 table("variations-complete","variation","Tableau de variations avec extremum",[["x","−3"," ]−3;1[ ","1"," ]1;4[ ","4"],["f′(x)","—","−","0","+","—"],["f(x)","5","↘","−2","↗","3"]],"Sur [−3;4], quelle est la valeur minimale de f ?",["−3","−2","3"],1,"Le minimum est −2, atteint pour x=1 ; ne pas confondre abscisse et valeur."),
 graph("curve","image","Courbe de f(x)=x²",["x","f(x)"],[line("f",Array.from({length:17},(_,i)=>{const x=-2+i/4;return [x,x*x]}))],"Lis l'image de 2.",["0","4","2"],1,"Le point de coordonnées (2;4) appartient à la courbe."),
 graph("tangent","tangent","Courbe f(x)=x² et tangente en 1",["x","y"],[line("Courbe",Array.from({length:25},(_,i)=>{const x=-1+i/8;return[x,x*x]})),line("Tangente",[[0,-1],[1,1],[2,3]])],"Quel est le coefficient directeur de la tangente ?",["1","−1","2"],2,"Entre (0;−1) et (2;3), Δy/Δx=4/2=2."),
 graph("tangent-approx","tangent","Lecture approchée d’une tangente",["x","y"],[line("Tangente lue",[[0.2,0.7],[1,1.9],[1.8,3.1]])],"Avec les points lus A(0,2 ; 0,7) et B(1,8 ; 3,1), estime le coefficient directeur.",["1,5","2,4","0,67"],0,"Δy/Δx=(3,1−0,7)/(1,8−0,2)=2,4/1,6≈1,5. Des coordonnées lues graphiquement donnent une estimation."),
 table("measure","velocity","Mesures de position",[["t (s)","0","1","2","3"],["x (m)","0","3","6","9"]],"Quelle est la vitesse moyenne entre 1 et 3 s ?",["6 m/s","3 m/s","9 m/s"],1,"(9−3)/(3−1)=3 m/s. Ce n'est pas à lui seul une vitesse instantanée."),
 graph("trajectory","position","Positions dans un repère",["x (m)","y (m)"],[line("Positions",[[0,0],[1,1],[2,2],[3,3]]),{label:"Vecteur OM",points:[[0,0],[3,3]],arrow:true}],"Quelle est la norme du vecteur position pour M(3;3), dans un repère orthonormé ?",["6 m","√18 m","3 m"],1,"OM=√(3²+3²)."),
 graph("speed","acceleration","Vitesse selon le temps",["t (s)","vₓ (m/s)"],[line("vₓ",[[0,2],[1,5],[2,8],[3,11]])],"Quelle est la composante de l'accélération ?",["3 m/s²","2 m/s²","11 m/s²"],0,"La pente de vₓ(t) vaut 3 m/s²."),
 {id:"python-motion",topic:"velocity",kind:"python",title:"Python : positions à intervalles égaux",program:{initial:0,op:"add",step:3,loops:4},prompt:"Que contient u après 4 pas de 1 s si la position augmente de 3 m à chaque pas ?",choices:["3 m","12 m","4 m"],correct:1,feedback:"La position vaut 0+4×3=12 m. Les pas représentent des positions successives."},
 graph("uniform-motion","uniform","Mouvement rectiligne uniforme",["t (s)","x (m)"],[line("x(t)",[[0,0],[1,2],[2,4],[3,6]])],"Si x(t)=2t sur [0;3], quelle est la vitesse ?",["2 m/s","6 m/s","0 m/s"],0,"La pente vaut 2 m/s, la vitesse est constante."),
 graph("accelerated-motion","uniform_accel","Mouvement uniformément accéléré",["t (s)","vₓ (m/s)"],[line("vₓ(t)",[[0,1],[1,3],[2,5],[3,7]])],"Si vₓ(t)=1+2t, quelle est l’accélération ?",["1 m/s²","2 m/s²","7 m/s²"],1,"La pente constante vaut 2 m/s²."),
 {id:"python-threshold",topic:"arith",kind:"python",title:"Python : atteindre un seuil",program:{initial:2,op:"threshold",step:3,threshold:14,loops:20},prompt:"Combien de tours faut-il pour atteindre ou dépasser 14 ?",choices:["3","4","5"],correct:1,feedback:"2, 5, 8, 11, 14 : quatre tours."},
 {id:"python-arith",topic:"arith",kind:"python",title:"Python : suite arithmétique",program:{initial:2,op:"add",step:3,loops:4},prompt:"Que contient u après la boucle ?",choices:["11","14","17"],correct:1,feedback:"Quatre additions de 3 à partir de 2 donnent 14."},
 {id:"python-geo",topic:"geo",kind:"python",title:"Python : suite géométrique",program:{initial:2,op:"multiply",step:3,loops:3},prompt:"Que contient u après la boucle ?",choices:["54","18","27"],correct:0,feedback:"Trois multiplications par 3 à partir de 2 donnent 54."}
];
export function traceProgram(p){
 if(!p||!Number.isInteger(p.initial)||!Number.isInteger(p.step)||Math.abs(p.initial)>100||Math.abs(p.step)>10||!Number.isInteger(p.loops)||p.loops<0||p.loops>20||!["add","multiply","threshold"].includes(p.op))throw Error("Algorithme hors format");
 if(p.op==="threshold"&&(!Number.isInteger(p.threshold)||Math.abs(p.threshold)>100||p.step<=0))throw Error("Seuil hors limites");
 let u=p.initial;const rows=[[0,u]];
 for(let i=0;i<p.loops;i++){if(p.op==="threshold"&&u>=p.threshold)break;u=p.op==="multiply"?u*p.step:u+p.step;if(!Number.isSafeInteger(u))throw Error("Valeur hors limites");rows.push([i+1,u])}if(p.op==="threshold"&&u<p.threshold)throw Error("Seuil non atteint dans la limite");return rows;
}
export function pythonSource(p){traceProgram(p);if(p.op==="threshold")return "u = "+p.initial+"\nn = 0\nwhile u < "+p.threshold+":\n    u = u + "+p.step+"\n    n = n + 1\nprint(n)";return "u = "+p.initial+"\nfor i in range("+p.loops+"):\n    u = u "+(p.op==="add"?"+":"*")+" "+p.step+"\nprint(u)"}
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

export function nearestGraphPoint(media,screen,project,radius=24){
 if(media?.kind!=="graph"||!Array.isArray(screen)||screen.length!==2||!screen.every(Number.isFinite)||typeof project!=="function"||!Number.isFinite(radius)||radius<0)throw Error("Lecture graphique invalide");
 let best=null,dist=radius;
 for(const series of media.series)for(const p of series.points){
 const q=project(p);if(!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite))throw Error("Projection invalide");
 const d=Math.hypot(q[0]-screen[0],q[1]-screen[1]);if(d<=dist&&(!best||d<dist)){best={label:series.label,point:[...p]};dist=d}
 }return best;
}
