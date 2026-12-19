import {groups} from '../data/admission/index.ts'
import {purity,changes,radar} from '../features/admission/math.ts'
import {common} from '../features/decision/score.ts'
export const base={rank:'',budget:'8000',chem:true,weights:[70,20,10],prefs:{软件工程:'首选',数据科学:'接受',自动化:'接受',材料工程:'排斥',智能制造:'未知'} as Record<string,string>}
export type Profile=typeof base
export const names=['专业','交通','费用']
export const presets=[[70,20,10],[10,50,40],[0,0,0]]
export const pct=(n:number|null)=>n==null?'未知':+(n*100).toFixed(1)+'%'
const scopes=['01','02','03'].map(code=>{
 const scope={province:'河南',batch:'本科普通批',category:'物理类',campus:'主校区',mode:'普通',require:'物理+化学'}
 return {id:'A'+code,prev:{...scope,year:2025},next:{...scope,year:2026},mapping:'模拟映射 '+code}
})
export function rank(p:Profile,same:boolean){
 const rows=groups.map((g,i)=>{
 const ref=scopes[i],{prev,next}=ref
 const comparable=!!(same&&ref.mapping&&next.year===prev.year+1&&Object.keys(prev).every(k=>k==='year'||prev[k as keyof typeof prev]===next[k as keyof typeof next]))
 const m=purity(g.rows,p.prefs)
 const values=[m.interest,g.hours==null?null:Math.max(0,100-10*g.hours),g.fee==null?null:Math.max(0,100-g.fee/100)]
 const reason=[!next.require||p.chem==null?'选科待核验':!p.chem?'缺化学':'',p.budget===''?'':g.fee==null?'学费待核验':g.fee>+p.budget?'超预算 '+(g.fee-+p.budget)+' 元':''].filter(Boolean).join('、')
 const risk=m.parts.filter(t=>!['首选','接受'].includes(t.key)&&t.n).map(t=>t.key+' '+t.names+'（'+(t.seats??'未知')+'人）').join('、')||'无排斥或待定专业'
 return {...g,ref,id:ref.id,m,values,reason,risk,comparable,change:radar(g.rows,comparable),diffs:changes(g.rows,comparable),points:null as number|null}
 })
 const ok=rows.filter(g=>!g.reason),bad=rows.filter(g=>g.reason)
 const {coverage,effective,points}=common(ok.map(g=>g.values),p.weights)
 ok.forEach((g,i)=>g.points=points[i])
 ok.sort((a,b)=>(b.points??0)-(a.points??0))
 return {rows,ok,bad,coverage,effective}
}
export type Group=ReturnType<typeof rank>['rows'][number]
export function trade(a:Group,b:Group){
 const fee=a.fee-b.fee,time=a.hours-b.hours
 return a.name+' 相比 '+b.name+'，年学费'+(fee?(fee>0?'多':'少')+Math.abs(fee)+'元':'相同')+'，单程'+(time?(time>0?'多':'少')+Math.abs(time)+'小时':'相同')+'。可接受计划 '+pct(a.m.ratio)+' 对 '+pct(b.m.ratio)+'。'
}
export function validate(answer:any,facts:Record<string,string[]>,questions:string[]){
 if(!Array.isArray(answer?.tradeoffs)||answer.tradeoffs.length!==2||!questions.includes(answer.nextQuestion))return false
 const seen=new Set()
 for(const t of answer.tradeoffs){
 if(!Array.isArray(t?.evidenceIds)||!t.evidenceIds.length||!t.evidenceIds.every((id:string)=>Object.hasOwn(facts,id)))return false
 const allowed=t.evidenceIds.flatMap((id:string)=>facts[id])
 if(!allowed.includes(t.benefit)||!allowed.includes(t.cost)||t.cost===t.benefit)return false
 seen.add([t.benefit,t.cost].sort().join('|'))
 }
 return seen.size===2
}
