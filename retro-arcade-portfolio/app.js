/**
 * Main Application Controller
 * Handles catalog rendering, filtering, Flash-style player, sound FX, and modals
 */
const App = {
  games: [],
  analyses: [],
  characters: [],
  weapons: [],
  currentHeroIndex: 0,
  activeHeroFilter: 'all',
  heroSearchQuery: '',
  expeditionParty: [],
  activeLibSubtab: 'characters',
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
    this.initHeroDiary();
    this.initLibraryUtilities();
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

    // 4. Characters: Load from data/narm_characters.json
    try {
      const resp = await fetch('data/narm_characters.json?t=' + Date.now());
      if (resp.ok) {
        this.characters = await resp.json();
      }
    } catch (e) {
      console.warn('Failed to load narm_characters.json:', e);
      this.characters = [];
    }

    // 5. Weapons: Load from data/weapons.json
    try {
      const resp = await fetch('data/weapons.json?t=' + Date.now());
      if (resp.ok) {
        this.weapons = await resp.json();
      }
    } catch (e) {
      console.warn('Failed to load weapons.json:', e);
      this.weapons = [];
    }

    // 6. Expedition party from localStorage
    try {
      this.expeditionParty = JSON.parse(localStorage.getItem('NARM_EXPEDITION_PARTY') || '[]');
      // Filter out any invalid items
      this.expeditionParty = this.expeditionParty.filter(id => this.characters.some(c => c.id === id));
    } catch (e) {
      this.expeditionParty = [];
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

  // ================= ARCADE LIBRARY & HERO DIARY CONTROLLER =================
  switchLibSubtab(subtabName) {
    this.activeLibSubtab = subtabName;
    document.querySelectorAll('.lib-subnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.subtab === subtabName);
    });
    document.querySelectorAll('.lib-subtab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `lib-subtab-${subtabName}`);
    });
    this.playTone(520, 'sine', 0.04);
  },

  initHeroDiary() {
    // 1. Element filter buttons
    const filterBtns = document.querySelectorAll('#hd-element-filters .hd-filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeHeroFilter = btn.dataset.filter;
        this.currentHeroIndex = 0;
        this.renderHeroRibbon();
        this.renderHeroDiary();
        this.playTone(550, 'triangle', 0.05);
      });
    });

    // 2. Search input
    const searchInput = document.getElementById('hd-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.heroSearchQuery = e.target.value.toLowerCase().trim();
        this.currentHeroIndex = 0;
        this.renderHeroRibbon();
        this.renderHeroDiary();
      });
    }

    // 3. Ribbon navigation arrows
    const ribbonPrev = document.getElementById('hd-ribbon-prev');
    const ribbonNext = document.getElementById('hd-ribbon-next');
    const ribbonTrack = document.getElementById('hd-hero-ribbon');
    if (ribbonPrev && ribbonTrack) {
      ribbonPrev.addEventListener('click', () => {
        ribbonTrack.scrollBy({ left: -180, behavior: 'smooth' });
        this.playTone(450, 'sine', 0.04);
      });
    }
    if (ribbonNext && ribbonTrack) {
      ribbonNext.addEventListener('click', () => {
        ribbonTrack.scrollBy({ left: 180, behavior: 'smooth' });
        this.playTone(450, 'sine', 0.04);
      });
    }

    // 4. Page prev/next buttons
    const pagePrev = document.getElementById('hd-page-prev');
    const pageNext = document.getElementById('hd-page-next');
    if (pagePrev) {
      pagePrev.addEventListener('click', () => this.prevHero());
    }
    if (pageNext) {
      pageNext.addEventListener('click', () => this.nextHero());
    }

    // 5. Party Tray actions
    const clearPartyBtn = document.getElementById('hd-clear-party-btn');
    if (clearPartyBtn) {
      clearPartyBtn.addEventListener('click', () => {
        if (!this.expeditionParty.length) return;
        this.expeditionParty = [];
        localStorage.setItem('NARM_EXPEDITION_PARTY', JSON.stringify([]));
        this.renderHeroDiary();
        this.renderPartyTray();
        this.playTone(380, 'sine', 0.08);
      });
    }

    const playPartyBtn = document.getElementById('hd-play-party-btn');
    if (playPartyBtn) {
      playPartyBtn.addEventListener('click', () => {
        this.switchTab('games');
        this.openGamePlayer('narm-wars');
        this.playTone(720, 'square', 0.1);
      });
    }

    // 6. Keyboard arrows for Hero Diary page turns
    window.addEventListener('keydown', (e) => {
      if (this.activeTab === 'analyses' && this.activeLibSubtab === 'characters') {
        if (e.key === 'ArrowLeft') {
          this.prevHero();
        } else if (e.key === 'ArrowRight') {
          this.nextHero();
        }
      }
    });

    // Initial render
    this.renderHeroRibbon();
    this.renderHeroDiary();
    this.renderPartyTray();
  },

  getFilteredHeroes() {
    if (!this.characters.length) return [];
    return this.characters.filter(hero => {
      // Element / faction filter
      if (this.activeHeroFilter !== 'all') {
        if (this.activeHeroFilter === 'player') {
          if (hero.faction !== 'player') return false;
        } else if (this.activeHeroFilter === 'enemy') {
          if (hero.faction !== 'enemy') return false;
        } else {
          if (hero.element !== this.activeHeroFilter) return false;
        }
      }
      // Search filter
      if (this.heroSearchQuery) {
        const q = this.heroSearchQuery;
        const matchName = (hero.name || '').toLowerCase().includes(q);
        const matchFull = (hero.fullName || '').toLowerCase().includes(q);
        const matchRole = (hero.role || '').toLowerCase().includes(q);
        const matchElem = (hero.element || '').toLowerCase().includes(q);
        if (!matchName && !matchFull && !matchRole && !matchElem) return false;
      }
      return true;
    });
  },

  getElementTheme(elem) {
    const e = (elem || '').toUpperCase();
    switch (e) {
      case 'FIRE':
        return {
          bgImage: 'assets/hero-diary/hero_diary_fire.jpg',
          color: '#ff5500',
          glow: 'rgba(255, 85, 0, 0.55)',
          label: '🔥 FIRE'
        };
      case 'WATER':
        return {
          bgImage: 'assets/hero-diary/hero_diary_water.jpg',
          color: '#00bfff',
          glow: 'rgba(0, 191, 255, 0.55)',
          label: '💧 WATER'
        };
      case 'EARTH':
        return {
          bgImage: 'assets/hero-diary/hero_diary_earth.jpg',
          color: '#22c55e',
          glow: 'rgba(34, 197, 94, 0.55)',
          label: '🌿 EARTH'
        };
      case 'LIGHT':
        return {
          bgImage: 'assets/hero-diary/hero_diary_light.jpg',
          color: '#ffe600',
          glow: 'rgba(255, 230, 0, 0.55)',
          label: '✨ LIGHT'
        };
      case 'DARK':
      default:
        return {
          bgImage: 'assets/hero-diary/hero_diary_dark.jpg',
          color: '#c084fc',
          glow: 'rgba(192, 132, 252, 0.55)',
          label: '🌑 DARK'
        };
    }
  },

  renderHeroRibbon() {
    const track = document.getElementById('hd-hero-ribbon');
    if (!track) return;

    const heroes = this.getFilteredHeroes();
    if (!heroes.length) {
      track.innerHTML = '<span style="color:#64748b; font-family:var(--font-retro); font-size:11px; padding:10px;">No heroes match current filter.</span>';
      return;
    }

    const currentHero = heroes[this.currentHeroIndex] || heroes[0];

    track.innerHTML = heroes.map((h, idx) => {
      const theme = this.getElementTheme(h.element);
      const isActive = currentHero && h.id === currentHero.id;
      const inParty = this.expeditionParty.includes(h.id);
      return `
        <div class="hd-ribbon-card ${isActive ? 'active' : ''}" 
             data-hero-id="${h.id}" 
             style="--ribbon-elem: ${theme.color}; --ribbon-glow: ${theme.glow}">
          <img src="${h.spriteUrl}" alt="${h.name}" class="hd-ribbon-thumb" />
          <div class="hd-ribbon-info">
            <span class="hd-ribbon-name">${h.name} ${inParty ? '⭐' : ''}</span>
            <span class="hd-ribbon-elem">${h.element}</span>
            <span class="hd-ribbon-stars">${'★'.repeat(h.stars)}</span>
          </div>
        </div>
      `;
    }).join('');

    track.querySelectorAll('.hd-ribbon-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.heroId;
        this.selectHero(id);
      });
    });
  },

  renderHeroDiary() {
    const sheet = document.getElementById('hero-diary-sheet');
    const overlay = document.getElementById('hd-sheet-overlay');
    if (!sheet || !overlay) return;

    const heroes = this.getFilteredHeroes();
    if (!heroes.length) {
      sheet.style.backgroundImage = 'none';
      overlay.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:#94a3b8; font-family:var(--font-retro); text-align:center; padding:20px;">
          <h3 style="color:#ffffff; margin-bottom:8px;">NO HEROES FOUND</h3>
          <p>Try resetting the element filter or search bar.</p>
        </div>
      `;
      return;
    }

    // Ensure valid index
    if (this.currentHeroIndex >= heroes.length) {
      this.currentHeroIndex = 0;
    }
    const hero = heroes[this.currentHeroIndex];
    const theme = this.getElementTheme(hero.element);

    // Apply template background & CSS custom properties for element
    sheet.style.backgroundImage = `url('${theme.bgImage}')`;
    sheet.style.setProperty('--elem-color', theme.color);
    sheet.style.setProperty('--elem-glow', theme.glow);

    // Calculate stat bar widths (max: 46.5% width on template)
    const hpRatio = Math.min(1.0, (hero.baseStats.hp || 1000) / 2000);
    const atkRatio = Math.min(1.0, (hero.baseStats.attack || 150) / 350);
    const defRatio = Math.min(1.0, (hero.baseStats.defense || 150) / 250);
    const spdRatio = Math.min(1.0, (hero.baseStats.speed || 150) / 250);

    const inParty = this.expeditionParty.includes(hero.id);
    const currentWeapon = hero.equippedWeapon || hero.defaultWeapon || 'Spada di Legno';

    // Generate 5 slot boxes for the template's bottom right PARTY _/5 indicator
    const slotBoxesHtml = [0, 1, 2, 3, 4].map(idx => {
      const partyHeroId = this.expeditionParty[idx];
      if (partyHeroId) {
        const member = this.characters.find(c => c.id === partyHeroId);
        const memTheme = member ? this.getElementTheme(member.element) : theme;
        return `<div class="hd-field-slot-box active" style="--slot-color: ${memTheme.color};"></div>`;
      }
      return `<div class="hd-field-slot-box"></div>`;
    }).join('');

    overlay.innerHTML = `
      <!-- ID Number -->
      <div class="hd-field-no">${hero.displayNo || '001'}</div>

      <!-- Sprite Frame -->
      <div class="hd-field-sprite">
        <img src="${hero.spriteUrl}" alt="${hero.name}" />
      </div>

      <!-- Name -->
      <div class="hd-field-name" title="${hero.fullName}">${hero.name}</div>

      <!-- Star Rating -->
      <div class="hd-field-stars">
        ${'★'.repeat(hero.stars)}<span style="opacity:0.25;">${'★'.repeat(Math.max(0, 5 - hero.stars))}</span>
      </div>

      <!-- Role -->
      <div class="hd-field-role">${hero.role}</div>

      <!-- Stat Bars & Readouts -->
      <div class="hd-field-stat-bar hd-bar-hp" style="width: calc(46.5% * ${hpRatio});"></div>
      <div class="hd-field-stat-val hd-val-hp">${hero.baseStats.hp.toLocaleString()}</div>

      <div class="hd-field-stat-bar hd-bar-atk" style="width: calc(46.5% * ${atkRatio});"></div>
      <div class="hd-field-stat-val hd-val-atk">${hero.baseStats.attack}</div>

      <div class="hd-field-stat-bar hd-bar-def" style="width: calc(46.5% * ${defRatio});"></div>
      <div class="hd-field-stat-val hd-val-def">${hero.baseStats.defense}</div>

      <div class="hd-field-stat-bar hd-bar-spd" style="width: calc(46.5% * ${spdRatio});"></div>
      <div class="hd-field-stat-val hd-val-spd">${hero.baseStats.speed}</div>

      <!-- Lore -->
      <div class="hd-field-lore" title="${hero.lore}">
        ${hero.lore}
      </div>

      <!-- Burst Skill -->
      <div class="hd-field-burst-name" title="${hero.burst.description || hero.burst.name}">
        ${hero.burst.name}
      </div>
      <div class="hd-field-burst-dmg">x${hero.burst.damageMultiplier}</div>
      <div class="hd-field-burst-gauge">${hero.burst.gaugeCost}G</div>

      <!-- Equipped Weapon -->
      <div class="hd-field-weapon-name" id="hd-current-weapon-name" title="${currentWeapon}">
        ${currentWeapon}
      </div>
      <div class="hd-field-weapon-btn hd-interactive" id="hd-btn-cycle-weapon" title="Click to Change Weapon"></div>

      <!-- Party Action Button -->
      <div class="hd-field-party-btn hd-interactive ${inParty ? 'in-party' : 'not-in-party'}" id="hd-btn-party-action">
        ${inParty ? '✓ IN PARTY [REMOVE -]' : '+ ADD TO PARTY'}
      </div>

      <!-- Party Status Indicator -->
      <div class="hd-field-party-count">PARTY ${this.expeditionParty.length}/5</div>
      <div class="hd-field-party-slots">
        ${slotBoxesHtml}
      </div>
    `;

    // Bind interactive elements inside sheet
    const partyBtn = document.getElementById('hd-btn-party-action');
    if (partyBtn) {
      partyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleParty(hero.id);
      });
    }

    const weaponBtn = document.getElementById('hd-btn-cycle-weapon');
    if (weaponBtn) {
      weaponBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cycleWeapon(hero.id);
      });
    }
  },

  renderPartyTray() {
    const counterText = document.getElementById('hd-party-counter-text');
    if (counterText) {
      counterText.innerText = `ASSEMBLED TEAM (${this.expeditionParty.length} / 5)`;
    }

    const grid = document.getElementById('hd-party-slots-grid');
    if (!grid) return;

    let totalHp = 0;
    let totalAtk = 0;
    const elementsPresent = new Set();

    grid.innerHTML = [0, 1, 2, 3, 4].map(idx => {
      const heroId = this.expeditionParty[idx];
      if (heroId) {
        const hero = this.characters.find(c => c.id === heroId);
        if (hero) {
          totalHp += hero.baseStats.hp || 0;
          totalAtk += hero.baseStats.attack || 0;
          elementsPresent.add(hero.element);
          const theme = this.getElementTheme(hero.element);
          return `
            <div class="hd-party-slot-card filled" style="--slot-elem-color: ${theme.color}">
              <button class="hd-party-slot-remove" data-remove-id="${hero.id}" title="Remove ${hero.name}">×</button>
              <img src="${hero.spriteUrl}" alt="${hero.name}" class="hd-party-slot-sprite" />
              <span class="hd-party-slot-name">${hero.name}</span>
              <span class="hd-party-slot-elem">${hero.element}</span>
            </div>
          `;
        }
      }
      return `
        <div class="hd-party-slot-card">
          <span class="hd-party-slot-empty-label">[ + EMPTY SLOT ]<br><span style="font-size:9px; color:#334155;">Slot ${idx + 1}</span></span>
        </div>
      `;
    }).join('');

    // Bind remove buttons
    grid.querySelectorAll('.hd-party-slot-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const removeId = btn.dataset.removeId;
        this.toggleParty(removeId);
      });
    });

    // Update stats summary
    const summary = document.getElementById('hd-party-stats-summary');
    if (summary) {
      summary.innerHTML = `
        <div>TOTAL HP: <strong>${totalHp.toLocaleString()}</strong></div>
        <div>TOTAL ATK: <strong>${totalAtk.toLocaleString()}</strong></div>
        <div>ELEMENTS COVERED: <strong>${elementsPresent.size} / 5</strong> (${Array.from(elementsPresent).join(', ') || 'None'})</div>
      `;
    }
  },

  selectHero(heroId) {
    const heroes = this.getFilteredHeroes();
    const idx = heroes.findIndex(h => h.id === heroId);
    if (idx !== -1) {
      this.currentHeroIndex = idx;
      this.renderHeroRibbon();
      this.renderHeroDiary();
      this.playTone(580, 'triangle', 0.05);

      // Scroll card into view in ribbon
      const card = document.querySelector(`.hd-ribbon-card[data-hero-id="${heroId}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  },

  prevHero() {
    const heroes = this.getFilteredHeroes();
    if (!heroes.length) return;
    this.currentHeroIndex = (this.currentHeroIndex - 1 + heroes.length) % heroes.length;
    this.renderHeroRibbon();
    this.renderHeroDiary();
    this.playTone(540, 'sine', 0.04);
  },

  nextHero() {
    const heroes = this.getFilteredHeroes();
    if (!heroes.length) return;
    this.currentHeroIndex = (this.currentHeroIndex + 1) % heroes.length;
    this.renderHeroRibbon();
    this.renderHeroDiary();
    this.playTone(600, 'sine', 0.04);
  },

  toggleParty(heroId) {
    const idx = this.expeditionParty.indexOf(heroId);
    if (idx !== -1) {
      // Remove from party
      this.expeditionParty.splice(idx, 1);
      this.playTone(420, 'sine', 0.08);
    } else {
      // Add to party
      if (this.expeditionParty.length >= 5) {
        alert('Your expedition party is full! (Maximum 5 heroes). Remove one first.');
        return;
      }
      this.expeditionParty.push(heroId);
      this.playTone(740, 'triangle', 0.1);
    }

    localStorage.setItem('NARM_EXPEDITION_PARTY', JSON.stringify(this.expeditionParty));
    this.renderHeroRibbon();
    this.renderHeroDiary();
    this.renderPartyTray();
  },

  cycleWeapon(heroId) {
    const hero = this.characters.find(c => c.id === heroId);
    if (!hero) return;

    if (!this.weapons || !this.weapons.length) {
      this.weapons = [
        { name: 'Spada di Legno' },
        { name: 'Lancia di Ferro' },
        { name: 'Arco del Vento' },
        { name: 'Tomo dell\'Ombra' },
        { name: 'Scudo Sacro' },
        { name: 'Stivali Leggeri' }
      ];
    }

    const currentW = hero.equippedWeapon || hero.defaultWeapon || this.weapons[0].name;
    const currentIdx = this.weapons.findIndex(w => w.name === currentW);
    const nextIdx = (currentIdx + 1) % this.weapons.length;
    hero.equippedWeapon = this.weapons[nextIdx].name;

    this.playTone(840, 'square', 0.05);
    this.renderHeroDiary();
  },

  // ================= UTILITY PROGRAMS CONTROLLER =================
  initLibraryUtilities() {
    // 1. Sub-nav pill buttons
    const subnavBtns = document.querySelectorAll('#library-subnav-pills .lib-subnav-btn');
    subnavBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchLibSubtab(btn.dataset.subtab);
      });
    });

    // 2. Elemental Synergy Calculator
    const attackerSelect = document.getElementById('calc-attacker-elem');
    const defenderSelect = document.getElementById('calc-defender-elem');
    if (attackerSelect && defenderSelect) {
      const updateCalc = () => this.calculateElementalSynergy();
      attackerSelect.addEventListener('change', updateCalc);
      defenderSelect.addEventListener('change', updateCalc);
      updateCalc();
    }

    // 3. Copy python extractor code button
    const copyBtn = document.getElementById('btn-copy-extractor-code');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const codeElem = document.getElementById('code-extractor-content');
        if (codeElem) {
          navigator.clipboard.writeText(codeElem.innerText).then(() => {
            copyBtn.innerText = '✓ COPIED!';
            setTimeout(() => { copyBtn.innerText = '📋 COPY CODE'; }, 2000);
            this.playTone(700, 'sine', 0.05);
          });
        }
      });
    }
  },

  calculateElementalSynergy() {
    const attackerSelect = document.getElementById('calc-attacker-elem');
    const defenderSelect = document.getElementById('calc-defender-elem');
    const resultBox = document.getElementById('synergy-calc-result');
    if (!attackerSelect || !defenderSelect || !resultBox) return;

    const atk = attackerSelect.value;
    const def = defenderSelect.value;

    // Pentagonal advantage: Earth -> Water -> Fire -> Light -> Dark -> Earth
    const strongPairs = {
      'EARTH': 'WATER',
      'WATER': 'FIRE',
      'FIRE': 'LIGHT',
      'LIGHT': 'DARK',
      'DARK': 'EARTH'
    };

    if (strongPairs[atk] === def) {
      resultBox.innerHTML = `
        <span style="color:#00ffcc; font-weight:900;">⚡ 1.3x DAMAGE MULTIPLIER [SUPER EFFECTIVE]</span>
        <span style="color:#94a3b8; font-size:11px;">+30% Bonus! ${atk} directly exploits ${def}'s core weakness.</span>
      `;
    } else if (strongPairs[def] === atk) {
      resultBox.innerHTML = `
        <span style="color:#ef4444; font-weight:900;">🛡️ 0.8x DAMAGE MULTIPLIER [RESISTED]</span>
        <span style="color:#94a3b8; font-size:11px;">-20% Penalty! ${def} naturally defends against ${atk}.</span>
      `;
    } else if (atk === def) {
      resultBox.innerHTML = `
        <span style="color:#cbd5e1; font-weight:900;">⚖️ 1.0x DAMAGE MULTIPLIER [SAME ELEMENT]</span>
        <span style="color:#94a3b8; font-size:11px;">Neutral matchup between matching affinities.</span>
      `;
    } else {
      resultBox.innerHTML = `
        <span style="color:#cbd5e1; font-weight:900;">⚖️ 1.0x DAMAGE MULTIPLIER [NEUTRAL]</span>
        <span style="color:#94a3b8; font-size:11px;">Standard engagement without elemental modifier.</span>
      `;
    }
  },

  handleRouting() {
    const hash = window.location.hash.toLowerCase();
    if (hash === '#analytics' || hash === '#lab') {
      this.switchTab('analytics');
    } else if (hash === '#research' || hash === '#papers') {
      this.switchTab('analyses');
      this.switchLibSubtab('research');
    } else if (hash === '#library' || hash === '#compendium') {
      this.switchTab('analyses');
    } else if (hash === '#characters' || hash === '#diary' || hash === '#narm') {
      this.switchTab('analyses');
      this.switchLibSubtab('characters');
    } else if (hash === '#utilities' || hash === '#tools') {
      this.switchTab('analyses');
      this.switchLibSubtab('utilities');
    } else if (hash === '#languages') {
      this.switchTab('languages');
    } else if (hash === '#about' || hash === '#profile') {
      this.openModal('modal-about-me');
    }
  }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
