import React,{useState,useRef} from 'react';
import {View,Share,Platform} from 'react-native';
import {Body,Button,Field,Mono,Notice} from './design/components';
import {mediaFor} from '../../../packages/learning-engine/exam-media.mjs';
import {beginManual,manualPrompt,finishManual} from '../../../packages/contracts/manual-bridge.mjs';
export default function ManualBridge({context,revision,c,styles,busy}){
 const [open,setOpen]=useState(false),[python,setPython]=useState(false),[prompt,setPrompt]=useState(""),[raw,setRaw]=useState(""),[reply,setReply]=useState(null),[notice,setNotice]=useState("");
 const pending=useRef(null),seq=useRef(0);
 const state={lockedContext:context,contextRevision:revision};
 const txt=v=><Body>{v}</Body>;
 const btn=(title,fn,off=false)=><Button title={title} onPress={fn} disabled={busy||off}/>;
 function clear(){pending.current=null;setPrompt("");setRaw("");setReply(null);setNotice("")}
 function prepare(mediaId){try{clear();const now=Date.now();pending.current=beginManual(state,{requestId:"manual-"+now+"-"+(++seq.current),mediaId,pythonConfirmed:python},now);setPrompt(manualPrompt(pending.current))}catch(e){setNotice(e.message)}}
 function receive(){try{const result=finishManual(state,pending.current,raw,Date.now());pending.current=result.pending;setReply(result.reply);setRaw("");setPrompt("");setNotice("")}catch(e){setNotice(e.message)}}
 async function share(){try{await Share.share({message:prompt})}catch{setNotice("Sélectionne et copie le texte ci-dessous.")}}
 return <View style={{gap:8}}>
 {btn(open?"Fermer le test externe":"Tester avec mon IA (facultatif)",()=>{clear();setOpen(!open);setPython(false)})}
 {open&&<>{txt("Test manuel : seulement un exercice original et son contexte. Aucun cours, copie, historique ni profil transmis. Ne colle pas de données personnelles dans ton IA.")}
 {!prompt&&!reply&&<>{btn("Préparer une explication du chapitre",()=>prepare(null))}{mediaFor(context,"practice",{pythonConfirmed:python}).map(m=><View key={m.id}>{btn(m.title,()=>prepare(m.id))}</View>)}{!python&&mediaFor(context,"practice",{pythonConfirmed:true}).some(m=>m.kind==="python")&&btn("Python déjà étudié",()=>setPython(true))}</>}
 {!!prompt&&<>{txt("Copie ce prompt vers ChatGPT, Claude ou Gemini. Reviens avec le JSON brut, sans balises. Expiration : 15 minutes.")}{Platform.OS!=="web"&&btn("Partager le prompt",share)}<Mono selectable>{prompt}</Mono><Field mono maxLength={4096} value={raw} onChangeText={setRaw} accessibilityLabel="Réponse JSON externe" placeholder="Coller le JSON ici"/>{btn("Vérifier la réponse",receive,!raw.trim())}{btn("Annuler l’échange",clear)}</>}
 {reply&&<>{txt("Proposition externe non vérifiée · aucune maîtrise ni modification du cours.")}{txt(reply.explanation)}{btn("Fermer la proposition",clear)}</>}
 {!!notice&&<Notice tone="error">{notice}</Notice>}</>}
 </View>
}