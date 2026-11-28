import {confirmContext} from "./chapter-lock.mjs";
import {begin,advance,finish} from "./guided-rescue.mjs";
const contextFor=s=>{const c=confirmContext(s.lockedContext);if(c.subject!=="maths"||s.course?.topic!==c.topic)throw Error("Séance hors contexte");return c};
export function recoverDraft(s){
 if(!s.rescueDraft)return null;
 const c=contextFor(s),d=s.rescueDraft;
 if(d.topic!==c.topic||d.revision!==(s.contextRevision||0)||typeof d.id!=="string"||!d.id||!Array.isArray(d.actions)||d.actions.length>7||s.repairs[d.topic])throw Error("Brouillon Rescue incompatible");
 let flow=begin(d.topic,d.id);
 for(const a of d.actions){
  if(!a||!["answer","hint","continue"].includes(a.type)||a.type==="hint"&&flow.assisted)throw Error("Étape sauvegardée invalide");
  flow=advance(flow,a);
 }
 return flow;
}
export function startDraft(s,topic,id){
 const c=contextFor(s);
 if(topic!==c.topic||s.rescueDraft||s.repairs[topic])throw Error("Séance déjà ouverte ou hors contexte");
 begin(topic,id);
 return {...s,version:s.version+1,rescueDraft:{topic,id,revision:s.contextRevision||0,actions:[]}};
}
export function stepDraft(s,id,expected,action){
 const flow=recoverDraft(s);
 if(!flow||flow.id!==id||flow.phase!==expected||action.type==="hint"&&flow.assisted)throw Error("Étape périmée");
 const a=action.type==="answer"?{type:"answer",selected:action.selected}:{type:action.type};
 advance(flow,a);
 const next={...s,version:s.version+1,rescueDraft:{...s.rescueDraft,actions:[...s.rescueDraft.actions,a]}};
 recoverDraft(next);
 return next;
}
export function completeDraft(s,id,now){
 const flow=recoverDraft(s);
 if(!flow||flow.id!==id||flow.phase!=="done")throw Error("Séance incomplète");
 return {...finish(s,flow,now),rescueDraft:null};
}
export function abandonDraft(s,id){
 const flow=recoverDraft(s);
 if(!flow||flow.id!==id)throw Error("Séance périmée");
 return {...s,version:s.version+1,rescueDraft:null};
}
// Stored only on the current device. No remote URLs, SVG, original file path or EXIF field.
export const MAX_COURSE_PHOTOS=5;
export const MAX_COURSE_PREVIEW_CHARS=1500000;
const max=MAX_COURSE_PREVIEW_CHARS;
export function validatePreview(uri){
 if(typeof uri!=="string"||uri.length>max||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(uri))throw Error("Image locale incompatible ou trop volumineuse (1,5 Mo de texte maximum). Choisis une image plus petite.");
 return uri;
}
export function previewFromAsset(a){
 if(typeof a?.uri==="string"&&a.uri.startsWith("data:"))return validatePreview(a.uri);
 if(typeof a?.base64!=="string")throw Error("Aperçu local indisponible. Réessaie avec une image plus petite.");
 return validatePreview("data:image/jpeg;base64,"+a.base64);
}
export function validatePreviews(uris){
 if(!Array.isArray(uris)||uris.length<1||uris.length>MAX_COURSE_PHOTOS)throw Error("Sélectionne entre 1 et 5 pages.");
 const result=uris.map(validatePreview);
 if(result.reduce((n,uri)=>n+uri.length,0)>MAX_COURSE_PREVIEW_CHARS)throw Error("Ensemble des photos trop volumineux pour la sauvegarde locale. Choisis des images plus petites ou moins de pages.");
 return result;
}
export function bindPreview(context,revision,uri){
 const c=confirmContext(context);
 if(!uri)return null;
 const uris=validatePreviews(Array.isArray(uri)?uri:[uri]);
 return uris.length===1?{topic:c.topic,revision,uri:uris[0]}:{topic:c.topic,revision,uris};
}
export function activePreviews(s){
 const p=s.coursePreview,c=s.lockedContext;
 if(!p||!c||p.topic!==c.topic||p.revision!==(s.contextRevision||0))return [];
 return validatePreviews(p.uris??[p.uri]);
}
export function activePreview(s){return activePreviews(s)[0]??null}
