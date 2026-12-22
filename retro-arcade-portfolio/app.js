/**
 * Main Application Controller
 * Handles catalog rendering, filtering, Flash-style player, sound FX, and modals
 */
const App = {
  games: [],
  analyses: [],
  characters: [],
  weapons: [],
  stories: [],
  currentHeroIndex: 0,
  activeHeroFilter: 'all',
  heroSearchQuery: '',
  activeLibSubtab: 'characters',
  activeLibraryFilter: 'all',
  librarySort: 'shelves',
  librarySearchQuery: '',
  currentStoryId: null,
  readerDarkMode: false,
  readerFontScale: 1.0,
  gameStatsExpanded: false,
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
    this.initGameStatsToggle();
    this.renderAnalysesGrid();
    this.renderLanguagesShowcase();
    this.initHeroDiary();
    this.initLibraryUtilities();
    this.initPierLibrary();
    this.initSound();

    // Check URL parameters / hash for direct deep linking
    this.handleRouting();

    console.log('[App] PierGames & Pier\'s Library ready.');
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

    // 6. Stories: Load from data/stories.json (Pier's Library archive)
    try {
      const resp = await fetch('data/stories.json?t=' + Date.now());
      if (resp.ok) {
        this.stories = await resp.json();
      }
    } catch (e) {
      console.warn('Failed to load stories.json:', e);
      this.stories = [];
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
    const updateQuickLangBtns = (val) => {
      document.querySelectorAll('.quick-lang-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.lang.toLowerCase() === val.toLowerCase());
      });
    };
    if (filterLang) {
      filterLang.addEventListener('change', (e) => {
        this.activeLangFilter = e.target.value;
        updateQuickLangBtns(this.activeLangFilter);
        this.renderGameGrid();
        this.playTone(480, 'sine', 0.04);
      });
    }

    // Quick Language Filter buttons
    const quickBtns = document.querySelectorAll('.quick-lang-btn');
    quickBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        this.activeLangFilter = lang;
        if (filterLang) filterLang.value = lang;
        updateQuickLangBtns(lang);
        this.renderGameGrid();
        this.playTone(480, 'sine', 0.04);
      });
    });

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

    const trailerBtn = document.getElementById('trailer-btn');
    if (trailerBtn) {
      trailerBtn.addEventListener('click', () => {
        this.playTone(600, 'triangle', 0.08);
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

    // ESC to close story reader or active modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const storyOverlay = document.getElementById('story-reader-overlay');
        if (storyOverlay && storyOverlay.style.display !== 'none') {
          this.closeStoryReader();
          return;
        }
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
    // Fallback if legacy 'analytics' tab name is passed
    if (tabName === 'analytics') tabName = 'games';
    this.activeTab = tabName;

    // Update active nav button
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Show corresponding section
    document.querySelectorAll('.view-tab-content').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${tabName}`);
    });

    // Show Languages Showcase banner only on Games Vault so Pier's Library feels tranquil & bookish
    const langBanner = document.getElementById('languages-banner-wrap');
    if (langBanner) {
      langBanner.style.display = (tabName === 'games') ? '' : 'none';
    }

    // Apply warm ambient theme when entering Pier's Library
    document.body.classList.toggle('cozy-library-mode', tabName === 'library');

    // Refresh stats mini-strip & charts if Games Vault is opened
    if (tabName === 'games' && window.Analytics) {
      setTimeout(() => {
        window.Analytics.updateStatsCards();
        if (this.gameStatsExpanded) window.Analytics.resizeCharts();
      }, 40);
    }
  },

  initGameStatsToggle() {
    const toggleBtn = document.getElementById('game-stats-toggle');
    if (!toggleBtn) return;
    toggleBtn.addEventListener('click', () => {
      this.toggleGameStats(!this.gameStatsExpanded);
      this.playTone(540, 'triangle', 0.05);
    });
  },

  toggleGameStats(expand) {
    const panel = document.getElementById('game-stats-panel');
    const toggleBtn = document.getElementById('game-stats-toggle');
    const arrow = document.getElementById('stats-arrow');
    const textSpan = toggleBtn ? toggleBtn.querySelector('.stats-toggle-text') : null;
    if (!panel || !toggleBtn) return;

    this.gameStatsExpanded = Boolean(expand);
    panel.style.display = this.gameStatsExpanded ? 'block' : 'none';
    toggleBtn.classList.toggle('expanded', this.gameStatsExpanded);
    toggleBtn.setAttribute('aria-expanded', String(this.gameStatsExpanded));
    if (arrow) arrow.textContent = this.gameStatsExpanded ? '▲' : '▼';
    if (textSpan) textSpan.textContent = this.gameStatsExpanded ? 'HIDE CHARTS & LOG' : 'CHARTS & LIVE LOG';

    if (this.gameStatsExpanded && window.Analytics) {
      setTimeout(() => {
        window.Analytics.resizeCharts();
      }, 40);
    }
  },

  renderLanguagesBanner() {
    const banner = document.getElementById('languages-banner-list');
    if (!banner) return;

    const languages = [
      { name: 'GDScript', icon: '🤖', engine: 'Godot Web', color: '#a855f7' },
      { name: 'Python', icon: '🐍', engine: 'Pygame-CE / WASM', color: '#ff007f' },
      { name: 'R', icon: '📊', engine: 'RStudio / Web', color: '#2563eb' },
      { name: 'HTML', icon: '📜', engine: 'Interactive Fiction', color: '#22c55e' },
      { name: 'Rust', icon: '🦀', engine: 'Bevy / WASM', color: '#f97316' },
      { name: 'TypeScript', icon: '⚡', engine: 'Canvas / WebGL', color: '#00ffcc' },
      { name: 'C++', icon: '⚙️', engine: 'Raylib / Emscripten', color: '#3b82f6' },
      { name: 'Go', icon: '🐹', engine: 'Ebitengine', color: '#06b6d4' }
    ];

    // Only show languages that have active games in the vault (fallback to active quartet)
    const activeLanguages = languages.filter(l => this.games.some(g => g.language.toLowerCase() === l.name.toLowerCase()));
    const displayLanguages = activeLanguages.length > 0 ? activeLanguages : languages.slice(0, 4);

    banner.innerHTML = displayLanguages.map(l => `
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
        document.querySelectorAll('.quick-lang-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.lang.toLowerCase() === this.activeLangFilter.toLowerCase());
        });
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
              <div>STACK: ${featured.framework || 'HTML5'}</div>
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
            <span class="analysis-badge">${this.escapeHtml(art.badge)}</span>
            <span class="analysis-lang-tag">${this.escapeHtml(art.featuredLanguage)}</span>
            <span class="analysis-date">${this.escapeHtml(art.date)} • ${this.escapeHtml(art.readTime)}</span>
          </div>
          <div class="analysis-stat-callout">
            <div class="stat-highlight">${this.escapeHtml(art.heroStat)}</div>
            <div class="stat-highlight-label">${this.escapeHtml(art.heroStatLabel)}</div>
          </div>
        </div>
        <h3 class="analysis-title">${this.escapeHtml(art.title)}</h3>
        <p class="analysis-subtitle">${this.escapeHtml(art.subtitle)}</p>
        <p class="analysis-abstract">${this.escapeHtml(art.abstract)}</p>
        ${(art.dataAttribution || art.jokeDisclaimer) ? `
          <div class="analysis-note-banner">
            ${art.dataAttribution ? `<div><strong>📊 Source:</strong> ${this.escapeHtml(art.dataAttribution)}</div>` : ''}
            ${art.jokeDisclaimer ? `<div><strong>😄 Origin Note:</strong> ${this.escapeHtml(art.jokeDisclaimer)}</div>` : ''}
          </div>
        ` : ''}
        <div class="analysis-card-footer">
          <div class="analysis-tags">
            ${(art.tags || []).map(t => `<span class="article-tag">#${this.escapeHtml(t)}</span>`).join('')}
          </div>
          <div class="analysis-card-actions">
            ${art.pdfUrl ? `<a href="${art.pdfUrl}" target="_blank" rel="noopener noreferrer" class="analysis-pdf-chip" onclick="event.stopPropagation()">📄 OPEN PDF</a>` : ''}
            <button class="read-analysis-btn">READ STUDY & DATA →</button>
          </div>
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
      },
      {
        name: 'R',
        icon: '📊',
        focus: 'Statistical Computing & Terminal Game Ports',
        description: 'Building interactive terminal experiences in RStudio with ANSI-driven visuals, then porting to browser-ready HTML5 with Web Audio synthesis and real-time telemetry.',
        ecosystem: ['R 4.6+', 'RStudio', 'ANSI Terminal', 'Web Audio API'],
        color: '#2563eb',
        gamesCount: this.games.filter(g => g.language === 'R').length
      },
      {
        name: 'HTML',
        icon: '📜',
        focus: 'Interactive Fiction & Story-Driven Web Engines',
        description: 'Crafting branching narrative adventures with pure HTML5, CSS animations, vanilla JavaScript state machines, and custom alchemical visuals.',
        ecosystem: ['HTML5', 'CSS3', 'JavaScript', 'Tailwind CSS'],
        color: '#22c55e',
        gamesCount: this.games.filter(g => g.language === 'HTML').length
      }
    ];

    // Only show languages that have active games
    const activeLangs = langs.filter(l => this.games.some(g => l.name.toLowerCase().includes(g.language.toLowerCase()) || g.language.toLowerCase() === l.name.toLowerCase()));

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
      specsContainer.innerHTML = Object.entries(game.specs)
        .filter(([k]) => !k.toLowerCase().includes('fps'))
        .map(([k, v]) => `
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
          const sep = game.path.includes('?') ? '&' : '?';
          iframe.src = game.path + sep + 't=' + Date.now();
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
    const kickerEl = document.getElementById('reader-hero-stat-kicker');
    if (kickerEl) kickerEl.innerText = art.dataAttribution ? 'DATASET & TIME HORIZON' : 'PRIMARY TELEMETRY FINDING';
    document.getElementById('reader-hero-stat').innerText = art.heroStat;
    document.getElementById('reader-hero-stat-label').innerText = art.heroStatLabel;
    document.getElementById('reader-abstract').innerText = art.abstract;

    // Optional ISTAT / Joke Attribution Box
    const attrBox = document.getElementById('reader-attribution-box');
    if (attrBox) {
      if (art.dataAttribution || art.jokeDisclaimer) {
        attrBox.style.display = 'block';
        attrBox.innerHTML = `
          ${art.dataAttribution ? `<div class="attr-row"><span class="attr-badge">📊 ISTAT DATA &amp; PERSONAL ELABORATION</span><p>${this.escapeHtml(art.dataAttribution)}</p></div>` : ''}
          ${art.jokeDisclaimer ? `<div class="attr-row joke-row"><span class="attr-badge joke-badge">😄 FRIENDLY JOKE DISCLAIMER</span><p>${this.escapeHtml(art.jokeDisclaimer)}</p></div>` : ''}
        `;
      } else {
        attrBox.style.display = 'none';
        attrBox.innerHTML = '';
      }
    }

    // Metrics grid
    const metricsGrid = document.getElementById('reader-metrics-grid');
    if (metricsGrid && art.metrics) {
      metricsGrid.innerHTML = art.metrics.map(m => `
        <div class="reader-metric-box">
          <div class="reader-metric-val">${this.escapeHtml(m.value)}</div>
          <div class="reader-metric-lbl">${this.escapeHtml(m.label)}</div>
        </div>
      `).join('');
    }

    // Sections (with optional inline R ggplot2 figures)
    const sectionsContainer = document.getElementById('reader-sections');
    if (sectionsContainer && art.sections) {
      sectionsContainer.innerHTML = art.sections.map(sec => {
        const figs = [];
        if (sec.image) {
          figs.push({ src: sec.image, caption: sec.caption || '' });
        }
        if (Array.isArray(sec.images)) {
          sec.images.forEach(item => {
            if (typeof item === 'string') figs.push({ src: item, caption: '' });
            else if (item && item.src) figs.push(item);
          });
        }
        const figsHtml = figs.map(f => `
          <figure class="reader-figure">
            <img src="${f.src}" alt="${this.escapeHtml(f.caption || sec.heading)}" loading="lazy">
            ${f.caption ? `<figcaption>${this.escapeHtml(f.caption)}</figcaption>` : ''}
          </figure>
        `).join('');
        return `
          <div class="reader-section">
            <h3>${this.escapeHtml(sec.heading)}</h3>
            <p>${this.escapeHtml(sec.content)}</p>
            ${figsHtml}
          </div>
        `;
      }).join('');
    }

    // Optional Embedded PDF Panel
    const pdfBox = document.getElementById('reader-pdf-box');
    if (pdfBox) {
      if (art.pdfUrl) {
        pdfBox.style.display = 'block';
        pdfBox.innerHTML = `
          <div class="reader-pdf-header">
            <div>
              <span class="reader-pdf-kicker">📄 FULL ORIGINAL STUDY PDF</span>
              <h4>${this.escapeHtml(art.pdfTitle || art.title)}</h4>
            </div>
            <div class="reader-pdf-actions">
              <a href="${art.pdfUrl}" target="_blank" rel="noopener noreferrer" class="retro-btn-outline reader-pdf-btn">↗ Open PDF Tab</a>
              <a href="${art.pdfUrl}" download class="retro-btn-outline reader-pdf-btn">⬇ Download PDF</a>
              ${art.rCodeUrl ? `<a href="${art.rCodeUrl}" download class="retro-btn-outline reader-pdf-btn">📊 Download R Code</a>` : ''}
            </div>
          </div>
          <div class="reader-pdf-frame-wrap">
            <iframe id="reader-pdf-frame" class="reader-pdf-iframe" src="${art.pdfUrl}#view=FitH" title="${this.escapeHtml(art.title)}"></iframe>
          </div>
          <p class="reader-pdf-fallback-note">
            Note: All plots above are also shown inline if your mobile browser prefers downloading PDFs directly.
          </p>
        `;
      } else {
        pdfBox.style.display = 'none';
        pdfBox.innerHTML = '';
      }
    }

    // Optional R Source Code Accordion
    const codeBox = document.getElementById('reader-r-code-box');
    if (codeBox) {
      if (art.rCodeUrl) {
        codeBox.style.display = 'block';
        codeBox.innerHTML = `
          <details class="reader-code-details">
            <summary>📜 Inspect Original R Script (<code>Codice_pop_sole_coppiefigli.r</code> — tidyverse &amp; ggplot2)</summary>
            <div class="reader-code-body">
              <pre id="reader-r-code-pre">Loading R source code...</pre>
            </div>
          </details>
        `;
        fetch(art.rCodeUrl + '?t=' + Date.now())
          .then(r => r.ok ? r.text() : Promise.reject('HTTP ' + r.status))
          .then(codeText => {
            const pre = document.getElementById('reader-r-code-pre');
            if (pre) pre.textContent = codeText;
          })
          .catch(() => {
            const pre = document.getElementById('reader-r-code-pre');
            if (pre) pre.textContent = '# Unable to load R script preview inline. Use "Download R Code" above.';
          });
      } else {
        codeBox.style.display = 'none';
        codeBox.innerHTML = '';
      }
    }

    // Tags
    const tagsContainer = document.getElementById('reader-tags');
    if (tagsContainer && art.tags) {
      tagsContainer.innerHTML = art.tags.map(t => `<span class="article-tag">#${this.escapeHtml(t)}</span>`).join('');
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
      if (modalId === 'modal-read-analysis') {
        const pdfFrame = document.getElementById('reader-pdf-frame');
        if (pdfFrame) pdfFrame.src = 'about:blank';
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

  // ================= HERO DIARY (CHARACTERS OF NARM) =================
  diaryLang: 'en', // Default language: English (supports 'en', 'it', 'fr', 'de')

  getLocalizedText(field) {
    if (!field) return '';
    if (typeof field === 'string') return field;
    if (typeof field === 'object') {
      return field[this.diaryLang] || field['en'] || field['it'] || Object.values(field)[0] || '';
    }
    return String(field);
  },

  setDiaryLanguage(lang) {
    if (!['en', 'it', 'fr', 'de'].includes(lang)) return;
    this.diaryLang = lang;
    const langBtns = document.querySelectorAll('#hd-lang-switcher .hd-lang-btn');
    langBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    this.renderHeroRibbon();
    this.renderHeroDiary();
    this.playTone(600, 'triangle', 0.04);
  },

  initHeroDiary() {
    // 0. Language switcher buttons
    const langBtns = document.querySelectorAll('#hd-lang-switcher .hd-lang-btn');
    langBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.setDiaryLanguage(btn.dataset.lang);
      });
    });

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

    // 5. Keyboard arrows for Hero Diary page turns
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
    this.updateHeroDiaryCounts();
    this.renderHeroRibbon();
    this.renderHeroDiary();
  },

  updateHeroDiaryCounts() {
    const heroes = this.characters || [];
    const totalEl = document.getElementById('hd-total-count');
    if (totalEl) totalEl.innerText = heroes.length;

    const counts = {
      all: heroes.length,
      FIRE: heroes.filter(h => h.element === 'FIRE').length,
      WATER: heroes.filter(h => h.element === 'WATER').length,
      EARTH: heroes.filter(h => h.element === 'EARTH').length,
      LIGHT: heroes.filter(h => h.element === 'LIGHT').length,
      DARK: heroes.filter(h => h.element === 'DARK').length,
      'narm-wars': heroes.filter(h => h.faction === 'player' || h.faction === 'enemy').length,
      gladiator: heroes.filter(h =>
        h.faction === 'gladiator' ||
        (typeof h.lore === 'object' && (h.lore.it?.includes('gladiatori') || h.lore.en?.includes('gladiator'))) ||
        (typeof h.lore === 'string' && h.lore.includes('gladiatori'))
      ).length,
      'elemental-tactics': heroes.filter(h => h.faction === 'tactics').length
    };

    const labels = {
      all: 'ALL',
      FIRE: '🔥 FIRE',
      WATER: '💧 WATER',
      EARTH: '🌿 EARTH',
      LIGHT: '✨ LIGHT',
      DARK: '🌑 DARK',
      'narm-wars': '⚔️ NARM WARS',
      gladiator: '🏟️ ARENA',
      'elemental-tactics': '🛡️ TACTICS'
    };

    document.querySelectorAll('#hd-element-filters .hd-filter-btn').forEach(btn => {
      const f = btn.dataset.filter;
      if (counts[f] !== undefined && labels[f]) {
        btn.innerText = `${labels[f]} (${counts[f]})`;
      }
    });
  },

  getFilteredHeroes() {
    if (!this.characters.length) return [];
    return this.characters.filter(hero => {
      // Element / faction filter
      if (this.activeHeroFilter !== 'all') {
        if (this.activeHeroFilter === 'narm-wars' || this.activeHeroFilter === 'narm') {
          if (hero.faction !== 'player' && hero.faction !== 'enemy') return false;
        } else if (this.activeHeroFilter === 'player') {
          if (hero.faction !== 'player') return false;
        } else if (this.activeHeroFilter === 'enemy') {
          if (hero.faction !== 'enemy') return false;
        } else if (this.activeHeroFilter === 'elemental-tactics' || this.activeHeroFilter === 'tactics') {
          if (hero.faction !== 'tactics') return false;
        } else if (this.activeHeroFilter === 'gladiator' || this.activeHeroFilter === 'arena') {
          const isGlad = hero.faction === 'gladiator' ||
            (typeof hero.lore === 'object' && (hero.lore.it?.includes('gladiatori') || hero.lore.en?.includes('gladiator'))) ||
            (typeof hero.lore === 'string' && hero.lore.includes('gladiatori'));
          if (!isGlad) return false;
        } else {
          if (hero.element !== this.activeHeroFilter) return false;
        }
      }
      // Search filter
      if (this.heroSearchQuery) {
        const q = this.heroSearchQuery;
        const matchName = (hero.name || '').toLowerCase().includes(q);
        const matchFull = (hero.fullName || '').toLowerCase().includes(q);
        const matchRole = this.getLocalizedText(hero.role).toLowerCase().includes(q);
        const matchLore = this.getLocalizedText(hero.lore).toLowerCase().includes(q);
        const matchElem = (hero.element || '').toLowerCase().includes(q);
        if (!matchName && !matchFull && !matchRole && !matchLore && !matchElem) return false;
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

    track.innerHTML = heroes.map((h) => {
      const theme = this.getElementTheme(h.element);
      const isActive = currentHero && h.id === currentHero.id;
      const roleText = this.getLocalizedText(h.role);
      return `
        <div class="hd-ribbon-card ${isActive ? 'active' : ''}" 
             data-hero-id="${h.id}" 
             style="--ribbon-elem: ${theme.color}; --ribbon-glow: ${theme.glow}">
          <img src="${h.spriteUrl}" alt="${h.name}" class="hd-ribbon-thumb" />
          <div class="hd-ribbon-info">
            <span class="hd-ribbon-name">${h.name}</span>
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

    const currentWeapon = hero.equippedWeapon || hero.defaultWeapon || 'Spada di Legno';
    const roleText = this.getLocalizedText(hero.role);
    const loreText = this.getLocalizedText(hero.lore);
    const burstName = this.getLocalizedText(hero.burst?.name);
    const burstDesc = this.getLocalizedText(hero.burst?.description);

    // 5 Stars: precisely filling the outlines on the template
    const starSlotsHtml = [0, 1, 2, 3, 4].map(i => {
      if (i < hero.stars) {
        return `<span class="hd-star-slot filled"><svg viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="#ffe600" stroke="#ffb700" stroke-width="0.8"/></svg></span>`;
      }
      return `<span class="hd-star-slot empty"></span>`;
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

      <!-- Star Rating (Fills the template outline precisely) -->
      <div class="hd-field-stars">
        ${starSlotsHtml}
      </div>

      <!-- Role -->
      <div class="hd-field-role">${roleText}</div>

      <!-- Stat Bars & Readouts -->
      <div class="hd-field-stat-bar hd-bar-hp" style="width: calc(46.5% * ${hpRatio});"></div>
      <div class="hd-field-stat-val hd-val-hp">${hero.baseStats.hp.toLocaleString()}</div>

      <div class="hd-field-stat-bar hd-bar-atk" style="width: calc(46.5% * ${atkRatio});"></div>
      <div class="hd-field-stat-val hd-val-atk">${hero.baseStats.attack}</div>

      <div class="hd-field-stat-bar hd-bar-def" style="width: calc(46.5% * ${defRatio});"></div>
      <div class="hd-field-stat-val hd-val-def">${hero.baseStats.defense}</div>

      <div class="hd-field-stat-bar hd-bar-spd" style="width: calc(46.5% * ${spdRatio});"></div>
      <div class="hd-field-stat-val hd-val-spd">${hero.baseStats.speed}</div>

      <!-- Lore / Description (Aligned with the 4 template ruled lines) -->
      <div class="hd-field-lore" title="${loreText}">
        ${loreText}
      </div>

      <!-- Burst Skill: Values sitting directly on the line under NAME, DMG x, GAUGE -->
      <div class="hd-field-burst-name" title="${burstName}">
        ${burstName}
      </div>
      <div class="hd-field-burst-dmg" title="Damage Multiplier">${hero.burst?.damageMultiplier || 1.0}</div>
      <div class="hd-field-burst-gauge" title="Gauge Cost">${hero.burst?.gaugeCost || 40}</div>

      <!-- Burst Description sitting on the line below -->
      <div class="hd-field-burst-desc" title="${burstDesc}">
        ${burstDesc}
      </div>

      <!-- Equipped Weapon -->
      <div class="hd-field-weapon-name" id="hd-current-weapon-name" title="${currentWeapon}">
        ${currentWeapon}
      </div>
      <div class="hd-field-weapon-btn hd-interactive" id="hd-btn-cycle-weapon" title="Click to Change Weapon"></div>
    `;

    const weaponBtn = document.getElementById('hd-btn-cycle-weapon');
    if (weaponBtn) {
      weaponBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cycleWeapon(hero.id);
      });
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

  // ================= PIER'S LIBRARY CONTROLLER (STORIES & REVIEWS) =================
  formatItalianDate(dateStr, shortMonth = false) {
    if (!dateStr) return '';
    const monthsFull = [
      'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
      'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
    ];
    const monthsShort = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    const year = parts[0];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const monthName = (shortMonth ? monthsShort[monthIdx] : monthsFull[monthIdx]) || parts[1];
    return `${day} ${monthName} ${year}`;
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  initPierLibrary() {
    // 1. Filter pills
    document.querySelectorAll('#library-filter-pills .lib-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#library-filter-pills .lib-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeLibraryFilter = btn.dataset.filter;
        this.renderPierLibrary();
        this.playTone(500, 'sine', 0.04);
      });
    });

    // 2. Sort / view mode dropdown
    const sortSelect = document.getElementById('library-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.librarySort = e.target.value;
        this.renderPierLibrary();
        this.playTone(520, 'sine', 0.04);
      });
    }

    // 3. Search input
    const searchInput = document.getElementById('library-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.librarySearchQuery = e.target.value.toLowerCase().trim();
        this.renderPierLibrary();
      });
    }

    // 4. Story bridges to interactive story game & hero diary
    const launchElara = document.getElementById('lib-launch-elara');
    if (launchElara) {
      launchElara.addEventListener('click', () => {
        this.openGamePlayer('elaras-quest');
      });
    }
    const openDiary = document.getElementById('lib-open-diary');
    if (openDiary) {
      openDiary.addEventListener('click', () => {
        this.switchTab('analyses');
        this.switchLibSubtab('characters');
      });
    }

    // 5. Reader overlay controls
    const closeBtn = document.getElementById('story-reader-close');
    const overlay = document.getElementById('story-reader-overlay');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeStoryReader());
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this.closeStoryReader();
      });
    }

    const themeBtn = document.getElementById('reader-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        this.readerDarkMode = !this.readerDarkMode;
        this.updateReaderAppearance();
        this.playTone(460, 'sine', 0.04);
      });
    }
    const incBtn = document.getElementById('reader-font-inc');
    const decBtn = document.getElementById('reader-font-dec');
    if (incBtn) {
      incBtn.addEventListener('click', () => {
        this.readerFontScale = Math.min(1.35, Number((this.readerFontScale + 0.08).toFixed(2)));
        this.updateReaderAppearance();
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', () => {
        this.readerFontScale = Math.max(0.84, Number((this.readerFontScale - 0.08).toFixed(2)));
        this.updateReaderAppearance();
      });
    }

    this.renderPierLibrary();
  },

  updateReaderAppearance() {
    const panel = document.getElementById('story-reader-panel');
    const themeBtn = document.getElementById('reader-theme-toggle');
    const contentEl = document.getElementById('story-reader-content');
    if (panel) {
      panel.classList.toggle('theme-night', this.readerDarkMode);
      panel.classList.toggle('theme-sepia', !this.readerDarkMode);
    }
    if (themeBtn) {
      themeBtn.textContent = this.readerDarkMode ? '🕯️ Carta Antica' : '🌙 Notte';
    }
    if (contentEl) {
      contentEl.style.fontSize = `${(1.06 * this.readerFontScale).toFixed(3)}rem`;
    }
  },

  getFilteredStories() {
    if (!this.stories || !this.stories.length) return [];
    return this.stories.filter(s => {
      if (this.activeLibraryFilter !== 'all' && s.type !== this.activeLibraryFilter) {
        return false;
      }
      if (this.librarySearchQuery) {
        const q = this.librarySearchQuery;
        const metaStr = s.reviewMeta ? `${s.reviewMeta.bookTitle || ''} ${s.reviewMeta.bookAuthor || ''} ${s.reviewMeta.bookGenre || ''}` : '';
        const haystack = `${s.title} ${s.series || ''} ${s.writtenDate} ${s.excerpt} ${s.content} ${metaStr}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  },

  renderPierLibrary() {
    const container = document.getElementById('library-shelves');
    if (!container) return;

    // Update top counters based on full archive
    const allStories = this.stories || [];
    const serialStories = allStories.filter(s => s.type === 'serial');
    const seriesNames = [...new Set(serialStories.map(s => s.series).filter(Boolean))];
    const standaloneStories = allStories.filter(s => s.type === 'standalone');
    const reviewStories = allStories.filter(s => s.type === 'review');

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('lib-stat-stories', allStories.length);
    setTxt('lib-stat-series', seriesNames.length);
    setTxt('lib-stat-chapters', serialStories.length);
    setTxt('lib-stat-standalones', standaloneStories.length);
    setTxt('lib-stat-reviews', reviewStories.length);
    setTxt('count-all', allStories.length);
    setTxt('count-serial', serialStories.length);
    setTxt('count-standalone', standaloneStories.length);
    setTxt('count-review', reviewStories.length);

    const filtered = this.getFilteredStories();
    setTxt('library-count-label', `${filtered.length} ${filtered.length === 1 ? 'OPERA' : 'OPERE'}`);

    if (!filtered.length) {
      container.innerHTML = `
        <div class="library-empty-state">
          <img src="assets/sections/sec-piers-library.png" alt="" class="library-empty-emblem">
          <h3>Nessuna storia trovata su questo scaffale</h3>
          <p>Prova a cercare un'altra parola chiave o torna a "Tutta la Libreria".</p>
          <button type="button" class="cozy-btn-primary" id="lib-reset-filters"><img src="assets/sections/sec-piers-library.png" alt="" class="section-icon-xs"> Mostra tutte le opere</button>
        </div>
      `;
      const resetBtn = document.getElementById('lib-reset-filters');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.activeLibraryFilter = 'all';
          this.librarySearchQuery = '';
          const si = document.getElementById('library-search');
          if (si) si.value = '';
          document.querySelectorAll('#library-filter-pills .lib-filter-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.filter === 'all');
          });
          this.renderPierLibrary();
        });
      }
      return;
    }

    // Chronological View when user chooses oldest/newest sort OR is actively searching
    if (this.librarySort === 'oldest' || this.librarySort === 'newest') {
      const sorted = [...filtered].sort((a, b) => {
        const cmp = (a.writtenTimestamp || a.writtenDate).localeCompare(b.writtenTimestamp || b.writtenDate);
        if (cmp !== 0) return this.librarySort === 'newest' ? -cmp : cmp;
        return (a.chapter || 0) - (b.chapter || 0);
      });
      container.innerHTML = `
        <div class="shelf-section">
          <div class="shelf-header">
            <h3><img src="assets/sections/sec-piers-library.png" alt="" class="section-icon-md"> ${this.librarySort === 'oldest' ? 'Archivio Cronologico (2017 → 2026)' : 'Dal Più Recente all\'Origine (2026 → 2017)'}</h3>
            <span class="shelf-subtitle">Ordinato fedelmente per data originale di stesura</span>
          </div>
          <div class="story-cards-grid">
            ${sorted.map(s => this.renderStoryCardHtml(s)).join('')}
          </div>
        </div>
      `;
      this.bindStoryCardClicks(container);
      return;
    }

    // Cozy Bookshelf Mode (Grouped by Serialized Novels, Short Stories, Reviews)
    const seriesMetaInfo = {
      'Il terzo dopoguerra': {
        badge: 'SCI-FI POST-APOCALITTICA • 2017',
        coverIcon: '🌆',
        accent: '#c97b42',
        span: 'Giugno – Dicembre 2017',
        blurb: 'Dopo una guerra nucleare globale, tre potenze governano il mondo protette dalle montagne di Tecaridi. Marco, giovane spadaccino ribelle inseguito da Shura, unisce le forze con Sofia e Claris per accendere la ribellione.'
      },
      'La vendetta di Shanna': {
        badge: 'SCI-FI DISTOPICO • ANNO 4739 • 2017–2018',
        coverIcon: '💎',
        accent: '#b4536f',
        span: 'Luglio 2017 – Giugno 2018',
        blurb: 'Nell\'anno 4739, antichi minerali conferiscono poteri sovrumani. Dopo la tragica morte di Alan per mano del Dipartimento Delta, Shanna eredita il potere della gemma e si unisce all\'organizzazione segreta Star.'
      },
      'Varos': {
        badge: 'FANTASY / ISEKAI • 2019 • 🇬🇧 EN',
        coverIcon: '⚖️',
        accent: '#7c98b3',
        span: 'Gennaio – Febbraio 2019',
        blurb: 'Hit by a truck on his way home, Mark awakens in Varos — a parallel world torn between the black-winged disciples of Astarte (Ideals) and white-winged followers of Aletheia (Truth) — fighting alongside Leo, Sophia, and Adrestia, goddess of balance.'
      }
    };

    let htmlOut = '';

    // SHELF 1: Serialized Novels
    const matchingSerials = filtered.filter(s => s.type === 'serial');
    if (matchingSerials.length) {
      const grouped = {};
      matchingSerials.forEach(s => {
        const key = s.series || 'Altre Serie';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(s);
      });

      htmlOut += `
        <div class="shelf-section">
          <div class="shelf-header">
            <h3><img src="assets/sections/sec-novels-shelf.png" alt="" class="section-icon-md"> Romanzi a Capitoli</h3>
            <span class="shelf-subtitle">Opere seriali in più capitoli — clicca un capitolo per aprire la lettura</span>
          </div>
          <div class="series-bookshelf-grid">
            ${Object.entries(grouped).map(([seriesName, chapters]) => {
              const sortedChapters = [...chapters].sort((a, b) => (a.chapter ?? 99) - (b.chapter ?? 99));
              const meta = seriesMetaInfo[seriesName] || {
                badge: 'SERIE ORIGINALE',
                coverIcon: '📕',
                accent: '#d4a359',
                span: `${this.formatItalianDate(sortedChapters[0].writtenDate, true)}`,
                blurb: sortedChapters[0].excerpt
              };
              const totalWords = sortedChapters.reduce((sum, c) => sum + (c.wordCount || 0), 0);
              const firstChap = sortedChapters[0];
              return `
                <article class="series-volume-card" style="--volume-accent: ${meta.accent}">
                  <div class="volume-header">
                    <div class="volume-cover-badge">${meta.coverIcon}</div>
                    <div class="volume-title-area">
                      <span class="volume-genre-tag">${meta.badge}</span>
                      <h4>${this.escapeHtml(seriesName)}</h4>
                      <div class="volume-meta-line">
                        <span>✒️ ${meta.span}</span> • <span>📑 ${sortedChapters.length} ${sortedChapters.length === 1 ? 'parte' : 'parti'}</span> • <span>~${totalWords.toLocaleString()} parole</span>
                      </div>
                    </div>
                  </div>
                  <p class="volume-blurb">${meta.blurb}</p>
                  <div class="volume-chapters-list">
                    ${sortedChapters.map(ch => {
                      const chLabel = ch.chapter === 0 ? 'Prologo' : `Cap. ${ch.chapter}`;
                      return `
                        <button type="button" class="chapter-row-btn story-open-trigger" data-story-id="${ch.id}">
                          <span class="chapter-badge">${chLabel}</span>
                          <span class="chapter-title">${this.escapeHtml(ch.title)}</span>
                          <span class="chapter-date">📅 ${this.formatItalianDate(ch.writtenDate, true)}</span>
                          <span class="chapter-readtime">${ch.readTime}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                  <div class="volume-footer">
                    <button type="button" class="cozy-btn-primary story-open-trigger" data-story-id="${firstChap.id}">
                      <img src="assets/sections/sec-novels-shelf.png" alt="" class="section-icon-xs"> Inizia a Leggere (${firstChap.chapter === 0 ? 'Prologo' : 'Cap. ' + firstChap.chapter})
                    </button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    // SHELF 2: Standalone Short Stories
    const matchingStandalones = filtered.filter(s => s.type === 'standalone');
    if (matchingStandalones.length) {
      htmlOut += `
        <div class="shelf-section">
          <div class="shelf-header">
            <h3><img src="assets/sections/sec-stories-shelf.png" alt="" class="section-icon-md"> Racconti Originali (${matchingStandalones.length})</h3>
            <span class="shelf-subtitle">Storie brevi autoconclusive scritte tra il 2017 e il 2020 (lingua originale IT / EN)</span>
          </div>
          <div class="story-cards-grid">
            ${matchingStandalones.map(s => this.renderStoryCardHtml(s)).join('')}
          </div>
        </div>
      `;
    }

    // SHELF 3: Book Reviews
    const matchingReviews = filtered.filter(s => s.type === 'review');
    if (matchingReviews.length) {
      htmlOut += `
        <div class="shelf-section">
          <div class="shelf-header">
            <h3><img src="assets/sections/sec-reviews-shelf.png" alt="" class="section-icon-md"> L'Angolo delle Recensioni (${matchingReviews.length})</h3>
            <span class="shelf-subtitle">Impressioni personali sui libri letti — Dicembre 2025</span>
          </div>
          <div class="story-cards-grid">
            ${matchingReviews.map(s => this.renderStoryCardHtml(s)).join('')}
          </div>
        </div>
      `;
    }

    container.innerHTML = htmlOut;
    this.bindStoryCardClicks(container);
  },

  renderStoryCardHtml(story) {
    const writtenStr = this.formatItalianDate(story.writtenDate, false);
    const typeInfo = story.type === 'review'
      ? { label: 'Recensione Libro', icon: '<img src="assets/sections/sec-reviews-shelf.png" alt="" class="section-icon-xs">', cls: 'badge-review' }
      : story.type === 'serial'
        ? { label: `${story.series} • ${story.chapter === 0 ? 'Prologo' : 'Cap. ' + story.chapter}`, icon: '<img src="assets/sections/sec-novels-shelf.png" alt="" class="section-icon-xs">', cls: 'badge-serial' }
        : { label: 'Racconto Originale', icon: '<img src="assets/sections/sec-stories-shelf.png" alt="" class="section-icon-xs">', cls: 'badge-standalone' };

    const reviewSub = story.reviewMeta
      ? `<div class="story-review-pillrow">
           ${story.reviewMeta.bookAuthor ? `<span>✍️ ${this.escapeHtml(story.reviewMeta.bookAuthor)}</span>` : ''}
           ${story.reviewMeta.bookGenre ? `<span>📚 ${this.escapeHtml(story.reviewMeta.bookGenre)}</span>` : ''}
           ${story.reviewMeta.rating ? `<span class="review-score-pill">⭐ ${this.escapeHtml(story.reviewMeta.rating)}</span>` : ''}
         </div>`
      : '';

    const pubNote = (story.publishedDate && story.publishedDate !== story.writtenDate)
      ? ` <span class="story-pub-note">(rev. ${this.formatItalianDate(story.publishedDate, true)})</span>`
      : '';

    const langTag = story.language === 'en'
      ? ' • 🇬🇧 EN'
      : story.language === 'it-en'
        ? ' • 🇮🇹/🇬🇧 IT & EN'
        : '';

    return `
      <article class="story-cozy-card story-open-trigger" data-story-id="${story.id}" tabindex="0" role="button">
        <div class="story-card-top">
          <span class="story-type-badge ${typeInfo.cls}">${typeInfo.icon} ${this.escapeHtml(typeInfo.label)}</span>
          <span class="story-date-stamp" title="Data originale di stesura">✒️ ${writtenStr}</span>
        </div>
        <h4 class="story-card-title">${this.escapeHtml(story.title)}</h4>
        ${reviewSub}
        <p class="story-card-excerpt">${this.escapeHtml(story.excerpt)}</p>
        <div class="story-card-footer">
          <span class="story-word-meta">${story.wordCount} parole • ${story.readTime}${langTag}${pubNote}</span>
          <span class="story-read-cta">Leggi →</span>
        </div>
      </article>
    `;
  },

  bindStoryCardClicks(container) {
    container.querySelectorAll('.story-open-trigger').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.storyId;
        if (id) this.openStoryReader(id);
      });
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const id = el.dataset.storyId;
            if (id) this.openStoryReader(id);
          }
        });
      }
    });
  },

  openStoryReader(storyId) {
    const story = (this.stories || []).find(s => s.id === storyId);
    if (!story) return;

    this.currentStoryId = story.id;
    this.playTone(540, 'triangle', 0.05);

    const overlay = document.getElementById('story-reader-overlay');
    const metaEl = document.getElementById('story-reader-meta');
    const titleEl = document.getElementById('story-reader-title');
    const infoEl = document.getElementById('story-reader-info');
    const reviewBox = document.getElementById('story-reader-review-box');
    const contentEl = document.getElementById('story-reader-content');
    const navEl = document.getElementById('story-reader-nav');

    if (metaEl) {
      if (story.series) {
        const chTag = story.chapter === 0 ? 'Prologo' : `Capitolo ${story.chapter}`;
        metaEl.innerHTML = `<span class="reader-series-pill"><img src="assets/sections/sec-novels-shelf.png" alt="" class="section-icon-xs"> ${this.escapeHtml(story.series)} • ${chTag}</span>`;
      } else if (story.type === 'review') {
        metaEl.innerHTML = `<span class="reader-series-pill"><img src="assets/sections/sec-reviews-shelf.png" alt="" class="section-icon-xs"> Recensione Letteraria</span>`;
      } else {
        metaEl.innerHTML = `<span class="reader-series-pill"><img src="assets/sections/sec-stories-shelf.png" alt="" class="section-icon-xs"> Racconto Originale</span>`;
      }
    }

    if (titleEl) titleEl.textContent = story.title;

    if (infoEl) {
      const writtenFull = this.formatItalianDate(story.writtenDate, false);
      const pubDiff = story.publishedDate && story.publishedDate !== story.writtenDate
        ? ` <span>•</span> <span>Aggiornato / Pub.: ${this.formatItalianDate(story.publishedDate, false)}</span>`
        : '';
      const langBadge = story.language === 'en'
        ? '🇬🇧 English • Pier Omega'
        : story.language === 'it-en'
          ? '🇮🇹 / 🇬🇧 Italiano & English • Pier Omega'
          : '🇮🇹 Pier Omega';
      infoEl.innerHTML = `
        <span>✒️ Scritto originalmente il <strong>${writtenFull}</strong></span>${pubDiff}
        <span>•</span> <span>⏱️ ${story.readTime} (${story.wordCount} parole)</span>
        <span>•</span> <span>${langBadge}</span>
      `;
    }

    if (reviewBox) {
      if (story.reviewMeta && story.reviewMeta.bookTitle) {
        reviewBox.style.display = 'flex';
        reviewBox.innerHTML = `
          <div><strong>Libro:</strong> ${this.escapeHtml(story.reviewMeta.bookTitle)}</div>
          ${story.reviewMeta.bookAuthor ? `<div><strong>Autore:</strong> ${this.escapeHtml(story.reviewMeta.bookAuthor)}</div>` : ''}
          ${story.reviewMeta.bookGenre ? `<div><strong>Genere:</strong> ${this.escapeHtml(story.reviewMeta.bookGenre)}</div>` : ''}
          ${story.reviewMeta.bookPages ? `<div><strong>Pagine:</strong> ${this.escapeHtml(story.reviewMeta.bookPages)}</div>` : ''}
          ${story.reviewMeta.rating ? `<div class="review-box-rating"><strong>Voto:</strong> ⭐ ${this.escapeHtml(story.reviewMeta.rating)}</div>` : ''}
        `;
      } else {
        reviewBox.style.display = 'none';
      }
    }

    if (contentEl) {
      if (story.contentHtml) {
        contentEl.innerHTML = story.contentHtml;
      } else {
        contentEl.innerHTML = story.content.split('\n\n').map(p => `<p>${this.escapeHtml(p)}</p>`).join('');
      }
    }

    // Prev / Next chapter or story navigation
    if (navEl) {
      let pool = [];
      if (story.series) {
        pool = this.stories
          .filter(s => s.series === story.series)
          .sort((a, b) => (a.chapter ?? 99) - (b.chapter ?? 99));
      } else {
        pool = this.stories.filter(s => s.type === story.type);
      }
      const idx = pool.findIndex(s => s.id === story.id);
      const prevStory = idx > 0 ? pool[idx - 1] : null;
      const nextStory = (idx !== -1 && idx < pool.length - 1) ? pool[idx + 1] : null;

      navEl.innerHTML = `
        ${prevStory ? `<button type="button" class="reader-nav-btn prev" data-nav-id="${prevStory.id}">← ${this.escapeHtml(prevStory.title)}</button>` : '<span></span>'}
        ${nextStory ? `<button type="button" class="reader-nav-btn next" data-nav-id="${nextStory.id}">${this.escapeHtml(nextStory.title)} →</button>` : '<span></span>'}
      `;
      navEl.querySelectorAll('.reader-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.openStoryReader(btn.dataset.navId);
        });
      });
    }

    this.updateReaderAppearance();
    if (overlay) {
      overlay.style.display = 'flex';
      overlay.scrollTop = 0;
      const panel = document.getElementById('story-reader-panel');
      if (panel) panel.scrollTop = 0;
    }
    document.body.style.overflow = 'hidden';
  },

  closeStoryReader() {
    const overlay = document.getElementById('story-reader-overlay');
    if (overlay) overlay.style.display = 'none';
    document.body.style.overflow = '';
    this.currentStoryId = null;
  },

  handleRouting() {
    const params = new URLSearchParams(window.location.search);
    const storyParam = params.get('story');
    const gameParam = params.get('game');
    const hash = window.location.hash.toLowerCase();

    if (storyParam) {
      this.switchTab('library');
      this.openStoryReader(storyParam);
      return;
    }
    if (gameParam) {
      this.switchTab('games');
      this.openGamePlayer(gameParam);
      return;
    }

    if (hash === '#analytics' || hash === '#lab' || hash === '#data') {
      this.switchTab('games');
      this.toggleGameStats(true);
      setTimeout(() => {
        const statsEl = document.getElementById('game-stats-section');
        if (statsEl) statsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else if (hash === '#library' || hash === '#stories' || hash === '#piers-library') {
      this.switchTab('library');
    } else if (hash === '#research' || hash === '#papers') {
      this.switchTab('analyses');
      this.switchLibSubtab('research');
    } else if (hash === '#compendium') {
      this.switchTab('analyses');
    } else if (hash === '#characters' || hash === '#diary' || hash === '#narm') {
      this.switchTab('analyses');
      this.switchLibSubtab('characters');
    } else if (hash === '#utilities' || hash === '#tools') {
      this.switchTab('analyses');
      this.switchLibSubtab('utilities');
    } else if (hash === '#about' || hash === '#profile') {
      this.openModal('modal-about-me');
    } else if (hash === '#privacy') {
      this.openModal('modal-privacy-policy');
    }
  }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
