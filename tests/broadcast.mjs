// npm run build && node tests/broadcast.mjs
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

registerHooks({resolve(id,ctx,next){
  if(ctx.parentURL?.endsWith('.ts') && id.startsWith('.')) id=id.replace(/\.js$/,'.ts')
  return next(id,ctx)
}})
const {GameEngine}=await import('../src/core/GameEngine.ts')
const game=new GameEngine()
game.start(2,'morning')
game.p.seed=12
game.p.x=game.transmission.zone*12
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
let browser
try {
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'})
  for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
    const page=await browser.newPage({viewport})
    const errors=[]
    const home=await browser.newPage({viewport})
    home.on('pageerror',e=>errors.push(e.message))
    home.setDefaultTimeout(22000)
    await home.addInitScript(p=>localStorage.setItem('sonkurus.1.run',JSON.stringify(p)),{...game.p,origin:0,docs:8,x:21,day:2})
    await home.goto(server.resolvedUrls.local[0])
    await home.getByRole('button',{name:/Devam Et/}).click()
    await home.locator('.homeHud').click()
    assert.equal(await home.locator('.homeSteps li').count(),6)
    if(process.env.STREET_PREVIEW){
      await home.waitForTimeout(500)
      await home.screenshot({path:'journey-'+viewport.width+'.png'})
    }
    await home.locator('.answers .gold').click()
    await home.locator('.homeAction').click()
    await home.locator('.fileTicket').waitFor()
    for(let file=0;file<3;file++){
      await home.waitForTimeout(400)
      const code=await home.locator('.fileTicket b').textContent()
      await home.locator('.fileChoice').filter({hasText:code}).click()
    }
    await home.locator('.homeHud').waitFor()
    assert.equal(await home.evaluate(()=>JSON.parse(localStorage.getItem('sonkurus.1.run')).fileRound),3)
    await home.close()
    assert.deepEqual(errors,[])
    console.log(viewport.width,'Anahtar ve evrak OK')
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(12000)
    await page.addInitScript(p=>localStorage.setItem('sonkurus.1.run',JSON.stringify(p)),game.p)
    await page.goto(server.resolvedUrls.local[0])
    await page.getByRole('button',{name:/Devam Et/}).click()
    if(process.env.STREET_PREVIEW){
      await page.waitForTimeout(1300)
      await page.screenshot({path:'street-'+viewport.width+'.png'})
    }
    await page.getByRole('button',{name:/Harita/}).first().click()
    await page.locator('.fmGo').click()
    await page.locator('.answers button').first().click()
    await page.getByText('Ekmek sırası',{exact:true}).waitFor()
    assert.ok(await page.locator('.fmCard').evaluate(el=>el.scrollWidth<=el.clientWidth))
    await page.locator('.fmGo').click()
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sonkurus.1.run')).broadcast),'A')
    assert.deepEqual(errors,[])
    console.log(viewport.width,'İskele FM OK')
    await page.close()
    const stall=await browser.newPage({viewport})
    stall.on('pageerror',error=>errors.push(error.message))
    stall.setDefaultTimeout(10000)
    await stall.addInitScript(p=>localStorage.setItem('sonkurus.1.run',JSON.stringify(p)),{...game.p,x:21.5,time:1180,event:3})
    await stall.goto(server.resolvedUrls.local[0])
    await stall.getByRole('button',{name:/Devam Et/}).click()
    if(process.env.STREET_PREVIEW){
      await stall.waitForTimeout(1000)
      await stall.screenshot({path:'stall-'+viewport.width+'.png'})
    }
    await stall.locator('#actions button').click()
    await stall.getByRole('button',{name:/Kasaya geç/}).click()
    for(let j=0;j<3;j++){
      await stall.waitForTimeout(320)
      await stall.locator('.changeDue button').first().click()
    }
    await stall.locator('#actions button').waitFor()
    assert.equal(await stall.evaluate(()=>JSON.parse(localStorage.getItem('sonkurus.1.run')).cartShifts),1)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'Tezgâh OK')
    await stall.close()
    const street=await browser.newPage({viewport})
    street.on('pageerror',error=>errors.push(error.message))
    street.setDefaultTimeout(35000)
    await street.addInitScript(p=>localStorage.setItem('sonkurus.1.run',JSON.stringify(p)),{...game.p,x:0,seed:2,time:480})
    await street.goto(server.resolvedUrls.local[0])
    await street.getByRole('button',{name:/Devam Et/}).click()
    if(process.env.STREET_PREVIEW){
      await street.waitForTimeout(2100)
      await street.screenshot({path:'market-'+viewport.width+'.png'})
    }
    await street.locator('#ask.incident button').waitFor()
    if(process.env.STREET_PREVIEW)await street.screenshot({path:'incident-'+viewport.width+'.png'})
    await street.locator('#ask.incident button').click()
    await street.locator('.answers button').first().click()
    await street.locator('#actions').waitFor({state:'attached'})
    const run=await street.evaluate(()=>JSON.parse(localStorage.getItem('sonkurus.1.run')))
    assert.ok(run.encounters>0&&run.rep===1)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'Sokak olayı OK')
    await street.close()
  }
} finally {
  await browser?.close()
  server.httpServer.close()
}
