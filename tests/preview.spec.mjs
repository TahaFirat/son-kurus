// Run with Node and Playwright against the running preview:
// PREVIEW_URL=http://127.0.0.1:8000 node tests/preview.spec.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { releasePage } from './release-page.mjs'

const url = new URL(process.env.PREVIEW_URL || `http://127.0.0.1:${process.env.PORT || '8000'}`)
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))

test('Canlı önizleme açılır ve kullanıcı girişine yanıt verir', async t => {
  const { chromium } = createRequire(import.meta.url)('playwright-core')
  const browser = process.env.CDP_PORT
    ? await chromium.connectOverCDP("http://127.0.0.1:" + Number(process.env.CDP_PORT))
    : await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--no-sandbox', '--disable-crash-reporter', '--disable-breakpad', '--noerrdialogs', '--disable-dev-shm-usage'],
      })
  t.after(() => browser.close())
  for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await t.test(`${viewport.width} px`, async check => {
      const { page } = await releasePage(browser, url, viewport)
      check.after(() => page.close())
      page.setDefaultTimeout(6000)
      const errors = new Set()
      const assets = new Map()
      page.on('pageerror', error => errors.add(error.message))
      page.on('console', message => {
        if (message.type() === 'error') errors.add(message.text())
      })
      page.on('requestfailed', request => {
        errors.add(`${request.failure()?.errorText} ${request.url()}`)
      })
      page.on('response', response => {
        if (response.status() >= 400) errors.add(`HTTP ${response.status()} ${response.url()}`)
        const type = response.request().resourceType()
        if (type === 'script' || type === 'stylesheet') assets.set(response.url(), response)
      })
      await page.exposeFunction('reportResourceError', path => errors.add(`Yüklenemedi: ${path}`))
      await page.addInitScript(() => {
        window.addEventListener('error', ({ target }) => {
          if (target instanceof Element) window.reportResourceError(target.src || target.href || target.tagName)
        }, true)
      })

      await page.goto(url.href, { waitUntil: 'load' })
      assert.deepEqual([...errors], [])
      const entries = await page.evaluate(() => ({
        scripts: Array.from(document.querySelectorAll('script[src]'), node => node.src),
        styles: Array.from(document.querySelectorAll('link[rel~="stylesheet"]'), node => node.href)
      }))
      assert.ok(entries.scripts.length && entries.styles.length, 'Betik veya stil bağlantısı eksik')
      for (const path of [...entries.scripts, ...entries.styles]) {
        assert.ok(assets.has(path), `Tarayıcı kaynağı istemedi: ${path}`)
      }

      const newGame = page.getByRole('button', { name: /Yeni Oyun/i })
      const shortcut=page.locator('.shortcut')
      assert.equal(await shortcut.isVisible(),viewport.width>579)
      const wordmark=await page.locator('.wordmark').boundingBox()
      const sound=await page.locator('.menu .corner').boundingBox()
      assert.ok(wordmark.y>sound.y+sound.height || wordmark.x+wordmark.width<sound.x)
      const start = page.locator('#start-game-btn')
      if (await newGame.isVisible()) {
        await newGame.click()
        const prompt = page.getByText('Nereden başlıyorsun?', { exact: true })
        await prompt.waitFor()
        await page.locator('button.origin').first().click()
        await prompt.waitFor({ state: 'hidden' })
      } else if (await start.isVisible()) {
        await start.click()
        await start.waitFor({ state: 'hidden' })
      } else {
        await page.waitForFunction(() => window.__GAME_DEBUG__?.state === 'playing')
      }
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.getByRole('button',{name:'Sesi kapat'}).click()
      await page.keyboard.press('e')
      await page.getByRole('button',{name:/Çiçekçi Lale/}).waitFor()
      await page.keyboard.press('Enter')
      await page.locator('.speech strong',{hasText:'Lale'}).waitFor()
      const branch=viewport.width===390?1:0
      const answer=page.locator('.answers button').nth(branch)
      assert.ok(await page.locator('.panel').evaluate(el=>el.scrollWidth<=el.clientWidth))
      if(branch)await answer.dblclick()
      else await page.keyboard.press('Enter')
      await page.locator('#notice',{hasText:'Deftere eklendi'}).waitFor()
      await page.reload()
      await page.getByRole('button',{name:/Devam Et/}).click()
      await page.keyboard.press('j')
      await page.getByRole('button',{name:/Tamamlandı.*Tekir/}).click()
      await page.locator('.tasks article',{hasText:branch?'söylemedim':'söyledim'}).waitFor()
      assert.ok(await page.locator('.panel').evaluate(el=>el.scrollWidth<=el.clientWidth))
      if(branch)await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'Mahalle haritası'}).click()
      assert.equal(await page.locator('.district').count(),6)
      assert.equal(await page.locator('.stop').count(),30)
      await page.locator('.district button').nth(1).click()
      await page.locator('#route',{hasText:'2. blok'}).waitFor()
      await page.keyboard.press('j')
      await page.locator('.diary').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'Çanta'}).click()
      await page.locator('.slots article').first().waitFor()
      await page.keyboard.press('Escape')
      await page.waitForLoadState('networkidle')
      assert.deepEqual([...errors], [])
      for (const [path, response] of assets) {
        assert.ok(response.ok(), path)
        const mime = response.request().resourceType() === 'script'
          ? /^(?:text|application)\/(?:java|ecma)script\b/i
          : /^text\/css\b/i
        assert.match(response.headers()['content-type'] ?? '', mime, path)
        assert.ok((await response.text()).trim(), `Boş kaynak: ${path}`)
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Sayfa yatay olarak taşıyor')
      assert.deepEqual([...errors], [])
    })
  }
})
