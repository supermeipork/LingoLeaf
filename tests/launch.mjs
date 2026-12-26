import { chromium } from 'playwright'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

export async function launch() {
  const extension = resolve(process.env.EXTENSION_PATH || "extension")
  const cache = resolve(homedir(),'.cache/ms-playwright')
  const fallback = existsSync(cache) ? readdirSync(cache).reverse()
    .map(item => resolve(cache, item, 'chrome-linux64/chrome')).find(existsSync) : undefined
  const installed = chromium.executablePath()
  const executablePath = process.env.CHROME || (existsSync(installed) ? installed : fallback)
  mkdirSync('tests/artifacts', {recursive:true})
  const context = await chromium.launchPersistentContext('',{
    executablePath, channel:'chromium', headless:true,
    args:[`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    viewport:{width:1320,height:968}
  })
  const errors = []
  context.on('weberror', e => errors.push(String(e.error())))
  context.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker')
  const base = new URL(worker.url()).origin
  return {context, worker, base:base === 'null' ? worker.url().replace('/welcome.js','') : base, errors}
}
