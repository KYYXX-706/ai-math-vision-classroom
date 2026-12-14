import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const site = process.argv.includes('--published')
  ? 'https://kyyxx-706.github.io/ai-math-vision-classroom/'
  : pathToFileURL(resolve('web/board.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(20000)
  await page.goto(site)
  const requests=[]
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.method())})
  for(const [ab,ac,n,d] of [[15,9,27,5],[12,8,16,3]]){
    const data=await page.evaluate(([a,b])=>{
      const c=document.createElement('canvas')
      c.width=1100
      c.height=175
      const ctx=c.getContext('2d')
      ctx.fillStyle='white'
      ctx.fillRect(0,0,1100,175)
      ctx.font='32px Microsoft YaHei'
      ctx.fillStyle='black'
      ctx.fillText('在 △ABC 中，AB='+a+'，AC='+b+'。P 在 AB 内部，Q 在线段 AC 上。',25,65)
      ctx.fillText('若恰有两个不同的 Q 使 △APQ 与 △ABC 相似，求 AP 的取值范围。',25,123)
      return c.toDataURL()
    },[ab,ac])
    await page.evaluate(()=>{document.querySelector('#notice').textContent=''})
    await page.setInputFiles('#file',{name:'example.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')})
    await page.waitForFunction(()=>/已按|保留原图|失败|未识别/.test(document.querySelector('#notice').textContent))
    console.log(await page.textContent('#notice'),await page.inputValue('#question'))
    assert.match(await page.textContent('#notice'),/两种相似/)
    assert.ok((await page.inputValue('#question')).includes('AB='+ab+'，AC='+ac))
    await page.tap('#edge')
    assert.match(await page.textContent('#canvas'),/C = Q₂/)
    await page.tap('#next')
    assert.deepEqual(await page.locator('#caption mfrac > *').allTextContents(),[String(n),String(d)])
    await page.tap('#panel')
  }
  assert.deepEqual(requests,[])
  console.log('OK: two synthetic images, both endpoints, no HTTP requests after page load')
}finally{await browser.close()}
