// Walks through the built home page in a real browser: npm run build && npm run preview, then npm run check:home
// Arguments: browser (chrome or firefox) and address
import { chromium, firefox } from 'playwright-core';
import assert from 'node:assert/strict';

const [name = 'chrome', url = 'http://localhost:4321/'] = process.argv.slice(2);
const browser = name === 'firefox' ? await firefox.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [];
const open = async (options = {}, path = '') => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 820 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + path);
  return page;
};
const ready = (page) => page.waitForFunction(() => window.site?.ready, null, { timeout: 30000 });
const at = (page, step, project = -1) =>
  page.waitForFunction(
    ([s, p]) => Math.abs(site.x - s) < 0.01 && site.opened === p && Math.abs(site.o - (p >= 0 ? 1 : 0)) < 0.01,
    [step, project],
    { timeout: 20000 },
  );

const page = await open();
await ready(page);
await page.waitForTimeout(3600);
await page.mouse.move(700, 400);
await page.mouse.wheel(0, 100);
await at(page, 1);
await page.locator('.way [data-go="2"]').click();
await at(page, 2);
await page.keyboard.press('ArrowDown');
await at(page, 3);
await page.locator('.swap').click();
assert.match(await page.locator('.note').textContent(), /73 of 100/);
// the pictures of a project arrive when it, or the one next to it, is opened. The last one is the drawing, and after it comes the first
assert.equal(await page.locator('.panel [src]').count(), 0);
await page.locator('.step.ml [data-open="0"]').click();
await at(page, 3, 0);
assert.equal(await page.locator('.panel.soft [src]').count(), 0);
const show = page.locator('.panel[data-n="0"] .show');
await page.waitForFunction(() => [...document.querySelectorAll('.panel[data-n="0"] img')].every((e) => e.naturalWidth > 0));
await show.locator('.pick button').nth(1).click();
assert.equal(await show.getAttribute('data-at'), '1');
await show.locator('.stage').click();
assert.equal(await show.locator('.says').textContent(), 'Diagram');
await show.locator('.stage').click();
assert.equal(await show.getAttribute('data-at'), '0');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await at(page, 3, 2);
const film = page.locator('.panel[data-n="2"]');
await page.waitForFunction(() => !document.querySelector('.panel[data-n="2"] video').paused);
await film.locator('.play').click();
await page.waitForFunction(() => document.querySelector('.panel[data-n="2"] .play').textContent === 'Play');
await page.keyboard.press('Escape');
await at(page, 3);
for (let step = 4; step <= 10; step++) {
  await page.keyboard.press('ArrowDown');
  await at(page, step);
}
// Games only says that it is coming (SOON in src/site/facts.js): nothing to open
assert.match(await page.locator('.way [data-go="8"]').textContent(), /Coming soon/);
assert.equal(await page.locator('.step.games [data-open], .panel.games').count(), 0);
// the letters of the games page stay away from an opened project of the page before it
await page.evaluate(() => site.go(7));
await at(page, 7);
for (const n of await page.locator('.step.ctf [data-open]').evaluateAll((all) => all.map((e) => +e.dataset.open))) {
  await page.evaluate((n) => site.open(n), n);
  await at(page, 7, n);
  assert.equal(await page.locator('canvas.heap').isVisible(), false);
}
await page.evaluate(() => site.go(10));
await at(page, 10);
assert.equal(await page.locator('.step.end .act a').first().isVisible(), true);

// the chat: an answer, then a question that only makes sense after it. Typing must not move the page
const asks = async (question, answer) => {
  await page.locator('#ask').pressSequentially(question);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.log').hasAttribute('aria-busy'), null, { timeout: 30000 });
  assert.match(await page.locator('.log .a').last().textContent(), answer);
};
await asks('What is Nura?', /clinic/);
await asks('Who was on the team?', /team of four/);
await at(page, 10);

// the hunt: the flag from the page source opens the hidden page, the one drawn on the flag page does not
const prize = async (flag) => {
  await page.locator('#ask').fill(flag);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.log').hasAttribute('aria-busy'));
  return page.locator('.log .a a').last().getAttribute('href');
};
const flag = (await (await page.request.get(url)).text()).match(/flag\{.*?\}/)[0];
const hidden = await prize(flag);
assert.match(hidden, /^\/flag\/\w{16}\/$/);
assert.equal((await page.request.get(new URL(hidden, url).href)).status(), 200);
assert.match(await prize('flag{nice_try}'), /youtube/);

// more projects than fit: a button deals the next ones, and an opened project brings its own part of the list along
const tight = await open({ viewport: { width: 1280, height: 340 } }, '#ml');
await ready(tight);
await at(tight, 3);
assert.equal(await tight.locator('.step.ml [data-open="3"]').isVisible(), false);
for (let i = 0; i < 3 && !(await tight.locator('.step.ml [data-open="3"]').isVisible()); i++)
  await tight.locator('[data-more="ml"]').click();
