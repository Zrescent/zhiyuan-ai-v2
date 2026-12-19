import {jobs} from '../../data/career'
import {useState} from 'react'
export function Career({back,stars,toggle}:{back:()=>void,stars:string[],toggle:(s:string)=>void}){
 const [i,set]=useState(0),[guess,pick]=useState(0)
 const j=jobs[i]
 return <section><h2>职业资料库</h2>{jobs.map((x,k)=><button key={k} className={k===i?'on':''} onClick={()=>{set(k);pick(0)}}>{x.title}</button>)}
 <h2>{j.mock?'模拟题 · ':''}{j.title} 的月薪中位数是多少？</h2>
 <p>{j.major} → {j.task}</p><p>{j.scope}</p>
 {j.options.map(n=><button className={guess===n?'on':''} key={n} onClick={()=>pick(n)}>{n} 元</button>)}
 {!!guess&&<article>{guess===j.median?'猜对了':'再看样本'} · {j.median} 元/月 <p>{j.scope} · 来源 {j.source}</p></article>}
 <p>{j.quote||'暂无授权访谈'}</p><button className="on" onClick={()=>toggle(j.title)}>{stars.includes(j.title)?'取消关注':'＋ 关注岗位'}</button><button onClick={back}>返回原候选 →</button></section>
}
