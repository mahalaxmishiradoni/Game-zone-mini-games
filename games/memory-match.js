/* ============================================================
   GameZone – Memory Match
   memory-match.js
   ============================================================ */

/* ── Emoji sets ── */
const EMOJIS_4 = ['🍕','🌈','🎸','🐬','🦋','🌸','🍦','🎯'];
const EMOJIS_6 = ['🍕','🌈','🎸','🐬','🦋','🌸','🍦','🎯',
                  '🦄','🎃','🏆','🌊','🔥','🍓','🎵','⚡','🦀','🌺'];

/* ── State ── */
let mode       = 'single';   // 'single' | 'two'
let difficulty = 'easy';     // 'easy' | 'hard'
let cards      = [];         // array of {id, emoji, matched, flipped}
let flipped    = [];         // indices of currently face-up unmatched cards
let locked     = false;      // prevent clicks during flip-back animation
let moves      = 0;
let pairs      = 0;
let totalPairs = 0;
let scores     = [0, 0];     // [p1, p2]
let currentPlayer = 0;       // 0 or 1
let timerInterval = null;
let elapsed    = 0;

/* ── DOM references ── */
const board         = document.getElementById('memoryBoard');
const hudMoves      = document.getElementById('hudMoves');
const hudPairs      = document.getElementById('hudPairs');
const hudTimer      = document.getElementById('hudTimer');
const timerStat     = document.getElementById('timerStat');
const p1Stat        = document.getElementById('p1Stat');
const p2Stat        = document.getElementById('p2Stat');
const p2divider     = document.getElementById('p2divider');
const p2divider2    = document.getElementById('p2divider2');
const hudP1         = document.getElementById('hudP1');
const hudP2         = document.getElementById('hudP2');
const turnBanner    = document.getElementById('turnBanner');
const gameOverlay   = document.getElementById('gameOverlay');
const overlayIcon   = document.getElementById('overlayIcon');
const overlayTitle  = document.getElementById('overlayTitle');
const overlayMsg    = document.getElementById('overlayMsg');
const overlayScore  = document.getElementById('overlayScore');
const modeSelector  = document.getElementById('modeSelector');
const gameSection   = document.getElementById('gameSection');
const hsEasy        = document.getElementById('hsEasyDisplay');
const hsHard        = document.getElementById('hsHardDisplay');

/* ── Utility ── */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── High score display ── */
function refreshHighScores() {
  const sc = GZ.getScores()['memory-match'];
  hsEasy.textContent = sc.easy !== null ? sc.easy + ' moves' : '—';
  hsHard.textContent = sc.hard !== null ? sc.hard + ' moves' : '—';
}

/* ── Timer ── */
function startTimer() {
  stopTimer();
  elapsed = 0;
  timerInterval = setInterval(() => {
    elapsed++;
    hudTimer.textContent = elapsed + 's';
  }, 1000);
}
function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

/* ── Build the board ── */
function buildBoard() {
  const emojis = difficulty === 'hard' ? EMOJIS_6 : EMOJIS_4;
  const cols   = difficulty === 'hard' ? 6 : 4;
  totalPairs   = emojis.length;

  // Create pairs and shuffle
  const deck = shuffle([...emojis, ...emojis]);
  cards = deck.map((emoji, idx) => ({ id: idx, emoji, matched: false, flipped: false }));

  board.className = `memory-board grid-${cols}`;
  board.innerHTML = '';
  cards.forEach((card, i) => {
    const el = document.createElement('div');
    el.className = 'memory-card';
    el.setAttribute('data-idx', i);
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', 'Card ' + (i + 1));
    el.innerHTML = `
      <div class="memory-card__inner">
        <div class="memory-card__front">🃏</div>
        <div class="memory-card__back">${card.emoji}</div>
      </div>`;
    el.addEventListener('click',    () => handleCardClick(i));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(i); } });
    board.appendChild(el);
  });
}

/* ── Card click handler ── */
function handleCardClick(idx) {
  if (locked) return;
  const card = cards[idx];
  if (card.matched || card.flipped) return;
  if (flipped.length >= 2) return;

  card.flipped = true;
  flipped.push(idx);
  updateCardDOM(idx);

  if (flipped.length === 2) {
    locked = true;
    moves++;
    hudMoves.textContent = moves;
    checkMatch();
  }
}

function updateCardDOM(idx) {
  const els = board.querySelectorAll('.memory-card');
  const el  = els[idx];
  if (!el) return;
  if (cards[idx].flipped || cards[idx].matched) el.classList.add('flipped');
  else el.classList.remove('flipped');
  if (cards[idx].matched) el.classList.add('matched');
}

