const paths = {
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  audio: '<path d="M4 9h3l5-4v14l-5-4H4zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.2 2.2c-1 .7-1.6 1.1-1.6 2.4m0 3h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  sprout: '<path d="M12 21v-5C12 8 5 9 3 9q0 7 9 7m0-4c0-7 5-9 10-9q0 9-10 9Z"/>',
  level: '<path d="M4 19v-3.5M9.3 19v-7M14.7 19V8M20 19V4" stroke-width="2.8"/>',
  sliders: '<path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/>',
  cursor: '<path d="M4 3 11 21l2.5-7.5L21 11Z"/>',
  swap: '<path d="M3 8h17l-4-4m5 12H4l4 4"/>'
}

export function icon(name: keyof typeof paths, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}

export function speak(en: string, element: HTMLButtonElement) {
  const synth = window.speechSynthesis
  const voices = synth?.getVoices().filter(voice => voice.localService && /^en(-|$)/i.test(voice.lang))
  if (!voices?.length) {
    const hint = document.createElement('span')
    hint.className = 'speech-hint'
    hint.textContent = '未找到本地英语语音'
    element.after(hint)
    setTimeout(() => hint.remove(), 2100)
    return
  }
  const speech = new SpeechSynthesisUtterance(en)
  speech.voice = voices.find(voice => voice.lang === 'en-US') || voices[0]
  speech.lang = speech.voice.lang
  speech.rate = 0.9
  synth.speak(speech)
}
