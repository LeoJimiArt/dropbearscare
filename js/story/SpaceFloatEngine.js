/**
 * DROP BEAR SCARE 2.0 - Secret Stage 1-✦: ORBITAL DRIFT! (Revamped Pixel-Art Edition)
 *
 * Unlocked by conquering Level 1-3's 4-tier Sky-to-Space Gauntlet!
 *
 * Cohesive 16-bit SNES Pixel-Art Assets:
 *  - `storyBgSpace`      : Parallax Space Above Australia panorama
 *  - `runSpaceAsteroid`  : Floating bouncy moon-rock & cracked crystal pinatas
 *  - `runSpaceSatellite` : Rotating retro golden-foil solar satellites
 *  - `runSpaceCapsule`   : Golden Outback Vegemite Orbital Space Capsule finish
 *  - Real Bushwalker character in pixel Glass Space Helmet + `coinSpin` + `runnerFlyBear`!
 *
 * Satisfying Zero-G Gameplay:
 *  - Silky inertial omnidirectional jetpack thrust (`Arrows`/`WASD`)
 *  - Dedicated Pulse Boost (`Space` / `Shift` / `X` / Double-Tap): bursts forward,
 *    magnetizes nearby coins (`175px`), SMASHES Astronaut Drop Bears (`+5`), SHATTERS
 *    Cracked Crystal Asteroids (`+6`) & Comets (`+8`) — and INSTANTLY RESETS cooldown
 *    on every smash/shatter so you can chain blazing Cosmic Combos!
 *  - Magnetic Gravity-Well Moonlets: curve gracefully around moonlets to SLINGSHOT (`+3`)
 *    through full 360° coin halos like Super Mario Galaxy!
 */
