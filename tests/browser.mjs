import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { launch } from './launch.mjs'
const {context,base,worker,errors} = await launch()
const path = name => 'tests/artifacts/' + name + '.png'
const wordCount = p => p.evaluate(() => CSS.highlights.get('lingoleaf-word')?.size || 0)
const textIs = (page,selector,text) => page.waitForFunction(([sel,str])=> document.querySelector(sel)?.textContent === str,[selector,text],{timeout:5000})
const waitEnglish = (page,selector) => page.waitForFunction(sel=>/[a-zA-Z]/.test(document.querySelector(sel)?.textContent),selector,{timeout:5000})
const point = (page, name) => page.evaluate(target=>{
  const marks = [...CSS.highlights.get('lingoleaf-word')]
  const m = typeof target === 'string' ? marks.find(m=>m.startContainer.data.slice(m.startOffset,m.endOffset)===target) : marks[target]
  if (!m) throw Error('Missing word ' + target)
  const r=document.createRange()
  r.setStart(m.startContainer,m.startOffset)
  r.setEnd(m.endContainer,m.endOffset)
  const box=r.getClientRects()[0]
  return [box.x+box.width/2,box.y+box.height/2]
},name)

async function capturePopup(page) {
  const cdp = await context.newCDPSession(page)
  const { targetId } = (await cdp.send('Target.getTargets')).targetInfos.find(t=>t.url===base+'/popup.html')
  const { sessionId } = await cdp.send('Target.attachToTarget',{targetId})
  const screenshot = new Promise(resolve=>cdp.on('Target.receivedMessageFromTarget',evt=>{
    const response=JSON.parse(evt.message)
    if(response.id===1)resolve(response)
  }))
  await cdp.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:1,method:'Page.captureScreenshot'})})
  const { result } = await screenshot
  await writeFile(path('popup'),Buffer.from(result.data,'base64'))
  await cdp.detach()
}

