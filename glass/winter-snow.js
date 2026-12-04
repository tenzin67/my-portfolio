// Interactive Falling Snowflakes & Pine Branch Shake for Chapter IV (Winter)
export class WinterSnow {
  constructor(section, canvas, pane) {
    this.section = section;
    this.canvas = canvas;
    this.pane = pane;
    this.ctx = canvas.getContext('2d');
    this.flakes = [];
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
    this.seedAmbient(75);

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

  createFlake(x, y, burst = false) {
    const isCrystal = Math.random() < (burst ? 0.45 : 0.25);
    const size = isCrystal
      ? (burst ? 4.5 + Math.random() * 4.5 : 4 + Math.random() * 4)
      : (burst ? 2.2 + Math.random() * 3.5 : 1.5 + Math.random() * 3.2);
    const angle = burst ? Math.random() * Math.PI * 2 : 0;
    const speed = burst ? 35 + Math.random() * 105 : 0;

    return {
      x,
      y,
      vx: burst ? Math.cos(angle) * speed : -8 + Math.random() * 16,
      vy: burst ? Math.sin(angle) * speed * 0.65 - 18 : 20 + Math.random() * 30,
      size,
      isCrystal,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.4,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 12 + Math.random() * 20,
      alpha: burst ? 0.96 : 0.45 + Math.random() * 0.48,
      burst,
      life: burst ? 1 : Infinity,
    };
  }

  seedAmbient(count) {
    this.flakes = [];
    for (let i = 0; i < count; i++) {
      this.flakes.push(this.createFlake(Math.random() * this.width, Math.random() * this.height, false));
    }
  }

  burstAt(x, y, count = 30) {
    if (this.paused) return;
    for (let i = 0; i < count; i++) {
      if (this.flakes.length > 200) break;
      const jitterX = x + (Math.random() - 0.5) * 46;
      const jitterY = y + (Math.random() - 0.5) * 34;
      this.flakes.push(this.createFlake(jitterX, jitterY, true));
    }
    this.ripples.push({ x, y, radius: 4, alpha: 0.5 });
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
    this.burstAt(e.clientX, e.clientY, 30);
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
      r.alpha -= 1.25 * dt;
      if (r.alpha <= 0) this.ripples.splice(i, 1);
    }

    for (let i = this.flakes.length - 1; i >= 0; i--) {
      const f = this.flakes[i];
      const sway = Math.sin(t * 1.1 + f.swayPhase) * f.swayAmp;

      if (this.pointer.active) {
        const dx = f.x - this.pointer.x;
        const dy = f.y - this.pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 135 && dist > 1) {
          const force = (1 - dist / 135) * 170;
          f.vx += ((dx / dist) * force * 0.5 + this.pointer.vx * 0.35) * dt;
          f.vy += ((dy / dist) * force * 0.3 + this.pointer.vy * 0.25 - 22) * dt;
        }
      }

      if (f.burst) {
        f.vy += 38 * dt;
        f.vx *= 0.982;
        f.life -= dt * 0.16;
      } else {
        f.vx += (Math.sin(t * 0.4 + f.swayPhase) * 10 - f.vx * 0.45) * dt;
        f.vy += (22 + f.size * 3.5 - f.vy) * 0.8 * dt;
      }

      f.x += (f.vx + sway * 0.35) * dt;
      f.y += f.vy * dt;
      f.rot += f.rotSpeed * dt;

      if (f.burst && (f.life <= 0 || f.y > this.height + 24)) {
        this.flakes.splice(i, 1);
        continue;
      }

      if (!f.burst && (f.y > this.height + 16 || f.x < -24 || f.x > this.width + 24)) {
        f.x = Math.random() * this.width;
        f.y = -12;
        f.vx = -8 + Math.random() * 16;
        f.vy = 20 + Math.random() * 28;
      }
    }
  }

  drawCrystal(ctx, s) {
    ctx.strokeStyle = 'rgba(248, 252, 255, 0.95)';
    ctx.lineWidth = Math.max(0.8, s * 0.16);
    ctx.lineCap = 'round';
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      const dx = Math.cos(ang) * s;
      const dy = Math.sin(ang) * s;
      ctx.beginPath();
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    for (const r of this.ripples) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(224, 242, 254, ${r.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const f of this.flakes) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.globalAlpha = f.burst ? Math.max(0, Math.min(1, f.life * 1.4)) * f.alpha : f.alpha;

      if (f.isCrystal) {
        ctx.rotate(f.rot);
        this.drawCrystal(ctx, f.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, f.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(248, 252, 255, 0.92)';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.observer.disconnect();
  }
}
