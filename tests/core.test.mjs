import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Lexicon, levels } from '../src/core.ts'

const dict = new Lexicon([
  ['天气','weather',0,'天氣'], ['今天','today',0], ['朋友','friend',0], ['生活','life',1],
  ['学习','learn',0,'學習'], ['英语','English',0,'英語'], ['阅读','read',1], ['城市','city',0],
  ['人工','manual',0], ['智能','smart',0], ['人工智能','artificial intelligence',3]
])
test('preserves punctuation, separates adjacent words and records exact offsets', () => {
  const result = dict.replace('🌤 今天天氣很好，学习英语！',0,100)
  assert.equal(result.text, '🌤 today weather 很好，learn English！')
  assert.deepEqual(result.marks.map(m => m.original), ['今天','天氣','学习','英语'])
  for (const m of result.marks) assert.equal(result.text.slice(m.start,m.end),m.word.en)
})
test('longer compounds win and cannot leak a different sense at an easier level', () => {
  assert.equal(dict.replace('人工智能',1,100), undefined)
  assert.equal(dict.replace('人工智能',3,100).text, 'artificial intelligence')
  assert.equal(dict.replace('学习，阅读，生活',0,100).text,'learn，阅读，生活')
  assert.equal(dict.replace('English only',5,100),undefined)
})
test('increasing density retains earlier matches and is reproducible', () => {
  const text = '学习、英语、朋友、城市、今天、天气、生活、阅读'
  const few = dict.replace(text,1,25)
  const more = dict.replace(text,1,75)
  assert.equal(few.marks.length,2)
  assert.equal(more.marks.length,6)
  assert.ok(few.marks.every(m => more.marks.some(n => m.original === n.original)))
  assert.deepEqual(dict.replace(text,1,25),few)
})
test('every vocabulary file has unique, valid entries and full graded coverage', () => {
  const all = new Set()
  const seen = new Set()
  for (const file of readdirSync('vocab').filter(x=>x.endsWith('.tsv'))) {
    const local = new Set()
    for (const line of readFileSync('vocab/'+file,'utf8').trim().split(/\r?\n/)) {
      const [level,zh,en,extra] = line.split('\t')
      assert.ok(levels.includes(level),line)
      assert.match(zh,/^\p{Script=Han}{2,}$/u)
      assert.match(en,/^[a-zA-Z '()’./,-]+$/)
      assert.equal(extra,undefined)
      assert.ok(!local.has(zh),zh)
      local.add(zh)
      all.add(zh)
      seen.add(level)
    }
  }
  assert.ok(all.size>=4500)
  assert.deepEqual([...seen].sort(),levels)
})
