import { controls, el, icons } from './controls.ts'
import { Library } from './storage.ts'

async function main() {
  icons()
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const websiteStatus = () => chrome.tabs.sendMessage(tab.id!, { type: 'lingoleaf:status' }, { frameId: 0 })
  const demoStatus = () => chrome.runtime.sendMessage({ type: 'lingoleaf:read', tabId: tab.id })
  // The content script knows its hostname. The popup never needs a URL,
  // history access or access to any other open tab.
  const host = (await websiteStatus().catch(() => undefined))?.host || ''
  const reading = !host && !!(await demoStatus().catch(() => undefined))
  const library = await new Library(host).init()
  const site = el<HTMLInputElement>('#site')
  const summary = el('#summary')
  let timer = 0
  let revision = 0
  controls(library)

  function message(title: string, value: string, tip: string, numeric = false) {
    summary.classList.toggle('numeric', numeric)
    el('#status').textContent = title
    el('#number').textContent = value
    el('#unit').hidden = !numeric
    el('#tip').textContent = tip
  }

  async function refresh() {
    clearTimeout(timer)
    const run = ++revision
    const active = library.prefs.enabled
    site.disabled = !host || !active
    site.checked = !!host && !library.excluded
    el('#domain').textContent = host || (reading ? '语芽试读页' : '请刷新网页，部分页面不支持扩展')
    if (!active) return message('沉浸阅读', '已暂停', '打开右上角开关，即可恢复')
    if (library.excluded) return message('沉浸阅读', '本站已暂停', '其他网站仍会显示英文')
    if (!host && !reading) return message('准备就绪', '开始阅读', '打开中文网页或试读示例')
    try {
      const stats = await (reading ? demoStatus() : websiteStatus())
      if (revision !== run) return
      if (!stats.enabled && reading) message('体验阅读', '原文模式', '点击试读页的「显示英文」')
      else if (stats.count) message('本页已替换', stats.count.toLocaleString(), '点击英文，查看中文原文', true)
      else if (stats.busy || !stats.enabled) message('沉浸阅读', '正在选词', '根据你的英语水平匹配词汇')
      else message('沉浸阅读', '暂未匹配', '没有适合替换的中文词语')
      timer = window.setTimeout(refresh, stats.busy || (!stats.enabled && !reading) ? 180 : 1300)
    } catch {
      if (revision === run) message('沉浸阅读', '未连接此页', '请刷新普通中文网页')
    }
  }
  site.onchange = () => void library.setSite(site.checked)
  library.subscribe(() => { void refresh() })
}
void main()
