/* ============================================================
   GameZone – Whack-a-Mole
   whack-a-mole.js
   ============================================================ */

/* ── Config ── */
const GAME_TIME = 30; // seconds
const DIFF_CONFIG = {
  easy:   { showTime: 1200, interval: 1400, decoy: false },
  normal: { showTime: 850,  interval: 950,  decoy: false },
  hard:   { showTime: 550,  interval: 650,  decoy: true  },
};

/* ── State ── */
let gameMode   = 'single';
let difficulty = 'easy';
let score      = 0;
let p1Score    = 0;
let p2Score    = 0;
let timeLeft   = GAME_TIME;
let running    = false;
let timerInt   = null;
let moleInt    = null;
let activeHoles = [];   // {holeEl, timeout}

/* ── DOM ── */
const hudTimer    = document.getElementById('hudTimer');
const hudScore    = document.getElementById('hudScore');
const hudP1       = document.getElementById('hudP1');
const hudP2       = document.getElementById('hudP2');
const hudHigh     = document.getElementById('hudHigh');
const gameOverlay = document.getElementById('gameOverlay');
const overlayIcon = document.getElementById('overlayIcon');
const overlayTitle= document.getElementById('overlayTitle');
const overlayMsg  = document.getElementById('overlayMsg');
const overlayScore= document.getElementById('overlayScore');
const modeSelector= document.getElementById('modeSelector');
const gameSection = document.getElementById('gameSection');
const singleGrid  = document.getElementById('singleGrid');
const twoLayout   = document.getElementById('twoLayout');
const gridP1      = document.getElementById('gridP1');
const gridP2      = document.getElementById('gridP2');
const scoreStatSingle = document.getElementById('scoreStatSingle');
const scoreStatP1     = document.getElementById('scoreStatP1');
const scoreStatP2     = document.getElementById('scoreStatP2');
const p2hudDiv        = document.getElementById('p2hud-div');
const p2hudDiv2       = document.getElementById('p2hud-div2');
const hsDisplay       = document.getElementById('hsDisplay');

/* ── Build grid ── */
function buildGrid(container, player) {
  container.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const hole = document.createElement('div');
    hole.className = 'mole-hole';
    hole.dataset.index = i;
    const mole = document.createElement('div');
    mole.className = 'mole';
    mole.textContent = '🐹';
    hole.appendChild(mole);
    hole.addEventListener('click', () => onWhack(hole, player));
    container.appendChild(hole);
  }
}

/* ── Whack handler ── */
function onWhack(hole, player) {
  if (!running) return;
  if (!hole.classList.contains('active')) return;

  const isDecoy = hole.classList.contains('decoy');

  // Remove hole from active list and hide mole
  retreatMole(hole);

  if (isDecoy) {
    if (player === 1) { p1Score = Math.max(0, p1Score - 1); hudP1.textContent = p1Score; }
    else if (player === 2) { p2Score = Math.max(0, p2Score - 1); hudP2.textContent = p2Score; }
    else { score = Math.max(0, score - 1); hudScore.textContent = score; }
    hole.style.borderColor = '#f5c2d0';
    setTimeout(() => { hole.style.borderColor = ''; }, 300);
  } else {
    if (player === 1) { p1Score++; hudP1.textContent = p1Score; }
    else if (player === 2) { p2Score++; hudP2.textContent = p2Score; }
    else { score++; hudScore.textContent = score; }
    hole.style.borderColor = '#b8e6d4';
    setTimeout(() => { hole.style.borderColor = ''; }, 300);
  }
}

/* ── Pop a mole ── */
function popMole(container) {
  const cfg  = DIFF_CONFIG[difficulty];
  const holes = container.querySelectorAll('.mole-hole');
  const inactive = Array.from(holes).filter(h => !h.classList.contains('active'));
  if (inactive.length === 0) return;

  const hole  = inactive[Math.floor(Math.random() * inactive.length)];
  const isDecoy = cfg.decoy && Math.random() < 0.25;

  hole.classList.toggle('decoy', isDecoy);
  hole.querySelector('.mole').textContent = isDecoy ? '🐭' : '🐹';
  hole.classList.add('active');

  const t = setTimeout(() => retreatMole(hole), cfg.showTime);
  activeHoles.push({ hole, timeout: t });
}

