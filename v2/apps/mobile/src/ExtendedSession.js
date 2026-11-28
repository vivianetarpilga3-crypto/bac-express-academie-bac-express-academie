import React,{useState,useRef} from 'react';
import {View,Text,Pressable,TextInput} from 'react-native';
import {lookup} from '../../../packages/learning-engine/chapter-lock.mjs';
import {extendedItems} from '../../../packages/learning-engine/extended-repair.mjs';
export default function ExtendedSession({action,assistedInitially,onSubmit,onExit,c,styles,busy}){
 const [hint,setHint]=useState(false),[tone,setTone]=useState(false),[writing,setWriting]=useState(''),[checks,setChecks]=useState([false,false,false]),[result,setResult]=useState(null);
 const gate=useRef(false),t=lookup(action.topic),q=extendedItems(action.topic).find(i=>i.id===action.itemId),guided=action.kind==='extended_rescue',written=q.kind==='written';
 const txt=(v,s={})=><Text style={[styles.text,{color:c.ink},s]}>{v}</Text>;
 const muted=v=>txt(v,{fontSize:13,color:c.muted});
 const btn=(title,fn,primary=false,off=false)=><Pressable accessibilityRole="button" disabled={busy||off} onPress={fn} style={[styles.btn,{backgroundColor:primary?c.accent:c.sub,borderColor:c.line,opacity:busy||off?0.5:1}]}><Text style={{color:primary?c.onAccent:c.ink,fontWeight:'800',textAlign:'center'}}>{title}</Text></Pressable>;
 async function submit(value){if(gate.current||result)return;gate.current=true;try{const r=await onSubmit({assisted:guided||hint||assistedInitially,...value});if(r){setResult(r);setWriting('')}}finally{gate.current=false}}
 return <View style={[styles.card,{backgroundColor:c.card,borderColor:c.line}]}>
 {muted((guided?'RESCUE GUIDÉ':'VÉRIFICATION DIFFÉRÉE')+' · '+t.chapterTitle)}
 {txt(t.point,{fontSize:24,fontWeight:'800'})}
 {!result&&<>{(guided||hint)&&txt(t.rule)}{!guided&&assistedInitially&&muted('Consultation récente : cette tentative sera classée comme aidée.')}{!guided&&!hint&&btn('Un indice ?',()=>setHint(true))}
 {txt(q.prompt,{fontSize:20,fontWeight:'800'})}
 {written?<><TextInput value={writing} onChangeText={setWriting} multiline maxLength={2000} placeholder="Rédige ton raisonnement (non enregistré)" placeholderTextColor={c.muted} style={{color:c.ink,borderColor:c.line,borderWidth:1,borderRadius:12,padding:12,minHeight:100}}/>{q.checklist.map((v,i)=><View key={i}>{btn((checks[i]?'✓ ':'○ ')+v,()=>setChecks(old=>old.map((x,j)=>i===j?!x:x)),checks[i])}</View>)}{muted('Autoévaluation uniquement : aucun jugement automatique de ton texte.')}{btn('Enregistrer mon autoévaluation',()=>submit({checked:checks,writtenConfirmed:true}),true,!writing.trim())}</>:q.choices.map((v,i)=><View key={i}>{btn(v,()=>submit({selected:i}))}</View>)}</>}
 {result&&<>{txt(written?'Travail enregistré':result.correct?'Bien joué !':'On reprend le raisonnement.',{fontSize:22,fontWeight:'800'})}{!written&&txt(q.feedback)}{!written&&!result.correct&&btn(tone?'Ton sérieux':'Un peu de piquant',()=>setTone(!tone))}{tone&&!written&&!result.correct&&muted('Le piège a fait son show. Reprenons la méthode, sans se précipiter.')}{muted(written?'Autoévaluation, sans note ni preuve de maîtrise.':result.autonomous?'Réussite autonome différée enregistrée.':'Pas de preuve différée autonome pour cette tentative.')}{btn('Terminer',onExit,true)}</>}
 {!result&&btn('Quitter sans enregistrer',onExit,false)}
 </View>
}
