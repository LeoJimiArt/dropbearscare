/**
 * DROP BEAR SCARE 2.0 - Configuration, 3 Streamlined Modes & Progression Stages
 *
 * Modes:
 *  1. CLASSIC           — Faithful QUT arcade original (vertical dodge, 1 life)
 *  2. OUTBACK OVERDRIVE — Streamlined fusion of Evolution + Blitz + Nightmare
 *                         (evolving stages Day->Blood Moon, 3 lives, double-tap
 *                         mini-dash, Vegemite shields, Glider & Alpha bears)
 *  3. BUSH RUN          — Side-scrolling endless runner (Chrome Dino style)
 *                         powered by its own pluggable mode controller &
 *                         dedicated `assets/bushrun/` Nano Banana asset slots.
 */
(function (global) {
  'use strict';

  const CONFIG = {
    WIDTH: 576,
    HEIGHT: 720,
    ORIGINAL_WORLD_RECORD: 201,
    STORAGE_KEY: 'dropbear_scare_2_save_v2',

    // Original sign eyes position on the 576x720 canvas (overlaid on code bgv3.jpg sign)
    SIGN_EYES: {
      leftX: 11,
      rightX: 34,
      y: 426,
      baseSize: 6
    },

    // Player defaults (faithful to original Player.js)
    PLAYER: {
      startY: 660,
      size: 90,
      minX: 40,
      maxX: 535,
      classicSpeedPerFrame: 15.5,
      enhancedSpeedPerFrame: 12.2,
      summonScorePerFrame: 0.06,
      // Double-tap mini-dash parameters (Outback Overdrive)
      miniDashSpeedMultiplier: 2.35,
      miniDashDuration: 0.11,
      miniDashCooldown: 0.52,
      doubleTapWindowMs: 265
    },

    // Progression visual stages (Daylight -> Dusk -> Moonlit -> Blood Moon)
    STAGES: [
      {
        id: 'daylight',
        name: 'GUM TREE DAYLIGHT',
        minScore: 0,
        bgKey: 'bgDay',
        musicKey: 'main',
        ambientTint: null,
        leafColors: ['#7ea832', '#5c8524', '#9ec246'],
        emberMode: false,
        darkness: 0,
        eyeColor: '#ffe033',
        skyTop: '#a5d678',
        skyBottom: '#d9f0a3',
        groundColor: '#4e6e28',
        groundAccent: '#3a541c'
      },
      {
        id: 'dusk',
        name: 'OUTBACK DUSK',
        minScore: 35,
        bgKey: 'bgDusk',
        fallbackFilter: 'sepia(0.38) hue-rotate(-25deg) saturate(1.45) brightness(0.82)',
        musicKey: 'main',
        ambientTint: 'rgba(255, 110, 40, 0.11)',
        leafColors: ['#e0842c', '#c95e28', '#f0b23c'],
        emberMode: false,
        darkness: 0.08,
        eyeColor: '#ff8c1a',
        skyTop: '#592852',
        skyBottom: '#eb7a34',
        groundColor: '#4f381c',
        groundAccent: '#36230f'
      },
      {
        id: 'night',
        name: 'MOONLIT BUSH',
        minScore: 80,
        bgKey: 'bgNight',
        fallbackFilter: 'hue-rotate(140deg) saturate(1.25) brightness(0.45) contrast(1.15)',
        musicKey: 'intense',
        ambientTint: 'rgba(18, 42, 105, 0.2)',
        leafColors: ['#3b6b7a', '#2c4c63', '#6ca4b5'],
        emberMode: false,
        darkness: 0.52,
        eyeColor: '#ff3b3b',
        skyTop: '#0d152e',
        skyBottom: '#1d3659',
        groundColor: '#1d2d29',
        groundAccent: '#121d1a'
      },
      {
        id: 'bloodmoon',
        name: 'BLOOD MOON CANOPY',
        minScore: 140,
        bgKey: 'bgBloodmoon',
        fallbackFilter: 'hue-rotate(-55deg) saturate(2.1) brightness(0.55) contrast(1.25)',
        musicKey: 'intense',
        ambientTint: 'rgba(180, 20, 15, 0.18)',
        leafColors: ['#ff5e2b', '#ff9e2c', '#ff2929'],
        emberMode: true,
        darkness: 0.62,
        eyeColor: '#ff1111',
        skyTop: '#2b0608',
        skyBottom: '#8c1914',
        groundColor: '#2e1612',
        groundAccent: '#1c0c09'
      }
    ],

    // 3 Streamlined Game Modes (backed by pluggable mode controllers in js/modes/)
    MODES: [
      {
        id: 'classic',
        controller: 'VerticalDodgeMode',
        name: 'CLASSIC',
        tag: 'ORIGINAL ARCADE',
        badge: 'VERTICAL',
        accent: '#ff4b2b',
        description: 'Original QUT arcade. Dodge bears, stand to summon.',
        touchLayout: 'vertical',
        features: {
          progressiveBg: false,
          animatedSprites: false,
          particles: false,
          telegraph: false,
          closeCallBonus: false,
          specialBears: false,
          pickups: false,
          miniDash: false,
          lives: 1,
          darknessMask: false,
          scoreMultiplier: 1,
          startStageIndex: 0,
          musicKey: 'main',
          speedScale: 1.0,
          spawnBase: 0.02,
          spawnRampDivisor: 2500,
          classicMovement: true
        }
      },
      {
        id: 'overdrive',
        controller: 'VerticalDodgeMode',
        name: 'OUTBACK OVERDRIVE',
        tag: 'EVOLVING ARCADE',
        badge: 'VERTICAL +',
        accent: '#ffd22b',
        description: 'Day to Blood Moon, 3 lives, mini-dash & shields.',
        touchLayout: 'vertical',
        features: {
          progressiveBg: true,
          animatedSprites: true,
          particles: true,
          telegraph: true,
          closeCallBonus: true,
          specialBears: true,
          pickups: true,
          miniDash: true,
          lives: 3,
          darknessMask: true, // scales dynamically with stage.darkness (0 in Day, eerie at Night/Blood Moon!)
          scoreMultiplier: 1,
          startStageIndex: 0,
          musicKey: 'main', // dynamically escalates to 'intense' at Moonlit Bush (80+)
          speedScale: 0.96,
          spawnBase: 0.022,
          spawnRampDivisor: 2050,
          classicMovement: false
        }
      },
      {
        id: 'bushrun',
        controller: 'BushRunMode',
        name: 'BUSH RUN',
        tag: 'SIDE-SCROLLER RUNNER',
        badge: 'ENDLESS',
        accent: '#42e66a',
        description: 'Side-scroll runner. Jump, slide & survive 4 biomes.',
        touchLayout: 'runner',
        features: {
          progressiveBg: true,
          musicKey: 'intense',
          lives: 2,
          startStageIndex: 0
        }
      },
      {
        id: 'story',
        controller: 'StoryMode',
        name: 'STORY MODE',
        tag: 'WORLD 1 MAP + PLATFORMER',
        badge: 'CAMPAIGN',
        accent: '#5cd6ff',
        description: '10-level Outback adventure. Stomp & slide bears!',
        touchLayout: 'platformer',
        features: {
          progressiveBg: true,
          musicKey: 'overworld',
          lives: 3,
          startStageIndex: 0
        }
      }
    ]
  };

  // ==================== ADAPTIVE DEVICE QUALITY & PERFORMANCE TIER ====================
  // Automatically runs FULL HIGH QUALITY on PC, Mac, laptops, and high-end tablets,
  // while enabling targeted mobile-only optimizations on phones (never constraining PC/tablet!).
  const PERF_STORAGE_KEY = 'dropbear_perf_v1';
  const PERF = {
    mode: 'auto', // 'auto' | 'high' | 'mobile'
    tier: 'high', // resolved: 'high' | 'mobile'
    isHigh: true,
    isMobile: false,
    useCanvasFilters: true,
    useShadowGlow: true,
    useBackdropBlur: true,
    cap60Hz: false,
    maxParticles: 220,
    ambientCount: 18,
    particleScale: 1.0,
    skipHeavyRadialGlows: false,
    lowFpsTrim: false,

    _detectAutoTier() {
      try {
        const hasTouch =
          'ontouchstart' in global ||
          (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
        if (!hasTouch) return 'high'; // Desktop / Laptop -> ALWAYS FULL HIGH QUALITY!
        const w = (global.screen && global.screen.width) || global.innerWidth || 1024;
        const h = (global.screen && global.screen.height) || global.innerHeight || 768;
        const shortSide = Math.min(w, h);
        // High-end tablets (iPad / large Android tablets, shortSide >= 768px) -> FULL HIGH QUALITY!
        // Phones (iPhone / Android phones, shortSide < 768px) -> MOBILE OPTIMIZED TIER!
        return shortSide < 768 ? 'mobile' : 'high';
      } catch (e) {
        return 'high';
      }
    },

    load() {
      try {
        const saved = localStorage.getItem(PERF_STORAGE_KEY);
        if (saved === 'auto' || saved === 'high' || saved === 'mobile') {
          this.mode = saved;
        }
      } catch (e) {}
      this.refresh();
    },

    setMode(nextMode) {
      if (nextMode !== 'auto' && nextMode !== 'high' && nextMode !== 'mobile') return this.mode;
      this.mode = nextMode;
      try {
        localStorage.setItem(PERF_STORAGE_KEY, this.mode);
      } catch (e) {}
      this.refresh();
      return this.mode;
    },

    cycleMode() {
      const order = ['auto', 'high', 'mobile'];
      const next = order[(order.indexOf(this.mode) + 1) % order.length];
      return this.setMode(next);
    },

    reset() {
      this.mode = 'auto';
      try {
        localStorage.removeItem(PERF_STORAGE_KEY);
      } catch (e) {}
      this.refresh();
    },

    refresh() {
      this.tier = this.mode === 'auto' ? this._detectAutoTier() : this.mode;
      this.isHigh = this.tier === 'high';
      this.isMobile = this.tier === 'mobile';
      this.useCanvasFilters = this.isHigh;
      this.useShadowGlow = this.isHigh;
      this.useBackdropBlur = this.isHigh;
      this.cap60Hz = this.isMobile;
      this.maxParticles = this.isMobile ? 44 : 220;
      this.ambientCount = this.isMobile ? 8 : 18;
      this.particleScale = this.isMobile ? 0.55 : 1.0;
      this.skipHeavyRadialGlows = this.isMobile;
      if (this.isHigh) this.lowFpsTrim = false;
      this.applyBodyClass();
    },

    applyBodyClass() {
      try {
        if (typeof document !== 'undefined' && document.body && document.body.classList) {
          document.body.classList.toggle('perf-mobile', this.isMobile);
          document.body.classList.toggle('perf-high', this.isHigh);
        }
      } catch (e) {}
    },

    getLabel() {
      if (this.mode === 'auto') {
        return this.isHigh ? 'AUTO (HIGH)' : 'AUTO (MOBILE)';
      }
      return this.mode === 'high' ? 'HIGH' : 'MOBILE';
    }
  };
  PERF.load();

  global.DBS = global.DBS || {};
  global.DBS.CONFIG = CONFIG;
  global.DBS.PERF = PERF;
})(window);
