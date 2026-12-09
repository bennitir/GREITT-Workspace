/* eslint-disable @typescript-eslint/no-require-imports */
// Read-only regression for the OCR-01 owner fixture; no reading actions or uploads.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const origin = 'http://127.0.0.1:3126';

(async () => {
  const access = JSON.parse(fs.readFileSync('.scratch/table-receipts/owner-access.json', 'utf8'));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(origin + '/innskraning');
    await page.locator('[name=email]').fill(access.email);
    await page.locator('[name=password]').fill(access.password);
    await page.getByRole('button', { name: 'Skrá inn', exact: true }).click();
    await page.waitForURL(url => !url.pathname.includes('innskraning'));
    await page.context().addCookies([{ name: 'activeCompanyId', value: '18', url: origin }]);
    await page.goto(origin + '/fylgiskjol');
    const panel = page.getByRole('region', { name: 'Lestur ólesinna fylgiskjala' });
    const unreadLinks = await panel.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    assert.ok(unreadLinks.includes('/fylgiskjol/26'), 'failed unread fixture remains visible');
    for (const href of unreadLinks) {
      assert.equal(await page.locator(`a[href="${href}"]`).count(), 1, 'unread source must not also appear in review/attention lists');
    }
    assert.equal(await panel.locator('a[href^="/fylgiskjol/28"]').count(), 0);
    const row = page.locator('a[href^="/fylgiskjol/28?document="]');
    assert.equal(await row.count(), 1);
    const text = await row.innerText();
    assert.match(text, /Nova hf/);
    assert.match(text, /31\.0?7\.2026/);
    assert.match(text, /6\.779 kr\./);
    assert.doesNotMatch(text, /Ólesið fylgiskjal|Óþekkt/);
    await row.click();
    const detail = await page.locator('main').last().innerText();
    for (const expected of [/Nova hf/, /31\.0?7\.2026/, /6\.779/, /OCR01-F/, /98\s*%/]) assert.match(detail, expected);
    console.log(JSON.stringify({ status: 'PASS', receiptId: 28, unreadRows: unreadLinks.length, checks: ['saved result matches list and detail', 'unread sources appear once', 'no read, retry, approval or booking action invoked'] }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
