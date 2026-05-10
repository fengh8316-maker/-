const ENEMY_TYPES = {
  paper: {
    name: '纸人',
    radius: 14,
    hp: 15,
    speed: 60,
    damage: 8,
    score: 10,
    color: '#e8d8b8',
    strokeColor: '#8B4513',
  },
  kite: {
    name: '纸鸢',
    radius: 10,
    hp: 8,
    speed: 110,
    damage: 5,
    score: 15,
    color: '#d4556e',
    strokeColor: '#8B0000',
  },
  stone: {
    name: '石像',
    radius: 22,
    hp: 50,
    speed: 35,
    damage: 15,
    score: 30,
    color: '#8a8a8a',
    strokeColor: '#4a4a4a',
  },
  ratKing: {
    name: '鼠大王',
    radius: 30,
    hp: 80,
    speed: 45,
    damage: 20,
    score: 100,
    color: '#4a2a0a',
    strokeColor: '#8B0000',
  },
};

class Enemy {
  constructor(type, x, y, waveMultiplier = 1) {
    const config = ENEMY_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.radius = config.radius;
    this.hp = config.hp * (1 + waveMultiplier * 0.3);
    this.maxHp = this.hp;
    this.speed = config.speed * (1 + waveMultiplier * 0.05);
    this.damage = config.damage;
    this.score = config.score;
    this.color = config.color;
    this.strokeColor = config.strokeColor;
    this.alive = true;
    this.hitFlash = 0;
    this.wobble = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    // Move toward player
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const len = Math.sqrt(dx * dx + dy * dy);

    if (len > 0) {
      this.x += (dx / len) * this.speed * dt;
      this.y += (dy / len) * this.speed * dt;
    }

    // Wobble animation
    this.wobble += dt * 2;

    // Hit flash decay
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
    }
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.1;
    if (this.hp <= 0) {
      this.alive = false;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Hit flash
    const flashAlpha = this.hitFlash > 0 ? 0.3 : 0;

    if (this.type === 'paper') {
      // Paper figure: rectangular body with Chinese character
      ctx.fillStyle = this.color;
      ctx.strokeStyle = flashAlpha > 0 ? '#ff0000' : this.strokeColor;
      ctx.lineWidth = 1.5;

      // Body
      const w = this.radius * 1.8;
      const h = this.radius * 2.2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 2);
      ctx.fill();
      ctx.stroke();

      // Simplified face
      ctx.fillStyle = this.strokeColor;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(-3, -3, 2, 2);
      ctx.fillRect(3, -3, 2, 2);
      ctx.fillRect(-2, 3, 4, 1);
      ctx.globalAlpha = 1;

      // Red seal mark
      ctx.fillStyle = 'rgba(180, 40, 40, 0.4)';
      ctx.font = '6px serif';
      ctx.fillText('封', -3, 8);

    } else if (this.type === 'kite') {
      // Kite: diamond shape with tail
      ctx.fillStyle = this.color;
      ctx.strokeStyle = flashAlpha > 0 ? '#ff0000' : this.strokeColor;
      ctx.lineWidth = 1.5;

      const s = this.radius * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Kite cross
      ctx.strokeStyle = this.strokeColor;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(0, s * 0.7);
      ctx.moveTo(-s * 0.7, 0);
      ctx.lineTo(s * 0.7, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Tail
      ctx.strokeStyle = this.strokeColor;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1;
      const tailLen = 12;
      ctx.beginPath();
      ctx.moveTo(0, s);
      for (let i = 0; i < 4; i++) {
        const tx = Math.sin(this.wobble + i) * 4;
        const ty = s + (i + 1) * tailLen / 4;
        ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

    } else if (this.type === 'stone') {
      // Stone guardian: larger round shape
      ctx.fillStyle = flashAlpha > 0 ? '#ff6666' : this.color;
      ctx.strokeStyle = flashAlpha > 0 ? '#ff0000' : this.strokeColor;
      ctx.lineWidth = 2;

      // Body
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stone texture
      ctx.strokeStyle = this.strokeColor;
      ctx.globalAlpha = 0.15;
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 4; i++) {
        const a = this.wobble + i * 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * this.radius * 0.3, Math.sin(a) * this.radius * 0.3);
        ctx.lineTo(Math.cos(a + 0.5) * this.radius * 0.8, Math.sin(a + 0.5) * this.radius * 0.8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Eyes (angry)
      ctx.fillStyle = '#ff4444';
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(-5, -4, 3, 0, Math.PI * 2);
      ctx.arc(5, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(-5, -4, 1.5, 0, Math.PI * 2);
      ctx.arc(5, -4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // 王 character on forehead
      ctx.fillStyle = this.strokeColor;
      ctx.globalAlpha = 0.2;
      ctx.font = '6px serif';
      ctx.fillText('王', -3, -10);
      ctx.globalAlpha = 1;

    } else if (this.type === 'ratKing') {
      // Rat King boss: large imposing figure with crown
      const pulse = Math.sin(this.wobble * 2) * 2;
      const r = this.radius + pulse;

      // Dark aura
      const auraGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2);
      auraGrad.addColorStop(0, 'rgba(100, 40, 0, 0.15)');
      auraGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
      ctx.fill();

      // Body
      const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
      bodyGrad.addColorStop(0, '#6a4a2a');
      bodyGrad.addColorStop(0.7, flashAlpha > 0 ? '#ff6666' : '#4a2a0a');
      bodyGrad.addColorStop(1, '#2a1a0a');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = flashAlpha > 0 ? '#ff0000' : '#8B0000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crown (王冠)
      ctx.fillStyle = '#FFD700';
      ctx.strokeStyle = '#B8860B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -r + 4);
      ctx.lineTo(-12, -r - 10);
      ctx.lineTo(-7, -r - 4);
      ctx.lineTo(-2, -r - 12);
      ctx.lineTo(3, -r - 4);
      ctx.lineTo(8, -r - 12);
      ctx.lineTo(12, -r - 10);
      ctx.lineTo(12, -r + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown jewels
      ctx.fillStyle = '#ff0000';
      ctx.beginPath();
      ctx.arc(-2, -r - 10, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      ctx.arc(3, -r - 4, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Angry eyes (red glowing)
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#ff2222';
      ctx.beginPath();
      ctx.arc(-7, -4, 4, 0, Math.PI * 2);
      ctx.arc(7, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(-7, -4, 2, 0, Math.PI * 2);
      ctx.arc(7, -4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Nose (rat-like)
      ctx.fillStyle = '#3a1a0a';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-3, 6);
      ctx.lineTo(3, 6);
      ctx.closePath();
      ctx.fill();

      // Whiskers
      ctx.strokeStyle = 'rgba(60, 40, 20, 0.4)';
      ctx.lineWidth = 0.8;
      for (let side = -1; side <= 1; side += 2) {
        for (let w = 0; w < 3; w++) {
          ctx.beginPath();
          ctx.moveTo(side * 3, 5 + w * 2);
          ctx.lineTo(side * (16 + w * 4), 3 + w * 3);
          ctx.stroke();
        }
      }

      // Rat tail (curved)
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.5);
      for (let t = 0; t < 5; t++) {
        const tx = Math.sin(this.wobble + t * 0.8) * 8 * (1 + t * 0.3);
        const ty = r * 0.5 + (t + 1) * 5;
        ctx.lineTo(tx, ty);
      }
      ctx.stroke();

      // Name label
      ctx.fillStyle = '#FFD700';
      ctx.globalAlpha = 0.7;
      ctx.font = 'bold 10px "STKaiti", "KaiTi", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('鼠大王', 0, -r - 16);
      ctx.globalAlpha = 1;
    }

    // HP bar (shown when damaged)
    if (this.hp < this.maxHp) {
      const barW = this.radius * 2;
      const barH = 3;
      const barY = -this.radius - 8;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(-barW / 2, barY, barW, barH);
      ctx.fillStyle = '#8B0000';
      ctx.fillRect(-barW / 2, barY, barW * (this.hp / this.maxHp), barH);
    }

    ctx.restore();
  }
}

function getWaveConfig(wave) {
  const baseCount = 3 + wave * 2;
  const types = ['paper'];

  if (wave >= 2) types.push('kite');
  if (wave >= 4) types.push('stone');

  // Mix types for later waves
  const enemies = [];
  for (let i = 0; i < baseCount; i++) {
    let type;
    if (wave >= 4 && Math.random() < 0.2) {
      type = 'stone';
    } else if (wave >= 2 && Math.random() < 0.35) {
      type = 'kite';
    } else {
      type = 'paper';
    }
    enemies.push(type);
  }

  // Last enemy is always Rat King boss
  enemies.push('ratKing');

  return {
    enemies,
    spawnInterval: Math.max(0.5, 1.5 - wave * 0.08),
    bossSpawnDelay: 0.8, // extra delay before boss spawns
  };
}
