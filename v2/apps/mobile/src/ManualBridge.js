import React,{useState,useRef} from 'react';
import {View,Text,TextInput,Pressable,Share,Platform} from 'react-native';
import {mediaFor} from '../../../packages/learning-engine/exam-media.mjs';
import {appendCalibrationAudit,readCalibrationAudits} from "./storage";
import {beginManual,manualPrompt,evaluateManual} from '../../../packages/contracts/manual-bridge.mjs';
export default function ManualBridge({context,revision,c,styles,busy}){
 const [open,setOpen]=useState(false),[python,setPython]=useState(false),[prompt,setPrompt]=useState(""),[raw,setRaw]=useState(""),[reply,setReply]=useState(null),[notice,setNotice]=useState("");
 const pending=useRef(null),seq=useRef(0),working=useRef(false); const [auditText,setAuditText]=useState("");const [auditBusy,setAuditBusy]=useState(false);
 const state={lockedContext:context,contextRevision:revision};
 const txt=v=><Text style={{color:c.ink,fontSize:14,lineHeight:20}}>{v}</Text>;
 const btn=(title,fn,off=false)=><Pressable disabled={busy||auditBusy||off} accessibilityRole="button" onPress={fn} style={[styles.btn,{backgroundColor:c.sub,borderColor:c.line,opacity:busy||auditBusy||off?0.5:1}]}><Text style={{color:c.ink,fontWeight:"700",textAlign:"center"}}>{title}</Text></Pressable>;
 function clear(){pending.current=null;setPrompt("");setRaw("");setReply(null);setNotice("")}
 async function prepare(mediaId){if(working.current)return;working.current=true;setAuditBusy(true);try{clear();const now=Date.now(),p=beginManual(state,{requestId:"manual-"+now+"-"+(++seq.current),mediaId,pythonConfirmed:python},now),q=manualPrompt(p);await appendCalibrationAudit({kind:"prepared_export",at:now,exchange:p.exchange,prompt:q,policy:"calibration-v1"});pending.current=p;setPrompt(q)}catch(e){setNotice("Préparation impossible : "+e.message)}finally{working.current=false;setAuditBusy(false)}}
 async function receive(){if(working.current)return;working.current=true;setAuditBusy(true);try{const result=evaluateManual(state,pending.current,raw,Date.now());await appendCalibrationAudit(result.audit);if(!result.reply){setNotice(result.audit.reason);return}pending.current=result.pending;setReply(result.reply);setRaw("");setPrompt("");setNotice("")}catch(e){setNotice("Journal non sauvegardé : aucune proposition affichée. "+e.message)}finally{working.current=false;setAuditBusy(false)}}
 async function share(){try{await Share.share({message:prompt})}catch{setNotice("Sélectionne et copie le texte ci-dessous.")}}
 return <View style={{gap:8}}>
 {btn(open?"Fermer le test externe":"Tester avec mon IA (facultatif)",()=>{clear();setOpen(!open);setPython(false)})}
 {open&&<>{txt("CALIBRATION EXCLUSIVEMENT SYNTHÉTIQUE : contexte et réponse brute journalisés localement 7 jours. Aucun cours, copie, historique ou profil. Ne colle aucune donnée personnelle.")}
 {!prompt&&!reply&&<>{btn("Préparer une explication du chapitre",()=>prepare(null))}{mediaFor(context,"practice",{pythonConfirmed:python}).map(m=><View key={m.id}>{btn(m.title,()=>prepare(m.id))}</View>)}{!python&&mediaFor(context,"practice",{pythonConfirmed:true}).some(m=>m.kind==="python")&&btn("Python déjà étudié",()=>setPython(true))}</>}
 {!!prompt&&<>{txt("Copie ce prompt vers ChatGPT, Claude ou Gemini. Reviens avec le JSON brut, sans balises. Expiration : 15 minutes.")}{Platform.OS!=="web"&&btn("Partager le prompt",share)}<Text selectable style={{color:c.ink,fontSize:12,lineHeight:17}}>{prompt}</Text><TextInput multiline maxLength={4096} value={raw} onChangeText={setRaw} accessibilityLabel="Réponse JSON externe" placeholder="Coller le JSON ici" placeholderTextColor={c.muted} style={{color:c.ink,borderColor:c.line,borderWidth:1,borderRadius:12,padding:12,minHeight:90}}/>{btn("Vérifier la réponse",receive,!raw.trim())}{btn("Annuler l’échange",clear)}</>}
 {reply&&<>{txt("Proposition externe non vérifiée · aucune maîtrise ni modification du cours.")}{txt(reply.explanation)}{txt(reply.justification)}{btn("Fermer la proposition",clear)}</>}
 {open&&btn("Afficher le journal de calibration",async()=>{try{setAuditText(JSON.stringify(await readCalibrationAudits(),null,2))}catch(e){setNotice(e.message)}})}{open&&!!auditText&&<Text selectable style={{color:c.ink,fontSize:12}}>{auditText}</Text>}
 {!!notice&&txt(notice)}</>}
 </View>
}