import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import {Compass,ArrowUpRight} from 'lucide-react'
import {groups} from './data/admission'
import {purity,radar} from './features/admission/math'
import {score} from './features/decision/score'
import {Career} from './features/career'
import './index.css'

const initial={page:0,active:0,rank:'26300',budget:'8000',chem:true,same:true,diff:false,stars:[] as string[],weights:[70,20,10],prefs:{软件工程:'首选',数据科学:'接受',自动化:'接受',材料工程:'排斥',智能制造:'未知'} as Record<string,string>}
const labels=['专业意愿','离家近','低学费']
const pct=(n:number|null)=>n==null?'待核实':Math.round(n*100)+'%'
function App(){
 const [s,set]=useState<typeof initial>(()=>JSON.parse(sessionStorage.getItem('zy1')||'null')||initial)
 const update=(a:Partial<typeof initial>)=>set({...s,...a})
 useEffect(()=>sessionStorage.setItem('zy1',JSON.stringify(s)),[s])
 const [ai,show]=useState({key:'',text:''})
 const total=s.weights.reduce((a,b)=>a+b,0)
 const valid=/^[1-9]\d*$/.test(s.rank)&&Number.isSafeInteger(+s.rank)
 const list=groups.map((g,i)=>{
 const p=purity(g.rows,s.prefs)
 const values=[p.interest,Math.max(0,100-g.hours*10),Math.max(0,100-g.fee/100)]
 const reason=!s.chem?'缺少化学':s.budget!==''&&!/^\d+$/.test(s.budget)?'请填写预算':s.budget!==''&&g.fee>+s.budget?'超预算':''
 const change=radar(g.rows,s.same)
 const evidence=g.rows.map(([m,a,b,c])=>m+' '+(a??'?')+' → '+(b??'?')+' 人 · '+c)
 const risk=p.parts.slice(2).map(x=>x.key+' '+(x.names||'无')+'（'+(x.seats??'?')+' 人）').join(' / ')
 return {...g,p,i,values,reason,change,evidence,risk,points:score(values,s.weights)}
 }).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||((b.points??-1)-(a.points??-1)))
 const current=list.find(g=>g.i===s.active)!
 const best=list.find(g=>!g.reason)
 const report=[best?(total?'优先查看 '+best.name+' · 匹配 '+(best.points??'待核实')+'，'+best.change:'权重全零，保留原序'):'无满足硬条件的组，请复核选科与预算',
 ...list.map(g=>'[A0'+(g.i+1)+'] '+g.name+' · '+(g.reason||'可比较')+' · 可接受计划 '+pct(g.p.ratio)+' · '+g.change+'。'+g.risk),
 ...list.filter(g=>g!== (best??list[0])).map(g=>{
 const a=best??list[0]
 return '取舍 · '+a.name+' vs '+g.name+'｜可接受计划 '+pct(a.p.ratio)+' vs '+pct(g.p.ratio)+'，年学费 '+a.fee+' vs '+g.fee+' 元，回家 '+a.hours+' vs '+g.hours+' 小时。'+(g.reason?'后者受限于'+g.reason:'结合课程方向选择。')}),
 '待核实 · 组内调剂范围包括哪些专业？实际校区和收费标准是否变化？缺少历史位次，无法判断录取机会。']
 const key=JSON.stringify({report,weights:s.weights,prefs:s.prefs,rows:list.map(g=>g.evidence)})
 async function explain(){
 show({key,text:'生成中…'})
 try{
 const r=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:key,signal:AbortSignal.timeout(16000)})
 const data=await r.json()
 if(!r.ok||!data.text)throw Error()
 show({key,text:'模型解读 · 请核对证据\n'+data.text})
 }catch{show({key,text:'模型未配置或不可用，已保留规则版。'})}
 }
 const nav=(page:number)=>{update({page});window.scrollTo(0,0)}
 const titles=['志愿工作台','同屏对比','志愿体检','职业体验','招生雷达']
 function evidence(g:typeof current){return <details><summary>证据 A0{g.i+1} · 查看计划与培养方案</summary>内部模拟表 · 河南本科普通批 · 主校区 · 物化 · 2025 → 2026 {g.evidence.map(v=><p key={v}>{v}</p>)}</details>}
 const [opened,open]=useState(-1)
 const embedded=location.pathname.includes('/zy/')
 const mobileRoot=embedded?'../index.html':'/mobile/www/index.html'
 const hasLibrary=embedded||import.meta.env.DEV
 const tabs=[0,4,1,3,2]
 const eligible=list.filter(g=>!g.reason)
 const [editing,edit]=useState(false)
 const [returnPage,remember]=useState(0)
 function visit(page:number,active=s.active){
   if(page===3)remember(s.page===3?returnPage:s.page)
   update({page,active})
   window.scrollTo(0,0)
 }
 return <><header><div className="shell">

 <b><Compass/>知愿 AI</b>
 <nav>{tabs.map(i=><button key={i} aria-current={s.page===i?'page':undefined} onClick={()=>visit(i)}>{titles[i]}</button>)}</nav>
 <div className="library"><small>模拟数据 · 仅供体验</small>
 {hasLibrary&&<a href={mobileRoot+'#/henan'}>{embedded?'← ':''}河南查组</a>}</div></div></header>
 <main><div className="heading"><div><small>河南　/　2026 本科普通批　/　{s.chem?'物理 + 化学':'物理（无化学）'}</small>
 <h1>{['专业组推荐','院校与课程对比','我的志愿体检报告','职业体验 · 猜薪资','招生变化雷达'][s.page]}</h1></div>
 {s.page===0?<button className="on" onClick={()=>visit(1)}>同屏对比 · {list.length} 组 →</button>:<button onClick={()=>visit(0)}>← 返回工作台</button>}</div>
 {s.page===0?<div className="gridbox">
 <button className="mobile" aria-expanded={editing} onClick={()=>edit(!editing)}>{editing?'收起条件':'调整档案与专业偏好'} · {eligible.length} 组符合</button>
 <aside className={editing?'open':''}><section>
 <h2>我的报考条件</h2>
 <label>位次<input type="number" value={s.rank} onChange={e=>update({rank:e.target.value})}/></label>{!valid&&<strong>请输入正整数</strong>}
 <label>年学费上限 / 元<input placeholder="不限" type="number" min="0" value={s.budget} onChange={e=>update({budget:e.target.value})}/></label>
 <label>已选化学<input type="checkbox" checked={s.chem} onChange={()=>update({chem:!s.chem})}/></label>
 <p>位次仅记录，暂无同口径位次数据。</p>
 <h2>专业接受度</h2>{Object.entries(s.prefs).map(([m,v])=><label key={m}>{m}<select value={v} onChange={e=>update({prefs:{...s.prefs,[m]:e.target.value}})}>{['首选','接受','排斥','未知'].map(x=><option key={x}>{x}</option>)}</select></label>)}
 
 </section></aside>
 <div className="results"><section className="strategy"><div className="line"><h2>你更看重什么？</h2><div>
 {['专业优先','就近省钱','全部置零'].map((t,i)=>{
 const weights=[[70,20,10],[10,50,40],[0,0,0]][i]
 return <button key={t} aria-pressed={weights.every((w,k)=>w===s.weights[k])} onClick={()=>update({weights})}>{t}</button>})}</div></div>
 <div className="sliders">{labels.map((t,i)=><div key={t}>{t}<b>{total?pct(s.weights[i]/total):'—'}</b><input aria-label={t} type="range" value={s.weights[i]} onChange={e=>update({weights:s.weights.map((w,k)=>k===i?+e.target.value:w)})}/></div>)}</div>
 {!total&&'请设置权重，当前保留原序。'}
  <details><summary>自定义滑杆 · 查看评分依据</summary>按计划加权，首选 100、接受 50、其余 0。交通和费用从 100 分每小时扣 10、每百元扣 1，最低 0。缺项跳过，剩余权重归一化。硬条件不符单列。</details></section>
 <div className="line caption"><h2 aria-live="polite">候选排序 <small>{eligible.length} / {list.length} 组符合条件</small></h2><button className="link" onClick={()=>visit(4)}>查看招生变化 ↗</button></div>
 {!eligible.length&&<p role="status">暂无符合条件的专业组，请检查选科与预算。下方保留受限原因。</p>}
 {list.map((g,k)=><section key={g.i} className={'candidate '+(g===current?'selected':'')}>
 <div className="line"><h2><em>{g.reason?'–':'0'+(k+1)}</em>{g.name} {g===current&&<small>当前</small>}</h2>
 <b className={g.reason?'warning':'points'}>{g.reason|| (g.points==null?'未评分':g.points+' 分')}</b></div>
 <div className="facts"><span>可接受计划 <b>{pct(g.p.ratio)}</b></span><span>专业 <b>{g.p.count}/{g.rows.length}</b></span><span>学费 <b>{g.fee}</b> 元/年</span><span>回家 <b>{g.hours}</b> 小时</span></div>
 <div className="bar">{g.p.parts.map(x=><i key={x.key} style={{width:pct(g.p.total?(x.seats??0)/g.p.total:0)}}/>)}</div>
 <div className="legend">{g.p.parts.map(x=><span key={x.key} title={x.names}>{x.key} {x.seats??'待核实'}</span>)}</div>
 {g.p.parts.filter(x=>['排斥','未知'].includes(x.key)&&x.n>0).map(x=><strong key={x.key}>{x.key} · {x.names}　</strong>)}
 <div className="line actions"><button className="link" aria-expanded={opened===g.i} onClick={()=>open(opened===g.i?-1:g.i)}>{opened===g.i?'收起明细 ↑':'计划与评分明细 ↓'}</button><div>
 {g!==current&&<button onClick={()=>update({active:g.i})}>选为当前</button>}
 <button onClick={()=>visit(3,g.i)}>探索职业 <ArrowUpRight size={14}/></button></div></div>
 {opened===g.i&&<article>可接受计划 {g.p.seats??'?'}/{g.p.total??'?'} 人 · {labels.map((l,i)=>l+' '+(g.values[i]?.toFixed(0)??'—')).join(' / ')}<p>{g.change}</p>{evidence(g)}</article>}
 </section>)}
 <p>首选与接受计入可接受计划。占比仅反映计划构成，不能推算调剂或录取概率。</p></div></div>
 :s.page===4?<section><h2>2025 → 2026 · 专业计划变动</h2>
 <label>模拟两年批次、选科及校区一致<input type="checkbox" checked={s.same} onChange={()=>update({same:!s.same})}/></label>
 {list.map(g=><article key={g.i}><div className="line"><h2>{g.name}</h2><b>{g.change.split(' · ')[0]}</b></div>
 {g.rows.map(([name,a,b])=><div className="delta" key={name}><span>{name}</span><span>{a??'—'} → {b??'—'} 人</span><b>{!s.same||a==null||b==null?'待核实':a===b?'持平':a===0?'新增':b===0?'无计划':(b>a?'+':'')+(b-a)+' 人'}</b></div>)}{evidence(g)}</article>)}
 <button className="on" onClick={()=>visit(1)}>比较院校与课程 →</button></section>
 :s.page===1?<section><label>仅看差异<input type="checkbox" checked={s.diff} onChange={()=>update({diff:!s.diff})}/></label>
 <div className="matrix" style={{overflowX:'auto'}}><table><tbody>{['候选','校区','年学费 / 元','回家 / 小时','计划纯净度','风险','变化',...Object.keys(s.prefs)].map((t,i)=>{
 const cells=list.map(g=>[g.name+' '+g.reason,'主校区',g.fee,g.hours,pct(g.p.ratio),g.risk,g.change][i]??g.rows.find(r=>r[0]===t)?.[3]??'未开设')
 return s.diff&&new Set(cells).size===1?null:<tr key={t}><th>{t}</th>{cells.map((v,k)=><td key={k}>{v}</td>)}</tr>})}</tbody></table></div>
 {report.slice(1+list.length,-1).map(v=><p key={v}>{v}</p>)}<button className="on" onClick={()=>nav(2)}>查看体检报告 →</button></section>
 :s.page===2?<section><h2>规则版 · {valid?'位次 '+s.rank:'位次待补充'}</h2>{['推荐摘要','各组风险','方案取舍','向学校核实'].map((title,i)=><article key={title}><h2>{title}</h2>{[report.slice(0,1),report.slice(1,1+list.length),report.slice(1+list.length,-1),report.slice(-1)][i].map(v=><p key={v}>{v}</p>)}</article>)}{list.map(g=><div key={g.i}>{evidence(g)}</div>)}
 {location.pathname.includes("/zy/")?<p>离线版 · 仅提供规则解读</p>:<><button className="on" disabled={ai.key===key&&ai.text==='生成中…'} onClick={explain}>请求 AI 解读</button> 仅发送偏好与模拟候选材料</>}
 <p style={{whiteSpace:'pre-wrap'}}>{ai.key===key&&ai.text}</p></section>
 :<>{hasLibrary&&<a className="cases" href={mobileRoot+'#/cases'}>查看郑大毕业生薪资个案 · 个人年薪与下方模拟月薪分开展示 ↗</a>}<Career back={()=>nav(returnPage)} stars={s.stars} toggle={t=>update({stars:s.stars.includes(t)?s.stars.filter(x=>x!==t):[...s.stars,t]})}/></>}
 <footer>当前候选　{current.name}　　 关注岗位　{s.stars.join('、')||'暂无'}</footer></main></>
}
createRoot(document.getElementById('root')!).render(<App/>)
