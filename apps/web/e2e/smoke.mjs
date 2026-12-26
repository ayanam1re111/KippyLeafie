/**
 * MARGIN end-to-end smoke test (Playwright, headless Chromium).
 *
 * Not part of `pnpm test` (it needs a running stack and a browser). Run it by hand:
 *   1. API:  KIPPY_DATABASE_URL=sqlite:///./dev.db uvicorn app.main:app --port 8000   (seed with scripts/seed_demo.py)
 *   2. Web:  pnpm --filter web dev --port 3000
 *   3. Test: npx -y playwright@1.63.0 install chromium && node apps/web/e2e/smoke.mjs
 * Env: BASE_URL (default http://localhost:3000), E2E_USER / E2E_PASS (default: the demo account).
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const USER = process.env.E2E_USER ?? 'demo@margin.local';
const PASS = process.env.E2E_PASS ?? 'margin1234';
const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function session(viewport) {
  const ctx = await browser.newContext({ viewport });
  const res = await ctx.request.post(`${BASE}/api/v1/auth/login`, { data: { identifier: USER, password: PASS } });
  if (!res.ok()) throw new Error(`login failed (${res.status()}) — is the demo account seeded?`);
  await ctx.addInitScript(() => localStorage.setItem('margin.locale.v2', 'en'));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text());
  });
  return { ctx, page, errors };
}

// ---------------------------------------------------------------- desktop ----
{
  const { ctx, page, errors } = await session({ width: 1440, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero-title-text');
  check('desktop: top nav visible, mobile tab bar hidden',
    (await page.locator('.spec-nav-items').isVisible()) && !(await page.locator('.spec-tabbar').isVisible()));
  await page.waitForSelector('.hero-sub', { timeout: 8000 }).catch(() => {});
  const sub = (await page.locator('.hero-sub').textContent().catch(() => '')) ?? '';
  check('home: real-data subtitle shows thought count and oldest age', /thoughts on the rack/.test(sub) && /oldest/.test(sub), sub.trim());

  // "/" jumps to search
  await page.keyboard.press('/');
  await page.waitForURL('**/search');
  check('"/" opens search', true);

  // Capture: thought mode survives a save; receipt appears; Cmd/Ctrl+Enter saves
  await page.goto(`${BASE}/capture`, { waitUntil: 'networkidle' });
  await page.locator('.capture-tabs button').nth(1).click();
  const note = `e2e thought ${Date.now()}`;
  await page.locator('.capture-note-row textarea').fill(note);
  await page.locator('.capture-note-row textarea').press('Control+Enter');
  await page.waitForSelector('.capture-receipt', { timeout: 8000 });
  check('capture: Ctrl+Enter saves and prints the filed receipt', true);
  const stillThought = await page.locator('.capture-tabs button').nth(1).getAttribute('class');
  check('capture: mode stays on Thought after saving', /is-active/.test(stillThought ?? ''));
  check('capture: note field is emptied after saving', (await page.locator('.capture-note-row textarea').inputValue()) === '');

  // View source -> Book Archive lands on and highlights the fragment
  await page.goto(`${BASE}/capture`, { waitUntil: 'networkidle' });
  const frags = await (await ctx.request.get(`${BASE}/api/v1/fragments`)).json();
  const withBook = (Array.isArray(frags) ? frags : frags.items ?? []).find((f) => f.book_id);
  if (withBook) {
    await page.goto(`${BASE}/book/${withBook.book_id}?fragment=${withBook.id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector(`li[data-fragment-id="${withBook.id}"].is-target`, { timeout: 8000 }).catch(() => {});
    const target = page.locator(`li[data-fragment-id="${withBook.id}"]`);
    check('book archive: target fragment is highlighted', /is-target/.test((await target.getAttribute('class')) ?? ''));
    check('book archive: back link returns to where the reader was', /where you were/i.test((await page.locator('.book-detail-back').textContent()) ?? ''));
  } else {
    check('book archive: target fragment is highlighted', false, 'demo data has no book-linked fragment');
  }
  check('desktop: no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

// ----------------------------------------------------------------- mobile ----
{
  const { ctx, page, errors } = await session({ width: 390, height: 844 });
  for (const path of ['/', '/bookshelf', '/archive', '/capture', '/circulation', '/margin-ai', '/reports', '/settings', '/search']) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`mobile ${path}: no horizontal scroll`, overflow <= 1, `overflow=${overflow}px`);
  }
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  check('mobile: tab bar visible with 6 destinations', (await page.locator('.spec-tabbar .spec-tab').count()) === 6 && (await page.locator('.spec-tabbar').isVisible()));
  const shuffle = await page.locator('.hero-shuffle').boundingBox();
  check('mobile home: shuffle button fully on screen', !!shuffle && shuffle.x >= 0 && shuffle.x + shuffle.width <= 390, JSON.stringify(shuffle));
  await page.goto(`${BASE}/margin-ai`, { waitUntil: 'networkidle' });
  const input = await page.locator('.margin-ai-ref-input').boundingBox();
  check('mobile AI: composer is compact (not half the screen)', !!input && input.height < 140, `height=${input?.height}`);
  check('mobile: no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
