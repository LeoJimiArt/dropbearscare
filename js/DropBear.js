/**
 * DROP BEAR SCARE 2.0 - DropBear Entity
 * Faithful to original DropBear.js mechanics (random size 110..170, speed scaling
 * with score, glowing backdropv6.png aura, forgiving arcade hitbox) while fixing
 * the global velocity leak and adding Glider & Alpha variants for new modes.
 */
(function (global) {
  'use strict';

  class DropBear {
    constructor(score, mode, type) {
      const W = global.DBS.CONFIG.WIDTH;
      const f = mode.features;

      this.mode = mode;
      this.type = type || 'standard'; // 'standard' | 'glider' | 'alpha'
      this.passed = false;
      this.closeCallAwarded = false;
      this.animTimer = Math.random() * 5;
      this.swayPhase = Math.random() * Math.PI * 2;

      // Classic spawns anywhere 0..width; enhanced keeps them cleanly in view
      this.x = f.classicMovement ? Math.random() * W : 36 + Math.random() * (W - 72);
      this.baseX = this.x;
      this.y = f.telegraph ? -155 : -200;

      // Original size: random(110, 170)
      this.size = 110 + Math.random() * 60;

      // Original velocity: random(11, 19) + score / 15 (per 60fps tick)
      const baseVel = (11 + Math.random() * 8 + score / 15) * (f.speedScale || 1.0);
      this.vel = Math.min(baseVel, 32); // cap so ultra-high scores stay humanly reactable

      if (this.type === 'glider') {
        this.size = 105 + Math.random() * 35;
        this.vel *= 0.82;
        this.swayAmp = 55 + Math.random() * 45;
        this.swaySpeed = 2.6 + Math.random() * 1.4;
      } else if (this.type === 'alpha') {
        this.size = 158 + Math.random() * 28;
        this.vel = Math.min(this.vel * 1.22, 34);
      }
    }

    update(dt) {
      const frameScale = dt * 60;
      this.animTimer += dt;
      this.y += this.vel * frameScale;

      if (this.type === 'glider') {
        const W = global.DBS.CONFIG.WIDTH;
        this.swayPhase += dt * this.swaySpeed;
        this.x = this.baseX + Math.sin(this.swayPhase) * this.swayAmp;
        this.x = Math.max(32, Math.min(W - 32, this.x));
      }
    }

    offscreen() {
      return this.y > global.DBS.CONFIG.HEIGHT + this.size;
    }

    /**
     * Exact original hitbox distance formula from DropBear.js
     * (Glider Drop Bears use a slightly more forgiving torso radius so wingtips don't unfairly clip!)
     */
    hits(player) {
      const dx = this.x - player.x;
      const dy = this.y - (player.y + 50);
      const dist = Math.hypot(dx, dy);
      const bearRadius = this.type === 'glider' ? this.size / 6.2 : this.size / 5;
      const radius = bearRadius + player.size / 5;
      return dist < radius;
    }

    /**
     * Checks if a bear passed dangerously close to the player without hitting!
     */
    isCloseCall(player) {
      if (this.closeCallAwarded) return false;
      const dx = Math.abs(this.x - player.x);
      const dy = Math.abs(this.y - (player.y + 30));
      const hitRadius = this.size / 5 + player.size / 5;
      if (dy < 45 && dx > hitRadius && dx < hitRadius + 46) {
        this.closeCallAwarded = true;
        return true;
      }
      return false;
    }

    passes(player) {
      if (!this.passed && this.y > player.y + 15) {
        this.passed = true;
        return true;
      }
      return false;
    }

    display(ctx, assets) {
      const f = this.mode.features;
      const backdropImg = assets.get('backdrop');

      let bearImg;
      if (this.type === 'glider') {
        bearImg = assets.getAnimFrame('runnerFlyBear', this.animTimer, 10) || assets.get('bear');
      } else if (this.type === 'alpha') {
        bearImg = assets.getAnimFrame('bearAlpha', this.animTimer, 9) || assets.get('bear');
      } else if (f.animatedSprites) {
        bearImg = assets.getAnimFrame('bearAnimated', this.animTimer, 8) || assets.get('bear');
      } else {
        bearImg = assets.get('bear');
      }

      const drawX = Math.round(this.x);
      const drawY = Math.round(this.y);
      const half = this.size / 2;

      ctx.save();
      ctx.translate(drawX, drawY);

      // Dynamic tilt & wing/claw flutter in enhanced modes
      if (f.animatedSprites) {
        if (this.type === 'glider') {
          ctx.rotate(Math.cos(this.swayPhase) * 0.22);
        } else {
          const wobble = Math.sin(this.animTimer * 15) * 0.05;
          ctx.rotate(wobble);
        }
        const stretch = 1 + Math.sin(this.animTimer * 18) * 0.04;
        ctx.scale(2 - stretch, stretch);
      }

      // Draw iconic jittering backdropv6.png aura behind the bear
      // PC/Mac/Tablets (HIGH) keep full vibrant hue-shifted ctx.filter; Mobile uses fast pure-alpha halos!
      const useFilters = !global.DBS.PERF || global.DBS.PERF.useCanvasFilters;
      if (backdropImg) {
        const jitterY = (Math.random() - 0.5) * 3.5;
        const progress = Math.max(0, Math.min(1, (this.y + 100) / 760));
        ctx.save();

        if (useFilters) {
          if (this.type === 'glider') {
            ctx.filter = 'hue-rotate(190deg) saturate(1.8) brightness(1.1)';
            ctx.globalAlpha = 0.65 + progress * 0.35;
          } else if (this.type === 'alpha') {
            ctx.filter = 'hue-rotate(-15deg) saturate(2.4) brightness(1.25)';
            ctx.globalAlpha = 0.8 + progress * 0.2;
            const auraScale = 1.08 + Math.sin(this.animTimer * 20) * 0.04;
            ctx.scale(auraScale, auraScale);
          } else {
            const hueShift = Math.round((1 - progress) * 75);
            ctx.filter = `hue-rotate(${hueShift}deg) saturate(${0.85 + progress * 0.8})`;
            ctx.globalAlpha = 0.65 + progress * 0.35;
          }
        } else {
          if (this.type === 'glider') {
            ctx.fillStyle = `rgba(64, 214, 255, ${(0.22 + progress * 0.2).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(0, jitterY, half * 0.92, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.60 + progress * 0.32;
          } else if (this.type === 'alpha') {
            const auraScale = 1.08 + Math.sin(this.animTimer * 20) * 0.04;
            ctx.scale(auraScale, auraScale);
            ctx.fillStyle = `rgba(255, 48, 28, ${(0.32 + progress * 0.24).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(0, jitterY, half * 0.96, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.85 + progress * 0.15;
          } else {
            ctx.globalAlpha = 0.58 + progress * 0.42;
          }
        }

        ctx.drawImage(backdropImg, -half, -half + jitterY, this.size, this.size);
        ctx.restore();
      }

      // Draw the Drop Bear sprite
      if (bearImg) {
        ctx.save();
        if (this.type === 'alpha' && !assets.get('bearAlpha')) {
          if (useFilters) {
            ctx.filter = 'contrast(1.45) brightness(0.72) sepia(0.35) hue-rotate(-35deg) saturate(2.2)';
            ctx.drawImage(bearImg, -half, -half, this.size, this.size);
          } else {
            ctx.drawImage(bearImg, -half, -half, this.size, this.size);
            ctx.fillStyle = 'rgba(210, 28, 18, 0.24)';
            ctx.beginPath();
            ctx.arc(0, 0, half * 0.72, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (this.type === 'glider') {
          // Flip upgraded 3/4-profile Winged Drop Bear to face its glide direction!
          if (Math.cos(this.swayPhase) > 0) ctx.scale(-1, 1);
          const gw = this.size * 1.15;
          const gh = this.size * 0.88;
          ctx.drawImage(bearImg, -gw / 2, -gh / 2, gw, gh);
        } else {
          ctx.drawImage(bearImg, -half, -half, this.size, this.size);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = '#888888';
        ctx.fillRect(-half * 0.6, -half * 0.6, this.size * 0.6, this.size * 0.6);
      }

      // Fiery eye glint for Alpha Drop Bears
      if (this.type === 'alpha' && !assets.get('bearAlpha')) {
        ctx.fillStyle = '#ffe033';
        ctx.fillRect(-Math.round(this.size * 0.14), Math.round(this.size * 0.06), 7, 5);
        ctx.fillRect(Math.round(this.size * 0.07), Math.round(this.size * 0.06), 7, 5);
      }

      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.DropBear = DropBear;
})(window);
