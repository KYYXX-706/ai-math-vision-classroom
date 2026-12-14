import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'

const base=pathToFileURL(resolve('web/board.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true})
const dir=await mkdtemp(resolve(tmpdir(),'classroom-test-'))
const errors=[], requests=[]
try {
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
  page.setDefaultTimeout(8000)
  page.on('pageerror',err=>errors.push(err.message))
  await page.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()})
  async function open(hash=''){
    await page.goto('about:blank')
    await page.goto(base+hash)
    await page.waitForSelector('#canvas')
    await page.waitForSelector('#canvas > *',{state:'attached'})
  }
  async function shot(name){
    if(process.argv.includes('--screenshots'))await page.screenshot({path:'docs/'+name+'.png'})
  }
  await open('#similarity')
  assert.match(await page.innerText('#count'),/03/)
  await shot('similarity')
  await page.tap('#next')
  await page.tap('#edge')
  assert.match(await page.textContent('#canvas'),/C = Q₂/)
  await shot('boundary')
  await page.tap('#next')
  assert.match(await page.textContent('#caption'),/AP/)
  assert.ok(await page.locator('#caption mfrac').count())
  await page.tap('#present')
  const download=page.waitForEvent('download')
  await page.click('#html')
  const lesson=resolve(dir,'lesson.html')
  await (await download).saveAs(lesson)
  await page.goto(pathToFileURL(lesson).href)
  assert.match(await page.innerText('#count'),/05 \/ 05/)
  console.log('OK: boundary, fractions and saved step')
  await open('#quadratic')
  assert.match(await page.innerText('#title'),/x/)
  await shot('quadratic')
  await page.setViewportSize({width:390,height:844})
  await open('#circle')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.match(await page.innerText('#prompt'),/圆/)
  await page.tap('#next')
  await shot('circle-mobile')
  await open('#construction')
  assert.match(await page.innerText('#prompt'),/KLM/)
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log('OK: interactive examples, mobile width, no external requests')
}finally{
  await browser.close()
  await rm(dir,{recursive:true,force:true})
}
