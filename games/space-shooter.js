/* ============================================================
   GameZone – Space Shooter
   space-shooter.js
   ============================================================ */

const canvas  = document.getElementById('spaceCanvas');
const ctx     = canvas.getContext('2d');

const W = canvas.width;   // 480
const H = canvas.height;  // 520

/* ── Difficulty configs ── */
const DIFF = {
  easy:   { enemySpeed: 0.6, spawnRows: 3, bulletSpeed: 7, fireRate: 350 },
  normal: { enemySpeed: 1.1, spawnRows: 4, bulletSpeed: 8, fireRate: 280 },
  hard:   { enemySpeed: 1.8, spawnRows: 4, bulletSpeed: 9, fireRate: 220 },
};

/* ── State ── */
let difficulty = 'normal';
let cfg        = DIFF.normal;
let score      = 0;
let highScore  = 0;
let lives      = 3;
let wave       = 1;
let running    = false;
let paused     = false;
let rafId      = null;
let lastTime   = 0;
let lastShot   = 0;

let player     = { x: W / 2, y: H - 60, w: 36, h: 36, speed: 5 };
let bullets    = [];
let enemies    = [];
let particles  = [];
let stars      = [];

/* keys held */
const keys = {};

/* ── DOM ── */
const hudScore    = document.getElementById('hudScore');
const hudWave     = document.getElementById('hudWave');
const hudHigh     = document.getElementById('hudHigh');
const livesRow    = document.getElementById('livesRow');
const gameOverlay = document.getElementById('gameOverlay');
const overlayIcon = document.getElementById('overlayIcon');
const overlayTitle= document.getElementById('overlayTitle');
const overlayMsg  = document.getElementById('overlayMsg');
const overlayScore= document.getElementById('overlayScore');
const modeSelector= document.getElementById('modeSelector');
const gameSection = document.getElementById('gameSection');
const pauseBtn    = document.getElementById('pauseBtn');
const hsDisplay   = document.getElementById('hsDisplay');

/* ── Stars background ── */
function initStars() {
  stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.5 + 0.5,
    speed: Math.random() * 0.4 + 0.2,
    alpha: Math.random() * 0.5 + 0.3,
  }));
}

/* ── Spawn enemies ── */
function spawnWave() {
  enemies = [];
  const cols   = 8;
  const rows   = cfg.spawnRows + Math.min(wave - 1, 2);
  const startX = 40;
  const gapX   = (W - startX * 2) / (cols - 1);
  const startY = 40;
  const gapY   = 44;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      enemies.push({
        x: startX + c * gapX,
        y: startY + r * gapY,
        w: 28, h: 24,
        type: r % 3,  // 0=👾 1=🛸 2=👽
        alive: true,
      });
    }
  }
}

/* ── Draw helpers ── */
function drawStars() {
  stars.forEach(s => {
    s.y += s.speed;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  ctx.font = `${player.w}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚀', player.x, player.y);
}

function drawEnemies() {
  const emojiMap = ['👾', '🛸', '👽'];
  enemies.forEach(e => {
    if (!e.alive) return;
    ctx.font = `${e.w}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emojiMap[e.type], e.x, e.y);
  });
}

function drawBullets() {
  bullets.forEach(b => {
    ctx.fillStyle = b.friendly ? '#a8d5e2' : '#f5c2d0';
    ctx.shadowColor = b.friendly ? '#3d9db8' : '#d96080';
    ctx.shadowBlur  = 6;
    ctx.beginPath();
    ctx.roundRect(b.x - 3, b.y - 8, 6, 14, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

function drawParticles() {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    p.x    += p.vx;
    p.y    += p.vy;
    p.life -= 1;
    p.r    *= 0.95;
  });
  ctx.globalAlpha = 1;
}

function burst(x, y, color) {
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3 + 1;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * 4 + 2,
      color,
      life: 20, maxLife: 20,
    });
  }
}

/* ── Enemy movement ── */
let enemyDir   = 1;
let enemyMoveTimer = 0;
const ENEMY_STEP = 18;
const ENEMY_MOVE_INTERVAL = 600; // ms, decreases per wave

