import { build } from 'esbuild'
import { readFile, writeFile, cp, mkdtemp, rm, rename } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { Converter } from 'opencc-js'

const levels = ['A1','A2','B1','B2','C1','C2']
const words = new Map()
for (const source of ['daily', 'general', 'web', 'extra']) {
  const data = await readFile(`vocab/${source}.tsv`, 'utf8')
  for (const line of data.trim().split(/\r?\n/)) {
    const [level, zh, en, extra] = line.split('\t')
    const index = levels.indexOf(level)
    if (index === -1 || !/^\p{Script=Han}{2,}$/u.test(zh) || !en?.trim() || extra !== undefined) {
      throw Error(`Invalid word in ${source}: ${line}`)
    }
    const old = words.get(zh)
    if (!old || index < old[2] || source === 'extra') words.set(zh, [zh, en, index])
  }
}
const variants = ['tw', 'hk', 'twp'].map(to => Converter({ from: 'cn', to }))
const taken = new Set(words.keys())
for (const row of words.values()) {
  for (const convert of variants) {
    const v = convert(row[0])
    if (taken.has(v) || v.length < 2) continue
    taken.add(v)
    row.push(v)
  }
}
const rows = [...words.values()]
console.log(`${words.size} words, ${taken.size - words.size} alternative forms`)
console.log(levels.map((v,i) => v + ' ' + rows.filter(row => row[2] === i).length).join(' / '))
function vocabulary(entries) {
  return {
    name:'vocabulary',
    setup(build) {
      build.onResolve({filter:/^virtual:vocabulary$/}, () => ({path:'words',namespace:'dict'}))
      build.onLoad({filter:/.*/,namespace:'dict'}, () => ({contents: JSON.stringify(entries), loader:'json'}))
    }
  }
}
const shared = {bundle:true, format:'iife', target:'chrome105', charset:'utf8'}
const sample = await readFile('docs/index.html','utf8')
// The website only needs entries appearing in the fixed sample.
const excerpt = rows.filter(([zh])=>sample.includes(zh)).map(row=>row.slice(0,3))
await build({...shared, entryPoints:['src/site.ts'],outfile:'docs/preview.js',
  plugins:[vocabulary(excerpt)], banner:{js:'// Generated from src/site.ts with npm run build.'}})
for (const name of ['logo.svg','harbor.webp']) await cp('static/'+name,'docs/'+name)
const out = await mkdtemp('.lingoleaf-')
try {
  await cp('static',out,{recursive:true})
  await build({
    entryPoints: ['content','popup','read'].map(k => 'src/' + k + '.ts'),
    ...shared, outdir:out, plugins:[vocabulary(rows)]
  })
  for (const size of [16,32,48,128]) {
    await sharp('static/logo.svg', {density: 288}).resize(size).png().toFile(out + '/icon' + size + '.png')
  }
  await writeFile(out + '/NOTICE.txt', 'Traditional Chinese variants of the original entries were generated at build time using OpenCC (Apache-2.0) via opencc-js.\n\n' + await readFile('node_modules/opencc-js/LICENSE','utf8') + '\n' + await readFile('scripts/Apache-2.0.txt','utf8'))
  await rm('extension',{recursive:true,force:true})
  await rename(out,'extension')
  await rm('lingoleaf-chrome.zip',{force:true})
  execFileSync('zip',['-q','-X','-r','../lingoleaf-chrome.zip','.'],{cwd:'extension'})
} finally {
  await rm(out,{recursive:true,force:true})
}
