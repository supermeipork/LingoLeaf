import assert from 'node:assert/strict'
import { launch } from './launch.mjs'

const { context, worker, errors } = await launch()
const configure = prefs => worker.evaluate(settings => chrome.storage.local.set(settings), prefs)

try {
  await configure({ level: 5, density: 100, enabled: true })
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  await page.route('**/*', route => route.fulfill({
    contentType: 'text/html;charset=utf-8',
    body: `<!doctype html><meta charset="utf-8">
      <style>body{margin:90px 220px;font:24px/1.6 sans-serif;height:2500px}p{width:max-content}</style>
      <p id="entry">今天</p><p id="other">世界</p>
      <div id="safe"><a href="#ok">今天</a><button>今天</button><label>今天</label>
        <span role="button">今天</span><span role="link">今天</span><span onclick="void 0">今天</span></div>
      <p id="draft">天气</p><section id="changing"><b>今天</b></section>
      <p id="stream">今天</p><p id="feedback">今天</p>`
  }))
  await page.goto('https://reader.example.org/')
  const textIs = (sel, expected) => page.waitForFunction(
    ([sel, expected]) => document.querySelector(sel)?.textContent === expected, [sel, expected])
  const card = page.locator('lingoleaf-card')
  const closed = () => card.waitFor({ state: 'detached' })
  const entry = page.locator('#entry')
  await textIs('#entry', 'today')
  await entry.hover()
  await page.waitForTimeout(300)
  assert.equal(await card.count(), 0, 'hover must not open a card')
  await entry.click()
  await card.waitFor()
  const bounds = await card.boundingBox()
  const target = await entry.boundingBox()
  assert.ok(bounds.x >= 0 && bounds.y >= target.y + target.height - 10 && bounds.y < target.y + 60)
  // Chromium's accessibility tree includes controls in closed shadow roots.
  const session = await context.newCDPSession(page)
  const { nodes } = await session.send('Accessibility.getFullAXTree')
  const names = nodes.map(n => n.name?.value)
  for (const name of ['语芽单词卡', '今天', 'A1', '朗读英文', '关闭']) assert.ok(names.includes(name), name)
  assert.ok(!names.some(name => /收藏|我认识|已掌握/.test(name)))
  await session.detach()
  await entry.click()
  await closed()
  await entry.click()
  await page.mouse.click(30, 40)
  await closed()
  await entry.click()
  await page.locator('#safe button').evaluate(el => { el.onclick = e => e.stopPropagation() })
  await page.click('#safe button')
  await closed()
  await entry.click()
  await page.keyboard.press('Escape')
  await closed()
  await entry.click()
  await page.evaluate(() => window.scrollTo(0, 15))
  await closed()
  await entry.click()
  await entry.evaluate(el => { el.textContent = '明天' })
  await textIs('#entry', 'tomorrow')
  await closed()
  await entry.click()
  await entry.evaluate(el => el.remove())
  await closed()
  assert.doesNotMatch(await page.textContent('#safe'), /[a-z]/i)
  await page.click('#safe a')
  assert.equal(new URL(page.url()).hash, '#ok')
  await closed()
  console.log('Click-only card, accessible controls, dismissal, invalidation and links passed')

  const onFocus = await page.locator('#draft').evaluate(el => {
    el.contentEditable = 'true'
    el.focus()
    return el.textContent
  })
  assert.equal(onFocus, '天气', 'restore before the editor consumes the current text')
  await page.locator('#draft').fill('朋友')
  await page.locator('#draft').evaluate(el => { el.contentEditable = 'false' })
  await textIs('#draft', 'friend')
  for (const [attr, value] of [['class','article notranslate'], ['data-lingoleaf-ignore',''],
    ['class','cm-editor'], ['role','TEXTBOX'], ['translate','NO']]) {
    await page.locator('#changing').evaluate((el, [attr, value]) => el.setAttribute(attr, value), [attr, value])
    await textIs('#changing', '今天')
    await page.locator('#changing').evaluate((el, attr) => el.removeAttribute(attr), attr)
    await textIs('#changing', 'today')
  }
  console.log('Synchronous editor focus, source edits, class and attribute exclusions passed')

  // Simulate an application that insists on its own source text. Bound the
  // fixture so a regression cannot leave the test browser rewriting forever.
  for (const replaceNode of [false, true]) {
    const writes = await page.locator('#feedback').evaluate(async (el, replaceNode) => {
      const source = replaceNode ? '天气' : '世界'
      let writes = 0
      const observer = new MutationObserver(() => {
        if (el.textContent === source || ++writes >= 80) return
        if (replaceNode) el.textContent = source
        else el.firstChild.data = source
      })
      observer.observe(el, { childList: true, characterData: true, subtree: true })
      el.textContent = source
      await new Promise(resolve => setTimeout(resolve, 450))
      observer.disconnect()
      return writes
    }, replaceNode)
    assert.ok(writes > 0 && writes <= 3, `unexpected rewrite count ${writes}`)
    assert.equal(await page.textContent('#feedback'), replaceNode ? '天气' : '世界')
    console.log('Competing site writes', { replaceNode, writes })
  }

  await page.locator('#stream').evaluate(el => el.firstChild.insertData(0, '世界，'))
  await textIs('#stream', 'world，today')
  await page.locator('#stream').evaluate(el => el.firstChild.appendData('，朋友'))
  await textIs('#stream', 'world，today，friend')
  const size = 1600
  await page.evaluate(size => {
    const section = document.createElement('section')
    section.id = 'large'
    for (let i = 0; i < size; i++) {
      const p = document.createElement('p')
      p.textContent = '今天'
      section.append(p)
    }
    window.writes = 0
    window.started = performance.now()
    new MutationObserver(records => { window.writes += records.length })
      .observe(section, { characterData: true, subtree: true })
    document.body.append(section)
  }, size)
  await page.waitForFunction(n => window.writes >= n, size)
  const ms = await page.evaluate(() => Math.round(performance.now() - window.started))
  await page.evaluate(() => {
    const large = document.querySelector('#large')
    for (let i = 0; i < 1000; i++) large.className = 'slide-' + i
    large.setAttribute('role', 'region')
    const probe = document.createElement('p')
    probe.id = 'probe'
    probe.textContent = '今天'
    document.body.append(probe)
  })
  await textIs('#probe', 'today')
  assert.equal(await page.evaluate(() => window.writes), size, 'do not rewrite unchanged text')
  console.log('Batch translation and unrelated class churn', { paragraphs: size, ms, redundantWrites: 0 })

  await configure({ density: 5 })
  await configure({ enabled: false })
  await textIs('#stream', '世界，今天，朋友')
  assert.equal(await page.textContent('#large'), '今天'.repeat(size))
  assert.equal(await page.evaluate(() => CSS.highlights.has('lingoleaf-word')), false)
  await configure({ density: 100, enabled: true })
  await textIs('#probe', 'today')
  await page.evaluate(() => {
    const html = document.createElement('html')
    const body = document.createElement('body')
    const p = document.createElement('p')
    p.id = 'after'
    p.textContent = '世界'
    body.append(p)
    html.append(body)
    document.documentElement.replaceWith(html)
  })
  await textIs('#after', 'world')
  assert.equal(await page.evaluate(() => CSS.highlights.get('lingoleaf-word').size), 1)
  console.log('Streaming prepend and append, rapid disable, and full document root replacement passed')
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await context.close()
}
