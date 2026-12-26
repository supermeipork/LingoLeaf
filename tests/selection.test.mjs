import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Lexicon, levels } from '../src/core.ts'

// Exercise the shipped Simplified Chinese terms without requiring a prior build.
const rows = new Map()
for (const source of ['daily', 'general', 'web', 'extra']) {
  for (const line of readFileSync(`vocab/${source}.tsv`, 'utf8').trim().split(/\r?\n/)) {
    const [level, zh, en] = line.split('\t')
    const index = levels.indexOf(level)
    if (!rows.has(zh) || index < rows.get(zh)[2] || source === 'extra') {
      rows.set(zh, [zh, en, index])
    }
  }
}
const dictionary = new Lexicon([...rows.values()])

test('short passages collectively follow the requested density, even below one word', () => {
  const size = 1500
  for (const terms of [['今天'], ['今天', '明天'], ['今天', '明天', '昨天']]) {
    for (const density of [5, 45, 90]) {
      let count = 0
      for (let i = 0; i < size; i++) {
        const text = `第 ${i} 条：${terms.join('、')}`
        const n = dictionary.replace(text, 0, density)?.marks.length ?? 0
        assert.ok(Math.abs(n - terms.length * density / 100) < 1)
        count += n
      }
      const observed = 100 * count / (terms.length * size)
      assert.ok(Math.abs(observed - density) < 3, `${terms} at ${density}% got ${observed}%`)
    }
  }
})

test('repeated occurrences are distributed, reproducible and retained at higher densities', () => {
  const text = Array(40).fill('学习').join('、')
  const sample = density => dictionary.replace(text, 0, density).text.split('、')
  const low = sample(25)
  const high = sample(75)
  assert.deepEqual(sample(25), low)
  assert.equal(low.filter(word => word === 'learn').length, 10)
  assert.equal(high.filter(word => word === 'learn').length, 30)
  assert.ok(low.slice(20).includes('learn'))
  assert.ok(low.every((word, i) => word !== 'learn' || high[i] === 'learn'))
})

test('all six levels admit their own and earlier terms without splitting harder ones', () => {
  const terms = levels.map((_, index) => [...rows.values()].find(row => row[2] === index)[0])
  for (const level of levels.keys()) {
    const result = dictionary.replace(terms.join('，'), level, 100)
    assert.deepEqual(result.marks.map(mark => mark.original), terms.slice(0, level + 1))
  }
  assert.equal(dictionary.replace('知识分子和数字人民币', 1, 100), undefined)
})

test('matches complete expressions even when a particle shares a segment with their final character', () => {
  for (const [text, expected] of [
    ['用户名和密码', 'username 和 password'],
    ['文件名和文件大小', 'file name 和 file size'],
    ['火车站在哪里？', 'train station 在 where？'],
    ['缓存在哪里？', 'cache 在 where？'],
    ['生物学的研究成果', 'biology 的 research findings']
  ]) assert.equal(dictionary.replace(text, 5, 100).text, expected)
  assert.equal(dictionary.replace('有没有空', 5, 100), undefined)
})

test('distinguishes common compound senses from unrelated literal translations', () => {
  const text = '知识分子、分子、数字时代、数字人民币、生活水平、阅读水平、苹果手机、苹果汁'
  const result = dictionary.replace(text, 5, 100)
  assert.deepEqual(result.marks.map(m => m.word.en), [
    'intellectual', 'molecule', 'digital age', 'digital yuan', 'standard of living',
    'reading level', 'iPhone', 'apple juice'
  ])
  assert.equal(dictionary.replace('我会计较', 5, 100), undefined)
})

test('long mixed passages preserve UTF-16 offsets, spacing and punctuation', () => {
  const part = '𠮷今天学习英语𠮷，🌧️天气！'
  const expected = '𠮷 today learn English 𠮷，🌧️weather！'
  const result = dictionary.replace(part.repeat(2000), 0, 100)
  assert.equal(result.marks.length, 8000)
  assert.equal(result.text, expected.repeat(2000))
  for (const { start, end, word } of result.marks) {
    assert.equal(result.text.slice(start, end), word.en)
  }
})