function updateEnemies(dt) {
  enemyMoveTimer += dt;
  const interval = Math.max(150, ENEMY_MOVE_INTERVAL - (wave - 1) * 60);
  if (enemyMoveTimer < interval) return;
  enemyMoveTimer = 0;

  const alive = enemies.filter(e => e.alive);
  if (alive.length === 0) return;

  const minX = Math.min(...alive.map(e => e.x));
  const maxX = Math.max(...alive.map(e => e.x));

  if ((enemyDir === 1 && maxX + ENEMY_STEP > W - 20) ||
      (enemyDir === -1 && minX - ENEMY_STEP < 20)) {
    // Drop down and reverse
    alive.forEach(e => { e.y += 20; });
    enemyDir *= -1;
  } else {
    alive.forEach(e => { e.x += ENEMY_STEP * enemyDir * cfg.enemySpeed; });
  }

  // Check if any enemy reached bottom
  alive.forEach(e => {
    if (e.y > H - 60) {
      e.alive = false;
      loseLife();
    }
  });
}

/* ── Enemy shooting ── */
let enemyShotTimer = 0;
function enemyShoot(dt) {
  enemyShotTimer += dt;
  const rate = Math.max(600, 2000 - wave * 150);
  if (enemyShotTimer < rate) return;
  enemyShotTimer = 0;

  const alive = enemies.filter(e => e.alive);
  if (alive.length === 0) return;
  const shooter = alive[Math.floor(Math.random() * alive.length)];
  bullets.push({ x: shooter.x, y: shooter.y + 14, vy: 4 + wave * 0.3, friendly: false });
}

/* ── Collision ── */
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax - aw/2 < bx + bw/2 &&
         ax + aw/2 > bx - bw/2 &&
         ay - ah/2 < by + bh/2 &&
         ay + ah/2 > by - bh/2;
}

function checkCollisions() {
  bullets = bullets.filter(b => {
    if (!b.friendly) return true;
    let hit = false;
    enemies.forEach(e => {
      if (!e.alive) return;
      if (rectsOverlap(b.x, b.y, 6, 14, e.x, e.y, e.w, e.h)) {
        e.alive = false;
        burst(e.x, e.y, '#fde68a');
        score += 10 * wave;
        hudScore.textContent = score;
        if (score > highScore) {
          highScore = score;
          hudHigh.textContent = highScore;
        }
        hit = true;
      }
    });
    return !hit;
  });

  // Enemy bullets vs player
  bullets = bullets.filter(b => {
    if (b.friendly) return true;
    if (rectsOverlap(b.x, b.y, 6, 14, player.x, player.y, player.w, player.h)) {
      burst(player.x, player.y, '#f5c2d0');
      loseLife();
      return false;
    }
    return true;
  });
}

/* ── Lose a life ── */
function loseLife() {
  lives--;
  updateLivesUI();
  if (lives <= 0) endGame();
}

function updateLivesUI() {
  livesRow.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.className = 'life-icon';
    span.textContent = i < lives ? '🚀' : '💀';
    livesRow.appendChild(span);
  }
}

/* ── Next wave ── */
function nextWave() {
  wave++;
  hudWave.textContent = wave;
  bullets = [];
  enemyDir = 1;
  enemyMoveTimer = 0;
  spawnWave();
}

/* ── Main loop ── */
function loop(ts) {
  if (!running) return;
  const dt = ts - lastTime;
  lastTime = ts;

  if (!paused) {
    // Clear
    ctx.fillStyle = '#0d1b2a';
    ctx.fillRect(0, 0, W, H);

    // Stars
    drawStars();

    // Player movement
    if (keys['ArrowLeft']  || keys['a'] || keys['A']) player.x = Math.max(player.w/2, player.x - player.speed);
    if (keys['ArrowRight'] || keys['d'] || keys['D']) player.x = Math.min(W - player.w/2, player.x + player.speed);

    // Auto-fire while Space held
    if ((keys[' '] || keys['shoot']) && ts - lastShot > cfg.fireRate) {
      bullets.push({ x: player.x, y: player.y - 20, vy: -cfg.bulletSpeed, friendly: true });
      lastShot = ts;
    }

    // Update bullets
    bullets.forEach(b => { b.y += b.vy; });
    bullets = bullets.filter(b => b.y > -20 && b.y < H + 20);

    // Update enemies
    updateEnemies(dt);
    enemyShoot(dt);

    // Collisions
    checkCollisions();

    // Check wave clear
    if (enemies.every(e => !e.alive)) nextWave();

    // Draw
    drawEnemies();
    drawBullets();
    drawParticles();
    drawPlayer();

    // Wave label
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = 'bold 72px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`W${wave}`, W/2, H/2);
  } else {
    // Paused
    ctx.fillStyle = 'rgba(13,27,42,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ Paused', W/2, H/2);
    ctx.font = '14px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText('Press Space to resume', W/2, H/2 + 36);
  }

  rafId = requestAnimationFrame(loop);
}