await tight.locator('.step.ml [data-open="3"]').click();
await at(tight, 3, 3);
await tight.keyboard.press('ArrowUp');
await at(tight, 3, 2);
await tight.keyboard.press('ArrowUp');
await at(tight, 3, 1);
await tight.keyboard.press('Escape');
await at(tight, 3);
assert.equal(await tight.locator('.step.ml [data-open="1"]').isVisible(), true);

// an opened project has folded away before the page moves on
const left = await open({}, '#soft');
await ready(left);
await at(left, 5);
await left.evaluate(() => site.open(4));
await at(left, 5, 4);
const over = await left.evaluate(
  () =>
    new Promise((done) => {
      let most = 0;
      site.go(6);
      const look = () => {
        if (site.x > 5.001) most = Math.max(most, site.o);
        site.x > 5.99 ? done(most) : requestAnimationFrame(look);
      };
      look();
    }),
);
assert.ok(over < 0.05, `still ${over} open`);

// every other way in: straight to a field, reduced motion, a phone, no WebGL, no scripts
const link = await open({}, '#soft');
await ready(link);
await at(link, 5);
const calm = await open({ reducedMotion: 'reduce' });
await ready(calm);
await calm.keyboard.press('ArrowDown');
await at(calm, 1);
// a phone: a tap on the button goes on, and one swipe is one field: the titles are only passed, down and up
const phone = await open({ viewport: { width: 390, height: 664 }, hasTouch: true });
await ready(phone);
await phone.waitForTimeout(3600);
await phone.locator('.next:not(.aside)').tap();
await at(phone, 1);
const swipe = (on, dx, dy) =>
  phone.evaluate(
    ([on, dx, dy]) => {
      const e = document.querySelector(on),
        at = (k) => [new Touch({ identifier: 1, target: e, clientX: 195 + dx * k, clientY: 560 + dy * k })];
      for (const [type, k] of [
        ['touchstart', 0],
        ['touchmove', 1],
        ['touchend', 1],
      ])
        e.dispatchEvent(
          new TouchEvent(type, {
            touches: type === 'touchend' ? [] : at(k),
            changedTouches: at(k),
            bubbles: true,
            cancelable: true,
          }),
        );
    },
    [on, dx, dy],
  );
for (const [dy, step] of [[-60, 3], [-60, 5], [-60, 7], [-60, 9], [-60, 10], [60, 9], [60, 7], [60, 5], [60, 3], [60, 1]]) {
  await swipe('body', 0, dy);
  await at(phone, step);
}
await phone.locator('.way [data-go="4"]').tap();
await at(phone, 3); // the route starts with the field that was picked
assert.equal(await phone.locator('.step.soft .field').isVisible(), true);
await phone.reload();
await ready(phone);
// a tap on the letters makes them jump, a swipe that starts on one still moves the page, and sideways there is nothing to open
await phone.evaluate(() => site.go(9));
await at(phone, 9);
await phone.waitForTimeout(3000);
assert.equal(await phone.locator('.aside').evaluate((e) => e.inert), true);
await phone.touchscreen.tap(195, 560);
await swipe('body', -80, 0);
await phone.waitForTimeout(300);
await at(phone, 9);
await swipe('canvas.heap', 0, -60);
await at(phone, 10);
// sideways goes through the projects of a field, up and down through the fields
await phone.evaluate(() => site.go(3));
await at(phone, 3);
for (const n of [0, 1, 2, 3, 3]) {
  await swipe(n ? '.panel[data-n="0"]' : 'body', -80, 10);
  await at(phone, 3, n);
}
await phone.locator('.panel[data-n="3"] .turn button').first().tap();
await at(phone, 3, 2);
await phone.evaluate(() => site.open(0));
await at(phone, 3, 0);
await swipe('.panel[data-n="0"]', 80, 0);
await at(phone, 3);
await phone.locator('.aside').tap();
await at(phone, 3, 0);
await phone.evaluate(() => document.querySelector('.panel[data-n="0"]').scrollTo(0, 1e4));
await swipe('.panel[data-n="0"]', 0, -60);
await at(phone, 5);
await phone.evaluate(() => site.go(10));
await at(phone, 10);
// the first question of the chat is not cut in half
assert.equal(
  await phone.evaluate(() => {
    const log = document.querySelector('.log').getBoundingClientRect();
    return [...document.querySelectorAll('.tries li')].filter((e) => e.offsetHeight).every((e) => e.getBoundingClientRect().bottom <= log.bottom + 1);
  }),
  true,
);
const off = await browser.newContext();
await off.addInitScript(() => {
  HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
    apply: (f, self, args) => (/webgl/.test(args[0]) ? null : Reflect.apply(f, self, args)),
  });
});
const flat = await off.newPage();
await flat.goto(url);
await flat.waitForFunction(() => document.documentElement.classList.contains('plain') && sessionStorage.getItem('plain'), null, {
  timeout: 30000,
});
const bare = await open({ javaScriptEnabled: false });
for (const p of [flat, bare]) assert.equal(await p.locator('.panel h3').first().isVisible(), true);

assert.deepEqual(errors, []);
console.log(`${name}: ok`);
await browser.close();
