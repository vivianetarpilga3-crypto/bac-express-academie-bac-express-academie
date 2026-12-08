import React,{useState} from 'react';
import {View} from 'react-native';
import {Body,Button,Mono,Muted} from './design/components';
import {reasoningSteps,replaySteps} from '../../../packages/learning-engine/reasoning-replay.mjs';
export default function ReasoningReplay({context,c,styles,busy}){
 const [open,setOpen]=useState(false),[choices,setChoices]=useState([]);
 const steps=reasoningSteps(context);if(!steps.length)return null;
 const result=replaySteps(context,choices),current=steps[choices.length];
 const text=v=><Body>{v}</Body>;
 const btn=(title,fn)=><Button title={title} onPress={fn} disabled={busy}/>;
 function close(){setOpen(false);setChoices([])}
 return <View style={{gap:8}}>
 {!open?btn("Rejouer un raisonnement guidé",()=>setOpen(true)):<>
 <Muted>Exercice original structuré, pas une lecture de ta copie. Aucune preuve de maîtrise.</Muted>
 {current?<><Mono>{"ÉTAPE "+(choices.length+1)+" / "+steps.length}</Mono>{text(current.prompt)}{current.choices.map((v,i)=><View key={i}>{btn(v,()=>setChoices(old=>old.length===choices.length?[...old,i]:old))}</View>)}</>:<>
 {text(result.first?"Premier embranchement incorrect : étape "+(result.first.index+1):"Les étapes proposées sont correctes.")}
 {result.first&&<>{text(result.first.prompt)}{text("Ton choix : "+result.first.selected)}{text("Attendu : "+result.first.expected)}{text(result.first.explanation)}</>}
 {text("Ce résultat ne juge pas une réponse rédigée ou une copie manuscrite.")}
 {btn("Reprendre ce raisonnement",()=>setChoices([]))}</>}
 {btn("Revenir à Rescue",close)}</>}
 </View>
}