import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
registerHooks({resolve(id,ctx,next){
  if(ctx.parentURL?.endsWith('.ts')&&id.startsWith('.'))id=id.replace(/\.js$/,'.ts')
  return next(id,ctx)
}})
const {GameEngine}=await import('../src/core/GameEngine.ts')
const g=new GameEngine()
g.start(0,'morning')
Object.assign(g.p,{x:68.6,time:1185,seed:12,event:3})
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
let browser
try{
  browser=await chromium.launch({channel:'chrome'})
  for(const width of [960,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:620}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(16000)
    await page.addInitScript(p=>{
      localStorage.setItem('sonkurus.1.run',JSON.stringify(p))
      const draw=CanvasRenderingContext2D.prototype.drawImage
      window.frames=[]
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
        if(img.src?.endsWith('rummage_trash.png'))window.frames.push(args[0]/50)
        return draw.call(this,img,...args)
      }
    },g.p)
    await page.goto(server.resolvedUrls.local[0])
    await page.getByRole('button',{name:/Devam Et/}).click()
    await page.locator('#actions button').filter({hasText:'Çöp'}).waitFor()
    await page.waitForTimeout(900)
    await page.keyboard.press('Shift+f')
    await page.waitForFunction(()=>window.frames.includes(1))
    await page.screenshot({path:'arama-'+width+'.png'})
    await page.waitForFunction(()=>window.frames.includes(4))
    const frames=await page.evaluate(()=>[...new Set(window.frames)])
    assert.deepEqual(frames,[0,1,2,3,4])
    await page.keyboard.down('d')
    await page.waitForFunction(()=>document.querySelector('#actions button')?.textContent.match(/ateş|ısın/i))
    await page.keyboard.press('t')
    await page.keyboard.up('d')
    await page.waitForTimeout(350)
    await page.screenshot({path:'ates-'+width+'.png'})
    assert.deepEqual(errors,[])
    console.log(width,frames,'OK')
    await page.close()
  }
}finally{await browser?.close();server.httpServer.close()}
