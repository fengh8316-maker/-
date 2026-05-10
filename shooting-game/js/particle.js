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
