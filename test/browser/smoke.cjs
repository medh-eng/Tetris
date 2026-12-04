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
    const remote = [];
    page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) remote.push(r.url()); });
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForTimeout(300);
    const t = `[${vp.name}]`;

    const modes = await page.$$eval('#modes .mc', b => b.length);
    modes === 7 ? ok(`${t} menu lists 7 modes`) : fail(`${t} menu has ${modes} modes`);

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
    wp.length === 15 && wp.filter(d => !d).length === 9 ? ok(`${t} world picker: 9 of 15 worlds open at level 49`) : fail(`${t} picker ${JSON.stringify(wp)}`);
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

    /* ---------- levels 61-90 ---------- */
    const toMenu = async () => {
      const s0 = await page.evaluate(() => state);
      if (s0 === 'play') { await page.keyboard.press('KeyP'); await page.click('#bQuit'); }
      else if (s0 === 'over') { await page.waitForSelector('#ovEnd.show'); await page.click('#bMenu2'); }
      else await page.evaluate(() => { state = 'menu'; G = null; menu(); });
    };
    await toMenu();
    (await page.$eval('.mc[data-m="apex"]', b => b.classList.contains('locked'))) ? ok(`${t} Apex is locked before level 61`) : fail(`${t} Apex not locked`);
    await page.click('.mc[data-m="apex"]');
    (await page.evaluate(() => state)) === 'menu' ? ok(`${t} tapping locked Apex does nothing`) : fail(`${t} locked Apex started`);
    await page.goto(url + '?unlock'); await page.waitForTimeout(300);
    await page.click('.mc[data-m="apex"]');
    /Tremor/.test(await page.textContent('#introT')) ? ok(`${t} Apex opens with the Tremor intro`) : fail(`${t} no Tremor intro`);
    await page.click('#bIntroOk');
    await page.waitForFunction(() => state === 'play', null, { timeout: 5000 });
    (await page.evaluate(() => G.level)) === 61 ? ok(`${t} Apex starts at level 61`) : fail(`${t} apex level`);

    /* only columns 0-2 and 7-9 are checked: the next piece (which drops instantly) can land in 3-6 */
    const edges = r => r.slice(0, 3) + '|' + r.slice(7);
    await dropI(['.#.##.....', '.#.#.#.#..'], 'G.sinceTremor = 8; G.tremorDir = -1');
    const qk = await page.evaluate(() => ({ q: G.quakes, row: G.b[PF.ROWS - 2].map(c => c ? 1 : 0).join('') }));
    qk.q === 1 && edges(qk.row) === '101|010' ? ok(`${t} quake shoves the stack left (${qk.row})`) : fail(`${t} quake ${JSON.stringify(qk)}`);
    await page.evaluate(() => { G.level = 67; G.lines = 60; hud(); });
    await dropI(['##........'], 'G.sinceMirror = 9');
    const mr = await page.evaluate(() => ({ f: G.flips, row: G.b[PF.ROWS - 1].map(c => c ? 1 : 0).join('') }));
    mr.f === 1 && edges(mr.row) === '100|011' ? ok(`${t} mirror flips the well (${mr.row})`) : fail(`${t} mirror ${JSON.stringify(mr)}`);
    await page.evaluate(() => { G.level = 73; G.lines = 120; G.hold = null; G.canHold = true; hud(); drawSide(); });
    await page.keyboard.press('KeyC');
    const hd = await page.evaluate(() => ({ hold: G.hold, sealed: $('#holdCard').classList.contains('sealed'), pv: feat().preview }));
    !hd.hold && hd.sealed && hd.pv === 1 ? ok(`${t} Blackout seals Hold and shows 1 next piece`) : fail(`${t} blackout ${JSON.stringify(hd)}`);
    await page.evaluate(() => { G.level = 85; G.lines = 240; G.charge = 100; G.prismT = 0; hud(); });
    await page.keyboard.press('KeyE');
    const np = await page.evaluate(() => ({ p: G.prismT, lbl: $('#prismLbl').textContent }));
    np.p === 0 && np.lbl === 'Sealed' ? ok(`${t} Event Horizon seals Prism Time`) : fail(`${t} prism ${JSON.stringify(np)}`);
    await page.evaluate(() => { G.level = 88; G.lines = 270; hud(); G.b = PF.emptyBoard(); for (let r = 14; r < 22; r++) for (let c = 0; c < 9; c++) if ((r * 3 + c) % 4) G.b[r][c] = { c: c % 7, g: false, at: -9 }; G.b[16][4] = { c: 2, g: false, p: 3 }; G.sinceTremor = 6; G.sinceMirror = 10; });
    await page.waitForTimeout(400);
    await shot('zenith');
    await dropI(['#########.'], 'G.lines = 299');
    await page.waitForSelector('#ovEnd.show', { timeout: 5000 }).catch(() => {});
    const win = await page.evaluate(() => ({ t: $('#endT').textContent, won: $('#ovEnd .panel').classList.contains('won'), wins: cfg.wins }));
    win.t === 'Zenith conquered' && win.won && win.wins === 1 ? ok(`${t} clearing level 90 wins the game`) : fail(`${t} victory ${JSON.stringify(win)}`);
    await page.waitForTimeout(400); await shot('victory');

    await page.click('#bMenu2');
    await page.click('#mVib');
    (await page.evaluate(() => cfg.haptics)) === 0 && /off/.test(await page.textContent('#mVib')) ? ok(`${t} vibration can be turned off`) : fail(`${t} vibration toggle`);
    await page.click('#bAbout');
    /collects no personal data/.test(await page.textContent('#ovAbout')) ? ok(`${t} About shows the privacy note (${await page.textContent('#ver')})`) : fail(`${t} about`);
    await page.click('#bAboutOk');
    remote.length ? fail(`${t} network requests: ${remote.slice(0, 3).join(' ')}`) : ok(`${t} no network requests (fonts are local)`);
    errors.length ? fail(`${t} page errors: ${errors.join(' | ')}`) : ok(`${t} no JavaScript errors`);
    await ctx.close();
  }
  await browser.close();
  console.log(process.exitCode ? '\nBROWSER SMOKE TEST FAILED' : '\nBROWSER SMOKE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
