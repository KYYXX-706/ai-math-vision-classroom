import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {ready,solve} from '../shared/engine.mjs'
import {randomInt} from 'node:crypto'
import {spawn,execFileSync} from 'node:child_process'
import {isIPv4} from 'node:net'
import qr from '../shared/qr.cjs'
const port=28764,preview=process.argv.includes('--preview')
const ts=process.env.BOARD_TS
const ip=preview?'127.0.0.1':execFileSync(ts,['ip','-4'],{encoding:'utf8',windowsHide:true}).trim()
if(!isIPv4(ip)||(!preview&&(!ip.startsWith('100.')||+ip.split('.')[1]<64||+ip.split('.')[1]>127)))throw Error('请连接 Tailscale 后重试')
const host=ip+':'+port,origins=['http://'+host]
const pin=String(randomInt(1e10)).padStart(10,'0')
let attempts=0,since=Date.now()

const board=await readFile(new URL('./board.html',import.meta.url))
let busy=false
const messages={NETWORK:'网络连接失败，请检查联网后重试。',PROCESS:'Codex 运行失败，请检查客户端状态。',LOGIN:'请先在本机 Codex 登录 ChatGPT，再重启画板。',LIMIT:'已达到 Codex 用量限制，请稍后再试。',UNREADABLE:'题意不清，请裁剪后重试。'}
const server=createServer(async(req,res)=>{
 const send=(status,value)=>{if(!res.destroyed)res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'}).end(JSON.stringify(value))}
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==host)return send(403,{})
 const origin=req.headers.origin
 if(origin&&!origins.includes(origin))return send(403,{})
 if(req.method==='GET'&&req.url==='/')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(board)
 if(req.method==='POST'&&origin!==origins[0])return send(403,{})
 if(origin){
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','content-type,x-jianxing')
 res.setHeader('Access-Control-Allow-Private-Network','true')
 }
 if(req.method==='OPTIONS')return res.writeHead(204).end()
 if(req.headers['x-jianxing']!=='board-ipad')return send(403,{})
 if(req.headers['x-pair']!==pin){
  if(Date.now()-since>60000){since=Date.now();attempts=0}
  if(req.headers['x-pair']&&++attempts>15)return send(429,{})
  return send(401,{})
 }

 if(req.method==='GET'&&req.url==='/health')return send(200,{ready,board:'jianxing-ipad'})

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
let forward
const pairPage=createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:28765'||req.url!=='/'||req.method!=='GET')return res.writeHead(403).end()
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"})
 const code=await qr.toString(origins[0]+'/',{type:'svg',margin:2})
 res.end('<!doctype html><meta charset=utf-8><title>AI数学识图课堂 · iPad 配对</title><style>body{font:18px/1.6 system-ui;background:#eff6f6;color:#19364a;text-align:center}main{background:white;max-width:540px;margin:5vh auto;padding:25px;border-radius:22px}svg{width:235px}strong{display:block;font: bold 36px monospace;letter-spacing:6px;color:#00726a}small{color:#526679}</style><main><h2>AI数学识图课堂 · '+(preview?'本机预览':'iPad 配对')+'</h2>'+(preview?'本机预览模式，无法从 iPad 连接。':'iPad 连接同一 Tailscale 后，用相机扫码。<br>'+code)+'<p>'+origins[0]+'/</p>在画板输入本次配对码<strong>'+pin+'</strong><p>'+(ready?'电脑已登录 ChatGPT':'请在电脑登录 Codex 后重启')+'</p><small>上课期间请保持电脑清醒、联网，并保留启动窗口。<br>请勿分享配对码。重启后本页需刷新。</small></main>')
})
pairPage.on('error',()=>{console.error('配对页端口占用，请关闭旧窗口。');server.close()})
server.listen(port,'127.0.0.1',()=>{
 console.log('配对页 http://127.0.0.1:28765/  关闭启动窗口停止服务。')
 pairPage.listen(28765,'127.0.0.1')
 if(!preview){
  forward=spawn(ts,['serve','--tcp=28764','tcp://127.0.0.1:28764'],{stdio:'inherit',windowsHide:true})
  forward.on('error',()=>{console.error('无法启动 Tailscale Serve');shutdown()})
  forward.on('exit',code=>{process.exitCode=code||0;shutdown()})
 }
})
function shutdown(){forward?.kill();pairPage.close();server.close()}
process.on('SIGINT',shutdown)
process.on('SIGTERM',shutdown)
