import assert from 'node:assert/strict'
import {groups} from './src/data/admission/index.ts'
import {purity,radar} from './src/features/admission/math.ts'
import {score} from './src/features/decision/score.ts'
const prefs={软件工程:'首选',数据科学:'接受',自动化:'接受',材料工程:'排斥'}
const rank=w=>groups.map(g=>score([purity(g.rows,prefs).interest,100-g.hours*10,100-g.fee/100],w))
assert.deepEqual(rank([70,20,10]),[75,31,72])
assert.deepEqual(rank([10,50,40]),[43,46,73])
assert.equal(score([null,50],[70,30]),50)
assert.equal(score([10,20],[0,0]),null)
assert.equal(score([null],[1]),null)
for(const n of [null,0])assert.equal(purity([['x',1,n,'']],{}).ratio,null)
assert.equal(purity(groups[1].rows,prefs).parts[3].seats,5)
assert.match(radar(groups[1].rows,true),/缩招.*新增/)
assert.match(radar(groups[2].rows,false),/无法直接比较/)
assert.match(radar(groups[0].rows,true),/扩招/)
console.log('passed')

