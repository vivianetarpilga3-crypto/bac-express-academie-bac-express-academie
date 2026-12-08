import React,{useState,useRef} from 'react';
import {View} from 'react-native';
import {Card,Body,Muted,Title,Headline,Eyebrow,Button,Field} from './design/components';
import {lookup} from '../../../packages/learning-engine/chapter-lock.mjs';
import {extendedItems} from '../../../packages/learning-engine/extended-repair.mjs';
export default function ExtendedSession({action,assistedInitially,onSubmit,onExit,c,styles,busy}){
 const [hint,setHint]=useState(false),[tone,setTone]=useState(false),[writing,setWriting]=useState(''),[checks,setChecks]=useState([false,false,false]),[result,setResult]=useState(null);
 const gate=useRef(false),t=lookup(action.topic),q=extendedItems(action.topic).find(i=>i.id===action.itemId),guided=action.kind==='extended_rescue',written=q.kind==='written';
 const txt=v=><Body>{v}</Body>;
 const muted=v=><Muted>{v}</Muted>;
 const btn=(title,fn,primary=false,off=false)=><Button title={title} onPress={fn} variant={primary?'primary':'secondary'} disabled={busy||off}/>;
 async function submit(value){if(gate.current||result)return;gate.current=true;try{const r=await onSubmit({assisted:guided||hint||assistedInitially,...value});if(r){setResult(r);setWriting('')}}finally{gate.current=false}}
 return <Card variant="hero">
 <Eyebrow>{(guided?'RESCUE GUIDÉ':'VÉRIFICATION DIFFÉRÉE')+' · '+t.chapterTitle}</Eyebrow>
 <Title>{t.point}</Title>
 {!result&&<>{(guided||hint)&&txt(t.rule)}{!guided&&assistedInitially&&muted('Consultation récente : cette tentative sera classée comme aidée.')}{!guided&&!hint&&btn('Un indice ?',()=>setHint(true))}
 <Headline accessibilityRole="header" style={{fontSize:20,lineHeight:27}}>{q.prompt}</Headline>
 {written?<><Field value={writing} onChangeText={setWriting} placeholder="Rédige ton raisonnement (non enregistré)" minHeight={110}/>{q.checklist.map((v,i)=><View key={i}>{btn((checks[i]?'✓ ':'○ ')+v,()=>setChecks(old=>old.map((x,j)=>i===j?!x:x)),checks[i])}</View>)}{muted('Autoévaluation uniquement : aucun jugement automatique de ton texte.')}{btn('Enregistrer mon autoévaluation',()=>submit({checked:checks,writtenConfirmed:true}),true,!writing.trim())}</>:q.choices.map((v,i)=><View key={i}>{btn(v,()=>submit({selected:i}))}</View>)}</>}
 {result&&<>{<Title>{written?'Travail enregistré':result.correct?'Bien joué !':'On reprend le raisonnement.'}</Title>}{!written&&txt(q.feedback)}{!written&&!result.correct&&btn(tone?'Ton sérieux':'Un peu de piquant',()=>setTone(!tone))}{tone&&!written&&!result.correct&&muted('Le piège a fait son show. Reprenons la méthode, sans se précipiter.')}{muted(written?'Autoévaluation, sans note ni preuve de maîtrise.':result.autonomous?'Réussite autonome différée enregistrée.':'Pas de preuve différée autonome pour cette tentative.')}{btn('Terminer',onExit,true)}</>}
 {!result&&<Button variant="ghost" title="Quitter sans enregistrer" onPress={onExit} disabled={busy}/>}
 </Card>
}
