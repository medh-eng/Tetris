/* Makes Google Play phone screenshots (1080x1920) from the real game: a caption band on top, gameplay below.
   Run: node tools/store-shots.cjs   (Playwright + Chromium; CHROME=/path/to/chrome for a local browser) */
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const url = 'file://' + path.join(root, 'index.html') + '?unlock';

/* each scene: caption, sub-caption, and a setup run inside the game page */
const scenes = [
  ['Shatter gems into light', 'Clear 4 rows for a Prism Burst', 'marathon', 4, `fill(6, 9, 0); burstSoon()`],
  ['15 worlds, 90 levels', 'Every world changes the rules', 'menu', 0, ''],
  ['Nova gems blast deeper', 'Shardstorm · levels 31–36', 'ascent', 33, `fill(7, 4, 1); G.b[16][2] = {c:0,g:false,n:1}; G.b[17][6] = {c:3,g:false,n:1}; piece(10, 3, 4)`],
  ['Magma rises. Cool it fast', 'Magma · levels 43–48', 'ascent', 45, `fill(6, 2, 2); magma(2); G.sinceMagma = 10; piece(8, 3, 5)`],
  ['Beat the countdown', 'Pulsar gems erupt at zero', 'ascent', 51, `fill(7, 7, 3); [[15,1,2],[16,5,4],[17,8,7],[18,3,1]].forEach(([r,c,p]) => G.b[r][c] = {c:(c%7),g:false,p}); piece(11, 4, 4)`],
  ['Only a genius reaches 90', 'Zenith: invisible, mirrored, merciless', 'apex', 88, `fill(8, 5, 4); G.clock = 9; G.reveal = 0.3; G.sinceTremor = 6; G.sinceMirror = 10; piece(9, 4, 3)`]
];
const helpers = `
  window.fill = (rows, gap, seed) => { let s = seed * 97 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    G.b = PF.emptyBoard(); for (let k = 0; k < rows; k++) { const y = PF.ROWS - 1 - k; for (let c = 0; c < PF.COLS; c++) {
      if (c === gap) continue; if (k > rows - 3 && r() < .45) continue; G.b[y][c] = { c: Math.floor(c / 2 + k / 2 + seed) % 7, g: r() < .06, at: G.clock }; } } };
  window.magma = n => { for (let i = 0; i < n; i++) PF.riseMagma(G.b); };
  window.piece = (t, x, y) => { G.cur = { ...PF.spawnPiece(PF.newPiece(t, () => .99)), x, y }; };
  window.burstSoon = () => { G.cur = PF.tryRotate(G.b, { ...PF.spawnPiece(PF.newPiece(0, () => .99)), y: 6 }, 1); G.cur.x = 9 - 2; G.charge = 85; };`;

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await browser.newContext({ viewport: { width: 360, height: 610 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(url); await page.waitForTimeout(400);
  await page.evaluate(() => { cfg.seen = 1; cfg.intro = [...Array(15).keys()]; persist(); });
  const comp = await browser.newPage();
  await comp.goto('file://' + path.join(__dirname, 'art.html'));
  fs.mkdirSync(path.join(root, 'store/screenshots'), { recursive: true });
  let n = 0;
  for (const [cap, sub, mode, lv, setup] of scenes) {
    await page.goto(url); await page.waitForTimeout(300);
    if (mode !== 'menu') {
      await page.evaluate(([mode, lv, helpers, setup]) => {
        eval(helpers); newGame(mode, lv); G.score = 12000 * lv + 4310; G.lines = (lv - PF.startLevel(mode)) * 10 + 3;
        show(''); state = 'shot'; music = () => {}; eval(setup); hud(); drawSide();
      }, [mode, lv, helpers, setup]);
      await page.waitForTimeout(600);
    } else await page.waitForTimeout(500);
    const shot = (await page.screenshot({ clip: { x: 0, y: mode === 'menu' ? 0 : 52, width: 360, height: 558 } })).toString('base64');
    const png = await comp.evaluate(async ([shot, cap, sub]) => {
      await document.fonts.load('800 40px Unbounded'); await document.fonts.load('600 20px Outfit');
      const c = document.getElementById('c'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
      sky(x, 1080, 1920);
      const img = new Image(); await new Promise(r => { img.onload = r; img.src = 'data:image/png;base64,' + shot; });
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.drawImage(img, 0, 240, 1080, 1680); x.restore();
      x.textAlign = 'center'; x.font = '800 62px Unbounded'; const g = x.createLinearGradient(140, 0, 940, 0);
      g.addColorStop(0, '#45e6ff'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#ffd84a'); x.fillStyle = g; x.fillText(cap, 540, 118, 1000);
      x.font = '600 38px Outfit'; x.fillStyle = '#dad6ff'; x.fillText(sub, 540, 186, 1000);
      return c.toDataURL('image/png');
    }, [shot, cap, sub]);
    const file = `store/screenshots/${++n}-${cap.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.png`;
    fs.writeFileSync(path.join(root, file), Buffer.from(png.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  await browser.close();
})();
