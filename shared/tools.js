const $=id=>document.getElementById(id)
const types=['point','segment','dash','circle','text','box','arrow']
const tones=['#cc502c','#1551a1','#08786e','#19344d']
export const safePoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000)
export function validate(list){
 if(!Array.isArray(list)||list.length>2000||!list.every(o=>o&&types.includes(o.type)&&tones.includes(o.color)&&Number.isInteger(o.stage)&&o.stage>=0&&o.stage<=4&&safePoint(o.a)&&safePoint(o.b)&&typeof o.text==='string'&&o.text.length<=80))throw Error('图层数据异常')
 return list
}
function esc(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
export function overlay(list,stage){
 return list.map(({type,color,a,b,text,stage:when},i)=>{
 if(when>stage)return ''
 const [x,y]=a,[u,v]=b,r=Math.hypot(u-x,v-y)
 const txt=(px,py)=>'<text x="'+px+'" y="'+py+'" font-family="Microsoft YaHei, sans-serif" font-size="23" stroke="white" stroke-width="4" paint-order="stroke" fill="'+color+'">'+esc(text)+'</text>'
 let item=''
 if(type==='point')item='<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+color+'"/>'+txt(x+8,y-7)
 else if(type==='text')item=txt(x,y)
 else if(type==='circle')item='<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
 else if(type==='box')item='<rect x="'+Math.min(x,u)+'" y="'+Math.min(y,v)+'" width="'+Math.abs(x-u)+'" height="'+Math.abs(y-v)+'" rx="4" fill="'+color+'" fill-opacity=".1"/>'
 else {
 item='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke-dasharray="'+(type==='dash'?'9 6':'none')+'"/>'
 if(type==='arrow')item+='<path d="M-14 -6L0 0L-14 6" transform="translate('+u+' '+v+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')"/>'
 }
 return '<g data-idx="'+i+'" stroke="'+color+'" stroke-width="3" stroke-linecap="round" fill="none" style="cursor:move">'+item+'</g>'
 }).join('')
}
export function photoScene(image){
 return image?'<image href="'+image+'" width="900" height="480" preserveAspectRatio="xMidYMid meet"/>':''
}
export function checkImage(data){
 if(typeof data!=='string'||data.length>7000000||data&&!/^data:image\/(?:png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(data))throw Error('题图无效')
 return data
}
export function cropper(onDone){
 const canvas=$('cutCanvas'),ctx=canvas.getContext('2d')
 let first,last,img
 const pos=e=>{const b=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-b.left)*canvas.width/b.width)),Math.max(0,Math.min(canvas.height,(e.clientY-b.top)*canvas.height/b.height))]}
 function draw(){
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(img,0,0,canvas.width,canvas.height)
 if(first&&last){ctx.strokeStyle='#08786e';ctx.lineWidth=4;ctx.strokeRect(...first,last[0]-first[0],last[1]-first[1])}
 }
 $('crop').onclick=()=>{
 img=$('photo');first=last=null
 const k=Math.min(1,2600/Math.max(img.naturalWidth,img.naturalHeight))
 canvas.width=img.naturalWidth*k;canvas.height=img.naturalHeight*k;draw()
 $('cutOK').disabled=true;$('cut').showModal()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);first=pos(e);last=null;$('cutOK').disabled=true;draw()}
 canvas.onpointermove=e=>{if(!canvas.hasPointerCapture(e.pointerId))return;last=pos(e);draw();$('cutOK').disabled=Math.abs(last[0]-first[0])<12||Math.abs(last[1]-first[1])<12}
 $('cutOK').onclick=()=>{
 const c=document.createElement('canvas');c.width=Math.abs(last[0]-first[0]);c.height=Math.abs(last[1]-first[1])
 last=[...last];const x=Math.min(first[0],last[0]),y=Math.min(first[1],last[1]);first=null;draw()
 c.getContext('2d').drawImage(canvas,-x,-y);$('cut').close();c.toBlob(onDone)
 }
 $('cutCancel').onclick=()=>$('cut').close()
}
