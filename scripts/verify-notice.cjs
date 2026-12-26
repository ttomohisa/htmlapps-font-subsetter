'use strict';
// Run with Playwright available: node scripts/verify-notice.cjs [html-or-url] [chromium|firefox|webkit] font.ttf
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const [file = path.join(__dirname, '../dist/index.html'), engine = 'chromium', font] = process.argv.slice(2);
const url = /^(?:file:|https?:)/.test(file) ? file : pathToFileURL(path.resolve(file)).href;
async function check(browser, lang, width, rotate) {
  const size = width === 320 ? {width, height:640} : {width, height:390};
  const page = await browser.newPage({
    locale:lang, viewport:rotate ? {width:390, height:844} : size,
    hasTouch:true, isMobile:engine !== 'firefox', reducedMotion:'reduce'
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const $ = selector => page.locator(selector);
  try {
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await $('#languageButton').waitFor();
    if (await page.evaluate(() => document.documentElement.lang.slice(0, 2)) !== lang) {
      await $('#languageButton').tap();
    }
    await page.waitForFunction(lang => document.documentElement.lang.startsWith(lang), lang);
    assert(font, 'Pass the path to a small test font as the last argument');
    await $('#fontFileInput').setInputFiles(font);
    await $('[data-remove-id]').waitFor();
    if (lang === 'en') assert.equal(await $('#fontCount + span').innerText(), 'file');
    await $('#appToast.show').waitFor();
    if (rotate) {
      await page.waitForTimeout(180);
      if (width === 320) {
        await page.setViewportSize({width:844, height:390});
        await page.waitForTimeout(180);
      }
      await page.setViewportSize(size);
    }
    await page.waitForTimeout(270);
    const target = $(width === 320 ? '[data-remove-id]' : '#selectFontsButton');
    // Probe the center before Playwright can auto-scroll or wait for the notice to disappear.
    const hit = await target.evaluate(el => {
      const toast = document.querySelector('#appToast.show');
      if (!toast) throw Error('Notice expired before the tap');
      const b = toast.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const overlap = rect => Math.min(b.right, rect.right) - Math.max(b.left, rect.left) > 0.5 &&
        Math.min(b.bottom, rect.bottom) - Math.max(b.top, rect.top) > 0.5;
      const visible = b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 &&
        b.width > 0 && b.height > 0 && getComputedStyle(toast).visibility === 'visible' && Number(getComputedStyle(toast).opacity) > 0;
      el.addEventListener('pointerdown', event => {
        window.noticeTap = event.isTrusted && event.pointerType === 'touch' && toast.classList.contains('show');
      }, { once:true });
      return { x, y, visible, message:toast.innerText.trim(), hit:el.contains(top), clear:!overlap(r),
        headerFree:[...document.querySelectorAll('[data-bk-action]')].every(btn => !overlap(btn.getBoundingClientRect())),
        fits:document.documentElement.scrollWidth <= innerWidth + 1 };
    });
    if (process.env.NOTICE_SHOTS) {
      await page.screenshot({path:path.join(process.env.NOTICE_SHOTS, [lang, width, rotate?'turn':'still'].join('-')+'.png')});
    }
    assert(hit.visible && hit.message && hit.hit && hit.clear && hit.headerFree && hit.fits, JSON.stringify(hit));
    const picker = width === 844 ? page.waitForEvent('filechooser') : null;
    await page.touchscreen.tap(hit.x, hit.y);
    assert(await page.evaluate(() => window.noticeTap), 'Expected a trusted touch while the notice was visible');
    if (picker) {
      assert.equal(await (await picker).element().getAttribute('id'), 'fontFileInput');
    } else {
      await $('[data-remove-id]').waitFor({state:'detached'});
      if (lang === 'en') assert.equal(await $('#fontCount + span').innerText(), 'files');
      await $('#appToastAction').tap();
      await $('[data-remove-id]').waitFor();
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.context().close();
  }
}

(async () => {
  const browser = await require('playwright')[engine].launch(process.env.NOTICE_CHANNEL ? {channel:process.env.NOTICE_CHANNEL} : {});
  let failures = 0;
  try {
    for (const lang of ['ja', 'en']) for (const width of [320, 844]) for (const rotate of [false, true]) {
      try {
        await check(browser, lang, width, rotate);
        console.log('PASS', engine, lang, width, rotate ? 'turn' : 'still');
      } catch (err) {
        failures++;
        console.error('FAIL', engine, lang, width, rotate, err);
      }
    }
  } finally {
    await browser.close();
  }
  if (failures) process.exitCode = 1;
})().catch(err => { console.error(err); process.exitCode = 1; });
