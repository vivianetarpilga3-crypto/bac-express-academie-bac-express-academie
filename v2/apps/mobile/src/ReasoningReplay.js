import React,{useState} from 'react';
import {View,Text,Pressable} from 'react-native';
import {reasoningSteps,replaySteps} from '../../../packages/learning-engine/reasoning-replay.mjs';
export default function ReasoningReplay({context,c,styles,busy}){
 const [open,setOpen]=useState(false),[choices,setChoices]=useState([]);
 const steps=reasoningSteps(context);if(!steps.length)return null;
 const result=replaySteps(context,choices),current=steps[choices.length];
 const text=v=><Text style={{color:c.ink,fontSize:15,lineHeight:22}}>{v}</Text>;
 const btn=(title,fn)=><Pressable disabled={busy} accessibilityRole="button" onPress={fn} style={[styles.btn,{backgroundColor:c.sub,borderColor:c.line}]}><Text style={{color:c.ink,fontWeight:'700',textAlign:'center'}}>{title}</Text></Pressable>;
 function close(){setOpen(false);setChoices([])}
 return <View style={{gap:8}}>
 {!open?btn("Rejouer un raisonnement guidé",()=>setOpen(true)):<>
 {text("Exercice original structuré, pas une lecture de ta copie. Aucune preuve de maîtrise.")}
 {current?<>{text("Étape "+(choices.length+1)+"/"+steps.length)}{text(current.prompt)}{current.choices.map((v,i)=><View key={i}>{btn(v,()=>setChoices(old=>old.length===choices.length?[...old,i]:old))}</View>)}</>:<>
 {text(result.first?"Premier embranchement incorrect : étape "+(result.first.index+1):"Les étapes proposées sont correctes.")}
 {result.first&&<>{text(result.first.prompt)}{text("Ton choix : "+result.first.selected)}{text("Attendu : "+result.first.expected)}{text(result.first.explanation)}</>}
 {text("Ce résultat ne juge pas une réponse rédigée ou une copie manuscrite.")}
 {btn("Reprendre ce raisonnement",()=>setChoices([]))}</>}
 {btn("Revenir à Rescue",close)}</>}
 </View>
}