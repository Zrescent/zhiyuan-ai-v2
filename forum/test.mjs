import assert from 'node:assert/strict'
import {init,execute} from '../mobile/www/forum/core.mjs'
let db=init()
const user={role:'seeker',id:'test-seeker'},worker={role:'expert',id:'test-expert'},op={role:'platform',id:'test-op'}
const act=(u,action,params={})=>{
 const result=execute(db,u,{...params,action})
 db=result.db
 return JSON.parse(JSON.stringify(result.output))
}
const approve={reason:'test only',checked:true,approve:true}
const book={expert_id:'E1',slot:'单测时段',budget:100,duration:30,topic:'工作强度',consult_mode:'text',consent:true}
assert.equal(act(user,'view').expert_matches.length,0)
assert.throws(()=>act(user,'rules',{min:2}))
act(worker,'apply',{company:'单测机构',industry:'单测行业',job:'单测岗位',fields:'单测领域',available_slots:'单测时段',price:79.99,years:1})
assert.throws(()=>act(worker,'publish',{title:'x',content:'x'}))
assert.throws(()=>act(worker,'verify',{expert_id:'E1',...approve}))
act(op,'verify',{expert_id:'E1',...approve,active:true})
assert.equal(act(user,'match',{...book,major:'单测领域'}).expert_matches[0].match_score,80)
act(user,'publish',{title:'承诺',content:'保 证 高 薪'})
assert.throws(()=>act(op,'moderate',{post_id:'P1',...approve}))
act(user,'publish',{title:'咨询',content:'单测机构联系方式13812345678',first_hand:true})
assert.equal(act(user,'view').feed.length,0)
assert.throws(()=>act(op,'moderate',{post_id:'P2',...approve,checked:false}))
act(op,'moderate',{post_id:'P2',...approve})
let feed=act(user,'view').feed
assert.equal(feed[0].first_hand_level,'unknown')
assert.doesNotMatch(JSON.stringify(feed),/13812345678|单测机构/)
act(worker,'publish',{title:'月薪',content:'工资为8500元'})
assert.throws(()=>act(op,'moderate',{post_id:'P3',...approve}))
let order=act(user,'book',book).order
assert.deepEqual([order.price,order.platform_fee,order.expert_income],[79.99,16,63.99])
const ref={order_id:'O1'}
assert.equal(act({...user,id:'other'},'view',ref).order,null)
assert.throws(()=>act(worker,'pay',ref))
act(user,'pay',ref)
assert.throws(()=>act(user,'pay',ref))
act(worker,'accept',ref)
act(worker,'summary',{...ref,content:'单测机构的工作强度介绍',consent:true,first_hand:true})
const dep=act(user,'finish',{...ref,consent:true}).deposited_post
assert.equal(dep.moderation_status,'pending')
assert.equal(act(user,'view').feed.length,1)
act(op,'moderate',{post_id:dep.post_id,...approve})
assert.equal(act(user,'view',{sort:'一手优先'}).feed[0].first_hand_level,'first_hand')
act(user,'rate',{...ref,rating:4})
for(const k of [2,3,4]){
 const r={order_id:'O'+k}
 act(user,'book',book);act(user,'pay',r)
 if(k===2){assert.equal(act(user,'refund',r).order.consult_status,'已退款');continue}
 act(worker,'accept',r)
 if(k===3){assert.equal(act(user,'finish',r).deposited_post.generated,false);continue}
 act(user,'dispute',r)
 assert.equal(act(op,'resolve',{...r,refund:true,reason:'测试'}).order.payment_status,'模拟已退')
}
assert.equal(act(user,'book',book).order.risk_flag,true)
assert.throws(()=>act(user,'pay',{order_id:'O5'}))
console.log('PASS: permissions, private fields, approval, ranking, amounts, duplicate payment, consent, refunds, dispute, frequency')
