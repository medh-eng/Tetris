/* Renders the app icon, adaptive icon layers, splash and Play Store feature graphic from tools/art.html.
   Run: node tools/make-art.cjs   (needs Playwright + Chromium; set CHROME=/path/to/chrome to use a local one) */
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const out = [
  ['icon', 'assets/icon-only.png'], ['fg', 'assets/icon-foreground.png'], ['bg', 'assets/icon-background.png'],
  ['splash', 'assets/splash.png'], ['splash', 'assets/splash-dark.png'], ['feature', 'store/feature-graphic-1024x500.png'], ['icon', 'store/icon-512.png', 512],
  ['icon', 'icons/icon-512.png', 512], ['icon', 'icons/icon-192.png', 192], ['icon', 'icons/maskable-512.png', 512]
];
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, 'art.html'));
  for (const [kind, file, size] of out) {
    let url = await page.evaluate(k => window.draw(k), kind);
    if (size) url = await page.evaluate(([u, s]) => new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = s;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, s, s); r(c.toDataURL('image/png')); }; i.src = u; }), [url, size]);
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  await browser.close();
})();
