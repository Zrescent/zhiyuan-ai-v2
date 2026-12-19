// Only copy decision inputs; the original profile, free text and saved plans stay in the host.
(()=>{
 const read=k=>JSON.parse(localStorage.getItem(k)||'{}')||{}
 const p=read('gkzy.profile.v1')
 const draft=location.search.includes('source=intent')?JSON.parse(sessionStorage.getItem('zy.intent.'+p.updatedAt)||'{}'):{}
 const six=read('zy.six')
 const profile={}
 for(const k of ['province','year','category','score','rank','subjects','regions','intendedMajors','exclude','intentWeights']){
   const value=draft[k]??p[k]
   if(value!==undefined)profile[k]=value
 }
 const [school,major,city]=(profile.intentWeights||[5,5,5]).map(v=>v*10)
 profile.weights=six.weights||{school,major,city,salary:50,stability:50,cost:50}
 profile.choices=six.choices||{}
 profile.preferences=read('zy.explore.profile').preferences||{}
 localStorage.setItem('zy.explore.profile',JSON.stringify(profile))
 localStorage.setItem('gkzy.compare.weights.v1',JSON.stringify(profile.weights))
})()
