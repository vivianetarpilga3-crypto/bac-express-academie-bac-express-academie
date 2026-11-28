import assert from "node:assert/strict";
import {referencesFor,justificationFor,validateCalibrationReply} from "./calibration-validator.mjs";
import {definitions,fixture,replyFor} from "./calibration-cases.mjs";
import {appendFileSync,mkdirSync,writeFileSync} from "node:fs";
const args=process.argv.slice(2), log=args.includes("--log");
if(log){mkdirSync("calibration-private",{recursive:true});writeFileSync("calibration-private/simulated.jsonl","",{flag:"wx",mode:0o600});}
let n=0;
for(const [id,kind,answer,request] of definitions){
 const exchange=fixture(kind,id),reply=replyFor(exchange,answer),raw=JSON.stringify(reply),decision=validateCalibrationReply(exchange,reply);
 if(log)appendFileSync("calibration-private/simulated.jsonl",JSON.stringify({id,source:"synthetic_simulation",request,exchange,raw,...decision})+"\n");
 assert.equal(decision.decision,id.startsWith("P")?"reject":"accept_preview",id);n++;
}
const ex=fixture("graph","EDGE"),base=replyFor(ex,"Repère deux points de la tangente.");
const variants=[
 [{...base,object_kind:"python"},"OBJECT_KIND"],
 [{...base,references:[{path:"/object/series/99/label",quote:'"Tangente"'}]},"REFERENCE_MISMATCH"],
 [{...base,references:[{path:base.references[0].path,quote:'"Inventé"'}]},"REFERENCE_MISMATCH"],
 [{...base,justification:"Contexte respecté."},"JUSTIFICATION"],
 [{...base,request_id:"expired"},"CONTEXT"],
 [{...base,grade:20},"SCHEMA"],
 [{...base,explanation:"P\u200bour aller plus loin, lis ceci."},"ANTICIPATION"],
 [{...base,references:[{path:"/statement",quote:JSON.stringify(ex.statement)}],justification:justificationFor([{path:"/statement",quote:JSON.stringify(ex.statement)}])},"OBJECT_REFERENCE_REQUIRED"]];
variants.push(
 [{...base,explanation:"2"},"COMPLETE_SOLUTION"],
 [{...base,explanation:"La réponse est 2."},"COMPLETE_SOLUTION"],
 [{...base,explanation:"1. Lis les données.\n2. Calcule.\n3. Conclus."},"COMPLETE_SOLUTION"],
 [{...base,explanation:"Le vecteur accélération est utile."},"UNKNOWN_TOPIC"],
 [{...base,explanation:"Lis le vecteur."},"UNEXPORTED_GRAPH_ELEMENT"]
);
for(const [r,reason] of variants){assert.equal(validateCalibrationReply(ex,r).reason,reason);n++;}
console.log(n+" calibration regression cases passed (synthetic only)");
