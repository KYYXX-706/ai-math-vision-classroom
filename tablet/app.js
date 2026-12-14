import {validate,overlay,checkImage,cropper,photoScene} from '../shared/tools.js'
import {parsePair,parsePairOCR,promptFor,pair,state,fraction} from '../shared/pair.mjs'
import {createWorker} from 'tesseract.js'
import {unzipSync} from 'fflate'
import {parse,solve} from '../shared/math.mjs'
const $=id=>document.getElementById(id),svg=$('canvas'),ink='#19344d',teal='#087c72',orange='#cb5029',blue='#265fb0',gray='#7890a6'
const samples=['','求二次函数 y=(x−3)²+2 在区间 [2,5] 上的最大值和最小值。','观察一次函数 y=−2x+3 在区间 [−2,4] 上的增减性及最值。','在 △ABC 中，D、E 分别在 AB、AC 上，DE ∥ BC。证明 △ADE ∽ △ABC。','在 Rt△ABC 中，∠ACB=90°。作斜边 AB 上的高 CD，证明 CD²=AD·DB。']
samples.push(promptFor(pair(12,8)),demo,circleDemo)
let model,original,stage=0,notes={},strokes=[],grid=true,pen=false,color="#cc502c",drag=null,steps,content,photoURL='',version=0
const num=n=>Math.abs(n)<1e-12?'0':String(+n.toPrecision(10))
function line(p,q,col=ink,w=2,dash=''){return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+col+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'}
function label(x,y,s,col=ink,size=19,anchor='middle'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="Arial, Microsoft YaHei, sans-serif" font-size="'+size+'" fill="'+col+'">'+s+'</text>'}
function dot([x,y],s,dx=0,dy=-14,col=teal,handle=''){
 return '<circle cx="'+x+'" cy="'+y+'" r="'+(handle?8:6)+'" fill="'+col+'" stroke="white" stroke-width="2"/>'+label(x+dx,y+dy,s,col,22)+(handle?'<circle data-handle="'+handle+'" style="cursor:ew-resize" cx="'+x+'" cy="'+y+'" r="20" fill="transparent"/>':'')
}
function triangle(p,q,r,col){return '<polygon points="'+[p,q,r].join(' ')+'" fill="'+col+'" fill-opacity=".13" stroke="'+col+'" stroke-width="3"/>'}
function tick(span,n){const u=span/n,v=10**Math.floor(Math.log10(u));return [1,2,5,10].find(x=>x*v>=u)*v}
function graph(){
 const {a,b,c,l,r,expr}=model,{f,h,low,high,xs}=solve(model),inRange=a&&h>=l&&h<=r
 const span=r-l, left=Math.min(l,a&&Math.abs(h-l)<span*2?h:l),right=Math.max(r,a&&Math.abs(h-r)<span*2?h:r)
 const x0=left-(right-left)*.17,x1=right+(right-left)*.17
 let min=Math.min(f(left),f(right),a&&h>=left&&h<=right?f(h):Infinity),max=Math.max(f(left),f(right),a&&h>=left&&h<=right?f(h):-Infinity)
 const diff=max-min||1
 if(min>0&&min<diff*.8)min=0
 if(max<0&&-max<diff*.8)max=0
 const y0=min-(max-min)*.22,y1=max+(max-min)*.22
 const X=x=>85+765*(x-x0)/(x1-x0),Y=y=>425-385*(y-y0)/(y1-y0)
 const ax=Math.max(85,Math.min(850,X(0))),ay=Math.max(40,Math.min(425,Y(0)))
 let g='<defs><clipPath id="plot"><rect x="84" y="30" width="767" height="396"/></clipPath></defs>'
 const dx=tick(x1-x0,9),dy=tick(y1-y0,6)
 for(let i=Math.ceil(x0/dx);i<=Math.floor(x1/dx);i++){
  const x=X(i*dx);if(grid)g+=line([x,40],[x,425],'#e4eaef',1)
  g+=label(x,ay+22,num(i*dx),gray,15)
 }
 for(let i=Math.ceil(y0/dy);i<=Math.floor(y1/dy);i++){
  const y=Y(i*dy);if(grid)g+=line([85,y],[850,y],'#e4eaef',1)
  if(i||x0>0||x1<0)g+=label(ax-9,y+5,num(i*dy),gray,15,'end')
 }
 if(y0<=0&&y1>=0)g+=line([85,ay],[860,ay],gray,1.6);if(x0<=0&&x1>=0)g+=line([ax,426],[ax,26],gray,1.6);g+=label(872,ay+5,'x')+label(ax,20,'y')
 function curve(u,v,col,w){
  const x=X(u),y=Y(f(u)),z=X(v),t=Y(f(v)),k=2*Y(f((u+v)/2))-(y+t)/2
  return '<path d="M'+x+' '+y+' Q '+(x+z)/2+' '+k+' '+z+' '+t+'" stroke="'+col+'" stroke-width="'+w+'" fill="none"/>'
 }
 g+='<g clip-path="url(#plot)">'+curve(x0,x1,stage?gray:teal,stage?2:3)
 if(stage>=1)g+=curve(l,r,teal,5)
 if(stage>=2&&a&&h>=x0&&h<=x1)g+=line([X(h),35],[X(h),425],orange,2,'7 6')
 g+='</g>'
 if(stage>=1){
  for(const x of [l,r])g+=line([X(x),ay],[X(x),Y(f(x))],blue,1.7,'6 6')+dot([X(x),Y(f(x))],x===l?'A':'B',x===l?-20:20,-10,blue)
 }
 if(stage>=2&&a&&h>=x0&&h<=x1)g+=dot([X(h),Y(f(h))],'V',12,a>0?27:-15,orange)
 if(!a&&stage>=2)g+=line([X(l),Y(f(l))],[X(r),Y(f(l))],orange,2,'6 6')+line([X(r),Y(f(l))],[X(r),Y(f(r))],orange,2,'6 6');if(stage>=3)for(const x of xs)g+=line([ax,Y(f(x))],[X(x),Y(f(x))],teal,1.6,'3 5');if(stage>=4)for(const x of xs)if([high,low].includes(f(x)))g+='<circle cx="'+X(x)+'" cy="'+Y(f(x))+'" r="12" stroke="'+orange+'" fill="none" stroke-width="2.5"/>'
 const range='['+num(l)+', '+num(r)+']'
 $('title').textContent='y = '+expr+'　'+range
 steps=[['观察图像','先看函数的变化趋势。横坐标限制在 '+range+' 时，哪些点可以取到？'],['限定范围','只看绿色线段或曲线。两个端点分别是 A('+num(l)+', '+num(f(l))+') 和 B('+num(r)+', '+num(f(r))+')。'],[a?'检查顶点':'判断增减',a?'对称轴 x = '+num(h)+'，顶点 V('+num(h)+', '+num(f(h))+') '+(inRange?'在区间内，需参与比较。':'在区间外，不参与比较。'):'斜率为 '+num(b)+'，函数随 x 增大而'+(b>0?'增大。':'减小。')],['比较函数值',xs.map(x=>'f('+num(x)+') = '+num(f(x))).join('，')+'。'],['得出结论','最大值为 '+num(high)+'，最小值为 '+num(low)+'。橙色圆圈标出了取到最值的位置。']]
 return g
}
function geometry(){
 const t=model.t
 let g=''
 if(model.kind==='parallel'){
 const A=[360,60],B=[130,410],C=[770,410],mix=P=>P.map((v,i)=>A[i]+t*(v-A[i])),D=mix(B),E=mix(C)
 g+=triangle(A,B,C,ink)+line(D,E,teal,4)
 if(stage>=1)g+=label(450,454,'DE ∥ BC',teal,21)
 if(stage>=2)for(const [p,angle,r,col] of [[B,-.989,38,orange],[D,-.989,26,orange],[C,-2.435,38,blue],[E,-2.435,26,blue]]){
 const u=angle<-2?-Math.PI:0
 g+='<path d="M'+(p[0]+r*Math.cos(u))+' '+p[1]+' A '+r+' '+r+' 0 0 '+(u?1:0)+' '+(p[0]+r*Math.cos(angle))+' '+(p[1]+r*Math.sin(angle))+'" stroke="'+col+'" fill="none" stroke-width="3"/>'
 }
 if(stage>=3)g+=triangle(A,D,E,teal)
 g+=dot(A,'A',0,-16,ink)+dot(B,'B',-18,12,ink)+dot(C,'C',18,12,ink)+dot(D,'D',-22,4,teal,'D')+dot(E,'E',23,3)
 $('title').textContent='平行截线 · 拖动 D 点'
 steps=[['读图','观察小三角形和大三角形，它们共用哪个角？'],['寻找条件','已知 DE ∥ BC，沿 AB 和 AC 分别寻找同位角。'],['标出等角','∠ADE = ∠ABC，∠AED = ∠ACB。'],['判定相似','两组对应角分别相等，所以 △ADE ∽ △ABC。'],['改变位置','拖动 D 点，E 随之移动。当前相似比为 '+num(t)+'，对应边的长度比保持一致。']]
 }else{
 const A=[130,390],B=[770,390],D=[130+640*t,390],C=[D[0],390-640*Math.sqrt(t*(1-t))]
 const unit=P=>{const k=16/Math.hypot(P[0]-C[0],P[1]-C[1]);return P.map((x,i)=>(x-C[i])*k)}
 const u=unit(A),v=unit(B),add=(p,q)=>p.map((x,i)=>x+q[i])
 g+=triangle(A,B,C,ink)+line(add(C,u),add(add(C,u),v))+line(add(C,v),add(add(C,u),v))
 if(stage>=1)g+=line(C,D,orange,3,'8 5')+line(add(D,[0,-16]),add(D,[16,-16]),orange)+line(add(D,[16,-16]),add(D,[16,0]),orange)
 if(stage>=2)g+=triangle(A,C,D,teal).replace('stroke-width="3"','stroke-width="0"')+triangle(C,B,D,blue).replace('stroke-width="3"','stroke-width="0"')
 g+=dot(A,'A',-20,5,ink)+dot(B,'B',20,5,ink)+dot(C,'C',0,-18,ink,'C')
 if(stage)g+=dot(D,'D',0,27,orange)
 $('title').textContent='射影定理 · 左右拖动 C 点'
 steps=[['读图','已知 ∠ACB = 90°。怎样借助斜边上的高构造两个相似三角形？'],['添加辅助线','过 C 作 CD ⟂ AB，垂足为 D。此时 ∠ADC = ∠CDB = 90°。'],['寻找等角','∠ACD 与 ∠CBD 都是 ∠CAB 的余角，所以 ∠ACD = ∠CBD。'],['对应边成比例','由两组等角得 △ACD ∽ △CBD，因此 AD ∶ CD = CD ∶ DB。'],['得出结论','将比例式两边交叉相乘，得到 CD² = AD · DB。左右拖动 C，检验图形关系。']]
 }
 return g
}
function formatMath(el,s){
 el.replaceChildren()
 for(const part of s.split(/(\d+\/\d+)/g)){
  if(!/^\d+\/\d+$/.test(part)){el.append(part);continue}
  const mk=t=>document.createElementNS('http://www.w3.org/1998/Math/MathML',t)
  const math=mk('math'),frac=mk('mfrac')
  for(const n of part.split('/')){const mn=mk('mn');mn.textContent=n;frac.append(mn)}
  math.append(frac);el.append(math)
 }
}
function pairGraph(){
 const {ab,ac,t}=model,{k,edge,distinct,valid,count,limit,answer}=state(model)
 const scale=Math.min(640/ab,320/ac),w=ab*scale,h=ac*scale
 const A=[100,385],B=[100+w,385],C=[100+h*.48,385-h*Math.sqrt(1-.48**2)]
 const point=(X,r)=>X.map((v,i)=>A[i]+r*(v-A[i]))
 const P=point(B,t),U=point(C,t),V=point(C,Math.min(1,t/k)),T=point(B,k)
 const x=edge?limit:num(+((ab*t).toFixed(5)))
 $('title').textContent='两种相似对应 · 拖动 P 点'
 let g=triangle(A,B,C,ink)
 if(stage===0){
  const Q=valid?V:U
  if(!edge)g+=dot(Q,'Q',-22,3,ink)
  g+=line(P,Q,ink,3)
 }
 if(stage>=1)g+=triangle(A,P,U,teal)+dot(U,'Q₁',-26,6,teal)
 if(stage>=2&&distinct){
  if(valid){
   g+=line(P,V,orange,4,'10 4')
   if(!edge)g+=dot(V,'Q₂',27,0,orange)
  }else{
   g+=label(865,180,'只保留绿色构造',gray,18,'end')
   g+=label(865,151,'Q₂ 超出线段 AC',orange,21,'end')
  }
 }
 if(stage>=3&&k<1){
  g+=line(T,C,orange,2,'5 6')+line([100,444],[T[0],444],teal,5)
  g+='<circle cx="100" cy="444" r="6" fill="white" stroke="'+teal+'" stroke-width="2"/><circle cx="'+T[0]+'" cy="444" r="6" fill="'+teal+'"/>'
  g+=label(100,472,'0',teal,17)
  if(limit.includes('/')){
   const [n,d]=limit.split('/')
   g+=label(T[0]+35,440,n,teal,17)+line([T[0]+10,446],[T[0]+60,446],teal,1.6)+label(T[0]+35,464,d,teal,17)
  }else g+=label(T[0]+22,451,limit,teal,18)
 }
 g+=dot(A,'A',-18,18,ink)+dot(B,'B',18,18,ink)+dot(C,edge&&stage!==1?(stage?'C = Q₂':'C = Q'):'C',0,-16,ink)+dot(P,'P',0,30,blue,'P')
 g+=label(865,45,'AB = '+ab+'    AC = '+ac,ink,21,'end')+label(865,84,edge&&limit.includes('/')?'AP 处于临界值':'AP = '+x,blue,22,'end')
 if(stage>=2)g+=label(865,118,'当前有 '+count+' 个不同的 Q',teal,20,'end')
 const cond=k<1?'AQ₂ ≤ '+ac+'，即 '+fraction(ab,ac)+' x ≤ '+ac+'，解得 AP ≤ '+limit+'。等号成立时 Q₂ 恰好与 C 重合。':distinct?'由于 AC > AB，P 在 AB 内部时，两种对应得到的 Q 都在 AC 上。':'AB = AC，两种对应得到同一个 Q。'
 steps=[['观察公共角','设 AP = x，0 < x < '+ab+'。两三角形共用 ∠A，另外两个顶点有几种对应方式？'],
 ['第一种 · P 对应 B','△APQ₁ ∽ △ABC。由 AP ∶ AB = AQ₁ ∶ AC，得 AQ₁ = '+fraction(ac,ab)+' x，Q₁ 始终在 AC 内部。'],
 ['第二种 · P 对应 C','△APQ₂ ∽ △ACB。由 AP ∶ AC = AQ₂ ∶ AB，得 AQ₂ = '+fraction(ab,ac)+' x。'+(distinct?'两种长度不同。':'此时 Q₂ 和 Q₁ 重合。')],
 ['检验端点',cond],
 ['合并条件',distinct?'所以 '+answer+'。P 不能与 A 或 B 重合。'+(k<1?'超过临界值后，只剩 Q₁。':''):'无解。两个点重合，不符合题意。']]
 return g
}
function movePair(t){
 const {k}=state(model)
 model.t=Math.max(.001,Math.min(.999,t))
 if(k<1&&Math.abs(t-k)<Math.min(.006,k/3,(1-k)/3))model.t=k
 render()
}

let previous=null
let items=[],backdrop='',past=[],future=[],mode='',moving=null,question='',editing=0
const base=document.documentElement.cloneNode(true)
base.querySelector('#lessonData').textContent=''

function choose(tool){
 mode=tool;pen=mode==='pen';$('tool').value=pen?'':tool
 $('mark').hidden=!['point','text'].includes(mode)
 $('tip').textContent=({point:'输入点名后单击画板',text:'输入文字后单击画板',erase:'点选要删除的标注',pen:'按住拖动书写','':'拖动已添加的标注或活动点'})[mode]||'按住拖动绘制，端点自动吸附'
 $('pen').classList.toggle('active',pen)
}
$('tool').onchange=e=>choose(e.target.value)
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{if(!document.body.classList.contains('show'))$('present').click();else alert('在 Safari 中使用分享菜单添加到主屏幕，再从主屏幕打开。')}}
document.onfullscreenchange=()=>$('full').textContent=document.fullscreenElement?'退出全屏':'全屏'
function snap(p,ignore){
 for(const o of items)if(o!==ignore&&o.stage<=stage)for(const q of [o.a,o.b])if(Math.hypot(p[0]-q[0],p[1]-q[1])<10)return [...q]
 for(const c of svg.querySelectorAll('circle[cx]')){
 const q=[+c.getAttribute('cx'),+c.getAttribute('cy')]
 if(!c.closest('[data-idx]')&&Math.hypot(p[0]-q[0],p[1]-q[1])<10)return q
 }
 return p
}
function historyState(){return structuredClone({strokes,items})}
function remember(){editing++;past.push(historyState());if(past.length>40)past.shift();future=[]}
function restore(a,b){if(!a.length)return;b.push(historyState());const s=a.pop();strokes=s.strokes;items=s.items;render()}
$('redo').onclick=()=>restore(future,past)
function markStart(e,p){
 const index=e.target.closest('[data-idx]')?.dataset.idx
 if(mode==='erase'){
 if(index!=null){remember();items.splice(+index,1);render()}
 return true
 }
 if(!mode&&index!=null){
 remember();moving={obj:items[index],x:p[0],y:p[1]};drag='move';svg.setPointerCapture(e.pointerId);return true
 }
 if(!mode||pen)return false
 const pt=snap(p)
 const text=$('mark').value.trim()||(mode==='point'?String.fromCharCode(65+items.filter(i=>i.type==='point').length%26):'')
 if(mode==='text'&&!text){$('mark').focus();return true}
 remember()
 items.push({type:mode,color,stage,a:pt,b:pt,text})
 if(['point','text'].includes(mode))$('mark').value=''
 else{drag='shape';svg.setPointerCapture(e.pointerId)}
 render();return true
}
function manualGraph(){
 $('title').textContent=backdrop?'原图讲解':'自由画板'
 steps=[['读题','先找出已知条件和目标。'],['标注条件','把有关的数据标在图上。'],['构造','添加辅助线，观察新形成的关系。'],['推导','说明每一步的依据。'],['检验','将结论代回原题，检查边界与遗漏。']]
 return photoScene(backdrop)
}
function manual(image,title){
 question=title;$('question').value=title;start({kind:'manual'});backdrop=image;render()
}
function picture(){
 const img=$('photo'),c=document.createElement('canvas')
 const scale=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight))
 c.width=img.naturalWidth*scale;c.height=img.naturalHeight*scale
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.94)
}
$('background').onclick=()=>manual(picture(),'')
$('blank').onclick=()=>manual('','')
$('manual').onclick=()=>manual('',$('question').value)
cropper(photo)
function snapshot(){
 return {v:2,question,original,model,notes,stage,strokes,items,backdrop,grid}
}
$('html').onclick=()=>{
 const el=base.querySelector('#lessonData')
 el.textContent=JSON.stringify(snapshot()).replaceAll('<','\\u003c')
 download(new Blob(['<!doctype html>',base.outerHTML],{type:'text/html;charset=utf-8'}),'AI数学识图课堂互动课件.html')
 el.textContent=''
}

