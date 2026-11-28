import React,{useState} from 'react';
import {View,Text,Pressable,ScrollView,useWindowDimensions} from 'react-native';
import {MEDIA,mediaFor,gradeMedia,traceProgram,pythonSource,nearestGraphPoint} from '../../../packages/learning-engine/exam-media.mjs';
function Plot({media,c}){
 const [picked,setPicked]=useState(null);
 const {width}=useWindowDimensions(),w=Math.max(220,Math.min(width-88,480)),h=220,left=42,right=12,top=14,bottom=38;
 const all=media.series.flatMap(s=>s.points),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),minX=Math.min(0,...xs),maxX=Math.max(1,...xs),minY=Math.min(0,...ys),maxY=Math.max(1,...ys);
 const sameScale=media.id==='trajectory',sx=(w-left-right)/(maxX-minX),sy=(h-top-bottom)/(maxY-minY),scale=Math.min(sx,sy);const X=x=>left+(x-minX)*(sameScale?scale:sx),Y=y=>top+(maxY-y)*(sameScale?scale:sy);
 const colors=[c.violet,c.ink];
 function segment(a,b,color,key){const x=X(a[0]),y=Y(a[1]),dx=X(b[0])-x,dy=Y(b[1])-y,len=Math.hypot(dx,dy);return <View key={key} style={{position:'absolute',left:x+dx/2-len/2,top:y+dy/2-1,width:len,height:2,backgroundColor:color,transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>}
 const ticks=(min,max)=>Array.from({length:5},(_,i)=>min+(max-min)*i/4);
 const fmt=v=>String(Number(v.toFixed(2)));
 return <><Pressable accessibilityRole="button" accessibilityHint="Toucher un point pour lire ses coordonnées; une description des séries est disponible." onPress={e=>setPicked(nearestGraphPoint(media,[e.nativeEvent.locationX,e.nativeEvent.locationY],p=>[X(p[0]),Y(p[1])]))} accessible accessibilityLabel={media.title+'. '+media.series.map(s=>s.label+': '+s.points.map(p=>p.join(', ')).join('; ')).join('. ')} style={{width:w,height:h,alignSelf:'center',backgroundColor:c.sub,borderRadius:12}}><View pointerEvents="none" style={{width:w,height:h}}>
 {ticks(minX,maxX).map((v,i)=><View key={'x'+i} style={{position:'absolute',left:X(v)-14,top:Y(minY)+4,width:30}}><Text style={{color:c.muted,fontSize:10,textAlign:'center'}}>{fmt(v)}</Text></View>)}
 {ticks(minY,maxY).map((v,i)=><View key={'y'+i} style={{position:'absolute',left:0,top:Y(v)-7,width:left-6}}><Text style={{color:c.muted,fontSize:10,textAlign:'right'}}>{fmt(v)}</Text></View>)}
 {segment([minX,0],[maxX,0],c.muted,'axisX')}{segment([0,minY],[0,maxY],c.muted,'axisY')}
 {media.series.map((s,i)=>s.points.slice(1).map((b,j)=>segment(s.points[j],b,colors[i%2],i+'-'+j)))}
 {media.series.map((s,i)=>{if(!s.arrow)return null;const p=s.points.at(-1),a=s.points.at(-2),angle=Math.atan2(Y(p[1])-Y(a[1]),X(p[0])-X(a[0]));return [-0.5,0.5].map((d,j)=><View key={"arrow"+i+j} style={{position:"absolute",left:X(p[0])-6-6*Math.cos(angle+d),top:Y(p[1])-1-6*Math.sin(angle+d),width:12,height:2,backgroundColor:colors[i%2],transform:[{rotate:(angle+d)+"rad"}]}}/> )})}
 {media.series.map((s,i)=>s.points.map((p,j)=><View key={'p'+i+'-'+j} style={{position:'absolute',left:X(p[0])-2,top:Y(p[1])-2,width:4,height:4,borderRadius:2,backgroundColor:colors[i%2]}}/>))}
 {picked&&<View style={{position:'absolute',left:X(picked.point[0])-6,top:Y(picked.point[1])-6,width:12,height:12,borderRadius:6,borderWidth:2,borderColor:c.accent,backgroundColor:c.ink}}/>}
 </View></Pressable><Text style={{color:c.muted,fontSize:12}}>{picked?picked.label+' : ('+fmt(picked.point[0])+' ; '+fmt(picked.point[1])+')':'Touche un point pour lire ses coordonnées.'}</Text><Text style={{color:c.muted,fontSize:12}}>{media.axes[0]} (horizontal) · {media.axes[1]} (vertical)</Text>{media.series.map((s,i)=><Text key={s.label} style={{color:colors[i%2]}}>● {s.label}</Text>)}</>
}
function Table({rows,c}){return <ScrollView horizontal><View>{rows.map((r,i)=><View key={i} style={{flexDirection:'row'}}>{r.map((v,j)=><View key={j} style={{width:j===0?105:78,minHeight:44,borderWidth:0.5,borderColor:c.line,padding:8,justifyContent:'center',backgroundColor:j===0||i===0?c.sub:c.card}}><Text style={{color:c.ink,textAlign:'center',fontWeight:j===0||i===0?'700':'400'}}>{v}</Text></View>)}</View>)}</View></ScrollView>}
export default function ExamMedia({context,c,styles,busy}){
 const [python,setPython]=useState(false),[index,setIndex]=useState(0),[answer,setAnswer]=useState(null),[trace,setTrace]=useState(0);
 const available=mediaFor(context,'practice',{pythonConfirmed:python}),m=available[index];
 const btn=(title,fn,off=false)=><Pressable accessibilityRole="button" disabled={busy||off} onPress={fn} style={[styles.btn,{backgroundColor:c.sub,borderColor:c.line,opacity:busy||off?0.5:1}]}><Text style={{color:c.ink,fontWeight:'700',textAlign:'center'}}>{title}</Text></Pressable>;
 if(!m)return MEDIA.some(x=>x.topic===context.topic&&x.kind==='python')?<View style={{gap:8}}><Text style={{color:c.muted}}>Python a-t-il déjà été étudié pour cette suite ?</Text>{btn('Oui, travailler le script',()=>{setPython(true);setIndex(0)})}</View>:null;
 const rows=m.kind==='python'?traceProgram(m.program):[],canPython=!python&&MEDIA.some(x=>x.topic===context.topic&&x.kind==='python');
 return <View style={{gap:10}}><Text style={{color:c.violet,fontWeight:'800'}}>SUPPORT D’EXAMEN · ORIGINAL</Text><Text style={{color:c.ink,fontWeight:'800',fontSize:18}}>{m.title}</Text>
 {m.kind==='table'?<Table rows={m.rows} c={c}/>:m.kind==='graph'?<Plot key={m.id} media={m} c={c}/>:<View style={{backgroundColor:c.sub,padding:12,borderRadius:12,gap:8}}><Text selectable style={{color:c.ink,fontFamily:'monospace'}}>{pythonSource(m.program)}</Text><Text style={{color:c.muted}}>Lecture d’un script : aucun interpréteur Python libre.</Text></View>}
 <Text style={{color:c.ink,fontSize:17}}>{m.prompt}</Text>{m.choices.map((v,i)=><View key={i}>{btn(v,()=>setAnswer(gradeMedia(context,m.id,i,{pythonConfirmed:python})),answer!==null)}</View>)}
 {answer&&<><Text style={{color:c.ink,fontWeight:'800'}}>{answer.correct?'Bien joué !':'On reprend la méthode.'}</Text><Text style={{color:c.ink}}>{answer.feedback}</Text>{m.kind==='python'&&<><Table c={c} rows={[['Tour','u'],...rows.slice(0,trace+1).map(r=>r.map(String))]}/>{btn('Étape suivante de la boucle',()=>setTrace(t=>Math.min(t+1,rows.length-1)),trace===rows.length-1)}</>}{index+1<available.length&&btn('Support suivant',()=>{setIndex(index+1);setAnswer(null);setTrace(0)})}{index+1===available.length&&canPython&&btn('Python déjà étudié ? Travailler le script',()=>{setPython(true);setIndex(index+1);setAnswer(null);setTrace(0)})}<Text style={{color:c.muted}}>Entraînement immédiat : aucune preuve de maîtrise différée ajoutée.</Text></>}
 </View>
}
