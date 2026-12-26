import { launch } from './launch.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const {context,base,errors} = await launch()
const file = name => 'tests/artifacts/'+name+'.png'
const source = await readFile('node_modules/axe-core/axe.min.js','utf8')
const violations = []
async function audit(page,name) {
  if (!await page.evaluate(()=>!!window.axe)) await page.evaluate(source)
  const issues = await page.evaluate(async()=>{
    const result=await window.axe.run(document,{runOnly:{
      type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']
    }})
    return result.violations.map(rule=>({id:rule.id,nodes:rule.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])}))
  })
  if (issues.length) violations.push({name,issues})
}
const sizes=[[320,640],[390,844],[540,820],[768,1024],[820,800],[1024,800],[1280,800],[1512,982]]
async function layouts(page,section) {
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    const failed=await page.evaluate(()=>Array.from(document.querySelectorAll('body,main,article,aside,header,nav,h1,button,.row-main'))
      .filter(e=>e.scrollWidth > e.clientWidth+1).map(e=>[e.tagName,e.className,e.clientWidth,e.scrollWidth]))
    assert.deepEqual(failed,[],section+' at '+width+'px: '+JSON.stringify(failed))
    if (width===390 || width===1280) {
      await page.screenshot({path:file(section+'-'+width), fullPage:true})
      await audit(page,section+'-'+width)
    }
  }
}
try {
  const read=await context.newPage()
  await read.goto(base+'/read.html')
  await read.waitForFunction(()=>document.querySelector('#count').textContent.length>0)
  await layouts(read,'reader')
  await read.click('#guide')
  await read.waitForSelector('dialog[open]')
  await audit(read,'guide')
  await read.keyboard.press('Escape')
  await read.waitForSelector('dialog',{state:'hidden'})
  assert.equal(await read.evaluate(()=>document.activeElement.id),'guide')
  await read.focus('#density')
  await read.keyboard.press('ArrowLeft')
  await read.waitForFunction(()=>document.querySelector('output').textContent==='40%')
  await read.keyboard.press('ArrowRight')
  await read.waitForFunction(()=>document.querySelector('output').textContent==='45%')
  const texts=[]
  for(const level of [0,1,2,3,4,5]){
    await read.click(`.levels button:nth-child(${level+1})`)
    await read.waitForFunction(i=>document.querySelectorAll('.levels button')[i].getAttribute('aria-pressed')==='true',level)
    await read.waitForTimeout(120)
    texts.push((await read.locator('#prose p').allTextContents()).slice(0,4))
  }
  const popup=await context.newPage()
  await popup.setViewportSize({width:388,height:600})
  await popup.goto(base+'/popup.html')
  await popup.waitForSelector('.levels')
  await audit(popup,'popup')
  assert.ok((await popup.locator('body').boundingBox()).height <= 600)
  await popup.locator('body').screenshot({path:file('popup-disabled')})
  await popup.click('#enabled')
  await popup.waitForFunction(()=>document.querySelector('#number').textContent==='已暂停')
  await popup.click('#enabled')
  const [again]=await Promise.all([context.waitForEvent('page'), popup.click('footer a')])
  await again.waitForURL(base+'/read.html')
  await again.close()
  console.log('Guide, keyboard slider, popup, navigation and 8 reader layouts passed')
  const site=await context.newPage()
  if (!process.env.SITE) {
    await site.route('https://demo.example.org/**', route=>{
      const file = new URL(route.request().url()).pathname.split('/').pop() || 'index.html'
      return route.fulfill({path:resolve('docs',file)})
    })
  }
  await site.goto(process.env.SITE || 'https://demo.example.org/')
  await site.waitForFunction(()=>CSS.highlights.get('lingoleaf-demo')?.size > 0)
  await site.waitForSelector('#grades button')
  await layouts(site,'home')
  await site.locator('em').hover()
  await site.waitForTimeout(300)
  assert.equal(await site.locator('lingoleaf-card').count(),0)
  await site.click('em')
  await site.waitForSelector('lingoleaf-card',{timeout:2500})
  await site.keyboard.press('Escape')
  for (const level of [0,1,2,3,4,5]){
    await site.click(`#grades button:nth-child(${level+1})`)
    assert.deepEqual(await site.locator('#text p').allTextContents(),texts[level])
  }
  await site.click('#original')
  assert.doesNotMatch(await site.innerText('#text'),/[a-z]/i)
  await site.click('#original')
  assert.match(await site.innerText('#text'),/[a-z]/i)
  console.log('8 interactive site layouts, click, bilingual toggle and 6-level parity passed')
  if (violations.length) console.log(JSON.stringify(violations,null,2))
  assert.equal(violations.length,0,'axe-core violations')
  assert.deepEqual(errors,[])
  console.log('6 axe-core checks passed')
} finally {
  if (errors.length) console.log('Browser errors:',errors)
  await context.close()
}
