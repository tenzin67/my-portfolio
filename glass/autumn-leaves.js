// Interactive Falling Autumn Maple Leaves for Chapter III (Autumn)
const LEAF_PALETTE = [
  { fill: 'rgba(245, 158, 11, 0.92)', vein: 'rgba(146, 64, 14, 0.55)' },  // warm amber gold
  { fill: 'rgba(217, 119, 6, 0.92)', vein: 'rgba(120, 53, 15, 0.55)' },   // deep maple orange
  { fill: 'rgba(234, 88, 12, 0.90)', vein: 'rgba(124, 45, 18, 0.55)' },   // burnt autumn orange
  { fill: 'rgba(220, 38, 38, 0.85)', vein: 'rgba(127, 29, 29, 0.55)' },   // crisp crimson maple
  { fill: 'rgba(234, 179, 8, 0.90)', vein: 'rgba(133, 77, 14, 0.50)' },   // goldenrod leaf
];

export class AutumnLeaves {
  constructor(section, canvas, pane) {
    this.section = section;
    this.canvas = canvas;
    this.pane = pane;
    this.ctx = canvas.getContext('2d');
    this.leaves = [];
    this.ripples = [];
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.frame = 0;
    this.lastTime = 0;
    this.visible = false;
    this.paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pointer = { x: -999, y: -999, vx: 0, vy: 0, active: false };
    this.events = new AbortController();

    this.resize();
    this.seedAmbient(42);

    const opts = { signal: this.events.signal };
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(section);

    window.addEventListener('pointermove', this.onMove, { ...opts, passive: true });
    window.addEventListener('pointerdown', this.onTap, opts);
    document.addEventListener('pointerleave', () => {
      this.pointer.active = false;
    }, opts);

    document.addEventListener('visibilitychange', () => {
      this.lastTime = 0;
      this.schedule();
    }, opts);
  }

