import {compile} from './geometry.mjs'
export const demo='在△KLM中，KL=5，KM=7，LM=8。D为KL的中点，过D作DE∥LM交KM于E，过E作EH⊥LM于H，连接MD，MD与EH交于F。'
export const circleDemo='圆心为O，AB是圆O的直径，C为圆上一动点，连接AC、BC，过C作CH⊥AB于H。'
export function validated(raw,origin='编辑'){
 if(!raw||typeof raw.question!=='string'||raw.question.length>3000||!Array.isArray(raw.steps)||raw.steps.length!==5||!raw.steps.every(s=>typeof s==='string'&&s.length<=800))throw Error('需要题干 question 和 5 条讲解 steps')
 const plan=raw.plan,changes=raw.changes||{}
 compile(plan,changes)
 return {kind:'scene',plan,steps:[...raw.steps],question:raw.question,origin,changes:structuredClone(changes)}
}
export function recognize(raw){
 let s=raw.normalize('NFKC').toUpperCase().replace(/\s/g,'').replace(/三角形|[▲Δ∧^*]/g,'△').replace(/平行于|平行(?!四)|\|\|/g,'∥').replace(/垂直于/g,'⊥').replace(/(?:线段|直线|边|点)(?=[A-Z])/g,'').replace(/(?:与|和|及|、)(?=[A-Z]为)/g,'、')
 const base=s.match(/(正方形|矩形|长方形|平行四边形|菱形)([A-Z]{4})|(?:△|在)([A-Z]{3})/)
 const diam=s.match(/([A-Z]{2})(?:为|是)圆([A-Z])的?直径/)||s.match(/圆([A-Z])的?直径(?:为|是)?([A-Z]{2})/)?.map((v,i,a)=>i?a[3-i]:v)
 const out=[],known=new Set(),desc=Array.from({length:5},()=>[]),edge=new Set()
 let step=0
 const put=(cmd,note='')=>{
 out.push(step+' '+cmd);if(note)desc[step].push(note)
 const [op,k]=cmd.split(' ')
 if(!['seg','poly','dash','right','circle'].includes(op))known.add(k)
 }
 const seg=(ab,dash=false)=>{
 const name=[...ab].sort().join('')
 if(!edge.has(name)){edge.add(name);put((dash?'dash ':'seg ')+ab,'连接'+ab)}
 }
 const coords=(name,x,y)=>put('point '+name+' '+Number(x.toFixed(7))+' '+Number(y.toFixed(7)))
 const length=(a,b)=>{const m=s.match(new RegExp('(?<![A-Z])(?:'+a+b+'|'+b+a+')=(\\d+(?:\\.\\d+)?)(?![\\d.\\/√])'));return m?+m[1]:undefined}
 const next=()=>step=Math.min(4,step+1)
 let template='',measured=false
 if(diam&&diam[1]?.length===2&&diam[2]?.length===1){
 const [,ab,o]=diam,[a,b]=ab
 coords(a,-5,0);coords(b,5,0);put('mid '+o+' '+ab);put('circle '+o+a,'以 '+ab+' 为直径画圆');seg(ab)
 const on=s.match(/([A-Z])(?:为|是|在)(?:圆|⊙)[A-Z]?上/)||s.match(/圆[A-Z]?上(?:一|的|任意|有|个|动|取)*([A-Z])/)
 if(on&&!known.has(on[1])){next();put('around '+on[1]+' '+o+' '+a+' 65','拖动 '+on[1]+' 观察圆周上的位置')}
 template='圆与直径'
 }else if(base){
 const names=base[2]||base[3], [a,b,c,d]=names
 if(new Set(names).size!==names.length)return null
 const ab=length(a,b),ac=length(a,c),bc=length(b,c)
 if(d){
 const skew=['平行四边形','菱形'].includes(base[1]),equal=['正方形','菱形'].includes(base[1])
 const w=ab||length(c,d)||(equal?bc:0)||8,h=equal?w:bc||length(a,d)||5
 const dx=skew?h*.35:0,dy=Math.sqrt(h*h-dx*dx)
 coords(a,0,0);coords(b,w,0);coords(c,w+dx,dy);coords(d,dx,dy)
 template=base[1]+names
 }else{
 let x=2.6,y=5.5,w=8
 const angle=s.match(/∠?([A-Z])([A-Z])([A-Z])=90/)
 if(ab&&ac&&bc){
 w=bc;x=(ab*ab+bc*bc-ac*ac)/(2*w);y=Math.sqrt(ab*ab-x*x)
 if(!(y>0))throw Error('三边不能构成三角形，请检查长度。')
 measured=true
 }else if(angle&&names.includes(angle[2])){
 const apex=angle[2],u=angle[1],v=angle[3]
 if(!names.includes(u)||!names.includes(v))return null
 let m=length(apex,u),n=length(apex,v),hyp=length(u,v)
 if(hyp){m=m||Math.sqrt(hyp*hyp-(n||hyp*.8)**2);n=n||Math.sqrt(hyp*hyp-m*m)}
 m=m??6;n=n??8
 if(!(m>0&&n>0))throw Error('直角三角形边长有误')
 coords(apex,0,0);coords(u,m,0);coords(v,0,n)
 }else{
 const equal=s.match(/([A-Z]{2})=([A-Z]{2})/)
 if(/等边|正△/.test(s)){w=ab||ac||bc||8;x=w/2;y=w*Math.sqrt(3)/2}
 else if(equal&&[...equal[1]+equal[2]].every(n=>names.includes(n))){
 const apex=[...equal[1]].find(n=>equal[2].includes(n)),rest=[...names].filter(n=>n!==apex)
 if(apex){const width=length(...rest)||8,leg=length(apex,rest[0])||length(apex,rest[1])||width*.8
 if(leg<=width/2)throw Error('等腰三角形边长有误')
 coords(apex,width/2,Math.sqrt(leg**2-width**2/4));coords(rest[0],0,0);coords(rest[1],width,0)}
 }else if(ab||ac||bc){
 w=bc||Math.max(ab||0,ac||0);const l=ab||w,r=ac||w
 x=(l*l+w*w-r*r)/(2*w);y=Math.sqrt(l*l-x*x)
 if(!(y>0))return null
 }
 }
 if(!known.size){coords(a,x,y);coords(b,0,0);coords(c,w,0)}
 template='△'+names
 }
 put('poly '+names,'画出 '+template+(measured?'，三边按给定长度构造':'，未指定的量取示意值'))
 if(!d){const m=s.match(/∠?([A-Z]{3})=90/);if(m&&[...m[1]].every(n=>known.has(n)))put('right '+m[1])}
 }else return null
 let guess=''
 const unknown=[...new Set((s.match(/[A-Z]/g)||[]).filter(c=>!known.has(c)))]
 if(unknown.length===1&&/[,。;中][上下工王日曰口人尺玉目三了](是|为)[A-Z]{2}的?中点/.test(s)){
 guess=unknown[0]
 s=s.replace(/([,。;中])[上下工王日曰口人尺玉目三了](是|为)([A-Z]{2}的?中点)/,'$1'+guess+'$2$3')
 }
 const ops=[]
 s=s.replace(/([A-Z])是([A-Z]{2})上(?:一|的|个|动)*([A-Z])?/g,(all,p,ab)=>p+'在'+ab+'上')
 .replace(/([A-Z]{2})上(?:一|的|任意|个|取|动)*([A-Z])(?=[,。;]|$)/g,'$2在$1上')
 .replace(/过([A-Z])作([A-Z]{2})的垂线[,]?(?:垂足为|交于)([A-Z])/g,'$1$3⊥$2于$3')
 .replace(/([A-Z])为([A-Z]{2})与([A-Z]{2})的交点/g,'$2与$3交于$1')
 .replace(/([A-Z])为([A-Z]{2})的?中点/g,'$1是$2的中点')

 const rule=(re,f)=>{for(const m of s.matchAll(re))ops.push([m.index,()=>f(...m.slice(1))])}
 const create=(p,cmd,note,fn)=>{if(!known.has(p)){next();put(cmd,note);fn?.()}}
 rule(/([A-Z])[,、]([A-Z])分别(?:是|为)([A-Z]{2})[,、]([A-Z]{2})的?中点/g,(p,q,l,r)=>{next();put('mid '+p+' '+l,'取 '+l+' 的中点 '+p);put('mid '+q+' '+r,'取 '+r+' 的中点 '+q)})
 rule(/([A-Z])(?:为|是)([A-Z]{2})的?中点/g,(p,l)=>create(p,'mid '+p+' '+l,p+' 是 '+l+' 的中点'))
 rule(/([A-Z]{2})的?中点(?:是|为)?([A-Z])/g,(l,p)=>create(p,'mid '+p+' '+l,p+' 是 '+l+' 的中点'))
 rule(/([A-Z])(?:在|为|是)([A-Z]{2})(?:上|内部|内)/g,(p,l)=>create(p,'on '+p+' '+l+' 0.42','在 '+l+' 上拖动 '+p))
 rule(/([A-Z])([A-Z])∥([A-Z]{2})[,，]?(?:交|与)([A-Z]{2})(?:交)?于([A-Z])/g,(a,q,l,b,p)=>{if(p===q)create(p,'parallel '+p+' '+a+' '+l+' '+b,'过 '+a+' 作 '+l+' 的平行线交 '+b+' 于 '+p,()=>seg(a+p))})
 rule(/过([A-Z])作([A-Z]{2})的平行线[,，]?交([A-Z]{2})于([A-Z])/g,(a,l,b,p)=>create(p,'parallel '+p+' '+a+' '+l+' '+b,'过 '+a+' 作平行线',()=>seg(a+p)))
 rule(/([A-Z])([A-Z])⊥([A-Z]{2})(?![,，]?交)/g,(a,p,l)=>create(p,'foot '+p+' '+a+' '+l,'从 '+a+' 向 '+l+' 作垂线',()=>{seg(a+p,true);put('right '+a+p+l[0])}))
 rule(/([A-Z])([A-Z])⊥([A-Z]{2})[,]?交([A-Z]{2})于([A-Z])/g,(a,q,l,b,p)=>{if(q===p)create(p,'perp '+p+' '+a+' '+l+' '+b,'过 '+a+' 作垂线交 '+b+' 于 '+p,()=>seg(a+p,true))})
 rule(/([A-Z])([A-Z])平分∠?([A-Z]{3})[,]?交([A-Z]{2})于([A-Z])/g,(a,p,angle,l,q)=>{if(p===q&&a===angle[1])create(p,'bisect '+p+' '+angle+' '+l,'作角平分线',()=>seg(a+p,true))})
 rule(/([A-Z]{2})[与和、]([A-Z]{2})(?:相交于|交于|的交点为)([A-Z])/g,(l,r,p)=>create(p,'cross '+p+' '+l+' '+r,'求 '+l+' 与 '+r+' 的交点 '+p,()=>{seg(l);seg(r)}))
 rule(/(?:连接|连结|连)([A-Z]{2}(?:[,、][A-Z]{2})*)/g,l=>{next();for(const v of l.split(/[,、]/))if([...v].every(n=>known.has(n)))seg(v)})
 for(const [,run]of ops.sort((a,b)=>a[0]-b[0]))run()
 if(!step&&!measured&&!base?.[2]&&!diam&&!s.includes('90')&&!s.includes('等边')&&!s.includes('等腰'))return null
 const lines=desc.map((v,i)=>v.join('；')||['读题','核对图形上的点名和已知条件。','观察相关的线段和角。','对照题目检查构造。','根据题意补充推理，示意图不能代替证明。'][i])
 const goal=raw.match(/(?:求证|证明|求)[^。？\n]+/)
 if(goal)lines[4]+=' 待解决：'+goal[0]+'。'
 const tri=base?.[3]
 if(tri){
 const mids=out.map(x=>x.split(' ')).filter(a=>a[1]==='mid'&&[...a[3]].every(c=>tri.includes(c)))
 if(mids.length===2){
 const [u,v]=mids,common=[...u[3]].find(c=>v[3].includes(c)),other=[...tri].filter(c=>c!==common).join(''),bridge=u[2]+v[2]
 if(common&&u[3]!==v[3]&&other.length===2&&![...u[3]].every(n=>v[3].includes(n))){
 if(!edge.has([...bridge].sort().join('')))out.push('3 dash '+bridge)
 lines[4]='由三角形中位线定理，'+bridge+' ∥ '+other+'，且 2·'+bridge+' = '+other+'。'+(goal?'再核对所求结论。':'')
 }
 }
 }
 if(diam){
 const c=out.find(x=>x.includes(' around '))?.split(' ')[2]
 const [a,b]=diam[1]
 if(c&&edge.has([a,c].sort().join(''))&&edge.has([b,c].sort().join('')))lines[4]='当 '+c+' 不在直径端点时，直径所对的圆周角 ∠'+a+c+b+' = 90°。'
 }
 const scene=validated({question:raw,plan:out.join('\n'),steps:lines},'本机')
 if(guess)scene.warning='疑似点名误读，按连线推测中点为 '+guess+'。请核对并更正题干。'
 const missed=unknown.filter(n=>!known.has(n))
 if(missed.length)scene.warning='未构造点 '+missed.join('、')+'，图形可能不完整。请核对文字或使用智能构图。'
 return scene
}
