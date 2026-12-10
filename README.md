# Torched Planet

A turn-based artillery duel built with HTML, CSS, and vanilla JavaScript — an homage to Scorched Earth. Choose the solo CPU campaign or a same-device two-player match across randomized salt flats, hills, and city rooftops.

[Play it here](https://torched-planet.vercel.app)

## Choose a mode

- **Player vs Computer:** The original endless campaign. Play the left tank, earn supplies and upgrades, and face a tougher CPU each level.
- **Player vs Player:** Two people share one keyboard or touchscreen. Green is Player 1; coral is Player 2. Pass the controls at each depot screen, then the named player taps **Ready** and takes one shot. Each player has their own bank, gear, fuel, and power marker. First to three duel wins takes the match. Each duel starts with equal gear, the starting player alternates, and a draw awards no point. This mode does not connect separate devices.

Use **Modes** to switch, or use **Rematch** after a local match. Selecting a mode starts a fresh game.

## Features
* **Endless Progression:** Duel, win, and upgrade your tank as the game difficulty scales.
* **Artistic Pixel Art:** A hand-crafted, retro look that works on desktop and mobile.
* **Deterministic Physics:** Precise ballistics for both you and your opponent.
* **Tactical Economy:** Manage your wallet to buy shells, fuel, and hull upgrades.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Aim turret | Left / Right or A / D | Tap ◀ ▶, hold to sweep |
| Change power | Up / Down or W / S | Tap ▲ ▼, hold to ramp |
| Fine aim | Hold Shift | Tap: exact 1% / 1° steps |
| Move tank | Z / X | Hold L / R |
| Fire | Space | Tap Fire |

## Roadmap
* **More Terrain & Planets:** More variety in battlefield layouts and celestial bodies.
* **New Weapons:** Additional archetypes for tactical variety.
* **Global Scoreboards:** Compete with other players for high scores.
* **Tournament Mode:** Competitive play modes.

## Running Locally
Open `index.html` in any modern web browser.

Run the dependency-free turn and campaign checks with `node --test tools/modes.test.js`.
