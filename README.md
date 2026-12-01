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
| **3 modes** | **Marathon** (endless, speeds up every 10 lines), **Sprint 40** (fastest time to 40 lines), **Ultra 2:00** (score attack) |
| **Modern controls** | Hold, 5-piece preview, wall kicks, lock delay, combos, perfect-clear bonus |

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Move | ← → | ◀ ▶ buttons, or drag on the well |
| Rotate | ↑ or X (Z = other way) | Rotate button, or tap the well |
| Soft drop | ↓ | ▼ button, or drag down |
| Hard drop | Space | Drop button, or flick down |
| Hold | C or Shift | Hold button, or flick up |
| Prism Time | E | Tap the Prism crystal |
| Pause | P or Esc | Pause button |

## Scoring

Single 100 · Double 300 · Triple 500 · Prism Burst 800, all × level. Combo +50 × combo × level. Gem +250 each × level. Perfect clear +2000 × level. Prism Time doubles everything. Drops score 1 point per row (soft) or 2 per row (hard).

## Name note

"Tetris" is a registered trademark, so the game is called **Prismfall**. Use that name (not "Tetris") in any app store listing or ad.

## Roadmap

1. Your own music and sound effects from `audio/` (shopping list in `audio/README.md`)
2. Daily challenge seed and online leaderboard
3. Unlockable gem skins (festival colours, neon, marble)
4. Android build with Capacitor under Medhaneeka Games
