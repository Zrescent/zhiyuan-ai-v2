import {init,execute,tabs,types,sorts} from './core.mjs'
const $=s=>document.querySelector(s),key='zy.forum.demo.v1',remote=location.pathname==='/'||location.pathname==='/index.html'
const esc=v=>String(v??'暂缺').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let tab=0,sort=sorts[0],view,query={},token=''
const input=(k,t,kind='text',val='')=>'<label>'+esc(t)+'<input name="'+k+'" type="'+kind+'" value="'+esc(val)+'"></label>'
const tick=(k,t)=>input(k,t,'checkbox')
const area=(k,t)=>'<label>'+t+'<textarea name="'+k+'" maxlength="1400"></textarea></label>'
const select=(k,t,a)=>'<label>'+t+'<select name="'+k+'">'+a.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select></label>'
const form=(a,body,label,id='')=>'<form data-act="'+a+'" data-id="'+esc(id)+'">'+body+'<button type="submit">'+label+'</button></form>'
const details=(t,b)=>'<details><summary>'+t+'</summary>'+b+'</details>'
const expertCard=e=>'<article><h3>'+esc(e.display_name)+' · '+esc(e.certification)+'</h3>'+esc(e.fields.join('、'))+'<p>'+e.match_score+' 分 · '+esc(e.match_reason)+'</p><p>评价 '+esc(e.rating)+' · 响应率 '+(e.response_rate==null?'暂无':Math.round(e.response_rate*100)+'%')+'</p>'+split(e.price,view.rules.platform_fee_rate)+
 (view.role==='seeker'?details('预约咨询',form('book',input('topic','主题','text',query.topic)+input('related_major_group','专业组 / 专业','text',query.major)+input('budget','预算（元）','number',query.budget)+input('duration','时长（分钟）','number',30)+select('slot','时段',e.available_slots.map(t=>[t,t]))+select('consult_mode','咨询方式',[['text','文字'],['voice','语音预约'],['video','视频预约']])+tick('consent','允许将经确认的摘要提交审核'),'创建模拟订单',e.expert_id)): '')+'</article>'
