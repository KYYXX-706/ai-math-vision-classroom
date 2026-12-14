import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,state,parsePair,promptFor} from '../shared/pair.mjs'
import {parse,solve} from '../shared/math.mjs'
import {recognize,demo,circleDemo} from '../shared/recognize.mjs'

test('相似三角形的临界点可取，越过后只剩一个解',()=>{
  const model=parsePair(promptFor(pair(12,8)))
  assert.equal(state(model).answer,'0 < AP ≤ 16/3')
  const boundary=state({...model,t:(8/12)**2})
  assert.equal(boundary.edge,true)
  assert.equal(boundary.count,2)
  assert.equal(state({...model,t:.5}).count,1)
})
test('等腰和短底边两种情况',()=>{
  assert.equal(state(pair(7,7)).answer,'无解')
  assert.equal(state(pair(6,8)).answer,'0 < AP < 6')
})
test('排除不允许到达 C 的变式',()=>{
  assert.throws(()=>parsePair(promptFor(pair(12,8)).replace('AC 上','AC 上且不含端点')))
})
test('二次函数闭区间极值',()=>{
  const {low,high}=solve(parse('y=x²−2x，[0,4]'))
  assert.deepEqual([low,high],[-1,8])
  assert.throws(()=>parse('y=x，[4,0]'))
})
for(const question of [demo,circleDemo])test(question,()=>{
  assert.equal(recognize(question).kind,'scene')
})
