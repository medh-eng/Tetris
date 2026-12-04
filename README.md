# PRISMFALL

A falling-blocks puzzle game set in a crystal well. Every piece is a cut gem, full lines shatter into prism shards, and the aurora sky changes colour each level.

Play it: open `index.html` in a browser, or switch on GitHub Pages (Settings → Pages → main branch). No install or build step. On phones you play with touch buttons and gestures. On a computer you use the keyboard.

## What makes it different

| Feature | What it does |
|---|---|
| **Gem graphics** | Faceted jewel blocks in 7 colours (aquamarine, topaz, amethyst, emerald, ruby, sapphire, amber), glowing active piece, ghost landing outline |
| **Prism Burst** | Clear 4 lines at once: the rows shatter into hundreds of glass shards with a light beam. Two in a row score ×1.5 |
| **Gem cells** | Some pieces carry a sparkling gem. Clearing its line pays a bonus and charges Prism faster |
| **Prism Time** | Clears charge the Prism crystal. When it's full, trigger 8 seconds where everything slows (pieces, clock and music) and points double |
| **Living sky** | Aurora waves and floating prisms. The colour shifts every level and turns rainbow during Prism Time. The well glows red when your stack is too high |
| **Built-in music** | A generated synthwave track that speeds up as levels rise. Replace it with your own files (see `audio/README.md`) |
| **15 worlds, 90 levels** | Marathon runs through Aurora (1–9), **Obsidian** (10–14, stone rows with one gap rise from the floor every 12 pieces), **Storm** (15–19, stones every 10, shorter lock time), **Eclipse** (20–24, every 8) and **Supernova** (25–30, every 7). A bar under the well counts down to the next stone row and turns red just before it rises. Clearing stone pays a bonus, and no stones rise during Prism Time. Then five advanced worlds, each with its own twist (see below) |
| **Advanced worlds 31–60** | **Shardstorm** (31–36): 5-block **shards** (P, U, V, T, W shapes with a cut-glass mark) join the pieces, and white-star **nova gems** appear: clear a nova's row and it also blasts the row below, stones included, and novas chain. **Mirage** (37–42): settled gems fade to glass after a second; every clear and Prism Time light them up again. **Magma** (43–48): solid magma rows rise every 12 pieces (orange bar). They never count as a line; a clear of 2+ lines at once cools the top one, or a nova blasts it. **Pulsar** (49–54): pulsar gems carry a number that drops with every piece placed. Clear them before 0 or they turn to stone and push up 2 stone rows. **Singularity** (55–60): everything at once, faster pulsars, shortest lock time. Each world has its own sky (shard storm, heat shimmer, embers, pulse rings, a black-hole vortex), well frame and an intro card the first time you reach it |
| **The last sky 61–90** | **Tremor** (61–66): every 9 pieces a quake shoves each row one column sideways (arrow and countdown at the top of the well). **Mirror** (67–72): every 10 pieces the whole well flips left to right, with magma. **Blackout** (73–80): one-piece preview, Hold sealed, gems fade in half a second. **Event Horizon** (81–85): the stack is invisible the moment it lands, Prism Time sealed, stones every 6. **Zenith** (86–90): everything at once, stones every 5, 0.17 s lock. **Clear level 90 to win** ("Zenith conquered"). Apex mode (starts at 61) unlocks when you reach level 61 |
| **World select** | Marathon remembers the highest level you reach. Once you've reached a second world, tapping Marathon lets you start from any world you've unlocked |
| **Daily Challenge** | A new 2-minute game every day. Everyone gets the same pieces and gems, plus one twist picked for the day: **Gem Rush** (1 in 3 pieces has a gem), **Stone Day** (stone rows every 10 pieces), **Fast Start** (begin at level 6) or **Classic**. Keeps your best for today and a day streak. *Copy result* gives a shareable line like `PRISMFALL Daily #12 (Stone Day): 18,450 · 32 lines · 1 Prism Bursts · 5-day streak` |
| **Gem skins** | 7 looks for the blocks, picked in the menu under *Gem skins*: **Crystal** (free), **Neon** (glowing tubes, clear 100 lines), **Diwali Lights** (rangoli tiles with a diya flame on gem cells, play the Daily 3 days in a row), **Marble** (veined stone with a gold rim, score 10 Prism Bursts), **Supernova** (tiny stars with rings, reach level 25 in Marathon, Master or Ascent), plus two festive skins that can only be earned in season: **Christmas Frost** (snow-capped tiles with snowflakes and a gold star on gem cells, clear 40 lines in December) and **New Year Gold** (midnight fireworks with a gold coin on gem cells, score a Prism Burst between 26 Dec and 10 Jan). Locked skins show a progress bar, festive ones show when their window closes or opens. A banner appears the moment you earn one, and the end screen has a *Use it* button. An earned skin stays yours for good. Nova stars, pulsar rings and shard facets look the same in every skin |
| **7 modes** | **Daily Challenge**, **Marathon** (90 levels, 15 worlds, world select), **Master** (starts at level 15 for experts), **Ascent** (starts at level 31), **Apex** (starts at level 61, locked until you reach it), **Sprint 40** (fastest time to 40 lines), **Ultra 2:00** (score attack) |
| **Modern controls** | Hold, 5-piece preview, wall kicks, lock delay, combos, perfect-clear bonus |

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Move | ← → | ◀ ▶ buttons at the far left and far right edges, or drag on the well |
| Rotate | ↑ or X (Z = other way) | Big centre button, or tap the well |
| Soft drop | ↓ | ▼ button (left of Rotate), or drag down |
| Hard drop | Space | Drop button (right of Rotate), or flick down |
| Hold | C or Shift | Tap the Hold box, or flick up |
| Prism Time | E | Tap the Prism crystal |
| Pause | P or Esc | Pause button |

