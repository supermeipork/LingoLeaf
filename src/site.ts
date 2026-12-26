import { Lexicon, levels, descriptions, presets, type Mark } from './core.ts'
import rows from 'virtual:vocabulary'
import { el, icons } from './controls.ts'
import { WordCard } from './wordcard.ts'

icons()
const dict = new Lexicon(rows)
const paragraphs = Array.from(document.querySelectorAll('#text p'), p => ({
  node: p.firstChild as Text, text: p.textContent!
}))
const annotations = new WeakMap<Text, Mark[]>()
const cardsAvailable = 'Highlight' in window && 'highlights' in CSS && 'caretRangeFromPoint' in document
const card = cardsAvailable ? new WordCard(node => annotations.get(node)) : undefined
const title = el('em').firstChild as Text
annotations.set(title, [{ start:0, end:title.length, original:'英语', word:dict.get('英语')! }])
card?.attach()
if (!card) {
  el('em').style.cursor = 'auto'
  el('#tip').textContent = '请在电脑的新版 Chrome 中体验点击英文看原文。'
}
const buttons = levels.map((label,i)=>{
  const button = document.createElement('button')
  button.textContent = label
  button.setAttribute('aria-label', label + ' ' + descriptions[i])
  button.onclick = () => { level = i; original = false; render() }
  el('#grades').append(button)
  return button
})
let level = 2
let original = false
el('#original').onclick = () => { original = !original; render() }
function render() {
  const highlights = card ? new Highlight() : null
  let count = 0
  buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i===level)))
  for (const {node, text} of paragraphs) {
    card?.invalidate(node)
    const passage = original ? undefined : dict.replace(text, level, presets[level])
    node.data = passage?.text || text
    annotations.set(node,passage?.marks || [])
    for (const {start,end} of passage?.marks || []) {
      count++
      highlights?.add(new StaticRange({startContainer:node, endContainer:node, startOffset:start, endOffset:end}))
    }
  }
  if (highlights) CSS.highlights.set('lingoleaf-demo', highlights)
  el('#original span:last-child').textContent = original ? '继续中英试读' : '对照中文原文'
  el('.density').textContent = original ? '中文原文' : `${descriptions[level]} · 替换比例 ${presets[level]}% · 本文 ${count} 处`
}
render()
