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
Object.assign(g.p,{seed:12,dog:true,x:1.2,time:630,event:1,blanket:true})
for(const i of [16,17,18,25])g.p.bag[i]=1
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
let browser
try{
  browser=await chromium.launch({channel:'chrome'})
  for(const mode of ['street','coat','reduced']){
    const page=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(45000)
    await page.addInitScript(({save,mode})=>{
      save.wardrobe=mode==='coat'?2:0
      localStorage.setItem('sonkurus.1.run',JSON.stringify(save))
      const draw=CanvasRenderingContext2D.prototype.drawImage
      window.strips={}
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
        if(img.src?.includes('/player/')){
          const name=img.src.split('/').pop().split('.')[0]
          ;(window.strips[name]??=[]).push(args[0]/args[2])
        }
        return draw.call(this,img,...args)
      }
    },{save:g.p,mode})
    await page.goto(server.resolvedUrls.local[0])
    await page.getByRole('button',{name:/Devam Et/}).click()
    await page.waitForFunction(()=>window.__GAME_DEBUG__.state==='PLAYING')
    assert.equal(await page.evaluate(()=>window.__GAME_DEBUG__.view),'pixel')
    const start=await page.evaluate(()=>window.__GAME_DEBUG__.playerPos.x)
    await page.keyboard.down('d')
    await page.waitForFunction(x=>window.__GAME_DEBUG__.playerPos.x>x+4,start)
    await page.keyboard.up('d')
    await page.waitForTimeout(550)
    const strip=mode==='coat'?'work_upgraded':'walk'
    const frames=await page.evaluate(k=>[...new Set(window.strips[k])],strip)
    assert.ok(frames.length>=3,JSON.stringify(frames))
    await page.keyboard.press('b')
    await page.waitForFunction(()=>window.strips.begging?.length)
    for(let i=0;i<3;i++){await page.keyboard.press('c');await page.waitForTimeout(300)}
    await page.keyboard.press('g')
    await page.waitForFunction(()=>window.strips.sleep_cardboard?.length)
    await page.waitForTimeout(1600)
    assert.deepEqual(await page.evaluate(()=>[...new Set(window.strips.sleep_cardboard)]),[3])
    await page.keyboard.press('g')
    assert.deepEqual(errors,[])
    console.log(mode,'OK')
    await page.close()
  }
}finally{await browser?.close();server.httpServer.close()}
