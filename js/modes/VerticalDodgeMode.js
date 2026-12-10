/**
 * DROP BEAR SCARE 2.0 - Vertical Dodge Mode Controller
 * Powers:
 *  - CLASSIC (100% faithful to the original QUT arcade game)
 *  - OUTBACK OVERDRIVE (streamlined Evolution + Blitz + Nightmare fusion:
 *    progressive Day->Dusk->Night->Blood Moon stages, 3 lives, double-tap
 *    mini-dash, Vegemite Shields, Glider/Alpha bears, and night torchlight)
 */
(function (global) {
  'use strict';

  class VerticalDodgeMode extends global.DBS.BaseMode {
    constructor(game, modeConfig) {
      super(game, modeConfig);
      this.player = null;
      this.bears = [];
      this.pickups = [];
      this.pickupTimer = 9;
      this.closeCallStreak = 0;
    }

    shouldShowTouchControls() {
      // Classic & Overdrive use direct screen touch gestures (Hold Left / Hold Right, fast 2x-tap Dash, Swipe Up Summon) — ZERO on-screen pads!
      return false;
    }

    reset() {
      super.reset();
      this.player = new global.DBS.Player(this.mode);
      this.bears.length = 0;
      this.pickups.length = 0;
      this.pickupTimer = 7.5 + Math.random() * 4;
      this.closeCallStreak = 0;

      if (this.mode.features.progressiveBg) {
        const st = this.getCurrentStage();
        this.game.effects.showBanner(this.mode.name, st.name, 1.9);
      }
    }

    update(dt, input) {
      const f = this.mode.features;
      const frameScale = dt * 60;
      const audio = this.game.audio;
      const effects = this.game.effects;

      // Crossfade progression background
      if (this.stageFade < 1) {
        this.stageFade = Math.min(1, this.stageFade + dt * 0.55);
      }

      // Progressive stage escalation (Daylight -> Dusk -> Moonlit Bush -> Blood Moon)
      if (f.progressiveBg) {
        const targetStage = this.computeStageIndex(this.score, f.startStageIndex || 0);
        if (targetStage !== this.stageIndex) {
          this.prevStageIndex = this.stageIndex;
          this.stageIndex = targetStage;
          this.stageFade = 0;
          const st = this.getCurrentStage();
          audio.playTone('stageUp');
          effects.showBanner('STAGE UP!', st.name, 2.5);
          if (st.musicKey && st.musicKey !== audio.currentTrackKey) {
            audio.playMusic(st.musicKey);
          }
        }
      }

      // Player movement, double-tap mini-dash, & stand-still summon
      this.player.update(dt, input, audio, effects, (gained) => {
        this.score += gained;
      });

      // Spawn Drop Bears (dt-normalized faithful spawn curve)
      const increase = this.score / (f.spawnRampDivisor || 2500);
      const perTickProb = Math.min(0.11, (f.spawnBase || 0.02) + increase);
      const spawnProb = 1 - Math.pow(1 - perTickProb, frameScale);

      if (Math.random() < spawnProb) {
        const bearType = this._pickBearType();
        const bear = new global.DBS.DropBear(this.score, this.mode, bearType);
        this.bears.push(bear);
        audio.playSfx('rustle', { volume: bearType === 'alpha' ? 0.24 : 0.14 });
        if (f.telegraph) {
          effects.spawnTelegraph(bear.x, bearType === 'alpha');
        }
      }

      // Vegemite Shield pickups (Outback Overdrive)
      if (f.pickups) {
        this.pickupTimer -= dt;
        if (this.pickupTimer <= 0) {
          this.pickups.push(new global.DBS.Pickup('shield'));
          this.pickupTimer = 11 + Math.random() * 6;
        }
      }

      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const p = this.pickups[i];
        p.update(dt);
        if (p.hits(this.player)) {
          this.player.grantShield(12);
          this.score += 5;
          audio.playTone('shield');
          this.game.input.vibrate(45, 0.3);
          effects.spawnBurst(p.x, p.y, '#ffd22b', 16);
          effects.addPopup(p.x, p.y - 12, 'VEGEMITE SHIELD!', '#ffd22b', 11);
          this.pickups.splice(i, 1);
        } else if (p.offscreen()) {
          this.pickups.splice(i, 1);
        }
      }

      // Drop Bear collision, close-calls, and passes
      for (let i = this.bears.length - 1; i >= 0; i--) {
        const b = this.bears[i];
        b.update(dt);

        if (b.offscreen()) {
          this.bears.splice(i, 1);
          continue;
        }

        if (b.hits(this.player)) {
          const outcome = this.player.takeHit();
          if (outcome === 'shield') {
            audio.playTone('shieldBreak');
            this.game.input.vibrate(95, 0.55);
            effects.triggerShake(8, 0.22);
            effects.triggerFlash('#ffd22b', 0.35);
            effects.spawnBurst(b.x, b.y, '#ffd22b', 18);
            effects.addPopup(this.player.x, this.player.y - 50, 'REPELLED!', '#ffd22b', 13);
            this.bears.splice(i, 1);
            continue;
          } else if (outcome === 'hurt') {
            audio.playSfx('roar', { volume: 0.5 });
            this.game.input.vibrate(140, 0.7);
            effects.triggerShake(11, 0.28);
            effects.triggerFlash('#ff3b3b', 0.45);
            effects.spawnBurst(this.player.x, this.player.y, '#ff3b3b', 18);
            effects.addPopup(this.player.x, this.player.y - 50, 'OUCH!', '#ff5555', 14);
            this.closeCallStreak = 0;
            this.bears.splice(i, 1);
            continue;
          } else if (outcome === 'dead') {
            this.game.triggerGameOver();
            return;
          }
        }

        if (f.closeCallBonus && b.isCloseCall(this.player)) {
          this.closeCallStreak++;
          const bonus = Math.min(5, 1 + Math.floor(this.closeCallStreak / 2));
          this.score += bonus;
          audio.playTone('closeCall');
          this.game.input.vibrate(25, 0.2);
          effects.addPopup(this.player.x, this.player.y - 52, `CLOSE! +${bonus}`, '#42e66a', 11);
        }

        if (b.passes(this.player)) {
          this.score += 1 * (f.scoreMultiplier || 1);
        }
      }

      effects.update(dt, this.getCurrentStage(), f.particles);
    }

    _pickBearType() {
      if (!this.mode.features.specialBears) return 'standard';
      // Introduce Gliders after score 12, Alphas after score 30 for smooth difficulty onboarding
      const r = Math.random();
      const alphaChance = this.score >= 30 ? Math.min(0.24, 0.08 + (this.score - 30) / 850) : 0;
      const gliderChance = this.score >= 12 ? Math.min(0.26, 0.12 + (this.score - 12) / 1000) : 0;
      if (r < alphaChance) return 'alpha';
      if (r < alphaChance + gliderChance) return 'glider';
      return 'standard';
    }

    renderWorld(ctx, frozen) {
      const f = this.mode.features;
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const stage = this.getCurrentStage();

      // 1. Background (with smooth progression crossfade)
      if (f.progressiveBg && this.stageFade < 1) {
        this.game.drawStageBackground(ctx, this.prevStageIndex, 1);
        this.game.drawStageBackground(ctx, this.stageIndex, this.stageFade);
      } else {
        this.game.drawStageBackground(ctx, this.stageIndex, 1);
      }

      // 2. Ambient drifting leaves / embers
      if (f.particles) {
        this.game.effects.drawAmbient(ctx, stage);
      }

      // 3. Original glowing warning sign eyes
      this.game.drawSignEyes(ctx, this.score, stage);

      // 4. Treetop telegraphs
      if (f.telegraph && !frozen) {
        this.game.effects.drawTelegraphs(ctx);
      }

      // 5. Pickups
      for (let i = 0; i < this.pickups.length; i++) {
        this.pickups[i].display(ctx, this.game.assets);
      }

      // 6. Player
      if (this.player) {
        this.player.display(ctx, this.game.assets);
      }

      // 7. Drop Bears
      for (let i = 0; i < this.bears.length; i++) {
        this.bears[i].display(ctx, this.game.assets);
      }

      // 8. Dynamic Nightmare Torchlight Mask (activates smoothly in Moonlit Bush / Blood Moon!)
      if (f.darknessMask && this.player) {
        const prevDark = (this.cfg.STAGES[this.prevStageIndex] || {}).darkness || 0;
        const currDark = stage.darkness || 0;
        const darkness = prevDark + (currDark - prevDark) * this.stageFade;
        if (darkness > 0.02) {
          ctx.save();
          const grad = ctx.createRadialGradient(
            this.player.x,
            this.player.y - 30,
            95,
            this.player.x,
            this.player.y - 30,
            430
          );
          grad.addColorStop(0, 'rgba(6, 4, 18, 0.0)');
          grad.addColorStop(0.55, `rgba(6, 4, 18, ${(darkness * 0.65).toFixed(3)})`);
          grad.addColorStop(1, `rgba(4, 2, 14, ${Math.min(0.84, darkness * 1.25).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }

      // 9. Foreground particles, floating popups, stage banners
      this.game.effects.drawForeground(ctx);
    }

    renderHud(ctx) {
      const W = this.cfg.WIDTH;
      const f = this.mode.features;
      const stage = this.getCurrentStage();
      const scoreVal = this.getDisplayScore();

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.fillRect(0, 0, W, 50);

      // Score (classic color hue progression)
      const hue = Math.max(0, 110 - this.score);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '20px "PressStart2P", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(`SCORE: ${scoreVal}`, 16, 27);
      ctx.fillStyle = `hsl(${hue}, 100%, 58%)`;
      ctx.fillText(`SCORE: ${scoreVal}`, 14, 25);

      // Mode & Stage / Best on right
      ctx.textAlign = 'right';
      ctx.font = '10px "PressStart2P", monospace';
      ctx.fillStyle = this.mode.accent;
      ctx.fillText(this.mode.name, W - 14, 18);

      ctx.fillStyle = '#e6efe4';
      const rightSub = f.progressiveBg
        ? stage.name
        : `BEST: ${Math.max(scoreVal, this.game.getBestScore(this.mode.id))}`;
      ctx.fillText(rightSub, W - 14, 36);

      // Lives / Hearts (Outback Overdrive)
      if (this.player && this.player.maxLives > 1) {
        for (let i = 0; i < this.player.maxLives; i++) {
          const hx = 16 + i * 26;
          const hy = 58;
          ctx.fillStyle = i < this.player.lives ? '#ff3b3b' : 'rgba(255,255,255,0.22)';
          ctx.fillRect(hx + 2, hy, 5, 5);
          ctx.fillRect(hx + 11, hy, 5, 5);
          ctx.fillRect(hx, hy + 4, 18, 6);
          ctx.fillRect(hx + 3, hy + 10, 12, 4);
          ctx.fillRect(hx + 6, hy + 14, 6, 3);
        }
      }

      // Vegemite Shield bar when active
      if (this.player && this.player.shieldActive) {
        const sw = 128;
        const sx = W / 2 - sw / 2;
        const sy = 58;
        const ratio = Math.max(0, Math.min(1, this.player.shieldTimer / 12));
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(sx, sy, sw, 10);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sx + 2, sy + 2, Math.round((sw - 4) * ratio), 6);
        ctx.textAlign = 'center';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('VEGEMITE SHIELD', W / 2, sy + 22);
      }

      // Summoning callout
      if (this.player && this.player.isSummoning) {
        ctx.textAlign = 'center';
        ctx.font = '10px "PressStart2P", monospace';
        const charged = f.particles && this.player.summonHoldTime >= 1.2;
        ctx.fillStyle = charged ? '#ffd22b' : '#5cff6d';
        ctx.fillText(charged ? 'SUPER SUMMON!!' : '+ SUMMONING +', this.player.x, this.player.y - 58);
      }

      ctx.restore();
    }
  }

  global.DBS.ModeRegistry.VerticalDodgeMode = VerticalDodgeMode;
})(window);
