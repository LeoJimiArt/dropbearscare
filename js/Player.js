/**
 * DROP BEAR SCARE 2.0 - Player Entity (Vertical Modes)
 * Faithful to original Player.js, enhanced with delta-time physics,
 * smooth procedural run animation, and Double-Tap Mini-Dash (Outback Overdrive).
 */
(function (global) {
  'use strict';

  class Player {
    constructor(mode) {
      const cfg = global.DBS.CONFIG;
      this.mode = mode;
      this.x = cfg.WIDTH / 2;
      this.y = cfg.PLAYER.startY;
      this.size = cfg.PLAYER.size;
      this.minX = cfg.PLAYER.minX;
      this.maxX = cfg.PLAYER.maxX;

      this.facing = 0; // -1 left, 0 idle, 1 right
      this.lastHorizontalFacing = 1;
      this.isMoving = false;
      this.isSummoning = false;
      this.summonHoldTime = 0;
      this.summonSparkTimer = 0;

      this.moveSoundCooldown = 0;
      this.animTimer = 0;
      this.renderJitterX = 0;

      // Survival mechanics
      this.lives = mode.features.lives || 1;
      this.maxLives = this.lives;
      this.invulnTimer = 0;
      this.shieldActive = false;
      this.shieldTimer = 0;

      // Double-Tap Mini-Dash (replaces dedicated dash button)
      this.miniDashTimer = 0;
      this.miniDashCooldown = 0;
      this.miniDashDir = 1;
      this.afterimages = [];
    }

    update(dt, input, audio, effects, onScoreAdd) {
      const cfg = global.DBS.CONFIG.PLAYER;
      const f = this.mode.features;
      const frameScale = dt * 60;

      this.animTimer += dt;
      this.renderJitterX = 0;

      if (this.moveSoundCooldown > 0) this.moveSoundCooldown -= dt;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.miniDashCooldown > 0) this.miniDashCooldown = Math.max(0, this.miniDashCooldown - dt);

      if (this.shieldTimer > 0) {
        this.shieldTimer -= dt;
        if (this.shieldTimer <= 0) this.shieldActive = false;
      }

      // Fade mini-dash afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= dt * 5.2;
        if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
      }

      // Trigger Mini-Dash (Outback Overdrive only — Classic stays 100% pure!)
      const dashTriggerDir =
        input.miniDashDir !== 0
          ? input.miniDashDir
          : input.dashPressed
          ? Math.abs(input.moveX) > 0.12
            ? Math.sign(input.moveX)
            : this.lastHorizontalFacing || 1
          : 0;
      if (
        f.miniDash &&
        dashTriggerDir !== 0 &&
        this.miniDashCooldown <= 0 &&
        this.miniDashTimer <= 0
      ) {
        this.miniDashDir = dashTriggerDir;
        this.lastHorizontalFacing = dashTriggerDir;
        this.miniDashTimer = cfg.miniDashDuration;
        this.miniDashCooldown = cfg.miniDashCooldown;
        audio.playTone('dash');
        if (effects) effects.spawnDashTrail(this.x, this.y, this.miniDashDir);
      }

      // Determine horizontal movement
      let moveAxis = input.moveX;
      if (moveAxis === 0 && input.dragTargetX != null) {
        const diff = input.dragTargetX - this.x;
        if (Math.abs(diff) > 8) {
          moveAxis = Math.max(-1, Math.min(1, diff / 42));
        }
      }

      this.isMoving = Math.abs(moveAxis) > 0.08;
      if (moveAxis < -0.08) {
        this.facing = -1;
        this.lastHorizontalFacing = -1;
      } else if (moveAxis > 0.08) {
        this.facing = 1;
        this.lastHorizontalFacing = 1;
      } else {
        this.facing = 0;
      }

      const baseSpeed = f.classicMovement ? cfg.classicSpeedPerFrame : cfg.enhancedSpeedPerFrame;

      if (this.miniDashTimer > 0) {
        this.miniDashTimer = Math.max(0, this.miniDashTimer - dt);
        this.afterimages.push({ x: this.x, y: this.y, facing: this.miniDashDir, alpha: 0.55 });
        this.x += this.miniDashDir * baseSpeed * cfg.miniDashSpeedMultiplier * frameScale;
        this.isMoving = true;
        this.facing = this.miniDashDir;
      } else if (this.isMoving) {
        this.x += moveAxis * baseSpeed * frameScale;
        if (this.moveSoundCooldown <= 0 && Math.random() < 0.35) {
          const rate = f.animatedSprites ? 0.92 + Math.random() * 0.16 : 1.0;
          audio.playSfx('move', { rate: rate });
          this.moveSoundCooldown = 0.11;
        }
      }

      // Summon bonus points while standing still (original arcade core mechanic!)
      if (input.summon && !this.isMoving && this.miniDashTimer <= 0) {
        this.isSummoning = true;
        this.summonHoldTime += dt;

        let summonMult = f.scoreMultiplier || 1;
        const superCharged = f.particles && this.summonHoldTime >= 1.2;
        if (superCharged) summonMult *= 1.65;

        const gained = cfg.summonScorePerFrame * frameScale * summonMult;
        onScoreAdd(gained);

        this.renderJitterX = (Math.random() - 0.5) * 4.5;

        if (f.particles && effects) {
          this.summonSparkTimer -= dt;
          if (this.summonSparkTimer <= 0) {
            effects.spawnSummonSpark(this.x, this.y, superCharged);
            this.summonSparkTimer = superCharged ? 0.04 : 0.08;
          }
        }
      } else {
        this.isSummoning = false;
        this.summonHoldTime = 0;
      }

      if (this.x < this.minX) this.x = this.minX;
      if (this.x > this.maxX) this.x = this.maxX;
    }

    grantShield(duration) {
      this.shieldActive = true;
      this.shieldTimer = duration || 12;
    }

    takeHit() {
      if (this.invulnTimer > 0 || this.miniDashTimer > 0) {
        return 'ignored';
      }
      if (this.shieldActive) {
        this.shieldActive = false;
        this.shieldTimer = 0;
        this.invulnTimer = 1.25;
        return 'shield';
      }
      this.lives -= 1;
      if (this.lives > 0) {
        this.invulnTimer = 1.5;
        return 'hurt';
      }
      return 'dead';
    }

    display(ctx, assets) {
      const f = this.mode.features;

      // Draw crisp mini-dash afterimages (golden ctx.filter on HIGH/PC/Tablet; pure-alpha on Mobile!)
      const useFilters = !global.DBS.PERF || global.DBS.PERF.useCanvasFilters;
      if (this.afterimages.length > 0) {
        for (let i = 0; i < this.afterimages.length; i++) {
          const g = this.afterimages[i];
          const ghostSprite = g.facing < 0 ? assets.get('playerLeft') : assets.get('playerRight');
          if (!ghostSprite) continue;
          ctx.save();
          if (useFilters) {
            ctx.globalAlpha = g.alpha * 0.65;
            ctx.filter = 'hue-rotate(35deg) saturate(1.8) brightness(1.3)';
          } else {
            ctx.globalAlpha = g.alpha * 0.52;
          }
          ctx.drawImage(
            ghostSprite,
            Math.round(g.x - this.size / 2),
            Math.round(g.y - this.size / 2),
            this.size,
            this.size
          );
          ctx.restore();
        }
      }

      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
        return;
      }

      let sprite = null;
      if (this.isSummoning) {
        sprite = assets.getAnimFrame('playerSummon', this.animTimer, 8, 'playerUp');
      } else if (this.facing < 0) {
        sprite = assets.getAnimFrame('playerLeft', this.animTimer, 10, 'playerLeft');
      } else if (this.facing > 0) {
        sprite = assets.getAnimFrame('playerRight', this.animTimer, 10, 'playerRight');
      } else {
        sprite = assets.getAnimFrame('playerIdle', this.animTimer, 4, 'playerIdle');
      }

      ctx.save();
      const drawX = Math.round(this.x + this.renderJitterX);
      const drawY = Math.round(this.y);

      if (f.animatedSprites) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(drawX, this.y + this.size * 0.45, this.size * 0.28, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.shieldActive) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTimer * 8);
        ctx.save();
        ctx.strokeStyle =
          this.shieldTimer < 2.5 && Math.floor(this.animTimer * 10) % 2 === 0
            ? '#ff5522'
            : '#ffd22b';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65 + pulse * 0.3;
        ctx.beginPath();
        ctx.arc(drawX, drawY, this.size * 0.56 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 210, 43, 0.14)';
        ctx.fill();
        ctx.restore();
      }

      if (this.isSummoning && f.particles) {
        const superCharged = this.summonHoldTime >= 1.2;
        const pulse = 0.5 + 0.5 * Math.sin(this.animTimer * 14);
        ctx.save();
        ctx.strokeStyle = superCharged ? '#ffd22b' : '#5cff6d';
        ctx.lineWidth = superCharged ? 3 : 2;
        ctx.globalAlpha = 0.45 + pulse * 0.35;
        ctx.beginPath();
        ctx.arc(drawX, drawY, this.size * (0.46 + pulse * 0.08), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.translate(drawX, drawY);
      if (f.animatedSprites) {
        if (this.miniDashTimer > 0) {
          ctx.rotate(this.miniDashDir * 0.24);
          ctx.scale(1.14, 0.9);
        } else if (this.isMoving) {
          const stride = Math.sin(this.animTimer * 22);
          ctx.translate(0, -Math.abs(stride) * 5);
          ctx.rotate(this.facing * 0.07 + stride * 0.03);
        } else if (this.isSummoning) {
          const bounce = Math.sin(this.animTimer * 18) * 0.04;
          ctx.scale(1 - bounce, 1 + bounce);
        } else {
          const breath = Math.sin(this.animTimer * 3.5) * 0.025;
          ctx.scale(1 + breath, 1 - breath);
        }
      }

      if (sprite) {
        ctx.drawImage(sprite, -this.size / 2, -this.size / 2, this.size, this.size);
      } else {
        ctx.fillStyle = '#111111';
        ctx.fillRect(-20, -40, 40, 80);
      }

      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.Player = Player;
})(window);
