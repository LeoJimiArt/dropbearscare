/**
 * DROP BEAR SCARE 2.0 - REFINED BUSH RUN MODE (Classic Endless Outback Side-Scroller)
 *
 * Design Philosophy:
 *  - Pure, tight, rhythmic endless side-scroller built around the core movement kit:
 *    JUMP, DOUBLE-JUMP, SLIDE, DASH, and STOMP-BOUNCE!
 *  - Subtle, gradual biome progression over time — never overwhelming the core flow:
 *      * BIOME 1 (0+ pts):   GUMTREE MEADOW      — Classic rhythm: Logs, Signs, Ground Bears,
 *                                                  Low Winged Gliders (Slide/Jump) & High-Road Branches
 *      * BIOME 2 (120+ pts): RED-DIRT GORGE      — Subtly adds Rolling Boulders, Coiling Echidnas,
 *                                                  optional High-Road Launch Barrels & rare Dash Gates
 *      * BIOME 3 (260+ pts): BILLABONG CROSSING  — Subtly adds Grounded Billabong Crocs (Jump or Hop!)
 *      * BIOME 4 (420+ pts): BRAMBLE HOLLOW      — Subtly adds Red-Bellied Black Snakes & Fair
 *                                                  Speed-Compensated Canopy Drop Bears
 *      * BIOME 5 (600+ pts): BLOOD-MOON CITADEL  — High-speed mastery remix of every learned obstacle!
 *  - Pixel-accurate, natural-aspect, ground-aligned sprites with contact shadows (zero squishing
 *    or floating enemies!) and mathematically fair speed-scaled spacing + drop triggers.
 *  - Refined 2-stage DKC-style Launch Barrels: optional High-Road bonus that loads the hero inside,
 *    cocks back with a golden trajectory preview (auto-fires cleanly or instant-fires on Jump/Dash),
 *    and rockets along a true parabolic Cannonball arc into a guaranteed clear landing runway!
 *
 * Classic Mode remains 100% untouched. Fully compatible with Story Mode's `lockBiomeIndex`.
 */
