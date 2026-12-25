/* ============================================================
   GameZone – Snake Game
   snake.js
   ============================================================ */

const CELL  = 20;    // grid cell size in px
const COLS  = 20;    // canvas 400 / 20
const ROWS  = 20;

const SPEED_MAP = { slow: 200, normal: 130, fast: 70 };

/* ── State ── */
let speed       = 'normal';
let baseInterval = SPEED_MAP.normal;
let snake       = [];
let direction   = { x: 1, y: 0 };
let nextDir     = { x: 1, y: 0 };
let food        = null;
let score       = 0;
let highScore   = 0;
let level       = 1;
let running     = false;
let paused      = false;
let gameLoop    = null;
let touchStart  = null;

/* ── Canvas ── */
const canvas  = document.getElementById('snakeCanvas');
const ctx     = canvas.getContext('2d');

/* ── DOM ── */
const hudScore    = document.getElementById('hudScore');
const hudHigh     = document.getElementById('hudHigh');
const hudLevel    = document.getElementById('hudLevel');
const gameOverlay = document.getElementById('gameOverlay');
const overlayIcon = document.getElementById('overlayIcon');
const overlayTitle= document.getElementById('overlayTitle');
const overlayMsg  = document.getElementById('overlayMsg');
const overlayScore= document.getElementById('overlayScore');
const modeSelector= document.getElementById('modeSelector');
const gameSection = document.getElementById('gameSection');
const pauseBtn    = document.getElementById('pauseBtn');
const hsDisplay   = document.getElementById('hsDisplay');

/* ── Helpers ── */
function rand(max) { return Math.floor(Math.random() * max); }

