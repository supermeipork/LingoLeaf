import rows from 'virtual:vocabulary'
import { Lexicon, type Mark } from './core.ts'
import { type Library } from './storage.ts'
import { WordCard } from './wordcard.ts'

const editors = [
  '[contenteditable]:not([contenteditable=false i])','[role~="textbox" i]',
  '[role~="searchbox" i]','[role~="combobox" i]','.monaco-editor','.cm-editor',
  '.CodeMirror','.ace_editor'
].join(',')
const skip = [
  'script','style','title','noscript','svg','math','canvas','iframe','template',
  'input','textarea','select','option','button','pre','code','kbd','samp','var',
  'rt','rp','[hidden]','[aria-hidden=true i]','[inert]','[translate=no i]','.notranslate',
  'a[href]','label','summary','[onclick]','[role~="link" i]','[role~="button" i]',
  '[role~="menuitem" i]','[role~="tab" i]','[role~="option" i]','[role~="switch" i]',
  editors,'[lang|=ja i]','[lang|=ko i]','[data-lingoleaf-ignore]'
].join(',')
const skipClass = /(?:^|\s)(?:notranslate|monaco-editor|cm-editor|CodeMirror|ace_editor)(?:$|\s)/
type RecordItem = {
  input: string
  output: string
  marks: Mark[]
  ranges: StaticRange[]
  revision: number
}

