export function score(values:(number|null)[],weights:number[]){
 const used=weights.map((w,i)=>Number.isFinite(values[i])&&w>0?w:0)
 const total=used.reduce((a,b)=>a+b,0)
 return total?Math.round(used.reduce((s,w,i)=>s+w*(values[i]??0),0)/total):null
}
export function common(values:(number|null)[][],weights:number[]){
 const total=weights.reduce((s,w)=>s+w,0)
 const used=weights.map((w,i)=>values.length&&values.every(v=>Number.isFinite(v[i]))?w:0)
 const sum=used.reduce((s,w)=>s+w,0),coverage=total?sum/total:0
 const effective=used.map(w=>sum?w/sum:0)
 return {coverage,effective,points:values.map(v=>coverage<.6?null:effective.reduce((s,w,i)=>w?s+w*v[i]!:s,0))}
}