function placeFood() {
  let pos;
  do {
    pos = { x: rand(COLS), y: rand(ROWS) };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

function getCurrentInterval() {
  // Speed increases every 5 points
  const speedUps = Math.floor(score / 5);
  return Math.max(50, baseInterval - speedUps * 10);
}

/* ── Draw ── */
function draw() {
  // Background
  ctx.fillStyle = '#f0f7ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grid dots (subtle)
  ctx.fillStyle = 'rgba(168,213,226,.35)';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      ctx.beginPath();
      ctx.arc(c * CELL + CELL / 2, r * CELL + CELL / 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Food
  if (food) {
    ctx.font = `${CELL - 2}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍎', food.x * CELL + CELL / 2, food.y * CELL + CELL / 2);
  }

  // Snake
  snake.forEach((seg, i) => {
    const isHead = i === 0;
    const t = i / snake.length;
    // Gradient: head is blue-dark, tail is lighter
    const r = Math.round(61  + (168 - 61)  * t);
    const g = Math.round(157 + (213 - 157) * t);
    const b = Math.round(184 + (226 - 184) * t);

    const radius = isHead ? 8 : 6;
    const x = seg.x * CELL;
    const y = seg.y * CELL;

    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, CELL - 2, CELL - 2, radius);
    ctx.fill();

    if (isHead) {
      // Eyes
      ctx.fillStyle = '#fff';
      const ex = direction.x;
      const ey = direction.y;
      const cx = x + CELL / 2;
      const cy = y + CELL / 2;
      const e1x = cx + ey * 4 + ex * 3;
      const e1y = cy - ex * 4 + ey * 3;
      const e2x = cx - ey * 4 + ex * 3;
      const e2y = cy + ex * 4 + ey * 3;
      ctx.beginPath(); ctx.arc(e1x, e1y, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2x, e2y, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a1f36';
      ctx.beginPath(); ctx.arc(e1x, e1y, 1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2x, e2y, 1, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Paused overlay on canvas
  if (paused) {
    ctx.fillStyle = 'rgba(248,249,252,.75)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1a1f36';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ Paused', canvas.width / 2, canvas.height / 2);
    ctx.font = '14px Inter, sans-serif';
    ctx.fillStyle = '#5a6072';
    ctx.fillText('Press Space to resume', canvas.width / 2, canvas.height / 2 + 36);
  }
}

/* ── Update ── */
function update() {
  if (!running || paused) return;

  direction = { ...nextDir };
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    endGame(); return;
  }
  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    endGame(); return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score++;
    level = Math.floor(score / 5) + 1;
    hudScore.textContent = score;
    hudLevel.textContent = level;
    if (score > highScore) {
      highScore = score;
      hudHigh.textContent = highScore;
    }
    placeFood();
    // Restart loop with updated speed
    restartLoop();
  } else {
    snake.pop();
  }

  draw();
}

function restartLoop() {
  clearInterval(gameLoop);
  gameLoop = setInterval(update, getCurrentInterval());
}

/* ── End game ── */
function endGame() {
  running = false;
  clearInterval(gameLoop);
  GZ.saveHighScore('snake', score);
  GZ.markPlayed('snake');
  refreshHighScore();

  overlayIcon.textContent  = score >= 20 ? '🏆' : '💀';
  overlayTitle.textContent = score >= 20 ? 'Amazing!' : 'Game Over';
  overlayMsg.textContent   = `You reached level ${level}.`;
  overlayScore.textContent = `Score: ${score}`;
  gameOverlay.classList.remove('hidden');
}

/* ── Init / Start ── */
function initSnake() {
  snake     = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  direction = { x: 1, y: 0 };
  nextDir   = { x: 1, y: 0 };
  score     = 0;
  level     = 1;
  paused    = false;
  running   = true;
  hudScore.textContent = '0';
  hudLevel.textContent = '1';
  gameOverlay.classList.add('hidden');
  pauseBtn.textContent = '⏸ Pause';
  placeFood();
  clearInterval(gameLoop);
  gameLoop = setInterval(update, getCurrentInterval());
  draw();
}

function refreshHighScore() {
  const hs = GZ.getHighScore('snake');
  highScore = hs !== null ? hs : 0;
  hudHigh.textContent = highScore || '0';
  if (hsDisplay) hsDisplay.textContent = highScore || '—';
}

/* ── Input ── */
document.addEventListener('keydown', e => {
  switch (e.key) {
    case 'ArrowUp':    case 'w': case 'W':
      e.preventDefault();
      if (direction.y !== 1)  nextDir = { x: 0, y: -1 }; break;
    case 'ArrowDown':  case 's': case 'S':
      e.preventDefault();
      if (direction.y !== -1) nextDir = { x: 0, y: 1 };  break;
    case 'ArrowLeft':  case 'a': case 'A':
      e.preventDefault();
      if (direction.x !== 1)  nextDir = { x: -1, y: 0 }; break;
    case 'ArrowRight': case 'd': case 'D':
      e.preventDefault();
      if (direction.x !== -1) nextDir = { x: 1, y: 0 };  break;
    case ' ':
      e.preventDefault();
      togglePause(); break;
  }
});

// D-pad buttons
['Up','Down','Left','Right'].forEach(dir => {
  const btn = document.getElementById('d' + dir);
  if (!btn) return;
  const handler = () => {
    if (!running) return;
    if (dir === 'Up'    && direction.y !== 1)  nextDir = { x: 0, y: -1 };
    if (dir === 'Down'  && direction.y !== -1) nextDir = { x: 0, y: 1 };
    if (dir === 'Left'  && direction.x !== 1)  nextDir = { x: -1, y: 0 };
    if (dir === 'Right' && direction.x !== -1) nextDir = { x: 1, y: 0 };
  };
  btn.addEventListener('click', handler);
  btn.addEventListener('touchstart', e => { e.preventDefault(); handler(); }, { passive: false });
});

// Touch swipe on canvas
canvas.addEventListener('touchstart', e => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvas.addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 20 && direction.x !== -1) nextDir = { x: 1, y: 0 };
    if (dx < -20 && direction.x !== 1) nextDir = { x: -1, y: 0 };
  } else {
    if (dy > 20 && direction.y !== -1) nextDir = { x: 0, y: 1 };
    if (dy < -20 && direction.y !== 1) nextDir = { x: 0, y: -1 };
  }
  touchStart = null;
}, { passive: true });

/* ── Pause ── */
function togglePause() {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? '▶ Resume' : '⏸ Pause';
  draw();
}

/* ── Button events ── */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    speed = btn.dataset.speed;
    baseInterval = SPEED_MAP[speed];
  });
});

document.getElementById('startBtn').addEventListener('click', () => {
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';
  refreshHighScore();
  initSnake();
});

document.getElementById('restartBtn').addEventListener('click', () => {
  clearInterval(gameLoop);
  initSnake();
});

document.getElementById('newGameBtn').addEventListener('click', () => {
  clearInterval(gameLoop);
  running = false;
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

pauseBtn.addEventListener('click', togglePause);

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  initSnake();
});
document.getElementById('overlayChange').addEventListener('click', () => {
  clearInterval(gameLoop);
  running = false;
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

// Polyfill roundRect for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    this.beginPath();
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
  };
}
