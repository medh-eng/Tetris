/* Browser smoke test: opens index.html straight from disk (file://, like a player double-clicking it),
   starts a game, plays it, forces a Prism Burst, pauses, and plays to game over.
   Needs Playwright: npm i -D playwright && npx playwright install chromium   then: npm run test:browser */
const path = require('path');
const { chromium } = require('playwright');

const url = 'file://' + path.resolve(__dirname, '../../index.html');
const fail = m => { console.error('FAIL:', m); process.exitCode = 1; };
const ok = m => console.log('ok -', m);

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForTimeout(300);
    const t = `[${vp.name}]`;

    const modes = await page.$$eval('#modes .mc', b => b.length);
    modes === 6 ? ok(`${t} menu lists 6 modes`) : fail(`${t} menu has ${modes} modes`);

    await page.click('.mc[data-m="marathon"]');
    if (await page.isVisible('#ovHow')) await page.click('#bHowOk');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    ok(`${t} countdown finishes and play starts`);

    const g0 = await page.evaluate(() => ({ q: G.q.length, cur: !!G.cur, level: G.level }));
    g0.q === 6 && g0.cur && g0.level === 1 ? ok(`${t} game state initialised`) : fail(`${t} bad start state ${JSON.stringify(g0)}`);

    const x0 = await page.evaluate(() => G.cur.x);
    await page.keyboard.press('ArrowLeft');
    const x1 = await page.evaluate(() => G.cur.x);
    x1 === x0 - 1 ? ok(`${t} left arrow moves the piece`) : fail(`${t} piece x ${x0} -> ${x1}`);

    await page.keyboard.press('Space');
    await page.waitForTimeout(100);
    const s1 = await page.evaluate(() => G.score);
    s1 > 0 ? ok(`${t} hard drop scores (${s1})`) : fail(`${t} hard drop gave no score`);

    /* force a Prism Burst: 4 rows full except the last column, vertical I above the gap */
    await page.evaluate(() => {
      G.b = PF.emptyBoard();
      for (let r = PF.ROWS - 4; r < PF.ROWS; r++) for (let c = 0; c < PF.COLS - 1; c++) G.b[r][c] = { c: 2, g: false };
      let p = PF.tryRotate(G.b, PF.spawnPiece(PF.newPiece(0, () => 1)), 1);
      while (!PF.collide(G.b, p.m, p.x + 1, p.y)) p = { ...p, x: p.x + 1 };
      G.cur = p; G.score = 0; G.lines = 0; G.b2b = false; G.combo = -1;
    });
    await page.keyboard.press('Space');
    await page.waitForTimeout(700);
    const burst = await page.evaluate(() => ({ lines: G.lines, bursts: G.bursts, empty: PF.isEmpty(G.b.map((r, i) => i < 4 ? r.map(() => null) : r)), score: G.score }));
    burst.lines === 4 && burst.bursts === 1 && burst.score >= 800 + 2000
      ? ok(`${t} Prism Burst + perfect clear (${burst.score} pts)`) : fail(`${t} burst ${JSON.stringify(burst)}`);

    await page.keyboard.press('KeyP');
    (await page.isVisible('#ovPause')) ? ok(`${t} P pauses`) : fail(`${t} pause overlay not shown`);
    await page.click('#bCont');
    await page.waitForFunction(() => state === 'play');

    for (let i = 0; i < 80 && (await page.evaluate(() => state)) === 'play'; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(30); }
    await page.waitForSelector('#ovEnd.show', { timeout: 4000 }).then(() => ok(`${t} game over screen shows`), () => fail(`${t} no game over screen`));

    if (vp.isMobile) (await page.isVisible('#pad')) ? ok(`${t} touch pad visible`) : fail(`${t} touch pad hidden`);
    const cell = await page.evaluate(() => CELL);
    cell >= 12 ? ok(`${t} board cell size ${cell}px`) : fail(`${t} cell too small ${cell}`);

    /* Daily Challenge: same pieces on two separate starts, best and streak saved */
    await page.click('#bMenu2');
    const card = await page.textContent('.mc.daily');
    /Daily #\d+ · /.test(card) ? ok(`${t} daily card: ${card.replace(/\s+/g, ' ').trim().slice(0, 60)}`) : fail(`${t} daily card text ${card}`);
    const dailyRun = async () => {
      await page.click('.mc[data-m="daily"]');
      await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
      return page.evaluate(() => [G.cur.t, ...G.q.map(p => p.t)].join('') + '|' + G.daily.twist.id + '|' + G.level);
    };
    const run1 = await dailyRun();
    for (let i = 0; i < 80 && (await page.evaluate(() => state)) === 'play'; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(30); }
    await page.waitForSelector('#ovEnd.show', { timeout: 4000 });
    const endT = await page.textContent('#endT');
    /^Daily #\d+: /.test(endT) ? ok(`${t} daily end screen "${endT}"`) : fail(`${t} daily end title ${endT}`);
    const saved = await page.evaluate(() => ({ ...JSON.parse(localStorage.getItem('prismfall1')), today: PF.dateKey() }));
    saved.daily.best > 0 && saved.daily.plays === 1 && saved.streak.n === 1 && saved.daily.key === saved.today
      ? ok(`${t} daily best ${saved.daily.best} and 1-day streak saved`) : fail(`${t} saved daily ${JSON.stringify(saved.daily)} ${JSON.stringify(saved.streak)}`);
    await page.click('#bMenu2');
    const run2 = await dailyRun();
    run1 === run2 ? ok(`${t} daily replay gets the same pieces and twist (${run1})`) : fail(`${t} daily differs ${run1} vs ${run2}`);
    const mlbl = await page.textContent('#modeLbl');
    /Daily #/.test(mlbl) ? ok(`${t} HUD shows "${mlbl}"`) : fail(`${t} HUD label ${mlbl}`);

    /* Gem skins: picker lists 7, locked ones refuse, an earned one equips, saves and redraws */
    await page.evaluate(() => { record(); state = 'menu'; G = null; show(''); menu(); });
    const sk = await page.$$eval('#skins .sk', b => b.map(x => x.className));
    sk.length === 7 && sk.filter(c => c.includes('lock')).length === 6 ? ok(`${t} skin picker: 7 skins, 6 locked`) : fail(`${t} skins ${JSON.stringify(sk)}`);
    await page.click('.sk[data-s="neon"]');
    (await page.evaluate(() => cfg.skin)) === 'crystal' ? ok(`${t} locked skin cannot be equipped`) : fail(`${t} locked skin equipped`);
    await page.evaluate(() => { cfg.stats.lines = 99; persist(); });
    await page.click('.mc[data-m="ultra"]');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    await page.evaluate(() => { G.lines = 5; G.score = 500; end("Time's up"); });
    await page.waitForSelector('#ovEnd.show', { timeout: 4000 });
    const unl = await page.textContent('#endSkin');
    /Neon/.test(unl) && await page.isVisible('#endSkin') ? ok(`${t} end screen announces the Neon unlock`) : fail(`${t} unlock text "${unl}"`);
    await page.click('#endSkin button[data-s="neon"]');
    const sv = await page.evaluate(() => ({ ...JSON.parse(localStorage.getItem('prismfall1')), gem0: GEM[0], spr: SPR.length }));
    sv.skin === 'neon' && sv.unlocked.includes('neon') && sv.stats.lines === 104 && sv.gem0 === '#00f0ff' && sv.spr === 14
      ? ok(`${t} Neon equipped and saved (lifetime lines ${sv.stats.lines})`) : fail(`${t} skin save ${JSON.stringify({ skin: sv.skin, unlocked: sv.unlocked, lines: sv.stats.lines, gem0: sv.gem0 })}`);
    await page.click('#bMenu2');
    (await page.getAttribute('.sk[data-s="neon"]', 'class')).includes('on') ? ok(`${t} picker marks Neon as equipped`) : fail(`${t} picker not updated`);
    await dailyRun(); /* back into a game for the next checks */

    await page.screenshot({ path: path.resolve(__dirname, `smoke-${vp.name}.png`) });

    /* ---------- levels 31-60 ---------- */
    await page.keyboard.press('KeyP'); await page.click('#bQuit');
    await page.click('.mc[data-m="ascent"]');
    (await page.isVisible('#ovIntro')) && /Shardstorm/.test(await page.textContent('#introT'))
      ? ok(`${t} Ascent opens with the Shardstorm intro card`) : fail(`${t} no Shardstorm intro`);
    await page.click('#bIntroOk');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    const asc = await page.evaluate(() => ({ lv: G.level, w: document.body.dataset.world, lbl: $('#modeLbl').textContent }));
    asc.lv === 31 && asc.w === '5' && /Ascent · Shardstorm/.test(asc.lbl) ? ok(`${t} Ascent starts at level 31 ("${asc.lbl}")`) : fail(`${t} ascent ${JSON.stringify(asc)}`);

    /* drop a vertical I into column 9 over a prepared board */
    const dropI = async (rows, extra = '') => {
      await page.evaluate(([rows, extra]) => {
        G.b = PF.emptyBoard(); G.clearing = null;
        rows.forEach((line, i) => [...line].forEach((ch, c) => {
          const r = PF.ROWS - rows.length + i;
          if (ch === '#') G.b[r][c] = { c: 2, g: false, at: 0 };
          if (ch === 'n') G.b[r][c] = { c: 3, g: false, n: 1, at: 0 };
          if (ch === 'm') G.b[r][c] = { c: PF.MAGMA, g: false, m: 1 };
          if (ch === '1') G.b[r][c] = { c: 5, g: false, p: 1 };
        }));
        let p = PF.tryRotate(G.b, PF.spawnPiece(PF.newPiece(0, () => 1)), 1);
        while (!PF.collide(G.b, p.m, p.x + 1, p.y)) p = { ...p, x: p.x + 1 };
        G.cur = p; G.sinceRise = 0; G.sinceMagma = 0; G.prismT = 0; eval(extra);
      }, [rows, extra]);
      await page.keyboard.press('Space');
      await page.waitForTimeout(650);
    };
    const shot = async name => page.screenshot({ path: path.resolve(__dirname, `smoke-${vp.name}-${name}.png`) });

    await dropI(['##########'.replace(/#/g, '.'), '#.#.#.#.#.', 'n########.', '#####.....']);
    const nv = await page.evaluate(() => ({ novas: G.novas, lines: G.lines, bottom: G.b[PF.ROWS - 1].filter(Boolean).length }));
    nv.novas === 1 && nv.lines === 1 ? ok(`${t} nova gem blasts the row below (${JSON.stringify(nv)})`) : fail(`${t} nova ${JSON.stringify(nv)}`);

    await page.evaluate(() => { G.level = 43; G.lines = 120; hud(); });
    await dropI(['#.#.#.#...', '#########.', '#########.', 'mmmmmmmmmm', 'mmmmmmmmmm']);
    const mg = await page.evaluate(() => ({ cooled: G.cooled, magma: PF.magmaCount(G.b), w: document.body.dataset.world }));
    mg.cooled === 1 && mg.magma === 1 && mg.w === '7' ? ok(`${t} double clear cools one magma row`) : fail(`${t} magma ${JSON.stringify(mg)}`);
    await page.evaluate(() => { G.sinceMagma = 11; G.b[PF.ROWS - 3][9] = null; });
    await shot('magma');

    await page.evaluate(() => { G.level = 49; G.lines = 180; hud(); });
    await dropI(['1#........', '#.#.#.#.#.']);
    const pu = await page.evaluate(() => ({ erupted: G.erupted, stones: G.b[PF.ROWS - 1].filter(c => c && c.s).length, state }));
    pu.erupted === 1 && pu.stones === 9 ? ok(`${t} pulsar at 1 erupts into stone rows`) : fail(`${t} pulsar ${JSON.stringify(pu)}`);
    await page.evaluate(() => { for (let c = 0; c < 6; c++) G.b[PF.ROWS - 4][c] = { c: c % 7, g: false, p: 2 + c }; G.b[PF.ROWS - 5][2] = { c: 1, g: false, n: 1 }; });
    await page.waitForTimeout(200);
    await shot('pulsar');

    await page.evaluate(() => { G.level = 37; G.lines = 60; G.reveal = 0; G.clock = 50; hud(); });
    await page.waitForTimeout(250);
    const ph = await page.evaluate(() => !!feat().phantom);
    ph ? ok(`${t} Mirage fades settled gems`) : fail(`${t} no phantom feature at 37`);
    await shot('mirage');
    await page.evaluate(() => { G.level = 57; hud(); });
    await page.waitForTimeout(300);
    await shot('singularity');
    await page.evaluate(() => { G.level = 33; hud(); G.cur = PF.spawnPiece(PF.newPiece(8, () => 0.99)); });
    await page.waitForTimeout(300);
    await shot('shardstorm');

    /* Marathon world picker after reaching level 49 */
    const st = await page.evaluate(() => state);
    console.log(`   ${t} state after the forced boards: ${st}`);
    if (st === 'play') { await page.keyboard.press('KeyP'); await page.click('#bQuit'); } else { await page.waitForSelector('#ovEnd.show'); await page.click('#bMenu2'); }
    await page.evaluate(() => { cfg.reach = 49; cfg.intro = []; persist(); });
    await page.click('.mc[data-m="marathon"]');
    const wp = await page.$$eval('#worlds .wc', b => b.map(x => x.disabled));
    wp.length === 10 && wp.filter(d => !d).length === 9 ? ok(`${t} world picker: 9 of 10 worlds open at level 49`) : fail(`${t} picker ${JSON.stringify(wp)}`);
    await page.waitForTimeout(400); await shot('worlds');
    await page.click('.wc[data-w="7"]');
    (await page.isVisible('#ovIntro')) && /Magma/.test(await page.textContent('#introT')) ? ok(`${t} picking Magma shows its intro`) : fail(`${t} no Magma intro`);
    await page.waitForTimeout(400); await shot('intro');
    await page.click('#bIntroOk');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    const mlv = await page.evaluate(() => G.level);
    mlv === 43 ? ok(`${t} Marathon starts at level 43`) : fail(`${t} marathon start ${mlv}`);
    for (let i = 0; i < 120 && (await page.evaluate(() => state)) === 'play'; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(25); }
    await page.waitForSelector('#ovEnd.show', { timeout: 5000 }).then(() => ok(`${t} level-43 game plays to game over`), () => fail(`${t} no game over at 43`));
    await page.click('#bAgain');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    (await page.evaluate(() => G.level)) === 43 ? ok(`${t} Play again keeps the chosen world`) : fail(`${t} replay level wrong`);
    errors.length ? fail(`${t} page errors: ${errors.join(' | ')}`) : ok(`${t} no JavaScript errors`);
    await ctx.close();
  }
  await browser.close();
  console.log(process.exitCode ? '\nBROWSER SMOKE TEST FAILED' : '\nBROWSER SMOKE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
