/**
 * Analytics Dashboard Module
 * Visualizes game telemetry with Chart.js and maintains a live event feed
 */
const Analytics = {
  charts: {},
  maxLogItems: 50,

  init() {
    this.updateStatsCards();
    this.initCharts();
    this.populateInitialLogs();

    // Listen for new telemetry events
    Telemetry.on('session_recorded', (session) => {
      this.handleNewSession(session);
    });

    Telemetry.on('session_start', (data) => {
      this.appendLog(`[LIVE] Session started: ${data.gameId} (${data.language})`, 'cyan');
    });

    Telemetry.on('reset', () => {
      this.updateStatsCards();
      this.updateCharts();
      this.appendLog('[SYSTEM] Telemetry dataset reset to default seed.', 'amber');
    });
  },

  updateStatsCards() {
    const stats = Telemetry.getStats();
    const elPlays = document.getElementById('stat-total-plays');
    const elHours = document.getElementById('stat-total-hours');
    const elDuration = document.getElementById('stat-avg-duration');
    const elTopLang = document.getElementById('stat-top-language');
    const elFpsLead = document.getElementById('stat-lead-fps');
    const elHighScore = document.getElementById('stat-high-score');
    const elLongest = document.getElementById('stat-longest-session');
    const elWinRate = document.getElementById('stat-win-rate');

    if (elPlays) elPlays.innerText = stats.totalSessions.toLocaleString();
    if (elHours) elHours.innerText = stats.totalHours + ' hrs';
    if (elDuration) elDuration.innerText = stats.avgDurationSec + 's';
    if (elTopLang) elTopLang.innerText = stats.topLanguage;

    if (elHighScore) elHighScore.innerText = (stats.highScore || 0).toLocaleString() + ' pts';
    if (elLongest) {
      const mins = Math.floor((stats.longestSessionSec || 0) / 60);
      const secs = (stats.longestSessionSec || 0) % 60;
      elLongest.innerText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    }
    if (elWinRate) elWinRate.innerText = (stats.winRateNarm || 0) + '%';

    // Find highest FPS stack
    let bestFps = 0;
    let bestLang = 'GDScript';
    for (const [lang, fps] of Object.entries(stats.avgFpsByLang)) {
      if (fps > bestFps) {
        bestFps = fps;
        bestLang = lang;
      }
    }
    if (elFpsLead) {
      elFpsLead.innerText = bestFps > 0 ? `${bestLang} (${bestFps} FPS)` : 'GDScript (60 FPS)';
    }
  },

  initCharts() {
    if (typeof Chart === 'undefined') {
      console.warn('Chart.js not loaded yet');
      return;
    }

    // Chart.js global dark theme defaults
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Courier New', monospace";
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.08)';

    this.initLanguageBreakdownChart();
    this.initFpsBenchmarkChart();
    this.initRetentionChart();
    this.initScoreDistributionChart();
    this.initGameBreakdownChart();
    this.initOutcomeBreakdownChart();
  },

  initLanguageBreakdownChart() {
    const canvas = document.getElementById('chart-language-breakdown');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const stats = Telemetry.getStats();
    const labels = Object.keys(stats.languageBreakdown);
    const data = Object.values(stats.languageBreakdown);

    const palette = {
      'Rust': '#f97316',
      'TypeScript': '#00ffcc',
      'Python': '#ff007f',
      'C++': '#3b82f6',
      'Go': '#06b6d4',
      'GDScript': '#a855f7'
    };
    const bgColors = labels.map(l => palette[l] || '#94a3b8');

    this.charts.language = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: bgColors,
          borderWidth: 2,
          borderColor: '#0f172a'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 14, padding: 12 }
          }
        },
        cutout: '65%'
      }
    });
  },

  initFpsBenchmarkChart() {
    const canvas = document.getElementById('chart-fps-benchmark');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const stats = Telemetry.getStats();
    const labels = Object.keys(stats.avgFpsByLang);
    const data = Object.values(stats.avgFpsByLang);

    this.charts.fps = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Average Frame Rate (FPS)',
          data: data,
          backgroundColor: 'rgba(0, 255, 204, 0.75)',
          borderColor: '#00ffcc',
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 45,
            max: 65,
            ticks: { stepSize: 5 }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  },

  initRetentionChart() {
    const canvas = document.getElementById('chart-retention');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const sessions = Telemetry.getSessions();
    const buckets = [0, 30, 60, 90, 120, 180, 240, 300, 360];
    const counts = new Array(buckets.length).fill(0);

    sessions.forEach(s => {
      const d = s.durationSec || 0;
      for (let i = buckets.length - 1; i >= 0; i--) {
        if (d >= buckets[i]) {
          counts[i]++;
        }
      }
    });

    const retentionPct = counts.map(c => Math.round((c / (sessions.length || 1)) * 100));

    this.charts.retention = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['0s', '30s', '1m', '1.5m', '2m', '3m', '4m', '5m', '6m'],
        datasets: [{
          label: 'Player Retention (%)',
          data: retentionPct,
          borderColor: '#ff007f',
          backgroundColor: 'rgba(255, 0, 127, 0.15)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            ticks: { callback: v => v + '%' }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  },

  initScoreDistributionChart() {
    const canvas = document.getElementById('chart-score-dist');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const sessions = Telemetry.getSessions();
    const bins = ['0-500', '500-1.5k', '1.5k-3k', '3k-6k', '6k-10k', '10k+'];
    const counts = [0, 0, 0, 0, 0, 0];

    sessions.forEach(s => {
      const sc = s.score || 0;
      if (sc < 500) counts[0]++;
      else if (sc < 1500) counts[1]++;
      else if (sc < 3000) counts[2]++;
      else if (sc < 6000) counts[3]++;
      else if (sc < 10000) counts[4]++;
      else counts[5]++;
    });

    this.charts.score = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: bins,
        datasets: [{
          label: 'Session Frequency',
          data: counts,
          backgroundColor: 'rgba(249, 115, 22, 0.75)',
          borderColor: '#f97316',
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        }
      }
    });
  },

  initGameBreakdownChart() {
    const canvas = document.getElementById('chart-game-breakdown');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const stats = Telemetry.getStats();
    const gameNames = {
      'narm-wars': 'Narm Wars (Python/WASM)',
      'tree-meteors': 'Tree Meteors (Godot/Web)'
    };
    const labels = Object.keys(stats.gameBreakdown || {}).map(g => gameNames[g] || g);
    const data = Object.values(stats.gameBreakdown || {});

    this.charts.game = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['Narm Wars', 'Tree Meteors'],
        datasets: [{
          label: 'Total Sessions Played',
          data: data.length ? data : [0, 0],
          backgroundColor: ['rgba(14, 148, 121, 0.75)', 'rgba(56, 189, 248, 0.75)', 'rgba(168, 85, 247, 0.75)'],
          borderColor: ['#0e9479', '#38bdf8', '#a855f7'],
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
  },

  initOutcomeBreakdownChart() {
    const canvas = document.getElementById('chart-outcome-breakdown');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const stats = Telemetry.getStats();
    const labels = Object.keys(stats.deathReasonBreakdown || {});
    const data = Object.values(stats.deathReasonBreakdown || {});

    const colors = ['#22c55e', '#ef4444', '#f97316', '#a855f7', '#38bdf8', '#eab308'];

    this.charts.outcome = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['No recorded outcomes yet'],
        datasets: [{
          data: data.length ? data : [1],
          backgroundColor: data.length ? colors.slice(0, data.length) : ['#334155'],
          borderColor: '#0f172a',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 12, padding: 8, font: { size: 10 } }
          }
        },
        cutout: '60%'
      }
    });
  },

  updateCharts() {
    const stats = Telemetry.getStats();

    // 1. Language Chart
    if (this.charts.language) {
      this.charts.language.data.labels = Object.keys(stats.languageBreakdown);
      this.charts.language.data.datasets[0].data = Object.values(stats.languageBreakdown);
      this.charts.language.update();
    }

    // 2. FPS Chart
    if (this.charts.fps) {
      this.charts.fps.data.labels = Object.keys(stats.avgFpsByLang);
      this.charts.fps.data.datasets[0].data = Object.values(stats.avgFpsByLang);
      this.charts.fps.update();
    }

    // 3. Retention Chart
    if (this.charts.retention) {
      const sessions = Telemetry.getSessions();
      const buckets = [0, 30, 60, 90, 120, 180, 240, 300, 360];
      const counts = new Array(buckets.length).fill(0);
      sessions.forEach(s => {
        const d = s.durationSec || 0;
        for (let i = buckets.length - 1; i >= 0; i--) {
          if (d >= buckets[i]) counts[i]++;
        }
      });
      this.charts.retention.data.datasets[0].data = counts.map(c => Math.round((c / (sessions.length || 1)) * 100));
      this.charts.retention.update();
    }

    // 4. Score Chart
    if (this.charts.score) {
      const sessions = Telemetry.getSessions();
      const counts = [0, 0, 0, 0, 0, 0];
      sessions.forEach(s => {
        const sc = s.score || 0;
        if (sc < 500) counts[0]++;
        else if (sc < 1500) counts[1]++;
        else if (sc < 3000) counts[2]++;
        else if (sc < 6000) counts[3]++;
        else if (sc < 10000) counts[4]++;
        else counts[5]++;
      });
      this.charts.score.data.datasets[0].data = counts;
      this.charts.score.update();
    }

    // 5. Game Breakdown Chart
    if (this.charts.game) {
      const gameNames = {
        'narm-wars': 'Narm Wars (Python/WASM)',
        'tree-meteors': 'Tree Meteors (Godot/Web)'
      };
      const gLabels = Object.keys(stats.gameBreakdown || {}).map(g => gameNames[g] || g);
      const gData = Object.values(stats.gameBreakdown || {});
      if (gLabels.length) {
        this.charts.game.data.labels = gLabels;
        this.charts.game.data.datasets[0].data = gData;
        this.charts.game.update();
      }
    }

    // 6. Outcome Breakdown Chart
    if (this.charts.outcome) {
      const oLabels = Object.keys(stats.deathReasonBreakdown || {});
      const oData = Object.values(stats.deathReasonBreakdown || {});
      if (oLabels.length) {
        const colors = ['#22c55e', '#ef4444', '#f97316', '#a855f7', '#38bdf8', '#eab308'];
        this.charts.outcome.data.labels = oLabels;
        this.charts.outcome.data.datasets[0].data = oData;
        this.charts.outcome.data.datasets[0].backgroundColor = colors.slice(0, oData.length);
        this.charts.outcome.update();
      }
    }
  },

  handleNewSession(session) {
    this.updateStatsCards();
    this.updateCharts();

    const timeStr = new Date(session.timestamp).toLocaleTimeString();
    const msg = `[${timeStr}] SESSION_END: ${session.gameId} | Lang: ${session.language} | Score: ${session.score} | Dur: ${session.durationSec}s | FPS: ${session.fpsAvg} | Cause: ${session.deathReason}`;
    this.appendLog(msg, 'green');
  },

  populateInitialLogs() {
    const sessions = Telemetry.getSessions().slice(0, 15);
    if (!sessions.length) {
      this.appendLog('[SYSTEM] Telemetry ingestion bus online. Ready for live gameplay sessions.', 'cyan');
      this.appendLog('[SYSTEM] Play Tree Meteors to record live survival and FPS telemetry.', 'dim');
      return;
    }
    sessions.reverse().forEach(s => {
      const timeStr = new Date(s.timestamp).toLocaleTimeString();
      const msg = `[${timeStr}] INGESTED: ${s.gameId} (${s.language}) | Score: ${s.score} | ${s.durationSec}s | FPS: ${s.fpsAvg}`;
      this.appendLog(msg, 'dim');
    });
  },

  appendLog(text, color = 'dim') {
    const logContainer = document.getElementById('telemetry-terminal-log');
    if (!logContainer) return;

    const row = document.createElement('div');
    row.className = `log-row log-${color}`;
    row.innerText = text;

    logContainer.prepend(row);

    // Trim excess
    while (logContainer.children.length > this.maxLogItems) {
      logContainer.removeChild(logContainer.lastChild);
    }
  },

  copyPandasSnippet() {
    const code = `import pandas as pd
import json

# Load telemetry dataset
with open('data/sample_telemetry.json') as f:
    records = json.load(f)

df = pd.DataFrame(records)

# 1. Performance benchmark across programming languages
lang_benchmarks = df.groupby('language').agg(
    total_plays=('sessionId', 'count'),
    mean_duration_sec=('durationSec', 'mean'),
    median_score=('score', 'median'),
    mean_fps=('fpsAvg', 'mean'),
    min_fps_1pct=('fpsMin', 'quantile', 0.01)
).reset_index()

print("=== PROGRAMMING LANGUAGE PERFORMANCE TELEMETRY ===")
print(lang_benchmarks.sort_values(by='total_plays', ascending=False))
`;
    navigator.clipboard.writeText(code).then(() => {
      alert('Python / Pandas Analysis snippet copied to clipboard!');
    }).catch(() => {
      prompt('Copy this Python analysis snippet:', code);
    });
  }
};
