# PixelRush

[**Play PixelRush**](https://gameverse-neon-84.biggersmile64.chatgpt.site/) · 29 browser games · Keyboard and touch controls

![Two cars racing along the Sunset Coast in Turbo Rivals](duel.webp)

## Play with friends

Open **Multiplayer** and choose an online game. **Turbo Rivals** supports 2–8 drivers. **Glow Hockey**, **Sunset Volley**, **Orbit Duel**, **Paint Dash**, **Hurdle Rush**, **Palm Courier** and **Canyon Rally** each support two players online.

1. Select **Create online room** and use **Copy invite link** to invite friends.
2. Each friend opens the link and selects **Join match** or **Join race**. They can also enter the six-character code in the same game.
3. Once everyone is connected, the host selects **Start match** or **Start race**.

For two players sharing one device, select **2 players · Local**. Player 1 uses WASD and Player 2 uses the arrow keys. Online, each player can use either set of keys or the touch controls.

## Run locally

Open `index.html` in a modern browser for solo and same-device games. For online rooms, use the [live arcade](https://gameverse-neon-84.biggersmile64.chatgpt.site/) or run the included server. Static hosting such as GitHub Pages cannot run the room APIs.

With Node.js 24, run these commands from the repository root. No package installation is needed.

```sh
npm test
npm run dev -- --host 127.0.0.1
```

Open [localhost](http://127.0.0.1:5173/) in two tabs to try a match. The development server uses an in-memory SQLite database. Restarting it clears the rooms. Names, favorites and scores stay in the browser under `gv2`.

## Vercel

Running `npm run build` writes the browser files to `public/` and the separate Worker bundle to `dist/server/index.js`. Vercel serves `public/` and forwards only `/api/race` and `/api/duel` to the existing PixelRush server. Players on both sites share the same rooms. Keep that server running for online matches.

## Controls

| Game | Keyboard |
| --- | --- |
| Turbo Rivals, Palm Courier, Canyon Rally | W to accelerate, A/D to steer, S to brake or reverse |
| Glow Hockey, Orbit Duel, Paint Dash | WASD to move |
| Sunset Volley | A/D to move, W to jump |
| Hurdle Rush | Hold D to run, tap W to jump |
| Neon Rush | A/D to steer, W to boost, S to brake |
| Space Dodge, Star Patrol, Prism Break | A/D to move |
| Pixel Snake, Maze Quest | WASD to move |
| Fox Leap, Hoop Fever | A/D to move, W or Space to jump or bounce |

Arrow keys also work. Press P to pause games that show a Pause button. Tap or click pieces and tiles in board games.

## Games

| Category | Games |
| --- | --- |
| Racing | Turbo Rivals, Canyon Rally, Neon Rush |
| Arcade | Glow Hockey, Sunset Volley, Orbit Duel, Palm Courier, Star Patrol, Fox Leap, Hoop Fever, Prism Break, Pixel Snake, Space Dodge |
| Strategy | Paint Dash, Chess Classic, Tic Tac Toe, Four in Line |
| Puzzle | Twin Stars, Maze Quest, Slide Nine, Mine Scout, Light Shift |
| Reflex | Hurdle Rush, Echo Pads, Flash Test, Target Pop |
| Trivia | Quiz Blitz, Math Sprint, Word Twist |

## Project layout

- `index.html`, the stylesheets, game scripts and artwork at the root make up the browser client.
- `arena.js` and `race.js` handle local controls, online rooms and racing. `boot.js` opens invite links.
- `duels.js` and `match.js` share the two-player game simulation between the browser and server.
- `worker/` handles the room APIs. The Worker uses a D1 database bound as `DB` with both SQL migrations in `drizzle/` applied in order.
- `npm run build` packages the public assets and Worker into `dist/server/index.js`. Deployment credentials and generated output stay out of Git.
- `npm test` checks the build, game assets, race capacity, room permissions, invitations, controls, retries and match results.
