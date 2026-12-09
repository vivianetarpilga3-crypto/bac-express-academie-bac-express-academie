import React,{useEffect,useRef,useState,Suspense,lazy} from 'react';
import {View,Text,Pressable,ScrollView,StyleSheet,useColorScheme,Image,Alert,Platform} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {TOPICS,initial,find,begin,itemFor,advance,finish,review} from '../../packages/learning-engine/guided-rescue.mjs';
import {selectCourse,nextCourseAction} from '../../packages/learning-engine/course-first.mjs';
import {load,save,isVolatile} from './src/storage';
import ChapterWorkspace from './src/ChapterWorkspace';

import {submitExtended} from '../../packages/learning-engine/extended-repair.mjs';
import {confirmContext,lookup,scopedTopics,CATALOG} from '../../packages/learning-engine/chapter-lock.mjs';
import {recoverDraft,startDraft,stepDraft,completeDraft,abandonDraft,bindPreview,activePreviews} from '../../packages/learning-engine/rescue-draft.mjs';
import {palette} from './src/design/tokens.mjs';
import {ThemeProvider,useTheme,TabBar,Stepper,Bento,BentoCell,Meter,Eyebrow,Display,Title,Headline,Muted as DMuted,Body,Mono,Card,Button,Notice,Mark,ProofGrid,ProgressRing,ScreenTransition,Reveal,SkeletonScreen,BootScreen,EmptyState,Toast,haptic} from './src/design/components';
import {useBrandFonts} from './src/design/fonts';
import ErrorBoundary from './src/ErrorBoundary';
const ExtendedSession=lazy(()=>import('./src/ExtendedSession'));
const RescueHome=lazy(()=>import('./src/RescueHome'));
import {errorProfile} from '../../packages/learning-engine/transfer-policy.mjs';
import {pointEngine,masteryAudit} from '../../packages/learning-engine/learning-loop.mjs';
import {chapterAction,validateAction,reviewAssisted} from '../../packages/learning-engine/chapter-autopilot.mjs';
import {nextBestAction} from '../../packages/learning-engine/autopilot-plus.mjs';
import {setResume,getResume,clearResume} from '../../packages/learning-engine/resume.mjs';
const loadMemory=()=>import('./src/memory/memory.mjs');
const ReviewPanel=lazy(()=>import('./src/memory/ReviewPanel'));
import NextAction from './src/NextAction';
const AgentSpace=lazy(()=>import('./src/AgentSpace'));
const DataPanel=lazy(()=>import('./src/DataPanel'));
// Four spaces (PROJECT INFINITY): everything else is reached in context.
// Icons are SVG glyph names (src/design/motif.mjs).
const tabs=[['today','Aujourd’hui','today'],['rescue','Rescue','rescue'],['agent','Agent','agent'],['progress','Progression','progress']];
const STEPS=['Diagnostic','Cours','Exercice guidé','Variante','Bilan'];
const STEP_INDEX={diagnostic:0,lesson:1,practice:2,feedback:2,check:3,done:4};
const dateLabel=t=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}).format(new Date(t));
const longDate=()=>new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
// Element-level repair on load: non-object rows (corruption, manual edits) are dropped, never crash.
const rows=a=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):a;
const sanitize=s=>{const out={...s};for(const k of ['attempts','events','transfers','physicsTransfers'])if(Array.isArray(s[k]))out[k]=rows(s[k]);if(out.studio!==undefined&&(typeof out.studio!=='object'||!out.studio||typeof out.studio.sources!=='object'||typeof out.studio.resources!=='object'))delete out.studio;if(out.resume!==undefined&&(typeof out.resume!=='object'||!out.resume))delete out.resume;return out};
export default function App(){const fonts=useBrandFonts();return <SafeAreaProvider><ThemeProvider mode="dark" brand={fonts.brand}><ErrorBoundary><Experience fonts={fonts}/></ErrorBoundary></ThemeProvider></SafeAreaProvider>}
function Experience({fonts}){
 const scheme=useColorScheme(),[theme,setTheme]=useState('auto'),dark=theme==='auto'?scheme!=='light':theme==='dark',c=palette(dark?'dark':'light');
 const [data,setData]=useState(initial),[ready,setReady]=useState(false),[error,setError]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[tab,setTab]=useState('today'),[flow,setFlow]=useState(null),[saved,setSaved]=useState(false),[rev,setRev]=useState(null),[revResult,setRevResult]=useState(null);
 const [ext,setExt]=useState(null),[stressZero,setStressZero]=useState(false),[showCourse,setShowCourse]=useState(false),[mem,setMem]=useState(false),[memMod,setMemMod]=useState(null),[studyReq,setStudyReq]=useState(0);
 const current=useRef(data),gate=useRef(false),seq=useRef(0),flowRef=useRef(null);
 const uid=()=>Date.now()+'-'+(++seq.current)+'-'+current.current.version;
 useEffect(()=>{if(!ready||error)return;let alive=true;loadMemory().then(M=>{if(!alive)return;const s=current.current;if(s.memory!==undefined){const m=M.validateMemory(s.memory).memory;current.current={...s,memory:m};setData(current.current)}setMemMod(M)}).catch(()=>setNotice('Module de mémorisation indisponible.'));return()=>{alive=false}},[ready,error]);
 useEffect(()=>{let mounted=true;load().then(raw=>{let s=raw&&typeof raw==='object'?sanitize(raw):raw;if(!mounted)return;if(s){if(s.schema!==3||!Array.isArray(s.attempts)||!Array.isArray(s.events)||!s.repairs||(s.transfers!==undefined&&!Array.isArray(s.transfers)))throw Error('État incompatible');if(s.lockedContext)confirmContext(s.lockedContext);if(s.physicsTransfers!==undefined&&!Array.isArray(s.physicsTransfers))throw Error('État incompatible');const draft=recoverDraft(s);activePreviews(s);current.current=s;setData(s);if(draft){flowRef.current=draft;setFlow(draft);setTab('rescue');setNotice('Séance reprise à la dernière étape enregistrée.')}}if(isVolatile())setNotice('Stockage du navigateur indisponible : ta progression est gardée seulement tant que cette page reste ouverte.');setReady(true)}).catch(()=>{if(mounted){setError(true);setNotice('Lecture impossible. Les données existantes ne sont pas écrasées.');setReady(true)}});return()=>{mounted=false}},[]);
 async function commit(fn){if(gate.current||error||!ready)return null;gate.current=true;setBusy(true);try{let next=fn(current.current);if(next.lockedContext&&next.attempts.length>current.current.attempts.length&&next.attempts.at(-1)?.phase==='delayed'){try{const shadow=(await loadMemory()).fsrsShadow(next.lockedContext,next.attempts,Date.now());if(shadow)next={...next,fsrsShadow:{...next.fsrsShadow,[shadow.topic]:shadow}}}catch{next={...next,fsrsShadowError:true}}}try{next=(await loadMemory()).syncCards(next,Date.now())}catch{}await save(next);current.current=next;setData(next);if(Platform.OS!=='web'&&next.memory?.settings?.reminders===true)import('./src/memory/reminders.js').then(R=>R.scheduleReviewReminder(next,Date.now())).catch(()=>{});return next}catch(e){setNotice(e.message||'Enregistrement impossible.');return null}finally{gate.current=false;setBusy(false)}}
 async function openTopic(id){if(gate.current||flowRef.current||rev||error||current.current.course?.topic!==id||current.current.lockedContext?.subject!=='maths'||current.current.lockedContext?.topic!==id)return false;if(current.current.repairs[id]){setNotice('Cette difficulté a déjà une mission. Consulte AutoPilot pour la suite.');return false}const next=await commit(s=>startDraft(s,id,uid()));if(!next)return false;const f=recoverDraft(next);flowRef.current=f;setFlow(f);setSaved(false);setShowCourse(false);setNotice('');setTab('rescue');return true}
 async function move(a,expected){const f=flowRef.current;if(!f||gate.current||f.phase!==expected)return;const next=await commit(s=>stepDraft(s,f.id,expected,a));if(next){const restored=recoverDraft(next);flowRef.current=restored;setFlow(restored);setShowCourse(false)}}
 async function complete(){const f=flowRef.current;if(!f||f.phase!=='done'||saved)return;const next=await commit(s=>completeDraft(s,f.id,Date.now()));if(next){setSaved(true)}}
 async function closeFlow(){if(gate.current)return;const f=flowRef.current;if(f&&current.current.rescueDraft){const next=await commit(s=>abandonDraft(s,f.id));if(!next)return}flowRef.current=null;setFlow(null);setSaved(false);setShowCourse(false);setTab('today')}
 async function confirmLocked(x,previewUri=null){if(gate.current||flow||rev||ext||error)return false;const context=confirmContext(x);const next=await commit(s=>({...s,version:s.version+1,lockedContext:context,contextRevision:(s.contextRevision||0)+1,coursePreview:bindPreview(context,(s.contextRevision||0)+1,previewUri),course:context.subject==='maths'?selectCourse(context.topic,context.method==='excerpt_manual'?'excerpt_confirmed':context.method):null}));if(next){setNotice('');return true}return false}
 async function markStudy(topicId){if(current.current.lockedContext?.topic!==topicId||ext)return false;return !!(await commit(s=>({...s,version:s.version+1,lastStudyAt:{...s.lastStudyAt,...Object.fromEntries(scopedTopics(s.lockedContext).map(id=>[id,Date.now()]))}})))}
 function startAutoPilot(requested){if(gate.current||flowRef.current||rev||ext||error)return false;try{const now=Date.now(),p=validateAction(current.current,requested,now);if(p.kind==='rescue'){return openTopic(p.topic)}if(p.kind==='review'){setRev({...p,id:uid(),assisted:reviewAssisted(current.current,p.topic,now),showRule:false});setRevResult(null);setTab('today');setNotice('');return true}if(['extended_rescue','extended_review'].includes(p.kind)){setExt({...p,id:uid(),assistedInitially:reviewAssisted(current.current,p.topic,now)});setTab('today');setNotice('');return true}return false}catch(e){setNotice(e.message);return false}}
 function startReview(){const p=chapterAction(current.current,Date.now());if(['review','extended_review','extended_rescue'].includes(p.kind))startAutoPilot(p);else setNotice(p.kind==='wait'?'La révision sera disponible le '+dateLabel(p.dueAt)+'.':'Aucune vérification disponible pour ce point.')}
 async function answerReview(selected){if(!rev||revResult||gate.current)return;const next=await commit(s=>review(s,{id:rev.id,topic:rev.topic,itemId:rev.itemId,selected,assisted:rev.assisted,now:Date.now()}));if(next)setRevResult(next.attempts.find(a=>a.operationId===rev.id))}
 async function answerExtended(value){if(!ext||gate.current)return null;const next=await commit(s=>submitExtended(s,{...value,id:ext.id,topic:ext.topic,itemId:ext.itemId,now:Date.now()}));return next?.attempts.find(a=>a.operationId===ext.id)||null}
 // The pure reducers come from RescueHome, which already loads them: importing them here too
 // would put the engines in Metro's __common chunk, loaded at first render.
 async function answerTransfer({record,item,selected,freeAnswer,assisted}){if(gate.current||typeof record!=='function')return false;const next=await commit(s=>clearResume(record(s,{item,selected,freeAnswer,assisted,operationId:uid(),now:Date.now()})));return !!next}
 async function answerPhysics({record,topic,seed,answer,assisted}){if(gate.current||typeof record!=='function')return null;let d=null;const next=await commit(s=>{const r=record(s,{topic,seed,answer,assisted,operationId:uid(),now:Date.now()});d=r.diagnosis;return clearResume(r.state)});return next?d:null}
 async function resumePoint(item){await commit(s=>setResume(s,{kind:'transfer',topic:item.topic,payload:{item},now:Date.now()}))}
 async function resumePhysics(topic,seed){await commit(s=>setResume(s,{kind:'physics',topic,payload:{seed},now:Date.now()}))}
 async function rateCard({cardId,rating}){const M=await loadMemory();return !!(await commit(s=>M.reviewCard(s,{cardId,rating,operationId:uid(),now:Date.now()})))}
 function goNext(a){if(['proof','repair'].includes(a.kind)){const p=chapterAction(current.current,Date.now());return startAutoPilot(p)}if(a.kind==='memory'){setMem(true);setTab('today');return}if(a.kind==='transfer'||a.kind==='resume'){setTab('rescue');return}if(a.kind==='study'){setTab('today');setStudyReq(n=>n+1)}}
 function reset(){if(gate.current||flow||rev||ext)return;const action=async()=>{if(gate.current)return;gate.current=true;setBusy(true);try{const fresh=initial();await save(fresh);if(Platform.OS!=='web')import('./src/memory/reminders.js').then(R=>R.cancelReminder()).catch(()=>{});import('./src/data/exportFile').then(E=>E.purgeExports()).catch(()=>{});current.current=fresh;setData(fresh);setError(false);setNotice('Données locales effacées.')}catch{setNotice('Effacement impossible.')}finally{gate.current=false;setBusy(false)}};if(Platform.OS==='web'){if(globalThis.confirm('Effacer les résultats locaux ?'))action()}else Alert.alert('Effacer les résultats ?','Cette action est irréversible.',[{text:'Annuler',style:'cancel'},{text:'Effacer',style:'destructive',onPress:action}])}
 const courseImages=activePreviews(data);const nowTs=Date.now();const resumed=getResume(data,nowTs);const due=(()=>{try{return memMod?memMod.dueCards(data,nowTs).length:0}catch{return 0}})();const next=(()=>{try{return nextBestAction(data,nowTs,{stressZero,dueCards:due,resume:resumed})}catch{return null}})();const recommendation=pointEngine(data,Date.now(),{minutes:stressZero?5:15,energy:stressZero?'low':'normal'}),topic=flow?find(flow.topic):null,q=flow?itemFor(flow):null,rq=rev?find(rev.topic).items.find(i=>i.id===rev.itemId):null;
 const txt=(value,style={})=><Body style={style}>{value}</Body>,muted=v=><DMuted>{v}</DMuted>,heading=v=><Title>{v}</Title>,label=v=><Eyebrow>{v}</Eyebrow>,prompt=v=><Headline accessibilityRole="header" style={{fontSize:21,lineHeight:28}}>{v}</Headline>;
 const card=children=><Card>{children}</Card>;
 const btn=(title,onPress,primary=false,disabled=false,k=title)=><Button key={k} title={title} onPress={onPress} variant={primary?'primary':'secondary'} disabled={disabled}/>;
 const correction=r=>{const item=topic.items.find(i=>i.id===r.itemId);return <>{r.correct?<View style={{flexDirection:'row',alignItems:'center',gap:12}}><Reveal kind="success"><ProofGrid width={30} height={30} pad={3} stroke={2.6} dot={1.2} draw/></Reveal><Title>Bonne réponse</Title></View>:heading('À retravailler')}{txt('Réponse : '+item.choices[item.correct])}{txt(r.feedback)}</>};
 const responses=flow?.responses?.length||0;
 // Success/error haptics as each guided answer is recorded (presentation only).
 useEffect(()=>{const r=flow?.responses?.[responses-1];if(r)haptic(r.correct?'success':'error')},[responses]);
 const screenId=flow?'flow':rev?'rev':ext?'ext':mem&&tab==='today'?'mem':tab;
 return <ThemeProvider mode={dark?'dark':'light'} brand={fonts.brand}><SafeAreaView style={{flex:1,backgroundColor:c.bg}} edges={['top','bottom']}><StatusBar style={dark?'light':'dark'}/>
 {!fonts.ready?<BootScreen/>:<>
 <Header theme={theme} onTheme={()=>setTheme(theme==='auto'?'dark':theme==='dark'?'light':'auto')}/>
 <View style={{flex:1}}>
 {!ready?<View style={styles.content}><SkeletonScreen/></View>:<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
 {!!notice&&<Notice tone={error?'error':'info'}>{notice}</Notice>}
 <ScreenTransition id={screenId}>
 {tab==='today'&&!flow&&!rev&&<Mono style={{textTransform:'uppercase',letterSpacing:1.4}}>{longDate()}</Mono>}
 {tab==='today'&&ext&&<Suspense fallback={<SkeletonScreen/>}><ExtendedSession key={ext.id} action={ext} assistedInitially={ext.assistedInitially} onSubmit={answerExtended} onExit={()=>{if(!gate.current)setExt(null)}} c={c} styles={styles} busy={busy}/></Suspense>}
 {tab==='today'&&mem&&!rev&&!flow&&!ext&&<><Eyebrow>Mémoire · cartes issues de tes erreurs</Eyebrow><Suspense fallback={<SkeletonScreen/>}>{memMod&&<ReviewPanel M={memMod} data={data} now={nowTs} onReview={rateCard} busy={busy}/>}</Suspense><Button title="Terminer la révision" onPress={()=>setMem(false)}/></>}
 {tab==='today'&&!mem&&!rev&&!flow&&!ext&&<ChapterWorkspace studyRequest={studyReq} nextAction={data.lockedContext&&next?<NextAction action={next} onGo={goNext} busy={busy} disabled={error}/>:null} key={data.lockedContext?.topic||'no-context'} context={data.lockedContext||null} courseImages={courseImages} onConfirm={confirmLocked} onMathRepair={openTopic} onReview={startReview} onStudy={markStudy} attempts={data.attempts} revision={data.contextRevision||0} stressZero={stressZero} onStressZero={()=>setStressZero(v=>!v)} recommendation={recommendation} onAutoPilot={startAutoPilot} repairState={data.repairs[data.lockedContext?.topic]||data.extendedRepairs?.[data.lockedContext?.topic]} c={c} styles={styles} busy={busy} disabled={error}/>}
 {tab==='today'&&rev&&<>{label('VÉRIFICATION DIFFÉRÉE')}{heading(find(rev.topic).title)}{rev.assisted&&muted('Règle ou séance consultée récemment : cette vérification est classée comme aidée.')}
 <Card variant="hero">{prompt(rq.prompt)}{rq.choices.map((v,i)=><Button key={'r'+i} title={v} onPress={()=>answerReview(i)} state={revResult?(i===rq.correct?'success':revResult.selected===i?'error':'normal'):'normal'} disabled={busy||!!revResult||error}/>)}{!revResult&&btn(rev.showRule?'Règle affichée':'J’ai besoin de la règle',()=>setRev({...rev,assisted:true,showRule:true}),false,rev.showRule||busy)}{rev.showRule&&txt(find(rev.topic).rule)}</Card>
 {revResult&&<Reveal>{card(<>{heading(revResult.correct?'Bonne réponse':'À retravailler')}{txt(rq.explanation)}{muted(revResult.autonomous?'Preuve différée enregistrée.':'Aucune preuve autonome ajoutée.')}</>)}</Reveal>}
 {btn(revResult?'Terminer':'Quitter sans réponse',()=>{setRev(null);setRevResult(null)},true,busy)}</>}
 {tab==='rescue'&&!flow&&<Suspense fallback={<SkeletonScreen/>}><RescueHome data={data} recommendation={recommendation} onAutoPilot={startAutoPilot} onRecordTransfer={answerTransfer} onRecordPhysics={answerPhysics} onResumePoint={resumePoint} resumeItem={resumed?.kind==='transfer'?resumed.payload.item:null} onResumePhysics={resumePhysics} resumePhysicsSeed={resumed?.kind==='physics'?resumed.payload.seed:null} onGoToday={()=>setTab('today')} busy={busy} disabled={error}/></Suspense>}
 {tab==='rescue'&&flow&&<>{label('SÉANCE GUIDÉE')}{heading(topic.title)}<Stepper steps={STEPS} current={STEP_INDEX[flow.phase]} label='Progression de la séance'/>
 <ScreenTransition id={flow.phase} kind="step">
 {q&&<Card variant="hero">{label(flow.phase==='diagnostic'?'DIAGNOSTIC':flow.phase==='practice'?'EXERCICE GUIDÉ':'NOUVEL EXERCICE')}{flow.phase==='practice'&&<Notice live={false}>{topic.rule}</Notice>}{prompt(q.prompt)}{q.choices.map((v,i)=>btn(v,()=>move({type:'answer',selected:i},flow.phase),false,busy,'q'+i))}{flow.phase!=='practice'&&btn('Afficher un indice',()=>move({type:'hint'},flow.phase),false,flow.assisted||busy)}{flow.phase!=='practice'&&flow.assisted&&txt(topic.rule)}</Card>}
 {flow.phase==='lesson'&&<Card variant="hero">{correction(flow.responses[0])}<View style={{height:1,backgroundColor:c.line}}/>{label('LA RÈGLE À RETENIR')}<Body style={{fontSize:18,lineHeight:27}}>{topic.rule}</Body>{btn('Essayer avec la règle',()=>move({type:'continue'},'lesson'),true,busy)}</Card>}
 {flow.phase==='feedback'&&<Card variant="hero">{correction(flow.responses[1])}{btn('Vérifier sur une variante',()=>move({type:'continue'},'feedback'),true,busy)}</Card>}
 {flow.phase==='done'&&<Card variant="hero">{correction(flow.responses[2])}{muted('Cette réussite immédiate ne prouve pas une maîtrise durable. Une autre question sera proposée demain.')}{saved&&btn('Exercice de transfert',async()=>{await closeFlow();setTab('rescue')},true)}{saved?btn('Retour à Aujourd’hui',closeFlow,false):btn('Enregistrer et terminer',complete,true,busy||error)}{saved&&muted('Séance enregistrée localement · vérification différée programmée.')}</Card>}
 {courseImages.length>0&&['lesson','practice','feedback','done'].includes(flow.phase)&&card(<>{btn(showCourse?'Masquer mon cours':'Revoir mon cours',()=>setShowCourse(v=>!v),false,busy)}{showCourse&&courseImages.map((uri,i)=><View key={i}>{muted('Page '+(i+1)+' / '+courseImages.length)}<Image source={{uri}} style={{width:'100%',height:300}} resizeMode='contain' accessibilityLabel={'Page '+(i+1)+' du cours local'}/></View>)}</>)}
 </ScreenTransition>
 {!saved&&<Button variant="ghost" title='Abandonner la séance et effacer le brouillon' onPress={closeFlow} disabled={busy}/>}</>}
 {tab==='agent'&&<Suspense fallback={<SkeletonScreen/>}><AgentSpace data={data} onCommit={commit}/></Suspense>}
 {tab==='progress'&&<>{label('PROFIL PÉDAGOGIQUE')}{heading('Des preuves, pas des promesses.')}<ProgressBento data={data}/>{CATALOG.filter(t=>data.lockedContext&&scopedTopics(data.lockedContext).includes(t.id)).map(t=>{const r=data.repairs[t.id]||data.extendedRepairs?.[t.id];const audit=masteryAudit({...data.lockedContext,topic:t.id,point:t.point},data.attempts,Date.now());return <Card key={t.id} variant="bento">{label(t.chapterTitle)}<Headline>{t.point}</Headline>{muted(!r?'Non évaluée':r.state==='consolidated'?(audit.status==='two_distinct_families'?'Deux familles différées réussies (pilote)':audit.status==='two_distinct_delayed_items'?'Deux items réussis ; diversité à compléter':'Consolidation à vérifier'):r.state==='method_reviewed'?'Méthode retravaillée (autoévaluation)':r.state==='needs_content'?'Nouvelles variantes nécessaires':(t.subject==='philo'?(r.completed||0)+'/2 autoévaluations':r.verified+'/2 vérifications différées')+' · prochaine échéance '+dateLabel(r.dueAt))}</Card>})}<Suspense fallback={<SkeletonScreen/>}><DataPanel M={memMod} data={data} onSettings={async patch=>{const M=await loadMemory();return !!(await commit(s=>M.updateMemorySettings(s,patch)))}} onErase={reset} busy={busy||!!flow||!!rev}/></Suspense></>}
 </ScreenTransition>
 <Mono style={{marginTop:8}}>Pilote local · copies fictives ou anonymisées · sans IA distante.</Mono>
 </ScrollView>}
 {saved&&<Toast tone="success" message="Séance enregistrée · vérification différée programmée"/>}
 </View>
 {!flow&&!rev&&!ext&&<TabBar tabs={tabs} current={tab} onChange={setTab}/>}</>}
 </SafeAreaView></ThemeProvider>
}
// Editorial header: mark (recognisable without the name), discreet wordmark, theme switch.
function Header({theme,onTheme}){
 const {t,type}=useTheme();
 return <View style={[styles.header,{borderBottomColor:t.line}]}><View style={{flexDirection:'row',alignItems:'center',gap:10,flex:1,minWidth:0}}><Mark size={38}/><View style={{flexShrink:1}}><Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type('title'),{fontSize:15,lineHeight:19,letterSpacing:0.4,color:t.ink}]}>BAC EXPRESS</Text><Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type('eyebrow'),{color:t.muted}]}>INFINITY · PRÉVERSION</Text></View></View>
 <Pressable accessibilityRole="button" accessibilityLabel="Changer le thème" onPress={onTheme} style={[styles.chip,{borderColor:t.line,flexDirection:'row',alignItems:'center',gap:8,marginLeft:10}]}><View style={{width:10,height:10,borderRadius:5,borderWidth:1.5,borderColor:t.ink,backgroundColor:theme==='dark'?t.ink:theme==='light'?'transparent':t.violet}}/><Text style={[type('mono'),{color:t.ink}]}>{theme==='auto'?'Auto':theme==='dark'?'Nuit':'Jour'}</Text></Pressable></View>;
}
const styles=StyleSheet.create({text:{fontSize:15,lineHeight:22},header:{paddingHorizontal:20,paddingVertical:12,borderBottomWidth:1,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},row:{flexDirection:'row',alignItems:'center',gap:9,flexWrap:'wrap'},spread:{flexDirection:'row',justifyContent:'space-between',gap:12,flexWrap:'wrap'},logo:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},content:{paddingHorizontal:20,paddingTop:20,gap:16,width:'100%',maxWidth:620,alignSelf:'center',paddingBottom:96},card:{padding:18,borderRadius:24,borderWidth:1,gap:11},chip:{minHeight:44,borderRadius:14,borderWidth:1,paddingHorizontal:13,paddingVertical:9,justifyContent:'center'},btn:{minHeight:48,paddingHorizontal:14,paddingVertical:13,borderRadius:14,borderWidth:1,justifyContent:'center'},scan:{height:175,borderWidth:2,borderStyle:'dashed',borderRadius:18,alignItems:'center',justifyContent:'center',gap:8},track:{height:8,borderRadius:8,overflow:'hidden'},nav:{flexDirection:'row',justifyContent:'space-around',borderTopWidth:1,paddingVertical:8},tab:{alignItems:'center',justifyContent:'center',gap:2,minHeight:48,flex:1}});

