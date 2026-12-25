# GameZone – Mini Games Collection

A complete, modern browser-based gaming website built with pure HTML5, CSS3, and Vanilla JavaScript.

## Games

| Game | Mode | Features |
|---|---|---|
| 🃏 Memory Match | 1P / 2P turns | Easy (4×4) & Hard (6×6), timer, move counter |
| 🐍 Snake | Single player | 3 speeds, increasing difficulty, touch support |
| ⭕ Tic-Tac-Toe | vs Easy AI / vs Hard AI (minimax) / 2P | Session score tracking |
| 🔨 Whack-a-Mole | 1P / 2P split grid | 3 difficulties, decoy moles on Hard |
| ✂️ Rock Paper Scissors | vs CPU / 2P secret choice | Best of 1 / 3 / 5 series |
| 🚀 Space Shooter | Single player | 3 difficulties, enemy waves, 3 lives |

## How to run

Open `index.html` in any modern browser — no server or build step needed.

## Structure

```
index.html          Homepage
css/style.css       Global design system
css/games.css       Shared in-game UI
js/storage.js       LocalStorage utilities
js/main.js          Homepage logic
games/              One HTML + JS file per game
```

## Tech

- HTML5 · CSS3 · Vanilla JavaScript
- LocalStorage for high scores and recently played
- Responsive: mobile, tablet, desktop
- No frameworks, no dependencies
