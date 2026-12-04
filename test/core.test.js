/* Unit tests for the PRISMFALL rules in js/core.js. Run with: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const PF = require('../js/core.js');

const { COLS, ROWS, HID } = PF;
const I = 0, O = 1, T = 2, S = 3, Z = 4, J = 5, L = 6;

/* Build a board from text rows aligned to the bottom: '#' block, '*' gem, 's' stone, 'n' nova,
   'm' magma, '0'-'9' pulsar with that fuse, '.' empty */
function board(...rows) {
  const b = PF.emptyBoard();
  rows.forEach((line, i) => {
    const r = ROWS - rows.length + i;
    [...line].forEach((ch, c) => {
      if (ch === '#') b[r][c] = { c: 0, g: false };
      if (ch === '*') b[r][c] = { c: 0, g: true };
      if (ch === 's') b[r][c] = { c: PF.STONE, g: false, s: 1 };
      if (ch === 'n') b[r][c] = { c: 0, g: false, n: 1 };
      if (ch === 'm') b[r][c] = { c: PF.MAGMA, g: false, m: 1 };
      if (/[0-9]/.test(ch)) b[r][c] = { c: 0, g: false, p: +ch };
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
  assert.deepEqual(PF.countSpecial(b, [ROWS - 3, ROWS - 1]), { gems: 3, stones: 8, novas: 0, pulsars: 0, magma: 0 });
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
test('level rises every 10 lines and caps at 90', () => {
  assert.equal(PF.levelFor('marathon', 0), 1);
  assert.equal(PF.levelFor('marathon', 9), 1);
  assert.equal(PF.levelFor('marathon', 10), 2);
  assert.equal(PF.levelFor('marathon', 290), 30);
  assert.equal(PF.levelFor('marathon', 300), 31);
  assert.equal(PF.levelFor('marathon', 590), 60);
  assert.equal(PF.levelFor('marathon', 890), 90);
  assert.equal(PF.levelFor('marathon', 9999), 90);
  assert.equal(PF.levelFor('marathon', 0, 43), 43);
  assert.equal(PF.levelFor('ultra', 25), 3);
});

test('Master starts at 15; Sprint stays at level 1', () => {
  assert.equal(PF.levelFor('master', 0), 15);
  assert.equal(PF.levelFor('master', 30), 18);
  assert.equal(PF.levelFor('master', 500), 65);
  assert.equal(PF.levelFor('master', 5000), 90);
  assert.equal(PF.levelFor('apex', 0), 61);
  assert.equal(PF.levelFor('ascent', 0), 31);
  assert.equal(PF.levelFor('ascent', 125), 43);
  assert.equal(PF.levelFor('sprint', 39), 1);
});

test('world boundaries', () => {
  const names = lv => PF.WORLDS[PF.worldOf(lv)][1];
  assert.equal(names(1), 'Aurora'); assert.equal(names(9), 'Aurora');
  assert.equal(names(10), 'Obsidian'); assert.equal(names(14), 'Obsidian');
  assert.equal(names(15), 'Storm'); assert.equal(names(20), 'Eclipse');
  assert.equal(names(25), 'Supernova'); assert.equal(names(30), 'Supernova');
  assert.equal(names(31), 'Shardstorm'); assert.equal(names(36), 'Shardstorm');
  assert.equal(names(37), 'Mirage'); assert.equal(names(43), 'Magma');
  assert.equal(names(49), 'Pulsar'); assert.equal(names(55), 'Singularity'); assert.equal(names(60), 'Singularity');
});

test('levels 31-60: five worlds of 6 levels, each with its own twist', () => {
  const late = PF.WORLDS.filter(w => w[0] > 30 && w[0] <= 60);
  assert.equal(late.length, 5);
  late.forEach((w, i) => assert.equal(w[0], 31 + i * 6));
  const f = n => PF.features('marathon', n);
  assert.ok(f(31).shards && f(31).nova && !f(31).phantom);
  assert.ok(f(37).phantom); assert.ok(f(43).magma); assert.ok(f(49).pulsar);
  const s = f(60);
  assert.ok(s.shards && s.nova && s.phantom && s.magma && s.pulsar, 'Singularity has everything');
  assert.deepEqual(f(30), {}); assert.deepEqual(PF.features('ultra', 40), {}); assert.deepEqual(PF.features('daily', 40), {});
  assert.ok(PF.features('ascent', 31).shards);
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

test('worlds get harder: lock time never longer; first sky raises stones faster each world', () => {
  for (let i = 1; i < PF.WORLDS.length; i++) {
    assert.ok(PF.WORLDS[i][3] <= PF.WORLDS[i - 1][3]);
    assert.ok(PF.WORLDS[i][0] > PF.WORLDS[i - 1][0]);
  }
  for (let i = 2; i < 5; i++) {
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

test('mode table lists the seven modes', () => {
  assert.deepEqual(PF.MODES.map(m => m[0]), ['daily', 'marathon', 'master', 'ascent', 'apex', 'sprint', 'ultra']);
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

/* ---------------- levels 31-60 ---------------- */
test('shards: five 5-block shapes in a 3x3 box, drawn with the I-less kick table', () => {
  assert.equal(PF.SHARDS.length, 5);
  PF.SHARDS.forEach(m => { assert.equal(blocks(m), 5); assert.equal(m.length, 3); });
  PF.SHARD_TYPES.forEach(t => {
    assert.ok(PF.isShard(t));
    const p = PF.spawnPiece(PF.newPiece(t, () => 0.99));
    assert.equal(p.x, 3); assert.equal(blocks(p.m), 5);
    let q = p; for (let k = 0; k < 4; k++) q = PF.tryRotate(PF.emptyBoard(), { ...q, y: 8 }, 1);
    assert.deepEqual(q.m, p.m, 'four turns come back to the start');
  });
  assert.ok(!PF.isShard(0) && !PF.isShard(PF.STONE) && !PF.isShard(PF.MAGMA));
});

test('randomizer: plain draws are unchanged by the shard code (Daily seeds stay the same)', () => {
  const a = PF.randomizer(PF.seeded(77)), b = PF.randomizer(PF.seeded(77));
  for (let i = 0; i < 70; i++) assert.deepEqual(a.next(), b.next({}));
});

test('randomizer: shards:1 adds exactly one shard to every bag, cycling all five', () => {
  const r = PF.randomizer(PF.seeded(5), 0), seen = [];
  for (let bag = 0; bag < 10; bag++) {
    const got = Array.from({ length: 8 }, () => r.next({ shards: 1 }).t);
    assert.deepEqual(got.filter(t => t < 7).sort(), [0, 1, 2, 3, 4, 5, 6]);
    const sh = got.filter(PF.isShard); assert.equal(sh.length, 1); seen.push(sh[0]);
  }
  const num = a => a.sort((x, y) => x - y);
  assert.deepEqual(num(seen.slice(0, 5)), PF.SHARD_TYPES);
  assert.deepEqual(num(seen.slice(5)), PF.SHARD_TYPES);
});

test('randomizer: shards:2 adds a shard to every second bag', () => {
  const r = PF.randomizer(PF.seeded(9), 0);
  const n = Array.from({ length: 7 * 6 + 3 }, () => r.next({ shards: 2 }).t).filter(PF.isShard).length;
  assert.equal(n, 3);
});

test('nova and pulsar marks only appear when the world sets a chance', () => {
  let nova = 0, puls = 0;
  const rng = PF.seeded(3);
  for (let i = 0; i < 4000; i++) {
    const v = Math.max(...PF.newPiece(2, rng, 0.12, { nova: 0.1, pulsar: 0.1 }).m.flat());
    if (v === 3) nova++; if (v === 4) puls++;
  }
  assert.ok(nova > 200 && nova < 500, 'nova ' + nova);
  assert.ok(puls > 150 && puls < 450, 'pulsar ' + puls);
  const plain = PF.newPiece(2, () => 0.01, 0, {});
  assert.equal(Math.max(...plain.m.flat()), 1);
});

test('placePiece writes nova and pulsar cells; Hold keeps the mark', () => {
  const b = PF.emptyBoard();
  const p = { t: 2, m: [[0, 3, 0], [1, 4, 1], [0, 0, 0]], x: 0, y: ROWS - 2, rot: 0 };
  PF.placePiece(b, p, 9);
  assert.deepEqual(b[ROWS - 2][1], { c: 2, g: false, n: 1 });
  assert.deepEqual(b[ROWS - 1][1], { c: 2, g: false, p: 9 });
  assert.equal(Math.max(...PF.resetPiece({ t: 9, m: [[1, 0, 1], [1, 4, 1], [0, 0, 0]] }).m.flat()), 4);
});

test('nova blasts the row below a cleared row, and chains', () => {
  const b = board('###n######', 'n#.#######', '#n#######.', '##.....###');
  const rows = PF.fullRows(b);
  assert.deepEqual(rows, [ROWS - 4]);
  assert.deepEqual(PF.novaRows(b, rows), [ROWS - 3, ROWS - 2, ROWS - 1]);
  assert.deepEqual(PF.novaRows(board('###n######', '..........', '##########'), [ROWS - 3]), [], 'empty row stops it');
  assert.deepEqual(PF.novaRows(board('##########'), [ROWS - 1]), [], 'no nova, no blast');
});

test('nova scoring: +150 per blasted row × level, chains named, Prism charge +10 each', () => {
  const one = PF.scoreClear({ lines: 1, level: 3, blasts: 1 });
  assert.equal(one.points, 100 * 3 + 150 * 3); assert.equal(one.msg, 'Nova blast!');
  assert.equal(PF.scoreClear({ lines: 1, level: 1, blasts: 3 }).msg, 'Nova chain ×3!');
  assert.equal(PF.scoreClear({ lines: 4, level: 1, blasts: 1 }).msg, 'Prism Burst!');
  assert.equal(PF.chargeAfterClear(0, { lines: 1, blasts: 2 }), 8 + 20);
});

test('magma rows are solid, never a line, and a nova or a cool removes them', () => {
  const b = board('#########.', 'mmmmmmmmmm', 'mmmmmmmmmm');
  assert.deepEqual(PF.fullRows(b), []);
  assert.equal(PF.magmaCount(b), 2);
  assert.equal(PF.coolMagma(b), ROWS - 2);
  assert.equal(PF.magmaCount(b), 1);
  assert.ok(b[ROWS - 2][0] && !b[ROWS - 2][0].m, 'stack dropped onto the remaining magma');
  assert.ok(b[ROWS - 2][8] && !b[ROWS - 2][9]);
  assert.equal(PF.coolMagma(PF.emptyBoard()), -1);
  const c = board('n#########', 'mmmmmmmmmm');
  assert.deepEqual(PF.novaRows(c, PF.fullRows(c)), [ROWS - 1]);
});

test('riseMagma pushes a full magma row and ends the game when the stack is at the top', () => {
  const b = board('#.........');
  assert.ok(PF.riseMagma(b));
  assert.ok(b[ROWS - 1].every(c => c && c.m));
  assert.ok(b[ROWS - 2][0] && !b[ROWS - 2][0].m);
  const full = PF.emptyBoard(); full[1][4] = { c: 0, g: false };
  assert.equal(PF.riseMagma(full), false);
  assert.equal(PF.coolPoints(4), 1200); assert.equal(PF.coolPoints(4, true), 2400);
});

test('pulsars tick down once per piece, erupt into stone at 0, and pay when defused', () => {
  const b = board('2#####....', '#1........');
  assert.equal(PF.minFuse(b), 1);
  PF.tickPulsars(b);
  assert.equal(b[ROWS - 2][0].p, 1); assert.equal(b[ROWS - 1][1].p, 0);
  assert.equal(PF.eruptPulsars(b), 1);
  assert.deepEqual(b[ROWS - 1][1], { c: PF.STONE, g: false, s: 1 });
  assert.equal(PF.minFuse(b), 1);
  PF.tickPulsars(b); PF.tickPulsars(b);
  assert.equal(b[ROWS - 2][0].p, 0, 'never below 0');
  assert.equal(PF.minFuse(PF.emptyBoard()), Infinity);
  const sc = PF.scoreClear({ lines: 1, level: 2, pulsars: 1 });
  assert.equal(sc.points, 200 + 800); assert.equal(sc.msg, 'Pulsar defused!');
  assert.equal(PF.countSpecial(board('0n########'), [ROWS - 1]).pulsars, 1);
});

test('Marathon world starts unlock by the highest level reached', () => {
  assert.deepEqual(PF.unlockedWorlds(undefined), [0]);
  assert.deepEqual(PF.unlockedWorlds(9), [0]);
  assert.deepEqual(PF.unlockedWorlds(10), [0, 1]);
  assert.deepEqual(PF.unlockedWorlds(36), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(PF.unlockedWorlds(60), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(PF.unlockedWorlds(90).length, 15);
});

test('simulation: 3000 drops through Singularity rules never break the board', () => {
  const rng = PF.seeded(4242), pieces = PF.randomizer(rng), ex = PF.features('marathon', 58);
  let b = PF.emptyBoard(), games = 0, cleared = 0, blasted = 0, erupted = 0;
  for (let i = 0; i < 3000; i++) {
    let p = PF.spawnPiece(pieces.next(ex));
    if (PF.collide(b, p.m, p.x, p.y)) { b = PF.emptyBoard(); games++; continue; }
    const turns = Math.floor(rng() * 4);
    for (let k = 0; k < turns; k++) p = PF.tryRotate(b, p, 1) || p;
    const dx = Math.floor(rng() * 10) - 5, dir = Math.sign(dx);
    for (let k = 0; k < Math.abs(dx); k++) if (!PF.collide(b, p.m, p.x + dir, p.y)) p = { ...p, x: p.x + dir };
    p = { ...p, y: PF.ghostY(b, p) };
    PF.tickPulsars(b);
    if (!PF.placePiece(b, p, ex.fuse)) { b = PF.emptyBoard(); games++; continue; }
    const rows = PF.fullRows(b), extra = PF.novaRows(b, rows);
    cleared += rows.length; blasted += extra.length;
    PF.clearRows(b, rows.concat(extra));
    if (rows.length >= PF.COOL_LINES) PF.coolMagma(b);
    erupted += PF.eruptPulsars(b);
    if (i % ex.magma === 0 && !PF.riseMagma(b)) { b = PF.emptyBoard(); games++; continue; }
    assert.equal(b.length, ROWS);
    assert.ok(b.every(r => r.length === COLS));
    assert.deepEqual(PF.fullRows(b), []);
    assert.ok(b.every(r => r.every(c => !c || c.p == null || c.p >= 0)));
  }
  assert.ok(games > 0 && erupted > 0, JSON.stringify({ games, cleared, blasted, erupted }));
});

/* ---------------- gem skins and lifetime stats ---------------- */
const prof = (stats = {}, extra = {}) => ({ stats: { ...PF.emptyStats(), ...stats }, streak: 0, seasons: {}, date: '2026-06-15', ...extra });

test('stats: a game adds lines, bursts, gems and stones, and keeps best level and combo', () => {
  let s = PF.emptyStats();
  s = PF.addStats(s, { mode: 'marathon', lines: 42, bursts: 3, gems: 2, stones: 5, level: 12, maxCombo: 4 });
  s = PF.addStats(s, { mode: 'ascent', lines: 8, bursts: 1, gems: 0, stones: 0, level: 33, maxCombo: 2 });
  assert.deepEqual(s, { games: 2, lines: 50, bursts: 4, gems: 2, stones: 5, maxLevel: 33, bestCombo: 4 });
});

test('stats: only worlds modes count toward the best level; old saves still add up', () => {
  assert.equal(PF.addStats(PF.emptyStats(), { mode: 'daily', lines: 10, level: 26 }).maxLevel, 0);
  assert.equal(PF.addStats({ lines: 5 }, { mode: 'ultra', lines: 3 }).lines, 8);
  assert.equal(PF.addStats(undefined, { mode: 'ultra', lines: 3 }).games, 1);
});

test('skins: Crystal free, every skin has 14 six-digit colours and a unique id, the rest start locked', () => {
  assert.equal(PF.SKINS[0].id, 'crystal');
  assert.equal(new Set(PF.SKINS.map(k => k.id)).size, PF.SKINS.length);
  for (const k of PF.SKINS) {
    assert.equal(k.colors.length, 14, k.id);
    k.colors.forEach(c => assert.match(c, /^#[0-9a-f]{6}$/, k.id));
  }
  assert.ok(PF.skinUnlocked(PF.SKINS[0], prof()));
  PF.SKINS.slice(1).forEach(k => assert.ok(!PF.skinUnlocked(k, prof({}, { date: '2026-12-28' })), k.id + ' must start locked'));
});

test('skins: progress counts up and caps at the target', () => {
  const neon = PF.skinById('neon');
  assert.deepEqual(PF.skinProgress(neon, prof({ lines: 37 })), { have: 37, need: 100, done: false, open: true });
  assert.deepEqual(PF.skinProgress(neon, prof({ lines: 250 })), { have: 100, need: 100, done: true, open: true });
});

test('skins: each lifetime unlock rule opens at its target', () => {
  assert.ok(PF.skinUnlocked(PF.skinById('neon'), prof({ lines: 100 })));
  assert.ok(PF.skinUnlocked(PF.skinById('marble'), prof({ bursts: 10 })));
  assert.ok(!PF.skinUnlocked(PF.skinById('marble'), prof({ bursts: 9 })));
  assert.ok(PF.skinUnlocked(PF.skinById('supernova'), prof({ maxLevel: 25 })));
  assert.ok(!PF.skinUnlocked(PF.skinById('festival'), prof({}, { streak: 2 })));
  assert.ok(PF.skinUnlocked(PF.skinById('festival'), prof({}, { streak: 3 })));
});

test('seasons: Christmas runs through December, New Year wraps into January keyed by its start year', () => {
  const xmas = PF.skinById('xmas').season, ny = PF.skinById('newyear').season;
  assert.equal(PF.seasonKey(xmas, '2026-12-01'), 'xmas-2026');
  assert.equal(PF.seasonKey(xmas, '2026-12-31'), 'xmas-2026');
  assert.equal(PF.seasonKey(xmas, '2027-01-01'), null);
  assert.equal(PF.seasonKey(xmas, '2026-11-30'), null);
  assert.equal(PF.seasonKey(ny, '2026-12-25'), null);
  assert.equal(PF.seasonKey(ny, '2026-12-26'), 'newyear-2026');
  assert.equal(PF.seasonKey(ny, '2027-01-10'), 'newyear-2026');
  assert.equal(PF.seasonKey(ny, '2027-01-11'), null);
  assert.equal(PF.seasonKey(undefined, '2026-12-26'), null);
});

test('seasons: a game counts toward every season open that day, and only those', () => {
  const g = { mode: 'marathon', lines: 12, bursts: 1, level: 3 };
  let s = PF.addSeasonStats({}, '2026-12-10', g);
  assert.deepEqual(Object.keys(s), ['xmas-2026']);
  s = PF.addSeasonStats(s, '2026-12-28', g);
  assert.equal(s['xmas-2026'].lines, 24);
  assert.equal(s['newyear-2026'].bursts, 1);
  assert.deepEqual(PF.addSeasonStats({}, '2026-07-01', g), {});
});

test('seasons: festive skins unlock only from lines played in their own window', () => {
  const xmas = PF.skinById('xmas'), ny = PF.skinById('newyear');
  const seasons = { 'xmas-2026': { lines: 40 }, 'newyear-2026': { bursts: 1 }, 'xmas-2025': { lines: 500 } };
  assert.ok(PF.skinUnlocked(xmas, prof({ lines: 0 }, { seasons, date: '2026-12-20' })));
  assert.ok(!PF.skinUnlocked(xmas, prof({ lines: 9999 }, { seasons: {}, date: '2026-12-20' })), 'lifetime lines do not count');
  const off = PF.skinProgress(xmas, prof({}, { seasons, date: '2027-03-01' }));
  assert.equal(off.open, false); assert.equal(off.done, false);
  assert.ok(PF.skinUnlocked(ny, prof({}, { seasons, date: '2027-01-04' })));
  assert.ok(!PF.skinUnlocked(ny, prof({}, { seasons, date: '2026-12-20' })), 'New Year not open yet');
});

test('skins: newUnlocks lists only what changed', () => {
  const before = prof({ lines: 95, bursts: 9 });
  const after = prof(PF.addStats(before.stats, { mode: 'marathon', lines: 10, bursts: 1, level: 5 }));
  assert.deepEqual(PF.newUnlocks(before, after).sort(), ['marble', 'neon']);
  assert.deepEqual(PF.newUnlocks(after, after), []);
  assert.deepEqual(PF.newUnlocks(prof({}, { streak: 2 }), prof({}, { streak: 3 })), ['festival']);
  assert.equal(PF.skinById('nope').id, 'crystal');
});

/* ---------------- levels 61-90 ---------------- */
test('levels 61-90: five worlds; the last ten levels stack every hardship', () => {
  const names = lv => PF.WORLDS[PF.worldOf(lv)][1];
  assert.equal(names(61), 'Tremor'); assert.equal(names(67), 'Mirror'); assert.equal(names(73), 'Blackout');
  assert.equal(names(80), 'Blackout'); assert.equal(names(81), 'Event Horizon'); assert.equal(names(86), 'Zenith'); assert.equal(names(90), 'Zenith');
  const f = n => PF.features('marathon', n);
  assert.ok(f(61).tremor && !f(61).mirror); assert.ok(f(67).mirror);
  assert.ok(f(73).noHold && f(73).preview === 1 && f(73).phantom === 2);
  for (let lv = 81; lv <= 90; lv++) {
    assert.equal(f(lv).phantom, 3, 'invisible stack at ' + lv);
    assert.ok(f(lv).noPrism, 'no Prism Time at ' + lv);
    assert.ok(PF.lockDelay('marathon', lv) <= 0.2);
    assert.ok(PF.riseEvery('marathon', lv) <= 6);
  }
  const z = f(90);
  assert.ok(z.noHold && z.preview === 1 && z.tremor && z.mirror && z.magma && z.pulsar && z.shards);
  assert.equal(PF.lockDelay('marathon', 90), 0.17); assert.equal(PF.riseEvery('marathon', 90), 5);
});

test('quake shoves rows with room toward one side; full rows stay', () => {
  const b = board('#.##......', '.........#', 'mmmmmmmmmm');
  assert.equal(PF.quake(b, 1), 1);
  assert.deepEqual(b[ROWS - 3].map(Boolean), [false, true, false, true, true, false, false, false, false, false]);
  assert.ok(b[ROWS - 2][9], 'row touching the right wall stays');
  assert.ok(b[ROWS - 1].every(c => c && c.m));
  assert.equal(PF.quake(b, -1), 2);
  assert.ok(b[ROWS - 2][8] && !b[ROWS - 2][9]);
  assert.equal(PF.quake(PF.emptyBoard(), 1), 0);
});

test('mirror flips the well left to right, twice is identity', () => {
  const b = board('##.......n');
  const before = JSON.stringify(b);
  PF.mirror(b);
  assert.ok(b[ROWS - 1][0].n && b[ROWS - 1][9] && b[ROWS - 1][8] && !b[ROWS - 1][7]);
  PF.mirror(b);
  assert.equal(JSON.stringify(b), before);
});

test('Apex unlocks at level 61; winning means clearing level 90', () => {
  assert.ok(PF.modeLocked('apex', 1)); assert.ok(PF.modeLocked('apex', 60)); assert.ok(!PF.modeLocked('apex', 61));
  assert.ok(!PF.modeLocked('marathon', 1));
  assert.ok(!PF.isVictory('marathon', 899)); assert.ok(PF.isVictory('marathon', 900));
  assert.ok(!PF.isVictory('apex', 299)); assert.ok(PF.isVictory('apex', 300));
  assert.ok(PF.isVictory('marathon', 100, 81));
  assert.ok(!PF.isVictory('ultra', 5000)); assert.ok(!PF.isVictory('sprint', 5000));
});

test('simulation: 3000 drops under Zenith rules never break the board', () => {
  const rng = PF.seeded(9090), pieces = PF.randomizer(rng), ex = PF.features('apex', 90);
  let b = PF.emptyBoard(), games = 0;
  for (let i = 1; i <= 3000; i++) {
    let p = PF.spawnPiece(pieces.next(ex));
    if (PF.collide(b, p.m, p.x, p.y)) { b = PF.emptyBoard(); games++; continue; }
    const dx = Math.floor(rng() * 10) - 5, dir = Math.sign(dx);
    for (let k = 0; k < Math.abs(dx); k++) if (!PF.collide(b, p.m, p.x + dir, p.y)) p = { ...p, x: p.x + dir };
    p = { ...p, y: PF.ghostY(b, p) };
    PF.tickPulsars(b);
    if (!PF.placePiece(b, p, ex.fuse)) { b = PF.emptyBoard(); games++; continue; }
    const rows = PF.fullRows(b);
    PF.clearRows(b, rows.concat(PF.novaRows(b, rows)));
    PF.eruptPulsars(b);
    if (i % ex.tremor === 0) PF.quake(b, rng() < 0.5 ? -1 : 1);
    if (i % ex.mirror === 0) PF.mirror(b);
    if (i % ex.magma === 0 && !PF.riseMagma(b)) { b = PF.emptyBoard(); games++; continue; }
    assert.equal(b.length, ROWS);
    assert.ok(b.every(r => r.length === COLS));
  }
  assert.ok(games > 0);
});