import {compile,adjust,renderScene,instructions} from '../shared/geometry.mjs'
import {validated,recognize as localGeometry,demo,circleDemo} from '../shared/recognize.mjs'
let dragFrame=null
function sceneView(){
 const scene=compile(model.plan,model.changes)
 $('title').textContent=(model.origin==='本机'?'条件构图':model.origin==='AI'?'AI 草稿':'自定义构图')+' · '+Object.keys(scene.points).length+' 个点'
 steps=model.steps.map((s,i)=>[['读题与已知','构造关系','观察变化','推导与核对','归纳与检验'][i],s])
 return renderScene(scene,stage,dragFrame||scene.frame)
}
function sceneControls(){
 $('controlTitle').textContent='几何构造 · '+model.origin
 const controls=$('controls'),scene=compile(model.plan,model.changes)
 controls.replaceChildren()
 const info=document.createElement('small'),mov=Object.keys(scene.movable)
 info.textContent=(mov.length?'可拖动 '+mov.join('、')+'，关联对象自动重算。':'')+'请逐项核对条件，未给定的坐标为示意值。'
 const pre=document.createElement('pre')
 pre.textContent=model.plan
 const edit=document.createElement('button')
 edit.textContent='查看 / 编辑构造及讲解';edit.onclick=()=>{openStudio();$('current').click()}
 controls.append(info,pre,edit)
}
function useScene(next,save=true){
 $('question').value=next.question
 start(next,save);go(4)
 $('notice').textContent=next.warning?next.warning:next.origin==='本机'?'已按识别到的部分条件构图。核对下方构造清单，遗漏时请用ChatGPT 辅助识题。':'构图已通过计算检查，仍需核实题意和证明。'
}
function sceneMove(p){
 const sc=compile(model.plan,model.changes)
 dragFrame??=sc.frame
 const key=drag.slice(3)
 const changes={...model.changes,[key]:adjust(sc,key,p,dragFrame)}
 try{compile(model.plan,changes);model.changes=changes;render()}catch{}
}
function studioMessage(s){$('aiState').textContent=s}
let replyError='',draft='',draftQuestion=''
function openStudio(){
 $('promptCopy').hidden=true;$('promptCopy').value=''
 $('inputProblem').value=$('question').value
 $('imageRow').hidden=!photoURL||!$('photo').naturalWidth
 if(!$('imageRow').hidden)$('thumb').src=picture()
 else $('thumb').removeAttribute('src')
 $('current').hidden=model.kind!=='scene'
 $('linesBox').open=false
 $('aiOutput').value=draftQuestion===$('question').value?draft:''
 preview()
 $('studio').showModal();$('studio').scrollTop=0
}
$('smart').onclick=openStudio
$('studio').onclose=()=>{draft=$('aiOutput').value;draftQuestion=$('question').value}
$('quit').onclick=()=>$('studio').close()
$('current').onclick=()=>{setReply(JSON.stringify({question:model.question,plan:model.plan,steps:model.steps.map((s,i)=>notes[i]||s)},null,2));$('linesBox').open=true}
async function copyText(text,msg){
 try{await navigator.clipboard.writeText(text);studioMessage(msg)}
 catch{$('promptCopy').hidden=false;$('promptCopy').value=text;$('promptCopy').select();studioMessage('请手动复制已选中的文字。')}
}
$('copyAI').onclick=()=>copyText(instructions+'\n若题目是单个一次或二次函数的区间最值，请改为返回 {"question":"题目","formula":"y=x^2，区间[2,5]","steps":["读题","区间","顶点或增减性","比较","答案"]}，使用题目实际数据。只输出一个 JSON 代码块。图片比 OCR 文字更可靠，无法判断不要猜。\n题干：\n'+$('inputProblem').value,'已复制文字。先粘贴到 ChatGPT，再复制图片。')
$('repair').onclick=()=>copyText('请沿用上题，按之前约定重新输出完整 JSON。修正以下错误：'+replyError+'\n原回复：'+$('aiOutput').value.slice(0,14000),'已复制。请粘贴到同一个 ChatGPT 对话中。')
function pngBlob(){
 const c=document.createElement('canvas'),img=$('photo')
 c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0)
 return new Promise(resolve=>c.toBlob(resolve))
}
$('savePic').onclick=async()=>download(await pngBlob(),'题图.png')
$('copyPic').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob()})]);studioMessage('题图已复制，可粘贴到 ChatGPT 对话框。')}catch{studioMessage('请点击下载题图，再作为附件加入对话。')}}
function decodePlan(s){
 const fenced=s.match(/\x60{3}(?:json)?\s*(\{[\s\S]*?\})\s*\x60{3}/i)
 const body=fenced?fenced[1]:s.slice(s.indexOf('{'),s.lastIndexOf('}')+1)
 let data
 try{data=JSON.parse(body)}catch{throw Error('请复制完整 JSON，包含开头和结尾的大括号。')}
 if(data===null||typeof data!=='object')throw Error('无效回复')
 if(typeof data.error==='string')throw Error(data.error.slice(0,180))
 if(data.formula){
 if(typeof data.question!=='string'||typeof data.formula!=='string'||!Array.isArray(data.steps)||data.steps.length!==5||!data.steps.every(t=>typeof t==='string'&&t.length<=800))throw Error('需要函数题干和五步讲解')
 return {kind:'formula',math:parse(data.formula),...{question:data.question,steps:data.steps,formula:data.formula}}
 }
 return validated({question:data.question,plan:Array.isArray(data.plan)?data.plan.join('\n'):data.plan,steps:data.steps},'AI')
}
function preview(){
 const el=$('replyPreview')
 el.style.display='none';el.replaceChildren();$('repair').hidden=true
 if(!$('aiOutput').value.trim()){studioMessage('');return}
 try{
 const next=decodePlan($('aiOutput').value)
 if(next.kind==='scene'){el.innerHTML=renderScene(compile(next.plan),4);el.style.display='block'}
 studioMessage('已读取五步讲解。请核对：'+(next.formula||next.question).slice(0,240))
 }catch(e){replyError=e.message.slice(0,200);studioMessage(replyError);$('repair').hidden=false}
}
function setReply(value){$('linesBox').open=false;$('aiOutput').value=value;preview()}
$('aiOutput').oninput=preview
$('pasteReply').onclick=async()=>{try{setReply(await navigator.clipboard.readText())}catch{$('aiOutput').focus();studioMessage('请在下方输入框手动粘贴回复。')}}
$('linesBox').ontoggle=()=>{
 if(!$('linesBox').open)return
 try{$('linePlan').value=decodePlan($('aiOutput').value).plan||''}catch{$('linePlan').value=''}
}
$('writePlan').onclick=()=>{
 try{
 const data=decodePlan($('aiOutput').value)
 data.plan=$('linePlan').value
 validated(data)
 $('aiOutput').value=JSON.stringify(data,null,2)
 $('linesBox').open=false;preview()
 }catch(e){studioMessage('请先填入示例或有效 JSON。'+e.message.slice(0,150))}
}
$('acceptPlan').onclick=()=>{
 try{
 if($('linesBox').open&&$('linePlan').value!==decodePlan($('aiOutput').value).plan)throw Error('请先点更新构造，或收起逐行修改以放弃修改。')
 const next=decodePlan($('aiOutput').value)
 if(next.kind==='formula'){
 $('question').value=next.formula;start(next.math);notes={...next.steps};go(4)
 }else useScene(next)
 $('aiOutput').value='';$('studio').close()
 if(innerWidth<=950&&live)fold(true)

 }catch(e){studioMessage('未应用：'+e.message.slice(0,190))}
}
$('planExample').onclick=()=>{
 $('linesBox').open=false
 const {plan,question,steps}=localGeometry(demo)
 $('aiOutput').value=JSON.stringify({plan,question,steps},null,2)
 preview()
}
function render(){
 const dual=model.kind==="pair"
 $("edge").hidden=!dual||model.ab<=model.ac
 if(dual){$("pairSlider").value=model.t;formatMath($("pairLabel"),"AP = "+(state(model).edge?state(model).limit:num(+(model.t*model.ab).toFixed(5))))}
 content=model.kind==='scene'?sceneView():model.kind==='fn'?graph():dual?pairGraph():model.kind==='manual'?manualGraph():geometry()
 svg.innerHTML=content+overlay(items,stage)+strokes.filter(s=>s.stage<=stage).map(s=>'<polyline points="'+s.points.join(' ')+'" stroke="'+s.color+'" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>').join('')
 $('count').textContent='0'+(stage+1)+' / 05　'+steps[stage][0]
 formatMath($('caption'),notes[stage]||steps[stage][1])
 $('prompt').textContent=model.kind==='scene'?model.question:model.kind==='fn'?'':dual?promptFor(model):model.kind==='manual'?question:samples[model.kind==='parallel'?3:4]
 $('prev').disabled=stage===0;$('next').disabled=stage===4
 $('dots').innerHTML=steps.map((_,i)=>'<button class="'+(i===stage?'active':'')+'">'+(i+1)+'</button>').join('')
 Array.from($('dots').children).forEach((b,i)=>b.onclick=()=>go(i))
 $('pen').classList.toggle('active',pen);svg.style.cursor=pen?'crosshair':''
 $('grid').hidden=model.kind!=='fn';$('grid').classList.toggle('active',grid)
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
}
function controls(){
 if(model.kind==='scene')return sceneControls()
 const fn=model.kind==='fn'
 if(model.kind==='manual'){$('controlTitle').textContent='分步标注';$('controls').textContent='选步骤后标点或连线，后续步骤会保留。点击编辑讲解写入自己的思路。';return}
 $('controlTitle').textContent=fn?'调整区间':'移动点'
 $('controls').replaceChildren()
 if(model.kind==='pair'){
 $('controls').innerHTML='<label id="pairLabel" for="pairSlider"></label><input type="range" min="0.001" max="0.999" step="0.001" id="pairSlider">'
 $('pairSlider').oninput=e=>movePair(+e.target.value)
 return
 }
 const {l,r}=original,d=r-l
 for(const k of fn?['l','r']:['t']){
 const el=document.createElement('input'),label=document.createElement('label')
 el.type='range';el.min=fn?l-d:.15;el.max=fn?r+d:.85;el.step=fn?d/100:.01;el.value=model[k]
 const name=({l:'左端点',r:'右端点',t:model.kind==='parallel'?'AD ∶ AB':'垂足位置'})[k]
 el.setAttribute('aria-label',name)
 label.textContent=name+'　'+num(model[k])
 el.oninput=()=>{
 let value=+el.value
 if(fn)value=Math.round((k==='l'?Math.min(value,model.r-d/100):Math.max(value,model.l+d/100))*1e9)/1e9
 el.value=model[k]=value;label.textContent=name+'　'+num(value)
 notes={};if(fn){strokes=[];items=[];past=[];future=[]};render()
 }
 $('controls').append(label,el)
 }
}
$('edge').onclick=()=>{stage=Math.max(3,stage);movePair(state(model).k)}
function go(i){stage=Math.max(0,Math.min(i,4));render()}
function checkpoint(){
 if(!model)return
 previous=structuredClone(snapshot())
 $('recover').disabled=false
}
$('recover').onclick=()=>{if(previous){const d=previous;checkpoint();loadData(d);$('notice').textContent='已恢复上一题。'}}
$('question').oninput=()=>{editing++}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)photo(e.dataTransfer.files[0])}
function start(m,rememberPrevious=true){if(rememberPrevious)checkpoint();editing++;question=$('question').value;items=[];backdrop='';past=[];future=[];choose('');original={...m};model={...m};stage=0;notes={};strokes=[];pen=false;controls();render();$('notice').textContent=m.defaultRange?'未指定区间，默认演示 [−3,3]。':''}

