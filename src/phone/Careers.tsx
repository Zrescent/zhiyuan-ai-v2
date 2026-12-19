import {useState} from 'react'
import {jobs} from '../data/career'
const tasks=[
 {id:'S01',deliver:'订单复现记录与测试用例',course:'软件测试、数据库',problem:'同一订单短时间提交两次。你先做什么？',options:['比对请求编号与订单日志','只把提交按钮变灰'],change:'客户补充：网络超时后会自动重试。',next:['仅检查正常下单','复测重试并确认只生成一单'],good:0},
 {id:'S02',deliver:'异常时间表与复测记录',course:'传感器、自动控制',problem:'传感器偶尔跳数，先怎么记录？',options:['只记最高值','记录时间、工况和连续读数'],change:'同事发现只在升温时异常。',next:['增加温度列，比较升温前后','只重测室温'],good:1}
]
export function Careers({stars,toggle,back}:{stars:string[],toggle:(t:string)=>void,back:()=>void}){
 const [i,choose]=useState(0),[n,pick]=useState(0),[sent,submit]=useState(false),[a,first]=useState(-1),[b,last]=useState(-1)
 const j=jobs[i],t=tasks[i],gap=n-j.median
 function reset(k:number){choose(k);pick(0);submit(false);first(-1);last(-1)}
 return <><div className="row">{tasks.map((task,k)=><button key={task.id} aria-pressed={i===k} onClick={()=>reset(k)}>{jobs[k].title}</button>)}</div>
 <section><small>{t.id} · 合成样本 · 人民币</small><h2>猜猜月薪中位数</h2><p>{j.scope}</p>
 <div className="row">{j.options.map(v=><button key={v} disabled={sent} aria-pressed={n===v} onClick={()=>pick(v)}>{v} 元</button>)}</div>
 {!sent?<button className="primary" disabled={!n} onClick={()=>submit(true)}>提交答案</button>:<div role="status" className="note"><b>{gap?'猜'+(gap>0?'高':'低')+Math.abs(gap)+'元':'猜对了'} · {j.median} 元/月</b><p>{j.source} · {j.scope}。仅用于练习，不能代表行业收入。</p>{j.task}<div><button onClick={()=>reset(i)}>重试</button><button onClick={()=>reset(1-i)}>换题</button></div></div>}</section>
 <section><small>职业资料库 · 合成练习</small><h2>{j.major} → {j.title}</h2><p>{j.task}</p><p>交付物 · {t.deliver}<br/>课程 · {t.course}</p>
 <button onClick={()=>toggle(j.title)}>{stars.includes(j.title)?'取消关注':'关注岗位'}</button>
 <h3>{t.problem}</h3>{t.options.map((v,k)=><button key={v} aria-pressed={a===k} onClick={()=>{first(k);last(-1)}}>{v}</button>)}
 {a>=0&&<><h3>{t.change}</h3>{t.next.map((v,k)=><button key={v} aria-pressed={b===k} onClick={()=>last(k)}>{v}</button>)}</>}
 {b>=0&&<p role="status" className="note">你选择了「{t.options[a]}」和「{t.next[b]}」。{a===t.good?'已收集复现依据。':'还需要'+t.options[t.good]+'。'}{b!==t.good?'已覆盖新增情况。':'遗漏了变化条件，请'+t.next[1-t.good]+'。'}</p>}</section>
 <button onClick={back}>返回原候选</button> <a href="../index.html#/cases">查看个人年薪个案 ↗</a></>
}
