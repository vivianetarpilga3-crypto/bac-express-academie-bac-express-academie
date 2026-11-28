import {confirmContext,lookup} from "./chapter-lock.mjs";
import {selectCourse,nextCourseAction} from "./course-first.mjs";
export function chapterAction(state,now){
 if(!Number.isFinite(now))throw Error("Date invalide");
 if(!state.lockedContext)return {kind:"course_required"};
 const c=confirmContext(state.lockedContext),t=lookup(c.topic);
 const base={topic:c.topic,subject:c.subject,chapter:c.chapter,point:c.point};
 if(t.repair!=="guided_math")return {...base,kind:"practice",reason:"Exercice ciblé disponible ; pas de réparation différée pour ce point."};
 // Rebuild the legacy context from the confirmed lock, never trust stale course.
 const course=selectCourse(c.topic,c.method==="excerpt_manual"?"excerpt_confirmed":c.method);
 const p=nextCourseAction({...state,course},now);
 if(p.topic!==c.topic)throw Error("Action hors contexte");
 return {...base,kind:p.kind==="start"?"rescue":p.kind,itemId:p.itemId,dueAt:p.dueAt};
}
export function reviewAssisted(state,topic,now){
 const last=state.lastStudyAt?.[topic];
 return Number.isFinite(last)&&(now-last<86400000);
}
export function validateAction(state,requested,now){
 const p=chapterAction(state,now);
 if(!["rescue","review","practice"].includes(p.kind)||requested.kind!==p.kind||requested.topic!==p.topic||requested.itemId!==p.itemId)throw Error("Action périmée ou hors chapitre");
 return p;
}
