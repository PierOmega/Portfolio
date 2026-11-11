/**
 * Upload & Publishing Hub
 * Handles game registration and authoring data analysis reports
 */
const UploadManager = {
  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Game Upload Form
    const gameForm = document.getElementById('upload-game-form');
    if (gameForm) {
      gameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleGameSubmit();
      });
    }

    // Analysis Publish Form
    const analysisForm = document.getElementById('publish-analysis-form');
    if (analysisForm) {
      analysisForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleAnalysisSubmit();
      });
    }
  },

  handleGameSubmit() {
    const title = document.getElementById('new-game-title').value.trim();
    const language = document.getElementById('new-game-language').value;
    const framework = document.getElementById('new-game-framework').value.trim() || 'Custom Engine';
    const genre = document.getElementById('new-game-genre').value;
    const description = document.getElementById('new-game-desc').value.trim();
    const controls = document.getElementById('new-game-controls').value.trim() || 'Standard Keyboard & Mouse controls';
    const github = document.getElementById('new-game-github').value.trim() || '#';
    const path = document.getElementById('new-game-path').value.trim() || 'games/cyber-dodge/index.html';
    const badge = document.getElementById('new-game-badge').value.trim() || 'COMMUNITY';

    if (!title) {
      alert('Please enter a game title.');
      return;
    }

    const id = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');

    const newGame = {
      id: id,
      title: title,
      tagline: `${language} experimental game`,
      language: language,
      framework: framework,
      genre: genre,
      badge: badge,
      rating: 5.0,
      ratingCount: 1,
      plays: 1,
      year: 2026,
      author: 'You (Developer)',
      github: github,
      loc: 1500,
      memoryMb: 24,
      avgFps: 60,
      path: path,
      description: description,
      controls: controls,
      specs: {
        'Language': language,
        'Engine': framework,
        'Source': github,
        'Telemetry': 'Enabled (hooks active)'
      },
      color: this.getLangColor(language),
      icon: '🎮'
    };

    // Save to window.App state
    if (window.App && typeof window.App.addGame === 'function') {
      window.App.addGame(newGame);
    }

    // Try sending to backend if available
    fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newGame)
    }).catch(() => {});

    // Close modal
    window.App.closeModal('modal-upload-game');
    alert(`Success! "${title}" has been added to your Flash Arcade Vault!`);
    document.getElementById('upload-game-form').reset();
  },

  handleAnalysisSubmit() {
    const title = document.getElementById('new-analysis-title').value.trim();
    const subtitle = document.getElementById('new-analysis-subtitle').value.trim();
    const language = document.getElementById('new-analysis-language').value;
    const category = document.getElementById('new-analysis-category').value.trim() || 'Telemetry & Systems';
    const heroStat = document.getElementById('new-analysis-stat').value.trim() || '99.4%';
    const heroStatLabel = document.getElementById('new-analysis-stat-label').value.trim() || 'Empirical Benchmark';
    const abstract = document.getElementById('new-analysis-abstract').value.trim();
    const content = document.getElementById('new-analysis-body').value.trim();

    if (!title || !abstract) {
      alert('Please provide at least a Title and Abstract for your analysis.');
      return;
    }

    const id = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');

    const newArticle = {
      id: id,
      title: title,
      subtitle: subtitle || 'Published telemetry analysis',
      date: new Date().toISOString().split('T')[0],
      author: 'Portfolio Author & Telemetry Lab',
      category: category,
      featuredLanguage: language,
      readTime: '4 min read',
      badge: 'NEW PUBLICATION',
      heroStat: heroStat,
      heroStatLabel: heroStatLabel,
      abstract: abstract,
      metrics: [
        { label: 'Featured Tech', value: language },
        { label: 'Published Date', value: new Date().toLocaleDateString() },
        { label: 'Data Source', value: 'Arcade Telemetry Ingestion' }
      ],
      sections: [
        {
          heading: '1. Empirical Data & Observations',
          content: content || 'Detailed analysis based on collected player telemetry metrics.'
        }
      ],
      tags: [language, 'Telemetry', 'Analysis', category]
    };

    if (window.App && typeof window.App.addAnalysis === 'function') {
      window.App.addAnalysis(newArticle);
    }

    fetch('/api/analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newArticle)
    }).catch(() => {});

    window.App.closeModal('modal-publish-analysis');
    alert(`Published! "${title}" is now live in your Research & Analysis section.`);
    document.getElementById('publish-analysis-form').reset();
  },

  getLangColor(lang) {
    const colors = {
      'Rust': '#f97316',
      'TypeScript': '#00ffcc',
      'Python': '#ff007f',
      'C++': '#3b82f6',
      'Go': '#06b6d4',
      'GDScript': '#a855f7',
      'Lua': '#22c55e',
      'C#': '#ec4899'
    };
    return colors[lang] || '#00ffcc';
  }
};