// Bento summary for Progression: only counts that exist in local data, never a grade.
function ProgressBento({data}){
 const scope=data.lockedContext?scopedTopics(data.lockedContext):[];
 const delayed=data.attempts.filter(a=>a.phase==='delayed'&&scope.includes(a.topic)),autonomous=delayed.filter(a=>a.correct&&a.autonomous).length;
 const profile=errorProfile(data),transfers=profile.attempts,top=profile.misconceptions[0];
 if(!data.lockedContext)return <Card><EmptyState compact title="Aucune preuve pour l’instant." body="Confirme ton point d’arrêt dans Aujourd’hui : les preuves de maîtrise s’afficheront ici, sans note inventée."/></Card>;
 return <Bento>
  <BentoCell span={2} variant="hero" style={{flexDirection:'row',alignItems:'center',gap:18,minHeight:0}}>
   <ProgressRing value={autonomous} max={delayed.length} size={104} label={'Preuves différées : '+autonomous+' réussites autonomes sur '+delayed.length} caption={'/ '+delayed.length}/>
   <View style={{flex:1,gap:6}}><Eyebrow>Preuves différées</Eyebrow><DMuted>{'réussites autonomes sur '+delayed.length+' vérification(s) différée(s)'}</DMuted></View>
  </BentoCell>
  <BentoCell><Eyebrow>Transferts</Eyebrow><Display>{String(profile.correct)}</Display><DMuted>{'justes en autonomie sur '+transfers+(profile.assisted?' ('+profile.assisted+' aidée·s)':'')+' · entraînement, pas preuve'}</DMuted></BentoCell>
  <BentoCell variant={top?'brutal':'bento'}><Eyebrow>Radar d’erreurs</Eyebrow>{top?<><Body style={{fontWeight:'700'}}>{top.label+' ×'+top.count}</Body><DMuted>{top.repair}</DMuted></>:<DMuted>Aucune erreur type repérée pour l’instant sur ton chapitre confirmé.</DMuted>}</BentoCell>
  {transfers>0&&<BentoCell span={2} style={{minHeight:0}}><Meter value={profile.correct} max={transfers} label='Transferts réussis en autonomie'/></BentoCell>}
 </Bento>;
}