(function (global) {
  'use strict';

  class SpaceFloatEngine {
    constructor(game, callbacks) {
      this.game = game;
      this.cfg = game.cfg || global.DBS.CONFIG;
      this.callbacks = callbacks || {};

      this.W = this.cfg.WIDTH;   // 576
      this.H = this.cfg.HEIGHT;  // 720
      this.zoom = 0.84;
      this.viewW = this.W / this.zoom; // ~686
      this.viewH = this.H / this.zoom; // ~857

      this.worldWidth = 7100;
      this.worldHeight = 1140;
      this.cameraX = 0;
      this.cameraY = 140;

      this.animTime = 0;
      this.completed = false;
      this.finishTimer = 0;
      this.hitStopTimer = 0;

      this.coinsCollected = 0;
      this.bearsSmashed = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.starsCollected = [false, false, false];

      this.player = {
        x: 210,
        y: 550,
        vx: 120,
        vy: -20,
        facing: 1,
        angle: 0,
        spinVel: 0,
        r: 22,
        lives: 3,
        maxLives: 3,
        invulnTimer: 0,
        shieldActive: false,
        boostTimer: 0,
        boostCooldown: 0,
        thrustX: 0,
        thrustY: 0,
        scaleX: 1,
        scaleY: 1,
        trail: []
      };

      // Subtle foreground parallax pixel star sparkles & meteors layered over `storyBgSpace`
      this.fgStars = Array.from({ length: 58 }, (_, i) => ({
        x: (i * 229 + 37) % 1400,
        y: (i * 151 + 29) % 920,
        size: i % 5 === 0 ? 4 : 2,
        parallax: i % 2 === 0 ? 0.22 : 0.42,
        phase: i * 0.91,
        color: i % 4 === 0 ? '#7ef8ff' : i % 4 === 1 ? '#ffd22b' : '#ffffff'
      }));

      this.shootingStars = [];
      this.shootTimer = 1.8;
      this.thrusterPuffs = [];
      this.shockwaves = [];
      this.shards = [];
      this.knockedBears = [];

      // Course Entities
      this.asteroids = [];      // Bouncy pinball rocks + gravityWell moonlets + shatterable crystal pinatas!
      this.boostRings = [];
      this.satellites = [];
      this.bears = [];
      this.comets = [];         // Telegraphed high-speed cosmic comets (weave past OR Pulse-Smash!)
      this.coins = [];
      this.gumStars = [];
      this.shields = [];

      this.goal = { x: 6760, y: 540, r: 72 };
      this._buildCourse();
    }

    _buildCourse() {
      const addCoinRing = (cx, cy, radius, count) => {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          this.coins.push({
            x: cx + Math.cos(a) * radius,
            y: cy + Math.sin(a) * radius,
            baseX: cx + Math.cos(a) * radius,
            baseY: cy + Math.sin(a) * radius,
            phase: i * 0.45,
            collected: false
          });
        }
      };

      const addCoinArc = (x0, y0, x1, y1, arcH, count) => {
        for (let i = 0; i < count; i++) {
          const t = count <= 1 ? 0.5 : i / (count - 1);
          const x = x0 + (x1 - x0) * t;
          const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * arcH;
          this.coins.push({ x, y, baseX: x, baseY: y, phase: i * 0.38, collected: false });
        }
      };

      const addAsteroid = (x, y, r, opts = {}) => {
        this.asteroids.push({
          x, y, r,
          rot: (x * 0.013) % 6.28,
          rotSpd: (opts.rotSpd != null ? opts.rotSpd : ((x % 2 === 0 ? 1 : -1) * 0.35)),
          bobAmp: opts.bobAmp != null ? opts.bobAmp : 9,
          bobSpd: opts.bobSpd || 1.05,
          phase: (x * 0.017) % 6.28,
          gravityR: opts.gravityR || 0,       // Magnetic slingshot gravity well radius!
          slingshotCd: 0,
          crystal: !!opts.crystal,            // Cracked cyan crystal pinata (Pulse-Smashable for +6 & instant reset!)
          broken: false,
          squashTimer: 0
        });
      };

      // ==================== ZONE 1: LOW ORBIT GRAVITY SLINGSHOTS (x: 210 -> 1700) ====================
      addCoinArc(340, 550, 720, 440, 80, 6);

      // First Gravity-Well Moonlet! Orbit around it to slingshot cleanly through a full coin halo!
      addAsteroid(960, 430, 56, { gravityR: 195 });
      addCoinRing(960, 430, 108, 10);

      // Cracked Crystal Asteroid Pinata right in your path — Pulse-Smash it for +6 & instant reset!
      addAsteroid(1320, 520, 44, { crystal: true, rotSpd: 0.7 });
      addAsteroid(680, 740, 52);
      addAsteroid(1240, 760, 56);

      // Intro Astronaut Drop Bear right behind Crystal Pinata (chain Shatter -> Bear Smash!)
      this.bears.push({
        x: 1520, y: 470, homeX: 1520, homeY: 470, orbitRx: 50, orbitRy: 75, speed: 1.25, phase: 0.4, r: 26, alive: true
      });

      // Boost Ring #1 into Zone 2!
      this.boostRings.push({ x: 1740, y: 540, angle: -0.18, r: 52, cooldown: 0, power: 580 });
      addCoinArc(1820, 520, 2240, 390, 85, 7);

      // ==================== ZONE 2: CRYSTAL PINBALL & SLINGSHOT BELT (x: 1850 -> 3450) ====================
      addAsteroid(2120, 750, 60);
      addAsteroid(2440, 540, 64, { gravityR: 215 }); // Giant Gravity-Well Planet!
      addCoinRing(2440, 540, 118, 10);

      // Gum Star #1 perched right at the apex of the Gravity-Well Slingshot!
      this.gumStars.push({ index: 0, x: 2440, y: 270, collected: false });
      addCoinRing(2440, 270, 64, 6);

      // Double Crystal Pinata Chain -> Vegemite Shield!
      addAsteroid(2780, 380, 42, { crystal: true });
      addAsteroid(2970, 560, 42, { crystal: true });
      this.shields.push({ x: 2820, y: 740, collected: false });

      this.bears.push(
        { x: 2220, y: 340, homeX: 2220, homeY: 340, orbitRx: 70, orbitRy: 50, speed: 1.45, phase: 1.0, r: 26, alive: true },
        { x: 2740, y: 560, homeX: 2740, homeY: 560, orbitRx: 65, orbitRy: 90, speed: 1.4, phase: 2.2, r: 26, alive: true },
        { x: 3160, y: 450, homeX: 3160, homeY: 450, orbitRx: 80, orbitRy: 65, speed: 1.5, phase: 0.7, r: 26, alive: true }
      );

      // Boost Ring #2 -> Satellite & Comet Alley!
      this.boostRings.push({ x: 3420, y: 600, angle: -0.30, r: 52, cooldown: 0, power: 590 });
      addCoinArc(3500, 570, 3940, 380, 80, 7);

      // ==================== ZONE 3: SOLAR SATELLITE & COMET ALLEY (x: 3550 -> 5200) ====================
      this.satellites.push(
        { x: 3820, y: 595, angle: 0.2, rotSpeed: 0.85, armLen: 86 },
        { x: 4260, y: 370, angle: 1.1, rotSpeed: -0.92, armLen: 90 },
        { x: 4680, y: 650, angle: 0.6, rotSpeed: 0.88, armLen: 86 }
      );

      addAsteroid(4040, 790, 54);
      addAsteroid(4480, 260, 44, { crystal: true });
      addAsteroid(4940, 440, 58, { gravityR: 195 });
      addCoinRing(4940, 440, 108, 8);

      // Telegraphed Shooting Comets streaking cleanly across Zone 3!
      this.comets.push(
        { x: 4400, y: 470, startX: 4750, startY: 220, vx: -520, vy: 210, cycle: 3.8, timer: 1.4, warnDur: 0.85, state: 'idle', r: 22 },
        { x: 5120, y: 620, startX: 5450, startY: 320, vx: -540, vy: 220, cycle: 3.6, timer: 2.4, warnDur: 0.85, state: 'idle', r: 22 }
      );

      // Gum Star #2 floating high in Satellite Alley!
      this.gumStars.push({ index: 1, x: 4260, y: 175, collected: false });
      addCoinArc(4030, 265, 4480, 265, 90, 7);

      this.bears.push(
        { x: 4030, y: 465, homeX: 4030, homeY: 465, orbitRx: 68, orbitRy: 80, speed: 1.55, phase: 0.5, r: 26, alive: true },
        { x: 4520, y: 510, homeX: 4520, homeY: 510, orbitRx: 80, orbitRy: 68, speed: 1.65, phase: 2.0, r: 26, alive: true }
      );

      // Boost Ring #3 -> Starlight Bear Squadron Finale!
      this.boostRings.push({ x: 5220, y: 540, angle: 0.0, r: 54, cooldown: 0, power: 600 });
      addCoinArc(5300, 540, 5740, 540, 65, 8);

      // ==================== ZONE 4: COSMIC BEAR SQUADRON & GOLDEN OUTBACK CAPSULE (x: 5300 -> 6850) ====================
      this.shields.push({ x: 5440, y: 300, collected: false });

      addAsteroid(5660, 280, 44, { crystal: true });
      addAsteroid(5720, 800, 58);
      addAsteroid(6200, 300, 54);
      addAsteroid(6240, 790, 44, { crystal: true });

      // Orbiting 3-Bear Squadron guarding Gum Star #3 (Pulse-Smash right through for a 3x Instant-Reset Chain!)
      for (let i = 0; i < 3; i++) {
        this.bears.push({
          x: 5980, y: 540, homeX: 5980, homeY: 540, orbitRx: 120, orbitRy: 120,
          speed: 1.45, phase: (i / 3) * Math.PI * 2, r: 26, alive: true
        });
      }
      this.gumStars.push({ index: 2, x: 5980, y: 540, collected: false });
      addCoinRing(5980, 540, 74, 8);

      // Final celebratory Boost Ring straight into the Golden Outback Capsule!
      this.boostRings.push({ x: 6390, y: 540, angle: 0.0, r: 54, cooldown: 0, power: 580 });
      addCoinArc(6460, 540, 6680, 540, 0, 6);
    }

    _awardCombo(wx, wy, label, baseCoins, color) {
      this.comboCount = Math.min(12, this.comboCount + 1);
      this.comboTimer = 2.6;
      const bonus = baseCoins + Math.min(4, Math.floor((this.comboCount - 1) / 2));
      this.coinsCollected += bonus;
      if (this.game.audio.playStarNote) {
        this.game.audio.playStarNote(this.comboCount - 1, this.comboCount >= 5);
      }
      const tag = this.comboCount >= 2 ? `${label} x${this.comboCount}! +${bonus}` : `${label} +${bonus}`;
      this.game.effects.addPopup(
        (wx - this.cameraX) * this.zoom,
        (wy - this.cameraY) * this.zoom - 26,
        tag,
        color || '#ffd22b',
        13
      );
    }

    update(dt, input) {
      this.animTime += dt;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
        this.game.effects.update(dt * 0.25, this.cfg.STAGES[2], true);
        return;
      }

      const p = this.player;
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }

      // Ambient shooting stars
      this.shootTimer -= dt;
      if (this.shootTimer <= 0) {
        this.shootTimer = 1.6 + Math.random() * 2.2;
        this.shootingStars.push({
          x: this.cameraX + this.viewW + 40,
          y: 36 + Math.random() * (this.viewH * 0.55),
          vx: -(640 + Math.random() * 340),
          vy: 115 + Math.random() * 145,
          life: 0.9,
          maxLife: 0.9
        });
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) this.shootingStars.splice(i, 1);
      }

      // Docked at Golden Outback Orbital Capsule -> celebratory clear!
      if (this.completed) {
        this.finishTimer += dt;
        p.x += (this.goal.x - p.x) * Math.min(1, dt * 6);
        p.y += (this.goal.y - p.y) * Math.min(1, dt * 6);
        p.angle += dt * 4.5;
        this._updateEffectsOnly(dt);
        if (this.finishTimer >= 1.55) {
          this.finishTimer = -999;
          if (this.callbacks.onLevelClear) {
            this.callbacks.onLevelClear({
              coins: this.coinsCollected,
              stars: this.starsCollected.slice(),
              stomps: this.bearsSmashed,
              lives: p.lives,
              isBonus: true
            });
          }
        }
        return;
      }

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
      if (p.boostCooldown > 0) p.boostCooldown = Math.max(0, p.boostCooldown - dt);

      // --- SILKY ZERO-G OMNIDIRECTIONAL JETPACK CONTROLS ---
      let ax = typeof input.moveX === 'number' && input.moveX !== 0 ? input.moveX : 0;
      if (ax === 0) {
        if (input.left) ax -= 1;
        if (input.right) ax += 1;
      }
      let ay = 0;
      if (input.upHeld) ay -= 1;
      if (input.duckHeld) ay += 1;

      const aMag = Math.hypot(ax, ay);
      if (aMag > 1) { ax /= aMag; ay /= aMag; }
      p.thrustX = ax;
      p.thrustY = ay;
      if (ax > 0.1) p.facing = 1;
      else if (ax < -0.1) p.facing = -1;

      // Responsive cosmic jetpack thrust + snappy counter-thrust braking!
      const reversingX = ax !== 0 && Math.sign(ax) !== Math.sign(p.vx);
      const reversingY = ay !== 0 && Math.sign(ay) !== Math.sign(p.vy);
      const accelX = p.boostTimer > 0 ? 580 : reversingX ? 740 : 530;
      const accelY = p.boostTimer > 0 ? 580 : reversingY ? 740 : 530;
      p.vx += ax * accelX * dt;
      p.vy += ay * accelY * dt;

      if (ax === 0 && ay === 0) {
        p.vy += Math.sin(this.animTime * 2.0) * 14 * dt;
      }

      const drag = Math.pow(p.boostTimer > 0 ? 0.66 : 0.44, dt);
      p.vx *= drag;
      p.vy *= drag;

      const maxSpd = p.boostTimer > 0 ? 680 : 415;
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > maxSpd) {
        p.vx = (p.vx / spd) * maxSpd;
        p.vy = (p.vy / spd) * maxSpd;
      }

      // --- COSMIC PULSE BOOST (`Space` / `Shift` / `X` / Double-Tap Dash) ---
      const wantsPulse = input.jumpPressed || input.dashPressed || input.miniDashDir !== 0;
      if (wantsPulse && p.boostCooldown <= 0) {
        p.boostTimer = 0.44;
        p.boostCooldown = 0.78;
        let dirX = ax !== 0 || ay !== 0 ? ax : (input.miniDashDir || p.facing);
        let dirY = ax !== 0 || ay !== 0 ? ay : 0;
        const dLen = Math.hypot(dirX, dirY) || 1;
        dirX /= dLen; dirY /= dLen;
        p.vx = p.vx * 0.42 + dirX * 520;
        p.vy = p.vy * 0.42 + dirY * 520;
        p.spinVel = p.facing * 9.5;
        p.scaleX = 1.24;
        p.scaleY = 0.80;
        this.shockwaves.push({ x: p.x, y: p.y, r: 18, maxR: 145, life: 0.34, maxLife: 0.34, color: '#7ef8ff' });
        this.game.audio.playSfx('dash');
        this.game.effects.triggerShake(4, 0.14);
        this.game.effects.spawnBurst((p.x - this.cameraX) * this.zoom, (p.y - this.cameraY) * this.zoom, '#7ef8ff', 14);
      }

      // Pixel stardust thruster puffs
      if ((Math.abs(ax) > 0.05 || Math.abs(ay) > 0.05 || p.boostTimer > 0) && Math.random() < 0.74) {
        const backX = p.x - (ax !== 0 ? ax : p.facing) * 20;
        const backY = p.y - ay * 16 + 4;
        this.thrusterPuffs.push({
          x: backX + (Math.random() - 0.5) * 8,
          y: backY + (Math.random() - 0.5) * 8,
          vx: -p.vx * 0.28 - ax * 95 + (Math.random() - 0.5) * 40,
          vy: -p.vy * 0.28 - ay * 95 + (Math.random() - 0.5) * 40,
          size: p.boostTimer > 0 ? 7 : 5,
          life: 0.38,
          maxLife: 0.38,
          color: p.boostTimer > 0 ? '#ffd22b' : Math.random() < 0.5 ? '#7ef8ff' : '#ffffff'
        });
      }

      // Integrate position + soft corridor walls
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const padX = 56, minY = 76, maxY = this.worldHeight - 110;
      if (p.x < padX) { p.x = padX; p.vx = Math.abs(p.vx) * 0.6; }
      else if (p.x > this.worldWidth - padX) { p.x = this.worldWidth - padX; p.vx = -Math.abs(p.vx) * 0.6; }
      if (p.y < minY) { p.y = minY; p.vy = Math.abs(p.vy) * 0.65; }
      else if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy) * 0.65; }

      const targetAngle = Math.max(-0.48, Math.min(0.48, (p.vy * 0.0012) * p.facing));
      if (Math.abs(p.spinVel) > 0.15) {
        p.angle += p.spinVel * dt;
        p.spinVel *= Math.pow(0.05, dt);
      } else {
        p.spinVel = 0;
        const wrapped = ((p.angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        p.angle = wrapped + (targetAngle - wrapped) * Math.min(1, dt * 6);
      }

      p.trail.unshift({ x: p.x, y: p.y, boost: p.boostTimer > 0 });
      if (p.trail.length > 16) p.trail.pop();

      // --- ASTEROIDS: GRAVITY-WELL SLINGSHOTS, PINBALL BOUNCES & SHATTERABLE CRYSTAL PINATAS! ---
      for (let i = 0; i < this.asteroids.length; i++) {
        const a = this.asteroids[i];
        if (a.broken) continue;
        a.rot += a.rotSpd * dt;
        if (a.squashTimer > 0) a.squashTimer = Math.max(0, a.squashTimer - dt);
        if (a.slingshotCd > 0) a.slingshotCd = Math.max(0, a.slingshotCd - dt);

        const ayPos = a.y + Math.sin(this.animTime * a.bobSpd + a.phase) * a.bobAmp;
        const dx = p.x - a.x;
        const dy = p.y - ayPos;
        const dist = Math.hypot(dx, dy);

        // Magnetic Gravity-Well Slingshot pull (Mario Galaxy orbital curve!)
        if (a.gravityR > 0 && dist < a.gravityR && dist > a.r + p.r + 4) {
          const pullStrength = (1 - dist / a.gravityR) * 340;
          p.vx -= (dx / dist) * pullStrength * dt;
          p.vy -= (dy / dist) * pullStrength * dt;
          // Tangential orbital glide boost!
          if (a.slingshotCd <= 0 && Math.hypot(p.vx, p.vy) > 250) {
            a.slingshotCd = 1.6;
            this._awardCombo(p.x, p.y, 'SLINGSHOT!', 3, '#7ef8ff');
            this.game.audio.playSfx('coin', { rate: 1.32 });
          }
        }

        const minDist = a.r + p.r;
        if (dist < minDist + (a.crystal && p.boostTimer > 0 ? 18 : 0) && dist > 0.001) {
          if (a.crystal && p.boostTimer > 0) {
            // SHATTER CRACKED CRYSTAL ASTEROID! (+6 Coins + INSTANT Pulse Reset + Shards!)
            a.broken = true;
            p.boostCooldown = 0; // Instant Pulse Reset for chaining!
            this.hitStopTimer = 0.038;
            for (let k = 0; k < 10; k++) {
              const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
              const sp = 140 + Math.random() * 220;
              this.shards.push({
                x: a.x, y: ayPos,
                vx: Math.cos(ang) * sp + p.vx * 0.25,
                vy: Math.sin(ang) * sp + p.vy * 0.25,
                size: 8 + (k % 3) * 4,
                rot: Math.random() * 6,
                vrot: (Math.random() - 0.5) * 14,
                color: k % 2 === 0 ? '#7ef8ff' : '#7b6891',
                life: 0.72
              });
            }
            this.shockwaves.push({ x: a.x, y: ayPos, r: a.r * 0.5, maxR: a.r * 2.6, life: 0.34, maxLife: 0.34, color: '#7ef8ff' });
            this.game.audio.playSfx('crate', { rate: 1.25 });
            this.game.effects.triggerShake(6, 0.16);
            this.game.effects.spawnBurst((a.x - this.cameraX) * this.zoom, (ayPos - this.cameraY) * this.zoom, '#7ef8ff', 20);
            this._awardCombo(a.x, ayPos, 'SHATTER!', 6, '#7ef8ff');
          } else {
            // Satisfying Elastic Pinball Asteroid Bounce!
            const nx = dx / dist, ny = dy / dist;
            p.x = a.x + nx * (minDist + 2);
            p.y = ayPos + ny * (minDist + 2);
            const vn = p.vx * nx + p.vy * ny;
            const bounceSpd = Math.max(275, Math.abs(vn) * 1.15);
            p.vx = p.vx - vn * nx + nx * bounceSpd;
            p.vy = p.vy - vn * ny + ny * bounceSpd;
            p.spinVel = (nx >= 0 ? 1 : -1) * 7.0;
            a.squashTimer = 0.26;
            this.coinsCollected += 1;
            this.game.audio.playSfx('spring', { rate: 1.18 });
            this.game.effects.spawnBurst(
              (a.x + nx * a.r - this.cameraX) * this.zoom,
              (ayPos + ny * a.r - this.cameraY) * this.zoom,
              '#a8e8ff',
              10
            );
            this.game.effects.addPopup(
              (p.x - this.cameraX) * this.zoom,
              (p.y - this.cameraY) * this.zoom - 26,
              'PINBALL! +1',
              '#9cf4ff',
              12
            );
          }
        }
      }

      // --- ORBITAL GRAVITY BOOST RINGS ---
      for (let i = 0; i < this.boostRings.length; i++) {
        const ring = this.boostRings[i];
        if (ring.cooldown > 0) ring.cooldown = Math.max(0, ring.cooldown - dt);
        if (ring.cooldown <= 0 && Math.hypot(p.x - ring.x, p.y - ring.y) < ring.r + p.r) {
          ring.cooldown = 0.85;
          p.vx = Math.cos(ring.angle) * ring.power;
          p.vy = Math.sin(ring.angle) * ring.power;
          p.boostTimer = Math.max(p.boostTimer, 0.68);
          p.boostCooldown = 0;
          p.spinVel = 10.5;
          this.shockwaves.push({ x: ring.x, y: ring.y, r: ring.r * 0.7, maxR: ring.r * 2.5, life: 0.35, maxLife: 0.35, color: '#ffd22b' });
          this.game.audio.playSfx('dash', { rate: 1.22 });
          this.game.effects.triggerShake(5, 0.16);
          this.game.effects.spawnBurst((ring.x - this.cameraX) * this.zoom, (ring.y - this.cameraY) * this.zoom, '#ffd22b', 16);
          this._awardCombo(ring.x, ring.y, 'HYPER DRIFT!', 3, '#ffd22b');
        }
      }

      // --- ROTATING PIXEL-ART SOLAR SATELLITES ---
      for (let i = 0; i < this.satellites.length; i++) {
        const sat = this.satellites[i];
        sat.angle += sat.rotSpeed * dt;
        const cosA = Math.cos(sat.angle), sinA = Math.sin(sat.angle);
        const relX = p.x - sat.x, relY = p.y - sat.y;
        const along = relX * cosA + relY * sinA;
        const perp = -relX * sinA + relY * cosA;
        const hitCore = Math.hypot(relX, relY) < 22 + p.r;
        const hitWing = Math.abs(along) < sat.armLen + p.r * 0.55 && Math.abs(perp) < 14 + p.r * 0.6;
        if (hitCore || hitWing) {
          if (p.boostTimer > 0) {
            const len = Math.hypot(relX, relY) || 1;
            p.vx = (relX / len) * 340;
            p.vy = (relY / len) * 340;
            this.game.audio.playSfx('spring');
            this.game.effects.spawnBurst((p.x - this.cameraX) * this.zoom, (p.y - this.cameraY) * this.zoom, '#7ef8ff', 10);
          } else {
            this._damagePlayer(sat.x, sat.y);
          }
        }
      }

      // --- TELEGRAPHED SHOOTING COMETS (Weave past OR Pulse-Smash for +8!) ---
      for (let i = 0; i < this.comets.length; i++) {
        const cm = this.comets[i];
        if (cm.state === 'idle') {
          cm.timer -= dt;
          if (cm.timer <= 0 && Math.abs(p.x - cm.startX) < 950) {
            cm.state = 'warn';
            cm.timer = cm.warnDur;
            cm.x = cm.startX;
            cm.y = cm.startY;
          }
        } else if (cm.state === 'warn') {
          cm.timer -= dt;
          if (cm.timer <= 0) cm.state = 'fly';
        } else if (cm.state === 'fly') {
          cm.x += cm.vx * dt;
          cm.y += cm.vy * dt;
          if (Math.hypot(p.x - cm.x, p.y - cm.y) < cm.r + p.r + (p.boostTimer > 0 ? 16 : 0)) {
            if (p.boostTimer > 0) {
              cm.state = 'idle';
              cm.timer = cm.cycle;
              p.boostCooldown = 0;
              this.hitStopTimer = 0.04;
              this.game.audio.playSfx('stomp', { rate: 1.35 });
              this.game.effects.triggerShake(7, 0.18);
              this.game.effects.spawnBurst((cm.x - this.cameraX) * this.zoom, (cm.y - this.cameraY) * this.zoom, '#ffd22b', 20);
              this._awardCombo(cm.x, cm.y, 'COMET BREAK!', 8, '#ffd22b');
            } else {
              cm.state = 'idle';
              cm.timer = cm.cycle;
              this._damagePlayer(cm.x, cm.y);
            }
          }
          if (cm.x < cm.startX - 1100 || cm.y > this.worldHeight + 80) {
            cm.state = 'idle';
            cm.timer = cm.cycle;
          }
        }
      }

      // --- FLOATING ASTRONAUT DROP BEARS (Pulse-Smash resets cooldown for Multi-Smash Chains!) ---
      for (let i = 0; i < this.bears.length; i++) {
        const b = this.bears[i];
        if (!b.alive) continue;
        b.x = b.homeX + Math.cos(this.animTime * b.speed + b.phase) * b.orbitRx;
        b.y = b.homeY + Math.sin(this.animTime * b.speed + b.phase) * b.orbitRy;

        const dist = Math.hypot(p.x - b.x, p.y - b.y);
        const smashRadius = p.boostTimer > 0 ? b.r + p.r + 24 : b.r + p.r - 2;
        if (dist < smashRadius) {
          if (p.boostTimer > 0) {
            b.alive = false;
            this.bearsSmashed++;
            p.boostCooldown = 0; // Instant Pulse Reset for thrilling Bear Squadron chains!
            this.hitStopTimer = 0.04;
            this.knockedBears.push({
              x: b.x, y: b.y,
              vx: p.vx * 0.8 + (b.x - p.x) * 4,
              vy: p.vy * 0.8 - 180,
              rot: 0, rotSpd: 14, life: 1.1
            });
            this.game.audio.playSfx('stomp', { rate: 1.15 + Math.min(0.4, this.comboCount * 0.06) });
            this.game.effects.triggerShake(6, 0.16);
            this.game.effects.spawnBurst((b.x - this.cameraX) * this.zoom, (b.y - this.cameraY) * this.zoom, '#ffd22b', 18);
            this._awardCombo(b.x, b.y, 'ORBITAL SMASH!', 5, '#ffd22b');
          } else {
            this._damagePlayer(b.x, b.y);
          }
        }
      }

      // --- FLOATING COINS (with Silky Pulse Magnet!) ---
      const magnetR = p.boostTimer > 0 ? 180 : 62;
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        const cy = c.baseY + Math.sin(this.animTime * 2.4 + c.phase) * 7;
        const dx = p.x - c.x, dy = p.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < magnetR && dist > 1) {
          const pull = p.boostTimer > 0 ? 590 : 230;
          c.x += (dx / dist) * pull * dt;
          c.baseY += (dy / dist) * pull * dt;
        }
        if (dist < p.r + 18) {
          c.collected = true;
          this.coinsCollected++;
          this.game.audio.playSfx('coin');
          this.game.effects.spawnBurst((c.x - this.cameraX) * this.zoom, (cy - this.cameraY) * this.zoom, '#ffd22b', 6);
        }
      }

      // --- 3 GUM STARS ---
      for (let i = 0; i < this.gumStars.length; i++) {
        const gs = this.gumStars[i];
        if (gs.collected) continue;
        const sy = gs.y + Math.sin(this.animTime * 2.8 + i) * 9;
        if (Math.hypot(p.x - gs.x, p.y - sy) < p.r + 28) {
          gs.collected = true;
          this.starsCollected[gs.index] = true;
          this.game.audio.playSfx('star');
          this.game.effects.triggerFlash('#fff6b0', 0.25);
          this.game.effects.spawnBurst((gs.x - this.cameraX) * this.zoom, (sy - this.cameraY) * this.zoom, '#ffd22b', 22);
          this.game.effects.addPopup((gs.x - this.cameraX) * this.zoom, (sy - this.cameraY) * this.zoom - 30, 'GUM STAR ' + (gs.index + 1) + '!', '#ffd22b', 15);
        }
      }

      // --- VEGEMITE SPACE SHIELDS ---
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        const sy = sh.y + Math.sin(this.animTime * 2.4 + i) * 8;
        if (Math.hypot(p.x - sh.x, p.y - sy) < p.r + 26) {
          sh.collected = true;
          p.shieldActive = true;
          this.game.audio.playSfx('star');
          this.game.effects.spawnBurst((sh.x - this.cameraX) * this.zoom, (sy - this.cameraY) * this.zoom, '#4ef2ff', 16);
          this.game.effects.addPopup((sh.x - this.cameraX) * this.zoom, (sy - this.cameraY) * this.zoom - 26, 'ORBIT SHIELD!', '#7ef8ff', 14);
        }
      }

      // --- GOAL: GOLDEN OUTBACK ORBITAL CAPSULE ---
      if (Math.hypot(p.x - this.goal.x, p.y - this.goal.y) < this.goal.r + p.r) {
        this.completed = true;
        this.finishTimer = 0;
        this.game.audio.playSfx('clear');
        this.game.effects.triggerFlash('#b8f8ff', 0.42);
        this.game.effects.spawnBurst((this.goal.x - this.cameraX) * this.zoom, (this.goal.y - this.cameraY) * this.zoom, '#ffd22b', 32);
        this.game.effects.showBanner('CAPSULE DOCKED!', 'ORBITAL DRIFT COMPLETE!', 1.5);
      }

      const targetCamX = Math.max(0, Math.min(this.worldWidth - this.viewW, p.x - this.viewW * 0.42 + p.vx * 0.16));
      const targetCamY = Math.max(0, Math.min(this.worldHeight - this.viewH, p.y - this.viewH * 0.5 + p.vy * 0.12));
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 6.5);

      this._updateEffectsOnly(dt);
    }

    _updateEffectsOnly(dt) {
      for (let i = this.thrusterPuffs.length - 1; i >= 0; i--) {
        const pf = this.thrusterPuffs[i];
        pf.x += pf.vx * dt; pf.y += pf.vy * dt; pf.life -= dt;
        if (pf.life <= 0) this.thrusterPuffs.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        const prog = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.r = 18 + (sw.maxR - 18) * prog;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const sh = this.shards[i];
        sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.rot += sh.vrot * dt; sh.life -= dt;
        if (sh.life <= 0) this.shards.splice(i, 1);
      }
      for (let i = this.knockedBears.length - 1; i >= 0; i--) {
        const kb = this.knockedBears[i];
        kb.x += kb.vx * dt; kb.y += kb.vy * dt; kb.rot += kb.rotSpd * dt; kb.life -= dt;
        if (kb.life <= 0) this.knockedBears.splice(i, 1);
      }
      this.game.effects.update(dt, this.cfg.STAGES[2], true);
    }

    _damagePlayer(srcX, srcY) {
      const p = this.player;
      if (p.invulnTimer > 0) return;

      const dx = p.x - srcX, dy = p.y - srcY;
      const len = Math.hypot(dx, dy) || 1;
      p.vx = (dx / len) * 290;
      p.vy = (dy / len) * 290;
      p.spinVel = 8.5;
      this.comboCount = 0;

      if (p.shieldActive) {
        p.shieldActive = false;
        p.invulnTimer = 1.4;
        this.game.audio.playTone('shieldBreak');
        this.game.effects.triggerShake(5, 0.16);
        this.game.effects.spawnBurst((p.x - this.cameraX) * this.zoom, (p.y - this.cameraY) * this.zoom, '#7ef8ff', 14);
        this.game.effects.addPopup((p.x - this.cameraX) * this.zoom, (p.y - this.cameraY) * this.zoom - 26, 'SHIELD SAVED!', '#7ef8ff', 14);
        return;
      }

      p.lives--;
      p.invulnTimer = 1.65;
      this.game.audio.playSfx('crate');
      this.game.effects.triggerShake(9, 0.24);
      this.game.effects.triggerFlash('#ff4d4d', 0.25);
      this.game.effects.spawnBurst((p.x - this.cameraX) * this.zoom, (p.y - this.cameraY) * this.zoom, '#ff6b6b', 16);

      if (p.lives <= 0 && this.callbacks.onPlayerDefeated) {
        this.callbacks.onPlayerDefeated();
      }
    }

    render(ctx) {
      this.W = this.cfg.WIDTH;
      this.H = this.cfg.HEIGHT;
      this.viewW = this.W / this.zoom;
      this.viewH = this.H / this.zoom;
      const W = this.W, H = this.H, t = this.animTime;

      // 1. Custom 16-bit Pixel-Art Space Above Australia Panorama + Foreground Twinkling Stars!
      this._renderSpaceBackdrop(ctx, W, H, t);

      // 2. World-Space Zoomed Layer
      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.cameraX, -this.cameraY);

      this._renderAsteroids(ctx, t);
      this._renderBoostRings(ctx, t);
      this._renderSatellites(ctx, t);
      this._renderComets(ctx, t);
      this._renderCoins(ctx, t);
      this._renderShields(ctx, t);
      this._renderGumStars(ctx, t);
      this._renderBears(ctx, t);
      this._renderGoalCapsule(ctx, t);
      this._renderThrusterPuffs(ctx);
      this._renderShards(ctx);
      this._renderShockwaves(ctx);
      this._renderPlayer(ctx, t);

      ctx.restore();

      // 3. Screen-Space Foreground FX & Cohesive Pixel-Art HUD
      this.game.effects.drawForeground(ctx);
      this._renderHud(ctx, W, H);
    }

    _renderSpaceBackdrop(ctx, W, H, t) {
      const bgImg = this.game.assets.get('storyBgSpace');
      if (bgImg) {
        // Seamless horizontal parallax pan across the 16:9 Space Above Australia pixel panorama (cover-scaled, zero stretch!)
        const aspect = (bgImg.naturalWidth || bgImg.width || 1280) / Math.max(1, bgImg.naturalHeight || bgImg.height || 720);
        let drawH = H;
        let drawW = Math.ceil(drawH * aspect);
        if (drawW < W) {
          drawW = W;
          drawH = Math.ceil(drawW / Math.max(0.2, aspect));
        }
        const scrollFrac = Math.max(0, Math.min(1, this.cameraX / Math.max(1, this.worldWidth - this.viewW)));
        const maxPan = Math.max(0, drawW - W);
        const drawX = -Math.round(scrollFrac * maxPan);
        const drawY = -Math.round(Math.max(0, drawH - H) * 0.5);
        ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#04081a');
        grad.addColorStop(0.65, '#0b163b');
        grad.addColorStop(1, '#14386e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // Subtle foreground parallax twinkling pixel stars for crisp depth while drifting!
      for (let i = 0; i < this.fgStars.length; i++) {
        const s = this.fgStars[i];
        const sx = ((s.x - this.cameraX * s.parallax) % W + W) % W;
        const sy = ((s.y - this.cameraY * s.parallax * 0.4) % (H * 0.72) + H * 0.72) % (H * 0.72);
        const alpha = 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.0 + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // Ambient distant shooting stars
      for (let i = 0; i < this.shootingStars.length; i++) {
        const s = this.shootingStars[i];
        const sx = (s.x - this.cameraX) * this.zoom;
        const sy = (s.y - this.cameraY) * this.zoom;
        const a = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.strokeStyle = `rgba(180, 248, 255, ${a * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - s.vx * 0.04, sy - s.vy * 0.04);
        ctx.stroke();
        ctx.restore();
      }
    }

    _renderAsteroids(ctx, t) {
      const astSpr = this.game.assets.get('runSpaceAsteroid');
      for (let i = 0; i < this.asteroids.length; i++) {
        const a = this.asteroids[i];
        if (a.broken) continue;
        if (a.x + Math.max(a.r, a.gravityR) < this.cameraX - 60 || a.x - Math.max(a.r, a.gravityR) > this.cameraX + this.viewW + 60) continue;
        const ay = a.y + Math.sin(t * a.bobSpd + a.phase) * a.bobAmp;

        // Magnetic Gravity-Well Dotted Orbital Ring!
        if (a.gravityR > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(126, 248, 255, ${0.26 + 0.12 * Math.sin(t * 4 + a.phase)})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 12]);
          ctx.beginPath();
          ctx.arc(Math.round(a.x), Math.round(ay), a.gravityR, t * 0.6, t * 0.6 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(100, 232, 255, 0.06)';
          ctx.beginPath();
          ctx.arc(Math.round(a.x), Math.round(ay), a.gravityR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const squash = a.squashTimer > 0 ? 1 + Math.sin(a.squashTimer * 28) * 0.16 : 1;
        ctx.save();
        ctx.translate(Math.round(a.x), Math.round(ay));
        ctx.rotate(a.rot);
        ctx.scale(squash, 2 - squash);

        // Pulsing Cyan Halo on Shatterable Crystal Pinatas!
        if (a.crystal) {
          ctx.fillStyle = `rgba(126, 248, 255, ${0.24 + 0.14 * Math.sin(t * 8)})`;
          ctx.beginPath();
          ctx.arc(0, 0, a.r + 12, 0, Math.PI * 2);
          ctx.fill();
        }

        if (astSpr) {
          const d = a.r * 2.15;
          ctx.drawImage(astSpr, -d / 2, -d / 2, d, d);
        } else {
          ctx.fillStyle = '#5a5368';
          ctx.beginPath(); ctx.arc(0, 0, a.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#181422'; ctx.lineWidth = 3; ctx.stroke();
        }

        // Glowing cyan fracture lines across Crystal Pinatas so players know "PULSE SMASH ME!"
        if (a.crystal) {
          ctx.strokeStyle = '#7ef8ff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-a.r * 0.6, -a.r * 0.45);
          ctx.lineTo(-4, -2);
          ctx.lineTo(a.r * 0.55, a.r * 0.4);
          ctx.moveTo(a.r * 0.4, -a.r * 0.5);
          ctx.lineTo(-4, -2);
          ctx.lineTo(-a.r * 0.35, a.r * 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _renderBoostRings(ctx, t) {
      for (let i = 0; i < this.boostRings.length; i++) {
        const ring = this.boostRings[i];
        if (ring.x + 90 < this.cameraX || ring.x - 90 > this.cameraX + this.viewW) continue;
        const pulse = 1 + Math.sin(t * 6 + i) * 0.06;
        ctx.save();
        ctx.translate(ring.x, ring.y);
        ctx.rotate(ring.angle);
        ctx.strokeStyle = 'rgba(126, 248, 255, 0.35)';
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.ellipse(0, 0, 18 * pulse, ring.r * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, 0, 16 * pulse, ring.r * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7ef8ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 0, 10 * pulse, (ring.r - 8) * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        const shift = ((t * 48) % 20) - 10;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(shift - 8, -10); ctx.lineTo(shift + 6, 0); ctx.lineTo(shift - 8, 10); ctx.stroke();
        ctx.restore();
      }
    }

    _renderSatellites(ctx, t) {
      const satSpr = this.game.assets.get('runSpaceSatellite');
      for (let i = 0; i < this.satellites.length; i++) {
        const sat = this.satellites[i];
        if (sat.x + 120 < this.cameraX || sat.x - 120 > this.cameraX + this.viewW) continue;
        ctx.save();
        ctx.translate(Math.round(sat.x), Math.round(sat.y));
        ctx.rotate(sat.angle);
        if (satSpr) {
          const w = sat.armLen * 2.08;
          const h = w * (satSpr.height / Math.max(1, satSpr.width));
          ctx.drawImage(satSpr, -w / 2, -h / 2, w, h);
        } else {
          ctx.fillStyle = '#0e497a'; ctx.fillRect(-sat.armLen, -13, sat.armLen * 2, 26);
          ctx.fillStyle = '#e8a825'; ctx.fillRect(-20, -18, 40, 36);
        }
        ctx.restore();
      }
    }

    _renderComets(ctx, t) {
      for (let i = 0; i < this.comets.length; i++) {
        const cm = this.comets[i];
        if (cm.state === 'warn') {
          ctx.save();
          ctx.strokeStyle = `rgba(255, 130, 64, ${0.4 + 0.35 * Math.sin(t * 24)})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 10]);
          ctx.beginPath();
          ctx.moveTo(cm.startX, cm.startY);
          ctx.lineTo(cm.startX + cm.vx * 1.6, cm.startY + cm.vy * 1.6);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (cm.state === 'fly') {
          ctx.save();
          // Fiery pixel comet tail
          ctx.strokeStyle = 'rgba(255, 180, 56, 0.72)';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(cm.x, cm.y);
          ctx.lineTo(cm.x - cm.vx * 0.14, cm.y - cm.vy * 0.14);
          ctx.stroke();
          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(cm.x, cm.y);
          ctx.lineTo(cm.x - cm.vx * 0.09, cm.y - cm.vy * 0.09);
          ctx.stroke();
          const bSpr = this.game.assets.get('runSpaceAsteroid');
          if (bSpr) ctx.drawImage(bSpr, cm.x - 24, cm.y - 24, 48, 48);
          else { ctx.fillStyle = '#ff6a2b'; ctx.beginPath(); ctx.arc(cm.x, cm.y, 18, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
      }
    }

    _renderCoins(ctx, t) {
      const coinImg = this.game.assets.getAnimFrame('coinSpin', t, 8, 'runCoinGum');
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        if (c.x < this.cameraX - 40 || c.x > this.cameraX + this.viewW + 40) continue;
        const cy = c.baseY + Math.sin(t * 2.4 + c.phase) * 7;
        if (coinImg) ctx.drawImage(coinImg, Math.round(c.x - 14), Math.round(cy - 14), 28, 28);
        else { ctx.fillStyle = '#ffd22b'; ctx.beginPath(); ctx.arc(c.x, cy, 11, 0, Math.PI * 2); ctx.fill(); }
      }
    }

    _renderShields(ctx, t) {
      const veg = this.game.assets.get('pickupShield');
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        const sy = sh.y + Math.sin(t * 2.4 + i) * 8;
        ctx.save();
        ctx.translate(sh.x, sy);
        ctx.fillStyle = 'rgba(100, 236, 255, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7ef8ff'; ctx.lineWidth = 2.5; ctx.stroke();
        if (veg) {
          ctx.drawImage(veg, -16, -18, 32, 36);
        } else {
          ctx.fillStyle = '#ffd22b'; ctx.fillRect(-11, -14, 22, 28);
          ctx.fillStyle = '#1b1108'; ctx.fillRect(-8, -8, 16, 18);
          ctx.fillStyle = '#e52521'; ctx.fillRect(-7, -2, 14, 8);
        }
        ctx.restore();
      }
    }

    _renderGumStars(ctx, t) {
      for (let i = 0; i < this.gumStars.length; i++) {
        const gs = this.gumStars[i];
        if (gs.collected) continue;
        const sy = gs.y + Math.sin(t * 2.8 + i) * 9;
        ctx.save();
        ctx.translate(gs.x, sy);
        ctx.fillStyle = 'rgba(255, 210, 43, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, 32 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(Math.sin(t * 2.5 + i) * 0.22);
        this._drawPixelStar(ctx, 0, 0, 20, '#ffd22b', '#ff8c1a');
        ctx.restore();
      }
    }

    _renderBears(ctx, t) {
      const assets = this.game.assets;
      const bearImg = assets.getAnimFrame('runnerFlyBear', t, 8, 'runBearFly2') || assets.get('bear');
      for (let i = 0; i < this.bears.length; i++) {
        const b = this.bears[i];
        if (!b.alive) continue;
        if (b.x < this.cameraX - 80 || b.x > this.cameraX + this.viewW + 80) continue;
        ctx.save();
        ctx.translate(Math.round(b.x), Math.round(b.y));
        ctx.rotate(Math.sin(t * 2.4 + b.phase) * 0.24);
        if (bearImg) ctx.drawImage(bearImg, -36, -28, 72, 56);
        else { ctx.fillStyle = '#75665e'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); }
        // Pixel Space Helmet Bubble around Astronaut Drop Bear's head!
        ctx.fillStyle = 'rgba(130, 242, 255, 0.24)';
        ctx.beginPath(); ctx.arc(0, -4, 23, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9bf6ff'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -17, 6, 4);
        ctx.restore();
      }
      for (let i = 0; i < this.knockedBears.length; i++) {
        const kb = this.knockedBears[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, kb.life);
        ctx.translate(kb.x, kb.y);
        ctx.rotate(kb.rot);
        if (bearImg) ctx.drawImage(bearImg, -30, -24, 60, 48);
        ctx.restore();
      }
    }

    _renderGoalCapsule(ctx, t) {
      const g = this.goal;
      if (g.x + 180 < this.cameraX) return;
      const bob = Math.sin(t * 2.2) * 10;
      const capSpr = this.game.assets.get('runSpaceCapsule');

      ctx.save();
      ctx.translate(g.x, g.y + bob);
      const rPulse = 78 + Math.sin(t * 5) * 8;
      ctx.fillStyle = 'rgba(72, 242, 168, 0.14)';
      ctx.beginPath(); ctx.arc(0, 0, rPulse + 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5cffb2';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, rPulse, t, t + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      if (capSpr) {
        const h = 118;
        const w = h * (capSpr.width / Math.max(1, capSpr.height));
        ctx.drawImage(capSpr, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = '#241a14'; ctx.fillRect(-34, -44, 68, 88);
        ctx.fillStyle = '#ffd22b'; ctx.fillRect(-30, -48, 60, 18);
      }

      ctx.font = '8px "PressStart2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#071222'; ctx.fillText('ORBITAL CAPSULE', 1, -69);
      ctx.fillStyle = '#5cffb2'; ctx.fillText('ORBITAL CAPSULE', 0, -70);
      ctx.restore();
    }

    _renderThrusterPuffs(ctx) {
      for (let i = 0; i < this.thrusterPuffs.length; i++) {
        const pf = this.thrusterPuffs[i];
        const a = Math.max(0, pf.life / pf.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = pf.color;
        const s = Math.max(2, Math.round(pf.size * a));
        ctx.fillRect(Math.round(pf.x - s * 0.5), Math.round(pf.y - s * 0.5), s, s);
        ctx.restore();
      }
    }

    _renderShards(ctx) {
      for (let i = 0; i < this.shards.length; i++) {
        const sh = this.shards[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, sh.life * 2));
        ctx.translate(Math.round(sh.x), Math.round(sh.y));
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.fillRect(-sh.size / 2, -sh.size / 2, sh.size, sh.size);
        ctx.strokeStyle = '#141222';
        ctx.lineWidth = 2;
        ctx.strokeRect(-sh.size / 2, -sh.size / 2, sh.size, sh.size);
        ctx.restore();
      }
    }

    _renderShockwaves(ctx) {
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        const a = Math.max(0, sw.life / sw.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4 * a + 1.5;
        ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    _renderPlayer(ctx, t) {
      const p = this.player;
      const assets = this.game.assets;

      if (p.trail.length > 2) {
        ctx.save();
        for (let i = 1; i < p.trail.length; i++) {
          const prev = p.trail[i - 1], cur = p.trail[i];
          const a = (1 - i / p.trail.length) * (cur.boost ? 0.68 : 0.30);
          ctx.strokeStyle = cur.boost ? `rgba(255, 210, 43, ${a})` : `rgba(126, 248, 255, ${a})`;
          ctx.lineWidth = (1 - i / p.trail.length) * (cur.boost ? 14 : 7);
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(cur.x, cur.y); ctx.stroke();
        }
        ctx.restore();
      }

      if (p.invulnTimer > 0 && Math.floor(t * 16) % 2 === 0) return;

      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.rotate(p.angle);
      ctx.scale((p.facing < 0 ? -1 : 1) * p.scaleX, p.scaleY);

      const customSpace = assets.get('runPlayerSpace');

      if (Math.abs(p.thrustX) > 0.05 || Math.abs(p.thrustY) > 0.05 || p.boostTimer > 0) {
        const fl = p.boostTimer > 0 ? 19 + Math.sin(t * 50) * 5 : 10 + Math.sin(t * 40) * 3;
        ctx.fillStyle = p.boostTimer > 0 ? '#ffd22b' : '#7ef8ff';
        const jetX = customSpace ? -22 : -20;
        ctx.beginPath(); ctx.moveTo(jetX, -4); ctx.lineTo(jetX - fl, 2); ctx.lineTo(jetX, 9); ctx.closePath(); ctx.fill();
      }

      if (customSpace) {
        // Dedicated stylised Zero-G Astronaut sprite (already wears retro spacesuit, jetpack & glass helmet over bush hat!)
        ctx.drawImage(customSpace, -26, -32, 52, 64);
      } else {
        // Classic Pixel Oxygen Jetpack + Bushwalker + Glass Bubble Helmet
        ctx.fillStyle = '#d6e4f0'; ctx.fillRect(-20, -10, 12, 22);
        ctx.fillStyle = '#ff5938'; ctx.fillRect(-18, -7, 8, 6);
        ctx.strokeStyle = '#182433'; ctx.lineWidth = 2; ctx.strokeRect(-20, -10, 12, 22);

        const sprite = p.boostTimer > 0
          ? (assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump'))
          : (assets.get('runPlayerJump') || assets.get('playerRight') || assets.get('playerIdle'));
        if (sprite) ctx.drawImage(sprite, -22, -28, 44, 54);
        else { ctx.fillStyle = '#111111'; ctx.fillRect(-14, -22, 28, 44); }

        // Pixel Glass Space Bubble Helmet around Bushwalker's Head & Hat!
        ctx.fillStyle = 'rgba(130, 244, 255, 0.22)';
        ctx.beginPath(); ctx.arc(1, -13, 21, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.boostTimer > 0 ? '#ffd22b' : '#9cf8ff'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#e2eef8'; ctx.fillRect(-11, 4, 24, 5);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -25, 7, 4); ctx.fillRect(-13, -21, 4, 4);
      }

      if (p.boostTimer > 0) {
        ctx.strokeStyle = '#ffd22b'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(t * 40) * 3, 0, Math.PI * 2); ctx.stroke();
      } else if (p.shieldActive) {
        ctx.fillStyle = 'rgba(78, 242, 255, 0.14)';
        ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5cf4ff'; ctx.lineWidth = 2.5; ctx.stroke();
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

    _renderHud(ctx, W, H) {
      const p = this.player;
      const assets = this.game.assets;

      // Cohesive Story-Mode Top Bar (matches PlatformerEngine & CampfireTripEngine!)
      ctx.save();
      ctx.fillStyle = 'rgba(8, 14, 28, 0.72)';
      ctx.fillRect(0, 0, W, 54);

      // Pixel Hearts (left)
      for (let i = 0; i < p.maxLives; i++) {
        const hx = 14 + i * 26, hy = 10;
        ctx.fillStyle = i < p.lives ? '#ff3b3b' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(hx + 2, hy, 5, 5);
        ctx.fillRect(hx + 11, hy, 5, 5);
        ctx.fillRect(hx, hy + 4, 18, 6);
        ctx.fillRect(hx + 3, hy + 10, 12, 4);
        ctx.fillRect(hx + 6, hy + 14, 6, 3);
      }

      // Cyan PULSE Charge Bar beneath Hearts
      const ready = Math.max(0, Math.min(1, 1 - p.boostCooldown / 0.78));
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(14, 34, 72, 10);
      ctx.fillStyle = ready >= 1 ? '#7ef8ff' : '#3a7fb8';
      ctx.fillRect(14, 34, Math.round(72 * ready), 10);
      ctx.strokeStyle = '#071422'; ctx.lineWidth = 1.5; ctx.strokeRect(14, 34, 72, 10);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = ready >= 1 ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.fillText('PULSE', 92, 39);

      // 3 Pixel Gum Stars (center)
      for (let i = 0; i < 3; i++) {
        const got = this.starsCollected[i];
        this._drawPixelStar(ctx, W / 2 - 36 + i * 36, 27, 11, got ? '#ffd22b' : '#1b2842', got ? '#ff8c1a' : '#3d5480');
      }

      // Coin Icon + Counter (cleanly left of ☰ utility button!)
      const coinImg = assets.get('runCoinGum');
      if (coinImg) ctx.drawImage(coinImg, W - 144, 15, 24, 24);
      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(String(this.coinsCollected), W - 114, 28);

      // Active Cosmic Combo Pill!
      if (this.comboCount >= 2 && this.comboTimer > 0) {
        ctx.fillStyle = 'rgba(10, 20, 44, 0.85)';
        ctx.fillRect(W / 2 - 74, 60, 148, 24);
        ctx.strokeStyle = '#7ef8ff'; ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 74, 60, 148, 24);
        ctx.textAlign = 'center';
        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`ORBIT COMBO x${this.comboCount}!`, W / 2, 72);
      }

      // Bottom Orbital Progress Strip
      const barW = W - 80, barX = 40, barY = H - 24;
      const progress = Math.max(0, Math.min(1, (p.x - 180) / (this.goal.x - 180)));
      ctx.fillStyle = 'rgba(6, 14, 34, 0.72)';
      ctx.fillRect(barX - 4, barY - 4, barW + 8, 14);
      ctx.fillStyle = 'rgba(126, 248, 255, 0.25)';
      ctx.fillRect(barX, barY, barW, 6);
      ctx.fillStyle = '#7ef8ff';
      ctx.fillRect(barX, barY, Math.round(barW * progress), 6);
      ctx.fillStyle = '#ffd22b';
      ctx.beginPath(); ctx.arc(barX + barW * progress, barY + 3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5cffb2';
      ctx.fillRect(barX + barW - 4, barY - 2, 8, 10);
      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.SpaceFloatEngine = SpaceFloatEngine;
})(window);