function retreatMole(hole) {
  hole.classList.remove('active', 'decoy', 'hit');
  void hole.offsetWidth; // reflow
  activeHoles = activeHoles.filter(a => a.hole !== hole);
}

/* ── Mole spawner ── */
function startMoleSpawner() {
  const cfg = DIFF_CONFIG[difficulty];
  moleInt = setInterval(() => {
    if (gameMode === 'single') {
      popMole(singleGrid);
    } else {
      popMole(gridP1);
      popMole(gridP2);
    }
  }, cfg.interval);
}

/* ── Timer ── */
function startTimer() {
  timeLeft = GAME_TIME;
  hudTimer.textContent = timeLeft;
  timerInt = setInterval(() => {
    timeLeft--;
    hudTimer.textContent = timeLeft;
    if (timeLeft <= 0) endGame();
  }, 1000);
}

/* ── Stop all ── */
function stopAll() {
  clearInterval(timerInt);
  clearInterval(moleInt);
  activeHoles.forEach(a => { clearTimeout(a.timeout); retreatMole(a.hole); });
  activeHoles = [];
  running = false;
}

/* ── End game ── */
function endGame() {
  stopAll();
  GZ.markPlayed('whack-a-mole');

  if (gameMode === 'single') {
    GZ.saveHighScore('whack-a-mole', score);
    refreshHighScore();
    overlayIcon.textContent  = score >= 15 ? '🏆' : '🎉';
    overlayTitle.textContent = 'Time\'s Up!';
    overlayMsg.textContent   = `You hit ${score} moles.`;
    overlayScore.textContent = `Score: ${score}`;
  } else {
    const winner = p1Score > p2Score ? 'Player 1' :
                   p2Score > p1Score ? 'Player 2' : null;
    overlayIcon.textContent  = winner ? '🏆' : '🤝';
    overlayTitle.textContent = winner ? `${winner} Wins!` : 'It\'s a Tie!';
    overlayMsg.textContent   = `P1: ${p1Score} · P2: ${p2Score}`;
    overlayScore.textContent = '';
  }
  gameOverlay.classList.remove('hidden');
}

/* ── Refresh high score display ── */
function refreshHighScore() {
  const hs = GZ.getHighScore('whack-a-mole');
  hudHigh.textContent = hs !== null ? hs : '0';
  if (hsDisplay) hsDisplay.textContent = hs !== null ? hs : '—';
}

/* ── Start game ── */
function startGame() {
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';

  score = p1Score = p2Score = 0;
  hudScore.textContent = '0';
  hudP1.textContent    = '0';
  hudP2.textContent    = '0';
  gameOverlay.classList.add('hidden');
  refreshHighScore();

  if (gameMode === 'single') {
    singleGrid.style.display   = 'grid';
    twoLayout.style.display    = 'none';
    scoreStatSingle.style.display = 'flex';
    scoreStatP1.style.display  = 'none';
    scoreStatP2.style.display  = 'none';
    p2hudDiv.style.display     = 'none';
    p2hudDiv2.style.display    = 'none';
    buildGrid(singleGrid, null);
  } else {
    singleGrid.style.display   = 'none';
    twoLayout.style.display    = 'grid';
    scoreStatSingle.style.display = 'none';
    scoreStatP1.style.display  = 'flex';
    scoreStatP2.style.display  = 'flex';
    p2hudDiv.style.display     = 'block';
    p2hudDiv2.style.display    = 'block';
    buildGrid(gridP1, 1);
    buildGrid(gridP2, 2);
  }

  running = true;
  startTimer();
  startMoleSpawner();
}

/* ── Event listeners ── */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    gameMode = btn.dataset.mode;
  });
});

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    difficulty = btn.dataset.diff;
  });
});

document.getElementById('startBtn').addEventListener('click', startGame);

document.getElementById('restartBtn').addEventListener('click', () => {
  stopAll();
  startGame();
});

document.getElementById('newGameBtn').addEventListener('click', () => {
  stopAll();
  modeSelector.style.display = '';
  gameSection.style.display  = 'none';
  gameOverlay.classList.add('hidden');
});

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  startGame();
});

document.getElementById('overlayChange').addEventListener('click', () => {
  stopAll();
  modeSelector.style.display = '';
  gameSection.style.display  = 'none';
  gameOverlay.classList.add('hidden');
});
