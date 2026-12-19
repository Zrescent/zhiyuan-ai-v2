import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const port=19559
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

async function ready(q){for(let i=0;i<20;i++)if(await run('!!document.querySelector('+JSON.stringify(q)+')'))return;throw Error(q+' '+await run('document.body.innerText.slice(0,180)'))}
await ready('#sample')
await tap('#sample')
await tap('[data-rank]')
await ready('#dismiss')
for(let i=0;i<20;i++)if(await run("!!document.querySelector('dialog iframe').contentDocument.querySelector('.rv-tab')"))break
await run("document.querySelector('dialog iframe').contentDocument.querySelectorAll('.rv-tab')[1].click()")
await run("document.querySelector('dialog iframe').contentDocument.querySelector('.rv-primary').click()")
await tap('[data-scans]')
await ready('polyline[points]')
await check('约第')
await wait(500)
if(!await run("document.querySelector('dialog img').naturalWidth"))throw Error('scan')
await tap('#closeRank')
await run("location.hash='/home'")
await tap('.tools3 [data-rank]')
await ready('#dismiss')
for(let i=0;i<20;i++)if(await run("!!document.querySelector('dialog iframe').contentDocument.querySelector('.rv-tab')"))break
await run("document.querySelector('dialog iframe').contentDocument.querySelectorAll('.rv-tab')[1].click()")
await run("document.querySelector('dialog iframe').contentDocument.querySelector('.rv-primary').click()")
await tap('[data-scans]')
await ready('polyline[points]')
await tap('#closeRank')
await tap('#purity')
await ready('.gp-gcard')
await tap('.gp-tab:nth-child(2)')
await run("const el=document.querySelector('#college');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'郑州大学');el.dispatchEvent(new Event('input',{bubbles:true}))")
await ready('.gp-gcard')
await check('郑州大学')
await tap('.gp-gcard')
await tap('header a')
await ready('#compare05')
await tap('#compare05')
await ready('[data-add-type]')
await tap('[data-add-type]')
await run("document.querySelectorAll('[data-add-type]')[1].click()")
await tap('#btn-start')
await ready('[data-go="oc"]')
await check('云海大学')
await check('北辰工业大学')
await tap('a[href*="/home"]')
await ready('#game05')
await tap('#game05')
await ready('.sg-primary')
await tap('.sg-primary')
await check('开始 PK')
await tap('.sg-primary')
await ready('.sg-opt')
await tap('.sg-opt')
await ready('.sg-primary')
await check('下一题')
await tap('.sg-primary')
await ready('.sg-opt')
await tap('header a')
await ready('#compare05')
await tap('[data-route="#/mine"]');await check('考生档案')
await tap('[data-route="#/career"]');await check('猜薪资大挑战')
await tap('[data-route="#/henan"]');await ready('#ocrOnly');await tap('#clearFilters');await tap('#ocrOnly');await ready('.ocr summary');await tap('.ocr summary');await check('可接受专业')
await tap('[data-route="#/compare"]');await ready('[data-add-type]')
console.log('navigation passed')
ws.send(JSON.stringify({id:++id,method:'Browser.close'}))
ws.close()
}finally{proc.kill()}


