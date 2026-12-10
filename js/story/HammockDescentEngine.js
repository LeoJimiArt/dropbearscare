/**
 * DROP BEAR SCARE 2.0 - Level 2 Finale: CANOPY HAMMOCK PARAGLIDE DESCENT!
 *
 * A bespoke, AAA Nintendo-style vertical sky-gliding set-piece!
 * After leaping into the Outback Canvas Hammock at the Summit Lookout Pier of
 * `1-2: Kookaburra Canopy`, you float 600 meters down through blue skies,
 * billowing cloud banks, and towering gum treetops to touch down at the
 * Red-Dirt Gorge clearing — all while evading chasing sky-diving Drop Bears
 * and swooping winged flankers!
 *
 * Controls (Keyboard, Phone Touch & Gamepad):
 *  - Left / Right         : Smooth banking glide with canvas hammock tilt
 *  - Double-Tap L / R     : Gust-Dodge Mini-Dash (brief i-frames!)
 *  - Hold Up / Space      : Spread Hammock (slow brake & extra float!)
 *  - Hold Down            : Tuck Hammock (fast aerodynamic dive to outrun chasers!)
 */
(function (global) {
  'use strict';

  class HammockDescentEngine {
    constructor(game, carryState, callbacks) {
      this.game = game;
      this.callbacks = callbacks || {};
      this.cfg = global.DBS.CONFIG;

      this.totalAltitude = 600;
      this.altitude = 600;
      this.animTime = 0;
      this.touchdownTimer = 0;
      this.finished = false;
      this.hitStopTimer = 0;

      // Carry over lives, coins, shield, stomps & stars seamlessly from Level 1-2!
      const st = carryState || {};
      this.fromPier = !!st.fromPier;
      this.coinsCollected = st.coins || 0;
      this.bearsStomped = st.stomps || 0;
      this.closeCalls = 0;
      this.starsCollected = Array.isArray(st.stars) ? st.stars.slice() : [false, false, false];
      this.star3Spawned = this.starsCollected[2]; // only spawn Star #3 if not already grabbed

      this.player = {
        x: st.startScreenX != null ? st.startScreenX : this.cfg.WIDTH / 2,
        y: st.startScreenY != null ? st.startScreenY : 120, // starts at exact Summit Pier exit pixel when diving seamlessly!
        vx: 0,
        vy: 0,
        tilt: st.startTilt || 0,
        mode: 'glide', // 'brake' | 'glide' | 'tuck'
        lives: st.lives != null ? Math.min(st.maxLives || 3, st.lives + 1) : 3, // +1 Heart Second Wind for the Finale!
        maxLives: st.maxLives || 3,
        invulnTimer: 1.0,
        shieldActive: !!st.shieldActive,
        shieldTimer: st.shieldTimer || 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashDir: 1,
        afterimages: []
      };

      this.chasers = [];       // Sky-diving Drop Bears chasing from above + Winged flankers!
      this.telegraphs = [];    // Top/Side incoming `!` danger indicators
      this.launchedBears = []; // Bears blasted away by Golden Gust Rings!
      this.coins = [];
      this.gustRings = [];
      this.starItem = null;
      this.shieldItem = null;
      this.shockwaves = [];
      this.clouds = [];
      this.windLines = [];
      this.leaves = [];

      this.chaserTimer = 1.25;
      this.swooperTimer = 3.2;
      this.coinPatternTimer = 0.8;
      this.ringTimer = 4.6;
      this.shieldSpawned = false;

      // Populate multi-depth parallax clouds & sky wind streaks
      for (let i = 0; i < 12; i++) {
        this.clouds.push({
          x: (i * 97 + 30) % (this.cfg.WIDTH + 80) - 40,
          y: (i * 83) % this.cfg.HEIGHT,
          w: 76 + (i % 4) * 32,
          h: 26 + (i % 3) * 10,
          depth: i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.95 : 1.45
        });
      }
      for (let i = 0; i < 18; i++) {
        this.windLines.push({
          x: (i * 67 + 19) % this.cfg.WIDTH,
          y: (i * 49) % this.cfg.HEIGHT,
          len: 24 + (i % 3) * 16,
          speed: 240 + (i % 4) * 75
        });
      }
      for (let i = 0; i < 14; i++) {
        this.leaves.push({
          x: (i * 83) % this.cfg.WIDTH,
          y: (i * 61) % this.cfg.HEIGHT,
          phase: i * 0.8,
          size: 6 + (i % 3) * 2
        });
      }
    }

    update(dt, input) {
      this.animTime += dt;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        this.game.effects.update(dt * 0.25, this.cfg.STAGES[0], true);
        return;
      }

      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const p = this.player;
      const audio = this.game.audio;
      const effects = this.game.effects;

      // ==================== TOUCHDOWN FINALE ANIMATION (0m reached!) ====================
      if (this.altitude <= 0) {
        this.touchdownTimer += dt;
        const groundY = H - 102;
        p.vx *= Math.pow(0.08, dt);
        p.x += p.vx * dt;
        p.tilt += (0 - p.tilt) * Math.min(1, dt * 8);
        p.y += (groundY - p.y) * Math.min(1, dt * 5.2);

        for (let i = this.launchedBears.length - 1; i >= 0; i--) {
          const lb = this.launchedBears[i];
          lb.x += lb.vx * dt;
          lb.y += lb.vy * dt;
          lb.rot += lb.vrot * dt;
          lb.timer -= dt;
          if (lb.timer <= 0) this.launchedBears.splice(i, 1);
        }

        effects.update(dt, this.cfg.STAGES[0], true);
        if (!this.finished && this.touchdownTimer >= 1.25) {
          this.finished = true;
          if (this.callbacks.onDescentComplete) {
            this.callbacks.onDescentComplete({
              stars: this.starsCollected.slice(),
              coins: this.coinsCollected,
              stomps: this.bearsStomped,
              closeCalls: this.closeCalls
            });
          }
        }
        return;
      }

      // Timers
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      // Story Mode Vegemite Shield persists until it blocks a real hit (no silent expiration!)

      // Paraglider Trim Mode: Spread (Brake), Normal Glide, or Streamlined Tuck (Fast Dive!)
      if (input.duckHeld) {
        p.mode = 'tuck';
      } else if (input.jumpHeld || input.upHeld) {
        p.mode = 'brake';
      } else {
        p.mode = 'glide';
      }

      const descentRate = p.mode === 'tuck' ? 39 : p.mode === 'brake' ? 16 : 25;
      const worldRisePx = descentRate * 10.5 * dt; // How fast sky objects rush UP past us!

      this.altitude = Math.max(0, this.altitude - descentRate * dt);

      // Trigger celebratory Touchdown right as we hit 0m!
      if (this.altitude <= 0) {
        // Scatter any remaining chasing bears skyward!
        for (let i = 0; i < this.chasers.length; i++) {
          const ch = this.chasers[i];
          this.launchedBears.push({
            x: ch.x,
            y: ch.y,
            vx: (ch.x < W / 2 ? -1 : 1) * 260,
            vy: -380,
            rot: 0,
            vrot: 12,
            timer: 1.0,
            isFly: ch.kind === 'swooper'
          });
        }
        this.chasers.length = 0;
        this.telegraphs.length = 0;
        audio.playSfx('star');
        effects.spawnBurst(p.x, H - 140, '#ffd22b', 28);
        effects.spawnBurst(p.x, H - 140, '#42e66a', 20);
        effects.showBanner('TOUCHDOWN!', 'RED-DIRT GORGE REACHED!', 1.5);
        return;
      }

      // One-Button [SHIFT/X] or Double-Tap Gust-Dodge Mini-Dash!
      const gustDashDir =
        input.miniDashDir !== 0
          ? input.miniDashDir
          : input.dashPressed
          ? Math.abs(input.moveX) > 0.12
            ? Math.sign(input.moveX)
            : p.vx < -10
            ? -1
            : 1
          : 0;
      if (gustDashDir !== 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
        p.dashDir = gustDashDir;
        p.dashTimer = 0.15;
        p.dashCooldown = 0.55;
        audio.playSfx('dash');
        effects.spawnDashTrail(p.x, p.y, p.dashDir);
      }

      // Smooth Banking Horizontal Flight + Touch Drag Support
      const maxVx = 345;
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.vx = p.dashDir * 640;
        p.afterimages.push({ x: p.x, y: p.y, tilt: p.tilt, alpha: 0.65 });
      } else if (input.dragTargetX !== null) {
        const diff = input.dragTargetX - p.x;
        p.vx = Math.max(-maxVx, Math.min(maxVx, diff * 7.5));
      } else {
        const axis = input.moveX;
        if (Math.abs(axis) > 0.08) {
          const targetVx = axis * maxVx;
          p.vx += (targetVx - p.vx) * Math.min(1, dt * 11);
        } else {
          p.vx *= Math.pow(0.015, dt);
          if (Math.abs(p.vx) < 6) p.vx = 0;
        }
      }

      p.x += p.vx * dt;
      if (p.x < 46) {
        p.x = 46;
        p.vx = 0;
      } else if (p.x > W - 46) {
        p.x = W - 46;
        p.vx = 0;
      }

      // Smoothly position player Y based on Brake / Glide / Tuck trim!
      const targetY = p.mode === 'tuck' ? 492 : p.mode === 'brake' ? 392 : 442;
      p.y += (targetY - p.y) * Math.min(1, dt * 5.2);

      // Expressive Hammock Bank Tilt!
      const targetTilt = Math.max(-0.34, Math.min(0.34, p.vx / 920));
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);

      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5;
        p.afterimages[i].y -= worldRisePx * 0.7;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }

      // Animate rushing clouds, wind lines & fluttering canopy leaves
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.y -= worldRisePx * c.depth;
        if (c.y < -60) {
          c.y = H + 50;
          c.x = Math.random() * (W + 40) - 20;
        }
      }
      for (let i = 0; i < this.windLines.length; i++) {
        const wl = this.windLines[i];
        wl.y -= (wl.speed + (p.mode === 'tuck' ? 240 : 0)) * dt;
        if (wl.y < -50) {
          wl.y = H + 30;
          wl.x = Math.random() * W;
        }
      }
      for (let i = 0; i < this.leaves.length; i++) {
        const lf = this.leaves[i];
        lf.y -= worldRisePx * 0.9;
        lf.x += Math.sin(this.animTime * 3 + lf.phase) * 42 * dt;
        if (lf.y < -20) {
          lf.y = H + 20;
          lf.x = Math.random() * W;
        }
      }

      // Shockwaves & Launched Bears
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += 540 * dt;
        sw.alpha -= dt * 2.1;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.launchedBears.length - 1; i >= 0; i--) {
        const lb = this.launchedBears[i];
        lb.x += lb.vx * dt;
        lb.vy += 600 * dt;
        lb.y += lb.vy * dt;
        lb.rot += lb.vrot * dt;
        lb.timer -= dt;
        if (lb.timer <= 0) this.launchedBears.splice(i, 1);
      }

      // ==================== SPAWN CHASING DROP BEARS, COINS, RINGS & GUM STAR #3 ====================
      if (this.altitude > 38) {
        // 1. Chasing Sky-Diving Drop Bears from ABOVE!
        this.chaserTimer -= dt;
        if (this.chaserTimer <= 0) {
          const progress = 1 - this.altitude / this.totalAltitude;
          this.chaserTimer = Math.max(0.76, 1.38 - progress * 0.52) + Math.random() * 0.25;
          // Aim near the player's horizontal corridor so it feels like an active chase!
          const spawnX = Math.max(
            52,
            Math.min(W - 52, p.x + (Math.random() - 0.5) * 210)
          );
          this.telegraphs.push({
            kind: 'chaser',
            x: spawnX,
            y: 66,
            timer: 0.52,
            maxTimer: 0.52
          });
          audio.playSfx('rustle', { volume: 0.16 });
        }

        // 2. Winged Swooping Flankers from LEFT / RIGHT (below 480m!)
        if (this.altitude < 480) {
          this.swooperTimer -= dt;
          if (this.swooperTimer <= 0) {
            const progress = 1 - this.altitude / this.totalAltitude;
            this.swooperTimer = Math.max(1.75, 2.95 - progress * 0.95) + Math.random() * 0.5;
            const fromLeft = Math.random() < 0.5;
            const entryY = Math.max(240, Math.min(540, p.y + (Math.random() - 0.5) * 140));
            this.telegraphs.push({
              kind: 'swooper',
              fromLeft: fromLeft,
              x: fromLeft ? 28 : W - 28,
              y: entryY,
              timer: 0.52,
              maxTimer: 0.52
            });
          }
        }

        // 3. Curved Gum Coin S-Slalom Streams rising from below!
        this.coinPatternTimer -= dt;
        if (this.coinPatternTimer <= 0) {
          this.coinPatternTimer = 2.0 + Math.random() * 0.6;
          const centerX = 110 + Math.random() * (W - 220);
          const dir = Math.random() < 0.5 ? -1 : 1;
          for (let c = 0; c < 5; c++) {
            this.coins.push({
              x: Math.max(46, Math.min(W - 46, centerX + Math.sin(c * 0.85) * 70 * dir)),
              y: H + 36 + c * 42,
              phase: c * 0.5
            });
          }
        }

        // 4. Shimmering Golden Gust Rings (Blast chasing bears away + bonus coins!)
        this.ringTimer -= dt;
        if (this.ringTimer <= 0 && this.altitude > 75) {
          this.ringTimer = 5.4 + Math.random() * 1.4;
          this.gustRings.push({
            x: 110 + Math.random() * (W - 220),
            y: H + 48,
            w: 94,
            h: 28,
            triggered: false,
            phase: 0
          });
        }

        // 5. Collectible Gum Star #3 at ~265m altitude inside a gleaming coin halo!
        if (!this.star3Spawned && this.altitude <= 275) {
          this.star3Spawned = true;
          const sx = W / 2 + (Math.random() < 0.5 ? -75 : 75);
          this.starItem = { x: sx, y: H + 50, phase: 0, collected: false };
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2;
            this.coins.push({
              x: sx + Math.cos(ang) * 48,
              y: H + 50 + Math.sin(ang) * 48,
              phase: k * 0.6
            });
          }
        }

        // 6. Helpful Vegemite Shield floating up around 340m!
        if (!this.shieldSpawned && this.altitude <= 345) {
          this.shieldSpawned = true;
          this.shieldItem = { x: 140 + Math.random() * (W - 280), y: H + 45, phase: 0, collected: false };
        }
      }

      // Resolve Incoming Telegraphs -> Spawn Active Chasers!
      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        const tg = this.telegraphs[i];
        tg.timer -= dt;
        if (tg.kind === 'chaser') {
          // Gently track player horizontally during top-edge telegraph!
          tg.x += (p.x - tg.x) * Math.min(1, dt * 2.4);
          tg.x = Math.max(48, Math.min(W - 48, tg.x));
        }
        if (tg.timer <= 0) {
          if (tg.kind === 'chaser') {
            this.chasers.push({
              kind: 'chaser',
              x: tg.x,
              y: -36,
              vx: 0,
              vy: 315 + Math.random() * 65,
              phase: Math.random() * 5,
              closeCallAwarded: false
            });
          } else {
            const dir = tg.fromLeft ? 1 : -1;
            this.chasers.push({
              kind: 'swooper',
              x: tg.fromLeft ? -48 : W + 48,
              y: tg.y,
              baseY: tg.y,
              vx: dir * (225 + Math.random() * 55),
              vy: -worldRisePx / Math.max(0.001, dt) * 0.25,
              dir: dir,
              phase: Math.random() * 5,
              closeCallAwarded: false
            });
          }
          this.telegraphs.splice(i, 1);
        }
      }

      // Tight, forgiving player body hitbox (centered on the Bushwalker, excluding the billowing hammock canopy!)
      const pBox = { x: p.x - 18, y: p.y - 6, w: 36, h: 46 };

      // Update Chasing Drop Bears & Winged Flankers!
      for (let i = this.chasers.length - 1; i >= 0; i--) {
        const ch = this.chasers[i];
        ch.phase += dt * 9;

        if (ch.kind === 'chaser') {
          // Actively steers toward player horizontally while above them (fair turn cap!)
          if (ch.y < p.y - 24) {
            const dxToP = p.x - ch.x;
            const desiredVx = Math.max(-165, Math.min(165, dxToP * 1.45));
            ch.vx += (desiredVx - ch.vx) * Math.min(1, dt * 3.4);
          }
          // Fast Tuck-Dive lets you outrun chasers relative to screen!
          const diveOffset = p.mode === 'tuck' ? -115 : p.mode === 'brake' ? 70 : 0;
          ch.x += ch.vx * dt;
          ch.y += (ch.vy + diveOffset) * dt;
        } else {
          ch.x += ch.vx * dt;
          ch.y = ch.baseY + Math.sin(ch.phase * 0.85) * 32;
          ch.baseY -= worldRisePx * 0.35;
        }

        const cBox =
          ch.kind === 'chaser'
            ? { x: ch.x - 22, y: ch.y - 22, w: 44, h: 44 }
            : { x: ch.x - 24, y: ch.y - 16, w: 48, h: 32 };

        const hit =
          pBox.x < cBox.x + cBox.w &&
          pBox.x + pBox.w > cBox.x &&
          pBox.y < cBox.y + cBox.h &&
          pBox.y + pBox.h > cBox.y;

        if (hit && p.invulnTimer <= 0 && p.dashTimer <= 0) {
          if (p.shieldActive) {
            p.shieldActive = false;
            p.shieldTimer = 0;
            p.invulnTimer = 1.1;
            this.hitStopTimer = 0.04;
            audio.playTone('shieldBreak');
            effects.triggerShake(8, 0.2);
            effects.spawnBurst(ch.x, ch.y, '#ffd22b', 18);
            effects.addPopup(p.x, p.y - 54, 'REPELLED!', '#ffd22b', 12);
            this._launchBearAway(ch);
            this.chasers.splice(i, 1);
            continue;
          } else {
            p.lives -= 1;
            audio.playSfx('roar', { volume: 0.5 });
            this.game.input.vibrate(140, 0.7);
            effects.triggerShake(10, 0.25);
            effects.triggerFlash('#ff3b3b', 0.4);
            this._launchBearAway(ch);
            this.chasers.splice(i, 1);
            if (p.lives <= 0) {
              if (this.callbacks.onPlayerDefeated) this.callbacks.onPlayerDefeated();
              return;
            }
            p.invulnTimer = 1.5;
            continue;
          }
        }

        // Reward exhilarating Near-Misses (`CLOSE CALL! +3`)!
        if (!ch.closeCallAwarded) {
          const dist = Math.hypot(ch.x - p.x, ch.y - (p.y + 16));
          if (dist > 34 && dist < 76 && ch.y > p.y + 8) {
            ch.closeCallAwarded = true;
            this.closeCalls++;
            this.coinsCollected += 3;
            audio.playTone('closeCall');
            effects.spawnBurst(p.x, p.y + 10, '#5cd6ff', 8);
            effects.addPopup(p.x, p.y - 46, 'CLOSE CALL! +3', '#5cd6ff', 10);
          }
        }

        if (ch.y > H + 90 || ch.y < -120 || ch.x < -110 || ch.x > W + 110) {
          this.chasers.splice(i, 1);
        }
      }

      // Update Coins
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.phase += dt * 7;
        c.y -= worldRisePx;
        if (Math.hypot(c.x - p.x, c.y - (p.y + 8)) < 36) {
          this.coinsCollected++;
          audio.playSfx('coin');
          effects.spawnBurst(c.x, c.y, '#ffd22b', 6);
          effects.addPopup(c.x, c.y - 12, '+1', '#ffd22b', 9);
          this.coins.splice(i, 1);
          continue;
        }
        if (c.y < -30) this.coins.splice(i, 1);
      }

      // Update Golden Gust Rings (Blast nearby chasing Drop Bears away!)
      for (let i = this.gustRings.length - 1; i >= 0; i--) {
        const gr = this.gustRings[i];
        gr.phase += dt * 6;
        gr.y -= worldRisePx * 0.92;
        if (!gr.triggered && Math.abs(gr.x - p.x) < 58 && Math.abs(gr.y - (p.y + 10)) < 32) {
          gr.triggered = true;
          this.coinsCollected += 5;
          p.dashCooldown = 0;
          audio.playSfx('spring', { rate: 1.25 });
          this.shockwaves.push({ x: p.x, y: p.y + 8, r: 22, alpha: 0.95 });
          effects.spawnBurst(gr.x, gr.y, '#ffd22b', 18);

          let blasted = 0;
          for (let j = this.chasers.length - 1; j >= 0; j--) {
            if (Math.hypot(this.chasers[j].x - p.x, this.chasers[j].y - p.y) < 260) {
              this._launchBearAway(this.chasers[j]);
              this.chasers.splice(j, 1);
              blasted++;
              this.bearsStomped++;
            }
          }
          effects.addPopup(
            p.x,
            p.y - 52,
            blasted > 0 ? `GUST BLAST x${blasted}! +5` : 'GUST RING! +5',
            '#ffd22b',
            11
          );
        }
        if (gr.y < -50) this.gustRings.splice(i, 1);
      }

      // Update Gum Star #3
      if (this.starItem && !this.starItem.collected) {
        this.starItem.phase += dt * 5;
        this.starItem.y -= worldRisePx * 0.85;
        if (Math.hypot(this.starItem.x - p.x, this.starItem.y - (p.y + 10)) < 44) {
          this.starItem.collected = true;
          this.starsCollected[2] = true;
          audio.playSfx('star');
          effects.spawnBurst(this.starItem.x, this.starItem.y, '#ffd22b', 24);
          effects.addPopup(this.starItem.x, this.starItem.y - 20, 'GUM STAR!', '#ffd22b', 13);
        } else if (this.starItem.y < -40) {
          this.starItem = null;
        }
      }

      // Update Vegemite Shield Pickup
      if (this.shieldItem && !this.shieldItem.collected) {
        this.shieldItem.phase += dt * 5;
        this.shieldItem.y -= worldRisePx * 0.85;
        if (Math.hypot(this.shieldItem.x - p.x, this.shieldItem.y - (p.y + 10)) < 42) {
          this.shieldItem.collected = true;
          p.shieldActive = true;
          p.shieldTimer = 14;
          audio.playTone('shield');
          effects.spawnBurst(this.shieldItem.x, this.shieldItem.y, '#ffd22b', 16);
          effects.addPopup(this.shieldItem.x, this.shieldItem.y - 16, 'SHIELD!', '#ffd22b', 11);
        } else if (this.shieldItem.y < -40) {
          this.shieldItem = null;
        }
      }

      effects.update(dt, this.cfg.STAGES[0], true);
    }

    _launchBearAway(ch) {
      const dir = ch.x < this.player.x ? -1 : 1;
      this.launchedBears.push({
        x: ch.x,
        y: ch.y,
        vx: dir * 320,
        vy: -340,
        rot: 0,
        vrot: dir * 16,
        timer: 0.95,
        isFly: ch.kind === 'swooper'
      });
    }

    /* =====================================================================
     * EVOLVING ALTITUDE RENDERER (600m Sky -> Cloudbank -> Treetops -> Red-Dirt Clearing!)
     * =================================================================== */

    render(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const assets = this.game.assets;
      const altRatio = Math.max(0, Math.min(1, this.altitude / this.totalAltitude)); // 1 = 600m top, 0 = touchdown!

      // 1. Dynamic Sky Gradient shifting gently from deep cerulean (600m) -> warm sunlit bush sky (0m)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (altRatio > 0.35) {
        skyGrad.addColorStop(0, '#3694e0');
        skyGrad.addColorStop(0.6, '#7ecbf2');
        skyGrad.addColorStop(1, '#d8f4d0');
      } else {
        skyGrad.addColorStop(0, '#5fb5e8');
        skyGrad.addColorStop(0.55, '#b6e6c4');
        skyGrad.addColorStop(1, '#4c8030');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Whimsical `bg_canopy.png` vista sliding smoothly upward as you drop through the clouds!
      const canopyBg = assets.get('storyBgCanopy');
      if (canopyBg && altRatio > 0.20) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.88, (altRatio - 0.20) * 2.2);
        const scrollY = -Math.round((1 - altRatio) * 340);
        ctx.drawImage(canopyBg, 0, scrollY, W, H + 180);
        ctx.restore();
      }

      // 3. Approaching Forest Canopy & Trunks rising smoothly below 260m (`code bgv3.jpg`)!
      const forestBg = assets.get('bgDay');
      if (forestBg && altRatio < 0.48) {
        const forestAlpha = Math.min(1, (0.48 - altRatio) / 0.32);
        const forestY = Math.round(Math.max(0, (altRatio - 0.12) * H * 1.4));
        ctx.save();
        ctx.globalAlpha = forestAlpha;
        // Crop off the left sign margin so the clearing forest looks pure & wide!
        const cropX = Math.round(forestBg.width * 0.14);
        ctx.drawImage(
          forestBg,
          cropX,
          0,
          forestBg.width - cropX,
          forestBg.height,
          0,
          forestY,
          W,
          H - forestY + 40
        );
        ctx.restore();
      }

      // 4. Rushing Multi-Depth Billowing Clouds!
      ctx.save();
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const alpha = c.depth < 0.7 ? 0.38 : c.depth < 1.1 ? 0.56 : 0.28;
        ctx.fillStyle = `rgba(255, 253, 242, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x - c.w * 0.26, c.y + 6, c.w * 0.32, c.h * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + c.w * 0.26, c.y + 6, c.w * 0.32, c.h * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4b. Seamless Receding Summit Lookout Pier & Eucalyptus Rim scrolling smoothly UP off-screen!
      if (this.fromPier && this.animTime < 1.15) {
        const fade = Math.max(0, 1 - this.animTime / 1.15);
        const pierY = Math.round(78 - this.animTime * 290);
        ctx.save();
        ctx.globalAlpha = Math.min(1, fade * 1.4);
        // Sculpted eucalyptus canopy ledge receding up-left
        ctx.fillStyle = '#264215';
        ctx.beginPath();
        ctx.ellipse(54, pierY + 26, 138, 44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#557d2b';
        ctx.beginPath();
        ctx.ellipse(46, pierY + 14, 126, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9bc74c';
        ctx.fillRect(0, pierY - 6, 148, 12);
        // Wooden Summit Lookout Pier plank extending into the open sky
        ctx.fillStyle = '#381e0e';
        ctx.fillRect(118, pierY + 12, 12, 46);
        ctx.fillRect(198, pierY + 12, 12, 34);
        ctx.fillStyle = '#7d4a26';
        ctx.fillRect(92, pierY - 4, 148, 16);
        ctx.fillStyle = '#b57442';
        ctx.fillRect(94, pierY - 4, 144, 5);
        ctx.strokeStyle = '#1f1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(92, pierY - 4, 148, 16);
        // Empty wooden hammock launch posts on the pier (hammock just detached!)
        ctx.fillStyle = '#5c3418';
        ctx.fillRect(142, pierY - 56, 9, 54);
        ctx.fillRect(222, pierY - 56, 9, 54);
        // Soft sunlit breeze mist dissipating as you drop into clear air
        ctx.fillStyle = `rgba(244, 252, 232, ${(fade * 0.24).toFixed(2)})`;
        ctx.fillRect(0, 0, W, Math.max(0, pierY + 80));
        ctx.restore();
      }

      // 5. Rising Vertical Speed Wind Lines & Fluttering Gum Leaves!
      ctx.save();
      ctx.fillStyle = this.player.mode === 'tuck' ? 'rgba(255, 255, 255, 0.46)' : 'rgba(255, 255, 255, 0.24)';
      for (let i = 0; i < this.windLines.length; i++) {
        const wl = this.windLines[i];
        ctx.fillRect(Math.round(wl.x), Math.round(wl.y), this.player.mode === 'tuck' ? 3 : 2, wl.len);
      }
      ctx.fillStyle = '#7ed142';
      for (let i = 0; i < this.leaves.length; i++) {
        const lf = this.leaves[i];
        ctx.fillRect(Math.round(lf.x), Math.round(lf.y), lf.size, Math.round(lf.size * 0.6));
      }
      ctx.restore();

      // 6. Red-Dirt Gorge Touchdown Clearing rising smoothly into view below 65m!
      if (this.altitude < 70) {
        const t = Math.max(0, Math.min(1, 1 - this.altitude / 70));
        const gY = Math.round(H + 100 - t * 195);
        ctx.save();
        // Ochre red-dirt floor & emerald grass strip (previews 1-3 Red-Dirt Gorge!)
        ctx.fillStyle = '#8c4424';
        ctx.fillRect(0, gY + 14, W, H - gY + 60);
        ctx.fillStyle = '#b85c30';
        ctx.fillRect(0, gY + 14, W, 18);
        ctx.fillStyle = '#5e9c2c';
        ctx.fillRect(0, gY, W, 16);
        ctx.fillStyle = '#8fd642';
        ctx.fillRect(0, gY, W, 6);

        // Crackling Welcome Campfire & Touchdown Flag!
        const fx = W / 2;
        ctx.fillStyle = '#5c361c';
        ctx.fillRect(fx - 96, gY - 84, 8, 84);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(fx - 88, gY - 82, 56, 26);
        ctx.strokeStyle = '#181208';
        ctx.lineWidth = 2;
        ctx.strokeRect(fx - 88, gY - 82, 56, 26);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '7px "PressStart2P", monospace';
        ctx.fillStyle = '#181208';
        ctx.fillText('GOAL', fx - 60, gY - 69);

        ctx.fillStyle = '#6b3e22';
        ctx.fillRect(fx + 54, gY - 10, 44, 10);
        ctx.fillStyle = '#ff591a';
        ctx.fillRect(fx + 64, gY - 28, 24, 20);
        ctx.fillStyle = Math.floor(this.animTime * 12) % 2 === 0 ? '#ffd22b' : '#fff494';
        ctx.fillRect(fx + 69, gY - 22, 14, 12);
        ctx.restore();
      }

      // 7. Shimmering Golden Gust Rings!
      for (let i = 0; i < this.gustRings.length; i++) {
        const gr = this.gustRings[i];
        if (gr.triggered) continue;
        ctx.save();
        const pulse = 0.75 + 0.25 * Math.sin(gr.phase);
        ctx.strokeStyle = `rgba(255, 224, 72, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(gr.x, gr.y, gr.w / 2, gr.h / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(gr.x, gr.y, gr.w / 2 - 4, gr.h / 2 - 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Gust Blast Shockwaves
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Spinning Gum Coins, Gum Star #3 & Vegemite Shield
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        const coinImg = assets.getAnimFrame('coinSpin', this.animTime + c.phase * 0.2, 8, 'runCoinGum');
        if (coinImg) ctx.drawImage(coinImg, Math.round(c.x - 14), Math.round(c.y - 14), 28, 28);
      }

      if (this.starItem && !this.starItem.collected) {
        const st = this.starItem;
        this._drawPixelStar(ctx, st.x, st.y + Math.sin(st.phase) * 5, 19, '#ffd22b', '#ff8c1a');
      }

      if (this.shieldItem && !this.shieldItem.collected) {
        const sh = this.shieldItem;
        const sy = Math.round(sh.y + Math.sin(sh.phase) * 4);
        ctx.fillStyle = 'rgba(255, 210, 43, 0.28)';
        ctx.beginPath();
        ctx.arc(sh.x, sy, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sh.x - 11, sy - 14, 22, 28);
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(sh.x - 8, sy - 8, 16, 18);
        ctx.fillStyle = '#e52521';
        ctx.fillRect(sh.x - 7, sy - 2, 14, 8);
      }

      // 9. Blasted Tumbling Bears
      for (let i = 0; i < this.launchedBears.length; i++) {
        const lb = this.launchedBears[i];
        const spr = lb.isFly ? assets.get('runBearFly2') : assets.get('runBearDrop1');
        ctx.save();
        ctx.globalAlpha = Math.min(1, lb.timer * 1.8);
        ctx.translate(Math.round(lb.x), Math.round(lb.y));
        ctx.rotate(lb.rot);
        if (spr) {
          if (lb.isFly) ctx.drawImage(spr, -42, -32, 84, 64);
          else ctx.drawImage(spr, -28, -40, 56, 80);
        }
        ctx.restore();
      }

      // 10. Chasing Sky-Diving Drop Bears & Winged Swooping Flankers!
      for (let i = 0; i < this.chasers.length; i++) {
        const ch = this.chasers[i];
        ctx.save();
        ctx.translate(Math.round(ch.x), Math.round(ch.y));
        if (ch.kind === 'chaser') {
          ctx.rotate(Math.max(-0.26, Math.min(0.26, -ch.vx / 550)));
          const diveSpr = assets.getAnimFrame('runnerDropBear', this.animTime, 12, 'bear');
          const backdrop = assets.get('backdrop');
          if (backdrop) {
            ctx.globalAlpha = 0.55;
            ctx.drawImage(backdrop, -38, -38, 76, 76);
            ctx.globalAlpha = 1;
          }
          if (diveSpr) ctx.drawImage(diveSpr, -32, -46, 64, 92);
        } else {
          if (ch.dir > 0) ctx.scale(-1, 1);
          const flySpr = assets.getAnimFrame('runnerFlyBear', this.animTime, 10, 'runBearFly2');
          if (flySpr) ctx.drawImage(flySpr, -50, -38, 100, 76);
        }
        ctx.restore();
      }

      // 11. Incoming Danger Telegraphs (`!` at top / side edges!)
      for (let i = 0; i < this.telegraphs.length; i++) {
        const tg = this.telegraphs[i];
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 28);
        ctx.save();
        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.fillStyle = tg.kind === 'chaser' ? '#e52521' : '#ff9800';
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '13px "PressStart2P", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('!', tg.x, tg.y + 1);
        ctx.restore();
      }

      // 12. Player Hanging from the Outback Canvas Hammock Paraglider!
      this._drawHammockPlayer(ctx, assets);

      this.game.effects.drawForeground(ctx);
      this._drawHud(ctx);
    }

    _drawHammockPlayer(ctx, assets) {
      const p = this.player;

      // Touchdown Victory Pose on the Red-Dirt Gorge Clearing!
      if (this.altitude <= 0) {
        const hop = Math.abs(Math.sin(this.touchdownTimer * 10)) * 12;
        const heroSpr = assets.get('runPlayerJump') || assets.get('playerIdle');
        const idleHam = assets.get('runHammockIdle');
        if (idleHam) {
          ctx.drawImage(idleHam, Math.round(p.x - 105), Math.round(p.y - 26), 116, 60);
        }
        if (heroSpr) {
          ctx.drawImage(heroSpr, Math.round(p.x - 28), Math.round(p.y - 54 - hop), 66, 80);
        }
        return;
      }

      // Gust-Dash afterimages
      for (let i = 0; i < p.afterimages.length; i++) {
        const g = p.afterimages[i];
        const spr = assets.get('runHammockGlide1');
        if (!spr) continue;
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.5;
        ctx.translate(Math.round(g.x), Math.round(g.y));
        ctx.rotate(g.tilt);
        ctx.drawImage(spr, -64, -56, 128, 110);
        ctx.restore();
      }

      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) return;

      if (p.shieldActive) {
        ctx.save();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 6, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 210, 43, 0.14)';
        ctx.fill();
        ctx.restore();
      }

      const spr =
        p.mode === 'tuck'
          ? assets.get('runHammockTuck') || assets.get('runHammockGlide1')
          : assets.getAnimFrame('hammockGlide', this.animTime, p.mode === 'brake' ? 10 : 7, 'runHammockGlide1');

      const sx = p.mode === 'brake' ? 1.12 : p.mode === 'tuck' ? 0.90 : 1.0;
      const sy = p.mode === 'brake' ? 0.94 : p.mode === 'tuck' ? 1.08 : 1.0;

      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.rotate(p.tilt);

      // Visual aerodynamic trim cues (Brake air-cushion vs Fast-Dive speed streaks!)
      if (p.mode === 'brake') {
        ctx.strokeStyle = 'rgba(225, 252, 255, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -14, 58, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (p.mode === 'tuck') {
        ctx.fillStyle = 'rgba(255, 240, 140, 0.72)';
        ctx.fillRect(-38, -76, 3, 28);
        ctx.fillRect(35, -76, 3, 28);
        ctx.fillRect(-22, -88, 2, 22);
        ctx.fillRect(20, -88, 2, 22);
      }

      ctx.scale(sx, sy);
      if (spr) {
        ctx.drawImage(spr, -65, -60, 130, 120);
      }
      ctx.restore();
    }

    _drawPixelStar(ctx, cx, cy, r, fill, stroke) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.fillStyle = stroke;
      ctx.fillRect(-r, -5, r * 2, 10);
      ctx.fillRect(-5, -r, 10, r * 2);
      ctx.fillRect(-r + 5, -r + 5, (r - 5) * 2, (r - 5) * 2);
      ctx.fillStyle = fill;
      ctx.fillRect(-r + 3, -3, (r - 3) * 2, 6);
      ctx.fillRect(-3, -r + 3, 6, (r - 3) * 2);
      ctx.fillRect(-r + 7, -r + 7, (r - 7) * 2, (r - 7) * 2);
      ctx.restore();
    }

    _drawHud(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const p = this.player;

      ctx.save();
      ctx.fillStyle = 'rgba(8, 18, 26, 0.64)';
      ctx.fillRect(0, 0, W, 52);

      // Hearts (left)
      for (let i = 0; i < p.maxLives; i++) {
        const hx = 14 + i * 26;
        const hy = 17;
        ctx.fillStyle = i < p.lives ? '#ff3b3b' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(hx + 2, hy, 5, 5);
        ctx.fillRect(hx + 11, hy, 5, 5);
        ctx.fillRect(hx, hy + 4, 18, 6);
        ctx.fillRect(hx + 3, hy + 10, 12, 4);
        ctx.fillRect(hx + 6, hy + 14, 6, 3);
      }

      if (p.shieldActive) {
        const sx = 14 + p.maxLives * 26 + 4;
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sx, 16, 62, 18);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, 16, 62, 18);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '6.5px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('SHIELD', sx + 31, 25.5);
      }

      // 3 Gum Stars (center)
      for (let i = 0; i < 3; i++) {
        const sx = W / 2 - 36 + i * 36;
        const got = this.starsCollected[i];
        this._drawPixelStar(ctx, sx, 26, 11, got ? '#ffd22b' : '#263829', got ? '#ff8c1a' : '#4a634f');
      }

      // Title & Coins (right)
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#5cd6ff';
      ctx.fillText('HAMMOCK GLIDE', W - 14, 18);
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`COINS: ${this.coinsCollected}`, W - 14, 37);

      // Sleek Vertical Altitude Gauge on Right Edge (`600m` -> `0m`, positioned cleanly below banner!)
      const gx = W - 26;
      const gy = 164;
      const gh = 204;
      const progress = 1 - Math.max(0, Math.min(1, this.altitude / this.totalAltitude));

      ctx.fillStyle = 'rgba(8, 18, 26, 0.78)';
      ctx.fillRect(gx - 8, gy - 6, 16, gh + 12);
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - 8, gy - 6, 16, gh + 12);

      ctx.fillStyle = '#42e66a';
      ctx.fillRect(gx - 3, gy, 6, Math.round(gh * progress));

      // Moving yellow marker dot showing your live altitude!
      const markerY = Math.round(gy + gh * progress);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(gx - 6, markerY - 4, 12, 8);

      // High-contrast dark pill behind altitude readout so it pops cleanly over white clouds!
      ctx.fillStyle = 'rgba(8, 18, 26, 0.84)';
      ctx.fillRect(W - 56, gy + gh + 12, 48, 20);
      ctx.strokeStyle = 'rgba(255, 210, 43, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(W - 56, gy + gh + 12, 48, 20);
      ctx.textAlign = 'center';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${Math.ceil(this.altitude)}m`, W - 32, gy + gh + 23);

      // High-contrast trim indicator pill at bottom-left (`▲ FLOAT  •  ▼ DIVE`)
      const trimLabel =
        p.mode === 'tuck' ? '▼ FAST DIVE!' : p.mode === 'brake' ? '▲ SLOW FLOAT' : '▲ FLOAT • ▼ DIVE';
      const pillW = p.mode === 'glide' ? 168 : 132;
      ctx.fillStyle = 'rgba(8, 18, 26, 0.80)';
      ctx.fillRect(10, H - 30, pillW, 22);
      ctx.strokeStyle = p.mode === 'tuck' ? '#ffd22b' : p.mode === 'brake' ? '#5cd6ff' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, H - 30, pillW, 22);
      ctx.textAlign = 'left';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = p.mode === 'tuck' ? '#ffd22b' : p.mode === 'brake' ? '#5cd6ff' : '#ffffff';
      ctx.fillText(trimLabel, 18, H - 18);

      // Opening 4.2s fading control ribbon right below top HUD
      if (this.animTime < 4.2 && this.altitude > 20) {
        const hintAlpha = this.animTime > 3.2 ? Math.max(0, 1 - (this.animTime - 3.2)) : 0.92;
        ctx.save();
        ctx.globalAlpha = hintAlpha;
        ctx.fillStyle = 'rgba(8, 18, 26, 0.72)';
        ctx.fillRect(36, 58, W - 72, 22);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '7px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('◀▶ GLIDE  •  ▲ BRAKE  •  ▼ DIVE  •  ◀◀/▶▶ DODGE', W / 2, 69);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.HammockDescentEngine = HammockDescentEngine;
})(window);
