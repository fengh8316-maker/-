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
