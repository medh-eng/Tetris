# PRISMFALL

A falling-blocks puzzle game set in a crystal well. Every piece is a cut gem, full lines shatter into prism shards, and the aurora sky changes colour each level.

Play it: open `index.html` in a browser, or switch on GitHub Pages (Settings → Pages → main branch). One file, no install. On phones you play with touch buttons and gestures. On a computer you use the keyboard.

## What makes it different

| Feature | What it does |
|---|---|
| **Gem graphics** | Faceted jewel blocks in 7 colours (aquamarine, topaz, amethyst, emerald, ruby, sapphire, amber), glowing active piece, ghost landing outline |
| **Prism Burst** | Clear 4 lines at once: the rows shatter into hundreds of glass shards with a light beam. Two in a row score ×1.5 |
| **Gem cells** | Some pieces carry a sparkling gem. Clearing its line pays a bonus and charges Prism faster |
| **Prism Time** | Clears charge the Prism crystal. When it's full, trigger 8 seconds where everything slows (pieces, clock and music) and points double |
| **Living sky** | Aurora waves and floating prisms. The colour shifts every level and turns rainbow during Prism Time. The well glows red when your stack is too high |
| **Built-in music** | A generated synthwave track that speeds up as levels rise. Replace it with your own files (see `audio/README.md`) |
| **5 worlds, 30 levels** | Marathon runs through Aurora (1–9), **Obsidian** (10–14, stone rows with one gap rise from the floor every 12 pieces), **Storm** (15–19, stones every 10, shorter lock time), **Eclipse** (20–24, every 8) and **Supernova** (25–30, every 7, shortest lock time). A bar under the well counts down to the next stone row and turns red just before it rises. Clearing stone pays a bonus, and no stones rise during Prism Time |
| **4 modes** | **Marathon** (30 levels, 5 worlds), **Master** (starts at level 15 for experts), **Sprint 40** (fastest time to 40 lines), **Ultra 2:00** (score attack) |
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

Single 100 · Double 300 · Triple 500 · Prism Burst 800, all × level. Stone block cleared +30 × level. Combo +50 × combo × level. Gem +250 each × level. Perfect clear +2000 × level. Prism Time doubles everything. Drops score 1 point per row (soft) or 2 per row (hard).

## Name note

"Tetris" is a registered trademark, so the game is called **Prismfall**. Use that name (not "Tetris") in any app store listing or ad.

## Roadmap

1. ~~Your own music and sound effects~~ done: 3 music tracks and 8 sound effects added, trimmed and balanced. Still using built-in sounds: move, rotate, lock, hold, combo, perfect clear, countdown, go, new record
2. ~~Advanced levels~~ done: 5 worlds up to level 30, stone rows, Master mode
3. ~~Fast thumb controls~~ done: ◀ ▶ at the edges, big Rotate in the centre
4. Daily challenge seed and online leaderboard
5. Unlockable gem skins (festival colours, neon, marble)
6. Android build with Capacitor under Medhaneeka Games
