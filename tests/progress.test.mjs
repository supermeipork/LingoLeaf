import test from 'node:test'
import assert from 'node:assert/strict'
import { effectiveDensity } from '../src/storage.ts'
test('weekly increase is opt-in, preserves the selected base level and caps at 100%', () => {
  const day = 86400000
  const start = 100 * day
  assert.equal(effectiveDensity(45, 0, start),45)
  assert.equal(effectiveDensity(45, start, start-day),45)
  assert.equal(effectiveDensity(45, start, start+7*day-1),45)
  assert.equal(effectiveDensity(45, start, start+7*day),50)
  assert.equal(effectiveDensity(45, start, start+23*day),60)
  assert.equal(effectiveDensity(95, start, start+365*day),100)
})
