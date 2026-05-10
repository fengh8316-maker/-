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
