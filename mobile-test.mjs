import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const port=19448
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
await check('先认识一下你')
await tap('[data-action="save-profile"]')
await check('先认识一下你')
await tap('#sample')
await tap('[data-action="save-profile"]')
await check('想学的专业')
if(await run('document.documentElement.scrollWidth>390'))throw Error('intent overflow')
await tap('#demoIntent')
await run("document.querySelector('#avoid').value='法学'")
await tap('#finish')
await check('偏好与排除条件冲突')
await run("document.querySelector('#avoid').value=''")
await tap('#finish')
await check('河南查组')
await check('探索与练习')
if(await run('document.documentElement.scrollWidth>390'))throw Error('home overflow')
await tap('a[href*="henan"]')
await run("window.addEventListener('unhandledrejection',e=>console.error(e.reason))")
for(let i=0;i<15&&!await run("!!document.querySelector('#results')");i++)await wait(150)
await check('郑州大学')
await check('符合意愿')
await tap('#segments summary')
await wait(650)
if(!await run("document.querySelector('.hn img').naturalWidth"))throw Error('missing scan')
await tap('[data-pick]')
await tap('#results .card:nth-of-type(2) [data-pick]')
await check('已选 2')
await tap('a[href*="cases"]')
await tap('[data-guess="15"]')
await check('猜对了')
await tap('[data-star]')
await tap('.hn a')
await check('已选 2')
await check('工程预算')
await tap('[data-cross]')
await check('2025年物理')
await tap('[data-plan]')
await check('郑州大学')
await tap('[data-route="#/henan"]')
await tap('a[href*="zy/"]')
await wait(700)
await check('模拟数据')
await tap('header a')
await wait(600)
await check('河南本科批')
await tap('#clearFilters')
await tap('#refine summary')
for(const [name,value] of [['area','河南'],['major','法学'],['min','1'],['max','50000']]){
 await run(`(()=>{const c=document.querySelector('[data-field="${name}"]');c.value='${value}';c.dispatchEvent(new Event('input'))})()`)
}
await check('法学')
await check('按院校查看')
await run("document.querySelector('[data-field=min]').value='60000';document.querySelector('[data-field=min]').dispatchEvent(new Event('input'))")
await check('起始位次不能大于截止位次')
ws.send(JSON.stringify({id:++id,method:'Browser.close'}))
ws.close()
}finally{proc.kill()}