  resize() {
    const rect = this.section.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  setVisible(visible) {
    this.visible = visible;
    this.lastTime = 0;
    if (visible) this.schedule();
    else {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }

  setPaused(paused) {
    this.paused = paused;
    this.lastTime = 0;
    if (!paused) this.schedule();
  }

  createLeaf(x, y, burst = false) {
    const color = LEAF_PALETTE[Math.floor(Math.random() * LEAF_PALETTE.length)];
    const size = burst ? 7 + Math.random() * 7 : 6.5 + Math.random() * 8.5;
    const angle = burst ? Math.random() * Math.PI * 2 : 0;
    const speed = burst ? 40 + Math.random() * 110 : 0;

    return {
      x,
      y,
      vx: burst ? Math.cos(angle) * speed : -12 + Math.random() * 24,
      vy: burst ? Math.sin(angle) * speed * 0.65 - 22 : 24 + Math.random() * 32,
      size,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.2,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 1.3 + Math.random() * 2.1,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 18 + Math.random() * 26,
      alpha: burst ? 0.96 : 0.62 + Math.random() * 0.34,
      color,
      burst,
      life: burst ? 1 : Infinity,
    };
  }

  seedAmbient(count) {
    this.leaves = [];
    for (let i = 0; i < count; i++) {
      // Cluster slightly more around the maple canopy (upper & right-center)
      const inCanopy = Math.random() < 0.6;
      const x = inCanopy
        ? this.width * (0.18 + Math.random() * 0.78)
        : Math.random() * this.width;
      const y = Math.random() * this.height;
      this.leaves.push(this.createLeaf(x, y, false));
    }
  }

  burstAt(x, y, count = 22) {
    if (this.paused) return;
    for (let i = 0; i < count; i++) {
      if (this.leaves.length > 150) break;
      const jitterX = x + (Math.random() - 0.5) * 48;
      const jitterY = y + (Math.random() - 0.5) * 36;
      this.leaves.push(this.createLeaf(jitterX, jitterY, true));
    }
    this.ripples.push({ x, y, radius: 4, alpha: 0.55 });
  }

  onMove = (e) => {
    if (!this.visible) return;
    const nx = e.clientX;
    const ny = e.clientY;
    if (this.pointer.active) {
      this.pointer.vx = Math.max(-350, Math.min(350, (nx - this.pointer.x) * 18));
      this.pointer.vy = Math.max(-350, Math.min(350, (ny - this.pointer.y) * 18));
    }
    this.pointer.x = nx;
    this.pointer.y = ny;
    this.pointer.active = true;
  };

  onTap = (e) => {
    if (!this.visible) return;
    if (e.target && e.target.closest('a, button, input, select, .project-card, .stack-card, .faq-card, .modal-overlay')) return;
    this.burstAt(e.clientX, e.clientY, 22);
  };

  schedule() {
    if (this.frame || !this.visible || this.paused || document.hidden) return;
    this.frame = requestAnimationFrame(this.tick);
  }

  tick = (time) => {
    this.frame = 0;
    const dt = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 1 / 60;
    this.lastTime = time;

    this.update(dt, time / 1000);
    this.draw();
    this.schedule();
  };

  update(dt, t) {
    this.pointer.vx *= 0.88;
    this.pointer.vy *= 0.88;

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += 110 * dt;
      r.alpha -= 1.2 * dt;
      if (r.alpha <= 0) this.ripples.splice(i, 1);
    }

    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const p = this.leaves[i];
      const sway = Math.sin(t * 1.25 + p.swayPhase) * p.swayAmp;

      if (this.pointer.active) {
        const dx = p.x - this.pointer.x;
        const dy = p.y - this.pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 1) {
          const force = (1 - dist / 140) * 165;
          p.vx += ((dx / dist) * force * 0.5 + this.pointer.vx * 0.35) * dt;
          p.vy += ((dy / dist) * force * 0.3 + this.pointer.vy * 0.25 - 24) * dt;
        }
      }

      if (p.burst) {
        p.vy += 45 * dt;
        p.vx *= 0.985;
        p.life -= dt * 0.14;
      } else {
        p.vx += (Math.sin(t * 0.45 + p.swayPhase) * 14 - p.vx * 0.4) * dt;
        p.vy += (28 + p.size * 1.8 - p.vy) * 0.8 * dt;
      }

      p.x += (p.vx + sway * 0.4) * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
      p.flip += p.flipSpeed * dt;

      if (p.burst && (p.life <= 0 || p.y > this.height + 28)) {
        this.leaves.splice(i, 1);
        continue;
      }

      if (!p.burst && (p.y > this.height + 24 || p.x < -36 || p.x > this.width + 36)) {
        const fromTree = Math.random() < 0.65;
        p.x = fromTree ? this.width * (0.15 + Math.random() * 0.8) : Math.random() * this.width;
        p.y = fromTree ? this.height * (0.04 + Math.random() * 0.36) : -18;
        p.vx = -12 + Math.random() * 24;
        p.vy = 24 + Math.random() * 30;
      }
    }
  }

  drawMapleLeaf(ctx, s, color) {
    // Stylized 5-lobe maple leaf silhouette + stem
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.22, -s * 0.55);
    ctx.lineTo(s * 0.72, -s * 0.65);
    ctx.lineTo(s * 0.48, -s * 0.18);
    ctx.lineTo(s * 0.92, s * 0.08);
    ctx.lineTo(s * 0.42, s * 0.34);
    ctx.lineTo(s * 0.56, s * 0.68);
    ctx.lineTo(s * 0.08, s * 0.52);
    ctx.lineTo(0, s * 0.95);
    ctx.lineTo(-s * 0.08, s * 0.52);
    ctx.lineTo(-s * 0.56, s * 0.68);
    ctx.lineTo(-s * 0.42, s * 0.34);
    ctx.lineTo(-s * 0.92, s * 0.08);
    ctx.lineTo(-s * 0.48, -s * 0.18);
    ctx.lineTo(-s * 0.72, -s * 0.65);
    ctx.lineTo(-s * 0.22, -s * 0.55);
    ctx.closePath();

    ctx.fillStyle = color.fill;
    ctx.fill();

    // Subtle central vein
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(0, s * 0.95);
    ctx.strokeStyle = color.vein;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    for (const r of this.ripples) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 158, 11, ${r.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const p of this.leaves) {
      const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.flip));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, scaleY);
      ctx.globalAlpha = p.burst ? Math.max(0, Math.min(1, p.life * 1.4)) * p.alpha : p.alpha;
      this.drawMapleLeaf(ctx, p.size, p.color);
      ctx.restore();
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.observer.disconnect();
  }
}
