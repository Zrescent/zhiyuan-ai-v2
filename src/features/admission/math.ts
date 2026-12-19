import type {Major} from '../../data/admission/index'
export const attitudes=['首选','接受','排斥','未知','勉强']
export function purity(rows:Major[],prefs:Record<string,string>){
 const unique=new Map(rows.map(r=>[r[0],r]))
 const active=[...unique.values()].filter(r=>r[2]!==0)
 const error=unique.size!==rows.length?'记录重复':active.some(r=>r[2]==null||!Number.isInteger(r[2])||r[2]!<0)?'缺少有效人数':!active.length?'无当年计划':''
 const sum=(a:Major[])=>a.reduce((s,r)=>s+(r[2]??0),0)
 const total=error?null:sum(active)
 const parts=attitudes.map(key=>{
 const list=active.filter(([m])=>(attitudes.includes(prefs[m])?prefs[m]:'未知')===key)
 return {key,n:list.length,seats:error?null:sum(list),names:list.map(r=>r[0]).join('、')}})
 const count=parts[0].n+parts[1].n,seats=error?null:parts[0].seats!+parts[1].seats!
 return {parts,error,size:active.length,count,total,seats,ratio:total?seats!/total:null,interest:total?(seats!+parts[0].seats!)*50/total:null}
}
export function changes(rows:Major[],same:boolean){
 const valid=same&&new Set(rows.map(r=>r[0])).size===rows.length
 return rows.map(([name,a,b])=>{
 const delta=valid&&a!=null&&b!=null?b-a:null
 return {name,a,b,delta,rate:delta==null||!a?null:100*delta/a,
 label:delta==null?'待核实':!delta?'持平':!a?'新增':!b?'停招':delta>0?'增加':'减少'}
 })
}
export function radar(rows:Major[],same:boolean){
 const diffs=changes(rows,same)
 if(!same||!rows.length||diffs.some(d=>d.delta==null))return '条件不一致或缺数，无法直接比较'
 const delta=diffs.reduce((s,r)=>s+r.delta!,0)
 return (delta>0?'扩招 +'+delta:delta<0?'缩招 '+delta:'总量持平')+' · '+(diffs.filter(d=>d.delta).map(d=>d.name+d.label+Math.abs(d.delta!)+'人').join(' / ')||'组内不变')
}
