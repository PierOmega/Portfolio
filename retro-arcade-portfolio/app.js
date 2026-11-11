/**
 * Main Application Controller
 * Handles catalog rendering, filtering, Flash-style player, sound FX, and modals
 */
const App = {
  games: [],
  analyses: [],
  activeTab: 'games',
  activeLangFilter: 'all',
  activeGenreFilter: 'all',
  searchQuery: '',
  soundEnabled: true,
  audioCtx: null,
  currentGame: null,
  playerTimerInterval: null,
  playerStartTime: null,

  async init() {
    await this.loadInitialData();
    this.bindGlobalEvents();
    this.renderLanguagesBanner();
    this.renderFeaturedGame();
    this.renderGameGrid();
    this.renderAnalysesGrid();
    this.renderLanguagesShowcase();
    this.initSound();

    // Check URL parameters for direct deep linking (e.g. #lab or ?game=cyber-dodge)
    this.handleRouting();

    console.log('[App] Flash Arcade & Telemetry Portal ready.');
  },

  async loadInitialData() {
    // 1. Games: Load from data/games.json (Code is the source of truth)
    try {
      const resp = await fetch('data/games.json?t=' + Date.now());
      if (resp.ok) {
        this.games = await resp.json();
      }
    } catch (e) {
      console.warn('Failed to load games.json:', e);
      this.games = [];
    }

    // 2. Merge persisted play counts & ratings from localStorage
    const savedStats = JSON.parse(localStorage.getItem('ARCADE_GAME_STATS') || '{}');
    this.games.forEach(g => {
      if (savedStats[g.id]) {
        g.plays = savedStats[g.id].plays || g.plays || 0;
        g.rating = savedStats[g.id].rating || g.rating || 5.0;
        g.ratingCount = savedStats[g.id].ratingCount || g.ratingCount || 0;
      }
    });

    // 3. Analyses: Load from data/analyses.json (Code is the source of truth)
    try {
      const resp = await fetch('data/analyses.json?t=' + Date.now());
      if (resp.ok) {
        this.analyses = await resp.json();
      }
    } catch (e) {
      console.warn('Failed to load analyses.json:', e);
      this.analyses = [];
    }
  },

  saveGameStats() {
    const stats = {};
    this.games.forEach(g => {
      stats[g.id] = { plays: g.plays || 0, rating: g.rating || 5.0, ratingCount: g.ratingCount || 0 };
    });
    localStorage.setItem('ARCADE_GAME_STATS', JSON.stringify(stats));
  },

  initSound() {
    const soundToggle = document.getElementById('sound-toggle-btn');
    if (soundToggle) {
      soundToggle.addEventListener('click', () => {
        this.soundEnabled = !this.soundEnabled;
        soundToggle.innerText = this.soundEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';
        soundToggle.classList.toggle('muted', !this.soundEnabled);
        if (this.soundEnabled) this.playTone(660, 'triangle', 0.1);
      });
    }
  },

  renderIcon(icon, alt = '', className = '') {
    if (!icon) return '';
    let src = String(icon).trim();
    if (src.startsWith('retro-arcade-portfolio/')) {
      src = src.replace('retro-arcade-portfolio/', '');
    }
    const isImage = /\.(png|jpe?g|svg|webp|gif|ico)(\?.*)?$/i.test(src) || src.includes('/') || src.startsWith('data:image');
    if (isImage) {
      return `<img src="${src}" alt="${alt}" class="${className}" />`;
    }
    return icon;
  },

  playTone(freq = 440, type = 'sine', dur = 0.08, gain = 0.08) {
    if (!this.soundEnabled) return;
    try {
      if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = this.audioCtx.createOscillator();
      const g = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      g.gain.setValueAtTime(gain, this.audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + dur);
      osc.connect(g);
      g.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + dur);
    } catch(e) {}
  },

  bindGlobalEvents() {
    // Navigation Tabs
    const navButtons = document.querySelectorAll('.nav-tab-btn');
    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.switchTab(tab);
        this.playTone(520, 'sine', 0.05);
      });
    });

    // Language Filter dropdown
    const filterLang = document.getElementById('filter-language');
    if (filterLang) {
      filterLang.addEventListener('change', (e) => {
        this.activeLangFilter = e.target.value;
        this.renderGameGrid();
        this.playTone(480, 'sine', 0.04);
      });
    }

    // Genre Filter dropdown
    const filterGenre = document.getElementById('filter-genre');
    if (filterGenre) {
      filterGenre.addEventListener('change', (e) => {
        this.activeGenreFilter = e.target.value;
        this.renderGameGrid();
        this.playTone(480, 'sine', 0.04);
      });
    }

    // Search input
    const searchInput = document.getElementById('search-games');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase();
        this.renderGameGrid();
      });
    }

    // Sort dropdown
    const sortSelect = document.getElementById('sort-games');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        this.renderGameGrid();
      });
    }

    // About Me Modal trigger
    const btnAbout = document.getElementById('about-btn');
    if (btnAbout) {
      btnAbout.addEventListener('click', () => {
        this.openModal('modal-about-me');
        this.playTone(550, 'triangle', 0.06);
      });
    }

    const brandLogo = document.getElementById('brand-logo-btn');
    if (brandLogo) {
      brandLogo.addEventListener('click', () => {
        this.openModal('modal-about-me');
        this.playTone(550, 'triangle', 0.06);
      });
    }

    // Modal Close buttons
    document.querySelectorAll('.modal-close, .modal-backdrop').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-backdrop') || e.target.classList.contains('modal-close')) {
          const modal = el.closest('.modal');
          if (modal) this.closeModal(modal.id);
        }
      });
    });

    // ESC to close modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeModal = document.querySelector('.modal.active');
        if (activeModal) this.closeModal(activeModal.id);
      }
    });

    // Player Modal Controls
    const btnFullscreen = document.getElementById('player-btn-fullscreen');
    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', () => this.togglePlayerFullscreen());
    }

    const btnRestart = document.getElementById('player-btn-restart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        if (this.currentGame) {
          this.loadGameInPlayer(this.currentGame);
          this.playTone(700, 'triangle', 0.06);
        }
      });
    }

    // Interactive Star Rating inside Player
    const stars = document.querySelectorAll('.player-star');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        const rating = parseInt(star.dataset.val);
        this.rateCurrentGame(rating);
      });
    });
  },

  switchTab(tabName) {
    this.activeTab = tabName;

    // Update active nav button
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Show corresponding section
    document.querySelectorAll('.view-tab-content').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${tabName}`);
    });

    // If analytics, update charts & stats
    if (tabName === 'analytics' && window.Analytics) {
      setTimeout(() => {
        window.Analytics.updateStatsCards();
        window.Analytics.updateCharts();
      }, 50);
    }
  },

  renderLanguagesBanner() {
    const banner = document.getElementById('languages-banner-list');
    if (!banner) return;

    const languages = [
      { name: 'GDScript', icon: '🤖', engine: 'Godot Web', color: '#a855f7' },
      { name: 'Python', icon: '🐍', engine: 'Pygame-CE / WASM', color: '#ff007f' },
      { name: 'Rust', icon: '🦀', engine: 'Bevy / WASM', color: '#f97316' },
      { name: 'TypeScript', icon: '⚡', engine: 'Canvas / WebGL', color: '#00ffcc' },
      { name: 'C++', icon: '⚙️', engine: 'Raylib / Emscripten', color: '#3b82f6' },
      { name: 'Go', icon: '🐹', engine: 'Ebitengine', color: '#06b6d4' }
    ];

    // Only show languages that have active games in the vault
    const activeLanguages = languages.filter(l => this.games.some(g => g.language.toLowerCase() === l.name.toLowerCase()));

    banner.innerHTML = activeLanguages.map(l => `
      <div class="lang-pill" data-lang="${l.name}" style="--lang-color: ${l.color}">
        <span class="lang-pill-icon">${l.icon}</span>
        <div class="lang-pill-info">
          <span class="lang-pill-name">${l.name}</span>
          <span class="lang-pill-engine">${l.engine}</span>
        </div>
      </div>
    `).join('');

    banner.querySelectorAll('.lang-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const lang = pill.dataset.lang;
        this.activeLangFilter = (this.activeLangFilter === lang) ? 'all' : lang;
        const select = document.getElementById('filter-language');
        if (select) select.value = this.activeLangFilter;
        this.renderGameGrid();
        this.switchTab('games');
        this.playTone(550, 'triangle', 0.06);
      });
    });
  },

  renderFeaturedGame() {
    const heroWrap = document.getElementById('featured-hero-container');
    if (!heroWrap || !this.games.length) return;

    // Pick featured game (first or marked featured)
    const featured = this.games.find(g => g.badge === 'FEATURED') || this.games[0];

    heroWrap.innerHTML = `
      <div class="hero-game-card">
        <div class="hero-badge-tag">${featured.badge} // GAME OF THE DAY</div>
        <div class="hero-content">
          <div class="hero-meta-top">
            <span class="hero-lang-badge" style="background: ${featured.color}22; border-color: ${featured.color}; color: ${featured.color}">
              ${this.renderIcon(featured.icon, featured.title, 'inline-icon-img')} ${featured.language} • ${featured.framework}
            </span>
            <span class="hero-stats-badge">⭐ ${featured.rating || 5.0} (${featured.ratingCount || 1} reviews) • 🕹️ ${(featured.plays || 0).toLocaleString()} plays</span>
          </div>
          <h2 class="hero-title">${featured.title}</h2>
          <p class="hero-description">${featured.description}</p>
          <div class="hero-actions">
            <button class="retro-play-btn hero-launch-btn" data-game-id="${featured.id}">
              ▶ PLAY ONLINE
            </button>
            <a href="${featured.github || '#'}" target="_blank" class="retro-btn-outline">
              📦 VIEW SOURCE CODE
            </a>
          </div>
        </div>
        <div class="hero-screen-preview">
          <div class="hero-screen-inner" style="border-color: ${featured.color}">
            <div class="hero-screen-icon">${this.renderIcon(featured.icon, featured.title, 'hero-icon-img')}</div>
            <div class="hero-screen-specs">
              <div>TARGET: ${(featured.specs && featured.specs['Target FPS']) || '60 FPS'}</div>
              <div>LOC: ${featured.loc || 450} LINES</div>
              <div>TELEMETRY: ACTIVE</div>
            </div>
          </div>
        </div>
      </div>
    `;

    heroWrap.querySelector('.hero-launch-btn').addEventListener('click', () => {
      this.openGamePlayer(featured.id);
    });
  },

  renderGameGrid() {
    const grid = document.getElementById('games-grid');
    if (!grid) return;

    let filtered = [...this.games];

    // Filter language
    if (this.activeLangFilter && this.activeLangFilter !== 'all') {
      filtered = filtered.filter(g => g.language.toLowerCase() === this.activeLangFilter.toLowerCase());
    }

    // Filter genre
    if (this.activeGenreFilter && this.activeGenreFilter !== 'all') {
      filtered = filtered.filter(g => g.genre.toLowerCase().includes(this.activeGenreFilter.toLowerCase()));
    }

    // Filter search
    if (this.searchQuery) {
      filtered = filtered.filter(g =>
        g.title.toLowerCase().includes(this.searchQuery) ||
        g.description.toLowerCase().includes(this.searchQuery) ||
        g.language.toLowerCase().includes(this.searchQuery) ||
        g.framework.toLowerCase().includes(this.searchQuery)
      );
    }

    // Sort
    const sortVal = document.getElementById('sort-games')?.value || 'popular';
    if (sortVal === 'popular') filtered.sort((a, b) => b.plays - a.plays);
    else if (sortVal === 'rating') filtered.sort((a, b) => b.rating - a.rating);
    else if (sortVal === 'loc') filtered.sort((a, b) => b.loc - a.loc);
    else if (sortVal === 'newest') filtered.sort((a, b) => b.year - a.year);

    const countEl = document.getElementById('games-count-label');
    if (countEl) countEl.innerText = `${filtered.length} TITLES FOUND`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3>NO GAMES FOUND</h3>
          <p>No titles match the selected filter. Try choosing "All Languages".</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(game => `
      <div class="game-card" data-game-id="${game.id}">
        <div class="game-card-screen" style="--accent-color: ${game.color}">
          <div class="game-card-icon">${this.renderIcon(game.icon, game.title, 'game-card-icon-img')}</div>
          <span class="game-card-badge">${game.badge}</span>
          <div class="game-card-overlay-btn">
            <button class="quick-play-btn">▶ PLAY</button>
          </div>
        </div>
        <div class="game-card-body">
          <div class="game-card-tags">
            <span class="tag-language" style="color: ${game.color}; border-color: ${game.color}66">${game.language}</span>
            <span class="tag-genre">${game.genre}</span>
          </div>
          <h3 class="game-card-title">${game.title}</h3>
          <p class="game-card-tagline">${game.tagline}</p>
          <div class="game-card-meta">
            <span class="game-card-rating">★ ${(game.rating || 5.0).toFixed(1)}</span>
            <span class="game-card-plays">🕹️ ${(game.plays || 0).toLocaleString()}</span>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.game-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.gameId;
        this.openGamePlayer(id);
      });
    });
  },

  renderAnalysesGrid() {
    const list = document.getElementById('analyses-cards-list');
    if (!list) return;

    if (!this.analyses.length) {
      list.innerHTML = `
        <div class="empty-state">
          <h3>NO RESEARCH PAPERS PUBLISHED YET</h3>
          <p>Research papers and benchmark studies are authored directly via code in <code>data/analyses.json</code> as telemetry data is collected.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = this.analyses.map(art => `
      <div class="analysis-card" data-article-id="${art.id}">
        <div class="analysis-card-header">
          <div class="analysis-meta">
            <span class="analysis-badge">${art.badge}</span>
            <span class="analysis-lang-tag">${art.featuredLanguage}</span>
            <span class="analysis-date">${art.date} • ${art.readTime}</span>
          </div>
          <div class="analysis-stat-callout">
            <div class="stat-highlight">${art.heroStat}</div>
            <div class="stat-highlight-label">${art.heroStatLabel}</div>
          </div>
        </div>
        <h3 class="analysis-title">${art.title}</h3>
        <p class="analysis-subtitle">${art.subtitle}</p>
        <p class="analysis-abstract">${art.abstract}</p>
        <div class="analysis-card-footer">
          <div class="analysis-tags">
            ${art.tags.map(t => `<span class="article-tag">#${t}</span>`).join('')}
          </div>
          <button class="read-analysis-btn">READ STUDY & DATA →</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.analysis-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.articleId;
        this.openAnalysisReader(id);
      });
    });
  },

  renderLanguagesShowcase() {
    const showcaseContainer = document.getElementById('languages-grid-showcase');
    if (!showcaseContainer) return;

    const langs = [
      {
        name: 'Rust',
        icon: '🦀',
        focus: 'High-Performance Systems & WASM Game Dev',
        description: 'Compiling deterministic 2D/3D physics loops to wasm32-unknown-unknown. Zero garbage collection pauses, constant 60 FPS pacing, and memory safety.',
        ecosystem: ['Bevy Engine', 'Wasm-Bindgen', 'Web-Sys', 'Rayon'],
        color: '#f97316',
        gamesCount: this.games.filter(g => g.language === 'Rust').length
      },
      {
        name: 'Python',
        icon: '🐍',
        focus: 'Data Science, Telemetry Analysis & Pygame WASM',
        description: 'Analyzing game telemetry datasets with Pandas, NumPy, and statistical modeling. Web deployment of Pygame-CE via Pyodide for rapid experimental puzzle prototyping.',
        ecosystem: ['Pandas', 'NumPy', 'Pygame-CE', 'Matplotlib', 'Pyodide'],
        color: '#ff007f',
        gamesCount: this.games.filter(g => g.language === 'Python').length
      },
      {
        name: 'TypeScript & JavaScript',
        icon: '⚡',
        focus: 'Interactive Web Portals, Canvas 2D & Audio',
        description: 'Crafting responsive user interfaces, real-time telemetry streaming beacons, Web Audio API synthesis, and zero-overhead 60 FPS canvas arcade games.',
        ecosystem: ['TypeScript', 'Canvas 2D API', 'Web Audio API', 'Chart.js'],
        color: '#00ffcc',
        gamesCount: this.games.filter(g => g.language === 'TypeScript').length
      },
      {
        name: 'C & C++',
        icon: '⚙️',
        focus: 'Emscripten Compilation & Low-Level Graphics',
        description: 'Writing low-level DDA raycasters and rasterizers with Raylib and SDL2, compiled via Emscripten with SIMD optimizations.',
        ecosystem: ['C++20', 'Raylib', 'Emscripten', 'Clang/LLVM'],
        color: '#3b82f6',
        gamesCount: this.games.filter(g => g.language === 'C++').length
      },
      {
        name: 'Go (Golang)',
        icon: '🐹',
        focus: 'Procedural Generation & Microservices',
        description: 'Procedural roguelike map generation with cellular automata in Ebitengine, plus concurrency pipelines for telemetry ingestion backends.',
        ecosystem: ['Ebitengine v2', 'syscall/js', 'Goroutines'],
        color: '#06b6d4',
        gamesCount: this.games.filter(g => g.language === 'Go').length
      },
      {
        name: 'GDScript / C# (Godot)',
        icon: '🤖',
        focus: 'Multiplatform Game Engines & Shaders',
        description: 'Interactive puzzle-platformers with custom GLSL shaders and state machines, exported to WebGL2 assembly targets.',
        ecosystem: ['Godot Engine 4', 'GDScript', 'GLSL ES 3.0'],
        color: '#a855f7',
        gamesCount: this.games.filter(g => g.language === 'GDScript').length
      }
    ];

    // Only show languages that have active games
    const activeLangs = langs.filter(l => this.games.some(g => g.language.toLowerCase() === l.name.toLowerCase()));

    showcaseContainer.innerHTML = activeLangs.map(l => `
      <div class="lang-showcase-card" style="--accent-lang: ${l.color}">
        <div class="lang-showcase-header">
          <span class="lang-showcase-icon">${l.icon}</span>
          <div>
            <h3 class="lang-showcase-title">${l.name}</h3>
            <span class="lang-showcase-focus">${l.focus}</span>
          </div>
        </div>
        <p class="lang-showcase-desc">${l.description}</p>
        <div class="lang-showcase-ecosystem">
          <strong>Key Tools:</strong>
          <div class="tag-row">
            ${l.ecosystem.map(e => `<span class="eco-tag">${e}</span>`).join('')}
          </div>
        </div>
        <div class="lang-showcase-action">
          <button class="filter-by-this-lang-btn" data-lang="${l.name}">
            VIEW ${l.name.toUpperCase()} GAMES (${l.gamesCount}) →
          </button>
        </div>
      </div>
    `).join('');

    showcaseContainer.querySelectorAll('.filter-by-this-lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        this.activeLangFilter = lang;
        const select = document.getElementById('filter-language');
        if (select) select.value = lang;
        this.renderGameGrid();
        this.switchTab('games');
        this.playTone(550, 'triangle', 0.06);
      });
    });
  },

  // Game Player Modal Functions
  openGamePlayer(gameId) {
    const game = this.games.find(g => g.id === gameId);
    if (!game) return;

    this.currentGame = game;
    this.currentSessionRecorded = false;
    this.playTone(600, 'square', 0.08);

    // Populate metadata
    document.getElementById('player-game-title').innerText = game.title;
    document.getElementById('player-game-lang-tag').innerText = `${game.language} / ${game.framework}`;
    document.getElementById('player-game-desc').innerText = game.description;
    document.getElementById('player-game-controls').innerText = game.controls;
    document.getElementById('player-github-link').href = game.github || '#';
    document.getElementById('player-plays-counter').innerText = `${(game.plays || 0).toLocaleString()} plays`;

    // Populate Tech Specs
    const specsContainer = document.getElementById('player-tech-specs');
    if (specsContainer && game.specs) {
      specsContainer.innerHTML = Object.entries(game.specs).map(([k, v]) => `
        <div class="spec-row">
          <span class="spec-label">${k}:</span>
          <span class="spec-val">${v}</span>
        </div>
      `).join('');
    }

    this.updateStarsUI(Math.round(game.rating || 5));

    // Show modal
    this.openModal('modal-game-player');

    // Load game inside preloader simulation
    this.loadGameInPlayer(game);
  },

  loadGameInPlayer(game) {
    const preloader = document.getElementById('player-preloader');
    const iframe = document.getElementById('game-iframe');
    const progressBar = document.getElementById('preloader-bar');

    preloader.style.display = 'flex';
    progressBar.style.width = '0%';
    iframe.src = 'about:blank';

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 25) + 15;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setTimeout(() => {
          preloader.style.display = 'none';
          iframe.src = game.path;
          this.startPlayerTimer();
        }, 300);
      }
      progressBar.style.width = progress + '%';
    }, 120);
  },

  startPlayerTimer() {
    if (this.playerTimerInterval) clearInterval(this.playerTimerInterval);
    this.playerStartTime = Date.now();
    const timerEl = document.getElementById('player-hud-timer');

    this.playerTimerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.playerStartTime) / 1000);
      const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const secs = String(elapsed % 60).padStart(2, '0');
      if (timerEl) timerEl.innerText = `${mins}:${secs}`;
    }, 1000);
  },

  stopPlayer() {
    if (this.playerTimerInterval) {
      clearInterval(this.playerTimerInterval);
      this.playerTimerInterval = null;
    }

    if (this.playerStartTime && this.currentGame && !this.currentSessionRecorded) {
      const elapsed = Math.floor((Date.now() - this.playerStartTime) / 1000);
      if (elapsed >= 2 && window.Telemetry) {
        this.currentSessionRecorded = true;
        window.Telemetry.recordSession({
          gameId: this.currentGame.id,
          language: this.currentGame.language,
          framework: this.currentGame.framework,
          durationSec: elapsed,
          score: Math.min(elapsed * 10, 1800),
          fpsAvg: 60.0,
          fpsMin: 58.0,
          deathReason: elapsed >= 180 ? '3-Min Survival Victory!' : 'Session Complete'
        });
      }
    }
    this.playerStartTime = null;

    const iframe = document.getElementById('game-iframe');
    if (iframe) iframe.src = 'about:blank';
  },

  togglePlayerFullscreen() {
    const wrap = document.getElementById('player-screen-wrap');
    if (!document.fullscreenElement) {
      wrap.requestFullscreen().catch(err => {
        alert(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  },

  rateCurrentGame(stars) {
    if (!this.currentGame) return;
    this.playTone(750, 'triangle', 0.1);
    this.currentGame.ratingCount = (this.currentGame.ratingCount || 0) + 1;
    this.currentGame.rating = Number((((this.currentGame.rating * (this.currentGame.ratingCount - 1)) + stars) / this.currentGame.ratingCount).toFixed(2));
    this.updateStarsUI(stars);
    this.saveGameStats();
    this.renderGameGrid();
    this.renderFeaturedGame();

    // Visual confirmation (no browser alert)
    const ratingBar = document.querySelector('.player-rating-bar');
    if (ratingBar) {
      let toast = ratingBar.querySelector('.rating-toast');
      if (!toast) {
        toast = document.createElement('span');
        toast.className = 'rating-toast';
        ratingBar.appendChild(toast);
      }
      toast.textContent = `✓ Rated ${stars} star${stars > 1 ? 's' : ''}!`;
      toast.classList.remove('show');
      void toast.offsetWidth;
      toast.classList.add('show');
    }

    // Update hero stats badge & plays counter
    const playsCounter = document.getElementById('player-plays-counter');
    if (playsCounter) playsCounter.innerText = `${(this.currentGame.plays || 0).toLocaleString()} plays`;
  },

  updateStarsUI(activeCount) {
    const stars = document.querySelectorAll('.player-star');
    stars.forEach(s => {
      const val = parseInt(s.dataset.val);
      s.classList.toggle('active', val <= activeCount);
    });
  },

  incrementPlayCount(gameId) {
    const game = this.games.find(g => g.id === gameId);
    if (game) {
      game.plays = (game.plays || 0) + 1;
      this.saveGameStats();
      this.renderGameGrid();
      this.renderFeaturedGame();
      // Update plays counter in player modal
      const playsCounter = document.getElementById('player-plays-counter');
      if (playsCounter) playsCounter.innerText = `${game.plays.toLocaleString()} plays`;
    }
  },

  // Research Reader Modal
  openAnalysisReader(articleId) {
    const art = this.analyses.find(a => a.id === articleId);
    if (!art) return;

    this.playTone(550, 'sine', 0.08);

    document.getElementById('reader-title').innerText = art.title;
    document.getElementById('reader-subtitle').innerText = art.subtitle;
    document.getElementById('reader-meta').innerText = `Published by ${art.author} on ${art.date} • ${art.readTime} • Focus: ${art.featuredLanguage}`;
    document.getElementById('reader-hero-stat').innerText = art.heroStat;
    document.getElementById('reader-hero-stat-label').innerText = art.heroStatLabel;
    document.getElementById('reader-abstract').innerText = art.abstract;

    // Metrics grid
    const metricsGrid = document.getElementById('reader-metrics-grid');
    if (metricsGrid && art.metrics) {
      metricsGrid.innerHTML = art.metrics.map(m => `
        <div class="reader-metric-box">
          <div class="reader-metric-val">${m.value}</div>
          <div class="reader-metric-lbl">${m.label}</div>
        </div>
      `).join('');
    }

    // Sections
    const sectionsContainer = document.getElementById('reader-sections');
    if (sectionsContainer && art.sections) {
      sectionsContainer.innerHTML = art.sections.map(sec => `
        <div class="reader-section">
          <h3>${sec.heading}</h3>
          <p>${sec.content}</p>
        </div>
      `).join('');
    }

    // Tags
    const tagsContainer = document.getElementById('reader-tags');
    if (tagsContainer && art.tags) {
      tagsContainer.innerHTML = art.tags.map(t => `<span class="article-tag">#${t}</span>`).join('');
    }

    this.openModal('modal-read-analysis');
  },

  // Modal helpers
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      if (modalId === 'modal-game-player') {
        this.stopPlayer();
      }
    }
  },

  addGame(newGame) {
    this.games.unshift(newGame);
    this.saveGameStats();
    this.renderGameGrid();
    this.renderLanguagesBanner();
  },

  addAnalysis(newArticle) {
    this.analyses.unshift(newArticle);
    this.renderAnalysesGrid();
  },

  handleRouting() {
    const hash = window.location.hash.toLowerCase();
    if (hash === '#analytics' || hash === '#lab') {
      this.switchTab('analytics');
    } else if (hash === '#research' || hash === '#papers') {
      this.switchTab('analyses');
    } else if (hash === '#languages') {
      this.switchTab('languages');
    } else if (hash === '#about' || hash === '#profile') {
      this.openModal('modal-about-me');
    }
  }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
