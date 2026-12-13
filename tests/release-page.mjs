export async function releasePage(browser, base, { width, height, dpr = 1, touch = false }) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, serviceWorkers: 'block'
  })
  return { page, activate: locator => touch ? locator.tap() : locator.click() }
}
