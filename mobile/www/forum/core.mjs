export const tabs=['经验流','付费咨询','我的订单','专家认证'],sorts=['最新','最热','一手优先','高评价专家']
export const types={salary:'薪酬',workload:'工作强度',career_path:'晋升路径',industry_trend:'行业趋势',major_job_fit:'专业与岗位',other:'其他'}
export const init=()=>({experts:[],posts:[],orders:[],audit:[],rules:{platform_fee_rate:.2,min:1,max:2000,frequency:5,refund:'未接单全额退，接单后争议由平台裁定',blocked:[],private_words:[]}})
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const clean=x=>String(x??'').trim().normalize('NFKC')
const words=x=>[...new Set((Array.isArray(x)?x:clean(x).split(/[,，、;；\n]/)).map(clean).filter(Boolean))]
const value=x=>clean(x)||null
const positive=x=>{check(Number.isSafeInteger(+x)&&+x>0,'需正整数');return +x}
const money=x=>{check(/^\d+(\.\d{1,2})?$/.test(clean(x))&&Number.isSafeInteger(Math.round(+x*100)),'金额精确到分');return Math.round(+x*100)}
const missing=x=>Object.keys(x).filter(k=>x[k]==null)
const owner=(a,id)=>a.id===id
const certified=e=>e?.status==='approved'
const banned=/保证(录取|高薪)|包录取|保录取|百分百录取|一定高薪|稳赚/
const lead=/加微|加群|引流|私聊|私信|联系我|vx|微信|qq|扫码|https?:/i
const sensitive=/[\w.+-]+@[\w.-]+|\d[\d -]{6,}\d|[\u4e00-\u9fffA-Za-z]{2,}(股份|有限|公司|集团)|内部机密|客户名单|身份证|手机号|住址|实名|我叫|薪资单|商业秘密|https?:\/\/\S+/gi
const salary=/收入|报酬|薪酬|薪资|工资|年薪|月薪|底薪|[0-9]+\s*[万千元k]/i
const classify=t=>salary.test(t)?'salary':/加班|工时|强度|双休/.test(t)?'workload':/晋升|升职|职级/.test(t)?'career_path':/趋势|前景/.test(t)?'industry_trend':/专业|对口/.test(t)?'major_job_fit':'other'
const similar=(a,b)=>{
 const grams=s=>new Set([...s].map((_,i)=>s.slice(i,i+2)))
 const A=grams(a),B=grams(b)
 return [...A].filter(t=>B.has(t)).length/Math.max(A.size,B.size,1)>.78
}
function share(db,author,x,expert,deposit=false){
 const raw=[x.title,x.content,x.related_majors,x.related_colleges,x.related_industry,x.tags,x.boundary,x.salary_range].map(clean).join(' ')
 const plain=raw.replace(/[\s\p{P}\u200b-\u200d]/gu,'')
 const denied=banned.test(plain)||db.rules.blocked.some(t=>plain.includes(t))
 const redacted=new Set()
 const mask=(val,key)=>{
  let text=clean(val)
  for(const word of [...db.rules.private_words,...db.experts.map(e=>e.company),author.id].filter(t=>t&&t.length>=2))text=text.replaceAll(word,'[隐去]')
  text=text.replace(sensitive,'[隐去]')
  if(text!==clean(val))redacted.add(key)
  return text
 }
 const source=classify(raw),kind=source==='salary'?'salary':Object.hasOwn(types,x.info_type)?x.info_type:source
 const type=deposit?x.info_type:kind
 const salaryPost=kind==='salary'||type==='salary'
 const range=clean(x.salary_range)
 const m=range.match(/^(\d+(?:\.\d+)?)\s*[-~至—]\s*(\d+(?:\.\d+)?)\s*(万元|元)\s*\/(月|年)$/)
 const band=m&&+m[1]<+m[2]?range:null
 const text=(v,k)=>{
   const out=mask(v,k)
   if(!salaryPost&&!deposit)return out
   const safe=out.replace(/\d+(?:\.\d+)?\s*[万千元k]?/gi,'[区间见下]')
   if(out!==safe)redacted.add(k)
   return safe
 }
 const title=text(x.title,'title'),content=text(x.content,'content')
 check(title&&content,'标题及内容必填')
 const first=certified(expert)&&x.first_hand===true
 const duplicate=db.posts.some(p=>similar(p.content,content))
 const risk=lead.test(plain)||duplicate||!!expert?.risk_flag
 const pay=x.paywall_enabled===true
 if(pay&&x.consult_price_range!=null){
  const limits=x.consult_price_range
  check(Array.isArray(limits)&&limits.length===2&&money(limits[0])/100<=expert?.price&&expert?.price<=money(limits[1])/100,'报价不在期望区间')
 }
 if(pay)check(certified(expert)&&expert.price!=null,'需认证且有明确定价')
 const tags=k=>words(x[k]).map(t=>text(t,k))
 const post={post_id:'P'+(db.posts.length+1),author:author.id,author_role:author.role,author_display:certified(expert)?'认证从业者':'匿名用户',
 title:denied?'审核未通过':title,content:denied?'内容已拦截':content,related_majors:tags('related_majors'),related_colleges:tags('related_colleges'),related_industry:value(text(x.related_industry,'industry')),tags:tags('tags'),
 info_type:type,first_hand_level:first?'first_hand':x.retold===true?'second_hand':'unknown',salary_range:salaryPost?band:null,data_source:first?'认证专家亲历':x.retold===true?'转述':'来源未确认',
 paywall_enabled:pay,consult_price_range:pay?(x.consult_price_range?.map(Number)||[expert.price,expert.price]):null,boundary:value(text(x.boundary,'boundary')),
 moderation_status:denied?'rejected':'pending',moderation_reason:denied?'绝对化承诺或禁用词':risk?'重复内容、高频或引流风险，需人工复审':'待人工审核公开范围及隐私',
 privacy_check:{passed:false,detected:redacted.size>0,desensitized_fields:[...redacted]},risk_flag:risk,needs_range:salaryPost&&!band,likes:[],created:Date.now(),deposit}
 post.data_missing=missing(post)
 db.posts.push(post)
 return post
}
export function matches(db,x){
 const terms=words([x.topic,x.major,x.related_major_group,x.industry,x.job].filter(Boolean))
 return db.experts.filter(e=>certified(e)&&!e.risk_flag&&e.price>=db.rules.min&&e.price<=db.rules.max).map(e=>{
 const hit=[...new Set([...e.fields,e.job,e.industry])].filter(s=>terms.some(t=>t.includes(s)||s.includes(t)))
 const parts={领域:hit.length?45:0,认证:e.active?15:10,评分:Math.round((e.rating||0)*2),响应:Math.round((e.response_rate||0)*5),接单:Math.min(5,e.count||0),预算:value(x.budget)&&+x.budget>=e.price?10:0,时段:x.slot&&e.available_slots.includes(x.slot)?10:0}
 if(e.fields.some(t=>new RegExp(sensitive.source,'i').test(t)||t.includes(e.company)||lead.test(t)||banned.test(t)))return null
 const item={expert_id:e.expert_id,display_name:'认证从业者 '+e.expert_id,certification:e.active?'已核在职':'已认证',match_score:Object.values(parts).reduce((a,b)=>a+b,0),match_reason:'命中 '+(hit.join('、')||'无')+' · '+Object.entries(parts).map(([k,v])=>k+' +'+v).join(' / '),price:e.price,response_rate:e.response_rate,rating:e.rating,available_slots:e.available_slots,fields:e.fields}
 return {...item,data_missing:missing(item)}
 }).filter(Boolean).sort((a,b)=>Number(b.expert_id===x.expert_id)-Number(a.expert_id===x.expert_id)||b.match_score-a.match_score).slice(0,Math.min(20,Math.max(1,+x.top_n||5)))
}
export function execute(input,user,x={}){
 const db=structuredClone(input),{role,id}=user,admin=role==='platform'
 check(id&&['platform','expert','seeker'].includes(role),'角色无效')
 const action=x.action||'view',now=Date.now()
 const e=db.experts.find(t=>t.owner===id),target=db.experts.find(t=>t.expert_id===x.expert_id)
 const post=db.posts.find(p=>p.post_id===x.post_id)
 let order=db.orders.find(o=>o.order_id===x.order_id),created=null,reason=action
 const mine=order?.seeker_id===id,provider=e&&e.expert_id===order?.expert_id
 if(action==='rules'){
  check(admin,'限运营')
  const r={...db.rules}
  for(const k of ['platform_fee_rate','min','max','frequency'])if(x[k]!=null)r[k]=+x[k]
  check(r.platform_fee_rate>=0&&r.platform_fee_rate<=1&&r.min>0&&r.max>=r.min&&r.max<=1000000&&positive(r.frequency),'配置无效')
  for(const k of ['blocked','private_words'])if(k in x)r[k]=words(x[k])
  if('refund_before_accept' in x)r.refund_before_accept=x.refund_before_accept===true
  r.refund=r.refund_before_accept===false?'退款须平台处理':'未接单全额退，接单后争议由平台裁定'
  db.rules=r;reason='调整规则 '+[r.platform_fee_rate,r.min,r.max,r.frequency].join('/')
 }else if(action==='apply'){
  check(role==='expert'&&(!e||e.status==='rejected'),'仅可申请一次，驳回后可重填')
  const price=money(x.price)/100
  check(price>=db.rules.min&&price<=db.rules.max,'价格不在许可范围内')
  check(!x.available_slots||words(x.available_slots).length<=100,'可用时段过多')
  const info={owner:id,expert_id:e?.expert_id||'E'+(db.experts.length+1),company:value(x.company),industry:value(x.industry),job:value(x.job),years:value(x.years),fields:words(x.fields),available_slots:words(x.available_slots),price,status:'pending',rating:null,response_rate:null,count:0,risk_flag:false,active:false}
  if(e)Object.assign(e,info);else db.experts.push(info)
 }else if(action==='verify'){
  check(admin&&target&&value(x.reason),'需运营核验并填写依据')
  if(x.approve===true)check(target.company&&target.industry&&target.job&&target.years&&target.fields.length&&target.available_slots.length&&x.checked===true&&+target.years>=0,'资料缺失或未人工核验')
  if(x.approve===true)check([...target.fields,...target.available_slots].every(t=>!new RegExp(sensitive.source,'i').test(t)&&!t.includes(target.company)&&!lead.test(t)&&!banned.test(t)),'公开领域与时段含敏感内容')
  target.status=x.approve===true?'approved':'rejected';target.active=certified(target)&&x.active===true;target.risk_flag=false;reason=clean(x.reason)
 }else if(action==='publish'){
  check(role!=='platform'&&(role==='seeker'||certified(e)),'专家请先认证')
  created=share(db,user,x,e)
 }else if(action==='moderate'){
  check(admin&&post&&value(x.reason),'需人工审核理由')
  if(x.approve===true){
   check(post.moderation_status==='pending'&&!post.needs_range&&x.checked===true&&(!post.risk_flag||x.reviewed===true),'缺少薪酬区间、隐私确认或风险复核')
   post.privacy_check.passed=true;post.moderation_status='approved'
  }else{post.moderation_status='rejected';post.privacy_check.passed=false}
  post.moderation_reason='人工审核'+(x.approve===true?'通过':'驳回');reason=clean(x.reason)
 }else if(action==='like'){
  check(post?.moderation_status==='approved','内容不可用')
  if(!post.likes.includes(id))post.likes.push(id)
 }else if(action==='book'){
  check(role==='seeker'&&certified(target)&&!target.risk_flag&&target.owner!==id,'需要可接单认证专家')
  const price=target.price,cents=money(price),rate=db.rules.platform_fee_rate,fee=Math.round(cents*rate+1e-8)
  check(price>=db.rules.min&&price<=db.rules.max&&money(x.budget)>=cents,'预算不足或价格超限')
  check(value(x.topic)&&target.available_slots.includes(x.slot)&&['text','voice','video'].includes(x.consult_mode),'主题、时段或方式无效')
  const recent=db.orders.filter(o=>o.expert_id===target.expert_id&&now-o.created<3600000)
  check(!db.orders.some(o=>o.expert_id===target.expert_id&&o.slot===x.slot&&['待接单','进行中','争议中'].includes(o.consult_status)),'时段已被占用')
  const risk=recent.length+1>=db.rules.frequency
  target.risk_flag=risk
  order={order_id:'O'+(db.orders.length+1),seeker_id:id,expert_id:target.expert_id,topic:clean(x.topic),info_type:classify(clean(x.topic)),related_major_group:value(x.related_major_group),price,duration:positive(x.duration),consult_mode:x.consult_mode,slot:x.slot,platform_fee_rate:rate,platform_fee:fee/100,expert_income:(cents-fee)/100,payment_status:'待支付',consult_status:'待接单',refund_rule_applied:null,dispute_flag:false,risk_flag:risk,seeker_consent:x.consent===true,expert_consent:false,created:now,messages:[],settled:false}
  db.orders.push(order);reason=risk?'短期高频，等待人工复核':'按分取整，平台抽成 '+rate
 }else if(action==='release'){
  check(admin&&order?.risk_flag&&value(x.reason),'需要运营复核')
  order.risk_flag=false;db.experts.find(t=>t.expert_id===order.expert_id).risk_flag=false;reason=x.reason
 }else if(!['view','match'].includes(action)){
  check(order&&(mine||provider||admin)&&!order.risk_flag,'无权限或需复核')
  const status=order.consult_status
  if(action==='pay'&&mine&&order.payment_status==='待支付')order.payment_status='模拟托管'
  else if(action==='accept'&&provider&&certified(e)&&status==='待接单'&&order.payment_status==='模拟托管'){
   order.consult_status='进行中';order.expert_consent=x.consent===true;order.first_hand=x.first_hand===true;e.count++
  }else if(action==='message'&&(mine||provider)&&status==='进行中'&&value(x.text))order.messages.push({role,text:clean(x.text),time:now})
  else if(action==='dispute'&&(mine||provider)&&status==='进行中'){order.dispute_flag=true;order.consult_status='争议中'}
  else if((action==='refund'&&mine&&status==='待接单')||(action==='resolve'&&admin&&status==='争议中'&&x.refund===true&&value(x.reason))){
   if(action==='refund'&&db.rules.refund_before_accept===false&&order.payment_status==='模拟托管'){order.dispute_flag=true;order.consult_status='争议中';order.refund_rule_applied='待平台退款复核'}
   else {order.refund_rule_applied=status==='待接单'?'未接单全额退':'平台裁定全额退';order.payment_status=order.payment_status==='待支付'?'未扣款':'模拟已退';order.consult_status='已退款';order.dispute_flag=false;reason=x.reason||order.refund_rule_applied}
  }else if(action==='summary'&&provider&&status==='进行中'&&value(x.content)){
    order.summary=clean(x.content);order.salary_range=value(x.salary_range);order.expert_consent=x.consent===true;order.first_hand=x.first_hand===true
  }else if((action==='finish'&&mine&&status==='进行中')||(action==='resolve'&&admin&&status==='争议中'&&x.refund===false&&value(x.reason))){
   const exp=db.experts.find(t=>t.expert_id===order.expert_id)
   order.consult_status='已完成';order.payment_status='模拟结算';order.settled=true;order.dispute_flag=false
   order.seeker_consent=mine&&x.consent===true&&order.seeker_consent
   if(order.seeker_consent&&order.expert_consent){
    check(order.summary,'需先提交独立公开摘要')
    created=share(db,{id:exp.owner,role:'expert'},{title:'咨询经验 · '+types[order.info_type],content:order.summary,info_type:order.info_type,first_hand:order.first_hand,salary_range:order.salary_range,boundary:'仅公开经双方确认的摘要'},exp,true)
    order.post_id=created.post_id
   }
   delete order.summary;delete order.messages;reason=x.reason||'完成，按双方授权判断沉淀'
  }else if(action==='rate'&&mine&&status==='已完成'&&!order.rating&&positive(x.rating)<=5){
    order.rating=+x.rating
    const scores=db.orders.filter(o=>o.expert_id===order.expert_id&&o.rating)
    db.experts.find(t=>t.expert_id===order.expert_id).rating=scores.reduce((s,t)=>s+t.rating,0)/scores.length
  }else throw Error('订单状态或权限不允许此操作')
 }
 if(action!=='view'&&action!=='match')db.audit.push({at:now,id,role,action,ref:order?.order_id||created?.post_id||post?.post_id||target?.expert_id||id,reason})
 for(const expert of db.experts){
  const req=db.orders.filter(o=>o.expert_id===expert.expert_id&&['模拟托管','模拟结算'].includes(o.payment_status))
  expert.response_rate=req.length?req.filter(o=>o.consult_status!=='待接单').length/req.length:null
 }
 const visible=o=>admin||o.seeker_id===id||o.expert_id===e?.expert_id
 const orders=db.orders.filter(visible).reverse().map(o=>({...o,data_missing:missing(o)}))
 const selected=orders.find(o=>o.order_id===order?.order_id)||orders[0]||null
 const dep=db.posts.find(p=>p.post_id===selected?.post_id)
 const sort=sorts.includes(x.sort)?x.sort:sorts[0]
 const feed=db.posts.filter(p=>p.moderation_status==='approved'&&p.privacy_check.passed).map(p=>{
   const {author,likes,...rest}=p,exp=db.experts.find(e=>e.owner===author)
   const available=p.paywall_enabled&&certified(exp)&&!exp.risk_flag&&exp.price>=db.rules.min&&exp.price<=db.rules.max
   const publicPost={...rest,paywall_enabled:!!available,expert_id:available?exp.expert_id:null,heat:likes.length,rating:exp?.rating??null}
   return {...publicPost,data_missing:missing(publicPost)}
 })
 const score=p=>[p.created,p.heat,Number(p.first_hand_level==='first_hand'),p.rating||0][sorts.indexOf(sort)]
 feed.sort((a,b)=>score(b)-score(a)||b.created-a.created)
 const pending=admin?db.posts.filter(p=>p.moderation_status==='pending'):db.posts.filter(p=>p.author===id)
 const experts=db.experts.filter(t=>admin||t.owner===id).map(t=>({...t,data_missing:missing(t)}))
 const badge=orders.filter(o=>!['已退款','已完成'].includes(o.consult_status)).length+pending.filter(p=>p.moderation_status==='pending').length+experts.filter(t=>t.status==='pending').length
 const output={menu_entry:{menu_name:'经验论坛',badge,tabs,default_tab:tabs[0],sort_options:sorts},feed,first_hand_feed:feed.filter(p=>p.first_hand_level==='first_hand'),expert_matches:matches(db,x),order:selected,orders,deposited_post:{generated:!!dep,post_id:dep?.post_id??null,moderation_status:dep?.moderation_status??null,desensitized_fields:dep?.privacy_check.desensitized_fields||[]},pending,experts,rules:admin?db.rules:{...db.rules,private_words:undefined,blocked:undefined},audit:admin?db.audit:undefined,risk_note:'演示账本，不发生扣款。按'+sort+'降序，同分按时间。非一手内容不进入亲历推荐。'}
 return {db,output}
}
