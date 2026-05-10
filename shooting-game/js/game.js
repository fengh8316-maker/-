const GAME_STATE = {
  MENU: 0,
  PLAYING: 1,
  LEVEL_COMPLETE: 2,
  GAME_OVER: 3,
};

const ALL_UPGRADES = [
  { id: 'atk', name: '破军', desc: '攻击力 +3', apply: (p) => { p.attackDamage += 3; } },
  { id: 'aspd', name: '疾风', desc: '攻速大幅提升', apply: (p) => { p.attackSpeed = Math.max(0.1, p.attackSpeed * 0.75); } },
  { id: 'hp', name: '长生', desc: '生命上限 +25', apply: (p) => { p.maxHp += 25; p.hp = Math.min(p.hp + 25, p.maxHp); } },
  { id: 'spd', name: '追风', desc: '移速 +15%', apply: (p) => { p.speed *= 1.15; } },
  { id: 'regen', name: '吐纳', desc: '每秒回血 +0.8', apply: (p) => { p.regen += 0.8; } },
  { id: 'spread', name: '墨影', desc: '额外发射2枚', apply: (p) => { p.spreadCount += 2; } },
  { id: 'crit', name: '会心', desc: '暴击率 +15%', apply: (p) => { p.critChance = (p.critChance || 0) + 0.15; } },
  { id: 'lifesteal', name: '嗜血', desc: '击杀回复3点生命', apply: (p) => { p.lifesteal = (p.lifesteal || 0) + 3; } },
];

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.state = GAME_STATE.MENU;
    this.wave = 0;
    this.score = 0;
    this.kills = 0;
    this.gameTime = 0;
    this.waveAnnounce = 0; // timer for wave announcement

    this.player = new Player(canvas.width / 2, canvas.height / 2);
    this.enemies = [];
    this.bullets = [];
    this.particles = new ParticleSystem();
    this.background = new Background(canvas);

    this.upgradeOptions = [];
    this.spawnTimer = 0;
    this.spawnQueue = [];
    this.waveActive = false;
    this.screenShake = 0;
    this.damageFlash = 0;
    this.comboCount = 0;
    this.floatingTexts = [];
    this.victoryTimer = 0; // Rat King victory announcement timer
    this.bossSpawnPending = false;
    this.bossSpawnTimer = 0;

    this.keys = {};
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    this.mouseClicked = false;
  }

  start() {
    this.wave = 0;
    this.score = 0;
    this.kills = 0;
    this.gameTime = 0;
    this.enemies = [];
    this.bullets = [];
    this.particles.clear();
    this.screenShake = 0;
    this.damageFlash = 0;
    this.comboCount = 0;
    this.waveAnnounce = 0;
    this.floatingTexts = [];
    this.victoryTimer = 0;
    this.bossSpawnPending = false;
    this.bossSpawnTimer = 0;
    this.player.reset(this.canvas.width / 2, this.canvas.height / 2);
    this.state = GAME_STATE.PLAYING;
    this.startNextWave();
  }

  startNextWave() {
    this.wave++;
    this.waveAnnounce = 2; // show announcement for 2 seconds
    this.waveActive = true;
    const config = getWaveConfig(this.wave);

    // Build spawn queue
    this.spawnQueue = config.enemies.slice();
    this.spawnTimer = 0;
    this.currentSpawnInterval = config.spawnInterval;
  }

  spawnBoss() {
    // Spawn Rat King boss with dramatic effect
    const margin = 30;
    const edge = Math.floor(Math.random() * 4);
    const w = this.canvas.width;
    const h = this.canvas.height;
    let x, y;
    switch (edge) {
      case 0: x = w / 2; y = -margin; break;
      case 1: x = w + margin; y = h / 2; break;
      case 2: x = w / 2; y = h + margin; break;
      case 3: x = -margin; y = h / 2; break;
    }

    const boss = new Enemy('ratKing', x, y, (this.wave - 1) * 0.2);
    this.enemies.push(boss);

    // Dramatic boss entrance effects
    this.screenShake = 5;
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 40;
      this.particles.emit(
        x + Math.cos(angle) * dist,
        y + Math.sin(angle) * dist,
        3, { type: 'mist', size: 15, life: 1, color: '#4a2a0a' }
      );
    }
  }

  spawnEnemy(type) {
    const margin = 40;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Spawn from random edge
    const edge = Math.floor(Math.random() * 4);
    let x, y;
    switch (edge) {
      case 0: x = Math.random() * w; y = -margin; break; // top
      case 1: x = w + margin; y = Math.random() * h; break; // right
      case 2: x = Math.random() * w; y = h + margin; break; // bottom
      case 3: x = -margin; y = Math.random() * h; break; // left
    }

    const enemy = new Enemy(type, x, y, (this.wave - 1) * 0.15);
    this.enemies.push(enemy);

    // Spawn mist particle
    this.particles.emit(x, y, 3, { type: 'mist', size: 10, life: 0.5 });
  }

  update(dt) {
    this.gameTime += dt;
    this.background.update(dt);

    // Decay screen shake
    if (this.screenShake > 0) {
      this.screenShake -= dt * 5;
      if (this.screenShake < 0) this.screenShake = 0;
    }

    // Decay damage flash
    if (this.damageFlash > 0) {
      this.damageFlash -= dt;
    }

    // Wave announcement timer
    if (this.waveAnnounce > 0) {
      this.waveAnnounce -= dt;
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    if (this.state === GAME_STATE.PLAYING) {
      this.updatePlaying(dt);
    } else if (this.state === GAME_STATE.LEVEL_COMPLETE) {
      // Victory timer counts down, then shows upgrade options
      if (this.victoryTimer > 0) {
        this.victoryTimer -= dt;
        // Particles during victory
        if (Math.random() < 0.3) {
          this.particles.emit(
            Math.random() * this.canvas.width,
            Math.random() * this.canvas.height,
            1, { type: 'mist', size: 8, life: 1.5,
                 color: ['#FFD700', '#8B0000', '#f5f0e8'][Math.floor(Math.random() * 3)] }
          );
        }
        this.particles.update(dt);
      } else if (this.upgradeOptions.length === 0) {
        this.generateUpgradeOptions();
      }
    }
  }

  updatePlaying(dt) {
    // Update player
    this.player.update(dt, this.keys, this.mouse, this.canvas);

    // Auto-shoot
    this.player.tryShoot(this.bullets, this.gameTime, this.enemies);

    // Spawn enemies from queue
    if (this.spawnQueue.length > 0) {
      this.spawnTimer += dt;

      // Check if next to spawn is the boss (ratKing)
      const nextType = this.spawnQueue[0];
      if (nextType === 'ratKing') {
        // Boss gets a dramatic delay before spawning
        if (this.spawnTimer >= (this.currentSpawnInterval + 1.2)) {
          this.spawnTimer = 0;
          this.spawnQueue.shift();
          this.spawnBoss();
        }
      } else {
        if (this.spawnTimer >= this.currentSpawnInterval) {
          this.spawnTimer = 0;
          this.spawnEnemy(this.spawnQueue.shift());
        }
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      e.update(dt, this.player);

      // Enemy-player collision
      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < this.player.radius + e.radius) {
        const result = this.player.takeDamage(e.damage);
        if (result === 2) {
          this.gameOver();
          return;
        }
        this.screenShake = 3;
        this.damageFlash = 0.15;
        this.particles.emitInkSplash(e.x, e.y, 0.5);
      }
    }

    // Update bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b.alive) continue;
      b.update(dt);

      // Remove out of bounds
      if (b.isOutOfBounds(this.canvas.width, this.canvas.height)) {
        b.alive = false;
        this.bullets.splice(i, 1);
        continue;
      }

      // Bullet-enemy collision
      let hit = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < b.radius + e.radius) {
          e.takeDamage(b.damage);
          hit = true;
          this.particles.emitInkSplash(b.x, b.y, 0.8);

          if (!e.alive) {
            this.score += e.score;
            this.kills++;
            this.comboCount++;
            this.floatingTexts.push({
              x: e.x, y: e.y, text: `+${e.score}`,
              vy: -40, life: 1, color: '#f5f0e8'
            });
            if (this.comboCount >= 5) {
              this.floatingTexts.push({
                x: e.x, y: e.y - 20, text: `${this.comboCount}连破!`,
                vy: -50, life: 1.2, color: '#FFD700'
              });
            }
            this.particles.emitDeathBurst(e.x, e.y, e.strokeColor, 15);
          }
          break;
        }
      }

      if (hit) {
        this.bullets.splice(i, 1);
      }
    }

    // Remove dead enemies
    this.enemies = this.enemies.filter(e => e.alive);

    // Check wave complete
    if (this.spawnQueue.length === 0 && this.enemies.length === 0 && this.waveActive) {
      this.waveActive = false;
      this.state = GAME_STATE.LEVEL_COMPLETE;

      // Show Rat King victory announcement before upgrades
      this.victoryTimer = 2.5;

      // Victory particles
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 50 + Math.random() * 100;
        const x = this.canvas.width / 2 + Math.cos(angle) * dist;
        const y = this.canvas.height / 2 + Math.sin(angle) * dist;
        this.particles.emit(x, y, 1, {
          type: 'ink',
          size: 4 + Math.random() * 8,
          color: Math.random() > 0.5 ? '#FFD700' : '#8B0000',
          vx: Math.cos(angle) * -2,
          vy: Math.sin(angle) * -2,
          life: 1 + Math.random() * 0.5,
          friction: 0.97,
        });
      }
    }

    // Update particles
    this.particles.update(dt);
  }

  generateUpgradeOptions() {
    const shuffled = [...ALL_UPGRADES].sort(() => Math.random() - 0.5);
    this.upgradeOptions = shuffled.slice(0, 3);
  }

  selectUpgrade(index) {
    if (index < 0 || index >= this.upgradeOptions.length) return;
    this.upgradeOptions[index].apply(this.player);
    this.state = GAME_STATE.PLAYING;
    this.startNextWave();
  }

  gameOver() {
    this.state = GAME_STATE.GAME_OVER;
    this.particles.emitDeathBurst(this.player.x, this.player.y, '#8B0000', 30);
  }

  render() {
    const ctx = this.ctx;

    ctx.save();

    // Screen shake
    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake * 2;
      const shakeY = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(shakeX, shakeY);
    }

    // Draw background
    this.background.render(ctx);

    if (this.state === GAME_STATE.MENU) {
      this.renderMenu(ctx);
    } else if (this.state === GAME_STATE.PLAYING) {
      this.renderPlaying(ctx);
    } else if (this.state === GAME_STATE.LEVEL_COMPLETE) {
      this.renderPlaying(ctx);
      if (this.victoryTimer > 0) {
        this.renderVictoryScreen(ctx);
      } else {
        this.renderUpgradePanel(ctx);
      }
    } else if (this.state === GAME_STATE.GAME_OVER) {
      this.renderPlaying(ctx);
      this.renderGameOver(ctx);
    }

    ctx.restore();
  }

  renderPlaying(ctx) {
    // Particles (behind everything)
    this.particles.render(ctx);

    // Enemies
    for (const e of this.enemies) {
      e.render(ctx);
    }

    // Player
    this.player.render(ctx);

    // Bullets
    for (const b of this.bullets) {
      b.render(ctx);
    }

    // Damage flash overlay
    if (this.damageFlash > 0) {
      ctx.fillStyle = `rgba(139, 0, 0, ${this.damageFlash * 0.6})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Floating texts (score popups)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life * 2);
      ctx.fillStyle = ft.color || '#f5f0e8';
      ctx.font = 'bold 18px "STKaiti", "KaiTi", serif';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // Wave announcement
    if (this.waveAnnounce > 0) {
      const alpha = Math.min(1, this.waveAnnounce * 2.5);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Background glow
      const glowY = this.canvas.height * 0.35;
      const glowGrad = ctx.createRadialGradient(
        this.canvas.width / 2, glowY, 0,
        this.canvas.width / 2, glowY, 120
      );
      glowGrad.addColorStop(0, 'rgba(139, 0, 0, 0.15)');
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(this.canvas.width / 2, glowY, 120, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 12;

      // Wave number
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 18px "STKaiti", "KaiTi", serif';
      ctx.fillText('— 第', this.canvas.width / 2 - 50, this.canvas.height * 0.34);
      ctx.fillStyle = '#f5f0e8';
      ctx.font = 'bold 48px "STKaiti", "KaiTi", "SimKai", serif';
      ctx.fillText(`${this.wave}`, this.canvas.width / 2, this.canvas.height * 0.34);
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 18px "STKaiti", "KaiTi", serif';
      ctx.fillText('关 —', this.canvas.width / 2 + 50, this.canvas.height * 0.34);

      // Subtitle
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#d4a574';
      ctx.font = '18px "STKaiti", "KaiTi", serif';
      ctx.fillText('鼠大王 · 来袭', this.canvas.width / 2, this.canvas.height * 0.42);

      ctx.restore();
    }

    // HUD
    this.renderHUD(ctx);
  }

  renderVictoryScreen(ctx) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const progress = 1 - (this.victoryTimer / 2.5);
    const alpha = Math.min(1, progress * 3);

    // Dark overlay
    ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * alpha})`;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Glowing gold circle
    const pulseSize = Math.sin(this.gameTime * 8) * 5;
    const glowGrad = ctx.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, 80 + pulseSize);
    glowGrad.addColorStop(0, 'rgba(255, 215, 0, 0.2)');
    glowGrad.addColorStop(0.5, 'rgba(180, 40, 40, 0.1)');
    glowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.3, 80 + pulseSize, 0, Math.PI * 2);
    ctx.fill();

    // Big "恭" character (ceremonial)
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 64px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.shadowColor = 'rgba(255, 215, 0, 0.3)';
    ctx.shadowBlur = 20;
    ctx.fillText('恭', w / 2 - 80, h * 0.24);
    ctx.fillText('喜', w / 2 + 80, h * 0.24);

    // Main text
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(139, 0, 0, 0.4)';
    ctx.fillStyle = '#f5f0e8';
    ctx.font = 'bold 40px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('击败鼠大王！', w / 2, h * 0.42);

    // Sub text
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d4a574';
    ctx.font = '20px "STKaiti", "KaiTi", serif';
    ctx.fillText(`第 ${this.wave} 关 · 破敌 ${this.kills}`, w / 2, h * 0.54);

    // Decorative lines
    ctx.strokeStyle = `rgba(255, 215, 0, ${0.4 * alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 120, h * 0.62);
    ctx.lineTo(w / 2 + 120, h * 0.62);
    ctx.stroke();

    // Small hint
    ctx.fillStyle = 'rgba(245, 240, 232, 0.4)';
    ctx.font = '14px "STKaiti", "KaiTi", serif';
    ctx.fillText('即将突进...', w / 2, h * 0.70);

    ctx.restore();
  }

  renderMenu(ctx) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Ink wash background pattern
    ctx.fillStyle = 'rgba(245, 240, 232, 0.92)';
    ctx.fillRect(0, 0, w, h);

    // Decorative border
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Corner decorations
    const cd = 20;
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.4)';
    ctx.lineWidth = 1.5;
    // Top-left
    ctx.beginPath(); ctx.moveTo(15, 15 + cd); ctx.lineTo(15, 15); ctx.lineTo(15 + cd, 15); ctx.stroke();
    // Top-right
    ctx.beginPath(); ctx.moveTo(w - 15 - cd, 15); ctx.lineTo(w - 15, 15); ctx.lineTo(w - 15, 15 + cd); ctx.stroke();
    // Bottom-left
    ctx.beginPath(); ctx.moveTo(15, h - 15 - cd); ctx.lineTo(15, h - 15); ctx.lineTo(15 + cd, h - 15); ctx.stroke();
    // Bottom-right
    ctx.beginPath(); ctx.moveTo(w - 15 - cd, h - 15); ctx.lineTo(w - 15, h - 15); ctx.lineTo(w - 15, h - 15 - cd); ctx.stroke();
    ctx.restore();

    // Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title shadow
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.font = 'bold 56px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('墨影闯关', w / 2 + 2, h * 0.22 + 2);

    // Title
    ctx.fillStyle = '#1a1a1a';
    ctx.fillText('墨影闯关', w / 2, h * 0.22);

    // Decorative line
    ctx.strokeStyle = '#8B0000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const lineW = 120;
    ctx.moveTo(w / 2 - lineW / 2, h * 0.3);
    ctx.lineTo(w / 2 + lineW / 2, h * 0.3);
    ctx.stroke();

    // Small decorative dots
    ctx.fillStyle = '#8B0000';
    ctx.beginPath();
    ctx.arc(w / 2 - lineW / 2, h * 0.3, 2, 0, Math.PI * 2);
    ctx.arc(w / 2 + lineW / 2, h * 0.3, 2, 0, Math.PI * 2);
    ctx.fill();

    // Subtitle
    ctx.fillStyle = '#4a4a4a';
    ctx.font = '20px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('— 中国风射击生存 —', w / 2, h * 0.36);

    // Start button
    const btnX = w / 2;
    const btnY = h * 0.52;
    const btnW = 180;
    const btnH = 50;

    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 4);
    ctx.fill();

    ctx.fillStyle = '#f5f0e8';
    ctx.font = '22px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('开始闯关', btnX, btnY);

    // Instructions
    ctx.fillStyle = '#6a6a6a';
    ctx.font = '14px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('WASD / 方向键 移动 · 自动瞄准射击', w / 2, h * 0.68);
    ctx.fillText('消灭所有敌人过关 · 选择提升继续闯关', w / 2, h * 0.73);

    // Decorative seal at bottom
    ctx.fillStyle = 'rgba(139, 0, 0, 0.12)';
    ctx.font = '28px "STKaiti", "KaiTi", serif';
    ctx.fillText('墨', w / 2, h * 0.88);

    ctx.restore();
  }

  renderHUD(ctx) {
    const w = this.canvas.width;

    // Top-left info panel group
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '15px "STKaiti", "KaiTi", "SimKai", serif';

    // Dark semi-transparent background for panel
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 165, 112, 6);
    ctx.fill();

    // Border
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.2)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.roundRect(8, 8, 165, 112, 6);
    ctx.stroke();

    // Wave badge
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 16px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText(`第 ${this.wave} 关`, 18, 16);

    // Score
    ctx.fillStyle = '#f5f0e8';
    ctx.font = '14px "STKaiti", "KaiTi", serif';
    ctx.fillText(`得分: ${this.score}`, 18, 42);

    // Enemy count
    const alive = this.enemies.filter(e => e.alive).length;
    ctx.fillText(`剩余: ${alive}`, 18, 66);

    // Boss indicator (if boss is alive or pending)
    const hasBoss = this.enemies.some(e => e.type === 'ratKing' && e.alive) ||
                    this.spawnQueue.includes('ratKing');
    if (hasBoss) {
      ctx.fillStyle = '#ff4444';
      ctx.font = 'bold 13px "STKaiti", "KaiTi", serif';
      ctx.fillText('⚠ 鼠大王', 18, 90);
    }

    // Combo (if active)
    if (this.comboCount >= 3) {
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 13px "STKaiti", "KaiTi", serif';
      ctx.fillText(`${this.comboCount}连破!`, 18, hasBoss ? 108 : 90);
    }

    ctx.restore();

    // HP bar (bottom center-left) - enhanced styling
    ctx.save();
    const barX = 16;
    const barY = this.canvas.height - 42;
    const barW = 220;
    const barH = 22;

    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // HP fill with gradient
    const hpRatio = this.player.hp / this.player.maxHp;
    const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    if (hpRatio > 0.5) {
      hpGrad.addColorStop(0, '#8B0000');
      hpGrad.addColorStop(0.5, '#CC3333');
      hpGrad.addColorStop(1, '#AA2222');
    } else if (hpRatio > 0.25) {
      hpGrad.addColorStop(0, '#CC6600');
      hpGrad.addColorStop(1, '#CC4400');
    } else {
      hpGrad.addColorStop(0, '#CC0000');
      hpGrad.addColorStop(1, '#880000');
    }

    if (hpRatio > 0) {
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, (barW - 4) * hpRatio, barH - 4, 9);
      ctx.fill();

      // Subtle shine on HP bar
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, (barW - 4) * hpRatio, (barH - 4) / 3, 9);
      ctx.fill();
      ctx.restore();
    }

    // Border
    ctx.strokeStyle = 'rgba(180, 40, 40, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.stroke();

    // HP text with decorative background
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    const hpText = `${Math.ceil(this.player.hp)} / ${this.player.maxHp}`;
    ctx.font = '12px "STKaiti", "KaiTi", serif';
    const hpTextW = ctx.measureText(hpText).width;
    ctx.beginPath();
    ctx.roundRect(barX + barW / 2 - hpTextW / 2 - 8, barY + barH / 2 - 8, hpTextW + 16, 16, 8);
    ctx.fill();

    ctx.fillStyle = '#f5f0e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hpText, barX + barW / 2, barY + barH / 2 + 1);

    // HP icon (墨 character)
    ctx.fillStyle = 'rgba(245, 240, 232, 0.15)';
    ctx.font = '16px "STKaiti", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('墨', barX + barW - 24, barY + barH - 4);

    ctx.restore();
  }

  renderUpgradePanel(ctx) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Overlay with ink wash effect
    const overlayGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.7);
    overlayGrad.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
    overlayGrad.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
    ctx.fillStyle = overlayGrad;
    ctx.fillRect(0, 0, w, h);

    // Decorative border
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 40, 40, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    const cd = 15;
    ctx.strokeStyle = 'rgba(180, 40, 40, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(20, 20 + cd); ctx.lineTo(20, 20); ctx.lineTo(20 + cd, 20);
    ctx.moveTo(w - 20 - cd, 20); ctx.lineTo(w - 20, 20); ctx.lineTo(w - 20, 20 + cd);
    ctx.moveTo(20, h - 20 - cd); ctx.lineTo(20, h - 20); ctx.lineTo(20 + cd, h - 20);
    ctx.moveTo(w - 20 - cd, h - 20); ctx.lineTo(w - 20, h - 20); ctx.lineTo(w - 20, h - 20 - cd);
    ctx.stroke();
    ctx.restore();

    // Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Gold glow for title
    ctx.shadowColor = 'rgba(255, 215, 0, 0.3)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 28px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('— 突破 · 选择提升 —', w / 2, h * 0.16);
    ctx.shadowBlur = 0;

    // Decorative line
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 100, h * 0.22);
    ctx.lineTo(w / 2 + 100, h * 0.22);
    ctx.stroke();

    // Small dots
    ctx.fillStyle = 'rgba(255, 215, 0, 0.5)';
    ctx.beginPath();
    ctx.arc(w / 2 - 100, h * 0.22, 2, 0, Math.PI * 2);
    ctx.arc(w / 2 + 100, h * 0.22, 2, 0, Math.PI * 2);
    ctx.fill();

    // Upgrade cards
    const cardW = 160;
    const cardH = 200;
    const gap = 30;
    const totalW = this.upgradeOptions.length * cardW + (this.upgradeOptions.length - 1) * gap;
    const startX = (w - totalW) / 2;
    const cardY = h * 0.35;

    for (let i = 0; i < this.upgradeOptions.length; i++) {
      const opt = this.upgradeOptions[i];
      const cx = startX + i * (cardW + gap) + cardW / 2;

      // Card background
      ctx.fillStyle = 'rgba(245, 240, 232, 0.95)';
      ctx.beginPath();
      ctx.roundRect(cx - cardW / 2, cardY - cardH / 2, cardW, cardH, 8);
      ctx.fill();

      // Border
      ctx.strokeStyle = '#8B0000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - cardW / 2, cardY - cardH / 2, cardW, cardH, 8);
      ctx.stroke();

      // Corner decorations
      ctx.fillStyle = '#8B0000';
      const cornerSize = 8;
      // Top-left
      ctx.fillRect(cx - cardW / 2 + 6, cardY - cardH / 2 + 6, cornerSize, 1);
      ctx.fillRect(cx - cardW / 2 + 6, cardY - cardH / 2 + 6, 1, cornerSize);
      // Top-right
      ctx.fillRect(cx + cardW / 2 - 6 - cornerSize, cardY - cardH / 2 + 6, cornerSize, 1);
      ctx.fillRect(cx + cardW / 2 - 7, cardY - cardH / 2 + 6, 1, cornerSize);
      // Bottom-left
      ctx.fillRect(cx - cardW / 2 + 6, cardY + cardH / 2 - 7, cornerSize, 1);
      ctx.fillRect(cx - cardW / 2 + 6, cardY + cardH / 2 - 6 - cornerSize, 1, cornerSize);
      // Bottom-right
      ctx.fillRect(cx + cardW / 2 - 6 - cornerSize, cardY + cardH / 2 - 7, cornerSize, 1);
      ctx.fillRect(cx + cardW / 2 - 7, cardY + cardH / 2 - 6 - cornerSize, 1, cornerSize);

      // Hotkey indicator
      ctx.fillStyle = '#8B0000';
      ctx.font = '14px "STKaiti", serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[ ${i + 1} ]`, cx, cardY - cardH / 2 + 22);

      // Upgrade name
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 22px "STKaiti", "KaiTi", serif';
      ctx.fillText(opt.name, cx, cardY - 15);

      // Description
      ctx.fillStyle = '#4a4a4a';
      ctx.font = '14px "STKaiti", "KaiTi", serif';
      ctx.fillText(opt.desc, cx, cardY + 25);

      // Decorative bottom line
      ctx.strokeStyle = 'rgba(139, 0, 0, 0.2)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 40, cardY + 45);
      ctx.lineTo(cx + 40, cardY + 45);
      ctx.stroke();
    }

    ctx.restore();
  }

  renderGameOver(ctx) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Dark ink wash overlay
    const overlayGrad = ctx.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, h);
    overlayGrad.addColorStop(0, 'rgba(30, 0, 0, 0.7)');
    overlayGrad.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
    ctx.fillStyle = overlayGrad;
    ctx.fillRect(0, 0, w, h);

    // Decorative border
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    const cd = 15;
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(20, 20 + cd); ctx.lineTo(20, 20); ctx.lineTo(20 + cd, 20);
    ctx.moveTo(w - 20 - cd, 20); ctx.lineTo(w - 20, 20); ctx.lineTo(w - 20, 20 + cd);
    ctx.moveTo(20, h - 20 - cd); ctx.lineTo(20, h - 20); ctx.lineTo(20 + cd, h - 20);
    ctx.moveTo(w - 20 - cd, h - 20); ctx.lineTo(w - 20, h - 20); ctx.lineTo(w - 20, h - 20 - cd);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Breaking seal effect
    ctx.fillStyle = 'rgba(139, 0, 0, 0.1)';
    ctx.font = 'bold 80px "STKaiti", "KaiTi", serif';
    ctx.fillText('墨', w / 2, h * 0.22);

    // Game over text with shadow
    ctx.shadowColor = 'rgba(139, 0, 0, 0.5)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#8B0000';
    ctx.font = 'bold 48px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('墨尽', w / 2, h * 0.28);
    ctx.shadowBlur = 0;

    // Separator with decorative ends
    ctx.strokeStyle = 'rgba(139, 0, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 80, h * 0.36);
    ctx.lineTo(w / 2 + 80, h * 0.36);
    ctx.stroke();
    ctx.fillStyle = 'rgba(139, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.arc(w / 2 - 80, h * 0.36, 2, 0, Math.PI * 2);
    ctx.arc(w / 2 + 80, h * 0.36, 2, 0, Math.PI * 2);
    ctx.fill();

    // Stats with ink style
    ctx.fillStyle = '#f5f0e8';
    ctx.font = '22px "STKaiti", "KaiTi", serif';

    // Stat backgrounds
    const stats = [
      `最终得分: ${this.score}`,
      `闯过: 第 ${this.wave} 关`,
      `破敌: ${this.kills} 名`
    ];
    const statY = [0.44, 0.50, 0.56];
    for (let i = 0; i < stats.length; i++) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 110, h * statY[i] - 14, 220, 28, 4);
      ctx.fill();
      ctx.fillStyle = '#f5f0e8';
      ctx.fillText(stats[i], w / 2, h * statY[i] + 1);
    }

    // Restart button with gold border
    const btnX = w / 2;
    const btnY = h * 0.70;
    const btnW = 200;
    const btnH = 50;

    ctx.shadowColor = 'rgba(255, 215, 0, 0.2)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#8B0000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 6);
    ctx.stroke();

    ctx.fillStyle = '#f5f0e8';
    ctx.font = '22px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('再闯一次', btnX, btnY + 1);

    ctx.restore();
  }
}
