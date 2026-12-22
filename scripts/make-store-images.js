// Generates the Chrome Web Store images in store/ from the built extension
// running in a real browser with sample data. Run with `npm run store-images`.

import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Session, sleep } from '../tests/e2e/harness.js';

const ROOT = resolve(import.meta.dirname, '..');
const DAY = 86400000;
const SAMPLE = [ // [url, title, days ago]
  ['https://en.wikipedia.org/wiki/Great_Barrier_Reef', 'Great Barrier Reef - Wikipedia', 0.02],
  ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map', 'Array.prototype.map() - JavaScript | MDN', 0.3],
  ['https://www.gutenberg.org/ebooks/1342', 'Pride and Prejudice by Jane Austen | Project Gutenberg', 1.2],
  ['https://www.openstreetmap.org/', 'OpenStreetMap', 2.5],
  ['https://en.wikipedia.org/wiki/Coral_bleaching', 'Coral bleaching - Wikipedia', 3.1],
  ['https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout', 'CSS grid layout - CSS | MDN', 6],
  ['https://www.nasa.gov/missions/', 'Missions - NASA', 9],
  ['https://en.wikipedia.org/wiki/Sourdough', 'Sourdough - Wikipedia', 14],
  ['https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API', 'Fetch API - Web APIs | MDN', 21],
  ['https://en.wikipedia.org/wiki/Reef', 'Reef - Wikipedia', 33]
];

const icon = `data:image/png;base64,${readFileSync(join(ROOT, 'icons/icon-128.png'), 'base64')}`;
const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; overflow: hidden; }
  img { display: block; }
  .icon { object-view-box: inset(12.5%); }
  .canvas { width: 1280px; height: 800px; display: flex; align-items: center; gap: 72px; padding: 0 96px;
            background: linear-gradient(135deg, #e9f7f3, #d3efe7); color: #10342b; }
  .copy { flex: 1; }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 600; color: #0f7d70; margin-bottom: 28px; }
  h1 { font-size: 52px; line-height: 1.12; letter-spacing: -0.5px; margin-bottom: 22px; }
  p { font-size: 22px; line-height: 1.5; color: #2f5d52; }
  .shot { border-radius: 12px; overflow: hidden; background: #fff; box-shadow: 0 24px 60px rgba(16,52,43,.22), 0 2px 6px rgba(16,52,43,.12); }
  .tile { width: 440px; height: 280px; padding: 0 36px; display: flex; flex-direction: column; justify-content: center;
          background: linear-gradient(135deg, #0f9d8c, #0b7466); color: #e3f7f2; font-size: 21px; line-height: 1.35; }
  .tile div { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; color: #fff; font-size: 38px; font-weight: 700; }
  .badge { padding: 9px; border-radius: 18px; background: #fff; }`;

const screen = (heading, text, shot, width) => `<div class="canvas"><div class="copy">
  <div class="brand"><img class="icon" src="${icon}" width="44" height="44">LinkTrail</div><h1>${heading}</h1><p>${text}</p></div>
  <div class="shot" style="width:${width}px;max-height:700px"><img src="data:image/png;base64,${shot}" width="${width}"></div></div>`;

const session = await Session.start();
try {
  const now = Date.now();
  await session.seedLinks(Object.fromEntries(SAMPLE.map(([url, title, daysAgo]) => {
    const lastSeen = Math.round(now - daysAgo * DAY);
    return [url, { title, firstSeen: lastSeen - 2 * DAY, lastSeen }];
  })));
  await session.setStorage({ linktrail_config: { excludedDomains: ['mybank.com', 'mail.example.com'] } });
  await sleep(500);

  /** Screenshot an extension page at 2x, from `top` to `bottom` (selectors) if given. */
  const capture = async (path, width, { prepare = '', top, bottom = 'body' } = {}) => {
    const page = await session.page(path);
    const resize = height => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
    const edge = (selector, side) => page.eval(`document.querySelector('${selector}').getBoundingClientRect().${side}`);
    await resize(900);
    await page.eval(`(() => { document.documentElement.style.overflow = 'hidden'; ${prepare} })()`);
    const y = top ? await edge(top, 'top') - 14 : 0;
    const end = await edge(bottom, 'bottom') + 12;
    await resize(Math.ceil(end));
    await sleep(300);
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y, width, height: end - y, scale: 1 } });
    await page.closeTab();
    return data;
  };

  const list = await capture('popup.html', 360);
  const found = await capture('popup.html', 360, {
    prepare: `const s = document.getElementById('search'); s.value = 'reef'; s.dispatchEvent(new Event('input')); s.blur();`
  });
  const privacy = await capture('options.html', 470, { top: 'h2:nth-of-type(2)', bottom: '#excludedDomains + .hint' });

  const images = {
    'screenshot-1-history': [1280, 800, screen('The links you’ve had open, in one place',
      'LinkTrail quietly keeps a history of the pages you open, so you can get back to a tab you closed.', list, 500)],
    'screenshot-2-search': [1280, 800, screen('Find it again in seconds',
      'Search by title or address, then click to reopen. No folders, no bookmarks to manage.', found, 500)],
    'screenshot-3-privacy': [1280, 800, screen('Stays on your device. You’re in control.',
      'No servers, no accounts, no tracking. Query strings are stripped by default, private windows are never recorded, and you choose which sites to skip.', privacy, 580)],
    'promo-small-440x280': [440, 280, `<div class="tile"><div><span class="badge"><img class="icon" src="${icon}" width="54" height="54"></span>LinkTrail</div>
      Find links you’ve had open.<br>Private by design.</div>`]
  };
  for (const [name, [width, height, html]] of Object.entries(images)) {
    const { client, close } = await session.open('about:blank');
    await client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await client.eval(`document.documentElement.innerHTML = ${JSON.stringify(`<style>${CSS}</style>${html}`)}; true`);
    await sleep(500);
    const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    writeFileSync(join(ROOT, 'store', `${name}.jpg`), Buffer.from(data, 'base64'));
    console.log(`store/${name}.jpg`);
    await close();
  }
} finally {
  await session.close();
}
