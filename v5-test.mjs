import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const port=19583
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

async function ready(q){
 for(let i=0;i<15;i++)if(await run('!!document.querySelector('+JSON.stringify(q)+')'))return
 throw Error(q+' '+await run('document.body.innerText.slice(0,260)'))
}
await tap('.more-intent')
await ready('[data-action="f-weight"]')
await run(`(()=>{const e=document.querySelector('[data-action="f-weight"][data-value="major"]');e.value=90;e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
await tap('[data-action="f-save-intent"]')
await ready('#finish')
await check('专业90')
await tap('#trade .dilemma:last-child button')
await tap('#finish')
await check('六维意愿分析')
if(await run("JSON.parse(localStorage.getItem('gkzy.profile.v1')).intentWeights[1]!==9"))throw Error('weight')
await tap('a[href$="/schools"]')
for(let n=0;n<2;n++){
 await ready('[data-value^="#/school/"]')
 await run(`document.querySelectorAll('[data-value^="#/school/"]')[${n}].click()`)
 await ready('[data-action="f-compare-add"]')
 await tap('[data-action="f-compare-add"]')
 if(!n)await run("location.hash='/schools'")
}
await ready('[data-zy-open]')
await tap('[data-zy-open]')
await wait(1200)
await check('院校与专业对比')
console.log(await run("document.body.innerText.slice(0,160)"))
if(await run("JSON.parse(localStorage.getItem('gkzy.compare.items.v1')).length!==2"))throw Error('compare')
await tap('a[href*="/home"]')
await ready('.desk')
await tap('a[href$="/careers"]')
await wait(800)
await check('职业')
ws.send(JSON.stringify({id:++id,method:'Browser.close'}))
ws.close()
}finally{proc.kill()}

