import React,{useState,useRef} from 'react';
import {View,Text,Pressable,TextInput,Image,Linking,Platform} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import ExamMedia from './ExamMedia';
import LearningLoop from './LearningLoop';
import {previewFromAsset,validatePreviews,MAX_COURSE_PHOTOS,MAX_COURSE_PREVIEW_CHARS} from '../../../packages/learning-engine/rescue-draft.mjs';
import ReasoningReplay from './ReasoningReplay';
import {mediaFor} from '../../../packages/learning-engine/exam-media.mjs';
import {CATALOG,SUBJECTS,MODES,lookup,confirmContext,lockedPlan,coach,gradePractice,scopedTopics,lockedSubplan} from '../../../packages/learning-engine/chapter-lock.mjs';

// Web only: resize local images if needed, never retrieve an external URL.
async function localCoursePage(asset,budget){
 if(Platform.OS!=='web')return previewFromAsset(asset);
 try{const uri=previewFromAsset(asset);if(uri.length<=budget)return uri}catch{}
 let source=asset.uri,revoke=null;
 if(asset.file){source=globalThis.URL.createObjectURL(asset.file);revoke=source}
 try{
  if(typeof source!=='string'||!(/^(data:image\/|blob:)/i.test(source)))throw Error("Image locale incompatible.");
  const image=new globalThis.Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error("Image illisible sur ce navigateur."));image.src=source});
  if(!image.naturalWidth||!image.naturalHeight)throw Error("Image illisible.");
  const canvas=globalThis.document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error("Compression locale indisponible.");
  for(const maxSide of [1800,1500,1200,1000,800]){
   const scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [0.85,0.72,0.6]){const uri=canvas.toDataURL('image/jpeg',quality);if(uri.length<=budget)return previewFromAsset({uri})}
  }
  throw Error("Photos trop volumineuses. Sélectionne moins de pages.");
 }finally{if(revoke)globalThis.URL.revokeObjectURL(revoke)}
}

