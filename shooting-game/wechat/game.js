/**
 * 墨影闯关 - 微信小游戏版
 * 中国风射击生存闯关游戏
 * 自动构建于 2026-04-25
 */

(function(){
  const canvas = wx.createCanvas();
  const ctx = canvas.getContext('2d');

  // roundRect polyfill
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
      if (r > w / 2) r = w / 2;
      if (r > h / 2) r = h / 2;
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      return this;
    };
  }

  // Set canvas size
  const info = wx.getSystemInfoSync();
  canvas.width = Math.max(info.windowWidth, info.windowHeight);
  canvas.height = Math.min(info.windowWidth, info.windowHeight);

  // ===== particle.js =====
  class Particle {
    constructor(x, y, options = {}) {
      this.x = x;
      this.y = y;
      this.vx = options.vx || (Math.random() - 0.5) * 4;
      this.vy = options.vy || (Math.random() - 0.5) * 4;
      this.life = options.life || 0.6 + Math.random() * 0.4;
      this.maxLife = this.life;
      this.size = options.size || 3 + Math.random() * 5;
      this.color = options.color || '#1a1a1a';
      this.type = options.type || 'ink'; // ink, spark, mist
      this.gravity = options.gravity || 0;
      this.friction = options.friction || 0.98;
      this.alive = true;
    }
  
    update(dt) {
      this.life -= dt;
      if (this.life <= 0) {
        this.alive = false;
        return;
      }
  
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity * dt;
      this.x += this.vx;
      this.y += this.vy;
  
      if (this.type === 'ink') {
        this.size *= 0.99;
      }
    }
  
    render(ctx) {
      if (!this.alive) return;
  
      const alpha = Math.min(1, (this.life / this.maxLife) * 1.2);
      ctx.save();
      ctx.globalAlpha = alpha;
  
      if (this.type === 'ink') {
        // Ink splash: expanding circles with jagged edges
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(0.6, this.color);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
  
        // Inner dark spot
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha * 0.3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'spark') {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * (this.life / this.maxLife), 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'mist') {
        ctx.fillStyle = 'rgba(200, 200, 200, 0.08)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * (1 + (1 - this.life / this.maxLife) * 2), 0, Math.PI * 2);
        ctx.fill();
      }
  
      ctx.restore();
    }
  }
  
  class ParticleSystem {
    constructor() {
      this.particles = [];
    }
  
    emit(x, y, count, options = {}) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        this.particles.push(new Particle(x, y, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          ...options,
        }));
      }
    }
  
    emitInkSplash(x, y, intensity = 1) {
      const count = Math.floor(8 * intensity);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 4 * intensity;
        this.particles.push(new Particle(x, y, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 6 * intensity,
          life: 0.3 + Math.random() * 0.5,
          color: Math.random() > 0.3 ? '#1a1a1a' : '#8B0000',
          type: 'ink',
          friction: 0.95,
        }));
      }
    }
  
    emitDeathBurst(x, y, color = '#8B0000', count = 20) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        this.particles.push(new Particle(x, y, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 8,
          life: 0.4 + Math.random() * 0.6,
          color: color,
          type: 'ink',
          friction: 0.93,
        }));
      }
    }
  
    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].update(dt);
        if (!this.particles[i].alive) {
          this.particles.splice(i, 1);
        }
      }
    }
  
    render(ctx) {
      for (const p of this.particles) {
        p.render(ctx);
      }
    }
  
    clear() {
      this.particles.length = 0;
    }
  }
  

  // ===== background.js =====
  class Background {
    constructor(canvas) {
      this.canvas = canvas;
      this.time = 0;
      this.mountains = this._generateMountains();
      this.clouds = this._generateClouds();
      this.pineTrees = this._generatePineTrees();
      this.inkMotes = this._generateInkMotes();
      this.birds = this._generateBirds();
    }
  
    _generateMountains() {
      const mountains = [];
      const layers = [
        { count: 3, yBase: 0.55, minH: 120, maxH: 200, alpha: 0.04, color: '#6a6a7a' },
        { count: 4, yBase: 0.62, minH: 90, maxH: 160, alpha: 0.07, color: '#5a5a6a' },
        { count: 5, yBase: 0.68, minH: 70, maxH: 130, alpha: 0.10, color: '#4a4a5a' },
        { count: 6, yBase: 0.74, minH: 50, maxH: 90, alpha: 0.14, color: '#3a3a4a' },
        { count: 7, yBase: 0.80, minH: 30, maxH: 60, alpha: 0.18, color: '#2a2a3a' },
        { count: 8, yBase: 0.85, minH: 15, maxH: 35, alpha: 0.22, color: '#1a1a2a' },
      ];
      for (const layer of layers) {
        const peaks = [];
        for (let i = 0; i < layer.count; i++) {
          peaks.push({
            x: (i / (layer.count - 1 || 1)) * (this.canvas.width + 120) - 60,
            h: layer.minH + Math.random() * (layer.maxH - layer.minH),
          });
        }
        mountains.push({ peaks, yBase: layer.yBase, alpha: layer.alpha, color: layer.color });
      }
      return mountains;
    }
  
    _generateClouds() {
      const clouds = [];
      for (let i = 0; i < 6; i++) {
        clouds.push({
          x: Math.random() * this.canvas.width,
          y: 0.08 + Math.random() * 0.3,
          w: 100 + Math.random() * 180,
          speed: 0.08 + Math.random() * 0.15,
          alpha: 0.02 + Math.random() * 0.04,
        });
      }
      return clouds;
    }
  
    _generatePineTrees() {
      const trees = [];
      for (let i = 0; i < 8; i++) {
        trees.push({
          x: Math.random() * this.canvas.width,
          h: 15 + Math.random() * 25,
          alpha: 0.08 + Math.random() * 0.06,
        });
      }
      return trees;
    }
  
    _generateInkMotes() {
      const motes = [];
      for (let i = 0; i < 12; i++) {
        motes.push({
          x: Math.random() * this.canvas.width,
          y: Math.random() * this.canvas.height,
          size: 1 + Math.random() * 2.5,
          speed: 0.1 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.02 + Math.random() * 0.03,
        });
      }
      return motes;
    }
  
    _generateBirds() {
      const birds = [];
      for (let i = 0; i < 3; i++) {
        birds.push({
          x: Math.random() * this.canvas.width,
          y: 0.08 + Math.random() * 0.12,
          speed: 0.3 + Math.random() * 0.2,
          size: 1.5 + Math.random() * 1,
          phase: Math.random() * Math.PI * 2,
        });
      }
      return birds;
    }
  
    update(dt) {
      this.time += dt;
  
      for (const cloud of this.clouds) {
        cloud.x += cloud.speed;
        if (cloud.x > this.canvas.width + cloud.w) {
          cloud.x = -cloud.w;
          cloud.y = 0.08 + Math.random() * 0.3;
        }
      }
  
      for (const mote of this.inkMotes) {
        mote.y -= mote.speed * 0.3;
        mote.x += Math.sin(this.time + mote.phase) * 0.2;
        if (mote.y < -10) {
          mote.y = this.canvas.height + 10;
          mote.x = Math.random() * this.canvas.width;
        }
      }
  
      for (const bird of this.birds) {
        bird.x -= bird.speed;
        if (bird.x < -20) {
          bird.x = this.canvas.width + 20;
          bird.y = 0.08 + Math.random() * 0.12;
        }
      }
    }
  
    render(ctx) {
      const w = this.canvas.width;
      const h = this.canvas.height;
  
      // Sky gradient - warmer Chinese palette
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#f0ebe0');
      skyGrad.addColorStop(0.25, '#ece4d4');
      skyGrad.addColorStop(0.5, '#e8ddd0');
      skyGrad.addColorStop(0.75, '#e0d8c8');
      skyGrad.addColorStop(1, '#d4d0c0');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);
  
      // Distant sun with glow
      const sunY = h * 0.18;
      const sunX = w * 0.82;
      const sunPulse = Math.sin(this.time * 0.2) * 3;
  
      ctx.save();
      // Large sun glow
      const sunGlowGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 120);
      sunGlowGrad.addColorStop(0, 'rgba(255, 180, 100, 0.12)');
      sunGlowGrad.addColorStop(0.4, 'rgba(255, 150, 80, 0.06)');
      sunGlowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGlowGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
      ctx.fill();
  
      // Sun body
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#CC4444';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 45 + sunPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
  
      // ink motes (floating particles)
      for (const mote of this.inkMotes) {
        ctx.save();
        ctx.globalAlpha = mote.alpha;
        ctx.fillStyle = '#4a4a5a';
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
  
      // Birds (distant)
      for (const bird of this.birds) {
        ctx.save();
        ctx.globalAlpha = 0.12;
        ctx.strokeStyle = '#2a2a3a';
        ctx.lineWidth = 1;
        const by = h * bird.y;
        const flap = Math.sin(this.time * 3 + bird.phase) * 2;
        ctx.beginPath();
        ctx.moveTo(bird.x - 5, by + flap);
        ctx.quadraticCurveTo(bird.x - 2, by - 3 + flap, bird.x, by);
        ctx.quadraticCurveTo(bird.x + 2, by - 3 + flap, bird.x + 5, by + flap);
        ctx.stroke();
        ctx.restore();
      }
  
      // Mountains (ink wash style)
      for (const layer of this.mountains) {
        ctx.save();
        ctx.globalAlpha = layer.alpha;
        ctx.fillStyle = layer.color;
  
        ctx.beginPath();
        ctx.moveTo(-10, h);
  
        for (let i = 0; i < layer.peaks.length; i++) {
          const p = layer.peaks[i];
          const prev = layer.peaks[i - 1];
  
          const cx = p.x;
          const cy = h * layer.yBase - p.h;
  
          if (i === 0) {
            ctx.lineTo(cx, cy);
          } else {
            const prevCx = prev.x;
            const prevCy = h * layer.yBase - prev.h;
            const cp1x = prevCx + (cx - prevCx) * 0.3;
            const cp1y = prevCy;
            const cp2x = cx - (cx - prevCx) * 0.3;
            // Slight wobble for ink texture
            const wobble = Math.sin(this.time * 0.5 + i) * 0.5;
            ctx.bezierCurveTo(cp1x, cp1y + wobble, cp2x, cy + wobble, cx, cy);
          }
        }
  
        ctx.lineTo(w + 10, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
  
      // Pine trees on foreground hills
      for (const tree of this.pineTrees) {
        ctx.save();
        ctx.globalAlpha = tree.alpha;
        ctx.fillStyle = '#1a1a2a';
        const ty = h * 0.82 - tree.h;
        // Pine shape: triangle
        ctx.beginPath();
        ctx.moveTo(tree.x, ty);
        ctx.lineTo(tree.x + 6, ty + tree.h);
        ctx.lineTo(tree.x - 6, ty + tree.h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
  
      // Clouds / mist
      for (const cloud of this.clouds) {
        ctx.save();
        ctx.globalAlpha = cloud.alpha;
        const cy = h * cloud.y;
        for (let i = 0; i < 5; i++) {
          const cx = cloud.x + i * (cloud.w / 4) - cloud.w / 2;
          const r = 25 + Math.sin(i * 2 + this.time * 0.2) * 12;
          ctx.fillStyle = '#c8c0b0';
          ctx.beginPath();
          ctx.arc(cx, cy + Math.sin(i + this.time * 0.1) * 4, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
  
      // Ground line with ink texture
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = '#1a1a2a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.86);
      for (let x = 0; x <= w; x += 3) {
        const y = h * 0.86 +
          Math.sin(x * 0.02 + this.time * 0.1) * 2 +
          Math.sin(x * 0.05 + this.time * 0.2) * 1 +
          Math.sin(x * 0.1) * 0.5;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
  
      // Subtle vignette
      const vigGrad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.85);
      vigGrad.addColorStop(0, 'transparent');
      vigGrad.addColorStop(0.6, 'transparent');
      vigGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, w, h);
  
      // Top ink wash effect (darker at top edge)
      const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.1);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.06)');
      topGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, h * 0.1);
    }
  }
  

  // ===== bullet.js =====
  class Bullet {
    constructor(x, y, targetX, targetY, damage, speed = 500) {
      this.x = x;
      this.y = y;
      this.radius = 3;
      this.damage = damage;
      this.alive = true;
      this.trail = [];
  
      // Direction
      const dx = targetX - x;
      const dy = targetY - y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 0) {
        this.vx = (dx / len) * speed;
        this.vy = (dy / len) * speed;
      } else {
        this.vx = 0;
        this.vy = -speed;
      }
  
      this.angle = Math.atan2(this.vy, this.vx);
    }
  
    update(dt) {
      // Store trail
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 5) {
        this.trail.shift();
      }
  
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }
  
    render(ctx) {
      // Trail (ink brush stroke effect)
      if (this.trail.length > 1) {
        ctx.save();
        for (let i = 1; i < this.trail.length; i++) {
          const alpha = (i / this.trail.length) * 0.3;
          ctx.strokeStyle = `rgba(20, 20, 20, ${alpha})`;
          ctx.lineWidth = (i / this.trail.length) * 2.5;
          ctx.beginPath();
          ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
          ctx.lineTo(this.trail[i].x, this.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }
  
      // Bullet body (ink dart)
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
  
      // Main body
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-3, -2.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-3, 2.5);
      ctx.closePath();
      ctx.fill();
  
      // Tail glow
      const grad = ctx.createRadialGradient(-2, 0, 0, -2, 0, 5);
      grad.addColorStop(0, 'rgba(139, 0, 0, 0.3)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(-2, 0, 5, 0, Math.PI * 2);
      ctx.fill();
  
      ctx.restore();
    }
  
    isOutOfBounds(w, h, margin = 20) {
      return this.x < -margin || this.x > w + margin ||
             this.y < -margin || this.y > h + margin;
    }
  }
  

  // ===== enemy.js =====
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
  

  // ===== player.js =====
  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 16;
      this.speed = 180;
      this.hp = 100;
      this.maxHp = 100;
      this.attackDamage = 10;
      this.attackSpeed = 0.4; // seconds between shots
      this.lastShotTime = 0;
      this.regen = 0; // HP per second
      this.spreadCount = 0; // extra bullets per shot
  
      this.targetX = x;
      this.targetY = y;
      this.angle = 0;
      this.invincibleTimer = 0;
      this.trail = [];
      this.breath = 0;
    }
  
    update(dt, keys, mouse, canvas) {
      this.breath += dt * 0.05;
  
      // Movement
      let mx = 0, my = 0;
      if (keys['w'] || keys['arrowup']) my = -1;
      if (keys['s'] || keys['arrowdown']) my = 1;
      if (keys['a'] || keys['arrowleft']) mx = -1;
      if (keys['d'] || keys['arrowright']) mx = 1;
  
      // Normalize diagonal movement
      if (mx !== 0 && my !== 0) {
        mx *= 0.707;
        my *= 0.707;
      }
  
      this.x += mx * this.speed * dt;
      this.y += my * this.speed * dt;
  
      // Clamp to canvas
      this.x = Math.max(this.radius, Math.min(canvas.width - this.radius, this.x));
      this.y = Math.max(this.radius, Math.min(canvas.height - this.radius, this.y));
  
      // Face toward mouse
      this.targetX = mouse.x;
      this.targetY = mouse.y;
      this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);
  
      // Trail
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 12) {
        this.trail.shift();
      }
  
      // Invincibility
      if (this.invincibleTimer > 0) {
        this.invincibleTimer -= dt;
      }
  
      // Regen
      if (this.regen > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.regen * dt);
      }
    }
  
    getNearestEnemy(enemies) {
      let nearest = null;
      let minDist = Infinity;
      for (const e of enemies) {
        if (!e.alive) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          nearest = e;
        }
      }
      return nearest;
    }
  
    tryShoot(bullets, time, enemies) {
      if (time - this.lastShotTime < this.attackSpeed) return false;
      this.lastShotTime = time;
  
      // Find nearest enemy to target
      const target = this.getNearestEnemy(enemies || []);
      let targetX, targetY;
  
      if (target) {
        targetX = target.x;
        targetY = target.y;
      } else {
        // Shoot in facing direction
        targetX = this.x + Math.cos(this.angle) * 100;
        targetY = this.y + Math.sin(this.angle) * 100;
      }
  
      // Main bullet
      bullets.push(new Bullet(this.x, this.y, targetX, targetY, this.attackDamage));
  
      // Spread shots
      const spreadAngle = 0.15;
      for (let i = 0; i < this.spreadCount; i++) {
        const offset = spreadAngle * (Math.floor(i / 2) + 1) * (i % 2 === 0 ? 1 : -1);
        const bx = targetX - this.x;
        const by = targetY - this.y;
        const rot = Math.atan2(by, bx) + offset;
        const sx = this.x + Math.cos(rot) * 100;
        const sy = this.y + Math.sin(rot) * 100;
        bullets.push(new Bullet(this.x, this.y, sx, sy, this.attackDamage * 0.7));
      }
  
      return true;
    }
  
    takeDamage(amount) {
      if (this.invincibleTimer > 0) return 0;
  
      this.hp -= amount;
      this.invincibleTimer = 0.5;
  
      if (this.hp <= 0) {
        this.hp = 0;
        return 2; // dead
      }
      return 1; // hurt
    }
  
    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
  
      // Movement trail (ink brush effect)
      ctx.save();
      for (let i = 1; i < this.trail.length; i++) {
        const alpha = (i / this.trail.length) * 0.08;
        ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(
          this.trail[i].x - this.x,
          this.trail[i].y - this.y,
          this.radius * (0.3 + 0.7 * (i / this.trail.length)),
          0, Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
  
      // Invincibility flash
      if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 10) % 2 === 0) {
        ctx.globalAlpha = 0.6;
      }
  
      // Outer glow (ink wash)
      const glowGrad = ctx.createRadialGradient(0, 0, this.radius * 0.5, 0, 0, this.radius * 1.8);
      glowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
  
      // Body
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
  
      // Inner circle (yang symbol)
      ctx.fillStyle = '#f5f0e8';
      const breathOffset = Math.sin(this.breath) * 1.5;
      ctx.beginPath();
      ctx.arc(0, -breathOffset, this.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
  
      // Inner dot
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(0, -breathOffset, this.radius * 0.12, 0, Math.PI * 2);
      ctx.fill();
  
      // Red accent (cinnabar seal)
      ctx.fillStyle = 'rgba(180, 40, 40, 0.3)';
      ctx.beginPath();
      ctx.arc(this.radius * 0.5, this.radius * 0.5, this.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();
  
      // Direction indicator (brush stroke)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, 0);
      ctx.lineTo(Math.cos(this.angle) * this.radius * 1.3, Math.sin(this.angle) * this.radius * 1.3);
      ctx.stroke();
  
      ctx.restore();
    }
  
    reset(x, y) {
      this.x = x;
      this.y = y;
      this.hp = 100;
      this.maxHp = 100;
      this.speed = 180;
      this.attackDamage = 10;
      this.attackSpeed = 0.4;
      this.regen = 0;
      this.spreadCount = 0;
      this.invincibleTimer = 0;
      this.trail = [];
    }
  }
  

  // ===== game.js =====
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
        this.renderPlaying(ctx, this.victoryTimer > 0);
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
  

  // ===== WeChat Overrides =====
  // Override menu text for touch controls
  Game.prototype.renderMenu = function(ctx) {
    const w = this.canvas.width, h = this.canvas.height;
    ctx.fillStyle = 'rgba(245, 240, 232, 0.92)'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.font = 'bold 56px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('墨影闯关', w / 2 + 2, h * 0.22 + 2);
    ctx.fillStyle = '#1a1a1a'; ctx.fillText('墨影闯关', w / 2, h * 0.22);
    ctx.strokeStyle = '#8B0000'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(w / 2 - 60, h * 0.3); ctx.lineTo(w / 2 + 60, h * 0.3); ctx.stroke();
    ctx.fillStyle = '#4a4a4a'; ctx.font = '20px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('— 中国风射击生存 —', w / 2, h * 0.36);
    const btnX = w / 2, btnY = h * 0.52, btnW = 180, btnH = 50;
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 4); ctx.fill();
    ctx.fillStyle = '#f5f0e8'; ctx.font = '22px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('开始闯关', btnX, btnY);
    ctx.fillStyle = '#6a6a6a'; ctx.font = '14px "STKaiti", "KaiTi", "SimKai", serif';
    ctx.fillText('手指拖动移动 · 自动瞄准射击', w / 2, h * 0.68);
    ctx.fillText('消灭所有敌人过关 · 选择提升继续闯关', w / 2, h * 0.73);
    ctx.fillStyle = 'rgba(139, 0, 0, 0.12)'; ctx.font = '28px "STKaiti", "KaiTi", serif';
    ctx.fillText('墨', w / 2, h * 0.88);
    ctx.restore();
  };

  // ===== WeChat Input =====
  const game = new Game(canvas);
  const keys = {};
  const touch = { x: canvas.width / 2, y: canvas.height / 2, active: false };

  wx.onTouchStart((e) => {
    const t = e.touches[0];
    touch.x = t.clientX; touch.y = t.clientY; touch.active = true;
    if (game.state === GAME_STATE.MENU) { game.start(); }
    else if (game.state === GAME_STATE.GAME_OVER) {
      const btnX = canvas.width/2, btnY = canvas.height*0.70, btnW=180, btnH=48;
      if (touch.x>=btnX-btnW/2 && touch.x<=btnX+btnW/2 && touch.y>=btnY-btnH/2 && touch.y<=btnY+btnH/2) game.start();
    } else if (game.state === GAME_STATE.LEVEL_COMPLETE && game.victoryTimer <= 0) {
      const cardW=160, cardH=200, gap=30;
      const totalW = game.upgradeOptions.length*cardW+(game.upgradeOptions.length-1)*gap;
      const startX = (canvas.width-totalW)/2, cardY = canvas.height*0.35;
      for (let i=0; i<game.upgradeOptions.length; i++) {
        const cx = startX+i*(cardW+gap)+cardW/2;
        if (touch.x>=cx-cardW/2 && touch.x<=cx+cardW/2 && touch.y>=cardY-cardH/2 && touch.y<=cardY+cardH/2) { game.selectUpgrade(i); break; }
      }
    }
  });

  wx.onTouchMove((e) => { const t = e.touches[0]; touch.x = t.clientX; touch.y = t.clientY; });
  wx.onTouchEnd(() => { touch.active = false; });

  wx.onKeyDown && wx.onKeyDown((e) => {
    keys[e.key.toLowerCase()] = true;
    if (game.state === GAME_STATE.LEVEL_COMPLETE && game.victoryTimer <= 0) {
      const num = parseInt(e.key); if (num>=1 && num<=3) game.selectUpgrade(num-1);
    }
    if ((e.key==='Enter'||e.key===' ') && (game.state===GAME_STATE.MENU||game.state===GAME_STATE.GAME_OVER)) game.start();
  });
  wx.onKeyUp && wx.onKeyUp((e) => { keys[e.key.toLowerCase()] = false; });

  game.keys = keys;
  game.mouse = touch;

  // ===== Game Loop =====
  let lastTime = 0;
  function loop(time) {
    const dt = lastTime ? Math.min((time-lastTime)/1000, 0.05) : 0.016;
    lastTime = time;
    if (touch.active) { game.mouse.x = touch.x; game.mouse.y = touch.y; }
    game.update(dt);
    game.render();
    wx.requestAnimationFrame(loop);
  }
  wx.requestAnimationFrame(loop);
})();
