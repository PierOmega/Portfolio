// Elemental Tactics - Core Game Engine

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = 54;
    this.currentMapIndex = 0;
    this.currentMap = null;
    this.units = [];
    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();
    this.currentTurn = 0;
    this.currentPlayer = 'player';
    this.gameState = 'menu';
    this.message = '';
    this.imageCache = {};
    this.sessionStartTime = 0;
    this.sessionSent = false;

    this.init();
  }

  init() {
    this.loadImages().then(() => {
      this.showMainMenu();
      this.startRenderLoop();
    });
  }

  getBoardMetrics() {
    const map = this.currentMap;
    if (!map) return { tileSize: this.tileSize, offsetX: 0, offsetY: 85 };
    const topHud = 84;
    const bottomBar = 64;
    const maxW = this.canvas.width - 40;
    const maxH = this.canvas.height - topHud - bottomBar;
    const tileSize = Math.min(54, Math.floor(maxW / map.width), Math.floor(maxH / map.height));
    const offsetX = Math.floor((this.canvas.width - map.width * tileSize) / 2);
    const offsetY = topHud + Math.floor((maxH - map.height * tileSize) / 2);
    return { tileSize, offsetX, offsetY };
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

  async loadImages() {
    const unitIds = Object.keys(UNIT_DB);
    const loadPromises = unitIds.map(id => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.imageCache[id] = img;
          resolve();
        };
        img.onerror = () => {
          console.warn(`Failed to load image for ${id}`);
          resolve();
        };
        img.src = UNIT_DB[id].sprite;
      });
    });
    await Promise.all(loadPromises);
  }

  showMainMenu() {
    this.gameState = 'menu';
    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();
    this.message = 'Elemental Tactics';
  }

  startGame(mapIndex = 0) {
    this.currentMapIndex = mapIndex;
    this.currentMap = MAPS[mapIndex];
    this.units = [];
    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();
    this.currentTurn = 1;
    this.currentPlayer = 'player';
    this.gameState = 'playing';

    this.currentMap.playerDeploy.forEach(deploy => {
      this.spawnUnit(deploy.unitId, deploy.x, deploy.y, 'player');
    });

    this.currentMap.enemyDeploy.forEach(deploy => {
      this.spawnUnit(deploy.unitId, deploy.x, deploy.y, 'enemy');
    });

    this.calculateTurnOrder();
    this.message = `Map ${mapIndex + 1}: ${this.currentMap.name} (${this.currentMap.victoryCondition.replace('_', ' ')})`;
    this.sendTelemetryStart();
  }

  spawnUnit(unitId, x, y, team) {
    const data = UNIT_DB[unitId];
    const unit = {
      ...data,
      x, y,
      team,
      currentHp: data.baseStats.hp,
      maxHp: data.baseStats.hp,
      currentAttack: data.baseStats.attack,
      currentDefense: data.baseStats.defense,
      currentSpeed: data.baseStats.speed,
      hasMoved: false,
      hasActed: false,
      gauge: 0,
      statuses: []
    };
    this.units.push(unit);
    return unit;
  }

  calculateTurnOrder() {
    this.turnOrder = [...this.units]
      .filter(u => u.currentHp > 0)
      .sort((a, b) => b.currentSpeed - a.currentSpeed);
    this.currentTurnIndex = 0;
  }

  nextTurn() {
    if (this.gameState === 'victory' || this.gameState === 'gameOver' || this.gameState === 'menu') return;
    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();

    if (this.currentPlayer === 'player') {
      this.units.filter(u => u.team === 'player').forEach(u => {
        u.hasMoved = false;
        u.hasActed = false;
      });
      this.currentPlayer = 'enemy';
      this.gameState = 'enemyTurn';
      this.enemyTurn();
    } else {
      this.units.filter(u => u.team === 'enemy').forEach(u => {
        u.hasMoved = false;
        u.hasActed = false;
      });
      this.currentPlayer = 'player';
      this.gameState = 'playing';
      this.currentTurn++;
      this.checkVictoryCondition();
    }
  }

  enemyTurn() {
    const enemies = this.units.filter(u => u.team === 'enemy' && u.currentHp > 0);

    for (const enemy of enemies) {
      if (this.gameState === 'victory' || this.gameState === 'gameOver') return;
      const players = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
      if (players.length === 0) break;

      let nearest = players[0];
      let minDist = this.distance(enemy.x, enemy.y, nearest.x, nearest.y);
      players.forEach(p => {
        const dist = this.distance(enemy.x, enemy.y, p.x, p.y);
        if (dist < minDist) {
          minDist = dist;
          nearest = p;
        }
      });

      const moveDist = this.distance(enemy.x, enemy.y, nearest.x, nearest.y);
      if (moveDist > enemy.attackRange) {
        this.aiMoveToward(enemy, nearest);
      }

      const newDist = this.distance(enemy.x, enemy.y, nearest.x, nearest.y);
      if (newDist <= enemy.attackRange && newDist > 0) {
        this.performAttack(enemy, nearest);
      }
    }

    setTimeout(() => {
      if (this.gameState === 'enemyTurn') {
        this.nextTurn();
      }
    }, 500);
  }

  aiMoveToward(unit, target) {
    const reachable = this.getReachableTiles(unit);
    let bestTile = null;
    let bestDist = this.distance(unit.x, unit.y, target.x, target.y);

    reachable.forEach(tile => {
      const [tx, ty] = tile.split(',').map(Number);
      const dist = this.distance(tx, ty, target.x, target.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestTile = { x: tx, y: ty };
      }
    });

    if (bestTile) {
      unit.x = bestTile.x;
      unit.y = bestTile.y;
      unit.hasMoved = true;
    }
  }

  distance(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  getReachableTiles(unit) {
    const reachable = new Set();
    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    const visited = new Set([`${unit.x},${unit.y}`]);

    while (queue.length > 0) {
      const current = queue.shift();
      if (current.cost >= unit.moveRange) continue;

      const neighbors = [
        { x: current.x + 1, y: current.y },
        { x: current.x - 1, y: current.y },
        { x: current.x, y: current.y + 1 },
        { x: current.x, y: current.y - 1 }
      ];

      neighbors.forEach(n => {
        const key = `${n.x},${n.y}`;
        if (n.x < 0 || n.x >= this.currentMap.width || n.y < 0 || n.y >= this.currentMap.height) return;
        if (visited.has(key)) return;

        const terrain = TERRAIN[this.currentMap.terrain[n.y][n.x]];
        if (terrain.impassable) return;

        const occupied = this.units.some(u =>
          u.x === n.x && u.y === n.y && u.currentHp > 0 && u !== unit
        );
        if (occupied) return;

        const newCost = current.cost + terrain.moveCost;
        if (newCost > unit.moveRange) return;

        visited.add(key);
        reachable.add(key);
        queue.push({ x: n.x, y: n.y, cost: newCost });
      });
    }

    return reachable;
  }

  getAttackableTiles(unit) {
    const attackable = new Set();
    for (let dx = -unit.attackRange; dx <= unit.attackRange; dx++) {
      for (let dy = -unit.attackRange; dy <= unit.attackRange; dy++) {
        const dist = Math.abs(dx) + Math.abs(dy);
        if (dist === 0 || dist > unit.attackRange) continue;
        const x = unit.x + dx;
        const y = unit.y + dy;
        if (x >= 0 && x < this.currentMap.width && y >= 0 && y < this.currentMap.height) {
          attackable.add(`${x},${y}`);
        }
      }
    }
    return attackable;
  }

  selectUnit(unit) {
    if (unit.team !== this.currentPlayer) return;
    if (unit.hasActed) return;

    this.selectedUnit = unit;
    this.reachableTiles = unit.hasMoved ? new Set() : this.getReachableTiles(unit);
    this.attackableTiles = this.getAttackableTiles(unit);
    this.gameState = 'unitSelected';
    this.message = `Selected: ${unit.name} (${unit.currentHp}/${unit.maxHp} HP | Gauge ${unit.gauge}/${unit.burst.gaugeCost})`;
  }

  moveUnit(x, y) {
    if (!this.selectedUnit) return;
    const key = `${x},${y}`;
    if (!this.reachableTiles.has(key)) return;

    this.selectedUnit.x = x;
    this.selectedUnit.y = y;
    this.selectedUnit.hasMoved = true;
    this.reachableTiles = new Set();
    this.attackableTiles = this.getAttackableTiles(this.selectedUnit);
    this.gameState = 'targeting';
    this.message = `Choose a target, press B for ${this.selectedUnit.burst.name}, or click unit to wait`;
  }

  performAttack(attacker, defender) {
    const distance = this.distance(attacker.x, attacker.y, defender.x, defender.y);
    if (distance > attacker.attackRange) return;

    const terrain = TERRAIN[this.currentMap.terrain[defender.y][defender.x]];
    const defense = defender.currentDefense + terrain.defenseBonus;
    let damage = Math.max(1, attacker.currentAttack - defense);

    const elementAdvantage = this.getElementAdvantage(attacker.element, defender.element);
    damage = Math.floor(damage * elementAdvantage);

    defender.currentHp = Math.max(0, defender.currentHp - damage);
    attacker.hasActed = true;
    attacker.gauge = Math.min(100, attacker.gauge + 20);

    this.message = `${attacker.name} attacks ${defender.name} for ${damage} damage! ` +
      `(${defender.currentHp}/${defender.maxHp} HP remaining)`;

    if (defender.currentHp === 0) {
      this.message += ` ${defender.name} has been defeated!`;
      this.units = this.units.filter(u => u !== defender);
      this.calculateTurnOrder();
    }

    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();
    if (this.currentPlayer === 'player') {
      this.gameState = 'playing';
    }
    this.checkVictoryCondition();
  }

  useBurst() {
    if (!this.selectedUnit || this.currentPlayer !== 'player') return;
    const unit = this.selectedUnit;
    if (unit.hasActed) return;
    if (unit.gauge < unit.burst.gaugeCost) {
      this.message = `${unit.name} needs ${unit.burst.gaugeCost} Gauge for ${unit.burst.name} (has ${unit.gauge})`;
      return;
    }

    const allies = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
    const enemiesInRange = this.units.filter(u =>
      u.team === 'enemy' &&
      u.currentHp > 0 &&
      this.distance(unit.x, unit.y, u.x, u.y) <= unit.attackRange + 1
    );

    if (unit.role === 'healer') {
      const healAmount = Math.max(180, unit.currentAttack * 2);
      allies.forEach(a => {
        a.currentHp = Math.min(a.maxHp, a.currentHp + healAmount);
      });
      this.message = `${unit.name} used ${unit.burst.name}! Restored ${healAmount} HP to allies.`;
    } else if (unit.role === 'support' || unit.role === 'tank') {
      if (unit.role === 'tank') {
        unit.currentDefense += 80;
      } else {
        allies.forEach(a => {
          a.currentAttack += 40;
          a.currentSpeed += 20;
        });
      }
      if (enemiesInRange.length > 0) {
        const target = enemiesInRange[0];
        const dmg = Math.max(1, Math.floor(unit.currentAttack * unit.burst.damageMultiplier - target.currentDefense * 0.6));
        target.currentHp = Math.max(0, target.currentHp - dmg);
        if (target.currentHp === 0) {
          this.units = this.units.filter(u => u !== target);
          this.calculateTurnOrder();
        }
        this.message = `${unit.name} used ${unit.burst.name}! Dealt ${dmg} damage & empowered party!`;
      } else {
        this.message = `${unit.name} activated ${unit.burst.name}!`;
      }
    } else {
      if (enemiesInRange.length === 0) {
        this.message = `${unit.name}: no enemy within burst range!`;
        return;
      }
      const target = enemiesInRange[0];
      const terrain = TERRAIN[this.currentMap.terrain[target.y][target.x]];
      const defense = target.currentDefense + terrain.defenseBonus;
      const mult = this.getElementAdvantage(unit.element, target.element) * unit.burst.damageMultiplier;
      const dmg = Math.max(1, Math.floor((unit.currentAttack * 1.5 - defense * 0.7) * mult));
      target.currentHp = Math.max(0, target.currentHp - dmg);
      this.message = `${unit.name} unleashed ${unit.burst.name} on ${target.name} for ${dmg} damage!`;
      if (target.currentHp === 0) {
        this.message += ` ${target.name} defeated!`;
        this.units = this.units.filter(u => u !== target);
        this.calculateTurnOrder();
      }
    }

    unit.gauge -= unit.burst.gaugeCost;
    unit.hasActed = true;
    this.selectedUnit = null;
    this.reachableTiles = new Set();
    this.attackableTiles = new Set();
    this.gameState = 'playing';
    this.checkVictoryCondition();
  }

  getElementAdvantage(attackerElement, defenderElement) {
    const triangle = { fire: 'earth', earth: 'water', water: 'fire' };
    const reverse = { earth: 'fire', water: 'earth', fire: 'water' };

    if (attackerElement === 'light' || attackerElement === 'dark') {
      if (defenderElement === 'light' || defenderElement === 'dark') return 1.0;
      return 1.3;
    }
    if (defenderElement === 'light' || defenderElement === 'dark') {
      return 0.8;
    }

    if (triangle[attackerElement] === defenderElement) return 1.5;
    if (reverse[attackerElement] === defenderElement) return 0.7;
    return 1.0;
  }

  checkVictoryCondition() {
    const players = this.units.filter(u => u.team === 'player' && u.currentHp > 0);
    const enemies = this.units.filter(u => u.team === 'enemy' && u.currentHp > 0);

    if (players.length === 0) {
      this.gameState = 'gameOver';
      this.message = 'Defeat! Your team has been wiped out.';
      this.sendTelemetryEnd('Team Wiped Out (Defeat)');
      return;
    }

    if (this.currentMap.victoryCondition === 'defeat_all' && enemies.length === 0) {
      this.gameState = 'victory';
      this.message = 'Victory! All enemies defeated!';
      this.sendTelemetryEnd('Map Cleared (Victory)');
      return;
    } else if (this.currentMap.victoryCondition === 'defeat_boss') {
      const boss = enemies.find(e => e.id === 'unit_048');
      if (!boss) {
        this.gameState = 'victory';
        this.message = 'Victory! Boss defeated!';
        this.sendTelemetryEnd('Boss Defeated (Victory)');
        return;
      }
    } else if (this.currentMap.victoryCondition === 'survive') {
      if (this.currentTurn > this.currentMap.turnLimit) {
        this.gameState = 'victory';
        this.message = 'Victory! You survived!';
        this.sendTelemetryEnd('Arena Survived (Victory)');
        return;
      }
    }

    if (this.currentTurn > this.currentMap.turnLimit && this.gameState !== 'victory') {
      this.gameState = 'gameOver';
      this.message = 'Defeat! Turn limit reached.';
      this.sendTelemetryEnd('Turn Limit Reached (Defeat)');
    }
  }

  startRenderLoop() {
    const render = () => {
      this.render();
      requestAnimationFrame(render);
    };
    render();
  }

  render() {
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.gameState === 'menu') {
      this.renderMainMenu();
      return;
    }

    if (this.gameState === 'gameOver' || this.gameState === 'victory') {
      this.renderGameOver();
      return;
    }

    this.renderMap();
    this.renderUnits();
    this.renderHighlights();
    this.renderUI();
  }

  renderMainMenu() {
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 48px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Elemental Tactics', this.canvas.width / 2, 100);

    this.ctx.font = '24px Arial';
    this.ctx.fillStyle = '#a0c4ff';
    this.ctx.fillText('A Fire Emblem-inspired RPG', this.canvas.width / 2, 140);

    MAPS.forEach((map, i) => {
      const y = 200 + i * 80;
      this.ctx.fillStyle = '#16213e';
      this.ctx.fillRect(100, y, this.canvas.width - 200, 60);
      this.ctx.strokeStyle = '#0f3460';
      this.ctx.strokeRect(100, y, this.canvas.width - 200, 60);

      this.ctx.fillStyle = '#fff';
      this.ctx.font = '20px Arial';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`${i + 1}. ${map.name}`, 120, y + 25);
      this.ctx.font = '14px Arial';
      this.ctx.fillStyle = '#a0a0a0';
      this.ctx.fillText(map.description, 120, y + 45);
    });

    this.ctx.fillStyle = '#888';
    this.ctx.font = '14px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Click a map to start', this.canvas.width / 2, this.canvas.height - 30);
  }

  renderMap() {
    const map = this.currentMap;
    const { tileSize, offsetX, offsetY } = this.getBoardMetrics();

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const terrain = TERRAIN[map.terrain[y][x]];
        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;

        this.ctx.fillStyle = terrain.color;
        this.ctx.fillRect(px, py, tileSize, tileSize);

        this.ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        this.ctx.strokeRect(px, py, tileSize, tileSize);
      }
    }
  }

  renderUnits() {
    const { tileSize, offsetX, offsetY } = this.getBoardMetrics();

    this.units.forEach(unit => {
      if (unit.currentHp <= 0) return;

      const px = offsetX + unit.x * tileSize;
      const py = offsetY + unit.y * tileSize;

      this.ctx.fillStyle = unit.team === 'player'
        ? (unit.hasActed ? 'rgba(100,116,139,0.4)' : 'rgba(0,255,0,0.28)')
        : 'rgba(255,0,0,0.28)';
      this.ctx.fillRect(px, py, tileSize, tileSize);

      const img = this.imageCache[unit.id];
      const pad = Math.max(4, Math.floor(tileSize * 0.12));
      if (img) {
        this.ctx.save();
        if (unit.hasActed) this.ctx.globalAlpha = 0.55;
        this.ctx.drawImage(img, px + pad, py + pad, tileSize - pad * 2, tileSize - pad * 2);
        this.ctx.restore();
      } else {
        this.ctx.fillStyle = ELEMENT_COLORS[unit.element] || '#888';
        this.ctx.beginPath();
        this.ctx.arc(px + tileSize / 2, py + tileSize / 2, tileSize * 0.32, 0, Math.PI * 2);
        this.ctx.fill();
      }

      const hpPercent = unit.currentHp / unit.maxHp;
      const barWidth = tileSize - 12;
      const barHeight = 5;
      const barX = px + 6;
      const barY = py + tileSize - 11;

      this.ctx.fillStyle = '#222';
      this.ctx.fillRect(barX, barY, barWidth, barHeight);
      this.ctx.fillStyle = hpPercent > 0.5 ? '#0f0' : hpPercent > 0.25 ? '#ff0' : '#f00';
      this.ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);

      const gaugeY = py + tileSize - 5;
      this.ctx.fillStyle = '#222';
      this.ctx.fillRect(barX, gaugeY, barWidth, 3);
      this.ctx.fillStyle = '#00ffff';
      this.ctx.fillRect(barX, gaugeY, barWidth * (unit.gauge / 100), 3);
    });
  }

  renderHighlights() {
    if (!this.selectedUnit) return;

    const { tileSize, offsetX, offsetY } = this.getBoardMetrics();

    this.ctx.fillStyle = 'rgba(0, 255, 255, 0.3)';
    this.reachableTiles.forEach(key => {
      const [x, y] = key.split(',').map(Number);
      const px = offsetX + x * tileSize;
      const py = offsetY + y * tileSize;
      this.ctx.fillRect(px, py, tileSize, tileSize);
    });

    if (this.gameState === 'targeting' || this.gameState === 'unitSelected') {
      this.ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
      this.attackableTiles.forEach(key => {
        const [x, y] = key.split(',').map(Number);
        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;
        this.ctx.fillRect(px, py, tileSize, tileSize);
      });
    }
  }

  renderUI() {
    this.ctx.fillStyle = '#16213e';
    this.ctx.fillRect(0, 0, this.canvas.width, 80);

    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 20px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(this.currentMap.name, 20, 30);

    this.ctx.font = '16px Arial';
    this.ctx.fillText(`Turn: ${this.currentTurn}/${this.currentMap.turnLimit} | Phase: ${this.currentPlayer.toUpperCase()}`, 20, 55);

    if (this.currentPlayer === 'player') {
      this.ctx.fillStyle = '#0f3460';
      this.ctx.fillRect(this.canvas.width - 170, 20, 150, 40);
      this.ctx.strokeStyle = '#4ecdc4';
      this.ctx.strokeRect(this.canvas.width - 170, 20, 150, 40);
      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 14px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('END TURN (Enter)', this.canvas.width - 95, 45);
    }

    if (this.message) {
      this.ctx.fillStyle = '#0f3460';
      this.ctx.fillRect(0, this.canvas.height - 60, this.canvas.width, 60);
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '16px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(this.message, this.canvas.width / 2, this.canvas.height - 25);
    }

    if (this.selectedUnit) {
      const unit = this.selectedUnit;
      this.ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this.ctx.fillRect(this.canvas.width - 255, 90, 245, 130);
      this.ctx.strokeStyle = ELEMENT_COLORS[unit.element] || '#fff';
      this.ctx.strokeRect(this.canvas.width - 255, 90, 245, 130);

      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 16px Arial';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`${unit.name} (${ROLE_LABELS[unit.role] || unit.role})`, this.canvas.width - 245, 114);
      this.ctx.font = '14px Arial';
      this.ctx.fillText(`HP: ${unit.currentHp}/${unit.maxHp}`, this.canvas.width - 245, 138);
      this.ctx.fillText(`ATK: ${unit.currentAttack} | DEF: ${unit.currentDefense}`, this.canvas.width - 245, 158);
      this.ctx.fillText(`Gauge: ${unit.gauge}/100 (Cost: ${unit.burst.gaugeCost})`, this.canvas.width - 245, 178);
      this.ctx.fillStyle = unit.gauge >= unit.burst.gaugeCost ? '#4ecdc4' : '#888';
      this.ctx.fillText(`[B] ${unit.burst.name}`, this.canvas.width - 245, 200);
    }
  }

  renderGameOver() {
    this.ctx.fillStyle = 'rgba(0,0,0,0.8)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.fillStyle = this.gameState === 'victory' ? '#0f0' : '#f00';
    this.ctx.font = 'bold 48px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(
      this.gameState === 'victory' ? 'VICTORY!' : 'GAME OVER',
      this.canvas.width / 2,
      this.canvas.height / 2 - 30
    );

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '20px Arial';
    this.ctx.fillText(this.message, this.canvas.width / 2, this.canvas.height / 2 + 20);

    this.ctx.font = '16px Arial';
    this.ctx.fillText('Click to return to menu', this.canvas.width / 2, this.canvas.height / 2 + 60);
  }

  handleClick(x, y) {
    if (this.gameState === 'menu') {
      MAPS.forEach((map, i) => {
        const btnY = 200 + i * 80;
        if (x >= 100 && x <= this.canvas.width - 100 && y >= btnY && y <= btnY + 60) {
          this.startGame(i);
        }
      });
      return;
    }

    if (this.gameState === 'gameOver' || this.gameState === 'victory') {
      this.showMainMenu();
      return;
    }

    if (this.currentPlayer !== 'player') return;

    if (x >= this.canvas.width - 170 && x <= this.canvas.width - 20 && y >= 20 && y <= 60) {
      this.nextTurn();
      return;
    }

    const map = this.currentMap;
    const { tileSize, offsetX, offsetY } = this.getBoardMetrics();

    const tileX = Math.floor((x - offsetX) / tileSize);
    const tileY = Math.floor((y - offsetY) / tileSize);

    if (tileX < 0 || tileX >= map.width || tileY < 0 || tileY >= map.height) return;

    const clickedUnit = this.units.find(u =>
      u.x === tileX && u.y === tileY && u.currentHp > 0
    );

    if (this.gameState === 'playing') {
      if (clickedUnit && clickedUnit.team === this.currentPlayer && !clickedUnit.hasActed) {
        this.selectUnit(clickedUnit);
      }
    } else if (this.gameState === 'unitSelected') {
      const key = `${tileX},${tileY}`;
      if (this.reachableTiles.has(key)) {
        this.moveUnit(tileX, tileY);
      } else if (clickedUnit && clickedUnit.team !== this.currentPlayer) {
        this.performAttack(this.selectedUnit, clickedUnit);
      } else if (clickedUnit && clickedUnit.team === this.currentPlayer && clickedUnit !== this.selectedUnit && !clickedUnit.hasActed) {
        this.selectUnit(clickedUnit);
      } else {
        this.handleRightClick();
      }
    } else if (this.gameState === 'targeting') {
      if (clickedUnit && clickedUnit.team !== this.currentPlayer) {
        const dist = this.distance(this.selectedUnit.x, this.selectedUnit.y, clickedUnit.x, clickedUnit.y);
        if (dist <= this.selectedUnit.attackRange) {
          this.performAttack(this.selectedUnit, clickedUnit);
        }
      } else if (clickedUnit === this.selectedUnit) {
        this.selectedUnit.hasActed = true;
        this.message = `${this.selectedUnit.name} waited.`;
        this.selectedUnit = null;
        this.reachableTiles = new Set();
        this.attackableTiles = new Set();
        this.gameState = 'playing';
      }
    }
  }

  handleRightClick() {
    if (this.selectedUnit) {
      this.selectedUnit = null;
      this.reachableTiles = new Set();
      this.attackableTiles = new Set();
      if (this.currentPlayer === 'player') {
        this.gameState = 'playing';
      }
      this.message = '';
    }
  }

  handleKeyPress(key) {
    if (key === 'Escape') {
      this.handleRightClick();
    } else if (key === 'Enter' && this.currentPlayer === 'player' && (this.gameState === 'playing' || this.gameState === 'unitSelected' || this.gameState === 'targeting')) {
      this.nextTurn();
    } else if ((key === 'b' || key === 'B') && this.currentPlayer === 'player') {
      this.useBurst();
    }
  }
}
