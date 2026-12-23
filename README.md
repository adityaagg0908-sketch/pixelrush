# PixelRush

[**Play PixelRush**](https://gameverse-neon-84.biggersmile64.chatgpt.site/) · 21 browser games · Keyboard and touch controls

![Neon Rush racing through a neon city](0.webp)

Dodge traffic in Neon Rush, challenge the chess computer or play a friend on the same device. Pick a category, search for a game or use **Surprise me** to choose a round at random.

## Run locally

Open `index.html` in a modern browser. For a local server, run the following command from this folder and open [localhost](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

All game artwork and scripts are included. No build step, API key or database is required.

## Controls

| Game | Keyboard |
| --- | --- |
| Neon Rush | A/D to steer, W to boost, S to brake |
| Space Dodge, Star Patrol, Prism Break | A/D to move |
| Pixel Snake, Maze Quest | W/A/S/D to move |
| Fox Leap, Hoop Fever | A/D to move, W or Space to jump or bounce |

Arrow keys also work. Press P to pause games that show a Pause button. For board games, tap or click a tile or piece to select it.

## Games

| Category | Games |
| --- | --- |
| Racing | Neon Rush |
| Arcade | Star Patrol, Fox Leap, Hoop Fever, Prism Break, Pixel Snake, Space Dodge |
| Strategy | Chess Classic, Tic Tac Toe, Four in Line |
| Puzzle | Twin Stars, Maze Quest, Slide Nine, Mine Scout, Light Shift |
| Reflex | Echo Pads, Flash Test, Target Pop |
| Trivia | Quiz Blitz, Math Sprint, Word Twist |

## Project layout

- `index.html` contains the arcade layout and base styles.
- `app.js` runs the catalog, favorites, local leaderboard and first five games.
- `plus.js` adds 16 games and their difficulty options.
- `controls.js` handles keyboard input. `effects.js` draws sprites and effects.
- `plus.css` and `glow.css` style the boards, menus and play screens.

Player names, preferences and scores are stored in the current browser under the key `gv2`. Different devices and site addresses have separate leaderboards.
