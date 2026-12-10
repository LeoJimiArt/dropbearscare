/**
 * DROP BEAR SCARE 2.0 - FINAL BOSS STAGE 1-8: "CROWN OF THE ANCIENT GHOST GUM"
 *
 * A HANDCRAFTED TREE-CROWN PLATFORMING GAUNTLET + MULTI-TIERED EVOLVING BOSS ARENA!
 *
 *  ACT 1 — THE ROYAL CANOPY ASCENT (x: 0 -> 1960):
 *    Real handcrafted treetop platforming across gnarled pale Ghost-Gum boughs, timber
 *    rope bridges, a Guard Drop Bear, Giant Gum-Leaf Trampoline ascent, Spiny Echidna
 *    ridge, Cracked Royal Bark Gate (Dash/Slide-Smash!) with hidden Gum Star #1 high above,
 *    a Swinging Ghost-Gum Vine across a swirling mist chasm, and a Lantern-Lit Royal Archway
 *    with a free Vegemite Shield before entering the Grand Crown Canopy!
 *
 *  ACT 2 — CINEMATIC THRONE INTRO (x: 2040 -> 3640):
 *    Wide panoramic framing of the Grand Crown Canopy Arena between two colossal wall-kickable
 *    Ghost-Gum Trunks. King Drop Bear greets you from his throne beneath the Blood Moon and
 *    the floating Golden Vegemite Jar; 2 crisp comic dialog beats, then he slams onto the deck
 *    and 'boss' music erupts!
 *
 *  ACT 3 — EVOLVING 3-PHASE MULTI-TIERED BOSS DUEL (12 HP):
 *    Signature Creative Mechanics — 100% Player-Driven, Tactile & Readable:
 *      1. KING'S BOOMERANG CROWN: King hurls his spinning golden crown across the canopy!
 *         While the crown is flying, HIS HEAD IS BARE & UNPROTECTED ("STOMP HIS HEAD!") —
 *         dodge/slide under the crown, sprint or air-dash in, and stomp his bare head (-2 HP)!
 *      2. CYAN THUNDER ORB REFLECT: Dash or Slide into bright Cyan Orbs to bat them right
 *         back into King Drop Bear (-2 HP + DIZZY STUN!).
 *      3. CANOPY POUNCE -> STUCK BOOTS: Jump over his twin landing shockwaves and punish
 *         him while his heavy boots are stuck in the splintered bough!
 *
 *    - PHASE 1 (HP 12 -> 8): THE ROYAL CROWN DUEL
 *        Intact central timber suspension deck, curved upper Ghost-Gum boughs, side
 *        Gum-Leaf Trampolines, and wall-kickable twin Ghost-Gum trunks.
 *    - PHASE 2 (HP 8 -> 4): CANOPY COLLAPSE & VINE STORM
 *        King SMASHES the central timber bridge into flying splinters! Beneath erupts a
 *        ROARING GOLDEN THERMAL UPDRAFT (with Sky Gum Star #2 high above!), flanked by
 *        TWO SWINGING GHOST-GUM VINES and elastic Canopy Bounce-Webs! King adds High-Arc
 *        Boomerang Crown throws, Cross-Canopy Leap Slams, and telegraphed Blood-Moon Lightning!
 *    - PHASE 3 (HP 4 -> 0): GOLDEN VEGEMITE OVERDRIVE
 *        Your ally the GIANT GOLDEN WEDGE-TAILED EAGLE swoops in dropping a fresh Vegemite
 *        Shield + Heart and carving golden wind-stream passes across the upper canopy (ride
 *        the Eagle's slipstream into King for a -2 HP EAGLE SKY-STRIKE!). Airborne Dash Boost
 *        Rings ignite above the thermal updraft as King unleashes Double-Pass Boomerang Crowns,
 *        Tri-Orb Overdrive volleys, and Overdrive Meteor Pounces!
 *
 *  ACT 4 — GOLDEN SUNRISE BEAT -> FULL STORY ENDING SEQUENCE!
 *    King's crown pops skyward, the Blood Moon melts into Golden Sunrise, the Golden Vegemite
 *    Jar floats into your hero's hands, and `onLevelClear` launches StoryMode's Ending Sequence!
 *
 * Classic Mode remains 100% untouched. Zero external dependencies; runs directly via file://index.html.
 */
