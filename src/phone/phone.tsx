import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Compass,Scale,Radar,BriefcaseBusiness,ClipboardCheck} from 'lucide-react'
import {base,names,presets,rank,pct,trade,validate,type Group,type Profile} from './logic'
import {attitudes} from '../features/admission/math'
import {Careers} from './Careers'
import './phone.css'

const sections=['候选','雷达','对比','职业','体检']
const icons=[Compass,Radar,Scale,BriefcaseBusiness,ClipboardCheck]
const order=['首选','接受','勉强','排斥','未知']
const colors=['#2760dc','#139b86','#dba43d','#d76852','#b4c1d3']
const defaults={...base,tab:0,from:0,same:true,ids:['A01','A03'],stars:[] as string[],draft:null as Profile|null,previous:null as number[]|null,filter:'全部',focus:'A01',sentence:''}
type State=typeof defaults
function initial():State{
 let old
 try{old=JSON.parse(sessionStorage.getItem('zy1')||'null')}catch{}
 const s={...defaults,...old}
 if(!old){
 try{
 const p=JSON.parse(localStorage.getItem('gkzy.profile.v1')||'null')
 if(p){s.rank=String(p.rank||'');s.chem=p.subjects?.includes('化学')??true}
 }catch{}
 }
 const tab=Number(new URLSearchParams(location.search).get('tab'))
 if(location.search&&sections[tab])s.tab=tab
 return s
}
function evidence(g:Group){
 return <details><summary>证据 {g.id} · 模拟计划与课程</summary>
 河南本科普通批 · 主校区 · 普通培养 · 物理+化学<br/>{g.comparable?g.ref.mapping:'跨年映射待核验'} · 2025 → 2026
 {g.rows.map(([m,a,b,c])=><p key={m}>{m}　{a??'未知'} → {b??'未知'} 人<br/>{c||'课程待核实'}</p>)}
 学费 {g.fee} 元/年 · 单程 {g.hours} 小时</details>
}
function Compare({cols,s,patch}:{cols:Group[],s:State,patch:(x:Partial<State>)=>void}){
 if(cols.length<2)return <section>请至少选择两组再比较。</section>
 const [a,b]=cols
 const data:[string,(g:Group)=>string,boolean][]=[
 ['条件',g=>g.reason||'符合',true],['可接受',g=>(g.m.seats??'—')+'/'+(g.m.total??'—')+' 人',true],
 ['风险',g=>g.risk,true],['计划变化',g=>g.change,true],['年学费',g=>g.fee+' 元',!!s.weights[2]],['单程',g=>g.hours+' 小时',!!s.weights[1]],
 ...Object.keys(s.prefs).map((m):[string,(g:Group)=>string,boolean]=>[m,g=>g.rows.find(r=>r[0]===m)?.[3]||'未知',s.prefs[m]==='首选'||s.prefs[m]==='接受'])]
 const visible=data.filter(([,fn,care])=>s.filter==='全部'||(s.filter==='差异'?new Set(cols.map(fn)).size>1:care))
 return <><section><b>以 {a.name} 为基准</b>{cols.slice(1).map(g=><p key={g.id}>{trade(a,g)}</p>)}<a href="#fees">核对费用和路程 ↓</a></section>
 <div className="row">{['全部','差异','关心项'].map(f=><button key={f} aria-pressed={f===s.filter} onClick={()=>patch({filter:f})}>{f}</button>)}</div>
 {!visible.length?<button onClick={()=>patch({filter:'全部'})}>没有差异，恢复全部</button>:<div className="scroll"><table><thead><tr><th>指标</th>{cols.map(g=><th key={g.id}>{g.name}</th>)}</tr></thead><tbody>{visible.map(([t,fn])=><tr key={t} id={t==='年学费'?'fees':undefined}><th>{t}</th>{cols.map(g=><td key={g.id}>{fn(g)}</td>)}</tr>)}</tbody></table></div>}
 {cols.map(g=><section key={g.id}>{evidence(g)}</section>)}</>
}
const questions=['这个组内的调剂范围是什么？','收费和实际校区是否有变化？']
async function ask(payload:object,signal:AbortSignal){
 const r=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify(payload)})
 if(!r.ok)throw Error()
 return JSON.parse((await r.json()).text)
}
function Report({ok,rows,edit}:{ok:Group[],rows:Group[],edit:()=>void}){
 const [msg,set]=useState(''),[ai,result]=useState<{benefit:string,cost:string,evidenceIds:string[]}[]>([])
 const facts=Object.fromEntries(ok.map(g=>[g.id,[g.name+' 年学费 '+g.fee+' 元',g.name+' 单程 '+g.hours+' 小时',g.name+' 可接受计划 '+pct(g.m.ratio),g.name+' '+g.risk,g.name+' '+g.change]]))
 const [controller]=useState(()=>new AbortController())
 useEffect(()=>()=>controller.abort(),[controller])
 async function run(){
 set('生成中…');result([])
 try{
 const response=await ask({mode:'phone',facts,questions},AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]))
 if(!validate(response,facts,questions))throw Error()
 result(response.tradeoffs);set('AI 建议追问 · '+response.nextQuestion)
 }catch{set('模型不可用或依据不足，保留规则版。可重试。')}
 }
 return <><section><small>规则版 · {ok.length} 组符合条件</small><h2>{!ok.length?'先检查选科和预算':ok.length===1?'只有一组符合，暂不比较':ok[0].points==null?'权重不足，暂不排名':'优先核对 '+ok[0].name}</h2>
 {ok.slice(1).map(g=><p key={g.id}>{trade(ok[0],g)} <a href={'#'+g.id}>{ok[0].id} / {g.id}</a></p>)}
 <button onClick={edit}>修改档案</button></section>
 {rows.map(g=><section id={g.id} key={g.id}><b>{g.name} · {g.reason||pct(g.m.ratio)+' 可接受'}</b><p>{g.risk}</p><p>{g.change}</p>{evidence(g)}</section>)}
 <section><h2>下一步问招生老师</h2>{questions.map(q=><p key={q}>{q}</p>)}
 {ok.length>=2&&<button className="primary" disabled={msg==='生成中…'} onClick={run}>请求 AI 解读</button>}
 <p role="status">{msg}</p>{ai.map(t=><article key={t.benefit+t.cost}>{t.benefit}；{t.cost} {t.evidenceIds.map(id=><a key={id} href={'#'+id}>{id} </a>)}</article>)}</section></>
}
function App(){
 const [s,set]=useState(initial)
 const patch=(x:Partial<State>)=>set(v=>({...v,...x}))
 const go=(tab:number,x:Partial<State>={})=>{patch({tab,...(tab===3&&s.tab!==3?{from:s.tab}:{}),...x});window.scrollTo(0,0)}
 useEffect(()=>{sessionStorage.setItem('zy1',JSON.stringify(s));if(location.search)history.replaceState(null,'',location.pathname)},[s])
 const {rows,ok,bad,coverage,effective}=rank(s,s.same)
 const d=s.draft
 const draft=(x:Partial<Profile>)=>patch({draft:{...d!,...x}})
 const start=()=>go(0,{draft:s.draft||{budget:s.budget,rank:s.rank,chem:s.chem,prefs:{...s.prefs},weights:s.weights}})
 const [hint,suggest]=useState('')
 const before=s.previous&&rank({...s,weights:s.previous},s.same)
 const cols=s.ids.map(id=>rows.find(g=>g.id===id)!).filter(Boolean)
 const number=(v:string,zero=false)=>v===''||(/^\d+$/.test(v)&&Number.isSafeInteger(+v)&&(zero||+v>0))
 const valid=d&&number(d.rank)&&number(d.budget,true)
 const propose=async()=>{
 const str=s.sentence
 suggest('正在提取…')
 try{
 const obj=await ask({mode:'intent',sentence:str},AbortSignal.timeout(14000))
 if(!Number.isSafeInteger(obj.budget)||obj.budget<0||!str.includes(String(obj.budget))||!['就近省钱','专业优先'].includes(obj.strategy))throw Error()
 suggest(str+' → 预算 '+(d?.budget||'不限')+' 改为 '+obj.budget+' 元，权重 '+d?.weights.join('/')+' 改为 '+obj.strategy+'。确认保存才生效。')
 set(v=>v.draft===d&&v.sentence===str?{...v,draft:{...d!,budget:String(obj.budget),weights:presets[obj.strategy==='专业优先'?0:1]}}:v)
 }catch{suggest('未获取可核验建议。请手动指定预算与偏好。')}
 }
 function card(g:Group){
 const {m}=g
 return <section key={g.id} className={s.focus===g.id?'focus':''}>
 <div className="between"><h2>{g.points!=null?(ok.findIndex(t=>t.points===g.points)+1)+'. ':''}{g.name}</h2><b className="points">{g.reason||(g.points==null?'未排名':Math.round(g.points)+' 分')}</b></div>
 <p>{g.fee} 元/年　单程 {g.hours} 小时</p>
 <div className="metrics"><div>可接受专业<b>{m.count} / {m.size} 个</b></div><div>可接受计划<b>{m.error||m.seats+' / '+m.total+' 人'}</b></div><div>计划占比<b>{pct(m.ratio)}</b></div></div>
 <div className="bar">{order.map((t,i)=><i key={t} style={{background:colors[i],width:m.total?pct(m.parts.find(x=>x.key===t)!.seats!/m.total):'0%'}}/>)}</div>
 <div className="legend">{order.map((t,i)=>{const part=m.parts.find(x=>x.key===t)!;return <span key={t}><i style={{background:colors[i]}}/>{t} {part.seats??'—'}人</span>})}</div>
 <p className="risk">{g.risk}</p>
 <details><summary>专业态度与得分明细</summary>
 {g.rows.filter(r=>r[2]!==0).map(([name,,n])=><label key={name}>{name} · {n??'未知'}人<select value={s.prefs[name]||'未知'} onChange={e=>patch({prefs:{...s.prefs,[name]:e.target.value},previous:null})}>{order.map(t=><option key={t}>{t}</option>)}</select></label>)}
 {m.parts.filter(t=>t.n).map(t=><p key={t.key}>{t.key} · {t.names} · {t.n} 个专业 · {m.total?pct(t.seats!/m.total):'未知'}</p>)}
 {g.points!=null&&names.map((n,i)=><p key={n}>{n} · {[pct(m.ratio),g.hours+'小时',g.fee+'元'][i]} → {g.values[i]?.toFixed(1)} × {pct(effective[i])} = {((g.values[i]??0)*effective[i]).toFixed(2)}</p>)}
 首选按100分、接受50分，其余0分，按名额加权。交通每小时扣10分，学费每百元扣1分。</details>
 {evidence(g)}
 <div className="row"><button onClick={()=>go(3,{focus:g.id})}>探索职业</button><button aria-pressed={s.ids.includes(g.id)} onClick={()=>patch({ids:s.ids.includes(g.id)?s.ids.filter(x=>x!==g.id):[...s.ids,g.id].slice(0,4)})}>{s.ids.includes(g.id)?'已选对比':'加入对比'}</button></div>
 </section>
 }
 return <><header><a href="../index.html#/henan">← 河南查组</a><a href="../index.html#/intent">意愿分析</a><small>模拟数据 · 非录取预测</small></header>
 <main><h1>{['我的专业组','招生变化雷达','院校同屏对比','职业体验','志愿体检'][s.tab]}</h1>
 {s.tab===0&&<>{d?<section>
 <h2>调整模拟档案</h2><p>位次不参与排名。缺少院校层次、升学与就业数据。</p>
 <input placeholder="我想离家近，学费不超过6000" value={s.sentence} onChange={e=>{patch({sentence:e.target.value});suggest('')}}/>
 <button onClick={propose} disabled={!s.sentence||hint==='正在提取…'}>提取建议</button><p>{hint}</p>
 <label>全省位次<input inputMode="numeric" value={d.rank} onChange={e=>draft({rank:e.target.value})}/></label>
 <label>年学费上限（元）<input inputMode="numeric" placeholder="不限" value={d.budget} onChange={e=>draft({budget:e.target.value})}/></label>
 <label>已选化学<input type="checkbox" checked={d.chem} onChange={()=>draft({chem:!d.chem})}/></label>
 {Object.entries(d.prefs).map(([m,v])=><label key={m}>{m}<select value={v} onChange={e=>draft({prefs:{...d.prefs,[m]:e.target.value}})}>{order.map(t=><option key={t}>{t}</option>)}</select></label>)}
 <p>{valid?'确认后有 '+rank(d,s.same).ok.length+' 组符合条件':'位次必须为正整数，预算为非负整数，均可留空'}</p>
 <button onClick={()=>{patch({draft:null});suggest('')}}>取消</button>
 <button className="primary" disabled={!valid} onClick={()=>{patch({...d,draft:null,previous:null});suggest('')}}>确认保存</button>
 </section>:<><section className="hero"><small>预算 {s.budget===''?'不限':s.budget+' 元/年'}　{s.chem?'含化学':'无化学'}</small>
 <h2>{ok.length} / {rows.length} 组符合条件</h2><button onClick={start}>调整模拟档案</button></section>
 <section><h2>排序策略</h2>
 {presets.map((w,i)=><button key={i} aria-pressed={s.weights.join()===w.join()} onClick={()=>patch({weights:w,previous:s.weights})}>{['专业优先','就近省钱','全部置零'][i]}</button>)}
 {names.map((n,i)=><label key={n}>{n}<input type="range" aria-label={n} value={s.weights[i]} onChange={e=>patch({weights:s.weights.map((w,k)=>i===k?+e.target.value:w),previous:null})}/>{pct(effective[i])}</label>)}
 <p>共同数据覆盖 {pct(coverage)}。{!s.weights.some(Boolean)?'权重为零，保留原序':coverage<.6?'不足60%，只展示事实':'仅首选与接受计入可接受计划，不能推算调剂概率。'}</p>
 {before&&<div className="note">{[before.ok,ok].map((a,i)=><p key={i}>{i?'现在':'原来'} · {a.map(g=>g.id).join(' → ')||'无'}</p>)}
 {ok[0]&&coverage>=.6&&before.coverage>=.6&&'当前首位贡献变化最大的是'+names[[0,1,2].sort((a,b)=>Math.abs((effective[b]-before.effective[b])*(ok[0].values[b]||0))-Math.abs((effective[a]-before.effective[a])*(ok[0].values[a]||0)))[0]]}
 <button onClick={()=>patch({weights:s.previous!,previous:null})}>还原</button></div>}</section>
 {ok.map(card)}{!!bad.length&&<h2>受限与待核验</h2>}{bad.map(card)}
 <button className="primary" onClick={()=>go(2)}>对比已选 {s.ids.length} 组</button></>}</>}
 {s.tab===1&&<><section><label>模拟跨年口径一致<input type="checkbox" checked={s.same} onChange={()=>patch({same:!s.same})}/></label><small>2025 → 2026 · 对照映射、批次、科类、校区与培养模式。扩招不保证录取。</small></section>
 {rows.map(g=><section key={g.id}><h2>{g.name}</h2><p>{g.change}</p>
 {g.comparable&&['首选','排斥'].map(t=>{const ds=g.diffs.filter(x=>s.prefs[x.name]===t);return <span key={t}>{t}净变化 {ds.some(x=>x.delta==null)?'未知':ds.reduce((a,x)=>a+x.delta!,0)+' 人'}　</span>})}
 {g.diffs.slice().sort((a,b)=>Number(s.prefs[b.name]==='首选')-Number(s.prefs[a.name]==='首选')).map(x=><article key={x.name}><b>{x.name} · {s.prefs[x.name]}</b><p>{x.a??'—'} → {x.b??'—'} 人　{x.label} {x.delta?Math.abs(x.delta)+' 人':''} {x.rate!=null?'('+x.rate.toFixed(1)+'%)':''}</p></article>)}{evidence(g)}</section>)}</>}
 {s.tab===2&&<><section>选择 2 至 4 组 · 样例共三组<div className="row">{rows.map(g=><button key={g.id} aria-pressed={s.ids.includes(g.id)} onClick={()=>patch({ids:s.ids.includes(g.id)?s.ids.filter(i=>i!==g.id):s.ids.concat(g.id)})}>{g.id}</button>)}</div></section><Compare cols={cols} patch={patch} s={s}/><button onClick={()=>go(3)}>探索职业</button></>}
 {s.tab===3&&<Careers stars={s.stars} toggle={t=>patch({stars:s.stars.includes(t)?s.stars.filter(v=>v!==t):s.stars.concat(t)})} back={()=>go(s.from)}/>}
 {s.tab===4&&<Report rows={rows} ok={ok} edit={start}/>}
 <p>当前候选 · {s.focus}　关注岗位 · {s.stars.join('、')||'暂无'}</p></main>
 <nav>{sections.map((name,i)=>{const Icon=icons[i];return <button key={name} aria-pressed={s.tab===i} onClick={()=>go(i)}><Icon size={19}/>{name}</button>})}</nav></>
}
createRoot(document.getElementById('root')!).render(<App/>)