export default function ChapterWorkspace({context,courseImages,onConfirm,onMathRepair,onReview,onStudy,recommendation,onAutoPilot,repairState,revision=0,attempts=[],stressZero,onStressZero,c,styles,busy,disabled}){
 const [editing,setEditing]=useState(!context),[subject,setSubject]=useState(null),[chapter,setChapter]=useState(null),[source,setSource]=useState("selection"),[photo,setPhoto]=useState(null),[excerpt,setExcerpt]=useState(""),[mode,setMode]=useState(null),[tone,setTone]=useState("neutral"),[assistant,setAssistant]=useState(false),[reply,setReply]=useState(""),[result,setResult]=useState(null),[writing,setWriting]=useState(""),[method,setMethod]=useState("dissertation"),[marked,setMarked]=useState([]),[copy,setCopy]=useState(null),[errorNote,setErrorNote]=useState(""),[notice,setNotice]=useState(""),[picking,setPicking]=useState(false);
 const gate=useRef(false);const [showOther,setShowOther]=useState(false),[showCourse,setShowCourse]=useState(false);
 const text=(v,style={})=><Text style={[styles.text,{color:c.ink},style]}>{v}</Text>;
 const muted=v=>text(v,{color:c.muted,fontSize:13,lineHeight:19});
 const heading=v=>text(v,{fontSize:24,lineHeight:30,fontWeight:"800"});
 const label=v=>text(v,{color:c.violet,fontSize:11,fontWeight:"800",letterSpacing:1.4});
 const card=children=><View style={[styles.card,{backgroundColor:c.card,borderColor:c.line}]}>{children}</View>;
 const button=(title,fn,primary=false,off=false,key=title)=><Pressable key={key} accessibilityRole="button" disabled={off||busy||disabled||picking} onPress={fn} style={[styles.btn,{backgroundColor:primary?c.accent:c.sub,borderColor:primary?c.accent:c.line,opacity:off||busy||disabled||picking?0.5:1}]}><Text style={{color:primary?c.onAccent:c.ink,fontWeight:"800",textAlign:"center"}}>{title}</Text></Pressable>;
 const input=(v,set,placeholder)=><TextInput value={v} onChangeText={set} placeholder={placeholder} placeholderTextColor={c.muted} accessibilityLabel={placeholder} multiline maxLength={2000} style={{color:c.ink,borderWidth:1,borderColor:c.line,borderRadius:12,padding:12,minHeight:90}}/>;
 const clearMode=()=>{setMode(null);setResult(null);setWriting("");setMarked([]);setCopy(null);setErrorNote("");setReply("");setAssistant(false);setMethod("dissertation")};
 async function pick(camera,isCopy=false){
  if(gate.current)return;gate.current=true;setPicking(true);setNotice("");
  try{
   if(camera&&Platform.OS!=="web"){const p=await ImagePicker.requestCameraPermissionsAsync();if(!p.granted){setNotice("Caméra refusée : tu peux importer une image ou saisir un extrait.");return}}
   const multi=!camera&&!isCopy;
   const options={mediaTypes:["images"],quality:isCopy?0.7:0.45,exif:false,base64:!isCopy,...(multi?{allowsMultipleSelection:true,selectionLimit:MAX_COURSE_PHOTOS,orderedSelection:true}: {})};
   const r=await(camera?ImagePicker.launchCameraAsync(options):ImagePicker.launchImageLibraryAsync(options));
   if(!r.canceled){
    const assets=r.assets||[];
    if(!assets.length||assets.length>(multi?MAX_COURSE_PHOTOS:1))throw Error("Sélectionne au maximum "+(multi?MAX_COURSE_PHOTOS:1)+" photo(s).");
    if(assets.some(a=>a.fileSize&&a.fileSize>8*1024*1024))throw Error("Une photo dépasse 8 Mo. Réduis sa taille.");
    if(isCopy)setCopy(assets[0].uri);
    else{
     const pages=[];const budget=Math.floor(MAX_COURSE_PREVIEW_CHARS/assets.length);
     for(const a of assets)pages.push(await localCoursePage(a,budget));
     const valid=validatePreviews(pages);setPhoto(valid);setSource("photo_manual");
    }
   }
  }catch(e){setNotice(e.message||"Capture indisponible sur cet appareil.")}finally{gate.current=false;setPicking(false)}
 }
 async function confirm(t){
  if(gate.current)return;gate.current=true;
  try{const x=confirmContext({topic:t.id,subject,chapter,point:t.point,session:2027,confirmed:true,method:source});const ok=await onConfirm(x,source==='photo_manual'?photo:null);if(ok){setEditing(false);clearMode();setPhoto(null);setExcerpt("");setShowCourse(false);setNotice("")}}catch(e){setNotice(e.message)}finally{gate.current=false}
 }
 async function chooseMode(m){if(gate.current)return;gate.current=true;try{if(await onStudy(context.topic)){clearMode();setMode(m)}}finally{gate.current=false}}
 const t=context&&lookup(context.topic);
 const p=t&&mode?lockedPlan(context,mode):null;const visual=t&&mode==='practice'&&mediaFor(context,'practice').length>0;
 const preview=uri=><Image source={{uri}} style={{width:"100%",height:190,borderRadius:12}} resizeMode="contain" accessibilityLabel="Aperçu local du document"/>;
 const chapters=[...new Map(CATALOG.filter(x=>x.subject===subject).map(x=>[x.chapter,x.chapterTitle])).entries()];
 const isPhilo=t?.subject==="philo";
 const explanationChecklist=["J’ai identifié le problème et la thèse à partir du texte.","J’ai expliqué les articulations du passage.","J’ai justifié mes interprétations par des mots précis du texte."];
 const checklist=isPhilo&&method==="explication"?explanationChecklist:p?.exercise?.checklist||[];
 const reviewMessage=repairState?.state==="review"?"Une vérification différée est programmée.":repairState?.state==="consolidated"?"Deux vérifications différées réussies dans le pilote.":repairState?.state==='method_reviewed'?'Méthode retravaillée (autoévaluation).':"De nouvelles variantes sont nécessaires.";
 return <>
 {!!notice&&card(text(notice))}
 {editing||!t?<>{label("MON COURS · TERMINALE 2027")}{heading("Montre-moi où tu en es.")}
 {card(<>{photo&&photo.map((uri,i)=><View key={i}>{muted('Page '+(i+1)+' / '+photo.length)}{preview(uri)}</View>)}{button("Photographier mon cours",()=>pick(true),true)}{button("Importer des photos (1 à 5)",()=>pick(false))}{button(source==="excerpt_manual"?"Fermer l’extrait":"Coller un extrait",()=>setSource(source==="excerpt_manual"?"selection":"excerpt_manual"))}{source==="excerpt_manual"&&input(excerpt,setExcerpt,"Extrait anonymisé du cours")}{muted("Photos : aperçus locaux, sans analyse IA. Jusqu’à 5 pages par sélection ; une nouvelle sélection remplace le lot. Extrait non conservé. Un nouveau cours ou l’effacement des données supprime les anciens aperçus. Pour un PDF, colle un extrait. Sélectionne uniquement le point effectivement étudié.")}</>)}
 {card(<>{label("MATIÈRE")}{SUBJECTS.map(([id,title])=>button(title,()=>{setSubject(id);setChapter(null)},subject===id,false,id))}{subject&&<>{label("CHAPITRE")}{chapters.map(([id,title])=>button(title,()=>setChapter(id),chapter===id,false,id))}</>}{chapter&&<>{label("DERNIER POINT ÉTUDIÉ")}{CATALOG.filter(x=>x.subject===subject&&x.chapter===chapter).sort((a,b)=>{const order=['reference','position','velocity','acceleration','uniform','uniform_accel','dream_freedom','dream_desire','dream_virtue'];return order.indexOf(a.id)-order.indexOf(b.id)}).map(x=>button(x.point,()=>confirm(x),true,source==="excerpt_manual"&&!excerpt.trim(),x.id))}</>}{muted("Si ton point n’est pas proposé, n’en choisis pas un autre : le corpus est incomplet.")}{context&&button("Conserver mon chapitre actuel",()=>setEditing(false))}</>)}</>
 :<>{label(SUBJECTS.find(x=>x[0]===t.subject)[1].toUpperCase()+" · "+t.chapterTitle)}{heading(t.point)}
 {muted("Point d’arrêt confirmé · référence pédagogique originale, pas une synthèse de ton document.")}
 {courseImages?.length>0&&(!mode||mode==='understand'||mode==='memorize'||mode==='repair')&&card(<>{button(showCourse?'Masquer mon cours':'Revoir mon cours',()=>setShowCourse(v=>!v))}{showCourse&&courseImages.map((uri,i)=><View key={i}>{muted('Page '+(i+1)+' / '+courseImages.length)}{preview(uri)}</View>)}</>)}
 {!mode?card(<>{label('AUTOPILOT · POINT CONFIRMÉ')}{recommendation&&['rescue','review','extended_rescue','extended_review'].includes(recommendation.kind)?button(['review','extended_review'].includes(recommendation.kind)?'Reprendre ma vérification':'Commencer ma séance guidée',()=>onAutoPilot(recommendation),true):muted(recommendation?.kind==='wait'?'Prochain rappel prévu : '+new Date(recommendation.dueAt).toLocaleDateString('fr-FR')+'. Tu peux revoir le cours.':recommendation?.kind==='consolidated'?'Deux vérifications différées réussies.':recommendation?.kind==='method_reviewed'?'Méthode retravaillée, sans note automatique.':'Aucune nouvelle variante disponible.')}{button(stressZero?'Désactiver le mode Stress Zéro':'Mode Stress Zéro',onStressZero)}{stressZero&&muted('Une seule mission proposée. Tu peux arrêter sans pénalité ; aucune durée garantie.')}{stressZero&&!showOther?button("Autres parcours",()=>setShowOther(true)):<>{heading("Ou choisir un parcours")}{MODES.map(([id,title])=>button(title,()=>chooseMode(id),false,false,id))}{stressZero&&button("Masquer les autres parcours",()=>setShowOther(false))}</>}{button("Changer de cours",()=>{clearMode();setEditing(true);setSubject(null);setChapter(null);setSource("selection");setPhoto(null);setShowCourse(false)})}</>):<>
 {card(<>{label(MODES.find(x=>x[0]===mode)[1].toUpperCase())}
 {mode==="understand"&&<>{heading("L’essentiel")}{scopedTopics(context).map(id=>{const plan=lockedSubplan(context,id,"understand");return <View key={id} style={{gap:6}}>{label(lookup(id).point)}{text(plan.summary)}{text(plan.method)}</View>})}</>}
 {mode==="memorize"&&<>{heading(isPhilo?"Notions à maîtriser":"Règle à maîtriser")}{scopedTopics(context).map(id=>{const plan=lockedSubplan(context,id,"memorize");return <View key={id} style={{gap:6}}>{label(lookup(id).point)}{text(plan.rule)}{text(plan.method)}</View>})}{muted("Les démonstrations non disponibles ne sont pas inventées.")}</>}
 {mode==="repair"&&<>{heading("Repérer le blocage")}<ReasoningReplay key={"steps:"+context.topic} context={context} c={c} styles={styles} busy={busy||disabled}/><LearningLoop key={context.topic} context={context} attempts={attempts} c={c} styles={styles} busy={busy} onStudy={onStudy}/>{copy&&preview(copy)}{button("Photographier ma copie",()=>pick(true,true))}{button("Importer ma copie",()=>pick(false,true))}{input(errorNote,setErrorNote,"Quelle étape ou remarque du professeur te bloque ?")}{muted("La copie n’est pas analysée automatiquement. La difficulté reste celle que tu as déclarée ; aucune note ou erreur n’est inventée.")}{text(p.method)}{p.repair==="guided_math"?(repairState?<>{muted(reviewMessage)}{repairState.state==="review"&&button("Vérifier si la révision est prête",onReview,true)}</>:button("Lancer la réparation guidée",()=>onMathRepair(t.id),true,!errorNote.trim())):(repairState?<>{muted(reviewMessage)}{repairState.state==="review"&&button("Vérifier si la révision est prête",onReview,true)}</>:button("Lancer la réparation guidée",()=>onAutoPilot(recommendation),true,!errorNote.trim()))}</>}
 {mode==="practice"&&<>
 <ExamMedia key={context.topic} context={context} c={c} styles={styles} busy={busy}/>
 {!visual&&(p.exercise.kind==="original"?<>{text(p.exercise.prompt,{fontSize:20,fontWeight:"800"})}{p.exercise.choices.map((v,i)=>button(v,()=>setResult(gradePractice(context,mode,i)),false,!!result,"choice"+i))}{result&&<>{heading(result.correct?"Bien joué.":"On reprend.")}{tone==="fun"&&!result.correct&&muted("Le piège a fait son petit show. On reprend calmement.")}{text(result.feedback)}{muted("Exercice original, résultat non compté comme preuve de maîtrise.")}{button("Revoir la règle",()=>{setMode("memorize");setResult(null)})}</>}</>:<>
 {label("ENTRAÎNEMENT RÉDIGÉ · AUTOÉVALUATION")}{button("Dissertation",()=>{setMethod("dissertation");setWriting("");setMarked([])},method==="dissertation")}{button("Explication de texte",()=>{setMethod("explication");setWriting("");setMarked([])},method==="explication")}
 {text(method==="dissertation"?p.exercise.prompt:(p.exercise.explanationPrompt||"Choisis un passage du chapitre confirmé. Explique son problème, sa thèse et les étapes de son argumentation."))}{input(writing,setWriting,"Rédige ton raisonnement ici")}{checklist.map((x,i)=>button((marked.includes(i)?"✓ ":"")+x,()=>setMarked(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i]),marked.includes(i),false,"check"+i))}{muted("Vérification personnelle, sans note IA ni enregistrement du texte.")}</>)}
 {mode==="practice"&&p.annale&&<>{label("ANNALE OFFICIELLE · NON DÉBLOQUÉE")}{text("Bac "+p.annale.session+" · "+p.annale.code+" · question "+p.annale.question)}{muted(p.annale.reason+" "+p.annale.prerequisites+" Aucun exercice d’annale n’est lancé automatiquement.")}{button('Consulter le sujet officiel (référence)',async()=>{try{await Linking.openURL(p.annale.url)}catch{setNotice('Lien indisponible hors connexion.')}})}</>}
 {mode==="practice"&&!p.annale&&muted("Aucune annale vérifiée pour ce point précis : exercice original uniquement.")}
 </>}
 </>)}
 {card(<>{button(assistant?"Fermer l’assistante":"Demander à l’assistante du chapitre",()=>{setAssistant(!assistant);setReply("")})}{assistant&&<>{muted("Aide contextuelle locale, pas une IA conversationnelle.")}{button(tone==="neutral"?"Activer le ton taquin":"Revenir au ton sérieux",()=>{setTone(tone==="neutral"?"fun":"neutral");setReply("")})}{[["rule","Rappelle-moi la règle"],["method","Explique la méthode"],["next","Quelle est la prochaine étape ?"],["error","Je bloque"]].map(([id,title])=>button(title,()=>setReply(coach(context,mode,id,tone)),false,false,id))}{!!reply&&text(reply)}</>}</>)}
 {button("Choisir un autre parcours du même chapitre",clearMode)}
 </>}</>}
 </>;
}
