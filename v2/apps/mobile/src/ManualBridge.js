import React,{useState,useRef} from 'react';
import {View,Text,TextInput,Pressable,Share,Platform} from 'react-native';
import {mediaFor} from '../../../packages/learning-engine/exam-media.mjs';
import {beginManual,manualPrompt,finishManual} from '../../../packages/contracts/manual-bridge.mjs';
export default function ManualBridge({context,revision,c,styles,busy}){
 const [open,setOpen]=useState(false),[python,setPython]=useState(false),[prompt,setPrompt]=useState(""),[raw,setRaw]=useState(""),[reply,setReply]=useState(null),[notice,setNotice]=useState("");
 const pending=useRef(null),seq=useRef(0);
 const state={lockedContext:context,contextRevision:revision};
 const txt=v=><Text style={{color:c.ink,fontSize:14,lineHeight:20}}>{v}</Text>;
 const btn=(title,fn,off=false)=><Pressable disabled={busy||off} accessibilityRole="button" onPress={fn} style={[styles.btn,{backgroundColor:c.sub,borderColor:c.line,opacity:busy||off?0.5:1}]}><Text style={{color:c.ink,fontWeight:"700",textAlign:"center"}}>{title}</Text></Pressable>;
 function clear(){pending.current=null;setPrompt("");setRaw("");setReply(null);setNotice("")}
 function prepare(mediaId){try{clear();const now=Date.now();pending.current=beginManual(state,{requestId:"manual-"+now+"-"+(++seq.current),mediaId,pythonConfirmed:python},now);setPrompt(manualPrompt(pending.current))}catch(e){setNotice(e.message)}}
 function receive(){try{const result=finishManual(state,pending.current,raw,Date.now());pending.current=result.pending;setReply(result.reply);setRaw("");setPrompt("");setNotice("")}catch(e){setNotice(e.message)}}
 async function share(){try{await Share.share({message:prompt})}catch{setNotice("Sélectionne et copie le texte ci-dessous.")}}
 return <View style={{gap:8}}>
 {btn(open?"Fermer le test externe":"Tester avec mon IA (facultatif)",()=>{clear();setOpen(!open);setPython(false)})}
 {open&&<>{txt("Test manuel : seulement un exercice original et son contexte. Aucun cours, copie, historique ni profil transmis. Ne colle pas de données personnelles dans ton IA.")}
 {!prompt&&!reply&&<>{btn("Préparer une explication du chapitre",()=>prepare(null))}{mediaFor(context,"practice",{pythonConfirmed:python}).map(m=><View key={m.id}>{btn(m.title,()=>prepare(m.id))}</View>)}{!python&&mediaFor(context,"practice",{pythonConfirmed:true}).some(m=>m.kind==="python")&&btn("Python déjà étudié",()=>setPython(true))}</>}
 {!!prompt&&<>{txt("Copie ce prompt vers ChatGPT, Claude ou Gemini. Reviens avec le JSON brut, sans balises. Expiration : 15 minutes.")}{Platform.OS!=="web"&&btn("Partager le prompt",share)}<Text selectable style={{color:c.ink,fontSize:12,lineHeight:17}}>{prompt}</Text><TextInput multiline maxLength={4096} value={raw} onChangeText={setRaw} accessibilityLabel="Réponse JSON externe" placeholder="Coller le JSON ici" placeholderTextColor={c.muted} style={{color:c.ink,borderColor:c.line,borderWidth:1,borderRadius:12,padding:12,minHeight:90}}/>{btn("Vérifier la réponse",receive,!raw.trim())}{btn("Annuler l’échange",clear)}</>}
 {reply&&<>{txt("Proposition externe non vérifiée · aucune maîtrise ni modification du cours.")}{txt(reply.explanation)}{btn("Fermer la proposition",clear)}</>}
 {!!notice&&txt(notice)}</>}
 </View>
}