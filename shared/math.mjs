export function parse(text){
 const s=text.toLowerCase().replaceAll('²','^2').normalize('NFKC').replace(/[−–—]/g,'-').replace(/[×·]/g,'*').replace(/\s+/g,'')
 if((s.match(/(?:y|f\(x\))=/g)||[]).length>1)throw Error('一次只绘制一个函数，请分开输入。')
 const m=s.match(/(?:y|f\(x\))=([^,;。\[\u4e00-\u9fff]+)/)
 if(!m||!m[1].includes('x')||m[1].length>90||/[^0-9x*+.^()\-]/.test(m[1]))throw Error('请用 y= 或 f(x)= 输入一次或二次函数，系数用整数或小数。')
 const expr=m[1],tokens=expr.match(/\d+(?:\.\d+)?|\.\d+|./g)
 let i=0
 function mul(a,b){
  if(a[2]*b[2]||a[1]*b[2]||a[2]*b[1])throw Error('暂不支持高于二次的式子。')
  return [a[0]*b[0],a[0]*b[1]+a[1]*b[0],a[2]*b[0]+a[1]*b[1]+a[0]*b[2]]
 }
 function factor(){
  let t=tokens[i++],a
  if(t==='('){a=sum();if(tokens[i++]!==')')throw Error('请检查括号。')}
  else if(t==='x')a=[0,1,0]
  else if(Number.isFinite(Number(t)))a=[Number(t),0,0]
  else throw Error('请检查系数、运算符和指数。')
  if(tokens[i]==='^'){i++;if(tokens[i++]!=='2')throw Error('仅支持平方。');a=mul(a,a)}
  return a
 }
 function sum(){
  let result=[0,0,0]
  do{
   const sign=tokens[i]==='-'?-1:1
   if(['+','-'].includes(tokens[i]))i++
   let a=factor()
   while(['*','x','('].includes(tokens[i])){if(tokens[i]==='*')i++;a=mul(a,factor())}
   result=result.map((v,k)=>v+sign*a[k])
  }while(['+','-'].includes(tokens[i]))
  return result
 }
 const [c,b,a]=sum()
 if(i!==tokens.length||(!a&&!b)||![a,b,c].every(v=>Number.isFinite(v)&&Math.abs(v)<=10000&&(!v||Math.abs(v)>=1e-6)))throw Error('请检查公式，平方写作 x² 或 x^2。')
 // A single plotted interval cannot represent a union of separate domains.
 if((s.match(/\[/g)||[]).length>1||(s.match(/(?:≤|<=)x(?:≤|<=)/g)||[]).length>1)
  throw Error('一次只能指定一个闭区间。')
 const interval=s.match(/\[(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]/)||s.match(/(-?\d+(?:\.\d+)?)(?:≤|<=)x(?:≤|<=)(-?\d+(?:\.\d+)?)/)
 if(!interval&&/[\[\]区间≤<>≥]/.test(s))throw Error('当前仅支持闭区间，请填写如 [2,5]。')
 const l=interval?+interval[1]:-3,r=interval?+interval[2]:3
 if(!(l<r&&l>=-10000&&r<=10000&&r-l>=0.00001))throw Error('区间须递增，端点在 ±10000 以内，间距至少 0.00001。')
 return {kind:'fn',a,b,c,l,r,expr:expr.replaceAll('^2','²').replaceAll('*','·').replaceAll('-','−'),defaultRange:!interval}
}
export function solve({a,b,c,l,r}){
 const f=x=>(a*x+b)*x+c,h=a?-b/(2*a):null
 const xs=[l,r];if(a&&l<h&&h<r)xs.push(h)
 const ys=xs.map(f)
 return {f,h,low:Math.min(...ys),high:Math.max(...ys),xs}
}
