/**
 * DROP BEAR SCARE 2.0 - Collectible Pickups (Outback Blitz & Nightmare)
 * Classic Aussie lore: Vegemite behind the ears repels Drop Bears!
 * Renders custom Nano Banana sprite `assets/pickup_shield.png` if present,
 * or falls back to a crisp pixel-art canvas Vegemite Jar icon.
 */
(function (global) {
  'use strict';

  class Pickup {
    constructor(kind) {
      const W = global.DBS.CONFIG.WIDTH;
      this.kind = kind || 'shield'; // 'shield' | 'bonus'
      this.x = 55 + Math.random() * (W - 110);
      this.y = -48;
      this.size = 46;
      this.vel = 4.2 + Math.random() * 1.4;
      this.phase = Math.random() * Math.PI * 2;
      this.collected = false;
    }

    update(dt) {
      const frameScale = dt * 60;
      this.phase += dt * 5;
      this.y += this.vel * frameScale;
    }

    offscreen() {
      return this.y > global.DBS.CONFIG.HEIGHT + 60;
    }

    hits(player) {
      const d = Math.hypot(this.x - player.x, this.y - player.y);
      return d < 52;
    }

    display(ctx, assets) {
      const drawX = Math.round(this.x);
      const drawY = Math.round(this.y + Math.sin(this.phase) * 5);
      const customImg = assets.get('pickupShield');

      ctx.save();
      ctx.translate(drawX, drawY);

      // Golden beacon glow
      const pulse = 0.5 + 0.5 * Math.sin(this.phase * 1.5);
      ctx.fillStyle = this.kind === 'shield'
        ? `rgba(255, 210, 43, ${0.22 + pulse * 0.2})`
        : `rgba(66, 230, 106, ${0.22 + pulse * 0.2})`;
      ctx.beginPath();
      ctx.arc(0, 0, 28 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      if (customImg && this.kind === 'shield') {
        ctx.drawImage(customImg, -this.size / 2, -this.size / 2, this.size, this.size);
      } else {
        // Crisp retro pixel-art Vegemite Shield Jar fallback
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(-16, -20, 32, 40); // outer gold glow outline
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(-13, -12, 26, 29); // dark jar body
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(-11, -18, 22, 6);  // yellow lid
        ctx.fillStyle = '#e52521';
        ctx.fillRect(-11, -5, 22, 14);  // red diamond label band
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(-7, -2, 14, 8);    // inner yellow shield badge
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(-3, 0, 6, 4);      // 'V' emblem pixel
      }

      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.Pickup = Pickup;
})(window);
