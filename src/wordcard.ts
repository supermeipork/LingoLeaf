import { levels, type Mark } from './core.ts'
import { icon, speak } from './icons.ts'

const style = `
  :host{all:initial!important;position:fixed!important;z-index:2147483647!important;
    left:var(--leaf-x,0px)!important;top:var(--leaf-y,0px)!important;display:block!important;
    direction:ltr!important;pointer-events:auto!important;color-scheme:light!important;
    width:max-content!important;max-width:calc(100vw - 18px)!important;isolation:isolate!important}
  .card{position:relative;box-sizing:border-box;width:254px;max-width:calc(100vw - 18px);
    font:15px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;color:#274a40;letter-spacing:0;
    padding:16px 16px 15px;background:linear-gradient(130deg,#f2faf4,#fffefb 70%);
    border:1px solid #cfe2d6;border-radius:16px;box-shadow:0 7px 28px #16393225,0 2px 5px #1639320a;
    text-align:left;cursor:default}
  header,button,.meaning{display:flex;align-items:center;gap:8px}
  strong{font:bold 23px/1.2 Georgia,serif;overflow-wrap:anywhere;color:#143d32}
  .meaning{margin-top:9px}
  .meaning span{font:bold 11px/1.7 Arial,sans-serif;color:#126446;background:#def1e4;border-radius:5px;padding:0 6px}
  button{background:transparent;font:inherit;cursor:pointer;flex-shrink:0;border:0;padding:5px;
    color:#17694e;border-radius:50%;justify-content:center}
  .sound{background:#e2f3e7}
  .close{margin-left:auto;color:#627871}
  button:hover{background:#d5f0df;color:#0c573b}
  button:focus-visible{outline:2px solid #17694e;outline-offset:2px}
  .speech-hint{position:absolute;background:#1d443b;color:white;padding:5px 9px;border-radius:6px;
    bottom:12px;right:12px;font-size:12px}
`

export class WordCard {
  private host = document.createElement('lingoleaf-card')
  private shadow = this.host.attachShadow({ mode: 'closed' })
  private current?: { node: Text, mark: Mark }
  private focus = new Highlight()
  private listening = false

  constructor(private marksFor: (node: Text) => Mark[] | undefined) {
    const css = new CSSStyleSheet()
    css.replaceSync(style)
    this.shadow.adoptedStyleSheets = [css]
    this.shadow.innerHTML = `<div class="card" role="dialog" lang="zh-CN" aria-label="语芽单词卡">
      <header><strong lang="en"></strong><button type="button" class="sound" aria-label="朗读英文">${icon('audio')}</button>
      <button type="button" class="close" aria-label="关闭">${icon('close', 16)}</button></header>
      <div class="meaning"><bdi></bdi><span></span></div></div>`
    this.host.setAttribute('data-lingoleaf-ignore', '')
    this.host.addEventListener('click', e => e.stopPropagation())
    this.shadow.querySelector<HTMLButtonElement>('.close')!.onclick = this.hide
    const sound = this.shadow.querySelector<HTMLButtonElement>('.sound')!
    sound.onclick = () => {
      if (!this.current) return
      this.shadow.querySelector('.speech-hint')?.remove()
      speak(this.current.mark.word.en, sound)
    }
  }

  invalidate(node: Text) {
    if (this.current?.node === node) this.hide()
  }

  private hide = () => {
    if (!this.current) return
    this.current = undefined
    this.host.remove()
    this.focus.clear()
    this.shadow.querySelector('.speech-hint')?.remove()
    document.removeEventListener('keydown', this.key, true)
    document.removeEventListener('pointerdown', this.outside, true)
    window.removeEventListener('scroll', this.hide, true)
    window.removeEventListener('resize', this.hide)
  }

  private show(node: Text, mark: Mark, range: Range, rect: DOMRect) {
    this.hide()
    this.current = { node, mark }
    this.focus.add(range)
    this.shadow.querySelector('strong')!.textContent = mark.word.en
    this.shadow.querySelector('bdi')!.textContent = mark.original
    this.shadow.querySelector('.meaning span')!.textContent = levels[mark.word.level]
    window.speechSynthesis?.getVoices()
    document.documentElement.append(this.host)
    const { width, height } = this.host.getBoundingClientRect()
    const x = Math.max(9, Math.min(innerWidth - width - 9, rect.left + (rect.width - width) / 2))
    const y = rect.bottom + height + 16 < innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - height - 8)
    this.host.style.setProperty('--leaf-x', x + 'px', 'important')
    this.host.style.setProperty('--leaf-y', y + 'px', 'important')
    document.addEventListener('keydown', this.key, true)
    document.addEventListener('pointerdown', this.outside, true)
    window.addEventListener('scroll', this.hide, true)
    window.addEventListener('resize', this.hide)
  }

  private hit(x: number, y: number) {
    const range = document.caretRangeFromPoint(x, y)
    const node = range?.startContainer
    if (!range || !(node instanceof Text)) return
    const mark = this.marksFor(node)?.find(m => m.start <= range.startOffset && range.startOffset <= m.end)
    if (!mark || mark.end > node.length) return
    range.setStart(node, mark.start)
    range.setEnd(node, mark.end)
    // A phrase can wrap. Anchor to the actual line clicked, not their union.
    for (const rect of range.getClientRects()) {
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return { node, mark, range, rect }
    }
  }

  // Menus and other controls can swallow the subsequent bubbling click.
  private outside = (event: PointerEvent) => {
    if (this.current && event.target instanceof Node && event.target !== this.host &&
        !event.target.contains(this.current.node)) this.hide()
  }

  private click = (event: MouseEvent) => {
    if (!event.isTrusted || event.target === this.host) return
    if (event.defaultPrevented || !(event.target instanceof Element) ||
        event.target.closest('a[href],button,label,summary,[role~="link" i],[role~="button" i],[onclick]') ||
        !window.getSelection()?.isCollapsed) return this.hide()
    const hit = this.hit(event.clientX, event.clientY)
    if (hit && event.target.contains(hit.node) && hit.mark !== this.current?.mark) {
      this.show(hit.node, hit.mark, hit.range, hit.rect)
    }
    else this.hide()
  }

  private key = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.hide()
  }

  attach() {
    if (this.listening) return
    this.listening = true
    CSS.highlights.set('lingoleaf-hover', this.focus)
    document.addEventListener('click', this.click)
  }
  detach() {
    if (!this.listening) return
    this.listening = false
    this.hide()
    CSS.highlights.delete('lingoleaf-hover')
    document.removeEventListener('click', this.click)
  }
}
