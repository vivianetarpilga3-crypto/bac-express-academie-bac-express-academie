import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {CATALOG} from "../packages/learning-engine/chapter-lock.mjs";
import {TOPICS} from "../packages/learning-engine/guided-rescue.mjs";
import {MEDIA,pythonSource,traceProgram} from "../packages/learning-engine/exam-media.mjs";
import {extendedItems} from "../packages/learning-engine/extended-repair.mjs";
const dir=process.argv[2]||"teacher-review";
mkdirSync(dir,{recursive:true});
const rows=[];
const add=(t,source,q,id)=>rows.push({subject:t.subject,chapter:t.chapter,point:t.point,topic:t.id,source,id,prompt:q.prompt,choices:q.choices||[],answer:Number.isInteger(q.correct)?q.choices[q.correct]:"",feedback:q.feedback||q.explanation||"",checklist:q.checklist||[],status:"NON RELU"});
for(const t of CATALOG){
 add(t,"catalogue",t.exercise,t.id+"-catalogue");
 for(const q of TOPICS.find(x=>x.id===t.id)?.items||[])add(t,"rescue_math",q,q.id);
 for(const q of extendedItems(t.id))add(t,"extended",q,q.id);
 for(const m of MEDIA.filter(x=>x.topic===t.id))add(t,"media",m,m.id);
}
const quote=v=>'"'+String(v??"").replaceAll('"','""')+'"';
const keys=["subject","chapter","point","topic","source","id","prompt","choices","answer","feedback","checklist","status"];
writeFileSync(join(dir,"ITEMS.csv"),[keys.map(quote).join(";"),...rows.map(r=>keys.map(k=>quote(Array.isArray(r[k])?r[k].join(" | "):r[k])).join(";"))].join("\n"));
const object=m=>m.kind==="python"?{...m,source:pythonSource(m.program),trace:traceProgram(m.program)}:m;
writeFileSync(join(dir,"SUPPORTS.json"),JSON.stringify(MEDIA.map(object),null,2));
writeFileSync(join(dir,"COURS.json"),JSON.stringify(CATALOG,null,2));
const stats={points:CATALOG.length,supports:MEDIA.length,records:rows.length,bySource:Object.fromEntries([...new Set(rows.map(r=>r.source))].map(s=>[s,rows.filter(r=>r.source===s).length])),byKind:Object.fromEntries(["table","graph","python"].map(k=>[k,MEDIA.filter(m=>m.kind===k).length])),commit:process.env.GITHUB_SHA||null};
writeFileSync(join(dir,"INVENTAIRE.json"),JSON.stringify(stats,null,2));
const lines=["# Relecture enseignant — Bac Express 0.11","Statut : aucune validation indépendante. Exemples originaux ; les liens d'annales du catalogue sont des références à vérifier, pas des annales validées.","Commit : "+(stats.commit||"exécution locale"),"Points d'arrêt : "+stats.points+" ; supports d'examen : "+stats.supports+" ; lignes CSV : "+stats.records+" (occurrences, pas exercices uniques ; l'exercice physique du catalogue est également repris en extended).","## Inventaire des supports"];
for(const m of MEDIA){lines.push("### "+m.id+" — "+m.title,"Point : "+m.topic+" ; type : "+m.kind,"Énoncé : "+m.prompt,"Choix : "+m.choices.join(" | "),"Attendu : "+m.choices[m.correct],"Correction : "+m.feedback,"Objet structuré :","~~~json",JSON.stringify(object(m),null,2),"~~~","Avis professeur : exactitude / niveau / point d’arrêt / lisibilité / correction / à modifier : NON RELU");}
lines.push("## Périmètre cinématique","Référentiel, position, vecteur vitesse, accélération, MRU et MRUA ont des points d'arrêt distincts. Les supports couvrent un tableau de position, des vecteurs position 2D, des graphiques x(t) et v_x(t), des calculs de vitesse et accélération et un script de positions à pas constants. Ils n'établissent pas une couverture exhaustive du chapitre ni des annales. Newton n'est pas proposé comme support de ce corpus.");
writeFileSync(join(dir,"SUPPORTS.md"),lines.join("\n\n"));
for(const [subject,chapter,name] of [["maths","functions","PROF-MATHS-FONCTIONS"],["maths","derive","PROF-MATHS-DERIVATION"],["physics","kinematics","PROF-PHYSIQUE-CINEMATIQUE"]]){
 const points=CATALOG.filter(t=>t.subject===subject&&t.chapter===chapter);
 const m=MEDIA.filter(x=>points.some(t=>t.id===x.topic));
 const r=rows.filter(x=>x.subject===subject&&x.chapter===chapter);
 writeFileSync(join(dir,name+".md"),["# "+name,"Demande de relecture : vérifier la justesse, la conformité au programme et au point d'arrêt, la qualité des distracteurs et des corrections. Aucune validation acquise.","## Cours et règles",...points.flatMap(t=>["### "+t.point,t.rule,t.method,"Référence d'annale : "+(t.annale?JSON.stringify(t.annale):"aucune")]),"## Supports structurés",...m.flatMap(x=>["### "+x.title,"~~~json",JSON.stringify(object(x),null,2),"~~~"]),"## Exercices et corrigés",...r.flatMap(x=>["### "+x.id,x.prompt,x.choices.join(" | "),"Attendu : "+x.answer,x.feedback,"Avis : NON RELU"])].join("\n\n"));
}
console.log(JSON.stringify(stats));
