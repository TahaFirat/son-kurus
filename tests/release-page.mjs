// Windows'ta tek süreçli Chromium yeni gizli oturum açamıyor.
// Yayın betiğinin geçici profilinde her senaryodan önce test verilerini temizle.
export async function releasePage(browser, base, { width, height, dpr = 1, touch = false }) {
  const viewport = { width, height }
  if (process.env.RELEASE_SINGLE_PROCESS !== '1') {
    const page = await browser.newPage({
      viewport, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, serviceWorkers: 'block'
    })
    return { page, activate: locator => touch ? locator.tap() : locator.click() }
  }
  const context = browser.contexts()[0]
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  await session.send('Storage.clearDataForOrigin', { origin: base.origin, storageTypes: 'all' })
  await session.send('Network.setCacheDisabled', { cacheDisabled: true })
  await session.send('Emulation.setDeviceMetricsOverride', {
    ...viewport, screenWidth: width, screenHeight: height, deviceScaleFactor: dpr, mobile: touch
  })
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: touch })
  async function activate(locator) {
    if (!touch) return locator.click()
    await locator.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await locator.boundingBox()
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }]
    })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  return { page, activate }
}
