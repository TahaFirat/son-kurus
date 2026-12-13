// Run with Node and Playwright against the running preview:
// PREVIEW_URL=http://127.0.0.1:8000 node tests/preview.spec.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { releasePage } from './release-page.mjs'

function safeTest(run) {
  return async context => {
    try {
      await run(context)
    } catch {
      const error = new Error('Önizleme denetimi başarısız oldu.')
      error.stack = error.message
      throw error
    }
  }
}

test('Canlı önizleme açılır ve kullanıcı girişine yanıt verir', safeTest(async t => {
  const url = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:' + (process.env.PORT || '8000'))
  assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
  const { chromium } = createRequire(import.meta.url)('playwright-core')
  assert.match(process.env.CDP_PORT ?? '', /^[0-9]{1,5}$/, 'Açık test tarayıcısının bağlantı noktası gerekli')
  const browser = await chromium.connectOverCDP('http://127.0.0.1:' + Number(process.env.CDP_PORT))
  t.after(safeTest(() => browser.close()))
  for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await t.test(`${viewport.width} px`, safeTest(async check => {
      const { page } = await releasePage(browser, url, viewport)
      check.after(safeTest(() => page.close()))
      page.setDefaultTimeout(6000)
      const errors = new Set()
      const assets = new Map()
      page.on('pageerror', () => errors.add('Sayfa hatası'))
      page.on('console', message => {
        if (message.type() === 'error') errors.add('Konsol hatası')
      })
      page.on('requestfailed', () => errors.add('İstek başarısız'))
      page.on('response', response => {
        if (response.status() >= 400) errors.add(`HTTP ${response.status()}`)
        const type = response.request().resourceType()
        if (type === 'script' || type === 'stylesheet') assets.set(response.url(), response)
      })
      await page.exposeFunction('reportResourceError', () => errors.add('Kaynak yüklenemedi'))
      await page.addInitScript(() => {
        window.addEventListener('error', ({ target }) => {
          if (target instanceof Element) window.reportResourceError()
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
        assert.ok(assets.has(path), 'Tarayıcı kaynağı istemedi')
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
      for (const response of assets.values()) {
        assert.ok(response.ok(), 'Kaynak isteği başarısız')
        const mime = response.request().resourceType() === 'script'
          ? /^(?:text|application)\/(?:java|ecma)script\b/i
          : /^text\/css\b/i
        assert.ok(mime.test(response.headers()['content-type'] ?? ''), 'Kaynak türü hatalı')
        assert.ok((await response.text()).trim(), 'Boş kaynak')
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Sayfa yatay olarak taşıyor')
      assert.deepEqual([...errors], [])
    }))
  }
}))
