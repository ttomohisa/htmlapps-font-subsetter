'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const buildSelector = 'details.build-details';

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {});
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'font-subsetter.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [601, 568], [600, 568], [360, 640], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            assert.equal(await page.locator('[data-i18n="localBadge"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            assert.equal(await page.locator('.local-badge').isVisible(), page.viewportSize().width > 820 && (width > 600), label + ': desktop-only privacy badge');
            assert.equal(await page.locator('.brand-meta').isVisible(), width > 600, label + ': no secondary header copy on phones');
            assert.equal(await page.locator('#versionBadge').count(), 0, label);
            assert.equal(await page.locator('h1.sr-only').evaluate(el => el.getBoundingClientRect().width), 1, label);
            assert.equal(await page.locator('[data-i18n="lead"]').innerText(), language === 'ja' ? '必要な文字だけを残したWOFF2フォントを作れます。' : 'Create a WOFF2 font with just the characters you use.', label);
            if (await page.locator('.local-badge').isVisible()) assert.ok(await page.locator('.local-badge').evaluate(el => {
              const box = el.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el.querySelector('[data-i18n="localBadge"]'));
              return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
                && [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
            }), label + ': badge text fits');
            assert.equal(await page.locator('main').locator(buildSelector).count(), 0, label);
            assert.equal(await page.locator('footer').isVisible(), page.viewportSize().width > 820, label);
            assert.equal(await page.locator('.app-mobile-bottom-bar').isVisible(), width <= 600, label + ': functional navigation preserved');

            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');
            const drop = page.locator('#fontDropZone');
            assert.equal(await drop.locator('.drop-title').isVisible(), width > 600, label + ': drag copy desktop only');
            const initialHeight = (await drop.boundingBox()).height;
            assert.ok(await drop.locator('.drop-icon path').count() > 0, label + ': down-arrow icon exists');


            if ([320, 1360].includes(width) && language === 'ja') {
              const picker = page.locator('#selectFontsButton');
              const [chooser] = await Promise.all([page.waitForEvent('filechooser'), picker.click()]);
              assert.equal(await chooser.element().getAttribute('id'), 'fontFileInput');
              await chooser.setFiles(path.resolve(__dirname, '..', 'tests/fixtures/synthetic-cmap12-nonzero.ttf'));
              await page.waitForFunction(() => document.querySelector('#fontDropReady')?.textContent === '1 / 1');
              const loadedHeight = (await drop.boundingBox()).height;
              assert.ok(loadedHeight < initialHeight - 18 && loadedHeight < 88, label + ': compact pane after load');
              assert.ok(await picker.isVisible(), label + ': adding more is available');
              assert.equal(await drop.locator('.drop-title').isVisible(), false, label + ': no prompt after load');
              await page.locator('#clearFontsButton').click();
              assert.equal(await page.locator('#fontDropStatus').isVisible(), false, label + ': empty state restored');
              await page.locator('#appToastAction').click();
              assert.equal(await page.locator('#fontDropReady').textContent(), '1 / 1', label + ': undo restores compact state');
            }
            await page.locator('#helpButton').click();
            const body = page.locator('#helpDialog .dialog-body');
            assert.ok(await body.evaluate(el => el.lastElementChild.matches('details.build-details')), label);
            assert.equal(await page.locator(buildSelector).count(), 1, label);
            assert.equal(await page.locator(buildSelector).isVisible(), true, label);
            for (const id of ['buildVersion', 'builtAt', 'appLicenseText', 'footerVersion', 'thirdPartyNoticesLink']) assert.equal(await page.locator('#' + id).count(), 1, label);

            {
              const summary = page.locator(buildSelector).locator(':scope > summary');
              await summary.focus();
              await page.keyboard.press('Enter');
              assert.equal(await page.locator(buildSelector).getAttribute('open'), '', label);
              assert.equal(await page.locator('#buildVersion').innerText(), await page.locator('#footerVersion').textContent(), label);
              assert.match(await page.locator('#builtAt').innerText(), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/, label);
            }
            await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalItem = page.locator('#thirdPartyNoticesLink');
            await finalItem.scrollIntoViewIfNeeded();
            const finalBox = await finalItem.boundingBox(), bodyBox = await body.boundingBox();
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            const headerBox = await page.locator('#helpDialog .dialog-header').boundingBox();
            assert.ok(headerBox && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            const dialogBox = await page.locator('#helpDialog').boundingBox();
            assert.ok(dialogBox.y > 1, label + ': top coordinate is genuine backdrop');
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, 1);
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            await page.locator('#helpButton').click();
            await page.locator('#closeHelpButton').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, 1);
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            if (width === 320) {
              await page.locator('[data-mobile-key="characters"]').click();
              assert.equal(await page.locator('[data-i18n="sourceDropTitle"]').isVisible(), false, label);
              assert.ok(await page.locator('#selectSourcesButton').isVisible(), label);
              await page.locator('[data-mobile-key="fonts"]').click();
            }
            // Exercise embedded WASM and export after Help closes, using only the
            // repository's original synthetic rectangle-glyph font fixture.
            if (language === 'en' && width === 1360 && file.startsWith('dist/')) {
              await page.setInputFiles('#fontFileInput', path.resolve(__dirname, '..', 'tests/fixtures/synthetic-cmap12-nonzero.ttf'));
              await page.waitForFunction(() => document.querySelector('#summaryReady')?.textContent.trim() === '1 / 1');
              await page.locator('#subsetText').fill('A');
              const filename = page.locator('#batchFontList [data-output-field="filename"]');
              await filename.fill('mobile-help-probe');
              await filename.blur();
              await page.locator('#createFontButton').click();
              await page.waitForFunction(() => document.querySelectorAll('#batchResultList .batch-result-row').length === 1, null, { timeout: 60000 });
              assert.equal(await page.locator('#batchResultList .failed').count(), 0, label + ': synthetic WOFF2 generation');
              const downloadPromise = page.waitForEvent('download');
              await page.locator('[data-download-result-id]').first().click();
              const download = await downloadPromise;
              assert.equal(download.suggestedFilename(), 'mobile-help-probe.woff2');
              const bytes = fs.readFileSync(await download.path());
              assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');
              assert.equal(bytes.readUInt32BE(8), bytes.length);
              assert.equal(await page.evaluate(async data => {
                const font = new FontFace('MobileHelpExportProbe', new Uint8Array(data));
                await font.load();
                return font.status;
              }, [...bytes]), 'loaded', label + ': exported font reloads');
              assert.ok((await page.locator('#packageCss').inputValue()).includes('./fonts/mobile-help-probe.woff2'));
            }
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().then(require('../tests/release_workflow_guidance.cjs')).catch(error => { console.error(error); process.exitCode = 1; });