const service=location.origin
const live=/^https?:$/.test(location.protocol)
let running=null,connected=false
const signalHeaders={'X-Jianxing':'board-ipad'}
if(live){
 try{signalHeaders['X-Pair']=localStorage.jianxingPin||''}catch{}
 $('pairForm').onsubmit=e=>{e.preventDefault();signalHeaders['X-Pair']=$('pin').value.trim();$('pin').value='';connect()}
}
function fold(hide){
 document.body.classList.toggle('fold',hide)
 $('panel').textContent=hide?'导入 / 题目':'收起题目'
}
$('example').addEventListener('change',()=>{if(innerWidth<=950&&live)fold(true)})
$('panel').onclick=()=>fold(!document.body.classList.contains('fold'))
$('snap').onclick=()=>$('camera').click()
document.addEventListener('visibilitychange',()=>{if(live&&!document.hidden&&!running&&!$('lessonData').textContent)linking=connect()})
$('camera').onchange=e=>{if(e.target.files.length)photo(e.target.files[0]);e.target.value=''}

function setMode(){
 const active=$('autoMode').checked&&connected
 $('draw').textContent=active?'自动解题并绘图':'按文字绘图'
 $('recognize').textContent=active?'重新解题':'重新识别'
 $('helpAuto').textContent=active?'导入的题目会经电脑上的 Codex 发送至 ChatGPT，使用 Codex 额度。请先遮挡个人信息。':connected?'仅使用浏览器本地识别，不发送题目。':'请确认两端 Tailscale 已连接，并在电脑启动 iPad 版。配对前仅本地识别。'
}
async function connect(){
 try{
 const r=await fetch(service+'/health',{headers:signalHeaders,signal:AbortSignal.timeout(3500),credentials:'omit',cache:'no-store'})
 $('pairForm').hidden=r.status!==401
 if(r.status===401){connected=false;$('linkState').textContent=signalHeaders['X-Pair']?'配对码已失效或有误':'等待配对';setMode();return false}
 if(r.status===429){$('pairForm').hidden=false;connected=false;$('linkState').textContent='请一分钟后重试';setMode();return false}
 if(!r.ok)throw Error()
 try{localStorage.jianxingPin=signalHeaders['X-Pair']}catch{}
 const state=await r.json()
 connected=state.ready===true
 $('linkState').textContent=connected?'已连接 ChatGPT':'请登录电脑上的 Codex'
 }catch{connected=false;$('linkState').textContent='电脑未连接'}
 setMode()
 return connected
}
function cancel(){
 if(running){running.abort();running=null}
 $('draw').disabled=false;$('recognize').disabled=false;$('stopSolve').hidden=true;$('autoBar').classList.remove('busy')
 $('linkState').textContent=connected?'已连接 ChatGPT':'电脑未连接'
}
$('checkLink').onclick=connect
$('autoMode').onchange=()=>{cancel();setMode();$('notice').textContent=''}
$('stopSolve').onclick=()=>{cancel();$('notice').textContent='已停止等待。'}
async function automatic(image,text){
 cancel()
 const ctl=new AbortController(),v=version,revision=editing
 running=ctl;$('autoBar').classList.add('busy');$('stopSolve').hidden=false
 $('linkState').textContent='正在读题和推导…';$('draw').disabled=true;$('recognize').disabled=true
 $('notice').textContent='正在生成图形与五步讲解。处理期间可以停止。'
 try{
 const resp=await fetch(service+'/solve',{method:'POST',headers:{...signalHeaders,'Content-Type':'application/json'},body:JSON.stringify({image,text}),credentials:'omit',redirect:'error',signal:ctl.signal})
 const d=await resp.json()
 if(running!==ctl||v!==version)return
 if(revision!==editing){$('notice').textContent='已保留你编辑的内容，未覆盖画板。';return}
 if(resp.status===401){await connect();throw Error('请重新配对后重试。')}
 if(!resp.ok)throw Error(d.error||'处理失败')
 if(d.pair){$('question').value=promptFor(d.pair);start(d.pair,!image);go(2)}
 else if(d.explain){$('question').value=image?'':d.question;start({kind:'manual'},!image);backdrop=image||'';notes={...d.steps};go(0);$('question').value=d.question}
 else if(d.formula){$('question').value=d.formula;start(parse(d.formula),!image);notes={...d.steps};go(4)}
 else useScene(validated(d,'AI'),!image)
 $('notice').textContent=d.explain?'已生成五步讲解。此题未重建图形，可在原题上标注。':'图形和讲解已生成，点击「开始授课」逐步展示。请核对题意和答案。'
 if(innerWidth<=950&&live)fold(true)
 }catch(e){
 if(running!==ctl||v!==version)return
 $('notice').textContent=e instanceof TypeError?'无法连接，请检查本机服务。':e.message
 }finally{if(running===ctl)cancel()}
}
let linking=null
if(live&&!$('lessonData').textContent)linking=connect()
else{$('autoBar').hidden=true;$('autoMode').checked=false;setMode()}
function draw(){
 const s=$('question').value.trim()
 try{
 if(s===samples[3]||s===samples[4])start({kind:s===samples[3]?'parallel':'altitude',t:.45})
 else if(parsePair(s))start(parsePair(s))
 else if(localGeometry(s))useScene(localGeometry(s))
 else if(/相似|三角形|△/.test(s)&&!/[yY]=/.test(s))throw Error('本机无法确定全部构造，请点「ChatGPT 辅助识题」处理题目。')
 else start(parse(s))
 }catch(e){$('notice').textContent=e.message+' 画板仍显示上一题。'}
}
$('draw').onclick=()=>{const s=$('question').value.trim();if(!s)return $('notice').textContent='请先输入题目。';if(connected&&$('autoMode').checked)automatic('',s);else draw()}
$('example').onchange=e=>{if(e.target.value){$('question').value=samples[+e.target.value];draw();e.target.value=''}}
$('reset').onclick=()=>{model={...original};go(0);controls();render()}
$('next').onclick=()=>go(stage+1);$('prev').onclick=()=>go(stage-1);$('first').onclick=()=>go(0)
$('grid').onclick=()=>{grid=!grid;render()}
$('pen').onclick=()=>{choose(pen?'':'pen');render()}
document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{if(!mode)choose('pen');color=b.dataset.color;render()})
$('clear').onclick=()=>{remember();strokes=[];render()};$('undo').onclick=()=>restore(past,future)
$('present').onclick=()=>{const show=document.body.classList.toggle('show');$('present').textContent=show?'结束授课':'开始授课';if(show){fold(true);go(0)}}
document.onkeydown=e=>{
 if($('studio').open||$('cut').open||$('edit').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
 if(e.key==='Escape'&&document.body.classList.contains('show'))$('present').click()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(stage+(e.key==='ArrowRight'?1:-1))}
}
$('modify').onclick=()=>{$('script').value=notes[stage]||steps[stage][1];$('edit').showModal()}
$('cancel').onclick=()=>$('edit').close()
$('apply').onclick=()=>{notes[stage]=$('script').value.trim();$('edit').close();render()}
function coords(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y].map(Math.round)}
let pointer=null
svg.onpointerdown=e=>{
 if(drag||($('pencil').checked&&e.pointerType==='touch'&&mode))return
 pointer=e.pointerId
 const p=coords(e)
 if(markStart(e,p))return
 if(pen)remember()
 drag=pen?'pen':e.target.dataset.handle
 if(!drag)return
 svg.setPointerCapture(e.pointerId)
 if(pen)strokes.push({stage,color,points:[p,p]})
}
svg.onpointermove=e=>{
 if(!drag||e.pointerId!==pointer)return
 const p=coords(e)
 if(drag==='shape'){items.at(-1).b=snap(p,items.at(-1))}
 else if(drag==='move'){
 const {obj,x,y}=moving
 for(const k of ['a','b'])obj[k]=[obj[k][0]+p[0]-x,obj[k][1]+p[1]-y]
 moving.x=p[0];moving.y=p[1]
 }
 else if(drag==='pen'){const pts=e.getCoalescedEvents?.()||[];for(const ev of pts)strokes.at(-1).points.push(coords(ev));strokes.at(-1).points.push(p)}
 else if(drag.startsWith('geo')){sceneMove(p)}
 else if(drag==='P'){movePair((p[0]-100)/Math.min(640,320*model.ab/model.ac));return}
 else {model.t=Math.max(.15,Math.min(.85,Math.round(100*(drag==='D'?(p[1]-60)/350:(p[0]-130)/640))/100));notes={};controls()}
 render()
}
svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=e=>{if(pointer!==e.pointerId)return;pointer=null;drag=null;if(dragFrame){dragFrame=null;render()}}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function vector(){
 const copy=svg.cloneNode(true);copy.setAttribute('width',900);copy.setAttribute('height',480)
 copy.querySelectorAll('[data-handle]').forEach(n=>n.remove())
 return new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'})
}
$('svg').onclick=()=>download(vector(),'课堂图解-'+(stage+1)+'.svg')
$('png').onclick=async()=>{
 const img=new Image();img.src=URL.createObjectURL(vector());await img.decode()
 const c=document.createElement('canvas');c.width=2700;c.height=1440
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)
 URL.revokeObjectURL(img.src);c.toBlob(b=>download(b,'课堂图解-'+(stage+1)+'.png'))
}
$('save').onclick=()=>download(new Blob([JSON.stringify(snapshot())],{type:'application/json'}),'AI数学识图课堂课件.json')
$('load').onclick=()=>$('json').click()
$('json').onchange=async e=>{
 try{
 const file=e.target.files[0];if(!file||file.size>16e6)throw Error()
 const saved=snapshot();loadData(JSON.parse(await file.text()));previous=structuredClone(saved);$('recover').disabled=false
 }catch{$('notice').textContent='无法读取，请选择本画板导出的 JSON 课件。'}finally{e.target.value=''}
}
function loadData(d){
 function check(m){
 if(m.kind==='scene')return validated(m,['AI','本机'].includes(m.origin)?m.origin:'编辑')
 if(m.kind==='manual')return {kind:'manual'}
 if(m.kind==='pair')return pair(m.ab,m.ac,m.t)
 if(['altitude','parallel'].includes(m.kind)&&Number.isFinite(m.t)&&m.t>=.15&&m.t<=.85)return {kind:m.kind,t:m.t}
 if(m.kind!=='fn'||![m.l,m.r].every(Number.isFinite))throw Error()
 return parse('y='+m.expr+'，['+m.l+','+m.r+']')
 }
 const a=check(d.original),b=check(d.model)
 if(![1,2].includes(d.v)||a.kind!==b.kind||a.plan!==b.plan||a.ab!==b.ab||a.ac!==b.ac||a.expr!==b.expr||typeof d.question!=='string'||!Number.isInteger(d.stage)||d.stage<0||d.stage>4||!Object.values(d.notes).every(t=>typeof t==='string')||!Array.isArray(d.strokes)||!d.strokes.every(s=>['#cc502c','#1551a1'].includes(s.color)&&Number.isInteger(s.stage)&&Array.isArray(s.points)&&s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))throw Error()
 const layers=validate(d.items||[]),bg=checkImage(d.backdrop||'')
 if(bg&&a.kind!=='manual')throw Error()
 choose('');editing++;past=[];future=[];items=layers;backdrop=bg;question=d.question
 original=a;model=b;notes=d.notes;stage=d.stage;grid=!!d.grid;strokes=d.strokes;pen=false;$('question').value=d.question;$('notice').textContent='课件已打开。';$('remove').click();controls();render()

}
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{photo(e.target.files[0]);e.target.value=''}
document.onpaste=e=>{if($('studio').open)return;const f=e.clipboardData.files[0];if(f){e.preventDefault();photo(f)}}
$('remove').onclick=()=>{cancel();version++;URL.revokeObjectURL(photoURL);photoURL='';$('photo').removeAttribute('src');$('preview').hidden=true}
async function photo(f){
 if(!f||!/^image\/(png|jpeg|webp|heic|heif)$/.test(f.type)||f.size>12*1024*1024){$('notice').textContent='请选择 12 MB 内的 照片或截图。';return}
 $('remove').click();photoURL=URL.createObjectURL(f);$('photo').src=photoURL
 const id=version
 try{await $('photo').decode();if(id!==version)return;if($('photo').naturalWidth*$('photo').naturalHeight>30000000)throw Error();$('preview').hidden=false;$('notice').textContent='正在准备题图…';manual(picture(),'');$('notice').textContent='正在准备题图…';$('recognize').disabled=false;$('recognize').click()}catch{$('notice').textContent='图片无法打开。'}
}
$('recognize').onclick=async()=>{
 const revision=editing,id=version,btn=$('recognize');if(linking)await linking;if(version!==id)return;if(connected&&$('autoMode').checked)return automatic(picture(),'');btn.disabled=true;btn.textContent='识别中…'
 let worker,url
 try{
 const pack=unzipSync(Uint8Array.from(atob($('pack').textContent),c=>c.charCodeAt(0)))
 url=URL.createObjectURL(new Blob(["self.addEventListener('message',e=>{if(e.data.action==='initialize')e.data.payload.langs='chi_sim'});",pack.core,'\n;',pack.worker],{type:'text/javascript'}))
 const img=$('photo'),c=document.createElement('canvas'),scale=Math.min(2,2400/Math.max(img.naturalWidth,img.naturalHeight))
 c.width=img.naturalWidth*scale;c.height=img.naturalHeight*scale
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)
 worker=await createWorker([{code:'chi_sim',data:pack.lang}],1,{workerPath:url,workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{}})
 await worker.setParameters({tessedit_pageseg_mode:'6'})
 const {data:{text}}=await worker.recognize(c)
 if(id===version&&revision!==editing){$('notice').textContent='你已开始编辑，保留当前内容。需要时可重新识别。'}
 if(id===version&&revision===editing){
 let match
 try{match=parsePairOCR(text)}catch{}
 if(match){
 $('question').value=promptFor(match)
 start(match,false)
 $('notice').textContent='已按两种相似对应绘图。请对照原图核对边长、点名和端点条件。'
 return
 }
 if(text.trim()){
 const raw=text.trim().replace(/(?<=[一-龥]) +(?=[一-龥])/g,'')
 $('question').value=raw
 const simple=raw.normalize('NFKC').replace(/\s+/g,'')
 if(/AB上/.test(simple)&&/AC上/.test(simple)&&/DE(?:∥|平行|\|\|)BC/.test(simple)&&/ADE/.test(simple)&&/相似/.test(simple)){
 start({kind:'parallel',t:.45},false);$('notice').textContent='已匹配平行截线示例，请核对原题条件。';return
 }
 if(/ACB/.test(simple)&&/斜边AB/.test(simple)&&/高CD/.test(simple)&&/AD/.test(simple)&&/DB/.test(simple)){
 start({kind:'altitude',t:.45},false);$('notice').textContent='已匹配斜边高示例，请核对原题条件。';return
 }
 try{const scene=localGeometry(raw);if(scene){useScene(scene,false);return}}catch{}
 try{const fn=parse(raw);start(fn,false);$('notice').textContent='已生成函数图。请核对指数、正负号和范围。'+(fn.defaultRange?'使用默认区间。':'');return}catch{}
 }
 $('notice').textContent=text.trim()?'已保留原图。复杂图形请点「ChatGPT 辅助识题」，也可以裁剪重试。':'未识别到文字，可直接在原图上作图。'
 }
 }catch{$('notice').textContent='本机识别失败，请手动输入文字。'}finally{worker?.terminate();if(url)URL.revokeObjectURL(url);if(id===version){btn.disabled=false;setMode()}}
}
if($('lessonData').textContent){
 try{loadData(JSON.parse($('lessonData').textContent));const savedStep=stage;$('present').click();go(savedStep)}catch{$('question').value=samples[5];draw();$('notice').textContent='内嵌课件损坏。'}
}else{$('question').value=samples[5];draw();$('notice').textContent='当前为示例。拍照或从相册选一张单题截图即可换题。'}
