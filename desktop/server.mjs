import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {ready,solve} from '../shared/engine.mjs'
const port=28763,host='127.0.0.1:'+port,origins=['http://'+host]
const board=await readFile(new URL('./board.html',import.meta.url))
let busy=false,last=Date.now()
const messages={NETWORK:'网络连接失败，请检查联网后重试。',PROCESS:'Codex 运行失败，请检查客户端状态。',LOGIN:'请先在本机 Codex 登录 ChatGPT，再重启画板。',LIMIT:'已达到 Codex 用量限制，请稍后再试。',UNREADABLE:'题意不清，请裁剪后重试。'}
const server=createServer(async(req,res)=>{
 const send=(status,value)=>{if(!res.destroyed)res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'}).end(JSON.stringify(value))}
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==host)return send(403,{})
 const origin=req.headers.origin
 if(origin&&!origins.includes(origin))return send(403,{})
 if(req.method==='GET'&&req.url==='/')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(board)
 if(!origins.includes(origin)&&req.headers['sec-fetch-site']!=='same-origin')return send(403,{})
 if(origin){
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','content-type,x-jianxing')
 res.setHeader('Access-Control-Allow-Private-Network','true')
 }
 if(req.method==='OPTIONS')return res.writeHead(204).end()
 if(req.headers['x-jianxing']!=='board-v4')return send(403,{})
 last=Date.now()
 if(req.method==='GET'&&req.url==='/health')return send(200,{ready,board:'jianxing4'})
 if(req.method==='POST'&&req.url==='/stop'&&origin===origins[0]&&!busy){send(200,{ok:true});server.close();return}
 if(req.method!=='POST'||req.url!=='/solve'||!origin||req.headers['content-type']!=='application/json')return send(403,{})
 if(busy)return send(409,{error:'正在处理上一题，请稍候。'})
 if(!ready)return send(503,{error:messages.LOGIN})
 busy=true
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),150000)
 res.on('close',()=>{if(!res.writableEnded)ctl.abort()})
 try{
 let size=0,parts=[]
 for await(const chunk of req){size+=chunk.length;if(size>8500000)return send(413,{error:'请先裁剪题图。'});parts.push(chunk)}
 const data=JSON.parse(Buffer.concat(parts).toString())
 let image
 if(data.image){
 if(typeof data.image!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(data.image))return send(400,{error:'图片格式无效。'})
 image=Buffer.from(data.image.slice(23),'base64')
 }
 const text=typeof data.text==='string'?data.text.trim():''
 if(text.length>3500||(!image&&!text))return send(400,{error:'请提供题图或 3500 字以内的题目。'})
 const result=await solve({text,image},ctl.signal)
 send(200,result)
 }catch(err){send(422,{error:ctl.signal.aborted?'处理超时，请裁剪为单题后重试。':messages[err.message]||'未能校验解题结果，请检查题图。'})}
 finally{clearTimeout(timer);busy=false}
})
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口占用。若已启动画板，请切回原窗口。':'本机启动失败。');process.exitCode=1})
server.listen(port,'127.0.0.1',()=>console.log('AI数学识图课堂  http://'+host+'   '+(ready?'ChatGPT 已连接':'请登录 Codex 后重启')+'。关闭本窗口停止服务。'))

setInterval(()=>{if(!busy&&Date.now()-last>7200000)server.close()},60000).unref()
