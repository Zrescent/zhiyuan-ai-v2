import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const port=19398
const proc=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-gpu','--user-data-dir='+mkdtempSync(join(tmpdir(),'zy-')),'--remote-debugging-port='+port,'http://127.0.0.1:5197'],{windowsHide:true,stdio:'ignore'})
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
for(let i=0;i<45;i++){if(await run('!!document.querySelector(\u0022nav\u0022)'))break}; console.log(await run('document.body.innerText.slice(0,180)'))
async function viewport(width,height){
 await new Promise(resolve=>{ws.onmessage=e=>{if(JSON.parse(e.data).id===id)resolve()};ws.send(JSON.stringify({id:++id,method:'Emulation.setDeviceMetricsOverride',params:{width,height,deviceScaleFactor:1,mobile:width<500}}))})
}
for(const width of [1440,390]){
 await viewport(width,width===390?844:900)
 for(const name of ['招生雷达','同屏对比','职业体验','志愿体检','志愿工作台']){
 await click(name)
 const size=await run('[innerWidth,document.documentElement.scrollWidth,document.querySelector("h1").innerText]')
 console.log(size)
 if(size[1]>size[0])throw Error('overflow')
 }
}
await click('调整档案')
await check('我的报考条件')
await viewport(1440,900)
await check('75 分')
await click('就近省钱')
await check('73 分')
await click('探索职业')
await click('8500')
await check('猜对了')
await click('关注岗位')
await click('返回原候选')
await check('晴川大学 · 03　　 关注岗位　应用开发工程师')
await click('同屏对比')
await check('Web 开发')
await click('志愿体检')
await click('请求 AI')
await wait(500)
await check('模型未配置或不可用')
await click('志愿工作台')
await click('全部置零')
await check('保留原序')
ws.send(JSON.stringify({id:++id,method:'Browser.close'}))
ws.close()
}finally{proc.kill()}




