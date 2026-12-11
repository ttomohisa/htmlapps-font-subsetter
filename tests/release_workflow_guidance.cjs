const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const font = ext => path.join(root, 'test-data/fonts/BKTest-Regular.'+ext);
const fixture = process.env.FONT_WORKFLOW_HTML;
const dist = fixture ? [fixture] : ['index.html','index.self-extract.html'].map(name=>path.join(root,'dist',name));

async function verifyWorkflowGuidance(){
  const browser=await chromium.launch({headless:true,
    ...(process.env.PLAYWRIGHT_EXECUTABLE_PATH ? {executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH} : {})});
  const failures=[];
  try {
    for (const file of dist) for (const mobile of [false,true]) {
      const context=await browser.newContext({viewport:mobile?{width:360,height:740}:{width:1360,height:900},acceptDownloads:true,locale:mobile?'ja-JP':'en-US'});
      try {
        const page=await context.newPage(), errors=[], requests=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
        await context.route(/^https?:/,route=>{requests.push(route.request().url());return route.abort()});
        await page.goto(pathToFileURL(file).href);
        await page.waitForFunction(()=>/^v\d/.test(document.querySelector('#footerVersion')?.textContent||''));
        const show=async key=>{if(mobile)await page.locator('[data-mobile-key="'+key+'"]').click()};
        const setFont=async source=>{await page.setInputFiles('#fontFileInput',source)};
        const ready=async(expected='1 / 1')=>page.waitForFunction(value=>document.querySelector('#summaryReady')?.textContent.trim()===value,expected,{timeout:10000});
        const output=page.locator('#createFontButton'), hint=page.locator('#outputBlocker');
        const missing=page.locator('#previewMissing');
        await show('output');
        await hint.waitFor({timeout:2500});
        assert.match(await hint.innerText(),/フォントを追加|Add a font/);
        await hint.locator('button').press('Enter');
        assert(await page.locator('#fontsPage').isVisible());
        await setFont(font('woff2')); await ready();
        await show('characters'); await page.locator('#subsetText').fill('A髙𠮷Ω');
        const imported=page.locator('#coverageList article').filter({hasText:'BKTest-Regular.woff2'});
        assert.match(await imported.innerText(),/3 \/ 4/);
        await imported.locator('summary').click();
        assert.match(await imported.innerText(),/U\+03A9/);
        assert(!(await imported.innerText()).includes('U+020BB7'),'WOFF2 variant includes 𠮷');
        await show('output');
        assert(await output.isDisabled());
        assert.match(await hint.innerText(),/TTF \/ OTF/);
        await hint.locator('button').click();
        await setFont(font('ttf')); await ready('2 / 2');
        await show('characters'); await page.locator('#subsetText').fill('');
        await show('output');
        assert.match(await hint.innerText(),/残す文字|characters to keep/i);
        await hint.locator('button').click();
        assert(await page.locator('#charactersPage').isVisible());
        await page.locator('#subsetText').fill('A');
        await show('output');
        assert(await output.isEnabled()); assert(await hint.isHidden());
        await output.click();
        await page.locator('[data-download-result-id]').first().waitFor({timeout:30000});
        const sample=page.locator('#previewSampleInput');
        await sample.fill('A 髙髙\n𠮷');
        assert.match(await missing.innerText(),/髙.*𠮷/s);
        assert.equal((await missing.innerText()).match(/髙/g)?.length,1);
        assert(!(await missing.innerText()).includes('U+000A'));
        await sample.fill('A'); assert(await missing.isHidden());
        const downloadPromise=page.waitForEvent('download');
        await page.locator('[data-download-result-id]').first().click();
        const download=await downloadPromise;
        const bytes=await fs.readFile(await download.path());
        await show('fonts');
        await page.evaluate(()=>{
          const read=File.prototype.arrayBuffer;
          File.prototype.arrayBuffer=function(){
            if(this.name!=='exported.woff2')return read.call(this);
            return new Promise(resolve=>{window.resumeFontRead=()=>resolve(read.call(this));});
          };
        });
        await setFont({name:'exported.woff2',mimeType:'font/woff2',buffer:bytes});
        await page.waitForFunction(()=>typeof window.resumeFontRead==='function');
        await show('output');
        assert(await page.locator('#generationResult').isHidden(),'Discard the previous download as soon as a new font starts loading');
        assert(await output.isDisabled(),'Wait for inspection before allowing a new export');
        await page.evaluate(()=>{window.resumeFontRead();delete window.resumeFontRead;});
        await ready('3 / 3');
        await show('characters'); await page.locator('#subsetText').fill('A髙');
        const exported=page.locator('#coverageList article').filter({hasText:'exported.woff2'});
        assert.match(await exported.innerText(),/1 \/ 2/);
        await exported.locator('summary').click();
        assert.match(await exported.innerText(),/U\+9AD9/);
        await show('output');
        await page.locator('#clearOutputSelectionButton').click();
        assert.match(await hint.innerText(),/作成するフォントを選んで|Select the fonts/);
        await hint.locator('button').click();
        assert(await page.locator('#selectAllOutputButton').evaluate(el=>el===document.activeElement));
        await show('fonts'); await page.locator('#clearFontsButton').click();
        await setFont(path.join(root,'test-data/fonts/BKTest-NoSubsetting.ttf')); await ready();
        await show('output');
        assert(await output.isDisabled());
        assert.match(await hint.innerText(),/軽量化できません|do not allow subsetting/);
        await show('fonts'); await page.locator('#clearFontsButton').click();
        await setFont({name:'truncated.woff2',mimeType:'font/woff2',buffer:bytes.subarray(0,42)});
        await page.locator('.font-card .font-error').waitFor();
        assert.match(await page.locator('.font-card .font-error').innerText(),/WOFF2/);
        await setFont(font('woff2')); await ready('1 / 2');
        assert.deepEqual(requests,[]);
        assert.deepEqual(errors,[]);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
        console.log('PASS',path.basename(file),mobile?'mobile JA':'desktop EN');
      } catch(error) {failures.push(error);console.error(file,mobile,error);}
      finally {await context.close();}
    }
    if(failures.length) throw new AggregateError(failures,'Font workflow guidance regression');
  } finally {await browser.close();}
}
module.exports=verifyWorkflowGuidance;
if(require.main===module)verifyWorkflowGuidance().catch(error=>{console.error(error);process.exitCode=1});
