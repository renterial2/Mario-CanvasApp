# Super Mario Bros – Power Platform Edition

A faithful, mobile-optimised recreation of **World 1-1** from the 1985 Nintendo NES
Super Mario Bros, built entirely on the **Microsoft Power Platform**.

> **Fan-made recreation · Original game © Nintendo 1985**

---

## Architecture at a Glance

```
Power Platform Solution
├── PCF Component (MarioGameControl)      ← HTML5 Canvas game engine
│   ├── TypeScript game loop (60 fps)
│   ├── Physics engine (gravity, velocity, jump arc)
│   ├── World 1-1 tile map (212 columns × 15 rows)
│   ├── Sprite renderer (programmatic pixel art)
│   ├── Web Audio API (SFX + synthesised theme)
│   └── Mobile touch controls (virtual D-pad)
├── Canvas App (3 screens)
│   ├── StartScreen   – name entry + navigation
│   ├── GameScreen    – the PCF control + save score button
│   └── LeaderboardScreen – top 10 from Dataverse
└── Dataverse Tables
    ├── mario_highscores  – leaderboard
    └── mario_savegames   – player progress
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| **Node.js** | 16+ | https://nodejs.org |
| **npm** | 8+ | Bundled with Node |
| **Power Apps CLI** (`pac`) | Latest | `npm install -g @microsoft/powerapps-cli` |
| **Power Platform Environment** | Any with Premium | admin.powerplatform.microsoft.com |

---

## Step 1 – Enable PCF Controls in Your Environment

PCF (PowerApps Component Framework) controls must be enabled before importing.

1. Go to [Power Platform Admin Center](https://admin.powerplatform.microsoft.com)
2. Select **Environments** → your environment → **Settings**
3. Expand **Features** → find **"Power Apps component framework for canvas apps"**
4. Set to **ON** → **Save**

> This only needs to be done once per environment.

---

## Step 2 – Build the PCF Component

```bash
# Clone / navigate to this repo
cd Mario-CanvasApp

