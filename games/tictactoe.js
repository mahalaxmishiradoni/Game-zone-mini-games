/* ============================================================
   GameZone – Tic-Tac-Toe
   tictactoe.js
   ============================================================ */

/* ── State ── */
let gameMode    = 'ai-hard';   // 'ai-easy' | 'ai-hard' | 'two'
let board       = Array(9).fill(null);
let currentMark = 'X';         // 'X' or 'O'
let gameActive  = false;
let scores      = { p1: 0, p2: 0, draws: 0 };

const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8],  // rows
  [0,3,6],[1,4,7],[2,5,8],  // cols
  [0,4,8],[2,4,6]            // diags
];

/* ── DOM ── */
const tttBoard    = document.getElementById('tttBoard');
const hudP1       = document.getElementById('hudP1');
const hudP2       = document.getElementById('hudP2');
const hudDraws    = document.getElementById('hudDraws');
const turnBanner  = document.getElementById('turnBanner');
const gameOverlay = document.getElementById('gameOverlay');
const overlayIcon = document.getElementById('overlayIcon');
const overlayTitle= document.getElementById('overlayTitle');
const overlayMsg  = document.getElementById('overlayMsg');
const modeSelector= document.getElementById('modeSelector');
const gameSection = document.getElementById('gameSection');
const p1Label     = document.getElementById('p1Label');
const p2Label     = document.getElementById('p2Label');
const stat1Label  = document.getElementById('stat1Label');
const stat2Label  = document.getElementById('stat2Label');
const statW       = document.getElementById('statW');
const statD       = document.getElementById('statD');
const statL       = document.getElementById('statL');

/* ── Board render ── */
function renderBoard() {
  tttBoard.innerHTML = '';
  board.forEach((cell, i) => {
    const el = document.createElement('div');
    el.className = 'ttt-cell' + (cell ? ' taken' : '') + (cell ? ' ' + cell : '');
    el.setAttribute('role', 'gridcell');
    el.setAttribute('aria-label', cell ? `${cell} at cell ${i + 1}` : `Empty cell ${i + 1}`);
    el.textContent = cell || '';
    el.addEventListener('click', () => handleCellClick(i));
    el.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && !cell) {
        e.preventDefault(); handleCellClick(i);
      }
    });
    if (!cell && gameActive) el.setAttribute('tabindex', '0');
    tttBoard.appendChild(el);
  });
}

/* ── Turn banner ── */
function updateTurnBanner() {
  if (!gameActive) return;
  if (gameMode !== 'two') {
    if (currentMark === 'X') {
      turnBanner.textContent = '✖ Your Turn (X)';
      turnBanner.className   = 'turn-banner player1';
    } else {
      turnBanner.textContent = '⭕ Computer Thinking…';
      turnBanner.className   = 'turn-banner player2';
    }
  } else {
    if (currentMark === 'X') {
      turnBanner.textContent = '✖ Player 1\'s Turn (X)';
      turnBanner.className   = 'turn-banner player1';
    } else {
      turnBanner.textContent = '⭕ Player 2\'s Turn (O)';
      turnBanner.className   = 'turn-banner player2';
    }
  }
}

/* ── Win check ── */
function checkWinner(b) {
  for (const [a, mid, c] of WIN_LINES) {
    if (b[a] && b[a] === b[mid] && b[a] === b[c]) return { winner: b[a], line: [a, mid, c] };
  }
  if (b.every(cell => cell)) return { winner: 'draw', line: [] };
  return null;
}

/* ── Highlight winning line ── */
function highlightLine(line) {
  const cells = tttBoard.querySelectorAll('.ttt-cell');
  line.forEach(i => cells[i].classList.add('win'));
}

/* ── Handle cell click ── */
function handleCellClick(i) {
  if (!gameActive || board[i]) return;
  if (gameMode !== 'two' && currentMark === 'O') return; // AI's turn

  makeMove(i, currentMark);
}

function makeMove(i, mark) {
  board[i] = mark;
  renderBoard();

  const result = checkWinner(board);
  if (result) { endRound(result); return; }

  currentMark = currentMark === 'X' ? 'O' : 'X';
  updateTurnBanner();

  // AI move
  if (gameMode !== 'two' && currentMark === 'O') {
    gameActive = false; // lock board during AI "think"
    setTimeout(() => {
      const aiMove = gameMode === 'ai-hard' ? getBestMove(board) : getRandomMove(board);
      gameActive = true;
      makeMove(aiMove, 'O');
    }, 350);
  }
}

