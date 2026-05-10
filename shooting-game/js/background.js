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
