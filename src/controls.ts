import { levels, descriptions, presets } from './core.ts'
import { icon } from './icons.ts'
import type { Library } from './storage.ts'

export const el = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!

export function icons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach(node => {
    node.innerHTML = icon(node.dataset.icon as Parameters<typeof icon>[0])
  })
}

export function controls(library: Library) {
  el('#controls').innerHTML = `
    <h2>${icon('level')}英语水平</h2>
    <div class="levels" role="group" aria-label="英语水平">
      ${levels.map((level, i) => `<button aria-pressed="false" type="button"><b>${level}</b><span>${descriptions[i]}</span></button>`).join('')}
    </div>
    <h2><label for="density">${icon('sliders')}英文替换比例</label><output for="density"></output></h2>
    <input id="density" type="range" min="5" max="100" step="5" aria-describedby="ratio-tip">
    <div class="legend" id="ratio-tip"><span>少量英文</span><span>更多英文</span></div>
    <label class="row grow">${icon('sprout',20)}<span class="row-main">每周增加英文<small id="growth-note"></small></span>
      <input id="grow" aria-describedby="growth-note" type="checkbox" role="switch" aria-label="每周增加英文">
    </label>`

  const buttons = document.querySelectorAll('.levels button')
  const slider = el<HTMLInputElement>('#density')
  const grow = el<HTMLInputElement>('#grow')
  const enabled = el<HTMLInputElement>('#enabled')
  const renderSlider = () => {
    slider.style.setProperty('--progress', (slider.valueAsNumber - 5) * 100 / 95 + '%')
    el('output').textContent = slider.value + '%'
    slider.setAttribute('aria-valuetext', slider.value + '%')
  }
  buttons.forEach((button, level) => {
    button.addEventListener('click', () => {
      if (library.prefs.level !== level) void library.configure({ level, density: presets[level] })
    })
  })
  slider.oninput = renderSlider
  slider.onchange = () => void library.configure({ density: slider.valueAsNumber })
  grow.onchange = () => void library.setWeekly(grow.checked)
  enabled.onchange = () => void library.configure({ enabled: enabled.checked })

  library.subscribe(() => {
    const prefs = library.prefs
    enabled.checked = prefs.enabled
    el('#enabled-label').textContent = prefs.enabled ? '已开启' : '已暂停'
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === prefs.level)))
    slider.value = String(library.density)
    renderSlider()
    grow.checked = !!library.weeklyStart
    el('#growth-note').textContent = library.density === 100 ? '已达到最高替换比例' : '每 7 天提高 5 个百分点'
  })
}