function split(price,rate){
 const fee=Math.round(Math.round(price*100)*rate+1e-8)/100
 return '<p>总价 ¥'+price.toFixed(2)+' × '+(rate*100).toFixed(2)+'% = 平台 ¥'+fee.toFixed(2)+' · 专家 ¥'+(price-fee).toFixed(2)+'</p>'
}
function feed(){
 const post=form('publish',input('title','标题')+area('content','经验内容（请勿填写可识别信息）')+input('related_majors','专业，逗号分隔')+input('related_colleges','院校')+input('related_industry','行业')+input('tags','标签')+select('info_type','内容类型',[['','自动识别'],...Object.entries(types)])+input('salary_range','薪资区间，如 8-12万元/年')+input('boundary','允许公开的范围')+tick('retold','信息来自转述')+(view.role==='expert'?tick('first_hand','本人在职亲历')+tick('paywall_enabled','按已认证价格提供咨询'):''),'提交审核')
 return (view.role!=='platform'?details('＋ 发布经验帖',post):'')+'<div class="row"><b>公开经验</b><select id="sort">'+sorts.map(s=>'<option '+(s===sort?'selected':'')+'>'+s+'</option>').join('')+'</select></div>'+
 (view.feed.map(p=>'<article><small>'+esc(p.author_display)+' · '+(p.first_hand_level==='first_hand'?'<em>一手亲历</em>':'非一手信息')+' · '+types[p.info_type]+'</small><h3>'+esc(p.title)+'</h3>'+esc(p.content)+'<p>'+esc([...p.related_majors,...p.related_colleges,...p.tags].join(' · '))+'</p>'+(p.salary_range?esc(p.salary_range)+' · '+esc(p.data_source):'')+form('like','','有帮助 · '+p.heat,p.post_id)+(p.expert_id?'<button data-expert="'+p.expert_id+'">向作者咨询</button>'+split(p.consult_price_range[0],view.rules.platform_fee_rate):'')+'</article>').join('')||'<section>还没有审核通过的经验。可以先发布一条，审核后展示。</section>')+
 view.pending.map(p=>'<article><small>'+p.post_id+' · '+p.moderation_status+'</small><h3>'+esc(p.title)+'</h3>'+esc(p.content)+'<p>'+esc(p.moderation_reason)+'</p>'+(view.role==='platform'?details('核对全部公开字段',dump(p))+review('moderate',p.post_id):'')+'</article>').join('')
}
const dump=v=>'<pre>'+esc(JSON.stringify(v,null,2))+'</pre>'
function review(action,id){return form(action,input('reason','审核理由（内部）')+tick('checked','已人工核对隐私、真实性及公开授权')+(action==='verify'?tick('active','已核实在职'):tick('reviewed','已完成人工风险复核'))+tick('approve','同意通过（不选为驳回）'),'提交审核结论',id)}
function consult(){
 return '<section><h2>找一线从业者</h2>'+form('match',input('topic','想问的问题','text',query.topic)+input('major','专业','text',query.major)+input('budget','预算（元）','number',query.budget)+input('slot','期望时段','text',query.slot),'匹配专家')+'</section>'+
 (view.expert_matches.map(expertCard).join('')||'<section>暂无通过人工认证的可预约专家。可在专家认证页申请。</section>')
}
function orders(){
 return view.orders.map(o=>{
 const id=o.order_id,f=(a,title,body='')=>form(a,body,title,id),s=o.consult_status,role=view.role
 let buttons=''
 if(o.risk_flag)buttons=role==='platform'?f('release','解除高频复核',input('reason','复核依据')):'接单频率异常，等待复核'
 else if(s==='待接单'){
 if(role==='seeker')buttons=(o.payment_status==='待支付'?f('pay','模拟支付'):'')+f('refund','取消并全额退回')
 if(role==='expert'&&o.payment_status==='模拟托管')buttons=f('accept','接单')
 }else if(s==='进行中'&&role!=='platform'){
 buttons=(o.messages||[]).map(m=>'<p>'+m.role+' · '+esc(m.text)+'</p>').join('')+f('message','发送本机消息',input('text','咨询内容'))+
 (role==='expert'?f('summary','提交公开摘要',area('content','另写匿名摘要，不粘贴对话')+input('salary_range','薪酬区间')+tick('first_hand','在职亲历')+tick('consent','同意提交审核')):(o.summary?'<p>待确认摘要 · '+esc(o.summary)+'</p>':'')+f('finish','确认完成',o.seeker_consent&&o.expert_consent?tick('consent','同意此摘要转为待审帖'):''))+f('dispute','申请争议处理')
 }else if(s==='争议中'&&role==='platform')buttons=f('resolve','裁定',input('reason','处理依据')+tick('refund','全额退款，否则结算'))
 else if(s==='已完成'&&role==='seeker'&&!o.rating)buttons=f('rate','评价',input('rating','评分 1–5','number'))
 return '<article><small>'+id+' · '+s+' · '+o.payment_status+'</small><h3>'+esc(o.topic)+'</h3>'+esc(o.slot)+' · '+o.duration+' 分钟 · '+o.consult_mode+split(o.price,o.platform_fee_rate)+'<p>'+esc(o.refund_rule_applied||(!o.settled?'未结算，以上为预计拆分':'模拟结算完成'))+'</p>'+buttons+'</article>'
 }).join('')||'<section>还没有咨询订单。</section>'
}
function verify(){
 const r=view.rules
 if(view.role==='seeker')return '<section>仅从业者可以提交认证。认证须由平台人工核验，未核验的账号不能接单。</section>'
 return view.experts.map(e=>'<article>'+dump(e)+(view.role==='platform'&&(e.status==='pending'||e.risk_flag)?review('verify',e.expert_id):'')+'</article>').join('')+
 (view.role==='expert'?'<section><h2>从业者认证</h2>'+form('apply',input('company','任职单位（仅供审核）')+input('industry','行业')+input('job','岗位')+input('years','年限','number')+input('fields','可咨询领域，逗号分隔')+input('price','单次定价（元）')+input('available_slots','时段，逗号分隔'),'申请人工认证')+'</section>':details('运营规则',form('rules',input('platform_fee_rate','平台费率 0–1','text',r.platform_fee_rate)+input('min','最低价','number',r.min)+input('max','最高价','number',r.max)+input('frequency','每小时复核阈值','number',r.frequency)+tick('refund_before_accept','允许接单前直接退款，否则转平台复核')+input('blocked','禁用词','text',r.blocked)+input('private_words','隐私词','text',r.private_words),'保存规则'))+details('审计记录',dump(view.audit)))
}
async function send(x={}){
 try{
 let data
 if(remote){
 const res=await fetch('/api/forum',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...query,sort,...x})})
 data=await res.json();if(!res.ok)throw Error(data.risk_note)
 }else{
 const role=$('#role').value
 const result=execute(JSON.parse(localStorage.getItem(key)||'null')||init(),{id:'local-'+role,role},{...query,sort,...x})
 localStorage.setItem(key,JSON.stringify(result.db));data={...result.output,role}
 }
 view=data
 $('nav').innerHTML=tabs.map((t,i)=>'<button class="'+(tab===i?'active':'')+'" data-tab="'+i+'">'+t+'</button>').join('')
 $('header b').textContent='经验论坛'+(view.menu_entry.badge?' · '+view.menu_entry.badge:'')
 $('#content').innerHTML=[feed,consult,orders,verify][tab]()+details('查看菜单 JSON',dump(view))
 const refund=document.querySelector('[name=refund_before_accept]')
 if(refund)refund.checked=view.rules.refund_before_accept!==false
 $('#notice').textContent=x.action?'操作已记录 · '+x.action:''
 window.scrollTo(0,0)
 }catch(e){$('#notice').textContent=e.message}
}
document.onsubmit=e=>{
 e.preventDefault()
 const f=e.target,x=Object.fromEntries(new FormData(f))
 for(const el of f.querySelectorAll('[type=checkbox]'))x[el.name]=el.checked
 const id=f.dataset.id
 if(id)x[({P:'post_id',O:'order_id',E:'expert_id'})[id[0]]]=id
 if(f.dataset.act==='match')query={...x}
 if(f.dataset.act==='book')tab=2
 send({...x,action:f.dataset.act})
}
document.onclick=e=>{
 const d=e.target.dataset
 if(d.tab!=null){tab=+d.tab;send()}
 if(d.expert){tab=1;query={expert_id:d.expert,top_n:1};send()}
}
document.onchange=e=>{
 if(e.target.id==='role'){query={};tab=0;send()}
 if(e.target.id==='sort'){sort=e.target.value;send()}
}
if(remote){
 $('#role').hidden=true;$('header a').remove()
 $('#mode').textContent='独立本机服务 · 仅模拟结算'
 $('#content').innerHTML='<input type="password" placeholder="授权令牌"><button id="login">进入</button>'
 $('#login').onclick=()=>{token=$('input').value;send()}
}else send()
