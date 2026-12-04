// Interactive Falling Pink & Peach Blossom Petals for Chapter I (Spring)
const PETAL_PALETTE = [
  { fill: 'rgba(251, 207, 232, 0.92)', edge: 'rgba(244, 114, 182, 0.45)' }, // soft sakura pink
  { fill: 'rgba(253, 164, 175, 0.90)', edge: 'rgba(251, 113, 133, 0.45)' }, // warm rose peach
  { fill: 'rgba(254, 205, 211, 0.92)', edge: 'rgba(249, 168, 212, 0.42)' }, // pale peach-blush
  { fill: 'rgba(255, 228, 230, 0.88)', edge: 'rgba(244, 114, 182, 0.35)' }, // delicate cream pink
  { fill: 'rgba(249, 168, 212, 0.88)', edge: 'rgba(236, 72, 153, 0.38)' },  // vibrant spring pink
];

export class SpringPetals {
  constructor(section, canvas, pane) {
    this.section = section;
    this.canvas = canvas;
    this.pane = pane;
    this.ctx = canvas.getContext('2d');
    this.petals = [];
    this.ripples = [];
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.frame = 0;
    this.lastTime = 0;
    this.visible = true;
    this.paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pointer = { x: -999, y: -999, vx: 0, vy: 0, active: false };
    this.events = new AbortController();

    this.resize();
    this.seedAmbient(48);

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

    this.schedule();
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

  createPetal(x, y, burst = false) {
    const color = PETAL_PALETTE[Math.floor(Math.random() * PETAL_PALETTE.length)];
    const size = burst ? 4.5 + Math.random() * 5.5 : 4 + Math.random() * 6.5;
    const angle = burst ? Math.random() * Math.PI * 2 : 0;
    const speed = burst ? 45 + Math.random() * 115 : 0;

    return {
      x,
      y,
      vx: burst ? Math.cos(angle) * speed : -10 + Math.random() * 26,
      vy: burst ? Math.sin(angle) * speed * 0.65 - 25 : 22 + Math.random() * 34,
      size,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.6,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 1.5 + Math.random() * 2.4,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 14 + Math.random() * 22,
      alpha: burst ? 0.96 : 0.55 + Math.random() * 0.4,
      color,
      burst,
      life: burst ? 1 : Infinity,
    };
  }

  seedAmbient(count) {
    this.petals = [];
    for (let i = 0; i < count; i++) {
      // Cluster slightly more around the blossom tree canopy (center-top/middle)
      const inCanopy = Math.random() < 0.55;
      const x = inCanopy
        ? this.width * (0.22 + Math.random() * 0.58)
        : Math.random() * this.width;
      const y = Math.random() * this.height;
      this.petals.push(this.createPetal(x, y, false));
    }
  }

  burstAt(x, y, count = 24) {
    if (this.paused) return;
    for (let i = 0; i < count; i++) {
      if (this.petals.length > 160) break;
      const jitterX = x + (Math.random() - 0.5) * 44;
      const jitterY = y + (Math.random() - 0.5) * 34;
      this.petals.push(this.createPetal(jitterX, jitterY, true));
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
    this.burstAt(e.clientX, e.clientY, 26);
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

    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      const sway = Math.sin(t * 1.4 + p.swayPhase) * p.swayAmp;

      // Gentle breeze & pointer swirl interaction
      if (this.pointer.active) {
        const dx = p.x - this.pointer.x;
        const dy = p.y - this.pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 130 && dist > 1) {
          const force = (1 - dist / 130) * 160;
          p.vx += ((dx / dist) * force * 0.5 + this.pointer.vx * 0.35) * dt;
          p.vy += ((dy / dist) * force * 0.3 + this.pointer.vy * 0.25 - 24) * dt;
        }
      }

      if (p.burst) {
        p.vy += 48 * dt; // soft gravity settle
        p.vx *= 0.985;
        p.life -= dt * 0.14;
      } else {
        p.vx += (Math.sin(t * 0.5 + p.swayPhase) * 12 - p.vx * 0.4) * dt;
        p.vy += (28 + p.size * 2.2 - p.vy) * 0.8 * dt;
      }

      p.x += (p.vx + sway * 0.35) * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
      p.flip += p.flipSpeed * dt;

      if (p.burst && (p.life <= 0 || p.y > this.height + 24)) {
        this.petals.splice(i, 1);
        continue;
      }

      if (!p.burst && (p.y > this.height + 20 || p.x < -30 || p.x > this.width + 30)) {
        // Respawn from canopy / sky
        const fromTree = Math.random() < 0.6;
        p.x = fromTree ? this.width * (0.2 + Math.random() * 0.6) : Math.random() * this.width;
        p.y = fromTree ? this.height * (0.08 + Math.random() * 0.35) : -14;
        p.vx = -10 + Math.random() * 24;
        p.vy = 22 + Math.random() * 32;
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle blossom tap ripples
    for (const r of this.ripples) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 207, 232, ${r.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw each organic cherry/peach petal
    for (const p of this.petals) {
      const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.flip));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, scaleY);
      ctx.globalAlpha = p.burst ? Math.max(0, Math.min(1, p.life * 1.4)) * p.alpha : p.alpha;

      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.8, s * 0.95, s * 0.45, 0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.95, s * 0.45, -s * 0.9, -s * 0.8, 0, -s);
      ctx.closePath();

      ctx.fillStyle = p.color.fill;
      ctx.fill();
      ctx.strokeStyle = p.color.edge;
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.observer.disconnect();
  }
}
