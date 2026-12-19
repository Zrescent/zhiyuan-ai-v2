(function(root){
 const labels=['院校','专业','地区']
 function evaluate(rows,p,old){
  const ex=p.exclude||{}, matches=new Map(),hit=(arr=[],text)=>arr.filter(v=>String(text||'').includes(v))
  const weights=p.intentWeights||labels.map(t=>p.priority===t+'优先'?3:1)
  const a=rows.filter(r=>{
   const area=HNsearch.area(r),major=old?r[9]:''
   if(ex.regions?.includes(area)||hit(ex.majors,major).length||hit(ex.keywords,r[2]+' '+major).length)return false
   const sets=[hit(p.schools,r[2]),hit(p.intendedMajors,major),p.regions?.includes(area)?[area]:[]]
   if(p.onlyRegion&&p.regions?.length&&!sets[2].length)return false
   if(p.onlySchool&&p.schools?.length&&!sets[0].length)return false
   if(p.onlyMajor&&old&&p.intendedMajors?.length&&!sets[1].length)return false
   const factor=Math.max(0,...sets[1].map(m=>({首选:1,接受:.5,未知:0,排斥:0,勉强:0}[p.likes?.[m]]??1)))
   if(p.onlyMajor&&old&&!factor)return false
   const score=sets.reduce((s,x,i)=>s+(x.length?weights[i]*(i===1?factor:1):0),0)
   const risks=sets[1].filter(m=>p.likes?.[m]==='排斥')
   sets[1]=sets[1].filter(m=>!['勉强','排斥','未知'].includes(p.likes?.[m]))
   matches.set(r,{score,risks,tags:sets.flat(),why:sets.flatMap((x,i)=>x.length?[labels[i]+' +'+weights[i]*(i===1?factor:1)]:[])})
   return true
  })
  return {a,matches}
 }
 root.intentEvaluate=evaluate
})(globalThis)
