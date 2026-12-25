/* ============================================================
   GameZone – Rock Paper Scissors
   rock-paper-scissors.js
   ============================================================ */

const CHOICES  = ['rock','paper','scissors'];
const EMOJI    = { rock:'🪨', paper:'📄', scissors:'✂️' };
const BEATS    = { rock:'scissors', scissors:'paper', paper:'rock' };

/* ── State ── */
let gameMode   = 'cpu';
let seriesMax  = 1;         // 1, 3, or 5 → wins needed = ceil(seriesMax/2)
let p1Wins     = 0;
let p2Wins     = 0;
let roundNum   = 1;
let roundHistory = [];
let p1Pending  = null;      // used in 2P mode

/* ── DOM ── */
const modeSelector  = document.getElementById('modeSelector');
const gameSection   = document.getElementById('gameSection');
const seriesPips    = document.getElementById('seriesPips');
const seriesLabel   = document.getElementById('seriesLabel');
const hudP1         = document.getElementById('hudP1');
const hudP2         = document.getElementById('hudP2');
const hudRound      = document.getElementById('hudRound');
const p1Choice      = document.getElementById('p1Choice');
const p2Choice      = document.getElementById('p2Choice');
const p1Label       = document.getElementById('p1Label');
const p2Label       = document.getElementById('p2Label');
const p1Name        = document.getElementById('p1Name');
const p2Name        = document.getElementById('p2Name');
const resultBanner  = document.getElementById('resultBanner');
const choicePrompt  = document.getElementById('choicePrompt');
const choiceArea    = document.getElementById('choiceArea');
const gameOverlay   = document.getElementById('gameOverlay');
const overlayIcon   = document.getElementById('overlayIcon');
const overlayTitle  = document.getElementById('overlayTitle');
const overlayMsg    = document.getElementById('overlayMsg');
const overlayScore  = document.getElementById('overlayScore');
const historyList   = document.getElementById('historyList');
const hiddenOverlay = document.getElementById('hiddenOverlay');
const hiddenTitle   = document.getElementById('hiddenTitle');
const hsWins        = document.getElementById('hsWins');
const hsTotal       = document.getElementById('hsTotal');

/* ── Utilities ── */
function winsNeeded() { return Math.ceil(seriesMax / 2); }

function getResult(c1, c2) {
  if (c1 === c2) return 'draw';
  if (BEATS[c1] === c2) return 'p1';
  return 'p2';
}

/* ── Render series pips ── */
function renderPips() {
  seriesPips.innerHTML = '';
  for (let i = 0; i < seriesMax; i++) {
    const pip = document.createElement('div');
    pip.className = 'pip';
    const h = roundHistory[i];
    if (h) pip.classList.add(h.result === 'p1' ? 'p1' : h.result === 'p2' ? 'p2' : 'draw');
    seriesPips.appendChild(pip);
  }
}

/* ── Render history ── */
function renderHistory() {
  historyList.innerHTML = roundHistory.map((r, i) => {
    const cls = r.result === 'p1' ? 'win' : r.result === 'p2' ? 'lose' : 'draw';
    const label = r.result === 'p1' ? (gameMode === 'two' ? 'P1 Wins' : 'You Win') :
                  r.result === 'p2' ? (gameMode === 'two' ? 'P2 Wins' : 'CPU Wins') : 'Draw';
    return `<div class="history-row">
      <span>Round ${i+1}: ${EMOJI[r.c1]} vs ${EMOJI[r.c2]}</span>
      <span class="result-badge rps-result-banner ${cls}" style="font-size:.72rem;padding:2px 10px">${label}</span>
    </div>`;
  }).join('') || '<p style="color:var(--text-muted);font-size:.82rem">No rounds played yet.</p>';
}

/* ── Refresh all-time record ── */
function refreshRecord() {
  const sc = GZ.getScores()['rock-paper-scissors'];
  hsWins.textContent  = sc.total > 0 ? sc.wins : '—';
  hsTotal.textContent = sc.total > 0 ? sc.total : '—';
}

/* ── Play a round ── */
function playRound(c1, c2) {
  p1Choice.textContent = EMOJI[c1];
  p2Choice.textContent = '❓';

  // Animate opponent reveal
  setTimeout(() => {
    p2Choice.textContent = EMOJI[c2];

    const result = getResult(c1, c2);
    roundHistory.push({ c1, c2, result });

    if (result === 'p1') {
      p1Wins++;
      resultBanner.textContent  = gameMode === 'two' ? '🏆 Player 1 wins the round!' : '🏆 You win!';
      resultBanner.className    = 'rps-result-banner win';
    } else if (result === 'p2') {
      p2Wins++;
      resultBanner.textContent  = gameMode === 'two' ? '🏆 Player 2 wins the round!' : '🤖 CPU wins!';
      resultBanner.className    = 'rps-result-banner lose';
    } else {
      resultBanner.textContent  = "🤝 It's a draw!";
      resultBanner.className    = 'rps-result-banner draw';
    }
    resultBanner.style.visibility = 'visible';

    hudP1.textContent    = p1Wins;
    hudP2.textContent    = p2Wins;
    roundNum             = roundHistory.length + 1;
    hudRound.textContent = Math.min(roundNum, seriesMax);

    renderPips();
    renderHistory();

    // Highlight chosen buttons
    document.querySelectorAll('.rps-btn').forEach(b => b.classList.remove('selected'));
    document.querySelector(`.rps-btn[data-choice="${c1}"]`)?.classList.add('selected');

    // Check series end
    const needed = winsNeeded();
    if (p1Wins >= needed || p2Wins >= needed || roundHistory.length >= seriesMax) {
      setTimeout(endSeries, 1000);
    } else {
      // Re-enable choices
      setTimeout(() => {
        document.querySelectorAll('.rps-btn').forEach(b => b.classList.remove('selected'));
        p1Choice.textContent = '❓';
        p2Choice.textContent = '❓';
        resultBanner.style.visibility = 'hidden';
        p1Pending = null;
      }, 1200);
    }
  }, 500);
}

