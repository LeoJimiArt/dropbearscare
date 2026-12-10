/**
 * DROP BEAR SCARE 2.0 - Extensible Asset Registry & Loader
 * Uses HTMLImageElement so all assets load directly via file://index.html
 * without CORS / XHR errors.
 *
 * NANO BANANA EXPANSION HOOKS:
 * - Vertical stage backgrounds & sprites live in `assets/`
 * - Side-scroller sprites & 5-layer per-stage parallax backgrounds live in `assets/bushrun/`
 * Drop generated PNGs into those paths and refresh — automatic detection, zero code edits!
 */
(function (global) {
  'use strict';

  const ASSET_MANIFEST = {
    // Core built-in original assets
    required: {
      bgDay: 'code bgv3.jpg',
      bear: 'dropbearv4.png',
      backdrop: 'backdropv6.png',
      playerIdle: 'player low.png',
      playerLeft: 'playerL low.png',
      playerRight: 'playerR low.png',
      playerUp: 'playerUp.png'
    },

    // Optional & side-scroller assets (automatically fall back cleanly when not yet generated)
    optional: {
      // Vertical progression backgrounds (Nano Banana slots)
      bgDusk: 'assets/bg_dusk.png',
      bgNight: 'assets/bg_night.png',
      bgBloodmoon: 'assets/bg_bloodmoon.png',

      // Vertical expanded sprites (Nano Banana slots)
      bearSwoop: 'assets/dropbear_swoop.png',
      bearAlpha: 'assets/dropbear_alpha.png',
      pickupShield: 'assets/pickup_shield.png',
      playerLeft2: 'assets/player_left2.png',
      playerRight2: 'assets/player_right2.png',
      playerUp2: 'assets/player_up2.png',

      // Bush Run & Story Mode character animations & hazards
      runPlayer1: 'assets/bushrun/runner_1.png',
      runPlayer2: 'assets/bushrun/runner_2.png',
      runPlayer3: 'assets/bushrun/runner_3.png',
      runPlayer4: 'assets/bushrun/runner_4.png',
      runPlayer5: 'assets/bushrun/runner_5.png',
      runPlayer6: 'assets/bushrun/runner_6.png',
      runPlayerJump: 'assets/bushrun/runner_jump.png',
      runPlayerFall: 'assets/bushrun/runner_fall.png',
      runPlayerDoubleJump: 'assets/bushrun/runner_doublejump.png',
      runPlayerDuck: 'assets/bushrun/runner_duck.png',
      runBearFly1: 'assets/bushrun/bear_fly_1.png',
      runBearFly2: 'assets/bushrun/bear_fly_2.png',
      runBearFly3: 'assets/bushrun/bear_fly_3.png',
      runBearWalk1: 'assets/bushrun/bear_walk_1.png',
      runBearWalk2: 'assets/bushrun/bear_walk_2.png',
      runBearWalk3: 'assets/bushrun/bear_walk_3.png',
      runBearDrop1: 'assets/bushrun/bear_drop_1.png',
      runBearDrop2: 'assets/bushrun/bear_drop_2.png',
      runBearSquashed: 'assets/bushrun/bear_squashed.png',
      runBearChill1: 'assets/bushrun/bear_chill_1.png',
      runBearChill2: 'assets/bushrun/bear_chill_2.png',
      runKoalaDance1: 'assets/bushrun/koala_dance_1.png',
      runKoalaDance2: 'assets/bushrun/koala_dance_2.png',
      runKingBear: 'assets/bushrun/king_dropbear.png',
      runLeafTrampoline: 'assets/bushrun/leaf_trampoline.png',
      runCanopyWeb: 'assets/bushrun/canopy_web.png',
      runLaunchBarrel: 'assets/bushrun/launch_barrel.png',
      runCanyonBoulder: 'assets/bushrun/canyon_boulder.png',
      runCrocFloat: 'assets/bushrun/croc_float.png',
      runCrocSnap: 'assets/bushrun/croc_snap.png',
      runPlatypus1: 'assets/bushrun/platypus_1.png',
      runPlatypus2: 'assets/bushrun/platypus_2.png',
      runSnakeSlither: 'assets/bushrun/snake_slither.png',
      runSnakeCoil: 'assets/bushrun/snake_coil.png',
      runEagle1: 'assets/bushrun/eagle_fly_1.png',
      runEagle2: 'assets/bushrun/eagle_fly_2.png',
      runRainbowShroom: 'assets/bushrun/rainbow_mushroom.png',
      runSpaceAsteroid: 'assets/bushrun/space_asteroid.png',
      runSpaceSatellite: 'assets/bushrun/space_satellite.png',
      runSpaceCapsule: 'assets/bushrun/space_capsule.png',
      runHammockIdle: 'assets/bushrun/hammock_idle.png',
      runHammockGlide1: 'assets/bushrun/hammock_glide_1.png',
      runHammockGlide2: 'assets/bushrun/hammock_glide_2.png',
      runHammockTuck: 'assets/bushrun/hammock_tuck.png',

      // Selectable Character: RANGER (Stylised 16-bit SNES pixel art Outback Bush Ranger, skin #E59E88)
      ranger_playerIdle: 'assets/ranger/idle.png',
      ranger_playerLeft: 'assets/ranger/left.png',
      ranger_playerLeft2: 'assets/ranger/left2.png',
      ranger_playerRight: 'assets/ranger/right.png',
      ranger_playerRight2: 'assets/ranger/right2.png',
      ranger_playerUp: 'assets/ranger/up.png',
      ranger_playerUp2: 'assets/ranger/up.png',
      ranger_runPlayer1: 'assets/ranger/run_1.png',
      ranger_runPlayer2: 'assets/ranger/run_2.png',
      ranger_runPlayer3: 'assets/ranger/run_3.png',
      ranger_runPlayer4: 'assets/ranger/run_4.png',
      ranger_runPlayer5: 'assets/ranger/run_5.png',
      ranger_runPlayer6: 'assets/ranger/run_6.png',
      ranger_runPlayerJump: 'assets/ranger/jump.png',
      ranger_runPlayerFall: 'assets/ranger/fall.png',
      ranger_runPlayerDoubleJump: 'assets/ranger/doublejump.png',
      ranger_runPlayerDuck: 'assets/ranger/duck.png',
      ranger_runHammockGlide1: 'assets/ranger/hammock_glide_1.png',
      ranger_runHammockGlide2: 'assets/ranger/hammock_glide_2.png',
      ranger_runHammockTuck: 'assets/ranger/hammock_tuck.png',
      ranger_runPlayerEagleRide: 'assets/ranger/eagle_ride.png',
      ranger_runPlayerSpace: 'assets/ranger/space_float.png',

      // Selectable Character: BIGFOOT (16-bit SNES pixel art Brown Sasquatch / Outback Bigfoot)
      bigfoot_playerIdle: 'assets/bigfoot/idle.png',
      bigfoot_playerLeft: 'assets/bigfoot/left.png',
      bigfoot_playerLeft2: 'assets/bigfoot/left2.png',
      bigfoot_playerRight: 'assets/bigfoot/right.png',
      bigfoot_playerRight2: 'assets/bigfoot/right2.png',
      bigfoot_playerUp: 'assets/bigfoot/up.png',
      bigfoot_playerUp2: 'assets/bigfoot/up.png',
      bigfoot_runPlayer1: 'assets/bigfoot/run_1.png',
      bigfoot_runPlayer2: 'assets/bigfoot/run_2.png',
      bigfoot_runPlayer3: 'assets/bigfoot/run_3.png',
      bigfoot_runPlayer4: 'assets/bigfoot/run_4.png',
      bigfoot_runPlayer5: 'assets/bigfoot/run_5.png',
      bigfoot_runPlayer6: 'assets/bigfoot/run_6.png',
      bigfoot_runPlayerJump: 'assets/bigfoot/jump.png',
      bigfoot_runPlayerFall: 'assets/bigfoot/fall.png',
      bigfoot_runPlayerDoubleJump: 'assets/bigfoot/doublejump.png',
      bigfoot_runPlayerDuck: 'assets/bigfoot/duck.png',
      bigfoot_runHammockGlide1: 'assets/bigfoot/hammock_glide_1.png',
      bigfoot_runHammockGlide2: 'assets/bigfoot/hammock_glide_2.png',
      bigfoot_runHammockTuck: 'assets/bigfoot/hammock_tuck.png',
      bigfoot_runPlayerEagleRide: 'assets/bigfoot/eagle_ride.png',
      bigfoot_runPlayerSpace: 'assets/bigfoot/space_float.png',
      runObstacleLog: 'assets/bushrun/obstacle_log.png',
      runObstacleSign: 'assets/bushrun/obstacle_sign.png',
      runObstacleBoulder: 'assets/bushrun/obstacle_boulder.png',
      runEchidnaCoil: 'assets/bushrun/echidna_coil.png',
      runEchidnaRoll1: 'assets/bushrun/echidna_roll_1.png',
      runEchidnaRoll2: 'assets/bushrun/echidna_roll_2.png',
      runSpringPad: 'assets/bushrun/spring_pad.png',
      runCoinGum: 'assets/bushrun/coin_gum.png',
      runCoinGum2: 'assets/bushrun/coin_gum_2.png',
      runCoinGum3: 'assets/bushrun/coin_gum_3.png',
      storyMapBg: 'assets/story/world1_map.png',
      storyBgCanopy: 'assets/story/bg_canopy.png',
      storyBgGorge: 'assets/story/bg_gorge.png',
      storyBgBillabong: 'assets/story/bg_billabong.png',
      storyBgRidge: 'assets/story/bg_ridge.png',
      storyBgHollow: 'assets/story/bg_hollow.png',
      storyBgStarlight: 'assets/story/bg_starlight.png',
      storyBgCliff: 'assets/story/bg_cliff_climb.png',
      storyBgCitadel: 'assets/story/bg_citadel.png',
      storyBgSpace: 'assets/story/bg_space.png',

      // Stage 1-7 Rainbow Campfire stylised 16-bit bush camp props & ground tiles
      campFire1: 'assets/story/camp_fire_1.png',
      campFire2: 'assets/story/camp_fire_2.png',
      campFireEmbers: 'assets/story/camp_fire_embers.png',
      campTent: 'assets/story/camp_tent.png',
      campStump: 'assets/story/camp_stump.png',
      campLogSeat: 'assets/story/camp_log_seat.png',
      campFern: 'assets/story/camp_fern.png',
      campLanternPost: 'assets/story/camp_lantern_post.png',
      campGroundDusk: 'assets/story/camp_ground_tile.png',
      campGroundMorning: 'assets/story/camp_ground_morning.png',

      // Stage 1-8 Crown of the Ancient Ghost Gum 16-bit Citadel assets
      citadelDeckTile: 'assets/story/citadel_deck_tile.png',
      citadelBridgeTile: 'assets/story/citadel_bridge_tile.png',
      citadelBough: 'assets/story/citadel_bough.png',
      citadelBanner: 'assets/story/citadel_banner.png',
      citadelThrone: 'assets/story/citadel_throne.png',
      citadelArch: 'assets/story/citadel_arch.png',
      citadelLantern: 'assets/story/citadel_lantern.png',
      citadelBrazier1: 'assets/story/citadel_brazier_1.png',
      citadelBrazier2: 'assets/story/citadel_brazier_2.png',
      citadelBarkGate: 'assets/story/citadel_bark_gate.png',
      citadelVegemiteJar: 'assets/story/citadel_vegemite_jar.png',

      // Bush Run multi-layer parallax backgrounds & custom 16-bit tiles/power-ups/banner
      runGround: 'assets/bushrun/ground_meadow.png',
      runGroundMeadow: 'assets/bushrun/ground_meadow.png',
      runGroundGorge: 'assets/bushrun/ground_gorge.png',
      runGroundBillabong: 'assets/bushrun/ground_billabong.png',
      runGroundHollow: 'assets/bushrun/ground_hollow.png',
      runGroundCitadel: 'assets/bushrun/ground_citadel.png',
      runBranchPlatform: 'assets/bushrun/branch_platform.png',
      runPowerMagnet: 'assets/bushrun/power_magnet.png',
      runPowerEagle: 'assets/bushrun/power_eagle.png',
      runPowerMultiplier: 'assets/bushrun/power_multiplier.png',
      runPowerBoots: 'assets/bushrun/power_boots.png',
      runHomeBanner: 'assets/bushrun/bushrun_banner.png',
      runBgSky_daylight: 'assets/bushrun/bg_sky_daylight.png',
      runBgSky_dusk: 'assets/bushrun/bg_sky_dusk.png',
      runBgSky_night: 'assets/bushrun/bg_sky_night.png',
      runBgSky_bloodmoon: 'assets/bushrun/bg_sky_bloodmoon.png',
      runBgFar: 'assets/bushrun/bg_far.png',
      runBgFar_daylight: 'assets/bushrun/bg_far_daylight.png',
      runBgFar_dusk: 'assets/bushrun/bg_far_dusk.png',
      runBgFar_night: 'assets/bushrun/bg_far_night.png',
      runBgFar_bloodmoon: 'assets/bushrun/bg_far_bloodmoon.png',
      runBgMid: 'assets/bushrun/bg_mid.png',
      runBgMid_daylight: 'assets/bushrun/bg_mid_daylight.png',
      runBgMid_dusk: 'assets/bushrun/bg_mid_dusk.png',
      runBgMid_night: 'assets/bushrun/bg_mid_night.png',
      runBgMid_bloodmoon: 'assets/bushrun/bg_mid_bloodmoon.png',
      runBgNear: 'assets/bushrun/bg_near.png',
      runBgNear_daylight: 'assets/bushrun/bg_near_daylight.png',
      runBgNear_dusk: 'assets/bushrun/bg_near_dusk.png',
      runBgNear_night: 'assets/bushrun/bg_near_night.png',
      runBgNear_bloodmoon: 'assets/bushrun/bg_near_bloodmoon.png'
    },

    // Named animation sequences
    animations: {
      bearClassic: ['bear'],
      bearAnimated: ['bear', 'bearSwoop'],
      bearAlpha: ['bearAlpha', 'bearSwoop'],
      playerIdle: ['playerIdle'],
      playerLeft: ['playerLeft', 'playerLeft2'],
      playerRight: ['playerRight', 'playerRight2'],
      playerSummon: ['playerUp', 'playerUp2'],
      // Bush Run & Story Mode smooth multi-frame animations
      runnerRun: ['runPlayer1', 'runPlayer2', 'runPlayer5', 'runPlayer3', 'runPlayer4', 'runPlayer6'],
      runnerFlyBear: ['runBearFly1', 'runBearFly2', 'runBearFly3', 'runBearFly2'],
      runnerWalkBear: ['runBearWalk1', 'runBearWalk2', 'runBearWalk3', 'runBearWalk2'],
      runnerDropBear: ['runBearDrop1', 'runBearDrop2'],
      hammockGlide: ['runHammockGlide1', 'runHammockGlide2'],
      koalaDance: ['runKoalaDance1', 'runKoalaDance2'],
      platypusWave: ['runPlatypus1', 'runPlatypus2'],
      echidnaRoll: ['runEchidnaRoll1', 'runEchidnaRoll2'],
      coinSpin: ['runCoinGum', 'runCoinGum2', 'runCoinGum3', 'runCoinGum2'],
      campFire: ['campFire1', 'campFire2'],
      citadelBrazier: ['citadelBrazier1', 'citadelBrazier2']
    }
  };

  const CHARACTERS = [
    {
      id: 'classic',
      name: 'CLASSIC',
      subtitle: 'ORIGINAL SILHOUETTE',
      accent: '#ffd22b',
      previewKey: 'playerIdle',
      runPreviewKey: 'runPlayer1',
      unlockHint: 'STARTER HERO'
    },
    {
      id: 'ranger',
      name: 'RANGER',
      subtitle: 'OUTBACK HAT HERO',
      accent: '#42e66a',
      previewKey: 'ranger_playerIdle',
      runPreviewKey: 'ranger_runPlayer1',
      unlockHint: 'CLEAR 1-2 OR SCORE 50+'
    },
    {
      id: 'bigfoot',
      name: 'BIGFOOT',
      subtitle: 'OUTBACK SASQUATCH',
      accent: '#e08b46',
      previewKey: 'bigfoot_playerIdle',
      runPreviewKey: 'bigfoot_runPlayer1',
      unlockHint: 'CLEAR 1-5 OR SCORE 120+'
    }
  ];

  const PLAYER_SWAPPABLE_KEYS = new Set([
    'playerIdle',
    'playerLeft',
    'playerLeft2',
    'playerRight',
    'playerRight2',
    'playerUp',
    'playerUp2',
    'runPlayer1',
    'runPlayer2',
    'runPlayer3',
    'runPlayer4',
    'runPlayer5',
    'runPlayer6',
    'runPlayerJump',
    'runPlayerFall',
    'runPlayerDoubleJump',
    'runPlayerDuck',
    'runHammockGlide1',
    'runHammockGlide2',
    'runHammockTuck',
    'runPlayerEagleRide',
    'runPlayerSpace'
  ]);

  const CHAR_STORAGE_KEY = 'dropbear_character_v1';
  const CHAR_UNLOCK_STORAGE_KEY = 'dropbear_char_unlocks_v1';

  class AssetManager {
    constructor() {
      this.images = {};
      this.loadedCount = 0;
      this.totalCount = 0;
      this.ready = false;
      this.unlockedCharacters = this._loadUnlockedCharacters();
      this.activeCharacter = this._loadCharacterId();
      if (!this.isCharacterUnlocked(this.activeCharacter)) {
        this.activeCharacter = 'classic';
      }
    }

    _loadUnlockedCharacters() {
      const set = { classic: true };
      try {
        const raw = localStorage.getItem(CHAR_UNLOCK_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach((id) => {
              if (CHARACTERS.some((c) => c.id === id)) set[id] = true;
            });
          } else if (parsed && typeof parsed === 'object') {
            Object.keys(parsed).forEach((id) => {
              if (parsed[id] && CHARACTERS.some((c) => c.id === id)) set[id] = true;
            });
          }
        }
      } catch (e) {}
      return set;
    }

    _saveUnlockedCharacters() {
      try {
        localStorage.setItem(CHAR_UNLOCK_STORAGE_KEY, JSON.stringify(Object.keys(this.unlockedCharacters)));
      } catch (e) {}
    }

    isCharacterUnlocked(id) {
      if (id === 'classic') return true;
      return !!(this.unlockedCharacters && this.unlockedCharacters[id]);
    }

    unlockCharacter(id) {
      if (!CHARACTERS.some((c) => c.id === id)) return false;
      const wasUnlocked = this.isCharacterUnlocked(id);
      this.unlockedCharacters[id] = true;
      this._saveUnlockedCharacters();
      return !wasUnlocked;
    }

    unlockAllCharacters() {
      CHARACTERS.forEach((c) => {
        this.unlockedCharacters[c.id] = true;
      });
      this._saveUnlockedCharacters();
    }

    resetCharacterProgress() {
      this.unlockedCharacters = { classic: true };
      this.activeCharacter = 'classic';
      try {
        localStorage.removeItem(CHAR_STORAGE_KEY);
        localStorage.removeItem(CHAR_UNLOCK_STORAGE_KEY);
      } catch (e) {}
    }

    _loadCharacterId() {
      try {
        const saved = localStorage.getItem(CHAR_STORAGE_KEY);
        if (saved && CHARACTERS.some((c) => c.id === saved)) return saved;
      } catch (e) {}
      return 'classic';
    }

    getCharacterId() {
      return this.activeCharacter;
    }

    getCharacter() {
      return CHARACTERS.find((c) => c.id === this.activeCharacter) || CHARACTERS[0];
    }

    setCharacter(id) {
      const found = CHARACTERS.find((c) => c.id === id);
      if (!found || !this.isCharacterUnlocked(found.id)) return this.activeCharacter;
      this.activeCharacter = found.id;
      try {
        localStorage.setItem(CHAR_STORAGE_KEY, found.id);
      } catch (e) {}
      return this.activeCharacter;
    }

    cycleCharacter(delta) {
      const unlocked = CHARACTERS.filter((c) => this.isCharacterUnlocked(c.id));
      if (unlocked.length <= 1) return this.activeCharacter;
      const idx = unlocked.findIndex((c) => c.id === this.activeCharacter);
      const nextIdx = (idx + (delta || 1) + unlocked.length) % unlocked.length;
      return this.setCharacter(unlocked[nextIdx].id);
    }

    loadAll() {
      const reqEntries = Object.entries(ASSET_MANIFEST.required);
      const optEntries = Object.entries(ASSET_MANIFEST.optional);
      this.totalCount = reqEntries.length + optEntries.length;

      const promises = [];
      for (const [key, src] of reqEntries) {
        promises.push(this._loadImage(key, src, true));
      }
      for (const [key, src] of optEntries) {
        promises.push(this._loadImage(key, src, false));
      }

      return Promise.all(promises).then(() => {
        this.ready = true;
        return this;
      });
    }

    _loadImage(key, src, required) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images[key] = img;
          this.loadedCount++;
          resolve(img);
        };
        img.onerror = () => {
          if (required) {
            console.warn('[DropBearScare] Required image failed to load:', src);
          }
          this.images[key] = null;
          this.loadedCount++;
          resolve(null);
        };
        img.src = src;
      });
    }

    /** Direct unmapped sprite lookup (used by Character Select UI previews). */
    getRaw(key) {
      return this.images[key] || null;
    }

    /** Automatically resolves the active cosmetic character for all player sprites. */
    get(key) {
      if (this.activeCharacter && this.activeCharacter !== 'classic' && PLAYER_SWAPPABLE_KEYS.has(key)) {
        const alt = this.images[this.activeCharacter + '_' + key];
        if (alt) return alt;
      }
      return this.images[key] || null;
    }

    /**
     * Resolves a stage-specific parallax layer first (`runBgMid_dusk`),
     * then falls back to the generic layer (`runBgMid`), or null for procedural art.
     */
    getStageLayer(baseKey, stageId) {
      return this.images[baseKey + '_' + stageId] || this.images[baseKey] || null;
    }

    getAnimFrame(animName, timeSeconds, fps, fallbackKey) {
      const keys = ASSET_MANIFEST.animations[animName];
      if (!keys || !keys.length) return fallbackKey ? this.get(fallbackKey) : null;
      const valid = [];
      for (let i = 0; i < keys.length; i++) {
        const img = this.get(keys[i]);
        if (img) valid.push(img);
      }
      if (!valid.length) return fallbackKey ? this.get(fallbackKey) : null;
      if (valid.length === 1) return valid[0];
      const idx = Math.floor(timeSeconds * (fps || 8)) % valid.length;
      return valid[idx];
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.CHARACTERS = CHARACTERS;
  global.DBS.ASSET_MANIFEST = ASSET_MANIFEST;
  global.DBS.AssetManager = AssetManager;
})(window);