/* ── AI: Random ── */
function getRandomMove(b) {
  const empty = b.map((v, i) => v ? null : i).filter(i => i !== null);
  return empty[Math.floor(Math.random() * empty.length)];
}

/* ── AI: Minimax ── */
function minimax(b, isMax, depth, alpha, beta) {
  const result = checkWinner(b);
  if (result) {
    if (result.winner === 'O') return 10 - depth;
    if (result.winner === 'X') return depth - 10;
    return 0;
  }

  const empty = b.map((v, i) => v ? null : i).filter(i => i !== null);
  if (isMax) {
    let best = -Infinity;
    for (const i of empty) {
      b[i] = 'O';
      best = Math.max(best, minimax(b, false, depth + 1, alpha, beta));
      b[i] = null;
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const i of empty) {
      b[i] = 'X';
      best = Math.min(best, minimax(b, true, depth + 1, alpha, beta));
      b[i] = null;
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function getBestMove(b) {
  let bestVal = -Infinity;
  let bestMove = -1;
  b.forEach((cell, i) => {
    if (!cell) {
      b[i] = 'O';
      const val = minimax(b, false, 0, -Infinity, Infinity);
      b[i] = null;
      if (val > bestVal) { bestVal = val; bestMove = i; }
    }
  });
  return bestMove;
}

/* ── End round ── */
function endRound(result) {
  gameActive = false;
  if (result.line.length) highlightLine(result.line);
  GZ.markPlayed('tictactoe');

  if (result.winner === 'draw') {
    scores.draws++;
    overlayIcon.textContent  = '🤝';
    overlayTitle.textContent = "It's a Draw!";
    overlayMsg.textContent   = 'No winner this round.';
    GZ.incrementStat('tictactoe', 'draws');
  } else if (result.winner === 'X') {
    scores.p1++;
    overlayIcon.textContent  = '🏆';
    overlayTitle.textContent = gameMode === 'two' ? 'Player 1 Wins!' : 'You Win!';
    overlayMsg.textContent   = gameMode === 'two' ? 'Player 1 (X) wins this round.' : 'You outsmarted the computer!';
    GZ.incrementStat('tictactoe', 'wins');
  } else {
    scores.p2++;
    overlayIcon.textContent  = gameMode === 'two' ? '🏆' : '🤖';
    overlayTitle.textContent = gameMode === 'two' ? 'Player 2 Wins!' : 'Computer Wins';
    overlayMsg.textContent   = gameMode === 'two' ? 'Player 2 (O) wins this round.' : 'Better luck next round!';
    GZ.incrementStat('tictactoe', 'losses');
  }

  updateHUD();
  gameOverlay.classList.remove('hidden');
}

function updateHUD() {
  hudP1.textContent    = scores.p1;
  hudP2.textContent    = scores.p2;
  hudDraws.textContent = scores.draws;
  statW.textContent    = scores.p1;
  statD.textContent    = scores.draws;
  statL.textContent    = scores.p2;
}

/* ── Start game ── */
function startGame() {
  board       = Array(9).fill(null);
  currentMark = 'X';
  gameActive  = true;

  if (gameMode === 'two') {
    p1Label.textContent   = 'Player 1 (X)';
    p2Label.textContent   = 'Player 2 (O)';
    stat1Label.textContent = 'P1 Wins';
    stat2Label.textContent = 'P2 Wins';
  } else {
    p1Label.textContent   = 'You (X)';
    p2Label.textContent   = gameMode === 'ai-hard' ? 'Computer Hard' : 'Computer Easy';
    stat1Label.textContent = 'Your Wins';
    stat2Label.textContent = 'Computer Wins';
  }

  updateTurnBanner();
  renderBoard();
  gameOverlay.classList.add('hidden');
}

/* ── New round (keep scores) ── */
function newRound() {
  board       = Array(9).fill(null);
  currentMark = 'X';
  gameActive  = true;
  updateTurnBanner();
  renderBoard();
  gameOverlay.classList.add('hidden');
}

/* ── Event listeners ── */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    gameMode = btn.dataset.mode;
  });
});

document.getElementById('startBtn').addEventListener('click', () => {
  scores = { p1: 0, p2: 0, draws: 0 };
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';
  updateHUD();
  startGame();
});

document.getElementById('restartBtn').addEventListener('click', newRound);

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  newRound();
});

document.getElementById('overlayChange').addEventListener('click', () => {
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

document.getElementById('newGameBtn').addEventListener('click', () => {
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});
