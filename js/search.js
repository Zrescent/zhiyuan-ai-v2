(function(root){
 const regions='北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆 香港 澳门 台湾'.split(' ')
 const area=r=>regions.find(x=>r[8]?.startsWith(x))||'其他'
 const eligible=(req,subjects)=>req==='不限'||!!req&&req.split(/且|\+/).every(v=>subjects.some(x=>x===v||x[0]===v))
 function select(rows,f,p,old){
 const q=f.q.trim(),a=+f.min,b=+f.max
 return rows.filter(r=>{
 if(f.area&&area(r)!==f.area)return false
 if(f.req&&r[4]!==f.req)return false
 if(f.fit&&!eligible(r[4],p?.subjects||[]))return false
 if((a||b)&&!(+r[7]>0&&+r[7]>=a&&(!b||+r[7]<=b)))return false
 if(old&&f.major&&!r[9].includes(f.major.trim()))return false
 return [1,2,3,...(old?[9]:[])].some(i=>r[i]?.includes(q))
 })
 }
 root.HNsearch={area,eligible,select}
})(globalThis)
