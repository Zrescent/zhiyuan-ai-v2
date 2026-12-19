import assert from 'node:assert/strict'
import {common} from './src/features/decision/score.ts'
import {changes,purity} from './src/features/admission/math.ts'
import {base,rank,validate,trade} from './src/phone/logic.ts'
const rows=['计算机','自动化','土木','环境','材料'].map((m,i)=>[m,0,[10,10,30,20,30][i],''])
const prefs={计算机:'首选',自动化:'接受',土木:'排斥',环境:'勉强',材料:'排斥'}
const inspect=()=>{const m=purity(rows,prefs);return [m.count,m.size,m.seats,m.total,m.parts[2].seats]}
assert.deepEqual(inspect(),[2,5,20,100,60])
prefs.土木='接受'
assert.deepEqual(inspect(),[3,5,50,100,30])
assert.equal(purity([...rows,rows[0]],prefs).ratio,null)
rows[0][2]=null
assert.equal(purity(rows,prefs).ratio,null)
assert.equal(changes([['英语',3,30,'']],true)[0].rate,900)
assert.equal(changes([['英语',3,30,'']],false)[0].delta,null)
assert.deepEqual(common([[null,50],[10,20]],[70,30]).points,[null,null])
assert.equal(common([[null,50],[10,20]],[70,30]).coverage,.3)
for(const [budget,n] of [['',3],['6000',2],['0',0],['4900',1]])assert.equal(rank({...base,budget},true).ok.length,n)
assert.deepEqual(rank(base,true).ok.map(g=>g.id),['A01','A03','A02'])
const g=rank(base,true).rows
assert.match(trade(g[0],g[2]),/3000元.*4小时/)
assert.equal(validate({tradeoffs:[{benefit:'假',cost:'无',evidenceIds:['A88']},{}],nextQuestion:'问'},{},['问']),false)
console.log('phone logic passed')
