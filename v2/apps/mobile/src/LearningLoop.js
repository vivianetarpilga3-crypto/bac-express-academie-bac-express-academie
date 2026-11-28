import React,{useState} from 'react';
import {View,Text,Pressable} from 'react-native';
import {firstError,startTimeTravel,finishTimeTravel} from '../../../packages/learning-engine/learning-loop.mjs';
export default function LearningLoop({context,attempts,c,styles,busy,onStudy}){
 const [step,setStep]=useState("closed"),[result,setResult]=useState(null);
 const replay=firstError(context,attempts),plan=startTimeTravel(context,attempts);
 if(!replay)return null;
 const txt=v=><Text style={{color:c.ink,fontSize:15,lineHeight:22}}>{v}</Text>;
 const btn=(title,fn)=><Pressable disabled={busy} accessibilityRole="button" onPress={fn} style={[styles.btn,{backgroundColor:c.sub,borderColor:c.line}]}><Text style={{color:c.ink,textAlign:"center",fontWeight:"700"}}>{title}</Text></Pressable>;
 async function open(){if(await onStudy(context.topic))setStep("replay")}
 function answer(value){setResult(finishTimeTravel(context,attempts,{...plan,...value}));setStep("result")}
 return <View style={{gap:10}}>
 {step==="closed"?btn("Revoir ma première erreur",open):step==="replay"?<>{txt(replay.prompt)}{txt("Ta réponse : "+replay.selected)}{txt("Réponse attendue : "+replay.expected)}{txt(replay.feedback)}{txt("Cause non confirmée. Il s’agit de la première réponse incorrecte enregistrée, pas de ton raisonnement manuscrit.")}{plan&&btn("Vérifier un prérequis déjà étudié",()=>setStep("capsule"))}{btn("Retour à mon chapitre",()=>setStep("closed"))}</>:step==="capsule"?<>{txt("Flash-back · "+plan.point)}{txt(plan.rule)}{txt(plan.capsule.prompt)}{plan.capsule.kind==="written"?btn("J’ai réfléchi et vérifié mon argument",()=>answer({selfChecked:true})):plan.capsule.choices.map((v,i)=><View key={i}>{btn(v,()=>answer({selected:i}))}</View>)}{btn("Annuler le flash-back",()=>setStep("closed"))}</>:<>{txt(result.feedback||"Autoévaluation sans note.")}{txt("Retour à la notion initiale. Aucun acquis automatique ajouté.")}{btn("Revenir à mon chapitre",()=>{setStep("closed");setResult(null)})}</>}
 </View>
}
