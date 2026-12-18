// Elemental Tactics - Tactical RPG Engine v2.0

const PROGRESS_KEY = 'ELEMENTAL_TACTICS_PROGRESS_V2';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = 48;
    this.offsetX = 0;
    this.offsetY = 0;

    this.currentMapIndex = 0;
    this.currentMap = null;
    this.units = [];
    this.selectedUnit = null;
    this.inspectedUnit = null;
    this.originPos = null;
    this.actionMode = 'auto'; // 'auto' | 'attack' | 'assist'

    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();
    this.dangerTiles = new Set();
    this.showDangerZone = false;
    this.autoEndTurn = true;

    this.hoveredTile = null;
    this.currentTurn = 0;
    this.currentPlayer = 'player';
    this.gameState = 'menu'; // 'menu' | 'playing' | 'unitSelected' | 'targeting' | 'animating' | 'enemyTurn' | 'victory' | 'gameOver'
    this.imageCache = {};

    this.battleLog = [];
    this.floatingTexts = [];
    this.particles = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.phaseBannerTimer = null;

    this.stats = { damageDealt: 0, healingDone: 0, burstsUsed: 0, enemiesDefeated: 0 };
    this.sessionStartTime = 0;
    this.sessionSent = false;
    this.animFrame = 0;

    this.dom = this.cacheDom();
    this.bindEvents();
    this.init();
  }

  cacheDom() {
    return {
      mapSubtitle: document.getElementById('map-subtitle'),
      hudCluster: document.getElementById('hud-status-cluster'),
      turnPill: document.getElementById('turn-pill'),
      phasePill: document.getElementById('phase-pill'),
      objectivePill: document.getElementById('objective-pill'),
      btnDanger: document.getElementById('btn-danger'),
      btnAutoEnd: document.getElementById('btn-auto-end'),
      btnSfx: document.getElementById('btn-sfx'),
      btnEndTurn: document.getElementById('btn-end-turn'),
      btnMenu: document.getElementById('btn-menu'),
      menuOverlay: document.getElementById('menu-overlay'),
      campaignGrid: document.getElementById('campaign-grid'),
      resultOverlay: document.getElementById('result-overlay'),
      resultCard: document.querySelector('#result-overlay .result-card'),
      resultRank: document.getElementById('result-rank'),
      resultTitle: document.getElementById('result-title'),
      resultMessage: document.getElementById('result-message'),
      resultStats: document.getElementById('result-stats'),
      btnRetryMap: document.getElementById('btn-retry-map'),
      btnNextMap: document.getElementById('btn-next-map'),
      btnResultMenu: document.getElementById('btn-result-menu'),
      phaseBanner: document.getElementById('phase-banner'),
      phaseBannerTitle: document.getElementById('phase-banner-title'),
      phaseBannerSub: document.getElementById('phase-banner-sub'),
      sidebar: document.getElementById('tactical-sidebar'),
      unitEmpty: document.getElementById('unit-empty'),
      unitDetails: document.getElementById('unit-details'),
      inspSprite: document.getElementById('insp-sprite'),
      inspElemBadge: document.getElementById('insp-elem-badge'),
      inspName: document.getElementById('insp-name'),
      inspTeamTag: document.getElementById('insp-team-tag'),
      inspRole: document.getElementById('insp-role'),
      inspStatuses: document.getElementById('insp-statuses'),
      inspHpFill: document.getElementById('insp-hp-fill'),
      inspHpText: document.getElementById('insp-hp-text'),
      inspGaugeFill: document.getElementById('insp-gauge-fill'),
      inspGaugeText: document.getElementById('insp-gauge-text'),
      inspAtk: document.getElementById('insp-atk'),
      inspDef: document.getElementById('insp-def'),
      inspSpd: document.getElementById('insp-spd'),
      inspRange: document.getElementById('insp-range'),
      inspBurstName: document.getElementById('insp-burst-name'),
      inspBurstCost: document.getElementById('insp-burst-cost'),
      inspBurstDesc: document.getElementById('insp-burst-desc'),
      actionPanel: document.getElementById('action-panel'),
      cmdAttack: document.getElementById('cmd-attack'),
      cmdAssist: document.getElementById('cmd-assist'),
      cmdBurst: document.getElementById('cmd-burst'),
      cmdWait: document.getElementById('cmd-wait'),
      cmdUndo: document.getElementById('cmd-undo'),
      cmdCancel: document.getElementById('cmd-cancel'),
      forecastPanel: document.getElementById('forecast-panel'),
      forecastHeader: document.getElementById('forecast-header'),
      fcAtkName: document.getElementById('fc-atk-name'),
      fcAtkDmg: document.getElementById('fc-atk-dmg'),
      fcAtkSub: document.getElementById('fc-atk-sub'),
      fcElemAdv: document.getElementById('fc-elem-adv'),
      fcDefName: document.getElementById('fc-def-name'),
      fcDefDmg: document.getElementById('fc-def-dmg'),
      fcDefSub: document.getElementById('fc-def-sub'),
      terrIcon: document.getElementById('terr-icon'),
      terrName: document.getElementById('terr-name'),
      terrStats: document.getElementById('terr-stats'),
      battleLogEl: document.getElementById('battle-log')
    };
  }

  bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredTile = null;
      this.updateForecastUI();
    });
    this.canvas.addEventListener('click', (e) => {
      this.canvas.focus();
      const pos = this.getCanvasCoords(e);
      this.handleClick(pos.x, pos.y);
    });
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.handleCancelOrUndo();
    });

    document.addEventListener('keydown', (e) => this.handleKeyPress(e));

    this.dom.btnDanger.addEventListener('click', () => this.toggleDangerZone());
    this.dom.btnAutoEnd.addEventListener('click', () => {
      this.autoEndTurn = !this.autoEndTurn;
      this.dom.btnAutoEnd.classList.toggle('active', this.autoEndTurn);
      SoundFX.select();
    });
    this.dom.btnSfx.addEventListener('click', () => {
      SoundFX.enabled = !SoundFX.enabled;
      this.dom.btnSfx.classList.toggle('active', SoundFX.enabled);
      this.dom.btnSfx.textContent = SoundFX.enabled ? '🔊 SFX' : '🔇 Muted';
      if (SoundFX.enabled) SoundFX.select();
    });
    this.dom.btnEndTurn.addEventListener('click', () => {
      if (this.currentPlayer === 'player' && this.isPlayerInteractive()) {
        this.endPlayerPhase();
      }
    });
    this.dom.btnMenu.addEventListener('click', () => this.showMainMenu());

    this.dom.btnRetryMap.addEventListener('click', () => this.startGame(this.currentMapIndex));
    this.dom.btnNextMap.addEventListener('click', () => {
      const nextIdx = (this.currentMapIndex + 1) % MAPS.length;
      this.startGame(nextIdx);
    });
    this.dom.btnResultMenu.addEventListener('click', () => this.showMainMenu());

    this.dom.cmdAttack.addEventListener('click', () => this.setActionMode('attack'));
    this.dom.cmdAssist.addEventListener('click', () => this.setActionMode('assist'));
    this.dom.cmdBurst.addEventListener('click', () => this.useBurst());
    this.dom.cmdWait.addEventListener('click', () => this.commitWait());
    this.dom.cmdUndo.addEventListener('click', () => this.undoMove());
    this.dom.cmdCancel.addEventListener('click', () => this.deselectUnit());
  }

  init() {
    this.loadImages().then(() => {
      this.renderCampaignMenu();
      this.showMainMenu();
      this.startRenderLoop();
    });
  }

  async loadImages() {
    const unitIds = Object.keys(UNIT_DB);
    await Promise.all(unitIds.map(id => new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        this.imageCache[id] = img;
        resolve();
      };
      img.onerror = () => resolve();
      img.src = UNIT_DB[id].sprite;
    })));
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  saveMapClear(mapId, turns, rank) {
    const prog = this.loadProgress();
    const prev = prog[mapId];
    const rankOrder = { S: 3, A: 2, B: 1 };
    if (!prev || turns < prev.bestTurns || rankOrder[rank] > (rankOrder[prev.rank] || 0)) {
      prog[mapId] = { bestTurns: turns, rank };
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
      } catch (e) {}
    }
  }

  renderCampaignMenu() {
    const prog = this.loadProgress();
    this.dom.campaignGrid.innerHTML = '';

    MAPS.forEach((map, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'campaign-card';
      card.style.setProperty('--card-accent', map.themeColor || '#38bdf8');

      const cleared = prog[map.id];
      const clearHtml = cleared
        ? `<span class="camp-clear-badge">★ Rank ${cleared.rank} (${cleared.bestTurns}T)</span>`
        : `<span class="camp-clear-badge" style="color:#64748b;">Unclaimed</span>`;

      card.innerHTML = `
        <div class="camp-card-top">
          <span class="camp-diff">${map.difficulty}</span>
          ${clearHtml}
        </div>
        <canvas class="camp-preview" width="168" height="96"></canvas>
        <div class="camp-title">${idx + 1}. ${map.name}</div>
        <div class="camp-sub">${map.subtitle}</div>
        <div class="camp-desc">${map.description}</div>
        <div class="camp-meta-row">
          <span>🎯 ${map.victoryLabel}</span>
          <span class="camp-play-cta">DEPLOY ▶</span>
        </div>
      `;

      const previewCanvas = card.querySelector('.camp-preview');
      this.drawMiniMapPreview(previewCanvas, map);
      card.addEventListener('click', () => {
        SoundFX.select();
        this.startGame(idx);
      });
      this.dom.campaignGrid.appendChild(card);
    });
  }

  drawMiniMapPreview(canvas, map) {
    const ctx = canvas.getContext('2d');
    const tw = Math.floor(canvas.width / map.width);
    const th = Math.floor(canvas.height / map.height);
    const size = Math.min(tw, th);
    const ox = Math.floor((canvas.width - map.width * size) / 2);
    const oy = Math.floor((canvas.height - map.height * size) / 2);

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = TERRAIN[map.terrain[y][x]];
        ctx.fillStyle = t.color;
        ctx.fillRect(ox + x * size, oy + y * size, size, size);
      }
    }
    map.playerDeploy.forEach(d => {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(ox + d.x * size + 2, oy + d.y * size + 2, size - 4, size - 4);
    });
    map.enemyDeploy.forEach(d => {
      ctx.fillStyle = d.boss ? '#facc15' : '#fb7185';
      ctx.fillRect(ox + d.x * size + 2, oy + d.y * size + 2, size - 4, size - 4);
    });
  }

  showMainMenu() {
    this.gameState = 'menu';
    this.selectedUnit = null;
    this.inspectedUnit = null;
    this.renderCampaignMenu();
    this.dom.menuOverlay.classList.remove('hidden');
    this.dom.resultOverlay.classList.add('hidden');
    this.dom.hudCluster.classList.add('hidden');
    this.dom.sidebar.classList.add('hidden');
    this.dom.btnDanger.classList.add('hidden');
    this.dom.btnAutoEnd.classList.add('hidden');
    this.dom.btnEndTurn.classList.add('hidden');
    this.dom.btnMenu.classList.add('hidden');
    this.dom.mapSubtitle.textContent = 'Select a Campaign Battlefield';
  }

  startGame(mapIndex = 0) {
    this.currentMapIndex = mapIndex;
    this.currentMap = MAPS[mapIndex];
    this.units = [];
    this.selectedUnit = null;
    this.inspectedUnit = null;
    this.originPos = null;
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();
    this.dangerTiles = new Set();
    this.floatingTexts = [];
    this.particles = [];
    this.battleLog = [];
    this.stats = { damageDealt: 0, healingDone: 0, burstsUsed: 0, enemiesDefeated: 0 };

    const pad = 16;
    const maxTileW = Math.floor((this.canvas.width - pad * 2) / this.currentMap.width);
    const maxTileH = Math.floor((this.canvas.height - pad * 2) / this.currentMap.height);
    this.tileSize = Math.min(54, maxTileW, maxTileH);
    this.offsetX = Math.floor((this.canvas.width - this.currentMap.width * this.tileSize) / 2);
    this.offsetY = Math.floor((this.canvas.height - this.currentMap.height * this.tileSize) / 2);

    this.currentMap.playerDeploy.forEach(d => this.spawnUnit(d.unitId, d.x, d.y, 'player', false));
    this.currentMap.enemyDeploy.forEach(d => this.spawnUnit(d.unitId, d.x, d.y, 'enemy', Boolean(d.boss)));

    this.currentTurn = 1;
    this.currentPlayer = 'player';
    this.gameState = 'playing';

    this.dom.menuOverlay.classList.add('hidden');
    this.dom.resultOverlay.classList.add('hidden');
    this.dom.hudCluster.classList.remove('hidden');
    this.dom.sidebar.classList.remove('hidden');
    this.dom.btnDanger.classList.remove('hidden');
    this.dom.btnAutoEnd.classList.remove('hidden');
    this.dom.btnEndTurn.classList.remove('hidden');
    this.dom.btnMenu.classList.remove('hidden');

    this.dom.mapSubtitle.textContent = `${this.currentMap.name} • ${this.currentMap.subtitle}`;
    this.dom.objectivePill.textContent = `🎯 ${this.currentMap.victoryLabel}`;

    this.computeDangerZone();
    this.addLog(`Battle started: ${this.currentMap.name}.`, 'burst');
    this.updateHUD();
    this.updateInspector(this.units.find(u => u.team === 'player'));
    this.updateActionPanel();
    this.showPhaseBanner('PLAYER PHASE', `Turn ${this.currentTurn}`, true);
    SoundFX.phase(true);
    this.sendTelemetryStart();
  }

  spawnUnit(unitId, x, y, team, isBoss = false) {
    const base = UNIT_DB[unitId];
    const hpMult = isBoss ? 1.35 : 1.0;
    const maxHp = Math.round(base.baseStats.hp * hpMult);
    const unit = {
      ...base,
      x, y,
      renderX: x,
      renderY: y,
      team,
      isBoss,
      maxHp,
      currentHp: maxHp,
      currentAttack: base.baseStats.attack,
      currentDefense: base.baseStats.defense,
      currentSpeed: base.baseStats.speed,
      hasMoved: false,
      hasActed: false,
      gauge: 0,
      statuses: [] // { type: 'atkBuff'|'defBuff'|'burn'|'blind'|'slow', turns: number }
    };
    this.units.push(unit);
    return unit;
  }

  sendTelemetryStart() {
    this.sessionStartTime = Date.now();
    this.sessionSent = false;
    try {
      window.parent.postMessage({
        type: 'ARCADE_TELEMETRY_EVENT',
        event: 'SESSION_START',
        gameId: 'elemental-tactics',
        language: 'HTML',
        framework: 'HTML5 Canvas / Vanilla JS'
      }, '*');
    } catch (e) {}
  }

  sendTelemetryEnd(deathReason) {
    if (this.sessionSent) return;
    this.sessionSent = true;
    const durationSec = Math.max(1, Math.floor((Date.now() - (this.sessionStartTime || Date.now())) / 1000));
    try {
      window.parent.postMessage({
        type: 'ARCADE_TELEMETRY_EVENT',
        event: 'SESSION_END',
        gameId: 'elemental-tactics',
        language: 'HTML',
        framework: 'HTML5 Canvas / Vanilla JS',
        durationSec,
        deathReason
      }, '*');
    } catch (e) {}
  }

  isPlayerInteractive() {
    return this.gameState === 'playing' || this.gameState === 'unitSelected' || this.gameState === 'targeting';
  }

  // ── Status & Stat Helpers ──
  getEffectiveAtk(unit) {
    let atk = unit.currentAttack;
    if (this.hasStatus(unit, 'atkBuff')) atk *= 1.25;
    if (this.hasStatus(unit, 'blind')) atk *= 0.78;
    return Math.round(atk);
  }

  getEffectiveDef(unit) {
    let def = unit.currentDefense;
    if (this.hasStatus(unit, 'defBuff')) def *= 1.4;
    if (this.hasStatus(unit, 'slow')) def *= 0.85;
    return Math.round(def);
  }

  getEffectiveSpd(unit) {
    let spd = unit.currentSpeed;
    if (this.hasStatus(unit, 'spdBuff')) spd += 35;
    if (this.hasStatus(unit, 'slow')) spd = Math.max(40, spd - 40);
    return Math.round(spd);
  }

  hasStatus(unit, type) {
    return unit.statuses.some(s => s.type === type && s.turns > 0);
  }

  applyStatus(unit, type, turns = 2) {
    const existing = unit.statuses.find(s => s.type === type);
    if (existing) {
      existing.turns = Math.max(existing.turns, turns);
    } else {
      unit.statuses.push({ type, turns });
    }
  }

  tickTeamStatuses(team) {
    const teamUnits = this.units.filter(u => u.team === team && u.currentHp > 0);
    for (const u of teamUnits) {
      if (this.hasStatus(u, 'burn')) {
        const burnDmg = Math.max(20, Math.round(u.maxHp * 0.1));
        u.currentHp = Math.max(1, u.currentHp - burnDmg);
        this.spawnFloatingText(u.x, u.y, `-${burnDmg} 🔥`, '#fb7185');
        this.addLog(`${u.name} suffers ${burnDmg} burn damage.`, u.team === 'player' ? 'enemy' : 'player');
      }
      u.statuses.forEach(s => { s.turns -= 1; });
      u.statuses = u.statuses.filter(s => s.turns > 0);
    }
  }

  // ── Grid Pathfinding & Threat Ranges ──
  distance(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  getReachableTiles(unit) {
    const bestCost = new Map();
    const parents = new Map();
    const startKey = `${unit.x},${unit.y}`;
    bestCost.set(startKey, 0);
    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const curr = queue.shift();
      const currKey = `${curr.x},${curr.y}`;
      if (curr.cost > (bestCost.get(currKey) ?? Infinity)) continue;

      const dirs = [
        { x: curr.x + 1, y: curr.y },
        { x: curr.x - 1, y: curr.y },
        { x: curr.x, y: curr.y + 1 },
        { x: curr.x, y: curr.y - 1 }
      ];

      for (const n of dirs) {
        if (n.x < 0 || n.x >= this.currentMap.width || n.y < 0 || n.y >= this.currentMap.height) continue;
        const terrain = TERRAIN[this.currentMap.terrain[n.y][n.x]];
        if (terrain.impassable) continue;

        const occupant = this.units.find(u => u.x === n.x && u.y === n.y && u.currentHp > 0 && u !== unit);
        if (occupant && occupant.team !== unit.team) continue;

        const newCost = curr.cost + terrain.moveCost;
        if (newCost > unit.moveRange) continue;

        const nKey = `${n.x},${n.y}`;
        if (newCost < (bestCost.get(nKey) ?? Infinity)) {
          bestCost.set(nKey, newCost);
          parents.set(nKey, currKey);
          queue.push({ x: n.x, y: n.y, cost: newCost });
        }
      }
    }

    const result = new Map();
    for (const [key, cost] of bestCost.entries()) {
      if (key === startKey) continue;
      const [tx, ty] = key.split(',').map(Number);
      const allyOccupied = this.units.some(u => u.x === tx && u.y === ty && u.currentHp > 0 && u !== unit);
      if (allyOccupied) continue;

      const path = [];
      let trace = key;
      while (trace && trace !== startKey) {
        const [px, py] = trace.split(',').map(Number);
        path.unshift({ x: px, y: py });
        trace = parents.get(trace);
      }
      result.set(key, { cost, path });
    }
    return result;
  }

  getRangeTilesFrom(cx, cy, range) {
    const tiles = new Set();
    for (let dx = -range; dx <= range; dx++) {
      for (let dy = -range; dy <= range; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d === 0 || d > range) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx >= 0 && tx < this.currentMap.width && ty >= 0 && ty < this.currentMap.height) {
          tiles.add(`${tx},${ty}`);
        }
      }
    }
    return tiles;
  }

  computeDangerZone() {
    this.dangerTiles = new Set();
    const enemies = this.units.filter(u => u.team === 'enemy' && u.currentHp > 0);
    for (const e of enemies) {
      const reach = this.getReachableTiles(e);
      const origins = [{ x: e.x, y: e.y }];
      for (const k of reach.keys()) {
        const [rx, ry] = k.split(',').map(Number);
        origins.push({ x: rx, y: ry });
      }
      for (const o of origins) {
        for (const atkKey of this.getRangeTilesFrom(o.x, o.y, e.attackRange)) {
          this.dangerTiles.add(atkKey);
        }
      }
    }
  }

  toggleDangerZone() {
    this.showDangerZone = !this.showDangerZone;
    if (this.showDangerZone) this.computeDangerZone();
    this.dom.btnDanger.classList.toggle('danger-on', this.showDangerZone);
    SoundFX.select();
  }

  // ── Combat Math & Forecasts ──
  getElementAdvantage(atkElem, defElem) {
    if (atkElem === 'fire' && defElem === 'earth') return 1.35;
    if (atkElem === 'earth' && defElem === 'water') return 1.35;
    if (atkElem === 'water' && defElem === 'fire') return 1.35;
    if (atkElem === 'earth' && defElem === 'fire') return 0.75;
    if (atkElem === 'water' && defElem === 'earth') return 0.75;
    if (atkElem === 'fire' && defElem === 'water') return 0.75;
    if ((atkElem === 'light' && defElem === 'dark') || (atkElem === 'dark' && defElem === 'light')) {
      return 1.30;
    }
    return 1.0;
  }

  calculateForecast(attacker, defender) {
    const defTerrain = TERRAIN[this.currentMap.terrain[defender.y][defender.x]];
    const atkTerrain = TERRAIN[this.currentMap.terrain[attacker.y][attacker.x]];

    const effAtk = this.getEffectiveAtk(attacker);
    const effDef = this.getEffectiveDef(defender);
    const elemMult = this.getElementAdvantage(attacker.element, defender.element);

    const raw = Math.max(effAtk * 0.24, effAtk * 1.38 - (effDef + defTerrain.defenseBonus) * 0.58);
    const perHit = Math.max(14, Math.round(raw * elemMult * (1 - defTerrain.coverPct / 100)));

    const atkSpd = this.getEffectiveSpd(attacker);
    const defSpd = this.getEffectiveSpd(defender);
    const atkHits = (atkSpd - defSpd >= 30) ? 2 : 1;
    const critChance = Math.min(30, Math.max(5, 5 + Math.floor((atkSpd - 100) / 12) + (attacker.role === 'attacker' ? 8 : 0)));

    const dist = this.distance(attacker.x, attacker.y, defender.x, defender.y);
    const survivesInitial = (defender.currentHp - perHit * atkHits) > 0;
    const canCounter = dist <= defender.attackRange && survivesInitial;

    let counterPerHit = 0;
    let counterHits = 0;
    if (canCounter) {
      const defEffAtk = this.getEffectiveAtk(defender);
      const atkEffDef = this.getEffectiveDef(attacker);
      const counterElem = this.getElementAdvantage(defender.element, attacker.element);
      const cRaw = Math.max(defEffAtk * 0.2, defEffAtk * 1.25 - (atkEffDef + atkTerrain.defenseBonus) * 0.6);
      counterPerHit = Math.max(10, Math.round(cRaw * counterElem * 0.85 * (1 - atkTerrain.coverPct / 100)));
      counterHits = (defSpd - atkSpd >= 30) ? 2 : 1;
    }

    return {
      perHit,
      atkHits,
      totalDamage: perHit * atkHits,
      elemMult,
      critChance,
      canCounter,
      counterPerHit,
      counterHits,
      totalCounter: counterPerHit * counterHits,
      coverPct: defTerrain.coverPct
    };
  }

  getHealAmount(healer) {
    return Math.round(this.getEffectiveAtk(healer) * 1.45 + 45);
  }

  canUnitAssist(unit) {
    return unit.role === 'healer' || unit.role === 'support';
  }

  getValidEnemiesInRange(unit) {
    const tiles = this.getRangeTilesFrom(unit.x, unit.y, unit.attackRange);
    return this.units.filter(u => u.team !== unit.team && u.currentHp > 0 && tiles.has(`${u.x},${u.y}`));
  }

  getValidAlliesInAssistRange(unit) {
    if (!this.canUnitAssist(unit)) return [];
    const tiles = this.getRangeTilesFrom(unit.x, unit.y, unit.attackRange);
    return this.units.filter(u => {
      if (u.team !== unit.team || u.currentHp <= 0 || u === unit) return false;
      if (!tiles.has(`${u.x},${u.y}`)) return false;
      if (unit.role === 'healer') return u.currentHp < u.maxHp;
      return true;
    });
  }

  // ── Player Actions ──
  selectUnit(unit) {
    if (unit.team !== this.currentPlayer || unit.hasActed) return;
    this.selectedUnit = unit;
    this.originPos = { x: unit.x, y: unit.y };
    this.actionMode = 'auto';
    this.reachableInfo = unit.hasMoved ? new Map() : this.getReachableTiles(unit);
    this.refreshTargetRanges(unit);
    this.gameState = 'unitSelected';
    this.updateInspector(unit);
    this.updateActionPanel();
    SoundFX.select();
  }

  refreshTargetRanges(unit) {
    const rangeTiles = this.getRangeTilesFrom(unit.x, unit.y, unit.attackRange);
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();
    for (const k of rangeTiles) {
      const [tx, ty] = k.split(',').map(Number);
      const u = this.units.find(x => x.x === tx && x.y === ty && x.currentHp > 0);
      if (!u) {
        if (this.actionMode === 'attack' || this.gameState === 'targeting') {
          this.attackableTiles.add(k);
        }
        continue;
      }
      if (u.team !== unit.team) {
        this.attackableTiles.add(k);
      } else if (u !== unit && this.canUnitAssist(unit)) {
        if (unit.role === 'support' || u.currentHp < u.maxHp) {
          this.assistableTiles.add(k);
        }
      }
    }
  }

  async moveUnit(x, y) {
    const unit = this.selectedUnit;
    if (!unit) return;
    const entry = this.reachableInfo.get(`${x},${y}`);
    if (!entry) return;

    this.gameState = 'animating';
    this.reachableInfo = new Map();
    SoundFX.move();
    await this.animateUnitPath(unit, entry.path);

    unit.hasMoved = true;
    this.actionMode = 'auto';
    this.gameState = 'targeting';
    this.refreshTargetRanges(unit);
    this.updateActionPanel();
    this.updateForecastUI();
  }

  async animateUnitPath(unit, path) {
    for (const step of path) {
      const startX = unit.renderX;
      const startY = unit.renderY;
      const frames = 6;
      for (let f = 1; f <= frames; f++) {
        const t = f / frames;
        unit.renderX = startX + (step.x - startX) * t;
        unit.renderY = startY + (step.y - startY) * t;
        await this.sleep(16);
      }
      unit.x = step.x;
      unit.y = step.y;
      unit.renderX = step.x;
      unit.renderY = step.y;
    }
  }

  undoMove() {
    if (!this.selectedUnit || !this.originPos || !this.selectedUnit.hasMoved || this.selectedUnit.hasActed) return;
    this.selectedUnit.x = this.originPos.x;
    this.selectedUnit.y = this.originPos.y;
    this.selectedUnit.renderX = this.originPos.x;
    this.selectedUnit.renderY = this.originPos.y;
    this.selectedUnit.hasMoved = false;
    this.actionMode = 'auto';
    this.reachableInfo = this.getReachableTiles(this.selectedUnit);
    this.gameState = 'unitSelected';
    this.refreshTargetRanges(this.selectedUnit);
    this.updateActionPanel();
    this.updateForecastUI();
    SoundFX.cancel();
  }

  deselectUnit() {
    if (this.selectedUnit && this.selectedUnit.hasMoved && !this.selectedUnit.hasActed) {
      this.undoMove();
    }
    this.selectedUnit = null;
    this.originPos = null;
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();
    if (this.currentPlayer === 'player' && this.gameState !== 'victory' && this.gameState !== 'gameOver') {
      this.gameState = 'playing';
    }
    this.updateActionPanel();
    this.updateForecastUI();
    SoundFX.cancel();
  }

  handleCancelOrUndo() {
    if (!this.selectedUnit || this.gameState === 'animating' || this.currentPlayer !== 'player') return;
    if (this.selectedUnit.hasMoved && !this.selectedUnit.hasActed) {
      this.undoMove();
    } else {
      this.deselectUnit();
    }
  }

  setActionMode(mode) {
    if (!this.selectedUnit) return;
    this.actionMode = mode;
    this.refreshTargetRanges(this.selectedUnit);
    this.updateActionPanel();
    SoundFX.select();
  }

  commitWait() {
    if (!this.selectedUnit) return;
    const u = this.selectedUnit;
    u.hasActed = true;
    this.addLog(`${u.name} holds position.`, 'player');
    this.finishUnitAction();
    SoundFX.select();
  }

  async performAttack(attacker, defender) {
    if (this.distance(attacker.x, attacker.y, defender.x, defender.y) > attacker.attackRange) return;
    this.gameState = 'animating';
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();

    const fc = this.calculateForecast(attacker, defender);
    const elemColor = ELEMENT_COLORS[attacker.element] || '#fff';

    // Initial strike(s)
    for (let h = 0; h < fc.atkHits; h++) {
      if (defender.currentHp <= 0) break;
      const isCrit = Math.random() * 100 < fc.critChance;
      const dmg = isCrit ? Math.round(fc.perHit * 1.5) : fc.perHit;
      await this.lungeUnit(attacker, defender);
      SoundFX.attack(isCrit);
      this.spawnBurstParticles(defender.x, defender.y, elemColor, isCrit ? 18 : 10);
      if (isCrit) this.triggerShake(6, 180);

      defender.currentHp = Math.max(0, defender.currentHp - dmg);
      if (attacker.team === 'player') this.stats.damageDealt += dmg;

      this.spawnFloatingText(
        defender.x,
        defender.y,
        isCrit ? `-${dmg}! CRIT` : `-${dmg}`,
        isCrit ? '#fde047' : '#fb7185'
      );
      this.addLog(
        `${attacker.name} hits ${defender.name} for ${dmg}${isCrit ? ' (CRIT!)' : ''}.`,
        attacker.team === 'player' ? 'player' : 'enemy'
      );

      if (attacker.role === 'debuffer' && defender.currentHp > 0) {
        const statusType = attacker.burst?.status || 'blind';
        this.applyStatus(defender, statusType, 2);
      }

      attacker.gauge = Math.min(100, attacker.gauge + 22);
      defender.gauge = Math.min(100, defender.gauge + 18);
      await this.sleep(160);
    }

    if (defender.currentHp === 0) {
      this.handleDefeat(defender);
    } else if (fc.canCounter) {
      // Counterattack
      const cColor = ELEMENT_COLORS[defender.element] || '#fff';
      for (let h = 0; h < fc.counterHits; h++) {
        if (attacker.currentHp <= 0) break;
        await this.lungeUnit(defender, attacker);
        SoundFX.attack(false);
        this.spawnBurstParticles(attacker.x, attacker.y, cColor, 10);
        attacker.currentHp = Math.max(0, attacker.currentHp - fc.counterPerHit);
        if (defender.team === 'player') this.stats.damageDealt += fc.counterPerHit;

        this.spawnFloatingText(attacker.x, attacker.y, `-${fc.counterPerHit}`, '#fda4af');
        this.addLog(
          `${defender.name} counters ${attacker.name} for ${fc.counterPerHit}.`,
          defender.team === 'player' ? 'player' : 'enemy'
        );
        defender.gauge = Math.min(100, defender.gauge + 18);
        attacker.gauge = Math.min(100, attacker.gauge + 15);
        await this.sleep(150);
      }
      if (attacker.currentHp === 0) {
        this.handleDefeat(attacker);
      }
    }

    attacker.hasActed = true;
    this.computeDangerZone();
    this.finishUnitAction();
  }

  async performAssist(actor, target) {
    this.gameState = 'animating';
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();

    await this.lungeUnit(actor, target);
    if (actor.role === 'healer') {
      const heal = this.getHealAmount(actor);
      const actual = Math.min(target.maxHp - target.currentHp, heal);
      target.currentHp += actual;
      target.statuses = target.statuses.filter(s => s.type !== 'burn' && s.type !== 'blind' && s.type !== 'slow');
      if (actor.team === 'player') this.stats.healingDone += actual;
      SoundFX.heal();
      this.spawnBurstParticles(target.x, target.y, '#4ade80', 14);
      this.spawnFloatingText(target.x, target.y, `+${actual} HP`, '#4ade80');
      this.addLog(`${actor.name} heals ${target.name} (+${actual} HP).`, 'heal');
    } else {
      this.applyStatus(target, 'atkBuff', 2);
      this.applyStatus(target, 'spdBuff', 2);
      target.gauge = Math.min(100, target.gauge + 20);
      SoundFX.buff();
      this.spawnBurstParticles(target.x, target.y, '#fde047', 14);
      this.spawnFloatingText(target.x, target.y, 'RALLY +ATK/SPD', '#fde047');
      this.addLog(`${actor.name} inspires ${target.name} (+ATK/SPD & +20⚡).`, 'burst');
    }

    actor.gauge = Math.min(100, actor.gauge + 25);
    actor.hasActed = true;
    await this.sleep(180);
    this.finishUnitAction();
  }

  async useBurst() {
    if (!this.selectedUnit || this.currentPlayer !== 'player' || this.gameState === 'animating') return;
    const unit = this.selectedUnit;
    if (unit.hasActed || unit.gauge < unit.burst.gaugeCost) return;

    this.gameState = 'animating';
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();

    SoundFX.burst();
    this.triggerShake(7, 260);
    this.stats.burstsUsed += 1;
    const elemColor = ELEMENT_COLORS[unit.element] || '#38bdf8';
    this.spawnBurstParticles(unit.x, unit.y, elemColor, 24);
    this.spawnFloatingText(unit.x, unit.y, `⚡ ${unit.burst.name}`, '#fde047');

    const bType = unit.burst.type;
    const allies = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
    const nearbyEnemies = this.units
      .filter(u => u.team === 'enemy' && u.currentHp > 0 && this.distance(unit.x, unit.y, u.x, u.y) <= unit.attackRange + 1)
      .sort((a, b) => this.distance(unit.x, unit.y, a.x, a.y) - this.distance(unit.x, unit.y, b.x, b.y));

    if (bType === 'party_heal') {
      const healAmt = Math.round(this.getEffectiveAtk(unit) * 1.6 + 90);
      allies.forEach(a => {
        const gain = Math.min(a.maxHp - a.currentHp, healAmt);
        a.currentHp += gain;
        a.statuses = a.statuses.filter(s => s.type !== 'burn' && s.type !== 'blind' && s.type !== 'slow');
        this.stats.healingDone += gain;
        this.spawnBurstParticles(a.x, a.y, '#4ade80', 10);
        this.spawnFloatingText(a.x, a.y, `+${healAmt}`, '#4ade80');
      });
      this.addLog(`${unit.name} unleashed ${unit.burst.name}! Party healed (+${healAmt}).`, 'heal');
    } else if (bType === 'support_nova') {
      allies.forEach(a => {
        this.applyStatus(a, 'atkBuff', 2);
        this.applyStatus(a, 'spdBuff', 2);
        this.spawnBurstParticles(a.x, a.y, '#fde047', 10);
        this.spawnFloatingText(a.x, a.y, '+ATK/SPD', '#fde047');
      });
      if (nearbyEnemies.length > 0) {
        const tgt = nearbyEnemies[0];
        const dmg = Math.max(40, Math.round(this.getEffectiveAtk(unit) * unit.burst.damageMultiplier - this.getEffectiveDef(tgt) * 0.35));
        tgt.currentHp = Math.max(0, tgt.currentHp - dmg);
        this.stats.damageDealt += dmg;
        this.spawnBurstParticles(tgt.x, tgt.y, elemColor, 16);
        this.spawnFloatingText(tgt.x, tgt.y, `-${dmg}⚡`, '#fde047');
        this.addLog(`${unit.name} cast ${unit.burst.name}: +Buffs & ${dmg} dmg to ${tgt.name}!`, 'burst');
        if (tgt.currentHp === 0) this.handleDefeat(tgt);
      } else {
        this.addLog(`${unit.name} cast ${unit.burst.name}: Party empowered!`, 'burst');
      }
    } else if (bType === 'tank_bash') {
      this.applyStatus(unit, 'defBuff', 3);
      if (nearbyEnemies.length > 0) {
        for (const tgt of nearbyEnemies.slice(0, 2)) {
          const dmg = Math.max(45, Math.round(this.getEffectiveAtk(unit) * unit.burst.damageMultiplier - this.getEffectiveDef(tgt) * 0.35));
          tgt.currentHp = Math.max(0, tgt.currentHp - dmg);
          this.stats.damageDealt += dmg;
          this.spawnBurstParticles(tgt.x, tgt.y, elemColor, 14);
          this.spawnFloatingText(tgt.x, tgt.y, `-${dmg}🛡️`, '#38bdf8');
          if (tgt.currentHp === 0) this.handleDefeat(tgt);
        }
        this.addLog(`${unit.name} triggered ${unit.burst.name} (+40% DEF & shockwave)!`, 'burst');
      } else {
        this.addLog(`${unit.name} fortified with ${unit.burst.name} (+40% DEF)!`, 'burst');
      }
    } else {
      if (nearbyEnemies.length === 0) {
        this.spawnFloatingText(unit.x, unit.y, 'No target in range!', '#fb7185');
        this.addLog(`${unit.name}: no enemy in burst range (${unit.attackRange + 1} tiles)!`, 'enemy');
        SoundFX.cancel();
        this.gameState = unit.hasMoved ? 'targeting' : 'unitSelected';
        this.refreshTargetRanges(unit);
        this.updateActionPanel();
        return;
      }
      const tgt = nearbyEnemies[0];
      const mult = this.getElementAdvantage(unit.element, tgt.element) * unit.burst.damageMultiplier;
      const dmg = Math.max(60, Math.round((this.getEffectiveAtk(unit) * 1.45 - this.getEffectiveDef(tgt) * 0.4) * mult));
      tgt.currentHp = Math.max(0, tgt.currentHp - dmg);
      this.stats.damageDealt += dmg;
      this.spawnBurstParticles(tgt.x, tgt.y, elemColor, 20);
      this.spawnFloatingText(tgt.x, tgt.y, `-${dmg}⚡`, '#fde047');

      if (bType === 'drain_heal') {
        const healAmt = Math.round(dmg * 0.65);
        allies.forEach(a => {
          const gain = Math.min(a.maxHp - a.currentHp, healAmt);
          a.currentHp += gain;
          this.stats.healingDone += gain;
        });
        this.spawnFloatingText(unit.x, unit.y, `+${healAmt} HP`, '#4ade80');
      } else if (bType === 'debuff_strike' && tgt.currentHp > 0) {
        this.applyStatus(tgt, unit.burst.status || 'blind', 2);
      }

      this.addLog(`${unit.name} unleashed ${unit.burst.name} on ${tgt.name} for ${dmg} dmg!`, 'burst');
      if (tgt.currentHp === 0) this.handleDefeat(tgt);
    }

    unit.gauge -= unit.burst.gaugeCost;
    unit.hasActed = true;
    await this.sleep(240);
    this.computeDangerZone();
    this.finishUnitAction();
  }

  handleDefeat(unit) {
    this.spawnBurstParticles(unit.x, unit.y, '#ffffff', 22);
    this.spawnFloatingText(unit.x, unit.y, 'DEFEATED!', '#f43f5e');
    this.addLog(`${unit.name} was defeated!`, unit.team === 'enemy' ? 'burst' : 'enemy');
    if (unit.team === 'enemy') this.stats.enemiesDefeated += 1;
    this.units = this.units.filter(u => u !== unit);
  }

  async lungeUnit(attacker, target) {
    const dx = Math.sign(target.x - attacker.x) * 0.25;
    const dy = Math.sign(target.y - attacker.y) * 0.25;
    const ox = attacker.x;
    const oy = attacker.y;
    attacker.renderX = ox + dx;
    attacker.renderY = oy + dy;
    await this.sleep(75);
    attacker.renderX = ox;
    attacker.renderY = oy;
  }

  finishUnitAction() {
    this.selectedUnit = null;
    this.originPos = null;
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();

    if (this.checkVictoryCondition()) return;

    if (this.currentPlayer === 'player') {
      this.gameState = 'playing';
      this.updateHUD();
      this.updateActionPanel();
      this.updateForecastUI();

      const remaining = this.units.filter(u => u.team === 'player' && u.currentHp > 0 && !u.hasActed);
      if (this.autoEndTurn && remaining.length === 0) {
        setTimeout(() => {
          if (this.currentPlayer === 'player' && this.gameState === 'playing') {
            this.endPlayerPhase();
          }
        }, 320);
      }
    }
  }

  // ── Turn / Phase Flow ──
  endPlayerPhase() {
    this.selectedUnit = null;
    this.originPos = null;
    this.reachableInfo = new Map();
    this.attackableTiles = new Set();
    this.assistableTiles = new Set();
    this.units.filter(u => u.team === 'player').forEach(u => {
      u.hasMoved = false;
      u.hasActed = false;
    });
    this.currentPlayer = 'enemy';
    this.gameState = 'enemyTurn';
    this.updateHUD();
    this.updateActionPanel();
    this.updateForecastUI();
    this.showPhaseBanner('ENEMY PHASE', `Turn ${this.currentTurn}`, false);
    SoundFX.phase(false);

    setTimeout(() => this.runEnemyPhase(), 650);
  }

  async runEnemyPhase() {
    this.tickTeamStatuses('enemy');
    if (this.checkVictoryCondition()) return;

    const enemies = this.units.filter(u => u.team === 'enemy' && u.currentHp > 0);
    for (const enemy of enemies) {
      if (this.gameState !== 'enemyTurn') return;
      const players = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
      if (players.length === 0) break;

      this.updateInspector(enemy);

      // Enemy healer logic if wounded ally nearby
      if (enemy.role === 'healer') {
        const reach = this.getReachableTiles(enemy);
        const candidates = [{ x: enemy.x, y: enemy.y, path: [] }];
        for (const [k, info] of reach.entries()) {
          const [cx, cy] = k.split(',').map(Number);
          candidates.push({ x: cx, y: cy, path: info.path });
        }
        const hurtAllies = this.units.filter(u => u.team === 'enemy' && u !== enemy && u.currentHp > 0 && u.currentHp < u.maxHp * 0.65);
        let healPlan = null;
        for (const ally of hurtAllies) {
          for (const pos of candidates) {
            if (this.distance(pos.x, pos.y, ally.x, ally.y) <= enemy.attackRange) {
              healPlan = { pos, ally };
              break;
            }
          }
          if (healPlan) break;
        }
        if (healPlan) {
          if (healPlan.pos.path.length > 0) {
            SoundFX.move();
            await this.animateUnitPath(enemy, healPlan.pos.path);
          }
          await this.performAssist(enemy, healPlan.ally);
          if (this.checkVictoryCondition()) return;
          this.gameState = 'enemyTurn';
          await this.sleep(240);
          continue;
        }
      }

      // Pick best offensive move + target
      const reach = this.getReachableTiles(enemy);
      const positions = [{ x: enemy.x, y: enemy.y, path: [] }];
      for (const [k, info] of reach.entries()) {
        const [cx, cy] = k.split(',').map(Number);
        positions.push({ x: cx, y: cy, path: info.path });
      }

      let bestAttack = null;
      let bestScore = -Infinity;
      for (const pos of positions) {
        for (const p of players) {
          if (this.distance(pos.x, pos.y, p.x, p.y) <= enemy.attackRange) {
            const origX = enemy.x;
            const origY = enemy.y;
            enemy.x = pos.x;
            enemy.y = pos.y;
            const fc = this.calculateForecast(enemy, p);
            enemy.x = origX;
            enemy.y = origY;

            let score = fc.totalDamage - fc.totalCounter * 0.45;
            if (fc.totalDamage >= p.currentHp) score += 500;
            if (fc.elemMult > 1) score += 45;
            if (score > bestScore) {
              bestScore = score;
              bestAttack = { pos, target: p };
            }
          }
        }
      }

      if (bestAttack) {
        if (bestAttack.pos.path.length > 0) {
          SoundFX.move();
          await this.animateUnitPath(enemy, bestAttack.pos.path);
        }
        await this.performAttack(enemy, bestAttack.target);
        if (this.checkVictoryCondition()) return;
        this.gameState = 'enemyTurn';
      } else {
        // Move closer to nearest player
        let nearest = players[0];
        let minDist = this.distance(enemy.x, enemy.y, nearest.x, nearest.y);
        players.forEach(p => {
          const d = this.distance(enemy.x, enemy.y, p.x, p.y);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        });
        let bestMove = null;
        let bestDist = minDist;
        for (const pos of positions) {
          const d = this.distance(pos.x, pos.y, nearest.x, nearest.y);
          if (d < bestDist) {
            bestDist = d;
            bestMove = pos;
          }
        }
        if (bestMove && bestMove.path.length > 0) {
          SoundFX.move();
          await this.animateUnitPath(enemy, bestMove.path);
        }
        enemy.hasActed = true;
      }

      await this.sleep(200);
    }

    if (this.gameState !== 'enemyTurn') return;

    this.units.filter(u => u.team === 'enemy').forEach(u => {
      u.hasMoved = false;
      u.hasActed = false;
    });
    this.currentPlayer = 'player';
    this.currentTurn += 1;

    if (this.checkVictoryCondition()) return;

    this.tickTeamStatuses('player');
    this.computeDangerZone();
    this.gameState = 'playing';
    this.updateHUD();
    this.showPhaseBanner('PLAYER PHASE', `Turn ${this.currentTurn}`, true);
    SoundFX.phase(true);
  }

  checkVictoryCondition() {
    if (this.gameState === 'victory' || this.gameState === 'gameOver') return true;
    const players = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
    const enemies = this.units.filter(u => u.team === 'enemy' && u.currentHp > 0);

    if (players.length === 0) {
      this.endBattle(false, 'Your entire squad fell in battle.', 'Team Wiped Out (Defeat)');
      return true;
    }

    if (this.currentMap.victoryCondition === 'defeat_all' && enemies.length === 0) {
      this.endBattle(true, 'All enemy forces routed from the battlefield!', 'Map Cleared (Victory)');
      return true;
    }

    if (this.currentMap.victoryCondition === 'defeat_boss') {
      const bossAlive = enemies.some(e => e.isBoss || e.id === 'unit_048');
      if (!bossAlive) {
        this.endBattle(true, 'Archspirit Sylvareine has fallen! Stronghold liberated!', 'Boss Defeated (Victory)');
        return true;
      }
    }

    if (this.currentMap.victoryCondition === 'survive') {
      if (enemies.length === 0 || this.currentTurn > this.currentMap.turnLimit) {
        const msg = enemies.length === 0
          ? 'Every arena challenger defeated!'
          : `Survived all ${this.currentMap.turnLimit} rounds in the Colosseum!`;
        this.endBattle(true, msg, 'Arena Survived (Victory)');
        return true;
      }
    }

    if (this.currentTurn > this.currentMap.turnLimit) {
      this.endBattle(false, `Turn limit (${this.currentMap.turnLimit}) expired before completing objective.`, 'Turn Limit Reached (Defeat)');
      return true;
    }

    return false;
  }

  endBattle(isVictory, message, telemetryReason) {
    this.gameState = isVictory ? 'victory' : 'gameOver';
    const survivors = this.units.filter(u => u.team === 'player' && u.currentHp > 0).length;
    const totalDeploy = this.currentMap.playerDeploy.length;
    const clearTurns = Math.min(this.currentTurn, this.currentMap.turnLimit);

    let rank = 'B';
    if (isVictory) {
      if (survivors === totalDeploy && clearTurns <= Math.ceil(this.currentMap.turnLimit * 0.65)) rank = 'S';
      else if (survivors >= Math.ceil(totalDeploy * 0.7)) rank = 'A';
      this.saveMapClear(this.currentMap.id, clearTurns, rank);
      SoundFX.victory();
    } else {
      rank = 'F';
      SoundFX.defeat();
    }

    this.dom.resultCard.classList.toggle('victory', isVictory);
    this.dom.resultCard.classList.toggle('defeat', !isVictory);
    this.dom.resultRank.textContent = rank;
    this.dom.resultTitle.textContent = isVictory ? 'VICTORY!' : 'DEFEAT';
    this.dom.resultMessage.textContent = message;
    this.dom.resultStats.innerHTML = `
      <div class="res-stat"><span>Turns Taken</span><strong>${clearTurns}</strong></div>
      <div class="res-stat"><span>Survivors</span><strong>${survivors}/${totalDeploy}</strong></div>
      <div class="res-stat"><span>Damage Dealt</span><strong>${this.stats.damageDealt.toLocaleString()}</strong></div>
      <div class="res-stat"><span>Bursts / Heals</span><strong>${this.stats.burstsUsed}⚡ / ${this.stats.healingDone}💚</strong></div>
    `;
    this.dom.btnNextMap.classList.toggle('hidden', !isVictory);
    this.dom.resultOverlay.classList.remove('hidden');
    this.sendTelemetryEnd(telemetryReason);
  }

  // ── Input Handlers ──
  handleMouseMove(e) {
    if (!this.currentMap || this.gameState === 'menu') return;
    const pos = this.getCanvasCoords(e);
    const tx = Math.floor((pos.x - this.offsetX) / this.tileSize);
    const ty = Math.floor((pos.y - this.offsetY) / this.tileSize);
    if (tx < 0 || tx >= this.currentMap.width || ty < 0 || ty >= this.currentMap.height) {
      this.hoveredTile = null;
      this.updateForecastUI();
      return;
    }
    if (this.hoveredTile && this.hoveredTile.x === tx && this.hoveredTile.y === ty) return;
    this.hoveredTile = { x: tx, y: ty };
    this.updateTerrainPanel(tx, ty);

    const hoveredUnit = this.units.find(u => u.x === tx && u.y === ty && u.currentHp > 0);
    if (hoveredUnit && !this.selectedUnit) {
      this.updateInspector(hoveredUnit);
    } else if (hoveredUnit && this.selectedUnit && hoveredUnit !== this.selectedUnit) {
      this.updateInspector(hoveredUnit);
    } else if (this.selectedUnit) {
      this.updateInspector(this.selectedUnit);
    }
    this.updateForecastUI();
  }

  handleClick(x, y) {
    if (!this.currentMap || this.currentPlayer !== 'player' || !this.isPlayerInteractive()) return;

    const tx = Math.floor((x - this.offsetX) / this.tileSize);
    const ty = Math.floor((y - this.offsetY) / this.tileSize);
    if (tx < 0 || tx >= this.currentMap.width || ty < 0 || ty >= this.currentMap.height) return;

    const key = `${tx},${ty}`;
    const clickedUnit = this.units.find(u => u.x === tx && u.y === ty && u.currentHp > 0);

    if (this.gameState === 'playing') {
      if (clickedUnit && clickedUnit.team === 'player' && !clickedUnit.hasActed) {
        this.selectUnit(clickedUnit);
      } else if (clickedUnit) {
        this.updateInspector(clickedUnit);
        SoundFX.select();
      }
      return;
    }

    if (this.gameState === 'unitSelected') {
      if (clickedUnit && clickedUnit === this.selectedUnit) {
        this.gameState = 'targeting';
        this.refreshTargetRanges(this.selectedUnit);
        this.updateActionPanel();
        return;
      }
      if (clickedUnit && clickedUnit.team === 'enemy' && this.attackableTiles.has(key)) {
        this.performAttack(this.selectedUnit, clickedUnit);
        return;
      }
      if (clickedUnit && clickedUnit.team === 'player' && clickedUnit !== this.selectedUnit && this.assistableTiles.has(key) && (this.actionMode === 'assist' || this.selectedUnit.role === 'healer')) {
        this.performAssist(this.selectedUnit, clickedUnit);
        return;
      }
      if (this.reachableInfo.has(key)) {
        this.moveUnit(tx, ty);
        return;
      }
      if (clickedUnit && clickedUnit.team === 'player' && !clickedUnit.hasActed) {
        this.selectUnit(clickedUnit);
        return;
      }
      this.deselectUnit();
      return;
    }

    if (this.gameState === 'targeting') {
      if (clickedUnit && clickedUnit.team === 'enemy' && this.attackableTiles.has(key)) {
        this.performAttack(this.selectedUnit, clickedUnit);
        return;
      }
      if (clickedUnit && clickedUnit.team === 'player' && clickedUnit !== this.selectedUnit && this.assistableTiles.has(key)) {
        this.performAssist(this.selectedUnit, clickedUnit);
        return;
      }
      if (clickedUnit && clickedUnit === this.selectedUnit) {
        this.commitWait();
      }
    }
  }

  handleKeyPress(e) {
    if (this.gameState === 'menu') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.handleCancelOrUndo();
    } else if (e.key === 'Enter' && this.currentPlayer === 'player' && this.isPlayerInteractive()) {
      e.preventDefault();
      this.endPlayerPhase();
    } else if ((e.key === 'b' || e.key === 'B') && this.currentPlayer === 'player') {
      this.useBurst();
    } else if (e.key === 'x' || e.key === 'X') {
      this.toggleDangerZone();
    } else if (e.key === 'm' || e.key === 'M') {
      this.dom.btnSfx.click();
    }
  }

  // ── UI Updates ──
  updateHUD() {
    this.dom.turnPill.textContent = `TURN ${this.currentTurn} / ${this.currentMap.turnLimit}`;
    this.dom.phasePill.textContent = this.currentPlayer === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE';
    this.dom.phasePill.className = `phase-pill ${this.currentPlayer}`;
    const readyCount = this.units.filter(u => u.team === 'player' && u.currentHp > 0 && !u.hasActed).length;
    this.dom.btnEndTurn.textContent = readyCount > 0 ? `⏭ End Turn (${readyCount})` : '⏭ End Turn';
    this.dom.btnEndTurn.disabled = this.currentPlayer !== 'player';
  }

  updateInspector(unit) {
    if (!unit) {
      this.dom.unitEmpty.classList.remove('hidden');
      this.dom.unitDetails.classList.add('hidden');
      return;
    }
    this.inspectedUnit = unit;
    this.dom.unitEmpty.classList.add('hidden');
    this.dom.unitDetails.classList.remove('hidden');

    const elem = ELEMENT_META[unit.element] || ELEMENT_META.fire;
    this.dom.inspSprite.src = unit.sprite;
    this.dom.inspElemBadge.textContent = elem.icon;
    this.dom.inspName.textContent = unit.name;
    this.dom.inspTeamTag.textContent = unit.isBoss ? 'BOSS' : (unit.team === 'player' ? 'ALLY' : 'ENEMY');
    this.dom.inspTeamTag.className = `team-tag ${unit.isBoss ? 'boss' : (unit.team === 'player' ? 'ally' : 'enemy')}`;
    this.dom.inspRole.textContent = `${ROLE_ICONS[unit.role] || ''} ${ROLE_LABELS[unit.role] || unit.role} • ${'★'.repeat(unit.stars)}`;

    const statusLabels = {
      atkBuff: ['+ATK', 'buff'],
      defBuff: ['+DEF', 'buff'],
      spdBuff: ['+SPD', 'buff'],
      burn: ['BURN', 'debuff'],
      blind: ['BLIND', 'debuff'],
      slow: ['SLOW', 'debuff']
    };
    this.dom.inspStatuses.innerHTML = unit.statuses.map(s => {
      const [lbl, cls] = statusLabels[s.type] || [s.type, 'buff'];
      return `<span class="status-badge ${cls}">${lbl} ${s.turns}T</span>`;
    }).join('');

    const hpPct = Math.max(0, Math.min(100, (unit.currentHp / unit.maxHp) * 100));
    this.dom.inspHpFill.style.width = `${hpPct}%`;
    this.dom.inspHpFill.classList.toggle('low', hpPct < 30);
    this.dom.inspHpText.textContent = `${unit.currentHp}/${unit.maxHp}`;

    this.dom.inspGaugeFill.style.width = `${unit.gauge}%`;
    this.dom.inspGaugeText.textContent = `${unit.gauge}/100`;

    this.dom.inspAtk.textContent = this.getEffectiveAtk(unit);
    this.dom.inspDef.textContent = this.getEffectiveDef(unit);
    this.dom.inspSpd.textContent = this.getEffectiveSpd(unit);
    this.dom.inspRange.textContent = `${unit.moveRange} / ${unit.attackRange}`;

    this.dom.inspBurstName.textContent = `⚡ ${unit.burst.name}`;
    this.dom.inspBurstCost.textContent = `${unit.burst.gaugeCost}⚡`;
    this.dom.inspBurstDesc.textContent = unit.burst.description;
  }

  updateActionPanel() {
    const u = this.selectedUnit;
    if (!u || this.currentPlayer !== 'player' || !this.isPlayerInteractive()) {
      this.dom.actionPanel.classList.add('hidden');
      return;
    }
    this.dom.actionPanel.classList.remove('hidden');

    const enemiesReady = this.getValidEnemiesInRange(u).length > 0;
    const alliesReady = this.getValidAlliesInAssistRange(u).length > 0;

    this.dom.cmdAttack.disabled = !enemiesReady;
    this.dom.cmdAttack.classList.toggle('active-mode', this.actionMode === 'attack');

    const canAssist = this.canUnitAssist(u);
    this.dom.cmdAssist.classList.toggle('hidden', !canAssist);
    this.dom.cmdAssist.textContent = u.role === 'healer' ? '💚 Heal' : '✨ Rally';
    this.dom.cmdAssist.disabled = !alliesReady;
    this.dom.cmdAssist.classList.toggle('active-mode', this.actionMode === 'assist');

    this.dom.cmdBurst.disabled = u.gauge < u.burst.gaugeCost;
    this.dom.cmdUndo.disabled = !u.hasMoved;
  }

  updateForecastUI() {
    const u = this.selectedUnit;
    if (!u || !this.hoveredTile || this.currentPlayer !== 'player') {
      this.dom.forecastPanel.classList.add('hidden');
      return;
    }
    const target = this.units.find(x => x.x === this.hoveredTile.x && x.y === this.hoveredTile.y && x.currentHp > 0);
    if (!target || target === u) {
      this.dom.forecastPanel.classList.add('hidden');
      return;
    }

    const key = `${target.x},${target.y}`;
    if (target.team === 'enemy' && this.attackableTiles.has(key)) {
      const fc = this.calculateForecast(u, target);
      this.dom.forecastPanel.classList.remove('hidden');
      this.dom.forecastHeader.textContent = `BATTLE FORECAST (COVER ${fc.coverPct}%)`;
      this.dom.fcAtkName.textContent = u.name;
      this.dom.fcAtkDmg.className = 'fc-dmg';
      this.dom.fcAtkDmg.textContent = fc.atkHits > 1 ? `${fc.perHit}×2` : `${fc.perHit}`;
      this.dom.fcAtkSub.textContent = `${fc.critChance}% CRIT`;

      this.dom.fcElemAdv.textContent = `${fc.elemMult.toFixed(2).replace(/\.00$/, '.0')}×`;
      this.dom.fcElemAdv.className = `adv-pill ${fc.elemMult > 1 ? 'good' : fc.elemMult < 1 ? 'bad' : 'neutral'}`;

      this.dom.fcDefName.textContent = target.name;
      this.dom.fcDefDmg.className = 'fc-dmg counter';
      this.dom.fcDefDmg.textContent = fc.canCounter ? (fc.counterHits > 1 ? `${fc.counterPerHit}×2` : `${fc.counterPerHit}`) : '—';
      this.dom.fcDefSub.textContent = fc.canCounter ? 'COUNTER' : 'NO COUNTER';
      return;
    }

    if (target.team === 'player' && this.assistableTiles.has(key)) {
      this.dom.forecastPanel.classList.remove('hidden');
      if (u.role === 'healer') {
        const healAmt = this.getHealAmount(u);
        this.dom.forecastHeader.textContent = 'HEAL FORECAST';
        this.dom.fcAtkName.textContent = u.name;
        this.dom.fcAtkDmg.className = 'fc-dmg heal';
        this.dom.fcAtkDmg.textContent = `+${healAmt}`;
        this.dom.fcAtkSub.textContent = 'CLEANSE';
        this.dom.fcElemAdv.textContent = '💚';
        this.dom.fcElemAdv.className = 'adv-pill good';
        this.dom.fcDefName.textContent = target.name;
        this.dom.fcDefDmg.className = 'fc-dmg heal';
        this.dom.fcDefDmg.textContent = `${Math.min(target.maxHp, target.currentHp + healAmt)}`;
        this.dom.fcDefSub.textContent = `/${target.maxHp} HP`;
      } else {
        this.dom.forecastHeader.textContent = 'RALLY FORECAST';
        this.dom.fcAtkName.textContent = u.name;
        this.dom.fcAtkDmg.className = 'fc-dmg';
        this.dom.fcAtkDmg.textContent = '+25%';
        this.dom.fcAtkSub.textContent = 'ATK & SPD';
        this.dom.fcElemAdv.textContent = '✨';
        this.dom.fcElemAdv.className = 'adv-pill good';
        this.dom.fcDefName.textContent = target.name;
        this.dom.fcDefDmg.className = 'fc-dmg';
        this.dom.fcDefDmg.textContent = '+20⚡';
        this.dom.fcDefSub.textContent = 'GAUGE';
      }
      return;
    }

    this.dom.forecastPanel.classList.add('hidden');
  }

  updateTerrainPanel(tx, ty) {
    const tKey = this.currentMap.terrain[ty][tx];
    const t = TERRAIN[tKey];
    this.dom.terrIcon.textContent = t.icon;
    this.dom.terrName.textContent = t.name;
    this.dom.terrStats.textContent = t.impassable
      ? 'Impassable Terrain'
      : `Move Cost: ${t.moveCost} • Cover: ${t.coverPct}% (+${t.defenseBonus} DEF)`;
  }

  addLog(text, type = 'normal') {
    this.battleLog.unshift({ text, type });
    if (this.battleLog.length > 25) this.battleLog.pop();
    this.dom.battleLogEl.innerHTML = this.battleLog.slice(0, 4).map(l =>
      `<div class="log-entry ${l.type}">${l.text}</div>`
    ).join('');
  }

  showPhaseBanner(title, sub, isPlayer) {
    if (this.phaseBannerTimer) clearTimeout(this.phaseBannerTimer);
    const banner = this.dom.phaseBanner;
    banner.classList.remove('hidden', 'player', 'enemy');
    void banner.offsetWidth;
    banner.classList.add(isPlayer ? 'player' : 'enemy');
    this.dom.phaseBannerTitle.textContent = title;
    this.dom.phaseBannerSub.textContent = sub;
    this.phaseBannerTimer = setTimeout(() => banner.classList.add('hidden'), 900);
  }

  // ── Visual FX & Render Loop ──
  spawnFloatingText(tx, ty, text, color) {
    this.floatingTexts.push({
      x: this.offsetX + tx * this.tileSize + this.tileSize / 2,
      y: this.offsetY + ty * this.tileSize + 10,
      text,
      color,
      life: 1.0
    });
  }

  spawnBurstParticles(tx, ty, color, count = 12) {
    const cx = this.offsetX + tx * this.tileSize + this.tileSize / 2;
    const cy = this.offsetY + ty * this.tileSize + this.tileSize / 2;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.2 + Math.random() * 2.5;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 2.5,
        color,
        life: 1.0
      });
    }
  }

  triggerShake(intensity, durationMs) {
    this.shakeIntensity = intensity;
    this.shakeTime = performance.now() + durationMs;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  startRenderLoop() {
    const loop = () => {
      this.animFrame++;
      this.render();
      requestAnimationFrame(loop);
    };
    loop();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.gameState === 'menu' || !this.currentMap) {
      ctx.restore();
      return;
    }

    if (performance.now() < this.shakeTime) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    this.renderTerrain(ctx);
    this.renderOverlays(ctx);
    this.renderUnits(ctx);
    this.renderCursor(ctx);
    this.renderEffects(ctx);
    ctx.restore();
  }

  renderTerrain(ctx) {
    const map = this.currentMap;
    const s = this.tileSize;
    const t = this.animFrame * 0.05;

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const type = map.terrain[y][x];
        const tile = TERRAIN[type];
        const px = this.offsetX + x * s;
        const py = this.offsetY + y * s;

        ctx.fillStyle = tile.color;
        ctx.fillRect(px, py, s, s);

        if ((x + y) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          ctx.fillRect(px, py, s, s);
        }

        if (type === 'plains') {
          ctx.fillStyle = tile.accent;
          ctx.fillRect(px + s * 0.22, py + s * 0.65, 3, 5);
          ctx.fillRect(px + s * 0.28, py + s * 0.62, 3, 7);
          ctx.fillRect(px + s * 0.68, py + s * 0.3, 3, 5);
        } else if (type === 'forest') {
          ctx.fillStyle = '#183312';
          ctx.beginPath();
          ctx.arc(px + s * 0.36, py + s * 0.42, s * 0.22, 0, Math.PI * 2);
          ctx.arc(px + s * 0.64, py + s * 0.56, s * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = tile.accent;
          ctx.beginPath();
          ctx.arc(px + s * 0.36, py + s * 0.37, s * 0.16, 0, Math.PI * 2);
          ctx.arc(px + s * 0.64, py + s * 0.5, s * 0.14, 0, Math.PI * 2);
          ctx.fill();
        } else if (type === 'water') {
          const wave = Math.sin(t + x * 0.9 + y * 0.5) * 3;
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + 6, py + s * 0.36 + wave);
          ctx.quadraticCurveTo(px + s * 0.5, py + s * 0.28 + wave, px + s - 6, py + s * 0.38 + wave);
          ctx.moveTo(px + 8, py + s * 0.68 - wave);
          ctx.quadraticCurveTo(px + s * 0.5, py + s * 0.76 - wave, px + s - 8, py + s * 0.68 - wave);
          ctx.stroke();
        } else if (type === 'mountain') {
          ctx.fillStyle = '#4e342e';
          ctx.beginPath();
          ctx.moveTo(px + s * 0.14, py + s * 0.82);
          ctx.lineTo(px + s * 0.5, py + s * 0.18);
          ctx.lineTo(px + s * 0.86, py + s * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#d7ccc8';
          ctx.beginPath();
          ctx.moveTo(px + s * 0.4, py + s * 0.36);
          ctx.lineTo(px + s * 0.5, py + s * 0.18);
          ctx.lineTo(px + s * 0.6, py + s * 0.36);
          ctx.closePath();
          ctx.fill();
        } else if (type === 'wall') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
          ctx.strokeStyle = tile.accent;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 4, py + 4, s - 8, s / 2 - 4);
          ctx.strokeRect(px + 4, py + s / 2, s - 8, s / 2 - 4);
        } else if (type === 'castle') {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(px + 6, py + 6, s - 12, s - 12);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px + 8, py + 6, 6, 6);
          ctx.fillRect(px + s * 0.44, py + 6, 6, 6);
          ctx.fillRect(px + s - 14, py + 6, 6, 6);
        } else if (type === 'arena') {
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.25)';
          ctx.strokeRect(px + 4, py + 4, s - 8, s - 8);
        }

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, s, s);
      }
    }
  }

  renderOverlays(ctx) {
    const s = this.tileSize;
    const pulse = 0.22 + Math.sin(this.animFrame * 0.1) * 0.08;

    if (this.showDangerZone) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 1;
      for (const key of this.dangerTiles) {
        const [x, y] = key.split(',').map(Number);
        const px = this.offsetX + x * s;
        const py = this.offsetY + y * s;
        ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
        ctx.strokeRect(px + 1, py + 1, s - 2, s - 2);
      }
    }

    if (this.selectedUnit) {
      for (const key of this.reachableInfo.keys()) {
        const [x, y] = key.split(',').map(Number);
        const px = this.offsetX + x * s;
        const py = this.offsetY + y * s;
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);
      }

      for (const key of this.attackableTiles) {
        const [x, y] = key.split(',').map(Number);
        const px = this.offsetX + x * s;
        const py = this.offsetY + y * s;
        const hasEnemy = this.units.some(u => u.x === x && u.y === y && u.team !== this.selectedUnit.team && u.currentHp > 0);
        ctx.fillStyle = hasEnemy ? 'rgba(244, 63, 94, 0.45)' : 'rgba(244, 63, 94, 0.16)';
        ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
        if (hasEnemy) {
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);
        }
      }

      for (const key of this.assistableTiles) {
        const [x, y] = key.split(',').map(Number);
        const px = this.offsetX + x * s;
        const py = this.offsetY + y * s;
        ctx.fillStyle = 'rgba(34, 197, 94, 0.38)';
        ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);
      }
    }
  }

  renderUnits(ctx) {
    const s = this.tileSize;
    const sorted = [...this.units].sort((a, b) => a.renderY - b.renderY);

    for (const unit of sorted) {
      if (unit.currentHp <= 0) continue;
      const px = this.offsetX + unit.renderX * s;
      const py = this.offsetY + unit.renderY * s;
      const bob = (!unit.hasActed && unit.team === this.currentPlayer)
        ? Math.sin(this.animFrame * 0.12 + unit.x) * 1.5
        : 0;

      // Team ring base
      ctx.fillStyle = unit.isBoss
        ? 'rgba(250, 204, 21, 0.32)'
        : unit.team === 'player'
          ? (unit.hasActed ? 'rgba(100, 116, 139, 0.3)' : 'rgba(34, 197, 94, 0.25)')
          : 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath();
      ctx.ellipse(px + s * 0.5, py + s * 0.78, s * 0.34, s * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.selectedUnit === unit) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);
      }

      const img = this.imageCache[unit.id];
      const pad = Math.max(4, Math.floor(s * 0.1));
      ctx.save();
      if (unit.hasActed) ctx.globalAlpha = 0.52;
      if (img) {
        ctx.drawImage(img, px + pad, py + pad - 3 + bob, s - pad * 2, s - pad * 2);
      } else {
        ctx.fillStyle = ELEMENT_COLORS[unit.element] || '#888';
        ctx.beginPath();
        ctx.arc(px + s / 2, py + s / 2 + bob, s * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Element dot + Boss crown
      ctx.fillStyle = ELEMENT_COLORS[unit.element] || '#fff';
      ctx.beginPath();
      ctx.arc(px + s - 7, py + 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090e1a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (unit.isBoss) {
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', px + 10, py + 12);
      }

      // HP & Burst bars
      const barW = s - 10;
      const barX = px + 5;
      const hpY = py + s - 10;
      const hpPct = Math.max(0, unit.currentHp / unit.maxHp);

      ctx.fillStyle = '#090e1a';
      ctx.fillRect(barX - 1, hpY - 1, barW + 2, 6);
      ctx.fillStyle = unit.team === 'player' ? (hpPct > 0.35 ? '#4ade80' : '#f59e0b') : '#fb7185';
      ctx.fillRect(barX, hpY, barW * hpPct, 4);

      const gY = py + s - 4;
      ctx.fillStyle = '#090e1a';
      ctx.fillRect(barX, gY, barW, 2.5);
      ctx.fillStyle = unit.gauge >= unit.burst.gaugeCost ? '#fde047' : '#38bdf8';
      ctx.fillRect(barX, gY, barW * (unit.gauge / 100), 2.5);
    }
  }

  renderCursor(ctx) {
    if (!this.hoveredTile) return;
    const s = this.tileSize;
    const px = this.offsetX + this.hoveredTile.x * s;
    const py = this.offsetY + this.hoveredTile.y * s;
    const arm = 8;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + arm); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + arm, py + 2);
    ctx.moveTo(px + s - arm, py + 2); ctx.lineTo(px + s - 2, py + 2); ctx.lineTo(px + s - 2, py + arm);
    ctx.moveTo(px + 2, py + s - arm); ctx.lineTo(px + 2, py + s - 2); ctx.lineTo(px + arm, py + s - 2);
    ctx.moveTo(px + s - arm, py + s - 2); ctx.lineTo(px + s - 2, py + s - 2); ctx.lineTo(px + s - 2, py + s - arm);
    ctx.stroke();
  }

  renderEffects(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= 0.65;
      f.life -= 0.02;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  window.__ElementalTactics = new Game(canvas);
});