/* ── End series ── */
function endSeries() {
  GZ.markPlayed('rock-paper-scissors');

  if (gameMode === 'cpu') {
    // Update all-time record via localStorage directly
    const all = GZ.getScores();
    all['rock-paper-scissors'].total += roundHistory.length;
    if (p1Wins > p2Wins) all['rock-paper-scissors'].wins++;
    try { localStorage.setItem('gz_highscores', JSON.stringify(all)); } catch {}
    refreshRecord();
  }

  if (p1Wins > p2Wins) {
    overlayIcon.textContent  = '🏆';
    overlayTitle.textContent = gameMode === 'two' ? 'Player 1 Wins the Series!' : 'You Win the Series!';
    overlayMsg.textContent   = `${p1Wins}–${p2Wins} final score.`;
    overlayScore.textContent = '';
  } else if (p2Wins > p1Wins) {
    overlayIcon.textContent  = gameMode === 'two' ? '🏆' : '🤖';
    overlayTitle.textContent = gameMode === 'two' ? 'Player 2 Wins the Series!' : 'CPU Wins the Series';
    overlayMsg.textContent   = `${p2Wins}–${p1Wins} final score.`;
    overlayScore.textContent = '';
  } else {
    overlayIcon.textContent  = '🤝';
    overlayTitle.textContent = 'Series Drawn!';
    overlayMsg.textContent   = `${p1Wins}–${p2Wins} final score.`;
    overlayScore.textContent = '';
  }
  gameOverlay.classList.remove('hidden');
}

/* ── Start game ── */
function startGame() {
  modeSelector.style.display = 'none';
  gameSection.style.display  = 'grid';

  p1Wins = p2Wins = 0;
  roundNum = 1;
  roundHistory = [];
  p1Pending = null;

  hudP1.textContent    = '0';
  hudP2.textContent    = '0';
  hudRound.textContent = '1';
  p1Choice.textContent = '❓';
  p2Choice.textContent = '❓';
  resultBanner.style.visibility = 'hidden';
  gameOverlay.classList.add('hidden');

  if (gameMode === 'two') {
    p1Label.textContent = 'Player 1'; p2Label.textContent = 'Player 2';
    p1Name.textContent  = 'PLAYER 1'; p2Name.textContent  = 'PLAYER 2';
    choicePrompt.textContent = 'Player 1, make your choice:';
  } else {
    p1Label.textContent = 'You'; p2Label.textContent = 'CPU';
    p1Name.textContent  = 'YOU'; p2Name.textContent  = 'CPU';
    choicePrompt.textContent = 'Make your choice:';
  }

  seriesLabel.textContent = `Best of ${seriesMax}`;
  renderPips();
  renderHistory();
  refreshRecord();

  document.querySelectorAll('.rps-btn').forEach(b => b.classList.remove('selected'));
}

/* ── Button events ── */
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
    seriesMax = parseInt(btn.dataset.series);
  });
});

document.getElementById('startBtn').addEventListener('click', startGame);

// Player choice buttons (vs CPU or P1 in 2P)
document.querySelectorAll('.rps-btn[data-choice]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!gameSection.style.display || gameSection.style.display === 'none') return;
    if (gameOverlay && !gameOverlay.classList.contains('hidden')) return;

    const c1 = btn.dataset.choice;

    if (gameMode === 'cpu') {
      const c2 = CHOICES[Math.floor(Math.random() * 3)];
      choiceArea.style.pointerEvents = 'none';
      playRound(c1, c2);
      setTimeout(() => { choiceArea.style.pointerEvents = ''; }, 1800);
    } else {
      // 2P: store P1 choice, show hidden overlay for P2
      p1Pending = c1;
      hiddenOverlay.classList.remove('hidden');
    }
  });
});

// Player 2 hidden overlay buttons
document.querySelectorAll('.rps-btn[data-choice2]').forEach(btn => {
  btn.addEventListener('click', () => {
    const c2 = btn.dataset.choice2;
    hiddenOverlay.classList.add('hidden');
    if (p1Pending) {
      playRound(p1Pending, c2);
      p1Pending = null;
    }
  });
});

document.getElementById('restartBtn').addEventListener('click', startGame);

document.getElementById('newGameBtn').addEventListener('click', () => {
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});

document.getElementById('overlayRestart').addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  startGame();
});

document.getElementById('overlayChange').addEventListener('click', () => {
  gameSection.style.display  = 'none';
  modeSelector.style.display = '';
  gameOverlay.classList.add('hidden');
});
