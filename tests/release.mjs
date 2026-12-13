import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import { chromium } from 'playwright-core'

const { PREVIEW_URL, CDP_PORT, PACKAGE_SHA256, MANIFEST_SHA256, REPORT_PATH } = process.env
const base = new URL(PREVIEW_URL)
assert.equal(base.hostname, '127.0.0.1')
assert.equal(base.protocol, 'http:')
assert.match(PACKAGE_SHA256, /^[a-f0-9]{64}$/)

async function verifiedBytes(path, expected) {
  const url = new URL(path, base)
  assert.equal(url.origin, base.origin)
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) })
  assert.equal(response.status, 200, path)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.ok(bytes.length > 0)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, path)
  return bytes
}

const manifest = JSON.parse(await verifiedBytes('/assets/release.json', MANIFEST_SHA256))
for (const [path, hash] of Object.entries(manifest.files)) await verifiedBytes(path, hash)
await verifiedBytes('/', manifest.files['index.html'])

const browser = await chromium.connectOverCDP('http://127.0.0.1:' + Number(CDP_PORT))
const report = {
  release: manifest.id, packageSha256: PACKAGE_SHA256, manifestSha256: MANIFEST_SHA256,
  platform: [os.platform(), os.release(), os.arch()].join(' '),
  chromium: browser.version(), emulated: true, checks: []
}

async function checkPage(path, views, target) {
  const { width, height, dpr, touch } = target
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch,
    isMobile: touch, serviceWorkers: 'block'
  })
  page.setDefaultTimeout(20000)
  let failed = false
  page.on('pageerror', () => { failed = true })
  page.on('response', response => { if (response.status() >= 400) failed = true })
  const activate = locator => touch ? locator.tap() : locator.click()
  try {
    await page.goto(new URL(path, base).href)
    assert.equal(await page.locator('meta[name="game-release"]').getAttribute('content'), manifest.id)
    for (const view of views) {
      console.log(width + 'x' + height, view)
      if (view === 'pixel') {
        await activate(page.getByRole('button', { name: 'Ses ve Grafik Kalitesi' }))
        await page.getByText('Sürüm · ' + manifest.id, { exact: true }).waitFor()
      } else if (view === 'scene25d') {
        await activate(page.getByRole('button', { name: /Görünüm · Piksel sanatı/ }))
      } else assert.equal(view, 'street3d')

      await page.waitForFunction(expected => {
        if (expected === 'street3d') return document.querySelector('#pixel-canvas-container')?.dataset.view === expected
        const debug = window.__GAME_DEBUG__
        return debug?.view === expected && (expected === 'pixel' || debug.drawCalls > 0)
      }, view)
      const canvas = page.locator(view === 'street3d' ? '#pixel-canvas-container canvas' : '#stage canvas')
      await canvas.waitFor()
      const observed = await canvas.evaluate(node => {
        const view = node.parentElement.dataset.view || window.__GAME_DEBUG__?.view
        const gl = view === 'pixel' ? null : node.getContext('webgl2')
        return {
          width: innerWidth, height: innerHeight, dpr: devicePixelRatio, touch: navigator.maxTouchPoints > 0,
          view, ready: node.width > 0 && node.height > 0 && (gl ? !gl.isContextLost() : !!node.getContext('2d')),
          fits: document.documentElement.scrollWidth <= innerWidth
        }
      })
      assert.deepEqual(observed, { ...target, view, ready: true, fits: true })
      assert.ok(!failed)
      report.checks.push({ path, ...observed })
    }
  } finally {
    await page.close()
  }
}

try {
  for (const target of manifest.targets) {
    for (const [path, views] of Object.entries(manifest.pages)) await checkPage(path, views, target)
  }
  await writeFile(REPORT_PATH, JSON.stringify({ ...report, verified: true, testedAt: new Date() }, null, 2))
} finally {
  await browser.close()
}
