// UI-01 integration against the real application and an existing isolated local account.
// No production URLs, fixtures pages, email, AI calls, or automatic retries.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const origin = 'http://127.0.0.1:3126';
const out = '.scratch/ui01';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const access=JSON.parse(fs.readFileSync('.scratch/table-receipts/owner-access.json','utf8'));
 assert.equal(new URL(access.url).origin,origin);
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const checks=[];
 try {
  await page.goto(origin+'/innskraning');
  await page.locator('[name=email]').fill(access.email);
  await page.locator('[name=password]').fill(access.password);
  await page.getByRole('button',{name:'Skrá inn',exact:true}).click();
  await page.waitForURL(u=>!u.pathname.includes('innskraning'));
  checks.push('real login redirect works');
  await page.goto(origin+'/stillingar');
  const settings=page.locator('form').filter({has:page.locator('[name=interfaceLanguage]')});
  const time=page.locator('form').filter({has:page.locator('[name=minutes]')});
  await time.locator('[name=minutes]').fill('3');
  await time.locator('[name=description]').fill('UI-01 prófun — varðveittur innsláttur');
  let release, intercepted=0;
  const gate=new Promise(r=>release=r);
  const handler=async route=>{
    if(route.request().method()==='POST'&&route.request().headers()['next-action']){
      if (!route.request().postData()?.includes('minutes')) { await route.continue(); return; }
      intercepted++;await gate;await route.abort('failed');
    }else await route.continue();
  };
  await page.route(origin+'/stillingar',handler);
  const submit=time.getByRole('button',{name:'Skrá tíma',exact:true});
  await submit.click();
  await time.locator('[role=status]').waitFor();
  assert.equal(await time.locator('button').isDisabled(),true);
  assert.equal(await settings.locator('button').isEnabled(),true);
  assert.match(await time.innerText(),/Aðgerð í gangi/);
  assert.equal(await time.locator('.animate-spin').count()>0,true);
  // Repeated Enter/programmatic submit cannot enqueue another POST while busy.
  await time.evaluate(f=>{f.requestSubmit();f.requestSubmit();});
  await page.screenshot({path:out+'/pending.png'});
  release();
  await time.locator('[role=alert]').waitFor();
  assert.equal(intercepted,1);
  assert.equal(await time.locator('[name=description]').inputValue(),'UI-01 prófun — varðveittur innsláttur');
  assert.equal(await time.locator('[name=minutes]').inputValue(),'3');
  assert.equal(await time.locator('button').isEnabled(),true);
  await page.screenshot({path:out+'/error-preserved.png'});
  checks.push('immediate spinner, local lock, duplicate submits blocked, failure keeps input and permits retry');
  await page.unroute(origin+'/stillingar',handler);
  // Server validation fails without writing: the UI keeps text and clears the previous error.
  await time.locator('[name=minutes]').fill('999999999');
  await time.getByRole('button',{name:'Skrá tíma',exact:true}).click();
  await time.locator('[role=alert]').waitFor();
  assert.equal(await time.locator('[name=description]').inputValue(),'UI-01 prófun — varðveittur innsláttur');
  assert.equal(await time.locator('[role=alert]').count(),1);
  checks.push('real server validation preserves input and replaces error');
  // Save an existing local user's preference, verify persisted state, and restore it.
  const toggle=settings.locator('[name=showHelpText]');
  const original=await toggle.isChecked();
  await toggle.setChecked(!original);
  await settings.getByRole('button',{name:'Vista mínar stillingar',exact:true}).click();
  await page.waitForURL(u=>u.searchParams.get('saved')==='1');
  await page.reload();
  assert.equal(await page.locator('[name=showHelpText]').isChecked(),!original);
  await page.locator('[name=showHelpText]').setChecked(original);
  await page.getByRole('button',{name:'Vista mínar stillingar',exact:true}).click();
  await page.locator('form[aria-busy=true]').waitFor({state:'detached'});
  await page.reload();
  assert.equal(await page.locator('[name=showHelpText]').isChecked(),original);
  checks.push('real preference save/redirect and confirmed toggle state; original restored');
  await page.goto(access.url);
  await page.getByRole('heading',{name:'Töfluyfirferð',exact:true}).waitFor();
  assert.equal(await page.locator('form').filter({has:page.getByRole('button',{name:/Setja allar óbókaðar/})}).count(),1);
  checks.push('real Excel review and statement action render');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(out+'/result.json',JSON.stringify({status:'PASS',checks},null,2));
  console.log(JSON.stringify({status:'PASS',checks}));
 } finally {await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