(function (global) {
  'use strict';

  function lerpHexColor(hexA, hexB, t) {
    const u = Math.max(0, Math.min(1, t));
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - u) + ((b >> 16) & 255) * u);
    const g = Math.round(((a >> 8) & 255) * (1 - u) + ((b >> 8) & 255) * u);
    const bl = Math.round((a & 255) * (1 - u) + (b & 255) * u);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  const BUSH_META_STORAGE_KEY = 'dropbear_bushrun_v1';

  const BUSH_MISSIONS = [
    { id: 'coins_25', stat: 'totalCoins', target: 25, label: 'COLLECT 25 GUM COINS', reward: 30 },
    { id: 'dist_250', stat: 'bestMeters', target: 250, label: 'RUN 250M IN ONE RUN', reward: 40 },
    { id: 'ko_4', stat: 'totalKos', target: 4, label: 'STOMP OR DASH-KO 4 FOES', reward: 50 },
    { id: 'slide_3', stat: 'totalSlides', target: 3, label: 'STYLE SLIDE 3 TIMES', reward: 50 },
    { id: 'biome_2', stat: 'maxBiome', target: 2, label: 'REACH RED-DIRT GORGE', reward: 75 },
    { id: 'eagle_1', stat: 'totalEagles', target: 1, label: 'RIDE GOLDEN EAGLE SOAR', reward: 75 },
    { id: 'coins_120', stat: 'totalCoins', target: 120, label: 'COLLECT 120 TOTAL COINS', reward: 100 },
    { id: 'barrel_2', stat: 'totalBarrels', target: 2, label: 'BLAST 2 LAUNCH BARRELS', reward: 100 },
    { id: 'biome_3', stat: 'maxBiome', target: 3, label: 'REACH BILLABONG CROSSING', reward: 125 },
    { id: 'fever_3', stat: 'totalFevers', target: 3, label: 'HIT x5 COIN FEVER 3 TIMES', reward: 150 },
    { id: 'dist_1000', stat: 'bestMeters', target: 1000, label: 'RUN 1000M IN ONE RUN', reward: 200 },
    { id: 'biome_5', stat: 'maxBiome', target: 5, label: 'REACH BLOOD-MOON CITADEL', reward: 300 }
  ];

  const BUSH_UPGRADES = [
    {
      id: 'vegemite',
      name: 'VEGEMITE JAR',
      tagline: 'Defense, Shield Shockwave & Auto-Refill',
      icon: 'assets/story/citadel_vegemite_jar.png',
      imgKey: 'pickupShield',
      accent: '#ffd22b',
      maxLevel: 4,
      baseLevel: 0,
      tiers: [
        {
          tier: 1,
          cost: 50,
          name: 'START SHIELD',
          short: 'Start every run shielded',
          detail: 'Begin every Bush Run with a 1-hit Vegemite Shield'
        },
        {
          tier: 2,
          cost: 115,
          name: 'BLAST REPEL',
          short: 'Shield break KOs nearby foes',
          detail: 'Breaking shield fires a Golden Shockwave KO (+15 pts & coins)'
        },
        {
          tier: 3,
          cost: 210,
          name: 'HEARTY BUSH',
          short: '+1 Max Heart (4 Hearts)',
          detail: 'Start with 4 Hearts total + higher Shield pickup rate'
        },
        {
          tier: 4,
          cost: 340,
          name: 'RECHARGE JAR',
          short: 'Auto-refills Shield every 300m',
          detail: 'Automatically restores your Vegemite Shield every 300m unshielded'
        }
      ]
    },
    {
      id: 'magnet',
      name: 'BOOMERANG MAGNET',
      tagline: 'Passive Pull, Fever Boost & Bonus Coins',
      icon: 'assets/bushrun/power_magnet.png',
      imgKey: 'runPowerMagnet',
      accent: '#47d8ff',
      maxLevel: 4,
      baseLevel: 0,
      tiers: [
        {
          tier: 1,
          cost: 40,
          name: 'PASSIVE PULL',
          short: 'Always pulls nearby coins + 12s Magnet',
          detail: 'Permanent 110px coin pull + Magnet pickup lasts 12s'
        },
        {
          tier: 2,
          cost: 100,
          name: 'WIDE SWEEP',
          short: '155px pull, 15s Magnet & 6s Fever',
          detail: 'Wider 155px passive pull, 420px super-magnet & 6s Fever'
        },
        {
          tier: 3,
          cost: 185,
          name: 'GOLDEN COMBO',
          short: 'Fever/Magnet pays 2X Bush Coins',
          detail: 'Every 3rd coin during Fever or Magnet pays +2 Bush Coins'
        },
        {
          tier: 4,
          cost: 310,
          name: 'OUTBACK HOARD',
          short: '195px pull + Enemy KOs drop +2C',
          detail: '195px pull, 18s Magnet, every 2nd Fever coin 2X & KO drops +2C'
        }
      ]
    },
    {
      id: 'boots',
      name: 'KANGAROO BOOTS',
      tagline: 'Fast Dash, Air-Dash & Permanent Triple-Jump',
      icon: 'assets/bushrun/power_boots.png',
      imgKey: 'runPowerBoots',
      accent: '#62ff7a',
      maxLevel: 4,
      baseLevel: 0,
      tiers: [
        {
          tier: 1,
          cost: 45,
          name: 'QUICK DASH',
          short: '25% faster Dash + longer power-ups',
          detail: 'Faster Dash recharge, wider smash window & +2s power-ups'
        },
        {
          tier: 2,
          cost: 110,
          name: 'SPRING STEP',
          short: 'Higher bounce + Stomp resets Dash',
          detail: 'Boosted jump & bounce, stomp resets Air-Dash & +4s power-ups'
        },
        {
          tier: 3,
          cost: 200,
          name: 'TWIN AIR-DASH',
          short: '2 Air-Dashes per jump',
          detail: 'Unlock 2 mid-air Dashes per jump + stronger Slide speed'
        },
        {
          tier: 4,
          cost: 330,
          name: 'ROO MASTER',
          short: 'Permanent Triple-Jump + Max Power-Ups',
          detail: 'Permanent Triple-Jump always active + Boots grant Quad-Jump (+6s)'
        }
      ]
    }
  ];

  const ROMAN_TIERS = ['0', 'I', 'II', 'III', 'IV'];

  const BushRunMeta = {
    defaultState() {
      return {
        schemaVersion: 2,
        coinBank: 0,
        totalCoins: 0,
        totalKos: 0,
        totalSlides: 0,
        totalBarrels: 0,
        totalEagles: 0,
        totalFevers: 0,
        bestMeters: 0,
        maxBiome: 1,
        missionIndex: 0,
        upgrades: {
          vegemite: 0,
          magnet: 0,
          boots: 0
        }
      };
    },
    load() {
      const def = this.defaultState();
      try {
        const raw = localStorage.getItem(BUSH_META_STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            const rawUp = p.upgrades || {};
            let upgrades;
            if ((Number(p.schemaVersion) || 1) >= 2) {
              upgrades = {
                vegemite: Math.max(0, Math.min(4, Number(rawUp.vegemite) || 0)),
                magnet: Math.max(0, Math.min(4, Number(rawUp.magnet) || 0)),
                boots: Math.max(0, Math.min(4, Number(rawUp.boots) || 0))
              };
            } else {
              // Clean one-time migration from legacy 5-item v1 shop -> 3-item tiered v2 shop!
              upgrades = {
                vegemite: (Number(rawUp.startShield) || 0) >= 1 ? 1 : 0,
                magnet: Math.max(0, Math.min(4, (Number(rawUp.magnet) || 1) - 1)),
                boots: Math.max(0, Math.min(4, (Number(rawUp.boots) || 1) - 1))
              };
            }
            return {
              ...def,
              schemaVersion: 2,
              coinBank: Math.max(0, Number(p.coinBank) || 0),
              totalCoins: Math.max(0, Number(p.totalCoins) || 0),
              totalKos: Math.max(0, Number(p.totalKos) || 0),
              totalSlides: Math.max(0, Number(p.totalSlides) || 0),
              totalBarrels: Math.max(0, Number(p.totalBarrels) || 0),
              totalEagles: Math.max(0, Number(p.totalEagles) || 0),
              totalFevers: Math.max(0, Number(p.totalFevers) || 0),
              bestMeters: Math.max(0, Number(p.bestMeters) || 0),
              maxBiome: Math.max(1, Number(p.maxBiome) || 1),
              missionIndex: Math.max(0, Math.min(BUSH_MISSIONS.length, Number(p.missionIndex) || 0)),
              upgrades
            };
          }
        }
      } catch (e) {}
      return def;
    },
    save(meta) {
      try {
        const clean = { ...meta, schemaVersion: 2 };
        localStorage.setItem(BUSH_META_STORAGE_KEY, JSON.stringify(clean));
      } catch (e) {}
    },
    reset() {
      try {
        localStorage.removeItem(BUSH_META_STORAGE_KEY);
      } catch (e) {}
      return this.defaultState();
    },
    getRomanTier(lv) {
      return ROMAN_TIERS[Math.max(0, Math.min(4, lv || 0))] || '0';
    },
    getGearLevel(meta, id) {
      const m = meta || this.load();
      return Math.max(0, Math.min(4, Number((m.upgrades && m.upgrades[id]) || 0)));
    },
    getPermanentMultiplier(meta) {
      const m = meta || this.load();
      return 1 + Math.min(9, Math.max(0, m.missionIndex || 0));
    },
    getActiveMission(meta) {
      const m = meta || this.load();
      const idx = m.missionIndex || 0;
      if (idx >= BUSH_MISSIONS.length) return null;
      const spec = BUSH_MISSIONS[idx];
      return {
        ...spec,
        index: idx,
        current: Math.min(spec.target, Math.max(0, m[spec.stat] || 0))
      };
    },
    getUpgradeCatalog() {
      return BUSH_UPGRADES;
    },
    getNextTierSpec(meta, id) {
      const spec = BUSH_UPGRADES.find((u) => u.id === id);
      if (!spec) return null;
      const curLv = this.getGearLevel(meta, id);
      if (curLv >= spec.maxLevel) return null;
      return spec.tiers[curLv] || null;
    },
    getCurrentTierSpec(meta, id) {
      const spec = BUSH_UPGRADES.find((u) => u.id === id);
      if (!spec) return null;
      const curLv = this.getGearLevel(meta, id);
      if (curLv <= 0) return null;
      return spec.tiers[curLv - 1] || null;
    },
    getUpgradeCost(meta, id) {
      const nextTier = this.getNextTierSpec(meta, id);
      return nextTier ? nextTier.cost : null;
    },
    buyUpgrade(id) {
      const meta = this.load();
      const spec = BUSH_UPGRADES.find((u) => u.id === id);
      if (!spec) return { ok: false, meta };
      const nextTier = this.getNextTierSpec(meta, id);
      if (!nextTier || meta.coinBank < nextTier.cost) return { ok: false, meta };
      meta.coinBank -= nextTier.cost;
      meta.upgrades[id] = nextTier.tier;
      this.save(meta);
      return { ok: true, meta, level: nextTier.tier, tierSpec: nextTier };
    },
    getPowerDuration(meta, kind) {
      const magLv = this.getGearLevel(meta, 'magnet');
      const bootsLv = this.getGearLevel(meta, 'boots');
      const powerBonus = bootsLv >= 4 ? 6 : bootsLv >= 2 ? 4 : bootsLv >= 1 ? 2 : 0;
      if (kind === 'magnet') {
        if (magLv >= 4) return 18;
        if (magLv >= 2) return 15;
        if (magLv >= 1) return 12;
        return 9;
      }
      if (kind === 'eagle') return 5.5 + (bootsLv >= 4 ? 3.6 : bootsLv >= 2 ? 2.4 : bootsLv >= 1 ? 1.2 : 0);
      if (kind === 'boots') return 10 + powerBonus;
      if (kind === 'multiplier') return 10 + powerBonus;
      return 10;
    }
  };

  const BUSH_BIOMES = [
    {
      index: 0,
      id: 'daylight',
      name: 'GUMTREE MEADOW',
      subtitle: 'JUMP, SLIDE, DASH & STOMP DROP BEARS!',
      minScore: 0,
      musicKey: 'story',
      bgKey: 'bgDay',
      groundKey: 'runGroundMeadow',
      skyTop: '#7cc46e',
      skyBottom: '#d8f2a8',
      groundColor: '#4c7026',
      groundAccent: '#78ad34',
      grassColor: '#87bf3b',
      tint: 'rgba(18, 42, 16, 0.12)',
      accent: '#ffd22b'
    },
    {
      index: 1,
      id: 'dusk',
      name: 'RED-DIRT GORGE',
      subtitle: 'CANYON BOULDERS, ECHIDNAS & BARRELS!',
      minScore: 350,
      musicKey: 'gorge',
      bgKey: 'storyBgGorge',
      groundKey: 'runGroundGorge',
      skyTop: '#5c2448',
      skyBottom: '#f0873c',
      groundColor: '#8f4422',
      groundAccent: '#c46431',
      grassColor: '#d9933b',
      tint: 'rgba(42, 14, 10, 0.14)',
      accent: '#ff9c3b'
    },
    {
      index: 2,
      id: 'billabong',
      name: 'BILLABONG CROSSING',
      subtitle: 'HOP CROCS & RIDE LEAF SPRINGS!',
      minScore: 800,
      musicKey: 'billabong',
      bgKey: 'storyBgBillabong',
      groundKey: 'runGroundBillabong',
      skyTop: '#166375',
      skyBottom: '#6fd8d0',
      groundColor: '#2e614e',
      groundAccent: '#489172',
      grassColor: '#66c289',
      tint: 'rgba(8, 36, 44, 0.14)',
      accent: '#4af2ff'
    },
    {
      index: 3,
      id: 'night',
      name: 'BRAMBLE HOLLOW',
      subtitle: 'SNAKES BELOW • DROP BEARS ABOVE!',
      minScore: 1350,
      musicKey: 'hollow',
      bgKey: 'storyBgHollow',
      groundKey: 'runGroundHollow',
      skyTop: '#0b142c',
      skyBottom: '#1c375e',
      groundColor: '#1e2c36',
      groundAccent: '#334d5c',
      grassColor: '#4a7a78',
      tint: 'rgba(10, 12, 34, 0.22)',
      accent: '#c27dff'
    },
    {
      index: 4,
      id: 'bloodmoon',
      name: 'BLOOD-MOON CITADEL',
      subtitle: 'FULL-SPEED OUTBACK MASTERY!',
      minScore: 2000,
      musicKey: 'boss',
      bgKey: 'storyBgCitadel',
      groundKey: 'runGroundCitadel',
      skyTop: '#290608',
      skyBottom: '#8f1b14',
      groundColor: '#3a1a16',
      groundAccent: '#6b271c',
      grassColor: '#c44a2a',
      tint: 'rgba(32, 6, 12, 0.20)',
      accent: '#ff5938'
    }
  ];

  class BushRunMode extends global.DBS.BaseMode {
    constructor(game, modeConfig) {
      super(game, modeConfig);
      this.groundY = 582;
      this.runner = null;
      this.lockBiomeIndex = null;

      this.obstacles = [];
      this.launchedEnemies = [];
      this.squashedBears = [];
      this.platforms = [];
      this.springs = [];
      this.dashGates = [];
      this.barrels = [];
      this.coins = [];
      this.pickups = [];
      this.debris = [];

      this.speed = 270;
      this.distance = 0;
      this.animTime = 0;
      this.nextPatternDist = 360;
      this.patternCount = 0;
      this.patternsSinceBarrel = 0;
      this.patternsSinceGate = 0;
      this.lastPatternChoice = '';
      this.pickupTimer = 13;
      this.nextMilestone = 100;

      this.coinCombo = 0;
      this.comboTimer = 0;
      this.feverTimer = 0;
      this.coinsCollected = 0;
      this.koCount = 0;
      this.meta = BushRunMeta.load();
      this.powerUps = { magnet: 0, magnetMax: 9, eagle: 0, eagleMax: 5.5, multiplier: 0, multiplierMax: 10, boots: 0, bootsMax: 10 };
      this.eagleCoinTimer = 0;
      this.chaser = { x: -96, targetX: -96, threatTimer: 0, lungeAnim: 0 };
      this.runCoinsBanked = false;
      this.shockwaves = [];
      this.shieldRechargeDist = 0;
      this.bonusCoinCounter = 0;
      this.magnetPullingThisFrame = false;

      this.scroll = { bg: 0, ground: 0, fore: 0 };
      this.stageIndex = 0;
      this.prevStageIndex = 0;
      this.stageFade = 1;
    }

    _getGearLevel(id) {
      if (this.lockBiomeIndex != null || !this.meta) return 0;
      return BushRunMeta.getGearLevel(this.meta, id);
    }

    shouldShowTouchControls() {
      // Bush Run uses clean direct screen gestures (Tap/Swipe Up = Jump, Swipe Down = Slide/Drop, Swipe Right = Dash) — ZERO on-screen pads!
      return false;
    }

    refreshMeta() {
      if (this.lockBiomeIndex != null) return;
      this.meta = BushRunMeta.load();
    }

    reset() {
      super.reset();
      this.speed = 270;
      this.distance = 0;
      this.animTime = 0;
      this.nextPatternDist = 360;
      this.patternCount = 0;
      this.patternsSinceBarrel = 0;
      this.patternsSinceGate = 0;
      this.lastPatternChoice = '';
      this.pickupTimer = 10.5;
      this.nextMilestone = 100;
      this.stageIndex = this.lockBiomeIndex != null ? this.lockBiomeIndex : 0;
      this.prevStageIndex = this.stageIndex;
      this.stageFade = 1;

      this.coinCombo = 0;
      this.comboTimer = 0;
      this.feverTimer = 0;
      this.coinsCollected = 0;
      this.koCount = 0;
      this.meta = BushRunMeta.load();
      this.powerUps = {
        magnet: 0,
        magnetMax: BushRunMeta.getPowerDuration(this.meta, 'magnet'),
        eagle: 0,
        eagleMax: BushRunMeta.getPowerDuration(this.meta, 'eagle'),
        multiplier: 0,
        multiplierMax: BushRunMeta.getPowerDuration(this.meta, 'multiplier'),
        boots: 0,
        bootsMax: BushRunMeta.getPowerDuration(this.meta, 'boots')
      };
      this.eagleCoinTimer = 0;
      this.chaser = { x: -96, targetX: -96, threatTimer: 0, lungeAnim: 0 };
      this.runCoinsBanked = false;
      this.shockwaves = [];
      this.shieldRechargeDist = 0;
      this.bonusCoinCounter = 0;
      this.magnetPullingThisFrame = false;

      this.obstacles.length = 0;
      this.launchedEnemies.length = 0;
      this.squashedBears.length = 0;
      this.platforms.length = 0;
      this.springs.length = 0;
      this.dashGates.length = 0;
      this.barrels.length = 0;
      this.coins.length = 0;
      this.pickups.length = 0;
      this.debris.length = 0;
      this.scroll = { bg: 0, ground: 0, fore: 0 };

      const vegLv = this._getGearLevel('vegemite');
      const bootsLv = this._getGearLevel('boots');
      const startLives = vegLv >= 3 ? 4 : 3;
      const maxAirDashes = bootsLv >= 3 ? 2 : 1;

      this.runner = {
        x: 118,
        y: this.groundY,
        vy: 0,
        grounded: true,
        onPlatform: false,
        ducking: false,
        slideAttackTimer: 0,
        slideCooldown: 0,
        dropThroughTimer: 0,
        jumpsUsed: 0,
        maxJumps: bootsLv >= 4 ? 3 : 2,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        airDashUsed: false,
        airDashesLeft: maxAirDashes,
        maxAirDashes,
        dashMagnetTimer: 0,
        // Refined 2-stage DKC-style Launch Barrel state:
        inBarrel: null,        // Currently seated inside barrel cocking back to fire!
        barrelLoadTimer: 0,
        barrelFlightTimer: 0,  // Active parabolic cannonball flight!
        dustTimer: 0,
        lives: startLives,
        maxLives: startLives,
        invulnTimer: 0,
        shieldActive: vegLv >= 1,
        shieldTimer: 0,
        scaleX: 1,
        scaleY: 1,
        afterimages: []
      };

      const startBiome = this._getBiome(this.stageIndex);
      if (this.lockBiomeIndex == null) {
        const permMult = BushRunMeta.getPermanentMultiplier(this.meta);
        this.game.audio.playMusic(startBiome.musicKey || 'story');
        this.game.effects.showBanner(
          `BIOME 1: ${startBiome.name}`,
          permMult > 1 ? `x${permMult} SCORE MULT • ${startBiome.subtitle}` : startBiome.subtitle,
          2.2
        );
      }
    }

    _getEffectiveMultiplier() {
      if (this.lockBiomeIndex != null) return 1;
      const perm = BushRunMeta.getPermanentMultiplier(this.meta);
      const boost = this.powerUps && this.powerUps.multiplier > 0 ? 2 : 1;
      return perm * boost;
    }

    _addScore(basePts) {
      this.score += basePts * this._getEffectiveMultiplier();
    }

    _recordMissionStat(statKey, deltaOrVal, isMax) {
      if (this.lockBiomeIndex != null || !this.meta) return;
      if (isMax) {
        if (deltaOrVal > (this.meta[statKey] || 0)) this.meta[statKey] = deltaOrVal;
      } else {
        this.meta[statKey] = (this.meta[statKey] || 0) + deltaOrVal;
      }
      // Check if active mission just completed!
      let m = BushRunMeta.getActiveMission(this.meta);
      let completedAny = false;
      while (m && m.current >= m.target) {
        this.meta.missionIndex++;
        this.meta.coinBank = (this.meta.coinBank || 0) + m.reward;
        completedAny = true;
        const newMult = BushRunMeta.getPermanentMultiplier(this.meta);
        this.game.audio.playSfx('clear');
        this.game.audio.playSfx('star');
        this.game.effects.triggerFlash('#ffd22b', 0.25);
        this.game.effects.showBanner(
          '★ MISSION COMPLETE! ★',
          `x${newMult} SCORE MULT • +${m.reward} BANK COINS!`,
          2.6
        );
        m = BushRunMeta.getActiveMission(this.meta);
      }
      if (completedAny) BushRunMeta.save(this.meta);
    }

    _bankRunProgress() {
      if (this.lockBiomeIndex != null || this.runCoinsBanked || !this.meta) return;
      this.runCoinsBanked = true;
      this.meta.coinBank = (this.meta.coinBank || 0) + this.coinsCollected;
      BushRunMeta.save(this.meta);
    }

    _getBiome(idx) {
      return BUSH_BIOMES[Math.max(0, Math.min(BUSH_BIOMES.length - 1, idx || 0))];
    }

    _computeBiomeIndex(scoreVal) {
      let idx = 0;
      for (let i = 0; i < BUSH_BIOMES.length; i++) {
        if (scoreVal >= BUSH_BIOMES[i].minScore) idx = i;
      }
      return idx;
    }

    update(dt, input) {
      const audio = this.game.audio;
      const effects = this.game.effects;
      const r = this.runner;

      this.animTime += dt;

      // Smooth progressive speed ramp across the full 5-biome Outback journey (268 -> 470 px/s)
      const metersNow = Math.floor(this.distance / 12);
      const baseSpeed = Math.min(470, 268 + metersNow * 0.22);
      let targetSpeed = baseSpeed;
      if (this.powerUps.eagle > 0) {
        targetSpeed = baseSpeed + 220;
      } else if (r.inBarrel) {
        targetSpeed = baseSpeed * 0.18; // Brief tense slow-mo beat while cocking inside barrel!
      } else if (r.barrelFlightTimer > 0) {
        targetSpeed = baseSpeed + 225;
      } else if (r.dashTimer > 0) {
        targetSpeed = baseSpeed + 160;
      } else if (this.feverTimer > 0) {
        targetSpeed = baseSpeed + 24;
      }
      this.speed += (targetSpeed - this.speed) * Math.min(1, dt * (r.inBarrel ? 14 : 5.5));

      const dx = this.speed * dt;
      this.distance += dx;
      this._addScore(dt * (this.feverTimer > 0 ? 7.0 : 5.2));

      const vegLv = this._getGearLevel('vegemite');
      const magLv = this._getGearLevel('magnet');
      const bootsLv = this._getGearLevel('boots');
      const maxAirDashes = bootsLv >= 3 ? 2 : 1;
      r.maxAirDashes = maxAirDashes;

      // Vegemite Jar Tier IV: Auto-refill Vegemite Shield every 300m while unshielded!
      if (vegLv >= 4) {
        if (!r.shieldActive) {
          this.shieldRechargeDist += dx;
          if (this.shieldRechargeDist >= 3600) {
            this.shieldRechargeDist = 0;
            r.shieldActive = true;
            audio.playSfx('star');
            audio.playTone('shield');
            effects.triggerFlash('#ffd22b', 0.24);
            effects.spawnBurst(r.x, r.y - 44, '#ffd22b', 20);
            effects.addPopup(r.x + 14, r.y - 88, 'VEGEMITE REFILL!', '#ffd22b', 12);
          }
        } else {
          this.shieldRechargeDist = 0;
        }
      }

      // Live Distance Mission Tracking!
      const updatedMeters = Math.floor(this.distance / 12);
      if (updatedMeters > (this.meta.bestMeters || 0)) {
        this._recordMissionStat('bestMeters', updatedMeters, true);
      }

      // Tick Outback Power-Up Timers (Magnet, Eagle Sky-Soar, 2x Multiplier, Kangaroo Boots!)
      if (this.powerUps.magnet > 0) this.powerUps.magnet = Math.max(0, this.powerUps.magnet - dt);
      if (this.powerUps.multiplier > 0) this.powerUps.multiplier = Math.max(0, this.powerUps.multiplier - dt);
      const baseMaxJumps = bootsLv >= 4 ? 3 : 2;
      if (this.powerUps.boots > 0) {
        this.powerUps.boots = Math.max(0, this.powerUps.boots - dt);
        r.maxJumps = baseMaxJumps + 1; // 3 jumps normally, 4 with Tier IV Roo Master!
      } else {
        r.maxJumps = baseMaxJumps;
      }

      // Expand golden Vegemite Shockwave rings
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += dt * 780;
        sw.alpha -= dt * 2.4;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.coinCombo = 0;
      }

      // Update Relentless Chaser Drop Bear (Temple Run / Subway Surfers tension after a stumble!)
      if (this.lockBiomeIndex == null && this.chaser) {
        if (this.chaser.threatTimer > 0) {
          this.chaser.threatTimer = Math.max(0, this.chaser.threatTimer - dt);
          this.chaser.targetX = 44 + Math.sin(this.animTime * 8.5) * 6;
          if (this.chaser.threatTimer <= 0) {
            this._addScore(15);
            effects.addPopup(r.x + 16, r.y - 84, 'ESCAPED CHASER! +15', '#42e66a', 10);
          }
        } else {
          this.chaser.targetX = -96;
        }
        this.chaser.x += (this.chaser.targetX - this.chaser.x) * Math.min(1, dt * 4.2);
      }

      // 250-Point / 100-Point Milestones
      if (this.score >= this.nextMilestone) {
        audio.playTone('stageUp');
        effects.addPopup(this.cfg.WIDTH / 2, 152, `${this.nextMilestone} PTS!`, '#ffd22b', 13);
        this.nextMilestone += this.nextMilestone >= 500 ? 250 : 100;
      }

      // 5-Biome Progression (distance-paced so multipliers never rush biomes!) & Story-Mode Music Crossfade!
      const biomeScoreEquiv = Math.round(updatedMeters * 1.8);
      const targetStage = this.lockBiomeIndex != null ? this.lockBiomeIndex : this._computeBiomeIndex(biomeScoreEquiv);
      if (targetStage !== this.stageIndex) {
        this.prevStageIndex = this.stageIndex;
        this.stageIndex = targetStage;
        this.stageFade = 0;
        const nextBiome = this._getBiome(targetStage);
        audio.playSfx('star');
        if (this.lockBiomeIndex == null && nextBiome.musicKey) audio.playMusic(nextBiome.musicKey);
        effects.showBanner(`BIOME ${targetStage + 1}: ${nextBiome.name}`, nextBiome.subtitle, 2.5);
        this._recordMissionStat('maxBiome', targetStage + 1, true);
        // Clean breather gap on biome shift!
        this.nextPatternDist = Math.max(this.nextPatternDist, this.distance + 340);
      }
      // Slow, lush ~4.5-second scenic background & terrain crossfade!
      if (this.stageFade < 1) this.stageFade = Math.min(1, this.stageFade + dt * 0.22);

      // Parallax scroll (ground aligned cleanly to 128px seamless tiles!)
      this.scroll.bg += dx * 0.22;
      this.scroll.ground = (this.scroll.ground + dx) % 128;
      this.scroll.fore = (this.scroll.fore + dx * 1.16) % 288;

      // Update particles / launched enemies / debris
      for (let i = this.launchedEnemies.length - 1; i >= 0; i--) {
        const lb = this.launchedEnemies[i];
        lb.x += lb.vx * dt;
        lb.vy += 1450 * dt;
        lb.y += lb.vy * dt;
        lb.rot += lb.vrot * dt;
        lb.timer -= dt;
        if (lb.timer <= 0) this.launchedEnemies.splice(i, 1);
      }
      for (let i = this.squashedBears.length - 1; i >= 0; i--) {
        const sb = this.squashedBears[i];
        sb.x -= dx;
        sb.timer -= dt;
        if (sb.timer <= 0) this.squashedBears.splice(i, 1);
      }
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 1200 * dt;
        d.rot += d.vrot * dt;
        d.life -= dt;
        if (d.life <= 0) this.debris.splice(i, 1);
      }

      // Runner Timers & Squash/Stretch Recovery
      if (r.invulnTimer > 0) r.invulnTimer = Math.max(0, r.invulnTimer - dt);
      if (r.dashCooldown > 0) r.dashCooldown = Math.max(0, r.dashCooldown - dt);
      if (r.dashMagnetTimer > 0) r.dashMagnetTimer = Math.max(0, r.dashMagnetTimer - dt);
      if (r.slideCooldown > 0) r.slideCooldown = Math.max(0, r.slideCooldown - dt);
      if (r.dropThroughTimer > 0) r.dropThroughTimer = Math.max(0, r.dropThroughTimer - dt);
      r.scaleX += (1 - r.scaleX) * Math.min(1, dt * 15);
      r.scaleY += (1 - r.scaleY) * Math.min(1, dt * 15);
      for (let i = r.afterimages.length - 1; i >= 0; i--) {
        r.afterimages[i].alpha -= dt * 5.2;
        r.afterimages[i].x -= dx * 0.65;
        if (r.afterimages[i].alpha <= 0) r.afterimages.splice(i, 1);
      }

      // ==================== GOLDEN EAGLE SKY-SOAR (OUTBACK JETPACK POWER-UP!) ====================
      if (this.powerUps.eagle > 0) {
        this.powerUps.eagle = Math.max(0, this.powerUps.eagle - dt);
        const soarY = 205 + Math.sin(this.animTime * 4.5) * 18;
        r.y += (soarY - r.y) * Math.min(1, dt * 8);
        r.vy = 0;
        r.grounded = false;
        r.onPlatform = false;
        r.ducking = false;
        r.inBarrel = null;
        r.barrelFlightTimer = 0;
        r.jumpsUsed = 0;
        r.airDashUsed = false;
        r.airDashesLeft = maxAirDashes;
        r.invulnTimer = Math.max(r.invulnTimer, 0.35);
        // Stream an undulating golden river of sky Gum Coins!
        this.eagleCoinTimer -= dt;
        if (this.eagleCoinTimer <= 0 && this.powerUps.eagle > 0.65) {
          this.eagleCoinTimer = 0.14;
          const cy = 172 + Math.sin(this.animTime * 5.2) * 34;
          this.coins.push({ x: this.cfg.WIDTH + 34, y: cy, phase: this.animTime * 3 });
        }
        if (this.powerUps.eagle <= 0) {
          // Graceful safe descent with generous landing shield & obstacle clear!
          r.invulnTimer = Math.max(r.invulnTimer, 1.35);
          r.vy = 60;
          this.nextPatternDist = Math.max(this.nextPatternDist, this.distance + 420);
          effects.addPopup(r.x + 20, r.y - 44, 'SAFE LANDING!', '#ffd22b', 10);
        }
      } else if (r.inBarrel) {
        const br = r.inBarrel;
        r.barrelLoadTimer -= dt;
        br.recoil = Math.min(1, br.recoil + dt * 5.5);
        r.y = br.y + 42;
        r.vy = 0;
        r.grounded = false;
        r.ducking = false;
        // Fire cleanly when cock timer finishes OR instantly if player taps Jump/Dash!
        if (r.barrelLoadTimer <= 0 || input.jumpPressed || input.dashPressed) {
          this._fireFromBarrel(br);
        }
      } else if (r.barrelFlightTimer > 0) {
        // Real parabolic Cannonball Arc!
        r.barrelFlightTimer = Math.max(0, r.barrelFlightTimer - dt);
        r.vy = Math.min(720, r.vy + 1160 * dt);
        r.y += r.vy * dt;
        if (r.y < 110) { r.y = 110; if (r.vy < 0) r.vy = 0; }
        r.grounded = false;
        r.onPlatform = false;
        r.afterimages.push({ x: r.x, y: r.y, alpha: 0.85, gold: true });

        if (r.y >= this.groundY) {
          r.y = this.groundY;
          r.vy = 0;
          r.grounded = true;
          r.barrelFlightTimer = 0;
        }
        if (r.barrelFlightTimer <= 0) {
          // Graceful exit with Double-Jump + Air-Dash refreshed & brief landing grace!
          r.invulnTimer = Math.max(r.invulnTimer, 0.55);
          r.jumpsUsed = r.grounded ? 0 : 1;
          r.airDashUsed = false;
          r.airDashesLeft = maxAirDashes;
          r.scaleX = 1.15;
          r.scaleY = 0.88;
        }
      } else {
        // ==================== CORE ENDLESS-RUNNER MOVEMENT KIT ====================
        // One-Button Dash [SHIFT/X] OR Double-Tap Right -> Crisp Forward Burst + Dash-KO + Coin Magnet!
        const wantsDash = input.dashPressed || input.miniDashDir !== 0;
        const dashCooldownMax = bootsLv >= 1 ? 0.38 : 0.52;
        const dashDuration = bootsLv >= 1 ? 0.25 : 0.20;
        const canAirDash = r.airDashesLeft > 0;
        if (wantsDash && r.dashCooldown <= 0 && r.dashTimer <= 0 && (r.grounded || canAirDash)) {
          r.dashTimer = dashDuration;
          r.dashCooldown = dashCooldownMax;
          r.dashMagnetTimer = bootsLv >= 1 ? 0.88 : 0.72;
          r.ducking = false;
          r.slideAttackTimer = 0;
          if (!r.grounded) {
            r.airDashesLeft = Math.max(0, r.airDashesLeft - 1);
            r.airDashUsed = r.airDashesLeft <= 0;
          }
          r.vy = Math.min(r.vy, 0);
          r.scaleX = 1.26;
          r.scaleY = 0.80;
          audio.playSfx('dash');
          effects.triggerShake(3, 0.08);
          effects.spawnDashTrail(r.x, r.y - 44, 1);
          effects.spawnBurst(r.x - 16, r.y - 36, '#5cd6ff', 10);
        }

        // Dash-Slide Cancel (press Down during Dash!)
        if (r.grounded && input.duckHeld && r.dashTimer > 0) {
          r.dashTimer = 0;
          r.ducking = true;
          r.slideAttackTimer = bootsLv >= 3 ? 0.54 : 0.44;
          r.slideCooldown = 0.34;
          audio.playSfx('dash', { rate: 1.18 });
          effects.spawnBurst(r.x - 14, r.y - 8, '#5cd6ff', 10);
          effects.addPopup(r.x + 12, r.y - 54, 'DASH SLIDE!', '#5cd6ff', 10);
        }

        if (r.dashTimer > 0) {
          r.dashTimer = Math.max(0, r.dashTimer - dt);
          r.vy = 0;
          r.afterimages.push({ x: r.x, y: r.y, alpha: 0.74 });
        }

        // Coyote Time & Jump Buffer
        if (r.grounded) {
          r.coyoteTimer = 0.115;
          r.jumpsUsed = 0;
          r.airDashUsed = false;
          r.airDashesLeft = maxAirDashes;
        } else if (r.coyoteTimer > 0) {
          r.coyoteTimer = Math.max(0, r.coyoteTimer - dt);
        }

        if (input.jumpPressed) r.jumpBufferTimer = 0.14;
        else if (r.jumpBufferTimer > 0) r.jumpBufferTimer = Math.max(0, r.jumpBufferTimer - dt);

        // One-way branch drop-through (Down+Jump OR fresh Swipe-Down while standing on a branch!) vs Running Speed-Slide!
        let dropped = false;
        if (r.onPlatform && ((input.duckHeld && input.jumpPressed) || input.downPressed)) {
          r.onPlatform = false;
          r.grounded = false;
          r.ducking = false;
          r.dropThroughTimer = 0.22;
          r.y += 10;
          r.vy = 220;
          r.jumpBufferTimer = 0;
          dropped = true;
        }

        const wantsDuck = !dropped && input.duckHeld && r.grounded && r.dashTimer <= 0;
        if (wantsDuck && !r.ducking && r.slideCooldown <= 0) {
          r.slideAttackTimer = bootsLv >= 3 ? 0.52 : 0.42;
          r.slideCooldown = 0.36;
          r.scaleX = 1.20;
          r.scaleY = 0.82;
          audio.playSfx('move', { rate: 1.22, volume: 0.38 });
          effects.spawnBurst(r.x - 14, r.y - 6, '#ffd22b', 7);
        }
        r.ducking = wantsDuck;
        if (r.slideAttackTimer > 0) {
          r.slideAttackTimer = Math.max(0, r.slideAttackTimer - dt);
          if (!r.ducking) r.slideAttackTimer = 0;
        }

        // Jump, Super-Boots Jump & Double/Triple/Quad-Jump!
        const hasBoots = this.powerUps.boots > 0;
        if (!dropped && r.jumpBufferTimer > 0) {
          if (r.coyoteTimer > 0) {
            r.vy = hasBoots ? (bootsLv >= 4 ? -885 : -860) : (bootsLv >= 2 ? -780 : -745);
            r.grounded = false;
            r.onPlatform = false;
            r.ducking = false;
            r.slideAttackTimer = 0;
            r.coyoteTimer = 0;
            r.jumpBufferTimer = 0;
            r.jumpsUsed = 1;
            r.scaleX = 0.82;
            r.scaleY = 1.24;
            audio.playSfx(hasBoots || bootsLv >= 2 ? 'spring' : 'move', {
              rate: hasBoots ? 1.18 : 1.12,
              volume: hasBoots ? 0.55 : 0.4
            });
            effects.spawnBurst(r.x, r.y - 4, hasBoots || bootsLv >= 4 ? '#62ff7a' : '#ffd22b', hasBoots ? 12 : 8);
          } else if (r.jumpsUsed < r.maxJumps) {
            r.vy = hasBoots ? -755 : (bootsLv >= 2 ? -695 : -665);
            r.jumpBufferTimer = 0;
            r.jumpsUsed++;
            r.ducking = false;
            r.scaleX = 0.84;
            r.scaleY = 1.18;
            audio.playTone('closeCall');
            effects.spawnBurst(r.x, r.y - 16, hasBoots || r.jumpsUsed >= 3 ? '#ffd22b' : '#5cff6d', 12);
          }
        }

        // Modern Fluid Gravity (Apex Hang-Time + Smooth Variable Jump Cut + Fast-Fall!)
        if (r.dashTimer <= 0) {
          let grav = 1920;
          if (!r.grounded && !input.jumpHeld && r.vy < -180) grav = 3350;
          else if (!r.grounded && input.duckHeld) grav = 3250;
          else if (!r.grounded && Math.abs(r.vy) < 135) grav *= 0.62;
          else if (!r.grounded && r.vy > 135) grav = 2240;
          r.vy = Math.min(920, r.vy + grav * dt);
        }

        const prevY = r.y;
        r.y += r.vy * dt;
        if (r.y < 105) { r.y = 105; if (r.vy < 0) r.vy = 0; }
        r.grounded = false;
        r.onPlatform = false;

        // Ground landing
        if (r.y >= this.groundY) {
          r.y = this.groundY;
          r.vy = 0;
          r.grounded = true;
        }

        // Elevated One-Way Eucalyptus Branches
        if (r.vy >= 0 && r.dropThroughTimer <= 0) {
          for (let i = 0; i < this.platforms.length; i++) {
            const pl = this.platforms[i];
            if (r.x + 16 > pl.x && r.x - 16 < pl.x + pl.w && prevY <= pl.y + 18 && r.y >= pl.y) {
              r.y = pl.y;
              r.vy = 0;
              r.grounded = true;
              r.onPlatform = true;
            }
          }
        }

        // Running / Sliding Dust Puffs
        r.dustTimer -= dt;
        if (r.grounded && r.dustTimer <= 0) {
          r.dustTimer = r.ducking ? 0.065 : 0.14;
          effects.particles.push({
            x: r.x - 12,
            y: r.y - 4,
            vx: -70 - Math.random() * 40,
            vy: -28 - Math.random() * 25,
            life: 0.24,
            maxLife: 0.24,
            size: r.ducking ? 6 : 4,
            color: r.ducking ? '#ffd22b' : '#c9b485',
            gravity: 110
          });
        }
      }

      // ==================== FAIR PATTERN SPAWNER & OUTBACK POWER-UP CADENCE ====================
      if (this.powerUps.eagle <= 0 && this.distance >= this.nextPatternDist) {
        this._spawnFairPattern();
      }

      // Rich Outback Power-Up Spawner (Boomerang Magnet, Eagle Sky-Soar, 2x Star, Kangaroo Boots, Shield & Hearts!)
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0 && this.powerUps.eagle <= 0) {
        this.pickupTimer = this.lockBiomeIndex != null ? 14 + Math.random() * 5 : 9.5 + Math.random() * 4.5;
        let kind;
        if (this.lockBiomeIndex != null) {
          kind = r.lives < r.maxLives && Math.random() < 0.45 ? 'heart' : 'shield';
        } else {
          const roll = Math.random();
          const shieldCut = vegLv >= 3 ? 0.45 : 0.38;
          if (r.lives < r.maxLives && roll < 0.22) kind = 'heart';
          else if (!r.shieldActive && roll < shieldCut) kind = 'shield';
          else if (roll < 0.58) kind = 'magnet';
          else if (roll < 0.74) kind = 'boots';
          else if (roll < 0.87) kind = 'multiplier';
          else kind = 'eagle';
        }
        this.pickups.push({
          x: this.cfg.WIDTH + 54,
          y: this.groundY - (Math.random() < 0.55 ? 64 : 148),
          kind,
          phase: Math.random() * 6
        });
      }

      // ==================== SCROLL & INTERACT WITH WORLD PROPS ====================
      const rBox = this._getRunnerBox();
      const isCannonball = r.barrelFlightTimer > 0;

      // Platforms
      for (let i = this.platforms.length - 1; i >= 0; i--) {
        this.platforms[i].x -= dx;
        if (this.platforms[i].x + this.platforms[i].w < -60) this.platforms.splice(i, 1);
      }

      // Gum-Leaf Trampolines & Red Mushroom Springs
      for (let i = this.springs.length - 1; i >= 0; i--) {
        const sp = this.springs[i];
        sp.x -= dx;
        if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt);
        if (
          !r.inBarrel &&
          r.barrelFlightTimer <= 0 &&
          r.vy >= -40 &&
          r.x + 18 > sp.x &&
          r.x - 18 < sp.x + sp.w &&
          r.y >= sp.y &&
          r.y <= sp.y + sp.h + 16
        ) {
          r.vy = -955;
          r.grounded = false;
          r.onPlatform = false;
          r.jumpsUsed = 1;
          r.airDashUsed = false;
          r.airDashesLeft = maxAirDashes;
          r.scaleX = 0.78;
          r.scaleY = 1.26;
          sp.anim = 0.32;
          audio.playSfx('spring');
          effects.spawnBurst(sp.x + sp.w / 2, sp.y, '#92de4c', 12);
          effects.addPopup(sp.x + sp.w / 2, sp.y - 24, 'BOING!', '#92de4c', 10);
        }
        if (sp.x + sp.w < -80) this.springs.splice(i, 1);
      }

      // Refined Wooden Launch Barrels (High-Road Bonus!)
      for (let i = this.barrels.length - 1; i >= 0; i--) {
        const br = this.barrels[i];
        if (r.inBarrel !== br) {
          br.x -= dx;
        } else {
          // Keep occupied barrel smoothly centered on runner's X while cocking!
          br.x += (r.x - br.x) * Math.min(1, dt * 16);
        }
        br.phase += dt * 3.8;
        if (br.flash > 0) br.flash = Math.max(0, br.flash - dt * 4);

        if (
          !br.used &&
          !r.inBarrel &&
          r.barrelFlightTimer <= 0 &&
          Math.hypot(r.x - br.x, (r.y - 44) - br.y) < 42
        ) {
          br.used = true;
          br.recoil = 0;
          r.inBarrel = br;
          r.barrelLoadTimer = 0.28;
          r.dashTimer = 0;
          r.ducking = false;
          r.grounded = false;
          r.invulnTimer = Math.max(r.invulnTimer, 0.35);
          audio.playSfx('crate', { rate: 1.25, volume: 0.55 });
          effects.spawnBurst(br.x, br.y, '#ffd22b', 10);
        }
        if (br.x < -100 && r.inBarrel !== br) this.barrels.splice(i, 1);
      }

      // Cracked Dash-Break Gates (Always jumpable over OR smashable with Dash/Slide/Cannonball!)
      for (let i = this.dashGates.length - 1; i >= 0; i--) {
        const dg = this.dashGates[i];
        dg.x -= dx;
        if (!dg.broken && !r.inBarrel && this._overlaps(rBox, dg, 6)) {
          if (r.dashTimer > 0 || r.slideAttackTimer > 0 || isCannonball || this.powerUps.eagle > 0) {
            dg.broken = true;
            this._addScore(18);
            const gateCoins = magLv >= 4 ? 6 : 4;
            this.coinsCollected += gateCoins;
            this._recordMissionStat('totalCoins', gateCoins);
            r.airDashUsed = false;
            r.airDashesLeft = maxAirDashes;
            r.dashCooldown = 0;
            for (let k = 0; k < 10; k++) {
              this.debris.push({
                x: dg.x + dg.w / 2, y: dg.y + (k / 10) * dg.h,
                vx: 220 + Math.random() * 240, vy: -(160 + Math.random() * 280),
                size: 8 + (k % 3) * 3, rot: 0, vrot: 10, color: k % 2 === 0 ? '#5cd6ff' : '#d96b38', life: 0.65
              });
            }
            audio.playSfx('crate', { rate: 1.18 });
            effects.triggerShake(6, 0.15);
            effects.spawnBurst(dg.x + dg.w / 2, dg.y + dg.h / 2, '#5cd6ff', 16);
            effects.addPopup(dg.x + 12, dg.y - 12, 'GATE SMASH! +18', '#5cd6ff', 11);
          } else {
            this._hitRunner(dg.x + dg.w / 2, dg.y + dg.h / 2);
            dg.broken = true;
          }
        }
        if (dg.x + dg.w < -60) this.dashGates.splice(i, 1);
      }

      // Coins (Boomerang Magnet Gear Tiers I-IV + Magnet Pickup + Dash/Fever pull!)
      const hasSuperMagnet = this.powerUps.magnet > 0;
      const passiveRadius = magLv >= 4 ? 195 : magLv >= 2 ? 155 : magLv >= 1 ? 110 : 0;
      const tempMagnet = r.dashMagnetTimer > 0 || this.feverTimer > 0 || isCannonball || this.powerUps.eagle > 0;
      const superRadius = magLv >= 2 ? 420 : 340;
      const magnetRadius = hasSuperMagnet ? superRadius : Math.max(passiveRadius, tempMagnet ? 185 : 0);
      const magnetSpeed = hasSuperMagnet ? 17 : tempMagnet ? 13.5 : 10.5;
      const hasMagnet = magnetRadius > 0;
      this.magnetPullingThisFrame = false;

      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.phase += dt * 7;
        c.x -= dx;
        if (hasMagnet && !r.inBarrel) {
          const md = Math.hypot(r.x - c.x, (r.y - 42) - c.y);
          if (md < magnetRadius) {
            this.magnetPullingThisFrame = true;
            c.x += (r.x - c.x) * Math.min(1, dt * magnetSpeed);
            c.y += ((r.y - 42) - c.y) * Math.min(1, dt * magnetSpeed);
          }
        }
        if (!r.inBarrel && Math.hypot(c.x - r.x, c.y - (r.y - 42)) < (hasSuperMagnet ? 46 : magLv >= 1 ? 40 : 36)) {
          let coinGain = 1;
          const feverOrMag = this.feverTimer > 0 || hasSuperMagnet;
          if (feverOrMag && magLv >= 3) {
            this.bonusCoinCounter++;
            const everyN = magLv >= 4 ? 2 : 3;
            if (this.bonusCoinCounter >= everyN) {
              this.bonusCoinCounter = 0;
              coinGain = 2;
              effects.addPopup(c.x, c.y - 14, '+2C!', '#ffd22b', 9);
            }
          }
          this.coinsCollected += coinGain;
          this._recordMissionStat('totalCoins', coinGain);
          const prevCombo = this.coinCombo;
          this.coinCombo = Math.min(5, this.coinCombo + 1);
          this.comboTimer = magLv >= 2 ? 3.1 : 2.6;
          if (this.coinCombo >= 5) {
            if (prevCombo < 5 && this.feverTimer <= 0) {
              this._recordMissionStat('totalFevers', 1);
              effects.addPopup(r.x + 12, r.y - 96, 'OUTBACK FEVER!!', '#ffd22b', 11);
            }
            this.feverTimer = magLv >= 2 ? 6.0 : 4.2;
          }
          const pts = 2 + this.coinCombo;
          this._addScore(pts);
          audio.playSfx('coin', { rate: 1 + this.coinCombo * 0.06 + (coinGain > 1 ? 0.14 : 0) });
          effects.spawnBurst(c.x, c.y, coinGain > 1 ? '#fff176' : '#ffd22b', coinGain > 1 ? 10 : 6);
          this.coins.splice(i, 1);
          continue;
        }
        if (c.x < -40) this.coins.splice(i, 1);
      }

      // Pickups (Boomerang Magnet, Eagle Sky-Soar, 2X Star, Kangaroo Boots, Vegemite Shield & Heart!)
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.phase += dt * 5.2;
        pk.x -= dx;
        if (!r.inBarrel && Math.hypot(pk.x - r.x, pk.y - (r.y - 42)) < 48) {
          if (pk.kind === 'heart') {
            r.lives = Math.min(r.maxLives, r.lives + 1);
            audio.playSfx('star');
            effects.spawnBurst(pk.x, pk.y, '#ff4d6d', 16);
            effects.addPopup(pk.x, pk.y - 20, '+1 HEART!', '#ff4d6d', 12);
          } else if (pk.kind === 'magnet') {
            this.powerUps.magnet = BushRunMeta.getPowerDuration(this.meta, 'magnet');
            this._addScore(10);
            audio.playSfx('star', { rate: 1.1 });
            effects.spawnBurst(pk.x, pk.y, '#47d8ff', 18);
            effects.addPopup(pk.x, pk.y - 22, 'BOOMERANG MAGNET!', '#47d8ff', 11);
          } else if (pk.kind === 'eagle') {
            this.powerUps.eagle = BushRunMeta.getPowerDuration(this.meta, 'eagle');
            this.eagleCoinTimer = 0.05;
            if (this.chaser) this.chaser.threatTimer = 0;
            this._addScore(20);
            this._recordMissionStat('totalEagles', 1);
            audio.playSfx('clear');
            audio.playSfx('dash', { rate: 0.92 });
            effects.triggerFlash('#ffd22b', 0.28);
            effects.triggerShake(7, 0.18);
            effects.spawnBurst(pk.x, pk.y, '#ffd22b', 24);
            effects.addPopup(pk.x, pk.y - 24, 'EAGLE SKY-SOAR!!', '#ffd22b', 12);
          } else if (pk.kind === 'multiplier') {
            this.powerUps.multiplier = BushRunMeta.getPowerDuration(this.meta, 'multiplier');
            this._addScore(15);
            audio.playSfx('star', { rate: 1.24 });
            effects.triggerFlash('#ff73e6', 0.20);
            effects.spawnBurst(pk.x, pk.y, '#ff73e6', 20);
            effects.addPopup(pk.x, pk.y - 22, '2X SCORE STAR!', '#ff73e6', 12);
          } else if (pk.kind === 'boots') {
            this.powerUps.boots = BushRunMeta.getPowerDuration(this.meta, 'boots');
            this._addScore(12);
            audio.playSfx('spring', { rate: 1.15 });
            effects.spawnBurst(pk.x, pk.y, '#62ff7a', 20);
            effects.addPopup(pk.x, pk.y - 22, 'KANGAROO BOOTS!', '#62ff7a', 11);
          } else {
            r.shieldActive = true;
            r.shieldTimer = 0; // Persistent 1-Hit Vegemite Shield!
            this._addScore(10);
            audio.playTone('shield');
            effects.spawnBurst(pk.x, pk.y, '#ffd22b', 18);
            effects.addPopup(pk.x, pk.y - 20, 'VEGEMITE SHIELD!', '#ffd22b', 11);
          }
          this.pickups.splice(i, 1);
          continue;
        }
        if (pk.x < -50) this.pickups.splice(i, 1);
      }

      // ==================== OBSTACLES & GROUND-ALIGNED STORY ENEMIES ====================
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.phase += dt * 7;
        o.x -= dx * (o.speedMult || 1);

        if (o.kind === 'echidna') {
          if (o.coilTimer > 0) {
            o.coilTimer -= dt;
            o.y = this.groundY - o.h;
            if (o.coilTimer <= 0) { o.vy = -530; o.leaping = true; }
          } else {
            o.vy += 1260 * dt;
            o.y += o.vy * dt;
            o.rot -= 10 * dt;
            if (o.y >= this.groundY - o.h) {
              o.y = this.groundY - o.h;
              o.vy = 0;
              o.leaping = false;
              o.coilTimer = 0.85;
            }
          }
          if (!o.styled && o.leaping && r.ducking && Math.abs((o.x + o.w / 2) - r.x) < 28 && o.y + o.h < rBox.y) {
            o.styled = true;
            this._addScore(10);
            this._recordMissionStat('totalSlides', 1);
            audio.playTone('closeCall');
            effects.spawnBurst(r.x, r.y - 22, '#42e66a', 10);
            effects.addPopup(r.x + 14, r.y - 64, 'STYLE SLIDE! +10', '#42e66a', 11);
          }
        } else if (o.kind === 'boulder') {
          o.rot -= (dx * (o.speedMult || 1.12)) / (o.w * 0.5);
        } else if (o.kind === 'croc') {
          o.cycleTimer = (o.cycleTimer + dt) % 2.6;
          o.snapping = o.cycleTimer > 1.55 && o.cycleTimer < 2.20;
          o.warning = o.cycleTimer > 1.10 && o.cycleTimer <= 1.55;
          // Exact dynamic height matching grounded resting vs open-jaw snap!
          o.h = o.snapping ? 40 : 26;
          o.y = this.groundY - o.h;
        } else if (o.kind === 'snake') {
          o.lungeTimer = (o.lungeTimer + dt) % 2.3;
          o.coiled = o.lungeTimer > 1.45;
          // Exact dynamic hitbox matching sleek slithering snake vs coiled strike!
          const center = o.x + o.w * 0.5;
          o.w = o.coiled ? 46 : 82;
          o.h = o.coiled ? 48 : 26;
          o.x = center - o.w * 0.5;
          o.y = this.groundY - o.h;
        } else if (o.kind === 'bear_fly') {
          o.y = o.baseY + Math.sin(o.phase * 0.8) * 10;
          if (!o.styled && r.ducking && Math.abs((o.x + o.w / 2) - r.x) < 28 && o.y + o.h <= rBox.y + 4) {
            o.styled = true;
            this._addScore(8);
            this._recordMissionStat('totalSlides', 1);
            audio.playTone('closeCall');
            effects.addPopup(r.x + 14, r.y - 62, 'SWOOP DUCK! +8', '#42e66a', 10);
          }
        } else if (o.kind === 'bear_ambush') {
          // FAIR SPEED-COMPENSATED DROP: computes exact fall time so it ALWAYS lands >= 255px IN FRONT of runner!
          if (!o.dropped) {
            const dropDist = Math.max(40, (this.groundY - o.h) - o.y);
            const tFall = Math.sqrt((2 * dropDist) / 1850);
            const safeDropTriggerX = r.x + 255 + this.speed * tFall;
            if (o.x <= safeDropTriggerX) {
              o.dropped = true;
              o.vy = 60;
              audio.playSfx('rustle', { volume: 0.25 });
              effects.spawnBurst(o.x + o.w / 2, o.y + 12, '#7ea832', 10);
            }
          } else if (o.y + o.h < this.groundY) {
            o.vy += 1850 * dt;
            o.y = Math.min(this.groundY - o.h, o.y + o.vy * dt);
          }
        }

        if (!o.passed && o.x + o.w < rBox.x) {
          o.passed = true;
          this._addScore(3);
        }

        if (r.inBarrel) {
          if (o.x + o.w < -120) this.obstacles.splice(i, 1);
          continue;
        }

        const padX = o.kind === 'bear_fly' ? 10 : 6;
        const padY = o.kind === 'bear_fly' ? 6 : 6;
        if (this._overlaps(rBox, o, padX, padY)) {
          const isStompable =
            o.kind === 'bear_ground' ||
            (o.kind === 'bear_ambush' && o.dropped && o.y + o.h >= this.groundY - 14) ||
            o.kind === 'snake' ||
            (o.kind === 'croc' && !o.snapping);
          const isSlideable =
            o.kind === 'bear_ground' ||
            (o.kind === 'bear_ambush' && o.dropped && o.y + o.h >= this.groundY - 14) ||
            o.kind === 'snake';
          const isStomp = r.vy >= -20 && r.y - 16 <= o.y + o.h * 0.52 && isStompable;

          // 1. Eagle Sky-Soar, Parabolic Barrel Cannonball Smash OR Dash-KO!
          if (this.powerUps.eagle > 0 || isCannonball || (r.dashTimer > 0 && o.kind !== 'log' && o.kind !== 'sign')) {
            const koLabel = this.powerUps.eagle > 0 ? 'EAGLE SMASH! +18' : isCannonball ? 'CANNON SMASH! +16' : 'DASH KO! +14';
            const koPts = this.powerUps.eagle > 0 ? 18 : isCannonball ? 16 : 14;
            this._koObstacle(o, i, koLabel, koPts);
            continue;
          }
          // 2. Crisp Stomp-Bounce! (Kangaroo Boots Tier II+ boosts bounce & resets Air-Dash!)
          if (isStomp) {
            r.vy = bootsLv >= 2 ? -755 : -700;
            r.grounded = false;
            r.jumpsUsed = 1;
            r.airDashUsed = false;
            r.airDashesLeft = maxAirDashes;
            if (o.kind === 'croc') {
              this._addScore(10);
              audio.playSfx('spring', { rate: 1.15 });
              effects.spawnBurst(o.x + o.w / 2, o.y, '#66e0c2', 12);
              effects.addPopup(o.x + o.w / 2, o.y - 18, 'CROC HOP! +10', '#4af2ff', 11);
            } else {
              this.squashedBears.push({ x: o.x + o.w / 2, y: this.groundY, timer: 0.7 });
              this._koObstacle(o, i, 'STOMP! +12', 12);
            }
            continue;
          }
          // 3. Crisp Slide-KO!
          if ((r.ducking || r.slideAttackTimer > 0) && isSlideable) {
            this._koObstacle(o, i, 'SLIDE KO! +12', 12);
            continue;
          }
          // 4. Take hit (respecting Vegemite Shield & Tier II+ Shockwave!)
          this._hitRunner(o.x + o.w / 2, o.y + o.h / 2);
          const idxAfter = this.obstacles.indexOf(o);
          if (idxAfter !== -1) this.obstacles.splice(idxAfter, 1);
          if (i > this.obstacles.length) i = this.obstacles.length;
          continue;
        }

        if (o.x + o.w < -120) this.obstacles.splice(i, 1);
      }

      effects.update(dt, this.getCurrentStage(), true);
    }

    _fireFromBarrel(br) {
      const r = this.runner;
      br.flash = 1;
      r.inBarrel = null;
      r.barrelLoadTimer = 0;
      r.barrelFlightTimer = 0.92;
      r.vy = -530; // Graceful upward-right parabolic cannonball arc!
      r.grounded = false;
      r.ducking = false;
      r.jumpsUsed = 1;
      r.airDashUsed = false;
      r.airDashesLeft = r.maxAirDashes || 1;
      this._addScore(15);
      this._recordMissionStat('totalBarrels', 1);
      this.game.audio.playSfx('spring', { rate: 1.08 });
      this.game.audio.playSfx('dash', { rate: 0.9 });
      this.game.effects.triggerShake(8, 0.20);
      this.game.effects.spawnBurst(br.x + 24, br.y - 12, '#ffd22b', 22);
      this.game.effects.addPopup(br.x + 24, br.y - 42, 'BARREL BLAST!!', '#ffd22b', 12);
    }

    _koObstacle(o, idx, label, pts) {
      this._addScore(pts);
      this.koCount++;
      this._recordMissionStat('totalKos', 1);
      const magLv = this._getGearLevel('magnet');
      let displayLabel = label;
      if (magLv >= 4) {
        this.coinsCollected += 2;
        this._recordMissionStat('totalCoins', 2);
        displayLabel = `${label} +2C`;
      }
      this.game.audio.playSfx('stomp', { rate: 1.24 });
      this.game.input.vibrate(38, 0.3);
      this.game.effects.triggerShake(5, 0.12);
      this.game.effects.spawnBurst(o.x + o.w / 2, o.y + o.h / 2, '#ffd22b', 14);
      this.game.effects.addPopup(o.x + o.w / 2, o.y - 18, displayLabel, '#5cd6ff', 11);
      this.launchedEnemies.push({
        x: o.x + o.w / 2, y: o.y + o.h / 2, vx: 260, vy: -520, rot: 0, vrot: 15, timer: 0.85, kind: o.kind
      });
      this.obstacles.splice(idx, 1);
    }

    _hitRunner(hx, hy) {
      const r = this.runner;
      const audio = this.game.audio;
      const effects = this.game.effects;
      if (r.invulnTimer > 0 || r.inBarrel || r.barrelFlightTimer > 0 || this.powerUps.eagle > 0) return;

      if (r.shieldActive) {
        const vegLv = this._getGearLevel('vegemite');
        r.shieldActive = false;
        r.shieldTimer = 0;
        this.shieldRechargeDist = 0;
        r.invulnTimer = vegLv >= 2 ? 1.75 : 1.25;
        if (this.chaser) this.chaser.threatTimer = 0; // Blasts pursuing Chaser back!
        audio.playTone('shieldBreak');
        this.game.input.vibrate(90, 0.55);
        effects.triggerShake(vegLv >= 2 ? 11 : 8, 0.25);
        effects.triggerFlash('#ffd22b', 0.34);
        effects.spawnBurst(hx, hy, '#ffd22b', vegLv >= 2 ? 28 : 20);

        if (vegLv >= 2) {
          // Tier II+ Vegemite Jar: Golden Shockwave KOs nearby obstacles/enemies on screen!
          this.shockwaves.push({ x: r.x, y: r.y - 42, r: 22, alpha: 0.95 });
          let blastKos = 0;
          for (let j = this.obstacles.length - 1; j >= 0; j--) {
            const ob = this.obstacles[j];
            const dist = Math.hypot((ob.x + ob.w / 2) - r.x, (ob.y + ob.h / 2) - (r.y - 42));
            if (dist < 380) {
              blastKos++;
              this._addScore(15);
              this.coinsCollected += 2;
              this._recordMissionStat('totalCoins', 2);
              this.koCount++;
              this._recordMissionStat('totalKos', 1);
              effects.spawnBurst(ob.x + ob.w / 2, ob.y + ob.h / 2, '#ffd22b', 12);
              this.launchedEnemies.push({
                x: ob.x + ob.w / 2, y: ob.y + ob.h / 2, vx: 340, vy: -560, rot: 0, vrot: 16, timer: 0.85, kind: ob.kind
              });
              this.obstacles.splice(j, 1);
            }
          }
          effects.addPopup(
            r.x + 14,
            r.y - 88,
            blastKos > 0 ? `SHOCKWAVE KO x${blastKos}!` : 'SHOCKWAVE REPEL!',
            '#ffd22b',
            12
          );
        } else {
          effects.addPopup(r.x + 14, r.y - 84, 'SHIELD REPELLED!', '#ffd22b', 12);
        }
        return;
      }

      r.lives -= 1;
      this.coinCombo = 0;
      this.feverTimer = 0;
      if (r.lives > 0) {
        r.invulnTimer = 1.5;
        // Relentless Chaser Drop Bear lunges onto your heels after a stumble!
        if (this.lockBiomeIndex == null && this.chaser) {
          this.chaser.threatTimer = 7.0;
        }
        audio.playSfx('roar', { volume: 0.55 });
        this.game.input.vibrate(140, 0.7);
        effects.triggerShake(11, 0.28);
        effects.triggerFlash('#ff3b3b', 0.42);
        effects.spawnBurst(r.x, r.y - 40, '#ff3b3b', 16);
        effects.addPopup(r.x + 10, r.y - 86, this.lockBiomeIndex == null ? 'CHASER ON YOUR HEELS!' : 'OUCH!', '#ff5555', 11);
      } else {
        if (this.lockBiomeIndex == null && this.chaser) {
          this.chaser.x = r.x - 32;
          this.chaser.threatTimer = 1;
        }
        this._bankRunProgress();
        this.game.triggerGameOver();
      }
    }

    /**
     * CAREFULLY PACED, CORE-FIRST ENDLESS PATTERN ORCHESTRATOR!
     * - Relies heavily on crisp standard side-scroller patterns (Logs, Signs, Ground Bears,
     *   Swoop-Under Gliders, Elevated Eucalyptus Branches & Leaf Springs).
     * - Introduces biome enemies & optional High-Road Barrels / Dash Gates SUBTLY over time!
     * - Never spawns two identical patterns back-to-back, and enforces generous safe recovery gaps.
     */
    _spawnFairPattern() {
      const startX = this.cfg.WIDTH + 72;
      const gY = this.groundY;
      const biome = this.stageIndex;
      const safeGap = Math.max(265, Math.round(this.speed * 0.72));
      this.patternCount++;
      this.patternsSinceBarrel++;
      this.patternsSinceGate++;

      // Per-biome curated pattern pools: core side-scroller mechanics stay front and center,
      // while each biome has a clear, subtle gameplay flavor that evolves progressively!
      let pool;
      if (biome === 0) {
        // BIOME 1 — GUMTREE MEADOW: Pure welcoming classic bush rhythm!
        pool = [
          'log_jump',
          'sign_jump',
          'ground_bear_arc',
          'ground_bear_arc',
          'glider_swoop_lane',
          'high_road_branch',
          'leaf_spring_coins'
        ];
      } else if (biome === 1) {
        // BIOME 2 — RED-DIRT GORGE: Canyon Boulders, Coiling Echidnas, optional Barrels & Dash Gates!
        pool = [
          'canyon_boulder_jump',
          'canyon_boulder_jump',
          'echidna_style',
          'echidna_style',
          'gorge_boulder_branch',
          'ground_bear_arc',
          'glider_swoop_lane',
          'sign_jump'
        ];
        if (this.patternsSinceBarrel >= 6) pool.push('high_road_barrel');
      } else if (biome === 2) {
        // BIOME 3 — BILLABONG CROSSING: Creek-Bank Crocs, Leaf Trampolines & Low Gliders!
        pool = [
          'billabong_croc_hop',
          'billabong_croc_hop',
          'creek_spring_croc',
          'glider_swoop_lane',
          'glider_swoop_lane',
          'high_road_branch',
          'leaf_spring_coins',
          'ground_bear_arc'
        ];
        if (this.patternsSinceBarrel >= 7) pool.push('high_road_barrel');
      } else if (biome === 3) {
        // BIOME 4 — BRAMBLE HOLLOW: Black Snakes, Fair Canopy Drop Bears & Rhythm Combos!
        pool = [
          'black_snake_dash',
          'black_snake_dash',
          'fair_ambush_drop',
          'fair_ambush_drop',
          'double_rhythm_mix',
          'high_road_branch',
          'glider_swoop_lane',
          'echidna_style'
        ];
        if (this.patternsSinceBarrel >= 7) pool.push('high_road_barrel');
      } else {
        // BIOME 5 — BLOOD-MOON CITADEL: High-speed Outback mastery remix!
        pool = [
          'double_rhythm_mix',
          'double_rhythm_mix',
          'gorge_boulder_branch',
          'creek_spring_croc',
          'fair_ambush_drop',
          'black_snake_dash',
          'canyon_boulder_jump',
          'echidna_style',
          'billabong_croc_hop'
        ];
        if (this.patternsSinceBarrel >= 6) pool.push('high_road_barrel');
      }

      // Avoid back-to-back repeats for lively rhythm!
      let choice = pool[Math.floor(Math.random() * pool.length)];
      if (choice === this.lastPatternChoice && pool.length > 1) {
        choice = pool[(pool.indexOf(choice) + 1) % pool.length];
      }
      this.lastPatternChoice = choice;

      let span = 210;

      if (choice === 'log_jump') {
        this.obstacles.push({ kind: 'log', x: startX, y: gY - 36, w: 58, h: 36, speedMult: 1, phase: 0 });
        this._spawnCoinArc(startX - 18, gY - 118, 4, 34, 28);
        span = 180;
      } else if (choice === 'sign_jump') {
        this.obstacles.push({ kind: 'sign', x: startX, y: gY - 48, w: 44, h: 48, speedMult: 1, phase: 0 });
        this._spawnCoinArc(startX - 16, gY - 126, 3, 36, 26);
        span = 170;
      } else if (choice === 'ground_bear_arc') {
        this.obstacles.push({ kind: 'bear_ground', x: startX, y: gY - 52, w: 46, h: 52, speedMult: 1.04, phase: 0 });
        this._spawnCoinArc(startX - 24, gY - 128, 4, 34, 30);
        span = 190;
      } else if (choice === 'glider_swoop_lane') {
        // Clean SLIDE-UNDER height: bottom at gY - 50 (generous clearance over 38px slide box!) OR Jump over!
        this.obstacles.push({ kind: 'bear_fly', x: startX, y: gY - 92, baseY: gY - 92, w: 64, h: 40, speedMult: 1.05, phase: 0 });
        this._spawnCoinRow(startX - 8, gY - 26, 4, 34);
        span = 210;
      } else if (choice === 'high_road_branch') {
        this.platforms.push({ x: startX, y: gY - 126, w: 225, h: 20 });
        this._spawnCoinRow(startX + 26, gY - 166, 5, 40);
        this.obstacles.push({ kind: 'log', x: startX + 82, y: gY - 36, w: 58, h: 36, speedMult: 1, phase: 0 });
        span = 265;
      } else if (choice === 'leaf_spring_coins') {
        const isLeaf = biome === 0 || biome === 2;
        this.springs.push({ x: startX, y: gY - 34, w: isLeaf ? 76 : 58, h: 34, anim: 0, leaf: isLeaf });
        this.platforms.push({ x: startX + 135, y: gY - 196, w: 215, h: 20 });
        this._spawnCoinRow(startX + 155, gY - 236, 5, 38);
        span = 370;
      } else if (choice === 'dash_gate_reward') {
        this.patternsSinceGate = 0;
        // Shorter gate (96px tall) so players can ALWAYS cleanly jump over OR Dash/Slide smash for bonus!
        this.dashGates.push({ x: startX, y: gY - 96, w: 34, h: 96, broken: false });
        this._spawnCoinRow(startX + 62, gY - 52, 4, 34);
        span = 240;
      } else if (choice === 'echidna_style') {
        this.obstacles.push({ kind: 'echidna', x: startX, y: gY - 32, w: 54, h: 32, speedMult: 1.02, vy: 0, rot: 0, coilTimer: 0.55, leaping: false, phase: 0 });
        this._spawnCoinArc(startX - 10, gY - 128, 3, 36, 22);
        span = 210;
      } else if (choice === 'canyon_boulder_jump') {
        this.obstacles.push({ kind: 'boulder', x: startX, y: gY - 52, w: 52, h: 52, speedMult: 1.12, rot: 0, phase: 0 });
        this._spawnCoinArc(startX - 18, gY - 134, 4, 34, 34);
        span = 225;
      } else if (choice === 'gorge_boulder_branch') {
        // Biome 2 Gorge twist: Elevated high-road branch with bonus coins over a rolling canyon boulder!
        this.platforms.push({ x: startX, y: gY - 128, w: 230, h: 20 });
        this._spawnCoinRow(startX + 26, gY - 168, 5, 40);
        this.obstacles.push({ kind: 'boulder', x: startX + 125, y: gY - 52, w: 52, h: 52, speedMult: 1.12, rot: 0, phase: 0 });
        span = 290;
      } else if (choice === 'creek_spring_croc') {
        // Biome 3 Billabong twist: Gum-Leaf Trampoline vaulting cleanly over a snapping creek Croc onto a high branch!
        this.springs.push({ x: startX, y: gY - 34, w: 76, h: 34, anim: 0, leaf: true });
        this.obstacles.push({ kind: 'croc', x: startX + 145, y: gY - 26, w: 108, h: 26, speedMult: 1.0, cycleTimer: 0.9, snapping: false, warning: false, phase: 0 });
        this.platforms.push({ x: startX + 135, y: gY - 196, w: 220, h: 20 });
        this._spawnCoinRow(startX + 155, gY - 236, 5, 38);
        span = 390;
      } else if (choice === 'high_road_barrel') {
        // REFINED HIGH-ROAD LAUNCH BARREL: Optional bonus perched above a gentle ground lane,
        // launching along a scenic parabolic coin arc with a guaranteed clean landing runway!
        this.patternsSinceBarrel = 0;
        this.barrels.push({ x: startX + 20, y: gY - 136, phase: 0, used: false, recoil: 0, flash: 0 });
        // Scenic parabolic coin arc matching the Cannonball flight curve!
        this._spawnCoinArc(startX + 130, gY - 255, 7, 46, 95);
        // Optional ground bear + mid-air bear positioned squarely along the smash arc
        this.obstacles.push({ kind: 'bear_ground', x: startX + 245, y: gY - 52, w: 46, h: 52, speedMult: 1.0, phase: 0 });
        this.obstacles.push({ kind: 'bear_fly', x: startX + 380, y: gY - 185, baseY: gY - 185, w: 64, h: 40, speedMult: 1.0, phase: 1 });
        // Extra generous span guarantees an obstacle-free landing runway after the barrel arc!
        span = 620;
      } else if (choice === 'billabong_croc_hop') {
        this.obstacles.push({ kind: 'croc', x: startX, y: gY - 26, w: 108, h: 26, speedMult: 1.0, cycleTimer: 0.25, snapping: false, warning: false, phase: 0 });
        this._spawnCoinArc(startX + 4, gY - 122, 4, 36, 26);
        span = 250;
      } else if (choice === 'black_snake_dash') {
        this.obstacles.push({ kind: 'snake', x: startX, y: gY - 26, w: 82, h: 26, speedMult: 1.03, lungeTimer: 0, coiled: false, phase: 0 });
        this._spawnCoinArc(startX - 4, gY - 118, 3, 38, 22);
        span = 225;
      } else if (choice === 'fair_ambush_drop') {
        // Spawns well ahead off-screen so speed-compensated drop lands strictly >= 255px IN FRONT of player!
        this.obstacles.push({ kind: 'bear_ambush', x: startX + 260, y: 120, w: 46, h: 54, vy: 0, dropped: false, speedMult: 1.0, phase: 0 });
        this._spawnCoinRow(startX + 20, gY - 44, 3, 36);
        span = 365;
      } else {
        // Double Rhythm Mix: Ground Sign -> guaranteed safe spacing -> Slide-Under Winged Glider!
        this.obstacles.push({ kind: 'sign', x: startX, y: gY - 48, w: 44, h: 48, speedMult: 1, phase: 0 });
        const midGap = Math.max(260, Math.round(this.speed * 0.68));
        this.obstacles.push({ kind: 'bear_fly', x: startX + midGap, y: gY - 92, baseY: gY - 92, w: 64, h: 40, speedMult: 1.0, phase: 0 });
        this._spawnCoinRow(startX + midGap - 6, gY - 26, 3, 34);
        span = midGap + 200;
      }

      this.nextPatternDist = this.distance + span + safeGap;
    }

    _spawnCoinRow(startX, y, count, gap) {
      for (let i = 0; i < count; i++) {
        this.coins.push({ x: startX + i * gap, y, phase: i * 0.5 });
      }
    }

    _spawnCoinArc(startX, peakY, count, gap, arcH) {
      for (let i = 0; i < count; i++) {
        const t = count > 1 ? i / (count - 1) : 0.5;
        const y = peakY + Math.pow((t - 0.5) * 2, 2) * arcH;
        this.coins.push({ x: startX + i * gap, y, phase: i * 0.6 });
      }
    }

    _getRunnerBox() {
      const r = this.runner;
      if (r.barrelFlightTimer > 0) {
        return { x: r.x - 38, y: r.y - 84, w: 76, h: 84 };
      }
      const h = r.ducking ? 38 : 74;
      const w = r.ducking ? 56 : 34;
      return { x: r.x - w / 2, y: r.y - h, w, h };
    }

    _overlaps(a, b, padX, padY) {
      const px = padX || 0;
      const py = padY != null ? padY : px;
      return a.x < b.x + b.w - px && a.x + a.w > b.x + px && a.y < b.y + b.h - py && a.y + a.h > b.y + py;
    }

    /* =====================================================================
     * PIXEL-ACCURATE PANORAMIC RENDERER + CLEAN ARCADE HUD
     * =================================================================== */

    renderWorld(ctx, frozen) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const assets = this.game.assets;
      const t = this.animTime;
      const curBiome = this._getBiome(this.stageIndex);
      const prevBiome = this._getBiome(this.prevStageIndex);

      // Smoothstep easing for lush, progressive ~4.5-second scenic background & terrain blending!
      const rawFade = this.stageFade;
      const easeFade = rawFade * rawFade * (3 - 2 * rawFade);

      // 1. Seamless Story-Mode Panoramic Backgrounds with Slow Smoothstep Crossfade!
      if (easeFade < 1) {
        this._drawBiomeBackdrop(ctx, W, H, prevBiome, assets);
        ctx.save();
        ctx.globalAlpha = easeFade;
        this._drawBiomeBackdrop(ctx, W, H, curBiome, assets);
        ctx.restore();
      } else {
        this._drawBiomeBackdrop(ctx, W, H, curBiome, assets);
      }

      // 2. Seamless 16-Bit Tiled Biome Ground with Progressive Crossfade!
      const groundCol = easeFade < 1 ? lerpHexColor(prevBiome.groundColor, curBiome.groundColor, easeFade) : curBiome.groundColor;
      const grassCol = easeFade < 1 ? lerpHexColor(prevBiome.grassColor, curBiome.grassColor, easeFade) : curBiome.grassColor;
      const accentCol = easeFade < 1 ? lerpHexColor(prevBiome.groundAccent, curBiome.groundAccent, easeFade) : curBiome.groundAccent;
      const curGroundImg = assets.get(curBiome.groundKey);
      const prevGroundImg = assets.get(prevBiome.groundKey);

      if (curGroundImg) {
        const tileW = 128;
        const tileH = 96;
        const tileY = this.groundY - 6;
        const offX = -Math.floor(this.scroll.ground % tileW);
        if (easeFade < 1 && prevGroundImg) {
          for (let gx = offX; gx < W + tileW; gx += tileW) {
            ctx.drawImage(prevGroundImg, gx, tileY, tileW, tileH);
          }
          ctx.save();
          ctx.globalAlpha = easeFade;
          for (let gx = offX; gx < W + tileW; gx += tileW) {
            ctx.drawImage(curGroundImg, gx, tileY, tileW, tileH);
          }
          ctx.restore();
        } else {
          for (let gx = offX; gx < W + tileW; gx += tileW) {
            ctx.drawImage(curGroundImg, gx, tileY, tileW, tileH);
          }
        }
      } else {
        ctx.fillStyle = groundCol;
        ctx.fillRect(0, this.groundY, W, H - this.groundY);
        ctx.fillStyle = grassCol;
        ctx.fillRect(0, this.groundY - 5, W, 11);
        ctx.fillStyle = accentCol;
        for (let gx = -Math.floor(this.scroll.ground); gx < W + 64; gx += 64) {
          ctx.fillRect(gx, this.groundY + 14, 34, 8);
          ctx.fillRect(gx + 20, this.groundY + 42, 26, 6);
        }
        ctx.fillStyle = '#18100a';
        ctx.fillRect(0, this.groundY - 6, W, 2);
      }

      // 3. Sculpted 16-Bit One-Way Eucalyptus Branches
      const branchImg = assets.get('runBranchPlatform');
      for (let i = 0; i < this.platforms.length; i++) {
        const pl = this.platforms[i];
        if (branchImg) {
          ctx.drawImage(branchImg, Math.round(pl.x - 8), Math.round(pl.y - 10), Math.round(pl.w + 16), 42);
        } else {
          ctx.fillStyle = '#6b4222';
          ctx.fillRect(Math.round(pl.x), pl.y, pl.w, pl.h);
          ctx.fillStyle = grassCol;
          ctx.fillRect(Math.round(pl.x) - 4, pl.y - 5, pl.w + 8, 9);
          ctx.strokeStyle = '#1b1108';
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(pl.x), pl.y, pl.w, pl.h);
        }
      }

      // 4. Gum-Leaf Trampolines & Mushroom Springs (Exact Natural Aspect, Flush on Ground!)
      const springImg = assets.get('runSpringPad');
      const leafImg = assets.get('runLeafTrampoline');
      for (let i = 0; i < this.springs.length; i++) {
        const sp = this.springs[i];
        const img = sp.leaf && leafImg ? leafImg : springImg;
        const scY = sp.anim > 0 ? 1.30 : 1;
        ctx.save();
        ctx.translate(Math.round(sp.x + sp.w / 2), Math.round(this.groundY + 2));
        ctx.scale(1 / Math.sqrt(scY), scY);
        if (img) ctx.drawImage(img, -sp.w / 2, -sp.h, sp.w, sp.h);
        else { ctx.fillStyle = '#ff4b3a'; ctx.fillRect(-sp.w / 2, -sp.h, sp.w, sp.h); }
        ctx.restore();
      }

      // 5. Refined High-Road Wooden Launch Barrels (Tilted Up-Right + Launch Trajectory Dots!)
      const barrelImg = assets.get('runLaunchBarrel');
      for (let i = 0; i < this.barrels.length; i++) {
        const br = this.barrels[i];
        if (br.used && this.runner.inBarrel !== br && br.flash <= 0) continue;
        const isOccupied = this.runner.inBarrel === br;
        const bob = isOccupied ? 0 : Math.sin(br.phase) * 5;
        const recoilOff = isOccupied ? br.recoil * 10 : 0;

        // Subtle golden parabolic aim dots when open or occupied!
        if (!br.used || isOccupied) {
          ctx.save();
          ctx.fillStyle = isOccupied ? 'rgba(255, 226, 72, 0.92)' : 'rgba(255, 210, 43, 0.48)';
          for (let d = 1; d <= 5; d++) {
            const dtDot = d * 0.11;
            const px = br.x + 30 + dtDot * 440;
            const py = br.y + bob - 14 + (-440 * dtDot + 0.5 * 1160 * dtDot * dtDot);
            ctx.beginPath();
            ctx.arc(px, py, isOccupied ? 4.5 : 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.save();
        ctx.translate(Math.round(br.x - recoilOff * 0.85), Math.round(br.y + bob + recoilOff * 0.52));
        // Rotate upright barrel mouth +58° clockwise => aiming cleanly up-and-right!
        ctx.rotate(0.98);
        if (isOccupied) {
          ctx.scale(1.14, 0.86);
        }
        if (barrelImg) {
          ctx.drawImage(barrelImg, -32, -32, 64, 64);
        } else {
          ctx.fillStyle = '#c47528';
          ctx.fillRect(-22, -26, 44, 52);
        }
        if (br.flash > 0) {
          ctx.fillStyle = `rgba(255, 240, 140, ${br.flash * 0.65})`;
          ctx.beginPath();
          ctx.arc(0, -26, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Cracked Dash-Break Gates
      for (let i = 0; i < this.dashGates.length; i++) {
        const dg = this.dashGates[i];
        if (dg.broken) continue;
        ctx.fillStyle = '#b55630';
        ctx.fillRect(Math.round(dg.x), dg.y, dg.w, dg.h);
        ctx.strokeStyle = '#5cd6ff';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(dg.x), dg.y, dg.w, dg.h);
        ctx.beginPath();
        ctx.moveTo(dg.x + 6, dg.y + 16);
        ctx.lineTo(dg.x + 24, dg.y + 46);
        ctx.lineTo(dg.x + 10, dg.y + 80);
        ctx.stroke();
        ctx.font = '7px "PressStart2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#5cd6ff';
        ctx.fillText('DASH ▶', dg.x + dg.w / 2, dg.y - 10);
      }

      // 7. Coins & Pickups (Persistent Vegemite Shield & Healing Heart!)
      const coinImg = assets.getAnimFrame('coinSpin', t, 8, 'runCoinGum');
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        const cy = c.y + Math.sin(c.phase) * 4;
        if (coinImg) ctx.drawImage(coinImg, Math.round(c.x - 14), Math.round(cy - 14), 28, 28);
        else { ctx.fillStyle = '#ffd22b'; ctx.beginPath(); ctx.arc(c.x, cy, 11, 0, Math.PI * 2); ctx.fill(); }
      }

      const shieldImg = assets.get('pickupShield');
      const powerAssetMap = {
        magnet: { img: assets.get('runPowerMagnet'), glow: 'rgba(71, 216, 255, 0.34)', ring: '#47d8ff', label: 'MAGNET' },
        eagle: { img: assets.get('runPowerEagle'), glow: 'rgba(255, 210, 43, 0.38)', ring: '#ffd22b', label: 'EAGLE' },
        multiplier: { img: assets.get('runPowerMultiplier'), glow: 'rgba(255, 115, 230, 0.34)', ring: '#ff73e6', label: '2X' },
        boots: { img: assets.get('runPowerBoots'), glow: 'rgba(98, 255, 122, 0.34)', ring: '#62ff7a', label: 'BOOTS' }
      };
      for (let i = 0; i < this.pickups.length; i++) {
        const pk = this.pickups[i];
        const py = pk.y + Math.sin(pk.phase) * 6;
        const pInfo = powerAssetMap[pk.kind];
        ctx.save();
        ctx.translate(Math.round(pk.x), Math.round(py));
        if (pInfo) {
          ctx.fillStyle = pInfo.glow;
          ctx.beginPath(); ctx.arc(0, 0, 27 + Math.sin(pk.phase * 1.4) * 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = pInfo.ring;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
          if (pInfo.img) {
            ctx.drawImage(pInfo.img, -23, -23, 46, 46);
          } else {
            ctx.fillStyle = pInfo.ring;
            ctx.font = '8px "PressStart2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pInfo.label, 0, 0);
          }
        } else {
          ctx.fillStyle = pk.kind === 'heart' ? 'rgba(255, 75, 110, 0.28)' : 'rgba(255, 210, 43, 0.28)';
          ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
          if (pk.kind === 'heart') {
            ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -2, 12, 4); ctx.fillRect(-2, -6, 4, 12);
          } else if (shieldImg) {
            ctx.drawImage(shieldImg, -20, -20, 40, 40);
          } else {
            ctx.fillStyle = '#ffd22b'; ctx.fillRect(-12, -16, 24, 32);
            ctx.fillStyle = '#1b1108'; ctx.fillRect(-9, -10, 18, 22);
            ctx.fillStyle = '#e52521'; ctx.fillRect(-8, -4, 16, 9);
          }
        }
        ctx.restore();
      }

      // 8. PIXEL-ACCURATE, NATURAL-ASPECT, GROUND-ALIGNED ENEMIES & OBSTACLES!
      const walkBear = assets.getAnimFrame('runnerWalkBear', t, 9, 'runBearWalk1');
      const flyBear = assets.getAnimFrame('runnerFlyBear', t, 10, 'bear');
      const dropBear = assets.getAnimFrame('runnerDropBear', t, 10, 'bear');
      const echCoil = assets.get('runEchidnaCoil');
      const echRoll = assets.getAnimFrame('echidnaRoll', t, 12, 'runEchidnaRoll1');
      const boulderImg = assets.get('runCanyonBoulder');
      const crocFloat = assets.get('runCrocFloat');
      const crocSnap = assets.get('runCrocSnap');
      const snakeSlither = assets.get('runSnakeSlither');
      const snakeCoil = assets.get('runSnakeCoil');
      const logImg = assets.get('runObstacleLog');
      const signImg = assets.get('runObstacleSign');
      const squashImg = assets.get('runBearSquashed');

      for (let i = 0; i < this.squashedBears.length; i++) {
        const sb = this.squashedBears[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, sb.timer * 2);
        if (squashImg) ctx.drawImage(squashImg, Math.round(sb.x - 34), Math.round(sb.y - 33), 68, 36);
        ctx.restore();
      }

      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        const cx = Math.round(o.x + o.w / 2);
        ctx.save();

        // Subtle grounded contact shadow on groundY for all ground/jumping enemies!
        if (o.kind !== 'bear_fly') {
          const shadowW = o.kind === 'croc' ? 54 : o.kind === 'snake' ? 38 : 26;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx, this.groundY + 1, shadowW, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (o.kind === 'bear_ground') {
          // bear_walk_1..3: 108x102 (aspect 1.06, 2% botPad) => 66x62 flush on groundY!
          if (walkBear) ctx.drawImage(walkBear, cx - 33, Math.round(this.groundY - 60), 66, 62);
        } else if (o.kind === 'bear_fly') {
          // bear_fly_1..3: 144x108 with visible content at (9, 6, 135, 75) => source-crop into 76x42!
          if (flyBear) {
            if (flyBear.width >= 140 && flyBear.height >= 100) {
              ctx.drawImage(flyBear, 9, 6, 135, 75, cx - 38, Math.round(o.y - 1), 76, 42);
            } else {
              ctx.drawImage(flyBear, cx - 38, Math.round(o.y - 1), 76, 42);
            }
          }
        } else if (o.kind === 'bear_ambush') {
          const landed = o.dropped && o.y + o.h >= this.groundY - 8;
          if (!landed) {
            ctx.fillStyle = 'rgba(255, 65, 45, 0.26)';
            ctx.beginPath();
            ctx.ellipse(cx, this.groundY - 2, 26, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '13px "PressStart2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff4b3a';
            ctx.fillText('!', cx, Math.max(84, o.y - 12));
          }
          if (landed && walkBear) {
            ctx.drawImage(walkBear, cx - 33, Math.round(this.groundY - 60), 66, 62);
          } else if (dropBear) {
            // bear_drop_1..2: 156x224 (aspect 0.70) => crisp 50x72!
            ctx.drawImage(dropBear, cx - 25, Math.round(o.y + o.h - 70), 50, 72);
          }
        } else if (o.kind === 'echidna') {
          // echidna_coil: 110x55 (asp 2.00) => 68x34 | echidna_roll: 100x60 (asp 1.67) => 56x34!
          ctx.translate(cx, Math.round(o.y + o.h / 2));
          if (o.leaping) {
            ctx.rotate(o.rot);
            if (echRoll) ctx.drawImage(echRoll, -28, -17, 56, 34);
          } else {
            if (echCoil) ctx.drawImage(echCoil, -34, -17, 68, 34);
          }
        } else if (o.kind === 'boulder') {
          // canyon_boulder: 144x144 (asp 1.00) => 56x56 flush on groundY!
          ctx.translate(cx, Math.round(this.groundY - 27));
          ctx.rotate(o.rot);
          if (boulderImg) ctx.drawImage(boulderImg, -28, -28, 56, 56);
          else { ctx.fillStyle = '#a8522b'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); }
        } else if (o.kind === 'croc') {
          // Source-crop exact visible croc body out of 220x220 canvas so it NEVER squishes or floats!
          if (o.warning) {
            ctx.font = '9px "PressStart2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffd22b';
            ctx.fillText('SNAP!', cx, this.groundY - 46);
          }
          if (o.snapping && crocSnap) {
            // croc_snap visible bbox: (2, 75, 216, 70) => crisp 124x40 flush on groundY!
            if (crocSnap.width >= 200 && crocSnap.height >= 200) {
              ctx.drawImage(crocSnap, 2, 75, 216, 70, cx - 62, Math.round(this.groundY - 40), 124, 40);
            } else {
              ctx.drawImage(crocSnap, cx - 62, Math.round(this.groundY - 40), 124, 40);
            }
          } else if (crocFloat) {
            // croc_float visible bbox: (2, 90, 216, 40) => crisp 124x24 flush on groundY!
            if (crocFloat.width >= 200 && crocFloat.height >= 200) {
              ctx.drawImage(crocFloat, 2, 90, 216, 40, cx - 62, Math.round(this.groundY - 24), 124, 24);
            } else {
              ctx.drawImage(crocFloat, cx - 62, Math.round(this.groundY - 24), 124, 24);
            }
          }
        } else if (o.kind === 'snake') {
          // snake_slither: 155x46 (asp 3.37) => sleek 96x29 | snake_coil: 156x154 (asp 1.01) => upright 54x54!
          if (o.coiled && snakeCoil) {
            ctx.drawImage(snakeCoil, cx - 27, Math.round(this.groundY - 54), 54, 54);
          } else if (snakeSlither) {
            ctx.drawImage(snakeSlither, cx - 48, Math.round(this.groundY - 29), 96, 29);
          }
        } else if (o.kind === 'log') {
          // obstacle_log: 100x60 (asp 1.67) => 70x42 flush on groundY!
          if (logImg) ctx.drawImage(logImg, cx - 35, Math.round(this.groundY - 40), 70, 42);
        } else if (o.kind === 'sign') {
          // obstacle_sign: 90x80 (asp 1.12) => 60x54 flush on groundY!
          if (signImg) ctx.drawImage(signImg, cx - 30, Math.round(this.groundY - 52), 60, 54);
        }
        ctx.restore();
      }

      // Launched Tumbling Enemies & Debris
      for (let i = 0; i < this.launchedEnemies.length; i++) {
        const lb = this.launchedEnemies[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, lb.timer * 2);
        ctx.translate(Math.round(lb.x), Math.round(lb.y));
        ctx.rotate(lb.rot);
        if (dropBear) ctx.drawImage(dropBear, -25, -36, 50, 72);
        ctx.restore();
      }
      for (let i = 0; i < this.debris.length; i++) {
        const d = this.debris[i];
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
        ctx.fillStyle = d.color; ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
        ctx.restore();
      }

      // 8.5. RELENTLESS CHASER DROP BEAR (Temple Run / Subway Surfers stumble pursuit!)
      if (this.lockBiomeIndex == null && this.chaser && this.chaser.x > -76) {
        const cx = Math.round(this.chaser.x);
        const hop = Math.abs(Math.sin(t * 14)) * 9;
        // Subtle pulsing crimson danger vignette on the left edge when Chaser is hot on your heels!
        if (this.chaser.threatTimer > 0) {
          const pulse = 0.22 + 0.14 * Math.sin(t * 10);
          const vGrad = ctx.createLinearGradient(0, 0, 140, 0);
          vGrad.addColorStop(0, `rgba(220, 28, 28, ${pulse})`);
          vGrad.addColorStop(1, 'rgba(220, 28, 28, 0)');
          ctx.fillStyle = vGrad;
          ctx.fillRect(0, 58, 140, H - 58);
        }
        ctx.save();
        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(cx, this.groundY + 2, 34, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flip walkBear to face RIGHT (chasing the runner!) and render larger + enraged!
        ctx.translate(cx, Math.round(this.groundY - hop));
        ctx.scale(-1, 1);
        if (walkBear) {
          ctx.drawImage(walkBear, -40, -74, 80, 76);
        } else {
          ctx.fillStyle = '#3b2e2a';
          ctx.fillRect(-30, -68, 60, 68);
        }
        // Fiery glowing chaser eyes!
        ctx.fillStyle = '#ff3b30';
        ctx.fillRect(-20, -54, 7, 5);
        ctx.fillRect(-7, -54, 7, 5);
        ctx.fillStyle = '#fff06a';
        ctx.fillRect(-18, -53, 3, 3);
        ctx.fillRect(-5, -53, 3, 3);
        ctx.restore();

        if (this.chaser.threatTimer > 0) {
          ctx.save();
          ctx.font = '7px "PressStart2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ff5252';
          ctx.fillText('CHASER!', Math.max(42, cx), Math.round(this.groundY - 82 - hop));
          ctx.restore();
        }
      }

      // 9. SELECTED CHARACTER RUNNER (Hidden cleanly while tucked inside a Wooden Launch Barrel!)
      if (!this.runner.inBarrel) {
        this._drawRunner(ctx, assets, t);
      }

      if (!frozen) this.game.effects.drawForeground(ctx);
    }

    _drawBiomeBackdrop(ctx, W, H, biome, assets) {
      const bgImg = assets.get(biome.bgKey) || assets.get('bgDay');
      if (bgImg) {
        const natW = bgImg.naturalWidth || bgImg.width || 576;
        const natH = bgImg.naturalHeight || bgImg.height || 720;
        const aspect = natW / Math.max(1, natH);
        const tileW = Math.max(360, Math.round(H * aspect));
        const firstTile = Math.floor(this.scroll.bg / tileW);
        const offset = -(this.scroll.bg % tileW);
        const count = Math.ceil(W / tileW) + 2;
        for (let i = 0; i < count; i++) {
          const tileIdx = firstTile + i;
          const dx = Math.round(offset + i * tileW);
          if (tileIdx % 2 !== 0) {
            ctx.save();
            ctx.translate(dx + tileW, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(bgImg, 0, 0, tileW, H);
            ctx.restore();
          } else {
            ctx.drawImage(bgImg, dx, 0, tileW, H);
          }
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, biome.skyTop);
        grad.addColorStop(1, biome.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = biome.tint;
      ctx.fillRect(0, 0, W, H);
    }

    _drawRunner(ctx, assets, t) {
      const r = this.runner;

      // Dash / Cannonball Afterimages
      for (let i = 0; i < r.afterimages.length; i++) {
        const g = r.afterimages[i];
        const aSpr = assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump');
        if (!aSpr) continue;
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.5;
        ctx.drawImage(aSpr, Math.round(g.x - 36), Math.round(g.y - 92), 72, 94);
        ctx.restore();
      }

      if (r.invulnTimer > 0 && this.powerUps.eagle <= 0 && Math.floor(t * 16) % 2 === 0) return;

      // Boomerang Magnet Cyan Aura Ring!
      if (this.powerUps.magnet > 0) {
        const mPulse = 0.5 + 0.5 * Math.sin(t * 10);
        ctx.save();
        ctx.strokeStyle = 'rgba(71, 216, 255, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(r.x, r.y - (r.ducking ? 24 : 44), 52 + mPulse * 6, t * 4, t * 4 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Persistent Vegemite Shield Aura!
      if (r.shieldActive) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 8);
        ctx.save();
        ctx.strokeStyle = '#ffd22b'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(r.x, r.y - (r.ducking ? 24 : 44), 46 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 210, 43, 0.16)'; ctx.fill();
        ctx.restore();
      }

      // ==================== GOLDEN EAGLE SKY-SOAR STATE ====================
      if (this.powerUps.eagle > 0) {
        const eagleImg = Math.floor(t * 9) % 2 === 0
          ? (assets.get('runEagle1') || assets.get('runEagle2'))
          : (assets.get('runEagle2') || assets.get('runEagle1'));
        const riderSpr = assets.get('runPlayerEagleRide') || assets.get('runPlayerJump') || assets.get('playerRight');
        ctx.save();
        // Golden wind speed-streaks!
        ctx.fillStyle = 'rgba(255, 230, 120, 0.55)';
        for (let s = 0; s < 4; s++) {
          const sx = r.x - 58 - ((t * 420 + s * 44) % 130);
          const sy = r.y - 78 + s * 22;
          ctx.fillRect(Math.round(sx), Math.round(sy), 34, 3);
        }
        // Golden aura behind Eagle + Rider
        ctx.fillStyle = 'rgba(255, 210, 43, 0.20)';
        ctx.beginPath();
        ctx.ellipse(r.x, r.y - 46, 62, 46, 0, 0, Math.PI * 2);
        ctx.fill();
        // Draw Rider clinging beneath Golden Eagle!
        if (riderSpr) {
          ctx.drawImage(riderSpr, Math.round(r.x - 32), Math.round(r.y - 72), 64, 78);
        }
        // Draw Giant Flapping Golden Eagle right above Rider!
        if (eagleImg) {
          ctx.drawImage(eagleImg, Math.round(r.x - 66), Math.round(r.y - 122), 132, 84);
        }
        ctx.restore();
        return;
      }

      let spr = null;
      if (!r.grounded) {
        spr = r.jumpsUsed >= 2
          ? (assets.get('runPlayerDoubleJump') || assets.get('runPlayerJump'))
          : r.vy > 110
          ? (assets.get('runPlayerFall') || assets.get('runPlayerJump'))
          : (assets.get('runPlayerJump') || assets.get('playerRight'));
      } else if (r.ducking) {
        spr = assets.get('runPlayerDuck') || assets.get('playerRight');
      } else {
        const fps = Math.max(10, Math.min(18, Math.round(this.speed / 24)));
        spr = assets.getAnimFrame('runnerRun', t, fps, 'playerRight');
      }

      const drawW = r.ducking ? 92 : 72;
      const drawH = r.ducking ? 59 : 96;

      if (r.ducking) {
        ctx.fillStyle = 'rgba(255, 218, 66, 0.55)';
        ctx.fillRect(Math.round(r.x - 52), Math.round(r.y - 32), 26, 4);
        ctx.fillRect(Math.round(r.x - 60), Math.round(r.y - 18), 32, 4);
      }

      // Kangaroo Spring Boots Emerald Sparkle Arcs (Active Pickup OR Tier IV Permanent Triple-Jump!)
      const bootsLv = this._getGearLevel('boots');
      const magLv = this._getGearLevel('magnet');
      if (this.powerUps.boots > 0 || bootsLv >= 4) {
        const bp = 0.5 + 0.5 * Math.sin(t * 14);
        ctx.save();
        ctx.strokeStyle = this.powerUps.boots > 0 ? '#62ff7a' : 'rgba(98, 255, 122, 0.55)';
        ctx.lineWidth = this.powerUps.boots > 0 ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y + 1, (this.powerUps.boots > 0 ? 22 : 17) + bp * 4, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle Cyan Magnetic Halo when Boomerang Magnet Gear is pulling coins!
      if (magLv >= 1 && this.magnetPullingThisFrame && this.powerUps.magnet <= 0) {
        const mp = 0.5 + 0.5 * Math.sin(t * 10);
        ctx.save();
        ctx.strokeStyle = `rgba(71, 216, 255, ${0.24 + mp * 0.18})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y - 42, 42 + mp * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Golden Vegemite Shockwave Rings (Tier II+ Shield Break!)
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        ctx.save();
        ctx.strokeStyle = `rgba(255, 210, 43, ${Math.max(0, sw.alpha)})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 220, ${Math.max(0, sw.alpha * 0.7)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(4, sw.r - 12), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      if (r.barrelFlightTimer > 0) {
        // Golden Cannonball comet aura around tucked aerial pose!
        ctx.fillStyle = 'rgba(255, 210, 43, 0.25)';
        ctx.beginPath(); ctx.arc(r.x, r.y - 44, 42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd22b'; ctx.lineWidth = 4; ctx.stroke();
        ctx.translate(Math.round(r.x), Math.round(r.y - 44));
        ctx.rotate(t * 16);
        if (spr) ctx.drawImage(spr, -34, -44, 68, 88);
      } else {
        ctx.translate(Math.round(r.x), Math.round(r.y + (r.ducking ? 3 : 2)));
        ctx.scale(r.scaleX, r.scaleY);
        if (spr) ctx.drawImage(spr, -drawW / 2, -drawH, drawW, drawH);
      }
      ctx.restore();
    }

    onExit() {
      this._bankRunProgress();
    }

    renderHud(ctx) {
      if (this.lockBiomeIndex != null) return; // Embedded Story stampede draws its own header
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const r = this.runner;
      const assets = this.game.assets;
      const biome = this._getBiome(this.stageIndex);
      const effMult = this._getEffectiveMultiplier();
      const is2xActive = this.powerUps && this.powerUps.multiplier > 0;

      ctx.save();
      ctx.fillStyle = 'rgba(8, 16, 12, 0.78)';
      ctx.fillRect(0, 0, W, 58);
      ctx.fillStyle = biome.accent;
      ctx.fillRect(0, 56, W, 2);

      // Left: Pixel Hearts (supports up to 4 with Vegemite Tier III!) + Dash Bar + Shield / Recharge!
      const vegLv = this._getGearLevel('vegemite');
      const magLv = this._getGearLevel('magnet');
      const bootsLv = this._getGearLevel('boots');
      const heartStep = r.maxLives >= 4 ? 21 : 24;
      for (let i = 0; i < r.maxLives; i++) {
        const hx = 14 + i * heartStep;
        const hy = 10;
        ctx.fillStyle = i < r.lives ? '#ff3b3b' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(hx + 2, hy, 5, 5);
        ctx.fillRect(hx + 10, hy, 5, 5);
        ctx.fillRect(hx, hy + 4, 17, 5);
        ctx.fillRect(hx + 3, hy + 9, 11, 4);
        ctx.fillRect(hx + 6, hy + 13, 5, 3);
      }
      const dashCooldownMax = bootsLv >= 1 ? 0.38 : 0.52;
      const maxAir = r.maxAirDashes || 1;
      const dashReady = r.dashCooldown <= 0 && (r.grounded || r.airDashesLeft > 0);
      const dashPct = r.dashCooldown > 0 ? Math.max(0, 1 - r.dashCooldown / dashCooldownMax) : dashReady ? 1 : 0.25;
      if (maxAir >= 2) {
        // Tier III+ Kangaroo Boots: Split 2-charge Air-Dash meter!
        for (let s = 0; s < 2; s++) {
          const sx = 14 + s * 33;
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(sx, 34, 30, 10);
          const avail = r.grounded ? dashPct : s < r.airDashesLeft ? 1 : 0;
          ctx.fillStyle = avail >= 1 ? '#5cd6ff' : '#3a718c';
          ctx.fillRect(sx, 34, Math.round(30 * avail), 10);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(14, 34, 64, 10);
        ctx.fillStyle = dashReady ? '#5cd6ff' : '#3a718c';
        ctx.fillRect(14, 34, Math.round(64 * dashPct), 10);
      }

      if (r.shieldActive) {
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(86, 32, 54, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '6px "PressStart2P", monospace';
        ctx.fillStyle = '#1b1108';
        ctx.fillText('SHIELD', 113, 39.5);
      } else if (vegLv >= 4) {
        // Tier IV Vegemite Jar live auto-recharge meter (0..300m)!
        const rPct = Math.max(0, Math.min(1, this.shieldRechargeDist / 3600));
        ctx.fillStyle = 'rgba(255, 210, 43, 0.16)';
        ctx.fillRect(86, 32, 62, 14);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(86, 32, Math.round(62 * rPct), 14);
        ctx.strokeStyle = 'rgba(255, 210, 43, 0.75)';
        ctx.lineWidth = 1;
        ctx.strokeRect(86, 32, 62, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '5.5px "PressStart2P", monospace';
        ctx.fillStyle = rPct > 0.55 ? '#1b1108' : '#ffd22b';
        ctx.fillText(`JAR ${Math.round(rPct * 100)}%`, 117, 39.5);
      }

      // Equipped Bush Run Gear Loadout Strip (compact Tier badges right under HUD bar!)
      const gearBadges = [
        { lv: vegLv, imgKey: 'pickupShield', fallback: 'J', col: '#ffd22b' },
        { lv: magLv, imgKey: 'runPowerMagnet', fallback: 'M', col: '#47d8ff' },
        { lv: bootsLv, imgKey: 'runPowerBoots', fallback: 'B', col: '#62ff7a' }
      ].filter((g) => g.lv > 0);
      let gx = 12;
      const gy = 64;
      for (let i = 0; i < gearBadges.length; i++) {
        const gb = gearBadges[i];
        ctx.fillStyle = 'rgba(10, 20, 14, 0.80)';
        ctx.fillRect(gx, gy, 44, 20);
        ctx.strokeStyle = gb.col;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(gx, gy, 44, 20);
        const gImg = assets.get(gb.imgKey);
        if (gImg) {
          ctx.drawImage(gImg, gx + 3, gy + 2, 16, 16);
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '6.5px "PressStart2P", monospace';
        ctx.fillStyle = gb.col;
        ctx.fillText(BushRunMeta.getRomanTier(gb.lv), gx + 31, gy + 10.5);
        gx += 49;
      }

      // Center: Score + Multiplier Pill + Biome Name & Combo!
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '14px "PressStart2P", monospace';
      ctx.fillStyle = '#ffffff';
      const scoreText = `SCORE ${Math.round(this.score)}`;
      ctx.fillText(scoreText, W / 2 - 22, 20);

      // Permanent / 2X Multiplier Badge!
      const pillX = W / 2 + 82;
      const pillY = 9;
      ctx.fillStyle = is2xActive ? '#d928c9' : '#21452b';
      ctx.fillRect(pillX, pillY, 44, 20);
      ctx.strokeStyle = is2xActive ? '#ff9df5' : '#ffd22b';
      ctx.lineWidth = 2;
      ctx.strokeRect(pillX, pillY, 44, 20);
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = is2xActive ? '#ffffff' : '#ffd22b';
      ctx.fillText(`x${effMult}`, pillX + 22, pillY + 10.5);

      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = biome.accent;
      ctx.fillText(
        `${biome.name}${this.coinCombo > 1 ? ` • x${this.coinCombo} COMBO` : ''}`,
        W / 2,
        42
      );

      // Right: Coins & Distance (cleanly left of ☰ corner drawer!)
      ctx.textAlign = 'right';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`COINS ${this.coinsCollected}`, W - 56, 20);
      ctx.fillStyle = '#8ef5b8';
      ctx.fillText(`${Math.floor(this.distance / 12)}M`, W - 56, 40);

      // Active Power-Up Countdown Pills along Left Edge (cleanly below Equipped Gear Badges!)
      const activeList = [
        { key: 'eagle', label: 'EAGLE', imgKey: 'runPowerEagle', col: '#ffd22b' },
        { key: 'magnet', label: 'MAGNET', imgKey: 'runPowerMagnet', col: '#47d8ff' },
        { key: 'multiplier', label: '2X STAR', imgKey: 'runPowerMultiplier', col: '#ff73e6' },
        { key: 'boots', label: 'BOOTS', imgKey: 'runPowerBoots', col: '#62ff7a' }
      ];
      let py = gearBadges.length > 0 ? 90 : 68;
      for (let i = 0; i < activeList.length; i++) {
        const item = activeList[i];
        const rem = this.powerUps[item.key] || 0;
        if (rem <= 0) continue;
        const maxDur = BushRunMeta.getPowerDuration(this.meta, item.key);
        const pct = Math.max(0, Math.min(1, rem / Math.max(0.1, maxDur)));
        const px = 12;
        const pw = 132;
        const ph = 28;
        ctx.fillStyle = 'rgba(10, 20, 14, 0.84)';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = item.col;
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, pw, ph);
        const pImg = assets.get(item.imgKey);
        if (pImg) ctx.drawImage(pImg, px + 4, py + 3, 22, 22);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '6px "PressStart2P", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${item.label} ${Math.ceil(rem)}s`, px + 30, py + 10);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(px + 30, py + 18, pw - 38, 5);
        ctx.fillStyle = item.col;
        ctx.fillRect(px + 30, py + 18, Math.round((pw - 38) * pct), 5);
        py += 34;
      }

      // Subtle Bottom Active Mission Progress Bar (sits cleanly inside lower soil strip!)
      const activeMission = BushRunMeta.getActiveMission(this.meta);
      if (activeMission) {
        const mw = Math.min(W - 40, 440);
        const mx = Math.round((W - mw) / 2);
        const my = H - 25;
        const mpct = Math.min(1, activeMission.current / Math.max(1, activeMission.target));
        ctx.fillStyle = 'rgba(8, 16, 12, 0.80)';
        ctx.fillRect(mx, my, mw, 20);
        ctx.strokeStyle = 'rgba(255, 210, 43, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mw, 20);
        // Subtle golden fill behind text
        ctx.fillStyle = 'rgba(255, 210, 43, 0.22)';
        ctx.fillRect(mx + 1, my + 1, Math.round((mw - 2) * mpct), 18);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '6px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`★ ${activeMission.label}`, mx + 8, my + 10.5);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${Math.min(activeMission.current, activeMission.target)}/${activeMission.target}`, mx + mw - 8, my + 10.5);
      }

      ctx.restore();
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.BushRunMeta = BushRunMeta;
  global.DBS.ModeRegistry = global.DBS.ModeRegistry || Object.create(null);
  global.DBS.ModeRegistry.BushRunMode = BushRunMode;
})(window);
