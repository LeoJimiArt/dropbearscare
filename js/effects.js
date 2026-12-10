/**
 * DROP BEAR SCARE 2.0 - Visual Effects, Particles & Atmosphere
 * Handles ambient falling eucalyptus leaves / bushfire embers, tree-top rustle
 * telegraphs, summon energy sparkles, floating score popups, screen shake,
 * and stage transition banners.
 */
(function (global) {
  'use strict';

  class EffectsManager {
    constructor() {
      this.particles = [];
      this.ambient = [];
      this.popups = [];
      this.telegraphs = [];
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.flashColor = null;
      this.flashAlpha = 0;
      this.bannerText = '';
      this.bannerSub = '';
      this.bannerTimer = 0;
      this._initAmbient();
    }

    _initAmbient() {
      this.ambient.length = 0;
      for (let i = 0; i < 18; i++) {
        this.ambient.push(this._makeAmbientLeaf(true));
      }
    }

    _makeAmbientLeaf(randomY) {
      const W = global.DBS.CONFIG.WIDTH;
      const H = global.DBS.CONFIG.HEIGHT;
      return {
        x: Math.random() * W,
        y: randomY ? Math.random() * H : -12,
        vx: (Math.random() - 0.5) * 28,
        vy: 22 + Math.random() * 36,
        size: 3 + Math.floor(Math.random() * 4),
        phase: Math.random() * Math.PI * 2,
        colorIndex: Math.floor(Math.random() * 3)
      };
    }

    reset() {
      this.particles.length = 0;
      this.popups.length = 0;
      this.telegraphs.length = 0;
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.flashAlpha = 0;
      this.bannerTimer = 0;
      this._initAmbient();
    }

    triggerShake(intensity, duration) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    triggerFlash(color, alpha) {
      this.flashColor = color;
      this.flashAlpha = alpha;
    }

    showBanner(title, subtitle, duration) {
      this.bannerText = title;
      this.bannerSub = subtitle || '';
      this.bannerTimer = duration || 2.6;
    }

    _pushParticle(pt) {
      const perf = global.DBS && global.DBS.PERF;
      const cap = perf ? perf.maxParticles : 220;
      if (this.particles.length >= cap) {
        this.particles.shift();
      }
      this.particles.push(pt);
    }

    spawnTelegraph(x, isAlpha) {
      this.telegraphs.push({
        x: x,
        timer: 0.48,
        maxTimer: 0.48,
        isAlpha: !!isAlpha
      });
      // Leaf burst from top canopy (full count on PC/tablet, lean count on mobile!)
      const scale = global.DBS && global.DBS.PERF ? global.DBS.PERF.particleScale : 1;
      const count = Math.max(2, Math.round((isAlpha ? 10 : 6) * scale));
      for (let i = 0; i < count; i++) {
        this._pushParticle({
          x: x + (Math.random() - 0.5) * 34,
          y: 8 + Math.random() * 18,
          vx: (Math.random() - 0.5) * 90,
          vy: 45 + Math.random() * 85,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 4 + Math.floor(Math.random() * 4),
          color: isAlpha ? '#ff5533' : (Math.random() < 0.5 ? '#7ea832' : '#4a6b1d'),
          gravity: 120
        });
      }
    }

    spawnSummonSpark(x, y, superCharged) {
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 56,
        y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 30,
        vy: -55 - Math.random() * 60,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: superCharged ? 5 : 4,
        color: superCharged ? '#ffd22b' : (Math.random() < 0.5 ? '#5cff6d' : '#c65cff'),
        gravity: -40
      });
    }

    spawnBurst(x, y, color, count) {
      const scale = global.DBS && global.DBS.PERF ? global.DBS.PERF.particleScale : 1;
      const n = Math.max(3, Math.round((count || 12) * scale));
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const speed = 70 + Math.random() * 150;
        this._pushParticle({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: 4 + Math.floor(Math.random() * 4),
          color: color,
          gravity: 160
        });
      }
    }

    spawnDashTrail(x, y, dir) {
      const scale = global.DBS && global.DBS.PERF ? global.DBS.PERF.particleScale : 1;
      const n = Math.max(3, Math.round(6 * scale));
      for (let i = 0; i < n; i++) {
        this._pushParticle({
          x: x - dir * (i * 6),
          y: y + (Math.random() - 0.5) * 50,
          vx: -dir * (30 + Math.random() * 50),
          vy: (Math.random() - 0.5) * 20,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          size: 5,
          color: '#ffd22b',
          gravity: 0
        });
      }
    }

    addPopup(x, y, text, color, size) {
      this.popups.push({
        x: x,
        y: y,
        text: text,
        color: color || '#ffffff',
        size: size || 13,
        life: 0.95,
        maxLife: 0.95
      });
    }

    update(dt, stage, particlesEnabled) {
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0;
      }

      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
      }

      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      }

      // Telegraphs
      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        this.telegraphs[i].timer -= dt;
        if (this.telegraphs[i].timer <= 0) {
          this.telegraphs.splice(i, 1);
        }
      }

      // Popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life -= dt;
        p.y -= 42 * dt;
        if (p.life <= 0) this.popups.splice(i, 1);
      }

      // Burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Ambient drifting leaves or rising embers
      if (particlesEnabled && stage) {
        const W = global.DBS.CONFIG.WIDTH;
        const H = global.DBS.CONFIG.HEIGHT;
        const ember = !!stage.emberMode;

        for (let i = 0; i < this.ambient.length; i++) {
          const a = this.ambient[i];
          a.phase += dt * 2.6;
          a.x += (a.vx + Math.sin(a.phase) * 24) * dt;
          a.y += (ember ? -a.vy * 1.2 : a.vy) * dt;

          if (!ember && a.y > H + 12) {
            a.y = -12;
            a.x = Math.random() * W;
          } else if (ember && a.y < -12) {
            a.y = H + 12;
            a.x = Math.random() * W;
          }
          if (a.x < -12) a.x = W + 12;
          if (a.x > W + 12) a.x = -12;
        }
      }
    }

    getShakeOffset() {
      if (this.shakeTime <= 0 || this.shakeIntensity <= 0) {
        return { x: 0, y: 0 };
      }
      return {
        x: (Math.random() - 0.5) * 2 * this.shakeIntensity,
        y: (Math.random() - 0.5) * 2 * this.shakeIntensity
      };
    }

    drawAmbient(ctx, stage) {
      if (!stage) return;
      const perf = global.DBS && global.DBS.PERF;
      if (perf && perf.lowFpsTrim) return; // Mobile thermal/FPS watchdog trims ambient first
      const limit = perf ? Math.min(this.ambient.length, perf.ambientCount) : this.ambient.length;
      const colors = stage.leafColors || ['#7ea832', '#5c8524', '#9ec246'];
      ctx.save();
      ctx.globalAlpha = stage.emberMode ? 0.8 : 0.65;
      for (let i = 0; i < limit; i++) {
        const a = this.ambient[i];
        ctx.fillStyle = colors[a.colorIndex % colors.length];
        ctx.fillRect(Math.round(a.x), Math.round(a.y), a.size, a.size);
      }
      ctx.restore();
    }

    drawTelegraphs(ctx) {
      if (!this.telegraphs.length) return;
      ctx.save();
      for (let i = 0; i < this.telegraphs.length; i++) {
        const t = this.telegraphs[i];
        const ratio = t.timer / t.maxTimer;
        const pulse = 0.5 + 0.5 * Math.sin(ratio * Math.PI * 6);
        const x = Math.max(24, Math.min(global.DBS.CONFIG.WIDTH - 24, t.x));

        ctx.globalAlpha = 0.35 + pulse * 0.6;
        ctx.fillStyle = t.isAlpha ? '#ff2a2a' : '#ffd22b';
        // Retro pixel warning triangle / exclamation arrow at top canopy
        ctx.fillRect(Math.round(x - 3), 10, 6, 14);
        ctx.fillRect(Math.round(x - 3), 27, 6, 5);

        // Faint vertical danger line for Alpha bears
        if (t.isAlpha) {
          ctx.globalAlpha = 0.16 * pulse;
          ctx.fillStyle = '#ff2a2a';
          ctx.fillRect(Math.round(x - 18), 0, 36, global.DBS.CONFIG.HEIGHT);
        }
      }
      ctx.restore();
    }

    drawForeground(ctx) {
      // Particles
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.restore();

      // Floating score popups
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < this.popups.length; i++) {
        const p = this.popups[i];
        const alpha = Math.min(1, (p.life / p.maxLife) * 1.6);
        ctx.globalAlpha = alpha;
        ctx.font = `${p.size}px "PressStart2P", monospace`;
        ctx.fillStyle = '#000000';
        ctx.fillText(p.text, Math.round(p.x + 2), Math.round(p.y + 2));
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      }
      ctx.restore();

      // Screen hit/pickup flash
      if (this.flashAlpha > 0 && this.flashColor) {
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, global.DBS.CONFIG.WIDTH, global.DBS.CONFIG.HEIGHT);
        ctx.restore();
      }

      // Progression stage transition banner
      if (this.bannerTimer > 0) {
        const W = global.DBS.CONFIG.WIDTH;
        const alpha = Math.min(1, this.bannerTimer * 1.5, (2.6 - this.bannerTimer) * 4 + 0.2);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(0, 96, W, 62);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(0, 96, W, 3);
        ctx.fillRect(0, 155, W, 3);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(this.bannerText, W / 2, 118);

        if (this.bannerSub) {
          ctx.font = '10px "PressStart2P", monospace';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(this.bannerSub, W / 2, 141);
        }
        ctx.restore();
      }
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.EffectsManager = EffectsManager;
})(window);
