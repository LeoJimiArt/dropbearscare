/**
 * DROP BEAR SCARE 2.0 - Stage 1-7: RAINBOW CAMPFIRE (4-Act Genre-Bending Trip!)
 *
 * Act 1 (`dusk_walk`)    : 2D Sunset/Twilight bush walk. Find & pick up a crazy
 *                          glowing Rainbow Mushroom, then sit by the campfire
 *                          with Billy the Koala & Paddy the Platypus!
 * Act 2 (`choice`/`melt`): Interactive campfire choice — Eat the Rainbow Mushroom!
 *                          Triggers a psychedelic 2D -> 3D N64 zoom melt.
 * Act 3 (`n64_3d`)       : Authentic 1996 N64-style First-Person Low-Poly Software
 *                          3D Scene! Seated at the campfire, look around 360°
 *                          (Arrows/WASD or Mouse Drag) to spot 5 surreal cosmic
 *                          N64 visions & unlock all 3 Gum Stars!
 * Act 4 (`morning_wake`) : Warm sunrise flash back to crisp 2D morning daylight
 *                          around the smoking bush camp -> stroll to 1-8!
 */
(function (global) {
  'use strict';

  class CampfireTripEngine {
    constructor(game, callbacks) {
      this.game = game;
      this.cfg = game.cfg || global.DBS.CONFIG;
      this.callbacks = callbacks || {};

      this.W = this.cfg.WIDTH;   // 576
      this.H = this.cfg.HEIGHT;  // 720
      this.animTime = 0;

      // Phase state machine: 'dusk_walk' | 'choice' | 'melt_in' | 'n64_3d' | 'sunrise_out' | 'morning_wake'
      this.phase = 'dusk_walk';
      this.phaseTimer = 0;
      this.completed = false;

      // 2D Bush Camp World (Act 1 Sunset/Twilight & Act 4 EPIC 5-Zone Morning Cliff Climb!)
      this.worldW = 2120;
      this.groundY = 600;
      this.cliffWallX = 1885;
      this.summitY = -2780;
      this.cameraX = 0;
      this.cameraY = 0;
      this.player = {
        x: 115,
        y: this.groundY,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        seated: false,
        hasMushroom: false,
        climbing: false,
        jumpsUsed: 0,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        wallSliding: false,
        wallKickTimer: 0,
        wallCoyoteTimer: 0,
        wallCoyoteDir: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashDir: 1,
        airDashUsed: false,
        dashMagnetTimer: 0,
        dashChainWindow: 0,
        ducking: false,
        slideAttackTimer: 0,
        slideCooldown: 0,
        onOneWay: false,
        dropThroughTimer: 0,
        leanAngle: 0,
        afterimages: [],
        shieldActive: false,
        invulnTimer: 0,
        scaleX: 1,
        scaleY: 1,
        lives: 3,
        maxLives: 3
      };

      // Act 1 Handcrafted Twilight Eucalyptus Overlook (leaf-spring bounce up gnarly mossy boughs for the Rainbow Shroom & coins, OR stroll right beneath!)
      this.duskSpring = { x: 214, y: this.groundY - 36, w: 64, h: 36, power: 790, anim: 0 };
      this.duskLedges = [
        { x: 292, y: 514, w: 136, h: 24, variant: 'root' },
        { x: 454, y: 444, w: 172, h: 26, variant: 'overlook' },
        { x: 656, y: 506, w: 120, h: 22, variant: 'root' }
      ];
      this.duskCoins = [
        { x: 246, y: 492, collected: false },
        { x: 332, y: 472, collected: false },
        { x: 386, y: 454, collected: false },
        { x: 446, y: 406, collected: false },
        { x: 632, y: 442, collected: false },
        { x: 704, y: 468, collected: false },
        { x: 760, y: 540, collected: false },
        { x: 468, y: 556, collected: false }
      ];
      this.mushroom = { x: 540, y: 444, picked: false };
      this.campProps = {
        ghostGums: [
          { x: 54, w: 46, lean: -10 },
          { x: 382, w: 38, lean: 8 },
          { x: 742, w: 44, lean: -6 },
          { x: 1228, w: 48, lean: 10 }
        ],
        lanterns: [
          { x: 158 },
          { x: 792 }
        ],
        fernsBack: [
          { x: 88, scale: 0.95, flip: false },
          { x: 192, scale: 0.78, flip: true },
          { x: 325, scale: 1.05, flip: false },
          { x: 486, scale: 0.92, flip: true },
          { x: 618, scale: 0.85, flip: false },
          { x: 742, scale: 1.0, flip: true },
          { x: 1034, scale: 0.84, flip: false },
          { x: 1236, scale: 1.08, flip: true }
        ],
        fernsFront: [
          { x: 42, scale: 0.82, flip: false },
          { x: 424, scale: 0.72, flip: true },
          { x: 710, scale: 0.76, flip: false },
          { x: 1206, scale: 0.80, flip: true }
        ]
      };
      this.campfireX = 955;
      this.seatX = 870;
      this.checkpointLevel = 0; // 0 = none, 1 = Canyon Rim (-240), 2 = Wind Arch (-980)
      this.checkpointPos = { x: 1510, y: -240 };
      this.highestZone = 1;
      this.summitCelebrationTimer = 0;
      this.eagle = { x: 1120, y: -1820, dir: 1, wingPhase: 0 };
      this.dashDebris = [];

      // ==================== EPIC 5-ZONE, 3,380px MORNING CLIFF ASCENT (y = 600 -> -2780!) ====================
      this.cliffLedges = [
        // ZONE 1: Foothill Terraces & Twin-Wall Sandstone Chimney (600 -> -240)
        { x: 1365, y: 495, w: 185, h: 22 },
        { x: 1610, y: 385, w: 185, h: 22 },
        { x: 1375, y: 265, w: 165, h: 22 },
        { x: 1670, y: 85, w: 195, h: 22 }, // Chimney Base
        { x: 1410, y: -240, w: 255, h: 26, isCheckpoint: 1, label: 'CANYON RIM' },

        // ZONE 2: Thermal Wind Chasm & Moving Shuttle (-240 -> -980)
        { x: 1420, y: -635, w: 185, h: 22 },
        { x: 1455, y: -980, w: 265, h: 26, isCheckpoint: 2, label: 'WIND-CARVED ARCH' },

        // ZONE 3: Pendulum Gorge, Falling Rockslide & Side-Spire Gum Star #3 (-980 -> -1720)
        { x: 1515, y: -1290, w: 200, h: 22 },
        { x: 1185, y: -1355, w: 135, h: 22 }, // Western Sky Spire (holds GUM STAR #3!)
        { x: 1645, y: -1720, w: 225, h: 24 },

        // ZONE 4: Above the Clouds — Sky Vines & Thermal Spire (-1720 -> -2355)
        { x: 1625, y: -2355, w: 240, h: 24 },

        // ZONE 5: BREATHTAKING CLOUD-TOPPED GRAND SUMMIT (Level Clear!)
        { x: 1365, y: -2780, w: 520, h: 34, isSummit: true }
      ];

      // Vertical Sandstone Pillar Walls (for snappy Left <-> Right Wall-Kick Chimneys!)
      this.cliffWalls = [
        // Zone 1 Twin-Wall Sandstone Chimney facing cliffWallX (1885) -> 215px shaft!
        { x: 1620, y: -230, w: 50, h: 365 },
        // Zone 4 High Cloud-Break Sandstone Sky Pillar
        { x: 1185, y: -2365, w: 54, h: 465 }
      ];

      // Crumbling Sandstone Crags (tight, rhythmic platforming!)
      this.cliffCrumbles = [
        { x: 1705, y: -75, w: 135, h: 22, state: 'solid', timer: 0, dropY: 0 },   // Zone 1 Mid-Chimney perch
        { x: 1435, y: -475, w: 125, h: 22, state: 'solid', timer: 0, dropY: 0 },  // Zone 2 Mid-Updraft perch
        { x: 1295, y: -1095, w: 125, h: 22, state: 'solid', timer: 0, dropY: 0 }, // Zone 3 Spring #2 launch crag
        { x: 1720, y: -1415, w: 130, h: 22, state: 'solid', timer: 0, dropY: 0 }, // Zone 3 Lift approach
        { x: 1415, y: -2065, w: 125, h: 22, state: 'solid', timer: 0, dropY: 0 }, // Zone 4 Cloud-break crag
        { x: 1365, y: -2575, w: 130, h: 22, state: 'solid', timer: 0, dropY: 0 }, // Zone 5 Final gauntlet #1
        { x: 1565, y: -2670, w: 125, h: 22, state: 'solid', timer: 0, dropY: 0 }  // Zone 5 Final gauntlet #2
      ];

      // Horizontal & Vertical Moving Sandstone Shuttles!
      this.cliffMoving = [
        { axis: 'x', x: 1605, y: -755, w: 135, h: 22, minX: 1545, maxX: 1740, speed: 115, dir: 1, dx: 0, dy: 0 },
        { axis: 'y', x: 1465, y: -1560, w: 135, h: 22, minY: -1700, maxY: -1430, speed: 110, dir: -1, dx: 0, dy: 0 },
        { axis: 'x', x: 1440, y: -1835, w: 130, h: 22, minX: 1340, maxX: 1615, speed: 132, dir: -1, dx: 0, dy: 0 }
      ];

      // Bouncy Cliff Springs!
      this.cliffSprings = [
        { x: 1410, y: 229, w: 54, h: 36, power: 1050, anim: 0 },
        { x: 1325, y: -1131, w: 54, h: 36, power: 1060, anim: 0 },
        { x: 1665, y: -2391, w: 54, h: 36, power: 1070, anim: 0 }
      ];

      // Rising Golden Morning Thermal Cliff Updrafts!
      this.cliffUpdrafts = [
        { x: 1295, y: -680, w: 108, h: 430 },  // Zone 2 Western Thermal Column
        { x: 1265, y: -2245, w: 110, h: 420 }  // Zone 4 High-Altitude Cloud-Break Thermal
      ];

      // Sunlit Climbing Cliff Vines!
      this.cliffVines = [
        { x: 1790, topY: -1005, bottomY: -725 },  // Zone 2 Vine to Checkpoint #2
        { x: 1575, topY: -2345, bottomY: -2035 }, // Zone 4 Mid-Cloud Sky Vine
        { x: 1805, topY: -2795, bottomY: -2520 }  // Zone 5 Summit Vine
      ];

      // Giant Swinging Outback Cliff Pendulums (with dotted swing-arc telegraphs!)
      this.cliffPendulums = [
        { pivotX: 1540, pivotY: -1495, length: 235, maxAngle: 0.72, speed: 1.95, phase: 0.4, radius: 32, headX: 1540, headY: -1260 },
        { pivotX: 1505, pivotY: -2805, length: 225, maxAngle: 0.76, speed: 2.15, phase: 1.2, radius: 32, headX: 1505, headY: -2580 }
      ];

      // Telegraphed Falling Cliff Rockslide Chutes!
      this.cliffRockfalls = [
        { x: 1620, topY: -1720, bottomY: -1180, cycle: 3.1, timer: 1.4, warnTime: 0.85, state: 'idle', rockY: -1720, rockVy: 0, rot: 0 },
        { x: 1520, topY: -2350, bottomY: -1740, cycle: 2.8, timer: 0.9, warnTime: 0.85, state: 'idle', rockY: -2350, rockVy: 0, rot: 0 }
      ];

      // Patrol Drop Bears guarding key cliff terraces (stompable!)
      this.cliffPatrols = [
        { x: 1695, y: 385, minX: 1625, maxX: 1780, speed: 86, dir: -1, defeated: false },
        { x: 1505, y: -635, minX: 1435, maxX: 1585, speed: 94, dir: 1, defeated: false },
        { x: 1745, y: -2355, minX: 1645, maxX: 1845, speed: 108, dir: -1, defeated: false }
      ];

      // Swooping Morning Winged Drop Bears across all 5 altitude tiers (stompable!)
      this.cliffGliders = [
        { x: 1480, baseY: -485, y: -485, minX: 1270, maxX: 1680, speed: 96, dir: -1, defeated: false },
        { x: 1640, baseY: -865, y: -865, minX: 1460, maxX: 1835, speed: 102, dir: 1, defeated: false },
        { x: 1545, baseY: -1565, y: -1565, minX: 1365, maxX: 1765, speed: 108, dir: -1, defeated: false },
        { x: 1560, baseY: -2175, y: -2175, minX: 1350, maxX: 1795, speed: 114, dir: 1, defeated: false },
        { x: 1530, baseY: -2630, y: -2630, minX: 1345, maxX: 1785, speed: 122, dir: -1, defeated: false }
      ];

      // 2 Mid-Climb Vegemite Shields, Side-Spire Gum Star #3 & Billy-Tea Path Bonus Stars #1/#2!
      this.cliffShields = [
        { x: 1465, y: -292, collected: false },
        { x: 1795, y: -1772, collected: false }
      ];
      this.cliffStar3 = { x: 1252, y: -1418, collected: false };
      // Bonus Star perches appear ONLY if Stars #1 or #2 weren't already earned in the 3D Campfire Trip (e.g. Billy Tea path!)
      this.cliffBonusStars = [
        { index: 0, x: 1745, y: -158 },  // Zone 1 Chimney Crown!
        { index: 1, x: 1212, y: -2418 }  // Zone 4 Cloud Spire Summit!
      ];

      // 4 Glowing Mid-Air Outback Dash Boost Rings (instant Air-Dash + Double-Jump Reset!)
      this.cliffDashRings = [
        { x: 1595, y: -340, dir: -1, boostVx: 470, boostVy: -360, r: 42, cooldown: 0, pulse: 0 },
        { x: 1385, y: -1355, dir: -1, boostVx: 440, boostVy: -270, r: 42, cooldown: 0, pulse: 1.4 },
        { x: 1490, y: -1945, dir: 1, boostVx: 460, boostVy: -360, r: 42, cooldown: 0, pulse: 2.6 },
        { x: 1475, y: -2495, dir: 1, boostVx: 480, boostVy: -365, r: 44, cooldown: 0, pulse: 3.8 }
      ];

      // 3 Cracked Sandstone Dash-Break Walls (+10 Coins + Flying Sandstone Debris!)
      this.cliffDashGates = [
        { x: 1545, y: 385, w: 34, h: 110, broken: false, hitShake: 0, rewardCoins: 10 },
        { x: 1580, y: -745, w: 34, h: 110, broken: false, hitShake: 0, rewardCoins: 10 },
        { x: 1735, y: -2465, w: 34, h: 110, broken: false, hitShake: 0, rewardCoins: 10 }
      ];

      this.morningClouds = Array.from({ length: 24 }, (_, i) => ({
        x: 860 + ((i * 211) % 1240),
        y: -2920 + i * 140,
        w: 98 + (i % 3) * 44,
        speed: 14 + (i % 4) * 8
      }));

      // Act 2 Choice State
      this.choiceIdx = 0;
      this.sippedTea = false;
      this.choiceHitBoxes = [];

      // Act 3 Authentic N64 First-Person Seated 3D Camera & Subtle 360° Wonders!
      this.cam = {
        x: 0,
        y: 1.62,
        z: -3.2,
        yaw: 0,      // 0 = looking straight across campfire (+Z); full 360° rotation!
        pitch: 0.06, // radians (-0.50 down .. +1.08 up into the cosmos!)
        velYaw: 0,
        velPitch: 0
      };
      this.dragLook = { active: false, lastX: 0, lastY: 0 };
      this.hasLooked = false;
      this.lookHintAlpha = 0;

      // 5 Surreal & Humorous Campfire Wonders placed organically in 360° — discoverable in ANY order!
      this.visions = [
        {
          id: 0,
          kind: 'koala',
          x: -2.05,
          y: 1.55,
          z: 1.75,
          spotted: false,
          lockProgress: 0,
          awakenAnim: 0,
          rewardStar: null,
          speaker: 'BILLY THE KOALA',
          quip: '"MATE... ARE WE MADE OF TRIANGLES?!"',
          accent: '#ffd85c'
        },
        {
          id: 1,
          kind: 'platypus',
          x: 2.15,
          y: 1.32,
          z: 1.75,
          spotted: false,
          lockProgress: 0,
          awakenAnim: 0,
          rewardStar: null,
          speaker: 'PADDY THE PLATYPUS',
          quip: '"BRO I CAN HEAR THE COLOR PURPLE!"',
          accent: '#6ef8ff'
        },
        {
          id: 2,
          kind: 'bears',
          x: -5.2,
          y: 1.65,
          z: -6.8,
          spotted: false,
          lockProgress: 0,
          awakenAnim: 0,
          rewardStar: 0,
          speaker: 'DISCO DROP BEARS',
          quip: '"SHHH... NOBODY TELL THE KING!"',
          accent: '#ff70d8'
        },
        {
          id: 3,
          kind: 'vegemite',
          x: 0.25,
          y: 8.2,
          z: 2.6,
          spotted: false,
          lockProgress: 0,
          awakenAnim: 0,
          rewardStar: 1,
          speaker: 'THE GREAT 64-BIT JAR',
          quip: '"SPREAD THINLY, MY CHILD..."',
          accent: '#ffd22b'
        },
        {
          id: 4,
          kind: 'shrooms',
          x: 5.1,
          y: 2.9,
          z: -7.1,
          spotted: false,
          lockProgress: 0,
          awakenAnim: 0,
          rewardStar: null,
          speaker: 'GIANT RAINBOW SHROOM',
          quip: '"WHOA... YOU LOOK FUNNY TOO, MATE"',
          accent: '#7aff9e'
        }
      ];
      this.visionsSpotted = 0;
      this.gazeIntensity = 0;
      this.dawnGlow = 0;
      this.sunriseDelay = 0;
      this.tripCaption = null;
      this.tripCaptionTimer = 0;
      this.floatingEmbers = Array.from({ length: 18 }, (_, i) => ({
        phase: i * 0.67,
        speed: 0.7 + (i % 4) * 0.22,
        rad: 0.14 + (i % 5) * 0.09,
        ang: i * 1.9
      }));
      this.spores = Array.from({ length: 20 }, (_, i) => ({
        phase: i * 0.53,
        speed: 0.45 + (i % 4) * 0.14,
        ox: ((i * 37) % 100) / 100 - 0.5,
        oz: ((i * 61) % 100) / 100 - 0.5
      }));

      // Ambient 2D fireflies & morning coins
      this.fireflies = Array.from({ length: 34 }, (_, i) => ({
        x: (i * 59) % this.worldW,
        y: 230 + ((i * 83) % 340),
        phase: i * 1.1,
        size: 3 + (i % 3)
      }));
      this.morningCoins = [
        // Walk from Camp to Cliff Base
        { x: 1090, y: 548, collected: false },
        { x: 1150, y: 548, collected: false },
        { x: 1210, y: 548, collected: false },
        { x: 1270, y: 548, collected: false },
        // Zone 1: Foothills, Spring #1 & Wall-Kick Chimney Zigzag!
        { x: 1455, y: 445, collected: false },
        { x: 1700, y: 335, collected: false },
        { x: 1440, y: 155, collected: false },
        { x: 1510, y: 80, collected: false },
        { x: 1745, y: 15, collected: false },
        { x: 1815, y: -65, collected: false },
        { x: 1725, y: -155, collected: false },
        { x: 1615, y: -290, collected: false },
        // Zone 2: Thermal Updraft #1 Sky Column & Vine #1!
        { x: 1348, y: -365, collected: false },
        { x: 1348, y: -455, collected: false },
        { x: 1348, y: -545, collected: false },
        { x: 1510, y: -685, collected: false },
        { x: 1675, y: -805, collected: false },
        { x: 1790, y: -855, collected: false },
        { x: 1790, y: -935, collected: false },
        // Zone 3: Pendulum Gorge, Rockslide & Side-Spire Gum Star #3!
        { x: 1350, y: -1195, collected: false },
        { x: 1435, y: -1275, collected: false },
        { x: 1610, y: -1340, collected: false },
        { x: 1530, y: -1525, collected: false },
        { x: 1530, y: -1625, collected: false },
        // Zone 4: Above the Clouds — Thermal #2 & Sky Vine #2!
        { x: 1495, y: -1885, collected: false },
        { x: 1318, y: -1940, collected: false },
        { x: 1318, y: -2040, collected: false },
        { x: 1318, y: -2140, collected: false },
        { x: 1575, y: -2135, collected: false },
        { x: 1575, y: -2245, collected: false },
        // Zone 5: Eagle's Crest Final Gauntlet & Grand Summit Celebration!
        { x: 1690, y: -2490, collected: false },
        { x: 1430, y: -2625, collected: false },
        { x: 1625, y: -2720, collected: false },
        { x: 1520, y: -2835, collected: false },
        { x: 1595, y: -2835, collected: false },
        { x: 1670, y: -2835, collected: false }
      ];

      this.coinsCollected = 0;
      this.starsCollected = [false, false, false];
      this.bearsStomped = 0;

      // Bind lightweight canvas mouse-drag & click listeners for Act 2 choice + Act 3 N64 360° look!
      this._boundHandlers = null;
      this._bindCanvasLook();
    }

    _bindCanvasLook() {
      const canvas = this.game && this.game.canvas;
      if (!canvas) return;
      const toCanvas = (e) => {
        const r = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / Math.max(1, r.width)) * this.W,
          y: ((e.clientY - r.top) / Math.max(1, r.height)) * this.H
        };
      };
      const onDown = (e) => {
        if (this.game.state !== 2) return; // STATE.GAME
        const pt = toCanvas(e);
        if (this.phase === 'choice') {
          for (let i = 0; i < this.choiceHitBoxes.length; i++) {
            const hb = this.choiceHitBoxes[i];
            if (pt.x >= hb.x && pt.x <= hb.x + hb.w && pt.y >= hb.y && pt.y <= hb.y + hb.h) {
              this.choiceIdx = hb.idx;
              this._confirmChoice();
              return;
            }
          }
        } else if (this.phase === 'n64_3d') {
          this.dragLook.active = true;
          this.dragLook.lastX = pt.x;
          this.dragLook.lastY = pt.y;
          // Clicking while aimed near the active Vision gives an instant lock boost!
          this._boostVisionLock(0.35);
        }
      };
      const onMove = (e) => {
        if (!this.dragLook.active || this.phase !== 'n64_3d') return;
        const pt = toCanvas(e);
        const dx = pt.x - this.dragLook.lastX;
        const dy = pt.y - this.dragLook.lastY;
        this.dragLook.lastX = pt.x;
        this.dragLook.lastY = pt.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) this.hasLooked = true;
        this.cam.yaw += dx * 0.0085;
        this.cam.pitch = Math.max(-0.48, Math.min(1.08, this.cam.pitch - dy * 0.0068));
      };
      const onUp = () => {
        this.dragLook.active = false;
      };
      canvas.addEventListener('pointerdown', onDown);
      global.addEventListener('pointermove', onMove);
      global.addEventListener('pointerup', onUp);
      this._boundHandlers = { canvas, onDown, onMove, onUp };
    }

    destroy() {
      if (this._boundHandlers) {
        const h = this._boundHandlers;
        h.canvas.removeEventListener('pointerdown', h.onDown);
        global.removeEventListener('pointermove', h.onMove);
        global.removeEventListener('pointerup', h.onUp);
        this._boundHandlers = null;
      }
    }

    _wrapAngle(a) {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    }

    _confirmChoice() {
      const audio = this.game.audio;
      const effects = this.game.effects;
      const p = this.player;
      if (p.hasMushroom) {
        if (this.choiceIdx === 0) {
          // EAT THE RAINBOW MUSHROOM -> LAUNCH PSYCHEDELIC 2D -> 3D N64 MELT!!
          this.sippedTea = false;
          this.phase = 'melt_in';
          this.phaseTimer = 0;
          audio.playTripChime(0);
          audio.playSfx('star', { rate: 0.78, volume: 0.65 });
          audio.playMusic('trip');
          effects.triggerShake(9, 0.45);
          effects.triggerFlash('#ff7cf5', 0.42);
        } else {
          // JUST SIP BILLY TEA -> COZY NIGHT BY THE FIRE -> PROCEED STRAIGHT TO MORNING CLIFF CLIMB!
          this.sippedTea = true;
          this.phase = 'tea_dawn';
          this.phaseTimer = 0;
          audio.playTone('ui');
          audio.playTripChime(2);
          effects.addPopup(this.campfireX - this.cameraX, this.groundY - 108, 'CHEERS, MATE! *SIP*', '#ffd22b', 10);
        }
      } else {
        if (this.choiceIdx === 0) {
          // SIP BILLY TEA WITHOUT SHROOM -> PROCEED STRAIGHT TO MORNING CLIFF CLIMB!
          this.sippedTea = true;
          this.phase = 'tea_dawn';
          this.phaseTimer = 0;
          audio.playTone('ui');
          audio.playTripChime(2);
          effects.addPopup(this.campfireX - this.cameraX, this.groundY - 108, 'CHEERS, MATE! *SIP*', '#ffd22b', 10);
        } else {
          // Stand back up to explore / grab the glowing mushroom
          p.seated = false;
          this.phase = 'dusk_walk';
          this.phaseTimer = 0;
          audio.playTone('ui');
        }
      }
    }

    _getVisionLookAngles(v) {
      const dx = v.x - this.cam.x;
      const dy = v.y - this.cam.y;
      const dz = v.z - this.cam.z;
      const horiz = Math.max(0.001, Math.hypot(dx, dz));
      return {
        yaw: Math.atan2(dx, dz),
        pitch: Math.atan2(dy, horiz)
      };
    }

    _boostVisionLock(amount) {
      for (let i = 0; i < this.visions.length; i++) {
        const v = this.visions[i];
        if (v.spotted) continue;
        const ang = this._getVisionLookAngles(v);
        const dYaw = Math.abs(this._wrapAngle(this.cam.yaw - ang.yaw));
        const dPitch = Math.abs(this.cam.pitch - ang.pitch);
        if (dYaw < 0.46 && dPitch < 0.40) {
          v.lockProgress = Math.min(1, v.lockProgress + amount);
        }
      }
    }

    update(dt, input) {
      const audio = this.game.audio;
      const effects = this.game.effects;
      const p = this.player;

      this.animTime += dt;
      this.phaseTimer += dt;
      if (this.visionBannerTimer > 0) this.visionBannerTimer = Math.max(0, this.visionBannerTimer - dt);

      // ==================== ACT 1: 2D SUNSET/TWILIGHT WALK & MOSSY OVERLOOK ====================
      if (this.phase === 'dusk_walk') {
        const axis = input.moveX || 0;
        const speed = 295;
        if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
        if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
        if (p.dashChainWindow > 0) p.dashChainWindow = Math.max(0, p.dashChainWindow - dt);
        const duskDashDir =
          input.miniDashDir !== 0
            ? input.miniDashDir
            : input.dashPressed
            ? Math.abs(axis) > 0.12
              ? Math.sign(axis)
              : p.facing
            : 0;
        if (duskDashDir !== 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
          p.dashDir = duskDashDir;
          p.facing = duskDashDir;
          p.dashTimer = 0.14;
          p.dashCooldown = 0.44;
          p.dashChainWindow = 0.28;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.vy = Math.min(p.vy, 0);
          p.scaleX = 1.24;
          p.scaleY = 0.80;
          audio.playSfx('dash');
          effects.spawnDashTrail(p.x - this.cameraX, p.y - 44, p.dashDir);
        }

        // Dash-Slide & Running Slide in Act 1 Twilight Campfire!
        let duskDashSlide = false;
        if (p.grounded && input.duckHeld && !p.ducking && (p.dashTimer > 0 || p.dashChainWindow > 0)) {
          const sDir = p.dashDir || p.facing;
          p.facing = sDir;
          p.dashTimer = 0;
          p.dashChainWindow = 0;
          p.ducking = true;
          p.vx = sDir * 515;
          p.slideAttackTimer = 0.42;
          p.slideCooldown = 0.40;
          p.scaleX = 1.24;
          p.scaleY = 0.78;
          duskDashSlide = true;
          audio.playSfx('dash', { rate: 1.18 });
          effects.spawnBurst(p.x - this.cameraX - sDir * 14, p.y - 8, '#5cd6ff', 10);
          effects.addPopup(p.x - this.cameraX, p.y - 54, 'DASH SLIDE!', '#5cd6ff', 10);
        }

        if (p.dashTimer > 0) {
          p.dashTimer = Math.max(0, p.dashTimer - dt);
          p.vx = p.dashDir * 600;
          p.vy = 0;
          p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.65 });
        } else if (p.ducking && Math.abs(p.vx) > 130) {
          p.vx *= Math.pow(0.24, dt);
        } else if (Math.abs(axis) > 0.08) {
          p.facing = axis > 0 ? 1 : -1;
          const targetSpd = p.ducking ? 115 : speed;
          p.vx += (axis * targetSpd - p.vx) * Math.min(1, dt * 14);
        } else {
          p.vx *= Math.pow(0.0005, dt);
        }

        let duskDropped = false;
        if (p.onOneWay && !duskDashSlide) {
          if ((input.duckHeld && input.jumpPressed) || (input.downPressed && Math.abs(p.vx) < 115 && Math.abs(axis) <= 0.12)) {
            p.onOneWay = false;
            p.grounded = false;
            p.ducking = false;
            p.slideAttackTimer = 0;
            p.dropThroughTimer = 0.22;
            p.y += 10;
            p.vy = Math.max(p.vy, 195);
            duskDropped = true;
          }
        }
        const wantsDuskDuck = !duskDropped && input.duckHeld && p.grounded;
        if (!duskDashSlide && wantsDuskDuck && !p.ducking && (Math.abs(p.vx) >= 115 || Math.abs(axis) > 0.12) && p.slideCooldown <= 0) {
          const sDir = Math.abs(axis) > 0.12 ? Math.sign(axis) : Math.sign(p.vx) || p.facing;
          p.facing = sDir;
          p.vx = sDir * Math.min(470, Math.max(365, Math.abs(p.vx) * 1.25));
          p.slideAttackTimer = 0.38;
          p.slideCooldown = 0.40;
          p.scaleX = 1.22;
          p.scaleY = 0.80;
          audio.playSfx('move', { rate: 1.22, volume: 0.42 });
          effects.spawnBurst(p.x - this.cameraX - sDir * 14, p.y - 6, '#ffd22b', 8);
        }
        p.ducking = wantsDuskDuck;
        if (p.slideAttackTimer > 0) {
          p.slideAttackTimer = Math.max(0, p.slideAttackTimer - dt);
          if (!p.ducking || Math.abs(p.vx) < 130) p.slideAttackTimer = 0;
        }

        p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
        p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);
        for (let i = p.afterimages.length - 1; i >= 0; i--) {
          p.afterimages[i].alpha -= dt * 5;
          if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
        }

        if (!duskDropped && input.jumpPressed && (p.grounded || p.jumpsUsed < 2)) {
          const isDbl = !p.grounded;
          const slideJump = p.grounded && p.ducking && Math.abs(p.vx) > 200;
          p.vy = isDbl ? -610 : slideJump ? -680 : -655;
          if (slideJump) p.vx = (Math.sign(p.vx) || p.facing) * Math.min(460, Math.abs(p.vx) * 1.12);
          p.grounded = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.jumpsUsed = isDbl ? 2 : 1;
          p.scaleX = 0.84;
          p.scaleY = 1.20;
          if (isDbl) {
            audio.playTone('closeCall');
            effects.spawnBurst(p.x - this.cameraX, p.y - 16, '#5cff6d', 10);
          } else {
            audio.playSfx('move', { rate: slideJump ? 1.2 : 1.1 });
          }
        }
        if (p.dashTimer <= 0) p.vy += 1880 * dt;
        const prevY = p.y;
        p.x = Math.max(40, Math.min(this.campfireX - 42, p.x + p.vx * dt));
        p.y += p.vy * dt;
        p.grounded = false;
        p.onOneWay = false;

        if (p.y >= this.groundY) {
          p.y = this.groundY;
          p.vy = 0;
          p.grounded = true;
          p.jumpsUsed = 0;
        }
        // One-way stepped mossy eucalyptus root boughs leading to the Rainbow Mushroom Overlook!
        if (p.vy >= 0 && p.dropThroughTimer <= 0) {
          for (let i = 0; i < this.duskLedges.length; i++) {
            const dl = this.duskLedges[i];
            if (p.x + 16 > dl.x && p.x - 16 < dl.x + dl.w && prevY <= dl.y + 18 && p.y >= dl.y) {
              p.y = dl.y;
              p.vy = 0;
              p.grounded = true;
              p.onOneWay = true;
              p.jumpsUsed = 0;
            }
          }
        }

        // Bouncy Twilight Gum-Leaf Trampoline at the trailhead overlooking the mossy boughs!
        if (this.duskSpring) {
          const sp = this.duskSpring;
          if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt);
          if (
            p.vy >= -40 &&
            p.x + 18 > sp.x &&
            p.x - 18 < sp.x + sp.w &&
            p.y >= sp.y - 6 &&
            p.y <= sp.y + sp.h + 12 &&
            sp.anim <= 0.08
          ) {
            p.y = sp.y;
            p.vy = -sp.power;
            p.grounded = false;
            p.onOneWay = false;
            p.ducking = false;
            p.jumpsUsed = 1;
            p.scaleX = 0.78;
            p.scaleY = 1.28;
            sp.anim = 0.36;
            audio.playSfx('move', { rate: 1.38, volume: 0.65 });
            effects.spawnBurst(sp.x + sp.w * 0.5 - this.cameraX, sp.y + 8, '#5ee6b8', 12);
          }
        }

        // Collect Twilight Bush Coins
        for (let i = 0; i < this.duskCoins.length; i++) {
          const c = this.duskCoins[i];
          if (!c.collected && Math.hypot(p.x - c.x, (p.y - 38) - c.y) < 36) {
            c.collected = true;
            this.coinsCollected += 2;
            audio.playSfx('coin', { rate: 1.12 });
            effects.spawnBurst(c.x - this.cameraX, c.y, '#ffd22b', 8);
          }
        }

        // Pick up Crazy Glowing Rainbow Mushroom perched atop the ancient mossy stump!
        if (!this.mushroom.picked && Math.abs(p.x - this.mushroom.x) < 54 && Math.abs(p.y - this.mushroom.y) < 76) {
          this.mushroom.picked = true;
          p.hasMushroom = true;
          this.coinsCollected += 5;
          audio.playTripChime(2);
          audio.playSfx('star', { rate: 1.15 });
          effects.triggerFlash('#c8fffa', 0.25);
          effects.spawnBurst(this.mushroom.x - this.cameraX, this.mushroom.y - 24, '#ff5cd6', 18);
          effects.spawnBurst(this.mushroom.x - this.cameraX, this.mushroom.y - 24, '#4af2ff', 16);
          effects.showBanner('RAINBOW BUSH SHROOM!', 'SIT AT THE CAMPFIRE WITH BILLY & PADDY!', 2.5);
        }

        // Sit down at the campfire log (works whether or not you grabbed the mushroom!)
        const nearSeat = Math.abs(p.x - this.seatX) < 58 && p.y > this.groundY - 40;
        if (nearSeat && (input.confirmPressed || input.jumpPressed || input.upPressed)) {
          p.x = this.seatX;
          p.y = this.groundY;
          p.vx = 0;
          p.vy = 0;
          p.facing = 1;
          p.seated = true;
          this.phase = 'choice';
          this.phaseTimer = 0;
          this.choiceIdx = 0;
          audio.playTone('ui');
        }

        const targetCam = Math.max(0, Math.min(this.worldW - this.W, p.x - this.W * 0.42));
        this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 6);
        effects.update(dt, this.cfg.STAGES[1], true);
        return;
      }

      // ==================== ACT 2: CAMPFIRE CHOICE ====================
      if (this.phase === 'choice') {
        const targetCam = Math.max(0, Math.min(this.worldW - this.W, this.campfireX - this.W * 0.50));
        this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 5);
        if (input.upPressed || input.downPressed || input.leftPressed || input.rightPressed) {
          this.choiceIdx = this.choiceIdx === 0 ? 1 : 0;
          audio.playTone('ui');
        }
        if (input.confirmPressed || input.jumpPressed) {
          this._confirmChoice();
        }
        effects.update(dt, this.cfg.STAGES[1], true);
        return;
      }

      // ==================== COZY BILLY TEA -> PEACEFUL MORNING TRANSITION ====================
      if (this.phase === 'tea_dawn') {
        const targetCam = Math.max(0, Math.min(this.worldW - this.W, this.campfireX - this.W * 0.50));
        this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 5);
        if (this.phaseTimer >= 1.95) {
          this.phase = 'morning_wake';
          this.phaseTimer = 0;
          p.seated = false;
          p.x = this.seatX + 10;
          p.y = this.groundY;
          p.vx = 0;
          p.vy = 0;
          p.facing = 1;
          p.grounded = true;
          audio.playMusic('gorge');
          effects.triggerFlash('#fff6c8', 0.45);
          effects.showBanner('GOOD MORNING!', 'CLIMB THE SUNLIT CLIFF TO THE SUMMIT ▲', 2.6);
        }
        effects.update(dt, this.cfg.STAGES[1], true);
        return;
      }

      // ==================== PSYCHEDELIC 2D -> 3D N64 MELT TRANSITION ====================
      if (this.phase === 'melt_in') {
        if (this.phaseTimer >= 2.05) {
          this.phase = 'n64_3d';
          this.phaseTimer = 0;
          this.cam.yaw = 0;
          this.cam.pitch = 0.08;
          this.cam.velYaw = 0;
          this.cam.velPitch = 0;
          this.hasLooked = false;
          this.lookHintAlpha = 0;
          effects.bannerTimer = 0;
          effects.triggerFlash('#ffffff', 0.32);
        }
        effects.update(dt, this.cfg.STAGES[2], true);
        return;
      }

      // ==================== ACT 3: FIRST-PERSON LOW-POLY N64 3D CAMPFIRE TRIP ====================
      if (this.phase === 'n64_3d') {
        // Silky Seated 360° Look-Around with smooth inertia (Arrows / WASD / Mouse Drag)
        const targetVelYaw = Math.abs(input.moveX) > 0.08 ? input.moveX * 2.1 : 0;
        const targetVelPitch = input.upHeld ? 1.48 : input.duckHeld ? -1.48 : 0;
        if (targetVelYaw !== 0 || targetVelPitch !== 0) this.hasLooked = true;
        this.cam.velYaw += (targetVelYaw - this.cam.velYaw) * Math.min(1, dt * 11);
        this.cam.velPitch += (targetVelPitch - this.cam.velPitch) * Math.min(1, dt * 11);
        this.cam.yaw = this._wrapAngle(this.cam.yaw + this.cam.velYaw * dt);
        this.cam.pitch = Math.max(-0.48, Math.min(1.08, this.cam.pitch + this.cam.velPitch * dt));

        // Subtle edge-chevron nudge ONLY if player sits motionless for >1.6s without moving camera
        const wantHint = !this.hasLooked && this.phaseTimer > 1.6 ? 1 : 0;
        this.lookHintAlpha += (wantHint - this.lookHintAlpha) * Math.min(1, dt * 3.5);

        // Non-linear organic gaze awakening: look naturally at ANY wonder around the clearing!
        let peakGaze = 0;
        for (let i = 0; i < this.visions.length; i++) {
          const v = this.visions[i];
          if (v.spotted) {
            v.awakenAnim = Math.min(1, v.awakenAnim + dt * 0.9);
            continue;
          }
          const ang = this._getVisionLookAngles(v);
          const dYaw = Math.abs(this._wrapAngle(this.cam.yaw - ang.yaw));
          const dPitch = Math.abs(this.cam.pitch - ang.pitch);
          // Forgiving natural peripheral cone
          const inGaze = dYaw < 0.44 && dPitch < 0.38;
          if (inGaze) {
            v.lockProgress = Math.min(1, v.lockProgress + dt * 1.15);
            if (input.jumpPressed || input.confirmPressed) {
              v.lockProgress = Math.min(1, v.lockProgress + 0.45);
            }
          } else {
            v.lockProgress = Math.max(0, v.lockProgress - dt * 0.45);
          }
          if (v.lockProgress > peakGaze) peakGaze = v.lockProgress;

          if (v.lockProgress >= 1) {
            v.spotted = true;
            v.awakenAnim = 0.05;
            this.visionsSpotted++;
            this.coinsCollected += 15;
            if (v.rewardStar != null) {
              this.starsCollected[v.rewardStar] = true;
            }
            if (v.quip) {
              this.tripCaption = { speaker: v.speaker, quip: v.quip, accent: v.accent || '#ffd22b' };
              this.tripCaptionTimer = 3.6;
            }
            audio.playTripChime(this.visionsSpotted - 1);
            if (v.rewardStar != null) {
              audio.playSfx('star', { rate: 1.05 + v.rewardStar * 0.12 });
            }
            effects.triggerFlash(v.rewardStar != null ? '#fff0a8' : '#b8f5ff', 0.22);
          }
        }
        if (this.tripCaptionTimer > 0) {
          this.tripCaptionTimer = Math.max(0, this.tripCaptionTimer - dt);
        }
        this.gazeIntensity += (peakGaze - this.gazeIntensity) * Math.min(1, dt * 8);
        const targetDawn = this.visionsSpotted / this.visions.length;
        this.dawnGlow += (targetDawn - this.dawnGlow) * Math.min(1, dt * 1.2);

        // Once all 5 wonders awaken, linger briefly so you enjoy the final gag before golden dawn!
        if (this.visionsSpotted >= this.visions.length) {
          this.sunriseDelay += dt;
          if (this.sunriseDelay >= 2.35) {
            this.phase = 'sunrise_out';
            this.phaseTimer = 0;
            audio.playSfx('clear');
          }
        }
        effects.update(dt, this.cfg.STAGES[2], true);
        return;
      }

      // ==================== WARM GOLDEN SUNRISE DISSOLVE (3D -> 2D MORNING) ====================
      if (this.phase === 'sunrise_out') {
        for (let i = 0; i < this.visions.length; i++) {
          this.visions[i].awakenAnim = Math.min(1, this.visions[i].awakenAnim + dt * 0.9);
        }
        this.dawnGlow = Math.min(1, this.dawnGlow + dt * 0.6);
        this.cam.yaw = this._wrapAngle(this.cam.yaw + this._wrapAngle(0 - this.cam.yaw) * Math.min(1, dt * 1.4));
        this.cam.pitch += (0.24 - this.cam.pitch) * Math.min(1, dt * 2.0);
        if (this.phaseTimer >= 2.35) {
          this.phase = 'morning_wake';
          this.phaseTimer = 0;
          p.seated = false;
          p.x = this.seatX + 10;
          p.y = this.groundY;
          p.vx = 0;
          p.vy = 0;
          p.facing = 1;
          p.grounded = true;
          audio.playMusic('gorge');
          effects.triggerFlash('#fff6c8', 0.55);
          effects.showBanner('GOOD MORNING!', 'CLIMB THE SUNLIT CLIFF TO THE SUMMIT ▲', 2.6);
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      // ==================== ACT 4: MORNING BUSH CAMP + SATISFYING VERTICAL CLIFF CLIMB! ====================
      if (this.phase === 'morning_wake') {
        this._updateMorningCliffClimb(dt, input);
      }
    }

    _updateMorningCliffClimb(dt, input) {
      const audio = this.game.audio;
      const effects = this.game.effects;
      const p = this.player;

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.wallKickTimer > 0) p.wallKickTimer = Math.max(0, p.wallKickTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.dashChainWindow > 0) p.dashChainWindow = Math.max(0, p.dashChainWindow - dt);
      if (p.dashMagnetTimer > 0) p.dashMagnetTimer = Math.max(0, p.dashMagnetTimer - dt);
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 15);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 15);
      const targetLean = p.wallSliding ? -p.facing * 0.14 : p.climbing ? 0 : Math.max(-0.11, Math.min(0.11, p.vx * 0.00028));
      p.leanAngle += (targetLean - (p.leanAngle || 0)) * Math.min(1, dt * 14);
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }
      for (let i = this.dashDebris.length - 1; i >= 0; i--) {
        const d = this.dashDebris[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 1180 * dt;
        d.rot += d.vrot * dt;
        d.life -= dt;
        if (d.life <= 0) this.dashDebris.splice(i, 1);
      }

      // Soaring Golden Wedge-Tailed Eagle Escort circling high above the clouds!
      this.eagle.wingPhase += dt * 7;
      if (this.completed) {
        // Victorious swoop right above the Grand Summit!
        this.eagle.x += (1640 + Math.cos(this.animTime * 2.4) * 180 - this.eagle.x) * Math.min(1, dt * 4);
        this.eagle.y += (this.summitY - 190 + Math.sin(this.animTime * 3.2) * 28 - this.eagle.y) * Math.min(1, dt * 4);
        this.eagle.dir = Math.sin(this.animTime * 2.4) > 0 ? -1 : 1;
      } else {
        this.eagle.x += this.eagle.dir * 135 * dt;
        if (this.eagle.x > 1920) this.eagle.dir = -1;
        else if (this.eagle.x < 1020) this.eagle.dir = 1;
        const targetEagleY = Math.min(-1520, p.y - 165) + Math.sin(this.animTime * 1.9) * 38;
        this.eagle.y += (targetEagleY - this.eagle.y) * Math.min(1, dt * 2.5);
      }

      // Cinematic 1.45s Grand Summit Celebration before transitioning cleanly to Stage Clear!
      if (this.completed) {
        this.summitCelebrationTimer += dt;
        p.vx *= Math.pow(0.01, dt);
        p.vy = 0;
        p.y = this.summitY;
        if (Math.random() < 0.35) {
          effects.spawnBurst(
            this._sx2d(p.x + (Math.random() - 0.5) * 260),
            this._sy2d(this.summitY - 50 - Math.random() * 140),
            Math.random() < 0.5 ? '#ffd22b' : '#5cffb2',
            8
          );
        }
        effects.update(dt, this.cfg.STAGES[0], true);
        if (this.summitCelebrationTimer >= 1.45) {
          this.summitCelebrationTimer = -999;
          this.destroy();
          if (this.callbacks.onLevelClear) {
            this.callbacks.onLevelClear({
              coins: this.coinsCollected,
              stars: this.starsCollected.slice(),
              bearsStomped: this.visionsSpotted + this.bearsStomped,
              lives: p.lives
            });
          }
        }
        return;
      }

      // Altitude Zone Milestone Callouts!
      const zoneNow = p.y < -2340 ? 5 : p.y < -1700 ? 4 : p.y < -960 ? 3 : p.y < -220 ? 2 : 1;
      if (zoneNow > this.highestZone) {
        this.highestZone = zoneNow;
        const zInfo = {
          2: ['ZONE 2: THERMAL WIND CHASM', 'RIDE UPDRAFTS & DASH RINGS ▲'],
          3: ['ZONE 3: PENDULUM GORGE', 'WATCH THE SWINGING BOULDERS & ROCKSLIDES!'],
          4: ['ZONE 4: ABOVE THE CLOUDS', 'SOAR WITH THE GOLDEN EAGLE ▲'],
          5: ['ZONE 5: GRAND SUMMIT APPROACH!', 'FINAL GAUNTLET TO THE DAWN CROWN!']
        }[zoneNow];
        if (zInfo) {
          audio.playSfx('star', { rate: 1.0 + zoneNow * 0.05 });
          effects.showBanner(zInfo[0], zInfo[1], 2.2);
        }
      }

      // Drift peaceful morning sky clouds
      for (let i = 0; i < this.morningClouds.length; i++) {
        const mc = this.morningClouds[i];
        mc.x += mc.speed * dt;
        if (mc.x > this.worldW + 140) mc.x = 760;
      }

      // Update Crumbling Crags, Moving Shuttles & Spring animations
      for (let i = 0; i < this.cliffCrumbles.length; i++) {
        const cr = this.cliffCrumbles[i];
        if (cr.state === 'shaking') {
          cr.timer -= dt;
          if (cr.timer <= 0) {
            cr.state = 'fallen';
            cr.timer = 2.0;
            cr.dropY = 0;
          }
        } else if (cr.state === 'fallen') {
          cr.dropY += 460 * dt;
          cr.timer -= dt;
          if (cr.timer <= 0) {
            cr.state = 'solid';
            cr.dropY = 0;
          }
        }
      }
      // Update Horizontal & Vertical Moving Shuttles
      for (let i = 0; i < this.cliffMoving.length; i++) {
        const mp = this.cliffMoving[i];
        const oldX = mp.x;
        const oldY = mp.y;
        if (mp.axis === 'y') {
          mp.y += mp.dir * mp.speed * dt;
          if (mp.y <= mp.minY) { mp.y = mp.minY; mp.dir = 1; }
          else if (mp.y >= mp.maxY) { mp.y = mp.maxY; mp.dir = -1; }
        } else {
          mp.x += mp.dir * mp.speed * dt;
          if (mp.x <= mp.minX) { mp.x = mp.minX; mp.dir = 1; }
          else if (mp.x >= mp.maxX) { mp.x = mp.maxX; mp.dir = -1; }
        }
        mp.dx = mp.x - oldX;
        mp.dy = mp.y - oldY;
      }
      for (let i = 0; i < this.cliffSprings.length; i++) {
        if (this.cliffSprings[i].anim > 0) {
          this.cliffSprings[i].anim = Math.max(0, this.cliffSprings[i].anim - dt);
        }
      }
      // Update Swinging Outback Cliff Pendulums
      for (let i = 0; i < this.cliffPendulums.length; i++) {
        const pd = this.cliffPendulums[i];
        const ang = Math.sin(this.animTime * pd.speed + pd.phase) * pd.maxAngle;
        pd.headX = pd.pivotX + Math.sin(ang) * pd.length;
        pd.headY = pd.pivotY + Math.cos(ang) * pd.length;
      }
      // Update Telegraphed Falling Cliff Rockslides
      for (let i = 0; i < this.cliffRockfalls.length; i++) {
        const rf = this.cliffRockfalls[i];
        if (rf.state === 'idle') {
          rf.timer -= dt;
          if (rf.timer <= 0) {
            rf.state = 'warn';
            rf.timer = rf.warnTime;
            rf.rockY = rf.topY;
            rf.rockVy = 0;
          }
        } else if (rf.state === 'warn') {
          rf.timer -= dt;
          if (rf.timer <= 0) {
            rf.state = 'fall';
            rf.rockY = rf.topY;
            rf.rockVy = 120;
          }
        } else if (rf.state === 'fall') {
          rf.rockVy = Math.min(720, rf.rockVy + 1180 * dt);
          rf.rockY += rf.rockVy * dt;
          rf.rot += 8.5 * dt;
          if (rf.rockY > rf.bottomY) {
            rf.state = 'idle';
            rf.timer = rf.cycle;
          }
        }
      }

      // 1. Climbable Sunlit Cliff Vines!
      let activeVine = null;
      for (let i = 0; i < this.cliffVines.length; i++) {
        const cv = this.cliffVines[i];
        if (Math.abs(p.x - cv.x) < 36 && p.y >= cv.topY - 8 && p.y - 68 <= cv.bottomY) {
          activeVine = cv;
          break;
        }
      }
      if (activeVine && !p.climbing && (input.upHeld || (input.duckHeld && !p.grounded))) {
        p.climbing = true;
        p.grounded = false;
        p.jumpsUsed = 0;
        p.vy = 0;
        audio.playSfx('rustle', { volume: 0.25 });
      }
      if (p.climbing) {
        if (!activeVine) {
          p.climbing = false;
        } else {
          p.x += (activeVine.x - p.x) * Math.min(1, dt * 14);
          p.vx = (input.moveX || 0) * 145;
          p.vy = input.upHeld ? -295 : input.duckHeld ? 240 : 0;
          if (input.jumpPressed && !input.upHeld) {
            p.climbing = false;
            p.vy = -710;
            p.vx = (Math.abs(input.moveX) > 0.1 ? Math.sign(input.moveX) : -1) * 260;
            p.jumpsUsed = 1;
            audio.playSfx('move', { rate: 1.15 });
          } else if (p.y <= activeVine.topY + 8 && input.upHeld) {
            // Crisp automatic crest-hop onto the upper terrace!
            p.climbing = false;
            p.y = activeVine.topY;
            p.vy = -480;
            p.vx = -220;
            p.facing = -1;
            p.jumpsUsed = 1;
            audio.playSfx('move', { rate: 1.22 });
          }
        }
      }

      // 2. Dedicated One-Button Dash [SHIFT/X] + Double-Tap Air-Dash + Speed-Driven Slide & Dash-Slide!
      const axis = input.moveX || 0;
      if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
      if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
      const dashReqDir =
        input.miniDashDir !== 0
          ? input.miniDashDir
          : input.dashPressed
          ? Math.abs(axis) > 0.12
            ? Math.sign(axis)
            : p.facing
          : 0;
      if (
        !p.climbing &&
        dashReqDir !== 0 &&
        p.dashCooldown <= 0 &&
        p.dashTimer <= 0 &&
        (p.grounded || !p.airDashUsed)
      ) {
        p.dashDir = dashReqDir;
        p.facing = dashReqDir;
        p.dashTimer = 0.16;
        p.dashCooldown = 0.44;
        p.dashChainWindow = 0.30;
        p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.55);
        p.wallSliding = false;
        p.ducking = false;
        p.slideAttackTimer = 0;
        if (!p.grounded) p.airDashUsed = true;
        p.vy = Math.min(p.vy, 0);
        p.scaleX = 1.28;
        p.scaleY = 0.78;
        audio.playSfx('dash');
        effects.triggerShake(3, 0.08);
        effects.spawnDashTrail(this._sx2d(p.x), this._sy2d(p.y - 44), p.dashDir);
        effects.spawnBurst(this._sx2d(p.x - p.dashDir * 14), this._sy2d(p.y - 36), '#5cd6ff', 8);
      }

      // Cancel ground Dash into blazing Power DASH-SLIDE!
      let cliffDashSlide = false;
      if (!p.climbing && p.grounded && input.duckHeld && !p.ducking && (p.dashTimer > 0 || p.dashChainWindow > 0)) {
        const sDir = p.dashDir || p.facing;
        p.facing = sDir;
        p.dashTimer = 0;
        p.dashChainWindow = 0;
        p.ducking = true;
        p.vx = sDir * 535;
        p.slideAttackTimer = 0.44;
        p.slideCooldown = 0.40;
        p.scaleX = 1.26;
        p.scaleY = 0.78;
        cliffDashSlide = true;
        audio.playSfx('dash', { rate: 1.18 });
        effects.spawnBurst(this._sx2d(p.x - sDir * 14), this._sy2d(p.y - 8), '#5cd6ff', 10);
        effects.addPopup(this._sx2d(p.x), this._sy2d(p.y - 54), 'DASH SLIDE!', '#5cd6ff', 10);
      }

      const isJumpApex = !p.grounded && !p.climbing && !p.wallSliding && Math.abs(p.vy) < 135;
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.vx = p.dashDir * 645;
        p.vy = 0;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.72 });
      } else if (!p.climbing && p.ducking && Math.abs(p.vx) > 135) {
        p.vx *= Math.pow(0.24, dt);
      } else if (!p.climbing) {
        const steerScale = p.wallKickTimer > 0 ? 0.32 : 1.0;
        const baseAccel = p.grounded ? 2950 : isJumpApex ? 2680 : 2250;
        const turnAccel = p.grounded ? 4650 : 3050;
        const fric = p.grounded ? 2950 : 360;
        if (Math.abs(axis) > 0.08) {
          const reversing = Math.abs(p.vx) > 95 && Math.sign(axis) !== Math.sign(p.vx);
          if (p.wallKickTimer <= 0) p.facing = axis > 0 ? 1 : -1;
          const targetVx = axis * (p.ducking ? 115 : 348);
          const step = (reversing ? turnAccel : baseAccel) * steerScale * dt;
          if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + step);
          else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - step);
        } else {
          const step = fric * steerScale * dt;
          if (Math.abs(p.vx) <= step) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * step;
        }
      }

      // Single-Ledge Drop-Through vs Running Slide vs Crouch!
      let cliffDropped = false;
      if (!p.climbing && p.onOneWay && !cliffDashSlide) {
        if ((input.duckHeld && input.jumpPressed) || (input.downPressed && Math.abs(p.vx) < 115 && Math.abs(axis) <= 0.12)) {
          p.onOneWay = false;
          p.grounded = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.dropThroughTimer = 0.22;
          p.y += 10;
          p.vy = Math.max(p.vy, 195);
          cliffDropped = true;
        }
      }
      const wantsCliffDuck = !p.climbing && !cliffDropped && input.duckHeld && p.grounded;
      if (!cliffDashSlide && wantsCliffDuck && !p.ducking && (Math.abs(p.vx) >= 115 || Math.abs(axis) > 0.12) && p.slideCooldown <= 0) {
        const sDir = Math.abs(axis) > 0.12 ? Math.sign(axis) : Math.sign(p.vx) || p.facing;
        p.facing = sDir;
        p.vx = sDir * Math.min(480, Math.max(370, Math.abs(p.vx) * 1.26));
        p.slideAttackTimer = 0.38;
        p.slideCooldown = 0.40;
        p.scaleX = 1.22;
        p.scaleY = 0.80;
        audio.playSfx('move', { rate: 1.22, volume: 0.42 });
        effects.spawnBurst(this._sx2d(p.x - sDir * 14), this._sy2d(p.y - 6), '#ffd22b', 8);
      }
      p.ducking = wantsCliffDuck;
      if (p.slideAttackTimer > 0) {
        p.slideAttackTimer = Math.max(0, p.slideAttackTimer - dt);
        if (!p.ducking || Math.abs(p.vx) < 135) p.slideAttackTimer = 0;
      }

      if (p.grounded) {
        p.coyoteTimer = 0.125;
        p.jumpsUsed = 0;
        p.airDashUsed = false;
        p.wallCoyoteTimer = 0;
      } else if (p.coyoteTimer > 0) {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }
      if (!cliffDropped && input.jumpPressed && !p.climbing) {
        p.jumpBufferTimer = 0.15;
      } else if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      // Universal Wall Contact & Wall-Coyote against BOTH the east sheer cliff wall AND sandstone chimney pillars!
      let wallDir = 0; // +1 = wall is on right (kick left), -1 = wall is on left (kick right)
      if (!p.grounded && !p.climbing) {
        if (p.y > this.summitY + 12 && p.x >= this.cliffWallX - 26) {
          wallDir = 1;
        } else {
          for (let i = 0; i < this.cliffWalls.length; i++) {
            const cw = this.cliffWalls[i];
            if (p.y - 12 > cw.y && p.y - 72 < cw.y + cw.h) {
              if (Math.abs((p.x - 16) - (cw.x + cw.w)) < 12) {
                wallDir = -1;
                break;
              }
              if (Math.abs((p.x + 16) - cw.x) < 12) {
                wallDir = 1;
                break;
              }
            }
          }
        }
      }
      if (wallDir !== 0) {
        p.wallCoyoteTimer = 0.115;
        p.wallCoyoteDir = wallDir;
        p.wallSliding = p.vy >= -25 && !input.duckHeld && (axis * wallDir > 0.08 || p.wallSliding);
        if (p.wallSliding) p.facing = -wallDir;
      } else {
        p.wallSliding = false;
        if (p.wallCoyoteTimer > 0) p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && !p.climbing) {
        if (p.coyoteTimer > 0) {
          const isHyper = p.dashTimer > 0 || p.dashChainWindow > 0;
          const isSlideJump = !isHyper && p.ducking && Math.abs(p.vx) > 200;
          p.vy = isHyper ? -755 : isSlideJump ? -750 : -740;
          if (isHyper) {
            const hDir = p.dashDir || p.facing;
            p.vx = hDir * 505;
            p.dashTimer = 0;
            p.dashChainWindow = 0;
            p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.55);
            p.afterimages.push({ x: p.x, y: p.y, facing: hDir, alpha: 0.8 });
            effects.addPopup(this._sx2d(p.x), this._sy2d(p.y - 68), 'HYPER JUMP!', '#5cd6ff', 10);
          } else if (isSlideJump) {
            const sDir = Math.sign(p.vx) || p.facing;
            p.vx = sDir * Math.min(485, Math.abs(p.vx) * 1.12);
          }
          p.grounded = false;
          p.ducking = false;
          p.slideAttackTimer = 0;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          p.scaleX = isHyper ? 0.78 : 0.82;
          p.scaleY = isHyper ? 1.26 : 1.22;
          audio.playSfx('move', { rate: isHyper ? 1.28 : isSlideJump ? 1.2 : 1.12 });
          effects.spawnBurst(this._sx2d(p.x), this._sy2d(p.y - 4), isHyper ? '#5cd6ff' : '#ffd280', 9);
        } else if (wallDir !== 0 || (p.wallCoyoteTimer || 0) > 0) {
          // Crisp Wall-Kick off either side of sandstone chimneys & cliff walls!
          const wDir = wallDir !== 0 ? wallDir : p.wallCoyoteDir;
          p.vy = -735;
          p.vx = -wDir * 375;
          p.facing = -wDir;
          p.wallKickTimer = 0.115;
          p.wallCoyoteTimer = 0;
          p.wallSliding = false;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.scaleX = 0.78;
          p.scaleY = 1.24;
          audio.playSfx('move', { rate: 1.24 });
          effects.spawnBurst(this._sx2d(p.x + wDir * 14), this._sy2d(p.y - 38), '#e08b4c', 12);
          effects.addPopup(this._sx2d(p.x - wDir * 16), this._sy2d(p.y - 68), 'WALL KICK!', '#ffd22b', 9);
        } else if (p.jumpsUsed < 2) {
          p.vy = -670;
          p.jumpBufferTimer = 0;
          p.jumpsUsed = 2;
          p.scaleX = 0.84;
          p.scaleY = 1.20;
          audio.playTone('closeCall');
          effects.spawnBurst(this._sx2d(p.x), this._sy2d(p.y - 18), '#5cff6d', 12);
        }
      }

      // Modern Fluid Gravity (Apex Hang-Time + Smooth Variable Jump Cut + Controlled Wall-Slide) + Thermal Updrafts!
      let inUpdraft = false;
      if (!p.climbing && p.dashTimer <= 0) {
        for (let i = 0; i < this.cliffUpdrafts.length; i++) {
          const ud = this.cliffUpdrafts[i];
          if (p.x + 12 > ud.x && p.x - 12 < ud.x + ud.w && p.y - 24 > ud.y && p.y - 60 < ud.y + ud.h) {
            inUpdraft = true;
            break;
          }
        }
        if (inUpdraft) {
          const targetLift = input.jumpHeld || input.upHeld ? -540 : -220;
          p.vy += (targetLift - p.vy) * Math.min(1, dt * 8.5);
          p.grounded = false;
          p.jumpsUsed = 1;
        } else {
          let grav = 1900;
          if (!p.grounded && !input.jumpHeld && p.vy < -180) grav = 3350;
          else if (!p.grounded && !p.wallSliding && Math.abs(p.vy) < 135) grav *= 0.62;
          else if (!p.grounded && p.vy > 135) grav = 2240;
          p.vy = Math.min(p.wallSliding ? 165 : 880, p.vy + grav * dt);
        }
      }

      // Integrate X & Y with Sandstone Pillar Wall Collisions!
      const prevX = p.x;
      const prevY = p.y;
      const wasGrounded = p.grounded;
      p.x += p.vx * dt;
      if (p.x < 40) { p.x = 40; p.vx = 0; }
      for (let i = 0; i < this.cliffWalls.length; i++) {
        const cw = this.cliffWalls[i];
        if (p.y - 8 > cw.y && p.y - 76 < cw.y + cw.h) {
          if (prevX + 16 <= cw.x + 4 && p.x + 16 > cw.x) {
            p.x = cw.x - 16;
            if (p.vx > 0) p.vx = 0;
          } else if (prevX - 16 >= cw.x + cw.w - 4 && p.x - 16 < cw.x + cw.w) {
            p.x = cw.x + cw.w + 16;
            if (p.vx < 0) p.vx = 0;
          }
        }
      }
      // Cracked Sandstone Dash/Slide-Break Walls (+10 Coins & Instant Air-Dash Reset!)
      for (let i = 0; i < this.cliffDashGates.length; i++) {
        const dg = this.cliffDashGates[i];
        if (dg.broken) continue;
        if (dg.hitShake > 0) dg.hitShake = Math.max(0, dg.hitShake - dt);
        const canSmash = p.dashTimer > 0 || p.slideAttackTimer > 0;
        if (p.y - 6 > dg.y && p.y - (p.ducking ? 38 : 74) < dg.y + dg.h) {
          const rng = canSmash ? 28 : 16;
          if (p.x + rng > dg.x && p.x - rng < dg.x + dg.w) {
            if (canSmash) {
              dg.broken = true;
              this.coinsCollected += dg.rewardCoins || 10;
              p.airDashUsed = false;
              p.dashCooldown = Math.min(p.dashCooldown, 0.14);
              p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.8);
              const sDir = p.vx >= 0 ? 1 : -1;
              for (let k = 0; k < 10; k++) {
                this.dashDebris.push({
                  x: dg.x + dg.w * 0.5,
                  y: dg.y + (k / 10) * dg.h,
                  vx: sDir * (210 + Math.random() * 260),
                  vy: -(160 + Math.random() * 320),
                  size: 8 + (k % 3) * 4,
                  rot: Math.random() * 6,
                  vrot: sDir * (7 + Math.random() * 9),
                  color: k % 3 === 0 ? '#5cd6ff' : '#d96b38',
                  life: 0.72 + Math.random() * 0.22
                });
              }
              audio.playSfx('crate', { rate: 1.15 });
              audio.playSfx('coin', { rate: 1.25 });
              effects.triggerShake(7, 0.18);
              effects.spawnBurst(this._sx2d(dg.x + dg.w / 2), this._sy2d(dg.y + dg.h / 2), '#5cd6ff', 18);
              effects.addPopup(this._sx2d(dg.x + dg.w / 2), this._sy2d(dg.y + 20), `DASH SMASH! +${dg.rewardCoins}`, '#5cd6ff', 11);
            } else {
              dg.hitShake = 0.22;
              if (prevX + 16 <= dg.x + 4 && p.x + 16 > dg.x) {
                p.x = dg.x - 16;
                if (p.vx > 0) p.vx = 0;
              } else if (prevX - 16 >= dg.x + dg.w - 4 && p.x - 16 < dg.x + dg.w) {
                p.x = dg.x + dg.w + 16;
                if (p.vx < 0) p.vx = 0;
              }
            }
          }
        }
      }

      // Mid-Air Outback Dash Boost Rings (instant Air-Dash + Double-Jump Reset!)
      for (let i = 0; i < this.cliffDashRings.length; i++) {
        const dr = this.cliffDashRings[i];
        dr.pulse += dt * 5.2;
        if (dr.cooldown > 0) dr.cooldown = Math.max(0, dr.cooldown - dt);
        if (dr.cooldown <= 0 && Math.hypot(p.x - dr.x, (p.y - 42) - dr.y) < dr.r + 22) {
          dr.cooldown = 0.72;
          const wasDashing = p.dashTimer > 0;
          const dir = dr.dir || (p.vx >= 0 ? 1 : -1);
          p.facing = dir;
          p.vx = dir * dr.boostVx;
          p.vy = dr.boostVy;
          p.grounded = false;
          p.climbing = false;
          p.jumpsUsed = 1;
          p.airDashUsed = false;
          p.dashCooldown = 0;
          p.dashMagnetTimer = Math.max(p.dashMagnetTimer || 0, 0.85);
          p.scaleX = 1.22;
          p.scaleY = 0.80;
          p.afterimages.push({ x: p.x, y: p.y, facing: dir, alpha: 0.85 });
          const bonus = wasDashing ? 4 : 2;
          this.coinsCollected += bonus;
          audio.playSfx('dash', { rate: 1.28 });
          audio.playSfx('coin', { rate: 1.28 });
          effects.triggerShake(4, 0.12);
          effects.spawnBurst(this._sx2d(dr.x), this._sy2d(dr.y), '#5cd6ff', 16);
          effects.addPopup(this._sx2d(dr.x), this._sy2d(dr.y - 34), wasDashing ? `SKY DASH! +${bonus}` : `DASH RESET! +${bonus}`, '#5cd6ff', 10);
        }
      }

      // Sheer sunlit cliff wall blocks X on the right until you crest the Summit!
      if (p.y > this.summitY + 12 && p.x > this.cliffWallX - 18) {
        p.x = this.cliffWallX - 18;
        if (p.vx > 0) p.vx = 0;
      } else if (p.x > this.worldW - 40) {
        p.x = this.worldW - 40;
        p.vx = 0;
      }

      p.y += p.vy * dt;
      p.grounded = false;
      p.onOneWay = false;

      // Ground floor landing (safe base camp)
      if (p.y >= this.groundY) {
        p.y = this.groundY;
        p.vy = 0;
        p.grounded = true;
      }

      // Solid tops of Sandstone Pillar Walls are also landable!
      if (!p.climbing && p.vy >= 0) {
        for (let i = 0; i < this.cliffWalls.length; i++) {
          const cw = this.cliffWalls[i];
          if (p.x + 14 > cw.x && p.x - 14 < cw.x + cw.w && prevY <= cw.y + 18 && p.y >= cw.y) {
            p.y = cw.y;
            p.vy = 0;
            p.grounded = true;
          }
        }
      }

      // One-Way Sandstone Cliff Ledges (including 2 Checkpoints & Grand Summit!)
      if (!p.climbing && p.vy >= 0 && p.dropThroughTimer <= 0) {
        for (let i = 0; i < this.cliffLedges.length; i++) {
          const l = this.cliffLedges[i];
          if (p.x + 16 > l.x && p.x - 16 < l.x + l.w && prevY <= l.y + 18 && p.y >= l.y) {
            p.y = l.y;
            p.vy = 0;
            p.grounded = true;
            p.onOneWay = true;
            if (l.isCheckpoint && l.isCheckpoint > this.checkpointLevel) {
              this.checkpointLevel = l.isCheckpoint;
              this.checkpointPos = { x: Math.round(l.x + l.w * 0.5), y: l.y };
              p.lives = Math.min(p.maxLives, p.lives + 1);
              audio.playSfx('star', { rate: 1.05 + l.isCheckpoint * 0.08 });
              effects.spawnBurst(this._sx2d(l.x + l.w / 2), this._sy2d(l.y - 24), '#ffd22b', 22);
              effects.showBanner(`CHECKPOINT ${l.isCheckpoint}: ${l.label}!`, 'KEEP CLIMBING TO THE SUMMIT ▲', 2.0);
            }
            if (l.isSummit && !this.completed) {
              this.completed = true;
              this.summitCelebrationTimer = 0;
              audio.playSfx('clear');
              effects.triggerFlash('#fff6b0', 0.45);
              effects.triggerShake(9, 0.30);
              effects.spawnBurst(this._sx2d(p.x), this._sy2d(p.y - 44), '#ffd22b', 36);
              effects.spawnBurst(this._sx2d(p.x), this._sy2d(p.y - 44), '#5cff6d', 26);
              effects.showBanner('GRAND SUMMIT CONQUERED!!', 'ONWARD TO 1-8 GHOST GUM CITADEL ▲', 2.4);
              return;
            }
          }
        }
        // Crumbling Sandstone Crags
        for (let i = 0; i < this.cliffCrumbles.length; i++) {
          const cr = this.cliffCrumbles[i];
          if (cr.state === 'fallen') continue;
          if (p.x + 16 > cr.x && p.x - 16 < cr.x + cr.w && prevY <= cr.y + 18 && p.y >= cr.y) {
            p.y = cr.y;
            p.vy = 0;
            p.grounded = true;
            if (cr.state === 'solid') {
              cr.state = 'shaking';
              cr.timer = 0.62;
              audio.playSfx('rustle', { rate: 1.25, volume: 0.28 });
            }
          }
        }
        // Horizontal & Vertical Moving Sandstone Shuttles
        for (let i = 0; i < this.cliffMoving.length; i++) {
          const mp = this.cliffMoving[i];
          if (p.x + 16 > mp.x && p.x - 16 < mp.x + mp.w && prevY <= mp.y + 22 && p.y >= mp.y - 4) {
            p.y = mp.y;
            p.vy = 0;
            p.x += mp.dx;
            p.grounded = true;
          }
        }
      }

      if (p.grounded && !wasGrounded) {
        p.scaleX = 1.22;
        p.scaleY = 0.80;
        effects.spawnBurst(this._sx2d(p.x), this._sy2d(p.y - 4), '#d99a5b', 6);
      }

      // Bouncy Cliff Springs!
      for (let i = 0; i < this.cliffSprings.length; i++) {
        const sp = this.cliffSprings[i];
        if (p.vy >= -40 && p.x + 18 > sp.x && p.x - 18 < sp.x + sp.w && p.y >= sp.y && p.y <= sp.y + sp.h + 14) {
          p.vy = -sp.power;
          p.grounded = false;
          p.climbing = false;
          p.jumpsUsed = 1;
          p.scaleX = 0.76;
          p.scaleY = 1.28;
          sp.anim = 0.35;
          audio.playSfx('spring', { rate: 1.08 });
          effects.spawnBurst(this._sx2d(sp.x + sp.w / 2), this._sy2d(sp.y), '#ffd22b', 16);
          effects.addPopup(this._sx2d(sp.x + sp.w / 2), this._sy2d(sp.y - 28), 'BOING!!', '#ffd22b', 11);
        }
      }

      // Collect Morning Coins (with Dash Magnet!), Shields, Side-Spire Star #3 & Billy-Tea Bonus Stars #1/#2!
      const dashMag = p.dashTimer > 0 || (p.dashMagnetTimer || 0) > 0;
      for (let i = 0; i < this.morningCoins.length; i++) {
        const c = this.morningCoins[i];
        if (c.collected) continue;
        if (dashMag) {
          const dx = p.x - c.x;
          const dy = (p.y - 38) - c.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135 && dist > 1) {
            c.x += (dx / dist) * 540 * dt;
            c.y += (dy / dist) * 540 * dt;
          }
        }
        if (Math.hypot(p.x - c.x, (p.y - 38) - c.y) < 38) {
          c.collected = true;
          this.coinsCollected += 2;
          audio.playSfx('coin', { rate: 1.15 });
          effects.spawnBurst(this._sx2d(c.x), this._sy2d(c.y), '#ffd22b', 10);
        }
      }
      for (let i = 0; i < this.cliffBonusStars.length; i++) {
        const bs = this.cliffBonusStars[i];
        if (this.starsCollected[bs.index]) continue;
        if (Math.hypot(p.x - bs.x, (p.y - 38) - bs.y) < 46) {
          this.starsCollected[bs.index] = true;
          this.coinsCollected += 12;
          audio.playSfx('star');
          effects.triggerFlash('#fff6a8', 0.25);
          effects.spawnBurst(this._sx2d(bs.x), this._sy2d(bs.y), '#ffd22b', 24);
          effects.addPopup(this._sx2d(bs.x), this._sy2d(bs.y - 36), `GUM STAR #${bs.index + 1}!`, '#ffd22b', 13);
        }
      }
      for (let i = 0; i < this.cliffShields.length; i++) {
        const sh = this.cliffShields[i];
        if (!sh.collected && Math.hypot(p.x - sh.x, (p.y - 38) - sh.y) < 42) {
          sh.collected = true;
          p.shieldActive = true;
          audio.playTone('shield');
          effects.spawnBurst(this._sx2d(sh.x), this._sy2d(sh.y), '#ffd22b', 16);
          effects.addPopup(this._sx2d(sh.x), this._sy2d(sh.y - 32), 'SHIELD!', '#ffd22b', 11);
        }
      }
      if (!this.cliffStar3.collected && Math.hypot(p.x - this.cliffStar3.x, (p.y - 38) - this.cliffStar3.y) < 46) {
        this.cliffStar3.collected = true;
        this.starsCollected[2] = true;
        this.coinsCollected += 15;
        audio.playSfx('star');
        effects.triggerFlash('#fff6a8', 0.25);
        effects.spawnBurst(this._sx2d(this.cliffStar3.x), this._sy2d(this.cliffStar3.y), '#ffd22b', 26);
        effects.addPopup(this._sx2d(this.cliffStar3.x), this._sy2d(this.cliffStar3.y - 36), 'GUM STAR #3!', '#ffd22b', 13);
      }

      // Patrol Drop Bears guarding ledges (stompable!)
      for (let i = 0; i < this.cliffPatrols.length; i++) {
        const pb = this.cliffPatrols[i];
        if (pb.defeated) continue;
        pb.x += pb.dir * pb.speed * dt;
        if (pb.x <= pb.minX) { pb.x = pb.minX; pb.dir = 1; }
        else if (pb.x >= pb.maxX) { pb.x = pb.maxX; pb.dir = -1; }
        if (Math.hypot(p.x - pb.x, (p.y - 36) - (pb.y - 32)) < 42) {
          const isStomp = p.vy >= -20 && prevY <= pb.y - 16;
          if (isStomp || p.dashTimer > 0) {
            pb.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 5;
            if (p.dashTimer <= 0) p.vy = -740;
            p.jumpsUsed = 1;
            p.airDashUsed = false;
            p.scaleX = 0.80;
            p.scaleY = 1.24;
            audio.playSfx('stomp', { rate: p.dashTimer > 0 ? 1.32 : 1.15 });
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx2d(pb.x), this._sy2d(pb.y - 24), p.dashTimer > 0 ? '#5cd6ff' : '#ffd22b', 16);
            effects.addPopup(this._sx2d(pb.x), this._sy2d(pb.y - 54), p.dashTimer > 0 ? 'DASH KO! +5' : 'CLIFF STOMP! +5', p.dashTimer > 0 ? '#5cd6ff' : '#ffd22b', 11);
          } else if (this._hurtPlayerOnClimb()) {
            return;
          }
        }
      }

      // Swooping Morning Winged Drop Bears (stompable OR Air-Dash KO!)
      for (let i = 0; i < this.cliffGliders.length; i++) {
        const g = this.cliffGliders[i];
        if (g.defeated) continue;
        g.x += g.dir * g.speed * dt;
        if (g.x <= g.minX) { g.x = g.minX; g.dir = 1; }
        else if (g.x >= g.maxX) { g.x = g.maxX; g.dir = -1; }
        g.y = g.baseY + Math.sin(this.animTime * 3.4 + i * 1.4) * 20;
        if (Math.hypot(p.x - g.x, (p.y - 38) - g.y) < 46) {
          const isStomp = p.vy >= -20 && prevY <= g.y + 12;
          if (isStomp || p.dashTimer > 0) {
            g.defeated = true;
            this.bearsStomped++;
            this.coinsCollected += 5;
            if (p.dashTimer <= 0) p.vy = -760;
            p.jumpsUsed = 1;
            p.airDashUsed = false;
            p.scaleX = 0.80;
            p.scaleY = 1.24;
            audio.playSfx('stomp', { rate: p.dashTimer > 0 ? 1.34 : 1.18 });
            effects.triggerShake(6, 0.14);
            effects.spawnBurst(this._sx2d(g.x), this._sy2d(g.y), p.dashTimer > 0 ? '#5cd6ff' : '#ffd22b', 16);
            effects.addPopup(this._sx2d(g.x), this._sy2d(g.y - 28), p.dashTimer > 0 ? 'AIR-DASH KO! +5' : 'CLIFF STOMP! +5', p.dashTimer > 0 ? '#5cd6ff' : '#ffd22b', 11);
          } else if (this._hurtPlayerOnClimb()) {
            return;
          }
        }
      }

      // Swinging Outback Cliff Pendulums Hazard Check
      for (let i = 0; i < this.cliffPendulums.length; i++) {
        const pd = this.cliffPendulums[i];
        if (Math.hypot(p.x - pd.headX, (p.y - 40) - pd.headY) < pd.radius + 16) {
          if (this._hurtPlayerOnClimb()) return;
        }
      }

      // Falling Cliff Rockslide Boulders Hazard Check
      for (let i = 0; i < this.cliffRockfalls.length; i++) {
        const rf = this.cliffRockfalls[i];
        if (rf.state === 'fall' && Math.hypot(p.x - rf.x, (p.y - 40) - rf.rockY) < 34) {
          rf.state = 'idle';
          rf.timer = rf.cycle;
          if (this._hurtPlayerOnClimb()) return;
        }
      }

      // Smooth 2D Vertical + Horizontal Camera tracking the climb into the bright morning sky!
      const zoom = 0.84;
      const viewW = this.W / zoom;
      const viewH = this.H / zoom;
      const targetCamX = Math.max(0, Math.min(this.worldW - viewW, p.x - viewW * 0.45));
      const targetCamY = Math.min(0, Math.max(this.summitY - 220, p.y - viewH * 0.54));
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 6.5);

      effects.update(dt, this.cfg.STAGES[0], true);
    }

    _hurtPlayerOnClimb() {
      const p = this.player;
      const audio = this.game.audio;
      const effects = this.game.effects;
      if (p.invulnTimer > 0) return false;
      if (p.shieldActive) {
        p.shieldActive = false;
        p.invulnTimer = 1.25;
        p.vy = -460;
        audio.playTone('shieldBreak');
        effects.triggerShake(6, 0.16);
        effects.addPopup(this._sx2d(p.x), this._sy2d(p.y - 68), 'SHIELD BLOCK!', '#ffd22b', 10);
        return false;
      }
      p.lives -= 1;
      p.invulnTimer = 1.55;
      p.vy = -380;
      p.vx = -p.facing * 200;
      audio.playSfx('roar', { volume: 0.45 });
      effects.triggerShake(8, 0.2);
      effects.triggerFlash('#ff3b3b', 0.35);
      if (p.lives <= 0) {
        if (this.checkpointLevel > 0) {
          p.lives = p.maxLives;
          p.x = this.checkpointPos.x;
          p.y = this.checkpointPos.y;
          p.vx = 0;
          p.vy = 0;
          p.climbing = false;
          effects.showBanner(`CHECKPOINT ${this.checkpointLevel} RESPAWN!`, '3 HEARTS RESTORED!', 1.6);
          return false;
        } else if (this.callbacks.onPlayerDefeated) {
          this.destroy();
          this.callbacks.onPlayerDefeated();
          return true;
        }
      }
      return false;
    }

    _sx2d(wx) {
      const z = this.phase === 'morning_wake' ? 0.84 : 1;
      return (wx - this.cameraX) * z;
    }

    _sy2d(wy) {
      const z = this.phase === 'morning_wake' ? 0.84 : 1;
      return (wy - this.cameraY) * z;
    }

    /* =====================================================================
     * AUTHENTIC 1996 N64 SOFTWARE 3D RENDERER (Pure Canvas 2D, 60 FPS!)
     * Rich low-poly primitives, true face-normal + campfire point lighting,
     * subtle diegetic firefly guidance & zero HUD text clutter!
     * =================================================================== */
    _renderN64Scene(ctx, sunriseAlpha) {
      const W = this.W;
      const H = this.H;
      const t = this.animTime;
      const dawn = Math.min(1, this.dawnGlow + sunriseAlpha * 0.45);
      const intensity = 0.45 + dawn * 0.55;
      const cam = this.cam;
      const breathY = Math.sin(t * 1.35) * 0.035;
      const camY = cam.y + breathY;

      const hslRgb = (hue, sat, lum) => {
        const h = ((hue % 360) + 360) % 360;
        const c = (1 - Math.abs(2 * lum - 1)) * sat;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = lum - c / 2;
        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
      };

      // 1. N64 Night-to-Dawn Sky Dome + Flowing Cosmic Aurora
      const horizonY = Math.round(H * 0.52 + Math.sin(cam.pitch) * H * 0.72);
      const skyHue1 = (242 + t * 12 + dawn * 40) % 360;
      const skyHue2 = (288 + t * 18 + dawn * 65) % 360;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(40, horizonY + 80));
      skyGrad.addColorStop(0, `hsl(${skyHue1}, ${56 + dawn * 18}%, ${10 + dawn * 12}%)`);
      skyGrad.addColorStop(0.55, `hsl(${skyHue2}, ${58 + dawn * 20}%, ${17 + dawn * 18}%)`);
      skyGrad.addColorStop(1, dawn > 0.4 ? `hsl(${26 + (1 - dawn) * 35}, 82%, ${26 + dawn * 30}%)` : `hsl(${(skyHue2 + 38) % 360}, 64%, 25%)`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle flowing psychedelic N64 aurora curtains across the upper sky (full 3 bands on PC/Tablet, 2 lean bands on Mobile!)
      const isMobilePerf = !!(global.DBS && global.DBS.PERF && global.DBS.PERF.isMobile);
      const auroraBands = isMobilePerf ? 2 : 3;
      const auroraStep = isMobilePerf ? 44 : 28;
      ctx.save();
      for (let band = 0; band < auroraBands; band++) {
        ctx.beginPath();
        const baseY = horizonY - 170 - band * 55;
        for (let sx = -20; sx <= W + 20; sx += auroraStep) {
          const ang = cam.yaw + (sx - W * 0.5) / 410;
          const wave = Math.sin(ang * 2.8 + t * (0.9 + band * 0.3) + band * 2.1) * 32;
          const yPt = baseY + wave;
          if (sx === -20) ctx.moveTo(sx, yPt);
          else ctx.lineTo(sx, yPt);
        }
        ctx.lineWidth = 26 - band * 5;
        ctx.strokeStyle = `hsla(${(155 + band * 68 + t * 28) % 360}, 92%, 62%, ${(0.11 + intensity * 0.08) * (1 - sunriseAlpha * 0.7)})`;
        ctx.stroke();
      }
      ctx.restore();

      // Twinkling N64 starfield mapped smoothly in 360° (full 56 stars on PC/Tablet, 30 on Mobile!)
      ctx.save();
      const starAlpha = Math.max(0, 1 - sunriseAlpha * 1.15);
      const starCount = isMobilePerf ? 30 : 56;
      for (let i = 0; i < starCount; i++) {
        const syaw = ((i * 1.61803) % (Math.PI * 2)) - Math.PI;
        const spitch = 0.08 + ((i * 0.371) % 0.92);
        const dy = this._wrapAngle(syaw - cam.yaw);
        if (Math.abs(dy) > 1.25) continue;
        const sx = W * 0.5 + dy * 420;
        const sy = H * 0.52 - (spitch - cam.pitch) * 440;
        if (sy < -8 || sy > horizonY + 12) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * (2.6 + (i % 4)) + i);
        ctx.globalAlpha = starAlpha * (0.4 + tw * 0.6);
        ctx.fillStyle = i % 5 === 0 ? '#ffd86b' : i % 3 === 0 ? '#9ef8ff' : '#ffffff';
        const sz = i % 7 === 0 ? 4 : 2;
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
      }
      ctx.restore();

      // Distant Low-Poly Outback Horizon Hills silhouetted against the twilight/dawn glow
      if (horizonY > -40 && horizonY < H + 80) {
        ctx.save();
        ctx.fillStyle = dawn > 0.5 ? '#2d243b' : '#13162b';
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let sx = 0; sx <= W + 32; sx += 32) {
          const ang = cam.yaw + (sx - W * 0.5) / 410;
          const hgt = 28 + Math.sin(ang * 3.0) * 18 + Math.cos(ang * 7.0 + 1.1) * 11;
          ctx.lineTo(sx, horizonY - hgt);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Ground plane below horizon (fog-blended bush clearing)
      if (horizonY < H) {
        const gGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        gGrad.addColorStop(0, dawn > 0.5 ? '#2e3836' : '#182b2e');
        gGrad.addColorStop(0.32, '#143124');
        gGrad.addColorStop(1, '#091813');
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, Math.max(0, horizonY), W, H - Math.max(0, horizonY));
      }

      // 2. Build Low-Poly 3D World Polygons with True Normals, Back-Face Culling & Campfire Lighting!
      const polys = [];
      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);
      // Gentle psychedelic breathing FOV!
      const fov = 420 + Math.sin(t * 1.25) * 14 * intensity * (1 - sunriseAlpha * 0.7);
      const zNear = 0.25;
      const fireFlicker = 0.85 + Math.sin(t * 13) * 0.12 + Math.cos(t * 21) * 0.07;
      const fogR = Math.round(44 + dawn * 110);
      const fogG = Math.round(28 + dawn * 76);
      const fogB = Math.round(78 + dawn * 38);

      const xform = (vx, vy, vz) => {
        const dx = vx - cam.x;
        const dy = vy - camY;
        const dz = vz - cam.z;
        const rx = dx * cosY - dz * sinY;
        const rz1 = dx * sinY + dz * cosY;
        const ry = dy * cosP - rz1 * sinP;
        const rz = dy * sinP + rz1 * cosP;
        return { x: rx, y: ry, z: rz };
      };

      const pushPoly = (pts3d, r, g, b, glow, doubleSided) => {
        // Compute world face normal & centroid for authentic N64 diffuse + campfire point lighting
        const p0 = pts3d[0], p1 = pts3d[1], p2 = pts3d[2];
        const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
        const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
        let nx = e1y * e2z - e1z * e2y;
        let ny = e1z * e2x - e1x * e2z;
        let nz = e1x * e2y - e1y * e2x;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen; ny /= nLen; nz /= nLen;

        let cx = 0, cy = 0, cz = 0;
        const tv = [];
        let behind = 0;
        let zSum = 0;
        for (let i = 0; i < pts3d.length; i++) {
          const pt = pts3d[i];
          cx += pt[0]; cy += pt[1]; cz += pt[2];
          const tp = xform(pt[0], pt[1], pt[2]);
          tv.push(tp);
          if (tp.z < zNear) behind++;
          zSum += tp.z;
        }
        if (behind === tv.length) return;
        const invN = 1 / pts3d.length;
        cx *= invN; cy *= invN; cz *= invN;

        // Back-face cull closed solid shapes in world space (faster & zero inside-out edges!)
        if (!doubleSided) {
          const vx = cam.x - cx, vy = camY - cy, vz = cam.z - cz;
          if (nx * vx + ny * vy + nz * vz < -0.02) return;
        }

        const clipped = [];
        for (let i = 0; i < tv.length; i++) {
          const a = tv[i];
          const bPt = tv[(i + 1) % tv.length];
          const aIn = a.z >= zNear;
          const bIn = bPt.z >= zNear;
          if (aIn) clipped.push(a);
          if (aIn !== bIn) {
            const frac = (zNear - a.z) / (bPt.z - a.z);
            clipped.push({
              x: a.x + (bPt.x - a.x) * frac,
              y: a.y + (bPt.y - a.y) * frac,
              z: zNear
            });
          }
        }
        if (clipped.length < 3) return;

        const scr = [];
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (let i = 0; i < clipped.length; i++) {
          const c = clipped[i];
          const sx = W * 0.5 + (c.x / c.z) * fov;
          const sy = H * 0.52 - (c.y / c.z) * fov;
          scr.push([sx, sy]);
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
        if (maxX < -40 || minX > W + 40 || maxY < -40 || minY > H + 40) return;

        let rr = r, gg = g, bb = b;
        if (!glow) {
          // Soft moonlight / sky directional key + warm flickering campfire bounce!
          const skyDot = Math.max(0, nx * 0.25 + ny * 0.85 + nz * -0.35);
          const fdx = 0 - cx, fdy = 0.9 - cy, fdz = 0.3 - cz;
          const fDist = Math.hypot(fdx, fdy, fdz) || 1;
          const fDot = Math.max(0, (nx * fdx + ny * fdy + nz * fdz) / fDist);
          const fireAtt = (1 / (1 + fDist * fDist * 0.16)) * fireFlicker;
          const lit = 0.44 + skyDot * 0.56 + fDot * fireAtt * 0.65;
          rr = r * lit + fireAtt * fDot * 72;
          gg = g * lit + fireAtt * fDot * 34;
          bb = b * lit + fireAtt * fDot * 8;
        }

        const avgZ = zSum / tv.length;
        const fog = glow ? 0 : Math.min(0.64, Math.max(0, (avgZ - 7.5) / 18));
        const fr = Math.round(rr * (1 - fog) + fogR * fog);
        const fg = Math.round(gg * (1 - fog) + fogG * fog);
        const fb = Math.round(bb * (1 - fog) + fogB * fog);
        polys.push({
          scr,
          z: avgZ,
          fill: `rgb(${Math.max(0, Math.min(255, fr))},${Math.max(0, Math.min(255, fg))},${Math.max(0, Math.min(255, fb))})`,
          stroke: glow ? 'rgba(255,255,255,0.22)' : 'rgba(6,8,16,0.26)'
        });
      };

      const addBox = (cx, cy, cz, sx, sy, sz, rotY, rgb, glow) => {
        const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
        const c = Math.cos(rotY || 0), s = Math.sin(rotY || 0);
        const v = [
          [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
          [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]
        ].map(([x, y, z]) => [cx + x * c - z * s, cy + y, cz + x * s + z * c]);
        // Outward-facing CCW winding
        const faces = [
          [0, 3, 2, 1], // -Z
          [4, 5, 6, 7], // +Z
          [0, 4, 7, 3], // -X
          [1, 2, 6, 5], // +X
          [3, 7, 6, 2], // +Y
          [0, 1, 5, 4]  // -Y
        ];
        for (let f = 0; f < faces.length; f++) {
          pushPoly(faces[f].map((k) => v[k]), rgb[0], rgb[1], rgb[2], glow, false);
        }
      };

      // Faceted N64 tapered cylinder / octagonal prism (tree trunks, Vegemite jar, logs, mushroom stems!)
      const addPrism = (cx, cy, cz, rBot, rTop, h, sides, rotY, rgb, glow, capTop) => {
        const bot = [];
        const top = [];
        for (let i = 0; i < sides; i++) {
          const a = (rotY || 0) + (i / sides) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          bot.push([cx + ca * rBot, cy, cz + sa * rBot]);
          top.push([cx + ca * rTop, cy + h, cz + sa * rTop]);
        }
        for (let i = 0; i < sides; i++) {
          const n = (i + 1) % sides;
          pushPoly([bot[i], top[i], top[n], bot[n]], rgb[0], rgb[1], rgb[2], glow, false);
        }
        if (capTop) {
          pushPoly(top.slice(), rgb[0], rgb[1], rgb[2], glow, true);
        }
      };

      // Faceted N64 cone (flame tongues, layered pine/gum crowns, spotted mushroom tips!)
      const addCone = (cx, cy, cz, rad, h, sides, rotY, rgb, glow) => {
        const apex = [cx, cy + h, cz];
        const ring = [];
        for (let i = 0; i < sides; i++) {
          const a = (rotY || 0) + (i / sides) * Math.PI * 2;
          ring.push([cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad]);
        }
        for (let i = 0; i < sides; i++) {
          const n = (i + 1) % sides;
          pushPoly([ring[i], apex, ring[n]], rgb[0], rgb[1], rgb[2], glow, true);
        }
      };

      // Faceted N64 ellipsoid / rounded dome (Koala head/body/ears, Platypus body, mushroom caps, rocks!)
      const addDome = (cx, cy, cz, rx, ry, rz, sides, rotY, rgb, glow, fullSphere) => {
        const c = Math.cos(rotY || 0), s = Math.sin(rotY || 0);
        const mkPt = (lx, ly, lz) => [cx + lx * c - lz * s, cy + ly, cz + lx * s + lz * c];
        const latLevels = fullSphere ? [-0.85, -0.35, 0.35, 0.85] : [0.0, 0.48, 0.86];
        const rings = [];
        for (let r = 0; r < latLevels.length; r++) {
          const sinPhi = latLevels[r];
          const cosPhi = Math.sqrt(Math.max(0.02, 1 - sinPhi * sinPhi));
          const ring = [];
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2;
            ring.push(mkPt(Math.cos(a) * rx * cosPhi, sinPhi * ry, Math.sin(a) * rz * cosPhi));
          }
          rings.push(ring);
        }
        for (let r = 0; r < rings.length - 1; r++) {
          for (let i = 0; i < sides; i++) {
            const n = (i + 1) % sides;
            pushPoly([rings[r][i], rings[r + 1][i], rings[r + 1][n], rings[r][n]], rgb[0], rgb[1], rgb[2], glow, false);
          }
        }
        const topApex = mkPt(0, ry, 0);
        const topRing = rings[rings.length - 1];
        for (let i = 0; i < sides; i++) {
          const n = (i + 1) % sides;
          pushPoly([topRing[i], topApex, topRing[n]], rgb[0], rgb[1], rgb[2], glow, false);
        }
        if (fullSphere) {
          const botApex = mkPt(0, -ry, 0);
          const botRing = rings[0];
          for (let i = 0; i < sides; i++) {
            const n = (i + 1) % sides;
            pushPoly([botRing[n], botApex, botRing[i]], rgb[0], rgb[1], rgb[2], glow, false);
          }
        }
      };

      // Glowing 3D floating ring halo (subtle diegetic reaction when you gaze at a wonder!)
      const addHaloRing = (cx, cy, cz, rad, segs, rotY, rgb) => {
        for (let i = 0; i < segs; i++) {
          const a = rotY + (i / segs) * Math.PI * 2;
          const bx = cx + Math.cos(a) * rad;
          const bz = cz + Math.sin(a) * rad;
          addBox(bx, cy, bz, 0.24, 0.08, 0.14, -a, rgb, true);
        }
      };

      // ---- 2A. N64 Faceted Bush Clearing Floor (concentric psychedelic ripple radiating from the fire!) ----
      for (let gx = -4; gx <= 4; gx++) {
        for (let gz = -4; gz <= 4; gz++) {
          if (Math.hypot(gx, gz) > 4.4) continue;
          const x0 = gx * 2.2, z0 = gz * 2.2 - 1.2;
          const distFire = Math.hypot(x0, z0 - 0.3);
          const wave = Math.sin(distFire * 1.35 - t * 2.5) * (0.07 + 0.05 * intensity);
          const warm = Math.max(0, 1 - distFire / 5.5) * fireFlicker;
          const isAlt = (gx + gz) & 1;
          const baseG = isAlt ? [28, 70, 44] : [22, 58, 38];
          const tripTint = hslRgb((distFire * 42 - t * 65) % 360, 0.75, 0.45);
          const tripMix = 0.14 * intensity * (1 - sunriseAlpha * 0.8);
          const tileRgb = [
            Math.round((baseG[0] + warm * 75) * (1 - tripMix) + tripTint[0] * tripMix),
            Math.round((baseG[1] + warm * 38) * (1 - tripMix) + tripTint[1] * tripMix),
            Math.round((baseG[2] + warm * 10) * (1 - tripMix) + tripTint[2] * tripMix)
          ];
          pushPoly(
            [
              [x0 - 1.1, wave, z0 - 1.1],
              [x0 - 1.1, wave, z0 + 1.1],
              [x0 + 1.1, wave, z0 + 1.1],
              [x0 + 1.1, wave, z0 - 1.1]
            ],
            tileRgb[0],
            tileRgb[1],
            tileRgb[2],
            false,
            true
          );
        }
      }

      // ---- 2B. CENTER 3D CAMPFIRE + LEVITATING WOBBLING BILLY-TEA KETTLE! ----
      for (let s = 0; s < 10; s++) {
        const a = (s / 10) * Math.PI * 2;
        const r = 1.04 + (s % 2) * 0.06;
        addDome(Math.cos(a) * r, 0.02, 0.3 + Math.sin(a) * r, 0.28, 0.22 + (s % 3) * 0.04, 0.25, 5, a, [126, 118, 128], false, false);
      }
      // Glowing ember bed + crossed split gum logs
      addDome(0, 0.02, 0.3, 0.72, 0.16, 0.72, 6, t * 0.5, [240, 82, 22], true, false);
      addBox(0, 0.22, 0.3, 1.48, 0.22, 0.24, 0.45, [118, 66, 36], false);
      addBox(0, 0.24, 0.3, 1.48, 0.22, 0.24, -0.58, [104, 56, 30], false);
      addBox(0.06, 0.28, 0.26, 1.26, 0.18, 0.20, 1.45, [92, 48, 26], false);

      const fHue = (22 + t * 85 * intensity) % 360;
      const flameOuter = dawn > 0.65 ? [255, 138, 36] : hslRgb(fHue, 0.96, 0.55);
      const flameMid = hslRgb((fHue + 38) % 360, 0.96, 0.64);
      const fStretch = 1.0 + Math.sin(t * 11) * 0.22;
      addCone(0, 0.22, 0.3, 0.54, 1.48 * fStretch, 5, t * 2.2, flameOuter, true);
      addCone(0.16, 0.24, 0.38, 0.36, 1.18 * (1.18 - fStretch * 0.18), 5, -t * 3.0, flameMid, true);
      addCone(-0.14, 0.24, 0.22, 0.30, 1.06 * fStretch, 5, t * 3.5, [255, 248, 168], true);

      // Levitating wobbling Billy-Tea Tin Kettle whistling rainbow steam rings over the fire!
      {
        const ky = 1.85 + Math.sin(t * 5.2) * 0.18 + intensity * 0.28;
        const kwob = Math.sin(t * 13) * 0.24;
        addPrism(Math.sin(t * 7) * 0.08, ky, 0.3, 0.28, 0.25, 0.46, 6, t * 1.6 + kwob, [178, 192, 206], false, true);
        addPrism(Math.sin(t * 7) * 0.08, ky + 0.46, 0.3, 0.26, 0.10, 0.10, 6, t * 1.6, [255, 214, 72], true, true);
        // Glowing rainbow steam rings rising out of the whistling kettle!
        for (let sr = 0; sr < 2; sr++) {
          const cyc = (t * 0.55 + sr * 0.5) % 1;
          addHaloRing(0, ky + 0.65 + cyc * 2.2, 0.3, 0.22 + cyc * 0.65, 6, t * 2.4 + sr, hslRgb((t * 140 + sr * 180) % 360, 0.95, 0.70));
        }
      }

      // Rising 3D glowing campfire embers drifting up into the starry sky!
      for (let i = 0; i < this.floatingEmbers.length; i++) {
        const em = this.floatingEmbers[i];
        const cycle = (t * em.speed + em.phase) % 1;
        const ey = 0.5 + cycle * 4.2;
        const ea = em.ang + t * 1.4 + cycle * 2.8;
        const er = em.rad + cycle * 0.65;
        const eCol = i % 3 === 0 ? [255, 232, 110] : hslRgb((fHue + i * 28) % 360, 0.95, 0.65);
        addBox(Math.cos(ea) * er, ey, 0.3 + Math.sin(ea) * er, 0.08, 0.08, 0.08, t * 3, eCol, true);
      }

      // ---- 2C. WONDER 0: BILLY THE KOALA (Neon Shades, Party Hat & Reverse Rainbow Tea Waterfall!) ----
      {
        const v = this.visions[0];
        const react = Math.max(v.lockProgress, v.awakenAnim);
        addBox(-2.05, 0.30, 1.75, 1.65, 0.52, 0.58, 0.45, [112, 66, 36], false);
        const bx = v.x;
        const by = 0.92 + react * 1.25 + Math.sin(t * 2.8) * (0.04 + react * 0.22);
        const bz = v.z;
        const bRot = -0.45 + (v.spotted ? t * 1.35 : react * 0.55);
        const cB = Math.cos(bRot), sB = Math.sin(bRot);
        const kPt = (lx, ly, lz) => [bx + lx * cB - lz * sB, by + ly, bz + lx * sB + lz * cB];

        addDome(bx, by, bz, 0.52, 0.58, 0.46, 6, bRot, [142, 150, 162], false, true);
        const belly = kPt(0, -0.02, -0.34);
        addDome(belly[0], belly[1], belly[2], 0.32, 0.38, 0.18, 5, bRot, [224, 224, 214], false, true);
        const head = kPt(0, 0.72, 0.02);
        addDome(head[0], head[1], head[2], 0.46, 0.42, 0.42, 6, bRot, [158, 166, 178], false, true);
        // Tiny jaunty glowing party hat atop Billy's head!
        const hat = kPt(0.05, 1.10, 0.02);
        addCone(hat[0], hat[1], hat[2], 0.22, 0.48, 5, t * 2.5, hslRgb((52 + t * 120) % 360, 0.96, 0.60), true);
        // Iconic big fluffy Koala ears
        const lEar = kPt(-0.44, 0.92, 0.0), rEar = kPt(0.44, 0.92, 0.0);
        addDome(lEar[0], lEar[1], lEar[2], 0.24, 0.25, 0.14, 5, bRot, [128, 134, 148], false, true);
        addDome(rEar[0], rEar[1], rEar[2], 0.24, 0.25, 0.14, 5, bRot, [128, 134, 148], false, true);
        const lIn = kPt(-0.42, 0.91, -0.09), rIn = kPt(0.42, 0.91, -0.09);
        addDome(lIn[0], lIn[1], lIn[2], 0.13, 0.14, 0.07, 4, bRot, [216, 172, 180], false, true);
        addDome(rIn[0], rIn[1], rIn[2], 0.13, 0.14, 0.07, 4, bRot, [216, 172, 180], false, true);
        // Iconic black Koala nose + GROOVY NEON SHUTTER SHADES!
        const nose = kPt(0, 0.68, -0.40);
        addDome(nose[0], nose[1], nose[2], 0.11, 0.17, 0.10, 5, bRot, [32, 28, 36], false, true);
        const shadeCol = hslRgb((310 + t * 160) % 360, 0.98, 0.62);
        const lGlass = kPt(-0.18, 0.80, -0.39), rGlass = kPt(0.18, 0.80, -0.39), bridge = kPt(0, 0.82, -0.40);
        addBox(lGlass[0], lGlass[1], lGlass[2], 0.22, 0.12, 0.07, bRot, shadeCol, true);
        addBox(rGlass[0], rGlass[1], rGlass[2], 0.22, 0.12, 0.07, bRot, shadeCol, true);
        addBox(bridge[0], bridge[1], bridge[2], 0.14, 0.05, 0.06, bRot, [255, 255, 255], true);
        // Arms + Tin Billy-Tea Mug pouring an UPWARD RAINBOW WATERFALL when awakened!
        const lArm = kPt(-0.46, 0.14 + react * 0.34, -0.22), rArm = kPt(0.46, 0.14 + react * 0.34, -0.22);
        addDome(lArm[0], lArm[1], lArm[2], 0.16, 0.24, 0.16, 5, bRot, [136, 144, 156], false, true);
        addDome(rArm[0], rArm[1], rArm[2], 0.16, 0.24, 0.16, 5, bRot, [136, 144, 156], false, true);
        const mug = kPt(0.44, 0.22 + react * 0.34, -0.42);
        addPrism(mug[0], mug[1] - 0.12, mug[2], 0.12, 0.12, 0.24, 6, bRot, [224, 212, 186], false, true);
        if (react > 0.15) {
          // Reverse-gravity rainbow billy-tea droplets streaming UPWARD out of Billy's mug!
          for (let dr = 0; dr < 6; dr++) {
            const cyc = (t * 1.4 + dr / 6) % 1;
            addBox(
              mug[0] + Math.sin(t * 5 + dr) * 0.12,
              mug[1] + 0.16 + cyc * 1.9 * react,
              mug[2] + Math.cos(t * 5 + dr) * 0.12,
              0.11, 0.11, 0.11, t * 4,
              hslRgb((dr * 60 + t * 180) % 360, 0.96, 0.66),
              true
            );
          }
          addHaloRing(bx, by - 0.42, bz, 0.78 + react * 0.24, 8, t * 2.2, [255, 224, 102]);
        }
      }

      // ---- 2D. WONDER 1: PADDY THE PLATYPUS (Slouch Hat, Helicopter Tail & Rainbow Didgeridoo!) ----
      {
        const v = this.visions[1];
        const react = Math.max(v.lockProgress, v.awakenAnim);
        addBox(2.15, 0.30, 1.75, 1.65, 0.52, 0.58, -0.45, [112, 66, 36], false);
        const px = v.x;
        const py = 0.84 + react * 1.15 + Math.sin(t * 3.1 + 1) * (0.04 + react * 0.20);
        const pz = v.z;
        const pRot = 0.52 + (v.spotted ? Math.cos(t * 2.4) * 0.65 : -react * 0.45);
        const cP = Math.cos(pRot), sP = Math.sin(pRot);
        const pPt = (lx, ly, lz) => [px + lx * cP - lz * sP, py + ly, pz + lx * sP + lz * cP];

        addDome(px, py, pz, 0.52, 0.42, 0.62, 6, pRot, [126, 76, 42], false, true);
        const pHead = pPt(0, 0.44, -0.26);
        addDome(pHead[0], pHead[1], pHead[2], 0.38, 0.32, 0.40, 6, pRot, [142, 88, 50], false, true);
        // Spinning Golden Outback Bush Slouch Hat atop Paddy!
        const hatPos = pPt(0, 0.76, -0.26);
        const hatSpin = pRot + react * t * 4.5;
        addPrism(hatPos[0], hatPos[1] - 0.03, hatPos[2], 0.48, 0.46, 0.06, 7, hatSpin, [196, 146, 62], false, true);
        addDome(hatPos[0], hatPos[1] + 0.02, hatPos[2], 0.28, 0.24, 0.28, 6, hatSpin, [174, 124, 48], false, false);
        // Wide flat golden duck-bill + glowing low-poly Didgeridoo!
        const bill = pPt(0, 0.34, -0.76);
        addDome(bill[0], bill[1], bill[2], 0.28, 0.10, 0.38, 6, pRot, [238, 178, 52], false, true);
        const didg = pPt(-0.18, 0.22, -1.18);
        addBox(didg[0], didg[1], didg[2], 0.14, 0.14, 0.92, pRot + 0.18, [164, 92, 42], false);
        if (react > 0.15) {
          // Neon psychedelic sound bubbles puffing out of Paddy's Didgeridoo!
          for (let nb = 0; nb < 5; nb++) {
            const cyc = (t * 1.15 + nb * 0.2) % 1;
            const bPos = pPt(-0.26 + Math.sin(t * 6 + nb) * 0.22, 0.28 + cyc * 1.35, -1.65 - cyc * 0.95);
            addDome(bPos[0], bPos[1], bPos[2], 0.12 + cyc * 0.08, 0.12 + cyc * 0.08, 0.12 + cyc * 0.08, 4, t, hslRgb((180 + nb * 65 + t * 150) % 360, 0.96, 0.66), true, true);
          }
        }
        // Flat broad beaver tail — spins like a HELICOPTER ROTOR when awakened!
        const tail = pPt(0, -0.06, 0.78);
        const tailSpin = pRot + (react > 0.2 ? t * 18 * react : 0);
        addDome(tail[0], tail[1], tail[2], 0.30, 0.08, 0.50, 6, tailSpin, [88, 54, 32], false, true);
        const lPaw = pPt(-0.36, -0.26, -0.30), rPaw = pPt(0.36, -0.26, -0.30);
        addBox(lPaw[0], lPaw[1], lPaw[2], 0.22, 0.08, 0.24, pRot, [218, 158, 48], false);
        addBox(rPaw[0], rPaw[1], rPaw[2], 0.22, 0.08, 0.24, pRot, [218, 158, 48], false);
        const eyeCol = react > 0.2 ? [110, 248, 255] : [22, 20, 26];
        const lEye = pPt(-0.18, 0.52, -0.54), rEye = pPt(0.18, 0.52, -0.54);
        addBox(lEye[0], lEye[1], lEye[2], 0.09, 0.09, 0.07, pRot, eyeCol, react > 0.2);
        addBox(rEye[0], rEye[1], rEye[2], 0.09, 0.09, 0.07, pRot, eyeCol, react > 0.2);

        if (react > 0.08) {
          addHaloRing(px, py - 0.32, pz, 0.85 + react * 0.24, 8, -t * 2.4, [110, 248, 255]);
        }
      }

      // ---- 2E. 360° RING OF SCULPTED EUCALYPTUS TREES, WOBBLY ROAD SIGN & TINY GLOWING SHROOMS ----
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.32;
        const dist = 8.6 + (i % 2) * 1.4;
        const tx = Math.sin(a) * dist;
        const tz = Math.cos(a) * dist - 1.4;
        const sway = Math.sin(t * 1.5 + i) * 0.28 * intensity;
        const tHue = (138 + i * 16 + t * 14 * intensity) % 360;
        addPrism(tx, 0, tz, 0.44, 0.26, 4.0, 5, a, [132, 108, 86], false, false);
        addDome(tx + sway, 4.1, tz, 1.95, 1.35, 1.95, 6, t * 0.15 + i, hslRgb(tHue, 0.46, 0.30), false, false);
        addDome(tx + sway * 1.3 + 0.5, 5.2, tz - 0.3, 1.4, 1.05, 1.4, 5, -t * 0.2 + i, hslRgb((tHue + 22) % 360, 0.52, 0.36), false, false);
        if (i % 2 === 0) {
          const mx = Math.sin(a + 0.22) * 5.2;
          const mz = Math.cos(a + 0.22) * 5.2 - 1.4;
          const mHue = (t * 65 + i * 55) % 360;
          addPrism(mx, 0, mz, 0.12, 0.08, 0.48, 5, 0, [242, 232, 212], false, false);
          addDome(mx, 0.44, mz, 0.44, 0.28, 0.44, 6, t * 0.6 + i, hslRgb(mHue, 0.9, 0.56), true, false);
        }
      }

      // Wobbly Rubber-Jelly Yellow Outback "CAUTION" Diamond Sign melting beside the clearing!
      {
        const sx = 4.5, sz = 2.4;
        const bend = Math.sin(t * 2.6) * 0.28 * (0.5 + intensity * 0.7);
        addPrism(sx, 0, sz, 0.08, 0.07, 1.85, 4, 0, [138, 128, 120], false, false);
        // Yellow diamond plaque wobbling like jelly!
        addBox(sx + bend, 1.95 + Math.cos(t * 3.1) * 0.08, sz, 0.92, 0.92, 0.10, -0.55 + Math.sin(t * 2.0) * 0.25, [255, 212, 32], true);
        addBox(sx + bend - 0.04, 1.95 + Math.cos(t * 3.1) * 0.08, sz - 0.07, 0.32, 0.44, 0.06, -0.55 + Math.sin(t * 2.0) * 0.25, [32, 24, 18], false);
      }

      // ---- 2F. WONDER 2: 5 DISCO-RAVE DROP BEARS + SPINNING TOAST ALTAR + N64 DISCO BALL! (Behind-Left) ----
      {
        const v = this.visions[2];
        const react = Math.max(v.lockProgress, v.awakenAnim);
        // Glowing shroom altar + tiny spinning Golden Vegemite Toast offering!
        addPrism(v.x, 0, v.z, 0.32, 0.24, 0.95, 6, 0, [244, 234, 216], false, false);
        addDome(v.x, 0.92, v.z, 1.05, 0.58, 1.05, 7, t * 0.8, hslRgb((315 + t * 50) % 360, 0.92, 0.58), true, false);
        // Floating Vegemite Toast offering over the altar!
        const toastY = 1.85 + Math.sin(t * 4.2) * 0.16;
        addBox(v.x, toastY, v.z, 0.64, 0.68, 0.12, t * 2.4, [218, 166, 84], false);
        addBox(v.x, toastY, v.z, 0.50, 0.52, 0.15, t * 2.4, [48, 22, 10], false);

        // Faceted Spinning 3D N64 DISCO BALL dropping from the sky when awakened!
        if (react > 0.12) {
          const discoY = 4.6 - react * 1.2 + Math.sin(t * 3) * 0.12;
          addPrism(v.x, discoY + 0.55, v.z, 0.04, 0.04, 2.5, 4, 0, [220, 230, 255], true, false);
          addDome(v.x, discoY, v.z, 0.56, 0.56, 0.56, 7, t * 3.8, hslRgb((t * 210) % 360, 0.55, 0.82), true, true);
          // Orbiting rainbow disco spotlight sparkles!
          for (let sp = 0; sp < 6; sp++) {
            const sa = t * 2.8 + (sp / 6) * Math.PI * 2;
            addBox(v.x + Math.cos(sa) * 1.9, discoY - 1.2 + Math.sin(t * 4 + sp) * 0.5, v.z + Math.sin(sa) * 1.9, 0.16, 0.16, 0.16, t * 5, hslRgb((sp * 60 + t * 220) % 360, 0.98, 0.68), true);
          }
        }

        for (let b = 0; b < 5; b++) {
          const a = t * (1.5 - react * 0.55) + (b / 5) * Math.PI * 2;
          const dx = v.x + Math.cos(a) * 2.05;
          const dz = v.z + Math.sin(a) * 2.05;
          const hop = Math.abs(Math.sin(t * 5.2 + b * 1.2)) * (0.55 + react * 0.45);
          const faceRot = react > 0.25 ? Math.atan2(cam.x - dx, cam.z - dz) : -a + Math.PI * 0.5;
          const cb = Math.cos(faceRot), sb = Math.sin(faceRot);
          const bPt = (lx, ly, lz) => [dx + lx * cb - lz * sb, 0.68 + hop + ly, dz + lx * sb + lz * cb];
          const bCol = hslRgb((b * 48 + 20 + t * 55 * react) % 360, 0.55 + react * 0.35, 0.44);

          addDome(dx, 0.68 + hop, dz, 0.42, 0.48, 0.36, 5, faceRot, bCol, false, true);
          const bh = bPt(0, 0.62, 0);
          addDome(bh[0], bh[1], bh[2], 0.36, 0.34, 0.34, 5, faceRot, bCol, false, true);
          // Lead Drop Bear wears a cheeky tiny crooked golden paper crown!
          if (b === 0) {
            const cr = bPt(0.04, 0.98, 0);
            addPrism(cr[0], cr[1], cr[2], 0.22, 0.26, 0.24, 5, faceRot + t, [255, 214, 42], true, true);
          }
          const le = bPt(-0.30, 0.84, 0), re = bPt(0.30, 0.84, 0);
          addDome(le[0], le[1], le[2], 0.14, 0.14, 0.10, 4, faceRot, bCol, false, true);
          addDome(re[0], re[1], re[2], 0.14, 0.14, 0.10, 4, faceRot, bCol, false, true);
          const ley = bPt(-0.13, 0.68, 0.30), rey = bPt(0.13, 0.68, 0.30);
          addBox(ley[0], ley[1], ley[2], 0.08, 0.08, 0.06, faceRot, [255, 66, 66], true);
          addBox(rey[0], rey[1], rey[2], 0.08, 0.08, 0.06, faceRot, [255, 66, 66], true);
          // Synchronized Disco-Rave waving arms!
          const wave = Math.sin(t * 8 + b) * 0.28 + react * 0.42;
          const la = bPt(-0.44, 0.25 + wave, 0.08), ra = bPt(0.44, 0.25 - wave + react * 0.32, 0.08);
          addBox(la[0], la[1], la[2], 0.14, 0.36, 0.14, faceRot, bCol, false);
          addBox(ra[0], ra[1], ra[2], 0.14, 0.36, 0.14, faceRot, bCol, false);
        }
        if (react > 0.12) {
          addHaloRing(v.x, 1.9 + react * 1.1, v.z, 1.2, 8, t * 2.5, [255, 218, 66]);
        }
      }

      // ---- 2G. WONDER 3: THE GREAT 64-BIT VEGEMITE JAR + 3 ORBITING BUTTERED TOAST MOONS! ----
      {
        const v = this.visions[3];
        const react = Math.max(v.lockProgress, v.awakenAnim);
        const jy = v.y - react * 1.2 + Math.sin(t * 1.6) * 0.42;
        const jRot = t * (0.95 + react * 0.9);
        addPrism(v.x, jy - 1.4, v.z, 1.35, 1.38, 2.55, 8, jRot, [52, 26, 12], false, true);
        addPrism(v.x, jy - 0.72, v.z, 1.42, 1.42, 1.28, 8, jRot, [255, 214, 38], true, false);
        const rF = [v.x + Math.sin(jRot) * 1.46, jy - 0.08, v.z + Math.cos(jRot) * 1.46];
        const rB = [v.x - Math.sin(jRot) * 1.46, jy - 0.08, v.z - Math.cos(jRot) * 1.46];
        addBox(rF[0], rF[1], rF[2], 1.12, 0.64, 0.12, -jRot, [224, 38, 34], true);
        addBox(rB[0], rB[1], rB[2], 1.12, 0.64, 0.12, -jRot, [224, 38, 34], true);
        addPrism(v.x, jy + 1.15, v.z, 1.32, 1.05, 0.32, 8, jRot, [64, 34, 16], false, true);
        addPrism(v.x, jy + 1.45, v.z, 1.12, 1.12, 0.56, 8, jRot, [255, 224, 58], true, true);
        // 3 Orbiting 3D Slices of Buttered Vegemite Toast revolving like sacred moons!
        for (let sl = 0; sl < 3; sl++) {
          const sa = t * 1.25 + (sl / 3) * Math.PI * 2;
          const tx = v.x + Math.cos(sa) * 3.1;
          const tz = v.z + Math.sin(sa) * 3.1;
          const ty = jy + Math.sin(t * 2.4 + sl * 2) * 0.65;
          addBox(tx, ty, tz, 0.88, 0.92, 0.14, -sa + t, [222, 174, 92], false);
          addBox(tx, ty, tz, 0.66, 0.68, 0.18, -sa + t, [56, 26, 12], false);
        }
        // Radiant Golden Halo Ring (Gum Star #2!)
        addHaloRing(v.x, jy - 0.1, v.z, 2.35 + react * 0.4, 10, -t * 1.8, [255, 232, 118]);
      }

      // ---- 2H. WONDER 4: GOOGLY-EYED GIANT RAINBOW SHROOM + JUMPING BABY SHROOMS + SMOKE RINGS! ----
      {
        const v = this.visions[4];
        const react = Math.max(v.lockProgress, v.awakenAnim);
        const cluster = [
          { ox: 0, oz: 0, sh: 3.1, cr: 2.15, ch: 1.28, hueOff: 0, isBig: true },
          { ox: -1.65, oz: 1.15, sh: 1.9, cr: 1.25, ch: 0.78, hueOff: 110, isBig: false },
          { ox: 1.55, oz: 0.95, sh: 1.55, cr: 1.05, ch: 0.68, hueOff: 220, isBig: false }
        ];
        for (let m = 0; m < cluster.length; m++) {
          const cm = cluster[m];
          const mx = v.x + cm.ox, mz = v.z + cm.oz;
          // Baby shrooms do hilarious jumping jacks when awakened!
          const babyHop = !cm.isBig ? Math.abs(Math.sin(t * 6.5 + m * 2.1)) * (0.25 + react * 0.75) : 0;
          const pulseS = 1 + Math.sin(t * 2.4 + m) * (0.04 + react * 0.08);
          const capCol = hslRgb((t * 68 + cm.hueOff) % 360, 0.92, 0.54 + react * 0.08);
          addPrism(mx, babyHop, mz, cm.cr * 0.24, cm.cr * 0.18, cm.sh, 6, m, [244, 234, 218], false, false);
          addDome(mx, babyHop + cm.sh - 0.18, mz, cm.cr * pulseS, cm.ch * pulseS, cm.cr * pulseS, 7, t * 0.35 + m, capCol, true, false);
          for (let sp = 0; sp < 4; sp++) {
            const sa = t * 0.35 + m + (sp / 4) * Math.PI * 2;
            const sr = cm.cr * 0.62 * pulseS;
            addDome(mx + Math.cos(sa) * sr, babyHop + cm.sh + cm.ch * 0.36 * pulseS, mz + Math.sin(sa) * sr, 0.22, 0.14, 0.22, 4, sa, [255, 252, 232], true, false);
          }
          // HUGE GOOGLY EYES & CHILL GRIN on the Giant Shroom stem staring right back at you!
          if (cm.isBig) {
            const faceAng = Math.atan2(cam.x - mx, cam.z - mz);
            const cf = Math.cos(faceAng), sf = Math.sin(faceAng);
            const fPt = (lx, ly, lz) => [mx + lx * cf - lz * sf, ly, mz + lx * sf + lz * cf];
            const blink = Math.sin(t * 1.9) > -0.92 ? 1 : 0.2;
            const lE = fPt(-0.24, 2.05, 0.52), rE = fPt(0.24, 2.05, 0.52);
            const lP = fPt(-0.22 + Math.sin(t * 3) * 0.04, 2.05, 0.64), rP = fPt(0.22 + Math.sin(t * 3) * 0.04, 2.05, 0.64);
            addDome(lE[0], lE[1], lE[2], 0.20, 0.22 * blink, 0.16, 5, faceAng, [255, 255, 255], true, true);
            addDome(rE[0], rE[1], rE[2], 0.20, 0.22 * blink, 0.16, 5, faceAng, [255, 255, 255], true, true);
            if (blink > 0.5) {
              addBox(lP[0], lP[1], lP[2], 0.10, 0.10, 0.08, faceAng, [18, 12, 24], false);
              addBox(rP[0], rP[1], rP[2], 0.10, 0.10, 0.08, faceAng, [18, 12, 24], false);
            }
            const grin = fPt(0, 1.62, 0.54);
            addBox(grin[0], grin[1], grin[2], 0.42, 0.11 + react * 0.08, 0.10, faceAng, [68, 22, 54], false);
            // Puffing glowing rainbow smoke rings rising from the giant cap!
            for (let rg = 0; rg < 2; rg++) {
              const cyc = (t * 0.45 + rg * 0.5) % 1;
              addHaloRing(mx, cm.sh + cm.ch + 0.3 + cyc * 2.8, mz, 0.65 + cyc * 1.4, 8, t * 1.5 + rg, hslRgb((t * 110 + rg * 180) % 360, 0.96, 0.68));
            }
          }
        }
        for (let i = 0; i < this.spores.length; i++) {
          const sp = this.spores[i];
          const cyc = (t * sp.speed + sp.phase) % 1;
          const sy = 1.6 + cyc * (3.6 + react * 2.8);
          const sx = v.x + sp.ox * 3.8 + Math.sin(t * 1.8 + i) * 0.35;
          const sz = v.z + sp.oz * 3.8 + Math.cos(t * 1.6 + i) * 0.35;
          addBox(sx, sy, sz, 0.11, 0.11, 0.11, t * 2, hslRgb((i * 42 + t * 120) % 360, 0.95, 0.72), true);
        }
      }

      // ---- 2H2. ABSURD COSMIC BACKGROUND DETAILS: OUTBACK UFO + GROOVY SUNGLASSES MOON + SPIRIT EAGLE! ----
      if (sunriseAlpha < 0.7) {
        // 1. Low-Poly N64 Outback UFO lazily cruising the starry sky with a tiny Drop Bear pilot!
        const ufoAng = t * 0.34;
        const ux = Math.sin(ufoAng) * 10.8;
        const uz = Math.cos(ufoAng) * 10.8 - 1.5;
        const uy = 6.2 + Math.sin(t * 2.1) * 0.65;
        addDome(ux, uy, uz, 1.55, 0.34, 1.55, 8, t * 2.2, [166, 178, 198], false, true);
        addDome(ux, uy + 0.25, uz, 0.76, 0.56, 0.76, 6, t * 1.2, [108, 255, 168], true, false);
        // Spinning UFO neon rim lights!
        for (let rl = 0; rl < 6; rl++) {
          const ra = t * 4.2 + (rl / 6) * Math.PI * 2;
          addBox(ux + Math.cos(ra) * 1.48, uy, uz + Math.sin(ra) * 1.48, 0.22, 0.14, 0.22, -ra, hslRgb((rl * 60 + t * 220) % 360, 0.98, 0.65), true);
        }
        // Occasional neon green UFO abduction beam scanning below!
        if (Math.sin(t * 1.1) > 0.35) {
          addCone(ux, uy - 3.6, uz, 1.35, 3.4, 6, t * 1.5, [92, 255, 148], true);
        }

        // 2. Massive Groovy Psychedelic Moon wearing Sunglasses high in the rear sky!
        const mx = -2.2, my = 8.4, mz = -14.5;
        addDome(mx, my, mz, 2.35, 2.35, 1.6, 8, 0, hslRgb((48 + Math.sin(t * 0.6) * 24) % 360, 0.85, 0.74), true, true);
        // Chunky cool dark sunglasses on the Moon!
        addBox(mx - 0.78, my + 0.35, mz + 1.55, 0.92, 0.52, 0.16, 0, [22, 18, 34], false);
        addBox(mx + 0.78, my + 0.35, mz + 1.55, 0.92, 0.52, 0.16, 0, [22, 18, 34], false);
        addBox(mx, my + 0.45, mz + 1.58, 0.65, 0.16, 0.14, 0, [22, 18, 34], false);
        addBox(mx, my - 0.65, mz + 1.55, 1.10, 0.22, 0.14, 0, [48, 26, 22], false);

        // 3. Cosmic Golden Spirit Eagle gliding lazily in a high halo circle!
        const ea = -t * 0.48 + 1.4;
        const ex = Math.sin(ea) * 8.2, ez = Math.cos(ea) * 8.2 - 1.2, ey = 7.2 + Math.sin(t * 2.5) * 0.4;
        const flap = Math.sin(t * 6.5) * 0.35;
        const eCol = [255, 212, 86];
        addBox(ex, ey, ez, 0.42, 0.24, 1.15, ea + Math.PI * 0.5, eCol, true);
        addBox(ex + Math.cos(ea) * 0.95, ey + flap, ez - Math.sin(ea) * 0.95, 1.55, 0.10, 0.52, ea + Math.PI * 0.5, eCol, true);
        addBox(ex - Math.cos(ea) * 0.95, ey + flap, ez + Math.sin(ea) * 0.95, 1.55, 0.10, 0.52, ea + Math.PI * 0.5, eCol, true);
      }

      // ---- 2I. SUBTLE DIEGETIC GOLDEN FIREFLY RIBBON (gently drifts toward nearest unawakened wonder!) ----
      if (sunriseAlpha <= 0) {
        let guideTarget = null;
        let bestDistAng = 999;
        for (let i = 0; i < this.visions.length; i++) {
          const v = this.visions[i];
          if (v.spotted) continue;
          const ang = this._getVisionLookAngles(v);
          const d = Math.hypot(this._wrapAngle(ang.yaw - cam.yaw), ang.pitch - cam.pitch);
          if (d < bestDistAng) {
            bestDistAng = d;
            guideTarget = v;
          }
        }
        if (guideTarget) {
          for (let f = 0; f < 5; f++) {
            const frac = ((t * 0.32 + f * 0.2) % 1);
            const fx = guideTarget.x * frac + Math.sin(t * 3.5 + f * 1.7) * 0.28;
            const fy = 0.8 + (guideTarget.y - 0.8) * frac + Math.sin(frac * Math.PI) * 0.75;
            const fz = 0.3 + (guideTarget.z - 0.3) * frac + Math.cos(t * 3.1 + f) * 0.28;
            addBox(fx, fy, fz, 0.10, 0.10, 0.10, t * 4, [255, 240, 145], true);
          }
        }
      }

      // ---- 2J. RISING LOW-POLY N64 GOLDEN SUN DURING DAWN! ----
      if (sunriseAlpha > 0.01) {
        const sunY = -1.2 + sunriseAlpha * 6.8;
        addDome(0, sunY, 18.0, 3.2, 3.2, 1.8, 8, t * 0.4, [255, 232, 128], true, true);
      }

      // 3. Sort polygons back-to-front (Painter's Algorithm) & rasterize clean N64 faces!
      polys.sort((a, b) => b.z - a.z);
      ctx.lineWidth = 1.0;
      for (let i = 0; i < polys.length; i++) {
        const pl = polys[i];
        ctx.fillStyle = pl.fill;
        ctx.strokeStyle = pl.stroke;
        ctx.beginPath();
        ctx.moveTo(pl.scr[0][0], pl.scr[0][1]);
        for (let k = 1; k < pl.scr.length; k++) {
          ctx.lineTo(pl.scr[k][0], pl.scr[k][1]);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 4. Whisper-Subtle Warm Gaze Bloom & Soft CRT Feel (NO loud text, NO crosshair!)
      if (this.gazeIntensity > 0.04 && sunriseAlpha <= 0) {
        ctx.save();
        const gGrad = ctx.createRadialGradient(W * 0.5, H * 0.52, 40, W * 0.5, H * 0.52, W * 0.62);
        gGrad.addColorStop(0, `rgba(255, 242, 180, ${(this.gazeIntensity * 0.14).toFixed(3)})`);
        gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      for (let sy = 0; sy < H; sy += 4) {
        ctx.fillRect(0, sy, W, 1);
      }
      ctx.restore();

      // 5. Whisper-Faint Edge Chevrons ONLY if player hasn't looked around yet (vanishes immediately on look!)
      if (this.lookHintAlpha > 0.03 && sunriseAlpha <= 0) {
        const p = 0.55 + 0.45 * Math.sin(t * 4);
        ctx.save();
        ctx.globalAlpha = this.lookHintAlpha * 0.52 * p;
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Left chevron
        ctx.beginPath(); ctx.moveTo(34, H / 2 - 12); ctx.lineTo(22, H / 2); ctx.lineTo(34, H / 2 + 12); ctx.stroke();
        // Right chevron
        ctx.beginPath(); ctx.moveTo(W - 34, H / 2 - 12); ctx.lineTo(W - 22, H / 2); ctx.lineTo(W - 34, H / 2 + 12); ctx.stroke();
        // Up chevron
        ctx.beginPath(); ctx.moveTo(W / 2 - 12, 42); ctx.lineTo(W / 2, 30); ctx.lineTo(W / 2 + 12, 42); ctx.stroke();
        ctx.restore();
      }

      // 5b. Dreamy Floating Humorous Quip Bubble (pops briefly when a wonder awakens, then melts away!)
      if (this.tripCaption && this.tripCaptionTimer > 0 && sunriseAlpha < 0.75) {
        const capAlpha = Math.min(1, this.tripCaptionTimer * 1.6) * Math.max(0, 1 - sunriseAlpha * 1.5);
        const bobY = Math.sin(t * 4.2) * 4;
        const bx = 38;
        const by = 42 + bobY;
        const bw = W - 76;
        const bh = 62;
        ctx.save();
        ctx.globalAlpha = capAlpha;
        ctx.fillStyle = 'rgba(14, 8, 28, 0.84)';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.strokeStyle = this.tripCaption.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = this.tripCaption.accent;
        ctx.fillText(this.tripCaption.speaker, W / 2, by + 19);
        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#fff9eb';
        ctx.fillText(this.tripCaption.quip, W / 2, by + 42);
        ctx.restore();
      }

      // 6. Five Minimal Glowing Starlight Pips at Very Bottom Edge (zero text!)
      if (sunriseAlpha < 0.85) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - sunriseAlpha * 1.4);
        const startX = W / 2 - 44;
        const pipY = H - 22;
        for (let i = 0; i < this.visions.length; i++) {
          const lit = i < this.visionsSpotted;
          ctx.beginPath();
          ctx.arc(startX + i * 22, pipY, lit ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = lit ? '#ffd85c' : 'rgba(255, 255, 255, 0.25)';
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Pure Warm Golden Sunrise Wash Dissolving Seamlessly Back to Morning 2D (zero text!)
      if (sunriseAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 244, 198, ${Math.min(1, sunriseAlpha).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    /* =====================================================================
     * 2D BUSH CAMP RENDERER (Act 1 Sunset/Twilight & Act 4 Bright Morning!)
     * =================================================================== */
    _render2DBushCamp(ctx, isMorning) {
      const W = this.W;
      const H = this.H;
      const t = this.animTime;
      const assets = this.game.assets;
      const zoom = isMorning ? 0.84 : 1.0;
      const camX = Math.round(this.cameraX);
      const camY = isMorning ? Math.round(this.cameraY) : 0;

      // 1. Sky Backdrop (Act 1 Dusk/Twilight vs Act 4 Vertical Scrolling 16-Bit SNES Outback Cliff Panorama!)
      if (isMorning) {
        const altProg = Math.max(0, Math.min(1, (this.groundY - this.player.y) / (this.groundY - this.summitY)));
        const bgCliff = assets.get('storyBgCliff');
        if (bgCliff && bgCliff.naturalWidth > 0) {
          // Vertical parallax sweep from valley floor (bottom) -> red-rock arches (mid) -> clouds & Ghost Gum (top)!
          const srcW = bgCliff.naturalWidth;
          const srcH = Math.min(bgCliff.naturalHeight, Math.round(srcW * (H / W)));
          const maxSrcY = Math.max(0, bgCliff.naturalHeight - srcH);
          const srcY = Math.round(maxSrcY * (1 - altProg));
          ctx.drawImage(bgCliff, 0, srcY, srcW, srcH, 0, 0, W, H);
          // Subtle warm daylight veil so foreground ledges & hazards stay super readable!
          ctx.fillStyle = 'rgba(20, 32, 48, 0.14)';
          ctx.fillRect(0, 0, W, H);
        } else {
          const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
          skyGrad.addColorStop(0, altProg > 0.45 ? '#2b88d8' : '#4fa8e8');
          skyGrad.addColorStop(0.55, '#8dd8f8');
          skyGrad.addColorStop(1, '#fff0b8');
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, W, H);
        }
        // Gentle Golden Morning Sunbeams
        ctx.save();
        ctx.fillStyle = 'rgba(255, 246, 178, 0.14)';
        ctx.beginPath();
        ctx.moveTo(95, 0);
        ctx.lineTo(235, 0);
        ctx.lineTo(115, H);
        ctx.lineTo(-40, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Enchanting Deep-Indigo to Sunset-Amber Twilight Bush Glade!
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0a071d');
        g.addColorStop(0.36, '#1f123d');
        g.addColorStop(0.68, '#53224e');
        g.addColorStop(0.88, '#a64732');
        g.addColorStop(1, '#d16d36');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        // Twinkling 16-bit twilight stars & glowing Outback crescent moon
        for (let i = 0; i < 28; i++) {
          const sx = ((i * 73 + 29 - camX * 0.08) % (W + 40) + (W + 40)) % (W + 40) - 20;
          const sy = 18 + ((i * 47) % 210);
          const tw = 0.45 + 0.55 * Math.sin(t * (2.2 + (i % 4) * 0.6) + i * 1.7);
          ctx.fillStyle = i % 5 === 0 ? `rgba(255, 224, 150, ${tw.toFixed(2)})` : `rgba(218, 240, 255, ${tw.toFixed(2)})`;
          const sz = i % 6 === 0 ? 3 : 2;
          ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
        }
        const moonX = Math.round(458 - camX * 0.05);
        const moonY = 98;
        const mGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 64);
        mGlow.addColorStop(0, 'rgba(255, 240, 190, 0.36)');
        mGlow.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.fillStyle = mGlow;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#180f33';
        ctx.beginPath();
        ctx.arc(moonX + 7, moonY - 4, 15, 0, Math.PI * 2);
        ctx.fill();

        // Layered Eucalyptus Bushland Hollow silhouette blended into the twilight sky
        const bg = assets.get('storyBgHollow') || assets.get('bgDusk') || assets.get('storyBgRidge');
        if (bg && bg.naturalWidth > 0) {
          const aspect = bg.naturalWidth / Math.max(1, bg.naturalHeight);
          const drawW = Math.max(W + 90, H * aspect);
          const off = -(camX / Math.max(1, this.worldW - W)) * Math.max(0, drawW - W) * 0.72;
          ctx.save();
          ctx.globalAlpha = 0.56;
          ctx.drawImage(bg, Math.round(off), 0, Math.round(drawW), H);
          ctx.restore();
        }

        // Warm sunset-violet horizon mist veil so midground props & campfire glow pop
        const mist = ctx.createLinearGradient(0, H * 0.45, 0, H);
        mist.addColorStop(0, 'rgba(22, 12, 42, 0.14)');
        mist.addColorStop(0.68, 'rgba(54, 24, 52, 0.28)');
        mist.addColorStop(1, 'rgba(26, 14, 28, 0.46)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.save();
      ctx.scale(zoom, zoom);
      ctx.translate(-camX, -camY);

      // Drifting 16-bit Pixel-Art Sunlit Morning Clouds across the high cliff sky!
      if (isMorning) {
        for (let i = 0; i < this.morningClouds.length; i++) {
          const mc = this.morningClouds[i];
          const cx = Math.round(mc.x);
          const cy = Math.round(mc.y);
          const cw = Math.round(mc.w);
          ctx.fillStyle = 'rgba(186, 218, 245, 0.52)';
          ctx.fillRect(cx - cw * 0.45, cy, cw * 0.9, 18);
          ctx.fillStyle = 'rgba(255, 253, 244, 0.76)';
          ctx.fillRect(cx - cw * 0.40, cy - 8, cw * 0.8, 18);
          ctx.fillRect(cx - cw * 0.22, cy - 20, cw * 0.46, 16);
        }
      }

      // Midground Pale Ghost-Gum Trunks framing the Bush Camp Clearing & Draped Camp Fairy-Lights!
      if (this.campProps) {
        const gums = this.campProps.ghostGums;
        for (let i = 0; i < gums.length; i++) {
          const gg = gums[i];
          this._drawGhostGum(ctx, gg.x, this.groundY + 6, gg.w, gg.lean, isMorning);
        }
        // Draped Outback Camp Fairy-Light Garland slung between the clearing Ghost Gums!
        this._drawCampFairyLights(ctx, 746, 354, 1222, 348, t, isMorning);
      }

      // Ambient twilight fireflies (Act 1) or golden pollen motes (Act 4)
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        const fy = f.y + Math.sin(t * 2.2 + f.phase) * 14;
        const pulse = 0.52 + 0.48 * Math.sin(t * 3.8 + f.phase * 1.5);
        ctx.fillStyle = isMorning
          ? `rgba(255, 248, 180, ${(0.52 * pulse).toFixed(2)})`
          : `rgba(148, 255, 206, ${(0.85 * pulse).toFixed(2)})`;
        ctx.fillRect(Math.round(f.x), Math.round(fy), f.size, f.size);
        if (!isMorning && i % 3 === 0) {
          ctx.fillStyle = `rgba(148, 255, 206, ${(0.22 * pulse).toFixed(2)})`;
          ctx.fillRect(Math.round(f.x - 2), Math.round(fy - 2), f.size + 4, f.size + 4);
        }
      }

      // Stylised 16-Bit Tiled Australian Bush Ground Floor (seamlessly tiled Dusk & Morning pixel art!)
      const gTile = assets.get(isMorning ? 'campGroundMorning' : 'campGroundDusk');
      ctx.fillStyle = isMorning ? '#422814' : '#1b1121';
      ctx.fillRect(0, this.groundY + 12, this.worldW, 380);
      if (gTile && gTile.naturalWidth > 0) {
        const prevSmooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        const tileW = 128;
        const tileH = 96;
        for (let gx = 0; gx < this.worldW; gx += tileW) {
          ctx.drawImage(gTile, gx, this.groundY - 4, tileW, tileH);
        }
        // Subtle lower rock/earth bands beneath tile bottom so tall cameras stay textured
        ctx.fillStyle = isMorning ? '#331e0e' : '#140c1a';
        for (let gx = 16; gx < this.worldW; gx += 96) {
          ctx.fillRect(gx, this.groundY + 104, 42, 10);
          ctx.fillRect(gx + 52, this.groundY + 128, 30, 8);
        }
        ctx.imageSmoothingEnabled = prevSmooth;
      } else {
        ctx.fillStyle = isMorning ? '#4a311a' : '#261824';
        ctx.fillRect(0, this.groundY, this.worldW, 380);
        ctx.fillStyle = isMorning ? '#4f9c2c' : '#265c4a';
        ctx.fillRect(0, this.groundY, this.worldW, 18);
        ctx.fillStyle = isMorning ? '#84d448' : '#4ec496';
        ctx.fillRect(0, this.groundY, this.worldW, 6);
      }

      // Warm flickering firelight & lantern ground-reflection pools on the twilight grass!
      if (!isMorning) {
        const flick = 0.88 + Math.sin(t * 14) * 0.08 + Math.sin(t * 23) * 0.04;
        const firePool = ctx.createRadialGradient(this.campfireX, this.groundY + 14, 12, this.campfireX, this.groundY + 14, 215);
        firePool.addColorStop(0, `rgba(255, 196, 76, ${(0.34 * flick).toFixed(3)})`);
        firePool.addColorStop(0.5, `rgba(255, 108, 34, ${(0.14 * flick).toFixed(3)})`);
        firePool.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = firePool;
        ctx.fillRect(this.campfireX - 220, this.groundY - 12, 440, 88);
      }

      // TOWERING SUNLIT RED-SANDSTONE OUTBACK CLIFF WALL (visible in the distance & climbable in Act 4!)
      if (isMorning) {
        const cwX = this.cliffWallX;
        const cwTop = this.summitY;
        const cwH = this.groundY - cwTop + 260;
        ctx.fillStyle = '#5e2412';
        ctx.fillRect(cwX, cwTop, this.worldW - cwX + 180, cwH);
        ctx.fillStyle = '#993f1c';
        ctx.fillRect(cwX + 8, cwTop + 8, this.worldW - cwX + 170, cwH - 8);
        // Sculpted terracotta sandstone rock strata along the cliff wall!
        for (let sy = cwTop + 40; sy < this.groundY; sy += 78) {
          ctx.fillStyle = '#b85428';
          ctx.fillRect(cwX + 12, sy, 145, 22);
          ctx.fillStyle = '#732c14';
          ctx.fillRect(cwX + 4, sy + 28, 92, 12);
        }
        // Crisp sandstone cliff rim edge (wall-kick face!)
        ctx.fillStyle = '#d9763c';
        ctx.fillRect(cwX, cwTop, 10, this.groundY - cwTop);
        ctx.fillStyle = '#4f9c2c';
        ctx.fillRect(cwX - 4, cwTop, this.worldW - cwX + 180, 16);
        ctx.fillStyle = '#84d448';
        ctx.fillRect(cwX - 4, cwTop, this.worldW - cwX + 180, 6);

        // Base-of-Cliff Wooden Trailhead Sign (`CLIMB TO SUMMIT ▲`)
        ctx.fillStyle = '#472512';
        ctx.fillRect(1305, this.groundY - 102, 10, 102);
        const cbob = Math.sin(t * 5) * 3;
        ctx.fillStyle = '#18361c';
        ctx.fillRect(1235, this.groundY - 134 + cbob, 152, 34);
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 3;
        ctx.strokeRect(1235, this.groundY - 134 + cbob, 152, 34);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('CLIMB CLIFF ▲', 1311, this.groundY - 117 + cbob);

        // Sandstone Chimney Pillar Walls (Left <-> Right Wall-Kick Shafts!)
        for (let i = 0; i < this.cliffWalls.length; i++) {
          const cw = this.cliffWalls[i];
          ctx.fillStyle = '#471b0d';
          ctx.fillRect(cw.x - 2, cw.y - 2, cw.w + 4, cw.h + 4);
          ctx.fillStyle = '#9e411d';
          ctx.fillRect(cw.x, cw.y, cw.w, cw.h);
          for (let sy = cw.y + 24; sy < cw.y + cw.h - 14; sy += 52) {
            ctx.fillStyle = '#be592b';
            ctx.fillRect(cw.x + 4, sy, cw.w - 8, 14);
            ctx.fillStyle = '#732c14';
            ctx.fillRect(cw.x + 2, sy + 18, cw.w - 4, 8);
          }
          // Bright sandstone wall-kick edges on left & right faces + lush grassy crown!
          ctx.fillStyle = '#e68c48';
          ctx.fillRect(cw.x, cw.y, 5, cw.h);
          ctx.fillRect(cw.x + cw.w - 5, cw.y, 5, cw.h);
          ctx.fillStyle = '#4f9c2c';
          ctx.fillRect(cw.x - 2, cw.y, cw.w + 4, 10);
          ctx.fillStyle = '#8ae04a';
          ctx.fillRect(cw.x, cw.y, cw.w, 4);
        }

        // Rising Golden Morning Thermal Cliff Updraft Columns!
        for (let i = 0; i < this.cliffUpdrafts.length; i++) {
          const ud = this.cliffUpdrafts[i];
          const uGrad = ctx.createLinearGradient(0, ud.y + ud.h, 0, ud.y);
          uGrad.addColorStop(0, 'rgba(255, 240, 165, 0.34)');
          uGrad.addColorStop(0.55, 'rgba(175, 246, 255, 0.24)');
          uGrad.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
          ctx.fillStyle = uGrad;
          ctx.fillRect(ud.x, ud.y, ud.w, ud.h);
          // Animated rising wind streaks inside the thermal column!
          for (let s = 0; s < 6; s++) {
            const frac = (t * 0.95 + s * 0.167) % 1;
            const wy = Math.round(ud.y + ud.h - frac * ud.h);
            const wx = Math.round(ud.x + 14 + ((s * 29) % (ud.w - 28)) + Math.sin(t * 5 + s) * 6);
            ctx.fillStyle = s % 2 === 0 ? 'rgba(255, 248, 195, 0.78)' : 'rgba(180, 252, 255, 0.72)';
            ctx.fillRect(wx, wy, 4, 24);
          }
        }

        // Giant Swinging Outback Cliff Pendulums (with dotted swing-arc telegraphs!)
        for (let i = 0; i < this.cliffPendulums.length; i++) {
          const pd = this.cliffPendulums[i];
          ctx.save();
          // Subtle dotted swing-arc telegraph
          ctx.strokeStyle = 'rgba(255, 232, 148, 0.32)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([7, 9]);
          ctx.beginPath();
          ctx.arc(pd.pivotX, pd.pivotY, pd.length, Math.PI * 0.5 - pd.maxAngle, Math.PI * 0.5 + pd.maxAngle);
          ctx.stroke();
          ctx.setLineDash([]);
          // Heavy dark iron chain
          ctx.strokeStyle = '#241a16';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(pd.pivotX, pd.pivotY);
          ctx.lineTo(pd.headX, pd.headY);
          ctx.stroke();
          ctx.strokeStyle = '#8b7a6c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(pd.pivotX, pd.pivotY);
          ctx.lineTo(pd.headX, pd.headY);
          ctx.stroke();
          // Pivot anchor bolt
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(pd.pivotX - 9, pd.pivotY - 9, 18, 18);
          ctx.strokeStyle = '#1b1108';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(pd.pivotX - 9, pd.pivotY - 9, 18, 18);
          // Iron-banded terracotta Outback Wrecking-Boulder head!
          const bSpr = assets.get('runCanyonBoulder');
          if (bSpr) {
            ctx.drawImage(bSpr, Math.round(pd.headX - pd.radius - 4), Math.round(pd.headY - pd.radius - 4), (pd.radius + 4) * 2, (pd.radius + 4) * 2);
          } else {
            ctx.fillStyle = '#471b0d';
            ctx.beginPath();
            ctx.arc(pd.headX, pd.headY, pd.radius + 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#b85024';
            ctx.beginPath();
            ctx.arc(pd.headX, pd.headY, pd.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Telegraphed Falling Cliff Rockslide Chutes!
        for (let i = 0; i < this.cliffRockfalls.length; i++) {
          const rf = this.cliffRockfalls[i];
          if (rf.state === 'warn') {
            // Subtle danger column + trembling pebble shower + crisp ▼ indicator!
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 115, 65, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.moveTo(rf.x, rf.topY);
            ctx.lineTo(rf.x, rf.bottomY);
            ctx.stroke();
            ctx.setLineDash([]);
            for (let k = 0; k < 5; k++) {
              const py = rf.topY + ((t * 240 + k * 42) % 140);
              ctx.fillStyle = '#e08b4c';
              ctx.fillRect(Math.round(rf.x + Math.sin(k * 2.4 + t * 18) * 14), Math.round(py), 6, 6);
            }
            if (Math.floor(t * 12) % 2 === 0) {
              ctx.fillStyle = '#ff4b2b';
              ctx.font = '14px "PressStart2P", monospace';
              ctx.textAlign = 'center';
              ctx.fillText('▼', rf.x, Math.max(rf.topY + 24, this.cameraY + 72));
            }
            ctx.restore();
          } else if (rf.state === 'fall') {
            const bSpr = assets.get('runCanyonBoulder');
            ctx.save();
            ctx.translate(Math.round(rf.x), Math.round(rf.rockY));
            ctx.rotate(rf.rot);
            if (bSpr) {
              ctx.drawImage(bSpr, -26, -26, 52, 52);
            } else {
              ctx.fillStyle = '#5c2612';
              ctx.fillRect(-22, -22, 44, 44);
              ctx.fillStyle = '#b85428';
              ctx.fillRect(-18, -18, 36, 36);
            }
            ctx.restore();
          }
        }

        // Sunlit Climbing Cliff Vines!
        for (let i = 0; i < this.cliffVines.length; i++) {
          const cv = this.cliffVines[i];
          ctx.strokeStyle = '#1a3d18';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(cv.x, cv.topY);
          ctx.lineTo(cv.x, cv.bottomY);
          ctx.stroke();
          ctx.strokeStyle = '#52c442';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(cv.x, cv.topY);
          ctx.lineTo(cv.x, cv.bottomY);
          ctx.stroke();
          for (let ly = cv.topY + 22; ly < cv.bottomY - 12; ly += 32) {
            const side = Math.round(ly / 32) % 2 === 0 ? 1 : -1;
            ctx.fillStyle = '#7ef25a';
            ctx.fillRect(cv.x + side * 4, ly, 12 * side, 7);
          }
        }

        // Solid Stepped Sandstone Cliff Ledges, Mid-Cliff Checkpoint Flag & Summit Banner!
        for (let i = 0; i < this.cliffLedges.length; i++) {
          const l = this.cliffLedges[i];
          ctx.fillStyle = '#471b0d';
          ctx.fillRect(l.x - 2, l.y - 2, l.w + 4, l.h + 4);
          ctx.fillStyle = '#a84922';
          ctx.fillRect(l.x, l.y + 8, l.w, l.h - 8);
          ctx.fillStyle = '#4f9c2c';
          ctx.fillRect(l.x, l.y, l.w, 10);
          ctx.fillStyle = '#8ae04a';
          ctx.fillRect(l.x + 2, l.y, l.w - 4, 4);

          if (l.isCheckpoint) {
            const fxC = l.x + 42;
            ctx.fillStyle = '#3b1e0e';
            ctx.fillRect(fxC, l.y - 74, 6, 74);
            ctx.fillStyle = this.checkpointLevel >= l.isCheckpoint ? '#ffd22b' : '#c95c34';
            ctx.beginPath();
            ctx.moveTo(fxC + 6, l.y - 72);
            ctx.lineTo(fxC + 46, l.y - 58);
            ctx.lineTo(fxC + 6, l.y - 44);
            ctx.closePath();
            ctx.fill();
          }
          if (l.isSummit) {
            // Radiant Alpine Dawn Sunburst behind the Grand Summit Arch!
            const sx = l.x + l.w * 0.5;
            ctx.save();
            ctx.translate(sx, l.y - 95);
            for (let r = 0; r < 10; r++) {
              const ang = (r / 10) * Math.PI * 2 + t * 0.45;
              ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 224, 110, 0.20)' : 'rgba(130, 255, 210, 0.14)';
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(ang) * 210, Math.sin(ang) * 210);
              ctx.lineTo(Math.cos(ang + 0.14) * 210, Math.sin(ang + 0.14) * 210);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();

            // Glorious Summit Victory Arch Banner (`GRAND SUMMIT • 1-8 CITADEL ▶`)!
            ctx.fillStyle = '#472512';
            ctx.fillRect(sx - 68, l.y - 125, 10, 125);
            ctx.fillRect(sx + 58, l.y - 125, 10, 125);
            const sbob = Math.sin(t * 5) * 4;
            ctx.fillStyle = '#14321c';
            ctx.fillRect(sx - 86, l.y - 142 + sbob, 172, 44);
            ctx.strokeStyle = '#ffd22b';
            ctx.lineWidth = 3.5;
            ctx.strokeRect(sx - 86, l.y - 142 + sbob, 172, 44);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '9px "PressStart2P", monospace';
            ctx.fillStyle = '#ffd22b';
            ctx.fillText('GRAND SUMMIT!', sx, l.y - 128 + sbob);
            ctx.font = '7.5px "PressStart2P", monospace';
            ctx.fillStyle = '#a8ffe0';
            ctx.fillText('TO 1-8 CITADEL ▶', sx, l.y - 110 + sbob);
          }
        }

        // Soaring Golden Wedge-Tailed Eagle Escort circling high above the sunlit clouds!
        if (this.player.y < -1250 || this.completed) {
          const eSpr = assets.get(Math.floor(this.eagle.wingPhase) % 2 === 0 ? 'runEagle1' : 'runEagle2');
          ctx.save();
          ctx.translate(Math.round(this.eagle.x), Math.round(this.eagle.y));
          if (this.eagle.dir < 0) ctx.scale(-1, 1);
          if (eSpr) {
            ctx.drawImage(eSpr, -64, -46, 128, 92);
          } else {
            ctx.fillStyle = '#c98828';
            ctx.beginPath();
            ctx.ellipse(0, 0, 44, 16, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Cracked Sandstone Dash-Break Walls + Flying Debris!
        for (let i = 0; i < this.cliffDashGates.length; i++) {
          const dg = this.cliffDashGates[i];
          if (dg.broken) continue;
          const shX = dg.hitShake > 0 ? Math.sin(t * 65) * 4 : 0;
          const gx = Math.round(dg.x + shX);
          ctx.save();
          ctx.fillStyle = '#b54f2b';
          ctx.fillRect(gx, dg.y, dg.w, dg.h);
          ctx.fillStyle = '#e0824d';
          ctx.fillRect(gx + 3, dg.y + 4, 10, dg.h - 8);
          const pulse = 0.65 + 0.35 * Math.sin(t * 7);
          ctx.strokeStyle = `rgba(92, 214, 255, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(gx + 8, dg.y + 10);
          ctx.lineTo(gx + 24, dg.y + 38);
          ctx.lineTo(gx + 10, dg.y + 72);
          ctx.lineTo(gx + 24, dg.y + dg.h - 10);
          ctx.stroke();
          // Cyan double-chevron "DASH" emblem
          const cy = dg.y + dg.h * 0.5;
          const cx = gx + dg.w * 0.5;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx - 7, cy - 9); ctx.lineTo(cx + 2, cy); ctx.lineTo(cx - 7, cy + 9);
          ctx.moveTo(cx + 1, cy - 9); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 1, cy + 9);
          ctx.stroke();
          ctx.strokeStyle = '#2b1208';
          ctx.lineWidth = 3;
          ctx.strokeRect(gx, dg.y, dg.w, dg.h);
          ctx.restore();
        }
        for (let i = 0; i < this.dashDebris.length; i++) {
          const d = this.dashDebris[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, d.life * 2));
          ctx.translate(Math.round(d.x), Math.round(d.y));
          ctx.rotate(d.rot);
          ctx.fillStyle = d.color;
          ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
          ctx.strokeStyle = '#180d07';
          ctx.lineWidth = 2;
          ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size);
          ctx.restore();
        }

        // Glowing Mid-Air Outback Dash Boost Rings!
        for (let i = 0; i < this.cliffDashRings.length; i++) {
          const dr = this.cliffDashRings[i];
          const pulse = 1 + Math.sin(dr.pulse) * 0.07;
          ctx.save();
          ctx.translate(Math.round(dr.x), Math.round(dr.y));
          ctx.globalAlpha = dr.cooldown <= 0 ? 1.0 : 0.38;
          ctx.strokeStyle = 'rgba(92, 214, 255, 0.32)';
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.ellipse(0, 0, 16 * pulse, dr.r * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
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
          const dir = dr.dir || 1;
          const shift = (((t * 42) % 16) - 8) * dir;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(shift - 7 * dir, -9);
          ctx.lineTo(shift + 5 * dir, 0);
          ctx.lineTo(shift - 7 * dir, 9);
          ctx.stroke();
          ctx.restore();
        }

        // Crumbling Sandstone Crags
        for (let i = 0; i < this.cliffCrumbles.length; i++) {
          const cr = this.cliffCrumbles[i];
          if (cr.state === 'fallen' && cr.dropY > 180) continue;
          const shake = cr.state === 'shaking' ? Math.sin(t * 55) * 3.5 : 0;
          ctx.save();
          if (cr.state === 'fallen') ctx.globalAlpha = Math.max(0, 1 - cr.dropY / 160);
          ctx.fillStyle = '#3d190b';
          ctx.fillRect(Math.round(cr.x + shake - 2), Math.round(cr.y + cr.dropY - 2), cr.w + 4, cr.h + 4);
          ctx.fillStyle = cr.state === 'shaking' ? '#e87838' : '#c4632c';
          ctx.fillRect(Math.round(cr.x + shake), Math.round(cr.y + cr.dropY), cr.w, cr.h);
          ctx.fillStyle = '#f5be78';
          ctx.fillRect(Math.round(cr.x + shake + 3), Math.round(cr.y + cr.dropY), cr.w - 6, 5);
          ctx.restore();
        }

        // Moving Sandstone Shuttle Ledges
        for (let i = 0; i < this.cliffMoving.length; i++) {
          const mp = this.cliffMoving[i];
          ctx.fillStyle = '#24140a';
          ctx.fillRect(Math.round(mp.x - 2), mp.y - 2, mp.w + 4, mp.h + 4);
          ctx.fillStyle = '#7d4a26';
          ctx.fillRect(Math.round(mp.x), mp.y, mp.w, mp.h);
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(Math.round(mp.x + 6), mp.y + 3, mp.w - 12, 4);
        }

        // Bouncy Cliff Springs!
        const sprImg = assets.get('runSpringPad');
        for (let i = 0; i < this.cliffSprings.length; i++) {
          const sp = this.cliffSprings[i];
          const stretch = sp.anim > 0 ? 1 + Math.sin(sp.anim * 22) * 0.28 : 1;
          ctx.save();
          ctx.translate(Math.round(sp.x + sp.w / 2), Math.round(sp.y + sp.h));
          ctx.scale(2 - stretch, stretch);
          if (sprImg) {
            ctx.drawImage(sprImg, -sp.w / 2, -sp.h, sp.w, sp.h);
          } else {
            ctx.fillStyle = '#ff4b2b';
            ctx.fillRect(-sp.w / 2, -sp.h, sp.w, 12);
            ctx.fillStyle = '#ffd22b';
            ctx.fillRect(-16, -sp.h + 12, 32, sp.h - 12);
          }
          ctx.restore();
        }

        // Mid-Climb Vegemite Shields & Side-Spire Gum Star #3 (exact same pixel assets as Levels 1-6!)
        for (let i = 0; i < this.cliffShields.length; i++) {
          const sh = this.cliffShields[i];
          if (sh.collected) continue;
          const sy = Math.round(sh.y + Math.sin(t * 4.5 + i) * 5);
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
        if (!this.cliffStar3.collected) {
          const gx = this.cliffStar3.x;
          const gy = Math.round(this.cliffStar3.y + Math.sin(t * 4.5) * 6);
          this._drawPixelStar(ctx, gx, gy, 20, '#ffd22b', '#ff8c1a');
        }
        // Billy-Tea Path Bonus Gum Stars #1 & #2 (visible if not yet collected in the 3D trip!)
        for (let i = 0; i < this.cliffBonusStars.length; i++) {
          const bs = this.cliffBonusStars[i];
          if (this.starsCollected[bs.index]) continue;
          const bgy = Math.round(bs.y + Math.sin(t * 4.5 + i * 1.4) * 6);
          this._drawPixelStar(ctx, bs.x, bgy, 20, '#ffd22b', '#ff8c1a');
        }

        // Patrol Drop Bears guarding cliff ledges!
        const walkSpr = assets.getAnimFrame('runnerWalkBear', t, 8, 'runBearWalk1');
        for (let i = 0; i < this.cliffPatrols.length; i++) {
          const pb = this.cliffPatrols[i];
          if (pb.defeated) continue;
          ctx.save();
          ctx.translate(Math.round(pb.x), Math.round(pb.y - 36));
          if (pb.dir > 0) ctx.scale(-1, 1);
          if (walkSpr) ctx.drawImage(walkSpr, -38, -38, 76, 76);
          ctx.restore();
        }

        // Swooping Morning Winged Drop Bears!
        const flySpr = assets.getAnimFrame('runnerFlyBear', t, 10, 'runBearFly2');
        for (let i = 0; i < this.cliffGliders.length; i++) {
          const g = this.cliffGliders[i];
          if (g.defeated) continue;
          ctx.save();
          ctx.translate(Math.round(g.x), Math.round(g.y));
          if (g.dir > 0) ctx.scale(-1, 1);
          if (flySpr) ctx.drawImage(flySpr, -52, -38, 104, 76);
          ctx.restore();
        }
      }

      // Back-Layer Outback Bush Camp Props (Canvas Tent, Lantern Posts & Twilight Bush Ferns!)
      const prevSmoothCamp = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      const tentSpr = assets.get('campTent');
      if (tentSpr && tentSpr.naturalWidth > 0) {
        const tx = this.campfireX + 102;
        const ty = this.groundY - 128;
        if (!isMorning) {
          // Subtle warm golden glow spilling out from the Outback tent lantern!
          const tGlow = ctx.createRadialGradient(tx + 54, ty + 52, 6, tx + 54, ty + 52, 74);
          tGlow.addColorStop(0, 'rgba(255, 214, 102, 0.32)');
          tGlow.addColorStop(1, 'rgba(255, 160, 50, 0)');
          ctx.fillStyle = tGlow;
          ctx.beginPath();
          ctx.arc(tx + 54, ty + 52, 74, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.drawImage(tentSpr, tx, ty, 192, 134);
      }

      const lanternSpr = assets.get('campLanternPost');
      if (this.campProps && lanternSpr && lanternSpr.naturalWidth > 0) {
        const lanterns = this.campProps.lanterns;
        for (let i = 0; i < lanterns.length; i++) {
          const lx = lanterns[i].x;
          const ly = this.groundY - 116;
          if (!isMorning) {
            const lf = 0.86 + Math.sin(t * 9.5 + i * 2.1) * 0.14;
            const lGlow = ctx.createRadialGradient(lx + 11, ly + 42, 6, lx + 11, ly + 42, 82);
            lGlow.addColorStop(0, `rgba(255, 224, 118, ${(0.44 * lf).toFixed(3)})`);
            lGlow.addColorStop(0.55, `rgba(255, 152, 54, ${(0.16 * lf).toFixed(3)})`);
            lGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = lGlow;
            ctx.beginPath();
            ctx.arc(lx + 11, ly + 42, 82, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.drawImage(lanternSpr, lx - 32, ly, 64, 120);
        }
      }

      const fernSpr = assets.get('campFern');
      if (this.campProps && fernSpr && fernSpr.naturalWidth > 0) {
        const ferns = this.campProps.fernsBack;
        for (let i = 0; i < ferns.length; i++) {
          const fn = ferns[i];
          const fw = Math.round(74 * fn.scale);
          const fh = Math.round(48 * fn.scale);
          ctx.save();
          ctx.translate(fn.x, this.groundY + 4);
          if (fn.flip) ctx.scale(-1, 1);
          ctx.drawImage(fernSpr, -fw / 2, -fh, fw, fh);
          ctx.restore();
        }
      }
      ctx.imageSmoothingEnabled = prevSmoothCamp;

      // Act 1 Organic Mossy Eucalyptus Root Boughs, Twilight Leaf-Spring & Shimmering Coins!
      if (!isMorning) {
        for (let i = 0; i < this.duskLedges.length; i++) {
          this._drawMossyBough(ctx, this.duskLedges[i], t, i);
        }

        // Bouncy Twilight Gum-Leaf Trampoline launching smoothly onto the mossy boughs!
        if (this.duskSpring) {
          const sp = this.duskSpring;
          const stretch = sp.anim > 0 ? 1 + Math.sin(sp.anim * 22) * 0.28 : 1;
          const leafSpr = assets.get('runLeafTrampoline') || assets.get('runSpringPad');
          ctx.save();
          ctx.translate(Math.round(sp.x + sp.w * 0.5), Math.round(sp.y + sp.h + 2));
          ctx.scale(2 - stretch, stretch);
          if (leafSpr && leafSpr.naturalWidth > 0) {
            ctx.drawImage(leafSpr, -sp.w * 0.56, -sp.h * 1.08, sp.w * 1.12, sp.h * 1.08);
          } else {
            ctx.fillStyle = '#183d2e';
            ctx.fillRect(-26, -sp.h, 52, 14);
            ctx.fillStyle = '#5ee6b8';
            ctx.fillRect(-22, -sp.h + 2, 44, 8);
          }
          ctx.restore();
          // Subtle rising mint shimmer above the bouncy leaf pad
          const lp = (t * 1.2) % 1;
          ctx.fillStyle = `rgba(116, 255, 208, ${(Math.sin(lp * Math.PI) * 0.65).toFixed(2)})`;
          ctx.fillRect(Math.round(sp.x + sp.w * 0.5 - 3), Math.round(sp.y - 6 - lp * 24), 5, 5);
        }

        for (let i = 0; i < this.duskCoins.length; i++) {
          const c = this.duskCoins[i];
          if (c.collected) continue;
          const cy = Math.round(c.y + Math.sin(t * 5 + i) * 4);
          const coinImg = assets.getAnimFrame('coinSpin', t + i * 0.14, 8, 'runCoinGum');
          if (coinImg) ctx.drawImage(coinImg, Math.round(c.x - 15), cy - 15, 30, 30);
        }
      }

      // Stylised 16-Bit Ancient Mossy Stump & CRAZY GLOWING PIXEL RAINBOW MUSHROOM!
      const sx0 = this.mushroom.x;
      const sy0 = isMorning ? this.groundY : this.mushroom.y;
      const stumpSpr = assets.get('campStump');
      if (stumpSpr && stumpSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(stumpSpr, Math.round(sx0 - 46), Math.round(sy0 - 58), 92, 62);
        ctx.imageSmoothingEnabled = ps;
      } else {
        ctx.fillStyle = '#24140a';
        ctx.fillRect(sx0 - 30, sy0 - 24, 60, 24);
        ctx.fillStyle = '#52301a';
        ctx.fillRect(sx0 - 26, sy0 - 20, 52, 20);
        ctx.fillStyle = isMorning ? '#4f9c2c' : '#2a7d66';
        ctx.fillRect(sx0 - 28, sy0 - 24, 56, 7);
      }

      if (!isMorning && !this.mushroom.picked) {
        const mx = this.mushroom.x;
        const my = sy0 - (stumpSpr && stumpSpr.naturalWidth > 0 ? 44 : 22);
        const hue = Math.floor((t * 165) % 360);
        const pulseS = 1 + Math.sin(t * 4.2) * 0.06;
        const sway = Math.sin(t * 2.8) * 0.05;
        ctx.save();

        // Soft pulsing psychedelic twilight glow halo behind the pixel mushroom
        const radG = ctx.createRadialGradient(mx, my - 30, 6, mx, my - 30, 68);
        radG.addColorStop(0, `hsla(${hue}, 100%, 66%, 0.56)`);
        radG.addColorStop(0.5, `hsla(${(hue + 115) % 360}, 100%, 58%, 0.24)`);
        radG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = radG;
        ctx.fillRect(mx - 68, my - 98, 136, 136);

        // Rising floating rainbow pixel spores!
        for (let k = 0; k < 7; k++) {
          const cyc = (t * 0.55 + k * 0.143) % 1;
          const spX = Math.round(mx + Math.sin(t * 3.2 + k * 2.1) * (16 + cyc * 14));
          const spY = Math.round(my - 14 - cyc * 68);
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.9;
          ctx.fillStyle = `hsl(${(hue + k * 52) % 360}, 100%, 72%)`;
          ctx.fillRect(spX - 2, spY - 2, 4, 4);
        }
        ctx.globalAlpha = 1;

        // Chunky 16-bit SNES Pixel-Art Rainbow Mushroom Cluster sprite!
        const shroomSpr = assets.get('runRainbowShroom');
        ctx.save();
        ctx.translate(Math.round(mx), Math.round(my));
        ctx.rotate(sway);
        ctx.scale(pulseS, 2 - pulseS * 0.96);
        if (shroomSpr) {
          ctx.drawImage(shroomSpr, -31, -68, 62, 70);
        } else {
          ctx.fillStyle = '#fff0d6';
          ctx.fillRect(-8, -28, 16, 28);
          ctx.fillStyle = `hsl(${hue}, 100%, 58%)`;
          ctx.fillRect(-24, -48, 48, 22);
          ctx.fillRect(-16, -56, 32, 10);
        }
        ctx.restore();

        // Crisp twinkling 4-point pixel sparkles around the cap!
        for (let s = 0; s < 3; s++) {
          const tw = Math.sin(t * 6.5 + s * 2.2);
          if (tw > 0.15) {
            const px = Math.round(mx + (s === 0 ? -32 : s === 1 ? 30 : 4));
            const py = Math.round(my - (s === 0 ? 52 : s === 1 ? 42 : 76) + Math.sin(t * 4 + s) * 3);
            ctx.fillStyle = s === 2 ? '#ffffff' : `hsl(${(hue + s * 120) % 360}, 100%, 78%)`;
            ctx.fillRect(px - 4, py - 1, 9, 3);
            ctx.fillRect(px - 1, py - 4, 3, 9);
          }
        }
        ctx.restore();
      }

      // COZY STYLISED 16-BIT BUSH CAMPFIRE, CARVED LOG SEATS & TRIPOD BILLY-TEA KETTLE!
      const fx = this.campfireX;
      const fy = this.groundY;
      const logSeatSpr = assets.get('campLogSeat');
      if (logSeatSpr && logSeatSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(logSeatSpr, Math.round(this.seatX - 42), Math.round(fy - 31), 84, 35);
        ctx.drawImage(logSeatSpr, Math.round(fx + 44), Math.round(fy - 38), 118, 44);
        ctx.imageSmoothingEnabled = ps;
      } else {
        ctx.fillStyle = '#472512';
        ctx.fillRect(this.seatX - 28, fy - 24, 56, 24);
        ctx.fillStyle = '#7d4826';
        ctx.fillRect(this.seatX - 24, fy - 22, 48, 8);
        ctx.fillStyle = '#472512';
        ctx.fillRect(fx + 56, fy - 24, 96, 24);
        ctx.fillStyle = '#7d4826';
        ctx.fillRect(fx + 60, fy - 22, 88, 8);
      }

      if (isMorning) {
        const emberSpr = assets.get('campFireEmbers');
        if (emberSpr && emberSpr.naturalWidth > 0) {
          const ps = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(emberSpr, Math.round(fx - 58), Math.round(fy - 110), 116, 116);
          ctx.imageSmoothingEnabled = ps;
        } else {
          ctx.fillStyle = '#3d2214';
          ctx.fillRect(fx - 18, fy - 12, 36, 10);
        }
        // Gentle morning smoke wisps curling up from warm ashes!
        for (let w = 0; w < 5; w++) {
          const cyc = (t * 0.34 + w * 0.2) % 1;
          const sy = fy - 28 - cyc * 98;
          const sx = fx + Math.sin(t * 2.2 + w * 1.4) * (7 + cyc * 10);
          ctx.fillStyle = `rgba(235, 242, 248, ${(Math.sin(cyc * Math.PI) * 0.44).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 6 + cyc * 9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Multi-layered warm flickering twilight campfire radiance!
        const flick = 0.88 + Math.sin(t * 15) * 0.08 + Math.sin(t * 27) * 0.04;
        const outerGlow = ctx.createRadialGradient(fx, fy - 34, 10, fx, fy - 34, 195 * flick);
        outerGlow.addColorStop(0, 'rgba(255, 214, 96, 0.56)');
        outerGlow.addColorStop(0.38, 'rgba(255, 118, 34, 0.26)');
        outerGlow.addColorStop(0.72, 'rgba(180, 48, 28, 0.10)');
        outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = outerGlow;
        ctx.beginPath();
        ctx.arc(fx, fy - 34, 195 * flick, 0, Math.PI * 2);
        ctx.fill();

        const fireSpr = assets.getAnimFrame('campFire', t, 7.5, 'campFire1');
        if (fireSpr && fireSpr.naturalWidth > 0) {
          const ps = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(fireSpr, Math.round(fx - 58), Math.round(fy - 110), 116, 116);
          ctx.imageSmoothingEnabled = ps;
        } else {
          const flH = 38 + Math.sin(t * 16) * 8;
          ctx.fillStyle = '#ff591a';
          ctx.beginPath();
          ctx.moveTo(fx - 20, fy - 6);
          ctx.lineTo(fx, fy - 6 - flH);
          ctx.lineTo(fx + 20, fy - 6);
          ctx.closePath();
          ctx.fill();
        }

        // Rising golden-amber firelight ember sparks drifting into the night sky!
        for (let em = 0; em < 9; em++) {
          const cyc = (t * 0.52 + em * 0.111) % 1;
          const ex = Math.round(fx + Math.sin(t * 3.8 + em * 2.3) * (10 + cyc * 22));
          const ey = Math.round(fy - 22 - cyc * 112);
          ctx.fillStyle = em % 3 === 0
            ? `rgba(255, 246, 178, ${(Math.sin(cyc * Math.PI) * 0.95).toFixed(2)})`
            : `rgba(255, 134, 42, ${(Math.sin(cyc * Math.PI) * 0.88).toFixed(2)})`;
          ctx.fillRect(ex - 2, ey - 2, em % 4 === 0 ? 4 : 3, em % 4 === 0 ? 4 : 3);
        }

        // Gentle rising billy-tea steam puffs curling above the kettle!
        for (let st = 0; st < 4; st++) {
          const cyc = (t * 0.45 + st * 0.25) % 1;
          const syS = fy - 76 - cyc * 42;
          const sxS = fx + Math.sin(t * 3.1 + st * 1.9) * (4 + cyc * 6);
          ctx.fillStyle = `rgba(255, 250, 238, ${(Math.sin(cyc * Math.PI) * 0.52).toFixed(2)})`;
          ctx.fillRect(Math.round(sxS - 3), Math.round(syS - 3), 6, 5);
        }
      }

      // BILLY THE CHILL KOALA & PADDY THE FRIENDLY PLATYPUS sitting together at the campfire!
      const koalaSpr = assets.get('runBearChill2') || assets.get('runBearChill1');
      const platSpr = assets.get(Math.floor(t * 3.5) % 2 === 0 ? 'runPlatypus1' : 'runPlatypus2');
      if (koalaSpr) {
        ctx.drawImage(koalaSpr, Math.round(fx + 42), Math.round(fy - 94 + Math.sin(t * 2.4) * 2), 84, 84);
      }
      if (platSpr) {
        ctx.save();
        ctx.translate(Math.round(fx + 136), Math.round(fy - 44 + Math.sin(t * 3.2) * 2.5));
        ctx.scale(-1, 1);
        ctx.drawImage(platSpr, -38, -36, 76, 72);
        ctx.restore();
      }

      // Morning trail spinning Gum Coins (exact same `coinSpin` sprite asset as Levels 1-6!)
      if (isMorning) {
        for (let i = 0; i < this.morningCoins.length; i++) {
          const c = this.morningCoins[i];
          if (c.collected) continue;
          const cy = Math.round(c.y + Math.sin(t * 5 + i) * 4);
          const coinImg = assets.getAnimFrame('coinSpin', t + i * 0.14, 8, 'runCoinGum');
          if (coinImg) {
            ctx.drawImage(coinImg, Math.round(c.x - 15), cy - 15, 30, 30);
          } else {
            ctx.fillStyle = '#ffd22b';
            ctx.beginPath();
            ctx.arc(c.x, cy, 12, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Subtle morning speech bubble over Billy & Paddy (reacts to your campfire choice!)
        ctx.fillStyle = 'rgba(255, 253, 240, 0.94)';
        ctx.fillRect(fx - 30, fy - 168, 255, 42);
        ctx.strokeStyle = '#2d5c28';
        ctx.lineWidth = 2;
        ctx.strokeRect(fx - 30, fy - 168, 255, 42);
        ctx.textAlign = 'center';
        ctx.font = '7px "PressStart2P", monospace';
        ctx.fillStyle = '#183018';
        if (this.sippedTea) {
          ctx.fillText('BILLY: "RIPPER BILLY TEA!"', fx + 97, fy - 154);
          ctx.fillText('"READY FOR THE CLIFF?"', fx + 97, fy - 139);
        } else {
          ctx.fillText('BILLY: "DID YOU SEE THAT', fx + 97, fy - 154);
          ctx.fillText('64-BIT VEGEMITE JAR?!"', fx + 97, fy - 139);
        }
      }

      // BUSHWALKER PLAYER (with dash afterimages, velocity lean, squash/stretch, shield halo & double-jump/climb poses!)
      const p = this.player;
      for (let i = 0; i < (p.afterimages ? p.afterimages.length : 0); i++) {
        const g = p.afterimages[i];
        const aSpr = assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump');
        if (!aSpr) continue;
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.55;
        ctx.translate(Math.round(g.x), Math.round(g.y - 44));
        if (g.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(aSpr, -35, -46, 70, 92);
        ctx.restore();
      }
      if (p.invulnTimer <= 0 || Math.floor(p.invulnTimer * 16) % 2 === 0) {
        if (p.shieldActive) {
          ctx.save();
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 44, 46, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 210, 43, 0.14)';
          ctx.fill();
          ctx.restore();
        }
        let pSpr = assets.get('playerIdle');
        if (p.seated) {
          pSpr = assets.get('playerRight') || pSpr;
        } else if (p.climbing) {
          pSpr = assets.get('playerUp') || assets.get('runPlayerJump') || pSpr;
        } else if (!p.grounded) {
          pSpr = p.jumpsUsed >= 2 ? (assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump')) : (assets.get('runPlayerJump') || pSpr);
        } else if (p.ducking) {
          pSpr = assets.get('runPlayerDuck') || assets.get('playerRight') || pSpr;
        } else if (Math.abs(p.vx) > 20) {
          pSpr = assets.getAnimFrame('runnerRun', t, 12, 'playerRight');
        }
        const drawW = p.ducking && !p.seated ? 88 : 70;
        const drawH = p.ducking && !p.seated ? 56 : 92;
        if (p.ducking && !p.seated && (Math.abs(p.vx) > 85 || p.slideAttackTimer > 0)) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 218, 66, 0.55)';
          const dir = p.facing;
          ctx.fillRect(Math.round(p.x - dir * 46), Math.round(p.y - 32), 24, 4);
          ctx.fillRect(Math.round(p.x - dir * 54), Math.round(p.y - 18), 30, 4);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y + (p.seated ? -8 : p.ducking ? 4 : 2)));
        if (!p.seated && Math.abs(p.leanAngle || 0) > 0.004) ctx.rotate(p.leanAngle);
        ctx.scale((p.facing < 0 && pSpr !== assets.get('playerIdle') ? -1 : 1) * (p.scaleX || 1), p.scaleY || 1);
        if (pSpr) ctx.drawImage(pSpr, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
      }

      // Subtle Foreground Bush Ferns along the bottom grass edge for rich 16-bit depth!
      if (this.campProps && fernSpr && fernSpr.naturalWidth > 0) {
        const ps = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        const fFront = this.campProps.fernsFront;
        for (let i = 0; i < fFront.length; i++) {
          const fn = fFront[i];
          const fw = Math.round(68 * fn.scale);
          const fh = Math.round(44 * fn.scale);
          ctx.save();
          ctx.translate(fn.x, fy + 26);
          if (fn.flip) ctx.scale(-1, 1);
          ctx.drawImage(fernSpr, -fw / 2, -fh, fw, fh);
          ctx.restore();
        }
        ctx.imageSmoothingEnabled = ps;
      }

      // Contextual Sit Prompt in Act 1
      if (!isMorning && this.phase === 'dusk_walk' && Math.abs(p.x - this.seatX) < 75) {
        const pbob = Math.sin(t * 5.2) * 3;
        ctx.fillStyle = '#1a1126';
        ctx.fillRect(this.seatX - 90, fy - 136 + pbob, 180, 28);
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(this.seatX - 90, fy - 136 + pbob, 180, 28);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('[SPACE] SIT AT FIRE', this.seatX, fy - 122 + pbob);
      }

      ctx.restore();

      // Top 2D HUD (Exact same Pixel Hearts, Pixel Gum Stars & Gum Coin sprite as Levels 1-6!)
      ctx.save();
      ctx.fillStyle = 'rgba(8, 16, 10, 0.64)';
      ctx.fillRect(0, 0, W, 52);

      // Pixel Hearts (left)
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

      // Compact Cyan DASH Ready Bar directly beneath Hearts!
      const dashReady = p.dashCooldown <= 0 && (p.grounded || !p.airDashUsed);
      const dashPct = p.dashCooldown > 0 ? Math.max(0, 1 - p.dashCooldown / 0.44) : dashReady ? 1 : 0.25;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(14, 34, 72, 10);
      ctx.fillStyle = dashReady ? '#5cd6ff' : '#3a718c';
      ctx.fillRect(14, 34, Math.round(72 * dashPct), 10);
      ctx.strokeStyle = '#09141a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 34, 72, 10);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = dashReady ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.fillText('DASH', 92, 39);

      // 3 Pixel Gum Stars (center)
      for (let i = 0; i < 3; i++) {
        const sx = W / 2 - 36 + i * 36;
        const got = this.starsCollected[i];
        this._drawPixelStar(ctx, sx, 26, 11, got ? '#ffd22b' : '#263829', got ? '#ff8c1a' : '#4a634f');
      }

      // Gum Coin Sprite + Counter (right, offset cleanly left of ☰ corner drawer)
      const hudCoin = assets.get('runCoinGum');
      if (hudCoin) {
        ctx.drawImage(hudCoin, W - 144, 14, 24, 24);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(String(this.coinsCollected), W - 114, 27);

      // Sleek Vertical Summit Altitude Gauge along far-left edge once you begin climbing!
      if (isMorning && p.x > 1220) {
        const altProg = Math.max(0, Math.min(1, (this.groundY - p.y) / (this.groundY - this.summitY)));
        const gx = 14;
        const gy = 160;
        const gh = 360;
        ctx.fillStyle = 'rgba(8, 16, 12, 0.72)';
        ctx.fillRect(gx, gy, 10, gh);
        const fillH = Math.round(gh * altProg);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(gx + 2, gy + gh - fillH, 6, fillH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx, gy, 10, gh);
        // Checkpoint pips on gauge
        for (const cpY of [-240, -980]) {
          const cpFrac = (this.groundY - cpY) / (this.groundY - this.summitY);
          const py = Math.round(gy + gh - gh * cpFrac);
          ctx.fillStyle = '#42e66a';
          ctx.fillRect(gx - 2, py - 2, 14, 4);
        }
        // Climbing Bushwalker dot
        ctx.fillStyle = '#ff3b3b';
        ctx.fillRect(gx - 3, Math.round(gy + gh - fillH - 4), 16, 8);
      }
      ctx.restore();

      // Act 2 Interactive Campfire Choice RPG Box!
      if (this.phase === 'choice') {
        this._renderChoiceDialog(ctx);
      }
    }

    _drawGhostGum(ctx, x, baseY, w, lean, isMorning) {
      const topY = 92;
      const outline = isMorning ? '#261b14' : '#120b1c';
      const barkBase = isMorning ? '#d8ceb8' : '#736d85';
      const barkShade = isMorning ? '#ab9e86' : '#4a425e';
      const barkHigh = isMorning ? '#f2ebdc' : '#9c98b0';
      const peel = isMorning ? '#9c643b' : '#573642';
      const leafDark = isMorning ? '#214d24' : '#152936';
      const leafMid = isMorning ? '#387d34' : '#214c52';
      const leafLit = isMorning ? '#64b84a' : '#3d8a7a';

      ctx.save();
      // Gently tapered Ghost Gum trunk in crisp pixel-stepped slices
      const segs = 12;
      const segH = Math.ceil((baseY - topY) / segs);
      for (let s = 0; s < segs; s++) {
        const frac = s / segs;
        const y0 = Math.round(topY + s * segH);
        const cx = Math.round(x + lean * (1 - frac));
        const sw = Math.round(w * (0.72 + frac * 0.44));
        const lx = Math.round(cx - sw * 0.5);
        ctx.fillStyle = outline;
        ctx.fillRect(lx - 3, y0, sw + 6, segH + 1);
        ctx.fillStyle = barkShade;
        ctx.fillRect(lx, y0, sw, segH + 1);
        ctx.fillStyle = barkBase;
        ctx.fillRect(lx + 4, y0, Math.max(4, sw - 12), segH + 1);
        ctx.fillStyle = barkHigh;
        ctx.fillRect(lx + 6, y0, Math.max(3, Math.round(sw * 0.26)), segH + 1);
        // Classic flaking eucalyptus bark patch
        if (s % 3 === 1) {
          ctx.fillStyle = peel;
          ctx.fillRect(lx + Math.round(sw * 0.48), y0 + 6, Math.round(sw * 0.28), Math.max(8, segH - 12));
        }
      }
      // Flared base roots anchoring into the grass
      ctx.fillStyle = outline;
      ctx.fillRect(x - w * 0.85, baseY - 14, w * 1.7, 16);
      ctx.fillStyle = barkShade;
      ctx.fillRect(x - w * 0.78, baseY - 11, w * 1.56, 12);
      ctx.fillStyle = barkBase;
      ctx.fillRect(x - w * 0.55, baseY - 11, w * 0.9, 8);

      // Spreading upper canopy gum-leaf clusters
      const topX = Math.round(x + lean);
      const puffs = [
        { ox: -54, oy: 12, rx: 46, ry: 22 },
        { ox: 48, oy: 18, rx: 44, ry: 20 },
        { ox: -10, oy: -10, rx: 62, ry: 28 },
        { ox: 18, oy: 26, rx: 40, ry: 18 }
      ];
      for (let p = 0; p < puffs.length; p++) {
        const pf = puffs[p];
        ctx.fillStyle = outline;
        ctx.fillRect(topX + pf.ox - pf.rx - 3, topY + pf.oy - pf.ry - 3, pf.rx * 2 + 6, pf.ry * 2 + 6);
        ctx.fillStyle = leafDark;
        ctx.fillRect(topX + pf.ox - pf.rx, topY + pf.oy - pf.ry, pf.rx * 2, pf.ry * 2);
        ctx.fillStyle = leafMid;
        ctx.fillRect(topX + pf.ox - pf.rx + 4, topY + pf.oy - pf.ry + 3, pf.rx * 2 - 8, pf.ry * 1.35);
        ctx.fillStyle = leafLit;
        ctx.fillRect(topX + pf.ox - pf.rx + 10, topY + pf.oy - pf.ry + 4, pf.rx * 1.2, Math.max(6, Math.round(pf.ry * 0.45)));
      }
      ctx.restore();
    }

    _drawCampFairyLights(ctx, x1, y1, x2, y2, t, isMorning) {
      const sag = 46;
      const bulbs = 11;
      const palette = ['#ffd85c', '#ff8c42', '#7ef8ff', '#ff70d8', '#7aff9e'];
      ctx.save();
      // Gently draped cord between the two camp Ghost Gum trunks
      ctx.strokeStyle = isMorning ? '#3a2d24' : '#1a1226';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + sag * 2, x2, y2);
      ctx.stroke();

      for (let i = 1; i <= bulbs; i++) {
        const u = i / (bulbs + 1);
        const bx = Math.round(x1 + (x2 - x1) * u);
        const sway = Math.sin(t * 2.1 + i * 0.9) * 1.5;
        const by = Math.round((1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * ((y1 + y2) * 0.5 + sag * 2) + u * u * y2 + sway);
        const col = palette[i % palette.length];
        if (!isMorning) {
          const tw = 0.78 + 0.22 * Math.sin(t * 4.5 + i * 1.3);
          const bGlow = ctx.createRadialGradient(bx, by + 5, 2, bx, by + 5, 24);
          bGlow.addColorStop(0, col);
          bGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalAlpha = 0.42 * tw;
          ctx.fillStyle = bGlow;
          ctx.beginPath();
          ctx.arc(bx, by + 5, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // Bulb socket + pixel bulb
        ctx.fillStyle = '#18121f';
        ctx.fillRect(bx - 2, by, 4, 3);
        ctx.fillStyle = isMorning ? 'rgba(220, 232, 242, 0.72)' : col;
        ctx.fillRect(bx - 3, by + 3, 6, 6);
        if (!isMorning) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx - 1, by + 4, 2, 2);
        }
      }
      ctx.restore();
    }

    _drawMossyBough(ctx, dl, t, idx) {
      const x = Math.round(dl.x);
      const y = Math.round(dl.y);
      const w = Math.round(dl.w);
      const h = Math.round(dl.h);

      ctx.save();
      // Tapered gnarled eucalyptus bough dark pixel silhouette
      ctx.fillStyle = '#160d14';
      ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      ctx.fillRect(x + 8, y + h + 2, w - 16, 6);
      ctx.fillRect(x + 22, y + h + 7, w - 44, 5);

      // Rich layered eucalyptus timber bark body
      ctx.fillStyle = '#472a1c';
      ctx.fillRect(x, y + 7, w, h - 7);
      ctx.fillRect(x + 11, y + h, w - 22, 5);
      ctx.fillStyle = '#6e4229';
      ctx.fillRect(x + 4, y + 9, w - 8, Math.max(6, h - 13));
      ctx.fillStyle = '#8f5938';
      for (let gx = x + 12; gx < x + w - 26; gx += 34) {
        ctx.fillRect(gx, y + 11, 20, 3);
        ctx.fillRect(gx + 10, y + 17, 14, 2);
      }
      // Subtle bark knothole
      const kx = x + Math.round(w * (idx % 2 === 0 ? 0.34 : 0.64));
      ctx.fillStyle = '#291711';
      ctx.fillRect(kx, y + 12, 10, 8);
      ctx.fillStyle = '#5c3622';
      ctx.fillRect(kx + 2, y + 14, 6, 4);

      // Lush scalloped overhanging twilight moss turf!
      ctx.fillStyle = '#1c5947';
      ctx.fillRect(x - 1, y, w + 2, 9);
      ctx.fillStyle = '#2f9674';
      ctx.fillRect(x + 1, y, w - 2, 6);
      ctx.fillStyle = '#6cf0c2';
      ctx.fillRect(x + 4, y, w - 8, 3);

      // Scalloped moss drapes + gently swaying hanging twilight vine tendrils!
      for (let mx = x + 6; mx < x + w - 12; mx += 18) {
        const drop = ((mx + idx * 7) % 3 === 0) ? 7 : 4;
        ctx.fillStyle = '#160d14';
        ctx.fillRect(mx - 1, y + 8, 12, drop + 2);
        ctx.fillStyle = '#24735a';
        ctx.fillRect(mx, y + 7, 10, drop);
        ctx.fillStyle = '#5ee6b8';
        ctx.fillRect(mx + 2, y + 7, 4, 2);
      }
      const vineCount = dl.variant === 'overlook' ? 3 : 2;
      for (let v = 0; v < vineCount; v++) {
        const vx = Math.round(x + 22 + v * ((w - 44) / Math.max(1, vineCount - 1)));
        const vLen = 22 + ((v + idx) % 3) * 12;
        const sway = Math.round(Math.sin(t * 2.4 + v * 1.7 + idx) * 3);
        ctx.fillStyle = '#183d33';
        ctx.fillRect(vx - 1, y + h + 4, 4, vLen);
        ctx.fillStyle = '#3ca882';
        ctx.fillRect(vx, y + h + 4, 2, vLen - 4);
        ctx.fillStyle = '#7affcf';
        ctx.fillRect(vx + sway - 2, y + h + vLen, 5, 5);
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

    _renderChoiceDialog(ctx) {
      const W = this.W;
      const boxX = 28;
      const boxY = 120;
      const boxW = W - 56;
      const boxH = 210;

      ctx.save();
      ctx.fillStyle = 'rgba(14, 12, 30, 0.94)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '10px "PressStart2P", monospace';
      ctx.fillStyle = '#7ef8ff';
      ctx.fillText('PADDY & BILLY BY THE FIRE', W / 2, boxY + 28);

      ctx.font = '8.5px "PressStart2P", monospace';
      ctx.fillStyle = '#fff5e0';
      if (this.player.hasMushroom) {
        ctx.fillText('"CRIKEY... THAT SHROOM IS GLOWING WILD!"', W / 2, boxY + 58);
        ctx.fillText('"EAT IT, OR JUST SIP SOME BILLY TEA?"', W / 2, boxY + 78);
      } else {
        ctx.fillText('"COZY FIRE TONIGHT, MATE!"', W / 2, boxY + 58);
        ctx.fillText('"WANT A CUPPA BILLY TEA TILL DAWN?"', W / 2, boxY + 78);
      }

      const opts = this.player.hasMushroom
        ? [
            { idx: 0, label: 'EAT THE RAINBOW MUSHROOM!', y: boxY + 114, accent: '#ff5cd6' },
            { idx: 1, label: 'JUST SIP BILLY TEA', y: boxY + 160, accent: '#7ef8ff' }
          ]
        : [
            { idx: 0, label: 'SIP BILLY TEA TILL MORNING', y: boxY + 114, accent: '#7ef8ff' },
            { idx: 1, label: 'STAND UP & EXPLORE', y: boxY + 160, accent: '#ffd22b' }
          ];
      this.choiceHitBoxes = [];
      for (let i = 0; i < opts.length; i++) {
        const o = opts[i];
        const sel = this.choiceIdx === o.idx;
        const bx = boxX + 26;
        const bw = boxW - 52;
        const bh = 36;
        ctx.fillStyle = sel ? o.accent : 'rgba(255,255,255,0.08)';
        ctx.fillRect(bx, o.y, bw, bh);
        ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = sel ? 2.5 : 1.5;
        ctx.strokeRect(bx, o.y, bw, bh);
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = sel ? '#0c0818' : '#e6e0f5';
        ctx.fillText((sel ? '▶ ' : '  ') + o.label, W / 2, o.y + bh / 2 + 1);
        this.choiceHitBoxes.push({ x: bx, y: o.y, w: bw, h: bh, idx: o.idx });
      }
      ctx.restore();
    }

    render(ctx) {
      this.W = this.cfg.WIDTH;
      this.H = this.cfg.HEIGHT;
      const W = this.W;
      const H = this.H;

      if (this.phase === 'dusk_walk' || this.phase === 'choice') {
        this._render2DBushCamp(ctx, false);
        return;
      }

      if (this.phase === 'tea_dawn') {
        // Cozy nighttime billy-tea fade straight into warm sunlit morning!
        const p = Math.min(1, this.phaseTimer / 1.95);
        this._render2DBushCamp(ctx, p >= 0.62);
        const fade = p < 0.5
          ? Math.sin((p / 0.5) * Math.PI * 0.5) * 0.92
          : Math.max(0, (1 - (p - 0.5) / 0.5) * 0.92);
        ctx.save();
        ctx.fillStyle = p < 0.55
          ? `rgba(10, 12, 28, ${fade.toFixed(3)})`
          : `rgba(255, 244, 198, ${fade.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        return;
      }

      if (this.phase === 'melt_in') {
        // Psychedelic Zoom + Swirling Chromatic Rainbow Rings Melting 2D into 3D N64!
        const p = Math.min(1, this.phaseTimer / 2.05);
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(1 + p * 1.4, 1 + p * 1.4);
        ctx.rotate(Math.sin(p * Math.PI * 3) * 0.25 * p);
        ctx.translate(-W / 2, -H / 2);
        if (p < 0.58) {
          this._render2DBushCamp(ctx, false);
        } else {
          this._renderN64Scene(ctx, 0);
        }
        ctx.restore();

        // Swirling rainbow psychedelic vortex overlay!
        ctx.save();
        for (let k = 0; k < 7; k++) {
          const r = ((this.phaseTimer * 340 + k * 75) % 520);
          ctx.strokeStyle = `hsla(${(this.animTime * 260 + k * 52) % 360}, 100%, 62%, ${(0.72 * Math.sin(p * Math.PI)).toFixed(2)})`;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (this.phase === 'n64_3d') {
        this._renderN64Scene(ctx, 0);
        return;
      }

      if (this.phase === 'sunrise_out') {
        const s = Math.min(1, this.phaseTimer / 2.25);
        this._renderN64Scene(ctx, s);
        return;
      }

      if (this.phase === 'morning_wake') {
        this._render2DBushCamp(ctx, true);
      }
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.CampfireTripEngine = CampfireTripEngine;
})(window);
