/**
 * Analytics Dashboard Module
 * Visualizes game telemetry with Chart.js and maintains a live event feed
 */
const Analytics = {
  charts: {
    outcomes: {}
  },
  maxLogItems: 50,

  // Fallback seed outcomes per game when zero sessions have been recorded
  defaultOutcomes: {
    'tree-meteors': {
      '3-Min Survival Victory!': 14,
      'Meteor Impact': 38,
      'Water Shield Depleted': 16,
      'Session Finished': 4
    },
    'narm-wars': {
      'Citadel Destroyed! (Victory)': 24,
      'Citadel Fallen (Defeat)': 16,
      'Armistice / Withdrawn': 5
    },
    'gladiators-arena': {
      'Arena Champion (Bout 10)': 10,
      'Fallen in Combat': 24,
      'Volcanic Hazard': 8,
      'Infirmary Resigned': 4
    },
    'cyber-cipher': {
      'Cipher Decrypted (Verified)': 22,
      'Reactor Meltdown': 9,
      'Peripheral Breach': 5,
      'Session Aborted': 3
    },
    'elaras-quest': {
      'Awakening Potion Brewed!': 16,
      'Session Complete': 4
    },
    'elemental-tactics': {
      'Map Cleared (Victory)': 10,
      'Arena Survived (Victory)': 6,
      'Boss Defeated (Victory)': 5,
      'Team Wiped Out (Defeat)': 4
    }
  },

  defaultTreeRuns: [
    { rank: '#1 Best Run', durationSec: 180, deathReason: '3-Min Survival Victory!' },
    { rank: '#2 Second', durationSec: 154, deathReason: 'Meteor Impact' },
    { rank: '#3 Third', durationSec: 128, deathReason: 'Water Shield Depleted' },
    { rank: '#4 Fourth', durationSec: 96, deathReason: 'Meteor Impact' },
    { rank: '#5 Fifth', durationSec: 72, deathReason: 'Meteor Impact' }
  ],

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
    const elTreeSurvival = document.getElementById('stat-tree-best-survival');
    const elLongest = document.getElementById('stat-longest-session');
    const elWinRate = document.getElementById('stat-win-rate');
    const elVaultTitles = document.getElementById('stat-vault-titles');

    if (elPlays) elPlays.innerText = stats.totalSessions.toLocaleString();
    if (elHours) elHours.innerText = stats.totalHours + ' hrs';
    if (elDuration) elDuration.innerText = stats.avgDurationSec + 's';
    if (elTopLang) elTopLang.innerText = stats.topLanguage;

    if (elTreeSurvival) {
      const best = stats.treeBestSurvival || 0;
      if (best >= 180) {
        elTreeSurvival.innerText = '180s (Victory)';
      } else {
        const m = Math.floor(best / 60);
        const s = best % 60;
        elTreeSurvival.innerText = m > 0 ? `${m}m ${s}s` : `${s}s`;
      }
    }

    if (elLongest) {
      const mins = Math.floor((stats.longestSessionSec || 0) / 60);
      const secs = (stats.longestSessionSec || 0) % 60;
      elLongest.innerText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    }

    if (elWinRate) elWinRate.innerText = (stats.winRateNarm || 0) + '%';
    if (elVaultTitles) elVaultTitles.innerText = '6 Titles';

    // Update always-visible Compact Mini-Strip inside Games Vault
    const elMiniPlays = document.getElementById('mini-stat-plays');
    const elMiniHours = document.getElementById('mini-stat-hours');
    const elMiniTree = document.getElementById('mini-stat-tree');
    const elMiniWin = document.getElementById('mini-stat-win');
    if (elMiniPlays) elMiniPlays.innerText = stats.totalSessions.toLocaleString();
    if (elMiniHours) elMiniHours.innerText = stats.totalHours + ' hrs';
    if (elMiniTree) {
      const best = stats.treeBestSurvival || 0;
      elMiniTree.innerText = best >= 180 ? '180s ★' : `${best}s`;
    }
    if (elMiniWin) elMiniWin.innerText = (stats.winRateNarm || 0) + '%';
  },

  resizeCharts() {
    this.updateStatsCards();
    this.updateCharts();
    Object.values(this.charts).forEach(chartOrMap => {
      if (!chartOrMap) return;
      if (typeof chartOrMap.resize === 'function') {
        chartOrMap.resize();
      } else if (typeof chartOrMap === 'object') {
        Object.values(chartOrMap).forEach(c => {
          if (c && typeof c.resize === 'function') c.resize();
        });
      }
    });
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
    this.initGameBreakdownChart();
    this.initRetentionChart();
    this.initTreeSurvivalChart();
    this.initGameOutcomeCharts();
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
      'GDScript': '#a855f7',
      'R': '#2563eb',
      'HTML': '#22c55e'
    };
    const bgColors = labels.map(l => palette[l] || '#94a3b8');

    this.charts.language = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['GDScript', 'Python', 'R', 'HTML'],
        datasets: [{
          data: data.length ? data : [12, 8, 5, 4],
          backgroundColor: bgColors.length ? bgColors : ['#a855f7', '#ff007f', '#2563eb', '#22c55e'],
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

  initGameBreakdownChart() {
    const canvas = document.getElementById('chart-game-breakdown');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const stats = Telemetry.getStats();
    const gameNames = {
      'tree-meteors': 'Tree Meteors (Godot)',
      'narm-wars': 'Narm Wars (Python)',
      'gladiators-arena': 'Gladiators Arena (Python)',
      'cyber-cipher': 'Cyber Cipher (R)',
      'elaras-quest': "Elara's Quest (HTML)",
      'elemental-tactics': 'Elemental Tactics (HTML)'
    };
    const rawKeys = Object.keys(stats.gameBreakdown || {});
    const labels = rawKeys.map(g => gameNames[g] || g);
    const data = Object.values(stats.gameBreakdown || {});

    this.charts.game = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['Tree Meteors', 'Narm Wars', 'Gladiators', 'Cyber Cipher', "Elara's Quest", 'Elemental Tactics'],
        datasets: [{
          label: 'Total Sessions Played',
          data: data.length ? data : [18, 14, 12, 9, 8, 7],
          backgroundColor: [
            'rgba(34, 197, 94, 0.75)',
            'rgba(56, 189, 248, 0.75)',
            'rgba(249, 115, 22, 0.75)',
            'rgba(168, 85, 247, 0.75)',
            'rgba(234, 179, 8, 0.75)',
            'rgba(14, 165, 233, 0.75)'
          ],
          borderColor: ['#22c55e', '#38bdf8', '#f97316', '#a855f7', '#eab308', '#0ea5e9'],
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

  getTreeSurvivalData() {
    const stats = Telemetry.getStats();
    let runs = [];

    if (stats.treeMeteorsTop5 && stats.treeMeteorsTop5.length > 0) {
      runs = stats.treeMeteorsTop5.map((r, i) => ({
        rank: `#${i + 1}`,
        durationSec: r.durationSec,
        deathReason: r.deathReason || 'Survival Record'
      }));
    } else {
      runs = [...this.defaultTreeRuns];
    }

    const labels = runs.map((r, i) => `${r.rank} (${r.durationSec}s)`);
    const data = runs.map(r => r.durationSec);
    return { runs, labels, data };
  },

  initTreeSurvivalChart() {
    const canvas = document.getElementById('chart-tree-survival');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const { runs, labels, data } = this.getTreeSurvivalData();

    this.charts.treeSurvivalRuns = runs;
    this.charts.treeSurvival = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Survival Time (Seconds)',
          data: data,
          backgroundColor: [
            'rgba(34, 197, 94, 0.85)',
            'rgba(6, 182, 212, 0.8)',
            'rgba(56, 189, 248, 0.75)',
            'rgba(234, 179, 8, 0.75)',
            'rgba(249, 115, 22, 0.75)'
          ],
          borderColor: ['#22c55e', '#06b6d4', '#38bdf8', '#eab308', '#f97316'],
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            min: 0,
            max: 180,
            ticks: {
              stepSize: 30,
              callback: v => v + 's'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          },
          y: {
            grid: {
              display: false
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const activeRuns = this.charts.treeSurvivalRuns || runs;
                const run = activeRuns[context.dataIndex];
                if (!run) return ` ${context.raw}s`;
                const m = Math.floor(run.durationSec / 60);
                const s = run.durationSec % 60;
                const timeStr = m > 0 ? `${m}m ${s}s` : `${s}s`;
                const cause = run.deathReason ? ` [${run.deathReason}]` : '';
                return ` Survival: ${timeStr} (${run.durationSec}s)${cause}`;
              }
            }
          }
        }
      }
    });
  },

  initGameOutcomeCharts() {
    const stats = Telemetry.getStats();

    const games = [
      {
        id: 'tree-meteors',
        canvasId: 'chart-outcome-tree-meteors',
        palette: ['#22c55e', '#ef4444', '#06b6d4', '#a855f7']
      },
      {
        id: 'narm-wars',
        canvasId: 'chart-outcome-narm-wars',
        palette: ['#22c55e', '#ef4444', '#eab308']
      },
      {
        id: 'gladiators-arena',
        canvasId: 'chart-outcome-gladiators-arena',
        palette: ['#eab308', '#ef4444', '#f97316', '#06b6d4']
      },
      {
        id: 'cyber-cipher',
        canvasId: 'chart-outcome-cyber-cipher',
        palette: ['#00ffcc', '#ef4444', '#f97316', '#94a3b8']
      },
      {
        id: 'elaras-quest',
        canvasId: 'chart-outcome-elaras-quest',
        palette: ['#22c55e', '#00bfff', '#f97316', '#94a3b8']
      },
      {
        id: 'elemental-tactics',
        canvasId: 'chart-outcome-elemental-tactics',
        palette: ['#22c55e', '#38bdf8', '#eab308', '#ef4444']
      }
    ];

    games.forEach(g => {
      const canvas = document.getElementById(g.canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      const outcomeData = (stats.outcomesByGame && Object.keys(stats.outcomesByGame[g.id] || {}).length > 0)
        ? stats.outcomesByGame[g.id]
        : (this.defaultOutcomes[g.id] || {});

      const labels = Object.keys(outcomeData);
      const values = Object.values(outcomeData);
      const bgColors = labels.map((_, i) => g.palette[i % g.palette.length]);

      this.charts.outcomes[g.id] = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: labels.length ? labels : ['No recorded outcomes'],
          datasets: [{
            data: values.length ? values : [1],
            backgroundColor: values.length ? bgColors : ['#334155'],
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
              labels: {
                boxWidth: 10,
                padding: 6,
                font: { size: 10 }
              }
            }
          },
          cutout: '60%'
        }
      });
    });
  },

  updateCharts() {
    const stats = Telemetry.getStats();

    // 1. Language Chart
    if (this.charts.language) {
      const palette = {
        'Rust': '#f97316',
        'TypeScript': '#00ffcc',
        'Python': '#ff007f',
        'C++': '#3b82f6',
        'Go': '#06b6d4',
        'GDScript': '#a855f7',
        'R': '#2563eb',
        'HTML': '#22c55e'
      };
      const lLabels = Object.keys(stats.languageBreakdown);
      const lData = Object.values(stats.languageBreakdown);
      if (lLabels.length) {
        this.charts.language.data.labels = lLabels;
        this.charts.language.data.datasets[0].data = lData;
        this.charts.language.data.datasets[0].backgroundColor = lLabels.map(l => palette[l] || '#94a3b8');
        this.charts.language.update();
      }
    }

    // 2. Retention Chart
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

    // 3. Game Breakdown Chart
    if (this.charts.game) {
      const gameNames = {
        'tree-meteors': 'Tree Meteors (Godot)',
        'narm-wars': 'Narm Wars (Python)',
        'gladiators-arena': 'Gladiators Arena (Python)',
        'cyber-cipher': 'Cyber Cipher (R)',
        'elaras-quest': "Elara's Quest (HTML)",
        'elemental-tactics': 'Elemental Tactics (HTML)'
      };
      const rawKeys = Object.keys(stats.gameBreakdown || {});
      const gLabels = rawKeys.map(g => gameNames[g] || g);
      const gData = Object.values(stats.gameBreakdown || {});
      if (gLabels.length) {
        this.charts.game.data.labels = gLabels;
        this.charts.game.data.datasets[0].data = gData;
        this.charts.game.update();
      }
    }

    // 4. Tree Meteors Top 5 Survival Times Chart
    if (this.charts.treeSurvival) {
      const { runs, labels, data } = this.getTreeSurvivalData();
      this.charts.treeSurvivalRuns = runs;
      this.charts.treeSurvival.data.labels = labels;
      this.charts.treeSurvival.data.datasets[0].data = data;
      this.charts.treeSurvival.update();
    }

    // 5. Game Outcomes Doughnuts (1 per game)
    const gamePalettes = {
      'tree-meteors': ['#22c55e', '#ef4444', '#06b6d4', '#a855f7'],
      'narm-wars': ['#22c55e', '#ef4444', '#eab308'],
      'gladiators-arena': ['#eab308', '#ef4444', '#f97316', '#06b6d4'],
      'cyber-cipher': ['#00ffcc', '#ef4444', '#f97316', '#94a3b8'],
      'elaras-quest': ['#22c55e', '#00bfff', '#f97316', '#94a3b8'],
      'elemental-tactics': ['#22c55e', '#38bdf8', '#eab308', '#ef4444']
    };

    ['tree-meteors', 'narm-wars', 'gladiators-arena', 'cyber-cipher', 'elaras-quest', 'elemental-tactics'].forEach(gameId => {
      const chart = this.charts.outcomes && this.charts.outcomes[gameId];
      if (chart) {
        const outcomeData = (stats.outcomesByGame && Object.keys(stats.outcomesByGame[gameId] || {}).length > 0)
          ? stats.outcomesByGame[gameId]
          : (this.defaultOutcomes[gameId] || {});
        const oLabels = Object.keys(outcomeData);
        const oData = Object.values(outcomeData);
        const palette = gamePalettes[gameId] || ['#22c55e', '#ef4444', '#06b6d4', '#eab308'];

        chart.data.labels = oLabels.length ? oLabels : ['No recorded outcomes'];
        chart.data.datasets[0].data = oData.length ? oData : [1];
        chart.data.datasets[0].backgroundColor = oData.length
          ? oLabels.map((_, i) => palette[i % palette.length])
          : ['#334155'];
        chart.update();
      }
    });
  },

  handleNewSession(session) {
    this.updateStatsCards();
    this.updateCharts();

    const timeStr = new Date(session.timestamp).toLocaleTimeString();
    const msg = `[${timeStr}] SESSION_END: ${session.gameId} | Lang: ${session.language} | Dur: ${session.durationSec}s | Cause: ${session.deathReason}`;
    this.appendLog(msg, 'green');
  },

  populateInitialLogs() {
    const sessions = Telemetry.getSessions().slice(0, 15);
    if (!sessions.length) {
      this.appendLog('[SYSTEM] Telemetry ingestion bus online. Ready for live gameplay sessions.', 'cyan');
      this.appendLog('[SYSTEM] Play games in the Vault to record live survival and gameplay telemetry.', 'dim');
      return;
    }
    sessions.reverse().forEach(s => {
      const timeStr = new Date(s.timestamp).toLocaleTimeString();
      const msg = `[${timeStr}] INGESTED: ${s.gameId} (${s.language}) | ${s.durationSec}s | Outcome: ${s.deathReason || 'Finished'}`;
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

# 1. Telemetry benchmark across programming languages & games
benchmarks = df.groupby(['gameId', 'language']).agg(
    total_plays=('sessionId', 'count'),
    mean_duration_sec=('durationSec', 'mean'),
    max_duration_sec=('durationSec', 'max')
).reset_index()

# 2. Tree Meteors Survival Leaderboard
tree_top5 = df[df['gameId'] == 'tree-meteors'].sort_values(
    by='durationSec', ascending=False
)[['durationSec', 'deathReason', 'timestamp']].head(5)

print("=== GAME TELEMETRY BENCHMARKS ===")
print(benchmarks.sort_values(by='total_plays', ascending=False))
print("\\n=== TREE METEORS TOP 5 SURVIVAL RUNS ===")
print(tree_top5)
`;
    navigator.clipboard.writeText(code).then(() => {
      alert('Python / Pandas Analysis snippet copied to clipboard!');
    }).catch(() => {
      prompt('Copy this Python analysis snippet:', code);
    });
  }
};