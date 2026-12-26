export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const descriptions = ['入门', '初级', '中级', '中高级', '高级', '精通']
export const presets = [20, 30, 45, 60, 75, 90]

export interface Word {
  zh: string
  en: string
  level: number
}
export interface Settings {
  enabled: boolean
  level: number
  density: number
}
export const defaults: Settings = { enabled: true, level: 2, density: presets[2] }

export interface Mark {
  start: number
  end: number
  original: string
  word: Word
}
type Match = Mark & { rank: number }

const han = /\p{Script=Han}{2,}/gu
const endsWithLetter = /[\p{L}\p{N}]$/u
const startsWithLetter = /^[\p{L}\p{N}]/u
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' })

// A consistent selection keeps the same words in place after scrolling or re-rendering.
function rankOf(text: string, value = 0) {
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x5bd1e995)
  value = Math.imul(value ^ (value >>> 15), 0x27d4eb2d)
  return (value ^ (value >>> 15)) >>> 0
}

export class Lexicon {
  private words = new Map<string, Word>()
  private longest = 2

  constructor(rows: [string, string, number, ...string[]][]) {
    for (const [zh, en, level, ...variants] of rows) {
      const word = { zh, en, level }
      for (const name of [zh, ...variants]) {
        this.words.set(name, word)
        this.longest = Math.max(name.length, this.longest)
      }
    }
  }

  get(zh: string) {
    return this.words.get(zh)
  }

  private match(text: string, level: number) {
    const matches: Match[] = []
    const occurrences = new Map<Word, number>()
    function add(word: Word, start: number, original: string) {
      if (word.level > level) return
      // Repeated words should not consume the entire quota as a single block.
      const occurrence = occurrences.get(word) ?? 0
      occurrences.set(word, occurrence + 1)
      matches.push({ start, end: start + original.length, word, original, rank: rankOf(word.zh, occurrence) })
    }
    for (const { 0: run, index } of text.matchAll(han)) {
      // Short labels and punctuation-separated terms often match in full.
      const whole = run.length <= this.longest && this.words.get(run)
      if (whole) {
        add(whole, index, run)
        continue
      }
      // Join segments for compounds like "人工" + "智能". ICU may attach a
      // trailing particle to the last character ("用户" + "名和" + "密码").
      // Allow an earlier end there, but never start a word inside the segment:
      // "没有" + "空" must not become "没" + "有空".
      const bounds = [0]
      const endsOnly = new Set<number>()
      for (const { segment, index: from } of segmenter.segment(run)) {
        const end = from + segment.length
        if (segment.length >= 2 && /[是的了和在有与或也都就上到很]$/.test(segment)) {
          bounds.push(end - 1)
          endsOnly.add(end - 1)
        }
        bounds.push(end)
      }
      for (let i = 0; i < bounds.length - 1;) {
        const start = bounds[i]
        if (endsOnly.has(start)) {
          i++
          continue
        }
        let word: Word | undefined
        let stop = i + 1
        for (let j = i + 1; j < bounds.length && bounds[j] - start <= this.longest; j++) {
          if (bounds[j] - start < 2) continue
          const candidate = this.words.get(run.slice(start, bounds[j]))
          if (candidate) {
            word = candidate
            stop = j
          }
        }
        i = stop
        if (word) add(word, index + start, run.slice(start, bounds[stop]))
      }
    }
    return matches
  }

  replace(text: string, level: number, density: number) {
    const matches = this.match(text, level)
    if (!matches.length) return
    // Round the fractional word up for a stable fraction of passages. For
    // instance, at 5% only about one in ten two-word paragraphs gets a word.
    const trimmed = text.trim()
    const rank = matches.length === 1 && trimmed.length < 6 ? matches[0].rank : rankOf(trimmed)
    const quota = Math.ceil(matches.length * density / 100 - rank / 2 ** 32)
    if (quota <= 0) return
    const selected = quota < matches.length
      ? new Set([...matches].sort((a,b) => a.rank - b.rank).slice(0, quota))
      : undefined
    const marks: Mark[] = []
    let cursor = 0
    let output = ''
    for (const item of matches) {
      if (selected && !selected.has(item)) continue
      // Inspect the source, avoiding repeated flattening of the growing output.
      const between = text.slice(cursor, item.start)
      output += between
      if (endsWithLetter.test(between)) output += ' '
      const start = output.length
      output += item.word.en
      marks.push({ start, end: output.length, word: item.word, original: item.original })
      cursor = item.end
      if (startsWithLetter.test(text.slice(cursor, cursor + 2))) output += ' '
    }
    if (marks.length) return { text: output + text.slice(cursor), marks }
  }
}
