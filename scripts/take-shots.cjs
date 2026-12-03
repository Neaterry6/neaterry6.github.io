/* Screenshot the 14 live project sites at 1280x700 for the portfolio. */
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '..', 'assets', 'shots');
const CHROME = '/home/container/workspace/2349019185241/.cache/puppeteer/chrome/linux-158.0.8127.91/chrome-linux64/chrome';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// name, url, waitSelector (optional, wait for it to appear before shooting)
const SITES = [
  { file: 'snippetlab.jpg',      url: 'https://snippetlab-delta.vercel.app/',           wait: 'main' },
  { file: 'bettyglow.jpg',       url: 'https://bettyglow-plug.vercel.app/#/shop',      wait: null },
  { file: 'anon-v2.jpg',         url: 'https://anon-v2-indol.vercel.app/',             wait: 'main' },
  { file: 'craftman.jpg',        url: 'https://craftman-studio.vercel.app/',          wait: 'main' },
  { file: 'velune.jpg',          url: 'https://velune-fragrance.vercel.app/',        wait: 'main' },
  { file: 'bank-amber.jpg',      url: 'https://bank-amber-two.vercel.app/',           wait: 'main' },
  { file: 'agent-seven.jpg',     url: 'https://agent-seven-iota.vercel.app/',        wait: 'main' },
  { file: 'broken-apis.jpg',     url: 'https://broken-nodejs-apis.vercel.app/',      wait: null },
  { file: 'hi-photos.jpg',       url: 'https://hi-photos-chi.vercel.app/',           wait: 'main' },
  { file: 'bakes-fries.jpg',     url: 'https://bakes-fries-and-co.vercel.app/',      wait: 'main' },
  { file: 'stickers.jpg',        url: 'https://stickers-delta-one.vercel.app/',      wait: 'main' },
  { file: 'ani-otakuverse.jpg',  url: 'https://ani-otakuverse.vercel.app/',         wait: 'main' },
  { file: 'jespire.jpg',         url: 'https://jespire-stories.vercel.app/',        wait: 'main' },
  { file: 'brokenvzn-portfolio.jpg', url: 'https://brokenvznportfolio.vercel.app/', wait: 'main' },
];

async function shoot(chrome, site) {
  const browser = await chrome.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=1280,700'],
    executablePath: CHROME,
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 700 });
    page.setDefaultNavigationTimeout(45000);
    await page.goto(site.url, { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
      // networkidle can hang on polling apps; fall back to domcontentloaded + settle
      await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await sleep(6000);
    });
    if (site.wait) {
      try { await page.waitForSelector(site.wait, { timeout: 8000 }); } catch (e) { /* shoot anyway */ }
    }
    await sleep(2500);
    const out = path.join(OUT, site.file);
    await page.screenshot({ path: out, type: 'jpeg', quality: 82, fullPage: false });
    const kb = fs.statSync(out).size / 1024;
    console.log('OK', site.file, kb.toFixed(0) + 'KB', new URL(site.url).host);
    return { file: site.file, kb: Math.round(kb), ok: true };
  } catch (e) {
    console.log('FAIL', site.file, e.message.slice(0, 120));
    return { file: site.file, ok: false, err: e.message.slice(0, 200) };
  } finally {
    await browser.close();
  }
}

(async () => {
  const puppeteer = require('/tmp/node_modules/puppeteer-core');
  const results = [];
  for (const site of SITES) {
    results.push(await shoot(puppeteer, site));
  }
  fs.writeFileSync(path.join(__dirname, 'shots-report.json'), JSON.stringify(results, null, 2));
  const failed = results.filter(r => !r.ok);
  console.log('---');
  console.log('done:', results.length - failed.length, '/', results.length, failed.length ? 'failed: ' + failed.map(f => f.file).join(', ') : 'all good');
})();
