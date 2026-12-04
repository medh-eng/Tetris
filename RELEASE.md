# Releasing Prismfall on Google Play

The game is a web app (HTML, CSS, JavaScript) wrapped as an Android app with Capacitor. GitHub builds the Android files in the cloud, so you never need Android Studio.

## What is already done

- Android project in `android/`, app ID `com.medhaneeka.prismfall`, targets Android 17 (API 37). Google requires API 36 or higher for new apps
- Portrait only, full screen, status bar hidden, app icon, adaptive icon and splash screens
- Back button: pauses a game, closes screens, exits from the main menu
- Leaving the app pauses the game and silences all sound
- Haptic vibration (can be turned off in the menu), native Share for results
- Everything works offline: fonts are inside the app, no network calls, no data collected
- About screen with privacy note and credits; public privacy policy page `privacy.html`
- Store listing text, icon, feature graphic and 6 screenshots in `store/`
- Cloud build: `.github/workflows/android.yml`

## Step 1: Test on your phone (free, today)

1. Open the repo on GitHub → **Actions** → **Android build** → the latest green run
2. Under **Artifacts**, download `prismfall-debug-apk`, unzip it
3. Copy the `.apk` to an Android phone and open it (allow "install unknown apps" when asked)

## Step 2: Turn on GitHub Pages (for the privacy policy URL)

Repo **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**. After a minute, `https://medh-eng.github.io/Tetris/privacy.html` works, and the web version of the game is at `https://medh-eng.github.io/Tetris/`.

For testing in a browser, `index.html?unlock` opens every world and mode.

## Step 3: Create the upload key (once, keep it forever)

On any computer with Java installed:

```
keytool -genkeypair -v -keystore prismfall-upload.jks -alias prismfall -keyalg RSA -keysize 2048 -validity 10000
```

Pick a strong password. **Back up `prismfall-upload.jks` and the password somewhere safe** (two places). Then add 4 secrets in GitHub → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `PRISMFALL_KEYSTORE_BASE64` | the file as text: `base64 -w0 prismfall-upload.jks` (Mac: `base64 -i prismfall-upload.jks`) |
| `PRISMFALL_KEYSTORE_PASSWORD` | the keystore password |
| `PRISMFALL_KEY_ALIAS` | `prismfall` |
| `PRISMFALL_KEY_PASSWORD` | the key password (same as above unless you chose another) |

The next Android build then also produces `prismfall-play-bundle` (the `.aab` file you upload to Play). Use **Play App Signing** when Play asks (the default). Google keeps the real signing key, and a lost upload key can be reset.

## Step 4: Play Console

1. Developer account ($25 once). An **organization** account (Medhaneeka Healthcare Pvt Ltd, needs a D-U-N-S number) skips the closed-testing rule. A **personal** account created after 13 Nov 2023 must first run a closed test with **12 testers for 14 days** before it can publish to production
2. Create app → fill in everything from `store/LISTING.md`
3. Upload the `.aab` to Internal testing first, install from Play on your phone, then Closed testing / Production
4. Every new upload needs a higher version code. The cloud build uses the GitHub run number automatically, so just push and use the newest bundle

## Before you charge money

- Decide: **paid upfront** (simplest, no code needed) or **free with a one-time "unlock all worlds" purchase** (usually earns more, needs Google Play Billing added to the game)
- Fill in the `Source` column in `audio/README.md` for every sound and music file, so you have proof of licence for commercial use
- See the legal note about falling-block games in the hand-over message
