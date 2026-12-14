import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pair,state,parsePair,parsePairOCR,promptFor} from '../shared/pair.mjs'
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
import {compile} from '../shared/geometry.mjs'

test('闭区间端点与顶点重合时只计算一次',()=>{
  const result=solve(parse('y=−(x−2)²+3，[2,5]'))
  assert.deepEqual(result.xs,[2,5])
  assert.deepEqual([result.low,result.high],[-6,3])
})
test('拒绝多区间输入，避免只计算第一段',()=>{
  assert.throws(()=>parse('y=x²，[-2,0]和[3,5]'),/一个闭区间/)
})
test('一次函数支持不等式区间',()=>{
  const r=solve(parse('f(x)=−2x+3，−2≤x≤4'))
  assert.deepEqual([r.low,r.high],[-5,7])
})
test('中点、平行线及垂足满足坐标约束',()=>{
  const {K,D,E,H,F}=compile(recognize(demo).plan).points
  assert.deepEqual(D,K.map(v=>v/2))
  assert.equal(E[1],D[1])
  assert.deepEqual(H,[E[0],0])
  assert.equal(F[0],H[0])
})
test('圆周动点在移动后仍满足直径所对的圆周角为直角',()=>{
  const plan=recognize(circleDemo).plan
  for(const angle of [18,65,130,240]){
    const {A,B,C,H}=compile(plan,{C:angle}).points
    assert.ok(Math.abs(Math.hypot(...C)-5)<1e-8)
    assert.ok(Math.abs((A[0]-C[0])*(B[0]-C[0])+C[1]**2)<1e-8)
    assert.ok(Math.abs(H[0]-C[0])<1e-8)
  }
})
test('无法唯一确定的交点应提示错误',()=>{
  assert.throws(()=>compile('0 point A 0 0\n0 point B 1 0\n0 point C 0 1\n0 point D 1 1\n1 cross E AB CD'),/平行/)
})

const ocrText='在 ^ABC 中 ，AB=15，AC=9。P 在 AB 内部 ，Q 在线段 AC 上 。若恰有两个不同的 Q 使 ^APQ 与 ^ABC 相似 ， 求 AP 的取值学 围 。'
test('OCR 只修正命中的取值范围短语，保留变式题边长',()=>{
  assert.throws(()=>parsePair(ocrText))
  const model=parsePairOCR(ocrText)
  assert.deepEqual([model.ab,model.ac,state(model).answer],[15,9,'0 < AP ≤ 27/5'])
})
test('OCR 不猜测缺失数字或忽略端点限制',()=>{
  for(const variant of ['AB=1S','AB=15.5','AB=0']){
    assert.throws(()=>parsePairOCR(ocrText.replace('AB=15',variant)))
  }
  assert.throws(()=>parsePairOCR(ocrText.replace('AC 上','AC 上且不含端点')))
})
