/* PRISMFALL core rules.
   Pure game logic with no DOM, audio or drawing, so it can be unit-tested in Node
   (npm test) and loaded as a plain <script> in the browser (exposed as window.PF).
   Board: ROWS x COLS array, null = empty, otherwise {c: colour index, g: gem?, s: stone?}.
   Piece matrices: 0 = empty, 1 = block, 2 = block carrying a gem. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PF = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COLS = 10, ROWS = 22, HID = 2;
  const PIECES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const STONE = 7; /* colour index of obsidian stone */
  const SHAPES = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
  ];
  /* SRS wall kicks, keyed "from"+"to" rotation state; offsets are [x, y-up] */
  const KICKS_JLSTZ = {
    '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
  };
  const KICKS_I = {
    '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
  };
  const MODES = [
    ['daily', 'Daily Challenge', 'Same pieces for everyone today. Two minutes, one twist.'],
    ['marathon', 'Marathon', '30 levels across 5 worlds. Speed rises every 10 lines.'],
    ['master', 'Master', 'Expert start at level 15, deep in the Storm world.'],
    ['sprint', 'Sprint 40', 'Clear 40 lines as fast as you can.'],
    ['ultra', 'Ultra 2:00', 'Two minutes. Score as much as you can.']
  ];
  /* [first level, name, what changes, lock delay (s), stone row every N pieces (0 = none)] */
  const WORLDS = [
    [1, 'Aurora', 'Learn the well', 0.5, 0],
    [10, 'Obsidian', 'Stone rows rise from the floor', 0.5, 12],
    [15, 'Storm', 'Stones rise faster, pieces lock quicker', 0.42, 10],
    [20, 'Eclipse', 'Faster stones, shorter lock', 0.36, 8],
    [25, 'Supernova', 'The final trial', 0.3, 7]
  ];
  const MAXLV = 30, SPRINT_LINES = 40, ULTRA_SECONDS = 120, PRISM_T = 8, LOCK_RESETS = 15;
  const LINE_POINTS = [0, 100, 300, 500, 800];
  const LINE_CHARGE = [0, 8, 18, 30, 50];
  const LINE_MSG = ['', '', 'Double', 'Triple', 'Prism Burst!'];
  const GEM_CHANCE = 0.12;

  /* ---------- board ---------- */
  const emptyRow = () => Array(COLS).fill(null);
  const emptyBoard = () => Array.from({ length: ROWS }, emptyRow);

  /* ---------- pieces and the 7-bag ---------- */
  function newPiece(t, rng = Math.random, gemChance = GEM_CHANCE) {
    const m = SHAPES[t].map(r => r.slice());
    if (rng() < gemChance) {
      const f = [];
      m.forEach((r, y) => r.forEach((v, x) => v && f.push([y, x])));
      const [y, x] = f[Math.floor(rng() * f.length)];
      m[y][x] = 2;
    }
    return { t, m };
  }
  /* A fresh shuffled bag of all 7 piece types (Fisher–Yates). Pieces are taken with pop(). */
  function makeBag(rng = Math.random) {
    const bag = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 6; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
  /* Stateful randomizer: every 7 draws contain each piece exactly once. */
  function randomizer(rng = Math.random, gemChance = GEM_CHANCE) {
    let bag = [];
    return {
      next() { if (!bag.length) bag = makeBag(rng); return newPiece(bag.pop(), rng, gemChance); },
      reset() { bag = []; }
    };
  }
  /* The plain shape of a piece, keeping its gem (moved to the first block) — used by Hold. */
  function resetPiece(p) {
    const m = SHAPES[p.t].map(r => r.slice());
    if (p.m.flat().includes(2)) {
      const f = [];
      m.forEach((r, y) => r.forEach((v, x) => v && f.push([y, x])));
      const [y, x] = f[0];
      m[y][x] = 2;
    }
    return { t: p.t, m };
  }
  /* Active piece placed at the spawn point. */
  function spawnPiece(p) {
    const n = p.m.length;
    return { t: p.t, m: p.m.map(r => r.slice()), x: Math.floor((COLS - n) / 2), y: 1, rot: 0 };
  }

  /* ---------- movement ---------- */
  const rotCW = m => m[0].map((_, c) => m.map(r => r[c]).reverse());
  const rotCCW = m => m[0].map((_, c) => m.map(r => r[r.length - 1 - c]));

  function collide(board, m, x, y) {
    for (let r = 0; r < m.length; r++)
      for (let c = 0; c < m[r].length; c++)
        if (m[r][c]) {
          const bx = x + c, by = y + r;
          if (bx < 0 || bx >= COLS || by >= ROWS) return true;
          if (by >= 0 && board[by][bx]) return true;
        }
    return false;
  }
  /* Returns the rotated piece (new object) or null if every kick is blocked. O never rotates. */
  function tryRotate(board, p, dir) {
    if (p.t === 1) return null;
    const to = (p.rot + dir + 4) % 4;
    const m2 = dir > 0 ? rotCW(p.m) : rotCCW(p.m);
    const K = (p.t === 0 ? KICKS_I : KICKS_JLSTZ)['' + p.rot + to];
    for (const [kx, ky] of K)
      if (!collide(board, m2, p.x + kx, p.y - ky))
        return { t: p.t, m: m2, x: p.x + kx, y: p.y - ky, rot: to };
    return null;
  }
  function ghostY(board, p) {
    let y = p.y;
    while (!collide(board, p.m, p.x, y + 1)) y++;
    return y;
  }
  const grounded = (board, p) => collide(board, p.m, p.x, p.y + 1);

  /* Writes the piece into the board. Returns false if every block landed in the hidden rows (top out). */
  function placePiece(board, p) {
    let visible = false;
    p.m.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return;
      const by = p.y + r;
      if (by >= HID) visible = true;
      if (by >= 0) board[by][p.x + c] = { c: p.t, g: v === 2 };
    }));
    return visible;
  }

  /* ---------- lines ---------- */
  function fullRows(board) {
    const rows = [];
    for (let r = 0; r < board.length; r++) if (board[r].every(Boolean)) rows.push(r);
    return rows;
  }
  /* Removes rows (ascending indexes) and drops everything above. Mutates and returns board. */
  function clearRows(board, rows) {
    for (const r of [...rows].sort((a, b) => a - b)) { board.splice(r, 1); board.unshift(emptyRow()); }
    return board;
  }
  const isEmpty = board => board.every(r => r.every(c => !c));
  function countSpecial(board, rows) {
    let gems = 0, stones = 0;
    rows.forEach(r => board[r].forEach(c => { if (c && c.g) gems++; if (c && c.s) stones++; }));
    return { gems, stones };
  }
  /* Index of the highest occupied row, or ROWS when empty. */
  function topRow(board) {
    for (let r = 0; r < board.length; r++) if (board[r].some(Boolean)) return r;
    return board.length;
  }
  const inDanger = board => topRow(board) < HID + 5;

  /* ---------- scoring ---------- */
  /* combo: the combo count AFTER this clear (0 on the first clear of a chain).
     b2b: whether the previous clear was a Prism Burst. Returns points, banner text and new b2b. */
  function scoreClear({ lines, level, combo = 0, b2b = false, gems = 0, stones = 0, prism = false }) {
    const quad = lines === 4;
    let pts = LINE_POINTS[lines] * level, msg = LINE_MSG[lines];
    if (quad && b2b) { pts *= 1.5; msg = 'Back-to-back Burst!'; }
    if (combo > 0) { pts += 50 * combo * level; if (combo >= 2 && !quad) msg = 'Combo ' + combo; }
    if (gems) pts += 250 * gems * level;
    if (stones) { pts += 30 * stones * level; if (!msg || lines === 1) msg = 'Stone smashed!'; }
    if (prism) pts *= 2;
    return { points: Math.round(pts), msg, quad, b2b: quad };
  }
  /* Prism meter after a clear; it does not charge while Prism Time is running. */
  function chargeAfterClear(charge, { lines, gems = 0, combo = 0, prism = false }) {
    if (prism) return charge;
    return Math.min(100, charge + LINE_CHARGE[lines] + gems * 15 + Math.max(0, combo) * 3);
  }
  const perfectClearBonus = level => 2000 * level;
  const softDropPoints = rows => rows;
  const hardDropPoints = rows => 2 * rows;

  /* ---------- levels, worlds, speed ---------- */
  const startLevel = mode => (mode === 'master' ? 15 : 1);
  const hasWorlds = mode => mode === 'marathon' || mode === 'master';
  function levelFor(mode, lines, start = startLevel(mode)) {
    if (mode === 'sprint') return start;
    return Math.min(MAXLV, start + Math.floor(lines / 10));
  }
  function worldOf(level) {
    let w = 0;
    WORLDS.forEach((x, i) => { if (level >= x[0]) w = i; });
    return w;
  }
  const lockDelay = (mode, level) => (hasWorlds(mode) ? WORLDS[worldOf(level)][3] : 0.5);
  const riseEvery = (mode, level) => (hasWorlds(mode) ? WORLDS[worldOf(level)][4] : 0);
  /* Seconds per row of gravity. */
  const gravity = level => Math.pow(0.8 - (level - 1) * 0.007, level - 1);

  /* ---------- obsidian stone rows ---------- */
  /* Pushes a stone row with one gap in from the floor. Returns false (and leaves the board alone)
     if the stack is already in the top two rows, which ends the game. */
  function riseStone(board, gap) {
    if (board[0].some(Boolean) || board[1].some(Boolean)) return false;
    board.shift();
    board.push(Array.from({ length: COLS }, (_, c) => (c === gap ? null : { c: STONE, g: false, s: 1 })));
    return true;
  }

  /* ---------- daily challenge ---------- */
  /* Everyone playing on the same calendar day gets the same seed, so the same pieces, gems and twist. */
  const DAILY_EPOCH = '2026-12-01'; /* Daily #1 */
  const TWISTS = [
    { id: 'classic', name: 'Classic', desc: 'Pure score attack', level: 1, gem: GEM_CHANCE, rise: 0 },
    { id: 'gems', name: 'Gem Rush', desc: 'One piece in three carries a gem', level: 1, gem: 0.35, rise: 0 },
    { id: 'stone', name: 'Stone Day', desc: 'Stone rows rise every 10 pieces', level: 1, gem: GEM_CHANCE, rise: 10 },
    { id: 'fast', name: 'Fast Start', desc: 'Begin at level 6', level: 6, gem: GEM_CHANCE, rise: 0 }
  ];
  const pad2 = n => String(n).padStart(2, '0');
  /* Local calendar date as 'YYYY-MM-DD'. */
  const dateKey = (d = new Date()) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const keyToUTC = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const dayNumber = key => Math.round((keyToUTC(key) - keyToUTC(DAILY_EPOCH)) / 864e5) + 1;
  function prevKey(key) {
    const d = new Date(keyToUTC(key) - 864e5);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  /* FNV-1a hash of the date: a stable 32-bit seed. */
  function dailySeed(key) {
    let h = 0x811c9dc5;
    for (const ch of 'prismfall:' + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function dailyRules(key) {
    const seed = dailySeed(key);
    const twist = TWISTS[Math.floor(seeded(seed ^ 0x9e3779b9)() * TWISTS.length)];
    return { key, day: dayNumber(key), seed, twist };
  }
  /* Streak of consecutive days with at least one finished daily game. */
  function updateStreak(streak, key) {
    const s = streak || { last: '', n: 0 };
    if (s.last === key) return { last: key, n: s.n };
    return { last: key, n: s.last === prevKey(key) ? s.n + 1 : 1 };
  }
  /* Streak as it stands today: it breaks if yesterday was missed. */
  const liveStreak = (streak, key) => (streak && (streak.last === key || streak.last === prevKey(key)) ? streak.n : 0);

  /* ---------- misc ---------- */
  const fmtTime = s => {
    const m = Math.floor(s / 60), x = (s % 60).toFixed(s < 600 ? 2 : 1);
    return m + ':' + (x < 10 ? '0' : '') + x;
  };
  /* Small seeded RNG (mulberry32) for tests and future daily-challenge seeds. */
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return {
    COLS, ROWS, HID, PIECES, STONE, SHAPES, KICKS_I, KICKS_JLSTZ, MODES, WORLDS,
    MAXLV, SPRINT_LINES, ULTRA_SECONDS, PRISM_T, LOCK_RESETS, GEM_CHANCE,
    emptyRow, emptyBoard, newPiece, makeBag, randomizer, resetPiece, spawnPiece,
    rotCW, rotCCW, collide, tryRotate, ghostY, grounded, placePiece,
    fullRows, clearRows, isEmpty, countSpecial, topRow, inDanger,
    scoreClear, chargeAfterClear, perfectClearBonus, softDropPoints, hardDropPoints,
    startLevel, hasWorlds, levelFor, worldOf, lockDelay, riseEvery, gravity,
    riseStone, fmtTime, seeded,
    DAILY_EPOCH, TWISTS, dateKey, dayNumber, prevKey, dailySeed, dailyRules, updateStreak, liveStreak
  };
});