(function (global) {
  'use strict';

  const BOSS_DIALOG = [
    {
      speaker: 'KING DROP BEAR',
      accent: '#ff4d4d',
      text: 'YOU CLIMBED MY ANCIENT GHOST GUM?! THIS GOLDEN VEGEMITE BELONGS TO THE ROYAL CROWN!!'
    },
    {
      speaker: 'KING DROP BEAR',
      accent: '#ffd22b',
      text: 'DODGE MY BOOMERANG CROWN, RIDE THE CANOPY STORM, AND PROVE YOU ARE OUTBACK WORTHY!!'
    }
  ];

  class KingBossEngine {
    constructor(game, callbacks) {
      this.game = game;
      this.cfg = global.DBS.CONFIG;
      this.callbacks = callbacks || {};

      this.W = this.cfg.WIDTH;   // 576
      this.H = this.cfg.HEIGHT;  // 720

      // Open panoramic treetop camera (0.66x => 872x1090 world view)
      this.zoom = 0.66;
      this.viewW = Math.round(this.W / this.zoom); // ~873
      this.viewH = Math.round(this.H / this.zoom); // ~1091
      this.worldWidth = 3780;

      // Grand Crown Canopy Arena bounds (x: 2040 -> 3640, 1,600px wide!)
      this.arenaLeft = 2040;
      this.arenaRight = 3640;
      this.arenaCenter = 2840;
      this.arenaFloorY = 820;

      this.cameraX = 0;
      this.cameraY = 0;
      this.animTime = 0;
      this.state = 'approach'; // 'approach' | 'intro_cutscene' | 'fight' | 'phase_break' | 'victory'
      this.stateTimer = 0;
      this.dialogIdx = 0;
      this.dialogTyped = 0;
      this.hitStopTimer = 0;
      this.lightningFlash = 0;
      this.sunriseAlpha = 0;
      this.finished = false;
      this.bridgeBroken = false;
      this.phaseBreakTarget = 2;

      this.coinsCollected = 0;
      this.bearsDefeated = 0;
      // Star 1: Act 1 Secret High Bough | Star 2: Phase 2 Thermal Updraft | Star 3: Defeat King
      this.starsCollected = [false, false, false];

      // ==================== ACT 1: THE ROYAL CANOPY ASCENT (x: 0 -> 2040) ====================
      // Ascending handcrafted Ghost-Gum boughs & timber bridges!
      this.approachPlatforms = [
        // Starting Root Terrace
        { x: 0, y: 920, w: 390, h: 40, style: 'bough' },
        // Timber Rope Suspension Bridge 1
        { x: 390, y: 906, w: 230, h: 24, style: 'bridge' },
        // Guard Drop Bear Bough
        { x: 620, y: 892, w: 310, h: 36, style: 'bough' },
        // Upper Echidna & Bark-Seal Terrace (reached via Giant Gum-Leaf Trampoline!)
        { x: 960, y: 760, w: 390, h: 34, style: 'bough' },
        // Optional High Secret Canopy Branch above Bark Seal (holds GUM STAR #1!)
        { x: 1030, y: 585, w: 230, h: 24, style: 'high_bough', oneWay: true },
        // Safety lower leaf ledge beneath vine chasm (forgiveness path!)
        { x: 1475, y: 920, w: 150, h: 24, style: 'high_bough', oneWay: true },
        // Royal Archway & Vegemite Preparation Causeway
        { x: 1640, y: 820, w: 420, h: 42, style: 'bough' }
      ];

      // Act 1 Cracked Royal Bark Gate (Dash or Slide-Smash!)
      this.approachGate = { x: 1175, y: 760 - 118, w: 40, h: 118, broken: false, hitShake: 0 };

      // Act 1 Warm-up Enemies (1 Royal Guard Drop Bear + 1 Coiling/Leaping Spiny Echidna!)
      this.act1Enemies = [
        {
          type: 'bear',
          x: 775,
          y: 892,
          baseY: 892,
          minX: 650,
          maxX: 850,
          vx: -95,
          alive: true,
          squashedTimer: 0
        },
        {
          type: 'echidna',
          x: 1065,
          y: 760,
          baseY: 760,
          minX: 990,
          maxX: 1145,
          vx: -95,
          vy: 0,
          rot: 0,
          state: 'patrol',
          stateTimer: 1.4,
          alive: true,
          squashedTimer: 0
        }
      ];

      // Act 1 Props: Leaf Trampolines (natural 2.25 aspect!), Swinging Vine, Free Vegemite Shield, Secret Gum Star #1, Coins!
      this.approachTrampolines = [
        { x: 855, y: 892 - 34, w: 76, h: 34, anim: 0 },
        { x: 1510, y: 920 - 34, w: 76, h: 34, anim: 0 }
      ];
      this.approachVine = {
        pivotX: 1505,
        pivotY: 455,
        length: 295,
        angle: -0.35,
        angVel: 0,
        basePhase: 0,
        grabCooldown: 0
      };
      this.approachShield = { x: 1790, y: 820 - 54, collected: false };
      this.act1Star = { x: 1145, y: 525, collected: false };
      this.act1Coins = [
        { x: 250, y: 865, collected: false },
        { x: 460, y: 848, collected: false },
        { x: 545, y: 848, collected: false },
        { x: 745, y: 815, collected: false },
        { x: 910, y: 720, collected: false },
        { x: 1090, y: 530, collected: false },
        { x: 1200, y: 530, collected: false },
        { x: 1265, y: 705, collected: false },
        { x: 1455, y: 690, collected: false },
        { x: 1560, y: 690, collected: false },
        { x: 1710, y: 765, collected: false }
      ];

      // ==================== GRAND CROWN CANOPY ARENA (x: 2040 -> 3640) ====================
      // Floor splits cleanly into Left Root Deck + Center Destructible Bridge + Right Root Deck!
      this.arenaFloorLeft = { x: 2040, y: this.arenaFloorY, w: 500, h: 48, style: 'bough' };
      this.arenaCenterBridge = { x: 2540, y: this.arenaFloorY + 6, w: 600, h: 28, style: 'bridge' };
      this.arenaFloorRight = { x: 3140, y: this.arenaFloorY, w: 500, h: 48, style: 'bough' };

      // Multi-Tiered Curved Ghost-Gum Boughs inside the arena (one-way jump-through!)
      this.arenaBoughs = [
        { x: 2210, y: 650, w: 250, h: 24, baseX: 2210, sway: 0, oneWay: true, style: 'high_bough' },
        { x: 2705, y: 515, w: 270, h: 24, baseX: 2705, sway: 68, oneWay: true, style: 'high_bough' },
        { x: 3220, y: 650, w: 250, h: 24, baseX: 3220, sway: 0, oneWay: true, style: 'high_bough' }
      ];

      // Side Gum-Leaf Trampolines (natural 2.25 aspect, always active in Arena!)
      this.arenaTrampolines = [
        { x: 2090, y: this.arenaFloorY - 34, w: 76, h: 34, anim: 0 },
        { x: 3514, y: this.arenaFloorY - 34, w: 76, h: 34, anim: 0 }
      ];

      // Phase 2+ Arena Upgrades (unlocked when King shatters the Center Timber Bridge!)
      this.arenaVines = [
        { pivotX: 2635, pivotY: 250, length: 340, angle: 0.2, angVel: 0, basePhase: 0.4, grabCooldown: 0 },
        { pivotX: 3045, pivotY: 250, length: 340, angle: -0.2, angVel: 0, basePhase: 2.6, grabCooldown: 0 }
      ];
      this.centerUpdraft = { x: 2745, w: 190, topY: 260, bottomY: 1050 };
      this.chasmWebs = [
        { x: 2548, y: 925, w: 175, anim: 0 },
        { x: 2957, y: 925, w: 175, anim: 0 }
      ];
      this.skyStar2 = { x: 2840, y: 345, active: false, collected: false };

      // Phase 3 Airborne Dash Boost Rings above the Thermal Updraft!
      this.dashRings = [
        { x: 2515, y: 410, dir: 1, r: 44, cooldown: 0, pulse: 0 },
        { x: 3165, y: 410, dir: -1, r: 44, cooldown: 0, pulse: 2.1 }
      ];

      // Decorative Swinging Brass Outback Lanterns across Act 1 + Arena
      this.lanterns = [
        { x: 190, y: 780 },
        { x: 505, y: 760 },
        { x: 830, y: 745 },
        { x: 1120, y: 465 },
        { x: 1720, y: 655 },
        { x: 1955, y: 645 },
        { x: 2295, y: 480 },
        { x: 2840, y: 315 },
        { x: 3385, y: 480 }
      ];

      // Roaring 16-Bit Royal Outback Fire Braziers illuminating Act 1 Ascent & the Grand Crown Arena!
      this.braziers = [
        { x: 118, y: 920, scale: 0.95 },
        { x: 648, y: 892, scale: 0.92 },
        { x: 992, y: 760, scale: 0.92 },
        { x: 1682, y: 820, scale: 1.0 },
        { x: 1868, y: 820, scale: 1.0 },
        { x: 2188, y: this.arenaFloorY, scale: 1.05 },
        { x: 2498, y: this.arenaFloorY, scale: 1.05 },
        { x: 3182, y: this.arenaFloorY, scale: 1.05 },
        { x: 3492, y: this.arenaFloorY, scale: 1.05 }
      ];

      // Lush 16-Bit Twilight Bush Ferns tucked onto the Ghost-Gum Decks (background & foreground!)
      this.citadelFerns = [
        { x: 55, y: 920, scale: 1.0, flip: false, front: false },
        { x: 335, y: 920, scale: 0.88, flip: true, front: false },
        { x: 700, y: 892, scale: 0.92, flip: false, front: false },
        { x: 1295, y: 760, scale: 0.95, flip: true, front: false },
        { x: 1742, y: 820, scale: 0.9, flip: false, front: false },
        { x: 2135, y: this.arenaFloorY, scale: 0.95, flip: false, front: false },
        { x: 2435, y: this.arenaFloorY, scale: 0.85, flip: true, front: false },
        { x: 3245, y: this.arenaFloorY, scale: 0.85, flip: false, front: false },
        { x: 3555, y: this.arenaFloorY, scale: 0.95, flip: true, front: false },
        // Foreground depth ferns peeking along the lower deck edges
        { x: 245, y: 944, scale: 0.85, flip: true, front: true },
        { x: 895, y: 916, scale: 0.82, flip: false, front: true },
        { x: 1835, y: 844, scale: 0.88, flip: true, front: true },
        { x: 2290, y: this.arenaFloorY + 24, scale: 0.84, flip: false, front: true },
        { x: 3390, y: this.arenaFloorY + 24, scale: 0.84, flip: true, front: true }
      ];

      // Parallax Blood-Moon Storm Clouds sweeping across the high Citadel sky
      this.stormClouds = Array.from({ length: 12 }, (_, i) => ({
        x: i * 185,
        y: 52 + ((i * 59) % 190),
        w: 128 + (i % 3) * 52,
        h: 28 + (i % 2) * 12,
        speed: 12 + (i % 4) * 6
      }));

      // ==================== PLAYER (FULL STORY MODE MOVEMENT KIT) ====================
      this.player = {
        x: 100,
        y: 920,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        onOneWay: false,
        onVine: null,
        vineCooldown: 0,
        jumpsUsed: 0,
        maxJumps: 2,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        wallSliding: false,
        wallDir: 0,
        wallCoyoteTimer: 0,
        wallCoyoteDir: 0,
        wallKickLockTimer: 0,
        wallDustTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashDir: 1,
        airDashUsed: false,
        dashChainWindow: 0,
        ducking: false,
        slideAttackTimer: 0,
        slideCooldown: 0,
        dropThroughTimer: 0,
        eagleBoostTimer: 0,
        leanAngle: 0,
        lives: 4,
        maxLives: 4,
        invulnTimer: 0,
        shieldActive: false,
        scaleX: 1,
        scaleY: 1,
        afterimages: []
      };

      // ==================== KING DROP BEAR (12 HP, 3 CREATIVE PHASES) ====================
      this.boss = {
        x: 3320,
        y: 650,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: 12,
        maxHp: 12,
        phase: 1,
        action: 'throne_idle',
        actionTimer: 0,
        restTimer: 0,
        hurtTimer: 0,
        dizzyTimer: 0,
        stuckTimer: 0,
        crownOut: false,
        crownAngle: 0,
        targetX: 2840,
        targetY: this.arenaFloorY,
        patternStep: 0,
        scaleX: 1,
        scaleY: 1,
        defeated: false,
        tumbleVy: 0,
        tumbleRot: 0
      };

      // King's Signature BOOMERANG CROWN projectile!
      this.boomerangCrown = {
        active: false,
        x: 0,
        y: 0,
        startX: 0,
        startY: 0,
        apexX: 0,
        apexY: 0,
        timer: 0,
        duration: 2.35,
        passes: 1,
        spin: 0,
        highArc: false
      };

      // Giant Golden Wedge-Tailed Eagle Ally (Phase 3 + Victory!)
      this.eagleAlly = {
        active: false,
        x: 1900,
        y: 350,
        vx: 0,
        dir: 1,
        cooldown: 3.0,
        wingPhase: 0,
        boostedThisPass: false
      };

      // Floating Golden Vegemite Jar (hovers above the Royal Throne until Victory!)
      this.vegemiteJar = {
        x: this.arenaCenter,
        y: 235,
        vy: 0,
        claimed: false
      };

      // Dynamic Combat Entities
      this.shockwaves = [];
      this.orbs = [];
      this.lightnings = [];
      this.minions = [];
      this.pickups = [];
      this.debris = [];
      this.popups = [];
      this.burstParticles = [];
      this.crownFly = null;

      // Ambient storm embers & mist wisps
      this.embers = Array.from({ length: 42 }, (_, i) => ({
        x: (i * 197) % this.worldWidth,
        y: 120 + ((i * 149) % 860),
        vx: -24 - (i % 4) * 14,
        vy: -12 - (i % 3) * 9,
        size: 3 + (i % 3),
        phase: i * 0.7
      }));

      this.cameraX = 0;
      this.cameraY = 0;
    }

    /* =====================================================================
     * ACTIVE PLATFORM & VINE QUERIES
     * =================================================================== */
    _getAllPlatforms() {
      const list = [];
      for (let i = 0; i < this.approachPlatforms.length; i++) {
        list.push(this.approachPlatforms[i]);
      }
      list.push(this.arenaFloorLeft);
      if (!this.bridgeBroken) list.push(this.arenaCenterBridge);
      list.push(this.arenaFloorRight);
      for (let i = 0; i < this.arenaBoughs.length; i++) {
        list.push(this.arenaBoughs[i]);
      }
      return list;
    }

    _getActiveVines() {
      const list = [this.approachVine];
      if (this.bridgeBroken) {
        list.push(this.arenaVines[0], this.arenaVines[1]);
      }
      return list;
    }

    _getVineTip(v) {
      return {
        x: v.pivotX + Math.sin(v.angle) * v.length,
        y: v.pivotY + Math.cos(v.angle) * v.length
      };
    }

    /* =====================================================================
     * MAIN UPDATE LOOP
     * =================================================================== */
    update(dt, input) {
      this.animTime += dt;
      if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);

      // Brief impact hit-stop freeze frames for punchy boss hits!
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        this._updateParticles(dt * 0.25);
        this.game.effects.update(dt, this.cfg.STAGES[3], false);
        return;
      }

      // Gently sway center canopy bough during combat
      const centerBough = this.arenaBoughs[1];
      if (centerBough) {
        centerBough.x = centerBough.baseX + Math.sin(this.animTime * 1.15) * centerBough.sway;
      }

      // Update ambient embers & drifting Blood-Moon storm clouds
      for (let i = 0; i < this.embers.length; i++) {
        const em = this.embers[i];
        em.x += em.vx * dt;
        em.y += (em.vy + Math.sin(this.animTime * 2 + em.phase) * 14) * dt;
        if (em.x < this.cameraX - 100) em.x = this.cameraX + this.viewW + 100;
        if (em.y < 80) em.y = 980;
      }
      if (this.stormClouds) {
        for (let i = 0; i < this.stormClouds.length; i++) {
          const cl = this.stormClouds[i];
          cl.x -= cl.speed * dt;
          if (cl.x + cl.w < -80) cl.x = this.W + 220;
        }
      }

      this._updateVines(dt);
      this._updateParticles(dt);

      if (this.state === 'approach') {
        this._updatePlayer(dt, input, 0, this.worldWidth - 60);
        this._updateAct1World(dt);
        this._updateCamera(dt, this.player.x - this.viewW * 0.34, this.player.y - this.viewH * 0.62);

        // Entering the Grand Crown Canopy triggers the dramatic intro cutscene!
        if (this.player.x >= this.arenaLeft + 150) {
          this.state = 'intro_cutscene';
          this.stateTimer = 0;
          this.dialogIdx = 0;
          this.dialogTyped = 0;
          this.player.vx = 0;
          this.player.onVine = null;
          this.player.facing = 1;
          this.game.audio.playSfx('roar', { volume: 0.45 });
          this.lightningFlash = 0.6;
        }
      } else if (this.state === 'intro_cutscene') {
        this.stateTimer += dt;
        this._updateIntroCutscene(dt, input);
        // Frame the arena showing both hero and King Drop Bear!
        this._updateCamera(dt, this.arenaCenter - this.viewW * 0.5, 0);
      } else if (this.state === 'phase_break') {
        this.stateTimer += dt;
        this._updatePlayer(dt, input, this.arenaLeft + 26, this.arenaRight - 26);
        this._updatePhaseBreak(dt);
        this._updateCamera(dt, this.arenaCenter - this.viewW * 0.5, 0);
      } else if (this.state === 'fight') {
        this._updatePlayer(dt, input, this.arenaLeft + 26, this.arenaRight - 26);
        this._updateArenaProps(dt);
        this._updateBossAI(dt);
        this._updateBoomerangCrown(dt);
        this._updateEagleAlly(dt);
        this._updateHazardsAndPickups(dt);

        // Smooth dynamic camera following the action while keeping arena landmarks readable!
        const focusX = this.player.x * 0.68 + this.boss.x * 0.32 - this.viewW * 0.5;
        const clampedX = Math.max(this.arenaLeft - 50, Math.min(this.arenaRight - this.viewW + 50, focusX));
        const focusY = Math.max(-70, Math.min(35, (this.player.y - 680) * 0.22));
        this._updateCamera(dt, clampedX, focusY);
      } else if (this.state === 'victory') {
        this.stateTimer += dt;
        this._updateVictory(dt);
        this._updateCamera(dt, this.player.x - this.viewW * 0.5, -20);
      }

      this.game.effects.update(dt, this.cfg.STAGES[3], false);
    }

    _updateCamera(dt, targetX, targetY) {
      const maxCamX = Math.max(0, this.worldWidth - this.viewW);
      const clampedX = Math.max(0, Math.min(maxCamX, targetX));
      const clampedY = Math.max(-90, Math.min(60, targetY || 0));
      const lerp = Math.min(1, dt * 6.5);
      this.cameraX += (clampedX - this.cameraX) * lerp;
      this.cameraY += (clampedY - this.cameraY) * lerp;
    }

    _updateVines(dt) {
      const vines = this._getActiveVines();
      for (let i = 0; i < vines.length; i++) {
        const v = vines[i];
        if (v.grabCooldown > 0) v.grabCooldown = Math.max(0, v.grabCooldown - dt);
        if (this.player.onVine === v) {
          // Responsive player pendulum physics!
          v.angVel += -Math.sin(v.angle) * 7.8 * dt;
          v.angVel *= Math.pow(0.96, dt * 60);
          v.angle += v.angVel * dt;
          v.angle = Math.max(-1.05, Math.min(1.05, v.angle));
        } else {
          // Gentle natural breeze sway when unoccupied
          const target = Math.sin(this.animTime * 1.9 + v.basePhase) * 0.34;
          v.angle += (target - v.angle) * Math.min(1, dt * 3.5);
          v.angVel *= 0.9;
        }
      }
    }

    /* =====================================================================
     * ACT 1 WORLD INTERACTIONS (ROYAL CANOPY ASCENT)
     * =================================================================== */
    _updateAct1World(dt) {
      const p = this.player;

      // Cracked Royal Bark Gate (Dash or Slide-Smash!)
      const g = this.approachGate;
      if (!g.broken) {
        if (g.hitShake > 0) g.hitShake = Math.max(0, g.hitShake - dt * 5);
        if (p.x + 22 > g.x && p.x - 22 < g.x + g.w && p.y > g.y && p.y - 76 < g.y + g.h) {
          if (p.dashTimer > 0 || p.slideAttackTimer > 0) {
            g.broken = true;
            this.game.audio.playSfx('crate');
            this.game.effects.triggerShake(10, 0.24);
            this._spawnBurst(g.x + g.w / 2, g.y + g.h / 2, '#d49a56', 24);
            this._addPopup(g.x + 20, g.y - 16, 'ROYAL SEAL SMASHED!', '#ffd22b', 13);
            this._spawnDebris(g.x + 20, g.y + 50, '#7a4b24', 10);
          } else {
            if (p.x < g.x + g.w / 2) {
              p.x = g.x - 22;
              if (p.vx > 0) p.vx = 0;
            } else {
              p.x = g.x + g.w + 22;
              if (p.vx < 0) p.vx = 0;
            }
            if (g.hitShake <= 0) {
              g.hitShake = 1;
              this._addPopup(g.x + 20, g.y - 24, 'DASH / SLIDE TO BREAK!', '#ffd22b', 10);
            }
          }
        }
      }

      // Act 1 Gum-Leaf Trampolines
      for (let i = 0; i < this.approachTrampolines.length; i++) {
        const sp = this.approachTrampolines[i];
        if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt * 4);
        if (p.vy >= -30 && p.x > sp.x - 14 && p.x < sp.x + sp.w + 14 && Math.abs(p.y - sp.y) < 34) {
          p.vy = -830;
          p.grounded = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          sp.anim = 1;
          this.game.audio.playSfx('spring');
          this._spawnBurst(sp.x + sp.w / 2, sp.y, '#7dff8a', 14);
        }
      }

      // Act 1 Warm-Up Enemies (Royal Guard Drop Bear + Coiling/Leaping Spiny Echidna!)
      for (let i = 0; i < this.act1Enemies.length; i++) {
        const en = this.act1Enemies[i];
        if (!en.alive) {
          if (en.squashedTimer > 0) en.squashedTimer = Math.max(0, en.squashedTimer - dt);
          continue;
        }
        if (en.type === 'echidna') {
          if (en.state === 'patrol') {
            en.x += en.vx * dt;
            if (en.x < en.minX) {
              en.x = en.minX;
              en.vx = Math.abs(en.vx);
            } else if (en.x > en.maxX) {
              en.x = en.maxX;
              en.vx = -Math.abs(en.vx);
            }
            en.y = en.baseY;
            en.stateTimer -= dt;
            if (en.stateTimer <= 0) {
              en.state = 'coil';
              en.stateTimer = 0.36;
            }
          } else if (en.state === 'coil') {
            en.y = en.baseY;
            en.stateTimer -= dt;
            if (en.stateTimer <= 0) {
              en.state = 'leap';
              en.vy = -440;
              en.rot = 0;
            }
          } else if (en.state === 'leap') {
            en.x += en.vx * 0.65 * dt;
            if (en.x < en.minX) { en.x = en.minX; en.vx = Math.abs(en.vx); }
            else if (en.x > en.maxX) { en.x = en.maxX; en.vx = -Math.abs(en.vx); }
            en.vy += 1260 * dt;
            en.y += en.vy * dt;
            en.rot += (en.vx >= 0 ? 1 : -1) * 11 * dt;
            if (en.y >= en.baseY) {
              en.y = en.baseY;
              en.vy = 0;
              en.rot = 0;
              en.state = 'patrol';
              en.stateTimer = 1.35;
            }
          }
        } else {
          en.x += en.vx * dt;
          if (en.x < en.minX) {
            en.x = en.minX;
            en.vx = Math.abs(en.vx);
          } else if (en.x > en.maxX) {
            en.x = en.maxX;
            en.vx = -Math.abs(en.vx);
          }
        }

        const dx = Math.abs(p.x - en.x);
        const enCenterY = en.type === 'echidna' ? en.y - 18 : en.y - 30;
        const dy = Math.abs((p.y - 38) - enCenterY);
        if (dx < 36 && dy < 36) {
          if (en.type === 'bear' && ((p.vy > 40 && p.y < en.y - 16) || p.dashTimer > 0 || p.slideAttackTimer > 0)) {
            en.alive = false;
            en.squashedTimer = 0.65;
            this.bearsDefeated++;
            if (p.vy > 40) p.vy = -540;
            this.game.audio.playSfx('stomp');
            this._spawnBurst(en.x, en.y - 26, '#ffd22b', 16);
            this._addPopup(en.x, en.y - 60, 'GUARD KO!', '#ffd22b', 12);
          } else if (en.type === 'echidna' && (p.dashTimer > 0 || p.slideAttackTimer > 0)) {
            en.alive = false;
            en.squashedTimer = 0.35;
            this.bearsDefeated++;
            this.game.audio.playSfx('crate');
            this._spawnBurst(en.x, en.y - 22, '#ffae42', 14);
            this._addPopup(en.x, en.y - 54, 'DASH SMASH!', '#7ef8ff', 12);
          } else {
            this._damagePlayer(en.x);
          }
        }
      }

      // Free Vegemite Shield before Royal Archway
      if (!this.approachShield.collected && Math.hypot(p.x - this.approachShield.x, p.y - 42 - this.approachShield.y) < 48) {
        this.approachShield.collected = true;
        p.shieldActive = true;
        this.game.audio.playTone('shield');
        this._spawnBurst(this.approachShield.x, this.approachShield.y, '#ffd22b', 22);
        this._addPopup(this.approachShield.x, this.approachShield.y - 28, 'VEGEMITE SHIELD!', '#ffd22b', 13);
      }

      // Secret Gum Star #1 high above the Royal Bark Seal!
      if (!this.act1Star.collected && Math.hypot(p.x - this.act1Star.x, p.y - 42 - this.act1Star.y) < 52) {
        this.act1Star.collected = true;
        this.starsCollected[0] = true;
        this.game.audio.playSfx('star');
        this._spawnBurst(this.act1Star.x, this.act1Star.y, '#ffd22b', 28);
        this._addPopup(this.act1Star.x, this.act1Star.y - 28, 'GUM STAR #1!', '#ffd22b', 15);
      }

      // Act 1 Gum Coins
      for (let i = 0; i < this.act1Coins.length; i++) {
        const c = this.act1Coins[i];
        if (!c.collected && Math.hypot(p.x - c.x, p.y - 42 - c.y) < 42) {
          c.collected = true;
          this.coinsCollected++;
          this.game.audio.playSfx('coin');
          this._spawnBurst(c.x, c.y, '#ffd22b', 8);
        }
      }
    }

    /* =====================================================================
     * ACT 2: CINEMATIC THRONE INTRO CUTSCENE
     * =================================================================== */
    _updateIntroCutscene(dt, input) {
      const beat = BOSS_DIALOG[this.dialogIdx];
      if (!beat) {
        this._startBossFight();
        return;
      }

      if (this.dialogTyped < beat.text.length) {
        this.dialogTyped = Math.min(beat.text.length, this.dialogTyped + dt * 46);
      }

      if (input.confirmPressed || input.jumpPressed || input.dashPressed) {
        if (this.dialogTyped < beat.text.length) {
          this.dialogTyped = beat.text.length;
        } else {
          this.dialogIdx++;
          this.dialogTyped = 0;
          if (this.dialogIdx >= BOSS_DIALOG.length) {
            this._startBossFight();
          } else {
            this.game.audio.playSfx('roar', { volume: 0.42 });
          }
        }
      }
    }

    _startBossFight() {
      this.state = 'fight';
      this.stateTimer = 0;
      this.boss.action = 'intro_leap';
      this.boss.actionTimer = 0;
      this.boss.vx = -220;
      this.boss.vy = -520;
      this.game.audio.playSfx('roar', { volume: 0.65 });
      this.game.audio.playMusic('boss');
      this.game.effects.triggerShake(12, 0.35);
      this.game.effects.showBanner('KING DROP BEAR!', 'PHASE 1 • STOMP HIS BARE HEAD & REFLECT CYAN ORBS!', 2.6);
    }

    /* =====================================================================
     * PLAYER MOVEMENT (FULL STORY MODE PARITY: DASH, DOUBLE-TAP DASH,
     * DASH-SLIDE, SPEED-SLIDE, HYPER-JUMP, DROP-THROUGH, WALL-SLIDE/KICK!)
     * =================================================================== */
    _updatePlayer(dt, input, minX, maxX) {
      const p = this.player;
      const audio = this.game.audio;
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashChainWindow > 0) p.dashChainWindow = Math.max(0, p.dashChainWindow - dt);
      if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
      if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
      if (p.vineCooldown > 0) p.vineCooldown = Math.max(0, p.vineCooldown - dt);
      if (p.eagleBoostTimer > 0) p.eagleBoostTimer = Math.max(0, p.eagleBoostTimer - dt);
      if (p.wallKickLockTimer > 0) p.wallKickLockTimer = Math.max(0, p.wallKickLockTimer - dt);

      // Smooth squash & stretch recovery
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 13);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 13);

      // Update motion afterimages
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].life -= dt * 5.0;
        if (p.afterimages[i].life <= 0) p.afterimages.splice(i, 1);
      }

      // Unified analog + digital input reading (100% consistent with InputManager & PlatformerEngine!)
      const rawAxis = typeof input.moveX === 'number' ? input.moveX : (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const axis = Math.abs(rawAxis) > 0.08 ? rawAxis : 0;
      const duckHeld = !!(input.duckHeld || input.down);
      const jumpHeld = !!(input.jumpHeld || input.jump);

      // ---- SWINGING GHOST-GUM VINE STATE ----
      if (p.onVine) {
        const v = p.onVine;
        if (Math.abs(axis) > 0.1) {
          v.angVel += axis * 4.1 * dt;
          p.facing = axis > 0 ? 1 : -1;
        }
        const tip = this._getVineTip(v);
        p.x = tip.x;
        p.y = tip.y + 42;
        p.vx = Math.cos(v.angle) * v.angVel * v.length;
        p.vy = -Math.sin(v.angle) * v.angVel * v.length;
        p.grounded = false;
        p.ducking = false;
        p.wallSliding = false;
        p.jumpsUsed = 0;
        p.airDashUsed = false;

        if (input.jumpPressed || input.dashPressed || input.miniDashDir !== 0) {
          const pumpDir = axis !== 0 ? Math.sign(axis) : p.facing;
          const launchVx = Math.max(-560, Math.min(560, p.vx * 1.18 + pumpDir * 205));
          p.onVine = null;
          v.grabCooldown = 0.45;
          p.vineCooldown = 0.35;
          p.vx = launchVx;
          p.vy = -685;
          p.jumpsUsed = 1;
          p.scaleX = 0.82;
          p.scaleY = 1.24;
          audio.playSfx('spring', { rate: 1.15 });
          this._spawnBurst(p.x, p.y - 30, '#9dff9e', 10);
        }
        return;
      }

      // ---- 1. DEDICATED ONE-BUTTON DASH [SHIFT/X/K/RB] + DOUBLE-TAP MINI-DASH ----
      const dashReqDir =
        input.miniDashDir && input.miniDashDir !== 0
          ? input.miniDashDir
          : input.dashPressed
          ? Math.abs(axis) > 0.12
            ? Math.sign(axis)
            : p.facing
          : 0;
      if (
        dashReqDir !== 0 &&
        p.dashCooldown <= 0 &&
        p.dashTimer <= 0 &&
        (p.grounded || !p.airDashUsed)
      ) {
        p.dashDir = dashReqDir;
        p.facing = dashReqDir;
        p.dashTimer = 0.17;
        p.dashCooldown = 0.42;
        p.dashChainWindow = 0.30; // Allows chaining straight into DASH-SLIDE or HYPER-JUMP!
        p.ducking = false;
        p.slideAttackTimer = 0;
        p.wallSliding = false;
        if (!p.grounded) p.airDashUsed = true;
        p.vx = dashReqDir * 695;
        p.vy = Math.min(p.vy, 0) * 0.1;
        p.scaleX = 1.28;
        p.scaleY = 0.78;
        audio.playSfx('dash');
        this.game.effects.triggerShake(3, 0.08);
        this._spawnBurst(p.x - dashReqDir * 18, p.y - 38, '#5cd6ff', 12);
      }

      // ---- 2. POWER DASH-SLIDE (Hold Down right out of Ground Dash!) ----
      let dashSlideTriggered = false;
      if (
        p.grounded &&
        duckHeld &&
        !p.ducking &&
        (p.dashTimer > 0 || p.dashChainWindow > 0)
      ) {
        const sDir = p.dashDir || p.facing;
        p.facing = sDir;
        p.dashTimer = 0;
        p.dashChainWindow = 0;
        p.ducking = true;
        p.vx = sDir * 585;
        p.slideAttackTimer = 0.44;
        p.slideCooldown = 0.38;
        p.scaleX = 1.28;
        p.scaleY = 0.74;
        dashSlideTriggered = true;
        audio.playSfx('dash', { rate: 1.2 });
        this._spawnBurst(p.x - sDir * 16, p.y - 10, '#5cd6ff', 12);
        this._addPopup(p.x, p.y - 62, 'DASH SLIDE!', '#5cd6ff', 10);
      }

      // ---- 3. HORIZONTAL ACCELERATION, SNAPPY TURN-AROUND & SLIDE GLIDE ----
      const isJumpApex = !p.grounded && !p.wallSliding && Math.abs(p.vy) < 135;
      const maxRunSpeed = 385;
      const baseAccel = p.grounded ? 3050 : isJumpApex ? 2680 : 2250;
      const turnAccel = p.grounded ? 4750 : 3050;
      const friction = p.grounded ? 3050 : 380;

      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.vx = p.dashDir * 695;
        p.vy = 0;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, ducking: false, life: 0.82, color: '#5cd6ff' });
      } else if (p.eagleBoostTimer > 0) {
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, ducking: false, life: 0.9, color: '#ffd22b' });
      } else if (p.ducking && Math.abs(p.vx) > 135) {
        // Fluid speed-driven slide glide (matches PlatformerEngine!)
        p.vx *= Math.pow(0.24, dt);
        if (p.slideAttackTimer > 0 && Math.random() < 0.48) {
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, ducking: true, life: 0.7, color: '#ffd22b' });
        }
      } else {
        const steerScale = p.wallKickLockTimer > 0 ? 0.34 : 1.0;
        if (axis !== 0) {
          const reversing = Math.abs(p.vx) > 95 && Math.sign(axis) !== Math.sign(p.vx);
          if (p.grounded && Math.abs(p.vx) > 200 && reversing && Math.random() < 0.55) {
            this._spawnBurst(p.x, p.y - 4, '#d9c898', 2);
          }
          if (p.wallKickLockTimer <= 0) p.facing = axis > 0 ? 1 : -1;
          const targetVx = axis * (p.ducking ? 120 : maxRunSpeed);
          const step = (reversing ? turnAccel : baseAccel) * steerScale * dt;
          if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + step);
          else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - step);
        } else {
          const step = friction * steerScale * dt;
          if (Math.abs(p.vx) <= step) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * step;
        }
      }

      // ---- 4. SINGLE-BRANCH DROP-THROUGH vs SPEED-DRIVEN RUNNING SLIDE vs CROUCH ----
      let droppedThisFrame = false;
      if (p.grounded && p.onOneWay && !dashSlideTriggered) {
        const wantsDropThrough =
          (duckHeld && input.jumpPressed) ||
          (input.downPressed && Math.abs(p.vx) < 115 && Math.abs(axis) <= 0.12);
        if (wantsDropThrough) {
          p.onOneWay = false;
          p.grounded = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.dropThroughTimer = 0.24;
          p.y += 10;
          p.vy = Math.max(p.vy, 195);
          p.jumpBufferTimer = 0;
          droppedThisFrame = true;
        }
      }

      const wantsDuck = !droppedThisFrame && duckHeld && p.grounded;
      const canTriggerSlide = Math.abs(p.vx) >= 115 || Math.abs(axis) > 0.12;
      if (
        !dashSlideTriggered &&
        wantsDuck &&
        !p.ducking &&
        canTriggerSlide &&
        p.slideCooldown <= 0
      ) {
        const slideDir = Math.abs(axis) > 0.12 ? Math.sign(axis) : Math.sign(p.vx) || p.facing;
        p.facing = slideDir;
        p.vx = slideDir * Math.min(510, Math.max(400, Math.abs(p.vx) * 1.26));
        p.slideAttackTimer = 0.38;
        p.slideCooldown = 0.36;
        p.scaleX = 1.24;
        p.scaleY = 0.78;
        audio.playSfx('move', { rate: 1.22, volume: 0.45 });
        this._spawnBurst(p.x - slideDir * 14, p.y - 8, '#ffd22b', 8);
      }
      p.ducking = wantsDuck;
      if (p.slideAttackTimer > 0) {
        p.slideAttackTimer = Math.max(0, p.slideAttackTimer - dt);
        if (!p.ducking || Math.abs(p.vx) < 135) p.slideAttackTimer = 0;
      }

      // ---- 5. COYOTE TIME, TWIN GHOST-GUM WALL-SLIDE & JUMP BUFFER ----
      if (p.grounded) {
        p.coyoteTimer = 0.125;
        p.jumpsUsed = 0;
        p.airDashUsed = false;
        p.wallSliding = false;
        p.wallDir = 0;
        p.wallCoyoteTimer = 0;
      } else if (p.coyoteTimer > 0) {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Detect Wall-Slide on the colossal flanking Ghost-Gum Arena Trunks!
      let touchingWallDir = 0;
      if (!p.grounded && (this.state === 'fight' || this.state === 'phase_break') && p.dashTimer <= 0 && p.eagleBoostTimer <= 0) {
        if (p.x <= this.arenaLeft + 44) touchingWallDir = -1;
        else if (p.x >= this.arenaRight - 44) touchingWallDir = 1;
      }
      if (touchingWallDir !== 0) {
        p.wallDir = touchingWallDir;
        p.wallCoyoteTimer = 0.12;
        p.wallCoyoteDir = touchingWallDir;
        const pushingIntoWall = axis * touchingWallDir > 0.08;
        p.wallSliding = p.vy >= -30 && (pushingIntoWall || p.wallSliding) && !duckHeld;
        if (p.wallSliding) {
          p.facing = -touchingWallDir;
          p.wallDustTimer -= dt;
          if (p.wallDustTimer <= 0) {
            p.wallDustTimer = 0.095;
            this._spawnBurst(p.x + touchingWallDir * 16, p.y - 34, '#e8dfd0', 2);
          }
        }
      } else {
        p.wallDir = 0;
        p.wallSliding = false;
        if (p.wallCoyoteTimer > 0) p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
      }

      if (input.jumpPressed && !droppedThisFrame) {
        p.jumpBufferTimer = 0.15;
      } else if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      // ---- 6. JUMP / HYPER-JUMP / SLIDE-JUMP / WALL-KICK / DOUBLE-JUMP ----
      if (p.jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0) {
          const isHyperJump = p.dashTimer > 0 || p.dashChainWindow > 0;
          const isSlideJump = p.ducking && Math.abs(p.vx) > 210;
          p.vy = isHyperJump ? -735 : isSlideJump ? -735 : -715;
          if (isHyperJump) {
            const hDir = p.dashDir || p.facing;
            p.vx = hDir * 525;
            p.facing = hDir;
            p.dashTimer = 0;
            p.dashChainWindow = 0;
            p.afterimages.push({ x: p.x, y: p.y, facing: hDir, ducking: false, life: 0.85, color: '#5cd6ff' });
            this._spawnBurst(p.x, p.y - 10, '#5cd6ff', 12);
            this._addPopup(p.x, p.y - 72, 'HYPER JUMP!', '#5cd6ff', 10);
          } else if (isSlideJump) {
            p.vx = p.facing * Math.max(Math.abs(p.vx) * 0.96, 470);
          }
          p.grounded = false;
          p.onOneWay = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          p.scaleX = 0.82;
          p.scaleY = 1.24;
          audio.playSfx('move', { rate: isHyperJump ? 1.28 : isSlideJump ? 1.2 : 1.08 });
        } else if (p.wallCoyoteTimer > 0) {
          const kickDir = -(p.wallCoyoteDir || 1);
          p.vx = kickDir * 465;
          p.vy = -700;
          p.facing = kickDir;
          p.wallSliding = false;
          p.wallCoyoteTimer = 0;
          p.wallKickLockTimer = 0.14;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.dashTimer = 0;
          p.scaleX = 0.80;
          p.scaleY = 1.26;
          audio.playSfx('spring', { rate: 1.2, volume: 0.55 });
          this._spawnBurst(p.x - kickDir * 18, p.y - 36, '#e6dfd1', 10);
          this._addPopup(p.x, p.y - 76, 'TRUNK KICK!', '#d6f5d6', 10);
        } else if (p.jumpsUsed < p.maxJumps) {
          p.vy = -645;
          p.jumpsUsed = 2;
          p.jumpBufferTimer = 0;
          p.dashTimer = 0;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.scaleX = 0.84;
          p.scaleY = 1.22;
          audio.playTone('closeCall');
          this._spawnBurst(p.x, p.y - 10, '#5cff6d', 10);
        }
      }

      // ---- 7. GRAVITY, VARIABLE JUMP HEIGHT, WALL-SLIDE CAP & THERMAL UPDRAFT ----
      let grav = 1660;
      if (p.dashTimer > 0) grav = 0;
      else if (p.eagleBoostTimer > 0) grav = 520;
      else if (p.vy < 0 && !jumpHeld) grav = 2520; // Silky variable jump height on release!
      else if (Math.abs(p.vy) < 110 && !p.grounded) grav = 1380; // Floaty hang-time at apex!

      if (this.bridgeBroken && this.state === 'fight') {
        const u = this.centerUpdraft;
        if (p.x > u.x && p.x < u.x + u.w && p.y > u.topY && p.y < u.bottomY) {
          p.vy = Math.max(-710, p.vy - 2620 * dt);
          p.airDashUsed = false;
        }
      }

      const prevY = p.y;
      p.x += p.vx * dt;
      const maxFall = p.wallSliding ? 185 : 920;
      p.vy = Math.min(maxFall, p.vy + grav * dt);
      p.y += p.vy * dt;

      // Arena / World horizontal walls
      if (p.x < minX) {
        p.x = minX;
        if (p.vx < 0) p.vx = 0;
      }
      if (p.x > maxX) {
        p.x = maxX;
        if (p.vx > 0) p.vx = 0;
      }

      // Platform & Bough Landing
      p.grounded = false;
      p.onOneWay = false;
      const plats = this._getAllPlatforms();
      for (let i = 0; i < plats.length; i++) {
        const pl = plats[i];
        if (pl.oneWay && p.dropThroughTimer > 0) continue;
        if (p.vy >= 0 && p.x + 18 > pl.x && p.x - 18 < pl.x + pl.w) {
          if (prevY <= pl.y + 18 && p.y >= pl.y) {
            p.y = pl.y;
            if (p.vy > 280) {
              p.scaleX = 1.18;
              p.scaleY = 0.84;
            }
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = !!pl.oneWay;
            p.eagleBoostTimer = 0;
            break;
          }
        }
      }

      // Grab Swinging Vines in mid-air!
      if (!p.grounded && p.vineCooldown <= 0 && p.eagleBoostTimer <= 0) {
        const vines = this._getActiveVines();
        for (let i = 0; i < vines.length; i++) {
          const v = vines[i];
          if (v.grabCooldown > 0) continue;
          const tip = this._getVineTip(v);
          if (Math.hypot(p.x - tip.x, p.y - 44 - tip.y) < 52) {
            p.onVine = v;
            p.dashTimer = 0;
            p.ducking = false;
            p.slideAttackTimer = 0;
            p.wallSliding = false;
            v.angVel = Math.max(-2.6, Math.min(2.6, p.vx / v.length));
            audio.playSfx('rustle', { volume: 0.5 });
            this._spawnBurst(tip.x, tip.y, '#7dff8a', 8);
            break;
          }
        }
      }

      // Canopy Chasm Forgiveness Rescue (if player falls deep below Act 1 chasm or Arena chasm!)
      if (p.y > 1060) {
        if (this.state === 'approach') {
          p.x = p.x > 1380 ? 1310 : 320;
          p.y = 660;
          p.vx = 0;
          p.vy = -120;
          this._damagePlayer(p.x);
        } else {
          // Gust rescue launches you cleanly back into the arena!
          p.y = 950;
          p.vy = -860;
          p.airDashUsed = false;
          audio.playSfx('spring', { rate: 1.05 });
          this._spawnBurst(p.x, 960, '#ffd22b', 16);
          this._addPopup(p.x, 890, 'CANOPY GUST!', '#ffd22b', 11);
        }
      }

      // Dynamic lean angle for responsive feel
      p.leanAngle += ((p.vx / 480) * 0.14 - p.leanAngle) * Math.min(1, dt * 14);
    }

    /* =====================================================================
     * ARENA PROPS (TRAMPOLINES, CHASM BOUNCE WEBS, DASH RINGS, SKY STAR #2)
     * =================================================================== */
    _updateArenaProps(dt) {
      const p = this.player;

      // Side Gum-Leaf Trampolines
      for (let i = 0; i < this.arenaTrampolines.length; i++) {
        const sp = this.arenaTrampolines[i];
        if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt * 4);
        if (p.vy >= -20 && p.x > sp.x - 16 && p.x < sp.x + sp.w + 16 && Math.abs(p.y - sp.y) < 34) {
          p.vy = -840;
          p.grounded = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          sp.anim = 1;
          this.game.audio.playSfx('spring');
          this._spawnBurst(sp.x + sp.w / 2, sp.y, '#7dff8a', 14);
        }
      }

      // Phase 2+ Elastic Canopy Bounce-Webs guarding the shattered chasm!
      if (this.bridgeBroken) {
        for (let i = 0; i < this.chasmWebs.length; i++) {
          const w = this.chasmWebs[i];
          if (w.anim > 0) w.anim = Math.max(0, w.anim - dt * 4);
          if (p.vy > 0 && p.x > w.x - 12 && p.x < w.x + w.w + 12 && Math.abs(p.y - w.y) < 30) {
            p.vy = -820;
            p.grounded = false;
            p.jumpsUsed = 1;
            p.airDashUsed = false;
            w.anim = 1;
            this.game.audio.playSfx('spring', { rate: 0.92 });
            this._spawnBurst(p.x, w.y, '#e8f5ff', 14);
          }
        }
      }

      // Phase 2+ Sky Gum Star #2 floating in the Center Thermal Updraft!
      if (this.skyStar2.active && !this.skyStar2.collected) {
        if (Math.hypot(p.x - this.skyStar2.x, p.y - 42 - this.skyStar2.y) < 54) {
          this.skyStar2.collected = true;
          this.starsCollected[1] = true;
          this.game.audio.playSfx('star');
          this._spawnBurst(this.skyStar2.x, this.skyStar2.y, '#ffd22b', 28);
          this._addPopup(this.skyStar2.x, this.skyStar2.y - 30, 'GUM STAR #2!', '#ffd22b', 15);
        }
      }

      // Phase 3 Airborne Dash Boost Rings!
      if (this.boss.phase >= 3) {
        for (let i = 0; i < this.dashRings.length; i++) {
          const r = this.dashRings[i];
          r.pulse += dt * 4;
          if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
          if (r.cooldown <= 0 && Math.hypot(p.x - r.x, p.y - 42 - r.y) < r.r + 22) {
            r.cooldown = 0.8;
            p.vx = r.dir * 760;
            p.vy = -240;
            p.facing = r.dir;
            p.airDashUsed = false;
            p.eagleBoostTimer = 0.55;
            this.game.audio.playSfx('dash', { rate: 1.3 });
            this._spawnBurst(r.x, r.y, '#7ef8ff', 18);
            this._addPopup(r.x, r.y - 34, 'SKY BOOST!', '#7ef8ff', 12);
          }
        }
      }
    }

    /* =====================================================================
     * PHASE TRANSITION SPECTACLE (BRIDGE COLLAPSE & OVERDRIVE AWAKENING!)
     * =================================================================== */
    _enterPhaseBreak(targetPhase) {
      this.state = 'phase_break';
      this.stateTimer = 0;
      this.phaseBreakTarget = targetPhase;
      this.boss.phase = targetPhase;
      this.boss.action = 'phase_roar';
      this.boss.dizzyTimer = 0;
      this.boss.stuckTimer = 0;
      this.boss.crownOut = false;
      this.boomerangCrown.active = false;
      this.orbs.length = 0;
      this.lightnings.length = 0;
      this.shockwaves.length = 0;

      // King leaps to center for the dramatic phase event!
      this.boss.x = targetPhase === 2 ? this.arenaCenter : this.arenaRight - 260;
      this.boss.y = targetPhase === 2 ? 430 : 480;
      this.boss.vx = 0;
      this.boss.vy = 0;
      this.game.audio.playSfx('roar', { volume: 0.72 });
      this.game.effects.triggerShake(14, 0.45);
      this.lightningFlash = 0.85;
    }

    _updatePhaseBreak(dt) {
      const b = this.boss;
      if (this.phaseBreakTarget === 2) {
        if (this.stateTimer < 0.7) {
          b.y = 430 - Math.sin((this.stateTimer / 0.7) * Math.PI) * 90;
        } else if (!this.bridgeBroken) {
          // KING CRASHES DOWN & SHATTERS THE CENTRAL TIMBER BRIDGE!
          b.y = this.arenaFloorY - 12;
          this.bridgeBroken = true;
          this.skyStar2.active = true;
          this.game.audio.playSfx('crate');
          this.game.audio.playSfx('roar', { volume: 0.7 });
          this.game.effects.triggerShake(20, 0.55);
          this.lightningFlash = 0.9;
          // Flying wooden bridge splinters!
          for (let i = 0; i < 18; i++) {
            this._spawnDebris(2560 + i * 32, this.arenaFloorY, '#7d4d25', 2);
          }
          // Spawn a helpful healing Heart on the Left Deck!
          this.pickups.push({ type: 'heart', x: 2280, y: 740, vy: -220, life: 16 });
          this.game.effects.showBanner('PHASE 2 • CANOPY COLLAPSE!', 'RIDE THE UPDRAFT & SWING THE VINES!', 2.6);
        } else {
          // King hops cleanly onto the Right Deck ready for Phase 2!
          const t = Math.min(1, (this.stateTimer - 0.7) / 0.95);
          b.x = this.arenaCenter + t * (3350 - this.arenaCenter);
          b.y = this.arenaFloorY - Math.sin(t * Math.PI) * 260;
          if (t >= 1) {
            b.y = this.arenaFloorY;
            this.state = 'fight';
            b.action = 'idle';
            b.restTimer = 0.75;
            b.patternStep = 0;
          }
        }
      } else {
        // PHASE 3: GOLDEN VEGEMITE OVERDRIVE + GIANT GOLDEN EAGLE ARRIVAL!
        b.y = 460 + Math.sin(this.stateTimer * 10) * 14;
        if (this.stateTimer >= 0.65 && !this._p3DropSpawned) {
          this._p3DropSpawned = true;
          this.pickups.push({ type: 'shield', x: 2290, y: 540, vy: -120, life: 22 });
          this.pickups.push({ type: 'heart', x: 3360, y: 540, vy: -120, life: 22 });
          this.eagleAlly.cooldown = 1.2;
          this.game.audio.playTone('stageUp');
          this.game.effects.showBanner('PHASE 3 • VEGEMITE OVERDRIVE!', 'RIDE THE GOLDEN EAGLE & REFLECT CYAN ORBS!', 2.7);
        }
        if (this.stateTimer >= 1.55) {
          b.x = 3350;
          b.y = this.arenaFloorY;
          this.state = 'fight';
          b.action = 'idle';
          b.restTimer = 0.65;
          b.patternStep = 0;
        }
      }
    }

    /* =====================================================================
     * KING DROP BEAR AI — CREATIVE, FAIR, ESCALATING 3-PHASE DUEL!
     * =================================================================== */
    _updateBossAI(dt) {
      const b = this.boss;
      const p = this.player;
      if (b.defeated) return;

      if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);
      b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 10);
      b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 10);
      b.crownAngle = Math.sin(this.animTime * 4) * 0.08;

      // DIZZY STUNNED STATE (after Cyan Orb Reflect or Eagle Sky-Strike!)
      if (b.dizzyTimer > 0) {
        b.dizzyTimer = Math.max(0, b.dizzyTimer - dt);
        b.vx *= Math.pow(0.88, dt * 60);
        this._checkPlayerBossInteraction();
        return;
      }

      // STUCK IN SPLINTERED BOUGH STATE (after heavy Canopy Pounce!)
      if (b.stuckTimer > 0) {
        b.stuckTimer = Math.max(0, b.stuckTimer - dt);
        b.scaleX = 1.14 + Math.sin(this.animTime * 28) * 0.06;
        b.scaleY = 0.84;
        this._checkPlayerBossInteraction();
        return;
      }

      // INTRO LEAP FROM THRONE ONTO DECK
      if (b.action === 'intro_leap') {
        b.x += b.vx * dt;
        b.vy += 1500 * dt;
        b.y += b.vy * dt;
        if (b.y >= this.arenaFloorY) {
          b.y = this.arenaFloorY;
          b.vx = 0;
          b.vy = 0;
          b.action = 'idle';
          b.restTimer = 0.65;
          this.game.effects.triggerShake(12, 0.28);
          this._spawnShockwaves(b.x, b.y, 300);
        }
        this._checkPlayerBossInteraction();
        return;
      }

      // IDLE / PICK NEXT TELEGRAPHED ATTACK!
      if (b.action === 'idle') {
        b.facing = p.x < b.x ? -1 : 1;
        b.restTimer -= dt;
        if (b.restTimer <= 0) {
          this._chooseNextBossAttack();
        }
        this._checkPlayerBossInteraction();
        return;
      }

      b.actionTimer += dt;

      // ---- ATTACK 1: SIGNATURE BOOMERANG CROWN TOSS (BARE HEAD VULNERABLE!) ----
      if (b.action === 'crown_windup') {
        b.facing = p.x < b.x ? -1 : 1;
        b.scaleX = 1.1 + Math.sin(b.actionTimer * 22) * 0.08;
        b.scaleY = 0.92;
        if (b.actionTimer >= 0.65) {
          b.action = 'crown_wait';
          b.actionTimer = 0;
          b.crownOut = true;
          const dir = b.facing;
          const dist = b.phase >= 2 ? 980 : 880;
          this.boomerangCrown = {
            active: true,
            x: b.x + dir * 40,
            y: b.y - 72,
            startX: b.x + dir * 40,
            startY: b.y - 72,
            apexX: Math.max(this.arenaLeft + 90, Math.min(this.arenaRight - 90, b.x + dir * dist)),
            apexY: b.phase >= 2 ? b.y - 165 : b.y - 68,
            timer: 0,
            duration: b.phase === 3 ? 2.85 : 2.35,
            passes: b.phase === 3 ? 2 : 1,
            spin: 0,
            highArc: b.phase >= 2
          };
          this.game.audio.playSfx('dash', { rate: 0.78 });
          this._addPopup(b.x, b.y - 140, 'CROWN OFF! STOMP HIS HEAD!', '#ffd22b', 12);
        }
      } else if (b.action === 'crown_wait') {
        // King strides briskly while waiting for his crown to return — head is wide open!
        const dirToPlayer = p.x < b.x ? -1 : 1;
        b.facing = dirToPlayer;
        if (!this.boomerangCrown.active) {
          b.crownOut = false;
          b.action = 'idle';
          b.restTimer = b.phase === 3 ? 0.55 : 0.78;
        }
      }

      // ---- ATTACK 2: TELEGRAPHED CANOPY POUNCE -> STUCK BOOTS! ----
      else if (b.action === 'pounce_telegraph') {
        b.facing = p.x < b.x ? -1 : 1;
        b.scaleX = 1.2;
        b.scaleY = 0.8;
        if (b.actionTimer >= 0.52) {
          b.action = 'pounce_air';
          b.actionTimer = 0;
          // Pick a safe solid deck target near the player!
          let tx = Math.max(this.arenaLeft + 140, Math.min(this.arenaRight - 140, p.x));
          if (this.bridgeBroken && tx > 2500 && tx < 3180) {
            // In Phase 2+, land cleanly on whichever solid side deck the player is closer to!
            tx = p.x < this.arenaCenter ? 2360 : 3320;
          }
          b.targetX = tx;
          b.startX = b.x;
          b.startY = b.y;
          this.game.audio.playSfx('spring', { rate: 0.75 });
        }
      } else if (b.action === 'pounce_air') {
        const dur = b.phase === 3 ? 0.78 : 0.92;
        const t = Math.min(1, b.actionTimer / dur);
        b.x = b.startX + (b.targetX - b.startX) * t;
        b.y = this.arenaFloorY - Math.sin(t * Math.PI) * 390;
        if (t >= 1) {
          b.y = this.arenaFloorY;
          b.action = 'idle';
          b.restTimer = b.phase === 3 ? 0.55 : 0.7;
          b.stuckTimer = b.phase === 3 ? 1.25 : 1.55;
          this.game.audio.playSfx('crate');
          this.game.effects.triggerShake(13, 0.28);
          this._spawnShockwaves(b.x, b.y, b.phase === 3 ? 420 : 340);
          this._spawnBurst(b.x, b.y - 10, '#d49a56', 18);
          this._addPopup(b.x, b.y - 135, 'STUCK! STOMP HIM!', '#9dff9e', 11);
        }
      }

      // ---- ATTACK 3: THUNDER ORB VOLLEY (WITH CYAN REFLECTABLE CORE!) ----
      else if (b.action === 'orb_cast') {
        b.facing = p.x < b.x ? -1 : 1;
        b.scaleX = 1.08;
        b.scaleY = 1.08 + Math.sin(b.actionTimer * 24) * 0.06;
        if (b.actionTimer >= 0.58) {
          const count = b.phase === 1 ? 2 : 3;
          const cyanIdx = count - 1;
          for (let i = 0; i < count; i++) {
            const isCyan = i === cyanIdx;
            const aimX = p.x - b.x;
            const aimY = p.y - 45 - (b.y - 74);
            const len = Math.max(1, Math.hypot(aimX, aimY));
            const spread = (i - (count - 1) / 2) * 0.22;
            const ang = Math.atan2(aimY / len, aimX / len) + spread;
            const spd = isCyan ? 375 : 415;
            this.orbs.push({
              x: b.x + b.facing * 52,
              y: b.y - 74,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: isCyan ? 26 : 20,
              reflectable: isCyan,
              reflected: false,
              life: 4.5,
              pulse: i * 1.4
            });
          }
          this.game.audio.playSfx('dash', { rate: 1.1 });
          this._addPopup(b.x, b.y - 135, 'DASH / SLIDE CYAN ORB!', '#7ef8ff', 11);
          b.action = 'idle';
          b.restTimer = b.phase === 3 ? 0.7 : 0.95;
        }
      }

      // ---- ATTACK 4 (PHASE 2+): TELEGRAPHED BLOOD-MOON LIGHTNING STORM! ----
      else if (b.action === 'lightning_cast') {
        b.scaleX = 0.92;
        b.scaleY = 1.18;
        if (b.actionTimer >= 0.55) {
          const boltCount = b.phase === 3 ? 4 : 3;
          // Always leave clear safe gaps between bolts!
          const startX = Math.max(this.arenaLeft + 150, Math.min(this.arenaRight - 650, p.x - 190));
          for (let i = 0; i < boltCount; i++) {
            this.lightnings.push({
              x: Math.min(this.arenaRight - 110, startX + i * 240),
              telegraph: 1.05,
              strikeTimer: 0.32,
              struck: false
            });
          }
          this.game.audio.playSfx('roar', { volume: 0.45 });
          b.action = 'idle';
          b.restTimer = 0.9;
        }
      }

      this._checkPlayerBossInteraction();
    }

    _chooseNextBossAttack() {
      const b = this.boss;
      b.actionTimer = 0;
      const step = b.patternStep++;

      if (b.phase === 1) {
        // Phase 1 crisp readable loop: Boomerang Crown -> Canopy Pounce -> Cyan Orb Volley
        const seq = ['crown_windup', 'pounce_telegraph', 'orb_cast'];
        b.action = seq[step % seq.length];
      } else if (b.phase === 2) {
        // Phase 2 canopy storm loop: High-Arc Crown -> Lightning Storm -> Cross-Deck Pounce -> Orb Volley
        const seq = ['crown_windup', 'lightning_cast', 'pounce_telegraph', 'orb_cast'];
        b.action = seq[step % seq.length];
      } else {
        // Phase 3 overdrive loop: Double-Pass Crown -> Tri-Orb Overdrive -> Overdrive Pounce -> Lightning
        const seq = ['crown_windup', 'orb_cast', 'pounce_telegraph', 'lightning_cast'];
        b.action = seq[step % seq.length];
      }
    }

    /* =====================================================================
     * SIGNATURE MECHANIC: KING'S BOOMERANG CROWN
     * =================================================================== */
    _updateBoomerangCrown(dt) {
      const c = this.boomerangCrown;
      if (!c.active) return;

      c.timer += dt;
      c.spin += dt * 16;
      const u = Math.min(1, c.timer / c.duration);
      // Smooth outbound-and-return boomerang wave (supports 2 passes in Phase 3!)
      const wave = Math.sin(u * Math.PI * c.passes);
      const frac = Math.abs(wave);
      c.x = c.startX + (c.apexX - c.startX) * frac;
      const arcOffset = c.highArc ? -Math.sin(frac * Math.PI) * 145 : -Math.sin(u * Math.PI) * 28;
      c.y = c.startY + (c.apexY - c.startY) * frac + arcOffset;

      // Check collision with player (player can Jump over or Slide under low crown!)
      const p = this.player;
      const pTop = p.ducking ? p.y - 44 : p.y - 84;
      const pCy = (pTop + p.y) * 0.5;
      if (Math.hypot(p.x - c.x, pCy - c.y) < 34) {
        this._damagePlayer(c.x);
      }

      if (u >= 1) {
        c.active = false;
        this.boss.crownOut = false;
        this._spawnBurst(this.boss.x, this.boss.y - 108, '#ffd22b', 10);
      }
    }

    /* =====================================================================
     * PHASE 3 ALLY: GIANT GOLDEN WEDGE-TAILED EAGLE SLIPSTREAM!
     * =================================================================== */
    _updateEagleAlly(dt) {
      const e = this.eagleAlly;
      if (this.boss.phase < 3 || this.boss.defeated) return;
      e.wingPhase += dt * 10;

      if (!e.active) {
        e.cooldown -= dt;
        if (e.cooldown <= 0) {
          e.active = true;
          e.dir = this.boss.x > this.arenaCenter ? 1 : -1;
          e.x = e.dir > 0 ? this.arenaLeft - 140 : this.arenaRight + 140;
          e.y = 335;
          e.vx = e.dir * 455;
          e.boostedThisPass = false;
          this.game.audio.playSfx('star', { rate: 1.15, volume: 0.45 });
          this._addPopup(this.arenaCenter, 290, 'GOLDEN EAGLE SWOOP! JUMP IN!', '#ffd22b', 12);
        }
        return;
      }

      e.x += e.vx * dt;
      e.y = 335 + Math.sin(this.animTime * 4) * 22;

      // Touching the Eagle's golden wind-stream launches you straight at King Drop Bear!
      const p = this.player;
      if (!e.boostedThisPass && Math.hypot(p.x - e.x, p.y - 42 - e.y) < 78) {
        e.boostedThisPass = true;
        const dx = this.boss.x - p.x;
        const dy = this.boss.y - 72 - (p.y - 42);
        const len = Math.max(1, Math.hypot(dx, dy));
        p.vx = (dx / len) * 900;
        p.vy = (dy / len) * 900;
        p.eagleBoostTimer = 0.75;
        p.invulnTimer = Math.max(p.invulnTimer, 0.75);
        p.airDashUsed = false;
        this.game.audio.playSfx('dash', { rate: 1.35 });
        this._spawnBurst(e.x, e.y, '#ffd22b', 24);
        this._addPopup(p.x, p.y - 68, 'EAGLE SKY-STRIKE!', '#ffd22b', 14);
      }

      if ((e.dir > 0 && e.x > this.arenaRight + 200) || (e.dir < 0 && e.x < this.arenaLeft - 200)) {
        e.active = false;
        e.cooldown = 5.4;
      }
    }

    /* =====================================================================
     * BOSS DAMAGE & INTERACTION (STOMP BARE HEAD, STUCK PUNISH, EAGLE STRIKE!)
     * =================================================================== */
    _checkPlayerBossInteraction() {
      const p = this.player;
      const b = this.boss;
      if (b.defeated) return;

      const dx = Math.abs(p.x - b.x);
      const dy = (p.y - 36) - (b.y - 62);

      // 1. EAGLE SKY-STRIKE / DASH-RING BOOST COLLISION!
      if (p.eagleBoostTimer > 0 && dx < 88 && Math.abs(dy) < 92) {
        p.eagleBoostTimer = 0;
        p.vy = -560;
        p.vx = (p.x < b.x ? -1 : 1) * 320;
        this._damageBoss(2, 'EAGLE SKY-STRIKE! -2 HP!', true);
        return;
      }

      // 2. HEAD STOMP CHECK!
      const isDescending = p.vy > 20 && p.y < b.y - 54;
      if (dx < 76 && Math.abs(dy) < 76) {
        if (isDescending) {
          const vulnerable = b.crownOut || b.dizzyTimer > 0 || b.stuckTimer > 0;
          if (vulnerable) {
            const dmg = b.crownOut || b.dizzyTimer > 0 ? 2 : 1;
            const label = b.crownOut
              ? 'BARE-HEAD STOMP! -2 HP!'
              : b.dizzyTimer > 0
              ? 'DIZZY CRUSH! -2 HP!'
              : 'STUCK-BOOT STOMP! -1 HP!';
            p.vy = -660;
            p.vx = (p.x < b.x ? -1 : 1) * 280;
            p.airDashUsed = false;
            p.invulnTimer = Math.max(p.invulnTimer, 0.45);
            this._damageBoss(dmg, label, false);
          } else {
            // Spiky Crown Guard bounces player safely skyward with clear feedback!
            p.vy = -620;
            p.vx = (p.x < b.x ? -1 : 1) * 340;
            p.airDashUsed = false;
            this.game.audio.playTone('closeCall');
            this._spawnBurst(b.x, b.y - 115, '#ffd22b', 12);
            this._addPopup(b.x, b.y - 145, 'CROWN GUARD! WAIT FOR TOSS!', '#ffd22b', 11);
          }
          return;
        }

        // Body contact damage when King isn't dizzy/stuck!
        if (b.dizzyTimer <= 0 && b.stuckTimer <= 0) {
          this._damagePlayer(b.x);
        }
      }
    }

    _damageBoss(amount, label, stunBoss) {
      const b = this.boss;
      if (b.hurtTimer > 0 || b.defeated) return;

      b.hp = Math.max(0, b.hp - amount);
      b.hurtTimer = 0.55;
      b.stuckTimer = 0;
      if (stunBoss) b.dizzyTimer = 2.6;
      else if (b.dizzyTimer > 0) b.dizzyTimer = Math.min(b.dizzyTimer, 0.25);

      b.scaleX = 1.32;
      b.scaleY = 0.72;
      this.hitStopTimer = 0.08;
      this.game.audio.playSfx('stomp');
      this.game.audio.playSfx('roar', { volume: 0.5 });
      this.game.effects.triggerShake(14, 0.3);
      this.game.effects.triggerFlash('#ffd22b', 0.28);
      this._spawnBurst(b.x, b.y - 72, '#ffd22b', 28);
      this._addPopup(b.x, b.y - 145, label, '#ffd22b', 14);

      // Check Phase Transitions or Final Victory!
      if (b.hp <= 0) {
        this._triggerVictory();
      } else if (b.phase === 1 && b.hp <= 8) {
        this._enterPhaseBreak(2);
      } else if (b.phase === 2 && b.hp <= 4) {
        this._enterPhaseBreak(3);
      }
    }

    /* =====================================================================
     * SHOCKWAVES, THUNDER ORBS, LIGHTNING BOLTS & PICKUPS
     * =================================================================== */
    _spawnShockwaves(x, y, speed) {
      this.shockwaves.push({ x: x - 35, y, vx: -speed, life: 2.2 });
      this.shockwaves.push({ x: x + 35, y, vx: speed, life: 2.2 });
    }

    _updateHazardsAndPickups(dt) {
      const p = this.player;
      const b = this.boss;

      // Ground Shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.x += sw.vx * dt;
        sw.life -= dt;
        if (this.bridgeBroken && sw.x > 2535 && sw.x < 3145) {
          // Shockwaves dissipate cleanly over the shattered chasm!
          this.shockwaves.splice(i, 1);
          continue;
        }
        if (sw.life <= 0 || sw.x < this.arenaLeft || sw.x > this.arenaRight) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        if (Math.abs(p.x - sw.x) < 30 && Math.abs(p.y - sw.y) < 34) {
          this._damagePlayer(sw.x);
        }
      }

      // Thunder Orbs & CYAN ORB REFLECT!
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const o = this.orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.life -= dt;
        o.pulse += dt * 10;

        if (o.life <= 0 || o.x < this.arenaLeft - 120 || o.x > this.arenaRight + 120 || o.y > 1060 || o.y < 80) {
          this.orbs.splice(i, 1);
          continue;
        }

        if (o.reflected) {
          if (Math.hypot(o.x - b.x, o.y - (b.y - 68)) < 82) {
            this.orbs.splice(i, 1);
            this._damageBoss(2, 'CYAN REFLECT! DIZZY!', true);
          }
          continue;
        }

        const dist = Math.hypot(p.x - o.x, p.y - 42 - o.y);
        if (o.reflectable && dist < o.r + 48 && (p.dashTimer > 0 || p.slideAttackTimer > 0 || p.eagleBoostTimer > 0)) {
          // REFLECT STRAIGHT INTO KING DROP BEAR!
          o.reflected = true;
          const dx = b.x - o.x;
          const dy = b.y - 68 - o.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          o.vx = (dx / len) * 920;
          o.vy = (dy / len) * 920;
          o.life = 2.4;
          p.invulnTimer = Math.max(p.invulnTimer, 0.35);
          this.hitStopTimer = 0.05;
          this.game.audio.playSfx('crate', { rate: 1.35 });
          this._spawnBurst(o.x, o.y, '#7ef8ff', 22);
          this._addPopup(o.x, o.y - 34, 'REFLECTED!', '#7ef8ff', 13);
          continue;
        }

        if (dist < o.r + 18) {
          this.orbs.splice(i, 1);
          this._damagePlayer(o.x);
        }
      }

      // Telegraphed Blood-Moon Lightning Columns
      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        const l = this.lightnings[i];
        if (!l.struck) {
          l.telegraph -= dt;
          if (l.telegraph <= 0) {
            l.struck = true;
            this.lightningFlash = 0.45;
            this.game.audio.playSfx('crate', { rate: 0.72, volume: 0.55 });
            this.game.effects.triggerShake(8, 0.18);
          }
        } else {
          l.strikeTimer -= dt;
          if (Math.abs(p.x - l.x) < 34 && p.y > 220) {
            this._damagePlayer(l.x);
          }
          if (l.strikeTimer <= 0) {
            this.lightnings.splice(i, 1);
          }
        }
      }

      // Arena Pickups (Healing Hearts & Vegemite Shield drops!)
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.life -= dt;
        pk.vy = Math.min(480, pk.vy + 900 * dt);
        pk.y += pk.vy * dt;
        if (pk.y > this.arenaFloorY - 26) {
          pk.y = this.arenaFloorY - 26;
          pk.vy = 0;
        }
        if (pk.life <= 0) {
          this.pickups.splice(i, 1);
          continue;
        }
        if (Math.hypot(p.x - pk.x, p.y - 42 - pk.y) < 46) {
          if (pk.type === 'heart') {
            p.lives = Math.min(p.maxLives, p.lives + 1);
            this.game.audio.playTone('shield');
            this._addPopup(pk.x, pk.y - 26, '+1 HEART!', '#ff6b8b', 13);
          } else if (pk.type === 'shield') {
            p.shieldActive = true;
            this.game.audio.playTone('shield');
            this._addPopup(pk.x, pk.y - 26, 'VEGEMITE SHIELD!', '#ffd22b', 13);
          }
          this._spawnBurst(pk.x, pk.y, '#ffd22b', 18);
          this.pickups.splice(i, 1);
        }
      }
    }

    _damagePlayer(sourceX) {
      const p = this.player;
      if (p.invulnTimer > 0 || this.state === 'victory') return;

      // Persistent 1-Hit Vegemite Shield blocks the hit!
      if (p.shieldActive) {
        p.shieldActive = false;
        p.invulnTimer = 1.25;
        p.vy = -360;
        p.vx = (p.x < sourceX ? -1 : 1) * 280;
        this.game.audio.playTone('shieldBreak');
        this.game.effects.triggerShake(9, 0.22);
        this.game.effects.triggerFlash('#ffd22b', 0.35);
        this._spawnBurst(p.x, p.y - 40, '#ffd22b', 22);
        this._addPopup(p.x, p.y - 78, 'SHIELD BLOCKED!', '#ffd22b', 13);
        return;
      }

      p.lives = Math.max(0, p.lives - 1);
      p.invulnTimer = 1.5;
      p.vy = -420;
      p.vx = (p.x < sourceX ? -1 : 1) * 300;
      p.onVine = null;
      this.game.audio.playSfx('roar', { volume: 0.45 });
      this.game.effects.triggerShake(12, 0.28);
      this.game.effects.triggerFlash('#ff3b3b', 0.42);
      this._spawnBurst(p.x, p.y - 40, '#ff4d4d', 18);
      this._addPopup(p.x, p.y - 78, 'OUCH!', '#ff5c5c', 13);

      if (p.lives <= 0 && this.callbacks.onPlayerDefeated) {
        this.callbacks.onPlayerDefeated();
      }
    }

    /* =====================================================================
     * ACT 4: GOLDEN SUNRISE BEAT -> LAUNCH STORY ENDING SEQUENCE!
     * =================================================================== */
    _triggerVictory() {
      this.boss.defeated = true;
      this.boss.tumbleVy = -460;
      this.state = 'victory';
      this.stateTimer = 0;
      this.starsCollected[2] = true; // Star #3: Defeat King Drop Bear!
      this.bearsDefeated++;
      this.orbs.length = 0;
      this.shockwaves.length = 0;
      this.lightnings.length = 0;
      this.boomerangCrown.active = false;
      this.player.onVine = null;
      this.player.vx = 0;

      // Pop King's Crown spinning skyward!
      this.crownFly = {
        x: this.boss.x,
        y: this.boss.y - 110,
        vx: -140,
        vy: -560,
        rot: 0
      };

      this.game.audio.playSfx('clear');
      this.game.effects.triggerShake(18, 0.55);
      this.game.effects.triggerFlash('#fff6b3', 0.65);
      this._spawnBurst(this.boss.x, this.boss.y - 70, '#ffd22b', 40);
      this.game.effects.showBanner('KING DROP BEAR DEFEATED!', 'THE GOLDEN VEGEMITE IS SAVED!', 2.6);
    }

    _updateVictory(dt) {
      this.sunriseAlpha = Math.min(1, this.stateTimer / 2.2);

      // King tumbles hilariously off into the misty valley
      this.boss.tumbleVy += 1200 * dt;
      this.boss.y += this.boss.tumbleVy * dt;
      this.boss.x += 120 * dt;
      this.boss.tumbleRot += dt * 7;

      if (this.crownFly) {
        this.crownFly.vy += 980 * dt;
        this.crownFly.x += this.crownFly.vx * dt;
        this.crownFly.y += this.crownFly.vy * dt;
        this.crownFly.rot += dt * 11;
      }

      // Golden Vegemite Jar floats down gently into our Hero's raised hands!
      const jar = this.vegemiteJar;
      jar.x += (this.player.x - jar.x) * Math.min(1, dt * 3.5);
      jar.y += (this.player.y - 102 - jar.y) * Math.min(1, dt * 3.2);

      if (this.stateTimer >= 2.65 && !this.finished) {
        this.finished = true;
        if (this.callbacks.onLevelClear) {
          this.callbacks.onLevelClear({
            stars: this.starsCollected.slice(),
            coins: this.coinsCollected,
            stomps: this.bearsDefeated,
            closeCalls: 0,
            isFinalBoss: true
          });
        }
      }
    }

    /* =====================================================================
     * PARTICLES, DEBRIS & FLOATING POPUPS
     * =================================================================== */
    _spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 80 + Math.random() * 240;
        this.burstParticles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 60,
          size: 4 + Math.random() * 5,
          color,
          life: 0.45 + Math.random() * 0.35
        });
      }
    }

    _spawnDebris(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        this.debris.push({
          x: x + (Math.random() - 0.5) * 30,
          y: y + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 360,
          vy: -220 - Math.random() * 320,
          w: 14 + Math.random() * 14,
          h: 6 + Math.random() * 6,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 14,
          color,
          life: 1.2 + Math.random() * 0.6
        });
      }
    }

    _addPopup(x, y, text, color, size) {
      this.popups.push({ x, y, text, color: color || '#ffd22b', size: size || 12, life: 1.25 });
    }

    _updateParticles(dt) {
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const pt = this.burstParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.burstParticles.splice(i, 1);
      }
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 980 * dt;
        d.rot += d.vrot * dt;
        d.life -= dt;
        if (d.life <= 0) this.debris.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 36 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    /* =====================================================================
     * RENDERING — HANDCRAFTED ANCIENT GHOST GUM CITADEL & EPIC BOSS DUEL!
     * =================================================================== */
    render(ctx) {
      this.W = this.cfg.WIDTH;
      this.H = this.cfg.HEIGHT;
      this.viewW = Math.round(this.W / this.zoom);
      this.viewH = Math.round(this.H / this.zoom);
      const W = this.W;
      const H = this.H;
      const assets = this.game.assets;

      // 1. PANORAMIC BLOOD-MOON CITADEL SKY -> GOLDEN SUNRISE TRANSITION!
      this._renderBackdrop(ctx, assets);

      // 2. WORLD SPACE (0.66x OPEN-SKY ZOOM)
      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-Math.round(this.cameraX), -Math.round(this.cameraY));

      // Background Silhouette Ghost-Gum Trunks & Royal Canopy Architecture
      this._renderGhostGumArchitecture(ctx, assets);

      // Central Thermal Updraft (Phase 2+)
      if (this.bridgeBroken) {
        this._renderThermalUpdraft(ctx);
      }

      // All Platforms, Curved Boughs & Timber Suspension Bridges (16-bit Pixel Tiles!)
      this._renderAllPlatforms(ctx, assets);

      // Back-Layer Bush Ferns, Royal Archway, Royal Throne & Roaring Fire Braziers
      this._renderCitadelFerns(ctx, assets, false);
      this._renderRoyalArchway(ctx, assets);
      this._renderRoyalThrone(ctx, assets);
      this._renderBraziers(ctx, assets);

      // Swinging Brass Outback Lanterns & Glowing Embers
      this._renderLanterns(ctx, assets);
      this._renderEmbers(ctx);

      // Act 1 Props (Bark Seal, Trampolines, Enemies, Shield, Star #1, Coins)
      this._renderAct1Props(ctx, assets);

      // Arena Props (Side Trampolines, Chasm Webs, Dash Rings, Star #2, Pickups)
      this._renderArenaProps(ctx, assets);

      // Swinging Ghost-Gum Vines
      this._renderVines(ctx);

      // Floating Golden Vegemite Jar
      this._renderVegemiteJar(ctx, assets);

      // Telegraphed Pounce Reticle & Lightning Beams
      this._renderTelegraphs(ctx);

      // King Drop Bear + Boomerang Crown
      this._renderBoss(ctx, assets);
      this._renderBoomerangCrown(ctx);

      // Giant Golden Eagle Ally (Phase 3)
      this._renderEagleAlly(ctx, assets);

      // Shockwaves & Thunder Orbs
      this._renderShockwavesAndOrbs(ctx);

      // Player Character (Classic, Ranger, or Bigfoot!)
      this._renderPlayer(ctx, assets);

      // Foreground Bush Ferns & Flying Debris, Burst Particles & World Popups
      this._renderCitadelFerns(ctx, assets, true);
      this._renderParticlesAndPopups(ctx);

      ctx.restore();

      // Lightning sky flash
      if (this.lightningFlash > 0) {
        ctx.fillStyle = `rgba(255, 244, 214, ${this.lightningFlash * 0.35})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 3. SCREEN-SPACE HUD & INTRO DIALOG
      this._renderHud(ctx);
      if (this.state === 'intro_cutscene') {
        this._renderIntroDialog(ctx);
      }
      this.game.effects.drawForeground(ctx);
    }

    _renderBackdrop(ctx, assets) {
      const W = this.W;
      const H = this.H;
      const t = this.animTime;

      // Deep Crimson-Violet Blood-Moon Storm Sky Base
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#120718');
      skyGrad.addColorStop(0.38, '#2d0d24');
      skyGrad.addColorStop(0.74, '#591829');
      skyGrad.addColorStop(1, '#1b0d1a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Twinkling high-altitude twilight storm stars (fade out on sunrise)
      const starAlpha = Math.max(0, 1 - this.sunriseAlpha * 1.6);
      if (starAlpha > 0.02) {
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 79 + 31 - this.cameraX * 0.05) % (W + 30) + (W + 30)) % (W + 30) - 15;
          const sy = 22 + ((i * 43) % 210);
          const tw = (0.4 + 0.6 * Math.sin(t * (2.1 + (i % 4) * 0.5) + i * 1.4)) * starAlpha;
          ctx.fillStyle = i % 4 === 0 ? `rgba(255, 212, 148, ${tw.toFixed(2)})` : `rgba(255, 188, 196, ${tw.toFixed(2)})`;
          const sz = i % 5 === 0 ? 3 : 2;
          ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
        }
      }

      // Dramatic Stylised Cratered Blood Moon hanging above the Ghost Gum Citadel
      const moonAlpha = Math.max(0, 1 - this.sunriseAlpha * 1.4);
      if (moonAlpha > 0.02) {
        const mx = Math.round(W * 0.58 - this.cameraX * 0.025);
        const my = 124;
        ctx.save();
        ctx.globalAlpha = moonAlpha;
        const glow = ctx.createRadialGradient(mx, my, 24, mx, my, 152);
        glow.addColorStop(0, 'rgba(255, 118, 72, 0.56)');
        glow.addColorStop(0.45, 'rgba(220, 42, 48, 0.24)');
        glow.addColorStop(1, 'rgba(255, 40, 40, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, 152, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#a81c26';
        ctx.beginPath();
        ctx.arc(mx, my, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e83d35';
        ctx.beginPath();
        ctx.arc(mx - 2, my - 2, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff8462';
        ctx.beginPath();
        ctx.arc(mx - 14, my - 12, 18, 0, Math.PI * 2);
        ctx.fill();
        // Subtle pixel craters on the Blood Moon
        ctx.fillStyle = 'rgba(128, 22, 34, 0.45)';
        ctx.beginPath();
        ctx.arc(mx + 16, my + 12, 11, 0, Math.PI * 2);
        ctx.arc(mx - 8, my + 22, 7, 0, Math.PI * 2);
        ctx.arc(mx + 18, my - 18, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Drifting 16-bit Parallax Crimson Storm Clouds
      if (this.stormClouds) {
        for (let i = 0; i < this.stormClouds.length; i++) {
          const cl = this.stormClouds[i];
          const cx = Math.round(cl.x);
          const cy = Math.round(cl.y);
          ctx.fillStyle = this.sunriseAlpha > 0.35 ? 'rgba(255, 224, 178, 0.32)' : 'rgba(56, 18, 38, 0.44)';
          ctx.fillRect(cx, cy + 8, cl.w, cl.h - 6);
          ctx.fillStyle = this.sunriseAlpha > 0.35 ? 'rgba(255, 240, 200, 0.42)' : 'rgba(98, 28, 48, 0.36)';
          ctx.fillRect(cx + 16, cy, cl.w - 32, cl.h - 10);
        }
      }

      // Layered Citadel Canopy Panorama blended smoothly with the Blood-Moon sky
      const bg = assets.get('storyBgCitadel') || assets.get('bgBloodmoon');
      if (bg && bg.naturalWidth > 0) {
        const scrollX = -(this.cameraX * 0.14) % W;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(bg, Math.round(scrollX), 0, W, H);
        ctx.drawImage(bg, Math.round(scrollX + W), 0, W, H);
        ctx.restore();
      }

      // Atmospheric deep-canopy valley mist rising from below the treetops
      const mist = ctx.createLinearGradient(0, H * 0.62, 0, H);
      mist.addColorStop(0, 'rgba(26, 12, 28, 0)');
      mist.addColorStop(0.65, 'rgba(38, 16, 36, 0.38)');
      mist.addColorStop(1, 'rgba(18, 8, 22, 0.72)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, H * 0.62, W, H * 0.38);

      // Radiant Outback Sunrise Wash on Victory!
      if (this.sunriseAlpha > 0.01) {
        ctx.save();
        const sunGrad = ctx.createLinearGradient(0, 0, 0, H);
        sunGrad.addColorStop(0, `rgba(255, 198, 92, ${this.sunriseAlpha * 0.72})`);
        sunGrad.addColorStop(0.6, `rgba(255, 232, 145, ${this.sunriseAlpha * 0.55})`);
        sunGrad.addColorStop(1, `rgba(80, 145, 72, ${this.sunriseAlpha * 0.35})`);
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    _renderGhostGumArchitecture(ctx, assets) {
      // Distant silhouetted Ghost-Gum trunks rising from the valley mist
      const bgTrunks = [120, 660, 1210, 1790, 2390, 2840, 3290];
      for (let i = 0; i < bgTrunks.length; i++) {
        const tx = bgTrunks[i];
        const tw = i === 5 ? 172 : 96;
        ctx.fillStyle = 'rgba(24, 16, 30, 0.58)';
        ctx.fillRect(tx - tw / 2, 0, tw, 1140);
        // Pale moonlit ghost-gum bark highlights & flaking peel patches
        ctx.fillStyle = 'rgba(222, 210, 198, 0.16)';
        ctx.fillRect(tx - tw / 2 + 12, 0, 16, 1140);
        ctx.fillStyle = 'rgba(166, 98, 66, 0.14)';
        for (let py = 120 + (i % 3) * 60; py < 1050; py += 210) {
          ctx.fillRect(tx - tw * 0.12, py, tw * 0.28, 48);
        }
      }

      // COLOSSAL WALL-KICKABLE TWIN GHOST-GUM TRUNKS FRAMING THE GRAND ARENA!
      const bannerSpr = assets && assets.get('citadelBanner');
      const arenaTrunks = [
        { x: this.arenaLeft - 88, w: 96, side: 'left' },
        { x: this.arenaRight - 8, w: 96, side: 'right' }
      ];
      for (let i = 0; i < arenaTrunks.length; i++) {
        const tr = arenaTrunks[i];
        const grad = ctx.createLinearGradient(tr.x, 0, tr.x + tr.w, 0);
        grad.addColorStop(0, '#786d64');
        grad.addColorStop(0.32, '#ebe3d5');
        grad.addColorStop(0.72, '#cfc3b0');
        grad.addColorStop(1, '#524740');
        ctx.fillStyle = grad;
        ctx.fillRect(tr.x, 0, tr.w, 1160);

        // Crisp 16-bit bark striations, flaking cinnamon bark & moss knots
        for (let y = 48; y < 1120; y += 92) {
          ctx.fillStyle = 'rgba(116, 70, 44, 0.45)';
          ctx.fillRect(tr.x + 18 + ((y * 13) % 38), y, 16, 42);
          ctx.fillStyle = 'rgba(42, 32, 28, 0.42)';
          ctx.fillRect(tr.x + 18 + ((y * 13) % 38), y + 42, 16, 4);
          ctx.fillStyle = '#3a8c50';
          ctx.fillRect(tr.x + (i === 0 ? tr.w - 14 : 4), y + 54, 10, 18);
        }
        // Hammered Royal Gold Trunk Bands emphasizing wall-kick grip zone!
        for (const by of [285, 565, 835]) {
          ctx.fillStyle = '#1b1116';
          ctx.fillRect(tr.x - 3, by - 3, tr.w + 6, 22);
          ctx.fillStyle = '#d99624';
          ctx.fillRect(tr.x, by, tr.w, 16);
          ctx.fillStyle = '#fff099';
          ctx.fillRect(tr.x + 4, by + 2, tr.w - 8, 4);
          ctx.fillStyle = '#8c5510';
          ctx.fillRect(tr.x, by + 12, tr.w, 4);
        }

        ctx.strokeStyle = '#1b1218';
        ctx.lineWidth = 4;
        ctx.strokeRect(tr.x, 0, tr.w, 1160);

        // Fluttering 16-Bit Royal Crimson Drop Bear Banners hung on the Twin Trunks!
        const bx = tr.side === 'left' ? tr.x + tr.w - 8 : tr.x - 62;
        const sway = Math.sin(this.animTime * 3.2 + i * 2.1) * 0.04;
        ctx.save();
        ctx.translate(bx + 35, 304);
        ctx.rotate(sway);
        if (bannerSpr && bannerSpr.naturalWidth > 0) {
          const ps = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bannerSpr, -35, 0, 70, 175);
          ctx.imageSmoothingEnabled = ps;
        } else {
          ctx.fillStyle = '#a81924';
          ctx.fillRect(-24, 0, 48, 150);
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 3;
          ctx.strokeRect(-24, 0, 48, 150);
        }
        ctx.restore();
      }

      // Overarching Upper Ghost-Gum Canopy Bough framing the top of the arena
      ctx.fillStyle = '#17261c';
      ctx.beginPath();
      ctx.moveTo(this.arenaLeft - 120, 0);
      ctx.lineTo(this.arenaRight + 120, 0);
      ctx.lineTo(this.arenaRight + 120, 175);
      ctx.quadraticCurveTo(this.arenaCenter, 265, this.arenaLeft - 120, 175);
      ctx.closePath();
      ctx.fill();

      // Chunky 16-bit dark-outlined eucalyptus leaf clusters draping down from upper boughs
      for (let lx = 110; lx < this.worldWidth; lx += 160) {
        const sway = Math.round(Math.sin(this.animTime * 2.1 + lx * 0.02) * 5);
        const ly = 148 + (lx % 42);
        ctx.fillStyle = '#121c18';
        ctx.fillRect(lx + sway - 56, ly - 32, 112, 64);
        ctx.fillStyle = '#20452b';
        ctx.fillRect(lx + sway - 52, ly - 28, 104, 56);
        ctx.fillStyle = '#326b3b';
        ctx.fillRect(lx + sway - 42, ly - 24, 78, 36);
        ctx.fillStyle = '#56a852';
        ctx.fillRect(lx + sway - 34, ly - 20, 48, 14);
      }
    }

    _renderAllPlatforms(ctx, assets) {
      const plats = this._getAllPlatforms();
      for (let i = 0; i < plats.length; i++) {
        const pl = plats[i];
        if (pl.style === 'bridge') {
          this._drawTimberSuspensionBridge(ctx, pl, assets);
        } else if (pl.style === 'high_bough') {
          this._drawCurvedGhostBough(ctx, pl, assets);
        } else {
          this._drawGnarledGhostDeck(ctx, pl, assets);
        }
      }
    }

    _drawGnarledGhostDeck(ctx, pl, assets) {
      // Supporting pale Ghost-Gum root pillar descending into the valley mist
      ctx.fillStyle = '#241b1c';
      ctx.fillRect(pl.x + 20, pl.y + pl.h - 4, pl.w - 40, 320);
      ctx.fillStyle = '#5c5048';
      ctx.fillRect(pl.x + 24, pl.y + pl.h - 4, pl.w - 48, 320);
      ctx.fillStyle = '#b8ac99';
      ctx.fillRect(pl.x + 36, pl.y + pl.h - 4, Math.min(46, pl.w * 0.16), 320);
      ctx.fillRect(pl.x + pl.w - 80, pl.y + pl.h - 4, Math.min(36, pl.w * 0.12), 320);
      ctx.fillStyle = '#e0d6c5';
      ctx.fillRect(pl.x + 42, pl.y + pl.h - 4, Math.min(18, pl.w * 0.06), 320);

      const deckSpr = assets && assets.get('citadelDeckTile');
      if (deckSpr && deckSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        const tileW = 128;
        const tileH = 96;
        // Dark pixel framing border along deck ends
        ctx.fillStyle = '#160e18';
        ctx.fillRect(pl.x - 4, pl.y - 3, pl.w + 8, tileH + 5);
        for (let tx = pl.x; tx < pl.x + pl.w; tx += tileW) {
          const drawW = Math.min(tileW, pl.x + pl.w - tx);
          const srcW = Math.round((drawW / tileW) * deckSpr.naturalWidth);
          ctx.drawImage(deckSpr, 0, 0, srcW, deckSpr.naturalHeight, tx, pl.y - 2, drawW, tileH);
        }
        ctx.imageSmoothingEnabled = ps;
      } else {
        const grad = ctx.createLinearGradient(pl.x, pl.y, pl.x, pl.y + pl.h);
        grad.addColorStop(0, '#ebe3d5');
        grad.addColorStop(0.5, '#cfc3ae');
        grad.addColorStop(1, '#7a6c5d');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(pl.x - 4, pl.y, pl.w + 8, pl.h + 6, 14);
        ctx.fill();
        ctx.fillStyle = '#397d34';
        ctx.fillRect(pl.x + 2, pl.y - 2, pl.w - 4, 10);
      }
    }

    _drawCurvedGhostBough(ctx, pl, assets) {
      const boughSpr = assets && assets.get('citadelBough');
      if (boughSpr && boughSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(boughSpr, Math.round(pl.x - 6), Math.round(pl.y - 4), Math.round(pl.w + 12), 54);
        ctx.imageSmoothingEnabled = ps;
        return;
      }
      ctx.save();
      ctx.fillStyle = '#dcd2c0';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#4c9e3e';
      ctx.fillRect(pl.x + 4, pl.y, pl.w - 8, 8);
      ctx.restore();
    }

    _drawTimberSuspensionBridge(ctx, pl, assets) {
      ctx.save();
      // Carved timber anchor posts at both ends of the suspension bridge
      for (const postX of [pl.x + 2, pl.x + pl.w - 16]) {
        ctx.fillStyle = '#180d0b';
        ctx.fillRect(postX - 2, pl.y - 48, 18, 56);
        ctx.fillStyle = '#6e3b1b';
        ctx.fillRect(postX, pl.y - 46, 14, 52);
        ctx.fillStyle = '#a86432';
        ctx.fillRect(postX + 2, pl.y - 44, 5, 48);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(postX, pl.y - 44, 14, 5);
      }

      const brSpr = assets && assets.get('citadelBridgeTile');
      if (brSpr && brSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        const tileW = 128;
        const tileH = 64;
        for (let tx = pl.x; tx < pl.x + pl.w; tx += tileW) {
          const drawW = Math.min(tileW, pl.x + pl.w - tx);
          const srcW = Math.round((drawW / tileW) * brSpr.naturalWidth);
          // Align plank surface (y=16/32 in sprite) right onto pl.y!
          ctx.drawImage(brSpr, 0, 0, srcW, brSpr.naturalHeight, tx, pl.y - 32, drawW, tileH);
        }
        ctx.imageSmoothingEnabled = ps;
      } else {
        ctx.fillStyle = '#8f5528';
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h - 4);
      }

      // Subtle glowing crack warning on the Arena Center Bridge when King is near Phase 2!
      if (pl === this.arenaCenterBridge && this.boss.hp <= 10 && !this.bridgeBroken) {
        const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 11);
        ctx.strokeStyle = `rgba(255, 210, 43, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.arenaCenter - 44, pl.y + 2);
        ctx.lineTo(this.arenaCenter - 12, pl.y + 18);
        ctx.lineTo(this.arenaCenter + 28, pl.y + 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderRoyalArchway(ctx, assets) {
      const ax = 1910;
      const ay = 820;
      const archSpr = assets && assets.get('citadelArch');
      ctx.save();
      if (archSpr && archSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        // Subtle warm golden sanctuary backlight through the archway
        const aGlow = ctx.createRadialGradient(ax + 56, ay - 120, 14, ax + 56, ay - 120, 140);
        aGlow.addColorStop(0, 'rgba(255, 214, 96, 0.24)');
        aGlow.addColorStop(1, 'rgba(255, 110, 40, 0)');
        ctx.fillStyle = aGlow;
        ctx.beginPath();
        ctx.arc(ax + 56, ay - 120, 140, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(archSpr, ax - 64, ay - 236, 240, 240);
        ctx.imageSmoothingEnabled = ps;

        // Crisp floating golden sign plaque above the crown
        const bob = Math.sin(this.animTime * 4) * 3;
        ctx.fillStyle = 'rgba(22, 12, 24, 0.88)';
        ctx.fillRect(ax - 32, ay - 274 + bob, 176, 30);
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ax - 32, ay - 274 + bob, 176, 30);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '10px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('CROWN THRONE ▶', ax + 56, ay - 258 + bob);
      } else {
        ctx.fillStyle = '#cfc3b0';
        ctx.fillRect(ax - 16, ay - 210, 32, 210);
        ctx.fillRect(ax + 96, ay - 210, 32, 210);
      }
      ctx.restore();
    }

    _renderRoyalThrone(ctx, assets) {
      const tx = this.arenaCenter;
      const ty = 340;
      const throneSpr = assets && assets.get('citadelThrone');
      ctx.save();
      if (throneSpr && throneSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(throneSpr, Math.round(tx - 110), Math.round(ty - 196), 220, 198);
        ctx.imageSmoothingEnabled = ps;
      } else {
        ctx.fillStyle = '#4a2614';
        ctx.fillRect(tx - 95, ty - 24, 190, 26);
        ctx.fillStyle = '#8f1b24';
        ctx.fillRect(tx - 58, ty - 110, 116, 86);
      }
      ctx.restore();
    }

    _renderBraziers(ctx, assets) {
      if (!this.braziers) return;
      const t = this.animTime;
      const brSpr = assets && assets.getAnimFrame('citadelBrazier', t, 7.5, 'citadelBrazier1');
      const ps = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < this.braziers.length; i++) {
        const br = this.braziers[i];
        const flick = 0.88 + Math.sin(t * 14 + i * 1.9) * 0.08 + Math.sin(t * 25 + i) * 0.04;
        const bw = Math.round(78 * br.scale);
        const bh = Math.round(94 * br.scale);

        // Warm flickering firelight aura illuminating the Ghost-Gum decks!
        const rGlow = ctx.createRadialGradient(br.x, br.y - bh * 0.62, 8, br.x, br.y - bh * 0.62, 138 * flick);
        rGlow.addColorStop(0, 'rgba(255, 206, 86, 0.44)');
        rGlow.addColorStop(0.45, 'rgba(255, 98, 32, 0.18)');
        rGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rGlow;
        ctx.beginPath();
        ctx.arc(br.x, br.y - bh * 0.62, 138 * flick, 0, Math.PI * 2);
        ctx.fill();

        if (brSpr && brSpr.naturalWidth > 0) {
          ctx.drawImage(brSpr, Math.round(br.x - bw * 0.5), Math.round(br.y - bh + 4), bw, bh);
        }
        // Rising firelight pixel embers above each brazier
        for (let em = 0; em < 3; em++) {
          const cyc = (t * 0.65 + em * 0.333 + i * 0.17) % 1;
          const ex = Math.round(br.x + Math.sin(t * 4.2 + em * 2 + i) * (8 + cyc * 10));
          const ey = Math.round(br.y - bh * 0.72 - cyc * 58);
          ctx.fillStyle = em === 0
            ? `rgba(255, 244, 170, ${(Math.sin(cyc * Math.PI) * 0.9).toFixed(2)})`
            : `rgba(255, 126, 38, ${(Math.sin(cyc * Math.PI) * 0.85).toFixed(2)})`;
          ctx.fillRect(ex - 2, ey - 2, 4, 4);
        }
      }
      ctx.imageSmoothingEnabled = ps;
    }

    _renderCitadelFerns(ctx, assets, isFront) {
      if (!this.citadelFerns) return;
      const fernSpr = assets && assets.get('campFern');
      if (!fernSpr || fernSpr.naturalWidth <= 0) return;
      const ps = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < this.citadelFerns.length; i++) {
        const fn = this.citadelFerns[i];
        if (!!fn.front !== !!isFront) continue;
        const fw = Math.round(86 * fn.scale);
        const fh = Math.round(56 * fn.scale);
        ctx.save();
        ctx.translate(fn.x, fn.y + 4);
        if (fn.flip) ctx.scale(-1, 1);
        ctx.drawImage(fernSpr, -fw / 2, -fh, fw, fh);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = ps;
    }

    _renderLanterns(ctx, assets) {
      const lanSpr = assets && assets.get('citadelLantern');
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        const swayAng = Math.sin(this.animTime * 2.4 + i * 1.1) * 0.11;
        const lx = l.x + Math.sin(swayAng) * 42;
        const ly = l.y;
        ctx.save();
        ctx.strokeStyle = '#241a1c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(l.x, ly - 58);
        ctx.lineTo(lx, ly - 4);
        ctx.stroke();

        // Warm flickering lantern glow
        const lf = 0.88 + Math.sin(this.animTime * 8.5 + i * 1.7) * 0.12;
        const g = ctx.createRadialGradient(lx, ly + 18, 6, lx, ly + 18, 72 * lf);
        g.addColorStop(0, 'rgba(255, 224, 120, 0.52)');
        g.addColorStop(0.55, 'rgba(255, 152, 48, 0.18)');
        g.addColorStop(1, 'rgba(255, 160, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly + 18, 72 * lf, 0, Math.PI * 2);
        ctx.fill();

        if (lanSpr && lanSpr.naturalWidth > 0) {
          const ps = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(lx), Math.round(ly - 8));
          ctx.rotate(swayAng);
          ctx.drawImage(lanSpr, -24, 0, 48, 72);
          ctx.imageSmoothingEnabled = ps;
        } else {
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(lx - 8, ly, 16, 20);
          ctx.strokeStyle = '#2b1b0e';
          ctx.lineWidth = 2;
          ctx.strokeRect(lx - 8, ly, 16, 20);
        }
        ctx.restore();
      }
    }

    _renderEmbers(ctx) {
      for (let i = 0; i < this.embers.length; i++) {
        const em = this.embers[i];
        ctx.fillStyle = i % 3 === 0 ? '#ffd22b' : 'rgba(255, 130, 82, 0.72)';
        ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
      }
    }

    _renderThermalUpdraft(ctx) {
      const u = this.centerUpdraft;
      ctx.save();
      const grad = ctx.createLinearGradient(0, u.bottomY, 0, u.topY);
      grad.addColorStop(0, 'rgba(255, 218, 92, 0.34)');
      grad.addColorStop(0.6, 'rgba(126, 248, 255, 0.22)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(u.x, u.topY, u.w, u.bottomY - u.topY);

      // Rising wind ribbons
      ctx.strokeStyle = 'rgba(255, 245, 185, 0.72)';
      ctx.lineWidth = 3.5;
      for (let s = 0; s < 5; s++) {
        const sx = u.x + 22 + s * 36;
        const offset = ((this.animTime * 420 + s * 135) % (u.bottomY - u.topY));
        const sy = u.bottomY - offset;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.sin(this.animTime * 5 + s) * 10, sy - 64);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderAct1Props(ctx, assets) {
      // Cracked Royal Bark Seal Gate (16-bit Pixel Sprite + Pulsing Cyan Break Aura!)
      const g = this.approachGate;
      if (!g.broken) {
        const sx = g.hitShake > 0 ? Math.sin(this.animTime * 60) * 5 : 0;
        const gateSpr = assets.get('citadelBarkGate');
        const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 6.5);
        ctx.save();
        // Subtle cyan breakable aura
        const gGlow = ctx.createRadialGradient(g.x + g.w * 0.5 + sx, g.y + g.h * 0.5, 8, g.x + g.w * 0.5 + sx, g.y + g.h * 0.5, 68);
        gGlow.addColorStop(0, `rgba(92, 230, 255, ${(0.32 * pulse).toFixed(2)})`);
        gGlow.addColorStop(1, 'rgba(92, 230, 255, 0)');
        ctx.fillStyle = gGlow;
        ctx.beginPath();
        ctx.arc(g.x + g.w * 0.5 + sx, g.y + g.h * 0.5, 68, 0, Math.PI * 2);
        ctx.fill();

        if (gateSpr && gateSpr.naturalWidth > 0) {
          const ps = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(gateSpr, Math.round(g.x - 10 + sx), Math.round(g.y - 4), g.w + 20, g.h + 6);
          ctx.imageSmoothingEnabled = ps;
        } else {
          ctx.fillStyle = '#6b3e1d';
          ctx.fillRect(g.x + sx, g.y, g.w, g.h);
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 3;
          ctx.strokeRect(g.x + sx, g.y, g.w, g.h);
        }
        ctx.restore();
      }

      // Act 1 Gum-Leaf Trampolines
      const trampSpr = assets.get('runLeafTrampoline') || assets.get('runSpringPad');
      for (let i = 0; i < this.approachTrampolines.length; i++) {
        const sp = this.approachTrampolines[i];
        const squash = 1 + Math.sin(sp.anim * Math.PI) * 0.25;
        ctx.save();
        ctx.translate(sp.x + sp.w / 2, sp.y + sp.h);
        ctx.scale(squash, 2 - squash);
        if (trampSpr) ctx.drawImage(trampSpr, -sp.w / 2, -sp.h, sp.w, sp.h);
        else {
          ctx.fillStyle = '#4ad657';
          ctx.fillRect(-sp.w / 2, -sp.h, sp.w, sp.h);
        }
        ctx.restore();
      }

      // Act 1 Warm-Up Enemies (Proper Story-Mode Walking Drop Bear & Coiling/Leaping Echidna!)
      for (let i = 0; i < this.act1Enemies.length; i++) {
        const en = this.act1Enemies[i];
        if (!en.alive && en.squashedTimer <= 0) continue;

        ctx.save();
        // Ground contact shadow
        const baseY = en.baseY || en.y;
        const alt = Math.max(0, baseY - en.y);
        const shScale = Math.max(0.35, 1 - alt / 160);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(Math.round(en.x), Math.round(baseY + 2), 28 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (en.type === 'bear') {
          if (en.alive) {
            const walkSpr = assets.getAnimFrame('runnerWalkBear', this.animTime, 8, 'runBearWalk1');
            ctx.translate(Math.round(en.x), Math.round(en.y + 2));
            if (en.vx > 0) ctx.scale(-1, 1); // bear_walk_1..3 naturally faces left!
            if (walkSpr) ctx.drawImage(walkSpr, -35, -66, 70, 66);
          } else {
            const sqSpr = assets.get('runBearSquashed');
            ctx.globalAlpha = Math.min(1, en.squashedTimer * 2);
            if (sqSpr) ctx.drawImage(sqSpr, Math.round(en.x - 38), Math.round(en.y - 36), 76, 40);
          }
        } else if (en.alive) {
          // Spiny Echidna: natural 2:1 coil (72x36) & 1.67:1 leaping roll (60x36)!
          ctx.translate(Math.round(en.x), Math.round(en.y - 18));
          if (en.state === 'leap') {
            ctx.rotate(en.rot || 0);
            const rollSpr = assets.getAnimFrame('echidnaRoll', this.animTime, 12, 'runEchidnaRoll1');
            if (rollSpr) ctx.drawImage(rollSpr, -30, -18, 60, 36);
          } else {
            if (en.vx > 0) ctx.scale(-1, 1); // echidna_coil naturally faces left!
            if (en.state === 'coil') ctx.scale(1.16, 0.82);
            const coilSpr = assets.get('runEchidnaCoil') || assets.get('runEchidnaRoll1');
            if (coilSpr) ctx.drawImage(coilSpr, -36, -18, 72, 36);
          }
        }
        ctx.restore();
      }

      // Free Vegemite Shield Pickup
      if (!this.approachShield.collected) {
        const bob = Math.sin(this.animTime * 4.5) * 6;
        const shSpr = assets.get('pickupShield');
        ctx.save();
        ctx.fillStyle = 'rgba(255, 210, 43, 0.28)';
        ctx.beginPath();
        ctx.arc(this.approachShield.x, this.approachShield.y + bob, 32, 0, Math.PI * 2);
        ctx.fill();
        if (shSpr) ctx.drawImage(shSpr, this.approachShield.x - 24, this.approachShield.y - 24 + bob, 48, 48);
        else this._drawMiniVegemiteJar(ctx, this.approachShield.x, this.approachShield.y + bob, 0.8);
        ctx.restore();
      }

      // Secret Gum Star #1 (Authentic Story Mode Pixel Gum Star!)
      if (!this.act1Star.collected) {
        this._drawGumStar(ctx, this.act1Star.x, this.act1Star.y + Math.sin(this.animTime * 4) * 7, 24);
      }

      // Act 1 Spinning Gum Coins (`coinSpin` animation!)
      for (let i = 0; i < this.act1Coins.length; i++) {
        const c = this.act1Coins[i];
        if (c.collected) continue;
        const cy = c.y + Math.sin(this.animTime * 5 + i) * 4;
        const coinSpr = assets.getAnimFrame('coinSpin', this.animTime + i * 0.14, 8, 'runCoinGum');
        if (coinSpr) ctx.drawImage(coinSpr, c.x - 16, cy - 16, 32, 32);
        else {
          ctx.fillStyle = '#ffd22b';
          ctx.beginPath();
          ctx.arc(c.x, cy, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _renderArenaProps(ctx, assets) {
      // Side Gum-Leaf Trampolines
      const trampSpr = assets.get('runLeafTrampoline') || assets.get('runSpringPad');
      for (let i = 0; i < this.arenaTrampolines.length; i++) {
        const sp = this.arenaTrampolines[i];
        const squash = 1 + Math.sin(sp.anim * Math.PI) * 0.25;
        ctx.save();
        ctx.translate(sp.x + sp.w / 2, sp.y + sp.h);
        ctx.scale(squash, 2 - squash);
        if (trampSpr) ctx.drawImage(trampSpr, -sp.w / 2, -sp.h, sp.w, sp.h);
        else {
          ctx.fillStyle = '#4ad657';
          ctx.fillRect(-sp.w / 2, -sp.h, sp.w, sp.h);
        }
        ctx.restore();
      }

      // Phase 2+ Elastic Canopy Bounce-Webs
      if (this.bridgeBroken) {
        const webSpr = assets.get('runCanopyWeb');
        for (let i = 0; i < this.chasmWebs.length; i++) {
          const w = this.chasmWebs[i];
          const sag = Math.sin(w.anim * Math.PI) * 16;
          if (webSpr) {
            ctx.drawImage(webSpr, w.x, w.y - 16 + sag, w.w, 42);
          } else {
            ctx.strokeStyle = '#e8f5ff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(w.x, w.y);
            ctx.quadraticCurveTo(w.x + w.w / 2, w.y + 22 + sag, w.x + w.w, w.y);
            ctx.stroke();
          }
        }
      }

      // Sky Gum Star #2
      if (this.skyStar2.active && !this.skyStar2.collected) {
        this._drawGumStar(ctx, this.skyStar2.x, this.skyStar2.y + Math.sin(this.animTime * 4.5) * 8, 28);
      }

      // Phase 3 Dash Boost Rings
      if (this.boss.phase >= 3) {
        for (let i = 0; i < this.dashRings.length; i++) {
          const r = this.dashRings[i];
          ctx.save();
          ctx.strokeStyle = r.cooldown > 0 ? 'rgba(126, 248, 255, 0.35)' : '#7ef8ff';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.r + Math.sin(r.pulse) * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffd22b';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '18px "PressStart2P", monospace';
          ctx.fillText(r.dir > 0 ? '»' : '«', r.x, r.y + 2);
          ctx.restore();
        }
      }

      // Pickups (Hearts & Vegemite Shield)
      for (let i = 0; i < this.pickups.length; i++) {
        const pk = this.pickups[i];
        const bob = Math.sin(this.animTime * 6 + i) * 5;
        if (pk.type === 'heart') {
          ctx.save();
          ctx.fillStyle = '#ff4b6e';
          ctx.beginPath();
          ctx.arc(pk.x - 9, pk.y - 4 + bob, 11, 0, Math.PI * 2);
          ctx.arc(pk.x + 9, pk.y - 4 + bob, 11, 0, Math.PI * 2);
          ctx.moveTo(pk.x - 19, pk.y + bob);
          ctx.lineTo(pk.x, pk.y + 20 + bob);
          ctx.lineTo(pk.x + 19, pk.y + bob);
          ctx.fill();
          ctx.restore();
        } else {
          const shSpr = assets.get('pickupShield');
          if (shSpr) ctx.drawImage(shSpr, pk.x - 24, pk.y - 24 + bob, 48, 48);
          else this._drawMiniVegemiteJar(ctx, pk.x, pk.y + bob, 0.85);
        }
      }
    }

    _renderVines(ctx) {
      const vines = this._getActiveVines();
      for (let i = 0; i < vines.length; i++) {
        const v = vines[i];
        const tip = this._getVineTip(v);
        ctx.save();
        ctx.strokeStyle = '#3d8f34';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(v.pivotX, v.pivotY);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        ctx.strokeStyle = '#7de663';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(v.pivotX, v.pivotY);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        // Glowing leafy handhold knot at tip!
        ctx.fillStyle = '#ffd22b';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1b3d17';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    _renderVegemiteJar(ctx, assets) {
      const j = this.vegemiteJar;
      const bob = this.state === 'victory' ? 0 : Math.sin(this.animTime * 4) * 10;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 7);
      const jy = j.y + bob;
      ctx.save();
      // Rotating golden sunburst rays behind the sacred Vegemite Jar!
      ctx.save();
      ctx.translate(Math.round(j.x), Math.round(jy));
      for (let r = 0; r < 8; r++) {
        const ang = (r / 8) * Math.PI * 2 + this.animTime * 0.65;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 224, 96, 0.22)' : 'rgba(255, 250, 190, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 72, Math.sin(ang) * 72);
        ctx.lineTo(Math.cos(ang + 0.18) * 72, Math.sin(ang + 0.18) * 72);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const halo = ctx.createRadialGradient(j.x, jy, 10, j.x, jy, 54);
      halo.addColorStop(0, `rgba(255, 226, 98, ${(0.45 + pulse * 0.22).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(j.x, jy, 54, 0, Math.PI * 2);
      ctx.fill();

      const jarSpr = assets && assets.get('citadelVegemiteJar');
      if (jarSpr && jarSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(jarSpr, Math.round(j.x - 32), Math.round(jy - 40), 64, 80);
        ctx.imageSmoothingEnabled = ps;
      } else {
        this._drawMiniVegemiteJar(ctx, j.x, jy, 1.35);
      }
      ctx.restore();
    }

    _drawMiniVegemiteJar(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(-13, -20, 26, 8);
      ctx.strokeStyle = '#1b1108';
      ctx.lineWidth = 2;
      ctx.strokeRect(-13, -20, 26, 8);
      ctx.fillStyle = '#241409';
      ctx.fillRect(-15, -12, 30, 30);
      ctx.strokeRect(-15, -12, 30, 30);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(-13, -5, 26, 16);
      ctx.fillStyle = '#e52521';
      ctx.fillRect(-9, -2, 18, 9);
      ctx.restore();
    }

    _renderTelegraphs(ctx) {
      const b = this.boss;

      // Canopy Pounce Landing Target Reticle!
      if (b.action === 'pounce_air') {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 22);
        ctx.save();
        ctx.fillStyle = `rgba(255, 58, 58, ${0.26 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.ellipse(b.targetX, this.arenaFloorY - 4, 72, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff4b4b';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      // Telegraphed Blood-Moon Lightning Columns!
      for (let i = 0; i < this.lightnings.length; i++) {
        const l = this.lightnings[i];
        ctx.save();
        if (!l.struck) {
          const alpha = 0.22 + 0.25 * Math.sin(this.animTime * 24);
          ctx.fillStyle = `rgba(255, 86, 86, ${alpha})`;
          ctx.fillRect(l.x - 28, 120, 56, 860);
          ctx.strokeStyle = '#ffd22b';
          ctx.setLineDash([12, 10]);
          ctx.lineWidth = 3;
          ctx.strokeRect(l.x - 28, 120, 56, 860);
          ctx.textAlign = 'center';
          ctx.font = '18px "PressStart2P", monospace';
          ctx.fillStyle = '#ffd22b';
          ctx.fillText('!', l.x, 260);
        } else {
          ctx.fillStyle = 'rgba(255, 248, 200, 0.92)';
          ctx.fillRect(l.x - 26, 120, 52, 860);
          ctx.fillStyle = '#7ef8ff';
          ctx.fillRect(l.x - 10, 120, 20, 860);
        }
        ctx.restore();
      }
    }

    _renderBoss(ctx, assets) {
      const b = this.boss;
      const spr = assets.get('runKingBear') || assets.get('bear');
      ctx.save();
      ctx.translate(Math.round(b.x), Math.round(b.y));

      if (b.defeated) {
        ctx.rotate(b.tumbleRot);
      } else {
        // Phase 3 Golden Vegemite Overdrive Aura!
        if (b.phase >= 3) {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 12);
          ctx.fillStyle = `rgba(255, 210, 43, ${0.22 + pulse * 0.22})`;
          ctx.beginPath();
          ctx.arc(0, -72, 92, 0, Math.PI * 2);
          ctx.fill();
        }
        // Contact shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 58, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        if (b.facing > 0) ctx.scale(-b.scaleX, b.scaleY);
        else ctx.scale(b.scaleX, b.scaleY);
      }

      if (b.hurtTimer > 0 && Math.floor(this.animTime * 28) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      if (spr) {
        ctx.drawImage(spr, -82, -152, 164, 158);
      } else {
        ctx.fillStyle = '#5c4b42';
        ctx.fillRect(-58, -135, 116, 135);
      }

      // Clear Golden Royal Crown badge on head (hidden while Boomerang Crown is flying!)
      if (!b.crownOut && !b.defeated) {
        ctx.save();
        ctx.translate(0, -148);
        ctx.rotate(b.crownAngle);
        this._drawRoyalCrownShape(ctx, 1.0);
        ctx.restore();
      }
      ctx.restore();

      // Clear VULNERABLE OVERHEAD INDICATOR when bare-headed, dizzy, or stuck!
      if (!b.defeated && (b.crownOut || b.dizzyTimer > 0 || b.stuckTimer > 0)) {
        const bounce = Math.sin(this.animTime * 14) * 7;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '12px "PressStart2P", monospace';
        ctx.fillStyle = '#141414';
        const tag = b.crownOut ? '▼ STOMP BARE HEAD! ▼' : b.dizzyTimer > 0 ? '★ DIZZY! STOMP! ★' : '▼ STUCK! STOMP! ▼';
        ctx.fillText(tag, b.x + 2, b.y - 178 + bounce);
        ctx.fillStyle = b.crownOut ? '#ffd22b' : '#7ef8ff';
        ctx.fillText(tag, b.x, b.y - 180 + bounce);
        ctx.restore();
      }

      // Flying detached Crown during Victory!
      if (this.crownFly) {
        ctx.save();
        ctx.translate(this.crownFly.x, this.crownFly.y);
        ctx.rotate(this.crownFly.rot);
        this._drawRoyalCrownShape(ctx, 1.1);
        ctx.restore();
      }
    }

    _renderBoomerangCrown(ctx) {
      const c = this.boomerangCrown;
      if (!c.active) return;
      ctx.save();
      // Shimmering boomerang flight glow
      ctx.fillStyle = 'rgba(255, 210, 43, 0.34)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      this._drawRoyalCrownShape(ctx, 1.2);
      ctx.restore();
    }

    _drawRoyalCrownShape(ctx, sc) {
      ctx.save();
      ctx.scale(sc, sc);
      ctx.fillStyle = '#ffd22b';
      ctx.beginPath();
      ctx.moveTo(-24, 10);
      ctx.lineTo(-28, -14);
      ctx.lineTo(-10, -2);
      ctx.lineTo(0, -20);
      ctx.lineTo(10, -2);
      ctx.lineTo(28, -14);
      ctx.lineTo(24, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#241408';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#e52521';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }

    _renderEagleAlly(ctx, assets) {
      const e = this.eagleAlly;
      if (!e.active) return;
      const spr = Math.floor(e.wingPhase) % 2 === 0 ? assets.get('runEagle1') : assets.get('runEagle2');
      ctx.save();
      // Golden wind-stream ribbon trailing behind the Eagle!
      ctx.strokeStyle = 'rgba(255, 224, 96, 0.65)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - e.dir * 165, e.y + 8);
      ctx.stroke();

      ctx.translate(Math.round(e.x), Math.round(e.y));
      if (e.dir < 0) ctx.scale(-1, 1);
      if (spr) {
        // runEagle1/2 is 200x236 (aspect 0.85) => crisp 102x120!
        ctx.drawImage(spr, -51, -60, 102, 120);
      } else {
        ctx.fillStyle = '#d49a38';
        ctx.fillRect(-52, -26, 104, 52);
      }
      ctx.restore();
    }

    _renderShockwavesAndOrbs(ctx) {
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        ctx.save();
        ctx.fillStyle = '#ff6b35';
        ctx.beginPath();
        ctx.moveTo(sw.x - 28, sw.y);
        ctx.lineTo(sw.x, sw.y - 38);
        ctx.lineTo(sw.x + 28, sw.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd22b';
        ctx.beginPath();
        ctx.moveTo(sw.x - 14, sw.y);
        ctx.lineTo(sw.x, sw.y - 22);
        ctx.lineTo(sw.x + 14, sw.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < this.orbs.length; i++) {
        const o = this.orbs[i];
        const col = o.reflectable ? '#4df3ff' : '#ff4136';
        const inner = o.reflectable ? '#ffffff' : '#ffd22b';
        ctx.save();
        ctx.fillStyle = o.reflectable ? 'rgba(77, 243, 255, 0.34)' : 'rgba(255, 65, 54, 0.34)';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r + 12 + Math.sin(o.pulse) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        if (o.reflectable && !o.reflected) {
          ctx.textAlign = 'center';
          ctx.font = '8px "PressStart2P", monospace';
          ctx.fillStyle = '#ffffff';
          ctx.fillText('REFLECT!', o.x, o.y - o.r - 12);
        }
        ctx.restore();
      }
    }

    _renderPlayer(ctx, assets) {
      const p = this.player;

      // True Character Sprite Dash / Slide / Hyper-Jump / Eagle Boost Afterimages!
      for (let i = 0; i < p.afterimages.length; i++) {
        const ai = p.afterimages[i];
        const aSpr = ai.ducking
          ? (assets.get('runPlayerDuck') || assets.get('playerRight'))
          : (assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump') || assets.get('playerRight'));
        ctx.save();
        ctx.globalAlpha = Math.max(0, ai.life * 0.45);
        ctx.translate(Math.round(ai.x), Math.round(ai.y));
        if (ai.facing < 0) ctx.scale(-1, 1);
        if (aSpr) {
          if (ai.ducking) ctx.drawImage(aSpr, -48, -62, 96, 62);
          else ctx.drawImage(aSpr, -38, -98, 76, 98);
        } else {
          ctx.fillStyle = ai.color || '#7ef8ff';
          const h = ai.ducking ? 54 : 92;
          ctx.fillRect(-24, -h, 48, h);
        }
        ctx.restore();
      }

      // Crisp speed streaks trailing behind the hero during Slide & Dash-Slide!
      if (p.ducking && (Math.abs(p.vx) > 135 || p.slideAttackTimer > 0)) {
        ctx.save();
        ctx.fillStyle = p.slideAttackTimer > 0.28 ? 'rgba(92, 214, 255, 0.72)' : 'rgba(255, 218, 66, 0.65)';
        const dir = p.facing;
        ctx.fillRect(Math.round(p.x - dir * 56), Math.round(p.y - 36), 28, 4);
        ctx.fillRect(Math.round(p.x - dir * 68), Math.round(p.y - 20), 36, 4);
        ctx.fillRect(Math.round(p.x - dir * 50), Math.round(p.y - 8), 22, 3);
        ctx.restore();
      }

      // Choose animation sprite (automatically swaps CLASSIC / RANGER / BIGFOOT!)
      let spr = assets.get('playerIdle');
      if (this.state === 'victory') {
        spr = assets.get('playerUp') || assets.get('playerIdle');
      } else if (p.ducking) {
        spr = assets.get('runPlayerDuck') || assets.get('playerIdle');
      } else if (p.wallSliding) {
        spr = assets.get('runPlayerJump') || assets.get('playerIdle');
      } else if (!p.grounded) {
        if (p.jumpsUsed >= 2 && p.vy < 40) spr = assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump');
        else if (p.vy < 0) spr = assets.get('runPlayerJump') || assets.get('playerUp');
        else spr = assets.get('runPlayerFall') || assets.get('runPlayerJump');
      } else if (Math.abs(p.vx) > 25) {
        spr = assets.getAnimFrame('runnerRun', this.animTime, 12, 'playerRight');
      }

      ctx.save();
      // Persistent Vegemite Shield golden aura!
      if (p.shieldActive) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 8);
        ctx.strokeStyle = `rgba(255, 210, 43, ${0.65 + pulse * 0.35})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 46, 48 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (p.invulnTimer > 0 && Math.floor(this.animTime * 22) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      ctx.translate(Math.round(p.x), Math.round(p.y + (p.ducking ? 3 : 0)));
      ctx.rotate(p.leanAngle);
      ctx.scale(p.facing < 0 ? -p.scaleX : p.scaleX, p.scaleY);

      if (spr) {
        if (p.ducking) {
          ctx.drawImage(spr, -48, -62, 96, 62);
        } else {
          ctx.drawImage(spr, -38, -98, 76, 98);
        }
      } else {
        ctx.fillStyle = '#42e66a';
        ctx.fillRect(-24, -84, 48, 84);
      }
      ctx.restore();
    }

    _renderParticlesAndPopups(ctx) {
      for (let i = 0; i < this.debris.length; i++) {
        const d = this.debris[i];
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
        ctx.restore();
      }
      for (let i = 0; i < this.burstParticles.length; i++) {
        const pt = this.burstParticles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life * 1.4);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.6);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${pop.size}px "PressStart2P", monospace`;
        ctx.fillStyle = '#141414';
        ctx.fillText(pop.text, pop.x + 2, pop.y + 2);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }

    _drawPixelStar(ctx, cx, cy, r, fill, stroke) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      const bar = Math.max(4, Math.round(r * 0.28));
      const pad = Math.max(4, Math.round(r * 0.25));
      ctx.fillStyle = stroke || '#ff8c1a';
      ctx.fillRect(-r, -bar, r * 2, bar * 2);
      ctx.fillRect(-bar, -r, bar * 2, r * 2);
      ctx.fillRect(-r + pad, -r + pad, (r - pad) * 2, (r - pad) * 2);
      const inset = Math.max(2, Math.round(r * 0.14));
      ctx.fillStyle = fill || '#ffd22b';
      ctx.fillRect(-r + inset, -(bar - inset), (r - inset) * 2, (bar - inset) * 2);
      ctx.fillRect(-(bar - inset), -r + inset, (bar - inset) * 2, (r - inset) * 2);
      ctx.fillRect(-r + pad + inset, -r + pad + inset, (r - pad - inset) * 2, (r - pad - inset) * 2);
      ctx.restore();
    }

    _drawGumStar(ctx, x, y, r) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6);
      ctx.save();
      ctx.fillStyle = `rgba(255, 210, 43, ${0.22 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.arc(x, y, r + 14, 0, Math.PI * 2);
      ctx.fill();
      this._drawPixelStar(ctx, x, y, r, '#ffd22b', '#ff8c1a');
      ctx.restore();
    }

    /* =====================================================================
     * SCREEN-SPACE HUD & INTRO DIALOG
     * =================================================================== */
    _renderHud(ctx) {
      const W = this.W;
      const p = this.player;
      const b = this.boss;
      const assets = this.game.assets;

      ctx.save();
      ctx.fillStyle = 'rgba(18, 10, 18, 0.86)';
      ctx.fillRect(0, 0, W, 56);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(0, 54, W, 2);

      // Left: Crisp 16-Bit Pixel Hearts (consistent with Levels 1-1..1-7!)
      for (let i = 0; i < p.maxLives; i++) {
        const hx = 12 + i * 22;
        const hy = 9;
        ctx.fillStyle = i < p.lives ? '#ff3b4f' : 'rgba(255,255,255,0.20)';
        ctx.fillRect(hx + 2, hy, 5, 5);
        ctx.fillRect(hx + 10, hy, 5, 5);
        ctx.fillRect(hx, hy + 4, 17, 6);
        ctx.fillRect(hx + 3, hy + 10, 11, 4);
        ctx.fillRect(hx + 6, hy + 14, 5, 3);
      }

      // Compact Cyan DASH Ready Bar directly beneath Pixel Hearts (+ golden SHIELD pill!)
      const dashReady = p.dashCooldown <= 0 && (p.grounded || !p.airDashUsed);
      const dashPct = p.dashCooldown > 0 ? Math.max(0, 1 - p.dashCooldown / 0.42) : dashReady ? 1 : 0.25;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(12, 34, 62, 10);
      ctx.fillStyle = dashReady ? '#5cd6ff' : '#3a718c';
      ctx.fillRect(12, 34, Math.round(62 * dashPct), 10);
      ctx.strokeStyle = '#09141a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(12, 34, 62, 10);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '6.5px "PressStart2P", monospace';
      if (p.shieldActive) {
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(79, 32, 46, 14);
        ctx.fillStyle = '#1b1108';
        ctx.fillText('SHLD', 84, 40);
      } else {
        ctx.fillStyle = dashReady ? '#ffffff' : 'rgba(255,255,255,0.55)';
        ctx.fillText('DASH', 79, 39);
      }

      // Center: Boss HP Bar (once the fight starts!) OR Act 1 Progress Label
      if (this.state === 'fight' || this.state === 'phase_break') {
        const barX = 132;
        const barW = 278;
        const pct = Math.max(0, b.hp / b.maxHp);
        ctx.textAlign = 'center';
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`KING DROP BEAR • PHASE ${b.phase}`, barX + barW / 2, 16);

        ctx.fillStyle = '#2c181e';
        ctx.fillRect(barX, 28, barW, 16);
        ctx.fillStyle = b.phase === 3 ? '#ffd22b' : b.phase === 2 ? '#ff842b' : '#e52521';
        ctx.fillRect(barX + 2, 30, Math.round((barW - 4) * pct), 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, 28, barW, 16);

        // Phase notches at 4 HP & 8 HP
        ctx.fillStyle = '#181014';
        ctx.fillRect(barX + Math.round(barW * (4 / 12)), 28, 3, 16);
        ctx.fillRect(barX + Math.round(barW * (8 / 12)), 28, 3, 16);
      } else {
        ctx.textAlign = 'center';
        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(
          this.state === 'victory' ? 'VICTORY! GOLDEN SUNRISE!' : 'ROYAL CANOPY ASCENT ▶',
          W / 2 + 8,
          28
        );
      }

      // Right: 3 Authentic Story Mode Pixel Gum Stars + Gum Coin Sprite Counter
      for (let s = 0; s < 3; s++) {
        const got = !!this.starsCollected[s];
        const sx = W - 122 + s * 22;
        this._drawPixelStar(ctx, sx, 19, 8.5, got ? '#ffd22b' : '#263829', got ? '#ff8c1a' : '#4a634f');
      }
      const hudCoin = assets && assets.get('runCoinGum');
      if (hudCoin && hudCoin.naturalWidth > 0) {
        ctx.drawImage(hudCoin, W - 126, 31, 18, 18);
      }
      ctx.textAlign = 'left';
      ctx.font = '8.5px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(String(this.coinsCollected), W - 103, 41);
      ctx.restore();
    }

    _renderIntroDialog(ctx) {
      const W = this.W;
      const H = this.H;
      const beat = BOSS_DIALOG[this.dialogIdx] || BOSS_DIALOG[0];
      const bx = 26;
      const by = H - 188;
      const bw = W - 52;
      const bh = 152;

      ctx.save();
      ctx.fillStyle = 'rgba(20, 12, 16, 0.94)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = beat.accent;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = beat.accent;
      ctx.beginPath();
      ctx.roundRect(bx + 16, by - 14, 210, 28, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#141414';
      ctx.fillText(beat.speaker, bx + 121, by + 1);

      const vis = beat.text.slice(0, Math.floor(this.dialogTyped));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '10px "PressStart2P", monospace';
      ctx.fillStyle = '#fff8e8';
      const words = vis.split(' ');
      let line = '';
      let y = by + 28;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > bw - 40 && line) {
          ctx.fillText(line, bx + 20, y);
          line = words[i];
          y += 22;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, bx + 20, y);

      if (Math.floor(this.animTime * 3) % 2 === 0) {
        ctx.textAlign = 'right';
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('PRESS ENTER / SPACE ▶', bx + bw - 18, by + bh - 22);
      }
      ctx.restore();
    }
  }

  global.DBS.KingBossEngine = KingBossEngine;
})(window);
