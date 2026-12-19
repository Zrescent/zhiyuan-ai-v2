import {useState,useMemo} from 'react'
import Panel from './group-purity/GroupPurityPanel'
import {GROUP_DATA_BY_SUBJECT as groups} from './group-purity/data'
import type {RawGroup} from './group-purity/types'

export default function Purity(){
 const [query,setQuery]=useState('')
 const [profile]=useState(()=>JSON.parse(localStorage.getItem('gkzy.profile.v1')||'{}')||{})
 const likes=profile.likes||{}
 const pick=(tag:string)=>Object.keys(likes).filter(k=>likes[k]===tag)
 const reject=[...new Set<string>([...pick('排斥'),...(profile.exclude?.majors||[])])]
 const want=pick('首选').filter(k=>!reject.includes(k))
 const acceptable=pick('接受').filter(k=>!reject.includes(k))
 const has=want.length+acceptable.length+reject.length>0
 const data=useMemo(()=>{
  const filter=(rows:RawGroup[])=>rows.filter(r=>[r.college_name,r.college_code].some(v=>String(v).includes(query.trim())))
  return {physics:filter(groups.physics),history:filter(groups.history)}
 },[query])
 return <>
 <section className="px-4 pb-3 text-sm">
 <p>{has?'已读取首选、接受和排斥项，勉强与未知项未标注':'当前使用示例偏好，可在下方修改'}。本页调整不覆盖档案。</p>
 <input id="college" type="search" className="w-full my-2 rounded-xl border border-slate-500 p-3" placeholder="输入院校名称或代码" value={query} onChange={e=>setQuery(e.target.value)}/>
 <p className="text-xs text-slate-300">物理 {data.physics.length} 组 · 历史 {data.history.length} 组 · 各展示前 60 组</p>
 </section>
 <Panel data={data} subjectType={profile.category==='历史类'?'history':'physics'} initialPreferences={has?{want,acceptable,reject,unmatchedAsAcceptable:false}:undefined}/>
 </>
}
