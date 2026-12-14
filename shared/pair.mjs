export function promptFor({ab,ac}){
 return '在 △ABC 中，AB='+ab+'，AC='+ac+'。P 在 AB 内部，Q 在线段 AC 上。若恰有两个不同的 Q 使 △APQ 与 △ABC 相似，求 AP 的取值范围。'
}
// Correct only the observed OCR phrase. Never guess side lengths or endpoints.
export function parsePairOCR(raw){
 const compact=raw.replace(/\s/g,'')
 return parsePair(compact.replace(/(AP的?取值)学围/gi,'$1范围'))
}
export function parsePair(raw){
 const s=raw.normalize('NFKC').toUpperCase().replace(/\s/g,'').replace(/[△Δ▲∧^*]/g,'')
 if(!s.includes('APQ')||!s.includes('ABC')||!s.includes('相似'))return null
 const ab=Number(s.match(/AB=(\d{1,3})(?![.\dA-Z/])/)?.[1]),ac=Number(s.match(/AC=(\d{1,3})(?![.\dA-Z/])/)?.[1])
 if(!ab||!ac||!/(?:点)?P在(?:线段)?AB(?:内部|上|内)/.test(s)||!/Q在(?:线段)?AC上/.test(s)||!/(?:两|2)个不同的(?:点)?Q/.test(s)||!/AP的?(取值)?范围/.test(s)||/延长|不含|不包括|端点除外|不重合|AC内部|Q在.{0,3}AC上[的且]不|平行|垂直|射线|≠|∥|⊥/.test(s))throw Error('请检查 AB、AC 的正整数长度和点的位置。此模板要求 P 在 AB 内部、Q 可取 C，且无附加条件。')
 return pair(ab,ac)
}
export function pair(ab,ac,t){
 if(![ab,ac].every(x=>Number.isInteger(x)&&x>0&&x<1000))throw Error('边长无效')
 const k=(ac/ab)**2
 if(t===undefined)t=Math.min(1,k)*.75
 if(!Number.isFinite(t)||t<=0||t>=1)throw Error('P 须在 AB 内部')
 return {kind:'pair',ab,ac,t}
}
export function fraction(n,d){
 let a=n,b=d
 while(b)[a,b]=[b,a%b]
 return d===a?String(n/a):n/a+'/'+d/a
}
export function state({ab,ac,t}){
 const k=(ac/ab)**2,edge=t===k,distinct=ab!==ac,valid=t<=k
 const limit=fraction(ac*ac,ab)
 return {k,edge,valid,distinct,limit,count:distinct&&valid?2:1,answer:!distinct?'无解':k<1?'0 < AP ≤ '+limit:'0 < AP < '+ab}
}