/* ── End game ── */
function endGame() {
  running = false;
  cancelAnimationFrame(rafId);
  GZ.saveHighScore('space-shooter', score);
  GZ.markPlayed('space-shooter');
  refreshHighScore();

  overlayIcon.textContent  = score >= 500 ? '🏆' : '💥';
  overlayTitle.textContent = score >= 500 ? 'Impressive!' : 'Game Over';
  overlayMsg.textContent   = `You reached Wave ${wave}.`;
  overlayScore.textContent = `Score: ${score}`;
  gameOverlay.classList.remove('hidden');
}

/* ── Refresh high score ── */
function refreshHighScore() {
  const hs = GZ.getHighScore('space-shooter');
  highScore = hs !== null ? hs : 0;
  hudHigh.textContent = highScore || '0';
  if (hsDisplay) hsDisplay.textContent = highScore || '—';
}

/* ── Init ── */
function initGame() {
  cfg    = DIFF[difficulty];
  score  = 0;
  lives  = 3;
  wave   = 1;
  paused = false;
  running= true;
  bullets= [];
  particles=[];
  enemyDir = 1;
  enemyMoveTimer = 0;
  enemyShotTimer = 0;
  lastShot = 0;
  player.x = W / 2;
  player.y = H - 60;

  hudScore.textContent = '0';
  hudWave.textContent  = '1';
  refreshHighScore();
  updateLivesUI();
  gameOverlay.classList.add('hidden');
  pauseBtn.textContent = '⏸ Pause';

  initStars();
  spawnWave();
  cancelAnimationFrame(rafId);
  lastTime = performance.now();
  rafId = requestAnimationFrame(loop);
}

/* ── Input ── */
document.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === ' ') { e.preventDefault(); }
  if (e.key === 'Escape') togglePause();
});
document.addEventListener('keyup',  e => { keys[e.key] = false; });

function togglePause() {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? '▶ Resume' : '⏸ Pause';
}

/* ── Mobile buttons ── */
const mLeft  = document.getElementById('mLeft');
const mRight = document.getElementById('mRight');
const mShoot = document.getElementById('mShoot');
const mPause = document.getElementById('mPause');

function holdKey(key, el) {
  el.addEventListener('touchstart', e => { e.preventDefault(); keys[key] = true; }, { passive: false });
  el.addEventListener('touchend',   e => { e.preventDefault(); keys[key] = false; }, { passive: false });
  el.addEventListener('mousedown',  () => keys[key] = true);
  el.addEventListener('mouseup',    () => keys[key] = false);
}

if (mLeft)  holdKey('ArrowLeft',  mLeft);
if (mRight) holdKey('ArrowRight', mRight);
if (mShoot) holdKey('shoot',      mShoot);
if (mPause) mPause.addEventListener('click', togglePause);

/* ── Button events ── */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    difficulty = btn.dataset.diff;
  });
});

document.getElementById('startBtn').addEventListener('click', () => {
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';
  initGame();
});

document.getElementById('restartBtn').addEventListener('click', () => {
  cancelAnimationFrame(rafId);
  initGame();
});

document.getElementById('newGameBtn').addEventListener('click', () => {
  cancelAnimationFrame(rafId);
  running = false;
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

pauseBtn.addEventListener('click', togglePause);

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  initGame();
});

document.getElementById('overlayChange').addEventListener('click', () => {
  cancelAnimationFrame(rafId);
  running = false;
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

/* ── roundRect polyfill ── */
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
