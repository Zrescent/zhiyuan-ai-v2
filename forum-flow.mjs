import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const port=19599
const proc=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-gpu','--user-data-dir='+mkdtempSync(join(tmpdir(),'zy-')),'--remote-debugging-port='+port,'http://127.0.0.1:5197/mobile/www/index.html'],{windowsHide:true,stdio:'ignore'})
try{
await wait(4500)
const tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json()
const ws=new WebSocket(tabs.find(t=>t.url.includes('5197')).webSocketDebuggerUrl)
await new Promise(r=>ws.onopen=r)
let id=0
async function run(expression){
await wait(300)
const msg=await new Promise(resolve=>{
ws.onmessage=e=>{const a=JSON.parse(e.data);if(a.id===id)resolve(a.result.result)}
ws.send(JSON.stringify({id:++id,method:'Runtime.evaluate',params:{expression,returnByValue:true}}))})
if(msg.subtype==='error')throw Error(msg.description)
return msg.value}
const click=t=>run(`[...document.querySelectorAll('button')].find(b=>b.innerText.includes('${t}')).click()`)
async function check(t){const v=await run('document.body.innerText');if(!v.replaceAll(/\s/g,'').includes(t.replaceAll(/\s/g,'')))throw Error(t+' '+v.slice(0,500));console.log('ok',t)}
await wait(1600)
ws.send(JSON.stringify({id:++id,method:'Emulation.setDeviceMetricsOverride',params:{width:390,height:844,deviceScaleFactor:1,mobile:true}}))
const tap=q=>run("document.querySelector('"+q+"').click()")

await run("location.hash='/home'")
console.log(await run('location.href+document.body.innerText.slice(0,110)'));await tap('[data-route="#/forum"]')
await wait(900)
await wait(1500);console.log(await run('location.href+document.body.innerText.slice(0,240)'));await check('经验论坛')
const setVal=(q,v)=>run(`(()=>{const el=document.querySelector(${JSON.stringify(q)});el.value=${JSON.stringify(v)};el.dispatchEvent(new Event('change',{bubbles:true}))})()`)
const role=v=>setVal('#role',v)
const fill=async(a,values)=>{
 for(const [k,v] of Object.entries(values)){
 const q='form[data-act="'+a+'"] [name="'+k+'"]'
 if(v===true)await tap(q);else await setVal(q,v)
 }
 await tap('form[data-act="'+a+'"] button[type=submit]')
}
await fill('publish',{title:'我的选课问题',content:'如何选择专业方向？'})
await check('pending')
await role('platform')
await fill('moderate',{reason:'仅浏览器测试',checked:true,approve:true})
await role('seeker')
await check('非一手信息')
await role('expert')
await click('专家认证')
await fill('apply',{company:'单测机构',industry:'单测行业',job:'单测岗位',years:'1',fields:'单测领域',price:'100',available_slots:'单测时段'})
await check('pending')
await role('platform')
await click('专家认证')
await fill('verify',{reason:'测试夹具',checked:true,approve:true,active:true})
await role('seeker')
await click('付费咨询')
await check('平台 ¥20.00')
await fill('book',{topic:'单测领域',budget:'100',consent:true})
await check('待接单')
await click('模拟支付')
await role('expert')
await click('我的订单')
await click('接单')
await check('进行中')
await fill('summary',{content:'单测机构的工作内容',consent:true,first_hand:true})
await role('seeker')
await click('我的订单')
await fill('finish',{consent:true})
await check('已完成')
await role('platform')
await check('咨询经验')
await check('[隐去]')
if(await run('document.documentElement.scrollWidth>390'))throw Error('overflow')
ws.send(JSON.stringify({id:++id,method:'Browser.close'}))
ws.close()
}finally{proc.kill()}