export function startReader(root: HTMLElement | Document, library: Library, onCount?: (n: number) => void) {
  const rendered = new Map<Text, RecordItem>()
  const highlight = new Highlight()
  let card: WordCard | undefined
  let dictionary: Lexicon | undefined
  let count = 0
  let enabled = false
  let preview = true
  let signature = ''
  const queue = new Set<Node>()
  let iterator: NodeIterator | null = null
  let timer = 0
  let revision = 0
  let writes = new WeakMap<Node, { text: string, time: number, count: number }>()

  // Some sites enforce their own text with a MutationObserver. Yield to them
  // instead of taking turns writing forever. textContent can replace the Text
  // object, so use its parent for a single-child label.
  function siteKeepsRewriting(node: Text, parent: Element, text: string) {
    const key = parent.childNodes.length === 1 ? parent : node
    const last = writes.get(key)
    const now = performance.now()
    if (last && last.text === text && now - last.time < 1000) return ++last.count > 3
    writes.set(key, { text, time: now, count: 1 })
    return false
  }

  // Streaming pages sometimes append/prepend to the very same Text object.
  // Preserve new site content and only reverse our own surviving replacement.
  function original(node: Text, record: RecordItem) {
    const { data } = node
    if (data.startsWith(record.output)) return record.input + data.slice(record.output.length)
    if (data.endsWith(record.output)) return data.slice(0, -record.output.length) + record.input
    return data
  }

  function forget(node: Text, record: RecordItem) {
    card?.invalidate(node)
    for (const range of record.ranges) highlight.delete(range)
    count -= record.marks.length
    rendered.delete(node)
  }

  function undo(node: Text, record: RecordItem) {
    const raw = original(node, record)
    if (node.data !== raw) node.data = raw
    // We restored this text ourselves, e.g. when a panel became editable.
    // A later return to reading mode is not a competing site rewrite.
    writes.delete(node)
    if (node.parentElement) writes.delete(node.parentElement)
    forget(node, record)
  }

  function process(node: Text) {
    const existing = rendered.get(node)
    const input = existing ? original(node, existing) : node.data
    const parent = node.parentElement
    if (!input || input.length > 65536 || !/\p{Script=Han}{2}/u.test(input) ||
        !parent || !document.body?.contains(node) || parent.closest(skip) ||
        document.designMode === 'on' || /[\u3040-\u30ff]/.test(input)) {
      if (existing) undo(node, existing)
      return
    }
    if (existing?.revision === revision && node.data === existing.output) return
    dictionary ??= new Lexicon(rows)
    const translation = dictionary.replace(input, library.prefs.level, library.density)
    if (!translation) {
      if (existing) undo(node, existing)
      return
    }
    if (existing) {
      if (existing.input === input && existing.output === translation.text && node.data === translation.text) {
        existing.revision = revision
        return
      }
      forget(node, existing)
    }
    // Keep the site's original Text object and child order intact. A highlight
    // annotates ranges without inserting spans or replacing any site elements.
    if (node.data !== translation.text) {
      if (siteKeepsRewriting(node, parent, input)) return
      node.data = translation.text
    }
    const ranges = translation.marks.map(({ start, end }) => {
      const range = new StaticRange({
        startContainer: node, endContainer: node, startOffset: start, endOffset: end
      })
      highlight.add(range)
      return range
    })
    count += ranges.length
    rendered.set(node, { input, output: translation.text, marks: translation.marks, ranges, revision })
  }

  function schedule() {
    if (!timer) timer = window.setTimeout(drain, 0)
  }

  function drain() {
    timer = 0
    const deadline = performance.now() + 7
    while (iterator || queue.size) {
      if (!iterator) {
        const node = queue.values().next().value!
        queue.delete(node)
        if (!root.contains(node)) continue
        if (node.nodeType === Node.TEXT_NODE) process(node as Text)
        else iterator = document.createNodeIterator(node, NodeFilter.SHOW_TEXT)
      }
      if (iterator) {
        const next = iterator.nextNode()
        if (!next) iterator = null
        else if (root.contains(next)) process(next as Text)
      }
      if (performance.now() > deadline) {
        schedule()
        break
      }
    }
    if (count) {
      card ??= new WordCard(node => {
        const record = rendered.get(node)
        return record?.output === node.data ? record.marks : undefined
      })
      card.attach()
    } else card?.detach()
    onCount?.(count)
  }

  // A site can enable editing and focus the field in the same task, before
  // mutation callbacks run. Don't let typing or saving commit our English.
  function beforeEdit(event: Event) {
    if (!rendered.size || !(event.target instanceof Element)) return
    const editor = document.designMode === 'on' ? root : event.target.closest(editors)
    if (!editor) return
    const texts = document.createNodeIterator(editor, NodeFilter.SHOW_TEXT)
    let node: Node | null
    while ((node = texts.nextNode())) {
      const record = rendered.get(node as Text)
      if (record) undo(node as Text, record)
    }
  }

  const observer = new MutationObserver(records => {
    if (!chrome.runtime?.id) {
      stop()
      return
    }
    let removed = false
    function clean(node: Node) {
      const record = rendered.get(node as Text)
      if (record && !root.contains(node)) {
        undo(node as Text, record)
        removed = true
      }
    }
    for (const record of records) {
      if (record.type === 'characterData') {
        const node = record.target as Text
        if (rendered.get(node)?.output !== node.data) queue.add(node)
      } else if (record.type === 'attributes') {
        // Ordinary hover, theme and animation classes are very frequent.
        if (record.attributeName === 'class' &&
          skipClass.test(record.oldValue ?? '') === skipClass.test((record.target as Element).getAttribute('class') ?? '')) continue
        queue.add(record.target)
      } else {
        for (const deleted of record.removedNodes) {
          if (root.contains(deleted) || !rendered.size) continue
          if (deleted.nodeType === Node.TEXT_NODE) clean(deleted)
          else {
            const texts = document.createNodeIterator(deleted, NodeFilter.SHOW_TEXT)
            let child: Node | null
            while ((child = texts.nextNode())) clean(child)
          }
        }
        for (const added of record.addedNodes) queue.add(added)
      }
    }
    if (removed || queue.size) schedule()
  })

  function stop() {
    observer.disconnect()
    root.removeEventListener('focusin', beforeEdit, true)
    clearTimeout(timer)
    timer = 0
    iterator = null
    queue.clear()
    card?.detach()
    for (const [node, record] of rendered) undo(node, record)
    CSS.highlights.delete('lingoleaf-word')
    onCount?.(count)
  }

  function update() {
    const { prefs } = library
    const active = prefs.enabled && !library.excluded && preview
    const next = [active, prefs.level, library.density].join('/')
    if (signature === next) return
    signature = next
    revision++
    writes = new WeakMap()
    enabled = active
    if (!enabled) return stop()
    observer.disconnect()
    iterator = null
    queue.clear()
    for (const [node, record] of rendered) {
      if (!root.contains(node)) undo(node, record)
    }
    CSS.highlights.set('lingoleaf-word', highlight)
    root.addEventListener('focusin', beforeEdit, true)
    observer.observe(root, {
      childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true,
      attributeFilter: ['contenteditable', 'translate', 'hidden', 'aria-hidden', 'role', 'inert',
        'lang', 'class', 'data-lingoleaf-ignore', 'href', 'onclick']
    })
    queue.add(root)
    schedule()
  }
  library.subscribe(update)
  return {
    status: () => ({ count, enabled, busy: Boolean(timer) }),
    showEnglish(value: boolean) {
      preview = value
      update()
    }
  }
}
