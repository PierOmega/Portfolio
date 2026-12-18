/**
 * Arcade Telemetry Hub
 * Handles game session events, persistence, export, and API synchronization
 */
const Telemetry = {
  STORAGE_KEY: 'ARCADE_TELEMETRY_SESSIONS',
  RESET_KEY: 'ARCADE_TELEMETRY_RESET_V2',
  listeners: [],
  sessions: [],

  async init() {
    // 0. Clean reset old placeholder cache if needed
    if (localStorage.getItem(this.RESET_KEY) !== 'true') {
      localStorage.removeItem(this.STORAGE_KEY);
      localStorage.removeItem('ARCADE_GAMES_CATALOG');
      localStorage.removeItem('ARCADE_ANALYSES_CATALOG');
      localStorage.setItem(this.RESET_KEY, 'true');
    }

    // 1. Try to load from localStorage
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      try {
        this.sessions = JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse cached telemetry:', e);
        this.sessions = [];
      }
    } else {
      this.sessions = [];
    }

    // 2. Listen to incoming messages from game iframes
    window.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || data.type !== 'ARCADE_TELEMETRY_EVENT') return;

      if (data.event === 'SESSION_START') {
        if (window.App) window.App.currentSessionRecorded = false;
        this.emit('session_start', data);
      } else if (data.event === 'SESSION_END') {
        this.recordSession(data);
      }
    });

    console.log(`[Telemetry] Initialized with ${this.sessions.length} live sessions.`);
  },

  recordSession(payload) {
    const session = {
      sessionId: 'sess_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      gameId: payload.gameId || 'custom-game',
      language: payload.language || 'Unknown',
      framework: payload.framework || 'HTML5',
      timestamp: payload.timestamp || new Date().toISOString(),
      durationSec: payload.durationSec || 1,
      deathReason: payload.deathReason || 'Session Finished',
      browser: this.detectBrowser(),
      device: this.detectDevice()
    };

    // Prepend to sessions
    this.sessions.unshift(session);
    this.saveLocal();

    // Increment play count on game if present in app state
    if (window.App && typeof window.App.incrementPlayCount === 'function') {
      window.App.incrementPlayCount(session.gameId);
      if (window.App.currentGame && window.App.currentGame.id === session.gameId) {
        window.App.currentSessionRecorded = true;
      }
    }

    // Try sending to backend server if online
    this.syncToServer(session);

    // Notify listeners (live feed, charts, etc.)
    this.emit('session_recorded', session);
  },

  async syncToServer(session) {
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    const endpoint =
      window.ARCADE_TELEMETRY_ENDPOINT || (isLocalHost ? '/api/telemetry' : '');
    if (!endpoint) return;

    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session)
      });
    } catch (e) {
      // Backend not running or static mode - fine, saved in localStorage
    }
  },

  saveLocal() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.sessions));
    } catch (e) {
      console.warn('LocalStorage quota reached, pruning older records');
      if (this.sessions.length > 2000) {
        this.sessions = this.sessions.slice(0, 2000);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.sessions));
      }
    }
  },

  getSessions() {
    return this.sessions;
  },

  getStats() {
    const totalSessions = this.sessions.length;
    let totalSeconds = 0;
    const langCounts = {};
    const gameCounts = {};
    const deathCounts = {};
    const outcomesByGame = {
      'tree-meteors': {},
      'narm-wars': {},
      'gladiators-arena': {},
      'cyber-cipher': {},
      'elaras-quest': {},
      'elemental-tactics': {}
    };
    let longestSec = 0;
    let narmWins = 0;
    let narmTotal = 0;

    const treeRuns = [];

    for (const s of this.sessions) {
      const dur = (s.durationSec || 0);
      totalSeconds += dur;
      if (dur > longestSec) longestSec = dur;

      const l = s.language || 'Unknown';
      langCounts[l] = (langCounts[l] || 0) + 1;

      const g = s.gameId || 'custom-game';
      gameCounts[g] = (gameCounts[g] || 0) + 1;

      const dr = s.deathReason || 'Session Finished';
      deathCounts[dr] = (deathCounts[dr] || 0) + 1;

      if (!outcomesByGame[g]) outcomesByGame[g] = {};
      outcomesByGame[g][dr] = (outcomesByGame[g][dr] || 0) + 1;

      if (g === 'tree-meteors') {
        treeRuns.push({
          durationSec: dur,
          deathReason: dr,
          timestamp: s.timestamp
        });
      }

      if (g === 'narm-wars') {
        narmTotal++;
        const drLower = dr.toLowerCase();
        if (drLower.includes('citadel') || drLower.includes('destroyed!') || drLower.includes('vittoria') || drLower.includes('win')) {
          narmWins++;
        }
      }
    }

    // Sort Tree Meteors runs descending by survival duration
    treeRuns.sort((a, b) => b.durationSec - a.durationSec);
    const treeMeteorsTop5 = treeRuns.slice(0, 5);
    const treeBestSurvival = treeRuns.length > 0 ? treeRuns[0].durationSec : 180;

    let topLang = 'None';
    let maxPlays = 0;
    for (const [l, count] of Object.entries(langCounts)) {
      if (count > maxPlays) {
        maxPlays = count;
        topLang = l;
      }
    }

    const winRate = narmTotal > 0 ? Math.round((narmWins / narmTotal) * 100) : 0;

    return {
      totalSessions,
      totalHours: Math.round((totalSeconds / 3600) * 10) / 10,
      avgDurationSec: totalSessions > 0 ? Math.round(totalSeconds / totalSessions) : 0,
      longestSessionSec: longestSec,
      treeMeteorsTop5,
      treeBestSurvival,
      winRateNarm: winRate,
      topLanguage: topLang,
      languageBreakdown: langCounts,
      gameBreakdown: gameCounts,
      deathReasonBreakdown: deathCounts,
      outcomesByGame
    };
  },

  exportCSV() {
    if (!this.sessions.length) return '';
    const headers = ['sessionId', 'gameId', 'language', 'framework', 'timestamp', 'durationSec', 'deathReason', 'browser', 'device'];
    const rows = this.sessions.map(s => [
      s.sessionId,
      s.gameId,
      s.language,
      s.framework,
      s.timestamp,
      s.durationSec,
      `"${(s.deathReason || '').replace(/"/g, '""')}"`,
      s.browser,
      s.device
    ].join(','));
    return [headers.join(','), ...rows].join('\n');
  },

  downloadCSV() {
    const csv = this.exportCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `arcade_telemetry_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  downloadJSON() {
    const json = JSON.stringify(this.sessions, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `arcade_telemetry_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  resetData() {
    localStorage.removeItem(this.STORAGE_KEY);
    this.sessions = [];
    this.init();
    this.emit('reset', {});
  },

  on(eventName, callback) {
    this.listeners.push({ eventName, callback });
  },

  emit(eventName, data) {
    for (const l of this.listeners) {
      if (l.eventName === eventName) {
        try { l.callback(data); } catch(e) { console.error(e); }
      }
    }
  },

  detectBrowser() {
    const ua = navigator.userAgent;
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Edg')) return 'Edge';
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Safari')) return 'Safari';
    return 'Browser';
  },

  detectDevice() {
    const width = window.innerWidth;
    if (width < 768) return 'Mobile';
    if (width < 1024) return 'Tablet';
    return 'Desktop';
  }
};
