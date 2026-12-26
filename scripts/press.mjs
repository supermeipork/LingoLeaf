import { mkdir, copyFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launch } from '../tests/launch.mjs'

const {context,base} = await launch()
try {
  await mkdir('docs/media',{recursive:true})
  const site=await context.newPage()
  await site.setViewportSize({width:1280,height:640})
  await site.goto(pathToFileURL(resolve('docs/index.html')).href)
  await site.evaluate(()=>{
    const brand=document.querySelector('.brand')
    document.querySelector('nav').replaceWith(Object.assign(document.createElement('span'),{textContent:'CHROME   /   A1 — C2'}))
    document.querySelector('header').style.cssText='height:92px;letter-spacing:2px;color:#18614f;font-weight:600'
    brand.style.cssText='letter-spacing:0;font-size:29px'
    document.querySelector('.ctas').remove()
    document.querySelector('#hero').style.cssText='width:100%;padding-top:0'
    document.querySelector('#hero p').style.cssText='margin:19px auto 29px;font-size:22px'
    const scene=document.querySelector('.scene')
    scene.style.cssText='margin:0 auto;width:100%;height:370px;object-fit:cover;border-radius:0'
  })
  await site.screenshot({path:'docs/share.jpg',type:'jpeg',quality:94})
  const page=await context.newPage()
  await page.setViewportSize({width:1250,height:800})
  await page.goto(base+'/read.html')
  await page.waitForFunction(()=>document.querySelector('#count').textContent.includes('处'))
  await page.waitForFunction(()=>document.querySelector('.cover').naturalWidth>0)
  const snap = async (frame)=>{
    await page.mouse.move(3,4)
    await page.waitForTimeout(350)
    await page.screenshot({path:`tests/artifacts/step${frame}.png`,clip:{x:36,y:94,width:1178,height:668}})
  }
  await page.click('.levels button:nth-child(1)')
  await snap(1)
  await page.click('.levels button:nth-child(3)')
  await snap(2)
  const coords=await page.evaluate(()=>{
    const m=[...CSS.highlights.get('lingoleaf-word')].find(r=>r.startContainer.data.slice(r.startOffset,r.endOffset)==='seagull')
    const range=document.createRange()
    range.setStart(m.startContainer,m.startOffset)
    range.setEnd(m.endContainer,m.endOffset)
    const rect=range.getBoundingClientRect()
    return [rect.x+rect.width/2,rect.y+rect.height/2]
  })
  await page.mouse.click(...coords)
  await page.waitForSelector('lingoleaf-card')
  await snap(3)
  await page.screenshot({path:'docs/media/reader.jpg',type:'jpeg',quality:95})
  await page.keyboard.press('Escape')
  await page.click('.levels button:nth-child(5)')
  await snap(4)
  await copyFile('tests/artifacts/popup.png','docs/media/popup.png')
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','1/2','-start_number','1','-i','tests/artifacts/step%d.png','-vf','scale=1040:-2:flags=lanczos','-loop','0','-c:v','libwebp_anim','-quality','87','-compression_level','5','docs/media/levels.webp'])
} finally { await context.close() }
