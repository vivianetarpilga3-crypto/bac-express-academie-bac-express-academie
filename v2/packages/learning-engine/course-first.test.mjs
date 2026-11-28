import {suggest,selectCourse,nextCourseAction} from "./course-first.mjs";
const names=[];
function test(n,f){if(!f())throw Error(n);names.push(n)}
const s={repairs:{}};
test("no context no coaching",()=>nextCourseAction(s,0).kind==="course_required");
test("one precise match",()=>suggest("Mon cours : suite géométrique").topics.join()==="geo");
test("ambiguous no automatic choice",()=>suggest("Suite géométrique et suite arithmétique").status==="ambiguous");
test("unknown abstention",()=>suggest("Chapitre 3").status==="unknown");
test("unsupported physics",()=>suggest("Physique : mouvement et vitesse").status==="unsupported");
test("product not matched to sum",()=>suggest("produit de fonctions et dérivée d'une somme").status==="unsupported");
test("no raw text stored",()=>Object.keys(selectCourse("geo","excerpt_confirmed")).sort().join()==="method,scope,session,subject,topic");
test("photo selection honest",()=>selectCourse("geo","photo_manual").scope==="guided_topic_only");
test("invalid topic rejected",()=>{try{selectCourse("svt","selection");return false}catch{return true}});
const a={...s,course:selectCourse("geo","selection")};
test("selected chapter only",()=>nextCourseAction(a,0).topic==="geo");
test("official source reference",()=>nextCourseAction(a,0).annale.code==="26-MATJ1JA1"&&nextCourseAction(a,0).annale.question==="1.4b");
test("no unrelated annale",()=>nextCourseAction({...s,course:selectCourse("power","selection")},0).annale===null);
const r={...a,repairs:{geo:{state:"review",dueAt:100,used:["geo-0","geo-1","geo-2"]},power:{state:"review",dueAt:0,used:[]}}};
test("no unrelated due review",()=>nextCourseAction(r,0).kind==="wait");
test("due review same topic",()=>nextCourseAction(r,100).itemId==="geo-3");
test("exhausted stops",()=>nextCourseAction({...r,repairs:{geo:{state:"needs_content"}}},100).kind==="needs_content");
test("consolidated stops",()=>nextCourseAction({...r,repairs:{geo:{state:"consolidated"}}},100).kind==="consolidated");
test("wrong session blocked",()=>nextCourseAction({...a,course:{...a.course,session:2028}},0).kind==="course_required");

console.log(names.length+" course-first tests passed");
