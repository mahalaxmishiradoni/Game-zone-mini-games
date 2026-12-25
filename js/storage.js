/* ============================================================
   GameZone – Local Storage Utilities
   storage.js
   ============================================================ */

const GZ = (() => {
  const SCORES_KEY  = 'gz_highscores';
  const RECENT_KEY  = 'gz_recently_played';
  const MAX_RECENT  = 3;

  /* ── Helpers ── */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full */ }
  }

  /* ── Default score structure ── */
  function defaultScores() {
    return {
      'memory-match': { easy: null, hard: null },
      'snake':          null,
      'tictactoe':      { wins: 0, losses: 0, draws: 0 },
      'whack-a-mole':   null,
      'rock-paper-scissors': { wins: 0, total: 0 },
      'space-shooter':  null,
    };
  }

  /* ── Public API ── */
  function getScores() {
    const saved = readJSON(SCORES_KEY, {});
    // Merge to ensure all keys exist
    const def = defaultScores();
    return Object.assign(def, saved);
  }

  function saveHighScore(gameId, value) {
    const scores = getScores();
    if (!(gameId in scores)) return;

    const current = scores[gameId];
    if (current === null || (typeof current === 'number' && value > current)) {
      scores[gameId] = value;
      writeJSON(SCORES_KEY, scores);
      return true; // new high score
    }
    return false;
  }

  function saveHighScoreKeyed(gameId, key, value) {
    const scores = getScores();
    if (!(gameId in scores) || typeof scores[gameId] !== 'object') return;
    const current = scores[gameId][key];
    if (current === null || value > current) {
      scores[gameId][key] = value;
      writeJSON(SCORES_KEY, scores);
      return true;
    }
    return false;
  }

  function getHighScore(gameId) {
    return getScores()[gameId] ?? null;
  }

  function incrementStat(gameId, key) {
    const scores = getScores();
    if (!scores[gameId] || typeof scores[gameId] !== 'object') return;
    if (key in scores[gameId]) {
      scores[gameId][key]++;
      writeJSON(SCORES_KEY, scores);
    }
  }

  /* ── Recently played ── */
  function getRecentlyPlayed() {
    return readJSON(RECENT_KEY, []);
  }

  function markPlayed(gameId) {
    let list = getRecentlyPlayed().filter(id => id !== gameId);
    list.unshift(gameId);
    if (list.length > MAX_RECENT) list = list.slice(0, MAX_RECENT);
    writeJSON(RECENT_KEY, list);
  }

  /* ── Reset ── */
  function resetAll() {
    writeJSON(SCORES_KEY, defaultScores());
    writeJSON(RECENT_KEY, []);
  }

  return {
    getScores,
    saveHighScore,
    saveHighScoreKeyed,
    getHighScore,
    incrementStat,
    getRecentlyPlayed,
    markPlayed,
    resetAll,
  };
})();