# Build everything
chmod +x build.sh
./build.sh
```

The build script will:
1. Install npm dependencies
2. Compile TypeScript → JavaScript bundle
3. Package the solution ZIP

**Output:** `out/MarioNESSolution.zip`

### Manual build (if the script fails)

```bash
cd pcf/MarioGameControl
npm install
npm run build
```

---

## Step 3 – Import the Solution

1. Go to [make.powerapps.com](https://make.powerapps.com)
2. Ensure you're in the correct **environment** (top-right selector)
3. Click **Solutions** (left sidebar) → **Import Solution**
4. Upload `out/MarioNESSolution.zip`
5. Click **Next** → review → **Import**

This installs:
- The `MarioGameControl` PCF component
- The `mario_highscores` Dataverse table
- The `mario_savegames` Dataverse table

---

## Step 4 – Create the Canvas App

The Canvas App must be created manually in Power Apps Studio (the .msapp format is
environment-specific). This takes about 5 minutes.

### Option A – Quick setup (recommended)

1. In Power Apps Studio, create a new **Blank Canvas App** → **Phone layout**
2. Set background colour to `RGBA(0,0,0,1)`
3. Insert the **PCF control**:
   - Insert → Custom → **MarioNES.MarioGameControl**
   - Set `X=0, Y=0, Width=Parent.Width, Height=Parent.Height`
4. Set the `PlayerName` property input to a text input control or hardcode a name
5. Add a **Save Score** button with this formula:

```powerfx
Patch(
  mario_highscores,
  Defaults(mario_highscores),
  {
    mario_name: PlayerNameInput.Text,
    mario_score: MarioGameControl1.Score,
    mario_coins: MarioGameControl1.Coins,
    mario_timeremaining: MarioGameControl1.TimeRemaining,
    mario_world: "1-1"
  }
)
```

6. **Save** → **Publish**

### Option B – Import the screen JSON definitions

Use the JSON files in `solution/canvasapp/Screens/` as a reference
to recreate the three screens. Each JSON file documents the exact
control tree, properties, and Power Fx formulas.

---

## Step 5 – Play!

1. Open the app on your phone via the **Power Apps mobile app**
   (iOS / Android) or directly in a mobile browser
2. Enter your player name → **PLAY GAME**
3. Use the on-screen **◀ ▶** buttons to move, **A** to jump, **B** to run

### Controls

| Action | Mobile | Keyboard |
|--------|--------|----------|
| Move left | ◀ button | ← / A |
| Move right | ▶ button | → / D |
| Jump | A button | ↑ / Space / W / Z |
| Run | B button | Shift / X |
| Start / Retry | Tap screen | Enter |
| Toggle mute | — | M |

---

## Gameplay Features

- Full **World 1-1** tile map (212 columns, faithful to the NES original)
- **Physics**: gravity, variable-height jump, run acceleration, friction
- **Enemies**: Goombas (walk/squish), Koopa Troopas (walk/shell/kick)
- **Power-ups**: Super Mushroom (grow Mario), ? block reveals
- **Brick breaking** when Big Mario hits from below
- **Timer** (400 seconds), time bonus on course clear
- **Score system**: stomp/coin/power-up/flagpole bonuses
- **3 lives** with death animation and restart
- **Flagpole** end sequence with score tally
- **Leaderboard** stored in Dataverse, top 10 display
- **Synthesised audio**: theme music, jump, coin, stomp, death, level clear
- **Mobile-first** touch controls rendered in-canvas

---

## Project Structure

```
Mario-CanvasApp/
├── build.sh                            # One-command build script
├── README.md                           # This file
│
├── pcf/MarioGameControl/               # PCF component source
│   ├── package.json
│   ├── tsconfig.json
│   ├── .pcfproj
│   └── MarioGameControl/
│       ├── ControlManifest.Input.xml   # PCF property definitions
│       ├── index.ts                    # PCF entry point
│       ├── GameEngine.ts               # Game loop, physics, collision
│       ├── LevelData.ts                # World 1-1 tile map + spawns
│       ├── Sprites.ts                  # Programmatic pixel art renderer
│       ├── Audio.ts                    # Web Audio API synthesiser
│       ├── InputHandler.ts             # Keyboard + touch D-pad
│       └── css/MarioGameControl.css
│
├── solution/
│   ├── src/                            # Solution manifest XML
│   ├── Entities/                       # Dataverse table schemas
│   │   ├── mario_highscore/Entity.xml
│   │   └── mario_savegame/Entity.xml
│   └── canvasapp/                      # Canvas App screen definitions
│       ├── Header.json
│       ├── Properties.json
│       ├── DataSources/
│       └── Screens/
│           ├── StartScreen.json
│           ├── GameScreen.json
│           └── LeaderboardScreen.json
│
└── out/                                # Generated by build.sh
    └── MarioNESSolution.zip            # ← Import this
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| PCF control not visible in Insert menu | Verify "PCF for canvas apps" is ON in Admin Center |
| `npm run build` fails | Ensure Node.js 16+ is installed; run `node --version` |
| Import fails with "missing component" | Rebuild with `./build.sh` first |
| Sound not playing | Tap/click the canvas once to unlock Web Audio API autoplay |
| Game runs slowly | Close other browser tabs; use Chrome for best performance |
| Black screen on mobile | Ensure app is in **Phone** layout; try landscape orientation |

---

## Legal Notice

This is an **unofficial fan-made recreation** created for educational purposes
on the Microsoft Power Platform. The original Super Mario Bros is the
intellectual property of **Nintendo Co., Ltd. (© 1985)**.

No Nintendo code, assets, ROM data, or audio recordings were used.
All sprites are drawn programmatically. All audio is synthesised.

Do not distribute this as a commercial product.
