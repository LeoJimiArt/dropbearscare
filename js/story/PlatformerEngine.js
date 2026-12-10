/**
 * DROP BEAR SCARE 2.0 - AAA Nintendo-Inspired Story Mode 2D Platformer Engine
 *
 * Features:
 * - Zoomed-out 0.80x camera (`720x900` logical world sightline inside `576x720` canvas)
 * - Per-level panoramic backgrounds (`code bgv3.jpg` forest floor, `bg_canopy.png` sunlit treetops)
 *   + Eucalyptus Tree-Crown Island renderer for high-altitude Level `1-2`!
 * - Lush Top-of-Screen Canopy Foliage + Distraction Decoy Bushes (rustle with NO bear!) +
 *   Real Top-Canopy Sky-Diving Drop Bears (`bear_drop_1..2.png`) plunging straight from the top!
 * - SEAMLESS In-Level Canopy Ambush Clearing: smooth camera lock + sprouting thorny vine barriers
 *   + live top-canopy Drop Bear survival wave -> vines retract & gameplay flows right on!
 * - Story Combat: Mario Stomp-to-Kill (with Super-Bounce & Stomp Chains) + Slide-Tackle KO!
 * - Level 2 Mechanics: Springy Gum-Leaf Trampolines, Rising Thermal Wind Updrafts,
 *   Vertical Bobbing Canopy Lifts (`axis: 'y'`), Crumbling Branches & Winged Drop Bears!
 */
(function (global) {
  'use strict';

  class PlatformerEngine {
    constructor(game, levelData, callbacks) {
      this.game = game;
      this.level = levelData;
      this.callbacks = callbacks || {};
      this.cfg = global.DBS.CONFIG;

      this.baseZoom = this._getBaseZoom();
      this.zoom = this.baseZoom;
      this.targetZoom = this.baseZoom;
      this.viewW = this.cfg.WIDTH / this.zoom;
      this.viewH = this.cfg.HEIGHT / this.zoom;

      this.animTime = 0;
      this.cameraX = 0;
      this.cameraY = 0;
      this.hitStopTimer = 0;
      this.checkpointReached = false;
      this.checkpointHoist = 0;
      this.summitCheckpointReached = false;
      this.summitCheckpointHoist = 0;
      this.hammockTriggered = false;
      this.hammockLaunchAnim = null;
      this.respawnPos = { x: levelData.spawn.x, y: levelData.spawn.y };
      this.timeRemaining = levelData.timeLimit || null;

      this.coins = [];
      this.stars = [];
      this.shields = [];
      this.springs = [];
      this.leafBounces = [];
      this.bounceWebs = [];
      this.climbVines = [];
      this.updrafts = [];
      this.geysers = [];
      this.chillCamps = [];
      this.dancingKoalas = [];
      this.launchBarrels = [];
      this.zipLines = [];
      this.boulderSpawners = [];
      this.rollingBoulders = [];
      this.secretRevealed = false;
      this.secretPortalTriggered = false;
      this.secretPortalTimer = 0;
      this.entryAnim = null;
      this.exitAnim = null;
      this.echidnas = [];
      this.tunnels = [];
      this.decoyBushes = [];
      this.enemies = [];
      this.squashedBears = [];
      this.launchedBears = [];
      this.movingPlatforms = [];
      this.crumblePlatforms = [];
      this.crates = [];
      this.ambushZones = [];
      this.stampedeZones = [];
      this.segments = [];
      this.fireflies = [];
      this._islandCache = new Map();

      this.coinsCollected = 0;
      this.bearsStomped = 0;
      this.stompChain = 0;
      this.leafBounceChain = 0;
      this.starsCollected = [false, false, false];
      this.completed = false;

      for (let i = 0; i < 28; i++) {
        this.fireflies.push({
          x: (i * 211 + 40) % levelData.worldWidth,
          y: 130 + ((i * 89) % 480),
          phase: i * 0.9,
          size: i % 2 === 0 ? 5 : 3
        });
      }

      this.reset();
    }

    // Finds the solid ground surface Y at a given world X (supports varied heights in Level 1-2!)
    _getSurfaceY(wx) {
      const solids = this.level.solids || [];
      for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        if (wx >= s.x - 10 && wx <= s.x + s.w + 10) return s.y;
      }
      return this.level.groundY;
    }

    // Universal Wall-Jump Contact Detector: returns +1 if touching a wall on the right, -1 on the left, 0 otherwise!
    _findTouchingWall(p, pHeight) {
      const lv = this.level;
      const topY = p.y - pHeight + 10;
      const botY = p.y - 10;
      const reach = 10; // Forgiving wall-snap margin for crisp, fluid wall-kicks!

      const checkBox = (x, y, w, h) => {
        const overlapY = Math.min(botY, y + h) - Math.max(topY, y);
        if (overlapY < 22) return 0;
        if (Math.abs((p.x + 16) - x) <= reach) return 1;
        if (Math.abs((p.x - 16) - (x + w)) <= reach) return -1;
        return 0;
      };

      // 1. Dedicated biome-themed Wall-Jump Pillars
      for (let i = 0; i < this.wallPillars.length; i++) {
        const wp = this.wallPillars[i];
        const hit = checkBox(wp.x, wp.y, wp.w, wp.h);
        if (hit !== 0) return hit;
      }

      // 2. Raised Cliff / Terrace Solid Side Walls across all levels
      for (let i = 0; i < lv.solids.length; i++) {
        const s = lv.solids[i];
        if (p.y > s.y + 24) {
          const hit = checkBox(s.x, s.y, s.w, s.h);
          if (hit !== 0) return hit;
        }
      }

      // 3. Hollow Log / Canyon Tunnel Side Walls
      for (let i = 0; i < this.tunnels.length; i++) {
        const t = this.tunnels[i];
        const hit = checkBox(t.x, t.y, t.w, t.h);
        if (hit !== 0) return hit;
      }

      // 4. Active Ambush / Boss Arena Vertical Boundary Walls (stylish arena wall-kicks!)
      const activeAmbush = this._getActiveAmbushZone();
      if (activeAmbush) {
        if (p.x <= activeAmbush.startX + 44) return -1;
        if (p.x >= activeAmbush.endX - 44) return 1;
      }
      const activeBossArena = this._getActiveBossArena();
      if (activeBossArena) {
        if (p.x <= activeBossArena.startX + 44) return -1;
        if (p.x >= activeBossArena.endX - 44) return 1;
      }

      return 0;
    }

    _getBaseZoom() {
      // Slight camera zoom-in (0.92 vs 0.80) on Landscape Mobile/Tablet so characters & level art feel closer and sharper
      // while still showing a wide horizontal sightline!
      return this.cfg && this.cfg.WIDTH >= 820 ? 0.92 : 0.80;
    }

    _getSecretMaxCamX() {
      const lv = this.level;
      const fullMax = lv.worldWidth - this.viewW;
      if (!this.secretRevealed && lv.secretCameraCapX != null) {
        // secretCameraCapX was authored for 720px reference viewW (right-edge world boundary = secretCameraCapX + 720).
        // Keeping the exact same right-edge boundary keeps Secret Koala Grove 100% hidden until you walk past it at ANY screen width!
        return Math.max(0, Math.min(fullMax, lv.secretCameraCapX + 720 - this.viewW));
      }
      return Math.max(0, fullMax);
    }

    reset() {
      const lv = this.level;
      this.animTime = 0;
      this.baseZoom = this._getBaseZoom();
      this.zoom = this.baseZoom;
      this.targetZoom = this.baseZoom;
      this.viewW = this.cfg.WIDTH / this.zoom;
      this.viewH = this.cfg.HEIGHT / this.zoom;
      this.cameraX = 0;
      this.cameraY = 0;
      this.hitStopTimer = 0;
      this.checkpointReached = false;
      this.checkpointHoist = 0;
      this.summitCheckpointReached = false;
      this.summitCheckpointHoist = 0;
      this.hammockTriggered = false;
      this.hammockLaunchAnim = null;
      this.respawnPos = { x: lv.spawn.x, y: lv.spawn.y };
      this.timeRemaining = lv.timeLimit || null;
      this.coinsCollected = 0;
      this.bearsStomped = 0;
      this.stompChain = 0;
      this.leafBounceChain = 0;
      this.starsCollected = [false, false, false];
      this.completed = false;
      this.squashedBears = [];
      this.launchedBears = [];
      this.launchedEchidnas = [];
      this.vineArrival = lv.vineArrivalIntro
        ? { ...lv.vineArrivalIntro, active: true, popped: false }
        : null;

      this.player = {
        x: this.vineArrival ? this.vineArrival.x : lv.spawn.x,
        y: this.vineArrival ? this.vineArrival.startY : lv.spawn.y,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: !this.vineArrival,
        onOneWay: false,
        ducking: false,
        inTunnel: false,
        inUpdraft: false,
        updraftGraceTimer: 0,
        climbing: !!this.vineArrival,
        inBarrel: null,
        barrelLaunchTimer: 0,
        onZipLine: null,
        onSwingVine: null,
        onBarge: null,
        bargeCarry: null,
        vineFlingTimer: 0,
        vineChain: 0,
        zipCooldown: 0,
        dropThroughTimer: 0,
        slideAttackTimer: 0,
        slideCooldown: 0,
        dashChainWindow: 0,
        jumpsUsed: 0,
        maxJumps: 2,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        wallDir: 0,
        wallSliding: false,
        wallCoyoteTimer: 0,
        wallCoyoteDir: 0,
        wallKickLockTimer: 0,
        wallKickChain: 0,
        wallDustTimer: 0,
        leanAngle: 0,
        miniDashTimer: 0,
        miniDashCooldown: 0,
        miniDashDir: 1,
        airDashUsed: false,
        dashMagnetTimer: 0,
        dashChainCount: 0,
        lives: 3,
        maxLives: 3,
        invulnTimer: 0,
        shieldActive: false,
        shieldTimer: 0,
        scaleX: 1,
        scaleY: 1,
        afterimages: [],
        dustTimer: 0
      };

      this.wallPillars = (lv.wallPillars || []).map((wp) => ({ ...wp }));
      this.dashGates = (lv.dashGates || []).map((dg) => ({ ...dg, broken: false, hitShake: 0 }));
      this.dashRings = (lv.dashRings || []).map((dr, idx) => ({
        ...dr,
        r: dr.r || 42,
        dir: dr.dir || 1,
        boostVx: dr.boostVx || 560,
        boostVy: dr.boostVy != null ? dr.boostVy : -235,
        cooldown: 0,
        pulse: idx * 0.9
      }));
      this.dashDebris = [];
      this.tunnels = (lv.tunnels || []).map((t) => ({ ...t }));
      this.leafBounces = (lv.leafBounces || []).map((lb) => ({ ...lb, squashTimer: 0 }));
      this.bounceWebs = (lv.bounceWebs || []).map((bw) => ({ ...bw, squashTimer: 0 }));
      this.climbVines = (lv.climbVines || []).map((cv) => ({ ...cv }));
      this.updrafts = (lv.updrafts || []).map((u) => ({ ...u }));
      this.geysers = (lv.geysers || []).map((g) => ({
        ...g,
        period: g.period || 4.4,
        offset: g.offset || 0,
        telegraphDur: g.telegraphDur || 1.0,
        activeDur: g.activeDur || 2.1,
        state: 'idle',
        eruptRatio: 0
      }));
      this.chillCamps = (lv.chillCamps || []).map((cc) => {
        const surfY = cc.y != null ? cc.y : this._getSurfaceY(cc.x);
        return {
          x: cc.x,
          y: surfY,
          rewarded: false,
          peacefulTimer: 0,
          alertSpeech: '',
          alertTimer: 0,
          bears: (cc.bears || []).map((b) => ({
            ...b,
            x: cc.x + b.dx,
            y: surfY,
            state: 'chilling' // 'chilling' | 'defeated' | 'angered'
          }))
        };
      });
      this.decoyBushes = (lv.decoyBushes || []).map((db, idx) => ({
        x: db.x,
        y: 82,
        rustleTrigger: !!db.rustleTrigger,
        rustled: false,
        shakeTimer: 0,
        seed: idx * 1.7
      }));

      this.secretRevealed = false;
      this.secretPortalTriggered = false;
      this.secretPortalTimer = 0;
      this.entryAnim = null;
      this.exitAnim = null;
      if (lv.entryTransition) {
        const et = lv.entryTransition;
        if (et.type === 'hammock_drop') {
          this.entryAnim = {
            type: 'hammock_drop',
            timer: 0,
            duration: 0.92,
            startX: Math.max(40, lv.spawn.x - 45),
            startY: lv.spawn.y - 245,
            targetX: lv.spawn.x,
            targetY: lv.spawn.y
          };
          this.player.x = this.entryAnim.startX;
          this.player.y = this.entryAnim.startY;
          this.player.grounded = false;
        } else if (et.type === 'creek_splash') {
          this.entryAnim = {
            type: 'creek_splash',
            timer: 0,
            duration: 0.96,
            startX: 18,
            startY: lv.spawn.y - 310,
            splashX: 78,
            splashY: (lv.waterY || 690) - 4,
            targetX: Math.max(132, lv.spawn.x),
            targetY: lv.spawn.y,
            splashed: false
          };
          this.player.x = this.entryAnim.startX;
          this.player.y = this.entryAnim.startY;
          this.player.grounded = false;
        } else if (et.type === 'ridge_arrive') {
          this.entryAnim = {
            type: 'ridge_arrive',
            timer: 0,
            duration: 0.65,
            startX: -32,
            targetX: lv.spawn.x,
            targetY: lv.spawn.y
          };
          this.player.x = -32;
          this.player.y = lv.spawn.y;
          this.player.grounded = true;
        } else if (et.type === 'hollow_arrive') {
          this.entryAnim = {
            type: 'hollow_arrive',
            timer: 0,
            duration: 1.15,
            startX: Math.max(24, lv.spawn.x - 105),
            startY: 165,
            targetX: lv.spawn.x,
            targetY: lv.spawn.y
          };
          this.player.x = this.entryAnim.startX;
          this.player.y = this.entryAnim.startY;
          this.player.grounded = false;
        }
      }
      this.dancingKoalas = (lv.dancingKoalas || []).map((dk) => ({
        ...dk,
        y: dk.y != null ? dk.y : this._getSurfaceY(dk.x)
      }));
      this.launchBarrels = (lv.launchBarrels || []).map((b) => ({
        ...b,
        baseY: b.y,
        curAngle: b.angle != null ? b.angle : 0.72,
        power: b.power || 1120,
        flightTime: b.flightTime || 1.65,
        moveAmpY: b.moveAmpY || 0,
        moveSpeed: b.moveSpeed || 0,
        movePhase: b.movePhase || 0,
        reenterCooldown: 0,
        squashTimer: 0,
        recoil: 0,
        occupyTimer: 0,
        fireBuffered: false,
        phase: b.phase || 0
      }));
      // Swinging Outback Wrecking-Pendulums (Iron-Banded Canyon Boulders, Mossy Creek Logs & Moonlit Bramble Rams!)
      this.canyonGates = (lv.canyonGates || []).map((cg, idx) => {
        const px = cg.pivotX != null ? cg.pivotX : cg.x;
        const py = cg.pivotY != null ? cg.pivotY : 34;
        const len = cg.length || 340;
        const maxA = cg.maxAngle || 0.72;
        return {
          pivotX: px,
          pivotY: py,
          length: len,
          maxAngle: maxA,
          speed: cg.speed || 1.85,
          phase: cg.phase != null ? cg.phase : idx * 1.7,
          radius: cg.radius || 42,
          angle: 0,
          headX: px,
          headY: py + len,
          style: cg.style || (lv.isHollow ? 'hollow' : lv.isBillabong ? 'creek' : 'canyon')
        };
      });
      this.barrelShockwaves = [];
      this.zipLines = (lv.zipLines || []).map((z) => ({
        ...z,
        speed: z.speed || 450,
        t: 0,
        active: false
      }));
      this.boulderSpawners = (lv.boulderSpawners || []).map((bs) => ({
        ...bs,
        y: bs.y != null ? bs.y : this._getSurfaceY(bs.x),
        dir: bs.dir || -1,
        speed: bs.speed || 255,
        interval: bs.interval || 3.6,
        size: bs.size || 66,
        timer: bs.initialDelay != null ? bs.initialDelay : 1.0,
        telegraphTimer: 0
      }));
      this.rollingBoulders = [];

      this.coins = lv.coins.map((c, idx) => ({
        x: c.x,
        y: c.y,
        phase: idx * 0.5,
        collected: false
      }));
      // Auto-populate golden Wall-Kick Zigzag & Summit Crown coins for integrated Wall-Jump Chimneys!
      for (let i = 0; i < this.wallPillars.length; i++) {
        const wp = this.wallPillars[i];
        if (wp.chimneyMidX != null) {
          const mx = wp.chimneyMidX;
          for (let step = 0; step < 4; step++) {
            const cy = wp.y + wp.h - 24 - step * 68;
            const cx = mx + (step % 2 === 0 ? -34 : 34);
            this.coins.push({ x: cx, y: cy, phase: step * 0.65, collected: false });
          }
          // 3-coin Golden Summit Crown atop the chimney!
          this.coins.push(
            { x: mx - 38, y: wp.y - 26, phase: 0.2, collected: false },
            { x: mx, y: wp.y - 44, phase: 0.9, collected: false },
            { x: mx + 38, y: wp.y - 26, phase: 1.6, collected: false }
          );
        } else if (wp.crownCoins) {
          const cx = wp.x + wp.w * 0.5;
          this.coins.push(
            { x: cx - 28, y: wp.y - 28, phase: 0.3, collected: false },
            { x: cx, y: wp.y - 44, phase: 1.0, collected: false },
            { x: cx + 28, y: wp.y - 28, phase: 1.7, collected: false }
          );
        }
      }
      this.stars = lv.stars.map((s) => ({
        id: s.id,
        x: s.x,
        y: s.y,
        phase: s.id * 1.1,
        collected: false
      }));
      this.shields = (lv.shields || []).map((sh) => ({
        x: sh.x,
        y: sh.y,
        phase: 0,
        collected: false
      }));
      this.springs = (lv.springs || []).map((sp) => ({
        x: sp.x,
        y: sp.y,
        w: sp.w,
        h: sp.h,
        squashTimer: 0
      }));
      this.movingPlatforms = (lv.movingPlatforms || []).map((mp) => ({
        ...mp,
        dir: 1,
        dx: 0,
        dy: 0
      }));
      this.crumblePlatforms = (lv.crumblePlatforms || []).map((cp) => ({
        ...cp,
        state: 'solid',
        timer: 0,
        dropY: 0
      }));
      this.crates = (lv.crates || []).map((cr) => ({
        ...cr,
        used: false,
        bumpOffset: 0
      }));

      this.echidnas = (lv.echidnas || []).map((e) => {
        const surfY = this._getSurfaceY(e.x);
        return {
          x: e.x,
          y: surfY - 40,
          surfY: surfY,
          w: 54,
          h: 40,
          minX: e.minX,
          maxX: e.maxX,
          speed: e.speed || 98,
          dir: -1,
          state: 'patrol',
          stateTimer: 0.7 + Math.random() * 0.5,
          leapTime: 0,
          leapDur: 0.88,
          leapHeight: e.leapHeight || 132,
          rot: 0,
          styleAwarded: false,
          defeated: false
        };
      });

      this.enemies = lv.enemies.map((e) => ({
        kind: e.kind,
        x: e.x,
        y: e.kind === 'glider' ? e.baseY : e.kind === 'dropper' ? (e.canopyY != null ? e.canopyY : 82) : e.y,
        baseY: e.baseY || e.y,
        canopyY: e.canopyY != null ? e.canopyY : 82,
        minX: e.minX || e.x - 110,
        maxX: e.maxX || e.x + 110,
        speed: e.speed || 85,
        dir: -1,
        vy: 0,
        dropState: e.kind === 'dropper' || e.kind === 'ambush' ? 'perched' : 'patrol',
        telegraphTimer: 0,
        dropped: false,
        triggerDist: e.triggerDist || 235,
        phase: Math.random() * 5,
        defeated: false,
        fromAmbushZoneId: null,
        arenaLife: 0
      }));

      // SEAMLESS In-Level Canopy / Classic Drop Ambush Zones!
      this.ambushZones = (lv.ambushZones || []).map((az) => ({
        ...az,
        state: 'idle', // 'idle' | 'active' | 'cleared'
        vineProgress: 0,
        spawnedCount: 0,
        clearedCount: 0,
        spawnTimer: 0.75,
        lastSpawnSlot: -1
      }));

      // SEAMLESS In-Level Red-Dirt BUSH RUN Stampede Zones (auto-sprint + giant chasing boulder!)
      this.stampedeZones = (lv.stampedeZones || []).map((sz) => ({
        ...sz,
        state: 'idle', // 'idle' | 'active' | 'cleared'
        chaserX: sz.startX - 240,
        chaserRot: 0,
        smashTimer: 0
      }));

      // LEVEL 1-4 BILLABONG CROSSING MECHANICS (Lily Pads, Pink Lotus Bounce-Pads, Crocs, Overdrive River Barge & Platypus!)
      const wy = lv.waterY != null ? lv.waterY : lv.groundY;
      this.lilyPads = (lv.lilyPads || []).map((lp, idx) => ({
        x: lp.x,
        y: lp.y != null ? lp.y : wy - 6,
        baseY: lp.y != null ? lp.y : wy - 6,
        w: lp.w || 96,
        sinkDur: lp.sinkDur || 0.85,
        sinkRatio: 0,
        dipY: 0,
        submergedTimer: 0,
        phase: idx * 1.15,
        stoodOn: false
      }));
      this.lotusPads = (lv.lotusPads || []).map((lt, idx) => ({
        x: lt.x,
        y: lt.y != null ? lt.y : wy - 14,
        w: lt.w || 86,
        h: lt.h || 32,
        power: lt.power || 890,
        squashTimer: 0,
        phase: idx * 0.9
      }));
      this.crocodiles = (lv.crocodiles || []).map((c, idx) => ({
        x: c.x,
        y: c.y != null ? c.y : wy - 14,
        w: c.w || 164,
        h: 44,
        dir: c.dir || 1,
        dx: 0,
        speed: c.speed || 74,
        minX: c.minX != null ? c.minX : c.x - 110,
        maxX: c.maxX != null ? c.maxX : c.x + 110,
        cycleDur: c.cycleDur || 3.4,
        snapTimer: c.offset != null ? c.offset : idx * 1.15,
        state: 'swim' // 'swim' | 'telegraph' | 'snap'
      }));
      this.riverBarges = (lv.riverBarges || []).map((rb) => ({
        ...rb,
        startX: rb.x,
        startY: rb.y != null ? rb.y : wy - 20,
        x: rb.x,
        y: rb.y != null ? rb.y : wy - 20,
        w: rb.w || 360,
        h: 28,
        speed: rb.speed || 260,
        curSpeed: rb.speed || 260,
        endX: rb.endX || rb.x + 2060,
        dx: 0,
        dy: 0,
        tilt: 0,
        airOffset: 0,
        airVy: 0,
        prevSlope: 0,
        state: 'docked', // 'docked' | 'active' | 'arrived'
        waveTimer: 0.75,
        spawnedCount: 0,
        alphaSpawned: false
      }));
      this.rapidsLogs = (lv.rapidsLogs || []).map((rl) => ({
        x: rl.x,
        y: rl.y,
        w: rl.w || 165,
        h: rl.h || 54,
        label: rl.label || 'DUCK!'
      }));
      this.rapidsRocks = (lv.rapidsRocks || []).map((rr) => ({
        x: rr.x,
        y: rr.y,
        w: rr.w || 58,
        h: rr.h || 56,
        hopAwarded: false
      }));

      // LEVEL 1-5 WARNING SIGN RIDGE MECHANICS (Spring-Loaded Warning Sign Catapults & Twin Alpha Boss Arena!)
      this.signFlips = (lv.signFlips || []).map((sf) => ({
        x: sf.x,
        y: sf.y != null ? sf.y : this._getSurfaceY(sf.x),
        w: sf.w || 78,
        h: sf.h || 44,
        dir: sf.dir || 1,
        vx: sf.vx || 430,
        vy: sf.vy || 785,
        cooldown: 0,
        springAnim: 0
      }));
      this.bossShockwaves = [];
      this.bossArenas = (lv.bossArenas || []).map((ba) => {
        const fy = ba.floorY != null ? ba.floorY : this._getSurfaceY((ba.startX + ba.endX) * 0.5);
        return {
          ...ba,
          floorY: fy,
          state: 'idle', // 'idle' | 'intro' | 'active' | 'cleared'
          introTimer: 0,
          gateProgress: 0,
          enragedSpawned: false,
          patternIdx: 0,
          coordTimer: 0.75,
          bosses: (ba.bosses || []).map((b, idx) => ({
            name: b.name || (idx === 0 ? 'BRUISER' : 'RIPPER'),
            style: b.style || (idx === 0 ? 'charger' : 'pouncer'),
            startX: b.x,
            x: b.x,
            y: fy - 280, // drops dramatically into the arena during intro!
            vx: 0,
            vy: 0,
            dir: -1,
            hp: b.hp || 4,
            maxHp: b.hp || 4,
            scaleX: 1,
            scaleY: 1,
            state: 'intro_drop', // 'intro_drop' | 'patrol' | 'tel_charge' | 'charge' | 'tel_leap' | 'leap' | 'sky_drop' | 'clash_setup' | 'clash_charge' | 'dizzy' | 'defeated'
            timer: 0.9 + idx * 0.6,
            invulnTimer: 0,
            flashTimer: 0,
            targetX: b.x,
            enraged: false,
            afterimages: []
          }))
        };
      });
      this.platypuses = (lv.platypuses || []).map((pl) => ({
        ...pl,
        y: pl.y != null ? pl.y : this._getSurfaceY(pl.x),
        greeted: false,
        hopTimer: 0
      }));

      // LEVEL 1-6 BRAMBLE HOLLOW MECHANICS (Pendulum Swinging Vines, Red-Bellied Black Snakes, Brambles & Secret Leaf Switch!)
      this.swingVines = (lv.swingVines || []).map((sv, idx) => ({
        x: sv.x,
        topY: sv.topY != null ? sv.topY : 60,
        length: sv.length || 245,
        maxAngle: sv.maxAngle || 0.78,
        speed: sv.speed || 2.1,
        phase: sv.phase != null ? sv.phase : idx * 1.15,
        angle: 0,
        angVel: 0,
        holdFrac: 0.86,
        regrabCooldown: 0
      }));
      this.snakes = (lv.snakes || []).map((sn, idx) => {
        const isHang = sn.kind === 'hanging';
        const sy = isHang ? sn.y : (sn.y != null ? sn.y : this._getSurfaceY(sn.x));
        return {
          kind: sn.kind || 'ground',
          x: sn.x,
          y: sy,
          anchorY: sy,
          minX: sn.minX != null ? sn.minX : sn.x - 110,
          maxX: sn.maxX != null ? sn.maxX : sn.x + 110,
          speed: sn.speed || 102,
          dir: sn.dir || -1,
          state: 'patrol', // 'patrol' | 'coil' | 'lunge' | 'recover'
          timer: 0,
          cooldown: 0.4,
          cycleDur: sn.cycleDur || 3.2,
          hangPhase: sn.offset != null ? sn.offset : idx * 1.1,
          maxDrop: sn.maxDrop || 128,
          extension: 0,
          defeated: false
        };
      });
      this.brambles = (lv.brambles || []).map((br) => ({
        x: br.x,
        y: br.y != null ? br.y : this._getSurfaceY(br.x + (br.w || 90) * 0.5) - 24,
        w: br.w || 96,
        h: br.h || 26
      }));
      this.leafSwitch = lv.leafSwitch
        ? { ...lv.leafSwitch, activated: false, pulse: 0 }
        : null;

      this.segments = (lv.segments || []).map((seg) => ({ ...seg, cleared: false }));
    }

    _sx(wx) {
      return (wx - this.cameraX) * this.zoom;
    }

    _sy(wy) {
      return (wy - this.cameraY) * this.zoom;
    }

    grantShield(duration) {
      this.player.shieldActive = true;
      // Persistent 1-Hit Vegemite Shield in Story Mode (never silently expires before blocking a hit!)
      this.player.shieldTimer = 0;
    }

    respawnAtCheckpoint() {
      const p = this.player;
      p.x = this.respawnPos.x;
      p.y = this.respawnPos.y;
      p.vx = 0;
      p.vy = 0;
      p.facing = 1;
      p.grounded = true;
      p.onOneWay = false;
      p.ducking = false;
      p.climbing = false;
      p.inUpdraft = false;
      p.inBarrel = null;
      p.barrelLaunchTimer = 0;
      p.onZipLine = null;
      p.onSwingVine = null;
      p.onBarge = null;
      p.bargeCarry = null;
      p.vineFlingTimer = 0;
      p.vineChain = 0;
      p.signFlingTimer = 0;
      p.miniDashTimer = 0;
      p.slideAttackTimer = 0;
      p.jumpsUsed = 0;
      p.airDashUsed = false;
      p.lives = p.maxLives;
      p.invulnTimer = 1.8;
      p.shieldActive = false;
      p.shieldTimer = 0;
      p.afterimages = [];
      this.hitStopTimer = 0;
      this.stompChain = 0;
      this.hammockTriggered = false;
      this.hammockLaunchAnim = null;

      // Reset any active rolling boulders, unfinished ambush arenas & unfinished stampedes cleanly
      if (this.rollingBoulders) this.rollingBoulders = [];
      for (let i = 0; i < this.ambushZones.length; i++) {
        if (this.ambushZones[i].state === 'active') {
          this.ambushZones[i].state = 'idle';
          this.ambushZones[i].vineProgress = 0;
          this.ambushZones[i].spawnedCount = 0;
          this.ambushZones[i].clearedCount = 0;
          for (let j = 0; j < this.enemies.length; j++) {
            if (this.enemies[j].fromAmbushZoneId === this.ambushZones[i].id) {
              this.enemies[j].defeated = true;
            }
          }
        }
      }
      for (let i = 0; i < this.stampedeZones.length; i++) {
        if (this.stampedeZones[i].state === 'active') {
          this.stampedeZones[i].state = 'idle';
          this.stampedeZones[i].chaserX = this.stampedeZones[i].startX - 240;
        }
      }
      this._resetActiveRiverBarges();
      this._resetActiveBossArenas();
      for (let i = 0; i < this.lilyPads.length; i++) {
        this.lilyPads[i].sinkRatio = 0;
        this.lilyPads[i].submergedTimer = 0;
        this.lilyPads[i].dipY = 0;
      }
      this.baseZoom = this._getBaseZoom();
      this.zoom = this.baseZoom;
      this.targetZoom = this.baseZoom;
      this.viewW = this.cfg.WIDTH / this.zoom;
      this.viewH = this.cfg.HEIGHT / this.zoom;
      this.cameraY = 0;

      const maxCam = this._getSecretMaxCamX();
      this.cameraX = Math.max(0, Math.min(maxCam, p.x - this.viewW * 0.36));
    }

    markSegmentCleared(segmentId) {
      for (let i = 0; i < this.segments.length; i++) {
        if (this.segments[i].id === segmentId) this.segments[i].cleared = true;
      }
      this.player.invulnTimer = 1.2;
      this.grantShield(14);
    }

    _getActiveAmbushZone() {
      for (let i = 0; i < this.ambushZones.length; i++) {
        if (this.ambushZones[i].state === 'active') return this.ambushZones[i];
      }
      return null;
    }

    _getActiveStampedeZone() {
      for (let i = 0; i < this.stampedeZones.length; i++) {
        if (this.stampedeZones[i].state === 'active') return this.stampedeZones[i];
      }
      return null;
    }

    _finishLevel() {
      if (this.completed) return;
      this.completed = true;
      const lv = this.level;
      this.game.effects.spawnBurst(this._sx(this.player.x), this._sy(this.player.y - 60), '#ffd22b', 28);
      this.game.effects.spawnBurst(this._sx(this.player.x), this._sy(this.player.y - 90), '#42e66a', 20);
      if (this.callbacks.onLevelClear) {
        this.callbacks.onLevelClear({
          stars: this.starsCollected.slice(),
          coins: this.coinsCollected,
          stomps: this.bearsStomped,
          isBonus: !!lv.isBonus
        });
      }
    }

    update(dt, input) {
      this.animTime += dt;

      if (this.timeRemaining !== null && !this.completed) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this._finishLevel();
          return;
        }
      }

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        this.game.effects.update(dt * 0.25, this.cfg.STAGES[0], true);
        return;
      }

      const p = this.player;
      const lv = this.level;
      const audio = this.game.audio;
      const effects = this.game.effects;

      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 15);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 15);
      const targetLean = p.wallSliding
        ? -p.wallDir * 0.14
        : p.ducking || p.climbing || p.onSwingVine
        ? 0
        : Math.max(-0.11, Math.min(0.11, p.vx * 0.00028));
      p.leanAngle += (targetLean - (p.leanAngle || 0)) * Math.min(1, dt * 14);

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.barrelLaunchTimer > 0) {
        p.barrelLaunchTimer = Math.max(0, p.barrelLaunchTimer - dt);
        if (p.barrelLaunchTimer > 0.18) {
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.78 });
          // Blazing cannonball comet flames & wind speed-streaks!
          effects.particles.push({
            x: this._sx(p.x - p.vx * 0.018 + (Math.random() - 0.5) * 18),
            y: this._sy(p.y - 38 + (Math.random() - 0.5) * 18),
            vx: -p.vx * 0.14 + (Math.random() - 0.5) * 45,
            vy: -p.vy * 0.08 + (Math.random() - 0.5) * 45,
            life: 0.24,
            maxLife: 0.24,
            size: Math.random() < 0.5 ? 7 : 5,
            color: Math.random() < 0.55 ? '#ffd22b' : '#ff591a',
            gravity: 80
          });
        }
      }
      if (p.signFlingTimer > 0) {
        p.signFlingTimer = Math.max(0, p.signFlingTimer - dt);
      }
      if (p.vineFlingTimer > 0) {
        p.vineFlingTimer = Math.max(0, p.vineFlingTimer - dt);
        if (p.vineFlingTimer > 0.14 && Math.random() < 0.55) {
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.62 });
        }
      }
      for (let i = this.barrelShockwaves.length - 1; i >= 0; i--) {
        const sw = this.barrelShockwaves[i];
        sw.r += 270 * dt;
        sw.alpha -= dt * 3.0;
        if (sw.alpha <= 0) this.barrelShockwaves.splice(i, 1);
      }
      if (p.zipCooldown > 0) p.zipCooldown = Math.max(0, p.zipCooldown - dt);
      if (p.miniDashCooldown > 0) p.miniDashCooldown = Math.max(0, p.miniDashCooldown - dt);
      if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
      if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
      if (p.dashChainWindow > 0) p.dashChainWindow = Math.max(0, p.dashChainWindow - dt);
      if (p.dashMagnetTimer > 0) p.dashMagnetTimer = Math.max(0, p.dashMagnetTimer - dt);
      for (let i = this.dashDebris.length - 1; i >= 0; i--) {
        const d = this.dashDebris[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 1180 * dt;
        d.rot += d.vrot * dt;
        d.life -= dt;
        if (d.life <= 0) this.dashDebris.splice(i, 1);
      }
      if (p.updraftGraceTimer > 0) p.updraftGraceTimer = Math.max(0, p.updraftGraceTimer - dt);
      // Story Mode Vegemite Shield persists until it blocks a real hit (no silent expiration!)

      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }

      for (let i = this.squashedBears.length - 1; i >= 0; i--) {
        this.squashedBears[i].timer -= dt;
        if (this.squashedBears[i].timer <= 0) this.squashedBears.splice(i, 1);
      }
      for (let i = this.launchedBears.length - 1; i >= 0; i--) {
        const lb = this.launchedBears[i];
        lb.x += lb.vx * dt;
        lb.vy += 1450 * dt;
        lb.y += lb.vy * dt;
        lb.rot += lb.vrot * dt;
        lb.timer -= dt;
        if (lb.timer <= 0) this.launchedBears.splice(i, 1);
      }
      for (let i = this.launchedEchidnas.length - 1; i >= 0; i--) {
        const le = this.launchedEchidnas[i];
        le.x += le.vx * dt;
        le.vy += 1450 * dt;
        le.y += le.vy * dt;
        le.rot += le.vrot * dt;
        le.timer -= dt;
        if (le.timer <= 0) this.launchedEchidnas.splice(i, 1);
      }

      // Reusable Physical Level Entry Transitions (1-2->1-3 Hammock Drop, 1-3->1-4 Creek Splash, 1-4->1-5+ Ridge Arrive!)
      if (this.entryAnim) {
        const ea = this.entryAnim;
        ea.timer += dt;
        const t = Math.min(1, ea.timer / ea.duration);
        p.facing = 1;
        if (ea.type === 'hammock_drop') {
          const ease = 1 - Math.pow(1 - t, 2.2);
          p.x = ea.startX + (ea.targetX - ea.startX) * ease + Math.sin(t * Math.PI * 2) * 14 * (1 - t);
          p.y = ea.startY + (ea.targetY - ea.startY) * ease;
          p.vx = 0;
          p.vy = 0;
          p.grounded = false;
          if (t >= 1) {
            this.entryAnim = null;
            p.x = ea.targetX;
            p.y = ea.targetY;
            p.grounded = true;
            p.scaleX = 1.24;
            p.scaleY = 0.78;
            audio.playSfx('move', { rate: 1.05 });
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 6), '#e08b4f', 16);
          }
        } else if (ea.type === 'creek_splash') {
          if (t < 0.56) {
            const sub = t / 0.56;
            p.x = ea.startX + (ea.splashX - ea.startX) * sub;
            p.y = ea.startY + (ea.splashY - ea.startY) * (sub * sub);
            p.grounded = false;
            if (Math.random() < 0.5) {
              effects.particles.push({
                x: this._sx(p.x),
                y: this._sy(p.y - 20),
                vx: -40,
                vy: -40,
                life: 0.25,
                maxLife: 0.25,
                size: 5,
                color: '#7ef5ee',
                gravity: 110
              });
            }
          } else {
            if (!ea.splashed) {
              ea.splashed = true;
              audio.playSfx('spring', { rate: 1.12 });
              effects.triggerShake(5, 0.16);
              effects.spawnBurst(this._sx(ea.splashX), this._sy(ea.splashY), '#6ef2eb', 24);
              effects.spawnBurst(this._sx(ea.splashX), this._sy(ea.splashY), '#ffffff', 16);
            }
            const sub = (t - 0.56) / 0.44;
            p.x = ea.splashX + (ea.targetX - ea.splashX) * sub;
            p.y = ea.splashY + (ea.targetY - ea.splashY) * sub - Math.sin(sub * Math.PI) * 95;
            p.grounded = false;
          }
          if (t >= 1) {
            this.entryAnim = null;
            p.x = ea.targetX;
            p.y = ea.targetY;
            p.vx = 140;
            p.vy = 0;
            p.grounded = true;
            p.scaleX = 1.22;
            p.scaleY = 0.80;
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 4), '#78d458', 10);
          }
        } else if (ea.type === 'ridge_arrive') {
          p.x = ea.startX + (ea.targetX - ea.startX) * t;
          p.y = ea.targetY;
          p.vx = 240;
          p.vy = 0;
          p.grounded = true;
          if (t >= 1) {
            this.entryAnim = null;
            p.vx = 0;
          }
        } else if (ea.type === 'hollow_arrive') {
          // Seamless continuation from 1-5's hollow_descent: Swings in on the glowing moonlit canopy vine & flips onto the mossy glade!
          if (t < 0.62) {
            const st = t / 0.62;
            const ang = -0.82 + st * 1.48;
            const pivotX = ea.targetX - 30;
            const pivotY = 58;
            const vLen = 335;
            p.x = pivotX + Math.sin(ang) * vLen;
            p.y = pivotY + Math.cos(ang) * vLen + 52;
            p.grounded = false;
          } else {
            const dt2 = (t - 0.62) / 0.38;
            const relX = (ea.targetX - 30) + Math.sin(0.66) * 335;
            const relY = 58 + Math.cos(0.66) * 335 + 52;
            p.x = relX + (ea.targetX - relX) * dt2;
            p.y = relY + (ea.targetY - relY) * (dt2 * dt2) - Math.sin(dt2 * Math.PI) * 78;
            p.grounded = false;
          }
          if (Math.random() < 0.65) {
            effects.particles.push({
              x: this._sx(p.x),
              y: this._sy(p.y - 34),
              vx: -30 + Math.random() * 60,
              vy: -35,
              life: 0.32,
              maxLife: 0.32,
              size: 5,
              color: Math.random() < 0.5 ? '#9d8cff' : '#6ef5b8',
              gravity: 25
            });
          }
          if (t >= 1) {
            this.entryAnim = null;
            p.x = ea.targetX;
            p.y = ea.targetY;
            p.vx = 0;
            p.vy = 0;
            p.grounded = true;
            p.scaleX = 1.24;
            p.scaleY = 0.78;
            audio.playSfx('move', { rate: 1.08 });
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 6), '#6ef5b8', 20);
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 6), '#9d8cff', 12);
          }
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      // Reusable Physical Level Exit Transitions (1-3 Canyon Creek Dive -> 1-4, 1-4 Ridge Trail Sprint -> 1-5!)
      if (this.exitAnim) {
        const ex = this.exitAnim;
        ex.timer += dt;
        const t = Math.min(1, ex.timer / ex.duration);
        p.facing = 1;
        if (ex.type === 'creek_dive') {
          p.x = ex.startX + t * 220;
          p.y = ex.startY - Math.sin(Math.min(1, t * 1.45) * Math.PI) * 115 + Math.pow(t, 2.2) * 320;
          p.grounded = false;
          this.cameraY += (Math.max(0, t * 150) - this.cameraY) * Math.min(1, dt * 5);
          if (Math.random() < 0.65) {
            effects.particles.push({
              x: this._sx(p.x - 10),
              y: this._sy(p.y - 24),
              vx: -50 - Math.random() * 40,
              vy: -30 - Math.random() * 40,
              life: 0.32,
              maxLife: 0.32,
              size: 6,
              color: Math.random() < 0.5 ? '#6ef2eb' : '#ffd22b',
              gravity: 90
            });
          }
        } else if (ex.type === 'ridge_sprint') {
          p.x = ex.startX + t * 230;
          p.y = ex.startY - t * 38;
          p.vx = 280;
          p.grounded = true;
          if (Math.random() < 0.45) {
            effects.particles.push({
              x: this._sx(p.x - 12),
              y: this._sy(p.y - 4),
              vx: -60,
              vy: -30,
              life: 0.25,
              maxLife: 0.25,
              size: 5,
              color: '#e0a96d',
              gravity: 90
            });
          }
        } else if (ex.type === 'hollow_descent') {
          // Cinematic 3-Phase Moonlit Vine-Swing Descent off the Twilight Ridge into 1-6: Bramble Hollow!
          const pivotX = ex.startX + 135;
          const pivotY = ex.startY - 315;
          const vLen = 250;
          if (t < 0.28) {
            // Phase 1: Leap off the cliff overlook toward the glowing moonlit vine!
            const p1 = t / 0.28;
            const grabX = pivotX + Math.sin(-0.42) * vLen;
            const grabY = pivotY + Math.cos(-0.42) * vLen + 52;
            p.x = ex.startX + (grabX - ex.startX) * p1;
            p.y = ex.startY + (grabY - ex.startY) * p1 - Math.sin(p1 * Math.PI) * 58;
            if (!ex.grabbedPlayed && p1 > 0.88) {
              ex.grabbedPlayed = true;
              audio.playSfx('rustle', { volume: 0.42 });
              effects.spawnBurst(this._sx(grabX), this._sy(grabY - 50), '#6ef5b8', 16);
            }
          } else if (t < 0.72) {
            // Phase 2: Sweeping pendulum swing out over the misty moonlit hollow canopy!
            const p2 = (t - 0.28) / 0.44;
            const ang = -0.42 + p2 * 1.18;
            p.x = pivotX + Math.sin(ang) * vLen;
            p.y = pivotY + Math.cos(ang) * vLen + 52;
          } else {
            // Phase 3: Release & dive gracefully down into the glowing indigo Bramble Hollow below!
            const p3 = (t - 0.72) / 0.28;
            const relX = pivotX + Math.sin(0.76) * vLen;
            const relY = pivotY + Math.cos(0.76) * vLen + 52;
            p.x = relX + p3 * 120;
            p.y = relY - Math.sin(Math.min(1, p3 * 1.15) * Math.PI) * 52 + p3 * p3 * 360;
            this.cameraY += (Math.max(0, p3 * 165) - this.cameraY) * Math.min(1, dt * 6);
          }
          p.grounded = false;
          if (Math.random() < 0.78) {
            effects.particles.push({
              x: this._sx(p.x - 6),
              y: this._sy(p.y - 30),
              vx: -40 + Math.random() * 28,
              vy: -45 - Math.random() * 40,
              life: 0.40,
              maxLife: 0.40,
              size: 6,
              color: Math.random() < 0.5 ? '#9d8cff' : '#6ef5b8',
              gravity: 30
            });
          }
        } else if (ex.type === 'ember_ascent') {
          // Grounded sprint up the solid crimson-lit rocky trail toward 1-7 Rainbow Campfire!
          // Matches the exact slope (-0.16 rad) of the 340px rocky embankment — never walks in mid-air!
          const goalX = ex.goalX != null ? ex.goalX : ex.startX;
          const groundY = ex.goalGroundY != null ? ex.goalGroundY : ex.startY;
          p.x = ex.startX + t * 215;
          const dxRamp = Math.max(0, p.x - (goalX - 10));
          const slopeY = groundY - dxRamp * Math.tan(0.16);
          if (ex.startY < groundY - 4 && t < 0.24) {
            // If triggered mid-air (e.g. jumping into goal), cleanly arc down onto the rocky trail first!
            const lt = t / 0.24;
            const ease = lt * lt;
            p.y = ex.startY + (slopeY - ex.startY) * ease;
            p.grounded = false;
          } else {
            p.y = slopeY;
            p.grounded = true;
          }
          p.vx = 275;
          p.vy = 0;
          if (p.grounded && Math.random() < 0.55) {
            effects.particles.push({
              x: this._sx(p.x - 10),
              y: this._sy(p.y - 12),
              vx: -55,
              vy: -55 - Math.random() * 40,
              life: 0.32,
              maxLife: 0.32,
              size: 5,
              color: Math.random() < 0.5 ? '#ff591a' : '#ffd22b',
              gravity: -35
            });
          }
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        if (t >= 1 && !ex.finished) {
          ex.finished = true;
          this._finishLevel();
        }
        return;
      }

      // Level 2 Arrival Pop-Up Intro: Climbs up the vine & pops joyfully onto the canopy!
      if (this.vineArrival && this.vineArrival.active) {
        const va = this.vineArrival;
        p.x = va.x;
        p.vx = 0;
        p.vy = -380;
        p.y += p.vy * dt;
        p.climbing = true;
        p.grounded = false;
        if (p.y <= va.targetY + 4) {
          va.active = false;
          p.y = va.targetY;
          p.climbing = false;
          p.vy = -445;
          p.vx = 185;
          p.facing = 1;
          p.scaleX = 0.84;
          p.scaleY = 1.2;
          audio.playSfx('move', { rate: 1.18 });
          effects.spawnBurst(this._sx(p.x), this._sy(va.targetY - 6), '#92de4c', 16);
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      // Level 2 Summit Pier Continuous Camera Dive: Snaps Hammock free & smoothly pans down into open sky!
      if (this.hammockLaunchAnim) {
        const ha = this.hammockLaunchAnim;
        ha.timer += dt;
        const tNorm = Math.min(1, ha.timer / ha.duration);
        ha.x += (190 * (1 - tNorm * 0.55)) * dt;
        ha.vy += 520 * dt;
        ha.y += ha.vy * dt;
        ha.tilt = Math.sin(tNorm * Math.PI) * 0.24;

        // Continuously pan camera RIGHT & DOWN so the Summit Pier scrolls smoothly UP off the screen!
        const targetCX = ha.x - this.viewW * 0.5;
        this.cameraX += (targetCX - this.cameraX) * Math.min(1, dt * 4.5);
        const targetCY = Math.max(0, ha.y - this.viewH * 0.44);
        this.cameraY += (targetCY - this.cameraY) * Math.min(1, dt * 4.2);

        if (Math.random() < 0.55) {
          effects.particles.push({
            x: this._sx(ha.x - 16),
            y: this._sy(ha.y - 24),
            vx: -70 - Math.random() * 50,
            vy: -30 - Math.random() * 40,
            life: 0.35,
            maxLife: 0.35,
            size: 5,
            color: Math.random() < 0.5 ? '#ffd22b' : '#92de4c',
            gravity: 60
          });
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        if (ha.timer >= ha.duration && !ha.handedOff) {
          ha.handedOff = true;
          if (this.callbacks.onStartHammockDescent) {
            this.callbacks.onStartHammockDescent({
              lives: p.lives,
              maxLives: p.maxLives,
              coins: this.coinsCollected,
              stomps: this.bearsStomped,
              stars: this.starsCollected.slice(),
              shieldActive: p.shieldActive,
              shieldTimer: p.shieldTimer,
              startScreenX: Math.max(70, Math.min(this.cfg.WIDTH - 70, this._sx(ha.x))),
              startScreenY: Math.max(180, Math.min(this.cfg.HEIGHT - 220, this._sy(ha.y))),
              startTilt: ha.tilt,
              fromPier: true
            });
          }
        }
        return;
      }

      if (this.checkpointReached && this.checkpointHoist < 1) {
        this.checkpointHoist = Math.min(1, this.checkpointHoist + dt * 3.2);
      }
      if (this.summitCheckpointReached && this.summitCheckpointHoist < 1) {
        this.summitCheckpointHoist = Math.min(1, this.summitCheckpointHoist + dt * 3.2);
      }

      // Update Decoy Distraction Bushes (always anchored to the top-most canvas canopy rim!)
      const topBushY = this._getTopCanopyBushY();
      for (let i = 0; i < this.decoyBushes.length; i++) {
        const db = this.decoyBushes[i];
        db.y = topBushY;
        if (db.shakeTimer > 0) db.shakeTimer = Math.max(0, db.shakeTimer - dt);
        if (db.rustleTrigger && !db.rustled && Math.abs(p.x - db.x) < 175) {
          db.rustled = true;
          db.shakeTimer = 0.65;
          audio.playSfx('rustle', { volume: 0.14 });
          effects.spawnBurst(this._sx(db.x), this._sy(db.y + 8), '#7cb835', 7);
        }
      }

      // Update Seamless In-Level Ambush Zones, Stampedes, Billabong Elements & Twin Alpha Boss Arenas!
      this._updateAmbushZones(dt);
      this._updateStampedeZones(dt);
      this._updateBillabongElements(dt);
      this._updateBossArenas(dt, input);

      // ==================== OUTBACK SUPER-CANNON BARRELS & SWINGING WRECKING-PENDULUMS ====================
      let specialJumpConsumed = false;
      for (let i = 0; i < this.canyonGates.length; i++) {
        const cg = this.canyonGates[i];
        cg.angle = Math.sin(this.animTime * cg.speed + cg.phase) * cg.maxAngle;
        cg.headX = cg.pivotX + Math.sin(cg.angle) * cg.length;
        cg.headY = cg.pivotY + Math.cos(cg.angle) * cg.length;
      }
      for (let i = 0; i < this.launchBarrels.length; i++) {
        const b = this.launchBarrels[i];
        if (b.reenterCooldown > 0) b.reenterCooldown = Math.max(0, b.reenterCooldown - dt);
        if (b.squashTimer > 0) b.squashTimer = Math.max(0, b.squashTimer - dt);
        if (b.recoil > 0.1) b.recoil *= Math.pow(0.008, dt);
        else b.recoil = 0;
        if (b.moveAmpY) {
          b.y = b.baseY + Math.sin(this.animTime * b.moveSpeed + b.movePhase) * b.moveAmpY;
        }
        if (b.rotateSpeed) {
          b.phase += dt * b.rotateSpeed;
          const minA = b.minAngle != null ? b.minAngle : -0.5;
          const maxA = b.maxAngle != null ? b.maxAngle : 1.1;
          b.curAngle = minA + ((Math.sin(b.phase) + 1) * 0.5) * (maxA - minA);
        }
      }

      if (p.inBarrel) {
        const b = p.inBarrel;
        b.occupyTimer += dt;
        const bobY = b.bobAmp ? Math.sin(this.animTime * 3.0 + b.x * 0.01) * b.bobAmp : 0;
        // Smooth elastic pull-in toward barrel center instead of harsh teleport snap!
        const snapT = Math.min(1, dt * 26);
        p.x += (b.x - p.x) * snapT;
        p.y += (b.y + bobY + 34 - p.y) * snapT;
        p.vx = 0;
        p.vy = 0;
        p.grounded = false;
        p.ducking = false;

        if (input.jumpPressed || input.confirmPressed) {
          b.fireBuffered = true;
        }

        const wantsFire =
          (b.autoFire && b.occupyTimer >= 0.14) ||
          (b.fireBuffered && b.occupyTimer >= 0.05);
        if (wantsFire) {
          specialJumpConsumed = true;
          const ang = b.curAngle;
          p.inBarrel = null;
          b.fireBuffered = false;
          p.x = b.x + Math.sin(ang) * 32;
          p.y = b.y + bobY - Math.cos(ang) * 32 + 34;
          p.vx = Math.sin(ang) * b.power;
          p.vy = -Math.cos(ang) * b.power;
          p.facing = p.vx < -10 ? -1 : 1;
          p.jumpsUsed = 1; // still preserves mid-air double-jump for precision rescues!
          p.airDashUsed = false;
          p.barrelLaunchTimer = b.flightTime || 1.65;
          p.scaleX = 0.70;
          p.scaleY = 1.38;
          b.reenterCooldown = 0.34;
          b.squashTimer = 0.36;
          b.recoil = 24;
          this.hitStopTimer = 0.042;
          const muzzleX = b.x + Math.sin(ang) * 40;
          const muzzleY = b.y + bobY - Math.cos(ang) * 40;
          this.barrelShockwaves.push({ x: muzzleX, y: muzzleY, r: 12, alpha: 1.0 });
          this.barrelShockwaves.push({ x: muzzleX, y: muzzleY, r: 28, alpha: 0.75 });
          audio.playSfx('crate', { rate: 0.56, volume: 0.85 });
          audio.playSfx('spring', { rate: 0.96, volume: 0.75 });
          audio.playSfx('roar', { rate: 1.25, volume: 0.32 });
          this.game.input.vibrate(95, 0.75);
          effects.triggerShake(13, 0.24);
          effects.triggerFlash('#ffd86b', 0.16);
          effects.spawnBurst(this._sx(muzzleX), this._sy(muzzleY), '#ffd22b', 30);
          effects.spawnBurst(this._sx(muzzleX), this._sy(muzzleY), '#ff591a', 22);
          effects.spawnBurst(this._sx(muzzleX), this._sy(muzzleY), '#ffffff', 14);
          effects.addPopup(this._sx(b.x), this._sy(b.y + bobY - 58), b.power >= 1150 ? 'SUPER CANNON!!' : 'MEGA BLAST!', '#ffd22b', 14);
        }
      }

      // ==================== PENDULUM SWINGING VINES (Tarzan / DKC Vine Swinging!) ====================
      for (let i = 0; i < this.swingVines.length; i++) {
        const sv = this.swingVines[i];
        if (sv.regrabCooldown > 0) sv.regrabCooldown = Math.max(0, sv.regrabCooldown - dt);
        if (p.onSwingVine !== sv) {
          // Gentle moonlit idle pendulum sway
          const idleAng = Math.sin(this.animTime * sv.speed + sv.phase) * (sv.maxAngle * 0.45);
          sv.angle += (idleAng - sv.angle) * Math.min(1, dt * 4.5);
          sv.angVel *= Math.pow(0.2, dt);
        }
      }

      if (p.onSwingVine) {
        const sv = p.onSwingVine;
        // Weighty, Graceful, Lush Pendulum Vine Swinging (Rhythmic Tarzan Tempo + Massive Soaring Launches!)
        const gravAcc = -(960 / Math.max(180, sv.length)) * Math.sin(sv.angle);
        const pumpAcc = input.moveX * 3.1;
        // Gentle resonance assist when holding in the current swing direction!
        const resonance = Math.abs(input.moveX) > 0.15 && Math.sign(input.moveX) === Math.sign(sv.angVel) ? input.moveX * 0.55 : 0;
        sv.angVel += (gravAcc + pumpAcc + resonance) * dt;
        sv.angVel *= Math.pow(0.92, dt);
        sv.angVel = Math.max(-2.55, Math.min(2.55, sv.angVel));
        sv.angle += sv.angVel * dt;
        if (sv.angle > sv.maxAngle) {
          sv.angle = sv.maxAngle;
          if (sv.angVel > 0) sv.angVel *= -0.40;
        } else if (sv.angle < -sv.maxAngle) {
          sv.angle = -sv.maxAngle;
          if (sv.angVel < 0) sv.angVel *= -0.40;
        }

        // Shimmy smoothly Up/Down along the vine
        if (input.upHeld) sv.holdFrac = Math.max(0.56, sv.holdFrac - dt * 0.50);
        else if (input.duckHeld) sv.holdFrac = Math.min(0.97, sv.holdFrac + dt * 0.50);

        const holdLen = sv.length * sv.holdFrac;
        const hx = sv.x + Math.sin(sv.angle) * holdLen;
        const hy = sv.topY + Math.cos(sv.angle) * holdLen;
        p.x = hx;
        p.y = hy + 52;
        p.vx = Math.cos(sv.angle) * sv.angVel * holdLen;
        p.vy = -Math.sin(sv.angle) * sv.angVel * holdLen;
        p.facing = Math.abs(input.moveX) > 0.15 ? (input.moveX > 0 ? 1 : -1) : p.vx >= 0 ? 1 : -1;
        p.grounded = false;
        p.ducking = false;

        // Streaming moonlit wind & leaf whoosh trails at smooth swing speed!
        if (Math.abs(sv.angVel) > 0.85 && Math.random() < 0.55) {
          effects.particles.push({
            x: this._sx(hx),
            y: this._sy(hy + 12),
            vx: -p.vx * 0.18 + (Math.random() - 0.5) * 35,
            vy: -p.vy * 0.12 - 18,
            life: 0.28,
            maxLife: 0.28,
            size: Math.abs(sv.angVel) > 1.45 ? 6 : 4,
            color: Math.abs(sv.angle) > 0.34 ? '#ffd22b' : '#6ef5b8',
            gravity: 55
          });
        }

        // Press JUMP -> MASSIVE Soaring Tarzan Vine Launch (easy, rhythmic release window!)
        if (input.jumpPressed) {
          specialJumpConsumed = true;
          p.onSwingVine = null;
          sv.regrabCooldown = 0.34;
          const launchDir = Math.abs(input.moveX) > 0.15 ? Math.sign(input.moveX) : (p.vx >= -25 ? 1 : -1);
          const sweetSpot = (launchDir > 0 && sv.angle > 0.30 && sv.angVel > 0.16) || (launchDir < 0 && sv.angle < -0.30 && sv.angVel < -0.16);
          const forwardBoost = Math.max(365, Math.abs(p.vx) * 1.45 + (sweetSpot ? 185 : 120));
          p.vx = Math.max(-590, Math.min(590, launchDir * forwardBoost));
          p.vy = Math.min(sweetSpot ? -675 : -620, Math.max(-730, (sweetSpot ? -685 : -630) + Math.min(0, p.vy * 0.25)));
          p.signFlingTimer = 0.56;
          p.vineFlingTimer = 0.56;
          p.jumpsUsed = 1; // still preserves full mid-air double-jump & air-dash!
          p.airDashUsed = false;
          p.scaleX = 0.76;
          p.scaleY = 1.28;
          audio.playSfx('move', { rate: sweetSpot ? 1.30 : 1.16 });
          if (sweetSpot) {
            audio.playSfx('spring', { rate: 1.20, volume: 0.42 });
            effects.triggerShake(4, 0.12);
            effects.addPopup(this._sx(hx), this._sy(hy - 28), 'MEGA SWING!', '#ffd22b', 12);
          }
          effects.spawnBurst(this._sx(hx), this._sy(hy), '#6ef5b8', 16);
          effects.spawnBurst(this._sx(hx), this._sy(hy), '#ffd22b', sweetSpot ? 14 : 7);
        }
      }

      // ==================== CANYON ZIP-LINES (Rayman / DKC High-Speed Pulley Lines!) ====================
      for (let i = 0; i < this.zipLines.length; i++) {
        const zl = this.zipLines[i];
        if (!zl.active && zl.t > 0) {
          zl.t = Math.max(0, zl.t - dt * 0.9); // pulley glides back to start when idle
        }
      }

      if (p.onZipLine) {
        const zl = p.onZipLine;
        const len = Math.max(1, Math.hypot(zl.x2 - zl.x1, zl.y2 - zl.y1));
        zl.t += (zl.speed * dt) / len;
        const cx = zl.x1 + (zl.x2 - zl.x1) * Math.min(1, zl.t);
        const cy = zl.y1 + (zl.y2 - zl.y1) * Math.min(1, zl.t);
        p.x = cx;
        p.y = cy + 72;
        p.vx = ((zl.x2 - zl.x1) / len) * zl.speed;
        p.vy = ((zl.y2 - zl.y1) / len) * zl.speed;
        p.facing = zl.x2 >= zl.x1 ? 1 : -1;
        p.grounded = false;
        p.ducking = false;
        p.jumpsUsed = 0;
        p.airDashUsed = false;

        // Golden sparks flying off the steel zip-line pulley!
        if (Math.random() < 0.65) {
          effects.particles.push({
            x: this._sx(cx),
            y: this._sy(cy),
            vx: -p.facing * (70 + Math.random() * 60),
            vy: -30 - Math.random() * 45,
            life: 0.22,
            maxLife: 0.22,
            size: 4,
            color: Math.random() < 0.5 ? '#ffd22b' : '#ffffff',
            gravity: 160
          });
        }

        // Vault off mid-zip with Jump, OR fling cleanly off the end!
        if (input.jumpPressed) {
          specialJumpConsumed = true;
          zl.active = false;
          p.onZipLine = null;
          p.zipCooldown = 0.35;
          p.vy = -685;
          p.vx = p.facing * 355;
          p.jumpsUsed = 1;
          audio.playSfx('move', { rate: 1.22 });
          effects.spawnBurst(this._sx(cx), this._sy(cy + 16), '#ffd22b', 10);
        } else if (zl.t >= 1) {
          zl.active = false;
          p.onZipLine = null;
          p.zipCooldown = 0.35;
          p.vx = p.facing * 365;
          p.vy = -410;
          p.jumpsUsed = 1;
          audio.playSfx('move', { rate: 1.15 });
          effects.spawnBurst(this._sx(cx), this._sy(cy + 12), '#ffd22b', 12);
        }
      }

      // Update Horizontal & Vertical Moving Platforms!
      for (let i = 0; i < this.movingPlatforms.length; i++) {
        const mp = this.movingPlatforms[i];
        mp.dx = 0;
        mp.dy = 0;
        if (mp.axis === 'y') {
          const oldY = mp.y;
          mp.y += mp.dir * mp.speed * dt;
          if (mp.y <= mp.minY) {
            mp.y = mp.minY;
            mp.dir = 1;
          } else if (mp.y >= mp.maxY) {
            mp.y = mp.maxY;
            mp.dir = -1;
          }
          mp.dy = mp.y - oldY;
        } else {
          const oldX = mp.x;
          mp.x += mp.dir * mp.speed * dt;
          if (mp.x <= mp.minX) {
            mp.x = mp.minX;
            mp.dir = 1;
          } else if (mp.x >= mp.maxX) {
            mp.x = mp.maxX;
            mp.dir = -1;
          }
          mp.dx = mp.x - oldX;
        }
      }

      // Update Crumbling Branches
      for (let i = 0; i < this.crumblePlatforms.length; i++) {
        const cp = this.crumblePlatforms[i];
        if (cp.state === 'shaking') {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = 'fallen';
            cp.timer = 2.8;
            cp.dropY = 0;
          }
        } else if (cp.state === 'fallen') {
          cp.dropY += 440 * dt;
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = 'solid';
            cp.dropY = 0;
          }
        }
      }

      for (let i = 0; i < this.crates.length; i++) {
        if (this.crates[i].bumpOffset < 0) {
          this.crates[i].bumpOffset = Math.min(0, this.crates[i].bumpOffset + 120 * dt);
        }
      }

      // ==================== CLIMBABLE GIANT TREE VINES ====================
      let activeVine = null;
      for (let i = 0; i < this.climbVines.length; i++) {
        const cv = this.climbVines[i];
        if (Math.abs(p.x - cv.x) < 34 && p.y >= cv.topY - 8 && p.y - 68 <= cv.bottomY) {
          activeVine = cv;
          break;
        }
      }
      if (activeVine && !p.climbing && (input.upHeld || (input.duckHeld && !p.grounded && p.y < activeVine.bottomY - 24))) {
        p.climbing = true;
        p.ducking = false;
        p.slideAttackTimer = 0;
        p.miniDashTimer = 0;
        p.grounded = false;
        p.jumpsUsed = 0;
        p.airDashUsed = false;
      }
      if (p.climbing) {
        if (!activeVine) {
          p.climbing = false;
        } else {
          // Smoothly center onto the vine & climb!
          p.x += (activeVine.x - p.x) * Math.min(1, dt * 12);
          p.vx = input.moveX * 145;
          if (input.upHeld) {
            p.vy = -285;
          } else if (input.duckHeld) {
            p.vy = 240;
          } else {
            p.vy = 0;
          }
          // Leap cleanly off the vine, OR ascend all the way above the top canopy on Goal Vine!
          if (activeVine.isGoalVine && p.y <= 92) {
            this._finishLevel();
            return;
          }
          if (input.jumpPressed && !input.upHeld) {
            p.climbing = false;
            p.vy = -660;
            p.jumpsUsed = 1;
            audio.playSfx('move', { rate: 1.12 });
          } else if (!activeVine.isGoalVine && p.y <= activeVine.topY + 6 && input.upHeld) {
            p.climbing = false;
            p.y = activeVine.topY;
            p.vy = -420;
            p.vx = 185;
            p.facing = 1;
            p.jumpsUsed = 1;
            audio.playSfx('move', { rate: 1.2 });
          }
        }
      }

      // ==================== DEDICATED ONE-BUTTON DASH [SHIFT/X] + DOUBLE-TAP MINI-DASH ====================
      const dashReqDir =
        input.miniDashDir !== 0
          ? input.miniDashDir
          : input.dashPressed
          ? Math.abs(input.moveX) > 0.12
            ? Math.sign(input.moveX)
            : p.facing
          : 0;
      if (
        !p.climbing &&
        !p.inTunnel &&
        !p.onZipLine &&
        !p.onSwingVine &&
        !p.inBarrel &&
        dashReqDir !== 0 &&
        p.miniDashCooldown <= 0 &&
        p.miniDashTimer <= 0 &&
        (p.grounded || !p.airDashUsed)
      ) {
        p.miniDashDir = dashReqDir;
        p.facing = dashReqDir;
        p.miniDashTimer = 0.16;
        p.miniDashCooldown = 0.44;
        p.dashChainWindow = 0.30; // Allows chaining into DASH-SLIDE or WAVE-DASH HYPER-JUMP!
        p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.52);
        p.ducking = false;
        p.slideAttackTimer = 0;
        p.wallSliding = false;
        if (!p.grounded) p.airDashUsed = true;
        p.vy = Math.min(p.vy, 0);
        p.scaleX = 1.28;
        p.scaleY = 0.78;
        audio.playSfx('dash');
        effects.triggerShake(3, 0.08);
        effects.spawnDashTrail(this._sx(p.x), this._sy(p.y - 44), p.miniDashDir);
        effects.spawnBurst(this._sx(p.x - p.miniDashDir * 16), this._sy(p.y - 36), '#5cd6ff', 8);
      }

      // Allow cancelling straight from a ground Mini-Dash into a blazing Power DASH-SLIDE!
      let dashSlideTriggered = false;
      if (
        !p.climbing &&
        p.grounded &&
        input.duckHeld &&
        !p.ducking &&
        (p.miniDashTimer > 0 || p.dashChainWindow > 0)
      ) {
        const sDir = p.miniDashDir || p.facing;
        p.facing = sDir;
        p.miniDashTimer = 0;
        p.dashChainWindow = 0;
        p.ducking = true;
        p.vx = sDir * 545;
        p.slideAttackTimer = 0.44;
        p.slideCooldown = 0.42;
        p.scaleX = 1.26;
        p.scaleY = 0.78;
        dashSlideTriggered = true;
        audio.playSfx('dash', { rate: 1.18 });
        effects.spawnBurst(this._sx(p.x - sDir * 14), this._sy(p.y - 8), '#5cd6ff', 10);
        effects.addPopup(this._sx(p.x), this._sy(p.y - 54), 'DASH SLIDE!', '#5cd6ff', 10);
      }

      // Modern Fluid Horizontal Movement + Snappy Turn-Around + Apex Air Control + Speed-Driven Slide Gliding
      if (p.wallKickLockTimer > 0) p.wallKickLockTimer = Math.max(0, p.wallKickLockTimer - dt);
      const isJumpApex = !p.grounded && !p.climbing && !p.wallSliding && Math.abs(p.vy) < 135;
      const maxRunSpeed = 352;
      const baseAccel = p.grounded ? 2950 : isJumpApex ? 2680 : 2250;
      const turnAccel = p.grounded ? 4650 : 3050;
      const friction = p.grounded ? 2950 : 360;

      const activeStampede = this._getActiveStampedeZone();

      if (p.climbing || p.onZipLine || p.onSwingVine || p.inBarrel) {
        // Handled smoothly by vine climb / zip-line / pendulum swing / launch barrel state
      } else if (p.barrelLaunchTimer > 0.20 || p.signFlingTimer > 0) {
        // Sweeping DKC cannonball / Warning Sign Catapult momentum with gentle micro-steer!
        if (Math.abs(input.moveX) > 0.15) {
          p.vx += input.moveX * 280 * dt;
        }
      } else if (p.miniDashTimer > 0) {
        p.miniDashTimer = Math.max(0, p.miniDashTimer - dt);
        p.vx = p.miniDashDir * 665;
        p.vy = 0;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.72 });
      } else if (activeStampede) {
        // SEAMLESS IN-LEVEL BUSH RUN AUTO-SPRINT! (Full Jump, Double-Jump, Wall-Kick, Speed-Slide & Slide-KO!)
        p.facing = 1;
        const baseRun = activeStampede.speed || 355;
        const steerMod = input.moveX * 76;
        const slideBoost = p.ducking && p.slideAttackTimer > 0 ? 95 : 0;
        const targetVx = Math.max(255, baseRun + steerMod + slideBoost);
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 11);
      } else if (p.ducking && Math.abs(p.vx) > 135) {
        // Fluid Speed-Driven Slide Momentum: decays smoothly proportional to entry speed!
        p.vx *= Math.pow(0.24, dt);
        if (p.inTunnel && Math.abs(p.vx) < 195) {
          p.vx = (Math.abs(input.moveX) > 0.1 ? Math.sign(input.moveX) : p.facing) * 195;
        }
      } else {
        const axis = input.moveX;
        const steerScale = p.wallKickLockTimer > 0 ? 0.32 : 1.0;
        if (Math.abs(axis) > 0.08) {
          const reversing = Math.abs(p.vx) > 95 && Math.sign(axis) !== Math.sign(p.vx);
          if (p.grounded && Math.abs(p.vx) > 195 && reversing) {
            effects.particles.push({
              x: this._sx(p.x),
              y: this._sy(p.y - 4),
              vx: Math.sign(p.vx) * 58,
              vy: -38,
              life: 0.24,
              maxLife: 0.24,
              size: 5,
              color: '#d9c898',
              gravity: 90
            });
          }
          if (p.wallKickLockTimer <= 0) p.facing = axis > 0 ? 1 : -1;
          const targetVx = axis * (p.ducking ? (p.inTunnel ? 195 : 115) : maxRunSpeed);
          const step = (reversing ? turnAccel : baseAccel) * steerScale * dt;
          if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + step);
          else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - step);
        } else {
          const step = friction * steerScale * dt;
          if (Math.abs(p.vx) <= step) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * step;
        }
      }

      // Low Overhang Slide Tunnel ceiling check
      let underTunnelCeiling = false;
      for (let i = 0; i < this.tunnels.length; i++) {
        const t = this.tunnels[i];
        if (p.x + 18 > t.x && p.x - 18 < t.x + t.w && p.y > t.y + t.h && p.y - 74 < t.y + t.h) {
          underTunnelCeiling = true;
          break;
        }
      }
      p.inTunnel = underTunnelCeiling;

      // ==================== SPEED-DRIVEN SLIDE vs CROUCH vs SINGLE-BRANCH DROP-THROUGH ====================
      let droppedThisFrame = false;
      if (!p.climbing && p.onOneWay && !dashSlideTriggered) {
        const wantsDropThrough =
          (input.duckHeld && input.jumpPressed) ||
          (input.downPressed && Math.abs(p.vx) < 115 && Math.abs(input.moveX) <= 0.12);
        if (wantsDropThrough) {
          p.onOneWay = false;
          p.grounded = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.dropThroughTimer = 0.22;
          p.y += 10;
          p.vy = Math.max(p.vy, 195);
          droppedThisFrame = true;
        }
      }

      // Speed-Driven Running Slide: triggers reliably from any brisk run/walk (|vx| >= 115 or holding Left/Right + Down) OR Dash-Slide!
      const wantsDuck =
        !p.climbing && !droppedThisFrame && ((input.duckHeld && p.grounded) || underTunnelCeiling);
      const canTriggerSlide = Math.abs(p.vx) >= 115 || Math.abs(input.moveX) > 0.12;
      if (
        !dashSlideTriggered &&
        wantsDuck &&
        !p.ducking &&
        canTriggerSlide &&
        p.slideCooldown <= 0
      ) {
        const slideDir = Math.abs(input.moveX) > 0.12 ? Math.sign(input.moveX) : Math.sign(p.vx) || p.facing;
        p.facing = slideDir;
        p.vx = slideDir * Math.min(485, Math.max(375, Math.abs(p.vx) * 1.26));
        p.slideAttackTimer = 0.38;
        p.slideCooldown = 0.40;
        p.scaleX = 1.22;
        p.scaleY = 0.80;
        audio.playSfx('move', { rate: 1.22, volume: 0.42 });
        effects.spawnBurst(this._sx(p.x - slideDir * 14), this._sy(p.y - 6), '#ffd22b', 8);
      }
      p.ducking = wantsDuck;
      if (p.slideAttackTimer > 0) {
        p.slideAttackTimer = Math.max(0, p.slideAttackTimer - dt);
        if (!p.ducking || Math.abs(p.vx) < 135) p.slideAttackTimer = 0;
      }

      // Coyote Time, Wall-Coyote & Jump Input Buffer
      if (p.grounded) {
        p.coyoteTimer = 0.125;
        p.jumpsUsed = 0;
        p.airDashUsed = false;
        p.vineChain = 0;
        p.wallKickChain = 0;
        p.wallSliding = false;
        p.wallDir = 0;
        p.wallCoyoteTimer = 0;
        this.stompChain = 0;
        this.leafBounceChain = 0;
      } else if (p.coyoteTimer > 0) {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Universal Wall Detection (works on ALL wallPillars, raised cliff solids, tunnels & arena walls!)
      const pHeightCheck = p.ducking ? 38 : 74;
      const touchingWallDir =
        !p.grounded && !p.climbing && !p.onSwingVine && !p.onZipLine && !p.inBarrel && p.barrelLaunchTimer <= 0.18
          ? this._findTouchingWall(p, pHeightCheck)
          : 0;

      if (touchingWallDir !== 0) {
        p.wallDir = touchingWallDir;
        p.wallCoyoteTimer = 0.115;
        p.wallCoyoteDir = touchingWallDir;
        const pushingIntoWall = input.moveX * touchingWallDir > 0.08;
        const slidingDown = p.vy >= -30 && (pushingIntoWall || p.wallSliding);
        p.wallSliding = slidingDown && !input.duckHeld;
        if (p.wallSliding) {
          p.facing = -touchingWallDir; // Face away from the wall, ready to spring!
          p.wallDustTimer -= dt;
          if (p.wallDustTimer <= 0) {
            p.wallDustTimer = 0.095;
            effects.particles.push({
              x: this._sx(p.x + touchingWallDir * 15),
              y: this._sy(p.y - 26 - Math.random() * 24),
              vx: -touchingWallDir * (22 + Math.random() * 28),
              vy: -30 - Math.random() * 35,
              life: 0.26,
              maxLife: 0.26,
              size: 4,
              color: lv.isGorge || lv.isRidge ? '#e8a264' : '#d6e3a8',
              gravity: 110
            });
          }
        }
      } else {
        p.wallDir = 0;
        p.wallSliding = false;
        if (p.wallCoyoteTimer > 0) p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
      }

      if (
        input.jumpPressed &&
        !specialJumpConsumed &&
        !underTunnelCeiling &&
        !droppedThisFrame &&
        !p.climbing &&
        !p.onSwingVine &&
        !p.onZipLine &&
        !p.inBarrel
      ) {
        p.jumpBufferTimer = 0.15;
      } else if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      // Jump, Wave-Dash Hyper-Jump, Universal Wall-Kick & Green-Hat Double-Jump!
      if (p.jumpBufferTimer > 0 && !underTunnelCeiling && !p.climbing) {
        if (p.coyoteTimer > 0) {
          const isHyperJump = p.miniDashTimer > 0 || p.dashChainWindow > 0;
          const slideJumpBoost = p.ducking && Math.abs(p.vx) > 220;
          const jumpingOffBarge = p.onBarge;
          p.vy = jumpingOffBarge ? -755 : isHyperJump ? -742 : slideJumpBoost ? -745 : -728;
          if (jumpingOffBarge) {
            p.bargeCarry = jumpingOffBarge;
            p.onBarge = null;
          }
          if (isHyperJump) {
            const hDir = p.miniDashDir || p.facing;
            p.vx = hDir * 515;
            p.facing = hDir;
            p.miniDashTimer = 0;
            p.dashChainWindow = 0;
            p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.55);
            p.afterimages.push({ x: p.x, y: p.y, facing: hDir, alpha: 0.8 });
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 10), '#5cd6ff', 12);
            effects.addPopup(this._sx(p.x), this._sy(p.y - 68), 'HYPER JUMP!', '#5cd6ff', 10);
          } else if (slideJumpBoost) {
            p.vx *= 0.94;
          }
          p.grounded = false;
          p.onOneWay = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          p.scaleX = isHyperJump ? 0.78 : 0.82;
          p.scaleY = isHyperJump ? 1.26 : 1.22;
          audio.playSfx('move', { rate: isHyperJump ? 1.28 : slideJumpBoost ? 1.2 : 1.12 });
          effects.spawnBurst(this._sx(p.x), this._sy(p.y - 6), isHyperJump ? '#5cd6ff' : '#a6cf55', 8);
        } else if (touchingWallDir !== 0 || p.wallCoyoteTimer > 0) {
          // CRISP UNIVERSAL WALL-KICK! (Refreshes double-jump & air-dash for fluid vertical chaining!)
          const wDir = touchingWallDir !== 0 ? touchingWallDir : p.wallCoyoteDir;
          p.wallKickChain = Math.min(8, (p.wallKickChain || 0) + 1);
          p.vy = -720;
          p.vx = -wDir * 385;
          p.facing = -wDir;
          p.wallDir = 0;
          p.wallSliding = false;
          p.wallCoyoteTimer = 0;
          p.wallKickLockTimer = 0.115;
          p.grounded = false;
          p.onOneWay = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1; // Always keeps your Green-Hat Double-Jump ready after a wall-kick!
          p.airDashUsed = false;
          p.scaleX = 0.78;
          p.scaleY = 1.24;
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.74 });
          audio.playSfx('move', { rate: Math.min(1.55, 1.18 + (p.wallKickChain - 1) * 0.06) });
          effects.spawnBurst(
            this._sx(p.x + wDir * 14),
            this._sy(p.y - 38),
            lv.isGorge || lv.isRidge ? '#f0a65b' : '#b8f285',
            12
          );
          if (p.wallKickChain >= 2) {
            effects.addPopup(
              this._sx(p.x - wDir * 14),
              this._sy(p.y - 66),
              p.wallKickChain >= 3 ? `WALL KICK x${p.wallKickChain}!` : 'WALL KICK!',
              '#ffd22b',
              10
            );
          }
        } else if (p.jumpsUsed < p.maxJumps) {
          p.vy = -648;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 2;
          p.scaleX = 0.85;
          p.scaleY = 1.18;
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.72 });
          audio.playTone('closeCall');
          effects.spawnBurst(this._sx(p.x), this._sy(p.y - 18), '#5cff6d', 12);
        }
      }

      // ==================== IMPROVED LEVEL 2 THERMAL AIR-FLOW POCKET PHYSICS ====================
      p.inUpdraft = false;
      if (!p.climbing) {
        for (let i = 0; i < this.updrafts.length; i++) {
          const u = this.updrafts[i];
          if (p.x > u.x - 10 && p.x < u.x + u.w + 10 && p.y > u.y && p.y - 65 < u.y + u.h) {
            p.inUpdraft = true;
            p.updraftGraceTimer = 0.24; // Smooth cushioned exit arc after gliding out!
            p.grounded = false;
            p.jumpsUsed = Math.min(p.jumpsUsed, 1);

            // Smooth cushioned aerodynamic buoyancy toward natural float/climb/dive targets!
            const str = u.strength || 1.0;
            const targetVy = input.duckHeld
              ? 220
              : input.jumpHeld
              ? -420 * str
              : -195 * str;
            // Softer catch when entering while falling, crisp hover once buoyant
            const easeRate = p.vy > 0 ? 8.5 : 5.8;
            p.vy += (targetVy - p.vy) * Math.min(1, dt * easeRate);

            if (Math.random() < 0.28) {
              effects.particles.push({
                x: this._sx(p.x + (Math.random() - 0.5) * 34),
                y: this._sy(p.y - 10),
                vx: (Math.random() - 0.5) * 28,
                vy: -175 - Math.random() * 85,
                life: 0.30,
                maxLife: 0.30,
                size: 4,
                color: '#e8fbff',
                gravity: -40
              });
            }
            break;
          }
        }
      }

      // ==================== LEVEL 3 GEOTHERMAL CANYON STEAM GEYSERS ====================
      if (!p.climbing && this.geysers.length > 0) {
        for (let i = 0; i < this.geysers.length; i++) {
          const g = this.geysers[i];
          const cyc = (this.animTime + g.offset) % g.period;
          if (cyc < g.telegraphDur) {
            g.state = 'telegraph';
            g.eruptRatio = 0;
          } else if (cyc < g.telegraphDur + g.activeDur) {
            g.state = 'erupt';
            const eTime = cyc - g.telegraphDur;
            const rampIn = Math.min(1, eTime / 0.18);
            const rampOut = Math.min(1, (g.activeDur - eTime) / 0.22);
            g.eruptRatio = Math.min(rampIn, rampOut);

            const curH = g.h * g.eruptRatio;
            const plumeTop = g.y - curH;
            if (p.x > g.x - 10 && p.x < g.x + g.w + 10 && p.y > plumeTop && p.y - 62 < g.y) {
              p.inUpdraft = true;
              p.updraftGraceTimer = 0.26;
              p.grounded = false;
              p.jumpsUsed = Math.min(p.jumpsUsed, 1);
              p.airDashUsed = false;
              const targetVy = input.duckHeld ? 160 : input.jumpHeld ? -535 : -355;
              p.vy += (targetVy - p.vy) * Math.min(1, dt * 10.5);
              if (Math.random() < 0.35) {
                effects.particles.push({
                  x: this._sx(p.x + (Math.random() - 0.5) * 32),
                  y: this._sy(p.y - 8),
                  vx: (Math.random() - 0.5) * 36,
                  vy: -240 - Math.random() * 95,
                  life: 0.28,
                  maxLife: 0.28,
                  size: 5,
                  color: '#fff4d6',
                  gravity: -50
                });
              }
            }
          } else {
            g.state = 'idle';
            g.eruptRatio = 0;
          }
        }
      }

      // Modern Fluid Gravity (Apex Hang-Time + Variable Jump Height + Snappy Descent + Controlled Wall-Slide!)
      if (!p.climbing && !p.onZipLine && !p.onSwingVine && !p.inBarrel && p.miniDashTimer <= 0 && !p.inUpdraft) {
        let grav = p.barrelLaunchTimer > 0.22 ? 620 : p.vineFlingTimer > 0.14 ? 1480 : 1920;
        if (p.barrelLaunchTimer <= 0.22 && p.signFlingTimer <= 0) {
          if (!p.grounded && !input.jumpHeld && p.vy < -180) {
            // Smooth variable jump cut for crisp short-hops!
            grav = 3380;
          } else if (!p.grounded && input.duckHeld) {
            grav = 3100;
          } else if (!p.grounded && !p.wallSliding && Math.abs(p.vy) < 135) {
            // Subtle Celeste-style Apex Hang-Time for buttery mid-air landing precision!
            grav *= 0.62;
          } else if (!p.grounded && p.vy > 135) {
            // Slightly snappier fall so jumps never feel floaty on the way down
            grav = 2260;
          }
        }
        if (p.updraftGraceTimer > 0 && !input.duckHeld) {
          // Gentle gravity easing right after gliding out of an air pocket!
          grav *= 0.58 + 0.42 * (1 - p.updraftGraceTimer / 0.24);
        }
        const maxFall = p.wallSliding ? 165 : 880;
        p.vy = Math.min(maxFall, p.vy + grav * dt);
      }

      // Integrate X + Active Ambush Zone Vine Walls + Hollow Log Tunnel Blocking
      const prevX = p.x;
      if (!p.onZipLine && !p.onSwingVine && !p.inBarrel) {
        p.x += p.vx * dt;
        // Carry active Rapids Raft horizontal velocity BOTH while riding deck AND while jumping over obstacles!
        const carryRb = p.onBarge || p.bargeCarry;
        if (carryRb && carryRb.state === 'active') {
          if (p.onBarge === carryRb || (p.x >= carryRb.x - 180 && p.x <= carryRb.x + carryRb.w + 260)) {
            p.x += carryRb.dx;
          } else {
            p.bargeCarry = null;
          }
        }
      }
      if (p.x < 30) {
        p.x = 30;
        p.vx = 0;
      }
      if (p.x > lv.worldWidth - 30) {
        p.x = lv.worldWidth - 30;
        p.vx = 0;
      }

      const activeAmbush = this._getActiveAmbushZone();
      const activeBossArena = this._getActiveBossArena();
      if (activeAmbush) {
        const minBound = activeAmbush.startX + 34;
        const maxBound = activeAmbush.endX - 34;
        if (p.x < minBound) {
          p.x = minBound;
          p.vx = 0;
        } else if (p.x > maxBound) {
          p.x = maxBound;
          p.vx = 0;
        }
      }
      if (activeBossArena) {
        const minBound = activeBossArena.startX + 34;
        const maxBound = activeBossArena.endX - 34;
        if (p.x < minBound) {
          p.x = minBound;
          p.vx = 0;
        } else if (p.x > maxBound) {
          p.x = maxBound;
          p.vx = 0;
        }
      }

      const pHeightNow = p.ducking ? 38 : 74;
      for (let i = 0; i < this.tunnels.length; i++) {
        const t = this.tunnels[i];
        const vertClip = p.y - pHeightNow < t.y + t.h - 2 && p.y > t.y + 4;
        if (vertClip && p.x + 16 > t.x && p.x - 16 < t.x + t.w) {
          if (prevX <= t.x) {
            p.x = t.x - 16;
            p.vx = 0;
          } else if (prevX >= t.x + t.w) {
            p.x = t.x + t.w + 16;
            p.vx = 0;
          }
        }
      }

      // Solid Raised Cliff Side-Wall & Dedicated Wall-Jump Pillar Side-Wall Collision!
      if (!p.inBarrel && !p.onZipLine) {
        for (let i = 0; i < lv.solids.length; i++) {
          const s = lv.solids[i];
          if (p.y > s.y + 18 && p.y - pHeightNow < s.y + s.h) {
            if (p.x + 16 > s.x && p.x - 16 < s.x + s.w) {
              if (prevX <= s.x) {
                p.x = s.x - 16;
                if (p.vx > 0) p.vx = 0;
              } else if (prevX >= s.x + s.w) {
                p.x = s.x + s.w + 16;
                if (p.vx < 0) p.vx = 0;
              }
            }
          }
        }
        for (let i = 0; i < this.wallPillars.length; i++) {
          const wp = this.wallPillars[i];
          if (p.y > wp.y + 14 && p.y - pHeightNow < wp.y + wp.h - 6) {
            if (p.x + 16 > wp.x && p.x - 16 < wp.x + wp.w) {
              if (prevX <= wp.x) {
                p.x = wp.x - 16;
                if (p.vx > 0) p.vx = 0;
              } else if (prevX >= wp.x + wp.w) {
                p.x = wp.x + wp.w + 16;
                if (p.vx < 0) p.vx = 0;
              }
            }
          }
        }
        // Cracked Dash-Break Barriers (solid until you DASH or DASH-SLIDE right through them for +8 Coins!)
        for (let i = 0; i < this.dashGates.length; i++) {
          const dg = this.dashGates[i];
          if (dg.broken) continue;
          if (dg.hitShake > 0) dg.hitShake = Math.max(0, dg.hitShake - dt);
          if (p.y > dg.y + 8 && p.y - pHeightNow < dg.y + dg.h) {
            const smashRange = p.miniDashTimer > 0 || p.slideAttackTimer > 0 || p.barrelLaunchTimer > 0 ? 28 : 16;
            if (p.x + smashRange > dg.x && p.x - smashRange < dg.x + dg.w) {
              if (p.miniDashTimer > 0 || p.slideAttackTimer > 0 || p.barrelLaunchTimer > 0) {
                dg.broken = true;
                const bonus = dg.rewardCoins || 8;
                this.coinsCollected += bonus;
                p.airDashUsed = false;
                p.miniDashCooldown = Math.min(p.miniDashCooldown, 0.14);
                p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.75);
                this.hitStopTimer = 0.045;
                const smashDir = p.vx >= 0 ? 1 : -1;
                const chunkColor = dg.style === 'sandstone' ? '#d96b38' : dg.style === 'hollow' ? '#5c4869' : '#966b43';
                for (let k = 0; k < 10; k++) {
                  this.dashDebris.push({
                    x: dg.x + dg.w * 0.5 + (Math.random() - 0.5) * dg.w,
                    y: dg.y + (k / 10) * dg.h,
                    vx: smashDir * (220 + Math.random() * 280),
                    vy: -(180 + Math.random() * 340),
                    size: 9 + (k % 3) * 4,
                    rot: Math.random() * 6,
                    vrot: smashDir * (6 + Math.random() * 10),
                    color: k % 3 === 0 ? '#5cd6ff' : chunkColor,
                    life: 0.72 + Math.random() * 0.25
                  });
                }
                audio.playSfx('crate', { rate: 1.12 });
                audio.playSfx('coin', { rate: 1.25 });
                effects.triggerShake(7, 0.18);
                effects.spawnBurst(this._sx(dg.x + dg.w * 0.5), this._sy(dg.y + dg.h * 0.5), '#5cd6ff', 18);
                effects.spawnBurst(this._sx(dg.x + dg.w * 0.5), this._sy(dg.y + dg.h * 0.5), '#ffd22b', 14);
                effects.addPopup(
                  this._sx(dg.x + dg.w * 0.5),
                  this._sy(dg.y + dg.h * 0.35),
                  `DASH SMASH! +${bonus}`,
                  '#5cd6ff',
                  12
                );
              } else {
                dg.hitShake = 0.22;
                if (prevX <= dg.x) {
                  p.x = dg.x - 16;
                  if (p.vx > 0) p.vx = 0;
                } else if (prevX >= dg.x + dg.w) {
                  p.x = dg.x + dg.w + 16;
                  if (p.vx < 0) p.vx = 0;
                }
              }
            }
          }
        }
      }

      // Integrate Y & Resolve Terrain / Platforms / Wall-Pillars / Tunnels / Crates
      const prevY = p.y;
      const wasGrounded = p.grounded;
      if (!p.onZipLine && !p.onSwingVine && !p.inBarrel) p.y += p.vy * dt;
      p.grounded = false;
      p.onOneWay = false;

      // Dedicated Wall-Jump Pillars: Landable Solid Tops + Forgiving Corner-Correction Head-Bonk!
      for (let i = 0; i < this.wallPillars.length; i++) {
        const wp = this.wallPillars[i];
        if (p.x + 16 > wp.x && p.x - 16 < wp.x + wp.w) {
          if (p.vy >= 0 && prevY <= wp.y + 18 && p.y >= wp.y) {
            p.y = wp.y;
            p.vy = 0;
            p.grounded = true;
            p.onBarge = null;
            p.bargeCarry = null;
          } else if (p.vy < 0) {
            const headY = p.y - pHeightNow;
            const prevHeadY = prevY - pHeightNow;
            const bottomY = wp.y + wp.h;
            if (prevHeadY >= bottomY - 12 && headY <= bottomY) {
              // Modern Celeste-style Corner Correction: nudge past outer 12px lip instead of bonking!
              const leftPen = (p.x + 16) - wp.x;
              const rightPen = (wp.x + wp.w) - (p.x - 16);
              if (leftPen > 0 && leftPen <= 13) {
                p.x = wp.x - 16;
              } else if (rightPen > 0 && rightPen <= 13) {
                p.x = wp.x + wp.w + 16;
              } else {
                p.y = bottomY + pHeightNow;
                p.vy = 40;
              }
            }
          }
        }
      }

      // Solid Terrain / Tree-Crown Islands
      for (let i = 0; i < lv.solids.length; i++) {
        const s = lv.solids[i];
        if (p.x + 16 > s.x && p.x - 16 < s.x + s.w) {
          if (p.vy >= 0 && prevY <= s.y + 18 && p.y >= s.y) {
            p.y = s.y;
            p.vy = 0;
            p.grounded = true;
            p.onBarge = null;
            p.bargeCarry = null;
          }
        }
      }

      // Hollow Log Slide Tunnels
      for (let i = 0; i < this.tunnels.length; i++) {
        const t = this.tunnels[i];
        if (p.x + 16 > t.x && p.x - 16 < t.x + t.w) {
          if (p.vy >= 0 && prevY <= t.y + 14 && p.y >= t.y) {
            p.y = t.y;
            p.vy = 0;
            p.grounded = true;
          }
          const headY = p.y - pHeightNow;
          const prevHeadY = prevY - pHeightNow;
          if (p.vy < 0 && prevHeadY >= t.y + t.h - 12 && headY <= t.y + t.h) {
            p.y = t.y + t.h + pHeightNow;
            p.vy = 60;
          }
        }
      }

      // Elevated One-Way Branches (uses dropThroughTimer instead of duckHeld so you never fall through multiple layers!)
      for (let i = 0; i < lv.platforms.length; i++) {
        const pl = lv.platforms[i];
        if (!p.climbing && p.dropThroughTimer <= 0 && p.vy >= 0 && p.x + 16 > pl.x && p.x - 16 < pl.x + pl.w) {
          if (prevY <= pl.y + 16 && p.y >= pl.y) {
            p.y = pl.y;
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = true;
            p.onBarge = null;
            p.bargeCarry = null;
          }
        }
      }

      // Steep Rapids Overhead Logs are ALSO landable one-way wooden bridges on top!
      for (let i = 0; i < this.rapidsLogs.length; i++) {
        const rl = this.rapidsLogs[i];
        if (!p.climbing && p.dropThroughTimer <= 0 && p.vy >= 0 && p.x + 16 > rl.x + 4 && p.x - 16 < rl.x + rl.w - 4) {
          if (prevY <= rl.y + 18 && p.y >= rl.y) {
            p.y = rl.y;
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = true;
            p.onBarge = null;
            p.bargeCarry = null;
            if (!rl.rideAwarded) {
              rl.rideAwarded = true;
              this.coinsCollected += 3;
              audio.playSfx('coin', { rate: 1.32 });
              effects.spawnBurst(this._sx(p.x), this._sy(rl.y), '#ffd22b', 10);
              effects.addPopup(this._sx(p.x), this._sy(rl.y - 44), 'LOG RIDE! +3', '#ffd22b', 10);
            }
          }
        }
      }

      // Moving Timber Rafts & Vertical Canopy Lifts (with X & Y carry!)
      for (let i = 0; i < this.movingPlatforms.length; i++) {
        const mp = this.movingPlatforms[i];
        if (!p.climbing && p.dropThroughTimer <= 0 && p.vy >= 0 && p.x + 16 > mp.x && p.x - 16 < mp.x + mp.w) {
          const prevTop = mp.y - mp.dy;
          if (prevY <= prevTop + 16 && p.y >= mp.y - 4) {
            p.y = mp.y;
            p.vy = 0;
            p.x += mp.dx;
            p.grounded = true;
            p.onOneWay = true;
          }
        }
      }

      // Crumbling Mossy Branches
      for (let i = 0; i < this.crumblePlatforms.length; i++) {
        const cp = this.crumblePlatforms[i];
        if (cp.state === 'fallen') continue;
        if (!p.climbing && p.dropThroughTimer <= 0 && p.vy >= 0 && p.x + 16 > cp.x && p.x - 16 < cp.x + cp.w) {
          if (prevY <= cp.y + 12 && p.y >= cp.y) {
            p.y = cp.y;
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = true;
            if (cp.state === 'solid') {
              cp.state = 'shaking';
              cp.timer = 0.65;
            }
          }
        }
      }

      // Billabong Buoyant Sinking Lily Pads!
      for (let i = 0; i < this.lilyPads.length; i++) {
        const lp = this.lilyPads[i];
        lp.stoodOn = false;
        if (lp.submergedTimer > 0) continue;
        const padTop = lp.y + lp.dipY + lp.sinkRatio * 34;
        if (!p.climbing && p.dropThroughTimer <= 0 && p.vy >= 0 && p.x + 16 > lp.x + 4 && p.x - 16 < lp.x + lp.w - 4) {
          if (prevY <= padTop + 18 && p.y >= padTop - 4) {
            if (!wasGrounded) {
              lp.dipY = 8;
              effects.spawnBurst(this._sx(p.x), this._sy(padTop + 4), '#74e6df', 6);
            }
            p.y = padTop;
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = true;
            lp.stoodOn = true;
          }
        }
      }

      // Billabong Patrolling Monster Saltwater Crocodiles (Huge rideable armored back — watch the front jaws!)
      for (let i = 0; i < this.crocodiles.length; i++) {
        const cr = this.crocodiles[i];
        const backLeft = cr.x + 14;
        const backRight = cr.x + cr.w - 16;
        const backTop = cr.y + 2;
        if (!p.climbing && p.vy >= 0 && p.x + 14 > backLeft && p.x - 14 < backRight) {
          if (prevY <= backTop + 20 && p.y >= backTop - 6) {
            // Check if player landed right inside snapping jaws (front 30% of giant croc during 'snap')
            const inJawZone =
              cr.state === 'snap' &&
              (cr.dir > 0 ? p.x > cr.x + cr.w * 0.68 : p.x < cr.x + cr.w * 0.32);
            if (inJawZone && p.invulnTimer <= 0) {
              if (p.shieldActive) {
                p.shieldActive = false;
                p.shieldTimer = 0;
                p.invulnTimer = 1.0;
                p.vy = -520;
                audio.playTone('shieldBreak');
                effects.addPopup(this._sx(p.x), this._sy(p.y - 68), 'CHOMP BLOCKED!', '#ffd22b', 11);
              } else {
                this._damagePlayer(false);
              }
            } else {
              p.y = backTop;
              p.vy = 0;
              p.x += cr.dx;
              p.grounded = true;
              p.onOneWay = true;
            }
          }
        }
      }

      // Billabong Seamless Overdrive River Barges / Steep Whitewater Rapids Rafts!
      let landedOnBarge = null;
      for (let i = 0; i < this.riverBarges.length; i++) {
        const rb = this.riverBarges[i];
        const deckTop = rb.y + rb.airOffset;
        const onDeckSpan = p.x + 16 > rb.x + 4 && p.x - 16 < rb.x + rb.w - 4;
        if (!p.climbing && onDeckSpan) {
          const prevDeckTop = deckTop - rb.dy;
          const ridingGlue = p.onBarge === rb && p.vy >= 0 && prevY <= prevDeckTop + 34 && p.y >= deckTop - 26;
          const airLanding = p.vy >= -40 && prevY <= prevDeckTop + 38 && p.y >= deckTop - 12;
          if (ridingGlue || airLanding) {
            p.y = deckTop;
            p.vy = 0;
            p.grounded = true;
            p.onBarge = rb;
            p.bargeCarry = null;
            landedOnBarge = rb;
            if (rb.state === 'docked') {
              rb.state = 'active';
              rb.waveTimer = 0.85;
              audio.playSfx('roar', { volume: 0.35 });
              audio.playSfx('spring', { rate: 0.92 });
              audio.playMusic('intense');
              effects.triggerShake(7, 0.25);
              effects.showBanner('WHITEWATER RAPIDS!', 'JUMP ROCKS, DUCK OR HOP LOGS & PLATFORMS!', 2.2);
            }
          }
        }
      }
      if (!landedOnBarge && p.onBarge) {
        // Walked off edge of raft -> keep brief horizontal momentum carry so leaping off bow feels natural!
        if (p.onBarge.state === 'active') p.bargeCarry = p.onBarge;
        p.onBarge = null;
      }

      // Mario-Style `?` Bush Supply Crates
      for (let i = 0; i < this.crates.length; i++) {
        const cr = this.crates[i];
        const overlapX = p.x + 16 > cr.x && p.x - 16 < cr.x + cr.w;
        if (overlapX) {
          if (p.vy >= 0 && prevY <= cr.y + 12 && p.y >= cr.y) {
            p.y = cr.y;
            p.vy = 0;
            p.grounded = true;
          }
          const headY = p.y - pHeightNow;
          const prevHeadY = prevY - pHeightNow;
          if (p.vy < 0 && prevHeadY >= cr.y + cr.h - 14 && headY <= cr.y + cr.h) {
            p.y = cr.y + cr.h + pHeightNow;
            p.vy = 80;
            this._bonkCrate(cr);
          }
        }
      }

      if (p.grounded && !wasGrounded) {
        p.scaleX = 1.22;
        p.scaleY = 0.8;
        effects.spawnBurst(this._sx(p.x), this._sy(p.y - 4), '#b88f54', 5);
      }

      if (p.grounded && Math.abs(p.vx) > 130) {
        p.dustTimer -= dt;
        if (p.dustTimer <= 0) {
          p.dustTimer = p.ducking ? 0.08 : 0.14;
          effects.particles.push({
            x: this._sx(p.x - p.facing * 12),
            y: this._sy(p.y - 3),
            vx: -p.facing * 35,
            vy: -24,
            life: 0.2,
            maxLife: 0.2,
            size: 4,
            color: p.ducking ? '#d9c898' : '#9eb856',
            gravity: 90
          });
        }
      }

      // Deep Billabong Creek Splash OR Fall off bottom -> Respawn cleanly at Checkpoint or Spawn!
      if (lv.waterY != null) {
        const localWaterY = this._getWaterY(p.x);
        if (p.y > localWaterY + 46) {
          effects.spawnBurst(this._sx(p.x), this._sy(localWaterY + 4), '#6ef2eb', 22);
          effects.spawnBurst(this._sx(p.x), this._sy(localWaterY + 4), '#ffffff', 12);
          this._damagePlayer(true);
          return;
        }
      }
      if (p.y > this.cameraY + this.viewH + 120) {
        this._damagePlayer(true);
        return;
      }

      // Mid-Level Outback Checkpoint Flag!
      if (!this.checkpointReached && lv.checkpointX && p.x >= lv.checkpointX) {
        this.checkpointReached = true;
        const cpY = this._getSurfaceY(lv.checkpointX);
        this.respawnPos = { x: lv.checkpointX, y: cpY };
        audio.playSfx('star');
        effects.spawnBurst(this._sx(lv.checkpointX), this._sy(cpY - 80), '#42e66a', 22);
        effects.addPopup(this._sx(lv.checkpointX), this._sy(cpY - 120), 'CHECKPOINT!', '#42e66a', 12);
      }

      // Summit Island Checkpoint Flag (right before the Hammock Launch Pier!)
      if (!this.summitCheckpointReached && lv.summitCheckpointX && p.x >= lv.summitCheckpointX) {
        this.summitCheckpointReached = true;
        const scpY = this._getSurfaceY(lv.summitCheckpointX);
        this.respawnPos = { x: lv.summitCheckpointX, y: scpY };
        audio.playSfx('star');
        effects.spawnBurst(this._sx(lv.summitCheckpointX), this._sy(scpY - 80), '#5cd6ff', 22);
        effects.addPopup(this._sx(lv.summitCheckpointX), this._sy(scpY - 120), 'SUMMIT SAVED!', '#5cd6ff', 12);
      }

      // Hidden Secret Area Trigger (stays 100% hidden off-screen until player walks past the edge!)
      if (!this.secretRevealed && lv.secretRevealX && p.x >= lv.secretRevealX) {
        this.secretRevealed = true;
        audio.playSfx('star');
        effects.triggerFlash('#fff6a8', 0.25);
        effects.spawnBurst(this._sx(p.x + 28), this._sy(p.y - 54), '#ffd22b', 24);
        effects.spawnBurst(this._sx(p.x + 28), this._sy(p.y - 54), '#5cff7a', 14);
        effects.showBanner('SECRET KOALA GROVE!', 'GRAB ALL THE COINS!', 2.2);
      }

      // Smooth Dynamic Zoom & Look-Ahead Camera (Classic Ambush, Boss Arena, Rapids Barge, Stampede!)
      const activeBarge = this._getActiveRiverBarge();
      this.baseZoom = this._getBaseZoom();
      const wantZoom =
        activeAmbush && activeAmbush.classicStyle
          ? Math.max(0.94, this.baseZoom)
          : activeBossArena
          ? this.baseZoom
          : activeBarge
          ? this.baseZoom
          : this.baseZoom;
      this.zoom += (wantZoom - this.zoom) * Math.min(1, dt * 3.8);
      this.viewW = this.cfg.WIDTH / this.zoom;
      this.viewH = this.cfg.HEIGHT / this.zoom;

      const maxCamX = this._getSecretMaxCamX();
      let targetCamX = Math.max(
        0,
        Math.min(
          maxCamX,
          activeBarge
            ? activeBarge.x + activeBarge.w * 0.55 - this.viewW * 0.30
            : p.barrelLaunchTimer > 0.22
            ? p.x - this.viewW * 0.16
            : activeStampede || p.inBarrel
            ? p.x - this.viewW * 0.20
            : p.x - this.viewW * 0.36 + p.facing * 50
        )
      );
      if (activeAmbush) {
        const centerX = (activeAmbush.startX + activeAmbush.endX) * 0.5;
        targetCamX = Math.max(0, Math.min(lv.worldWidth - this.viewW, centerX - this.viewW * 0.5));
      } else if (activeBossArena) {
        const centerX = (activeBossArena.startX + activeBossArena.endX) * 0.5;
        targetCamX = Math.max(0, Math.min(lv.worldWidth - this.viewW, centerX - this.viewW * 0.5));
      }
      let targetCamY = 0;
      if (activeAmbush && activeAmbush.classicStyle) {
        targetCamY = Math.max(0, lv.groundY + 70 - this.viewH);
      } else {
        let baseCamY = 0;
        if (lv.waterProfile && lv.waterProfile.length >= 2) {
          const refX = activeBarge ? activeBarge.x + activeBarge.w * 0.65 : p.x;
          baseCamY = Math.max(0, this._getWaterY(refX) - 690);
        }
        targetCamY = baseCamY;
        // True Vertical Sky Camera Follow for elevated high-canopy, fortress & Level 3 space-climb routes!
        if (lv.allowVerticalCam && !activeBossArena && !activeBarge) {
          const minCamY = lv.secretSpaceMinCamY != null
            ? lv.secretSpaceMinCamY
            : lv.canopyTopY != null
            ? lv.canopyTopY - 100
            : -280;
          // While swinging on a canopy vine, keep vertical camera steady on the vine's mid-arc so the top canopy never pumps up/down!
          const refY = p.onSwingVine
            ? p.onSwingVine.topY + p.onSwingVine.length * 0.72
            : p.y;
          const skyPull = refY - this.viewH * 0.50;
          if (skyPull < baseCamY) {
            targetCamY = Math.max(minCamY, skyPull);
          }
        }
      }

      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * (p.barrelLaunchTimer > 0.22 ? 12.0 : activeBarge ? 9.0 : activeAmbush ? 5.5 : 6.8));
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * (activeBarge ? 7.5 : 4.8));

      const pBox = this._getPlayerBox();

      // Check Mid-Air Glowing Dash Boost Rings (resets Air-Dash + Double-Jump & surges you across aerial highways!)
      for (let i = 0; i < this.dashRings.length; i++) {
        const dr = this.dashRings[i];
        dr.pulse += dt * 5.2;
        if (dr.cooldown > 0) dr.cooldown = Math.max(0, dr.cooldown - dt);
        if (dr.cooldown <= 0 && !p.inBarrel && Math.hypot(p.x - dr.x, (p.y - 42) - dr.y) < dr.r + 22) {
          dr.cooldown = 0.72;
          const wasDashing = p.miniDashTimer > 0;
          const dir = dr.dir || (p.vx >= 0 ? 1 : -1);
          p.facing = dir;
          p.vx = dir * (wasDashing ? dr.boostVx + 85 : dr.boostVx);
          p.vy = dr.boostVy;
          p.grounded = false;
          p.onOneWay = false;
          p.jumpsUsed = 1; // Keeps Double-Jump ready!
          p.airDashUsed = false; // Instant Air-Dash Reset for multi-ring aerial chaining!
          p.miniDashCooldown = 0;
          p.miniDashTimer = Math.max(p.miniDashTimer, 0.14);
          p.miniDashDir = dir;
          p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.85);
          p.scaleX = 1.24;
          p.scaleY = 0.80;
          p.afterimages.push({ x: p.x, y: p.y, facing: dir, alpha: 0.85 });
          const bonus = wasDashing ? 3 : 1;
          this.coinsCollected += bonus;
          audio.playSfx('dash', { rate: wasDashing ? 1.32 : 1.18 });
          audio.playSfx('coin', { rate: 1.28 });
          effects.triggerShake(4, 0.12);
          effects.spawnBurst(this._sx(dr.x), this._sy(dr.y), '#5cd6ff', 16);
          effects.spawnBurst(this._sx(dr.x), this._sy(dr.y), '#ffd22b', 10);
          effects.addPopup(
            this._sx(dr.x),
            this._sy(dr.y - 36),
            wasDashing ? `DASH CHAIN! +${bonus}` : `DASH RESET! +${bonus}`,
            '#5cd6ff',
            11
          );
        }
      }

      // Check Spring-Loaded Giant Drop-Bear Warning Sign Catapults (diagonal mountain fling!)
      for (let i = 0; i < this.signFlips.length; i++) {
        const sf = this.signFlips[i];
        if (sf.cooldown > 0) sf.cooldown = Math.max(0, sf.cooldown - dt);
        if (sf.springAnim > 0) sf.springAnim = Math.max(0, sf.springAnim - dt);
        const sBox = { x: sf.x - sf.w / 2, y: sf.y - sf.h, w: sf.w, h: sf.h };
        if (sf.cooldown <= 0 && !p.inBarrel && p.vy >= -80 && this._overlaps(pBox, sBox, 4)) {
          sf.cooldown = 0.32;
          sf.springAnim = 0.42;
          p.vx = sf.dir * sf.vx;
          p.vy = -sf.vy;
          p.signFlingTimer = 0.62;
          p.facing = sf.dir;
          p.grounded = false;
          p.onOneWay = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.scaleX = 0.78;
          p.scaleY = 1.28;
          audio.playSfx('crate', { rate: 1.25, volume: 0.5 });
          audio.playSfx('spring', { rate: 1.12 });
          effects.triggerShake(5, 0.14);
          effects.spawnBurst(this._sx(sf.x), this._sy(sf.y - 24), '#ff7a1a', 16);
          effects.spawnBurst(this._sx(sf.x), this._sy(sf.y - 24), '#ffd22b', 12);
          effects.addPopup(this._sx(sf.x), this._sy(sf.y - 68), 'SIGN FLING!', '#ffd22b', 11);
        }
      }

      // Check Pink Billabong Lotus Bounce-Pads & Friendly Billabong Platypus Cove!
      for (let i = 0; i < this.lotusPads.length; i++) {
        const lt = this.lotusPads[i];
        if (lt.squashTimer > 0) lt.squashTimer = Math.max(0, lt.squashTimer - dt);
        const bob = Math.sin(this.animTime * 2.6 + lt.phase) * 3;
        const lBox = { x: lt.x, y: lt.y + bob, w: lt.w, h: lt.h };
        if (p.vy >= -40 && this._overlaps(pBox, lBox, 4)) {
          p.vy = -(input.jumpHeld ? lt.power + 75 : lt.power);
          p.grounded = false;
          p.onOneWay = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.signFlingTimer = Math.max(p.signFlingTimer || 0, 0.58);
          lt.squashTimer = 0.26;
          audio.playSfx('spring', { rate: 1.24 });
          effects.spawnBurst(this._sx(lt.x + lt.w / 2), this._sy(lt.y), '#ff78b8', 14);
          effects.spawnBurst(this._sx(lt.x + lt.w / 2), this._sy(lt.y + 8), '#6ef2eb', 10);
          effects.addPopup(this._sx(lt.x + lt.w / 2), this._sy(lt.y - 24), 'LOTUS BOUNCE!', '#ff9ed0', 10);
        }
      }
      for (let i = 0; i < this.platypuses.length; i++) {
        const pl = this.platypuses[i];
        if (pl.hopTimer > 0) pl.hopTimer = Math.max(0, pl.hopTimer - dt);
        if (!pl.greeted && Math.abs(p.x - pl.x) < 76 && Math.abs(p.y - pl.y) < 88) {
          pl.greeted = true;
          pl.hopTimer = 1.6;
          this.coinsCollected += 10;
          if (p.lives < p.maxLives) {
            p.lives++;
            effects.addPopup(this._sx(pl.x), this._sy(pl.y - 84), "G'DAY! +1♥ +10", '#6ef2eb', 11);
          } else {
            this.grantShield(16);
            effects.addPopup(this._sx(pl.x), this._sy(pl.y - 84), "G'DAY! SHIELD +10", '#ffd22b', 11);
          }
          audio.playSfx('star');
          effects.spawnBurst(this._sx(pl.x), this._sy(pl.y - 36), '#6ef2eb', 20);
          effects.spawnBurst(this._sx(pl.x), this._sy(pl.y - 36), '#ffd22b', 14);
        }
      }

      // Check Steep Rapids Overhead Logs (DUCK/SLIDE under OR JUMP RIGHT ON TOP!) & Jagged Whitewater Rocks (JUMP!)
      if (!p.inBarrel) {
        for (let i = 0; i < this.rapidsLogs.length; i++) {
          const rl = this.rapidsLogs[i];
          // Safe when standing on top of or clearing the upper surface of the log!
          if (p.y <= rl.y + 12) continue;
          const logBox = { x: rl.x + 4, y: rl.y + 16, w: rl.w - 8, h: rl.h - 16 };
          if (this._overlaps(pBox, logBox, 5)) {
            if (p.shieldActive) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              audio.playTone('shieldBreak');
              effects.addPopup(this._sx(p.x), this._sy(p.y - 76), 'LOG BLOCKED!', '#ffd22b', 11);
            } else if (p.miniDashTimer <= 0) {
              this._damagePlayer(false);
            }
          }
        }
        for (let i = 0; i < this.rapidsRocks.length; i++) {
          const rr = this.rapidsRocks[i];
          if (!rr.hopAwarded && !p.grounded && Math.abs(p.x - (rr.x + rr.w / 2)) < 32 && p.y < rr.y + 6) {
            rr.hopAwarded = true;
            this.coinsCollected += 2;
            audio.playSfx('coin', { rate: 1.28 });
            effects.addPopup(this._sx(p.x), this._sy(p.y - 68), 'RAPIDS HOP! +2', '#5ce6df', 10);
          }
          const rBox = { x: rr.x + 6, y: rr.y + 6, w: rr.w - 12, h: rr.h - 10 };
          if (this._overlaps(pBox, rBox, 4)) {
            if (p.shieldActive) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              p.vy = -420;
              audio.playTone('shieldBreak');
              effects.addPopup(this._sx(p.x), this._sy(p.y - 76), 'ROCK BLOCKED!', '#ffd22b', 11);
            } else if (p.miniDashTimer <= 0) {
              this._damagePlayer(false);
            }
          }
        }
      }

      // Check Giant Swinging Outback Wrecking-Pendulums (Time your Mega-Cannon shot cleanly as the pendulum swings clear!)
      if (!p.inBarrel) {
        for (let i = 0; i < this.canyonGates.length; i++) {
          const cg = this.canyonGates[i];
          if (Math.hypot(p.x - cg.headX, (p.y - 36) - cg.headY) < cg.radius + 15) {
            p.barrelLaunchTimer = 0;
            p.vx = -Math.sign(p.vx || 1) * 280;
            p.vy = -340;
            if (p.shieldActive) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              audio.playTone('shieldBreak');
              effects.triggerShake(9, 0.22);
              effects.spawnBurst(this._sx(p.x), this._sy(p.y - 36), '#ffd22b', 20);
              effects.addPopup(this._sx(p.x), this._sy(p.y - 78), 'PENDULUM BLOCKED!', '#ffd22b', 11);
            } else {
              effects.spawnBurst(this._sx(p.x), this._sy(p.y - 36), '#ff4b2b', 18);
              effects.addPopup(this._sx(p.x), this._sy(p.y - 78), 'WRECKED!', '#ff6b47', 11);
              this._damagePlayer(false);
            }
            break;
          }
        }
      }

      // Check Entry into Outback Launch Barrels (generous magnetic catch while chaining colossal blasts!)
      if (!p.inBarrel) {
        for (let i = 0; i < this.launchBarrels.length; i++) {
          const b = this.launchBarrels[i];
          if (b.reenterCooldown > 0) continue;
          const bobY = b.bobAmp ? Math.sin(this.animTime * 3.0 + b.x * 0.01) * b.bobAmp : 0;
          const catchRad = p.barrelLaunchTimer > 0 ? 78 : 56;
          if (Math.hypot(p.x - b.x, (p.y - 36) - (b.y + bobY)) < catchRad) {
            p.inBarrel = b;
            p.onZipLine = null;
            p.climbing = false;
            p.barrelLaunchTimer = 0;
            b.occupyTimer = 0;
            b.fireBuffered = false;
            b.squashTimer = 0.28;
            audio.playSfx('crate', { rate: 1.15 });
            effects.spawnBurst(this._sx(b.x), this._sy(b.y + bobY), '#ffd22b', 14);
            break;
          }
        }
      }

      // Check Grab onto Pendulum Swinging Vines (Level 1-6 Bramble Hollow!)
      if (!p.onSwingVine && !p.onZipLine && !p.climbing && !p.inBarrel) {
        const handY = p.y - 52;
        for (let i = 0; i < this.swingVines.length; i++) {
          const sv = this.swingVines[i];
          if (sv.regrabCooldown > 0) continue;
          const sinA = Math.sin(sv.angle);
          const cosA = Math.cos(sv.angle);
          // Generous catch along the lower 82% of giant swinging vines!
          const dx = p.x - sv.x;
          const dy = handY - sv.topY;
          const proj = Math.max(sv.length * 0.18, Math.min(sv.length, dx * sinA + dy * cosA));
          const vx = sv.x + sinA * proj;
          const vy = sv.topY + cosA * proj;
          const catchR = p.vineFlingTimer > 0 ? 66 : 56;
          if (Math.hypot(p.x - vx, handY - vy) < catchR) {
            p.onSwingVine = sv;
            sv.holdFrac = Math.max(0.62, Math.min(0.95, proj / sv.length));
            // Graceful weighty Tarzan catch momentum (smooth, rhythmic swing — never jolting!)
            const rawVel = (p.vx * 0.72) / Math.max(180, proj);
            const dir = p.vx >= -20 ? 1 : -1;
            sv.angVel = Math.max(-2.15, Math.min(2.15, dir * Math.max(1.05, Math.min(2.15, Math.abs(rawVel) + 0.45))));
            p.signFlingTimer = 0;
            p.vineFlingTimer = 0;
            p.barrelLaunchTimer = 0;
            p.jumpsUsed = 0;
            p.airDashUsed = false;
            p.vineChain++;
            audio.playSfx('rustle', { volume: 0.36 });
            audio.playSfx('coin', { rate: 1.05 + Math.min(0.45, p.vineChain * 0.12) });
            effects.spawnBurst(this._sx(vx), this._sy(vy), '#6ef5b8', 14);
            if (p.vineChain >= 2) {
              this.coinsCollected += p.vineChain;
              effects.addPopup(this._sx(vx), this._sy(vy - 36), `VINE CHAIN x${p.vineChain}! +${p.vineChain}`, '#6ef5b8', 11);
            }
            break;
          }
        }
      }

      // Update Australian Red-Bellied Black Snakes (Ground Slither-Lunge & Hanging Vine Ambush!)
      for (let i = 0; i < this.snakes.length; i++) {
        const sn = this.snakes[i];
        if (sn.defeated) continue;
        if (sn.cooldown > 0) sn.cooldown = Math.max(0, sn.cooldown - dt);

        let sBox, stompBox;
        if (sn.kind === 'hanging') {
          sn.hangPhase = (sn.hangPhase + dt) % sn.cycleDur;
          const telStart = sn.cycleDur * 0.48;
          const dropStart = sn.cycleDur * 0.64;
          const retractStart = sn.cycleDur * 0.86;
          if (sn.hangPhase >= retractStart) {
            sn.state = 'patrol';
            sn.extension = Math.max(0, sn.extension - dt * 260);
          } else if (sn.hangPhase >= dropStart) {
            sn.state = 'lunge';
            sn.extension = Math.min(sn.maxDrop, sn.extension + dt * 420);
          } else if (sn.hangPhase >= telStart) {
            sn.state = 'coil';
            sn.extension = Math.max(0, sn.extension - dt * 160);
          } else {
            sn.state = 'patrol';
            sn.extension = Math.max(0, sn.extension - dt * 200);
          }
          sn.y = sn.anchorY + sn.extension;
          sBox = { x: sn.x - 24, y: sn.y - 10, w: 48, h: 52 };
          stompBox = { x: sn.x - 40, y: sn.y - 26, w: 80, h: 32 };
        } else {
          // Ground Red-Bellied Black Snake
          if (sn.state === 'patrol') {
            sn.x += sn.dir * sn.speed * dt;
            if (sn.x <= sn.minX) {
              sn.x = sn.minX;
              sn.dir = 1;
            } else if (sn.x >= sn.maxX) {
              sn.x = sn.maxX;
              sn.dir = -1;
            }
            if (sn.cooldown <= 0 && Math.abs(p.x - sn.x) < 175 && Math.abs(p.y - sn.y) < 95) {
              sn.state = 'coil';
              sn.timer = 0.48;
              sn.dir = p.x < sn.x ? -1 : 1;
              audio.playSfx('rustle', { rate: 1.4, volume: 0.25 });
            }
          } else if (sn.state === 'coil') {
            sn.timer -= dt;
            if (sn.timer <= 0) {
              sn.state = 'lunge';
              sn.timer = 0.36;
            }
          } else if (sn.state === 'lunge') {
            sn.x += sn.dir * 275 * dt;
            sn.x = Math.max(sn.minX, Math.min(sn.maxX, sn.x));
            sn.timer -= dt;
            if (sn.timer <= 0) {
              sn.state = 'recover';
              sn.timer = 0.62;
              sn.cooldown = 1.4;
            }
          } else if (sn.state === 'recover') {
            sn.timer -= dt;
            if (sn.timer <= 0) sn.state = 'patrol';
          }
          sBox = { x: sn.x - 34, y: sn.y - 34, w: 68, h: 34 };
          stompBox = { x: sn.x - 46, y: sn.y - 52, w: 92, h: 36 };
        }

        if (!p.inBarrel && (this._overlaps(pBox, stompBox, 0) || this._overlaps(pBox, sBox, 5))) {
          const isStomp = p.vy >= -20 && prevY <= sBox.y + sBox.h * 0.65;
          const isSlideHit = sn.kind === 'ground' && p.ducking && (p.slideAttackTimer > 0 || Math.abs(p.vx) > 145);
          if (isStomp || isSlideHit || p.barrelLaunchTimer > 0) {
            sn.defeated = true;
            this.bearsStomped++;
            const bonus = sn.kind === 'hanging' ? 5 : 3;
            this.coinsCollected += bonus;
            if (isStomp) {
              p.vy = input.jumpHeld ? -760 : -575;
              p.grounded = false;
              p.jumpsUsed = 1;
              p.airDashUsed = false;
            }
            this.hitStopTimer = 0.045;
            audio.playSfx('stomp', { rate: 1.2 });
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx(sn.x), this._sy(sBox.y + 12), '#ff3b3b', 14);
            effects.spawnBurst(this._sx(sn.x), this._sy(sBox.y + 12), '#ffd22b', 10);
            effects.addPopup(
              this._sx(sn.x),
              this._sy(sBox.y - 20),
              sn.kind === 'hanging' ? `AERIAL SNAKE KO! +${bonus}` : `SNAKE STOMP! +${bonus}`,
              '#ffd22b',
              11
            );
          } else if (p.shieldActive) {
            sn.defeated = true;
            p.shieldActive = false;
            p.shieldTimer = 0;
            p.invulnTimer = 1.0;
            audio.playTone('shieldBreak');
            effects.addPopup(this._sx(p.x), this._sy(p.y - 76), 'SNAKE REPELLED!', '#ffd22b', 11);
          } else if (p.miniDashTimer <= 0) {
            this._damagePlayer(false);
          }
        }
      }

      // Check Moonlit Bramble Thorn Hazards & Hidden Secret Gum-Leaf Switch!
      if (!p.inBarrel) {
        for (let i = 0; i < this.brambles.length; i++) {
          const br = this.brambles[i];
          if (this._overlaps(pBox, br, 5)) {
            if (p.shieldActive) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              p.vy = -480;
              audio.playTone('shieldBreak');
              effects.addPopup(this._sx(p.x), this._sy(p.y - 74), 'THORNS BLOCKED!', '#ffd22b', 10);
            } else if (p.miniDashTimer <= 0) {
              this._damagePlayer(false);
            }
          }
        }
      }
      // Secret Outer Space Warp Portal (atop Level 1-3's 20-platform Sky-to-Space climb!)
      if (lv.secretSpacePortal) {
        const sp = lv.secretSpacePortal;
        // Crossfade smoothly into dreamy Outer Space music as you breach the stratosphere!
        if (p.y < -1420 && audio.currentTrackKey !== 'space') {
          audio.playMusic('space');
        } else if (p.y > -1260 && audio.currentTrackKey === 'space') {
          audio.playMusic(lv.musicTrack || 'gorge');
        }
        if (this.secretPortalTriggered) {
          this.secretPortalTimer += dt;
          p.x += (sp.x - p.x) * Math.min(1, dt * 8);
          p.y += (sp.y + 32 - p.y) * Math.min(1, dt * 8);
          p.vx = 0;
          p.vy = 0;
          if (this.secretPortalTimer >= 1.25 && !this.completed) {
            this.completed = true;
            if (this.callbacks.onSecretPortalUnlocked) {
              this.callbacks.onSecretPortalUnlocked(sp.targetLevelId);
            }
          }
          effects.update(dt, this.cfg.STAGES[2], true);
          return;
        } else if (Math.hypot(p.x - sp.x, (p.y - 40) - sp.y) < 62) {
          this.secretPortalTriggered = true;
          this.secretPortalTimer = 0;
          p.vx = 0;
          p.vy = 0;
          audio.playSfx('clear');
          if (audio.playStarNote) audio.playStarNote(8, true);
          effects.triggerFlash('#b8f8ff', 0.48);
          effects.triggerShake(8, 0.25);
          effects.spawnBurst(this._sx(sp.x), this._sy(sp.y), '#4af2ff', 28);
          effects.spawnBurst(this._sx(sp.x), this._sy(sp.y), '#ffd22b', 24);
          effects.showBanner('SECRET SPACE LEVEL UNLOCKED!', '1-✦ ORBITAL DRIFT ON WORLD MAP!', 2.5);
          return;
        }
      }

      if (this.leafSwitch && !this.leafSwitch.activated) {
        this.leafSwitch.pulse += dt * 5;
        if (Math.hypot(p.x - this.leafSwitch.x, (p.y - 36) - this.leafSwitch.y) < 46) {
          this.leafSwitch.activated = true;
          this.coinsCollected += 20;
          this.starsCollected[2] = true;
          this.grantShield(16);
          audio.playSfx('star');
          effects.triggerFlash('#a8ffd8', 0.35);
          effects.triggerShake(7, 0.22);
          effects.spawnBurst(this._sx(this.leafSwitch.x), this._sy(this.leafSwitch.y), '#ffd22b', 28);
          effects.spawnBurst(this._sx(this.leafSwitch.x), this._sy(this.leafSwitch.y), '#6ef5b8', 22);
          effects.showBanner('GUM-LEAF SWITCH FOUND!', 'GUM STAR #3 + SECRET PATH TO 1-★!', 2.4);
        }
      }

      // Check Grab onto Canyon Zip-Lines!
      if (!p.onZipLine && !p.climbing && p.zipCooldown <= 0) {
        for (let i = 0; i < this.zipLines.length; i++) {
          const zl = this.zipLines[i];
          const dx = zl.x2 - zl.x1;
          const dy = zl.y2 - zl.y1;
          const lenSq = Math.max(1, dx * dx + dy * dy);
          const handY = p.y - 68;
          const proj = Math.max(0, Math.min(0.88, ((p.x - zl.x1) * dx + (handY - zl.y1) * dy) / lenSq));
          const cx = zl.x1 + dx * proj;
          const cy = zl.y1 + dy * proj;
          if (Math.hypot(p.x - cx, handY - cy) < 38) {
            p.onZipLine = zl;
            zl.active = true;
            zl.t = proj;
            p.barrelLaunchTimer = 0;
            audio.playSfx('coin', { rate: 1.3 });
            effects.spawnBurst(this._sx(cx), this._sy(cy), '#ffd22b', 8);
            break;
          }
        }
      }

      // Update Rolling Outback Canyon Boulders (Real Gravity, Terrace Step-Down Bounces & Chasm Plunges!)
      for (let i = 0; i < this.boulderSpawners.length; i++) {
        const bs = this.boulderSpawners[i];
        if (Math.abs(p.x - bs.x) < 1050) {
          bs.timer -= dt;
          if (bs.timer <= 0.65 && bs.telegraphTimer <= 0 && bs.timer > 0) {
            bs.telegraphTimer = 0.65;
          }
          if (bs.telegraphTimer > 0) bs.telegraphTimer = Math.max(0, bs.telegraphTimer - dt);
          if (bs.timer <= 0) {
            bs.timer = bs.interval;
            this.rollingBoulders.push({
              x: bs.x,
              y: bs.y - bs.size / 2,
              size: bs.size,
              vx: bs.dir * bs.speed,
              vy: 0,
              grounded: true,
              dir: bs.dir,
              minX: bs.minX != null ? bs.minX : bs.x - 950,
              maxX: bs.maxX != null ? bs.maxX : bs.x + 950,
              rot: 0,
              hopAwarded: false
            });
            if (Math.abs(p.x - bs.x) < 700) {
              effects.triggerShake(3.5, 0.14);
              effects.spawnBurst(this._sx(bs.x - bs.dir * 12), this._sy(bs.y - 24), '#d97542', 10);
            }
          }
        }
      }

      for (let i = this.rollingBoulders.length - 1; i >= 0; i--) {
        const rb = this.rollingBoulders[i];
        const prevBottom = rb.y + rb.size / 2;
        rb.x += rb.vx * dt;
        rb.rot += (rb.vx / (rb.size * 0.5)) * dt;

        // Real canyon gravity: bounces dramatically down stepped sandstone terraces & plunges off cliff chasms!
        rb.vy = Math.min(880, rb.vy + 1680 * dt);
        rb.y += rb.vy * dt;

        let groundHit = null;
        for (let sIdx = 0; sIdx < lv.solids.length; sIdx++) {
          const s = lv.solids[sIdx];
          if (rb.x > s.x - 6 && rb.x < s.x + s.w + 6) {
            if (prevBottom <= s.y + 22 && rb.y + rb.size / 2 >= s.y) {
              if (groundHit === null || s.y < groundHit) groundHit = s.y;
            }
          }
        }

        if (groundHit !== null) {
          const impactVy = rb.vy;
          rb.y = groundHit - rb.size / 2;
          if (impactVy > 220) {
            // Heavy sandstone step-down bounce with dust puff & subtle rumble!
            rb.vy = -Math.min(260, impactVy * 0.42);
            rb.grounded = false;
            if (Math.abs(rb.x - p.x) < 620) {
              effects.triggerShake(3, 0.10);
              effects.spawnBurst(this._sx(rb.x), this._sy(groundHit - 4), '#d97542', 10);
            }
          } else {
            rb.vy = 0;
            rb.grounded = true;
          }
        } else {
          rb.grounded = false;
        }

        // Trailing terracotta dust clouds while rolling on sandstone!
        if (rb.grounded && Math.random() < 0.38 && Math.abs(rb.x - this.cameraX - this.viewW / 2) < this.viewW) {
          effects.particles.push({
            x: this._sx(rb.x - rb.dir * (rb.size * 0.38)),
            y: this._sy(rb.y + rb.size / 2 - 4),
            vx: -rb.dir * 45,
            vy: -28 - Math.random() * 24,
            life: 0.25,
            maxLife: 0.25,
            size: 6,
            color: '#d97542',
            gravity: 90
          });
        }

        // Reward clean aerial vault over rolling boulder (`BOULDER HOP! +2`)!
        if (!p.inBarrel && !rb.hopAwarded && !p.grounded && Math.abs(p.x - rb.x) < 30 && p.y < rb.y - rb.size * 0.32) {
          rb.hopAwarded = true;
          this.coinsCollected += 2;
          audio.playSfx('coin', { rate: 1.25 });
          effects.addPopup(this._sx(p.x), this._sy(p.y - 68), 'BOULDER HOP! +2', '#ffd22b', 10);
        }

        const rBox = { x: rb.x - rb.size * 0.36, y: rb.y - rb.size * 0.36, w: rb.size * 0.72, h: rb.size * 0.72 };
        if (!p.inBarrel && this._overlaps(pBox, rBox, 4)) {
          if (p.barrelLaunchTimer > 0 || p.shieldActive) {
            if (p.barrelLaunchTimer <= 0) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              audio.playTone('shieldBreak');
            } else {
              audio.playSfx('stomp', { rate: 1.3 });
            }
            effects.triggerShake(8, 0.2);
            effects.spawnBurst(this._sx(rb.x), this._sy(rb.y), '#d97542', 20);
            effects.addPopup(this._sx(rb.x), this._sy(rb.y - 36), 'SMASHED!', '#ffd22b', 11);
            this.rollingBoulders.splice(i, 1);
            continue;
          } else if (p.miniDashTimer <= 0) {
            this._damagePlayer(false);
          }
        }

        // Remove cleanly ONLY after plunging off a cliff into the canyon abyss OR rolling past far bounds!
        if (rb.y > this.viewH + 110 || rb.x < rb.minX || rb.x > rb.maxX) {
          if (rb.y <= this.viewH + 110) {
            effects.spawnBurst(this._sx(rb.x), this._sy(rb.y), '#b85028', 10);
          }
          this.rollingBoulders.splice(i, 1);
        }
      }

      // Mushroom Springs
      for (let i = 0; i < this.springs.length; i++) {
        const sp = this.springs[i];
        if (sp.squashTimer > 0) sp.squashTimer = Math.max(0, sp.squashTimer - dt);
        if (
          p.vy >= -60 &&
          pBox.x + pBox.w > sp.x + 4 &&
          pBox.x < sp.x + sp.w - 4 &&
          p.y >= sp.y &&
          p.y <= sp.y + sp.h + 14
        ) {
          p.vy = -965;
          p.grounded = false;
          p.onOneWay = false;
          p.jumpsUsed = 1;
          p.scaleX = 0.78;
          p.scaleY = 1.28;
          sp.squashTimer = 0.26;
          audio.playSfx('spring');
          effects.spawnBurst(this._sx(sp.x + sp.w / 2), this._sy(sp.y), '#ff5940', 12);
          effects.addPopup(this._sx(sp.x + sp.w / 2), this._sy(sp.y - 24), 'BOING!', '#ffd22b', 11);
        }
      }

      // Level 2 Golden Orb-Weaver Canopy Bounce Webs!
      for (let i = 0; i < this.bounceWebs.length; i++) {
        const bw = this.bounceWebs[i];
        if (bw.squashTimer > 0) bw.squashTimer = Math.max(0, bw.squashTimer - dt);
        if (
          !p.climbing &&
          p.vy >= -60 &&
          pBox.x + pBox.w > bw.x + 8 &&
          pBox.x < bw.x + bw.w - 8 &&
          p.y >= bw.y + 4 &&
          p.y <= bw.y + bw.h + 14
        ) {
          this.leafBounceChain = Math.min(5, this.leafBounceChain + 1);
          p.vy = input.jumpHeld ? -1050 : -920;
          p.grounded = false;
          p.onOneWay = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.scaleX = 0.76;
          p.scaleY = 1.3;
          bw.squashTimer = 0.34;
          audio.playSfx('spring', { rate: 1.05 + this.leafBounceChain * 0.08 });
          effects.spawnBurst(this._sx(bw.x + bw.w / 2), this._sy(bw.y + 12), '#ffe566', 14);
          effects.addPopup(this._sx(bw.x + bw.w / 2), this._sy(bw.y - 22), 'WEB BOUNCE!', '#ffe566', 11);
        }
      }

      // Dynamic Coiling & Leaping Spiny Echidnas (vulnerable from UNDERNEATH when leaping!)
      for (let i = 0; i < this.echidnas.length; i++) {
        const ec = this.echidnas[i];
        if (ec.defeated) continue;
        const baseGround = ec.surfY || lv.groundY;
        let arcY = 0;
        if (ec.state === 'patrol') {
          ec.x += ec.dir * ec.speed * dt;
          if (ec.x < ec.minX) {
            ec.x = ec.minX;
            ec.dir = 1;
          } else if (ec.x + ec.w > ec.maxX) {
            ec.x = ec.maxX - ec.w;
            ec.dir = -1;
          }
          ec.y = baseGround - ec.h;
          ec.stateTimer -= dt;
          if (ec.stateTimer <= 0) {
            ec.state = 'coil';
            ec.stateTimer = 0.34;
          }
        } else if (ec.state === 'coil') {
          ec.y = baseGround - ec.h;
          ec.stateTimer -= dt;
          if (ec.stateTimer <= 0) {
            ec.state = 'leap';
            ec.leapTime = 0;
            ec.styleAwarded = false;
            if (Math.abs(ec.x - p.x) < 420) {
              audio.playSfx('spring', { rate: 1.32, volume: 0.25 });
            }
            effects.spawnBurst(this._sx(ec.x + ec.w / 2), this._sy(baseGround - 4), '#d9a452', 6);
          }
        } else {
          ec.leapTime += dt;
          ec.x += ec.dir * ec.speed * 1.45 * dt;
          if (ec.x < ec.minX) {
            ec.x = ec.minX;
            ec.dir = 1;
          } else if (ec.x + ec.w > ec.maxX) {
            ec.x = ec.maxX - ec.w;
            ec.dir = -1;
          }
          const t = Math.min(1, ec.leapTime / ec.leapDur);
          arcY = Math.sin(t * Math.PI) * ec.leapHeight;
          ec.y = baseGround - ec.h - arcY;
          ec.rot += dt * 11 * ec.dir;

          if (
            !ec.styleAwarded &&
            p.ducking &&
            arcY > 56 &&
            Math.abs(p.x - (ec.x + ec.w / 2)) < 28
          ) {
            ec.styleAwarded = true;
            this.coinsCollected += 3;
            audio.playSfx('coin', { rate: 1.2 });
            effects.addPopup(this._sx(p.x), this._sy(p.y - 54), 'STYLE SLIDE! +3', '#5cd6ff', 11);
          }

          if (ec.leapTime >= ec.leapDur) {
            ec.state = 'patrol';
            ec.stateTimer = 0.65;
            ec.y = baseGround - ec.h;
            ec.rot = 0;
          }
        }

        if (this._overlaps(pBox, ec, 6)) {
          // KILL ECHIDNA FROM UNDERNEATH! Head-bonk its soft underbelly while it leaps!
          const hitFromBelow =
            ec.state === 'leap' &&
            arcY > 30 &&
            p.y - 34 > ec.y + ec.h * 0.35 &&
            p.vy <= 90;

          if (hitFromBelow) {
            ec.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 5;
            p.vy = Math.max(p.vy, 110);
            this.launchedEchidnas.push({
              x: ec.x + ec.w / 2,
              y: ec.y + ec.h / 2,
              vx: (p.facing || 1) * 240,
              vy: -560,
              rot: ec.rot,
              vrot: 16,
              timer: 0.9
            });
            this.hitStopTimer = 0.045;
            audio.playSfx('stomp', { rate: 1.32 });
            this.game.input.vibrate(45, 0.35);
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx(ec.x + ec.w / 2), this._sy(ec.y + ec.h / 2), '#ffd22b', 16);
            effects.addPopup(this._sx(ec.x + ec.w / 2), this._sy(ec.y - 16), 'BELLY BONK! +5', '#ffd22b', 12);
            continue;
          }

          if (p.shieldActive) {
            p.shieldActive = false;
            p.shieldTimer = 0;
            p.invulnTimer = 1.0;
            p.vy = -380;
            audio.playTone('shieldBreak');
            effects.addPopup(this._sx(p.x), this._sy(p.y - 72), 'SPINES BLOCKED!', '#ffd22b', 11);
          } else if (p.miniDashTimer <= 0) {
            this._damagePlayer(false);
          }
        }
      }

      // DROP BEAR ENEMIES — STOMP-TO-KILL + SLIDE-TACKLE KO + TOP-CANOPY SKY DROPPERS!
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.defeated) continue;
        e.phase += dt * 7;

        let eBox;
        if (e.kind === 'patrol') {
          e.x += e.dir * e.speed * dt;
          if (e.x < e.minX) {
            e.x = e.minX;
            e.dir = 1;
          } else if (e.x > e.maxX) {
            e.x = e.maxX;
            e.dir = -1;
          }
          eBox = { x: e.x - 32, y: e.y - 60, w: 64, h: 60 };
        } else if (e.kind === 'glider') {
          e.x += e.dir * e.speed * dt;
          if (e.fromBargeId) {
            const rb = this.riverBarges.find((b) => b.id === e.fromBargeId);
            if (!rb || rb.state !== 'active' || e.x < rb.x - 260) {
              e.defeated = true;
              continue;
            }
            e.baseY += rb.dy * 0.85;
          } else if (e.x < e.minX) {
            e.x = e.minX;
            e.dir = 1;
          } else if (e.x > e.maxX) {
            e.x = e.maxX;
            e.dir = -1;
          }
          e.y = e.baseY + Math.sin(e.phase * 0.7) * 26;
          // Extra-forgiving tight damage torso hitbox for Winged Flying Drop Bear
          eBox = { x: e.x - 20, y: e.y - 12, w: 40, h: 24 };
        } else {
          // Top-of-Screen Canopy Drop Bear (also lands on steeply plunging Whitewater Rapids Rafts!)
          const barge = e.fromBargeId ? this.riverBarges.find((b) => b.id === e.fromBargeId) : null;
          const landY = barge && barge.state === 'active' ? barge.y + barge.airOffset : this._getSurfaceY(e.x);
          if (barge && barge.state === 'active') {
            e.x += barge.dx;
            e.minX = barge.x + 26;
            e.maxX = barge.x + barge.w - 26;
            if (e.dropState === 'patrol') e.y = landY;
          }
          if (e.dropState === 'perched') {
            e.canopyY = this._getTopCanopyBushY();
            e.y = e.canopyY;
            if (Math.abs(p.x - e.x) < e.triggerDist) {
              e.dropState = 'telegraph';
              e.telegraphTimer = 0.34;
              audio.playSfx('rustle', { volume: 0.28 });
              effects.spawnBurst(this._sx(e.x), this._sy(e.canopyY + 10), '#7ea832', 12);
            }
          } else if (e.dropState === 'telegraph') {
            e.canopyY = this._getTopCanopyBushY();
            e.y = e.canopyY;
            e.telegraphTimer -= dt;
            if (e.telegraphTimer <= 0) {
              e.dropState = 'falling';
              e.dropped = true;
              e.vy = 180;
              effects.spawnBurst(this._sx(e.x), this._sy(e.canopyY + 12), '#87bf3b', 10);
            }
          } else if (e.dropState === 'falling') {
            e.vy += 1820 * dt;
            e.y = Math.min(landY, e.y + e.vy * dt);
            if (e.y >= landY) {
              e.y = landY;
              e.vy = 0;
              e.dropState = 'patrol';
              e.dir = p.x < e.x ? -1 : 1;
              effects.triggerShake(4, 0.09);
              effects.spawnBurst(this._sx(e.x), this._sy(landY - 4), '#b88f54', 10);
            }
          } else {
            // Landed! Patrols the floor; ambush-wave & barge bears clear off cleanly after a brief duel!
            e.x += e.dir * e.speed * dt;
            if (e.fromBargeId) {
              e.arenaLife += dt;
              if (e.arenaLife >= 2.8 || e.x < e.minX - 18 || e.x > e.maxX + 18) {
                e.defeated = true;
                effects.spawnBurst(this._sx(e.x), this._sy(e.y - 12), '#6ef2eb', 10);
                continue;
              }
            } else if (e.fromAmbushZoneId) {
              e.arenaLife += dt;
              if (e.arenaLife >= 1.7 || e.x < e.minX - 24 || e.x > e.maxX + 24) {
                e.defeated = true;
                this._creditAmbushZone(e.fromAmbushZoneId);
                effects.spawnBurst(this._sx(e.x), this._sy(e.y - 26), '#87bf3b', 6);
                continue;
              }
            } else {
              if (e.x < e.minX) {
                e.x = e.minX;
                e.dir = 1;
              } else if (e.x > e.maxX) {
                e.x = e.maxX;
                e.dir = -1;
              }
            }
          }
          eBox = { x: e.x - 30, y: e.y - 60, w: 60, h: 60 };
        }

        // Extra-generous top stomp box for Winged Flying Drop Bears (100px wide!) so killing them feels awesome!
        const stompBox =
          e.kind === 'glider' ? { x: e.x - 50, y: e.y - 40, w: 100, h: 38 } : eBox;
        const hitStompBox =
          (e.kind === 'glider' ? p.vy >= -45 : p.vy > 0) &&
          prevY <= stompBox.y + stompBox.h + (e.kind === 'glider' ? 14 : 4) &&
          this._overlaps(pBox, stompBox, 0);
        const hitBodyBox = this._overlaps(pBox, eBox, e.kind === 'glider' ? 4 : 6);

        if (!p.inBarrel && (hitStompBox || hitBodyBox)) {
          const isBarrelBlast = p.barrelLaunchTimer > 0;
          const isStomp = !isBarrelBlast && (hitStompBox || (p.vy > 0 && prevY <= eBox.y + eBox.h * 0.68));
          const isSlideHit = !isBarrelBlast && p.ducking && (p.slideAttackTimer > 0 || Math.abs(p.vx) > 155);

          if (isBarrelBlast) {
            e.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 5;
            if (e.fromAmbushZoneId) this._creditAmbushZone(e.fromAmbushZoneId);
            const kDir = p.vx >= 0 ? 1 : -1;
            this.launchedBears.push({
              x: e.x,
              y: eBox.y + eBox.h / 2,
              vx: kDir * 420,
              vy: -560,
              rot: 0,
              vrot: kDir * 18,
              timer: 0.9
            });
            this.hitStopTimer = 0.04;
            audio.playSfx('stomp', { rate: 1.38 });
            effects.triggerShake(7, 0.16);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 18), '#ffd22b', 18);
            effects.addPopup(this._sx(e.x), this._sy(eBox.y - 16), 'BARREL KO! +5', '#ffd22b', 12);
            continue;
          }

          if (isStomp) {
            e.defeated = true;
            this.bearsStomped++;
            this.stompChain++;
            const bonus = Math.min(8, this.stompChain) * 10;
            this.coinsCollected += Math.min(5, this.stompChain);
            if (e.fromAmbushZoneId) this._creditAmbushZone(e.fromAmbushZoneId);

            p.vy = input.jumpHeld ? -760 : -550;
            p.grounded = false;
            p.jumpsUsed = 1;
            p.airDashUsed = false;
            p.scaleX = 1.28;
            p.scaleY = 0.76;

            this.squashedBears.push({ x: e.x, y: eBox.y + eBox.h, timer: 0.65 });
            this.hitStopTimer = 0.045;
            audio.playSfx('stomp', { rate: 0.92 + Math.min(0.45, this.stompChain * 0.12) });
            this.game.input.vibrate(45, 0.35);
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 18), '#ffd22b', 14);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 18), '#b8b8be', 8);

            const label =
              this.stompChain >= 3
                ? `SUPER STOMP x${this.stompChain}!`
                : this.stompChain === 2
                ? 'DOUBLE STOMP!'
                : `STOMP! +${bonus}`;
            effects.addPopup(this._sx(e.x), this._sy(eBox.y - 12), label, '#ffd22b', 12);
            continue;
          }

          if (isSlideHit) {
            e.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 2;
            if (e.fromAmbushZoneId) this._creditAmbushZone(e.fromAmbushZoneId);

            const knockDir = p.vx !== 0 ? Math.sign(p.vx) : p.facing;
            this.launchedBears.push({
              x: e.x,
              y: eBox.y + eBox.h / 2,
              vx: knockDir * 340,
              vy: -520,
              rot: 0,
              vrot: knockDir * 14,
              timer: 0.85
            });
            this.hitStopTimer = 0.04;
            audio.playSfx('stomp', { rate: 1.28 });
            this.game.input.vibrate(45, 0.35);
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 24), '#ffd22b', 16);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 24), '#5cd6ff', 8);
            effects.addPopup(this._sx(e.x), this._sy(eBox.y - 10), 'SLIDE KO! +2', '#5cd6ff', 12);
            continue;
          }

          if (p.miniDashTimer > 0) {
            // DASH KO! Dashing straight through Drop Bears smashes them off-screen & resets Air-Dash!
            e.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 3;
            if (e.fromAmbushZoneId) this._creditAmbushZone(e.fromAmbushZoneId);
            p.airDashUsed = false;
            p.miniDashCooldown = Math.min(p.miniDashCooldown, 0.15);
            const knockDir = p.miniDashDir || p.facing;
            this.launchedBears.push({
              x: e.x,
              y: eBox.y + eBox.h / 2,
              vx: knockDir * 440,
              vy: -540,
              rot: 0,
              vrot: knockDir * 16,
              timer: 0.85
            });
            this.hitStopTimer = 0.038;
            audio.playSfx('stomp', { rate: 1.35 });
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 24), '#5cd6ff', 16);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 24), '#ffd22b', 10);
            effects.addPopup(this._sx(e.x), this._sy(eBox.y - 12), 'DASH KO! +3', '#5cd6ff', 12);
            continue;
          }

          if (p.shieldActive) {
            e.defeated = true;
            if (e.fromAmbushZoneId) this._creditAmbushZone(e.fromAmbushZoneId);
            p.shieldActive = false;
            p.shieldTimer = 0;
            p.invulnTimer = 1.0;
            this.hitStopTimer = 0.04;
            audio.playTone('shieldBreak');
            effects.triggerShake(8, 0.22);
            effects.spawnBurst(this._sx(e.x), this._sy(eBox.y + 20), '#ffd22b', 18);
            effects.addPopup(this._sx(p.x), this._sy(p.y - 86), 'REPELLED!', '#ffd22b', 12);
          } else {
            this._damagePlayer(false);
          }
        }
      }

      // ==================== LEVEL 3 INTERACTIVE CHILL CAMPFIRE KOALAS ====================
      // Walk right past them peacefully for a bonus gift, OR choose to Stomp / Slide-KO them!
      for (let i = 0; i < this.chillCamps.length; i++) {
        const camp = this.chillCamps[i];
        if (camp.peacefulTimer > 0) camp.peacefulTimer = Math.max(0, camp.peacefulTimer - dt);
        if (camp.alertTimer > 0) camp.alertTimer = Math.max(0, camp.alertTimer - dt);

        let aliveCount = 0;
        for (let j = 0; j < camp.bears.length; j++) {
          const b = camp.bears[j];
          if (b.state !== 'chilling') continue;
          aliveCount++;

          const bBox = { x: b.x - 30, y: b.y - 62, w: 60, h: 62 };
          if (this._overlaps(pBox, bBox, 4)) {
            const isStomp = p.vy > 0 && prevY <= bBox.y + bBox.h * 0.65;
            const isSlideHit = p.ducking && (p.slideAttackTimer > 0 || Math.abs(p.vx) > 155);

            if (isStomp || isSlideHit) {
              b.state = 'defeated';
              aliveCount--;
              this.bearsStomped++;
              this.coinsCollected += 3;
              this.hitStopTimer = 0.045;
              audio.playSfx('stomp', { rate: isSlideHit ? 1.25 : 1.0 });
              this.game.input.vibrate(45, 0.35);
              effects.triggerShake(6, 0.14);
              effects.spawnBurst(this._sx(b.x), this._sy(b.y - 30), '#ffd22b', 16);

              if (isStomp) {
                p.vy = input.jumpHeld ? -740 : -540;
                p.grounded = false;
                p.jumpsUsed = 1;
                p.airDashUsed = false;
                this.squashedBears.push({ x: b.x, y: b.y, timer: 0.75 });
                effects.addPopup(this._sx(b.x), this._sy(b.y - 70), 'CAMP CRASHER! +3', '#ff7b47', 11);
              } else {
                const knockDir = p.vx !== 0 ? Math.sign(p.vx) : p.facing;
                this.launchedBears.push({
                  x: b.x,
                  y: b.y - 32,
                  vx: knockDir * 340,
                  vy: -520,
                  rot: 0,
                  vrot: knockDir * 14,
                  timer: 0.85
                });
                effects.addPopup(this._sx(b.x), this._sy(b.y - 70), 'SLIDE CRASH! +3', '#5cd6ff', 11);
              }

              // Surviving campfire buddy reacts with shock & charges after you!
              for (let k = 0; k < camp.bears.length; k++) {
                const buddy = camp.bears[k];
                if (buddy.state === 'chilling') {
                  buddy.state = 'angered';
                  camp.alertSpeech =
                    buddy.name === 'BILLY' ? 'HEY! MY BILLY TEA!!' : 'HEY! MY MARSHMALLOW!!';
                  camp.alertTimer = 2.6;
                  audio.playSfx('roar', { volume: 0.38 });
                  effects.spawnBurst(this._sx(buddy.x), this._sy(buddy.y - 54), '#ff4b2b', 12);
                  this.enemies.push({
                    kind: 'patrol',
                    x: buddy.x,
                    y: buddy.y,
                    baseY: buddy.y,
                    canopyY: 82,
                    minX: camp.x - 240,
                    maxX: camp.x + 280,
                    speed: 122,
                    dir: p.x < buddy.x ? -1 : 1,
                    vy: 0,
                    dropState: 'patrol',
                    telegraphTimer: 0,
                    dropped: true,
                    triggerDist: 200,
                    phase: 0,
                    defeated: false,
                    fromAmbushZoneId: null,
                    arenaLife: 0
                  });
                }
              }
            }
            // Note: Walking or jumping near them WITHOUT stomping or sliding causes ZERO damage!
          }
        }

        // Peaceful Pass-By Reward: walked cleanly past both chilling koalas without hurting them!
        if (!camp.rewarded && aliveCount === camp.bears.length && camp.bears.length > 0 && p.x >= camp.x + 135) {
          camp.rewarded = true;
          camp.peacefulTimer = 3.4;
          this.coinsCollected += 10;
          this.grantShield(14);
          audio.playSfx('star');
          effects.spawnBurst(this._sx(camp.x), this._sy(camp.y - 56), '#ffd22b', 20);
          effects.spawnBurst(this._sx(p.x), this._sy(p.y - 52), '#5cff7a', 14);
          effects.addPopup(this._sx(p.x), this._sy(p.y - 84), 'CHILL VIBES! +10', '#ffd22b', 12);
        }
      }

      // Spinning Gum Coins (with Dash Coin Magnet pull when dashing!)
      const dashMagnetActive = p.miniDashTimer > 0 || (p.dashMagnetTimer || 0) > 0;
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        c.phase += dt * 6;
        if (dashMagnetActive) {
          const dx = p.x - c.x;
          const dy = (p.y - 40) - c.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135 && dist > 1) {
            c.x += (dx / dist) * 560 * dt;
            c.y += (dy / dist) * 560 * dt;
          }
        }
        if (this._overlaps(pBox, { x: c.x - 16, y: c.y - 16, w: 32, h: 32 }, 0)) {
          c.collected = true;
          this.coinsCollected++;
          audio.playSfx('coin');
          effects.spawnBurst(this._sx(c.x), this._sy(c.y), '#ffd22b', 6);
          effects.addPopup(this._sx(c.x), this._sy(c.y - 14), '+1', '#ffd22b', 10);
        }
      }

      // 3 Collectible Gum Stars
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        if (st.collected) continue;
        st.phase += dt * 4;
        if (this._overlaps(pBox, { x: st.x - 22, y: st.y - 22, w: 44, h: 44 }, 0)) {
          st.collected = true;
          this.starsCollected[st.id] = true;
          audio.playSfx('star');
          effects.spawnBurst(this._sx(st.x), this._sy(st.y), '#ffd22b', 22);
          effects.addPopup(this._sx(st.x), this._sy(st.y - 20), 'GUM STAR!', '#ffd22b', 12);
        }
      }

      // Vegemite Shields
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        sh.phase += dt * 5;
        if (this._overlaps(pBox, { x: sh.x - 22, y: sh.y - 22, w: 44, h: 44 }, 0)) {
          sh.collected = true;
          this.grantShield(14);
          audio.playTone('shield');
          effects.spawnBurst(this._sx(sh.x), this._sy(sh.y), '#ffd22b', 16);
          effects.addPopup(this._sx(sh.x), this._sy(sh.y - 18), 'SHIELD!', '#ffd22b', 11);
        }
      }

      // Embedded Classic Drop-Style Ambush Segment Trigger!
      for (let i = 0; i < this.segments.length; i++) {
        const seg = this.segments[i];
        if (!seg.cleared && p.x >= seg.triggerX - 24) {
          if (this.callbacks.onTriggerSegment) {
            this.callbacks.onTriggerSegment(seg);
            return;
          }
        }
      }

      // Level 2 Summit Lookout Pier: Leap into the Outback Hammock to launch the Paraglide Descent!
      if (lv.hammockLaunch && !this.hammockTriggered) {
        const hl = lv.hammockLaunch;
        if (Math.abs(p.x - hl.x) < 52 && Math.abs(p.y - hl.y) < 68) {
          this.hammockTriggered = true;
          this.hammockLaunchAnim = {
            x: hl.x,
            y: hl.y - 42,
            vy: -250,
            tilt: 0,
            timer: 0,
            duration: 0.92,
            handedOff: false
          };
          audio.playSfx('spring', { rate: 1.15 });
          audio.playSfx('star');
          effects.triggerShake(5, 0.16);
          effects.spawnBurst(this._sx(hl.x), this._sy(hl.y - 36), '#ffd22b', 22);
          effects.spawnBurst(this._sx(hl.x), this._sy(hl.y - 36), '#92de4c', 14);
          effects.addPopup(this._sx(hl.x), this._sy(hl.y - 98), 'GERONIMO!', '#ffd22b', 14);
          return;
        }
      }

      // Goalpost / Physical Level Exit Transition Finish (skipped on goalViaVine & goalViaHammock levels!)
      if (!lv.goalViaVine && !lv.goalViaHammock) {
        const goalHeightOk = lv.goalY == null || p.y <= lv.goalY + 55;
        if (!this.completed && !this.exitAnim && p.x >= lv.goalX - 16 && goalHeightOk) {
          if (lv.exitTransition) {
            const goalGroundY = lv.goalY != null ? lv.goalY : this._getSurfaceY(lv.goalX);
            this.exitAnim = {
              type: lv.exitTransition.type,
              timer: 0,
              duration:
                lv.exitTransition.type === 'hollow_descent'
                  ? 1.45
                  : lv.exitTransition.type === 'creek_dive'
                  ? 0.88
                  : 0.78,
              startX: p.x,
              startY: p.y,
              goalX: lv.goalX,
              goalGroundY,
              grabbedPlayed: false,
              finished: false
            };
            audio.playSfx('spring', { rate: 1.15 });
            audio.playSfx('star');
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 48), '#ffd22b', 22);
            effects.spawnBurst(this._sx(p.x), this._sy(p.y - 48), '#6ef2eb', 16);
            effects.addPopup(
              this._sx(p.x),
              this._sy(p.y - 96),
              lv.exitTransition.type === 'creek_dive' ? 'SPLASH DOWN!' : 'ONWARD!',
              '#ffd22b',
              13
            );
            return;
          }
          this._finishLevel();
        }
      }

      effects.update(dt, this.cfg.STAGES[0], true);
    }

    _updateAmbushZones(dt) {
      const p = this.player;
      const audio = this.game.audio;
      const effects = this.game.effects;

      for (let i = 0; i < this.ambushZones.length; i++) {
        const az = this.ambushZones[i];

        if (az.state === 'idle' && p.x >= az.startX + 95) {
          az.state = 'active';
          az.spawnTimer = 0.65;
          audio.playSfx('rustle', { volume: 0.32 });
          audio.playMusic('intense');
          effects.triggerShake(6, 0.22);
          effects.showBanner(az.title, az.subtitle, 1.9);
        }

        if (az.state === 'active') {
          az.vineProgress = Math.min(1, az.vineProgress + dt * 3.4);

          if (az.spawnedCount < az.targetCount) {
            az.spawnTimer -= dt;
            if (az.spawnTimer <= 0) {
              az.spawnTimer = 0.92;
              az.spawnedCount++;

              // Pick one of 5 evenly spaced top-canopy drop columns (preferring near player!)
              const slots = [0.14, 0.32, 0.50, 0.68, 0.86];
              let slot = Math.floor(Math.random() * slots.length);
              if (slot === az.lastSpawnSlot) slot = (slot + 2) % slots.length;
              az.lastSpawnSlot = slot;
              const dropX = Math.round(az.startX + (az.endX - az.startX) * slots[slot]);
              const topSpawnY = this._getTopCanopyBushY();

              this.enemies.push({
                kind: 'dropper',
                x: dropX,
                y: topSpawnY,
                baseY: topSpawnY,
                canopyY: topSpawnY,
                minX: az.startX + 28,
                maxX: az.endX - 28,
                speed: 145,
                dir: p.x < dropX ? -1 : 1,
                vy: 0,
                dropState: 'telegraph',
                telegraphTimer: 0.42,
                dropped: false,
                triggerDist: 999,
                phase: 0,
                defeated: false,
                fromAmbushZoneId: az.id,
                arenaLife: 0
              });
              audio.playSfx('rustle', { volume: 0.24 });
              effects.spawnBurst(this._sx(dropX), this._sy(topSpawnY + 10), '#7cb835', 10);
            }
          }
        } else if (az.state === 'cleared' && az.vineProgress > 0) {
          az.vineProgress = Math.max(0, az.vineProgress - dt * 2.8);
        }
      }
    }

    _creditAmbushZone(zoneId) {
      for (let i = 0; i < this.ambushZones.length; i++) {
        const az = this.ambushZones[i];
        if (az.id === zoneId && az.state === 'active') {
          az.clearedCount++;
          if (az.clearedCount >= az.targetCount) {
            az.state = 'cleared';
            // Scatter any lingering arena bears cleanly!
            for (let j = 0; j < this.enemies.length; j++) {
              if (this.enemies[j].fromAmbushZoneId === zoneId) {
                this.enemies[j].defeated = true;
              }
            }
            this.grantShield(14);
            this.game.audio.playSfx('star');
            this.game.audio.playMusic(this.level.musicTrack || 'story');
            this.game.effects.triggerShake(5, 0.16);
            this.game.effects.showBanner('AMBUSH CLEARED!', 'VINES OPENED + SHIELD!', 2.0);
          }
          break;
        }
      }
    }

    _updateStampedeZones(dt) {
      const p = this.player;
      const audio = this.game.audio;
      const effects = this.game.effects;

      for (let i = 0; i < this.stampedeZones.length; i++) {
        const sz = this.stampedeZones[i];
        if (sz.smashTimer > 0) sz.smashTimer = Math.max(0, sz.smashTimer - dt);

        if (sz.state === 'idle' && p.x >= sz.startX) {
          sz.state = 'active';
          sz.chaserX = p.x - 245;
          audio.playSfx('roar', { volume: 0.45 });
          audio.playMusic('intense');
          effects.triggerShake(9, 0.35);
          effects.showBanner('CANYON STAMPEDE!', 'BUSH RUN! JUMP & SLIDE TO ESCAPE!', 2.0);
        }

        if (sz.state === 'active') {
          // Giant chasing canyon boulder rumbles right behind the player!
          const desiredChaserX = p.x - 195;
          const chaseSpd = sz.chaserX < desiredChaserX ? (sz.speed || 355) + 42 : (sz.speed || 355) - 25;
          sz.chaserX += chaseSpd * dt;
          sz.chaserRot += (chaseSpd / 85) * dt;

          // Dust & pebbles erupting behind the giant stampede boulder!
          if (Math.random() < 0.55) {
            const gy = this._getSurfaceY(sz.chaserX);
            effects.particles.push({
              x: this._sx(sz.chaserX - 30 + (Math.random() - 0.5) * 40),
              y: this._sy(gy - 8 - Math.random() * 55),
              vx: -95 - Math.random() * 60,
              vy: -55 - Math.random() * 65,
              life: 0.35,
              maxLife: 0.35,
              size: 7,
              color: Math.random() < 0.5 ? '#d97542' : '#f2b872',
              gravity: 110
            });
          }

          // If the player climbs HIGH UP onto the Secret Sky-to-Space Stairway, the boulder rolls harmlessly past below!
          if (p.y < sz.floorY - 260) {
            sz.state = 'cleared';
            audio.playMusic(this.level.musicTrack || 'story');
            continue;
          }

          // If the player stalls on ground level and the giant boulder clips them -> nudge forward & take 1 hit
          if (sz.chaserX + 76 >= p.x && p.y >= sz.floorY - 140 && p.invulnTimer <= 0) {
            sz.chaserX = p.x - 160;
            this._damagePlayer(false);
            p.vx = Math.max(p.vx, 340);
          }

          // Reached the narrow canyon exit arch -> Giant boulder SMASHES behind you!
          if (p.x >= sz.endX) {
            sz.state = 'cleared';
            sz.smashTimer = 1.1;
            this.grantShield(14);
            audio.playSfx('star');
            audio.playMusic(this.level.musicTrack || 'story');
            effects.triggerShake(10, 0.28);
            const ey = this._getSurfaceY(sz.endX - 40);
            effects.spawnBurst(this._sx(sz.endX - 40), this._sy(ey - 65), '#d97542', 26);
            effects.spawnBurst(this._sx(sz.endX - 40), this._sy(ey - 65), '#ffd22b', 18);
            effects.showBanner('STAMPEDE ESCAPED!', '+VEGEMITE SHIELD!', 2.0);
          }
        }
      }
    }

    _getActiveBossArena() {
      for (let i = 0; i < this.bossArenas.length; i++) {
        if (this.bossArenas[i].state === 'active' || this.bossArenas[i].state === 'intro') {
          return this.bossArenas[i];
        }
      }
      return null;
    }

    _resetActiveBossArenas() {
      this.bossShockwaves = [];
      for (let i = 0; i < this.bossArenas.length; i++) {
        const ba = this.bossArenas[i];
        if (ba.state === 'active' || ba.state === 'intro') {
          ba.state = 'idle';
          ba.introTimer = 0;
          ba.gateProgress = 0;
          ba.enragedSpawned = false;
          ba.patternIdx = 0;
          ba.coordTimer = 0.75;
          for (let j = 0; j < ba.bosses.length; j++) {
            const b = ba.bosses[j];
            b.x = b.startX;
            b.y = ba.floorY - 280;
            b.vx = 0;
            b.vy = 0;
            b.dir = -1;
            b.hp = b.maxHp;
            b.scaleX = 1;
            b.scaleY = 1;
            b.state = 'intro_drop';
            b.timer = 0.9 + j * 0.6;
            b.invulnTimer = 0;
            b.flashTimer = 0;
            b.enraged = false;
            b.afterimages = [];
          }
        }
      }
    }

    _updateBossArenas(dt, input) {
      const p = this.player;
      const audio = this.game.audio;
      const effects = this.game.effects;

      // Update expanding ground-slam shockwave ripples!
      for (let i = this.bossShockwaves.length - 1; i >= 0; i--) {
        const sw = this.bossShockwaves[i];
        sw.x += sw.dir * sw.speed * dt;
        sw.life -= dt;
        if (!p.inBarrel && sw.life > 0) {
          const pBox = this._getPlayerBox();
          const sBox = { x: sw.x - 18, y: sw.y - 24, w: 36, h: 24 };
          if (this._overlaps(pBox, sBox, 4)) {
            if (p.shieldActive) {
              p.shieldActive = false;
              p.shieldTimer = 0;
              p.invulnTimer = 1.0;
              audio.playTone('shieldBreak');
              effects.addPopup(this._sx(p.x), this._sy(p.y - 74), 'WAVE BLOCKED!', '#ffd22b', 10);
              this.bossShockwaves.splice(i, 1);
              continue;
            } else if (p.miniDashTimer <= 0) {
              this._damagePlayer(false);
            }
          }
        }
        if (sw.life <= 0 || sw.x < sw.minX || sw.x > sw.maxX) {
          this.bossShockwaves.splice(i, 1);
        }
      }

      for (let i = 0; i < this.bossArenas.length; i++) {
        const ba = this.bossArenas[i];
        if (ba.state === 'idle' && p.x >= ba.startX + 115) {
          ba.state = 'intro';
          ba.introTimer = 1.05;
          ba.coordTimer = 0.75;
          ba.patternIdx = 0;
          audio.playSfx('roar', { volume: 0.55 });
          audio.playMusic('intense');
          effects.triggerShake(10, 0.35);
          effects.showBanner(ba.title || 'TWIN ALPHA DROP BEARS!', 'DODGE, CLASH & STOMP BRUISER & RIPPER!', 2.4);
          for (let j = 0; j < ba.bosses.length; j++) {
            const b = ba.bosses[j];
            b.x = b.startX;
            b.y = ba.floorY - 310 - j * 70;
            b.vy = 180;
            b.state = 'intro_drop';
          }
        }

        if (ba.state === 'cleared') {
          ba.gateProgress = Math.max(0, ba.gateProgress - dt * 2.5);
          continue;
        }
        if (ba.state !== 'intro' && ba.state !== 'active') continue;

        ba.gateProgress = Math.min(1, ba.gateProgress + dt * 4.0);

        // Dramatic Boss Entrance Drop (fair, cinematic, zero instant-hit!)
        if (ba.state === 'intro') {
          ba.introTimer -= dt;
          for (let j = 0; j < ba.bosses.length; j++) {
            const b = ba.bosses[j];
            b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 10);
            b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 10);
            if (b.y < ba.floorY) {
              b.vy += 1750 * dt;
              b.y = Math.min(ba.floorY, b.y + b.vy * dt);
              if (b.y >= ba.floorY) {
                b.y = ba.floorY;
                b.vy = 0;
                b.scaleX = 1.32;
                b.scaleY = 0.70;
                audio.playSfx('crate', { rate: 0.65, volume: 0.6 });
                effects.triggerShake(7, 0.18);
                effects.spawnBurst(this._sx(b.x), this._sy(ba.floorY - 6), '#ff8c2b', 16);
              }
            }
          }
          if (ba.introTimer <= 0) {
            ba.state = 'active';
            for (let j = 0; j < ba.bosses.length; j++) {
              ba.bosses[j].state = 'patrol';
              ba.bosses[j].y = ba.floorY;
              ba.bosses[j].timer = 0.7;
            }
          }
          continue;
        }

        const pBox = this._getPlayerBox();
        const living = ba.bosses.filter((b) => b.state !== 'defeated');
        let aliveCount = living.length;

        // ==================== COORDINATED TWIN CHOREOGRAPHER ====================
        // Ensures Bruiser & Ripper alternate crisp, readable attacks + signature TWIN CLASH combo!
        const allPatrolling = living.length > 0 && living.every((b) => b.state === 'patrol');
        if (allPatrolling) {
          ba.coordTimer -= dt;
          if (ba.coordTimer <= 0) {
            if (living.length === 2) {
              const pat = ba.patternIdx % 3;
              ba.patternIdx++;
              const bruiser = living.find((b) => b.style === 'charger') || living[0];
              const ripper = living.find((b) => b !== bruiser) || living[1];

              if (pat === 0) {
                // PATTERN A: Bruiser Crimson Charge Rush (Ripper paces back!)
                bruiser.state = 'tel_charge';
                bruiser.timer = 0.72;
                bruiser.dir = p.x < bruiser.x ? -1 : 1;
                audio.playSfx('roar', { rate: 1.05, volume: 0.36 });
                ba.coordTimer = 0.65;
              } else if (pat === 1) {
                // PATTERN B: Ripper Sky-Drop Pounce + Jumpable Shockwave (Bruiser paces!)
                ripper.state = 'tel_leap';
                ripper.timer = 0.58;
                ripper.targetX = Math.max(ba.startX + 90, Math.min(ba.endX - 90, p.x));
                ripper.dir = ripper.targetX < ripper.x ? -1 : 1;
                audio.playSfx('rustle', { volume: 0.34 });
                ba.coordTimer = 0.65;
              } else {
                // PATTERN C: SIGNATURE TWIN CROSS-CLASH! Both twins leap to opposite walls & cross-charge!
                // Jump over them in the center -> they BONK HEADS & BOTH become DOUBLE-DIZZY!!
                bruiser.state = 'clash_setup';
                bruiser.targetX = ba.startX + 86;
                bruiser.timer = 0.52;
                ripper.state = 'clash_setup';
                ripper.targetX = ba.endX - 86;
                ripper.timer = 0.52;
                audio.playSfx('roar', { rate: 0.92, volume: 0.45 });
                effects.showBanner('TWIN CLASH!', 'JUMP OVER THEM TO MAKE THEM BONK!', 1.5);
                ba.coordTimer = 0.85;
              }
            } else if (living.length === 1) {
              // ENRAGED SURVIVOR PHASE: Alternates fast Charge Rush & Sky-Drop Shockwave Slam!
              const sole = living[0];
              const doCharge = ba.patternIdx % 2 === 0;
              ba.patternIdx++;
              if (doCharge) {
                sole.state = 'tel_charge';
                sole.timer = 0.54;
                sole.dir = p.x < sole.x ? -1 : 1;
                audio.playSfx('roar', { rate: 1.12, volume: 0.4 });
              } else {
                sole.state = 'tel_leap';
                sole.timer = 0.48;
                sole.targetX = Math.max(ba.startX + 90, Math.min(ba.endX - 90, p.x));
                sole.dir = sole.targetX < sole.x ? -1 : 1;
                audio.playSfx('spring', { rate: 0.82 });
              }
              ba.coordTimer = 0.55;
            }
          }
        }

        // Check Head-On TWIN CLASH BONK when both twins cross-charge into each other!
        if (living.length === 2 && living[0].state === 'clash_charge' && living[1].state === 'clash_charge') {
          if (Math.abs(living[0].x - living[1].x) < 76) {
            const clashX = (living[0].x + living[1].x) * 0.5;
            audio.playSfx('stomp', { rate: 0.72 });
            audio.playSfx('crate', { rate: 0.65, volume: 0.75 });
            this.hitStopTimer = 0.08;
            effects.triggerShake(12, 0.30);
            effects.spawnBurst(this._sx(clashX), this._sy(ba.floorY - 56), '#ffd22b', 28);
            effects.spawnBurst(this._sx(clashX), this._sy(ba.floorY - 56), '#ffffff', 16);
            effects.addPopup(this._sx(clashX), this._sy(ba.floorY - 120), 'TWIN BONK!! STOMP NOW!', '#ffd22b', 12);
            for (let k = 0; k < 2; k++) {
              const tb = living[k];
              const push = tb.x <= clashX ? -1 : 1;
              tb.x = clashX + push * 52;
              tb.vx = push * 140;
              tb.state = 'dizzy';
              tb.timer = 1.45; // Generous double-dizzy punish window!
              tb.scaleX = 1.38;
              tb.scaleY = 0.64;
            }
          }
        }

        for (let j = 0; j < ba.bosses.length; j++) {
          const b = ba.bosses[j];
          if (b.state === 'defeated') continue;
          if (b.invulnTimer > 0) b.invulnTimer = Math.max(0, b.invulnTimer - dt);
          if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);

          b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 11);
          b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 11);
          for (let a = b.afterimages.length - 1; a >= 0; a--) {
            b.afterimages[a].alpha -= dt * 4.5;
            if (b.afterimages[a].alpha <= 0) b.afterimages.splice(a, 1);
          }

          const spdBoost = b.enraged ? 1.22 : 1.0;

          if (b.state === 'patrol') {
            // Keep healthy spacing from player while waiting for next choreographed beat
            const distP = p.x - b.x;
            b.dir = distP < 0 ? -1 : 1;
            if (Math.abs(distP) > 150) {
              b.x += b.dir * 82 * spdBoost * dt;
            }
            b.y = ba.floorY;
          } else if (b.state === 'clash_setup') {
            // Leap swiftly to assigned arena wall for Twin Cross-Clash!
            b.x += (b.targetX - b.x) * Math.min(1, dt * 8.5);
            const hop = Math.sin((1 - Math.max(0, b.timer) / 0.52) * Math.PI) * 95;
            b.y = ba.floorY - hop;
            b.dir = b.targetX < (ba.startX + ba.endX) * 0.5 ? 1 : -1;
            b.timer -= dt;
            if (b.timer <= 0) {
              b.x = b.targetX;
              b.y = ba.floorY;
              b.state = 'tel_clash';
              b.timer = 0.68;
              b.scaleX = 1.24;
              b.scaleY = 0.78;
            }
          } else if (b.state === 'tel_clash') {
            b.timer -= dt;
            if (Math.random() < 0.5) {
              effects.particles.push({
                x: this._sx(b.x - b.dir * 26),
                y: this._sy(ba.floorY - 6),
                vx: -b.dir * 80,
                vy: -45,
                life: 0.22,
                maxLife: 0.22,
                size: 6,
                color: '#ffd22b',
                gravity: 110
              });
            }
            if (b.timer <= 0) {
              b.state = 'clash_charge';
              b.timer = 1.25;
              b.vx = b.dir * 355;
              b.scaleX = 1.26;
              b.scaleY = 0.80;
            }
          } else if (b.state === 'clash_charge') {
            b.x += b.vx * dt;
            b.timer -= dt;
            if (Math.random() < 0.45) b.afterimages.push({ x: b.x, y: b.y, dir: b.dir, alpha: 0.55 });
            if (b.timer <= 0 || b.x <= ba.startX + 52 || b.x >= ba.endX - 52) {
              b.state = 'dizzy';
              b.timer = 0.95;
            }
          } else if (b.state === 'tel_charge') {
            b.timer -= dt;
            if (Math.random() < 0.5) {
              effects.particles.push({
                x: this._sx(b.x - b.dir * 28),
                y: this._sy(ba.floorY - 6),
                vx: -b.dir * 75,
                vy: -42,
                life: 0.22,
                maxLife: 0.22,
                size: 5,
                color: '#ff4b2b',
                gravity: 110
              });
            }
            if (b.timer <= 0) {
              b.state = 'charge';
              b.timer = 1.15;
              b.vx = b.dir * 345 * spdBoost;
              b.scaleX = 1.24;
              b.scaleY = 0.80;
            }
          } else if (b.state === 'charge') {
            b.x += b.vx * dt;
            b.timer -= dt;
            if (Math.random() < 0.4) b.afterimages.push({ x: b.x, y: b.y, dir: b.dir, alpha: 0.5 });
            if (b.x <= ba.startX + 54 || b.x >= ba.endX - 54) {
              b.x = Math.max(ba.startX + 54, Math.min(ba.endX - 54, b.x));
              b.state = 'dizzy';
              b.timer = 1.10;
              b.scaleX = 1.36;
              b.scaleY = 0.68;
              audio.playSfx('crate', { rate: 0.68, volume: 0.65 });
              effects.triggerShake(7, 0.18);
              effects.spawnBurst(this._sx(b.x), this._sy(b.y - 42), '#ffd22b', 14);
            } else if (b.timer <= 0) {
              b.state = 'patrol';
            }
          } else if (b.state === 'tel_leap') {
            b.timer -= dt;
            b.targetX += (Math.max(ba.startX + 86, Math.min(ba.endX - 86, p.x)) - b.targetX) * Math.min(1, dt * 4.5);
            b.dir = b.targetX < b.x ? -1 : 1;
            if (b.timer <= 0) {
              b.state = 'leap';
              const flightT = 0.80;
              b.vx = (b.targetX - b.x) / flightT;
              b.vy = -720;
              b.scaleX = 0.78;
              b.scaleY = 1.28;
              audio.playSfx('spring', { rate: 0.78 });
            }
          } else if (b.state === 'leap') {
            b.x += b.vx * dt;
            b.vy += 1800 * dt;
            b.y += b.vy * dt;
            if (Math.random() < 0.45) b.afterimages.push({ x: b.x, y: b.y, dir: b.dir, alpha: 0.5 });
            if (b.y >= ba.floorY) {
              b.y = ba.floorY;
              b.vy = 0;
              b.vx = 0;
              b.state = 'dizzy';
              b.timer = b.enraged ? 0.88 : 1.12;
              b.scaleX = 1.38;
              b.scaleY = 0.64;
              audio.playSfx('crate', { rate: 0.6, volume: 0.7 });
              effects.triggerShake(9, 0.22);
              effects.spawnBurst(this._sx(b.x), this._sy(ba.floorY - 6), '#ff8c2b', 20);
              for (const sDir of [-1, 1]) {
                this.bossShockwaves.push({
                  x: b.x + sDir * 30,
                  y: ba.floorY,
                  dir: sDir,
                  speed: 235 * spdBoost,
                  life: 1.9,
                  minX: ba.startX + 20,
                  maxX: ba.endX - 20
                });
              }
            }
          } else if (b.state === 'dizzy') {
            b.vx *= Math.pow(0.02, dt);
            b.x += b.vx * dt;
            b.timer -= dt;
            if (b.timer <= 0) {
              b.state = 'patrol';
            }
          }

          b.x = Math.max(ba.startX + 48, Math.min(ba.endX - 48, b.x));

          // Extra-Generous, Crisp Stomp & Dizzy Slide-KO Detection!
          const bBox = { x: b.x - 40, y: b.y - 82, w: 80, h: 82 };
          const stompBox = { x: b.x - 58, y: b.y - 104, w: 116, h: 50 };
          if (!p.inBarrel && (this._overlaps(pBox, stompBox, 0) || this._overlaps(pBox, bBox, 6))) {
            const isStomp = p.vy >= -30 && p.y <= b.y - 38;
            const isSlideHit = b.state === 'dizzy' && p.ducking && (p.slideAttackTimer > 0 || Math.abs(p.vx) > 135);

            if ((isStomp || isSlideHit) && b.invulnTimer <= 0) {
              b.hp--;
              b.invulnTimer = 0.80;
              b.flashTimer = 0.36;
              b.scaleX = 1.42;
              b.scaleY = 0.58;
              if (b.state === 'charge' || b.state === 'clash_charge') {
                b.state = 'dizzy';
                b.timer = 0.55;
                b.vx = 0;
              }
              p.vy = input.jumpHeld ? -780 : -645;
              p.vx = (p.x < b.x ? -1 : 1) * 185;
              p.grounded = false;
              p.jumpsUsed = 1;
              p.airDashUsed = false;
              this.hitStopTimer = 0.065;
              audio.playSfx('stomp', { rate: 0.88 + (b.maxHp - b.hp) * 0.1 });
              this.game.input.vibrate(80, 0.58);
              effects.triggerShake(9, 0.2);
              effects.spawnBurst(this._sx(b.x), this._sy(b.y - 54), '#ffd22b', 22);
              effects.spawnBurst(this._sx(b.x), this._sy(b.y - 54), '#ff4b2b', 16);

              if (b.hp <= 0) {
                b.state = 'defeated';
                aliveCount--;
                this.bearsStomped++;
                this.coinsCollected += 15;
                this.launchedBears.push({
                  x: b.x,
                  y: b.y - 44,
                  vx: (p.x < b.x ? 1 : -1) * 340,
                  vy: -640,
                  rot: 0,
                  vrot: 16,
                  timer: 1.2
                });
                audio.playSfx('star');
                effects.addPopup(this._sx(b.x), this._sy(b.y - 102), `${b.name} KO'D! +15`, '#ffd22b', 13);
              } else {
                effects.addPopup(this._sx(b.x), this._sy(b.y - 102), `${b.name} HIT! (${b.hp} HP)`, '#ffd22b', 11.5);
              }
            } else if (b.invulnTimer <= 0) {
              if (p.shieldActive) {
                p.shieldActive = false;
                p.shieldTimer = 0;
                p.invulnTimer = 1.0;
                p.vy = -440;
                audio.playTone('shieldBreak');
                effects.addPopup(this._sx(p.x), this._sy(p.y - 84), 'ALPHA BLOCKED!', '#ffd22b', 11);
              } else if (p.miniDashTimer <= 0) {
                this._damagePlayer(false);
              }
            }
          }
        }

        // Enrage surviving Twin Alpha + drop a fresh tactical Vegemite Shield when 1 Twin falls!
        if (aliveCount === 1 && !ba.enragedSpawned) {
          ba.enragedSpawned = true;
          for (let j = 0; j < ba.bosses.length; j++) {
            if (ba.bosses[j].state !== 'defeated') {
              ba.bosses[j].enraged = true;
              ba.bosses[j].state = 'patrol';
              ba.coordTimer = 0.7;
              audio.playSfx('roar', { rate: 0.82, volume: 0.58 });
              effects.showBanner(`${ba.bosses[j].name} ENRAGED!`, 'SHIELD DROPPED AT CENTER!', 1.9);
            }
          }
          this.shields.push({
            x: (ba.startX + ba.endX) * 0.5,
            y: ba.floorY - 175,
            phase: 0,
            collected: false
          });
        }

        // BOTH TWIN ALPHAS DEFEATED -> Victory burst, shatter barricades, reveal Gum Star #3 & 1-6 Exit!
        if (aliveCount === 0) {
          ba.state = 'cleared';
          this.bossShockwaves = [];
          this.coinsCollected += 20;
          this.grantShield(16);
          audio.playSfx('star');
          audio.playMusic(this.level.musicTrack || 'story');
          effects.triggerShake(12, 0.36);
          const midX = (ba.startX + ba.endX) * 0.5;
          effects.spawnBurst(this._sx(midX), this._sy(ba.floorY - 80), '#ffd22b', 36);
          effects.spawnBurst(this._sx(midX), this._sy(ba.floorY - 80), '#42e66a', 26);
          effects.showBanner('TWIN ALPHAS DEFEATED!', 'FORTRESS CLEARED! HEAD TO 1-6!', 2.4);
          if (!this.starsCollected[2] && !this.stars.some((s) => s.id === 2)) {
            this.stars.push({ id: 2, x: midX, y: ba.floorY - 120, phase: 0, collected: false });
          }
        }
      }
    }

    _getWaterY(wx) {
      const prof = this.level.waterProfile;
      if (!prof || prof.length === 0) return this.level.waterY != null ? this.level.waterY : this.level.groundY;
      if (wx <= prof[0].x) return prof[0].y;
      for (let i = 0; i < prof.length - 1; i++) {
        const a = prof[i];
        const b = prof[i + 1];
        if (wx <= b.x) {
          const t = (wx - a.x) / Math.max(1, b.x - a.x);
          return a.y + (b.y - a.y) * t;
        }
      }
      return prof[prof.length - 1].y;
    }

    _getWaterSlope(wx) {
      const y1 = this._getWaterY(wx - 24);
      const y2 = this._getWaterY(wx + 24);
      return Math.atan2(y2 - y1, 48);
    }

    _getActiveRiverBarge() {
      for (let i = 0; i < this.riverBarges.length; i++) {
        if (this.riverBarges[i].state === 'active') return this.riverBarges[i];
      }
      return null;
    }

    _resetActiveRiverBarges() {
      for (let i = 0; i < this.riverBarges.length; i++) {
        const rb = this.riverBarges[i];
        if (rb.state === 'active') {
          rb.state = 'docked';
          rb.x = rb.startX;
          rb.y = rb.startY;
          rb.dx = 0;
          rb.dy = 0;
          rb.tilt = 0;
          rb.airOffset = 0;
          rb.airVy = 0;
          rb.prevSlope = 0;
          rb.waveTimer = 0.75;
          rb.spawnedCount = 0;
          rb.alphaSpawned = false;
          for (let j = 0; j < this.enemies.length; j++) {
            if (this.enemies[j].fromBargeId === rb.id) this.enemies[j].defeated = true;
          }
        }
      }
      for (let i = 0; i < this.rapidsRocks.length; i++) {
        this.rapidsRocks[i].hopAwarded = false;
      }
    }

    _updateBillabongElements(dt) {
      const audio = this.game.audio;
      const effects = this.game.effects;

      // 1. Sinking Lily Pads
      for (let i = 0; i < this.lilyPads.length; i++) {
        const lp = this.lilyPads[i];
        lp.dipY *= Math.pow(0.008, dt);
        if (lp.submergedTimer > 0) {
          lp.submergedTimer = Math.max(0, lp.submergedTimer - dt);
          if (lp.submergedTimer === 0) {
            lp.sinkRatio = 0;
            effects.spawnBurst(this._sx(lp.x + lp.w / 2), this._sy(lp.baseY), '#6ef2eb', 8);
          }
          continue;
        }
        lp.y = lp.baseY + Math.sin(this.animTime * 2.8 + lp.phase) * 3;
        if (lp.stoodOn) {
          lp.sinkRatio = Math.min(1, lp.sinkRatio + dt / lp.sinkDur);
          if (lp.sinkRatio >= 1) {
            lp.submergedTimer = 1.55;
            effects.spawnBurst(this._sx(lp.x + lp.w / 2), this._sy(lp.baseY + 18), '#6ef2eb', 10);
          }
        } else {
          lp.sinkRatio = Math.max(0, lp.sinkRatio - dt * 1.45);
        }
      }

      // 2. Patrolling & Snapping Saltwater Crocodiles
      for (let i = 0; i < this.crocodiles.length; i++) {
        const cr = this.crocodiles[i];
        const oldX = cr.x;
        if (cr.speed > 0 && cr.maxX > cr.minX) {
          cr.x += cr.dir * cr.speed * dt;
          if (cr.x <= cr.minX) {
            cr.x = cr.minX;
            cr.dir = 1;
          } else if (cr.x >= cr.maxX) {
            cr.x = cr.maxX;
            cr.dir = -1;
          }
        }
        cr.dx = cr.x - oldX;

        // Staggered Snap Cycle: Swim -> Telegraph (0.65s) -> Snap! (0.58s)
        cr.snapTimer = (cr.snapTimer + dt) % cr.cycleDur;
        const prevState = cr.state;
        const telStart = cr.cycleDur - 1.23;
        const snapStart = cr.cycleDur - 0.58;
        if (cr.snapTimer >= snapStart) {
          cr.state = 'snap';
          if (prevState !== 'snap' && Math.abs(this.player.x - (cr.x + cr.w / 2)) < 480) {
            audio.playSfx('crate', { rate: 0.72, volume: 0.35 });
            const jawX = cr.dir > 0 ? cr.x + cr.w - 20 : cr.x + 20;
            effects.spawnBurst(this._sx(jawX), this._sy(cr.y + 8), '#6ef2eb', 9);
          }
        } else if (cr.snapTimer >= telStart) {
          cr.state = 'telegraph';
        } else {
          cr.state = 'swim';
        }
      }

      // 3. Seamless In-Level HIGH-SPEED WHITEWATER RAPIDS RAFT!
      for (let i = 0; i < this.riverBarges.length; i++) {
        const rb = this.riverBarges[i];
        rb.dx = 0;
        rb.dy = 0;
        if (rb.state !== 'active') continue;

        const oldX = rb.x;
        const oldTop = rb.y + rb.airOffset;
        const midX = rb.x + rb.w * 0.55;
        const slope = this._getWaterSlope(midX);

        // Accelerate dramatically down the steep whitewater rapids chute (up to ~405 px/s)!
        const targetSpd = rb.speed + Math.max(0, slope) * 440;
        rb.curSpeed += (targetSpd - rb.curSpeed) * Math.min(1, dt * 4.5);
        rb.x = Math.min(rb.endX, rb.x + rb.curSpeed * dt);
        rb.dx = rb.x - oldX;

        // Follow the steep river elevation profile + catch BIG, JUICY AIR off waterfall cascade lips!
        const surfY = this._getWaterY(rb.x + rb.w * 0.55) - 20;
        if (slope > 0.34 && rb.prevSlope <= 0.34 && rb.airOffset >= -2) {
          // Launching over a steep waterfall cascade lip!
          rb.airVy = -265;
          this.coinsCollected += 5;
          audio.playSfx('spring', { rate: 0.92, volume: 0.58 });
          audio.playSfx('coin', { rate: 1.24 });
          effects.triggerShake(6, 0.18);
          effects.spawnBurst(this._sx(rb.x + rb.w * 0.75), this._sy(surfY + 14), '#ffffff', 22);
          effects.spawnBurst(this._sx(rb.x + rb.w * 0.75), this._sy(surfY + 14), '#6ef2eb', 18);
          effects.addPopup(this._sx(rb.x + rb.w * 0.55), this._sy(surfY - 72), 'CASCADE AIR! +5', '#6ef2eb', 12);
        }
        rb.prevSlope = slope;

        if (rb.airOffset < 0 || rb.airVy < 0) {
          rb.airVy += 1150 * dt;
          rb.airOffset += rb.airVy * dt;
          if (rb.airOffset >= 0) {
            rb.airOffset = 0;
            rb.airVy = 0;
            // Big whitewater splashdown after cascade drop!
            audio.playSfx('crate', { rate: 0.65, volume: 0.55 });
            effects.triggerShake(7, 0.2);
            effects.spawnBurst(this._sx(rb.x + rb.w * 0.65), this._sy(surfY + 18), '#ffffff', 22);
            effects.spawnBurst(this._sx(rb.x + rb.w * 0.65), this._sy(surfY + 18), '#5ce6df', 18);
          }
        }

        rb.y = surfY;
        rb.dy = (rb.y + rb.airOffset) - oldTop;

        // Expressive dynamic raft tilt (pitches down the steep rapids & tilts nose-up over cascade jumps!)
        const desiredTilt = rb.airOffset < -4 ? -0.10 : Math.min(0.26, slope * 0.85);
        rb.tilt += (desiredTilt - rb.tilt) * Math.min(1, dt * 8);

        // Roaring bow-spray roostertail & rushing whitewater foam!
        const sprayChance = slope > 0.08 ? 0.88 : 0.48;
        if (Math.random() < sprayChance) {
          effects.particles.push({
            x: this._sx(rb.x + rb.w - 14),
            y: this._sy(rb.y + rb.airOffset + 14),
            vx: -110 - Math.random() * 75,
            vy: -75 - Math.random() * 65,
            life: 0.34,
            maxLife: 0.34,
            size: slope > 0.08 ? 7 : 5,
            color: Math.random() < 0.65 ? '#ffffff' : '#6ef2eb',
            gravity: 170
          });
        }
        if (slope > 0.08 && Math.random() < 0.55) {
          effects.particles.push({
            x: this._sx(rb.x + 12),
            y: this._sy(rb.y + rb.airOffset + 20),
            vx: -145 - Math.random() * 60,
            vy: -40 - Math.random() * 45,
            life: 0.32,
            maxLife: 0.32,
            size: 6,
            color: '#c8fffc',
            gravity: 120
          });
        }

        const progress = (rb.x - rb.startX) / Math.max(1, rb.endX - rb.startX);

        // High-Intensity Overdrive Rapids Waves (swooping Red-Eyed Magpies & plunging Drop Bears!)
        if (progress < 0.86) {
          rb.waveTimer -= dt;
          if (rb.waveTimer <= 0) {
            rb.spawnedCount++;
            rb.waveTimer = Math.max(0.95, 1.38 - progress * 0.35);

            const spawnDropper = rb.spawnedCount % 2 === 0;
            if (spawnDropper) {
              const dropX = Math.round(rb.x + rb.w * (0.48 + ((rb.spawnedCount * 31) % 40) / 100) + 120);
              const topSpawnY = this._getTopCanopyBushY();
              this.enemies.push({
                kind: 'dropper',
                x: dropX,
                y: topSpawnY,
                baseY: topSpawnY,
                canopyY: topSpawnY,
                minX: rb.x,
                maxX: rb.x + rb.w,
                speed: 135,
                dir: -1,
                vy: 0,
                dropState: 'telegraph',
                telegraphTimer: 0.38,
                dropped: false,
                triggerDist: 999,
                phase: 0,
                defeated: false,
                fromAmbushZoneId: null,
                fromBargeId: rb.id,
                arenaLife: 0
              });
              audio.playSfx('rustle', { volume: 0.22 });
              effects.spawnBurst(this._sx(dropX), this._sy(topSpawnY + 12), '#7cb835', 10);
            } else {
              const flyY = rb.y - (78 + (rb.spawnedCount % 3) * 44);
              this.enemies.push({
                kind: 'glider',
                x: rb.x + rb.w + 320,
                y: flyY,
                baseY: flyY,
                canopyY: 82,
                minX: rb.x - 420,
                maxX: rb.x + rb.w + 380,
                speed: 225 + progress * 60,
                dir: -1,
                vy: 0,
                dropState: 'patrol',
                telegraphTimer: 0,
                dropped: true,
                triggerDist: 999,
                phase: 0,
                defeated: false,
                fromAmbushZoneId: null,
                fromBargeId: rb.id,
                arenaLife: 0
              });
            }
          }

          // Mid-rapids OVERDRIVE SURGE: Shield drop right on deck!
          if (!rb.alphaSpawned && progress >= 0.48) {
            rb.alphaSpawned = true;
            this.shields.push({
              x: rb.x + rb.w * 0.72,
              y: rb.y - 68,
              phase: 0,
              collected: false
            });
            audio.playSfx('roar', { volume: 0.34 });
            effects.showBanner('RAPIDS SURGE!', 'HOLD ON TIGHT!', 1.3);
          }
        }

        // Splash into Calm Lower Emerald Lagoon at East Creek Pier!
        if (rb.x >= rb.endX) {
          rb.state = 'arrived';
          rb.dx = 0;
          rb.dy = 0;
          rb.tilt = 0;
          rb.airOffset = 0;
          for (let j = 0; j < this.enemies.length; j++) {
            if (this.enemies[j].fromBargeId === rb.id) this.enemies[j].defeated = true;
          }
          this.coinsCollected += 10;
          this.grantShield(14);
          audio.playSfx('star');
          audio.playMusic(this.level.musicTrack || 'story');
          effects.triggerShake(8, 0.25);
          effects.spawnBurst(this._sx(rb.x + rb.w * 0.5), this._sy(rb.y - 40), '#ffd22b', 26);
          effects.spawnBurst(this._sx(rb.x + rb.w * 0.5), this._sy(rb.y - 40), '#6ef2eb', 22);
          effects.showBanner('RAPIDS CONQUERED!', '+10 COINS + SHIELD!', 2.0);
        }
      }
    }

    _bonkCrate(cr) {
      if (cr.used) {
        this.game.audio.playTone('ui');
        return;
      }
      cr.used = true;
      cr.bumpOffset = -14;
      const sx = this._sx(cr.x + cr.w / 2);
      const sy = this._sy(cr.y - 14);
      this.game.effects.triggerShake(4, 0.1);
      this.game.audio.playSfx('crate');

      if (cr.reward === 'shield') {
        this.grantShield(14);
        this.game.audio.playTone('shield');
        this.game.effects.spawnBurst(sx, sy, '#ffd22b', 18);
        this.game.effects.addPopup(sx, sy - 8, 'SHIELD!', '#ffd22b', 11);
      } else {
        const amt = cr.count || 5;
        this.coinsCollected += amt;
        this.game.audio.playSfx('coin');
        this.game.effects.spawnBurst(sx, sy, '#ffd22b', 14);
        this.game.effects.addPopup(sx, sy - 8, `+${amt} COINS!`, '#ffd22b', 11);
      }
    }

    _damagePlayer(fellInPit) {
      const p = this.player;
      if (!fellInPit && p.invulnTimer > 0) return;

      // Universal Vegemite Shield Safety Net: NO non-pit hazard can ever bypass an active shield!
      if (!fellInPit && p.shieldActive) {
        p.shieldActive = false;
        p.shieldTimer = 0;
        p.invulnTimer = 1.35;
        p.vy = -420;
        p.vx = -p.facing * 180;
        this.game.audio.playTone('shieldBreak');
        this.game.input.vibrate(85, 0.5);
        this.game.effects.triggerShake(8, 0.22);
        this.game.effects.triggerFlash('#ffd22b', 0.32);
        this.game.effects.spawnBurst(this._sx(p.x), this._sy(p.y - 44), '#ffd22b', 20);
        this.game.effects.addPopup(this._sx(p.x), this._sy(p.y - 82), 'SHIELD BLOCKED!', '#ffd22b', 12);
        return;
      }

      p.lives -= 1;
      this.stompChain = 0;
      p.vineChain = 0;
      p.onBarge = null;
      p.bargeCarry = null;
      if (p.onSwingVine) {
        p.onSwingVine.regrabCooldown = 0.45;
        p.onSwingVine = null;
      }
      if (p.onZipLine) {
        p.onZipLine.active = false;
        p.onZipLine = null;
        p.zipCooldown = 0.45;
      }
      this.game.audio.playSfx('roar', { volume: 0.5 });
      this.game.input.vibrate(140, 0.7);
      this.game.effects.triggerShake(10, 0.26);
      this.game.effects.triggerFlash('#ff3b3b', 0.4);

      if (p.lives <= 0) {
        if (this.callbacks.onPlayerDefeated) this.callbacks.onPlayerDefeated();
        return;
      }

      p.invulnTimer = 1.6;
      if (fellInPit) {
        p.x = this.respawnPos.x;
        p.y = this.respawnPos.y;
        p.vx = 0;
        p.vy = 0;
        for (let i = 0; i < this.stampedeZones.length; i++) {
          if (this.stampedeZones[i].state === 'active') {
            this.stampedeZones[i].state = 'idle';
            this.stampedeZones[i].chaserX = this.stampedeZones[i].startX - 240;
            this.game.audio.playMusic(this.level.musicTrack || 'story');
          }
        }
        if (this._getActiveRiverBarge()) {
          this._resetActiveRiverBarges();
          this.game.audio.playMusic(this.level.musicTrack || 'story');
        }
      } else {
        p.vy = -360;
        p.vx = -p.facing * 220;
      }
    }

    _getPlayerBox() {
      const p = this.player;
      const h = p.ducking ? 38 : 74;
      const w = p.ducking ? 62 : 34;
      return { x: p.x - w / 2, y: p.y - h, w, h };
    }

    _overlaps(a, b, pad) {
      return (
        a.x < b.x + b.w - pad &&
        a.x + a.w > b.x + pad &&
        a.y < b.y + b.h - pad &&
        a.y + a.h > b.y + pad
      );
    }

    /* =====================================================================
     * AAA STORY MODE RENDERER (0.80x Zoomed-Out Sightline + New Canopy Art!)
     * =================================================================== */

    render(ctx) {
      this.viewW = this.cfg.WIDTH / this.zoom;
      this.viewH = this.cfg.HEIGHT / this.zoom;
      const VW = this.viewW;
      const VH = this.viewH;
      const lv = this.level;
      const assets = this.game.assets;
      const camX = Math.round(this.cameraX);
      const stage = this.cfg.STAGES.find((s) => s.id === lv.stageId) || this.cfg.STAGES[0];

      ctx.save();
      ctx.scale(this.zoom, this.zoom);

      // 1. PANORAMIC PER-LEVEL BACKGROUND PARALLAX (aspect-preserving at ANY widescreen width — ZERO stretch!)
      const bgImg = assets.get(lv.bgKey || 'bgDay') || assets.get('bgDay');
      if (bgImg) {
        const natW = bgImg.naturalWidth || bgImg.width || 576;
        const natH = bgImg.naturalHeight || bgImg.height || 720;
        const aspect = natW / Math.max(1, natH);
        if (lv.isBillabong || lv.isRidge || lv.isHollow) {
          // True 16:9 widescreen panoramic pan across the entire stage — cover-scaled cleanly on ultra-wide phones!
          let drawH = VH;
          let drawW = Math.round(drawH * aspect);
          if (drawW < VW + 80) {
            drawW = Math.ceil(VW + 80);
            drawH = Math.ceil(drawW / Math.max(0.2, aspect));
          }
          const maxLevelScroll = Math.max(1, lv.worldWidth - VW);
          const scrollRatio = Math.max(0, Math.min(1, camX / maxLevelScroll));
          const panX = -Math.round(scrollRatio * Math.max(0, drawW - VW));
          const panY = -Math.round(Math.max(0, drawH - VH) * 0.5);
          ctx.save();
          ctx.drawImage(bgImg, panX, panY, drawW, drawH);
          ctx.fillStyle = lv.isHollow
            ? 'rgba(10, 14, 34, 0.20)'
            : lv.isRidge
            ? 'rgba(24, 10, 18, 0.16)'
            : 'rgba(10, 32, 34, 0.14)';
          ctx.fillRect(0, 0, VW, VH);
          ctx.restore();
        } else {
          // Aspect-preserving seamless mirror-tiled backdrop so wide landscape viewports NEVER stretch portrait sky art!
          const isForestFloor = !lv.isTreetop && (lv.bgKey || 'bgDay') === 'bgDay';
          const cropX = isForestFloor ? Math.round(natW * 0.14) : 0;
          const cropW = Math.max(1, natW - cropX);
          const tileAspect = isForestFloor ? cropW / Math.max(1, natH) : aspect;
          const tileW = Math.max(360, Math.round(VH * tileAspect));
          const parallaxX = camX * (lv.isTreetop ? 0.18 : 0.26);
          const firstTile = Math.floor(parallaxX / tileW);
          const offset = -(parallaxX % tileW);
          const tileCount = Math.ceil(VW / tileW) + 2;

          ctx.save();
          for (let t = 0; t < tileCount; t++) {
            const tileIndex = firstTile + t;
            const drawX = Math.round(offset + t * tileW);
            ctx.save();
            if (isForestFloor && tileIndex > 0) {
              // Draw cropped seamless eucalyptus trunks with ZERO repeated warning signs!
              if (tileIndex % 2 !== 0) {
                ctx.translate(drawX + tileW, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(bgImg, cropX, 0, cropW, natH, 0, 0, tileW, VH);
              } else {
                ctx.drawImage(bgImg, cropX, 0, cropW, natH, drawX, 0, tileW, VH);
              }
            } else if ((lv.isGorge || lv.isTreetop || tileIndex > 0) && tileIndex % 2 !== 0) {
              // Seamless horizontal mirror-tiling (zero vertical seam!)
              ctx.translate(drawX + tileW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bgImg, 0, 0, tileW, VH);
            } else {
              ctx.drawImage(bgImg, drawX, 0, tileW, VH);
            }
            ctx.restore();
          }
          if (!lv.isTreetop) {
            ctx.fillStyle = lv.isBonus ? 'rgba(42, 34, 6, 0.14)' : 'rgba(12, 26, 14, 0.18)';
            ctx.fillRect(0, 0, VW, VH);
          }
          ctx.restore();
        }
      } else {
        ctx.fillStyle = lv.isTreetop ? '#72bfe8' : '#203b22';
        ctx.fillRect(0, 0, VW, VH);
      }

      // 2. Warm Diagonal Sunbeams
      ctx.save();
      ctx.globalAlpha = lv.isTreetop ? 0.10 : 0.08;
      ctx.fillStyle = '#fff5b0';
      const rayShift = (camX * 0.35) % 260;
      for (let rx = -rayShift; rx < VW + 260; rx += 260) {
        ctx.beginPath();
        ctx.moveTo(rx + 45, 0);
        ctx.lineTo(rx + 125, 0);
        ctx.lineTo(rx - 35, lv.groundY);
        ctx.lineTo(rx - 105, lv.groundY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Lower Mist / Sunlit Treetop Valley Haze / Warm Outback Gorge Dust Glow / Turquoise Creek Shimmer
      const mistGrad = ctx.createLinearGradient(0, lv.groundY - 20, 0, VH);
      if (lv.isTreetop) {
        mistGrad.addColorStop(0, 'rgba(242, 248, 206, 0.0)');
        mistGrad.addColorStop(1, 'rgba(232, 244, 198, 0.72)');
      } else if (lv.isBillabong) {
        mistGrad.addColorStop(0, 'rgba(56, 196, 188, 0.0)');
        mistGrad.addColorStop(1, 'rgba(18, 96, 104, 0.65)');
      } else if (lv.isGorge) {
        mistGrad.addColorStop(0, 'rgba(235, 134, 66, 0.0)');
        mistGrad.addColorStop(1, 'rgba(92, 28, 12, 0.72)');
      } else {
        mistGrad.addColorStop(0, 'rgba(180, 224, 150, 0.0)');
        mistGrad.addColorStop(1, 'rgba(18, 38, 22, 0.76)');
      }
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, lv.groundY - 20, VW, VH - lv.groundY + 20);

      // 3B. Secret Sky -> Clouds -> Stratosphere -> Outer Space Atmospheric Transition (Level 1-3 Space Climb!)
      if (lv.secretSpacePortal && this.cameraY < -100) {
        const sf = Math.max(0, Math.min(1, (-this.cameraY - 100) / 1850));
        ctx.save();
        // Smooth sky overlay: golden cloud mist -> twilight indigo -> pitch starry outer space!
        const spGrad = ctx.createLinearGradient(0, 0, 0, VH);
        const topA = Math.min(1, sf * 1.25);
        spGrad.addColorStop(0, `rgba(6, 8, 24, ${topA.toFixed(3)})`);
        spGrad.addColorStop(0.55, `rgba(${Math.round(48 * (1 - sf) + 12 * sf)}, ${Math.round(24 * (1 - sf) + 16 * sf)}, ${Math.round(88 * (1 - sf) + 46 * sf)}, ${Math.min(0.98, sf * 1.15).toFixed(3)})`);
        spGrad.addColorStop(1, `rgba(${Math.round(180 * (1 - sf) + 20 * sf)}, ${Math.round(84 * (1 - sf) + 34 * sf)}, ${Math.round(110 * (1 - sf) + 84 * sf)}, ${Math.min(0.95, sf * 1.05).toFixed(3)})`);
        ctx.fillStyle = spGrad;
        ctx.fillRect(0, 0, VW, VH);

        // Twinkling pixel starfield fading in as you climb above the clouds!
        if (sf > 0.28) {
          const starA = Math.min(1, (sf - 0.28) / 0.5);
          for (let i = 0; i < 64; i++) {
            const sx = (i * 197 + 41) % VW;
            const sy = (i * 131 + 29) % (VH - 60);
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(this.animTime * (2.5 + (i % 4)) + i));
            ctx.globalAlpha = starA * tw;
            ctx.fillStyle = i % 5 === 0 ? '#ffd22b' : i % 3 === 0 ? '#7ef8ff' : '#ffffff';
            const sz = i % 7 === 0 ? 4 : 2;
            ctx.fillRect(sx, sy, sz, sz);
          }
          ctx.globalAlpha = 1;
        }

        // Glowing blue curve of Earth's horizon far below once you reach outer space!
        if (sf > 0.62) {
          const earthA = Math.min(1, (sf - 0.62) / 0.35);
          ctx.globalAlpha = earthA * 0.72;
          ctx.fillStyle = '#1d6ec4';
          ctx.beginPath();
          ctx.arc(VW * 0.5, VH + 520, 680, Math.PI * 1.15, Math.PI * 1.85);
          ctx.fill();
          ctx.strokeStyle = '#7ef8ff';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(VW * 0.5, VH + 520, 682, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      // ===================== CAMERA-TRANSLATED WORLD LAYER =====================
      ctx.save();
      ctx.translate(-camX, -Math.round(this.cameraY));

      // Drifting Sunset Pixel Cloud Banks framing the mid-sky climb in Level 1-3!
      if (lv.secretSpacePortal && this.cameraY < -120) {
        ctx.save();
        for (let c = 0; c < 10; c++) {
          const cx = 8420 + ((c * 137 + this.animTime * (14 + (c % 3) * 6)) % 820);
          const cy = -240 - c * 98;
          ctx.fillStyle = c < 5 ? 'rgba(255, 198, 152, 0.42)' : 'rgba(182, 164, 240, 0.32)';
          ctx.fillRect(Math.round(cx - 56), cy, 112, 20);
          ctx.fillRect(Math.round(cx - 34), cy - 14, 68, 16);
        }
        ctx.restore();
      }

      // Glowing Outer Space Warp Portal atop Platform #20!
      if (lv.secretSpacePortal) {
        const sp = lv.secretSpacePortal;
        ctx.save();
        const t = this.animTime;
        const pGrad = ctx.createRadialGradient(sp.x, sp.y, 10, sp.x, sp.y, 78);
        pGrad.addColorStop(0, 'rgba(255, 252, 224, 0.96)');
        pGrad.addColorStop(0.45, 'rgba(74, 242, 255, 0.62)');
        pGrad.addColorStop(0.8, 'rgba(168, 72, 255, 0.28)');
        pGrad.addColorStop(1, 'rgba(168, 72, 255, 0.0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 78, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 12; k++) {
          const a = t * 2.4 + (k / 12) * Math.PI * 2;
          const r = 42 + Math.sin(t * 5 + k) * 4;
          ctx.fillStyle = k % 2 === 0 ? '#ffd22b' : '#4af2ff';
          ctx.fillRect(Math.round(sp.x + Math.cos(a) * r - 5), Math.round(sp.y + Math.sin(a) * r - 5), 10, 10);
        }
        ctx.fillStyle = '#181038';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7ef8ff';
        ctx.lineWidth = 4;
        ctx.stroke();
        // Pixel star core
        this._drawPixelStar(ctx, sp.x, sp.y, 14, '#ffd22b', '#ff5cd6');
        ctx.restore();
      }

      // Rising Outback Thermal Wind Updrafts (Level 1-2!) & Geothermal Canyon Steam Geysers (Level 1-3!)
      for (let i = 0; i < this.updrafts.length; i++) {
        this._drawUpdraft(ctx, this.updrafts[i]);
      }
      for (let i = 0; i < this.geysers.length; i++) {
        this._drawGeyser(ctx, this.geysers[i]);
      }

      // Floating Golden Forest Dust Motes / Fireflies
      ctx.save();
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        if (f.x < camX - 30 || f.x > camX + VW + 30) continue;
        const fy = f.y + Math.sin(this.animTime * 2 + f.phase) * 16;
        ctx.globalAlpha = 0.28 + 0.5 * Math.abs(Math.sin(this.animTime * 1.8 + f.phase));
        ctx.fillStyle = lv.isBillabong ? '#a8fff6' : lv.isGorge ? '#ffd280' : '#fff394';
        ctx.fillRect(Math.round(f.x), Math.round(fy), f.size, f.size);
      }
      ctx.restore();

      // Solid Terrain Slabs: Level 1-2 Tree-Crowns, 1-3 Sandstone, 1-4 Creek Banks, 1-5 Ridge, 1-6 Moonlit Hollow, or Forest Floor!
      for (let i = 0; i < lv.solids.length; i++) {
        if (lv.isTreetop) this._drawTreetopIsland(ctx, lv.solids[i]);
        else if (lv.isHollow) this._drawHollowTerrain(ctx, lv.solids[i]);
        else if (lv.isRidge) this._drawRidgeTerrain(ctx, lv.solids[i]);
        else if (lv.isBillabong) this._drawBillabongTerrain(ctx, lv.solids[i]);
        else if (lv.isGorge) this._drawGorgeTerrain(ctx, lv.solids[i]);
        else this._drawTexturedTerrain(ctx, lv.solids[i]);
      }

      // Level 1-6 Moonlit Bramble Hollow Elements (Thorny Brambles, Pendulum Swinging Vines, Snakes & Secret Gum-Leaf Switch!)
      for (let i = 0; i < this.brambles.length; i++) {
        this._drawBramble(ctx, this.brambles[i]);
      }
      for (let i = 0; i < this.swingVines.length; i++) {
        this._drawSwingVine(ctx, this.swingVines[i]);
      }
      if (this.leafSwitch) {
        this._drawLeafSwitch(ctx, this.leafSwitch);
      }
      for (let i = 0; i < this.snakes.length; i++) {
        if (!this.snakes[i].defeated) this._drawSnake(ctx, this.snakes[i], assets);
      }

      // Level 1-5 Spring-Loaded Warning Sign Catapults & Twin Alpha Boss Arenas!
      for (let i = 0; i < this.signFlips.length; i++) {
        this._drawSignFlip(ctx, this.signFlips[i]);
      }
      for (let i = 0; i < this.bossArenas.length; i++) {
        this._drawBossArena(ctx, this.bossArenas[i], assets);
      }

      // Back Layer of Animated Turquoise Billabong Water (behind lily pads, crocs & barge so they sit IN the creek!)
      if (lv.waterY != null) {
        this._drawBillabongWaterBack(ctx, camX, VW, VH, lv.waterY);
      }

      // Billabong Crossing Floating Lily Pads, Pink Lotus Bounce-Pads, Saltwater Crocodiles & Overdrive River Barges!
      for (let i = 0; i < this.lilyPads.length; i++) {
        this._drawLilyPad(ctx, this.lilyPads[i]);
      }
      for (let i = 0; i < this.lotusPads.length; i++) {
        this._drawLotusPad(ctx, this.lotusPads[i]);
      }
      for (let i = 0; i < this.crocodiles.length; i++) {
        this._drawCrocodile(ctx, this.crocodiles[i], assets);
      }
      for (let i = 0; i < this.riverBarges.length; i++) {
        this._drawRiverBarge(ctx, this.riverBarges[i]);
      }
      for (let i = 0; i < this.rapidsLogs.length; i++) {
        this._drawRapidsLog(ctx, this.rapidsLogs[i]);
      }
      for (let i = 0; i < this.rapidsRocks.length; i++) {
        this._drawRapidsRock(ctx, this.rapidsRocks[i]);
      }
      for (let i = 0; i < this.platypuses.length; i++) {
        this._drawPlatypus(ctx, this.platypuses[i], assets);
      }

      // Dedicated Biome-Themed Wall-Jump Pillars (Gum Trunks, Sandstone Columns, Timber Shafts!)
      for (let i = 0; i < this.wallPillars.length; i++) {
        this._drawWallPillar(ctx, this.wallPillars[i]);
      }

      // Cracked Dash-Break Barriers + Flying Smash Debris!
      for (let i = 0; i < this.dashGates.length; i++) {
        if (!this.dashGates[i].broken) this._drawDashGate(ctx, this.dashGates[i]);
      }
      for (let i = 0; i < this.dashDebris.length; i++) {
        const d = this.dashDebris[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, d.life * 2));
        ctx.translate(Math.round(d.x), Math.round(d.y));
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
        ctx.strokeStyle = '#140e0a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size);
        ctx.restore();
      }

      // Glowing Mid-Air Dash Boost Rings!
      for (let i = 0; i < this.dashRings.length; i++) {
        this._drawDashRing(ctx, this.dashRings[i]);
      }

      // Hollow Log / Red-Rock Canyon Slide Tunnels
      for (let i = 0; i < this.tunnels.length; i++) {
        const t = this.tunnels[i];
        this._drawSlideTunnel(ctx, t, this._getSurfaceY(t.x + t.w / 2));
      }

      // Elevated Eucalyptus Branch Platforms
      for (let i = 0; i < lv.platforms.length; i++) {
        this._drawBranchPlatform(ctx, lv.platforms[i], false, 0);
      }

      // Moving Timber Rafts & Vertical Canopy Lifts
      for (let i = 0; i < this.movingPlatforms.length; i++) {
        const mp = this.movingPlatforms[i];
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        if (mp.axis === 'y') {
          ctx.fillRect(mp.x + mp.w / 2 - 2, mp.minY + 8, 4, mp.maxY - mp.minY + 4);
        } else {
          ctx.fillRect(mp.minX + 12, mp.y + 8, mp.maxX - mp.minX + mp.w - 24, 3);
        }
        this._drawBranchPlatform(ctx, mp, true, 0);
      }

      // Crumbling Mossy Branches
      for (let i = 0; i < this.crumblePlatforms.length; i++) {
        const cp = this.crumblePlatforms[i];
        if (cp.state === 'fallen' && cp.dropY > 260) continue;
        const shakeX = cp.state === 'shaking' ? (Math.random() - 0.5) * 6 : 0;
        ctx.save();
        ctx.globalAlpha = cp.state === 'fallen' ? Math.max(0, 1 - cp.dropY / 260) : 1;
        this._drawBranchPlatform(
          ctx,
          { x: cp.x + shakeX, y: cp.y + cp.dropY, w: cp.w, h: cp.h },
          false,
          cp.state === 'shaking' ? 1 : 0
        );
        ctx.restore();
      }

      // Mario-Style `?` Bush Supply Crates
      for (let i = 0; i < this.crates.length; i++) {
        this._drawCrate(ctx, this.crates[i]);
      }

      // Canyon Zip-Lines (Level 1-3!)
      for (let i = 0; i < this.zipLines.length; i++) {
        this._drawZipLine(ctx, this.zipLines[i]);
      }

      // Timed Moving Spiny Canyon Briar Gates (time your Launch Barrel blasts past them!)
      for (let i = 0; i < this.canyonGates.length; i++) {
        this._drawCanyonGate(ctx, this.canyonGates[i]);
      }

      // Outback Launch Barrels (Donkey Kong Country Barrel Cannons!)
      for (let i = 0; i < this.launchBarrels.length; i++) {
        this._drawLaunchBarrel(ctx, this.launchBarrels[i], assets);
      }

      // Rolling Canyon Boulder Chutes & Spinning Boulders!
      for (let i = 0; i < this.boulderSpawners.length; i++) {
        this._drawBoulderSpawner(ctx, this.boulderSpawners[i]);
      }
      this._drawRollingBoulders(ctx, assets);

      // Red Mushroom Springs
      const spImg = assets.get('runSpringPad');
      for (let i = 0; i < this.springs.length; i++) {
        const sp = this.springs[i];
        const squash = sp.squashTimer > 0 ? 0.72 : 1.0;
        const sh = Math.round(sp.h * squash);
        const sy = Math.round(sp.y + (sp.h - sh));
        if (spImg) ctx.drawImage(spImg, sp.x, sy, sp.w, sh);
      }

      // Climbable Giant Eucalyptus Tree Vines (Goal Vine draws above top canopy below!)
      for (let i = 0; i < this.climbVines.length; i++) {
        if (!this.climbVines[i].isGoalVine) {
          this._drawClimbVine(ctx, this.climbVines[i]);
        }
      }

      // Level 2 Golden Orb-Weaver Canopy Bounce Webs!
      const webImg = assets.get('runCanopyWeb');
      for (let i = 0; i < this.bounceWebs.length; i++) {
        const bw = this.bounceWebs[i];
        const flex = bw.squashTimer > 0 ? Math.sin(bw.squashTimer * 24) * 0.22 : 0;
        const bh = Math.round(bw.h * (1 + Math.max(0, flex)));
        const by = Math.round(bw.y + (bw.h - bh) * 0.35);
        if (webImg) {
          ctx.drawImage(webImg, bw.x, by, bw.w, bh);
        } else {
          ctx.fillStyle = '#ffe566';
          ctx.fillRect(bw.x, by, bw.w, bh);
        }
      }

      // Seamless In-Level Canopy Ambush Clearings (Archways & Growing Thorny Vine Gates!)
      for (let i = 0; i < this.ambushZones.length; i++) {
        this._drawAmbushZone(ctx, this.ambushZones[i]);
      }

      // Seamless In-Level Red-Dirt Bush Run Stampede Zones (Archways & Giant Chasing Boulder!)
      for (let i = 0; i < this.stampedeZones.length; i++) {
        this._drawStampedeZone(ctx, this.stampedeZones[i], assets);
      }

      // Classic Drop-Style & Bush Run Stampede Segment Archways!
      for (let i = 0; i < this.segments.length; i++) {
        this._drawSegmentGate(ctx, this.segments[i]);
      }

      // Level 3 Interactive Chill Campfire Drop Bear Koalas!
      for (let i = 0; i < this.chillCamps.length; i++) {
        this._drawChillCamp(ctx, this.chillCamps[i], assets);
      }

      // Friendly Secret-Grove Dancing Koalas (NOT Drop Bears — 100% friendly dance party!)
      for (let i = 0; i < this.dancingKoalas.length; i++) {
        this._drawDancingKoala(ctx, this.dancingKoalas[i], assets);
      }

      // Outback Checkpoint Flagposts (Mid-Level & Summit Island!)
      if (lv.checkpointX) {
        this._drawCheckpoint(
          ctx,
          lv.checkpointX,
          this._getSurfaceY(lv.checkpointX),
          this.checkpointReached,
          this.checkpointHoist
        );
      }
      if (lv.summitCheckpointX) {
        this._drawCheckpoint(
          ctx,
          lv.summitCheckpointX,
          this._getSurfaceY(lv.summitCheckpointX),
          this.summitCheckpointReached,
          this.summitCheckpointHoist
        );
      }

      // Physical Level Entry & Exit Bridges (e.g., 1-3 Waterfall Diving Pier -> 1-4 Red-Dirt Waterfall Wall -> 1-5 Ridge Bridge!)
      if (lv.entryTransition) {
        this._drawEntrySetPiece(ctx, lv.entryTransition);
      }

      // Level 2 Summit Lookout Pier & Slung Outback Hammock Launch!
      if (lv.hammockLaunch) {
        this._drawHammockLaunch(ctx, lv.hammockLaunch, assets);
      }

      // Physical Level Exit Transition Set-Piece OR Standard Outback Campfire Goalpost!
      if (!lv.goalViaVine && !lv.goalViaHammock) {
        const goalY = lv.goalY != null ? lv.goalY : this._getSurfaceY(lv.goalX);
        if (lv.exitTransition) {
          this._drawExitSetPiece(ctx, lv.exitTransition, lv.goalX, goalY);
        } else {
          this._drawCampfireGoal(ctx, lv.goalX, goalY);
        }
      }

      // Spinning Gum Coins
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        if (c.collected) continue;
        const cy = Math.round(c.y + Math.sin(c.phase) * 4);
        const coinImg = assets.getAnimFrame('coinSpin', this.animTime + i * 0.14, 8, 'runCoinGum');
        if (coinImg) ctx.drawImage(coinImg, c.x - 15, cy - 15, 30, 30);
      }

      // 3 Collectible Gum Stars
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        if (st.collected) continue;
        const sy = Math.round(st.y + Math.sin(st.phase) * 6);
        this._drawPixelStar(ctx, st.x, sy, 20, '#ffd22b', '#ff8c1a');
      }

      // Vegemite Shields
      for (let i = 0; i < this.shields.length; i++) {
        const sh = this.shields[i];
        if (sh.collected) continue;
        const sy = Math.round(sh.y + Math.sin(sh.phase) * 5);
        ctx.fillStyle = 'rgba(255, 210, 43, 0.25)';
        ctx.beginPath();
        ctx.arc(sh.x, sy, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sh.x - 12, sy - 15, 24, 30);
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(sh.x - 9, sy - 9, 18, 20);
        ctx.fillStyle = '#e52521';
        ctx.fillRect(sh.x - 8, sy - 3, 16, 9);
      }

      // Dynamic Coiling & Leaping Spiny Echidnas
      for (let i = 0; i < this.echidnas.length; i++) {
        const ec = this.echidnas[i];
        if (ec.defeated) continue;
        const baseG = ec.surfY || lv.groundY;
        const alt = Math.max(0, baseG - (ec.y + ec.h));
        const sc = Math.max(0.32, 1 - alt / 160);
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(ec.x + ec.w / 2, baseG + 3, 24 * sc, 6 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(ec.x + ec.w / 2, ec.y + ec.h / 2);
        if (ec.state === 'leap') {
          ctx.rotate(ec.rot);
          const rollSpr = assets.getAnimFrame('echidnaRoll', this.animTime, 12, 'runEchidnaRoll1');
          if (rollSpr) ctx.drawImage(rollSpr, -27, -27, 54, 54);
        } else {
          if (ec.dir > 0) ctx.scale(-1, 1);
          if (ec.state === 'coil') ctx.scale(1.18, 0.80);
          const coilSpr = assets.get('runEchidnaCoil') || assets.get('runEchidnaRoll1');
          if (coilSpr) ctx.drawImage(coilSpr, -28, -22, 56, 44);
        }
        ctx.restore();
      }

      // Squashed Koala Decals
      const squashImg = assets.get('runBearSquashed');
      for (let i = 0; i < this.squashedBears.length; i++) {
        const sb = this.squashedBears[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, sb.timer * 2.2);
        if (squashImg) ctx.drawImage(squashImg, Math.round(sb.x - 42), Math.round(sb.y - 38), 84, 40);
        ctx.restore();
      }

      // Slide-Launched Tumbling Bears & Belly-Bonked Echidnas!
      const bearFallSpr = assets.get('runBearDrop1') || assets.get('bear');
      for (let i = 0; i < this.launchedBears.length; i++) {
        const lb = this.launchedBears[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, lb.timer * 2);
        ctx.translate(Math.round(lb.x), Math.round(lb.y));
        ctx.rotate(lb.rot);
        if (bearFallSpr) ctx.drawImage(bearFallSpr, -30, -43, 60, 86);
        ctx.restore();
      }
      const echFallSpr = assets.get('runEchidnaRoll1') || assets.get('runEchidnaCoil');
      for (let i = 0; i < this.launchedEchidnas.length; i++) {
        const le = this.launchedEchidnas[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, le.timer * 2);
        ctx.translate(Math.round(le.x), Math.round(le.y));
        ctx.rotate(le.rot);
        if (echFallSpr) ctx.drawImage(echFallSpr, -28, -28, 56, 56);
        ctx.restore();
      }

      // Live Drop Bear Enemies (Refined Prowlers, Winged Gliders & Sky-Diving Droppers!)
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.defeated) continue;
        if (e.kind === 'dropper' || e.kind === 'ambush') {
          const landY = this._getSurfaceY(e.x);
          if (e.dropState === 'falling') {
            const alt = Math.max(0, landY - e.y);
            const sc = Math.max(0.28, 1 - alt / 600);
            ctx.fillStyle = 'rgba(0,0,0,0.40)';
            ctx.beginPath();
            ctx.ellipse(e.x, landY + 3, 32 * sc, 7 * sc, 0, 0, Math.PI * 2);
            ctx.fill();

            const dive = assets.getAnimFrame('runnerDropBear', this.animTime, 10, 'bear');
            if (e.fromAmbushZoneId) {
              const bd = assets.get('backdrop');
              if (bd) {
                ctx.save();
                ctx.globalAlpha = 0.72;
                ctx.drawImage(bd, Math.round(e.x - 42), Math.round(e.y - 86 + (Math.random() - 0.5) * 4), 84, 84);
                ctx.restore();
              }
            }
            if (dive) ctx.drawImage(dive, Math.round(e.x - 33), Math.round(e.y - 90), 66, 95);
          } else if (e.dropState === 'patrol') {
            const walk = assets.getAnimFrame('runnerWalkBear', this.animTime, 9, 'runBearWalk1');
            ctx.save();
            ctx.translate(Math.round(e.x), Math.round(e.y - 36));
            if (e.dir > 0) ctx.scale(-1, 1);
            if (walk) ctx.drawImage(walk, -38, -38, 76, 76);
            ctx.restore();
          }
          // Note: Perched & Telegraph canopy bushes are rendered in the Top Canopy Frieze layer below!
        } else if (e.kind === 'patrol') {
          const walk = assets.getAnimFrame('runnerWalkBear', this.animTime, 8, 'runBearWalk1');
          ctx.save();
          ctx.translate(Math.round(e.x), Math.round(e.y - 36));
          if (e.dir > 0) ctx.scale(-1, 1);
          if (walk) ctx.drawImage(walk, -38, -38, 76, 76);
          ctx.restore();
        } else {
          const fly = assets.getAnimFrame('runnerFlyBear', this.animTime, 10, 'runBearFly2');
          ctx.save();
          ctx.translate(Math.round(e.x), Math.round(e.y));
          if (e.dir > 0) ctx.scale(-1, 1);
          if (fly) ctx.drawImage(fly, -56, -42, 112, 84);
          ctx.restore();
        }
      }

      // Player Character (hidden while tucked inside a Launch Barrel; draws Hammock Glide during hammock_drop!)
      if (this.hammockLaunchAnim) {
        this._drawHammockLaunchAnim(ctx, assets);
      } else if (this.entryAnim && this.entryAnim.type === 'hammock_drop') {
        const hSpr = assets.getAnimFrame('hammockGlide', this.animTime, 6, 'runHammockGlide1');
        if (hSpr) {
          ctx.save();
          ctx.translate(Math.round(this.player.x), Math.round(this.player.y - 52));
          ctx.rotate(Math.sin(this.animTime * 6) * 0.1);
          ctx.drawImage(hSpr, -64, -64, 128, 128);
          ctx.restore();
        } else {
          this._drawPlayer(ctx, assets);
        }
      } else if (!this.player.inBarrel) {
        this._drawPlayer(ctx, assets);
      }

      // Shimmering Animated Turquoise Billabong Water Foreground Surface (Level 1-4!)
      if (lv.waterY != null) {
        this._drawBillabongWater(ctx, camX, VW, VH, lv.waterY);
      }

      // TOP-OF-SCREEN EUCALYPTUS CANOPY FRIEZE + DECOY BUSHES + REAL DROP BEAR BUSHES!
      // Always anchored flush to the very top of the canvas (modeled after Level 1) — ZERO floating bushes!
      if (lv.hasTopCanopy) {
        this._drawTopCanopyLayer(ctx, camX, VW, true);
      } else {
        // Even in open-sky stages (e.g. 1-4 Rapids), any active top-dropping bear hangs cleanly from the top edge!
        this._drawTopCanopyLayer(ctx, camX, VW, false);
      }

      // Draw Goal Vines piercing straight UP above the top canopy + Player when climbing high!
      for (let i = 0; i < this.climbVines.length; i++) {
        if (this.climbVines[i].isGoalVine) {
          this._drawClimbVine(ctx, this.climbVines[i]);
        }
      }
      if (this.player.climbing && this.player.y < 180) {
        this._drawPlayer(ctx, assets);
      }

      ctx.restore(); // end camera translate
      ctx.restore(); // end 0.80x zoom scale

      // ===================== 1.0x SCREEN-SPACE OVERLAYS & HUD =====================
      this.game.effects.drawAmbient(ctx, stage);
      this.game.effects.drawForeground(ctx);
      this._drawHud(ctx);
    }

    _getTopCanopyY() {
      // Exact world Y corresponding to screenY = 0 (the highest top edge of the canvas!)
      return this.cameraY;
    }

    _getTopCanopyBushY() {
      // Exact Level-1 bush rim anchor (82px below the top edge of the canvas!)
      return this._getTopCanopyY() + 82;
    }

    /**
     * Lush Top-of-Screen Eucalyptus Canopy Foliage (modeled after Level 1):
     * ALWAYS starts flush at the very top edge of the canvas (`topY = this.cameraY`)
     * with ZERO gap above, draping organically down 84px with Decoy & Real Drop Bear bushes.
     */
    _drawTopCanopyLayer(ctx, camX, viewW, drawFullFrieze) {
      const topY = this._getTopCanopyY();
      const bushY = topY + 82;

      // On open-sky stages without a full canopy frieze, only render if a perched/telegraphing dropper is visible
      if (!drawFullFrieze) {
        let hasActiveDropper = false;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (
            !e.defeated &&
            (e.kind === 'dropper' || e.kind === 'ambush') &&
            (e.dropState === 'perched' || e.dropState === 'telegraph') &&
            e.x >= camX - 100 &&
            e.x <= camX + viewW + 100
          ) {
            hasActiveDropper = true;
            break;
          }
        }
        if (!hasActiveDropper) return;
      }

      ctx.save();
      const moonlit = !!this.level.isHollow;

      if (drawFullFrieze) {
        // Solid deep-canopy crown extending above the top canvas edge so camera shake NEVER reveals a gap!
        ctx.fillStyle = moonlit ? '#0d1528' : '#163310';
        ctx.fillRect(camX - 40, topY - 80, viewW + 80, 148);

        const startTile = Math.floor((camX - 140) / 140) * 140;
        for (let bx = startTile; bx < camX + viewW + 160; bx += 140) {
          ctx.fillStyle = moonlit ? '#15243b' : '#1f4716';
          ctx.fillRect(bx, topY, 146, 84);
          ctx.fillStyle = moonlit ? '#1c3c48' : '#336b20';
          ctx.fillRect(bx + 8, topY + 18, 124, 68);
          ctx.fillStyle = moonlit ? '#2e6b68' : '#53942c';
          ctx.fillRect(bx + 22, topY + 46, 84, 34);
          // Organic hanging leaf sprigs along lower canopy rim
          ctx.fillStyle = moonlit ? '#193542' : '#2d5c1c';
          ctx.fillRect(bx + 18, topY + 82, 22, 14);
          ctx.fillRect(bx + 88, topY + 82, 24, 16);
          ctx.fillStyle = moonlit ? '#42a88e' : '#53942c';
          ctx.fillRect(bx + 54, topY + 78, 18, 12);
        }

        // 1. Distraction DECOY Canopy Bushes (fused directly into the top canopy rim — never floating!)
        for (let i = 0; i < this.decoyBushes.length; i++) {
          const db = this.decoyBushes[i];
          if (db.x < camX - 90 || db.x > camX + viewW + 90) continue;
          const shake =
            db.shakeTimer > 0
              ? Math.sin(this.animTime * 44) * 5
              : Math.sin(this.animTime * 2.4 + db.seed) * 1.2;
          this._drawHangingBushCluster(ctx, Math.round(db.x + shake), bushY, false, false, topY);
        }
      }

      // 2. Real Top-Canopy DROP BEAR Bushes (always hanging seamlessly from the very top of the canvas!)
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.defeated) continue;
        if (e.kind !== 'dropper' && e.kind !== 'ambush') continue;
        if (e.dropState !== 'perched' && e.dropState !== 'telegraph') continue;
        if (e.x < camX - 100 || e.x > camX + viewW + 100) continue;

        const isTel = e.dropState === 'telegraph';
        const shake = isTel ? Math.sin(this.animTime * 52) * 7 : Math.sin(this.animTime * 2.6 + i) * 1.3;

        // Growing drop shadow on ground directly below when telegraphing!
        if (isTel) {
          const barge = e.fromBargeId ? this.riverBarges.find((b) => b.id === e.fromBargeId) : null;
          const landY = barge && barge.state === 'active' ? barge.y + barge.airOffset : this._getSurfaceY(e.x);
          ctx.fillStyle = 'rgba(20, 10, 8, 0.36)';
          ctx.beginPath();
          ctx.ellipse(e.x, landY + 3, 28, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        const nearEyes = isTel || Math.abs(this.player.x - e.x) < e.triggerDist + 110;
        this._drawHangingBushCluster(ctx, Math.round(e.x + shake), bushY, nearEyes, isTel, topY);
      }
      ctx.restore();
    }

    _drawHangingBushCluster(ctx, cx, cy, showEyes, showBang, topY) {
      const moonlit = !!this.level.isHollow;
      const crownTop = (topY != null ? topY : cy - 82) - 40;
      const crownH = Math.max(24, cy - crownTop);

      // Upper canopy crown anchoring the bush flush to the very top edge of the canvas (ZERO floating gap!)
      ctx.fillStyle = moonlit ? '#0d1528' : '#163310';
      ctx.fillRect(cx - 66, crownTop, 132, crownH);
      ctx.fillStyle = moonlit ? '#15243b' : '#1f4716';
      ctx.fillRect(cx - 58, crownTop + 26, 116, Math.max(18, crownH - 22));

      // Dense rounded hanging eucalyptus bush clump modeled after Level 1
      ctx.fillStyle = moonlit ? '#0e192e' : '#183612';
      ctx.fillRect(cx - 56, cy - 26, 112, 42);
      ctx.fillStyle = moonlit ? '#193545' : '#2d5c1c';
      ctx.fillRect(cx - 50, cy - 22, 100, 38);
      ctx.fillStyle = moonlit ? '#265c5e' : '#4c8a28';
      ctx.fillRect(cx - 42, cy - 18, 84, 30);
      ctx.fillStyle = moonlit ? '#4ec9a4' : '#79bf36';
      ctx.fillRect(cx - 30, cy - 14, 60, 14);
      // Leaf scallops along bottom edge of bush
      ctx.fillStyle = moonlit ? '#193545' : '#2d5c1c';
      ctx.fillRect(cx - 38, cy + 14, 22, 10);
      ctx.fillRect(cx - 10, cy + 16, 22, 12);
      ctx.fillRect(cx + 18, cy + 14, 20, 10);

      if (showEyes) {
        const blink = showBang || Math.floor(this.animTime * 4) % 9 !== 0;
        if (blink) {
          ctx.fillStyle = '#ff2929';
          ctx.fillRect(cx - 14, cy - 2, 8, 7);
          ctx.fillRect(cx + 6, cy - 2, 8, 7);
          ctx.fillStyle = '#ffe04d';
          ctx.fillRect(cx - 11, cy - 1, 3, 3);
          ctx.fillRect(cx + 9, cy - 1, 3, 3);
        }
      }
      if (showBang) {
        ctx.fillStyle = '#ffd22b';
        ctx.font = '18px "PressStart2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', cx, cy + 44);
      }
    }

    _drawZipLine(ctx, zl) {
      ctx.save();
      // Anchor timber mine-posts at start & end of cable
      for (const pt of [
        { x: zl.x1, y: zl.y1 },
        { x: zl.x2, y: zl.y2 }
      ]) {
        ctx.fillStyle = '#2d1609';
        ctx.fillRect(pt.x - 8, pt.y - 14, 16, 86);
        ctx.fillStyle = '#6b3b1e';
        ctx.fillRect(pt.x - 5, pt.y - 12, 10, 82);
        ctx.fillStyle = '#995c34';
        ctx.fillRect(pt.x - 3, pt.y - 10, 4, 78);
        // Iron anchor ring
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(pt.x - 6, pt.y - 6, 12, 12);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(pt.x - 6, pt.y - 6, 12, 12);
      }

      // Taut dark steel cable + bright sunlight highlight wire
      ctx.strokeStyle = '#1b1816';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(zl.x1, zl.y1);
      ctx.lineTo(zl.x2, zl.y2);
      ctx.stroke();

      ctx.strokeStyle = '#d4c8b4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(zl.x1, zl.y1 - 1);
      ctx.lineTo(zl.x2, zl.y2 - 1);
      ctx.stroke();

      // Golden brass trolley pulley + hanging grip bar!
      const px = zl.x1 + (zl.x2 - zl.x1) * zl.t;
      const py = zl.y1 + (zl.y2 - zl.y1) * zl.t;
      ctx.fillStyle = '#1b1108';
      ctx.fillRect(Math.round(px - 11), Math.round(py - 9), 22, 18);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(Math.round(px - 8), Math.round(py - 6), 16, 12);
      ctx.fillStyle = '#5c361d';
      ctx.fillRect(Math.round(px - 2), Math.round(py + 6), 4, 16);
      ctx.fillStyle = '#e0a238';
      ctx.fillRect(Math.round(px - 14), Math.round(py + 18), 28, 7);
      ctx.strokeStyle = '#1b1108';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(px - 14), Math.round(py + 18), 28, 7);
      ctx.restore();
    }

    _drawLaunchBarrel(ctx, b, assets) {
      ctx.save();
      const bobY = b.bobAmp ? Math.sin(this.animTime * 3.0 + b.x * 0.01) * b.bobAmp : 0;
      const recoil = b.recoil || 0;
      const bx = Math.round(b.x - Math.sin(b.curAngle) * recoil);
      const by = Math.round(b.y + bobY + Math.cos(b.curAngle) * recoil);
      const isOccupied = this.player.inBarrel === b;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 8);

      // Live Long-Range Curved Ballistic Trajectory Preview (plots exact grav=620 super-cannon arc & flashes RED when a Swinging Pendulum crosses!)
      const vxPrev = Math.sin(b.curAngle) * b.power;
      const vyPrev = -Math.cos(b.curAngle) * b.power;
      const dotCount = isOccupied ? 12 : 5;
      let pathBlocked = false;
      for (let d = 1; d <= dotCount; d++) {
        const dtStep = d * (isOccupied ? 0.095 : 0.072);
        const px = bx + Math.sin(b.curAngle) * 32 + vxPrev * dtStep;
        const py = by - Math.cos(b.curAngle) * 32 + vyPrev * dtStep + 0.5 * 620 * dtStep * dtStep;
        for (let g = 0; g < this.canyonGates.length; g++) {
          const cg = this.canyonGates[g];
          if (Math.hypot(px - cg.headX, py - cg.headY) < cg.radius + 20) {
            pathBlocked = true;
            break;
          }
        }
        const rad = isOccupied ? Math.max(2.6, 7.2 - d * 0.36) : Math.max(2.4, 5.0 - d * 0.45);
        ctx.fillStyle = pathBlocked
          ? `rgba(255, 72, 48, ${(0.94 - d * 0.055).toFixed(2)})`
          : isOccupied
          ? `rgba(255, 228, 74, ${(0.96 - d * 0.055).toFixed(2)})`
          : `rgba(255, 210, 80, ${(0.58 - d * 0.08).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding Cannonball Blast Shockwave Rings!
      for (let s = 0; s < this.barrelShockwaves.length; s++) {
        const sw = this.barrelShockwaves[s];
        ctx.strokeStyle = `rgba(255, 224, 88, ${Math.max(0, sw.alpha).toFixed(2)})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isOccupied) {
        ctx.fillStyle = `rgba(255, 210, 43, ${(0.26 + pulse * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 52, 0, Math.PI * 2);
        ctx.fill();
      }

      const sq = b.squashTimer > 0 ? 1.24 : isOccupied ? 1.07 + pulse * 0.05 : 1.0;
      ctx.translate(bx, by);
      ctx.rotate(b.curAngle);
      ctx.scale(sq, 2 - sq);

      const spr = assets.get('runLaunchBarrel');
      if (spr) {
        ctx.drawImage(spr, -40, -44, 80, 88);
      } else {
        ctx.fillStyle = '#8c4c24';
        ctx.fillRect(-30, -36, 60, 72);
      }
      ctx.restore();

      if (isOccupied && !b.autoFire) {
        ctx.save();
        ctx.fillStyle = pathBlocked ? '#ff5938' : '#ffd22b';
        ctx.fillRect(bx - 54, by - 80, 108, 22);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 54, by - 80, 108, 22);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = pathBlocked ? '#ffffff' : '#1b1108';
        ctx.fillText(pathBlocked ? 'WAIT...' : 'BLAST! ▲', bx, by - 68);
        ctx.restore();
      }
    }

    _drawCanyonGate(ctx, cg) {
      ctx.save();
      const px = Math.round(cg.pivotX);
      const py = Math.round(cg.pivotY);
      const hx = Math.round(cg.headX);
      const hy = Math.round(cg.headY);
      const r = cg.radius;
      const isCreek = cg.style === 'creek';
      const isHollow = cg.style === 'hollow';

      // Subtle dashed pendulum sweep arc so players immediately read the exact timing window!
      ctx.strokeStyle = isHollow
        ? 'rgba(110, 245, 184, 0.22)'
        : isCreek
        ? 'rgba(128, 240, 232, 0.24)'
        : 'rgba(255, 206, 120, 0.24)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(px, py, cg.length, Math.PI * 0.5 - cg.maxAngle, Math.PI * 0.5 + cg.maxAngle);
      ctx.stroke();
      ctx.setLineDash([]);

      // Heavy overhead timber/iron mount bracket at pivot!
      ctx.fillStyle = '#1e1008';
      ctx.fillRect(px - 22, py - 12, 44, 22);
      ctx.fillStyle = isHollow ? '#2e4c56' : isCreek ? '#4a3622' : '#734424';
      ctx.fillRect(px - 18, py - 8, 36, 14);
      ctx.fillStyle = '#ffd22b';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      // Taut Heavy Chain Links (Canyon) or Thick Braided Bush Rope (Creek/Hollow)!
      const steps = Math.max(8, Math.floor(cg.length / 22));
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const lx = px + (hx - px) * t;
        const ly = py + (hy - py) * t;
        if (isCreek || isHollow) {
          ctx.fillStyle = isHollow ? '#162c28' : '#3a2412';
          ctx.beginPath();
          ctx.arc(lx, ly, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isHollow ? '#4fd19b' : '#855830';
          ctx.beginPath();
          ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(-cg.angle);
          ctx.fillStyle = '#1c1008';
          ctx.fillRect(-5, -8, 10, 16);
          ctx.fillStyle = s % 2 === 0 ? '#8c7d70' : '#5e5249';
          ctx.fillRect(-3, -6, 6, 12);
          ctx.restore();
        }
      }

      // Rotating Giant Outback Wrecking Head at (hx, hy)!
      ctx.translate(hx, hy);
      ctx.rotate(-cg.angle);

      // Outer danger ring aura
      ctx.fillStyle = isHollow
        ? 'rgba(224, 72, 184, 0.22)'
        : isCreek
        ? 'rgba(255, 210, 64, 0.20)'
        : 'rgba(255, 92, 32, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.fill();

      // 8 Forged Warning Spikes / Thorns radiating around the wrecking head!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = '#1b0c06';
        ctx.beginPath();
        ctx.moveTo(-7, -r + 4);
        ctx.lineTo(0, -r - 12);
        ctx.lineTo(7, -r + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isHollow ? '#e048b8' : isCreek ? '#ffd22b' : '#ff6b2b';
        ctx.beginPath();
        ctx.moveTo(-4, -r + 2);
        ctx.lineTo(0, -r - 8);
        ctx.lineTo(4, -r + 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Core Wrecking Body (Biome-Themed!)
      ctx.fillStyle = '#1c0c06';
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.fill();

      if (isHollow) {
        // Moonlit Bramble-Bound Timber Ram
        ctx.fillStyle = '#2c2246';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#483873';
        ctx.beginPath();
        ctx.arc(-6, -6, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#62e0b4';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isCreek) {
        // Mossy Eucalyptus River Wrecking-Log
        ctx.fillStyle = '#5c3416';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c99352';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#875325';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
        ctx.stroke();
        // Lush green creek moss cap
        ctx.fillStyle = '#4aa844';
        ctx.beginPath();
        ctx.arc(0, -r * 0.42, r * 0.45, Math.PI, Math.PI * 2);
        ctx.fill();
      } else {
        // Iron-Banded Terracotta Outback Wrecking-Boulder!
        ctx.fillStyle = '#8c3318';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c45224';
        ctx.beginPath();
        ctx.arc(-7, -7, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        // Forged riveted iron cross-straps
        ctx.fillStyle = '#3b3330';
        ctx.fillRect(-r, -6, r * 2, 12);
        ctx.fillRect(-6, -r, 12, r * 2);
        ctx.fillStyle = '#ffd22b';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawBoulderSpawner(ctx, bs) {
      ctx.save();
      const x = Math.round(bs.x);
      const y = Math.round(bs.y);
      // Cracked sandstone boulder chute cave mouth
      ctx.fillStyle = '#300f06';
      ctx.fillRect(x - 36, y - 82, 72, 82);
      ctx.fillStyle = '#6b2410';
      ctx.fillRect(x - 32, y - 78, 64, 78);
      ctx.fillStyle = '#1c0804';
      ctx.fillRect(x - 22, y - 62, 44, 62);
      if (bs.telegraphTimer > 0) {
        const blink = Math.floor(this.animTime * 18) % 2 === 0;
        if (blink) {
          ctx.fillStyle = '#ff3814';
          ctx.beginPath();
          ctx.arc(x, y - 96, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '14px "PressStart2P", monospace';
          ctx.fillStyle = '#ffffff';
          ctx.fillText('!', x, y - 95);
        }
      }
      ctx.restore();
    }

    _drawRollingBoulders(ctx, assets) {
      const spr = assets.get('runCanyonBoulder');
      for (let i = 0; i < this.rollingBoulders.length; i++) {
        const rb = this.rollingBoulders[i];
        const half = rb.size / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(28, 10, 4, 0.42)';
        ctx.beginPath();
        ctx.ellipse(rb.x, rb.y + half + 2, half * 0.78, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(Math.round(rb.x), Math.round(rb.y));
        ctx.rotate(rb.rot);
        if (spr) {
          ctx.drawImage(spr, -half, -half, rb.size, rb.size);
        } else {
          ctx.fillStyle = '#b84c26';
          ctx.beginPath();
          ctx.arc(0, 0, half, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawGeyser(ctx, g) {
      ctx.save();
      const cx = g.x + g.w / 2;
      const shakeX = g.state === 'telegraph' ? Math.sin(this.animTime * 54) * 3 : 0;

      // Cracked Red-Rock Geothermal Vent Mound
      ctx.fillStyle = '#3d150a';
      ctx.fillRect(g.x - 6 + shakeX, g.y - 16, g.w + 12, 18);
      ctx.fillStyle = '#7a2b14';
      ctx.fillRect(g.x - 2 + shakeX, g.y - 14, g.w + 4, 14);
      ctx.fillStyle = '#b54622';
      ctx.fillRect(g.x + 6 + shakeX, g.y - 18, g.w - 12, 8);
      // Glowing geothermal fissure slot
      ctx.fillStyle = g.state === 'idle' ? '#240b05' : g.state === 'telegraph' ? '#ff942b' : '#fff2b0';
      ctx.fillRect(g.x + 12 + shakeX, g.y - 15, g.w - 24, 5);

      if (g.state === 'telegraph') {
        // Sizzling warning steam puffs & bubbling pebbles!
        for (let k = 0; k < 4; k++) {
          const py = g.y - 22 - ((this.animTime * 110 + k * 24) % 44);
          const px = cx + Math.sin(this.animTime * 14 + k * 2) * (g.w * 0.28);
          ctx.fillStyle = 'rgba(255, 224, 168, 0.72)';
          ctx.fillRect(Math.round(px - 5), Math.round(py - 5), 10, 10);
        }
      } else if (g.state === 'erupt' && g.eruptRatio > 0.05) {
        const curH = Math.round(g.h * g.eruptRatio);
        const topY = g.y - curH;
        const grad = ctx.createLinearGradient(0, g.y, 0, topY);
        grad.addColorStop(0, 'rgba(255, 240, 198, 0.72)');
        grad.addColorStop(0.65, 'rgba(255, 248, 226, 0.42)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
        ctx.fillStyle = grad;
        ctx.fillRect(g.x + 4, topY, g.w - 8, curH);

        // Rising bright pixel steam streaks & billowing cap clouds!
        for (let s = 0; s < 5; s++) {
          const rx = g.x + 10 + (s * (g.w - 20)) / 4;
          const travel = (this.animTime * (360 + s * 38) + s * 95) % Math.max(24, curH);
          const ry = g.y - travel;
          ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
          ctx.fillRect(Math.round(rx + Math.sin(this.animTime * 9 + s) * 5), Math.round(ry), 6, 32);
        }
        // Billowing pixelated top cap of the steam plume
        ctx.fillStyle = 'rgba(255, 250, 236, 0.82)';
        ctx.fillRect(g.x - 4, topY - 4, g.w + 8, 14);
        ctx.fillRect(g.x + 6, topY - 12, g.w - 12, 10);
      }
      ctx.restore();
    }

    _drawChillCamp(ctx, camp, assets) {
      ctx.save();
      const cx = Math.round(camp.x);
      const cy = Math.round(camp.y);
      const flicker = Math.sin(this.animTime * 16);

      // 1. Warm Outback Campfire Glow Halo illuminating the canyon campsite!
      const glowR = 115 + flicker * 8;
      const glow = ctx.createRadialGradient(cx, cy - 26, 8, cx, cy - 26, glowR);
      glow.addColorStop(0, 'rgba(255, 196, 72, 0.34)');
      glow.addColorStop(0.55, 'rgba(255, 128, 40, 0.14)');
      glow.addColorStop(1, 'rgba(255, 96, 20, 0.0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 26, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Rustic Outback Billy-Can Tripod & Crackling Campfire Logs!
      ctx.strokeStyle = '#3b2010';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy);
      ctx.lineTo(cx, cy - 58);
      ctx.lineTo(cx + 26, cy);
      ctx.stroke();
      // Hanging tin billy can over the fire
      ctx.fillStyle = '#5c6670';
      ctx.fillRect(cx - 8, cy - 42, 16, 15);
      ctx.fillStyle = '#9aa6b2';
      ctx.fillRect(cx - 6, cy - 40, 6, 11);
      ctx.strokeStyle = '#1b1d20';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 8, cy - 42, 16, 15);

      // Campfire stones & crossed firewood logs
      ctx.fillStyle = '#522214';
      ctx.fillRect(cx - 24, cy - 8, 48, 8);
      ctx.fillStyle = '#753f20';
      ctx.fillRect(cx - 18, cy - 12, 36, 7);
      // Animated layered pixel campfire flame
      const fh = Math.round(22 + flicker * 3);
      ctx.fillStyle = '#ff4d1a';
      ctx.fillRect(cx - 11, cy - 10 - fh, 22, fh);
      ctx.fillStyle = '#ffaa1d';
      ctx.fillRect(cx - 7, cy - 8 - Math.round(fh * 0.72), 14, Math.round(fh * 0.72));
      ctx.fillStyle = '#fff59e';
      ctx.fillRect(cx - 4, cy - 8 - Math.round(fh * 0.42), 8, Math.round(fh * 0.42));

      // Drifting campfire embers
      for (let e = 0; e < 4; e++) {
        const ey = cy - 28 - ((this.animTime * 42 + e * 18) % 68);
        const ex = cx + Math.sin(this.animTime * 4 + e * 2.1) * 14;
        ctx.fillStyle = e % 2 === 0 ? '#ffd22b' : '#ff6a26';
        ctx.fillRect(Math.round(ex), Math.round(ey), 4, 4);
      }

      // 3. The 2 Chilling Drop Bear Koalas (Nano Banana sprites!)
      let anyChilling = false;
      for (let i = 0; i < camp.bears.length; i++) {
        const b = camp.bears[i];
        if (b.state !== 'chilling') continue;
        anyChilling = true;
        const spr = assets.get(b.spriteKey) || assets.get('runBearWalk1');
        const bob = Math.sin(this.animTime * 2.8 + i * 1.9) * 2;
        // Soft ground shadow
        ctx.fillStyle = 'rgba(28, 12, 6, 0.34)';
        ctx.beginPath();
        ctx.ellipse(b.x, cy + 2, 30, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        if (spr) {
          ctx.drawImage(spr, Math.round(b.x - 42), Math.round(cy - 82 + bob), 84, 84);
        }
      }

      // 4. Charming Retro Comic Speech Bubbles above the Campfire!
      let bubbleText = null;
      let bubbleAccent = '#2c7a3b';
      if (camp.alertTimer > 0 && camp.alertSpeech) {
        bubbleText = camp.alertSpeech;
        bubbleAccent = '#d92b2b';
      } else if (camp.peacefulTimer > 0) {
        bubbleText = 'CHEERS, LEGEND! +SHIELD';
        bubbleAccent = '#2c7a3b';
      } else if (anyChilling && Math.abs(this.player.x - cx) < 380) {
        const lines = [
          "JUST CHILLIN', MATE...",
          'WANT A MARSHMALLOW?',
          'TOO HOT TO DROP TODAY',
          "BILLY TEA'S ON!"
        ];
        bubbleText = lines[Math.floor(this.animTime / 3.2) % lines.length];
      }

      if (bubbleText) {
        ctx.font = '8px "PressStart2P", monospace';
        const tw = Math.max(150, ctx.measureText(bubbleText).width + 24);
        const bx = Math.round(cx - tw / 2);
        const by = Math.round(cy - 144 + Math.sin(this.animTime * 3.5) * 3);
        const bh = 30;

        ctx.fillStyle = '#fffdf2';
        ctx.fillRect(bx, by, tw, bh);
        ctx.strokeStyle = bubbleAccent;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, tw, bh);

        // Little pointer tail toward the campfire koalas
        ctx.beginPath();
        ctx.moveTo(cx - 8, by + bh);
        ctx.lineTo(cx, by + bh + 10);
        ctx.lineTo(cx + 8, by + bh);
        ctx.closePath();
        ctx.fillStyle = '#fffdf2';
        ctx.fill();
        ctx.strokeStyle = bubbleAccent;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1b140c';
        ctx.fillText(bubbleText, cx, by + bh / 2 + 1);
      }

      ctx.restore();
    }

    _drawDancingKoala(ctx, dk, assets) {
      ctx.save();
      const cx = Math.round(dk.x);
      const cy = Math.round(dk.y);
      const beat = this.animTime * 7.2;
      const bounce = Math.abs(Math.sin(beat)) * 10;
      const sway = Math.sin(beat) * 0.11;

      // Warm golden secret-grove sunbeam spotlight behind our friendly Dancing Koala!
      const spot = ctx.createRadialGradient(cx, cy - 52, 8, cx, cy - 52, 110);
      spot.addColorStop(0, 'rgba(255, 240, 128, 0.34)');
      spot.addColorStop(0.6, 'rgba(130, 232, 120, 0.14)');
      spot.addColorStop(1, 'rgba(255, 240, 128, 0.0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(cx, cy - 52, 110, 0, Math.PI * 2);
      ctx.fill();

      // Festive soft ground shadow pulsing with dance hop
      ctx.fillStyle = 'rgba(12, 26, 10, 0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 30 - bounce * 0.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated 2-frame Nano Banana friendly Dancing Koala!
      const spr = assets.getAnimFrame('koalaDance', this.animTime, 4.6, 'runKoalaDance1');
      if (spr) {
        ctx.save();
        ctx.translate(cx, Math.round(cy - 44 - bounce));
        ctx.rotate(sway);
        ctx.drawImage(spr, -48, -48, 96, 96);
        ctx.restore();
      }

      // Floating colorful musical notes (`♪` / `♫`) rising around the dance party!
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '14px "PressStart2P", monospace';
      const noteCols = ['#ffd22b', '#5cff7a', '#ff7ae5', '#5cd6ff'];
      for (let n = 0; n < 4; n++) {
        const prog = ((this.animTime * 0.65 + n * 0.25) % 1);
        const nx = cx + Math.sin(this.animTime * 3.5 + n * 1.9) * 52 + (n % 2 === 0 ? -24 : 24);
        const ny = cy - 42 - prog * 96;
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.95;
        ctx.fillStyle = noteCols[n];
        ctx.fillText(n % 2 === 0 ? '♪' : '♫', Math.round(nx), Math.round(ny));
      }
      ctx.globalAlpha = 1;

      // Cheerful retro speech bubble celebrating the friendly non-Drop-Bear koala!
      if (Math.abs(this.player.x - cx) < 440) {
        const lines = [
          'NO DROP BEARS HERE! ♪',
          'REAL KOALAS JUST VIBE!',
          'YOU FOUND MY STASH! ♫',
          'DANCE PARTY TIME!'
        ];
        const text = lines[Math.floor(this.animTime / 3.0) % lines.length];
        ctx.font = '8px "PressStart2P", monospace';
        const tw = Math.max(170, ctx.measureText(text).width + 24);
        const bx = Math.round(cx - tw / 2);
        const by = Math.round(cy - 156 + Math.sin(this.animTime * 4) * 3);
        const bh = 30;

        ctx.fillStyle = '#fffdf2';
        ctx.fillRect(bx, by, tw, bh);
        ctx.strokeStyle = '#28a745';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, tw, bh);

        ctx.beginPath();
        ctx.moveTo(cx - 8, by + bh);
        ctx.lineTo(cx, by + bh + 10);
        ctx.lineTo(cx + 8, by + bh);
        ctx.closePath();
        ctx.fillStyle = '#fffdf2';
        ctx.fill();
        ctx.strokeStyle = '#28a745';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#143318';
        ctx.fillText(text, cx, by + bh / 2 + 1);
      }

      ctx.restore();
    }

    _drawGorgeTerrain(ctx, s) {
      // Sculpted Australian Outback Red-Dirt Sandstone Canyon Mesa Cliffs!
      ctx.save();
      const bottomY = Math.max(s.y + s.h, this.viewH + 60);
      const fullH = bottomY - s.y;

      // Deep terracotta canyon cliff body
      ctx.fillStyle = '#5c1f0e';
      ctx.fillRect(s.x, s.y + 14, s.w, fullH - 14);
      // Horizontal sedimentary sandstone rock strata bands!
      ctx.fillStyle = '#8a341a';
      ctx.fillRect(s.x, s.y + 14, s.w, 46);
      ctx.fillStyle = '#732914';
      ctx.fillRect(s.x, s.y + 60, s.w, 44);
      ctx.fillStyle = '#9c3e20';
      ctx.fillRect(s.x, s.y + 104, s.w, 34);
      ctx.fillStyle = '#521a0c';
      ctx.fillRect(s.x, s.y + 138, s.w, Math.max(0, fullH - 138));

      // Pixel-art sandstone rock ledges & crevices
      for (let px = s.x + 12; px < s.x + s.w - 22; px += 44) {
        const idx = Math.floor(px / 44);
        ctx.fillStyle = '#b85028';
        ctx.fillRect(px, s.y + 24 + (idx % 2) * 8, 22, 8);
        ctx.fillStyle = '#3d1308';
        ctx.fillRect(px + 18, s.y + 44 + (idx % 3) * 10, 14, 6);
        ctx.fillStyle = '#a84422';
        ctx.fillRect(px + 8, s.y + 84 + (idx % 2) * 12, 20, 8);
      }

      // Sun-baked ochre/terracotta top crust + warm golden-hour rim light!
      ctx.fillStyle = '#3d150a';
      ctx.fillRect(s.x, s.y + 12, s.w, 6);
      ctx.fillStyle = '#c4582c';
      ctx.fillRect(s.x, s.y, s.w, 13);
      ctx.fillStyle = '#e88b48';
      ctx.fillRect(s.x + 2, s.y, s.w - 4, 5);

      // Desert spinifex olive-gold tussocks & red pebbles along the mesa rim!
      for (let gx = s.x + 12; gx < s.x + s.w - 14; gx += 30) {
        const k = Math.floor(gx / 30);
        if (k % 2 === 0) {
          ctx.fillStyle = '#828f34';
          ctx.fillRect(gx, s.y - 5, 10, 6);
          ctx.fillStyle = '#b8bd4e';
          ctx.fillRect(gx + 2, s.y - 7, 6, 4);
        } else {
          ctx.fillStyle = '#f2ae66';
          ctx.fillRect(gx + 4, s.y - 3, 6, 4);
        }
      }

      // Crisp dark cliff side bevels
      ctx.fillStyle = '#300f06';
      ctx.fillRect(s.x, s.y, 5, fullH);
      ctx.fillRect(s.x + s.w - 5, s.y, 5, fullH);
      ctx.restore();
    }

    _drawUpdraft(ctx, u) {
      ctx.save();
      const grad = ctx.createLinearGradient(u.x, u.y + u.h, u.x, u.y);
      grad.addColorStop(0, 'rgba(215, 248, 255, 0.28)');
      grad.addColorStop(0.65, 'rgba(225, 252, 255, 0.14)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(u.x, u.y, u.w, u.h);

      // Animated rising white wind ribbons & drifting gum leaves!
      for (let s = 0; s < 5; s++) {
        const rx = u.x + 22 + ((s * (u.w - 44)) / 4);
        const travel = ((this.animTime * (210 + s * 28) + s * 135) % u.h);
        const ry = u.y + u.h - travel;
        const alpha = Math.sin((travel / u.h) * Math.PI) * 0.65;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(rx + Math.sin(this.animTime * 4 + s) * 8), Math.round(ry), 5, 42);
        // Tiny swirling lime leaf riding the wind!
        if (s % 2 === 0) {
          ctx.fillStyle = `rgba(150, 224, 86, ${(alpha + 0.15).toFixed(2)})`;
          ctx.fillRect(Math.round(rx + 14 + Math.cos(this.animTime * 5 + s) * 10), Math.round(ry + 18), 8, 5);
        }
      }
      ctx.restore();
    }

    _drawClimbVine(ctx, cv) {
      ctx.save();
      const x = Math.round(cv.x);
      const topY = Math.round(cv.topY);
      const botY = Math.round(cv.bottomY);
      const h = botY - topY;

      // Towering Giant Eucalyptus Ascent Trunk behind the vine!
      if (cv.showTrunk) {
        ctx.fillStyle = '#382110';
        ctx.fillRect(x + 12, topY + 6, 86, h);
        ctx.fillStyle = '#6e4224';
        ctx.fillRect(x + 16, topY + 6, 78, h);
        ctx.fillStyle = '#9e683e';
        ctx.fillRect(x + 24, topY + 6, 26, h);
        ctx.fillStyle = '#4a2a14';
        for (let by = topY + 34; by < botY - 24; by += 48) {
          ctx.fillRect(x + 56, by, 22, 10);
          ctx.fillRect(x + 22, by + 22, 16, 8);
        }
      }

      // Lush Climbable Winding Eucalyptus Vine!
      ctx.fillStyle = '#173812';
      ctx.fillRect(x - 10, topY, 20, h);
      ctx.fillStyle = '#3c8524';
      ctx.fillRect(x - 6, topY, 12, h);
      ctx.fillStyle = '#7ed142';
      ctx.fillRect(x - 3, topY, 4, h);

      // Alternating sprouting gum leaves & tiny golden flowers along the vine!
      for (let vy = topY + 14; vy < botY - 12; vy += 28) {
        const side = Math.floor(vy / 28) % 2 === 0 ? -1 : 1;
        ctx.fillStyle = '#245218';
        ctx.fillRect(x + side * 8 - (side < 0 ? 14 : 0), vy - 2, 16, 10);
        ctx.fillStyle = '#69b832';
        ctx.fillRect(x + side * 8 - (side < 0 ? 12 : 0), vy, 12, 6);
        if (Math.floor(vy / 28) % 3 === 0) {
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(x + side * 12, vy - 1, 5, 5);
        }
      }

      // Helpful sunlit climbing signpost at base of vine!
      if (cv.label) {
        const pulse = Math.sin(this.animTime * 5) * 3;
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(x - 86, Math.round(botY - 106 + pulse), 164, 26);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x - 86, Math.round(botY - 106 + pulse), 164, 26);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText(cv.label, x - 4, Math.round(botY - 93 + pulse));
      }
      ctx.restore();
    }

    _pixelHash(gx, gy) {
      let h = (Math.imul(gx, 374761393) ^ Math.imul(gy, 668265263)) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      return (h >>> 24) & 31;
    }

    _buildTreetopIslandSprite(s) {
      // Sculpted AAA 16-bit Pixel-Art Australian Eucalyptus Canopy (`P = 6px` grid)
      // Combines Level 1's warm eucalyptus palette & forked trunks with lush overlapping
      // sunlit leaf clusters, deep under-bough shadows, and crisp foreground contrast!
      const P = 6;
      const padX = 30;
      const padTop = 18;
      const bottomY = this.viewH + 66;
      const fullH = Math.ceil((bottomY - s.y + padTop) / P) * P;
      const fullW = Math.ceil((s.w + padX * 2) / P) * P;

      const off = document.createElement('canvas');
      off.width = fullW;
      off.height = fullH;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;

      const cols = Math.floor(fullW / P);
      const rows = Math.floor(fullH / P);
      const leftCol = Math.round(padX / P);
      const rightCol = Math.round((padX + s.w) / P) - 1;
      const surfRow = Math.round(padTop / P);
      const seed = Math.floor(s.x / 13);

      // Build on a logical pixel grid first so we can add a razor-sharp dark foliage silhouette outline!
      const grid = new Array(rows);
      for (let r = 0; r < rows; r++) grid[r] = new Array(cols).fill(null);

      const setC = (c, r, col) => {
        if (c >= 0 && c < cols && r >= 0 && r < rows) grid[r][c] = col;
      };

      // Helper: draws an organic sculpted pixel-art eucalyptus leaf cluster (sunlit top -> rich olive body -> deep under-shadow!)
      const drawLeafCluster = (cx, cy, rx, ry, pal) => {
        const [cDark, cMid, cLit, cTop] = pal;
        for (let dy = -ry - 1; dy <= ry + 1; dy++) {
          for (let dx = -rx - 1; dx <= rx + 1; dx++) {
            const nx = dx / Math.max(1, rx);
            const ny = dy / Math.max(1, ry);
            // Organic hand-pixeled scalloped leaf cluster contour (NOT a smooth geometric circle!)
            const lobe = Math.sin(dx * 0.85 + cx) * 0.12 + Math.cos(dy * 0.95 + cy) * 0.10;
            const d = nx * nx + ny * ny + lobe;
            if (d <= 1.0) {
              const gc = Math.round(cx + dx);
              const gr = Math.round(cy + dy);
              if (gr < surfRow - 2) continue;
              const h = this._pixelHash(gc + seed, gr);
              let col;
              if (ny > 0.36 || (d > 0.78 && ny > 0.08)) {
                col = cDark;
              } else if (ny < -0.32 && nx < 0.45) {
                col = h > 19 ? cTop : cLit;
              } else if (ny < 0.06) {
                col = h > 25 ? cTop : h > 9 ? cLit : cMid;
              } else {
                col = h > 21 ? cLit : h > 6 ? cMid : cDark;
              }
              setC(gc, gr, col);
            }
          }
        }
      };

      // Palette tiers (exact warm olive-moss Australian eucalyptus greens inspired by Level 1!)
      const PAL_ABYSS = ['#16240c', '#203511', '#2c4717', '#38591e'];
      const PAL_DEEP = ['#1d300f', '#2c4717', '#3d6120', '#4f7829'];
      const PAL_MID = ['#263d14', '#3c5e1f', '#557d2b', '#709c38'];
      const PAL_CROWN = ['#34521a', '#557d2b', '#7ba63c', '#a8d154'];
      const PAL_RIM = ['#446922', '#709c38', '#9bc74c', '#cde87c'];

      // 1. DEEP UNDER-CANOPY SILHOUETTE FILLING ALL THE WAY TO THE BOTTOM OF THE CANVAS
      for (let r = surfRow + 2; r < rows; r++) {
        const edgeL = leftCol + Math.round(Math.sin((r + seed) * 0.34) * 1.8 + 0.5);
        const edgeR = rightCol - Math.round(Math.cos((r + seed) * 0.31) * 1.8 + 0.5);
        for (let c = Math.max(1, edgeL); c <= Math.min(cols - 2, edgeR); c++) {
          const h = this._pixelHash(c + seed, r);
          const depthRatio = (r - surfRow) / Math.max(1, rows - surfRow);
          grid[r][c] = depthRatio > 0.55 ? (h > 18 ? '#203511' : '#18290d') : (h > 18 ? '#284015' : '#1e3210');
        }
      }

      // 2. DISTANT SILVER-GREY GHOST-GUM TRUNKS peeking deeper inside the shaded under-canopy (classic `code bgv3.jpg` depth!)
      const bgTrunkCount = Math.max(2, Math.floor(s.w / 145));
      for (let i = 0; i < bgTrunkCount; i++) {
        const tCol = Math.round(leftCol + 6 + ((i + 0.35) * ((s.w / P) - 12)) / bgTrunkCount);
        const wHalf = 1 + (i % 2);
        for (let r = surfRow + 8; r < rows; r++) {
          const sway = Math.round(Math.sin(r * 0.08 + i * 2) * 0.8);
          for (let dx = -wHalf; dx <= wHalf; dx++) {
            setC(tCol + sway + dx, r, dx === -wHalf ? '#4b4d42' : dx === 0 ? '#747668' : '#5e6154');
          }
        }
      }

      // 3. DEEP SCULPTED LOWER FOLIAGE BOUGHS cascading down behind the hero trunks
      for (let r = rows - 5; r >= surfRow + 18; r -= 9) {
        const rowShift = ((r / 9) % 2) * 5;
        for (let c = leftCol + 2 + rowShift; c <= rightCol - 2; c += 10) {
          const h = this._pixelHash(c + seed, r);
          const pal = r > surfRow + 36 ? PAL_ABYSS : PAL_DEEP;
          drawLeafCluster(c + ((h % 3) - 1), r + ((h % 3) - 1), 6 + (h % 2), 4 + (h % 2), pal);
        }
      }

      // 4. HERO FOREGROUND REDDISH-BROWN EUCALYPTUS TRUNKS + ASYMMETRIC FORKED V-BOUGHS!
      const trunkCount = Math.max(1, Math.round(s.w / 215));
      for (let i = 0; i < trunkCount; i++) {
        const spanC = rightCol - leftCol - 12;
        const jitter = ((this._pixelHash(i + seed, 7) % 7) - 3);
        const baseC = Math.round(leftCol + 6 + ((i + 0.5) * spanC) / trunkCount + jitter);
        const forkR = surfRow + 11 + (i % 2) * 3;
        const halfW = i % 2 === 0 ? 3 : 2; // Varied natural gum-tree girth!

        // Main gently curved eucalyptus trunk descending to bottom of screen
        for (let r = forkR; r < rows; r++) {
          const bend = Math.round(Math.sin((r - forkR) * 0.07 + i * 1.7) * 1.4);
          const tc = baseC + bend;
          // Recessed foliage shadow beside bark
          setC(tc - halfW - 1, r, '#15240b');
          setC(tc + halfW + 1, r, '#15240b');
          for (let dx = -halfW; dx <= halfW; dx++) {
            const bh = this._pixelHash(tc + dx, r);
            let bark;
            if (dx === -halfW || dx === halfW) {
              bark = '#2b160a';
            } else if (dx === -halfW + 1) {
              // Warm sunlit left eucalyptus bark edge + occasional peeling cream bark strip!
              bark = bh > 27 ? '#b59876' : bh > 14 ? '#8f5934' : '#784829';
            } else if (dx === 0) {
              bark = bh < 5 ? '#3b2010' : bh > 25 ? '#784829' : '#59331c';
            } else {
              bark = bh < 7 ? '#2b160a' : '#4a2915';
            }
            setC(tc + dx, r, bark);
          }
        }

        // Sweeping Asymmetric Forked V-Branches reaching up into the leafy crown!
        const leftReach = 6 + (i % 2) * 2;
        const rightReach = 7 - (i % 2);
        for (let st = 0; st < leftReach; st++) {
          const br = forkR + 1 - st;
          const bc = baseC - halfW + 1 - Math.round(st * 1.15);
          setC(bc - 1, br, '#2b160a');
          setC(bc, br, '#8f5934');
          setC(bc + 1, br, '#59331c');
          setC(bc + 2, br, '#2b160a');
          setC(bc, br + 1, '#3b2010');
        }
        for (let st = 0; st < rightReach; st++) {
          const br = forkR + 2 - st;
          const bc = baseC + halfW - 1 + Math.round(st * 1.15);
          setC(bc - 1, br, '#2b160a');
          setC(bc, br, '#784829');
          setC(bc + 1, br, '#4a2915');
          setC(bc + 2, br, '#2b160a');
          setC(bc + 1, br + 1, '#3b2010');
        }
      }

      // 5. MID-LAYER & SIDE-OVERHANGING SCULPTED EUCALYPTUS LEAF BOUGHS (weaving organically over the trunks!)
      for (let c = leftCol + 2; c <= rightCol - 2; c += 9) {
        const h = this._pixelHash(c + seed, 17);
        drawLeafCluster(c, surfRow + 11 + (h % 3), 6 + (h % 2), 4 + (h % 2), PAL_MID);
      }
      // Side billowing eucalyptus leaf overhangs so left & right cliffs look genuinely bushy!
      for (let r = surfRow + 4; r < rows - 4; r += 8) {
        const h = this._pixelHash(seed, r);
        const sidePal = r < surfRow + 14 ? PAL_CROWN : r < surfRow + 28 ? PAL_MID : PAL_DEEP;
        drawLeafCluster(leftCol + 1 + (h % 2), r, 4, 4, sidePal);
        drawLeafCluster(rightCol - 1 - (h % 2), r, 4, 4, sidePal);
      }
      // Occasional draped mid-trunk leafy boughs breaking up vertical trunk lines
      for (let i = 0; i < trunkCount; i++) {
        const spanC = rightCol - leftCol - 12;
        const baseC = Math.round(leftCol + 6 + ((i + 0.5) * spanC) / trunkCount);
        drawLeafCluster(baseC - 4, surfRow + 22 + (i % 2) * 4, 5, 3, PAL_MID);
        drawLeafCluster(baseC + 4, surfRow + 31 - (i % 2) * 3, 5, 3, PAL_DEEP);
      }

      // 6. LUSH SUNLIT WALKABLE CROWN CANOPY DOMES ALONG `s.y` (crisp overhanging shadow lip + bright sunlit rim!)
      // Cast dark under-crown shadow lip right beneath the top walkable bushes!
      for (let c = leftCol; c <= rightCol; c++) {
        const dip = 6 + Math.round(Math.sin((c + seed) * 0.45) * 1.5);
        for (let r = surfRow + 4; r <= surfRow + dip; r++) {
          if (grid[r] && grid[r][c]) grid[r][c] = '#1d300f';
        }
      }
      // Overlapping bright sunlit eucalyptus crown pillows right along the walkable top!
      for (let c = leftCol + 2; c <= rightCol - 2; c += 7) {
        const h = this._pixelHash(c + seed, 3);
        drawLeafCluster(c, surfRow + 3 + (h % 2), 5 + (h % 2), 3 + (h % 2), PAL_CROWN);
      }
      // Crisp sunlit walkable leaf ridge right at `surfRow` with dappled golden-lime highlights & tiny Aussie wattle blooms!
      for (let c = leftCol; c <= rightCol; c++) {
        const h = this._pixelHash(c + seed, surfRow);
        const tuft = (Math.sin((c + seed) * 0.55) + (h / 31) * 0.6) > 0.45;
        if (tuft && c > leftCol + 1 && c < rightCol - 1) {
          setC(c, surfRow - 1, h > 22 ? PAL_RIM[3] : PAL_RIM[2]);
        }
        setC(c, surfRow, h > 24 ? PAL_RIM[3] : h > 11 ? PAL_RIM[2] : PAL_RIM[1]);
        setC(c, surfRow + 1, h > 19 ? PAL_RIM[2] : PAL_RIM[1]);
        // Rare warm golden wattle & red eucalyptus blossom flecks!
        if (h === 31 && c % 4 === 0) setC(c, surfRow, '#ffd644');
        else if (h === 0 && c % 7 === 0) setC(c, surfRow + 3, '#d94538');
      }

      // 7. CRISP DARK FOREST-GREEN OUTER SILHOUETTE OUTLINE (makes foreground canopy POP cleanly from background forest!)
      const finalGrid = grid.map((row) => row.slice());
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === null) {
            const hasNeighbor =
              (r > 0 && grid[r - 1][c] !== null) ||
              (r + 1 < rows && grid[r + 1][c] !== null) ||
              (c > 0 && grid[r][c - 1] !== null) ||
              (c + 1 < cols && grid[r][c + 1] !== null);
            if (hasNeighbor) finalGrid[r][c] = '#14220a';
          }
        }
      }

      // Render final pixel grid onto offscreen canvas
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const col = finalGrid[r][c];
          if (col) {
            octx.fillStyle = col;
            octx.fillRect(c * P, r * P, P, P);
          }
        }
      }

      return { canvas: off, padX, padTop };
    }

    _drawTreetopIsland(ctx, s) {
      const key = `${s.x}_${s.y}_${s.w}`;
      let cached = this._islandCache.get(key);
      if (!cached) {
        cached = this._buildTreetopIslandSprite(s);
        this._islandCache.set(key, cached);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cached.canvas, Math.round(s.x - cached.padX), Math.round(s.y - cached.padTop));
      ctx.restore();
    }

    _drawAmbushZone(ctx, az) {
      ctx.save();
      const gy = this._getSurfaceY(az.startX + 40);
      const cleared = az.state === 'cleared';
      const active = az.state === 'active';

      // Rustic Mossy Archway marking entrance to the Sunlit Ambush Clearing!
      const gx = az.startX;
      ctx.fillStyle = '#1f1108';
      ctx.fillRect(gx - 10, gy - 216, 20, 216);
      ctx.fillStyle = '#5c361d';
      ctx.fillRect(gx - 8, gy - 214, 16, 214);
      ctx.fillStyle = '#85522e';
      ctx.fillRect(gx - 6, gy - 212, 5, 210);

      // Hanging rustic wooden sign above clearing entrance
      ctx.fillStyle = '#3b2210';
      ctx.fillRect(gx - 56, gy - 222, 126, 34);
      ctx.strokeStyle = cleared ? '#42e66a' : '#ffd22b';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx - 56, gy - 222, 126, 34);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = cleared ? '#42e66a' : '#ffd22b';
      ctx.fillText(cleared ? 'CLEARED!' : 'AMBUSH', gx + 7, gy - 205);

      // Sprouting Thorny Eucalyptus Vine Barriers at left & right edges while Active!
      if (az.vineProgress > 0.01) {
        const vh = Math.round(270 * az.vineProgress);
        for (const vx of [az.startX + 12, az.endX - 18]) {
          ctx.fillStyle = '#1a3812';
          ctx.fillRect(vx - 3, gy - vh, 14, vh);
          ctx.fillStyle = '#3d7d24';
          ctx.fillRect(vx, gy - vh + 2, 8, vh - 2);
          ctx.fillStyle = '#ffd22b';
          for (let ty = gy - vh + 14; ty < gy - 10; ty += 26) {
            ctx.fillRect(vx - 6, ty, 6, 6);
            ctx.fillRect(vx + 8, ty + 12, 6, 6);
          }
        }
      }

      // Subtle warm golden arena floor glow while active + Iconic Glowing Drop Bear Warning Signpost!
      if (az.classicStyle) {
        const sx = az.startX + 46;
        const sy = gy - 72;
        ctx.fillStyle = '#382010';
        ctx.fillRect(sx - 4, sy, 8, 72);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ff6b1a';
        ctx.fillRect(-19, -19, 38, 38);
        ctx.strokeStyle = '#181208';
        ctx.lineWidth = 3;
        ctx.strokeRect(-19, -19, 38, 38);
        ctx.restore();
        ctx.fillStyle = '#181208';
        ctx.fillRect(sx - 9, sy - 6, 18, 12);
        ctx.fillRect(sx - 13, sy - 10, 7, 7);
        ctx.fillRect(sx + 6, sy - 10, 7, 7);
        // Classic glowing eyes turn bright red during active drop ambush!
        ctx.fillStyle = active ? '#ff1e1e' : cleared ? '#42e66a' : '#ffd22b';
        ctx.fillRect(sx - 6, sy - 2, 4, 4);
        ctx.fillRect(sx + 2, sy - 2, 4, 4);
      }
      if (active) {
        ctx.fillStyle = 'rgba(255, 210, 43, 0.08)';
        ctx.fillRect(az.startX + 16, gy - 12, az.endX - az.startX - 32, 12);
      }
      ctx.restore();
    }

    _drawStampedeZone(ctx, sz, assets) {
      ctx.save();
      const sy = this._getSurfaceY(sz.startX);
      const ey = this._getSurfaceY(sz.endX);
      const active = sz.state === 'active';
      const cleared = sz.state === 'cleared';

      // Start Warning Archway (`STAMPEDE! -> RUN`)
      ctx.fillStyle = '#300f06';
      ctx.fillRect(sz.startX - 8, sy - 196, 16, 196);
      ctx.fillStyle = '#6e381c';
      ctx.fillRect(sz.startX - 5, sy - 194, 10, 194);
      ctx.fillStyle = '#3b180a';
      ctx.fillRect(sz.startX - 66, sy - 210, 148, 36);
      ctx.strokeStyle = cleared ? '#42e66a' : '#ff6b2b';
      ctx.lineWidth = 3;
      ctx.strokeRect(sz.startX - 66, sy - 210, 148, 36);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = cleared ? '#42e66a' : '#ffd22b';
      ctx.fillText(cleared ? 'ESCAPED!' : 'BUSH RUN ▶', sz.startX + 8, sy - 192);

      // Narrow Canyon Exit Archway (where the giant boulder smashes!)
      ctx.fillStyle = '#300f06';
      ctx.fillRect(sz.endX - 10, ey - 208, 20, 208);
      ctx.fillStyle = '#8a341a';
      ctx.fillRect(sz.endX - 6, ey - 204, 12, 204);
      ctx.fillStyle = '#3b180a';
      ctx.fillRect(sz.endX - 62, ey - 222, 124, 32);
      ctx.strokeStyle = '#42e66a';
      ctx.lineWidth = 3;
      ctx.strokeRect(sz.endX - 62, ey - 222, 124, 32);
      ctx.fillStyle = '#42e66a';
      ctx.fillText('SAFE EXIT!', sz.endX, ey - 206);

      // MASSIVE RUMBLING GIANT CANYON BOULDER CHASING YOU DURING THE STAMPEDE!
      if (active) {
        const bSize = 172;
        const bx = Math.round(sz.chaserX);
        const floorY = sz.floorY || sy;
        const rumbleHop = Math.abs(Math.sin(sz.chaserRot * 2.1)) * 6;
        const by = Math.round(floorY - bSize * 0.48 - rumbleHop);
        const spr = assets.get('runCanyonBoulder');

        // Swirling warm dust aura behind the giant boulder
        const dust = ctx.createRadialGradient(bx - 20, by, 18, bx - 20, by, 125);
        dust.addColorStop(0, 'rgba(232, 128, 56, 0.55)');
        dust.addColorStop(1, 'rgba(232, 128, 56, 0.0)');
        ctx.fillStyle = dust;
        ctx.beginPath();
        ctx.arc(bx - 20, by, 125, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(sz.chaserRot);
        if (spr) {
          ctx.drawImage(spr, -bSize / 2, -bSize / 2, bSize, bSize);
        } else {
          ctx.fillStyle = '#b84c26';
          ctx.beginPath();
          ctx.arc(0, 0, bSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawSegmentGate(ctx, seg) {
      ctx.save();
      const gx = seg.triggerX;
      const gy = this._getSurfaceY(gx);
      const cleared = !!seg.cleared;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5.5);

      // Rustic Twin Eucalyptus Archway Posts framing the Classic Ambush Clearing
      for (const px of [gx - 58, gx + 42]) {
        ctx.fillStyle = '#1f1108';
        ctx.fillRect(px - 2, gy - 208, 20, 208);
        ctx.fillStyle = '#5c361d';
        ctx.fillRect(px, gy - 206, 16, 206);
        ctx.fillStyle = '#85522e';
        ctx.fillRect(px + 2, gy - 204, 5, 202);
      }

      // Crossbeam timber sign header
      ctx.fillStyle = '#2d180b';
      ctx.fillRect(gx - 72, gy - 226, 144, 42);
      ctx.fillStyle = '#4a2a14';
      ctx.fillRect(gx - 68, gy - 222, 136, 34);
      ctx.strokeStyle = cleared ? '#42e66a' : '#ff6b2b';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx - 70, gy - 224, 140, 38);

      const isBushRunSeg = seg.type === 'bushrun_escape';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = cleared ? '#42e66a' : '#ffd22b';
      ctx.fillText(cleared ? 'CLEARED!' : isBushRunSeg ? 'STAMPEDE!' : 'DROP ZONE', gx, gy - 211);
      ctx.font = '6.5px "PressStart2P", monospace';
      ctx.fillStyle = cleared ? '#b6f2c2' : '#ffffff';
      ctx.fillText(cleared ? 'SAFE PASSAGE' : isBushRunSeg ? 'BUSH RUN ESCAPE' : 'CLASSIC MODE', gx, gy - 196);

      // Iconic glowing Drop Bear Warning Diamond suspended inside the archway before clearing!
      if (!cleared) {
        const dy = Math.round(gy - 118 + Math.sin(this.animTime * 4) * 5);
        ctx.fillStyle = `rgba(255, 107, 43, ${(0.14 + pulse * 0.14).toFixed(2)})`;
        ctx.fillRect(gx - 42, gy - 184, 84, 184);

        ctx.save();
        ctx.translate(gx, dy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ff6b1a';
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeStyle = '#181208';
        ctx.lineWidth = 3;
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.restore();

        // Koala silhouette + glowing red eyes on the diamond warning sign!
        ctx.fillStyle = '#181208';
        ctx.fillRect(gx - 9, dy - 6, 18, 13);
        ctx.fillRect(gx - 13, dy - 10, 7, 7);
        ctx.fillRect(gx + 6, dy - 10, 7, 7);
        ctx.fillStyle = '#ff2222';
        ctx.fillRect(gx - 6, dy - 2, 4, 4);
        ctx.fillRect(gx + 2, dy - 2, 4, 4);
      }
      ctx.restore();
    }

    _drawSlideTunnel(ctx, t, groundY) {
      ctx.save();
      const isGorge = !!this.level.isGorge;
      ctx.fillStyle = isGorge ? 'rgba(38, 12, 5, 0.45)' : 'rgba(12, 22, 10, 0.42)';
      ctx.fillRect(t.x + 8, t.y + t.h, t.w - 16, groundY - (t.y + t.h));
      ctx.fillStyle = isGorge ? '#521a0c' : '#382010';
      ctx.fillRect(t.x + 6, t.y + t.h - 4, 10, groundY - (t.y + t.h) + 4);
      ctx.fillRect(t.x + t.w - 16, t.y + t.h - 4, 10, groundY - (t.y + t.h) + 4);

      ctx.fillStyle = isGorge ? '#300f06' : '#1f1108';
      ctx.fillRect(t.x - 3, t.y - 3, t.w + 6, t.h + 6);
      ctx.fillStyle = isGorge ? '#8a341a' : '#5c361d';
      ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.fillStyle = isGorge ? '#b85028' : '#7d4b2a';
      ctx.fillRect(t.x + 6, t.y + 8, t.w - 12, 22);
      ctx.fillStyle = isGorge ? '#521a0c' : '#402210';
      for (let bx = t.x + 18; bx < t.x + t.w - 22; bx += 42) {
        ctx.fillRect(bx, t.y + 42, 22, 8);
        ctx.fillRect(bx + 12, t.y + 68, 18, 6);
      }
      ctx.fillStyle = isGorge ? '#c4582c' : '#5e8c28';
      ctx.fillRect(t.x - 2, t.y - 6, t.w + 4, 14);
      ctx.fillStyle = isGorge ? '#e88b48' : '#87bf3b';
      ctx.fillRect(t.x + 4, t.y - 6, t.w - 8, 6);

      if (t.label) {
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(t.x + 14, t.y + t.h - 32, 76, 22);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(t.x + 14, t.y + t.h - 32, 76, 22);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('↓ SLIDE', t.x + 52, t.y + t.h - 20);
      }
      ctx.restore();
    }

    _drawTexturedTerrain(ctx, s) {
      ctx.fillStyle = '#4d2b18';
      ctx.fillRect(s.x, s.y + 14, s.w, s.h - 14);
      ctx.fillStyle = '#381d0e';
      ctx.fillRect(s.x, s.y + 56, s.w, s.h - 56);
      ctx.fillStyle = '#6b3f24';
      for (let px = s.x + 14; px < s.x + s.w - 20; px += 46) {
        ctx.fillRect(px, s.y + 30, 18, 8);
        ctx.fillRect(px + 22, s.y + 72, 14, 8);
      }
      ctx.fillStyle = '#243b14';
      ctx.fillRect(s.x, s.y + 10, s.w, 8);
      ctx.fillStyle = '#5e8c28';
      ctx.fillRect(s.x, s.y, s.w, 12);
      ctx.fillStyle = '#87bf3b';
      ctx.fillRect(s.x + 2, s.y, s.w - 4, 5);
      for (let gx = s.x + 8; gx < s.x + s.w - 10; gx += 26) {
        ctx.fillStyle = '#87bf3b';
        ctx.fillRect(gx, s.y - 4, 6, 6);
        ctx.fillStyle = '#3a5c18';
        ctx.fillRect(gx + 10, s.y + 12, 8, 6);
        if ((gx / 26) % 4 === 0) {
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(gx + 14, s.y - 5, 4, 4);
        }
      }
      ctx.fillStyle = '#241208';
      ctx.fillRect(s.x, s.y, 4, s.h);
      ctx.fillRect(s.x + s.w - 4, s.y, 4, s.h);
    }

    _drawBranchPlatform(ctx, pl, isMoving, isCrumbling) {
      const x = Math.round(pl.x);
      const y = Math.round(pl.y);
      if (pl.spaceTier === 'cloud') {
        // Fluffy sunlit golden-pink 16-bit pixel cloud platform!
        ctx.fillStyle = '#5c3c6e';
        ctx.fillRect(x - 2, y - 2, pl.w + 4, pl.h + 8);
        ctx.fillStyle = '#e89ec8';
        ctx.fillRect(x, y + 6, pl.w, pl.h - 2);
        ctx.fillStyle = '#fff0d8';
        ctx.fillRect(x + 4, y, pl.w - 8, 12);
        ctx.fillRect(x + 18, y - 6, pl.w - 36, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 24, y - 6, pl.w - 48, 4);
        return;
      }
      if (pl.spaceTier === 'strato') {
        // Starlit twilight sky-stone ledge!
        ctx.fillStyle = '#120d2e';
        ctx.fillRect(x - 2, y - 2, pl.w + 4, pl.h + 4);
        ctx.fillStyle = '#33286b';
        ctx.fillRect(x, y, pl.w, pl.h);
        ctx.fillStyle = '#6c5ce0';
        ctx.fillRect(x + 4, y + 3, pl.w - 8, 5);
        ctx.fillStyle = '#9ef8ff';
        ctx.fillRect(x + 10, y, pl.w - 20, 3);
        return;
      }
      if (pl.spaceTier === 'space') {
        // Glowing pixel-art floating outer-space asteroid platform!
        ctx.fillStyle = '#09061c';
        ctx.fillRect(x - 2, y - 2, pl.w + 4, pl.h + 6);
        ctx.fillStyle = '#2d1c58';
        ctx.fillRect(x, y, pl.w, pl.h + 2);
        ctx.fillStyle = '#52348f';
        ctx.fillRect(x + 4, y + 2, pl.w - 8, 8);
        ctx.fillStyle = '#4af2ff';
        ctx.fillRect(x + 6, y, pl.w - 12, 3);
        // Craters & glowing cyan crystals
        ctx.fillStyle = '#1a0e38';
        for (let cx = x + 18; cx < x + pl.w - 18; cx += 34) {
          ctx.fillRect(cx, y + 10, 12, 8);
        }
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(x + 14, y - 4, 8, 5);
        ctx.fillRect(x + pl.w - 24, y - 4, 8, 5);
        return;
      }
      const isGorge = !!this.level.isGorge;
      ctx.fillStyle = isGorge ? '#300f06' : '#2d180b';
      ctx.fillRect(x - 2, y - 2, pl.w + 4, pl.h + 4);
      ctx.fillStyle = isGorge
        ? isMoving
          ? '#a85328'
          : isCrumbling
          ? '#8c3b20'
          : '#9e4322'
        : isMoving
        ? '#7c4d2e'
        : isCrumbling
        ? '#6e4932'
        : '#5c351e';
      ctx.fillRect(x, y, pl.w, pl.h);
      ctx.fillStyle = isGorge ? '#e08142' : isMoving ? '#9e6840' : '#7c4d2e';
      ctx.fillRect(x + 4, y + 3, pl.w - 8, 5);
      ctx.fillStyle = isGorge ? '#521a0c' : '#3b2010';
      for (let bx = x + 16; bx < x + pl.w - 14; bx += 28) {
        ctx.fillRect(bx, y + 10, 8, 5);
      }
      // Top foliage/spinifex sprigs matching biome!
      ctx.fillStyle = isCrumbling ? '#d4943a' : isGorge ? '#828f34' : '#5e7f2e';
      ctx.fillRect(x + 6, y - 6, 32, 7);
      ctx.fillRect(x + pl.w - 38, y - 6, 30, 7);
      ctx.fillStyle = isCrumbling ? '#e8b654' : isGorge ? '#b8bd4e' : '#8cb349';
      ctx.fillRect(x + 10, y - 6, 20, 4);
      ctx.fillRect(x + pl.w - 32, y - 6, 18, 4);
      if (!isMoving && !isGorge) {
        ctx.fillStyle = '#486624';
        ctx.fillRect(x + 16, y + pl.h + 2, 6, 10);
        ctx.fillRect(x + pl.w - 24, y + pl.h + 2, 6, 14);
      }
    }

    _drawCrate(ctx, cr) {
      const x = Math.round(cr.x);
      const y = Math.round(cr.y + cr.bumpOffset);
      ctx.save();
      ctx.fillStyle = '#1b1108';
      ctx.fillRect(x - 2, y - 2, cr.w + 4, cr.h + 4);
      ctx.fillStyle = cr.used ? '#544334' : '#e69f1e';
      ctx.fillRect(x, y, cr.w, cr.h);
      ctx.fillStyle = cr.used ? '#6e5846' : '#ffd22b';
      ctx.fillRect(x + 4, y + 4, cr.w - 8, cr.h - 8);
      ctx.fillStyle = '#3b2410';
      ctx.fillRect(x + 5, y + 5, 4, 4);
      ctx.fillRect(x + cr.w - 9, y + 5, 4, 4);
      ctx.fillRect(x + 5, y + cr.h - 9, 4, 4);
      ctx.fillRect(x + cr.w - 9, y + cr.h - 9, 4, 4);
      if (!cr.used) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '18px "PressStart2P", monospace';
        ctx.fillStyle = '#4a2608';
        ctx.fillText('?', x + cr.w / 2 + 1, y + cr.h / 2 + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('?', x + cr.w / 2, y + cr.h / 2 + 1);
      }
      ctx.restore();
    }

    _drawCheckpoint(ctx, cx, cy, reachedFlag, hoistVal) {
      ctx.save();
      const reached = reachedFlag != null ? reachedFlag : this.checkpointReached;
      const hoisted = hoistVal != null ? hoistVal : this.checkpointHoist;
      const wave = Math.sin(this.animTime * (reached ? 10 : 4)) * (reached ? 5 : 2);

      ctx.fillStyle = '#3b2412';
      ctx.fillRect(cx - 16, cy - 10, 32, 10);
      ctx.fillStyle = '#6c7a6e';
      ctx.fillRect(cx - 14, cy - 12, 28, 8);

      ctx.fillStyle = '#241208';
      ctx.fillRect(cx - 7, cy - 148, 14, 138);
      ctx.fillStyle = '#6e4022';
      ctx.fillRect(cx - 5, cy - 146, 10, 134);
      ctx.fillStyle = '#995e36';
      ctx.fillRect(cx - 3, cy - 144, 3, 130);

      if (reached) {
        ctx.fillStyle = 'rgba(66, 230, 106, 0.30)';
        ctx.beginPath();
        ctx.arc(cx, cy - 156, 22 + Math.sin(this.animTime * 8) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1b1108';
      ctx.fillRect(cx - 9, cy - 166, 18, 20);
      ctx.fillStyle = reached ? '#5cff7a' : '#ff9f2b';
      ctx.fillRect(cx - 6, cy - 162, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, cy - 160, 4, 4);

      const flagY = Math.round(cy - 68 - hoisted * 74);
      ctx.beginPath();
      ctx.moveTo(cx + 5, flagY);
      ctx.lineTo(cx + 68, flagY + 14 + wave);
      ctx.lineTo(cx + 5, flagY + 32);
      ctx.closePath();
      ctx.fillStyle = reached ? '#2ecc54' : '#e85d22';
      ctx.fill();
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 12, flagY + 9);
      ctx.lineTo(cx + 42, flagY + 15 + wave * 0.6);
      ctx.lineTo(cx + 12, flagY + 23);
      ctx.closePath();
      ctx.fillStyle = '#ffd22b';
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy - 52);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(-12, -12, 24, 24);
      ctx.strokeStyle = '#181208';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.restore();
      ctx.fillStyle = '#181208';
      ctx.fillRect(cx - 5, cy - 55, 10, 7);
      ctx.fillRect(cx - 7, cy - 58, 4, 4);
      ctx.fillRect(cx + 3, cy - 58, 4, 4);

      ctx.restore();
    }

    _drawHammockLaunch(ctx, hl, assets) {
      ctx.save();
      const px = hl.pierStartX || hl.x - 145;
      const pw = hl.pierW || 250;
      const py = hl.y;

      // Diagonal timber support struts bracing the Lookout Pier out over the abyss!
      ctx.strokeStyle = '#382010';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(px + 24, py + 20);
      ctx.lineTo(px + 128, py + 110);
      ctx.moveTo(px + pw - 22, py + 20);
      ctx.lineTo(px + 96, py + 148);
      ctx.stroke();

      ctx.strokeStyle = '#754624';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(px + 24, py + 20);
      ctx.lineTo(px + 128, py + 110);
      ctx.moveTo(px + pw - 22, py + 20);
      ctx.lineTo(px + 96, py + 148);
      ctx.stroke();

      // Rustic timber lookout railing along the pier approach
      ctx.fillStyle = '#382010';
      for (let rx = px + 14; rx <= px + 104; rx += 42) {
        ctx.fillRect(rx, py - 46, 10, 48);
      }
      ctx.fillStyle = '#8a552e';
      for (let rx = px + 16; rx <= px + 106; rx += 42) {
        ctx.fillRect(rx, py - 44, 6, 44);
      }
      ctx.fillStyle = '#382010';
      ctx.fillRect(px + 10, py - 38, 106, 10);
      ctx.fillStyle = '#a36b3c';
      ctx.fillRect(px + 12, py - 36, 102, 6);

      // Slung Outback Canvas Hammock waiting at the tip of the Summit Pier!
      const idleSpr = assets.get('runHammockIdle');
      const sway = Math.sin(this.animTime * 3.1) * 2.5;
      if (!this.hammockLaunchAnim) {
        // Warm golden beacon halo inviting the player to leap in!
        const pulse = 0.20 + 0.14 * Math.sin(this.animTime * 5.2);
        ctx.fillStyle = `rgba(255, 224, 72, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(hl.x, py - 34, 72, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        if (idleSpr) {
          ctx.drawImage(idleSpr, Math.round(hl.x - 84), Math.round(py - 84 + sway), 168, 86);
        }

        // Bobbing Golden Wooden Signboard: `HAMMOCK GLIDE ▼`
        const signBob = Math.sin(this.animTime * 5) * 4;
        const sx = Math.round(hl.x - 94);
        const sy = Math.round(py - 146 + signBob);
        ctx.fillStyle = '#1b1108';
        ctx.fillRect(sx - 2, sy - 2, 192, 34);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sx, sy, 188, 30);
        ctx.fillStyle = '#fff099';
        ctx.fillRect(sx + 3, sy + 3, 182, 6);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('HAMMOCK GLIDE ▼', hl.x, sy + 16);
      } else {
        // Empty timber posts left behind after snapping the hammock free!
        ctx.fillStyle = '#382010';
        ctx.fillRect(hl.x - 70, py - 68, 12, 70);
        ctx.fillRect(hl.x + 58, py - 68, 12, 70);
        ctx.fillStyle = '#85522e';
        ctx.fillRect(hl.x - 68, py - 66, 8, 66);
        ctx.fillRect(hl.x + 60, py - 66, 8, 66);
      }

      ctx.restore();
    }

    _drawHammockLaunchAnim(ctx, assets) {
      const ha = this.hammockLaunchAnim;
      if (!ha) return;
      const spr = assets.getAnimFrame('hammockGlide', this.animTime, 9, 'runHammockGlide1');
      if (!spr) return;
      ctx.save();
      ctx.translate(Math.round(ha.x), Math.round(ha.y));
      ctx.rotate(ha.tilt);
      ctx.drawImage(spr, -72, -66, 143, 132);
      ctx.restore();
    }

    _drawCampfireGoal(ctx, gx, gy) {
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(gx - 6, gy - 160, 12, 160);
      const wave = Math.sin(this.animTime * 8) * 3;
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(gx + 6, Math.round(gy - 154 + wave), 68, 40);
      ctx.strokeStyle = '#090e09';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx + 6, Math.round(gy - 154 + wave), 68, 40);
      ctx.fillStyle = '#0a0f0a';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GOAL', gx + 40, Math.round(gy - 134 + wave));

      ctx.fillStyle = '#6b3e22';
      ctx.fillRect(gx - 28, gy - 12, 56, 12);
      ctx.fillStyle = '#ff591a';
      ctx.fillRect(gx - 15, gy - 34, 30, 24);
      ctx.fillStyle = Math.floor(this.animTime * 12) % 2 === 0 ? '#ffd22b' : '#fff494';
      ctx.fillRect(gx - 8, gy - 28, 16, 15);
    }

    _drawPlayer(ctx, assets) {
      const p = this.player;

      for (let i = 0; i < p.afterimages.length; i++) {
        const g = p.afterimages[i];
        const spr = assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump');
        if (!spr) continue;
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.55;
        ctx.translate(Math.round(g.x), Math.round(g.y - 46));
        if (g.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(spr, -37, -48, 74, 96);
        ctx.restore();
      }

      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) return;

      if (p.shieldActive) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 8);
        const cy = p.y - (p.ducking ? 24 : 46);
        const rad = 47 + pulse * 3;
        ctx.save();
        ctx.fillStyle = `rgba(255, 210, 43, ${(0.15 + pulse * 0.08).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(p.x, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, cy, rad - 5, -Math.PI * 0.82, -Math.PI * 0.36);
        ctx.stroke();
        ctx.restore();
      }

      let spr = null;
      if (!p.grounded) {
        if (p.jumpsUsed >= 2 && p.vy < 140) {
          spr = assets.get('runPlayerDoubleJump') || assets.get('playerUp');
        } else if (p.vy > 110) {
          spr = assets.get('runPlayerFall') || assets.get('runPlayerJump');
        } else {
          spr = assets.get('runPlayerJump') || assets.get('playerRight');
        }
      } else if (p.ducking) {
        spr = assets.get('runPlayerDuck') || assets.get('playerRight');
      } else if (Math.abs(p.vx) > 25) {
        spr = assets.getAnimFrame('runnerRun', this.animTime, 13, 'playerRight');
      } else {
        spr = assets.get('playerIdle');
      }

      const drawW = p.ducking ? 90 : 74;
      const drawH = p.ducking ? 58 : 96;
      if (p.ducking && (Math.abs(p.vx) > 85 || p.slideAttackTimer > 0)) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 218, 66, 0.55)';
        const dir = p.facing;
        ctx.fillRect(Math.round(p.x - dir * 48), Math.round(p.y - 34), 26, 4);
        ctx.fillRect(Math.round(p.x - dir * 56), Math.round(p.y - 20), 32, 4);
        ctx.restore();
      }
      ctx.save();
      if (p.barrelLaunchTimer > 0.18 && !p.grounded) {
        // Blazing Golden Cannonball Spin Aura during Donkey-Kong-Country Barrel Flight!
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 218, 64, 0.88)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(Math.round(p.x), Math.round(p.y - 44), 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 140, 32, 0.22)';
        ctx.fill();
        ctx.restore();
        ctx.translate(Math.round(p.x), Math.round(p.y - 44));
        ctx.rotate((0.85 - p.barrelLaunchTimer) * 18 * (p.vx >= 0 ? 1 : -1));
        ctx.scale(p.facing < 0 ? -1 : 1, 1);
        if (spr) ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (p.onSwingVine) {
        // Dynamic Tarzan Vine-Swinging Tilt anchored right at the Bushwalker's raised hands!
        const sv = p.onSwingVine;
        const holdSpr = assets.get('runPlayerJump') || assets.get('playerUp') || spr;
        ctx.translate(Math.round(p.x), Math.round(p.y - 52));
        ctx.rotate(-sv.angle * 0.68);
        ctx.scale(p.scaleX * (p.facing < 0 ? -1 : 1), p.scaleY);
        if (holdSpr) ctx.drawImage(holdSpr, -drawW / 2, -26, drawW, drawH);
      } else if (p.wallSliding && !p.grounded) {
        // Crisp Modern Wall-Slide Brace Pose (pressed against wall with subtle outward spring lean!)
        const wallSpr = assets.get('runPlayerJump') || assets.get('runPlayerFall') || spr;
        ctx.translate(Math.round(p.x + p.wallDir * 4), Math.round(p.y - 44));
        ctx.rotate(-p.wallDir * 0.14);
        ctx.scale(p.scaleX * (p.wallDir > 0 ? -1 : 1), p.scaleY);
        if (wallSpr) ctx.drawImage(wallSpr, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.translate(Math.round(p.x), Math.round(p.y + (p.ducking ? 4 : 3)));
        if (Math.abs(p.leanAngle || 0) > 0.004) ctx.rotate(p.leanAngle);
        ctx.scale(p.scaleX * (p.facing < 0 && spr !== assets.get('playerIdle') ? -1 : 1), p.scaleY);
        if (spr) ctx.drawImage(spr, -drawW / 2, -drawH, drawW, drawH);
      }
      ctx.restore();
    }

    _drawWallPillar(ctx, wp) {
      const lv = this.level;
      const x = Math.round(wp.x);
      const y = Math.round(wp.y);
      const w = Math.round(wp.w);
      const h = Math.round(wp.h);
      const style = wp.style || (lv.isGorge ? 'sandstone' : lv.isRidge ? 'ridge' : lv.isBillabong ? 'timber' : lv.isHollow ? 'hollow' : lv.isBonus ? 'gold' : 'gum');

      const palettes = {
        gum:       { body: '#6e5038', shade: '#493121', hi: '#9c7858', cap: '#4f9c3e', grip: '#e6d7a8', rim: '#26180f' },
        sandstone: { body: '#b55630', shade: '#7a3319', hi: '#e0844f', cap: '#e69d5a', grip: '#ffe2b0', rim: '#3b160b' },
        ridge:     { body: '#8f4c32', shade: '#5c2b1a', hi: '#bd724e', cap: '#c98855', grip: '#ffd89e', rim: '#2b130a' },
        timber:    { body: '#634832', shade: '#3e2b1d', hi: '#8c6949', cap: '#42a352', grip: '#c9f0b0', rim: '#1f150e' },
        hollow:    { body: '#46384f', shade: '#2a2033', hi: '#6a5678', cap: '#478f5c', grip: '#b5f5c6', rim: '#160f1c' },
        gold:      { body: '#c48a1d', shade: '#7d520b', hi: '#f7c948', cap: '#ffe985', grip: '#fff6c4', rim: '#382204' }
      };
      const pal = palettes[style] || palettes.gum;

      ctx.save();
      // Main vertical pixel pillar body
      ctx.fillStyle = pal.body;
      ctx.fillRect(x, y, w, h);

      // Left sunlit highlight + right shadowed edge
      ctx.fillStyle = pal.hi;
      ctx.fillRect(x + 3, y + 6, Math.max(6, Math.round(w * 0.24)), h - 10);
      ctx.fillStyle = pal.shade;
      ctx.fillRect(x + w - Math.max(7, Math.round(w * 0.24)), y + 6, Math.max(7, Math.round(w * 0.24)), h - 10);

      // Subtle bark / sandstone stratification stripes
      ctx.fillStyle = pal.shade;
      for (let sy = y + 26; sy < y + h - 16; sy += 32) {
        ctx.fillRect(x + 6, sy, w - 12, 3);
      }

      // Clear vertical wall-kick grip notches along BOTH climbable edges (instant player readability!)
      ctx.fillStyle = pal.grip;
      for (let gy = y + 24; gy < y + h - 22; gy += 36) {
        ctx.fillRect(x + 1, gy, 5, 10);
        ctx.fillRect(x + w - 6, gy + 12, 5, 10);
      }

      // Mossy / sunlit landable cap on top of pillar
      ctx.fillStyle = pal.cap;
      ctx.fillRect(x - 3, y, w + 6, 12);
      ctx.fillStyle = pal.grip;
      ctx.fillRect(x - 1, y + 2, w + 2, 3);

      // Crisp dark pixel-art outline
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    _drawDashGate(ctx, dg) {
      const shakeX = dg.hitShake > 0 ? Math.sin(this.animTime * 65) * 4 : 0;
      const x = Math.round(dg.x + shakeX);
      const y = Math.round(dg.y);
      const w = Math.round(dg.w);
      const h = Math.round(dg.h);
      const isSand = dg.style === 'sandstone' || this.level.isGorge || this.level.isRidge;
      const isHollow = dg.style === 'hollow' || this.level.isHollow;

      ctx.save();
      // Main cracked barrier body
      ctx.fillStyle = isSand ? '#b54f2b' : isHollow ? '#4d3a59' : '#7a5230';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = isSand ? '#d97648' : isHollow ? '#705880' : '#a37246';
      ctx.fillRect(x + 4, y + 4, Math.max(8, Math.round(w * 0.34)), h - 8);

      // Glowing cyan energy cracks pulsing inside the brittle barrier
      const pulse = 0.65 + 0.35 * Math.sin(this.animTime * 7);
      ctx.strokeStyle = `rgba(92, 214, 255, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.25, y + 10);
      ctx.lineTo(x + w * 0.68, y + h * 0.32);
      ctx.lineTo(x + w * 0.32, y + h * 0.62);
      ctx.lineTo(x + w * 0.72, y + h - 12);
      ctx.stroke();

      // Forward cyan Dash Chevron Icon centered on barrier so player reads "DASH THROUGH!" at a glance
      const cy = y + h * 0.5;
      const cx = x + w * 0.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 10);
      ctx.lineTo(cx + 2, cy);
      ctx.lineTo(cx - 8, cy + 10);
      ctx.moveTo(cx + 1, cy - 10);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx + 1, cy + 10);
      ctx.stroke();

      ctx.strokeStyle = '#18100a';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    _drawDashRing(ctx, dr) {
      const pulse = 1 + Math.sin(dr.pulse) * 0.07;
      const ready = dr.cooldown <= 0;
      ctx.save();
      ctx.translate(Math.round(dr.x), Math.round(dr.y));
      ctx.globalAlpha = ready ? 1.0 : 0.38;

      // Soft cyan speed halo
      ctx.strokeStyle = 'rgba(92, 214, 255, 0.32)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16 * pulse, dr.r * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Crisp golden-cyan hoop
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 * pulse, dr.r * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5cd6ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9 * pulse, (dr.r - 7) * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Animated direction chevron inside ring
      const dir = dr.dir || 1;
      const shift = (((this.animTime * 42) % 16) - 8) * dir;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(shift - 7 * dir, -9);
      ctx.lineTo(shift + 5 * dir, 0);
      ctx.lineTo(shift - 7 * dir, 9);
      ctx.stroke();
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
      const p = this.player;

      ctx.save();
      ctx.fillStyle = 'rgba(8, 16, 10, 0.64)';
      ctx.fillRect(0, 0, W, 52);

      // Hearts (left)
      for (let i = 0; i < p.maxLives; i++) {
        const hx = 14 + i * 26;
        const hy = 11;
        ctx.fillStyle = i < p.lives ? '#ff3b3b' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(hx + 2, hy, 5, 5);
        ctx.fillRect(hx + 11, hy, 5, 5);
        ctx.fillRect(hx, hy + 4, 18, 6);
        ctx.fillRect(hx + 3, hy + 10, 12, 4);
        ctx.fillRect(hx + 6, hy + 14, 6, 3);
      }

      // Golden VEGEMITE SHIELD Armed Badge right beside Hearts!
      if (p.shieldActive) {
        const sx = 14 + p.maxLives * 26 + 4;
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(sx, 10, 62, 18);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, 10, 62, 18);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '6.5px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('SHIELD', sx + 31, 19.5);
      }

      // Compact Cyan DASH Ready Bar directly beneath Hearts!
      const dashReady = p.miniDashCooldown <= 0 && (p.grounded || !p.airDashUsed);
      const dashPct = p.miniDashCooldown > 0 ? Math.max(0, 1 - p.miniDashCooldown / 0.44) : dashReady ? 1 : 0.25;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(14, 34, 72, 10);
      ctx.fillStyle = dashReady ? '#5cd6ff' : '#3a718c';
      ctx.fillRect(14, 34, Math.round(72 * dashPct), 10);
      ctx.strokeStyle = '#09141a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 34, 72, 10);
      if (this.timeRemaining === null) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '7px "PressStart2P", monospace';
        ctx.fillStyle = dashReady ? '#ffffff' : 'rgba(255,255,255,0.55)';
        ctx.fillText('DASH', 92, 39);
      }

      // 3 Gum Stars (center)
      for (let i = 0; i < 3; i++) {
        const sx = W / 2 - 36 + i * 36;
        const got = this.starsCollected[i];
        this._drawPixelStar(ctx, sx, 26, 11, got ? '#ffd22b' : '#263829', got ? '#ff8c1a' : '#4a634f');
      }

      // Bonus Countdown Timer badge if active
      if (this.timeRemaining !== null) {
        const urgent = this.timeRemaining <= 5;
        ctx.fillStyle = urgent ? '#c92a2a' : '#ffd22b';
        ctx.fillRect(102, 12, 74, 28);
        ctx.strokeStyle = '#090e09';
        ctx.lineWidth = 2;
        ctx.strokeRect(102, 12, 74, 28);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '11px "PressStart2P", monospace';
        ctx.fillStyle = urgent ? '#ffffff' : '#090e09';
        ctx.fillText(this.timeRemaining.toFixed(1) + 's', 139, 27);
      }

      // Level Name & Coins (right)
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = this.level.isBonus ? '#ffd22b' : '#5cd6ff';
      ctx.fillText(this.level.name, W - 14, 18);
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`COINS: ${this.coinsCollected}`, W - 14, 37);

      // Live In-Level Canopy / Classic Ambush Counter Pill
      const activeAmbush = this._getActiveAmbushZone();
      if (activeAmbush) {
        const pw = 276;
        const px = W / 2 - pw / 2;
        const py = 58;
        ctx.fillStyle = 'rgba(12, 24, 14, 0.88)';
        ctx.fillRect(px, py, pw, 28);
        ctx.strokeStyle = '#ff4b2b';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, 28);
        ctx.textAlign = 'center';
        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(
          `${activeAmbush.classicStyle ? 'CLASSIC DROP' : 'AMBUSH'}: ${activeAmbush.clearedCount} / ${activeAmbush.targetCount} BEARS`,
          W / 2,
          py + 15
        );
      }

      // Live In-Level Red-Dirt Bush Run Stampede Progress Bar!
      const activeStampede = this._getActiveStampedeZone();
      if (activeStampede) {
        const pct = Math.max(
          0,
          Math.min(1, (this.player.x - activeStampede.startX) / Math.max(1, activeStampede.endX - activeStampede.startX))
        );
        const pw = 290;
        const px = W / 2 - pw / 2;
        const py = 58;
        ctx.fillStyle = 'rgba(28, 12, 6, 0.88)';
        ctx.fillRect(px, py, pw, 34);
        ctx.strokeStyle = '#ff9c3b';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(px + 14, py + 22, pw - 28, 6);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(px + 14, py + 22, Math.round((pw - 28) * pct), 6);
        ctx.textAlign = 'center';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`BUSH RUN STAMPEDE: ${Math.round(pct * 100)}%`, W / 2, py + 12);
      }

      // Live In-Level OVERDRIVE RIVER BARGE Progress Bar (Level 1-4!)
      const activeBarge = this._getActiveRiverBarge();
      if (activeBarge) {
        const pct = Math.max(
          0,
          Math.min(1, (activeBarge.x - activeBarge.startX) / Math.max(1, activeBarge.endX - activeBarge.startX))
        );
        const pw = 290;
        const px = W / 2 - pw / 2;
        const py = 58;
        ctx.fillStyle = 'rgba(8, 32, 36, 0.88)';
        ctx.fillRect(px, py, pw, 34);
        ctx.strokeStyle = '#5ce6df';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(px + 14, py + 22, pw - 28, 6);
        ctx.fillStyle = '#5ce6df';
        ctx.fillRect(px + 14, py + 22, Math.round((pw - 28) * pct), 6);
        ctx.textAlign = 'center';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`WHITEWATER RAPIDS: ${Math.round(pct * 100)}%`, W / 2, py + 12);
      }

      // Live Twin Alpha Boss Health Bar (Level 1-5 Fortress Finale!)
      const activeBossArena = this._getActiveBossArena();
      if (activeBossArena) {
        const pw = 360;
        const px = W / 2 - pw / 2;
        const py = 56;
        ctx.fillStyle = 'rgba(24, 10, 12, 0.90)';
        ctx.fillRect(px, py, pw, 44);
        ctx.strokeStyle = '#ff6b2b';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, 44);
        ctx.textAlign = 'center';
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('TWIN ALPHA DROP BEARS', W / 2, py + 12);

        const halfW = (pw - 36) / 2;
        for (let bIdx = 0; bIdx < activeBossArena.bosses.length; bIdx++) {
          const b = activeBossArena.bosses[bIdx];
          const bx = px + 12 + bIdx * (halfW + 12);
          const ratio = Math.max(0, b.hp / b.maxHp);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(bx, py + 28, halfW, 9);
          ctx.fillStyle = b.enraged ? '#ff2929' : bIdx === 0 ? '#ff6b2b' : '#ffd22b';
          ctx.fillRect(bx, py + 28, Math.round(halfW * ratio), 9);
          ctx.font = '6.5px "PressStart2P", monospace';
          ctx.fillStyle = b.hp > 0 ? '#ffffff' : '#6c757d';
          ctx.fillText(`${b.name} ${b.hp}/${b.maxHp}`, bx + halfW / 2, py + 22);
        }
      }

      ctx.restore();
    }

    _drawHollowTerrain(ctx, s) {
      // Enchanted Moonlit Indigo Mossy Forest Floor with Glowing Bioluminescent Teal Mushrooms!
      ctx.fillStyle = '#252442';
      ctx.fillRect(s.x, s.y + 14, s.w, s.h - 14);
      ctx.fillStyle = '#181830';
      ctx.fillRect(s.x, s.y + 56, s.w, s.h - 56);
      ctx.fillStyle = '#0e0f20';
      ctx.fillRect(s.x, s.y + 112, s.w, s.h - 112);
      // Twisted glowing root strata
      for (let px = s.x + 14; px < s.x + s.w - 22; px += 50) {
        ctx.fillStyle = '#383862';
        ctx.fillRect(px, s.y + 28, 28, 10);
        ctx.fillStyle = '#244a4c';
        ctx.fillRect(px + 18, s.y + 68, 20, 8);
      }
      // Lush moonlit silver-teal mossy grass lip
      ctx.fillStyle = '#123836';
      ctx.fillRect(s.x, s.y + 10, s.w, 8);
      ctx.fillStyle = '#287a68';
      ctx.fillRect(s.x, s.y, s.w, 12);
      ctx.fillStyle = '#62e0b4';
      ctx.fillRect(s.x + 2, s.y, s.w - 4, 5);
      // Tiny glowing bioluminescent teal mushrooms along the mossy bank!
      for (let mx = s.x + 36; mx < s.x + s.w - 36; mx += 135) {
        ctx.fillStyle = '#b9ffe8';
        ctx.fillRect(mx, s.y - 10, 4, 10);
        ctx.fillStyle = '#48f5c8';
        ctx.fillRect(mx - 4, s.y - 14, 12, 6);
        ctx.fillStyle = 'rgba(72, 245, 200, 0.22)';
        ctx.beginPath();
        ctx.arc(mx + 2, s.y - 10, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawSwingVine(ctx, sv) {
      const held = this.player.onSwingVine === sv;
      const sinA = Math.sin(sv.angle);
      const cosA = Math.cos(sv.angle);
      const tipX = sv.x + sinA * sv.length;
      const tipY = sv.topY + cosA * sv.length;
      // Lock the top of every canopy vine seamlessly into the top-of-canvas canopy (zero gap or disconnect!)
      const anchorY = this.level.hasTopCanopy
        ? this._getTopCanopyY() + 52
        : sv.topY;
      // Sweeping organic vine flex passing smoothly from the top canopy straight through the player's grip!
      let midX = sv.x + sinA * sv.length * 0.52 - sv.angVel * 11;
      let midY = anchorY + (tipY - anchorY) * 0.52;
      if (held) {
        const f = sv.holdFrac;
        const hx = sv.x + sinA * sv.length * f;
        const hy = sv.topY + cosA * sv.length * f;
        // Solve quadratic Bezier control point so B(f) passes directly through the player's hands (hx, hy)!
        const denom = Math.max(0.05, 2 * (1 - f) * f);
        midX = (hx - (1 - f) * (1 - f) * sv.x - f * f * tipX) / denom;
        midY = (hy - (1 - f) * (1 - f) * anchorY - f * f * tipY) / denom;
      }
      const sweetSpot = held && Math.abs(sv.angle) > 0.30 && Math.sign(sv.angle) === Math.sign(sv.angVel) && Math.abs(sv.angVel) > 0.16;

      ctx.save();
      // Only show a standalone anchor clasp on non-canopy stages; canopy stages tuck seamlessly into the top canopy!
      if (!this.level.hasTopCanopy) {
        ctx.fillStyle = '#122422';
        ctx.beginPath();
        ctx.arc(sv.x, anchorY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5ef2a6';
        ctx.beginPath();
        ctx.arc(sv.x, anchorY, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Thick dark outline + luminous moonlit emerald-gold vine rope anchored flush at the top of the canvas!
      ctx.strokeStyle = '#0c1c18';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sv.x, anchorY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = sweetSpot ? '#ffe261' : held ? '#86ffca' : '#3ec77e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sv.x, anchorY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Lush leaf sprigs sprouting along the giant vine!
      for (let f = 0.16; f <= 0.90; f += 0.18) {
        const lx = (1 - f) * (1 - f) * sv.x + 2 * (1 - f) * f * midX + f * f * tipX;
        const ly = (1 - f) * (1 - f) * anchorY + 2 * (1 - f) * f * midY + f * f * tipY;
        const side = Math.round(f * 12) % 2 === 0 ? 1 : -1;
        ctx.fillStyle = sweetSpot ? '#ffe261' : '#6ef5b8';
        ctx.fillRect(Math.round(lx + side * 4), Math.round(ly - 4), 11 * side, 6);
      }

      // Bright golden-emerald grab loop at the tip so players spot catches from far away!
      const glowR = sweetSpot ? 26 : held ? 19 : 15 + Math.sin(this.animTime * 6 + sv.phase) * 3;
      ctx.fillStyle = sweetSpot ? 'rgba(255, 224, 72, 0.44)' : held ? 'rgba(134, 255, 202, 0.34)' : 'rgba(110, 245, 184, 0.28)';
      ctx.beginPath();
      ctx.arc(tipX, tipY, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sweetSpot || held ? '#ffd22b' : '#96ffd8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
      ctx.stroke();

      // While swinging, show a crisp 5-dot curved launch preview arc (blazes GOLD on MEGA SWING sweet-spot!)
      if (held) {
        const p = this.player;
        const launchDir = p.vx >= -25 ? 1 : -1;
        const fwd = Math.max(365, Math.abs(p.vx) * 1.45 + (sweetSpot ? 185 : 120));
        const pvx = Math.max(-590, Math.min(590, launchDir * fwd));
        const pvy = Math.min(sweetSpot ? -675 : -620, Math.max(-730, (sweetSpot ? -685 : -630) + Math.min(0, p.vy * 0.25)));
        for (let k = 1; k <= 5; k++) {
          const tt = k * 0.095;
          const dx = p.x + pvx * tt;
          const dy = p.y - 36 + pvy * tt + 0.5 * 1480 * tt * tt;
          ctx.fillStyle = sweetSpot ? `rgba(255, 218, 66, ${0.92 - k * 0.14})` : `rgba(110, 245, 184, ${0.72 - k * 0.11})`;
          ctx.beginPath();
          ctx.arc(dx, dy, sweetSpot ? 6 - k * 0.5 : 4.5 - k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawSnake(ctx, sn, assets) {
      const isCoil = sn.state === 'coil' || sn.state === 'lunge';
      const spr = assets.get(isCoil ? 'runSnakeCoil' : 'runSnakeSlither');
      const t = this.animTime;
      ctx.save();

      if (sn.kind === 'hanging') {
        // Vertical dark-crimson snake tail cord hanging down from overhead bramble anchor!
        ctx.strokeStyle = '#18141c';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(sn.x, sn.anchorY - 12);
        ctx.lineTo(sn.x, sn.y + 8);
        ctx.stroke();
        ctx.strokeStyle = '#b81d24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sn.x, sn.anchorY - 12);
        ctx.lineTo(sn.x, sn.y + 8);
        ctx.stroke();
        // Anchor leafy clump
        ctx.fillStyle = '#244d38';
        ctx.fillRect(sn.x - 24, sn.anchorY - 18, 48, 16);

        const shake = sn.state === 'coil' ? Math.sin(t * 48) * 3 : 0;
        ctx.translate(Math.round(sn.x + shake), Math.round(sn.y + 18));
        if (spr) ctx.drawImage(spr, -36, -36, 72, 72);
        if (sn.state === 'coil') {
          ctx.fillStyle = '#ffd22b';
          ctx.font = '14px "PressStart2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('!', 0, -40);
        }
      } else {
        const shake = sn.state === 'coil' ? Math.sin(t * 50) * 3 : 0;
        const slitherSquash = sn.state === 'patrol' ? 1 + Math.sin(t * 11 + sn.x * 0.05) * 0.05 : 1;
        // Grounded contact shadow sitting flush on the mossy turf!
        ctx.fillStyle = 'rgba(10, 6, 18, 0.48)';
        ctx.beginPath();
        ctx.ellipse(sn.x, sn.y + 2, isCoil ? 32 : 48, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Anchor directly at ground level (sn.y + 2) so tight-cropped snake bellies hug the earth!
        ctx.translate(Math.round(sn.x + shake), Math.round(sn.y + 2));
        // Sprites face LEFT by default -> flip horizontally when facing RIGHT!
        ctx.scale((sn.dir > 0 ? -1 : 1) * slitherSquash, 2 - slitherSquash);
        if (spr) {
          const w = isCoil ? 72 : 108;
          const h = isCoil ? 70 : 34;
          ctx.drawImage(spr, -w / 2, -h, w, h);
        } else {
          ctx.fillStyle = '#1f1c24';
          ctx.fillRect(-44, -24, 88, 24);
        }
        if (sn.state === 'coil') {
          ctx.scale(sn.dir > 0 ? -1 : 1, 1);
          ctx.fillStyle = '#ff3814';
          ctx.font = '14px "PressStart2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('!', 0, -78);
        }
      }
      ctx.restore();
    }

    _drawBramble(ctx, br) {
      ctx.save();
      const x = Math.round(br.x);
      const y = Math.round(br.y);
      ctx.fillStyle = '#1b0c24';
      ctx.fillRect(x, y + 6, br.w, br.h - 6);
      ctx.fillStyle = '#4a1b5c';
      ctx.fillRect(x + 3, y + 8, br.w - 6, br.h - 10);
      // Sharp glowing purple-magenta bramble thorns along top!
      for (let tx = x + 6; tx < x + br.w - 10; tx += 18) {
        ctx.fillStyle = '#1b0c24';
        ctx.beginPath();
        ctx.moveTo(tx - 2, y + 10);
        ctx.lineTo(tx + 6, y - 6);
        ctx.lineTo(tx + 14, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e048b8';
        ctx.beginPath();
        ctx.moveTo(tx + 1, y + 8);
        ctx.lineTo(tx + 6, y - 2);
        ctx.lineTo(tx + 11, y + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawLeafSwitch(ctx, ls) {
      const x = Math.round(ls.x);
      const y = Math.round(ls.y + Math.sin(this.animTime * 4) * 4);
      ctx.save();
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 44);
      glow.addColorStop(0, ls.activated ? 'rgba(110, 245, 184, 0.7)' : 'rgba(255, 218, 66, 0.7)');
      glow.addColorStop(1, 'rgba(255, 218, 66, 0.0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 44, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#182419';
      ctx.fillRect(x - 20, y - 20, 40, 40);
      ctx.fillStyle = ls.activated ? '#42e66a' : '#ffd22b';
      ctx.fillRect(x - 16, y - 16, 32, 32);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '14px "PressStart2P", monospace';
      ctx.fillStyle = '#182419';
      ctx.fillText('★', x, y + 1);
      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = ls.activated ? '#6ef5b8' : '#ffd22b';
      ctx.fillText(ls.activated ? '1-★ UNLOCKED!' : 'SECRET SWITCH', x, y - 30);
      ctx.restore();
    }

    _drawRidgeTerrain(ctx, s) {
      // Rugged Outback Twilight Ridge Granite topped with Iron-Riveted Fortress Timber Decking!
      ctx.fillStyle = '#5c2318';
      ctx.fillRect(s.x, s.y + 18, s.w, s.h - 18);
      ctx.fillStyle = '#3d1510';
      ctx.fillRect(s.x, s.y + 62, s.w, s.h - 62);
      ctx.fillStyle = '#240b0a';
      ctx.fillRect(s.x, s.y + 116, s.w, s.h - 116);
      // Angular crimson-sandstone cliff strata
      for (let px = s.x + 12; px < s.x + s.w - 24; px += 52) {
        ctx.fillStyle = '#873620';
        ctx.fillRect(px, s.y + 30, 30, 14);
        ctx.fillStyle = '#6b281a';
        ctx.fillRect(px + 20, s.y + 76, 24, 14);
      }
      // Weathered Outback Fortress Timber Decking + Iron Rivets along the top surface!
      ctx.fillStyle = '#1f0e08';
      ctx.fillRect(s.x, s.y + 14, s.w, 6);
      ctx.fillStyle = '#734122';
      ctx.fillRect(s.x, s.y, s.w, 15);
      ctx.fillStyle = '#a8673a';
      ctx.fillRect(s.x + 2, s.y, s.w - 4, 5);
      ctx.fillStyle = '#361b0c';
      for (let rx = s.x + 24; rx < s.x + s.w - 8; rx += 28) {
        ctx.fillRect(rx, s.y + 2, 3, 12);
        ctx.fillStyle = '#c8c4bc';
        ctx.fillRect(rx - 10, s.y + 6, 4, 4);
        ctx.fillStyle = '#361b0c';
      }
    }

    _drawSignFlip(ctx, sf) {
      // Iconic Spring-Loaded Giant Orange Australian Drop-Bear Warning Sign Catapult!
      const x = Math.round(sf.x);
      const y = Math.round(sf.y);
      const springBoost = sf.springAnim > 0 ? Math.sin(sf.springAnim * 28) * 0.45 : 0;
      const baseTilt = sf.dir > 0 ? -0.34 : 0.34;
      ctx.save();
      // Coiled steel hinge base bolted to fortress planks
      ctx.fillStyle = '#2b2420';
      ctx.fillRect(x - 24, y - 10, 48, 10);
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 10);
      ctx.lineTo(x + 10, y - 18);
      ctx.lineTo(x - 10, y - 26);
      ctx.stroke();

      // Tilted Giant Orange Warning Sign Platform!
      ctx.translate(x, y - 24);
      ctx.rotate(baseTilt + springBoost);
      ctx.fillStyle = '#181208';
      ctx.fillRect(-38, -14, 76, 20);
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(-35, -11, 70, 14);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(-32, -11, 64, 5);
      // Directional chevron arrows painted right on the orange catapult!
      ctx.fillStyle = '#181208';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillText(sf.dir > 0 ? '▶▶' : '◀◀', 0, -3);
      ctx.restore();
    }

    _drawBossArena(ctx, ba, assets) {
      const fy = ba.floorY;
      const midX = Math.round((ba.startX + ba.endX) * 0.5);
      const active = ba.state === 'active' || ba.state === 'intro';
      const cleared = ba.state === 'cleared';
      const t = this.animTime;
      ctx.save();

      // 1. CRACKLING OUTBACK FORTRESS TORCH BRAZIERS flanking the Arena Monument!
      for (const tx of [midX - 185, midX + 185]) {
        ctx.fillStyle = '#24140c';
        ctx.fillRect(tx - 6, fy - 96, 12, 96);
        ctx.fillStyle = '#4a2b18';
        ctx.fillRect(tx - 16, fy - 104, 32, 14);
        if (active || cleared) {
          const fH = 26 + Math.sin(t * 18 + tx) * 5;
          const glow = ctx.createRadialGradient(tx, fy - 114, 4, tx, fy - 114, 72);
          glow.addColorStop(0, cleared ? 'rgba(72, 238, 122, 0.36)' : 'rgba(255, 138, 36, 0.38)');
          glow.addColorStop(1, 'rgba(255, 80, 20, 0.0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(tx, fy - 114, 72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = cleared ? '#42e66a' : '#ff4d1a';
          ctx.fillRect(tx - 10, fy - 104 - fH, 20, fH);
          ctx.fillStyle = cleared ? '#b9ffd0' : '#ffd22b';
          ctx.fillRect(tx - 6, fy - 104 - fH * 0.65, 12, fH * 0.65);
        }
      }

      // 2. GIANT TOWERING DROP BEAR WARNING SIGN MONUMENT BEHIND THE ARENA!
      ctx.fillStyle = '#24130a';
      ctx.fillRect(midX - 12, fy - 240, 24, 240);
      ctx.fillStyle = '#5c331a';
      ctx.fillRect(midX - 8, fy - 238, 16, 238);

      const signY = fy - 252;
      ctx.save();
      ctx.translate(midX, signY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#181208';
      ctx.fillRect(-56, -56, 112, 112);
      ctx.fillStyle = cleared ? '#36b557' : '#ff6b1a';
      ctx.fillRect(-50, -50, 100, 100);
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 4;
      ctx.strokeRect(-44, -44, 88, 88);
      ctx.restore();
      ctx.fillStyle = '#181208';
      ctx.fillRect(midX - 24, signY - 14, 48, 30);
      ctx.fillRect(midX - 36, signY - 24, 18, 18);
      ctx.fillRect(midX + 18, signY - 24, 18, 18);
      ctx.fillStyle = active ? '#ff1e1e' : cleared ? '#7cf59a' : '#ffd22b';
      ctx.fillRect(midX - 15, signY - 5, 10, 9);
      ctx.fillRect(midX + 5, signY - 5, 10, 9);

      // 3. Iron-Banded Timber Fortress Barricades at left & right edges while Active!
      if (ba.gateProgress > 0.01) {
        const gh = Math.round(280 * ba.gateProgress);
        for (const gx of [ba.startX + 6, ba.endX - 22]) {
          ctx.fillStyle = '#1f0d06';
          ctx.fillRect(gx, fy - gh, 18, gh);
          ctx.fillStyle = '#6b361a';
          ctx.fillRect(gx + 3, fy - gh + 3, 12, gh - 3);
          ctx.fillStyle = '#ff4b2b';
          for (let sy = fy - gh + 18; sy < fy - 10; sy += 34) {
            ctx.fillRect(gx - 3, sy, 24, 7);
          }
        }
      }

      // 4. Expanding Ground-Slam Shockwave Ripples!
      for (let i = 0; i < this.bossShockwaves.length; i++) {
        const sw = this.bossShockwaves[i];
        ctx.fillStyle = '#ff4b2b';
        ctx.fillRect(Math.round(sw.x - 18), Math.round(sw.y - 22), 36, 22);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(Math.round(sw.x - 12), Math.round(sw.y - 28), 24, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sw.x - 6), Math.round(sw.y - 24), 12, 8);
      }

      // 5. THE TWIN ALPHA DROP BEARS (Distinct silhouettes, danger telegraphs, afterimages & overhead HP pips!)
      for (let j = 0; j < ba.bosses.length; j++) {
        const b = ba.bosses[j];
        if (b.state === 'defeated') continue;
        if (ba.state === 'idle') continue; // leap down dramatically on arena entry!

        const isAir = b.state === 'leap' || b.state === 'intro_drop' || b.state === 'clash_setup';
        const isChargeTel = b.state === 'tel_charge' || b.state === 'tel_clash';
        const isLeapTel = b.state === 'tel_leap';
        const isDizzy = b.state === 'dizzy';
        const isCharger = b.style === 'charger';

        // Crisp Attack Telegraph Overlays (Red Charge Danger Lane / Pulsing Slam Crosshair!)
        if (isChargeTel) {
          const blink = 0.35 + 0.35 * Math.sin(t * 28);
          ctx.fillStyle = `rgba(255, 56, 20, ${blink.toFixed(2)})`;
          const laneX = b.dir > 0 ? b.x + 36 : ba.startX + 30;
          const laneW = b.dir > 0 ? ba.endX - 30 - (b.x + 36) : b.x - 36 - (ba.startX + 30);
          if (laneW > 10) {
            ctx.fillRect(Math.round(laneX), fy - 12, Math.round(laneW), 10);
          }
        }
        if (isLeapTel || b.state === 'leap') {
          const rx = Math.round(b.targetX);
          const pulse = 0.5 + 0.5 * Math.sin(t * 22);
          ctx.strokeStyle = `rgba(255, 210, 43, ${(0.55 + pulse * 0.4).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(rx, fy + 2, 46 + pulse * 8, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Motion Afterimages during fast charges & leaps
        for (let a = 0; a < b.afterimages.length; a++) {
          const ag = b.afterimages[a];
          const aSpr = assets.get('runBearWalk1');
          if (!aSpr) continue;
          ctx.save();
          ctx.globalAlpha = ag.alpha * 0.35;
          ctx.translate(Math.round(ag.x), Math.round(ag.y - 50));
          if (ag.dir > 0) ctx.scale(-1, 1);
          ctx.drawImage(aSpr, -52, -52, 104, 104);
          ctx.restore();
        }

        if (b.flashTimer > 0 && Math.floor(t * 28) % 2 === 0) continue;

        const shakeX = isChargeTel || isLeapTel ? Math.sin(t * 52) * 4 : 0;

        // Ground shadow
        ctx.fillStyle = isAir ? 'rgba(255, 75, 43, 0.38)' : 'rgba(20, 8, 6, 0.42)';
        ctx.beginPath();
        ctx.ellipse(b.x, fy + 3, isAir ? 44 : 38, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Enraged / Telegraph Aura
        if (b.enraged || isChargeTel || isLeapTel) {
          ctx.fillStyle = b.enraged ? 'rgba(255, 40, 20, 0.30)' : 'rgba(255, 200, 40, 0.24)';
          ctx.beginPath();
          ctx.arc(b.x, b.y - 48, 58, 0, Math.PI * 2);
          ctx.fill();
        }

        const spr = isAir
          ? assets.getAnimFrame('runnerDropBear', t, 10, 'runBearDrop1')
          : assets.getAnimFrame(
              'runnerWalkBear',
              t,
              b.state === 'charge' || b.state === 'clash_charge' ? 18 : 8,
              'runBearWalk1'
            );

        const drawW = isCharger ? 116 : 102;
        const drawH = isCharger ? 106 : 112;
        ctx.save();
        ctx.translate(Math.round(b.x + shakeX), Math.round(b.y));
        ctx.scale((b.dir > 0 ? -1 : 1) * (b.scaleX || 1), b.scaleY || 1);
        if (spr) ctx.drawImage(spr, -drawW / 2, -drawH, drawW, drawH);

        // Distinct Alpha Warrior Gear: BRUISER (Spiked Crimson Band + Shoulder Guards) vs RIPPER (Gold Lightning Band!)
        ctx.fillStyle = isCharger ? '#e02424' : '#ffd22b';
        ctx.fillRect(-26, -drawH + 20, 52, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-6, -drawH + 20, 12, 9);
        if (isCharger) {
          ctx.fillStyle = '#383d42';
          ctx.fillRect(-42, -drawH + 46, 16, 14);
          ctx.fillRect(26, -drawH + 46, 16, 14);
          ctx.fillStyle = '#d8dee6';
          ctx.fillRect(-38, -drawH + 42, 6, 6);
          ctx.fillRect(32, -drawH + 42, 6, 6);
        }
        ctx.restore();

        // Compact Overhead Health Pips + Telegraph / Dizzy Indicator right above each Twin!
        const pipStartX = Math.round(b.x - (b.maxHp * 11) / 2);
        const pipY = Math.round(b.y - drawH - 14);
        for (let hpI = 0; hpI < b.maxHp; hpI++) {
          ctx.fillStyle = '#140a08';
          ctx.fillRect(pipStartX + hpI * 11 - 1, pipY - 1, 9, 7);
          ctx.fillStyle = hpI < b.hp ? (b.enraged ? '#ff2929' : isCharger ? '#ff6b2b' : '#ffd22b') : '#382a2a';
          ctx.fillRect(pipStartX + hpI * 11, pipY, 7, 5);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (isChargeTel || isLeapTel) {
          ctx.font = '15px "PressStart2P", monospace';
          ctx.fillStyle = '#ff3814';
          ctx.fillText('!', b.x, pipY - 16);
        } else if (isDizzy) {
          const dOff = Math.sin(t * 12) * 16;
          ctx.font = '11px "PressStart2P", monospace';
          ctx.fillStyle = '#ffd22b';
          ctx.fillText('★', b.x - 18 + dOff, pipY - 14);
          ctx.fillText('★', b.x + 18 - dOff, pipY - 10);
        }
      }
      ctx.restore();
    }

    _drawBillabongTerrain(ctx, s) {
      // Rich mossy creek bank with terracotta sandstone strata, river pebbles & emerald-teal grass!
      ctx.fillStyle = '#6e4526';
      ctx.fillRect(s.x, s.y + 14, s.w, s.h - 14);
      ctx.fillStyle = '#4e301a';
      ctx.fillRect(s.x, s.y + 52, s.w, s.h - 52);
      ctx.fillStyle = '#332012';
      ctx.fillRect(s.x, s.y + 104, s.w, s.h - 104);
      // Warm sandstone rock blocks & mossy river cobbles
      for (let px = s.x + 12; px < s.x + s.w - 22; px += 48) {
        ctx.fillStyle = '#996034';
        ctx.fillRect(px, s.y + 26, 26, 12);
        ctx.fillStyle = '#7d7a64';
        ctx.fillRect(px + 18, s.y + 66, 20, 12);
      }
      // Lush billabong shoreline moss & emerald grass lip
      ctx.fillStyle = '#1b4728';
      ctx.fillRect(s.x, s.y + 10, s.w, 8);
      ctx.fillStyle = '#3c8f42';
      ctx.fillRect(s.x, s.y, s.w, 12);
      ctx.fillStyle = '#78d458';
      ctx.fillRect(s.x + 2, s.y, s.w - 4, 5);
      // Decorative creek reeds on the left/right edges of banks
      for (const rx of [s.x + 14, s.x + s.w - 20]) {
        ctx.fillStyle = '#2d6e32';
        ctx.fillRect(rx, s.y - 24, 4, 24);
        ctx.fillRect(rx + 6, s.y - 18, 3, 18);
        ctx.fillStyle = '#6b3e1e';
        ctx.fillRect(rx - 1, s.y - 28, 6, 10);
      }
    }

    _drawBillabongWaterBack(ctx, camX, viewW, viewH, waterY) {
      ctx.save();
      const t = this.animTime;
      const bottomY = Math.round(this.cameraY + viewH + 140);
      // Back distant turquoise water swell following steep river elevation profile!
      ctx.fillStyle = 'rgba(34, 168, 172, 0.44)';
      const step = 12;
      const startX = Math.floor((camX - 40) / step) * step;
      const endX = camX + viewW + 48;
      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let wx = startX; wx <= endX; wx += step) {
        const baseY = this._getWaterY(wx) - 6;
        const wy = baseY + Math.round(Math.sin(wx * 0.022 - t * 2.6) * 3.5);
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(endX, bottomY);
      ctx.closePath();
      ctx.fill();

      // Swaying submerged dark-teal aquatic reed silhouettes in calm sections
      const kelpStart = Math.floor((camX - 80) / 110) * 110;
      for (let kx = kelpStart; kx < camX + viewW + 80; kx += 110) {
        if (this._getWaterSlope(kx) > 0.08) continue;
        const baseY = this._getWaterY(kx) - 6;
        const sway = Math.sin(t * 2.2 + kx * 0.03) * 8;
        ctx.fillStyle = 'rgba(14, 92, 86, 0.36)';
        for (let seg = 0; seg < 6; seg++) {
          const sy = baseY + 26 + seg * 20;
          const sx = Math.round(kx + Math.sin(seg * 0.7 + t * 2.0) * (seg * 1.4) + sway * 0.3);
          ctx.fillRect(sx, sy, 8 - Math.floor(seg * 0.5), 18);
        }
      }
      ctx.restore();
    }

    _drawBillabongWater(ctx, camX, viewW, viewH, waterY) {
      ctx.save();
      const t = this.animTime;
      const bottomY = Math.round(this.cameraY + viewH + 150);
      const step = 8; // crisp 8px retro-pixel wave quantization!
      const startX = Math.floor((camX - 48) / step) * step;
      const endX = camX + viewW + 56;

      // 1. Rich 4-Stop Crystal Turquoise-to-Emerald Billabong Body following steep downhill rapids!
      const localTop = Math.round(this._getWaterY(camX + viewW * 0.5));
      const waterGrad = ctx.createLinearGradient(0, localTop - 60, 0, bottomY);
      waterGrad.addColorStop(0.0, 'rgba(92, 238, 232, 0.62)');
      waterGrad.addColorStop(0.20, 'rgba(40, 196, 198, 0.76)');
      waterGrad.addColorStop(0.55, 'rgba(18, 134, 148, 0.86)');
      waterGrad.addColorStop(1.0, 'rgba(8, 56, 74, 0.96)');

      const wavePts = [];
      for (let wx = startX; wx <= endX; wx += step) {
        const baseY = this._getWaterY(wx);
        const slope = this._getWaterSlope(wx);
        const isRapid = slope > 0.06;
        const speedMult = isRapid ? 9.5 : 3.2;
        const amp = isRapid ? 5.0 : 3.0;
        const w1 = Math.sin(wx * 0.032 - t * speedMult) * amp;
        const w2 = Math.sin(wx * 0.072 - t * (isRapid ? 14.0 : 2.1)) * (isRapid ? 3.0 : 1.8);
        const wy = Math.round((baseY + w1 + w2) / 2) * 2;
        wavePts.push({ x: wx, y: wy, slope: slope });
      }

      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let i = 0; i < wavePts.length; i++) {
        ctx.lineTo(wavePts[i].x, wavePts[i].y);
      }
      ctx.lineTo(endX, bottomY);
      ctx.closePath();
      ctx.fill();

      // 2. Diagonal Sunlit Underwater Caustic Light Shafts Refracting Through the Turquoise Creek!
      const beamStart = Math.floor((camX - 180) / 150) * 150;
      for (let bx = beamStart; bx < camX + viewW + 180; bx += 150) {
        const bTop = this._getWaterY(bx);
        const shimmer = 0.09 + 0.07 * Math.sin(t * 2.6 + bx * 0.02);
        const shift = Math.sin(t * 1.4 + bx * 0.01) * 14;
        ctx.fillStyle = `rgba(210, 255, 245, ${shimmer.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(bx + shift, bTop + 6);
        ctx.lineTo(bx + 42 + shift, bTop + 6);
        ctx.lineTo(bx - 18 + shift, bottomY);
        ctx.lineTo(bx - 64 + shift, bottomY);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Submerged Mossy Riverbed Cobbles & Darting Silver Creek Minnows (in calm pools)!
      const rockStart = Math.floor((camX - 100) / 140) * 140;
      for (let rx = rockStart; rx < camX + viewW + 120; rx += 140) {
        const bTop = this._getWaterY(rx);
        const rw = 44 + (Math.abs(rx * 13) % 34);
        const ry = bTop + 108 + (Math.abs(rx * 7) % 36);
        ctx.fillStyle = 'rgba(10, 52, 62, 0.55)';
        ctx.fillRect(rx, ry, rw, 22);
        ctx.fillStyle = 'rgba(32, 118, 112, 0.42)';
        ctx.fillRect(rx + 6, ry + 2, rw - 16, 6);
      }

      const fishStart = Math.floor((camX - 240) / 310) * 310;
      for (let fx = fishStart; fx < camX + viewW + 240; fx += 310) {
        if (this._getWaterSlope(fx) > 0.08) continue;
        const bTop = this._getWaterY(fx);
        const swimX = fx + ((t * 58 + fx * 0.3) % 240);
        const swimY = bTop + 46 + Math.sin(t * 4.5 + fx) * 10 + (Math.abs(fx) % 36);
        ctx.fillStyle = 'rgba(196, 255, 250, 0.48)';
        ctx.fillRect(Math.round(swimX), Math.round(swimY), 10, 4);
        ctx.fillRect(Math.round(swimX - 4), Math.round(swimY - 1), 4, 6);
      }

      // 4. Rising Crystal Air-Bubbles
      const bubStart = Math.floor((camX - 60) / 96) * 96;
      for (let bx = bubStart; bx < camX + viewW + 80; bx += 96) {
        const bTop = this._getWaterY(bx);
        const rise = ((t * 36 + Math.abs(bx * 0.7)) % 110);
        const by = bTop + 122 - rise;
        const bxWob = bx + Math.sin(t * 5 + bx) * 5;
        ctx.fillStyle = 'rgba(218, 255, 252, 0.52)';
        ctx.fillRect(Math.round(bxWob), Math.round(by), 4, 4);
      }

      // 5. Crisp 2-Tone Pixelated White-Aqua Surface Foam Crest + ROARING STEEP WHITEWATER RAPIDS SURF!
      for (let i = 0; i < wavePts.length - 1; i++) {
        const pt = wavePts[i];
        const isRapid = pt.slope > 0.06;
        const isCascade = pt.slope > 0.32;

        // Bright cyan subsurface refraction band (thicker & frothy in rapids!)
        ctx.fillStyle = isRapid ? 'rgba(196, 255, 252, 0.85)' : 'rgba(128, 252, 246, 0.72)';
        ctx.fillRect(pt.x, pt.y + 4, step, isRapid ? 10 : 5);
        // Sparkling frothy white-aqua top lip
        ctx.fillStyle = isRapid ? 'rgba(255, 255, 255, 0.96)' : 'rgba(232, 255, 252, 0.90)';
        ctx.fillRect(pt.x, pt.y, step, isRapid ? 6 : 4);

        // Racing diagonal whitewater current streaks & billowing waterfall cascade plumes!
        if (isRapid && (i + Math.floor(t * 18)) % 4 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
          ctx.fillRect(pt.x, pt.y + 14 + (i % 3) * 14, 18, 4);
        }
        if (isCascade) {
          ctx.fillStyle = 'rgba(244, 255, 255, 0.78)';
          const puff = Math.sin(t * 16 + i) * 5;
          ctx.beginPath();
          ctx.arc(pt.x + 4, pt.y + 10 + puff, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        // Twinkling golden-hour sunlight sparkles matching the golden waterfall glow!
        if (!isRapid && (i + Math.floor(t * 7)) % 7 === 0) {
          ctx.fillStyle = 'rgba(255, 246, 176, 0.88)';
          ctx.fillRect(pt.x, pt.y - 1, 6, 3);
        }
      }
      ctx.restore();
    }

    _drawLilyPad(ctx, lp) {
      if (lp.submergedTimer > 0) {
        // Soft underwater silhouette ripples right before it pops back up!
        ctx.save();
        ctx.strokeStyle = 'rgba(150, 255, 248, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lp.x + lp.w / 2, lp.baseY + 8, lp.w * 0.42, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }
      const py = Math.round(lp.y + lp.dipY + lp.sinkRatio * 34);
      const cx = Math.round(lp.x + lp.w / 2);
      const rx = lp.w / 2;
      ctx.save();
      // Water ripple ring beneath lily pad
      ctx.strokeStyle = lp.sinkRatio > 0.35 ? 'rgba(255, 240, 140, 0.75)' : 'rgba(190, 255, 250, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, py + 10, rx + 5 + Math.sin(this.animTime * 4 + lp.phase) * 3, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Chunky pixel-art floating emerald billabong lily pad with V-notch!
      ctx.fillStyle = '#18421c';
      ctx.beginPath();
      ctx.ellipse(cx, py + 6, rx, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lp.sinkRatio > 0.65 ? '#669e32' : '#3ea83e';
      ctx.beginPath();
      ctx.ellipse(cx, py + 3, rx - 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fe058';
      ctx.beginPath();
      ctx.ellipse(cx - 4, py + 1, rx - 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Classic lily-pad notch
      ctx.fillStyle = '#2da8ac';
      ctx.beginPath();
      ctx.moveTo(cx + rx - 2, py + 1);
      ctx.lineTo(cx + rx * 0.55, py + 5);
      ctx.lineTo(cx + rx - 2, py + 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawLotusPad(ctx, lt) {
      const bob = Math.sin(this.animTime * 2.6 + lt.phase) * 3;
      const squash = lt.squashTimer > 0 ? 0.76 : 1.0;
      const cx = Math.round(lt.x + lt.w / 2);
      const cy = Math.round(lt.y + bob + 16);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1 + (1 - squash) * 0.3, squash);
      // Wide green base pad
      ctx.fillStyle = '#18421c';
      ctx.beginPath();
      ctx.ellipse(0, 6, lt.w * 0.52, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3da33c';
      ctx.beginPath();
      ctx.ellipse(0, 3, lt.w * 0.48, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Radiant blooming pink Australian water-lily petals!
      const petals = [
        { dx: -22, dy: -6, rx: 14, ry: 9, col: '#e63c88' },
        { dx: 22, dy: -6, rx: 14, ry: 9, col: '#e63c88' },
        { dx: -12, dy: -12, rx: 13, ry: 11, col: '#ff69b4' },
        { dx: 12, dy: -12, rx: 13, ry: 11, col: '#ff69b4' },
        { dx: 0, dy: -15, rx: 14, ry: 12, col: '#ff9ed2' }
      ];
      for (const pt of petals) {
        ctx.fillStyle = '#4a0d2a';
        ctx.beginPath();
        ctx.ellipse(pt.dx, pt.dy, pt.rx + 2, pt.ry + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.ellipse(pt.dx, pt.dy, pt.rx, pt.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing golden lotus center
      ctx.fillStyle = '#ffd22b';
      ctx.beginPath();
      ctx.ellipse(0, -10, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawCrocodile(ctx, cr, assets) {
      const isSnap = cr.state === 'snap';
      const isTel = cr.state === 'telegraph';
      const spr = assets.get(isSnap ? 'runCrocSnap' : 'runCrocFloat');
      const shakeX = isTel ? Math.sin(this.animTime * 48) * 3.5 : 0;
      const bobY = Math.sin(this.animTime * 2.8 + cr.x * 0.02) * 3;
      const cx = Math.round(cr.x + cr.w / 2 + shakeX);
      const cy = Math.round(cr.y + 16 + bobY);

      ctx.save();
      // Wide animated turquoise water-wake ripple hugging the monster crocodile's belly!
      const wakePulse = Math.sin(this.animTime * 6 + cr.x * 0.04) * 5;
      ctx.fillStyle = 'rgba(218, 255, 252, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cr.y + 22, cr.w * 0.54 + wakePulse, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, cy);
      if (cr.dir < 0) ctx.scale(-1, 1);
      if (spr) {
        // Draw MASSIVE Monster Saltwater Crocodile proportionally aligned so its broad armored back sits right at cr.y!
        const drawW = cr.w + 30;
        const drawH = Math.round(drawW * 0.68);
        ctx.drawImage(spr, -drawW / 2, -drawH / 2 - (isSnap ? 14 : 4), drawW, drawH);
      } else {
        ctx.fillStyle = '#2d6e26';
        ctx.fillRect(-cr.w / 2, -16, cr.w, 34);
      }
      ctx.restore();

      // Bold `!` yellow telegraph glint right above the massive snapping snout!
      if (isTel) {
        const jx = cr.dir > 0 ? cr.x + cr.w - 38 : cr.x + 38;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px "PressStart2P", monospace';
        ctx.fillStyle = '#181208';
        ctx.fillText('!', jx + 2, cr.y - 34);
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('!', jx, cr.y - 36);
        ctx.restore();
      }
    }

    _drawRiverBarge(ctx, rb) {
      const bob = rb.state === 'active' ? Math.sin(this.animTime * 11) * 2.5 : Math.sin(this.animTime * 3.2) * 2;
      const cx = Math.round(rb.x + rb.w / 2);
      const cy = Math.round(rb.y + rb.airOffset + bob + 10);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rb.tilt || 0);
      const bx = -rb.w / 2;
      const by = -10;

      // Buoyant timber pontoon barrels underneath deck
      ctx.fillStyle = '#2e1608';
      ctx.fillRect(bx + 12, by + 16, rb.w - 24, 18);
      for (let lx = bx + 20; lx < bx + rb.w - 30; lx += 56) {
        ctx.fillStyle = '#6e3c1e';
        ctx.fillRect(lx, by + 18, 44, 14);
        ctx.fillStyle = '#995c34';
        ctx.fillRect(lx + 4, by + 20, 36, 4);
      }

      // Sturdy timber plank raft deck
      ctx.fillStyle = '#261308';
      ctx.fillRect(bx - 2, by - 2, rb.w + 4, 22);
      ctx.fillStyle = '#854e27';
      ctx.fillRect(bx, by, rb.w, 18);
      ctx.fillStyle = '#b87642';
      ctx.fillRect(bx + 3, by, rb.w - 6, 6);
      ctx.fillStyle = '#472610';
      for (let px = bx + 28; px < bx + rb.w - 10; px += 28) {
        ctx.fillRect(px, by + 2, 3, 14);
      }

      // Dynamic whitewater bow wake wave while tearing down the rapids!
      if (rb.state === 'active') {
        const wPulse = Math.sin(this.animTime * 22) * 4;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(bx + rb.w - 2, by + 18 + wPulse * 0.4, 15, Math.PI, Math.PI * 2);
        ctx.arc(bx + rb.w + 10, by + 22 - wPulse * 0.3, 10, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      // Rustic Lantern Post at bow of raft!
      const postX = bx + rb.w - 26;
      ctx.fillStyle = '#4a2912';
      ctx.fillRect(postX, by - 76, 8, 76);
      ctx.fillRect(postX - 18, by - 74, 24, 6);
      const glow = ctx.createRadialGradient(postX - 12, by - 58, 2, postX - 12, by - 58, 38);
      glow.addColorStop(0, 'rgba(255, 224, 96, 0.65)');
      glow.addColorStop(1, 'rgba(255, 196, 64, 0.0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(postX - 12, by - 58, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(postX - 17, by - 66, 10, 14);
      ctx.strokeStyle = '#1b1108';
      ctx.lineWidth = 2;
      ctx.strokeRect(postX - 17, by - 66, 10, 14);

      if (rb.state === 'docked') {
        const pulse = Math.sin(this.animTime * 5) * 4;
        ctx.fillStyle = '#182c2e';
        ctx.fillRect(bx + rb.w / 2 - 84, by - 64 + pulse, 168, 26);
        ctx.strokeStyle = '#5ce6df';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + rb.w / 2 - 84, by - 64 + pulse, 168, 26);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('RIDE RAPIDS ▶', bx + rb.w / 2, by - 51 + pulse);
      }
      ctx.restore();
    }

    _drawRapidsLog(ctx, rl) {
      ctx.save();
      const x = Math.round(rl.x);
      const y = Math.round(rl.y);
      // Hanging mossy eucalyptus river-log spanning across the rushing rapids!
      ctx.fillStyle = '#1b0f06';
      ctx.fillRect(x - 3, y - 3, rl.w + 6, rl.h + 6);
      ctx.fillStyle = '#5c341a';
      ctx.fillRect(x, y, rl.w, rl.h);
      ctx.fillStyle = '#87512b';
      ctx.fillRect(x + 6, y + 6, rl.w - 12, 16);
      ctx.fillStyle = '#3d8f34';
      ctx.fillRect(x - 2, y - 6, rl.w + 4, 12);
      ctx.fillStyle = '#7be052';
      ctx.fillRect(x + 4, y - 6, rl.w - 8, 5);
      // Clear crisp `↓ DUCK` warning badge!
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(x + rl.w / 2 - 42, y + rl.h - 26, 84, 20);
      ctx.strokeStyle = '#1b1108';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + rl.w / 2 - 42, y + rl.h - 26, 84, 20);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '7.5px "PressStart2P", monospace';
      ctx.fillStyle = '#1b1108';
      ctx.fillText('↓ DUCK!', x + rl.w / 2, y + rl.h - 15);
      ctx.restore();
    }

    _drawRapidsRock(ctx, rr) {
      ctx.save();
      const x = Math.round(rr.x);
      const y = Math.round(rr.y);
      // Jagged mossy whitewater river boulder with churning splash collar!
      ctx.fillStyle = '#1e2629';
      ctx.beginPath();
      ctx.moveTo(x - 2, y + rr.h);
      ctx.lineTo(x + 10, y + 6);
      ctx.lineTo(x + rr.w * 0.52, y - 4);
      ctx.lineTo(x + rr.w - 8, y + 10);
      ctx.lineTo(x + rr.w + 2, y + rr.h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#5c6b70';
      ctx.beginPath();
      ctx.moveTo(x + 2, y + rr.h);
      ctx.lineTo(x + 12, y + 10);
      ctx.lineTo(x + rr.w * 0.52, y + 1);
      ctx.lineTo(x + rr.w - 10, y + 14);
      ctx.lineTo(x + rr.w - 2, y + rr.h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#8fa4ab';
      ctx.fillRect(x + 16, y + 12, rr.w - 34, 14);
      // Warning mossy crest & churning white foam collar at waterline!
      ctx.fillStyle = '#4ea646';
      ctx.fillRect(x + 18, y + 4, rr.w - 36, 6);
      const fPulse = Math.sin(this.animTime * 20 + x) * 3;
      ctx.fillStyle = 'rgba(245, 255, 255, 0.90)';
      ctx.beginPath();
      ctx.ellipse(x + rr.w / 2, y + rr.h - 2, rr.w * 0.65 + fPulse, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawEntrySetPiece(ctx, et) {
      if (et.type === 'hollow_arrive') {
        // Giant Moonlit Canopy Entry Vine & Silver Moonbeam Shaft continuing directly from 1-5's hollow_descent!
        const sy = this._getSurfaceY(135);
        const pivotX = (this.level.spawn ? this.level.spawn.x : 135) - 30;
        const pivotY = 58;
        const vLen = 335;
        let ang = Math.sin(this.animTime * 1.8) * 0.14;
        if (this.entryAnim && this.entryAnim.type === 'hollow_arrive') {
          const tt = Math.min(1, this.entryAnim.timer / this.entryAnim.duration);
          ang = tt < 0.62 ? -0.82 + (tt / 0.62) * 1.48 : 0.66 * Math.cos((tt - 0.62) * 4.5);
        }
        const tipX = pivotX + Math.sin(ang) * vLen;
        const tipY = pivotY + Math.cos(ang) * vLen;
        ctx.save();
        const beam = ctx.createLinearGradient(0, 0, 0, sy);
        beam.addColorStop(0, 'rgba(164, 152, 255, 0.44)');
        beam.addColorStop(0.65, 'rgba(110, 245, 184, 0.14)');
        beam.addColorStop(1, 'rgba(110, 245, 184, 0.0)');
        ctx.fillStyle = beam;
        ctx.fillRect(pivotX - 65, 0, 155, sy);
        // Glowing moonlit entry vine!
        ctx.strokeStyle = '#0e241d';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.strokeStyle = '#6ef5b8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }
      if (et.type === 'ridge_arrive') {
        // Ascending Outback Timber Footbridge & turquoise Billabong mist on left edge (continues directly from 1-4!)
        const sy = this._getSurfaceY(60);
        ctx.save();
        const mist = ctx.createLinearGradient(0, sy - 10, 0, sy + 200);
        mist.addColorStop(0, 'rgba(92, 232, 224, 0.0)');
        mist.addColorStop(1, 'rgba(92, 232, 224, 0.45)');
        ctx.fillStyle = mist;
        ctx.fillRect(-40, sy - 10, 140, 210);
        ctx.translate(-36, sy + 26);
        ctx.rotate(-0.18);
        ctx.fillStyle = '#2d1609';
        ctx.fillRect(0, -6, 130, 18);
        ctx.fillStyle = '#7d4a26';
        ctx.fillRect(2, -4, 126, 14);
        ctx.fillStyle = '#b57442';
        ctx.fillRect(4, -4, 122, 5);
        ctx.restore();
        return;
      }
      if (et.type === 'creek_splash') {
        // Red-Dirt Gorge Terracotta Cliff & Sparkling Cascading Waterfall on left edge (visually continues from 1-3!)
        const t = this.animTime;
        const wy = this.level.waterY || 690;
        ctx.save();
        // Terracotta Red-Dirt Gorge sandstone cliff face behind spawn
        ctx.fillStyle = '#521a0c';
        ctx.fillRect(-40, 120, 92, wy - 80);
        ctx.fillStyle = '#8a341a';
        ctx.fillRect(-40, 130, 80, wy - 90);
        ctx.fillStyle = '#bd5428';
        ctx.fillRect(-30, 130, 56, 26);
        // Cascading turquoise-white waterfall pouring off the Red-Dirt cliff into the Billabong!
        const wfGrad = ctx.createLinearGradient(0, 150, 0, wy + 10);
        wfGrad.addColorStop(0, 'rgba(218, 255, 252, 0.85)');
        wfGrad.addColorStop(0.5, 'rgba(92, 232, 224, 0.78)');
        wfGrad.addColorStop(1, 'rgba(240, 255, 255, 0.92)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(14, 156, 44, wy - 146);
        // Animated rushing white waterfall streaks
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        for (let k = 0; k < 5; k++) {
          const sy = 160 + ((t * 360 + k * 105) % (wy - 165));
          ctx.fillRect(18 + (k % 3) * 12, Math.round(sy), 6, 36);
        }
        // Billowing mist cloud at base of waterfall
        for (let m = 0; m < 4; m++) {
          const pulse = Math.sin(t * 7 + m * 1.5) * 4;
          ctx.fillStyle = 'rgba(232, 255, 254, 0.78)';
          ctx.beginPath();
          ctx.arc(16 + m * 16, wy + pulse, 18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawExitSetPiece(ctx, ex, gx, gy) {
      const t = this.animTime;
      ctx.save();
      if (ex.type === 'creek_dive') {
        // Sunset Canyon Waterfall Diving Pier overlooking shimmering turquoise Billabong mist below!
        // Sparkling turquoise creek waterfall mist rising along right cliff abyss (previews 1-4!)
        const mistGrad = ctx.createLinearGradient(0, gy + 10, 0, gy + 260);
        mistGrad.addColorStop(0, 'rgba(92, 232, 224, 0.0)');
        mistGrad.addColorStop(0.55, 'rgba(92, 232, 224, 0.42)');
        mistGrad.addColorStop(1, 'rgba(180, 255, 250, 0.78)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(gx + 30, gy + 10, 260, 250);

        // Wooden Sunset Lookout Diving Pier extending off the red-dirt cliff!
        ctx.fillStyle = '#2d1609';
        ctx.fillRect(gx - 8, gy - 6, 138, 18);
        ctx.fillStyle = '#7d4a26';
        ctx.fillRect(gx - 6, gy - 4, 134, 14);
        ctx.fillStyle = '#b57442';
        ctx.fillRect(gx - 4, gy - 4, 130, 5);
        ctx.fillStyle = '#4a2912';
        ctx.fillRect(gx + 10, gy + 10, 12, 46);
        ctx.fillRect(gx + 82, gy + 10, 12, 34);

        // Glowing Turquoise-Gold Arrow Signpost (`TO BILLABONG ▼`)
        ctx.fillStyle = '#3b1e0e';
        ctx.fillRect(gx - 2, gy - 118, 10, 118);
        const bob = Math.sin(t * 5) * 4;
        ctx.fillStyle = '#123236';
        ctx.fillRect(gx - 68, gy - 144 + bob, 148, 34);
        ctx.strokeStyle = '#5ce6df';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx - 68, gy - 144 + bob, 148, 34);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(ex.label || 'TO BILLABONG ▼', gx + 6, gy - 127 + bob);
      } else if (ex.type === 'ridge_sprint') {
        // Ascending Outback Ridge Trail Footbridge & Orange Warning-Sign Trailhead (previews 1-5!)
        ctx.save();
        ctx.translate(gx - 10, gy);
        ctx.rotate(-0.14);
        ctx.fillStyle = '#2d1609';
        ctx.fillRect(0, -6, 165, 18);
        ctx.fillStyle = '#7d4a26';
        ctx.fillRect(2, -4, 161, 14);
        ctx.fillStyle = '#b57442';
        ctx.fillRect(4, -4, 157, 5);
        ctx.restore();

        // Trailhead Signpost with iconic mini Warning-Sign Diamond!
        ctx.fillStyle = '#3b1e0e';
        ctx.fillRect(gx + 6, gy - 124, 10, 124);
        const bob = Math.sin(t * 5) * 4;
        ctx.fillStyle = '#2d180a';
        ctx.fillRect(gx - 56, gy - 148 + bob, 140, 34);
        ctx.strokeStyle = '#ff9c3b';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx - 56, gy - 148 + bob, 140, 34);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(ex.label || '1-5 RIDGE ▶', gx + 14, gy - 131 + bob);
      } else if (ex.type === 'hollow_descent') {
        // Cinematic Moonlit Cliffside Vine-Drop Overlook into 1-6: Bramble Hollow!
        // 1. Rising midnight-indigo & bioluminescent emerald mist below the ridge cliff!
        const mist = ctx.createLinearGradient(0, gy - 40, 0, gy + 280);
        mist.addColorStop(0, 'rgba(32, 24, 72, 0.0)');
        mist.addColorStop(0.45, 'rgba(72, 58, 155, 0.48)');
        mist.addColorStop(1, 'rgba(78, 224, 172, 0.72)');
        ctx.fillStyle = mist;
        ctx.fillRect(gx + 55, gy - 40, 320, 320);

        // 2. Moonlit overhanging eucalyptus timber bough + GIANT glowing descent vine!
        const pivotX = gx + 135;
        const pivotY = gy - 315;
        const vLen = 250;
        let vineAng = Math.sin(t * 2.1) * 0.24 - 0.14;
        if (this.exitAnim && this.exitAnim.type === 'hollow_descent') {
          const et = Math.min(1, this.exitAnim.timer / this.exitAnim.duration);
          if (et >= 0.28 && et < 0.72) {
            vineAng = -0.42 + ((et - 0.28) / 0.44) * 1.18;
          } else if (et >= 0.72) {
            vineAng = 0.76 - (et - 0.72) * 0.8;
          } else {
            vineAng = -0.42;
          }
        }
        const tipX = pivotX + Math.sin(vineAng) * vLen;
        const tipY = pivotY + Math.cos(vineAng) * vLen;

        // Overhead timber bough extending from the cliff top
        ctx.fillStyle = '#18142b';
        ctx.fillRect(gx + 10, pivotY - 14, 175, 22);
        ctx.fillStyle = '#2d4f48';
        ctx.fillRect(gx + 14, pivotY - 10, 165, 12);
        // Hanging moonlit vine!
        ctx.strokeStyle = '#0e221c';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.strokeStyle = '#6ef5b8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        // Glowing golden grab loop at bottom of descent vine
        ctx.fillStyle = 'rgba(110, 245, 184, 0.34)';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 18 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Cliffside wooden diving platform & glowing moonlit `1-6 HOLLOW ▼` lantern signpost!
        ctx.fillStyle = '#26140a';
        ctx.fillRect(gx - 8, gy - 6, 108, 18);
        ctx.fillStyle = '#6e4224';
        ctx.fillRect(gx - 6, gy - 4, 104, 14);
        ctx.fillStyle = '#9e6840';
        ctx.fillRect(gx - 4, gy - 4, 100, 5);
        // Rising emerald fireflies previewing 1-6 Bramble Hollow!
        for (let f = 0; f < 6; f++) {
          const fx = gx + 90 + ((f * 41) % 180) + Math.sin(t * 2.5 + f) * 12;
          const fy = gy + 45 - ((t * 55 + f * 38) % 190);
          ctx.fillStyle = f % 2 === 0 ? '#6ef5b8' : '#b8a8ff';
          ctx.fillRect(Math.round(fx), Math.round(fy), 5, 5);
        }
        // Moonlit lantern signpost
        ctx.fillStyle = '#2b190e';
        ctx.fillRect(gx + 10, gy - 122, 10, 122);
        const bob = Math.sin(t * 5) * 4;
        ctx.fillStyle = '#161230';
        ctx.fillRect(gx - 54, gy - 152 + bob, 148, 34);
        ctx.strokeStyle = '#6ef5b8';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx - 54, gy - 152 + bob, 148, 34);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#b9ffe8';
        ctx.fillText(ex.label || '1-6 HOLLOW ▼', gx + 20, gy - 135 + bob);
      } else if (ex.type === 'ember_ascent') {
        // Ascending Crimson-Lit Solid Rocky Trailhead foreshadowing 1-7: Rainbow Campfire!
        const glow = ctx.createRadialGradient(gx + 75, gy - 55, 10, gx + 75, gy - 55, 130);
        glow.addColorStop(0, 'rgba(255, 108, 38, 0.45)');
        glow.addColorStop(1, 'rgba(255, 64, 16, 0.0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx + 75, gy - 55, 130, 0, Math.PI * 2);
        ctx.fill();

        // Solid grounded crimson-sandstone embankment extending all the way past the screen edge (340px!)
        const rampStartX = gx - 10;
        const rampLen = 340;
        const rampEndX = rampStartX + rampLen;
        const rampEndY = gy - rampLen * Math.tan(0.16);

        // Deep rocky slope fill seamlessly anchored down into the terrain slab
        ctx.fillStyle = '#2b1312';
        ctx.beginPath();
        ctx.moveTo(rampStartX, gy + 2);
        ctx.lineTo(rampEndX, rampEndY + 2);
        ctx.lineTo(rampEndX, gy + 320);
        ctx.lineTo(rampStartX, gy + 320);
        ctx.closePath();
        ctx.fill();

        // Layered stratified warm terracotta sandstone rock bands along the embankment
        ctx.fillStyle = '#5c2419';
        ctx.beginPath();
        ctx.moveTo(rampStartX + 4, gy + 12);
        ctx.lineTo(rampEndX, rampEndY + 12);
        ctx.lineTo(rampEndX, rampEndY + 46);
        ctx.lineTo(rampStartX + 4, gy + 46);
        ctx.closePath();
        ctx.fill();

        // Crisp top footpath lip matching the exact hero walk slope (-0.16 rad)
        ctx.save();
        ctx.translate(rampStartX, gy);
        ctx.rotate(-0.16);
        ctx.fillStyle = '#290e09';
        ctx.fillRect(0, -4, rampLen + 10, 14);
        ctx.fillStyle = '#9c3e1e';
        ctx.fillRect(2, -2, rampLen + 6, 10);
        ctx.fillStyle = '#e07232';
        ctx.fillRect(4, -2, rampLen + 4, 4);
        ctx.restore();

        // Trailhead signpost planted solidly beside the trail start
        ctx.fillStyle = '#3b1e0e';
        ctx.fillRect(gx + 8, gy - 126, 10, 126);
        const bob = Math.sin(t * 5) * 4;
        ctx.fillStyle = '#2d0f0a';
        ctx.fillRect(gx - 54, gy - 152 + bob, 144, 34);
        ctx.strokeStyle = '#ff6b2b';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx - 54, gy - 152 + bob, 144, 34);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(ex.label || '1-7 CAMP ▶', gx + 18, gy - 135 + bob);
      } else {
        this._drawCampfireGoal(ctx, gx, gy);
      }
      ctx.restore();
    }

    _drawPlatypus(ctx, pl, assets) {
      const spr = assets.getAnimFrame('platypusWave', this.animTime, 5, 'runPlatypus1');
      const hop = pl.hopTimer > 0 ? Math.abs(Math.sin(this.animTime * 12)) * 18 : Math.sin(this.animTime * 3) * 2;
      const px = Math.round(pl.x);
      const py = Math.round(pl.y - hop);

      ctx.save();
      // Cozy splash ring around platypus
      ctx.strokeStyle = 'rgba(150, 255, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, pl.y + 2, 32, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (spr) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spr, px - 36, py - 60, 72, 62);
      }
      // Friendly floating speech bubble!
      ctx.fillStyle = 'rgba(12, 34, 38, 0.84)';
      ctx.fillRect(px - 44, py - 88, 88, 20);
      ctx.strokeStyle = pl.greeted ? '#42e66a' : '#5ce6df';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 44, py - 88, 88, 20);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = pl.greeted ? '#42e66a' : '#ffd22b';
      ctx.fillText(pl.greeted ? "CHEERS MATE!" : "G'DAY!", px, py - 78);
      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.PlatformerEngine = PlatformerEngine;
})(window);
