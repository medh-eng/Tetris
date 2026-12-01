# Prismfall audio files

**Status (1 Dec 2026):** in the game: music-menu, music-game, music-fast, clear, prism-burst, gem, hard-drop, level-up, prism-time, game-over, click. All were trimmed so they start instantly, long tails were cut with a short fade, effects were levelled to the same loudness, and the music was loudness-matched and re-encoded at 128 kbps (half the size). Still missing (built-in sound plays instead): move, rotate, lock, hold, combo, perfect-clear, countdown, go, new-record.

Put the files in this folder with **exactly these names**. The game picks up each file it finds. Anything missing falls back to the built-in sound, so you can add them one at a time.

Format: **.mp3**, 44.1 kHz. Trim the silence at the start of each sound effect, because even 0.1 s of silence makes a game feel laggy. Write down the Pixabay page link for every file you use (in the "Source" column) so you have a licence record.

## Music (loops)

| File | What it should sound like | Pixabay search terms | Source |
|---|---|---|---|
| `music-menu.mp3` | Calm, dreamy synth / ambient. 80–95 BPM, no vocals, loops cleanly. 1–2 min | "dreamy synthwave", "ambient space loop", "chill synth" | |
| `music-game.mp3` | Main gameplay track. Upbeat synthwave / retrowave with a steady beat. 110–125 BPM, no vocals, loops cleanly. 2–3 min. **This is the most important file** | "synthwave loop", "retrowave", "arcade electronic", "neon drive" | |
| `music-fast.mp3` *(optional)* | Intense version for level 10+ or when the stack is near the top. 135–150 BPM, driving | "cyberpunk action", "fast electronic game", "intense synthwave" | |

During Prism Time the game slows the music and muffles it for a slow-motion feel, so you don't need a separate track for it.

## Sound effects

| File | When it plays | What to look for | Pixabay search terms |
|---|---|---|---|
| `move.mp3` | Piece moves left/right | Tiny, very soft tick (under 0.1 s, quiet) | "soft tick", "ui click soft" |
| `rotate.mp3` | Piece rotates | Quick light swish or blip | "swish short", "ui swipe" |
| `hard-drop.mp3` | Instant drop | Punchy thud / impact | "impact thud", "heavy drop" |
| `lock.mp3` | Piece settles | Soft clack | "block place", "click wood" |
| `hold.mp3` | Piece stored in Hold | Short pop / swap | "pop", "swap whoosh" |
| `clear.mp3` | 1–3 lines cleared (the game raises its pitch for 2 and 3) | Glassy chime or small crystal shatter | "glass chime", "crystal shatter short" |
| `prism-burst.mp3` | 4 lines at once | Big crystal explosion + magic sparkle, 1–2 s. **Should feel amazing** | "magic explosion sparkle", "glass shatter big", "crystal burst" |
| `combo.mp3` | Combo (pitch rises each step) | Clean single "ding" | "ding", "coin chime" |
| `gem.mp3` | Gem cell cleared | Bright bell sparkle | "sparkle bell", "magic chime" |
| `level-up.mp3` | New level | Short happy jingle | "level up" |
| `prism-time.mp3` | Prism Time starts | Slow-motion whoosh / reverse swell | "slow motion whoosh", "reverse swell", "time slow" |
| `perfect-clear.mp3` | Board fully cleared | Short fanfare | "victory fanfare short" |
| `countdown.mp3` | 3, 2, 1 | Beep | "countdown beep" |
| `go.mp3` | GO! | Higher start beep / horn | "race start", "start beep" |
| `game-over.mp3` | Game over | Descending synth, not too sad | "game over synth" |
| `new-record.mp3` | New best score | Celebration jingle | "achievement", "success fanfare" |
| `click.mp3` | Menu buttons | Clean UI click | "button click" |

## If you generate music with Gemini (or another music AI)

- **Menu:** "Dreamy ambient synthwave, 88 BPM, soft pads, gentle arpeggio, no vocals, seamless loop, calm night-sky mood"
- **Game:** "Upbeat retro synthwave for a puzzle game, 118 BPM, punchy drums, warm bass, catchy synth lead, no vocals, seamless loop, bright and motivating"
- **Fast:** "Intense synthwave for a game's final levels, 145 BPM, driving bass, energetic drums, rising tension, no vocals, seamless loop"

Note: files only load when the game runs from a web address (GitHub Pages, for example). Browsers block loading audio when you double-click `index.html` from your computer, so there you'll hear the built-in sounds.
