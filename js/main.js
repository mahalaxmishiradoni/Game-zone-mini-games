/* ============================================================
   GameZone – Homepage Logic
   main.js
   ============================================================ */

/* ── Game metadata used by the homepage ── */
const GAMES = {
  'memory-match':          { name: 'Memory Match',       icon: '🃏', path: 'games/memory-match.html' },
  'snake':                 { name: 'Snake Game',          icon: '🐍', path: 'games/snake.html' },
  'tictactoe':             { name: 'Tic-Tac-Toe',         icon: '⭕', path: 'games/tictactoe.html' },
  'whack-a-mole':          { name: 'Whack-a-Mole',        icon: '🔨', path: 'games/whack-a-mole.html' },
  'rock-paper-scissors':   { name: 'Rock Paper Scissors', icon: '✂️', path: 'games/rock-paper-scissors.html' },
  'space-shooter':         { name: 'Space Shooter',       icon: '🚀', path: 'games/space-shooter.html' },
};

/* ── Render high scores on cards ── */
function renderHighScores() {
  const scores = GZ.getScores();

  // Memory Match – show easy best (fewer moves = better)
  const mmEasy = scores['memory-match'].easy;
  document.getElementById('hs-memory-match').textContent =
    mmEasy !== null ? mmEasy + ' moves' : '—';

  // Snake
  const snake = scores['snake'];
  document.getElementById('hs-snake').textContent =
    snake !== null ? snake : '—';

  // Tic-Tac-Toe – wins
  const ttt = scores['tictactoe'];
  document.getElementById('hs-tictactoe').textContent =
    ttt.wins > 0 ? ttt.wins : '—';

  // Whack-a-Mole
  const mole = scores['whack-a-mole'];
  document.getElementById('hs-whack-a-mole').textContent =
    mole !== null ? mole : '—';

  // RPS – win rate
  const rps = scores['rock-paper-scissors'];
  document.getElementById('hs-rps').textContent =
    rps.total > 0 ? `${rps.wins}/${rps.total}` : '—';

  // Space Shooter
  const ss = scores['space-shooter'];
  document.getElementById('hs-space-shooter').textContent =
    ss !== null ? ss : '—';
}

/* ── Render recently played list ── */
function renderRecentlyPlayed() {
  const list = GZ.getRecentlyPlayed();
  const container = document.getElementById('recentList');
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:.9rem;">Play any game and it will appear here.</p>';
    return;
  }

  const scores = GZ.getScores();
  container.innerHTML = list.map(id => {
    const game = GAMES[id];
    if (!game) return '';
    const sc = scores[id];
    let scoreStr = '';
    if (typeof sc === 'number' && sc !== null) scoreStr = `High score: ${sc}`;
    else if (sc && typeof sc === 'object') {
      if ('wins' in sc) scoreStr = `Wins: ${sc.wins}`;
      else if ('easy' in sc && sc.easy !== null) scoreStr = `Best: ${sc.easy} moves`;
    }
    return `
      <a href="${game.path}" class="recent-item" aria-label="Play ${game.name}">
        <span class="recent-item__icon">${game.icon}</span>
        <div>
          <div class="recent-item__name">${game.name}</div>
          <div class="recent-item__score">${scoreStr || 'No score yet'}</div>
        </div>
      </a>`;
  }).join('');
}

/* ── Hamburger toggle ── */
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('mainNav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  // Close when a link is clicked
  nav.addEventListener('click', e => {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ── Smooth scroll for anchor links ── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  renderHighScores();
  renderRecentlyPlayed();
  initHamburger();
  initSmoothScroll();
});
