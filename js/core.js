/* PRISMFALL core rules.
   Pure game logic with no DOM, audio or drawing, so it can be unit-tested in Node
   (npm test) and loaded as a plain <script> in the browser (exposed as window.PF).
   Board: ROWS x COLS array, null = empty, otherwise {c: colour index, g: gem?, s: stone?,
   n: nova gem?, p: pulsar fuse (pieces left), m: magma?}.
   Piece matrices: 0 = empty, 1 = block, 2 = gem, 3 = nova gem, 4 = pulsar gem.
   Colour / type index: 0-6 tetrominoes I O T S Z J L, 7 stone, 8-12 shard pentominoes, 13 magma. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PF = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COLS = 10, ROWS = 22, HID = 2;
  const PIECES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const STONE = 7; /* colour index of obsidian stone */
  const MAGMA = 13; /* colour index of magma rows */
  const SHAPES = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
  ];
  /* Shards: 5-block pieces from world 6 (level 31). All fit a 3x3 box, so they use the JLSTZ kicks. */
  const SHARD_NAMES = ['P', 'U', 'V', 'T5', 'W'];
  const SHARD_TYPES = [8, 9, 10, 11, 12];
  const SHARDS = [
    [[1, 1, 0], [1, 1, 0], [1, 0, 0]],
    [[1, 0, 1], [1, 1, 1], [0, 0, 0]],
    [[1, 0, 0], [1, 0, 0], [1, 1, 1]],
    [[1, 1, 1], [0, 1, 0], [0, 1, 0]],
    [[1, 0, 0], [1, 1, 0], [0, 1, 1]]
  ];
  const isShard = t => t >= 8 && t <= 12;
  const shapeOf = t => (t < 7 ? SHAPES[t] : SHARDS[t - 8]);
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
    ['marathon', 'Marathon', '90 levels across 15 worlds. Start from any world you have reached.'],
    ['master', 'Master', 'Expert start at level 15, deep in the Storm world.'],
    ['ascent', 'Ascent', 'Starts at level 31: shards, mirage, magma, pulsars and beyond.'],
    ['apex', 'Apex', 'Levels 61–90. Quakes, mirrors, darkness. Almost nobody wins.'],
    ['sprint', 'Sprint 40', 'Clear 40 lines as fast as you can.'],
    ['ultra', 'Ultra 2:00', 'Two minutes. Score as much as you can.']
  ];
  /* [first level, name, what changes, lock delay (s), stone row every N pieces (0 = none), features]
     Features (levels 31+, see features()):
       shards: one 5-block shard joins every N bags of 7 (1 = every bag)
       nova:   chance a piece carries a nova gem (clearing its row also blasts the row below)
       pulsar: chance a piece carries a pulsar; fuse = pieces before it erupts into 2 stone rows
       phantom: settled gems fade to glass; a clear or Prism Time lights them again
       magma:  a solid magma row rises every N pieces; only a 2+ line clear (or a nova) removes it
     Levels 61+:
       tremor: every N pieces a quake shoves every row one column sideways (where it has room)
       mirror: every N pieces the whole well flips left to right
       phantom 2 / 3: faster fade / the stack goes fully invisible
       preview: how many next pieces you can see; noHold: Hold is sealed; noPrism: Prism Time is sealed */
  const WORLDS = [
    [1, 'Aurora', 'Learn the well', 0.5, 0, {}],
    [10, 'Obsidian', 'Stone rows rise from the floor', 0.5, 12, {}],
    [15, 'Storm', 'Stones rise faster, pieces lock quicker', 0.42, 10, {}],
    [20, 'Eclipse', 'Faster stones, shorter lock', 0.36, 8, {}],
    [25, 'Supernova', 'The final trial of the first sky', 0.3, 7, {}],
    [31, 'Shardstorm', '5-block shards fall. Nova gems blast the row below', 0.3, 8, { shards: 1, nova: 0.07 }],
    [37, 'Mirage', 'Settled gems fade to glass. Clears light them up', 0.3, 8, { shards: 2, nova: 0.06, phantom: 1 }],
    [43, 'Magma', 'Magma rises. Clear 2+ lines at once to cool it', 0.28, 10, { shards: 2, nova: 0.08, magma: 12 }],
    [49, 'Pulsar', 'Pulsar gems tick down. Clear them before they erupt', 0.27, 9, { shards: 2, nova: 0.06, pulsar: 0.1, fuse: 12 }],
    [55, 'Singularity', 'Everything at once. Reach level 61', 0.25, 8, { shards: 1, nova: 0.08, pulsar: 0.08, fuse: 10, phantom: 1, magma: 16 }],
    [61, 'Tremor', 'Quakes shove the stack sideways', 0.24, 8, { shards: 2, nova: 0.06, pulsar: 0.06, fuse: 11, tremor: 9 }],
    [67, 'Mirror', 'The well flips left to right', 0.23, 8, { shards: 2, nova: 0.06, magma: 14, mirror: 10 }],
    [73, 'Blackout', 'One piece of warning. Hold is sealed', 0.22, 7, { shards: 1, nova: 0.06, pulsar: 0.08, fuse: 10, phantom: 2, preview: 1, noHold: 1 }],
    [81, 'Event Horizon', 'The stack vanishes. Prism Time is sealed', 0.2, 6, { shards: 1, nova: 0.05, pulsar: 0.08, fuse: 9, phantom: 3, noPrism: 1, tremor: 12, magma: 16 }],
    [86, 'Zenith', 'Everything, invisible, at the edge of possible', 0.17, 5, { shards: 1, nova: 0.04, pulsar: 0.1, fuse: 8, phantom: 3, noPrism: 1, noHold: 1, preview: 1, tremor: 8, mirror: 12, magma: 12 }]
  ];
  const MAXLV = 90, SPRINT_LINES = 40, ULTRA_SECONDS = 120, PRISM_T = 8, LOCK_RESETS = 15;
  const PULSAR_FUSE = 12, PULSAR_ROWS = 2;
  const LINE_POINTS = [0, 100, 300, 500, 800];
  const LINE_CHARGE = [0, 8, 18, 30, 50];
  const LINE_MSG = ['', '', 'Double', 'Triple', 'Prism Burst!'];
  const GEM_CHANCE = 0.12;

  /* ---------- board ---------- */
  const emptyRow = () => Array(COLS).fill(null);
  const emptyBoard = () => Array.from({ length: ROWS }, emptyRow);

  /* ---------- pieces and the 7-bag ---------- */
  /* ex: world features {nova, pulsar}. Rolls only happen when a chance is set, so plain games
     (and every Daily seed) draw exactly the same random numbers as before. */
  function newPiece(t, rng = Math.random, gemChance = GEM_CHANCE, ex = {}) {
    const m = shapeOf(t).map(r => r.slice());
    let mark = 0;
    if (rng() < gemChance) mark = 2;
    else if (ex.nova && rng() < ex.nova) mark = 3;
    else if (ex.pulsar && rng() < ex.pulsar) mark = 4;
    if (mark) {
      const f = [];
      m.forEach((r, y) => r.forEach((v, x) => v && f.push([y, x])));
      const [y, x] = f[Math.floor(rng() * f.length)];
      m[y][x] = mark;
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
  /* Stateful randomizer: every bag holds each of the 7 pieces exactly once.
     With ex.shards = N, every Nth bag also gets one shard (shards come from their own bag of 5). */
  function randomizer(rng = Math.random, gemChance = GEM_CHANCE) {
    let bag = [], shardBag = [], bags = 0;
    return {
      next(ex = {}) {
        if (!bag.length) {
          bag = makeBag(rng); bags++;
          if (ex.shards && bags % ex.shards === 0) {
            if (!shardBag.length) {
              shardBag = SHARD_TYPES.slice();
              for (let i = shardBag.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [shardBag[i], shardBag[j]] = [shardBag[j], shardBag[i]]; }
            }
            bag.splice(Math.floor(rng() * (bag.length + 1)), 0, shardBag.pop());
          }
        }
        return newPiece(bag.pop(), rng, gemChance, ex);
      },
      reset() { bag = []; shardBag = []; bags = 0; }
    };
  }
  /* The plain shape of a piece, keeping its gem / nova / pulsar (moved to the first block) — used by Hold. */
  function resetPiece(p) {
    const m = shapeOf(p.t).map(r => r.slice());
    const mark = Math.max(...p.m.flat());
    if (mark > 1) {
      const f = [];
      m.forEach((r, y) => r.forEach((v, x) => v && f.push([y, x])));
      const [y, x] = f[0];
      m[y][x] = mark;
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
  function placePiece(board, p, fuse = PULSAR_FUSE) {
    let visible = false;
    p.m.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return;
      const by = p.y + r;
      if (by >= HID) visible = true;
      if (by < 0) return;
      const cell = { c: p.t, g: v === 2 };
      if (v === 3) cell.n = 1;
      if (v === 4) cell.p = fuse;
      board[by][p.x + c] = cell;
    }));
    return visible;
  }

  /* ---------- lines ---------- */
  /* Complete rows. Magma rows are solid but never count as a line. */
  function fullRows(board) {
    const rows = [];
    for (let r = 0; r < board.length; r++) if (board[r].every(Boolean) && !board[r][0].m) rows.push(r);
    return rows;
  }
  /* Rows a nova gem blasts: each cleared (or blasted) row holding a nova also takes the row below,
     if that row has anything in it. Chains. Returns the extra rows only, ascending. */
  function novaRows(board, rows) {
    const all = new Set(rows), extra = [], todo = [...rows];
    while (todo.length) {
      const r = todo.shift(), below = r + 1;
      if (!board[r].some(c => c && c.n) || below >= board.length || all.has(below) || !board[below].some(Boolean)) continue;
      all.add(below); extra.push(below); todo.push(below);
    }
    return extra.sort((a, b) => a - b);
  }
  /* Removes rows (ascending indexes) and drops everything above. Mutates and returns board. */
  function clearRows(board, rows) {
    for (const r of [...rows].sort((a, b) => a - b)) { board.splice(r, 1); board.unshift(emptyRow()); }
    return board;
  }
  const isEmpty = board => board.every(r => r.every(c => !c));
  function countSpecial(board, rows) {
    let gems = 0, stones = 0, novas = 0, pulsars = 0, magma = 0;
    rows.forEach(r => board[r].forEach(c => {
      if (!c) return;
      if (c.g) gems++; if (c.s) stones++; if (c.n) novas++; if (c.p != null) pulsars++; if (c.m) magma++;
    }));
    return { gems, stones, novas, pulsars, magma };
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
  /* blasts: extra rows taken by nova gems. pulsars: pulsar gems defused (cleared before erupting). */
  function scoreClear({ lines, level, combo = 0, b2b = false, gems = 0, stones = 0, prism = false, blasts = 0, pulsars = 0 }) {
    const quad = lines === 4;
    let pts = LINE_POINTS[lines] * level, msg = LINE_MSG[lines];
    if (quad && b2b) { pts *= 1.5; msg = 'Back-to-back Burst!'; }
    if (combo > 0) { pts += 50 * combo * level; if (combo >= 2 && !quad) msg = 'Combo ' + combo; }
    if (gems) pts += 250 * gems * level;
    if (stones) { pts += 30 * stones * level; if (!msg || lines === 1) msg = 'Stone smashed!'; }
    if (blasts) { pts += NOVA_POINTS * blasts * level; if (!quad) msg = blasts > 1 ? 'Nova chain ×' + blasts + '!' : 'Nova blast!'; }
    if (pulsars) { pts += PULSAR_POINTS * pulsars * level; if (!quad) msg = 'Pulsar defused!'; }
    if (prism) pts *= 2;
    return { points: Math.round(pts), msg, quad, b2b: quad };
  }
  const NOVA_POINTS = 150, PULSAR_POINTS = 400, MAGMA_POINTS = 300;
  const coolPoints = (level, prism = false) => MAGMA_POINTS * level * (prism ? 2 : 1);
  /* Prism meter after a clear; it does not charge while Prism Time is running. */
  function chargeAfterClear(charge, { lines, gems = 0, combo = 0, prism = false, blasts = 0, pulsars = 0 }) {
    if (prism) return charge;
    return Math.min(100, charge + LINE_CHARGE[lines] + gems * 15 + Math.max(0, combo) * 3 + blasts * 10 + pulsars * 20);
  }
  const perfectClearBonus = level => 2000 * level;
  const softDropPoints = rows => rows;
  const hardDropPoints = rows => 2 * rows;

  /* ---------- levels, worlds, speed ---------- */
  const START = { master: 15, ascent: 31, apex: 61 };
  const startLevel = mode => START[mode] || 1;
  const hasWorlds = mode => mode === 'marathon' || mode === 'master' || mode === 'ascent' || mode === 'apex';
  /* Apex opens once a player has reached level 61 in any worlds mode. */
  const APEX_UNLOCK = 61;
  const modeLocked = (mode, reached) => mode === 'apex' && (reached || 1) < APEX_UNLOCK;
  /* The game is won by clearing level 90: 10 more lines once you are on it. */
  const isVictory = (mode, lines, start = startLevel(mode)) => hasWorlds(mode) && start + Math.floor(lines / 10) > MAXLV;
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
  /* World features for this mode and level ({} outside Marathon, Master and Ascent). */
  const features = (mode, level) => (hasWorlds(mode) ? WORLDS[worldOf(level)][5] : {});
  /* Worlds a player may start Marathon from: every world whose first level they have reached. */
  const unlockedWorlds = reached => WORLDS.map((w, i) => i).filter(i => WORLDS[i][0] <= Math.max(1, reached || 1));
  /* Seconds per row of gravity. */
  const gravity = level => Math.pow(0.8 - (level - 1) * 0.007, level - 1);

  /* ---------- obsidian stone rows ---------- */
  /* Pushes a stone row with one gap in from the floor. Returns false (and leaves the board alone)
     if the stack is already in the top two rows, which ends the game. */
  function riseRow(board, row) {
    if (board[0].some(Boolean) || board[1].some(Boolean)) return false;
    board.shift();
    board.push(row);
    return true;
  }
  function riseStone(board, gap) {
    return riseRow(board, Array.from({ length: COLS }, (_, c) => (c === gap ? null : { c: STONE, g: false, s: 1 })));
  }

  /* ---------- magma (world 8+) ---------- */
  /* A solid magma row pushes up from the floor. It can't be cleared as a line. */
  const riseMagma = board => riseRow(board, Array.from({ length: COLS }, () => ({ c: MAGMA, g: false, m: 1 })));
  /* Removes the highest magma row (the stack above drops one). Returns its row index, or -1 if none. */
  function coolMagma(board) {
    for (let r = 0; r < board.length; r++) if (board[r][0] && board[r][0].m) {
      board.splice(r, 1); board.unshift(emptyRow()); return r;
    }
    return -1;
  }
  const magmaCount = board => board.filter(r => r[0] && r[0].m).length;
  /* A clear of this many lines at once cools one magma row. */
  const COOL_LINES = 2;

  /* ---------- pulsars (world 9+) ---------- */
  /* Every locked piece ticks every pulsar on the board down by one. */
  function tickPulsars(board) {
    let n = 0;
    board.forEach(r => r.forEach(c => { if (c && c.p != null) { c.p = Math.max(0, c.p - 1); n++; } }));
    return n;
  }
  /* Pulsars at 0 that survived the clear erupt: each turns to stone. Returns how many erupted. */
  function eruptPulsars(board) {
    let n = 0;
    board.forEach(r => r.forEach(c => { if (c && c.p === 0) { delete c.p; c.c = STONE; c.s = 1; n++; } }));
    return n;
  }
  /* ---------- tremor and mirror (levels 61+) ---------- */
  /* A quake shoves every row one column in dir (-1 left, +1 right) if its edge cell on that side is empty.
     Full rows (magma) cannot move. Returns how many rows moved. */
  function quake(board, dir) {
    let moved = 0;
    board.forEach((row, r) => {
      if (!row.some(Boolean)) return;
      if (dir > 0 && !row[COLS - 1]) { row.pop(); row.unshift(null); moved++; }
      else if (dir < 0 && !row[0]) { row.shift(); row.push(null); moved++; }
    });
    return moved;
  }
  /* Flips the well left to right. */
  function mirror(board) { board.forEach(r => r.reverse()); return board; }

  const minFuse = board => {
    let m = Infinity;
    board.forEach(r => r.forEach(c => { if (c && c.p != null) m = Math.min(m, c.p); }));
    return m;
  };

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

  /* ---------- gem skins and lifetime stats ---------- */
  /* Lifetime stats saved on the device. Added to at the end of each game (or when a game is quit). */
  const emptyStats = () => ({ games: 0, lines: 0, bursts: 0, gems: 0, stones: 0, maxLevel: 0, bestCombo: 0 });
  /* g: { mode, lines, bursts, gems, stones, level, maxCombo }. maxLevel only counts worlds modes. */
  function addStats(stats, g) {
    const s = { ...emptyStats(), ...(stats || {}) };
    return {
      games: s.games + 1, lines: s.lines + (g.lines || 0), bursts: s.bursts + (g.bursts || 0),
      gems: s.gems + (g.gems || 0), stones: s.stones + (g.stones || 0),
      maxLevel: hasWorlds(g.mode) ? Math.max(s.maxLevel, g.level || 0) : s.maxLevel,
      bestCombo: Math.max(s.bestCombo, g.maxCombo || 0)
    };
  }
  /* 14 colours: I O T S Z J L, 7 stone, 8-12 shards P U V T5 W, 13 magma. style = how render.js draws a block.
     need: [stat, amount] to unlock ('streak' = Daily streak in days), or null = free.
     season: festive skins can only be earned between from and to (MM-DD, may wrap past New Year),
     counting only what is played in that window. Once earned a skin is kept for good. */
  const SKINS = [
    { id: 'crystal', name: 'Crystal', style: 'crystal', need: null, how: 'Ready from the start',
      colors: ['#45e6ff', '#ffd84a', '#b46bff', '#3cf08c', '#ff3b5c', '#3d6bff', '#ff8a1f', '#6e7391', '#ff6ad5', '#e8ecff', '#b6ff3b', '#1fe0c4', '#e0915a', '#ff5a1f'] },
    { id: 'xmas', name: 'Christmas Frost', style: 'xmas', need: ['lines', 40], how: 'Clear 40 lines in December',
      season: { id: 'xmas', from: '12-01', to: '12-31', opens: '1 Dec', until: '31 Dec' },
      colors: ['#6fd6ff', '#ffd23f', '#e0284f', '#1fae5b', '#c8102e', '#2a6fdb', '#f28c28', '#7a8a99', '#ff7eb6', '#eef4ff', '#9be15d', '#22c3a6', '#c98b4f', '#ff5a1f'] },
    { id: 'newyear', name: 'New Year Gold', style: 'newyear', need: ['bursts', 1], how: 'Score a Prism Burst, 26 Dec to 10 Jan',
      season: { id: 'newyear', from: '12-26', to: '01-10', opens: '26 Dec', until: '10 Jan' },
      colors: ['#5ee7ff', '#ffd700', '#c77dff', '#4dffa6', '#ff4d8d', '#4d7cff', '#ffa94d', '#6b6f8a', '#ff8ad8', '#fff4d6', '#c6ff4d', '#33e6cc', '#e6a86b', '#ff5a1f'] },
    { id: 'neon', name: 'Neon', style: 'neon', need: ['lines', 100], how: 'Clear 100 lines',
      colors: ['#00f0ff', '#fff200', '#ff00e6', '#39ff14', '#ff2a55', '#4d6bff', '#ff8c00', '#5b5f80', '#ff6ec7', '#e6f0ff', '#c8ff00', '#00ffc8', '#ffa860', '#ff5a1f'] },
    { id: 'festival', name: 'Diwali Lights', style: 'festival', need: ['streak', 3], how: 'Play the Daily 3 days in a row',
      colors: ['#00b3b3', '#ffb300', '#ff2e93', '#5cc23a', '#e8173c', '#2f55e0', '#ff6a00', '#7a6250', '#c23bd4', '#f5e6c8', '#9acd32', '#0f9d8a', '#b5651d', '#ff5a1f'] },
    { id: 'marble', name: 'Marble', style: 'marble', need: ['bursts', 10], how: 'Score 10 Prism Bursts',
      colors: ['#7fb8c9', '#d8b65c', '#9b86c2', '#6fae8a', '#c06a6a', '#6a82c0', '#cf8f5a', '#8a8a92', '#d48fb4', '#e4e0d8', '#a8c46a', '#5fb3a6', '#b8875e', '#ff5a1f'] },
    { id: 'supernova', name: 'Supernova', style: 'supernova', need: ['maxLevel', 25], how: 'Reach level 25 in Marathon, Master or Ascent',
      colors: ['#7df9ff', '#fff6a0', '#d18cff', '#8dffb5', '#ff7b9c', '#8aa0ff', '#ffb36b', '#4a4060', '#ff9ee6', '#f0f4ff', '#d6ff7a', '#66ffe0', '#f0b48a', '#ff5a1f'] }
  ];
  const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];
  /* The season window that contains date (YYYY-MM-DD), as a key like 'xmas-2026', or null when out of season.
     A window that wraps past New Year is keyed by the year it started. */
  function seasonKey(season, date) {
    if (!season) return null;
    const y = +date.slice(0, 4), md = date.slice(5);
    if (season.from <= season.to) return md >= season.from && md <= season.to ? season.id + '-' + y : null;
    if (md >= season.from) return season.id + '-' + y;
    if (md <= season.to) return season.id + '-' + (y - 1);
    return null;
  }
  /* Adds a game to the running totals of every festive season open on date. Returns a new object. */
  function addSeasonStats(seasons, date, g) {
    const out = { ...(seasons || {}) };
    for (const k of SKINS) {
      const key = seasonKey(k.season, date);
      if (key) out[key] = addStats(out[key], g);
    }
    return out;
  }
  /* Progress toward a skin. p = { stats, streak, seasons, date }.
     Returns { have, need, done, open }; open = false for a festive skin out of season. */
  function skinProgress(skin, p = {}) {
    if (!skin.need) return { have: 1, need: 1, done: true, open: true };
    const [k, n] = skin.need;
    let src = p.stats, open = true;
    if (skin.season) {
      const key = seasonKey(skin.season, p.date || '1970-01-01');
      open = !!key; src = key && p.seasons ? p.seasons[key] : null;
    }
    const s = { ...emptyStats(), ...(src || {}) };
    const have = k === 'streak' ? p.streak || 0 : open ? s[k] || 0 : 0;
    return { have: Math.min(have, n), need: n, done: open && have >= n, open };
  }
  const skinUnlocked = (skin, p) => skinProgress(skin, p).done;
  /* Ids of skins earned with profile `after` that were still locked with `before`. */
  const newUnlocks = (before, after) => SKINS.filter(k => !skinUnlocked(k, before) && skinUnlocked(k, after)).map(k => k.id);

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
    COLS, ROWS, HID, PIECES, STONE, MAGMA, SHAPES, SHARDS, SHARD_NAMES, SHARD_TYPES, KICKS_I, KICKS_JLSTZ, MODES, WORLDS,
    MAXLV, SPRINT_LINES, ULTRA_SECONDS, PRISM_T, LOCK_RESETS, GEM_CHANCE, PULSAR_FUSE, PULSAR_ROWS, COOL_LINES,
    NOVA_POINTS, PULSAR_POINTS, MAGMA_POINTS,
    isShard, shapeOf, emptyRow, emptyBoard, newPiece, makeBag, randomizer, resetPiece, spawnPiece,
    rotCW, rotCCW, collide, tryRotate, ghostY, grounded, placePiece,
    fullRows, novaRows, clearRows, isEmpty, countSpecial, topRow, inDanger,
    scoreClear, chargeAfterClear, coolPoints, perfectClearBonus, softDropPoints, hardDropPoints,
    startLevel, hasWorlds, APEX_UNLOCK, modeLocked, isVictory, quake, mirror, levelFor, worldOf, lockDelay, riseEvery, features, unlockedWorlds, gravity,
    riseRow, riseStone, riseMagma, coolMagma, magmaCount, tickPulsars, eruptPulsars, minFuse, fmtTime, seeded,
    DAILY_EPOCH, TWISTS, dateKey, dayNumber, prevKey, dailySeed, dailyRules, updateStreak, liveStreak,
    emptyStats, addStats, SKINS, skinById, seasonKey, addSeasonStats, skinProgress, skinUnlocked, newUnlocks
  };
});