## Scoring

Single 100 · Double 300 · Triple 500 · Prism Burst 800, all × level. Stone block cleared +30 × level. Combo +50 × combo × level. Gem +250 each × level. Nova-blasted row +150 × level. Pulsar defused +400 × level. Magma row cooled +300 × level. Perfect clear +2000 × level. Prism Time doubles everything. Drops score 1 point per row (soft) or 2 per row (hard).

Speed: pieces reach full speed (they drop instantly) around level 20, so from level 31 on, the difficulty comes from the new twists, faster rising rows and shorter lock time (0.30 s down to 0.25 s), not from falling speed.

## Project layout

| File | What it holds |
|---|---|
| `index.html` | Page structure: well, side panels, touch pad, menus |
| `css/prismfall.css` | All styling and animations |
| `js/core.js` | **Game rules** with no screen or sound code: pieces, shards and 7-bag, rotation and wall kicks, collision, line clears, scoring, Prism meter, levels, worlds and their features (`WORLDS` table), stone and magma rows, nova blasts, pulsars, gem skins and their unlock rules. This is what the tests check |
| `js/shell.js` | Shared setup: colours, timings, saved settings |
| `js/audio.js` | Music and sound effects (files in `audio/`, synth fallback) |
| `js/render.js` | Gem sprites for every skin, the well, HUD, sky and shatter effects, screen layout |
| `js/game.js` | Runs a game: applies the rules, game loop, menus, keyboard and touch input |
| `js/native.js` | Android-only glue: back button, pausing in the background, status bar |
| `fonts/` | The two fonts, bundled so the game works offline (SIL Open Font License) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline play and "Add to home screen" for the web version |
| `privacy.html` | Privacy policy page (for the Play Store) |
| `android/`, `capacitor.config.json` | The Android app (Capacitor). Built in the cloud by `.github/workflows/android.yml` |
| `store/` | Play Store listing text, icon, feature graphic, screenshots |
| `tools/` | Scripts that draw the icon and store graphics, take store screenshots, and copy the game into `www/` for Android |
| `RELEASE.md` | Step-by-step: test the APK, signing key, Play Console |

Change a rule (points, speeds, world settings) in `js/core.js`, then run the tests.

## Tests

You need [Node.js](https://nodejs.org) 24 or newer (the Android tools need it).

- `npm test` runs 88 rule tests in about a second: bag fairness, rotation and wall kicks, collision, line clears, every scoring bonus, Prism charge, level and world changes, stone rows, Daily Challenge seeds, twists and streaks, shards, nova blasts and chains, magma, pulsars, quakes, mirrors, world unlocks, lifetime stats, skin unlocks and festive season windows, Apex lock and the level-90 win, plus 2,000 simulated drops and 3,000 each under Singularity and Zenith rules
- `npm run test:browser` opens the real game in a headless browser (desktop and phone sizes), plays it, forces a Prism Burst, pauses, plays to game over, plays the Daily twice to check the pieces match and the streak saves, earns and equips a gem skin, then starts Ascent, forces a nova blast, a magma cool and a pulsar eruption, opens the world picker, plays a level-43 game, checks Apex is locked, forces a quake and a mirror, checks the sealed Hold and Prism, wins the game at level 90, checks the vibration switch and About screen, and fails if the game makes any network request. It fails on any JavaScript error and saves screenshots of each new world in `test/browser/`. First run `npm ci && npx playwright install chromium`

GitHub runs both automatically on every push (see the Actions tab).

## Name note

"Tetris" is a registered trademark, so the game is called **Prismfall**. Use that name (not "Tetris") in any app store listing or ad.

## Roadmap

1. ~~Your own music and sound effects~~ done: 3 music tracks and 8 sound effects added, trimmed and balanced. Still using built-in sounds: move, rotate, lock, hold, combo, perfect clear, countdown, go, new record
2. ~~Advanced levels~~ done: 15 worlds up to level 90, a win at level 90, Master, Ascent and Apex modes, world select
3. ~~Fast thumb controls~~ done: ◀ ▶ at the edges, big Rotate in the centre
4. ~~Daily challenge~~ done: same seed for everyone each day, 4 rotating twists, daily best and streak, shareable result. Still to do: **online leaderboard** (Firebase plan ready: see the Medhaneeka Games Firebase guide; the daily seed is ready for it)
5. ~~Unlockable gem skins~~ done: Crystal, Neon, Diwali Lights, Marble, Supernova, plus seasonal Christmas Frost and New Year Gold. Ideas for later: Holi and Makar Sankranti skins
6. ~~Android build with Capacitor~~ done: see RELEASE.md. Next: payment model (paid or one-time unlock), more languages
