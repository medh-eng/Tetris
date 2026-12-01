/* Unit tests for the PRISMFALL rules in js/core.js. Run with: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const PF = require('../js/core.js');

const { COLS, ROWS, HID } = PF;
const I = 0, O = 1, T = 2, S = 3, Z = 4, J = 5, L = 6;

/* Build a board from text rows aligned to the bottom: '#' block, '*' gem, 's' stone, '.' empty */
function board(...rows) {
  const b = PF.emptyBoard();
  rows.forEach((line, i) => {
    const r = ROWS - rows.length + i;
    [...line].forEach((ch, c) => {
      if (ch === '#') b[r][c] = { c: 0, g: false };
      if (ch === '*') b[r][c] = { c: 0, g: true };
      if (ch === 's') b[r][c] = { c: PF.STONE, g: false, s: 1 };
    });
  });
  return b;
}
const blocks = m => m.flat().filter(Boolean).length;
const piece = (t, x, y, rot = 0) => ({ t, m: PF.SHAPES[t].map(r => r.slice()), x, y, rot });

/* ---------------- randomizer ---------------- */
test('7-bag: every bag holds each piece exactly once', () => {
  const rng = PF.seeded(42);
  for (let k = 0; k < 50; k++) assert.deepEqual([...PF.makeBag(rng)].sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test('randomizer: each run of 7 draws is a full set, and reset starts a new bag', () => {
  const r = PF.randomizer(PF.seeded(7));
  for (let bag = 0; bag < 20; bag++) {
    const types = Array.from({ length: 7 }, () => r.next().t).sort();
    assert.deepEqual(types, [0, 1, 2, 3, 4, 5, 6]);
  }
  r.next(); r.next(); r.reset();
  assert.deepEqual(Array.from({ length: 7 }, () => r.next().t).sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test('newPiece: shape matches its type, and a gem replaces exactly one block', () => {
  const plain = PF.newPiece(T, () => 0.99);
  assert.deepEqual(plain.m, PF.SHAPES[T]);
  const gem = PF.newPiece(T, () => 0.01);
  assert.equal(gem.m.flat().filter(v => v === 2).length, 1);
  assert.equal(blocks(gem.m), 4);
});

test('newPiece does not change the master SHAPES table', () => {
  const before = JSON.stringify(PF.SHAPES);
  for (let i = 0; i < 200; i++) PF.newPiece(i % 7, PF.seeded(i));
  assert.equal(JSON.stringify(PF.SHAPES), before);
});

test('gem pieces appear about 12% of the time', () => {
  const rng = PF.seeded(1);
  let gems = 0;
  for (let i = 0; i < 5000; i++) if (PF.newPiece(i % 7, rng).m.flat().includes(2)) gems++;
  assert.ok(gems > 450 && gems < 750, `got ${gems}`);
});

test('every shape has 4 blocks', () => {
  PF.SHAPES.forEach(m => assert.equal(blocks(m), 4));
});

/* ---------------- spawn and hold ---------------- */
test('spawnPiece centres pieces on row 1', () => {
  assert.deepEqual(PF.spawnPiece(PF.newPiece(I, () => 1)), { ...piece(I, 3, 1), rot: 0 });
  assert.equal(PF.spawnPiece(PF.newPiece(O, () => 1)).x, 4);
  assert.equal(PF.spawnPiece(PF.newPiece(T, () => 1)).x, 3);
});

test('resetPiece returns spawn orientation and keeps a gem', () => {
  const rotated = { ...piece(T, 5, 10), m: PF.rotCW(PF.rotCW(PF.SHAPES[T])), rot: 2 };
  assert.deepEqual(PF.resetPiece(rotated).m, PF.SHAPES[T]);
  rotated.m[0][1] = 2;
  const kept = PF.resetPiece(rotated);
  assert.equal(kept.m.flat().filter(v => v === 2).length, 1);
  assert.equal(blocks(kept.m), 4);
});

/* ---------------- rotation ---------------- */
test('rotCW four times is identity; rotCCW undoes rotCW', () => {
  for (const m of PF.SHAPES) {
    assert.deepEqual(PF.rotCW(PF.rotCW(PF.rotCW(PF.rotCW(m)))), m);
    assert.deepEqual(PF.rotCCW(PF.rotCW(m)), m);
  }
});

test('rotCW turns the T clockwise', () => {
  assert.deepEqual(PF.rotCW(PF.SHAPES[T]), [[0, 1, 0], [0, 1, 1], [0, 1, 0]]);
});

test('tryRotate in open space keeps position and advances rotation state', () => {
  const b = PF.emptyBoard();
  const r = PF.tryRotate(b, piece(T, 4, 10), 1);
  assert.equal(r.rot, 1); assert.equal(r.x, 4); assert.equal(r.y, 10);
  assert.equal(PF.tryRotate(b, piece(T, 4, 10), -1).rot, 3);
});

test('O piece never rotates', () => {
  assert.equal(PF.tryRotate(PF.emptyBoard(), piece(O, 4, 10), 1), null);
});

test('wall kick: vertical I against the left wall kicks right when rotated', () => {
  const b = PF.emptyBoard();
  let p = PF.tryRotate(b, piece(I, 3, 10), 1);       // vertical, column x+2
  while (!PF.collide(b, p.m, p.x - 1, p.y)) p = { ...p, x: p.x - 1 }; // slide to wall
  const r = PF.tryRotate(b, p, 1);
  assert.ok(r, 'rotation should succeed via kick');
  assert.ok(!PF.collide(b, r.m, r.x, r.y));
  assert.equal(r.rot, 2);
});

test('wall kick: T at the right wall still rotates', () => {
  const b = PF.emptyBoard();
  let p = PF.tryRotate(b, piece(T, 4, 10), 1);
  while (!PF.collide(b, p.m, p.x + 1, p.y)) p = { ...p, x: p.x + 1 };
  const r = PF.tryRotate(b, p, 1);
  assert.ok(r);
  assert.ok(!PF.collide(b, r.m, r.x, r.y));
});

test('tryRotate returns null when fully boxed in', () => {
  const b = PF.emptyBoard();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) b[r][c] = { c: 0 };
  // carve exactly the horizontal I slot at row 10
  for (let c = 3; c < 7; c++) b[11][c] = null;
  assert.equal(PF.tryRotate(b, piece(I, 3, 10), 1), null);
});

test('every kick table has 5 tests for all 8 transitions, starting with no offset', () => {
  for (const K of [PF.KICKS_I, PF.KICKS_JLSTZ]) {
    assert.deepEqual(Object.keys(K).sort(), ['01', '03', '10', '12', '21', '23', '30', '32']);
    for (const k in K) { assert.equal(K[k].length, 5); assert.deepEqual(K[k][0], [0, 0]); }
  }
});

/* ---------------- collision and drops ---------------- */
test('collide: walls, floor and blocks; rows above the board are allowed', () => {
  const b = board('#.........');
  assert.ok(PF.collide(b, PF.SHAPES[O], -1, 5));
  assert.ok(PF.collide(b, PF.SHAPES[O], COLS - 1, 5));
  assert.ok(PF.collide(b, PF.SHAPES[O], 4, ROWS - 1));
  assert.ok(PF.collide(b, PF.SHAPES[O], 0, ROWS - 2));
  assert.ok(!PF.collide(b, PF.SHAPES[O], 1, ROWS - 2));
  assert.ok(!PF.collide(b, PF.SHAPES[O], 4, -1));
});

test('ghostY lands on the floor, or on top of the stack', () => {
  assert.equal(PF.ghostY(PF.emptyBoard(), piece(O, 4, 1)), ROWS - 2);
  assert.equal(PF.ghostY(board('....#.....', '....#.....'), piece(O, 4, 1)), ROWS - 4);
  // horizontal I: its blocks sit on matrix row 1, so y = ROWS - 2
  assert.equal(PF.ghostY(PF.emptyBoard(), piece(I, 3, 1)), ROWS - 2);
});

test('grounded only when resting', () => {
  const b = PF.emptyBoard();
  assert.ok(!PF.grounded(b, piece(O, 4, 5)));
  assert.ok(PF.grounded(b, piece(O, 4, ROWS - 2)));
});

test('placePiece writes blocks and gems into the board', () => {
  const b = PF.emptyBoard();
  const p = piece(O, 4, ROWS - 2); p.m[0][0] = 2;
  assert.equal(PF.placePiece(b, p), true);
  assert.deepEqual(b[ROWS - 2][4], { c: O, g: true });
  assert.deepEqual(b[ROWS - 1][5], { c: O, g: false });
});

test('placePiece reports top-out when every block is in the hidden rows', () => {
  const b = PF.emptyBoard();
  assert.equal(PF.placePiece(b, piece(O, 4, 0)), false);   // rows 0-1 are hidden
  assert.equal(PF.placePiece(PF.emptyBoard(), piece(O, 4, 1)), true); // row 2 is visible
});

/* ---------------- line clears ---------------- */
test('fullRows finds only complete rows', () => {
  const b = board('##########', '#########.', '##########');
  assert.deepEqual(PF.fullRows(b), [ROWS - 3, ROWS - 1]);
});

test('clearRows drops the stack and keeps board size', () => {
  const b = board('#.........', '##########', '.#........', '##########');
  PF.clearRows(b, PF.fullRows(b));
  assert.equal(b.length, ROWS);
  b.forEach(r => assert.equal(r.length, COLS));
  assert.ok(b[ROWS - 1][1] && !b[ROWS - 1][0]);
  assert.ok(b[ROWS - 2][0] && !b[ROWS - 2][1]);
  assert.ok(PF.isEmpty(b.slice(0, ROWS - 2)));
});

test('clearRows works whatever order the rows are given in', () => {
  const a = board('#.........', '##########', '.#........', '##########');
  const b = board('#.........', '##########', '.#........', '##########');
  PF.clearRows(a, [ROWS - 3, ROWS - 1]);
  PF.clearRows(b, [ROWS - 1, ROWS - 3]);
  assert.deepEqual(a, b);
});

test('a Prism Burst (4 rows) leaves a perfect clear', () => {
  const b = board('##########', '##########', '##########', '##########');
  PF.clearRows(b, PF.fullRows(b));
  assert.ok(PF.isEmpty(b));
});

test('countSpecial counts gems and stones in the cleared rows only', () => {
  const b = board('*#########', 'ss.sssssss', '**ssssssss');
  assert.deepEqual(PF.countSpecial(b, [ROWS - 3, ROWS - 1]), { gems: 3, stones: 8 });
});

test('topRow and danger zone', () => {
  assert.equal(PF.topRow(PF.emptyBoard()), ROWS);
  const b = PF.emptyBoard(); b[HID + 4][0] = { c: 0 };
  assert.ok(PF.inDanger(b));
  const safe = PF.emptyBoard(); safe[HID + 5][0] = { c: 0 };
  assert.ok(!PF.inDanger(safe));
});

/* ---------------- scoring ---------------- */
test('base line points × level', () => {
  const s = n => PF.scoreClear({ lines: n, level: 3 }).points;
  assert.deepEqual([1, 2, 3, 4].map(s), [300, 900, 1500, 2400]);
});

test('banner messages', () => {
  assert.equal(PF.scoreClear({ lines: 1, level: 1 }).msg, '');
  assert.equal(PF.scoreClear({ lines: 2, level: 1 }).msg, 'Double');
  assert.equal(PF.scoreClear({ lines: 3, level: 1 }).msg, 'Triple');
  assert.equal(PF.scoreClear({ lines: 4, level: 1 }).msg, 'Prism Burst!');
});

test('back-to-back Prism Burst scores ×1.5 and b2b only survives Bursts', () => {
  const first = PF.scoreClear({ lines: 4, level: 2, b2b: false });
  assert.equal(first.points, 1600); assert.equal(first.b2b, true);
  const second = PF.scoreClear({ lines: 4, level: 2, b2b: first.b2b });
  assert.equal(second.points, 2400); assert.equal(second.msg, 'Back-to-back Burst!');
  assert.equal(PF.scoreClear({ lines: 2, level: 2, b2b: true }).b2b, false);
  assert.equal(PF.scoreClear({ lines: 2, level: 2, b2b: true }).points, 600);
});

test('combo adds 50 × combo × level; banner from combo 2, not over a Burst', () => {
  assert.equal(PF.scoreClear({ lines: 1, level: 2, combo: 1 }).points, 200 + 100);
  const c3 = PF.scoreClear({ lines: 1, level: 2, combo: 3 });
  assert.equal(c3.points, 200 + 300); assert.equal(c3.msg, 'Combo 3');
  assert.equal(PF.scoreClear({ lines: 4, level: 1, combo: 3 }).msg, 'Prism Burst!');
});

test('gems +250 and stones +30 per cell × level', () => {
  assert.equal(PF.scoreClear({ lines: 1, level: 2, gems: 2 }).points, 200 + 1000);
  const st = PF.scoreClear({ lines: 1, level: 10, stones: 9 });
  assert.equal(st.points, 1000 + 2700); assert.equal(st.msg, 'Stone smashed!');
  assert.equal(PF.scoreClear({ lines: 3, level: 10, stones: 9 }).msg, 'Triple');
});

test('Prism Time doubles everything, including bonuses', () => {
  const base = { lines: 4, level: 5, combo: 2, b2b: true, gems: 1, stones: 3 };
  const normal = PF.scoreClear(base).points, prism = PF.scoreClear({ ...base, prism: true }).points;
  assert.equal(prism, normal * 2);
  assert.equal(normal, 4000 * 1.5 + 500 + 1250 + 450);
});

test('points are always whole numbers', () => {
  for (let lv = 1; lv <= 30; lv++)
    for (let n = 1; n <= 4; n++)
      assert.ok(Number.isInteger(PF.scoreClear({ lines: n, level: lv, b2b: true, combo: 3, prism: true }).points));
});

test('drop points and perfect clear bonus', () => {
  assert.equal(PF.softDropPoints(5), 5);
  assert.equal(PF.hardDropPoints(18), 36);
  assert.equal(PF.perfectClearBonus(4), 8000);
});

/* ---------------- Prism meter ---------------- */
test('Prism charge per clear, capped at 100', () => {
  assert.equal(PF.chargeAfterClear(0, { lines: 1 }), 8);
  assert.equal(PF.chargeAfterClear(0, { lines: 4 }), 50);
  assert.equal(PF.chargeAfterClear(10, { lines: 2, gems: 1, combo: 2 }), 10 + 18 + 15 + 6);
  assert.equal(PF.chargeAfterClear(90, { lines: 4 }), 100);
  assert.equal(PF.chargeAfterClear(0, { lines: 1, combo: -1 }), 8);
});

test('Prism does not charge during Prism Time', () => {
  assert.equal(PF.chargeAfterClear(0, { lines: 4, prism: true }), 0);
});

/* ---------------- levels, worlds, speed ---------------- */
test('level rises every 10 lines and caps at 30', () => {
  assert.equal(PF.levelFor('marathon', 0), 1);
  assert.equal(PF.levelFor('marathon', 9), 1);
  assert.equal(PF.levelFor('marathon', 10), 2);
  assert.equal(PF.levelFor('marathon', 290), 30);
  assert.equal(PF.levelFor('marathon', 999), 30);
  assert.equal(PF.levelFor('ultra', 25), 3);
});

test('Master starts at 15; Sprint stays at level 1', () => {
  assert.equal(PF.levelFor('master', 0), 15);
  assert.equal(PF.levelFor('master', 30), 18);
  assert.equal(PF.levelFor('master', 500), 30);
  assert.equal(PF.levelFor('sprint', 39), 1);
});

test('world boundaries', () => {
  const names = lv => PF.WORLDS[PF.worldOf(lv)][1];
  assert.equal(names(1), 'Aurora'); assert.equal(names(9), 'Aurora');
  assert.equal(names(10), 'Obsidian'); assert.equal(names(14), 'Obsidian');
  assert.equal(names(15), 'Storm'); assert.equal(names(20), 'Eclipse');
  assert.equal(names(25), 'Supernova'); assert.equal(names(30), 'Supernova');
});

test('stones and shorter lock only in Marathon and Master', () => {
  assert.equal(PF.riseEvery('marathon', 9), 0);
  assert.equal(PF.riseEvery('marathon', 10), 12);
  assert.equal(PF.riseEvery('master', 15), 10);
  assert.equal(PF.riseEvery('marathon', 30), 7);
  assert.equal(PF.riseEvery('sprint', 30), 0);
  assert.equal(PF.riseEvery('ultra', 20), 0);
  assert.equal(PF.lockDelay('marathon', 25), 0.3);
  assert.equal(PF.lockDelay('ultra', 25), 0.5);
});

test('worlds get harder: stones more often and lock time never longer', () => {
  for (let i = 2; i < PF.WORLDS.length; i++) {
    assert.ok(PF.WORLDS[i][4] < PF.WORLDS[i - 1][4]);
    assert.ok(PF.WORLDS[i][3] <= PF.WORLDS[i - 1][3]);
    assert.ok(PF.WORLDS[i][0] > PF.WORLDS[i - 1][0]);
  }
});

test('gravity: 1s at level 1, faster every level, still positive at 30', () => {
  assert.equal(PF.gravity(1), 1);
  for (let lv = 2; lv <= PF.MAXLV; lv++) assert.ok(PF.gravity(lv) < PF.gravity(lv - 1), `level ${lv}`);
  assert.ok(PF.gravity(30) > 0);
});

/* ---------------- stone rows ---------------- */
test('riseStone pushes a stone row with exactly one gap', () => {
  const b = board('#.........');
  assert.equal(PF.riseStone(b, 3), true);
  assert.equal(b.length, ROWS);
  const floor = b[ROWS - 1];
  assert.equal(floor[3], null);
  assert.equal(floor.filter(Boolean).length, COLS - 1);
  assert.ok(floor.every((c, i) => i === 3 || (c.s && c.c === PF.STONE)));
  assert.ok(b[ROWS - 2][0], 'old stack moved up a row');
  assert.deepEqual(PF.fullRows(b), [], 'a stone row is never full by itself');
});

test('riseStone refuses (game over) when the stack is in the top two rows', () => {
  const b = PF.emptyBoard(); b[1][5] = { c: 0 };
  const before = JSON.stringify(b);
  assert.equal(PF.riseStone(b, 0), false);
  assert.equal(JSON.stringify(b), before);
});

/* ---------------- misc ---------------- */
test('fmtTime', () => {
  assert.equal(PF.fmtTime(0), '0:00.00');
  assert.equal(PF.fmtTime(5.5), '0:05.50');
  assert.equal(PF.fmtTime(83.456), '1:23.46');
  assert.equal(PF.fmtTime(120), '2:00.00');
  assert.equal(PF.fmtTime(605), '10:05.0');
});

test('seeded RNG is repeatable and in [0, 1)', () => {
  const a = PF.seeded(99), b = PF.seeded(99);
  for (let i = 0; i < 100; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); }
});

test('mode table lists the five modes', () => {
  assert.deepEqual(PF.MODES.map(m => m[0]), ['daily', 'marathon', 'master', 'sprint', 'ultra']);
});

/* ---------------- simulated games ---------------- */
test('simulation: 2000 random hard drops never break the board', () => {
  const rng = PF.seeded(2026), pieces = PF.randomizer(rng);
  let b = PF.emptyBoard(), games = 0, lines = 0;
  for (let i = 0; i < 2000; i++) {
    let p = PF.spawnPiece(pieces.next());
    if (PF.collide(b, p.m, p.x, p.y)) { b = PF.emptyBoard(); games++; continue; }
    const turns = Math.floor(rng() * 4);
    for (let k = 0; k < turns; k++) p = PF.tryRotate(b, p, 1) || p;
    const dx = Math.floor(rng() * 10) - 5, dir = Math.sign(dx);
    for (let k = 0; k < Math.abs(dx); k++) if (!PF.collide(b, p.m, p.x + dir, p.y)) p = { ...p, x: p.x + dir };
    p = { ...p, y: PF.ghostY(b, p) };
    if (!PF.placePiece(b, p)) { b = PF.emptyBoard(); games++; continue; }
    const rows = PF.fullRows(b); lines += rows.length; PF.clearRows(b, rows);
    assert.equal(b.length, ROWS);
    assert.ok(b.every(r => r.length === COLS));
    assert.deepEqual(PF.fullRows(b), []);
  }
  assert.ok(games > 0);
});

test('simulation: a scripted Tetris well clears a Prism Burst with an I piece', () => {
  const b = board('#########.', '#########.', '#########.', '#########.');
  let p = PF.tryRotate(b, PF.spawnPiece(PF.newPiece(I, () => 1)), 1);
  while (!PF.collide(b, p.m, p.x + 1, p.y)) p = { ...p, x: p.x + 1 };
  p = { ...p, y: PF.ghostY(b, p) };
  PF.placePiece(b, p);
  const rows = PF.fullRows(b);
  assert.equal(rows.length, 4);
  const sc = PF.scoreClear({ lines: rows.length, level: 1 });
  assert.equal(sc.msg, 'Prism Burst!');
  PF.clearRows(b, rows);
  assert.ok(PF.isEmpty(b));
});

/* ---------------- daily challenge ---------------- */
test('daily: same date gives the same seed, twist and pieces', () => {
  const a = PF.dailyRules('2026-12-15'), b = PF.dailyRules('2026-12-15');
  assert.deepEqual(a, b);
  const draw = r => { const g = PF.randomizer(PF.seeded(r.seed), r.twist.gem); return Array.from({ length: 50 }, () => g.next()); };
  assert.deepEqual(draw(a), draw(b));
});

test('daily: different dates give different piece orders', () => {
  const order = k => { const g = PF.randomizer(PF.seeded(PF.dailySeed(k))); return Array.from({ length: 14 }, () => g.next().t).join(''); };
  const seen = new Set();
  let k = '2026-12-01';
  for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2026, 11, 1 + i)); k = d.toISOString().slice(0, 10); seen.add(order(k)); }
  assert.equal(seen.size, 60);
});

test('daily: day numbers start at #1 on launch day and cross months and years', () => {
  assert.equal(PF.dayNumber(PF.DAILY_EPOCH), 1);
  assert.equal(PF.dayNumber('2026-12-31'), 31);
  assert.equal(PF.dayNumber('2027-01-01'), 32);
  assert.equal(PF.dayNumber('2027-03-01'), 91);
});

test('daily: dateKey uses the local calendar date', () => {
  assert.equal(PF.dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(PF.dateKey(new Date(2026, 11, 31, 0, 1)), '2026-12-31');
});

test('daily: prevKey across month, year and leap day', () => {
  assert.equal(PF.prevKey('2026-12-01'), '2026-11-30');
  assert.equal(PF.prevKey('2027-01-01'), '2026-12-31');
  assert.equal(PF.prevKey('2028-03-01'), '2028-02-29');
});

test('daily: every twist shows up over a year', () => {
  const count = {};
  for (let i = 0; i < 365; i++) {
    const k = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const id = PF.dailyRules(k).twist.id; count[id] = (count[id] || 0) + 1;
  }
  for (const t of PF.TWISTS) assert.ok(count[t.id] > 40, `${t.id}: ${count[t.id]}`);
});

test('daily: Gem Rush raises the gem rate', () => {
  const rate = chance => { const g = PF.randomizer(PF.seeded(5), chance); let n = 0; for (let i = 0; i < 3000; i++) if (g.next().m.flat().includes(2)) n++; return n / 3000; };
  assert.ok(rate(0.35) > 0.3 && rate(0.12) < 0.16);
});

test('daily: Fast Start levels up from its own start level', () => {
  assert.equal(PF.levelFor('daily', 0, 6), 6);
  assert.equal(PF.levelFor('daily', 25, 6), 8);
  assert.equal(PF.levelFor('daily', 25), 3);
});

test('streak: grows on consecutive days, holds on the same day, resets after a gap', () => {
  let s = PF.updateStreak(undefined, '2026-12-01');
  assert.deepEqual(s, { last: '2026-12-01', n: 1 });
  s = PF.updateStreak(s, '2026-12-01'); assert.equal(s.n, 1);
  s = PF.updateStreak(s, '2026-12-02'); assert.equal(s.n, 2);
  s = PF.updateStreak(s, '2026-12-03'); assert.equal(s.n, 3);
  s = PF.updateStreak(s, '2026-12-05'); assert.equal(s.n, 1);
});

test('streak shown in the menu breaks once a day is missed', () => {
  const s = { last: '2026-12-03', n: 4 };
  assert.equal(PF.liveStreak(s, '2026-12-03'), 4);
  assert.equal(PF.liveStreak(s, '2026-12-04'), 4);
  assert.equal(PF.liveStreak(s, '2026-12-05'), 0);
  assert.equal(PF.liveStreak(undefined, '2026-12-05'), 0);
});