/* ── Match check ── */
function checkMatch() {
  const [a, b] = flipped;
  if (cards[a].emoji === cards[b].emoji) {
    // Match!
    setTimeout(() => {
      cards[a].matched = cards[b].matched = true;
      updateCardDOM(a);
      updateCardDOM(b);
      flipped = [];
      locked  = false;
      pairs++;
      hudPairs.textContent = pairs;

      if (mode === 'two') {
        scores[currentPlayer]++;
        hudP1.textContent = scores[0];
        hudP2.textContent = scores[1];
        // current player keeps turn on match
        updateTurnBanner();
      }
      if (pairs === totalPairs) endGame();
    }, 400);
  } else {
    // No match – flip back
    setTimeout(() => {
      cards[a].flipped = cards[b].flipped = false;
      updateCardDOM(a);
      updateCardDOM(b);
      flipped = [];
      locked  = false;

      if (mode === 'two') {
        currentPlayer = 1 - currentPlayer;
        updateTurnBanner();
      }
    }, 900);
  }
}

/* ── Turn banner update ── */
function updateTurnBanner() {
  if (mode !== 'two') return;
  turnBanner.textContent = currentPlayer === 0 ? '🔵 Player 1\'s Turn' : '🔴 Player 2\'s Turn';
  turnBanner.className = 'turn-banner ' + (currentPlayer === 0 ? 'player1' : 'player2');
}

/* ── End game ── */
function endGame() {
  stopTimer();
  GZ.markPlayed('memory-match');

  if (mode === 'single') {
    // Lower moves = better, so save manually
    saveMemoryScore(difficulty, moves);
    refreshHighScores();

    overlayIcon.textContent  = '🎉';
    overlayTitle.textContent = 'Puzzle Complete!';
    overlayMsg.textContent   = `You matched all ${totalPairs} pairs.`;
    overlayScore.textContent = `${moves} moves · ${elapsed}s`;
  } else {
    const winner = scores[0] > scores[1] ? 'Player 1' :
                   scores[1] > scores[0] ? 'Player 2' : null;
    overlayIcon.textContent  = winner ? '🏆' : '🤝';
    overlayTitle.textContent = winner ? `${winner} Wins!` : 'It\'s a Draw!';
    overlayMsg.textContent   = `P1: ${scores[0]} pairs · P2: ${scores[1]} pairs`;
    overlayScore.textContent = '';
  }
  gameOverlay.classList.remove('hidden');
}

/* ── Save low score (fewer moves = better) ── */
function saveMemoryScore(diff, moveCount) {
  const sc = GZ.getScores()['memory-match'];
  if (sc[diff] === null || moveCount < sc[diff]) {
    const all = GZ.getScores();
    all['memory-match'][diff] = moveCount;
    try { localStorage.setItem('gz_highscores', JSON.stringify(all)); } catch {}
    return true;
  }
  return false;
}

/* ── Start game ── */
function startGame() {
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';

  moves = pairs = elapsed = 0;
  flipped = [];
  locked  = false;
  scores  = [0, 0];
  currentPlayer = 0;

  hudMoves.textContent = '0';
  hudPairs.textContent = '0';
  hudTimer.textContent = '0s';
  hudP1.textContent    = '0';
  hudP2.textContent    = '0';

  // Show/hide HUD elements
  if (mode === 'two') {
    timerStat.style.display   = 'flex';
    p1Stat.style.display      = 'flex';
    p2Stat.style.display      = 'flex';
    p2divider.style.display   = 'block';
    p2divider2.style.display  = 'block';
    turnBanner.style.display  = 'inline-flex';
    updateTurnBanner();
  } else {
    timerStat.style.display   = 'flex';
    p1Stat.style.display      = 'none';
    p2Stat.style.display      = 'none';
    p2divider.style.display   = 'none';
    p2divider2.style.display  = 'none';
    turnBanner.style.display  = 'none';
  }

  gameOverlay.classList.add('hidden');
  buildBoard();
  if (mode === 'single') startTimer();
  refreshHighScores();
}

/* ── Event listeners ── */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    mode = btn.dataset.mode;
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
  stopTimer();
  buildBoard();
  moves = pairs = elapsed = 0;
  scores = [0, 0];
  currentPlayer = 0;
  flipped = [];
  locked  = false;
  hudMoves.textContent = '0';
  hudPairs.textContent = '0';
  hudTimer.textContent = '0s';
  hudP1.textContent    = '0';
  hudP2.textContent    = '0';
  gameOverlay.classList.add('hidden');
  if (mode === 'single') startTimer();
  if (mode === 'two') updateTurnBanner();
});

document.getElementById('newGameBtn').addEventListener('click', () => {
  stopTimer();
  modeSelector.style.display = '';
  gameSection.style.display  = 'none';
  gameOverlay.classList.add('hidden');
});

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  stopTimer();
  buildBoard();
  moves = pairs = elapsed = 0;
  scores = [0, 0];
  currentPlayer = 0;
  flipped = [];
  locked  = false;
  hudMoves.textContent = '0';
  hudPairs.textContent = '0';
  hudTimer.textContent = '0s';
  hudP1.textContent    = '0';
  hudP2.textContent    = '0';
  if (mode === 'single') startTimer();
  if (mode === 'two') updateTurnBanner();
});

/* ── Init ── */
refreshHighScores();
