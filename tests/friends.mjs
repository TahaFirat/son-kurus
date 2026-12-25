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
g.start(2,'morning');g.p.seed=12
g.requestHelp(0);assert.ok(g.shareFood())
for(let i=0;i<2;i++){g.rest(true,'test');g.morning()}
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
let browser
try{
  browser=await chromium.launch({channel:'chrome'})
  for(const width of [390,1366]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:768}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(18000)
    await page.addInitScript(p=>{
      const key='sonkurus.1.run'
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(p))
    },g.p)
    await page.goto(server.resolvedUrls.local[0])
    const resume=()=>page.getByRole('button',{name:/Devam Et/}).click()
    await resume()
    await page.locator('#ask.returning button').filter({hasText:'Sevgi'}).click()
    await page.locator('.reunionStory').filter({hasText:'simidini'}).waitFor()
    await page.waitForTimeout(450)
    await page.screenshot({path:'tanidik-'+width+'.png'})
    await page.locator(width===390?'.passVisit':'.acceptVisit').click()
    await page.reload();await resume()
    assert.equal(await page.locator('#ask.returning').count(),0)
    await page.keyboard.press('j')
    await page.getByText(/Sevgi · Güven/).waitFor()
    const m=await page.evaluate(()=>JSON.parse(localStorage.getItem('sonkurus.1.run')).friends[0])
    assert.equal(m.stage,width===390?'relay':'accepted')
    assert.deepEqual(errors,[])
    console.log(width,m.stage,'OK')
    await page.close()
  }
}finally{await browser?.close();server.httpServer.close()}
