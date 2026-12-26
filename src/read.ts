import { controls, el, icons } from './controls.ts'
import { Library } from './storage.ts'
import { startReader } from './reader.ts'

async function main() {
  icons()
  const guide = el<HTMLDialogElement>('#instructions')
  el('#guide').onclick = () => guide.showModal()
  guide.addEventListener('click', event => {
    if (event.target === guide) guide.close()
  })
  const library = await new Library().init()
  controls(library)
  const button = el<HTMLButtonElement>('#compare')
  let preview = true
  const reader = startReader(el('#prose'), library, count => {
    el('#count').textContent = count ? `本文已替换 ${count} 处` : '当前显示中文原文'
  })
  const tabId = (await chrome.tabs.getCurrent())?.id
  chrome.runtime.onMessage.addListener((request, _sender, reply) => {
    if (request?.type === 'lingoleaf:read' && request.tabId === tabId) reply(reader.status())
  })
  const render = () => {
    button.disabled = !library.prefs.enabled
    el('#compare-label').textContent = button.disabled ? '已暂停' : preview ? '查看原文' : '显示英文'
  }
  button.onclick = () => {
    preview = !preview
    reader.showEnglish(preview)
    render()
  }
  library.subscribe(render)
}
void main()
