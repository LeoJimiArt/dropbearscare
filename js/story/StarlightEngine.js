/**
 * DROP BEAR SCARE 2.0 - Stage 1-★: STARLIGHT STAMPEDE!
 *
 * Secret High-Speed Night-Sky Flight Stage:
 *  - Opens UNDERNEATH the moonlit eucalyptus canopy, then the Bushwalker & Giant
 *    Golden Wedge-Tailed Eagle BURST STRAIGHT UP through the treetops into the
 *    sparkling night sky!
 *  - Sweeping silver-cyan moon rays, twinkling constellations, shooting stars &
 *    silhouetted eucalyptus treetops rushing below as the level pans right.
 *  - Silky 360-degree sky flight + STARLIGHT COMET DASH (Space/Shift/Jump) to
 *    zoom through rainbow multi-colored coin constellations, smash Winged Drop
 *    Bears, hit Spinning Starlight Boost Rings & collect all 3 Gum Stars!
 */
(function (global) {
  'use strict';

  const COIN_TYPES = {
    gold: { fill: '#ffd22b', rim: '#fff4a8', dark: '#b87408', val: 1, r: 12 },
    cyan: { fill: '#4af2ff', rim: '#d9feff', dark: '#0b7d99', val: 2, r: 13 },
    magenta: { fill: '#ff5cd6', rim: '#ffd4f5', dark: '#9e137d', val: 3, r: 13 },
    emerald: { fill: '#4cff9e', rim: '#d4ffe8', dark: '#0c8a4a', val: 3, r: 13 },
    rainbow: { fill: '#ffffff', rim: '#ffd22b', dark: '#a348ff', val: 5, r: 17, isRainbow: true }
  };

  class StarlightEngine {
    constructor(game, callbacks) {
      this.game = game;
      this.cfg = game.cfg || global.DBS.CONFIG;
      this.callbacks = callbacks || {};

      this.W = this.cfg.WIDTH;   // 576
      this.H = this.cfg.HEIGHT;  // 720
      // Wide-angle 0.78x flight zoom so you have sweeping sightlines of incoming coin constellations!
      this.zoom = 0.78;
      this.viewW = this.W / this.zoom; // ~738
      this.viewH = this.H / this.zoom; // ~923

      this.worldLength = 20800;
      this.scrollX = 0;
      this.baseSpeed = 320;
      this.boostSpeed = 0;
      this.animTime = 0;
      this.completed = false;
      this.finishTimer = 0;

      // Cinematic Canopy Breakthrough Intro (bursting UP from underneath the moonlit treetops!)
      this.intro = {
        active: true,
        timer: 0,
        duration: 2.05,
        burstDone: false
      };

      this.player = {
        x: 190,
        y: this.viewH + 90,
        vx: 0,
        vy: 0,
        tilt: -0.65,
        lives: 3,
        maxLives: 3,
        invulnTimer: 0,
        shieldActive: false,
        shieldTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        magnetTimer: 0,
        feverTimer: 0,
        smashCombo: 0,
        flapPhase: 0,
        trail: []
      };

      this.coinsCollected = 0;
      this.bearsSmashed = 0;
      this.starChain = 0;
      this.bestChain = 0;
      this.chainTimer = 0;
      this.feverCharge = 0;
      this.starsCollected = [false, false, false];
      this.hitStopTimer = 0;
      this._coinTintCache = Object.create(null);

      // Ambient Sparkling Sky Layers, Speed Lines & Moon Rays
      this.bgStars = Array.from({ length: 85 }, (_, i) => ({
        x: (i * 197) % this.viewW,
        y: 34 + ((i * 131) % (this.viewH - 220)),
        size: i % 5 === 0 ? 5 : i % 2 === 0 ? 3 : 2,
        speed: 14 + (i % 4) * 16,
        phase: i * 0.9,
        color: i % 4 === 0 ? '#ffd22b' : i % 4 === 1 ? '#7ef8ff' : i % 4 === 2 ? '#ff9ee8' : '#ffffff'
      }));
      this.speedLines = Array.from({ length: 18 }, (_, i) => ({
        x: (i * 97) % this.viewW,
        y: 65 + ((i * 73) % (this.viewH - 180)),
        len: 44 + (i % 4) * 28,
        speed: 980 + (i % 3) * 260
      }));
      this.shootingStars = [];
      this.shootTimer = 1.8;
      this.canopyLeaves = [];

      // Hand-Choreographed Starlight Course Objects!
      this.coins = [];
      this.rings = [];
      this.gumStars = [];
      this.bears = [];
      this.clouds = [];
      this.comets = [];
      this.shields = [];
      this.knockedBears = [];
      this.shockwaves = [];

      this._buildCourse();
    }

    _buildCourse() {
      const H = this.viewH;
      const midY = H * 0.44;

      const addCoin = (x, y, color) => {
        this.coins.push({ x, y, color: color || 'gold', collected: false, phase: x * 0.015 });
      };

      const addSineWave = (startX, count, dx, baseY, amp, freq, colors) => {
        for (let i = 0; i < count; i++) {
          const x = startX + i * dx;
          const y = baseY + Math.sin(i * freq) * amp;
          addCoin(x, y, colors[i % colors.length]);
        }
      };

      const addStarCluster = (cx, cy, r, color, centerRainbow) => {
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k / 5) * Math.PI * 2;
          addCoin(cx + Math.cos(a) * r, cy + Math.sin(a) * r, color);
          const a2 = a + Math.PI / 5;
          addCoin(cx + Math.cos(a2) * (r * 0.48), cy + Math.sin(a2) * (r * 0.48), 'gold');
        }
        if (centerRainbow) addCoin(cx, cy, 'rainbow');
      };

      const addRingWithTrail = (rx, ry, leadColor) => {
        this.rings.push({ x: rx, y: ry, r: 58, hit: false, pulse: rx * 0.01 });
        for (let k = -2; k <= 3; k++) {
          if (k === 0) continue;
          addCoin(rx + k * 54, ry, k > 0 ? 'cyan' : (leadColor || 'gold'));
        }
      };

      // ==================== SECTION 1: CANOPY BREAKTHROUGH & GOLDEN SKY WELCOME (700..3400) ====================
      addSineWave(820, 14, 62, midY + 40, 110, 0.45, ['gold', 'gold', 'cyan']);
      addRingWithTrail(1880, midY - 40, 'gold');
      addSineWave(2150, 12, 64, midY - 75, 95, 0.52, ['cyan', 'emerald', 'gold']);
      this.bears.push(
        { x: 2450, baseY: midY + 95, y: midY + 95, amp: 55, spd: 2.2, phase: 0, defeated: false },
        { x: 2980, baseY: midY - 90, y: midY - 90, amp: 60, spd: 2.4, phase: 1.5, defeated: false }
      );
      addStarCluster(3180, midY + 45, 76, 'magenta', true);

      // ==================== SECTION 2: MAGENTA CONSTELLATION FIELDS & GUM STAR #1 (3500..6800) ====================
      addSineWave(3550, 16, 62, midY, 155, 0.42, ['magenta', 'cyan', 'gold', 'emerald']);
      this.clouds.push(
        { x: 3920, y: midY + 125, r: 54, phase: 0.4 },
        { x: 4380, y: midY - 125, r: 54, phase: 1.8 }
      );
      addRingWithTrail(4720, midY, 'magenta');
      // Giant Star Constellation cradling GUM STAR #1!
      addStarCluster(5340, midY - 65, 108, 'magenta', false);
      this.gumStars.push({ id: 0, x: 5340, y: midY - 65, collected: false });
      // Epic V-Formation Winged Drop Bear Squadron (one Comet Dash smashes all 3!)
      this.bears.push(
        { x: 5050, baseY: midY + 85, y: midY + 85, amp: 55, spd: 2.4, phase: 0.6, defeated: false },
        { x: 5680, baseY: midY - 30, y: midY - 30, amp: 45, spd: 2.3, phase: 1.8, defeated: false },
        { x: 5790, baseY: midY - 105, y: midY - 105, amp: 45, spd: 2.3, phase: 1.8, defeated: false },
        { x: 5790, baseY: midY + 45, y: midY + 45, amp: 45, spd: 2.3, phase: 1.8, defeated: false },
        { x: 6220, baseY: midY + 75, y: midY + 75, amp: 65, spd: 2.6, phase: 1.1, defeated: false }
      );
      addSineWave(5860, 14, 62, midY - 95, 85, 0.5, ['emerald', 'cyan', 'gold']);
      this.shields.push({ x: 6450, y: midY + 20, collected: false });

      // ==================== SECTION 3: AURORA SWOOP & SHOOTING COMET LANES (6800..10400) ====================
      addRingWithTrail(6920, midY - 95, 'emerald');
      // Swooping Double Rainbow Ribbon (high & low choice!)
      addSineWave(7220, 16, 64, midY - 135, 65, 0.48, ['cyan', 'magenta', 'gold']);
      addSineWave(7220, 16, 64, midY + 125, 65, 0.48, ['emerald', 'gold', 'cyan']);
      this.comets.push(
        { triggerX: 7450, x: 0, y: midY, active: false, warned: false, warnTimer: 0.95, vx: -920 },
        { triggerX: 8350, x: 0, y: midY - 115, active: false, warned: false, warnTimer: 0.95, vx: -940 },
        { triggerX: 9150, x: 0, y: midY + 105, active: false, warned: false, warnTimer: 0.95, vx: -950 }
      );
      this.clouds.push(
        { x: 8580, y: midY + 85, r: 56, phase: 0.9 },
        { x: 9420, y: midY - 95, r: 56, phase: 2.4 }
      );
      addStarCluster(8920, midY - 25, 84, 'cyan', true);
      this.bears.push(
        { x: 8140, baseY: midY + 40, y: midY + 40, amp: 80, spd: 2.6, phase: 0.2, defeated: false },
        { x: 9740, baseY: midY - 45, y: midY - 45, amp: 90, spd: 2.9, phase: 1.7, defeated: false }
      );
      addRingWithTrail(10120, midY + 35, 'cyan');

      // ==================== SECTION 4: TRIPLE STAR-RING TURBO WAVE & GUM STAR #2 (10400..14200) ====================
      addSineWave(10440, 12, 60, midY + 55, 115, 0.55, ['gold', 'magenta', 'cyan']);
      addRingWithTrail(11340, midY - 115, 'gold');
      addRingWithTrail(11960, midY + 85, 'magenta');
      addRingWithTrail(12580, midY - 125, 'emerald');
      // GUM STAR #2 soaring right at the apex of the Triple Boost Ring surge!
      this.gumStars.push({ id: 1, x: 12960, y: midY - 145, collected: false });
      addStarCluster(12960, midY - 145, 74, 'emerald', false);

      this.bears.push(
        { x: 11640, baseY: midY - 20, y: midY - 20, amp: 70, spd: 2.5, phase: 0.8, defeated: false },
        { x: 12260, baseY: midY - 30, y: midY - 30, amp: 75, spd: 2.7, phase: 2.2, defeated: false },
        { x: 13450, baseY: midY + 60, y: midY + 60, amp: 95, spd: 3.0, phase: 0.5, defeated: false },
        { x: 13880, baseY: midY - 85, y: midY - 85, amp: 80, spd: 2.8, phase: 1.9, defeated: false }
      );
      addSineWave(13320, 14, 62, midY + 35, 130, 0.46, ['magenta', 'emerald', 'cyan', 'gold']);
      this.shields.push({ x: 14120, y: midY - 30, collected: false });

      // ==================== SECTION 5: MIDNIGHT CLOUD SLALOM & DROP BEAR SQUADRON (14200..17400) ====================
      this.clouds.push(
        { x: 14650, y: midY - 110, r: 58, phase: 0.2 },
        { x: 15120, y: midY + 110, r: 58, phase: 1.4 },
        { x: 15620, y: midY - 95, r: 58, phase: 2.6 },
        { x: 16120, y: midY + 115, r: 58, phase: 0.7 }
      );
      // Weaving emerald-gold-magenta slalom line threading cleanly between storm clouds!
      addSineWave(14500, 30, 62, midY, 135, 0.38, ['emerald', 'gold', 'cyan', 'magenta']);
      this.comets.push(
        { triggerX: 15850, x: 0, y: midY - 35, active: false, warned: false, warnTimer: 0.95, vx: -980 },
        { triggerX: 16720, x: 0, y: midY + 55, active: false, warned: false, warnTimer: 0.95, vx: -980 }
      );
      addStarCluster(16680, midY - 85, 86, 'gold', true);
      // Epic Midnight V-Squadron guarding the Finale Gate (dash straight through!)
      this.bears.push(
        { x: 16920, baseY: midY, y: midY, amp: 45, spd: 2.5, phase: 0.3, defeated: false },
        { x: 17040, baseY: midY - 82, y: midY - 82, amp: 45, spd: 2.5, phase: 0.3, defeated: false },
        { x: 17040, baseY: midY + 82, y: midY + 82, amp: 45, spd: 2.5, phase: 0.3, defeated: false },
        { x: 17180, baseY: midY - 150, y: midY - 150, amp: 45, spd: 2.5, phase: 0.3, defeated: false },
        { x: 17180, baseY: midY + 150, y: midY + 150, amp: 45, spd: 2.5, phase: 0.3, defeated: false }
      );

      // ==================== SECTION 6: GRAND RAINBOW CONSTELLATION FINALE & GUM STAR #3 (17400..20450) ====================
      addRingWithTrail(17620, midY, 'magenta');
      // Blazing 4-Lane Rainbow Starlight Highway straight into the Full Moon Portal!
      const rainbowOrder = ['gold', 'cyan', 'magenta', 'emerald'];
      for (let i = 0; i < 36; i++) {
        const cx = 17920 + i * 62;
        const waveY = midY + Math.sin(i * 0.35) * 95;
        addCoin(cx, waveY - 78, rainbowOrder[i % 4]);
        addCoin(cx, waveY - 26, rainbowOrder[(i + 1) % 4]);
        addCoin(cx, waveY + 26, rainbowOrder[(i + 2) % 4]);
        addCoin(cx, waveY + 78, rainbowOrder[(i + 3) % 4]);
      }
      addRingWithTrail(18680, midY - 50, 'cyan');
      addRingWithTrail(19420, midY + 35, 'gold');
      // GUM STAR #3 glowing inside a grand final Prism Starburst right before the Moon Portal!
      addStarCluster(19960, midY, 96, 'magenta', true);
      this.gumStars.push({ id: 2, x: 19960, y: midY, collected: false });
    }

    _sx(wx) {
      return (wx - this.scrollX) * this.zoom;
    }

    _sy(wy) {
      return wy * this.zoom;
    }

    update(dt, input) {
      const effects = this.game.effects;
      const audio = this.game.audio;
      const p = this.player;

      this.animTime += dt;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        effects.update(dt, this.cfg.STAGES[2], true);
        return;
      }

      // 1. Ambient twinkling stars & shooting stars
      for (let i = 0; i < this.bgStars.length; i++) {
        const s = this.bgStars[i];
        s.x -= s.speed * (1 + this.boostSpeed / 360) * dt;
        if (s.x < -12) {
          s.x = this.viewW + 12;
          s.y = 30 + Math.random() * (this.viewH - 220);
        }
      }
      this.shootTimer -= dt;
      if (this.shootTimer <= 0) {
        this.shootTimer = 1.6 + Math.random() * 2.2;
        this.shootingStars.push({
          x: this.viewW * (0.35 + Math.random() * 0.65),
          y: 20 + Math.random() * 180,
          vx: -620 - Math.random() * 240,
          vy: 190 + Math.random() * 120,
          life: 0.65,
          maxLife: 0.65
        });
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const ss = this.shootingStars[i];
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        ss.life -= dt;
        if (ss.life <= 0) this.shootingStars.splice(i, 1);
      }
      for (let i = this.canopyLeaves.length - 1; i >= 0; i--) {
        const lf = this.canopyLeaves[i];
        lf.x += lf.vx * dt;
        lf.y += lf.vy * dt;
        lf.vy += 320 * dt;
        lf.rot += lf.vrot * dt;
        lf.life -= dt;
        if (lf.life <= 0) this.canopyLeaves.splice(i, 1);
      }

      // 2. CINEMATIC CANOPY BREAKTHROUGH INTRO (Bursting UP from underneath the moonlit treetops!)
      if (this.intro.active) {
        this.intro.timer += dt;
        const t = Math.min(1, this.intro.timer / this.intro.duration);
        p.flapPhase += dt * 14;
        if (t < 0.58) {
          // Rockets steeply UPWARD through the moonlit eucalyptus canopy!
          const p1 = t / 0.58;
          const ease = 1 - Math.pow(1 - p1, 2.2);
          p.x = 130 + ease * 115;
          p.y = (this.viewH + 95) - ease * (this.viewH * 0.68);
          p.tilt = -0.72 + p1 * 0.32;
          if (!this.intro.burstDone && p1 >= 0.42) {
            this.intro.burstDone = true;
            audio.playSfx('spring', { rate: 1.15, volume: 0.62 });
            audio.playSfx('rustle', { volume: 0.55 });
            effects.triggerShake(9, 0.25);
            effects.triggerFlash('#c8fff6', 0.26);
            effects.spawnBurst(this._sx(this.scrollX + p.x), this._sy(p.y), '#6ef5b8', 26);
            effects.spawnBurst(this._sx(this.scrollX + p.x), this._sy(p.y), '#ffd22b', 22);
            for (let k = 0; k < 28; k++) {
              this.canopyLeaves.push({
                x: p.x + (Math.random() - 0.5) * 180,
                y: this.viewH * 0.72 + (Math.random() - 0.5) * 60,
                vx: (Math.random() - 0.5) * 280 - 60,
                vy: -240 - Math.random() * 240,
                rot: Math.random() * 6,
                vrot: (Math.random() - 0.5) * 10,
                size: 8 + Math.random() * 8,
                color: k % 3 === 0 ? '#6ef5b8' : k % 3 === 1 ? '#2e7d64' : '#ffd22b',
                life: 1.4,
                maxLife: 1.4
              });
            }
          }
        } else {
          // Smooth triumphant level-out into the sparkling open night sky!
          const p2 = (t - 0.58) / 0.42;
          const ease2 = 1 - Math.pow(1 - p2, 3);
          p.x = 245 - ease2 * 35;
          p.y = (this.viewH * 0.415) + Math.sin(p2 * Math.PI) * -28;
          p.tilt = -0.40 * (1 - ease2);
          this.scrollX += this.baseSpeed * ease2 * dt;
        }
        p.trail.push({ x: this.scrollX + p.x - 36, y: p.y + 8, alpha: 0.9, rainbow: true });
        for (let i = p.trail.length - 1; i >= 0; i--) {
          p.trail[i].alpha -= dt * 2.2;
          if (p.trail[i].alpha <= 0) p.trail.splice(i, 1);
        }
        if (t >= 1) {
          this.intro.active = false;
          effects.showBanner('SOAR THROUGH THE STARS!', 'MOVE: ARROWS/WASD • COMET DASH: SPACE!', 2.2);
        }
        effects.update(dt, this.cfg.STAGES[2], true);
        return;
      }

      // 3. Victory Fly-Through Moon Portal!
      if (this.completed) {
        this.finishTimer += dt;
        p.flapPhase += dt * 16;
        p.x += 540 * dt;
        p.y += (this.viewH * 0.42 - p.y) * Math.min(1, dt * 4);
        p.tilt = -0.14;
        if (Math.random() < 0.7) {
          const cols = ['#ffd22b', '#4af2ff', '#ff5cd6', '#4cff9e'];
          effects.spawnBurst(this._sx(this.scrollX + p.x), this._sy(p.y), cols[Math.floor(Math.random() * cols.length)], 8);
        }
        effects.update(dt, this.cfg.STAGES[2], true);
        if (this.finishTimer >= 1.25 && !this.finishReported) {
          this.finishReported = true;
          if (this.callbacks.onLevelClear) {
            this.callbacks.onLevelClear({
              coins: this.coinsCollected,
              stars: this.starsCollected.slice(),
              bearsStomped: this.bearsSmashed,
              bestChain: this.bestChain,
              lives: p.lives
            });
          }
        }
        return;
      }

      // 4. Timers & Smooth Panning Right Pace
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      // Story Mode Vegemite Shield persists until it blocks a real hit (no silent expiration!)
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        if (p.dashTimer <= 0 && p.feverTimer <= 0) p.smashCombo = 0;
      }
      if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
      if (p.feverTimer > 0) {
        p.feverTimer = Math.max(0, p.feverTimer - dt);
        if (p.feverTimer <= 0 && p.dashTimer <= 0) p.smashCombo = 0;
      }
      if (this.chainTimer > 0) {
        this.chainTimer -= dt;
        if (this.chainTimer <= 0) this.starChain = 0;
      }
      if (this.boostSpeed > 0) {
        this.boostSpeed = Math.max(0, this.boostSpeed - 210 * dt);
      }

      // Update pixel speed-lines when soaring fast / dashing / in Starlight Fever!
      const isTurbo = p.dashTimer > 0 || p.feverTimer > 0 || this.boostSpeed > 70;
      for (let i = 0; i < this.speedLines.length; i++) {
        const sl = this.speedLines[i];
        sl.x -= sl.speed * (isTurbo ? 1.55 : 0.65) * dt;
        if (sl.x + sl.len < -20) {
          sl.x = this.viewW + 40 + (i * 23) % 140;
          sl.y = 65 + ((i * 73 + Math.floor(this.animTime * 90)) % (this.viewH - 180));
        }
      }

      const progress = Math.min(1, this.scrollX / this.worldLength);
      const curScrollSpeed =
        this.baseSpeed +
        progress * 105 +
        this.boostSpeed +
        (p.feverTimer > 0 ? 115 : 0) +
        (p.dashTimer > 0 ? 245 : 0);
      this.scrollX += curScrollSpeed * dt;

      // 5. Silky 360-Degree Free-Zoom Eagle Controls + STARLIGHT COMET DASH!
      let axisX = input.moveX || 0;
      let axisY = 0;
      if (input.upHeld) axisY -= 1;
      if (input.duckHeld) axisY += 1;

      // Trigger STARLIGHT COMET DASH on Space / Jump / Confirm / Dash [SHIFT/X] / Double-Tap!
      if (
        (input.jumpPressed || input.confirmPressed || input.dashPressed || input.miniDashDir !== 0) &&
        p.dashCooldown <= 0 &&
        p.dashTimer <= 0
      ) {
        p.dashTimer = 0.40;
        p.dashCooldown = 0.62;
        this.boostSpeed = Math.max(this.boostSpeed, 130);
        audio.playSfx('dash', { rate: 1.24, volume: 0.55 });
        audio.playStarNote(this.starChain + 4, true);
        effects.triggerShake(5, 0.14);
        this.shockwaves.push({ x: this.scrollX + p.x, y: p.y, r: 16, alpha: 0.95, color: '#ffd22b' });
        effects.spawnBurst(this._sx(this.scrollX + p.x - 24), this._sy(p.y), '#ffd22b', 16);
        effects.spawnBurst(this._sx(this.scrollX + p.x - 24), this._sy(p.y), '#4af2ff', 12);
      }

      const maxFlyVx = p.dashTimer > 0 || p.feverTimer > 0 ? 550 : 445;
      const maxFlyVy = p.dashTimer > 0 || p.feverTimer > 0 ? 520 : 480;
      const targetVx = p.dashTimer > 0 ? Math.max(225, axisX * maxFlyVx) : axisX * maxFlyVx;
      const targetVy = axisY * maxFlyVy;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * 14.5);
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 14.5);

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Keep Eagle gracefully within the open sparkling sky above the bottom silhouetted treetops!
      p.x = Math.max(76, Math.min(this.viewW - 95, p.x));
      p.y = Math.max(78, Math.min(this.viewH - 135, p.y));

      const desiredTilt = Math.max(-0.42, Math.min(0.42, p.vy * 0.00085 + (p.dashTimer > 0 ? -0.06 : 0)));
      p.tilt += (desiredTilt - p.tilt) * Math.min(1, dt * 10);
      p.flapPhase += dt * (p.dashTimer > 0 ? 18 : p.vy < -60 ? 13 : 8.5);

      // Glowing Rainbow-Gold Stardust Ribbon streaming from the Eagle's wings!
      const pWorldX = this.scrollX + p.x;
      p.trail.push({
        x: pWorldX - 38,
        y: p.y + 4 + Math.sin(this.animTime * 12) * 4,
        alpha: p.dashTimer > 0 || p.magnetTimer > 0 ? 0.96 : 0.72,
        rainbow: p.dashTimer > 0 || p.magnetTimer > 0 || this.boostSpeed > 40
      });
      for (let i = p.trail.length - 1; i >= 0; i--) {
        p.trail[i].alpha -= dt * 2.1;
        if (p.trail[i].alpha <= 0) p.trail.splice(i, 1);
      }
      if (p.dashTimer > 0 || this.boostSpeed > 60) {
        if (Math.random() < 0.75) {
          const cols = ['#ffd22b', '#4af2ff', '#ff5cd6', '#4cff9e'];
          effects.particles.push({
            x: this._sx(pWorldX - 30),
            y: this._sy(p.y + (Math.random() - 0.5) * 34),
            vx: -180 - Math.random() * 110,
            vy: (Math.random() - 0.5) * 60,
            life: 0.28,
            maxLife: 0.28,
            size: 6,
            color: cols[Math.floor(Math.random() * cols.length)],
            gravity: 0
          });
        }
      }

      // 6. Collect Multi-Coloured Pixel Gum Coins (generous Starlight Fever & Dash Magnet pull!)
      const hasMagnet = p.dashTimer > 0 || p.magnetTimer > 0 || p.feverTimer > 0;
      const magnetRad = p.feverTimer > 0 ? 220 : hasMagnet ? 175 : 88;
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        if (c.x < this.scrollX - 100 || c.x > this.scrollX + this.viewW + 120) continue;
        const dx = pWorldX - c.x;
        const dy = p.y - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < magnetRad && dist > 1) {
          const pull = (p.feverTimer > 0 ? 960 : hasMagnet ? 820 : 420) * dt;
          c.x += (dx / dist) * pull;
          c.y += (dy / dist) * pull;
        }
        if (dist < 48) {
          c.collected = true;
          const spec = COIN_TYPES[c.color] || COIN_TYPES.gold;
          this.coinsCollected += spec.val;
          this.starChain++;
          if (this.starChain > this.bestChain) this.bestChain = this.starChain;
          this.chainTimer = 2.0;
          if (p.feverTimer <= 0) {
            this.feverCharge += spec.isRainbow ? 6 : 1;
            if (this.feverCharge >= 20) {
              this.feverCharge = 0;
              p.feverTimer = 6.5;
              this.boostSpeed = Math.max(this.boostSpeed, 145);
              audio.playSfx('star', { rate: 1.32, volume: 0.6 });
              effects.triggerShake(8, 0.22);
              effects.triggerFlash('#fff2a8', 0.24);
              this.shockwaves.push({ x: pWorldX, y: p.y, r: 22, alpha: 1.0, color: '#ff5cd6' });
              this.shockwaves.push({ x: pWorldX, y: p.y, r: 44, alpha: 0.9, color: '#4af2ff' });
              effects.addPopup(this._sx(pWorldX), this._sy(p.y - 54), '★ STARLIGHT FEVER!! ★', '#ffd22b', 14);
            }
          }
          audio.playStarNote(this.starChain - 1, !!spec.isRainbow);
          effects.spawnBurst(this._sx(c.x), this._sy(c.y), spec.fill, spec.isRainbow ? 18 : 7);
          if (spec.isRainbow) {
            p.magnetTimer = Math.max(p.magnetTimer, 4.0);
            audio.playSfx('star', { rate: 1.18, volume: 0.45 });
            effects.addPopup(this._sx(c.x), this._sy(c.y - 26), 'PRISM STAR! +5', '#ff9ef5', 12);
            this.shockwaves.push({ x: c.x, y: c.y, r: 12, alpha: 0.9, color: '#ff5cd6' });
          } else if (this.starChain % 15 === 0) {
            this.coinsCollected += 5;
            effects.addPopup(this._sx(c.x), this._sy(c.y - 32), `STAR CHAIN x${this.starChain}! +5`, '#ffd22b', 12);
          }
        }
      }

      // 7. Spinning Starlight Boost Rings!
      for (let i = 0; i < this.rings.length; i++) {
        const rg = this.rings[i];
        if (rg.hit) continue;
        if (Math.hypot(pWorldX - rg.x, p.y - rg.y) < rg.r + 22) {
          rg.hit = true;
          this.boostSpeed = Math.min(255, this.boostSpeed + 185);
          p.dashCooldown = 0;
          p.magnetTimer = Math.max(p.magnetTimer, 2.2);
          this.coinsCollected += 10;
          audio.playSfx('star', { rate: 1.22, volume: 0.55 });
          audio.playSfx('spring', { rate: 1.25, volume: 0.45 });
          effects.triggerShake(6, 0.16);
          effects.triggerFlash('#a8ffff', 0.15);
          this.shockwaves.push({ x: rg.x, y: rg.y, r: rg.r, alpha: 1.0, color: '#4af2ff' });
          effects.spawnBurst(this._sx(rg.x), this._sy(rg.y), '#4af2ff', 22);
          effects.spawnBurst(this._sx(rg.x), this._sy(rg.y), '#ffd22b', 16);
          effects.addPopup(this._sx(rg.x), this._sy(rg.y - 54), 'STAR BOOST! +10', '#4af2ff', 13);
        }
      }

      // 8. 3 Collectible Gum Stars!
      for (let i = 0; i < this.gumStars.length; i++) {
        const gs = this.gumStars[i];
        if (gs.collected) continue;
        if (Math.hypot(pWorldX - gs.x, p.y - gs.y) < 56) {
          gs.collected = true;
          this.starsCollected[gs.id] = true;
          this.coinsCollected += 15;
          audio.playSfx('star');
          effects.triggerFlash('#fff6a8', 0.25);
          effects.triggerShake(6, 0.18);
          this.shockwaves.push({ x: gs.x, y: gs.y, r: 18, alpha: 1.0, color: '#ffd22b' });
          effects.spawnBurst(this._sx(gs.x), this._sy(gs.y), '#ffd22b', 28);
          effects.addPopup(this._sx(gs.x), this._sy(gs.y - 44), `GUM STAR #${gs.id + 1}!`, '#ffd22b', 14);
        }
      }

      // 9. Floating Vegemite Shields
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        if (Math.hypot(pWorldX - sh.x, p.y - sh.y) < 52) {
          sh.collected = true;
          p.shieldActive = true;
          p.shieldTimer = 18;
          audio.playTone('shield');
          effects.spawnBurst(this._sx(sh.x), this._sy(sh.y), '#ffd22b', 18);
          effects.addPopup(this._sx(sh.x), this._sy(sh.y - 34), 'STAR SHIELD!', '#ffd22b', 12);
        }
      }

      // 10. Winged Nocturnal Drop Bears (Weave past OR COMET DASH / FEVER SMASH straight through!)
      const canSmash = p.dashTimer > 0 || p.feverTimer > 0 || this.boostSpeed > 120;
      for (let i = 0; i < this.bears.length; i++) {
        const b = this.bears[i];
        if (b.defeated) continue;
        if (b.x < this.scrollX - 160 || b.x > this.scrollX + this.viewW + 260) continue;
        b.y = b.baseY + Math.sin(this.animTime * b.spd + b.phase) * b.amp;
        if (Math.hypot(pWorldX - b.x, p.y - b.y) < 58) {
          if (canSmash) {
            b.defeated = true;
            this.bearsSmashed++;
            p.smashCombo++;
            p.dashCooldown = 0; // Instant Dash refresh on bear smash!
            const bonus = 5 + Math.min(10, (p.smashCombo - 1) * 3);
            this.coinsCollected += bonus;
            this.hitStopTimer = 0.032;
            this.knockedBears.push({ x: b.x, y: b.y, vx: 440, vy: -340, rot: 0, life: 0.9 });
            audio.playSfx('stomp', { rate: 1.15 + Math.min(0.45, p.smashCombo * 0.08) });
            audio.playStarNote(this.starChain + p.smashCombo * 2, true);
            effects.triggerShake(7, 0.16);
            this.shockwaves.push({ x: b.x, y: b.y, r: 16, alpha: 0.9, color: '#ffd22b' });
            effects.spawnBurst(this._sx(b.x), this._sy(b.y), '#ffd22b', 18);
            effects.spawnBurst(this._sx(b.x), this._sy(b.y), '#ff5cd6', 12);
            effects.addPopup(
              this._sx(b.x),
              this._sy(b.y - 34),
              p.smashCombo >= 2 ? `SQUAD SMASH x${p.smashCombo}! +${bonus}` : `COMET SMASH! +${bonus}`,
              '#ffd22b',
              12
            );
          } else {
            this._damagePlayer(b.x, b.y);
            b.defeated = true;
          }
        }
      }

      // 11. Pixel Thunderhead Storm Clouds (SMASHABLE in Comet Dash or Starlight Fever!) & Comets
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        if (cl.smashed) continue;
        if (cl.x < this.scrollX - 160 || cl.x > this.scrollX + this.viewW + 160) continue;
        const cy = cl.y + Math.sin(this.animTime * 2.2 + cl.phase) * 18;
        if (Math.hypot(pWorldX - cl.x, p.y - cy) < cl.r + 16) {
          if (canSmash) {
            cl.smashed = true;
            this.coinsCollected += 8;
            this.hitStopTimer = 0.035;
            audio.playSfx('stomp', { rate: 0.92 });
            audio.playStarNote(this.starChain + 5, true);
            effects.triggerShake(8, 0.18);
            this.shockwaves.push({ x: cl.x, y: cy, r: 24, alpha: 0.95, color: '#4af2ff' });
            effects.spawnBurst(this._sx(cl.x), this._sy(cy), '#9ea8e8', 22);
            effects.spawnBurst(this._sx(cl.x), this._sy(cy), '#ffd22b', 16);
            effects.addPopup(this._sx(cl.x), this._sy(cy - 36), 'STORM SMASH! +8', '#7ef8ff', 12);
          } else {
            this._damagePlayer(cl.x, cy);
          }
        }
      }
      for (let i = 0; i < this.comets.length; i++) {
        const cm = this.comets[i];
        if (!cm.warned && this.scrollX >= cm.triggerX) {
          cm.warned = true;
          cm.x = this.scrollX + this.viewW + 110;
          audio.playTone('closeCall');
        }
        if (cm.warned && !cm.active) {
          cm.warnTimer -= dt;
          cm.x = this.scrollX + this.viewW + 90;
          if (cm.warnTimer <= 0) {
            cm.active = true;
            audio.playSfx('dash', { rate: 1.4, volume: 0.38 });
          }
        } else if (cm.active) {
          cm.x += cm.vx * dt;
          if (!canSmash && Math.hypot(pWorldX - cm.x, p.y - cm.y) < 40) {
            this._damagePlayer(cm.x, cm.y);
            cm.active = false;
          }
        }
      }

      // Update knocked bears & shockwaves
      for (let i = this.knockedBears.length - 1; i >= 0; i--) {
        const kb = this.knockedBears[i];
        kb.x += kb.vx * dt;
        kb.y += kb.vy * dt;
        kb.vy += 900 * dt;
        kb.rot += 14 * dt;
        kb.life -= dt;
        if (kb.life <= 0) this.knockedBears.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += 340 * dt;
        sw.alpha -= dt * 2.8;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      // 12. Reach Luminous Full-Moon Finish Portal!
      if (this.scrollX >= this.worldLength) {
        this.completed = true;
        this.finishTimer = 0;
        audio.playSfx('clear');
        effects.triggerFlash('#fff6b0', 0.35);
        effects.triggerShake(8, 0.25);
        effects.showBanner('STARLIGHT CLEAR!!', `COINS: ${this.coinsCollected}  •  BEST CHAIN: x${this.bestChain}`, 2.4);
      }

      effects.update(dt, this.cfg.STAGES[2], true);
    }

    _damagePlayer(hx, hy) {
      const p = this.player;
      if (p.invulnTimer > 0) return;
      if (p.shieldActive) {
        p.shieldActive = false;
        p.shieldTimer = 0;
        p.invulnTimer = 1.25;
        this.game.audio.playTone('shieldBreak');
        this.game.effects.triggerShake(7, 0.18);
        this.game.effects.spawnBurst(this._sx(hx), this._sy(hy), '#ffd22b', 18);
        this.game.effects.addPopup(this._sx(this.scrollX + p.x), this._sy(p.y - 44), 'SHIELD SAVED!', '#ffd22b', 11);
        return;
      }
      p.lives -= 1;
      this.starChain = 0;
      p.invulnTimer = 1.65;
      this.game.audio.playSfx('roar', { volume: 0.45 });
      this.game.input.vibrate(140, 0.7);
      this.game.effects.triggerShake(10, 0.24);
      this.game.effects.triggerFlash('#ff3b5c', 0.35);
      if (p.lives <= 0 && this.callbacks.onPlayerDefeated) {
        this.callbacks.onPlayerDefeated();
      }
    }

    render(ctx) {
      this.W = this.cfg.WIDTH;
      this.H = this.cfg.HEIGHT;
      this.viewW = this.W / this.zoom;
      this.viewH = this.H / this.zoom;
      const VW = this.viewW;
      const VH = this.viewH;
      const assets = this.game.assets;
      const t = this.animTime;
      const prog = Math.min(1, this.scrollX / this.worldLength);

      ctx.save();
      ctx.scale(this.zoom, this.zoom);

      // 1. Panoramic 16:9 Starlight Night Sky Background (aspect-preserving cover fit!)
      const bg = assets.get('storyBgStarlight');
      if (bg && bg.naturalWidth > 0) {
        const aspect = bg.naturalWidth / Math.max(1, bg.naturalHeight);
        let drawH = Math.ceil(VH);
        let drawW = Math.ceil(drawH * aspect);
        if (drawW < VW + 80) {
          drawW = Math.ceil(VW + 80);
          drawH = Math.ceil(drawW / Math.max(0.2, aspect));
        }
        const bgOff = -prog * Math.max(0, drawW - VW);
        const bgY = -Math.round(Math.max(0, drawH - VH) * 0.5);
        ctx.drawImage(bg, Math.round(bgOff), bgY, drawW, drawH);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VH);
        g.addColorStop(0, '#070a24');
        g.addColorStop(0.55, '#191a4d');
        g.addColorStop(1, '#12303c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VW, VH);
      }

      // 2. Sweeping Volumetric Silver-Cyan & Pale-Gold MOON RAYS!
      ctx.save();
      const moonOriginX = VW * 0.84;
      const moonOriginY = VH * 0.14;
      for (let r = 0; r < 5; r++) {
        const sway = Math.sin(t * 0.65 + r * 1.3) * 0.045;
        const baseAng = 2.02 + r * 0.14 + sway;
        const alpha = 0.075 + 0.045 * Math.sin(t * 1.4 + r * 1.7);
        const rayGrad = ctx.createLinearGradient(
          moonOriginX,
          moonOriginY,
          moonOriginX + Math.cos(baseAng) * VH * 1.15,
          moonOriginY + Math.sin(baseAng) * VH * 1.15
        );
        rayGrad.addColorStop(0, r % 2 === 0 ? `rgba(255, 246, 198, ${alpha * 1.7})` : `rgba(130, 244, 255, ${alpha * 1.7})`);
        rayGrad.addColorStop(0.7, `rgba(130, 224, 255, ${alpha * 0.6})`);
        rayGrad.addColorStop(1, 'rgba(130, 224, 255, 0.0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(moonOriginX, moonOriginY);
        ctx.lineTo(moonOriginX + Math.cos(baseAng - 0.042) * VH * 1.3, moonOriginY + Math.sin(baseAng - 0.042) * VH * 1.3);
        ctx.lineTo(moonOriginX + Math.cos(baseAng + 0.042) * VH * 1.3, moonOriginY + Math.sin(baseAng + 0.042) * VH * 1.3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Sparkling Twinkling Stars & Diagonal Shooting Stars!
      ctx.save();
      for (let i = 0; i < this.bgStars.length; i++) {
        const s = this.bgStars[i];
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.8 + s.phase));
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.color;
        const sx = Math.round(s.x);
        const sy = Math.round(s.y);
        if (s.size >= 5) {
          // 4-point pixel sparkle cross!
          ctx.fillRect(sx - 5, sy - 1, 11, 3);
          ctx.fillRect(sx - 1, sy - 5, 3, 11);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
        } else {
          ctx.fillRect(sx, sy, s.size, s.size);
        }
      }
      for (let i = 0; i < this.shootingStars.length; i++) {
        const ss = this.shootingStars[i];
        const a = Math.max(0, ss.life / ss.maxLife);
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#fff6b0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x - ss.vx * 0.14, ss.y - ss.vy * 0.14);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3B. Kinetic Pixel Speed-Lines during Boost, Dash & Starlight Fever!
      if (this.player.dashTimer > 0 || this.player.feverTimer > 0 || this.boostSpeed > 70) {
        ctx.save();
        const feverOn = this.player.feverTimer > 0;
        for (let i = 0; i < this.speedLines.length; i++) {
          const sl = this.speedLines[i];
          ctx.fillStyle = feverOn
            ? `hsla(${(t * 320 + i * 35) % 360}, 100%, 72%, 0.42)`
            : 'rgba(130, 244, 255, 0.34)';
          ctx.fillRect(Math.round(sl.x), Math.round(sl.y), sl.len, 3);
        }
        ctx.restore();
      }

      // 4. World-Scrolled Gameplay Layer!
      ctx.save();
      ctx.translate(-Math.round(this.scrollX), 0);

      // Luminous Full-Moon Finish Portal at worldLength!
      const portalX = this.worldLength + this.viewW * 0.56;
      const portalY = VH * 0.44;
      if (portalX > this.scrollX - 180 && portalX < this.scrollX + VW + 260) {
        ctx.save();
        const pg = ctx.createRadialGradient(portalX, portalY, 18, portalX, portalY, 185);
        pg.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
        pg.addColorStop(0.45, 'rgba(110, 245, 255, 0.55)');
        pg.addColorStop(1, 'rgba(168, 92, 255, 0.0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(portalX, portalY, 185, 0, Math.PI * 2);
        ctx.fill();
        // Pixel-stepped starlight ring around the Full Moon Gate
        for (let k = 0; k < 16; k++) {
          const a = t * 1.8 + (k / 16) * Math.PI * 2;
          const r = 96 + Math.sin(t * 6 + k) * 5;
          ctx.fillStyle = k % 2 === 0 ? '#ffd22b' : '#4af2ff';
          ctx.fillRect(Math.round(portalX + Math.cos(a) * r - 6), Math.round(portalY + Math.sin(a) * r - 6), 12, 12);
        }
        ctx.restore();
      }

      // Pixel-Art Spinning Starlight Boost Rings!
      for (let i = 0; i < this.rings.length; i++) {
        const rg = this.rings[i];
        if (rg.x < this.scrollX - 100 || rg.x > this.scrollX + VW + 120) continue;
        ctx.save();
        ctx.translate(Math.round(rg.x), Math.round(rg.y));
        const sxScale = 0.54 + 0.16 * Math.sin(t * 5 + rg.pulse);
        ctx.scale(sxScale, 1);
        const segs = 16;
        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2 + t * 2.2;
          const bx = Math.round(Math.cos(a) * rg.r);
          const by = Math.round(Math.sin(a) * rg.r);
          ctx.fillStyle = rg.hit ? 'rgba(255,255,255,0.22)' : s % 2 === 0 ? '#4af2ff' : '#ffd22b';
          ctx.fillRect(bx - 7, by - 7, 14, 14);
          if (!rg.hit) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(bx - 3, by - 3, 6, 6);
          }
        }
        ctx.restore();
      }

      // Real Animated Pixel-Art Gum Coins (in Gold, Cyan, Magenta, Emerald + Rainbow Pixel Prism Stars!)
      const coinFrames = ['runCoinGum', 'runCoinGum2', 'runCoinGum3', 'runCoinGum2'];
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        if (c.x < this.scrollX - 40 || c.x > this.scrollX + VW + 60) continue;
        const spec = COIN_TYPES[c.color] || COIN_TYPES.gold;
        const bob = Math.sin(t * 5.2 + c.phase) * 4;
        const cx = Math.round(c.x);
        const cy = Math.round(c.y + bob);

        if (spec.isRainbow) {
          const hue = Math.floor((t * 240 + c.x * 0.2) % 360);
          ctx.save();
          ctx.fillStyle = `hsla(${hue}, 100%, 65%, 0.30)`;
          ctx.fillRect(cx - 22, cy - 22, 44, 44);
          this._drawPixelStar(ctx, cx, cy, 18, `hsl(${hue}, 100%, 68%)`, '#ffffff');
          ctx.restore();
        } else {
          const frameIdx = Math.floor((t + c.phase * 0.35) * 8) % coinFrames.length;
          const baseKey = coinFrames[frameIdx];
          const tinted = this._getTintedCoinSprite(baseKey, c.color);
          if (tinted) {
            // Subtle pixel starlight glint behind tinted Gum Coin
            ctx.fillStyle = spec.fill;
            ctx.globalAlpha = 0.20;
            ctx.fillRect(cx - 17, cy - 17, 34, 34);
            ctx.globalAlpha = 1;
            ctx.drawImage(tinted, cx - 16, cy - 16, 32, 32);
          } else {
            ctx.fillStyle = spec.fill;
            ctx.fillRect(cx - 10, cy - 10, 20, 20);
          }
        }
      }

      // 3 Collectible Pixel-Art Gum Stars (EXACT same asset as Levels 1-7!)
      for (let i = 0; i < this.gumStars.length; i++) {
        const gs = this.gumStars[i];
        if (gs.collected) continue;
        if (gs.x < this.scrollX - 60 || gs.x > this.scrollX + VW + 80) continue;
        const gy = Math.round(gs.y + Math.sin(t * 4.5 + gs.id) * 7);
        const gx = Math.round(gs.x);
        ctx.fillStyle = 'rgba(255, 224, 72, 0.24)';
        ctx.fillRect(gx - 26, gy - 26, 52, 52);
        this._drawPixelStar(ctx, gx, gy, 22, '#ffd22b', '#ff8c1a');
      }

      // Floating Pixel-Art Vegemite Shields (EXACT same jar design as Levels 1-7!)
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        if (sh.x < this.scrollX - 60 || sh.x > this.scrollX + VW + 80) continue;
        const sy = Math.round(sh.y + Math.sin(t * 4.2) * 6);
        const sx = Math.round(sh.x);
        ctx.fillStyle = 'rgba(255, 210, 43, 0.24)';
        ctx.fillRect(sx - 22, sy - 22, 44, 44);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sx - 13, sy - 16, 26, 32);
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(sx - 10, sy - 10, 20, 22);
        ctx.fillStyle = '#e52521';
        ctx.fillRect(sx - 9, sy - 3, 18, 10);
      }

      // Chunky 16-Bit Pixel-Art Thunderhead Storm Clouds (matching crisp pixel aesthetic!)
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        if (cl.smashed) continue;
        if (cl.x < this.scrollX - 110 || cl.x > this.scrollX + VW + 130) continue;
        const cy = Math.round(cl.y + Math.sin(t * 2.2 + cl.phase) * 18);
        const cx = Math.round(cl.x);
        this._drawPixelStormCloud(ctx, cx, cy, t, i);
      }

      // Winged Nocturnal Drop Bears
      const flyBear = assets.getAnimFrame('runnerFlyBear', t, 11, 'runBearFly2');
      for (let i = 0; i < this.bears.length; i++) {
        const b = this.bears[i];
        if (b.defeated) continue;
        if (b.x < this.scrollX - 100 || b.x > this.scrollX + VW + 120) continue;
        ctx.save();
        ctx.translate(Math.round(b.x), Math.round(b.y));
        if (flyBear) ctx.drawImage(flyBear, -56, -42, 112, 84);
        ctx.restore();
      }
      for (let i = 0; i < this.knockedBears.length; i++) {
        const kb = this.knockedBears[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, kb.life);
        ctx.translate(Math.round(kb.x), Math.round(kb.y));
        ctx.rotate(kb.rot);
        if (flyBear) ctx.drawImage(flyBear, -50, -38, 100, 76);
        ctx.restore();
      }

      // Telegraphed Shooting-Star Comets
      for (let i = 0; i < this.comets.length; i++) {
        const cm = this.comets[i];
        if (cm.warned && !cm.active) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 92, 160, 0.55)';
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 12]);
          ctx.beginPath();
          ctx.moveTo(this.scrollX, cm.y);
          ctx.lineTo(this.scrollX + VW, cm.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#ff4b72';
          ctx.font = '14px "PressStart2P", monospace';
          ctx.textAlign = 'right';
          ctx.fillText('◄ COMET!', this.scrollX + VW - 24, cm.y - 12);
          ctx.restore();
        } else if (cm.active) {
          ctx.save();
          const cg = ctx.createLinearGradient(cm.x, cm.y, cm.x + 150, cm.y);
          cg.addColorStop(0, '#ffffff');
          cg.addColorStop(0.35, '#ff5c93');
          cg.addColorStop(1, 'rgba(255, 92, 147, 0.0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.moveTo(cm.x, cm.y - 18);
          ctx.lineTo(cm.x + 150, cm.y);
          ctx.lineTo(cm.x, cm.y + 18);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff5c0';
          ctx.beginPath();
          ctx.arc(cm.x, cm.y, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Expanding Starlight Shockwaves
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rainbow-Gold Eagle Stardust Ribbon Trail!
      const p = this.player;
      for (let i = 0; i < p.trail.length; i++) {
        const tr = p.trail[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, tr.alpha * 0.72);
        ctx.fillStyle = tr.rainbow ? `hsl(${(t * 340 + i * 28) % 360}, 100%, 65%)` : '#ffd22b';
        const rad = 4 + (i / Math.max(1, p.trail.length)) * 10;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Giant Golden Wedge-Tailed Eagle + Bushwalker Rider!
      if (p.invulnTimer <= 0 || Math.floor(p.invulnTimer * 16) % 2 === 0) {
        const pWorldX = this.scrollX + p.x;
        const e1 = assets.get('runEagle1');
        const e2 = assets.get('runEagle2');
        const isUpstroke = Math.sin(p.flapPhase) >= 0;
        const spr = isUpstroke ? (e1 || e2) : (e2 || e1);

        ctx.save();
        ctx.translate(Math.round(pWorldX), Math.round(p.y));
        ctx.rotate(p.tilt);

        if (p.dashTimer > 0 || p.feverTimer > 0) {
          // Blazing Starlight Comet / Fever Aura!
          const dashGrad = ctx.createRadialGradient(8, 0, 12, 0, 0, p.feverTimer > 0 ? 88 : 78);
          dashGrad.addColorStop(0, 'rgba(255, 248, 175, 0.78)');
          dashGrad.addColorStop(0.55, p.feverTimer > 0 ? `hsla(${(t * 320) % 360}, 100%, 62%, 0.42)` : 'rgba(74, 242, 255, 0.34)');
          dashGrad.addColorStop(1, 'rgba(255, 92, 214, 0.0)');
          ctx.fillStyle = dashGrad;
          ctx.beginPath();
          ctx.arc(4, 0, p.feverTimer > 0 ? 88 : 78, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.shieldActive) {
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 210, 43, 0.14)';
          ctx.fill();
        }
        // 1. Giant Golden Wedge-Tailed Eagle (aspect-exact 200x236 solo bird!)
        if (spr) {
          ctx.drawImage(spr, -72, -85, 144, 170);
        } else {
          ctx.fillStyle = '#d48b28';
          ctx.fillRect(-48, -28, 96, 56);
        }
        // 2. YOUR SELECTED CHARACTER riding right on the Eagle's golden back!
        const customRide = assets.get('runPlayerEagleRide');
        const riderSpr =
          customRide ||
          assets.get('runPlayerJump') ||
          assets.get('playerRight');
        if (riderSpr) {
          const wingBob = isUpstroke ? 3 : -3;
          ctx.save();
          ctx.translate(14, -10 + wingBob);
          ctx.rotate((customRide ? 0.08 : 0.18) + (p.dashTimer > 0 ? 0.14 : 0));
          ctx.drawImage(riderSpr, customRide ? -26 : -24, customRide ? -48 : -46, customRide ? 52 : 48, customRide ? 60 : 56);
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.restore(); // End world scroll

      // 5. Pixel-Stepped Rolling Silhouetted Moonlit Eucalyptus Canopy along bottom (+ Canopy Burst during Intro!)
      const canopyShift = this.intro.active
        ? Math.max(0, (1 - Math.min(1, this.intro.timer / (this.intro.duration * 0.62))) * 280)
        : 0;
      const canopyBaseY = Math.round(VH - 84 - canopyShift);
      const treeScroll = (this.scrollX * 0.85) % 160;
      ctx.save();
      ctx.fillStyle = '#07111e';
      ctx.fillRect(0, canopyBaseY + 26, VW, VH - canopyBaseY + 120);
      for (let tx = -160; tx < VW + 180; tx += 160) {
        const bx = Math.round(tx - treeScroll);
        // Chunky pixel-stepped eucalyptus tree crowns matching Level 1-6 aesthetic!
        ctx.fillStyle = '#0c1d30';
        ctx.fillRect(bx + 6, canopyBaseY + 8, 86, 46);
        ctx.fillRect(bx + 18, canopyBaseY - 8, 62, 20);
        ctx.fillRect(bx + 84, canopyBaseY + 16, 76, 40);
        ctx.fillRect(bx + 98, canopyBaseY + 2, 48, 18);
        // Silver-teal moonlight pixel rim highlights!
        ctx.fillStyle = '#1b4754';
        ctx.fillRect(bx + 18, canopyBaseY - 8, 62, 6);
        ctx.fillRect(bx + 98, canopyBaseY + 2, 48, 6);
        ctx.fillStyle = '#42a88e';
        ctx.fillRect(bx + 26, canopyBaseY - 8, 36, 4);
        ctx.fillRect(bx + 108, canopyBaseY + 2, 26, 4);
      }
      // Flying burst leaves from breaking out of the canopy!
      for (let i = 0; i < this.canopyLeaves.length; i++) {
        const lf = this.canopyLeaves[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, lf.life / lf.maxLife);
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.rot);
        ctx.fillStyle = lf.color;
        ctx.fillRect(-lf.size / 2, -lf.size / 3, lf.size, lf.size * 0.66);
        ctx.restore();
      }
      ctx.restore();

      ctx.restore(); // End 0.78x flight zoom

      // 6. Crisp 16-Bit Pixel-Art Starlight HUD (matching PlatformerEngine.js!)
      this._renderHUD(ctx, prog);
    }

    /**
     * One-time crisp pixel-art hue remapper for the REAL `runCoinGum` PNG sprites!
     * Gives Gold, Cyan, Magenta & Emerald coins 100% authentic pixel-art shading & eucalyptus stamp.
     */
    _getTintedCoinSprite(baseKey, color) {
      const baseImg = this.game.assets.get(baseKey);
      if (!baseImg || !baseImg.naturalWidth) return null;
      if (!color || color === 'gold') return baseImg;
      const cacheKey = baseKey + ':' + color;
      if (this._coinTintCache[cacheKey]) return this._coinTintCache[cacheKey];
      try {
        const w = baseImg.naturalWidth;
        const h = baseImg.naturalHeight;
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d');
        octx.imageSmoothingEnabled = false;
        octx.drawImage(baseImg, 0, 0);
        const imgData = octx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 20) continue;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
          // Preserve dark pixel outline cleanly; remap bright golden body pixels to vibrant starlight hues!
          if (lum < 0.24) continue;
          if (color === 'cyan') {
            d[i] = Math.min(255, Math.round(b * 0.6 + lum * 70));
            d[i + 1] = Math.min(255, Math.round(r * 0.95 + 20));
            d[i + 2] = Math.min(255, Math.round(r * 1.08 + 30));
          } else if (color === 'magenta') {
            d[i] = Math.min(255, Math.round(r * 1.06 + 22));
            d[i + 1] = Math.min(255, Math.round(b * 0.7 + lum * 72));
            d[i + 2] = Math.min(255, Math.round(g * 1.05 + 32));
          } else if (color === 'emerald') {
            d[i] = Math.min(255, Math.round(b * 0.5 + lum * 68));
            d[i + 1] = Math.min(255, Math.round(r * 1.05 + 24));
            d[i + 2] = Math.min(255, Math.round(g * 0.76 + 18));
          }
        }
        octx.putImageData(imgData, 0, 0);
        this._coinTintCache[cacheKey] = off;
        return off;
      } catch (e) {
        // Safe file:// fallback: preserves exact pixel-art coin silhouette without reading pixels!
        try {
          const w = baseImg.naturalWidth;
          const h = baseImg.naturalHeight;
          const off = document.createElement('canvas');
          off.width = w;
          off.height = h;
          const octx = off.getContext('2d');
          octx.imageSmoothingEnabled = false;
          octx.drawImage(baseImg, 0, 0);
          octx.globalCompositeOperation = 'source-atop';
          octx.fillStyle =
            color === 'cyan'
              ? 'rgba(30, 235, 255, 0.62)'
              : color === 'magenta'
              ? 'rgba(255, 70, 210, 0.62)'
              : 'rgba(52, 245, 145, 0.62)';
          octx.fillRect(0, 0, w, h);
          this._coinTintCache[cacheKey] = off;
          return off;
        } catch (e2) {
          return baseImg;
        }
      }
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

    _drawPixelStormCloud(ctx, cx, cy, t, idx) {
      ctx.save();
      ctx.translate(cx, cy);
      // Outer dark obsidian pixel outline (stepped 16-bit thunderhead silhouette!)
      ctx.fillStyle = '#0c0824';
      ctx.fillRect(-54, -8, 108, 36);
      ctx.fillRect(-44, -24, 88, 56);
      ctx.fillRect(-26, -38, 54, 24);
      // Deep storm-indigo base cloud body
      ctx.fillStyle = '#241b52';
      ctx.fillRect(-48, -4, 96, 28);
      ctx.fillRect(-38, -20, 76, 46);
      ctx.fillRect(-22, -32, 46, 20);
      // Slate-violet mid puff highlights
      ctx.fillStyle = '#403482';
      ctx.fillRect(-40, -14, 34, 18);
      ctx.fillRect(-16, -28, 34, 22);
      ctx.fillRect(10, -12, 30, 16);
      // Crisp silver-moonlit top pixel rim!
      ctx.fillStyle = '#8b9be0';
      ctx.fillRect(-14, -28, 28, 6);
      ctx.fillRect(-34, -14, 18, 5);
      ctx.fillRect(16, -12, 18, 5);
      // Glowing angry storm-cloud pixel eyes!
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(-16, -2, 8, 6);
      ctx.fillRect(8, -2, 8, 6);
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(-12, 0, 4, 4);
      ctx.fillRect(10, 0, 4, 4);
      // Crackling stepped pixel lightning bolt below cloud!
      if (Math.floor(t * 10 + idx) % 3 === 0) {
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(-6, 20, 10, 8);
        ctx.fillRect(-2, 26, 10, 8);
        ctx.fillRect(-8, 32, 10, 8);
        ctx.fillRect(-2, 38, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, 22, 4, 4);
        ctx.fillRect(0, 28, 4, 4);
      }
      ctx.restore();
    }

    _renderHUD(ctx, prog) {
      const W = this.W;
      const p = this.player;
      const assets = this.game.assets;

      ctx.save();
      ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
      ctx.fillRect(0, 0, W, 52);

      // Left: Pixel Hearts (exact same as PlatformerEngine.js!)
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
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(14, 37, 68, 12);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(14, 37, 68, 12);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '6px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('SHIELD', 48, 43.5);
      }

      // Fever / Comet Dash Mini Bar (left-center)
      const feverActive = p.feverTimer > 0;
      const barX0 = 96;
      ctx.fillStyle = '#181e3b';
      ctx.fillRect(barX0, 16, 86, 20);
      const fillFrac = feverActive ? p.feverTimer / 6.5 : Math.min(1, this.feverCharge / 20);
      ctx.fillStyle = feverActive
        ? `hsl(${(this.animTime * 280) % 360}, 100%, 60%)`
        : p.dashCooldown <= 0
        ? '#ffd22b'
        : '#4af2ff';
      ctx.fillRect(barX0 + 2, 18, Math.round(82 * fillFrac), 16);
      ctx.strokeStyle = feverActive ? '#ffffff' : '#7ef8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX0, 16, 86, 20);
      ctx.font = '7px "PressStart2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = feverActive || fillFrac > 0.55 ? '#0b0e1f' : '#d6f4ff';
      ctx.fillText(feverActive ? 'FEVER!' : p.dashCooldown <= 0 ? 'DASH' : 'STAR', barX0 + 43, 27);

      // Center: 3 Pixel Gum Stars (exact same `_drawPixelStar` as Levels 1-7!)
      for (let i = 0; i < 3; i++) {
        const sx = W / 2 - 30 + i * 34;
        const got = this.starsCollected[i];
        this._drawPixelStar(ctx, sx, 26, 11, got ? '#ffd22b' : '#262b4d', got ? '#ff8c1a' : '#4a5482');
      }

      // Right: Real `runCoinGum` Coin Sprite + Count (cleanly left of ☰ corner drawer!)
      const hudCoin = assets.get('runCoinGum');
      if (hudCoin) {
        ctx.drawImage(hudCoin, W - 144, 14, 24, 24);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(String(this.coinsCollected), W - 114, 27);

      // Bottom Sky Progress Bar toward Full Moon Portal!
      const barW = W - 140;
      const barX = 70;
      const barY = this.H - 18;
      ctx.fillStyle = 'rgba(10, 14, 38, 0.72)';
      ctx.fillRect(barX, barY, barW, 8);
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#4af2ff');
      grad.addColorStop(0.5, '#ff5cd6');
      grad.addColorStop(1, '#ffd22b');
      ctx.fillStyle = grad;
      ctx.fillRect(barX, barY, Math.round(barW * prog), 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, barY, barW, 8);
      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.StarlightEngine = StarlightEngine;
})(window);