try {
  const demo=context.pages().find(p=>p.url()===base+'/read.html') || await context.waitForEvent('page',{predicate:p=>p.url()===base+'/read.html',timeout:5000})
  await waitEnglish(demo,'#prose')
  const defaultCount = await wordCount(demo)
  assert.ok(defaultCount > 10)
  await demo.screenshot({path:path('reader'),fullPage:true})
  await demo.mouse.move(...await point(demo,'seagull'))
  await demo.waitForTimeout(330)
  assert.equal(await demo.locator('lingoleaf-card').count(),0)
  await demo.mouse.click(...await point(demo,'seagull'))
  await demo.waitForSelector('lingoleaf-card')
  await demo.screenshot({path:path('card')})
  await demo.keyboard.press('Escape')
  await demo.click('#compare')
  assert.equal(await wordCount(demo),0)
  assert.doesNotMatch(await demo.innerText('#prose'), /[a-zA-Z]/)
  await demo.click('#compare')
  await waitEnglish(demo,'#prose')
  await demo.click('.levels button:first-child')
  await textIs(demo,'output','20%')
  await demo.waitForFunction(n=>CSS.highlights.get('lingoleaf-word').size<n,defaultCount)
  const low = await wordCount(demo)
  await demo.click('.levels button:last-child')
  await textIs(demo,'output','90%')
  await demo.waitForFunction(n=>CSS.highlights.get('lingoleaf-word').size>n,defaultCount)
  const high = await wordCount(demo)
  await demo.click('.levels button:nth-child(3)')
  await textIs(demo,'output','45%')
  console.log('Onboarding, preview, level counts:', {low,defaultCount,high})

  const original = '今天的天气很好，朋友喜欢一起去公园散步，读一本关于人工智能和互联网的书。'
  const fixture = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>body{margin:0 auto;width:880px;padding:110px 0;font:21px/2 "Microsoft YaHei",sans-serif}</style>
    <body><p id="article">${original}</p>
    <p>学习英语的方法有很多。坚持每天阅读新闻和网站上的文章，分享有趣的故事。</p>
    <a id="link" href="#hello">新闻，世界，生活，朋友，工作，旅行</a>
    <section id="protected"><button>今天世界</button><p contenteditable="true">今天世界</p><pre>今天世界</pre><code>今天世界</code><span translate="no">今天世界</span><textarea>今天世界</textarea><input value="今天世界"><span role="textbox">今天世界</span><span class="notranslate">今天世界</span></section>
    <p id="traditional">今天天氣很好，一起學習英語。</p><p id="stream">今天</p>
    <div style="height:3000px"></div></body></html>`
  async function website(host) {
    const page=await context.newPage()
    await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:fixture,headers:{'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; require-trusted-types-for 'script'"}}))
    await page.goto('https://'+host+'/')
    return page
  }
  const page = await website('example.org')
  await waitEnglish(page,'#article')
  assert.equal(await page.locator('#article').evaluate(e=>e.childNodes.length),1)
  const count = await wordCount(page)
  assert.ok(count>0)
  await worker.evaluate(()=>chrome.action.openPopup())
  const popupReady = () => demo.waitForFunction(()=>chrome.extension.getViews({type:'popup'})[0]?.document.querySelector('#domain').textContent==='example.org',null,{timeout:5000})
  const popupClick = selector=>demo.evaluate(sel=>chrome.extension.getViews({type:'popup'})[0].document.querySelector(sel).click(),selector)
  await popupReady()
  await demo.waitForFunction(n=>Number(chrome.extension.getViews({type:'popup'})[0].document.querySelector('#number').textContent)===n,count)
  await page.waitForTimeout(300)
  assert.ok(await demo.evaluate(()=>{ const v=chrome.extension.getViews({type:'popup'})[0];return v.innerHeight>=v.document.body.offsetHeight && v.innerWidth>=v.document.body.offsetWidth }))
  await capturePopup(page)
  await popupClick('#site')
  await textIs(page,'#article',original)
  assert.equal(await wordCount(page),0)
  assert.equal(await wordCount(demo),defaultCount)
  await popupClick('#site')
  await waitEnglish(page,'#article')
  await popupClick('#enabled')
  await textIs(page,'#article',original)
  await demo.waitForFunction(()=>!document.querySelector('#enabled').checked)
  assert.equal(await wordCount(demo),0)
  await popupClick('#enabled')
  await waitEnglish(page,'#article')
  await popupClick('.levels button:last-child')
  await textIs(demo,'output','90%')
  await demo.evaluate(()=>chrome.extension.getViews({type:'popup'})[0].close())
  await demo.locator('#density').press('End')
  await textIs(demo,'output','100%')
  await textIs(page,'#stream','today')
  assert.match(await page.innerText('#article'),/artificial intelligence/)
  assert.match(await page.innerText('#traditional'),/weather.*learn English/)
  assert.doesNotMatch(await page.innerText('#protected'),/[a-zA-Z]/)
  assert.equal(await page.inputValue('input'),'今天世界')
  console.log('Toolbar popup, global and site switches, live preferences and exclusion rules passed')

  await page.bringToFront()
  const coords = await point(page,'weather')
  await page.mouse.move(...coords)
  const card = page.locator('lingoleaf-card')
  await page.waitForTimeout(400)
  assert.equal(await card.count(),0)
  await page.mouse.click(...coords)
  await card.waitFor({timeout:3000})
  const rect=await card.boundingBox()
  assert.ok(rect.y>=0&&rect.y+rect.height<900&&Math.abs(rect.y-coords[1])<50)
  await page.screenshot({path:path('website')})
  await page.mouse.move(50,50)
  await page.waitForTimeout(400)
  assert.equal(await card.count(),1)
  await page.mouse.click(...coords)
  await card.waitFor({state:'detached'})
  await page.click('#link')
  assert.ok(page.url().endsWith('#hello'))
  assert.equal(await card.count(),0)
  console.log('Strict CSP page, click-only card, dismissal and original links passed')

  await page.evaluate(()=>{
    document.querySelector('#stream').firstChild.appendData('喜欢世界')
    const node=document.createElement('p')
    node.id='dynamic'
    node.textContent='朋友喜欢学习英语'
    document.body.append(node)
  })
  await textIs(page,'#stream','today like world')
  await textIs(page,'#dynamic','friend like learn English')
  await page.evaluate(()=>document.querySelector('#dynamic').contentEditable='true')
  await textIs(page,'#dynamic','朋友喜欢学习英语')
  await page.evaluate(()=>document.querySelector('#dynamic').contentEditable='false')
  await textIs(page,'#dynamic','friend like learn English')
  await page.evaluate(()=>document.querySelector('#dynamic').firstChild.data='城市旅行')
  await textIs(page,'#dynamic','city travel')
  await demo.click('#enabled')
  await textIs(page,'#stream','今天喜欢世界')
  await textIs(page,'#dynamic','城市旅行')
  await demo.click('#enabled')
  await waitEnglish(page,'#article')
  await page.bringToFront()
  const n=3000
  await page.evaluate(amount=>{
    const holder=document.createElement('section')
    holder.id='big'
    for(let i=0;i<amount;i++){
      const p=document.createElement('p')
      p.textContent='好朋友，学习英语，今天的天气'
      holder.append(p)
    }
    const observer=new MutationObserver(changes=>{
      const text=changes.at(-1).target
      observer.disconnect()
      text.parentElement.remove()
    })
    observer.observe(holder,{subtree:true,characterData:true})
    document.body.append(holder)
  },n)
  await page.waitForFunction(amount=>{
    const nodes=document.querySelector('#big').children
    return nodes.length===amount-1&&Array.from(nodes).every(p=>p.textContent.includes('English'))
  },n,{timeout:10000})
  await page.evaluate(()=>document.querySelector('#big').remove())
  await page.waitForFunction(()=>CSS.highlights.get('lingoleaf-word').size<100)
  console.log('Streaming updates, toggling editable text, SPA replacement and 3,000-row mutation test passed')

  await demo.click('.levels button:nth-child(3)')
  await textIs(demo,'output','45%')
  assert.equal(await demo.isChecked('#grow'), false)
  await demo.click('#grow')
  await demo.waitForFunction(async()=>!!(await chrome.storage.local.get('weeklyStart')).weeklyStart)
  await worker.evaluate(()=>chrome.storage.local.set({weeklyStart:Date.now()-8*86400000}))
  await textIs(demo,'output','50%')
  await demo.click('#grow')
  await demo.waitForFunction(async()=>!(await chrome.storage.local.get('weeklyStart')).weeklyStart)
  assert.equal(await demo.innerText('output'),'50%')
  await worker.evaluate(()=>chrome.storage.local.set({'pause/example.org':true}))
  await textIs(page,'#article',original)
  await page.reload()
  const other=await website('other.example.org')
  await waitEnglish(other,'#article')
  assert.equal(await page.innerText('#article'),original)
  await worker.evaluate(()=>chrome.storage.local.remove('pause/example.org'))
  await waitEnglish(page,'#article')
  console.log('Optional weekly growth and persistent domain-specific pause passed')
  assert.deepEqual(errors,[])
} finally {
  if(errors.length) console.log('Browser errors:',errors)
  await context.close()
}
