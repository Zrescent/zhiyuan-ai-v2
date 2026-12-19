import http from 'node:http'
import fs from 'node:fs'
import {execute,init} from '../mobile/www/forum/core.mjs'
const path='private/forum-db.json'
fs.mkdirSync('private',{recursive:true})
const users=JSON.parse(process.env.FORUM_USERS||'{}')
let db=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):init()
const files=['index.html','ui.mjs','forum.css','core.mjs']
http.createServer(async(req,res)=>{
 const send=(status,x)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(x))}
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(req.method==='GET'&&files.includes(file)){
 res.setHeader('Content-Type',file.endsWith('mjs')?'text/javascript':file.endsWith('css')?'text/css':'text/html; charset=utf-8')
 return res.end(fs.readFileSync('mobile/www/forum/'+file))}
 if(req.url!=='/api/forum'||req.method!=='POST')return send(404,{risk_note:'接口不存在'})
 const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
 if(!token||!Object.hasOwn(users,token))return send(401,{risk_note:'请配置授权令牌'})
 try{
 let body='';req.setEncoding('utf8');for await(const s of req){body+=s;if(body.length>30000)throw Error('请求过长')}
 const x=JSON.parse(body),user=users[token]
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('请求格式错误')
 const result=execute(db,user,x)
 if(!['view','match'].includes(x.action||'view')){
 fs.writeFileSync(path+'.tmp',JSON.stringify(result.db),{mode:0o600})
 fs.renameSync(path+'.tmp',path);db=result.db
 }
 send(200,{...result.output,role:user.role})
 }catch(e){send(400,{risk_note:e.message})}
}).listen(Number(process.env.FORUM_PORT||5219),'127.0.0.1')
