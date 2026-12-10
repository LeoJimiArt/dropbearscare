/**
 * DROP BEAR SCARE 2.0 - Story Mode Controller
 *
 * Manages:
 *  1. Animated Story Opening Cutscene (`SUB.CUTSCENE`) starring our Bushwalker,
 *     the Golden Vegemite Jar, and King Drop Bear with comic Speech Bubbles!
 *  2. Bright, Sunlit Rural Australia World 1 Overworld Map (`SUB.OVERWORLD`)
 *     featuring `assets/story/world1_map.png`, drifting clouds, sparkling Billabong
 *     water, painted roads, bouncing landmark pins, and a warm parchment map card!
 *  3. Zoomed-Out AAA 2D Platformer Engine (`1-1 Gumtree Trail` & `B1 Vegemite Vault`)
 *  4. Seamless Embedded Classic Survival Ambush Segment (`SUB.SEGMENT`)
 *  5. Stage Clear Gum Star Tally with victory fanfare & persistent progress (`SUB.CLEAR`)
 */
(function (global) {
  'use strict';

  const SUB = {
    CUTSCENE: 'cutscene',
    OVERWORLD: 'overworld',
    PLATFORMER: 'platformer',
    HAMMOCK: 'hammock',
    STARLIGHT: 'starlight',
    SPACE: 'space',
    CAMPFIRE: 'campfire',
    BOSS: 'boss',
    SEGMENT_TRANSITION: 'segment_transition',
    SEGMENT: 'segment',
    CLEAR: 'clear',
    ENDING: 'ending'
  };

  // 4-Beat Animated Intro Plot: King Drop Bear steals the Golden Vegemite Jar!
  const INTRO_SCENES = [
    {
      speaker: 'BUSHWALKER',
      side: 'left',
      bubbleColor: '#fffdf2',
      accent: '#2c7a3b',
      text: "Ah, another sunny morning in Eucalyptus Valley! Good thing the town's Golden Vegemite Jar is safe right here!"
    },
    {
      speaker: 'KING DROP BEAR',
      side: 'right',
      bubbleColor: '#fff4e8',
      accent: '#d92b2b',
      text: "G'DAY, MATE! That Golden Vegemite belongs to the DROP BEAR KINGDOM now! Drop Bear Army, take the valley!"
    },
    {
      speaker: 'KING DROP BEAR',
      side: 'right',
      bubbleColor: '#fff4e8',
      accent: '#d92b2b',
      text: 'Want it back? Climb all the way to my Ancient Ghost Gum in Stage 1-8 — if you can get past my crew! MWAHAHA!'
    },
    {
      speaker: 'BUSHWALKER',
      side: 'left',
      bubbleColor: '#fffdf2',
      accent: '#2c7a3b',
      text: 'Not on my watch! Time to stomp some Drop Bears, slide past spiny echidnas, and bring the Vegemite home!'
    }
  ];

  // 5-Beat Illustrated Story Ending Sequence (played after defeating King Drop Bear in Stage 1-8!)
  const ENDING_SCENES = [
    {
      chapter: 'FINALE • DAWN OVER THE GHOST GUM',
      speaker: 'HERO',
      side: 'left',
      bubbleColor: '#fffdf2',
      accent: '#2c7a3b',
      text: 'The Blood Moon is gone and the Golden Vegemite Jar is back where it belongs! Nice try, Your Majesty!'
    },
    {
      chapter: 'FINALE • ROYAL SURRENDER',
      speaker: 'KING DROP BEAR',
      side: 'right',
      bubbleColor: '#fff4e8',
      accent: '#d92b2b',
      text: "Alright, alright... fair dinkum, mate! You out-jumped my whole Drop Bear Army. Keep your precious Vegemite... for now!"
    },
    {
      chapter: 'FINALE • GOLDEN EAGLE FLIGHT HOME',
      speaker: 'HERO',
      side: 'left',
      bubbleColor: '#fffdf2',
      accent: '#c4830e',
      text: 'Thanks for the lift, big fella! Wait till Billy, Paddy, and the whole valley see what we brought home!'
    },
    {
      chapter: 'FINALE • GREAT VEGEMITE FEAST',
      speaker: 'BILLY & PADDY',
      side: 'right',
      bubbleColor: '#fffdf2',
      accent: '#2c7a3b',
      text: "HOORAY! The Golden Vegemite is saved! Grab a slice of toast by the fire — Eucalyptus Valley's greatest hero is home!"
    },
    {
      chapter: 'WORLD 1 COMPLETE!',
      isFinaleCard: true
    }
  ];

  class StoryMode extends global.DBS.BaseMode {
    constructor(game, modeConfig) {
      super(game, modeConfig);
      this.world = global.DBS.WORLD_1;
      this.subState = SUB.OVERWORLD;

      this.selectedNodeId = '1-1';
      this.walkerX = 96;
      this.walkerY = 332;
      this.walkerFacing = 1;
      this.mapAnimTime = 0;

      // Opening Cutscene state
      this.cutsceneIndex = 0;
      this.cutsceneTime = 0;
      this.cutsceneTyped = 0;
      this.cutsceneBlipCounter = 0;

      // Story Ending Sequence state
      this.endingIndex = 0;
      this.endingTime = 0;
      this.endingTyped = 0;
      this.endingBlipCounter = 0;
      this.endingConfetti = [];

      this.platformer = null;
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      this.campfireTrip = null;
      this.kingBoss = null;
      this.lastHammockCarry = null;
      this.activeSegment = null;
      this.segmentPlayer = null;
      this.segmentRunner = null;
      this.segmentBears = [];
      this.segmentPassed = 0;
      this.segmentIntroTimer = 0;
      this.segTransition = null;

      this.clearResult = null;
      this.storyProgress = this._loadStoryProgress();
    }

    _loadStoryProgress() {
      try {
        const raw = localStorage.getItem('dropbear_story_w1_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            cleared: parsed.cleared || {},
            stars: parsed.stars || {},
            unlocked: parsed.unlocked || {},
            totalCoins: Math.max(0, Number(parsed.totalCoins) || 0),
            seenIntro: !!parsed.seenIntro,
            seenEnding: !!parsed.seenEnding,
            adminUnlockAll: !!parsed.adminUnlockAll
          };
        }
      } catch (e) {}
      return {
        cleared: {},
        stars: {},
        unlocked: {},
        totalCoins: 0,
        seenIntro: false,
        seenEnding: false,
        adminUnlockAll: false
      };
    }

    reloadProgressFromStorage() {
      this.storyProgress = this._loadStoryProgress();
      const cur = this._getNode(this.selectedNodeId);
      if (!cur || !this._isNodeUnlocked(cur)) {
        this.selectedNodeId = '1-1';
        const first = this._getNode('1-1');
        this.walkerX = first.x;
        this.walkerY = first.y;
      }
    }

    unlockAllAdmin() {
      this.storyProgress.adminUnlockAll = true;
      this.storyProgress.unlocked = this.storyProgress.unlocked || {};
      const nodes = this.world && Array.isArray(this.world.nodes) ? this.world.nodes : [];
      for (let i = 0; i < nodes.length; i++) {
        this.storyProgress.unlocked[nodes[i].id] = true;
      }
      this._saveStoryProgress();
    }

    _isNodeUnlocked(node) {
      if (!node) return false;
      if (this.storyProgress && this.storyProgress.adminUnlockAll) return true;
      if (node.id === '1-1') return true;
      if (this.storyProgress.unlocked && this.storyProgress.unlocked[node.id]) return true;
      if (node.requiresUnlock) return false;
      if (node.unlockAfter) {
        return !!(this.storyProgress.cleared && this.storyProgress.cleared[node.unlockAfter]);
      }
      return true;
    }

    _isNodeVisibleOnMap(node) {
      if (!node) return false;
      // Keep Secret Signal (1-S) completely hidden on the Story Map until unlocked!
      if (node.requiresUnlock && !this._isNodeUnlocked(node)) return false;
      return true;
    }

    _isNodePlayable(node) {
      return !!(node && node.playable && this._isNodeUnlocked(node) && this.world.levels[node.id]);
    }

    _saveStoryProgress() {
      try {
        localStorage.setItem('dropbear_story_w1_v1', JSON.stringify(this.storyProgress));
      } catch (e) {}
    }

    _countTotalStars() {
      let total = 0;
      const map = this.storyProgress.stars || {};
      const nodes = this.world && Array.isArray(this.world.nodes) ? this.world.nodes : [];
      for (let i = 0; i < nodes.length; i++) {
        const arr = map[nodes[i].id];
        if (Array.isArray(arr)) {
          for (let s = 0; s < 3; s++) {
            if (arr[s]) total++;
          }
        }
      }
      return total;
    }

    _getMaxTotalStars() {
      const nodes = this.world && Array.isArray(this.world.nodes) ? this.world.nodes : [];
      return nodes.length * 3;
    }

    reset() {
      super.reset();
      this.selectedNodeId = '1-1';
      const first = this._getNode('1-1');
      this.walkerX = first.x;
      this.walkerY = first.y;
      this.platformer = null;
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      this.campfireTrip = null;
      this.kingBoss = null;
      this.lastHammockCarry = null;
      this.activeSegment = null;
      this.pendingIntroNode = null;

      // Always open directly onto the World 1 Overworld Map (Intro plays at the start of 1-1!)
      this.subState = SUB.OVERWORLD;
    }

    _startCutscene(targetNode) {
      this.subState = SUB.CUTSCENE;
      this.pendingIntroNode = targetNode || null;
      this.cutsceneIndex = 0;
      this.cutsceneTime = 0;
      this.cutsceneTyped = 0;
      this.cutsceneBlipCounter = 0;
      this.game.hitRegions.length = 0;
      this.game.audio.playMusic('overworld');
    }

    _finishCutscene() {
      this.storyProgress.seenIntro = true;
      this._saveStoryProgress();
      const targetNode = this.pendingIntroNode;
      this.pendingIntroNode = null;
      if (targetNode) {
        this._launchSelectedLevel(true);
      } else {
        this.subState = SUB.OVERWORLD;
        this.game.audio.playTone('start');
        this.game.audio.playMusic('overworld');
      }
    }

    handlePauseOrEscape() {
      if (this.subState === SUB.CUTSCENE) {
        this._finishCutscene();
        return true;
      }
      if (this.subState === SUB.ENDING) {
        if (this.endingIndex < ENDING_SCENES.length - 1) {
          this.endingIndex = ENDING_SCENES.length - 1;
          this.endingTime = 0;
          this.endingTyped = 0;
          this.game.audio.playTone('ui');
        } else {
          this._finishEndingSequence();
        }
        return true;
      }
      return false;
    }

    _startEndingSequence() {
      this.subState = SUB.ENDING;
      this.endingIndex = 0;
      this.endingTime = 0;
      this.endingTyped = 0;
      this.endingBlipCounter = 0;
      this.endingConfetti = Array.from({ length: 42 }, (_, i) => ({
        x: (i * 37) % this.cfg.WIDTH,
        y: -20 - ((i * 53) % 420),
        vx: -25 + (i % 5) * 14,
        vy: 55 + (i % 4) * 26,
        size: 6 + (i % 3) * 3,
        rot: i * 0.6,
        vrot: (i % 2 === 0 ? 1 : -1) * (2 + (i % 3)),
        color: ['#ffd22b', '#42e66a', '#ff6b6b', '#7ef8ff', '#ffae42'][i % 5]
      }));
      this.game.hitRegions.length = 0;
      this.game.audio.playMusic('overworld');
      this.game.audio.playSfx('clear');
    }

    _advanceEnding() {
      const scene = ENDING_SCENES[this.endingIndex];
      if (!scene) {
        this._finishEndingSequence();
        return;
      }
      if (scene.isFinaleCard) {
        this._finishEndingSequence();
        return;
      }
      if (this.endingTyped < scene.text.length) {
        this.endingTyped = scene.text.length;
        return;
      }
      this.endingIndex++;
      this.endingTime = 0;
      this.endingTyped = 0;
      this.endingBlipCounter = 0;
      if (this.endingIndex >= ENDING_SCENES.length) {
        this._finishEndingSequence();
      } else if (ENDING_SCENES[this.endingIndex].isFinaleCard) {
        this.game.audio.playSfx('star');
      } else if (this.endingIndex === 2) {
        this.game.audio.playSfx('dash', { rate: 1.15 });
      } else if (this.endingIndex === 3) {
        this.game.audio.playSfx('clear');
      } else {
        this.game.audio.playTone('ui');
      }
    }

    _finishEndingSequence() {
      this.storyProgress.seenEnding = true;
      this._saveStoryProgress();
      this._returnToMapAfterClear(null);
    }

    _advanceCutscene() {
      const scene = INTRO_SCENES[this.cutsceneIndex];
      if (!scene) {
        this._finishCutscene();
        return;
      }
      // First press finishes typewriter text immediately; second press advances beat!
      if (this.cutsceneTyped < scene.text.length) {
        this.cutsceneTyped = scene.text.length;
        return;
      }
      this.cutsceneIndex++;
      if (this.cutsceneIndex >= INTRO_SCENES.length) {
        this._finishCutscene();
      } else {
        this.cutsceneTime = 0;
        this.cutsceneTyped = 0;
        this.cutsceneBlipCounter = 0;
        if (this.cutsceneIndex === 1) {
          this.game.audio.playSfx('roar', { volume: 0.48 });
          this.game.effects.triggerShake(8, 0.22);
        } else if (this.cutsceneIndex === 2) {
          this.game.audio.playSfx('spring', { rate: 1.15 });
        } else {
          this.game.audio.playTone('ui');
        }
      }
    }

    _getNode(id) {
      return this.world.nodes.find((n) => n.id === id) || this.world.nodes[0];
    }

    _selectNode(id) {
      if (!id || id === this.selectedNodeId) return;
      const cur = this._getNode(this.selectedNodeId);
      const next = this._getNode(id);
      if (!this._isNodeVisibleOnMap(next)) return;
      if (next.x !== cur.x) this.walkerFacing = next.x > cur.x ? 1 : -1;
      this.selectedNodeId = id;
      this.game.audio.playTone('ui');
    }

    _launchSelectedLevel(skipIntro) {
      const node = this._getNode(this.selectedNodeId);
      if (!this._isNodePlayable(node)) {
        this.game.audio.playTone('ui');
        if (node.requiresUnlock && !this._isNodeUnlocked(node)) {
          this.game.effects.showBanner('SECRET LEVEL LOCKED', 'FIND THE ROCKET PORTAL IN 1-3!', 2.3);
        } else if (node.unlockAfter && !this._isNodeUnlocked(node)) {
          const prereq = this._getNode(node.unlockAfter);
          const pCode = (prereq && prereq.code) || node.unlockAfter;
          this.game.effects.showBanner('STAGE LOCKED', `CLEAR ${pCode} TO UNLOCK ${node.code}!`, 2.2);
        } else {
          this.game.effects.showBanner(node.code + ' LOCKED', 'PROGRESS THROUGH STORY MODE!', 2.0);
        }
        return;
      }

      // Play the Story Intro right at the start of Stage 1-1 (with SKIP [ESC] option!)
      if (!skipIntro && node.id === '1-1') {
        this._startCutscene(node);
        return;
      }

      this.game.hitRegions.length = 0;
      const levelData = this.world.levels[node.id];
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      if (this.campfireTrip && typeof this.campfireTrip.destroy === 'function') {
        this.campfireTrip.destroy();
      }
      this.campfireTrip = null;
      this.kingBoss = null;

      if (levelData.isFinalBoss && global.DBS.KingBossEngine) {
        this.platformer = null;
        this.kingBoss = new global.DBS.KingBossEngine(this.game, {
          onLevelClear: (res) => this._onLevelCleared(node, res),
          onPlayerDefeated: () => this.game.triggerGameOver()
        });
        this.subState = SUB.BOSS;
        this.game.audio.playTone('start');
        this.game.audio.playMusic('hollow');
        this.game.effects.showBanner('1-8 ANCIENT GHOST GUM', 'CROSS THE BLOOD-MOON BRIDGE TO THE THRONE ▶', 2.4);
        return;
      }

      if (levelData.isSpaceFloat && global.DBS.SpaceFloatEngine) {
        this.platformer = null;
        this.spaceFloat = new global.DBS.SpaceFloatEngine(this.game, {
          onLevelClear: (res) => this._onLevelCleared(node, res),
          onPlayerDefeated: () => this.game.triggerGameOver()
        });
        this.subState = SUB.SPACE;
        this.game.audio.playTone('start');
        this.game.audio.playMusic('space');
        this.game.effects.showBanner('1-✦ ORBITAL DRIFT!', 'ZERO-G SPACE FLOAT • THRUST WITH ARROWS & SPACE!', 2.4);
        return;
      }

      if (levelData.isCampfireTrip && global.DBS.CampfireTripEngine) {
        this.platformer = null;
        this.campfireTrip = new global.DBS.CampfireTripEngine(this.game, {
          onLevelClear: (res) => this._onLevelCleared(node, res),
          onPlayerDefeated: () => this.game.triggerGameOver()
        });
        this.subState = SUB.CAMPFIRE;
        this.game.audio.playTone('start');
        this.game.audio.playMusic('overworld');
        this.game.effects.showBanner('1-7 RAINBOW CAMPFIRE', 'FIND THE GLOWING SHROOM & SIT AT THE FIRE!', 2.5);
        return;
      }

      if (levelData.isStarlight && global.DBS.StarlightEngine) {
        this.platformer = null;
        this.starlight = new global.DBS.StarlightEngine(this.game, {
          onLevelClear: (res) => this._onLevelCleared(node, res),
          onPlayerDefeated: () => this.game.triggerGameOver()
        });
        this.subState = SUB.STARLIGHT;
        this.game.audio.playTone('start');
        this.game.audio.playMusic('starlight');
        this.game.effects.showBanner('1-★ STARLIGHT STAMPEDE!', 'BURST ABOVE THE CANOPY!', 2.0);
        return;
      }
      this.platformer = new global.DBS.PlatformerEngine(this.game, levelData, {
        onTriggerSegment: (seg) => this._startEmbeddedSegment(seg),
        onStartHammockDescent: (carry) => this._startHammockDescent(node, carry),
        onSecretPortalUnlocked: (levelId) => this._onSecretPortalUnlocked(levelId),
        onLevelClear: (res) => this._onLevelCleared(node, res),
        onPlayerDefeated: () => this.game.triggerGameOver()
      });

      this.subState = SUB.PLATFORMER;
      this.game.audio.playTone('start');
      this.game.audio.playMusic(levelData.musicTrack || 'story');
      this.game.effects.showBanner(
        levelData.name,
        levelData.isBonus
          ? '25s TREASURE RUSH!'
          : levelData.isTreetop
          ? 'REACH THE SUMMIT HAMMOCK!'
          : levelData.isHollow
          ? 'VINE SWINGING, SNAKES & SECRET SWITCH!'
          : levelData.isRidge
          ? 'SIGN CATAPULTS & TWIN ALPHA BOSS!'
          : levelData.isBillabong
          ? 'LILY PADS, CROCS & WHITEWATER RAPIDS!'
          : levelData.isGorge
          ? 'BARRELS, ZIPLINES & BOULDERS!'
          : 'WATCH THE TOP CANOPY!',
        2.0
      );
    }

    _startHammockDescent(node, carry) {
      this.lastHammockCarry = {
        node: node,
        carry: {
          ...(carry || {}),
          stars: Array.isArray(carry && carry.stars) ? carry.stars.slice() : [false, false, false]
        }
      };
      this.hammock = new global.DBS.HammockDescentEngine(this.game, carry, {
        onDescentComplete: (res) => this._onLevelCleared(node, res),
        onPlayerDefeated: () => this.game.triggerGameOver()
      });
      this.subState = SUB.HAMMOCK;
      this.game.audio.playMusic('intense');
      // Seamless pier dive skips the hard flash cut so the camera swoops continuously into the sky!
      if (!(carry && carry.fromPier)) {
        this.game.effects.triggerFlash('#fff6b0', 0.22);
      }
      this.game.effects.showBanner('HAMMOCK PARAGLIDE!', 'EVADE CHASING DROP BEARS!', 2.3);
    }

    _onSecretPortalUnlocked(levelId) {
      this.storyProgress.unlocked = this.storyProgress.unlocked || {};
      this.storyProgress.unlocked[levelId] = true;
      this._saveStoryProgress();
      this.platformer = null;
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      this.kingBoss = null;
      this.game.hitRegions.length = 0;
      this._selectNode(levelId);
      this.subState = SUB.OVERWORLD;
      this.game.audio.playSfx('star');
      this.game.audio.playMusic('overworld');
      this.game.effects.triggerFlash('#b8f8ff', 0.4);
      this.game.effects.showBanner('NEW SECRET LEVEL!', '1-✦ ORBITAL DRIFT UNLOCKED!', 2.8);
    }

    onViewportResize() {
      const syncEngine = (eng) => {
        if (!eng) return;
        eng.W = this.cfg.WIDTH;
        eng.H = this.cfg.HEIGHT;
        if (typeof eng._getBaseZoom === 'function') {
          eng.baseZoom = eng._getBaseZoom();
          eng.zoom = eng.baseZoom;
          eng.targetZoom = eng.baseZoom;
        }
        if (eng.zoom) {
          eng.viewW = this.cfg.WIDTH / eng.zoom;
          eng.viewH = this.cfg.HEIGHT / eng.zoom;
        }
      };
      syncEngine(this.platformer);
      syncEngine(this.starlight);
      syncEngine(this.spaceFloat);
      syncEngine(this.campfireTrip);
      syncEngine(this.kingBoss);
    }

    hasActiveStage() {
      return !!(this.platformer || this.hammock || this.starlight || this.spaceFloat || this.campfireTrip || this.kingBoss);
    }

    shouldShowTouchControls() {
      // Display on-screen touch controls ONLY during active Story gameplay!
      // Hidden on World 1 Map, Intro/Ending cutscenes, Stage Clear tally & transitions so users navigate via direct touch.
      return (
        this.subState === SUB.PLATFORMER ||
        this.subState === SUB.HAMMOCK ||
        this.subState === SUB.STARLIGHT ||
        this.subState === SUB.SPACE ||
        this.subState === SUB.CAMPFIRE ||
        this.subState === SUB.BOSS ||
        this.subState === SUB.SEGMENT
      );
    }

    canRetryFromCheckpoint() {
      if (this.subState === SUB.HAMMOCK && this.lastHammockCarry) return true;
      if (this.platformer && (this.platformer.checkpointReached || this.platformer.summitCheckpointReached)) {
        return true;
      }
      return false;
    }

    getCheckpointLabel() {
      if (this.subState === SUB.HAMMOCK && this.lastHammockCarry) {
        return 'RETRY HAMMOCK [ENTER]';
      }
      return 'FROM CHECKPOINT [ENTER]';
    }

    retryFromCheckpoint() {
      if (this.subState === SUB.HAMMOCK && this.lastHammockCarry) {
        const saved = this.lastHammockCarry;
        const freshCarry = {
          ...saved.carry,
          lives: saved.carry.maxLives || 3,
          shieldActive: false,
          shieldTimer: 0,
          fromPier: false,
          startScreenX: null,
          startScreenY: null,
          startTilt: 0
        };
        this._startHammockDescent(saved.node, freshCarry);
        return;
      }
      if (this.platformer) {
        this.activeSegment = null;
        this.segmentRunner = null;
        this.segmentPlayer = null;
        this.segmentBears = [];
        this.segTransition = null;
        this.hammock = null;
        this.platformer.respawnAtCheckpoint();
        this.subState = SUB.PLATFORMER;
        this.game.audio.playTone('start');
        this.game.audio.playMusic((this.platformer.level && this.platformer.level.musicTrack) || 'story');
        this.game.effects.showBanner('CHECKPOINT RESPAWN!', '3 HEARTS RESTORED!', 1.6);
      }
    }

    retryFromStageStart() {
      this.activeSegment = null;
      this.segmentRunner = null;
      this.segmentPlayer = null;
      this.segmentBears = [];
      this.segTransition = null;
      this.hammock = null;
      this.lastHammockCarry = null;
      this._launchSelectedLevel(true);
    }

    returnToWorldMap() {
      this.activeSegment = null;
      this.segmentRunner = null;
      this.segmentPlayer = null;
      this.segmentBears = [];
      this.segTransition = null;
      this.platformer = null;
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      if (this.campfireTrip && typeof this.campfireTrip.destroy === 'function') {
        this.campfireTrip.destroy();
      }
      this.campfireTrip = null;
      this.kingBoss = null;
      this.lastHammockCarry = null;
      this.game.hitRegions.length = 0;
      this.subState = SUB.OVERWORLD;
      this.game.audio.playTone('ui');
      this.game.audio.playMusic('overworld');
    }

    _startEmbeddedSegment(seg) {
      this.activeSegment = seg;
      this.segmentPassed = 0;
      this.segmentBears = [];
      this.segmentRunner = null;
      this.segmentPlayer = null;
      this.segmentIntroTimer = 0.85;

      const isBushRun = seg.type === 'bushrun_escape';
      if (isBushRun && global.DBS.ModeRegistry.BushRunMode) {
        const bushCfg = this.cfg.MODES[2];
        this.segmentRunner = new global.DBS.ModeRegistry.BushRunMode(this.game, bushCfg);
        this.segmentRunner.reset();
        // Lock embedded stampede directly into the Red-Dirt Outback sunset biome (no arcade map-change banners!)
        this.segmentRunner.lockBiomeIndex = 1;
        this.segmentRunner.stageIndex = 1;
        this.segmentRunner.prevStageIndex = 1;
        this.segmentRunner.stageFade = 1;
        if (this.platformer && this.segmentRunner.runner) {
          this.segmentRunner.runner.lives = this.platformer.player.lives;
          this.segmentRunner.runner.maxLives = this.platformer.player.maxLives;
          if (this.platformer.player.shieldActive) {
            this.segmentRunner.runner.shieldActive = true;
            this.segmentRunner.runner.shieldTimer = 25;
          }
        }
      } else {
        const classicModeCfg = this.cfg.MODES[0];
        this.segmentPlayer = new global.DBS.Player({
          ...classicModeCfg,
          features: { ...classicModeCfg.features, miniDash: true, particles: true }
        });
        if (this.platformer) {
          this.segmentPlayer.lives = this.platformer.player.lives;
          this.segmentPlayer.maxLives = this.platformer.player.maxLives;
          if (this.platformer.player.shieldActive) {
            this.segmentPlayer.grantShield(999);
          }
        }
      }

      // Smooth Nintendo-style Iris-Wipe + Swirling Leaves/Embers Transition!
      const pScreenX = this.platformer ? this.platformer._sx(this.platformer.player.x) : this.cfg.WIDTH / 2;
      const pScreenY = this.platformer ? this.platformer._sy(this.platformer.player.y - 44) : this.cfg.HEIGHT / 2;
      this.segTransition = {
        mode: 'enter',
        segType: seg.type || 'classic_ambush',
        targetVal: isBushRun ? seg.targetDistance || 240 : seg.targetPasses || 8,
        levelName: this.platformer ? this.platformer.level.name : 'STORY TRAIL',
        timer: 0,
        duration: 1.35,
        midPoint: 0.62,
        focusX: Math.max(80, Math.min(this.cfg.WIDTH - 80, pScreenX)),
        focusY: Math.max(120, Math.min(this.cfg.HEIGHT - 120, pScreenY)),
        swapped: false,
        leaves: Array.from({ length: 22 }, (_, i) => ({
          x: (i * 47) % this.cfg.WIDTH,
          y: -30 - (i * 29) % 240,
          vx: -70 - (i % 4) * 35,
          vy: 260 + (i % 5) * 65,
          size: 7 + (i % 3) * 3,
          color: isBushRun
            ? i % 2 === 0
              ? '#ff9c3b'
              : '#d95426'
            : i % 2 === 0
            ? '#7cb835'
            : '#4e8528'
        }))
      };

      this.subState = SUB.SEGMENT_TRANSITION;
      this.game.audio.playSfx('rustle', { volume: 0.35 });
      this.game.audio.playSfx('star');
      this.game.effects.triggerShake(7, 0.25);
    }

    _finishEmbeddedSegment() {
      const seg = this.activeSegment;
      const segId = seg ? seg.id : null;
      const isBushRun = seg && seg.type === 'bushrun_escape';
      if (isBushRun && this.segmentRunner && this.platformer) {
        this.platformer.coinsCollected += this.segmentRunner.coinsCollected || 0;
      }
      this.segmentBears = [];
      this.segmentRunner = null;
      if (segId && this.platformer) {
        this.platformer.markSegmentCleared(segId);
      }

      // Smooth celebratory Iris-Wipe Transition back into the Story level!
      this.segTransition = {
        mode: 'exit',
        segType: isBushRun ? 'bushrun_escape' : 'classic_ambush',
        levelName: this.platformer ? this.platformer.level.name : 'STORY TRAIL',
        timer: 0,
        duration: 1.05,
        midPoint: 0.48,
        focusX: this.cfg.WIDTH / 2,
        focusY: this.cfg.HEIGHT / 2,
        swapped: false,
        leaves: Array.from({ length: 18 }, (_, i) => ({
          x: (i * 53) % this.cfg.WIDTH,
          y: -20 - (i * 23) % 180,
          vx: 65 + (i % 3) * 30,
          vy: 230 + (i % 4) * 55,
          size: 7 + (i % 3) * 2,
          color: i % 2 === 0 ? '#ffd22b' : '#42e66a'
        }))
      };

      this.subState = SUB.SEGMENT_TRANSITION;
      this.game.audio.playSfx('star');
      this.game.audio.playMusic((this.platformer && this.platformer.level && this.platformer.level.musicTrack) || 'story');
    }

    _getNextPlayableNode(node) {
      const lv = node && this.world.levels[node.id];
      const nextId = lv && lv.nextLevelId;
      if (!nextId) return null;
      const nextNode = this.world.nodes.find((n) => n.id === nextId);
      if (nextNode && nextNode.playable && this.world.levels[nextId]) {
        return nextNode;
      }
      return null;
    }

    _returnToMapAfterClear(nextNode) {
      if (nextNode) {
        this._selectNode(nextNode.id);
      }
      this.platformer = null;
      this.hammock = null;
      this.starlight = null;
      this.spaceFloat = null;
      if (this.campfireTrip && typeof this.campfireTrip.destroy === 'function') {
        this.campfireTrip.destroy();
      }
      this.campfireTrip = null;
      this.kingBoss = null;
      this.lastHammockCarry = null;
      this.game.hitRegions.length = 0;
      this.subState = SUB.OVERWORLD;
      this.game.audio.playTone('ui');
      this.game.audio.playMusic('overworld');
    }

    _onLevelCleared(node, res) {
      this.storyProgress.cleared[node.id] = true;
      const prevStars = this.storyProgress.stars[node.id] || [false, false, false];
      this.storyProgress.stars[node.id] = [
        prevStars[0] || res.stars[0],
        prevStars[1] || res.stars[1],
        prevStars[2] || res.stars[2]
      ];
      this.storyProgress.totalCoins = (this.storyProgress.totalCoins || 0) + (res.coins || 0);

      // Check automatic Hero Unlocks from Story progression!
      const totalStars = this._countTotalStars();
      if (this.game && this.game.assets && typeof this.game.assets.unlockCharacter === 'function') {
        if ((node.id === '1-2' || totalStars >= 6) && this.game.assets.unlockCharacter('ranger')) {
          this.game.effects.showBanner('NEW HERO UNLOCKED!', 'RANGER IS NOW PLAYABLE!', 2.6);
        }
        if ((node.id === '1-5' || totalStars >= 15) && this.game.assets.unlockCharacter('bigfoot')) {
          this.game.effects.showBanner('NEW HERO UNLOCKED!', 'BIGFOOT IS NOW PLAYABLE!', 2.6);
        }
      }

      const nextNode = this._getNextPlayableNode(node);
      this.clearResult = {
        node: node,
        nextNode: nextNode,
        stars: res.stars,
        coins: res.coins,
        stomps: res.stomps || 0,
        closeCalls: res.closeCalls || 0,
        isBonus: !!res.isBonus,
        isFinalBoss: !!(res.isFinalBoss || (node && node.id === '1-8'))
      };
      this.score =
        res.coins * 10 +
        res.stars.filter(Boolean).length * 50 +
        (res.closeCalls || 0) * 15;

      if (this.clearResult.isFinalBoss) {
        this.storyProgress.seenEnding = true;
        this._saveStoryProgress();
        this._startEndingSequence();
        return;
      }
      this._saveStoryProgress();
      this.subState = SUB.CLEAR;
      this.game.audio.playSfx('clear');
    }

    update(dt, input) {
      this.mapAnimTime += dt;

      if (this.subState === SUB.CUTSCENE) {
        this.cutsceneTime += dt;
        const scene = INTRO_SCENES[this.cutsceneIndex];
        if (scene && this.cutsceneTyped < scene.text.length) {
          const prevLen = Math.floor(this.cutsceneTyped);
          this.cutsceneTyped = Math.min(scene.text.length, this.cutsceneTyped + dt * 42);
          const curLen = Math.floor(this.cutsceneTyped);
          if (curLen > prevLen) {
            this.cutsceneBlipCounter++;
            if (this.cutsceneBlipCounter % 3 === 0) {
              this.game.audio.playSfx('blip', {
                rate: scene.side === 'right' ? 0.72 : 1.18,
                volume: 0.18
              });
            }
          }
        }
        if (input.confirmPressed || input.jumpPressed) {
          this._advanceCutscene();
        } else if (input.backPressed) {
          this._finishCutscene();
        }
        this.game.effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      if (this.subState === SUB.ENDING) {
        this.endingTime += dt;
        // Animate festive eucalyptus confetti!
        for (let i = 0; i < this.endingConfetti.length; i++) {
          const cf = this.endingConfetti[i];
          cf.x += (cf.vx + Math.sin(this.endingTime * 2.5 + i) * 18) * dt;
          cf.y += cf.vy * dt;
          cf.rot += cf.vrot * dt;
          if (cf.y > this.cfg.HEIGHT + 20) {
            cf.y = -18;
            cf.x = (cf.x + 173) % this.cfg.WIDTH;
          }
          if (cf.x < -16) cf.x = this.cfg.WIDTH + 12;
          if (cf.x > this.cfg.WIDTH + 16) cf.x = -12;
        }
        const scene = ENDING_SCENES[this.endingIndex];
        if (scene && !scene.isFinaleCard && this.endingTyped < scene.text.length) {
          const prevLen = Math.floor(this.endingTyped);
          this.endingTyped = Math.min(scene.text.length, this.endingTyped + dt * 42);
          const curLen = Math.floor(this.endingTyped);
          if (curLen > prevLen) {
            this.endingBlipCounter++;
            if (this.endingBlipCounter % 3 === 0) {
              this.game.audio.playSfx('blip', {
                rate: scene.speaker === 'KING DROP BEAR' ? 0.72 : 1.18,
                volume: 0.18
              });
            }
          }
        }
        if (input.confirmPressed || input.jumpPressed) {
          this._advanceEnding();
        } else if (input.backPressed) {
          this.handlePauseOrEscape();
        }
        this.game.effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      if (this.subState === SUB.OVERWORLD) {
        const node = this._getNode(this.selectedNodeId);

        this.walkerX += (node.x - this.walkerX) * Math.min(1, dt * 10);
        this.walkerY += (node.y - this.walkerY) * Math.min(1, dt * 10);

        if (input.leftPressed && node.neighbors.left) this._selectNode(node.neighbors.left);
        else if (input.rightPressed && node.neighbors.right) this._selectNode(node.neighbors.right);
        else if (input.upPressed && node.neighbors.up) this._selectNode(node.neighbors.up);
        else if (input.downPressed && node.neighbors.down) this._selectNode(node.neighbors.down);

        if (input.confirmPressed) {
          this._launchSelectedLevel();
        } else if (input.backPressed) {
          this.game.returnToMenu();
        }

        this.game.effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      if (this.subState === SUB.PLATFORMER && this.platformer) {
        this.platformer.update(dt, input);
        if (this.platformer) {
          this.score =
            this.platformer.coinsCollected * 10 +
            this.platformer.starsCollected.filter(Boolean).length * 50;
        }
        return;
      }

      if (this.subState === SUB.HAMMOCK && this.hammock) {
        this.hammock.update(dt, input);
        if (this.hammock) {
          this.score =
            this.hammock.coinsCollected * 10 +
            this.hammock.starsCollected.filter(Boolean).length * 50 +
            this.hammock.closeCalls * 15;
        }
        return;
      }

      if (this.subState === SUB.STARLIGHT && this.starlight) {
        this.starlight.update(dt, input);
        if (this.starlight) {
          this.score =
            this.starlight.coinsCollected * 10 +
            this.starlight.starsCollected.filter(Boolean).length * 50 +
            this.starlight.bestChain * 5;
        }
        return;
      }

      if (this.subState === SUB.SPACE && this.spaceFloat) {
        this.spaceFloat.update(dt, input);
        if (this.spaceFloat) {
          this.score =
            this.spaceFloat.coinsCollected * 10 +
            this.spaceFloat.starsCollected.filter(Boolean).length * 50;
        }
        return;
      }

      if (this.subState === SUB.CAMPFIRE && this.campfireTrip) {
        this.campfireTrip.update(dt, input);
        if (this.campfireTrip) {
          this.score =
            this.campfireTrip.coinsCollected * 10 +
            this.campfireTrip.starsCollected.filter(Boolean).length * 50;
        }
        return;
      }

      if (this.subState === SUB.BOSS && this.kingBoss) {
        this.kingBoss.update(dt, input);
        if (this.kingBoss) {
          this.score =
            this.kingBoss.coinsCollected * 10 +
            this.kingBoss.starsCollected.filter(Boolean).length * 50;
        }
        return;
      }

      if (this.subState === SUB.SEGMENT_TRANSITION && this.segTransition) {
        const tr = this.segTransition;
        tr.timer += dt;
        for (let i = 0; i < tr.leaves.length; i++) {
          const lf = tr.leaves[i];
          lf.x += lf.vx * dt;
          lf.y += lf.vy * dt;
        }
        if (!tr.swapped && tr.timer >= tr.midPoint) {
          tr.swapped = true;
          if (tr.mode === 'enter') {
            this.game.audio.playMusic('intense');
          } else {
            this.activeSegment = null;
          }
        }
        if (tr.timer >= tr.duration) {
          const mode = tr.mode;
          const isBush = tr.segType === 'bushrun_escape';
          this.segTransition = null;
          if (mode === 'enter') {
            this.subState = SUB.SEGMENT;
            this.game.effects.showBanner(
              isBush ? 'CANYON STAMPEDE!' : 'WATCH THE TREES!',
              isBush ? `RUN ${tr.targetVal || 240}M TO ESCAPE!` : 'DODGE 8 DROP BEARS!',
              1.6
            );
          } else {
            this.subState = SUB.PLATFORMER;
            this.game.effects.showBanner(
              isBush ? 'STAMPEDE ESCAPED!' : 'AMBUSH CLEARED!',
              '+VEGEMITE SHIELD!',
              1.8
            );
          }
        }
        this.game.effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      if (this.subState === SUB.SEGMENT) {
        this._updateEmbeddedSegment(dt, input);
        return;
      }

      if (this.subState === SUB.CLEAR) {
        this.game.effects.update(dt, this.cfg.STAGES[0], true);
        const nextNode = this.clearResult && this.clearResult.nextNode;
        if (input.confirmPressed || input.backPressed) {
          this._returnToMapAfterClear(nextNode);
        }
      }
    }

    _updateEmbeddedSegment(dt, input) {
      const seg = this.activeSegment;
      if (seg && seg.type === 'bushrun_escape' && this.segmentRunner) {
        this.segmentRunner.update(dt, input);
        // Keep embedded Red-Dirt Gorge stampede inside the sunset Red-Dirt Outback biome!
        this.segmentRunner.stageIndex = 1;
        this.segmentRunner.prevStageIndex = 1;
        this.segmentRunner.stageFade = 1;
        if (this.platformer && this.segmentRunner.runner) {
          this.platformer.player.lives = this.segmentRunner.runner.lives;
        }
        const meters = Math.floor(this.segmentRunner.distance / 12);
        this.segmentPassed = meters;
        if (meters >= (seg.targetDistance || 240)) {
          this._finishEmbeddedSegment();
        }
        return;
      }

      const frameScale = dt * 60;
      const classicCfg = this.cfg.MODES[0];

      if (this.segmentIntroTimer > 0) {
        this.segmentIntroTimer = Math.max(0, this.segmentIntroTimer - dt);
      }

      this.segmentPlayer.update(dt, input, this.game.audio, this.game.effects, () => {});

      if (this.segmentIntroTimer <= 0) {
        const spawnProb = 1 - Math.pow(1 - 0.032, frameScale);
        if (Math.random() < spawnProb) {
          const bear = new global.DBS.DropBear(25, classicCfg, 'standard');
          this.segmentBears.push(bear);
          this.game.audio.playSfx('rustle', { volume: 0.14 });
        }
      }

      for (let i = this.segmentBears.length - 1; i >= 0; i--) {
        const b = this.segmentBears[i];
        b.update(dt);
        if (b.offscreen()) {
          this.segmentBears.splice(i, 1);
          continue;
        }
        if (b.hits(this.segmentPlayer)) {
          const outcome = this.segmentPlayer.takeHit();
          if (outcome === 'ignored') continue;
          this.segmentBears.splice(i, 1);
          if (outcome === 'shield') {
            if (this.platformer) this.platformer.player.shieldActive = false;
            this.game.audio.playTone('shieldBreak');
            this.game.input.vibrate(90, 0.5);
            this.game.effects.triggerShake(8, 0.22);
            this.game.effects.triggerFlash('#ffd22b', 0.35);
            this.game.effects.spawnBurst(b.x, b.y, '#ffd22b', 18);
            this.game.effects.addPopup(this.segmentPlayer.x, this.segmentPlayer.y - 50, 'REPELLED!', '#ffd22b', 13);
            continue;
          }
          this.game.audio.playSfx('roar', { volume: 0.55 });
          this.game.effects.triggerShake(10, 0.25);
          this.game.effects.triggerFlash('#ff3b3b', 0.45);
          this.platformer.player.lives = Math.max(0, this.platformer.player.lives - 1);
          this.segmentPlayer.lives = this.platformer.player.lives;
          if (this.platformer.player.lives <= 0) {
            this.game.triggerGameOver();
            return;
          }
          continue;
        }
        if (b.passes(this.segmentPlayer)) {
          this.segmentPassed++;
          if (this.segmentPassed >= seg.targetPasses) {
            this._finishEmbeddedSegment();
            return;
          }
        }
      }

      this.game.effects.update(dt, this.cfg.STAGES[0], true);
    }

    renderWorld(ctx, frozen) {
      if (this.subState === SUB.CUTSCENE) {
        this._renderCutscene(ctx);
      } else if (this.subState === SUB.ENDING) {
        this._renderEndingSequence(ctx);
      } else if (this.subState === SUB.OVERWORLD) {
        this._renderOverworldMap(ctx);
      } else if (this.subState === SUB.PLATFORMER && this.platformer) {
        this.platformer.render(ctx);
      } else if (this.subState === SUB.HAMMOCK && this.hammock) {
        this.hammock.render(ctx);
      } else if (this.subState === SUB.STARLIGHT && this.starlight) {
        this.starlight.render(ctx);
      } else if (this.subState === SUB.SPACE && this.spaceFloat) {
        this.spaceFloat.render(ctx);
      } else if (this.subState === SUB.CAMPFIRE && this.campfireTrip) {
        this.campfireTrip.render(ctx);
      } else if (this.subState === SUB.BOSS && this.kingBoss) {
        this.kingBoss.render(ctx);
      } else if (this.subState === SUB.SEGMENT_TRANSITION && this.segTransition) {
        this._renderSegmentTransition(ctx);
      } else if (this.subState === SUB.SEGMENT) {
        this._renderEmbeddedSegment(ctx);
      } else if (this.subState === SUB.CLEAR) {
        if (this.kingBoss) this.kingBoss.render(ctx);
        else if (this.campfireTrip) this.campfireTrip.render(ctx);
        else if (this.spaceFloat) this.spaceFloat.render(ctx);
        else if (this.starlight) this.starlight.render(ctx);
        else if (this.hammock) this.hammock.render(ctx);
        else if (this.platformer) this.platformer.render(ctx);
        this._renderClearOverlay(ctx);
      }
    }

    _renderSegmentTransition(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const tr = this.segTransition;

      // Render underlying scene (swaps cleanly at the closed iris midpoint!)
      const showClassic =
        (tr.mode === 'enter' && tr.swapped) || (tr.mode === 'exit' && !tr.swapped);
      if (showClassic) {
        this._renderEmbeddedSegment(ctx);
      } else if (this.platformer) {
        this.platformer.render(ctx);
      }

      // Compute smooth closing -> brief hold -> opening iris radius!
      const maxR = Math.hypot(W, H) * 0.72;
      let r = maxR;
      const closeEnd = tr.midPoint - 0.14;
      const openStart = tr.midPoint + 0.14;
      if (tr.timer < closeEnd) {
        const t = tr.timer / closeEnd;
        r = maxR * (1 - t * t);
      } else if (tr.timer <= openStart) {
        r = 0;
      } else {
        const t = Math.min(1, (tr.timer - openStart) / (tr.duration - openStart));
        r = maxR * (t * t);
      }

      // Draw crisp dark-eucalyptus circular iris mask using evenodd fill
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      if (r > 2) {
        const cx = tr.swapped ? W / 2 : tr.focusX;
        const cy = tr.swapped ? H * 0.62 : tr.focusY;
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      }
      ctx.fillStyle = '#09150b';
      ctx.fill('evenodd');

      // Swirling canopy leaves across the wipe!
      for (let i = 0; i < tr.leaves.length; i++) {
        const lf = tr.leaves[i];
        ctx.fillStyle = lf.color;
        ctx.fillRect(Math.round(lf.x), Math.round(lf.y), lf.size, Math.round(lf.size * 0.6));
      }

      // Dramatic Title Ribbon across center during peak iris transition!
      const ribbonAlpha =
        tr.timer < 0.15
          ? tr.timer / 0.15
          : tr.timer > tr.duration - 0.22
          ? Math.max(0, (tr.duration - tr.timer) / 0.22)
          : 1;
      ctx.globalAlpha = ribbonAlpha;
      ctx.fillStyle = 'rgba(12, 28, 16, 0.94)';
      ctx.fillRect(0, H / 2 - 58, W, 116);
      ctx.fillStyle = tr.mode === 'enter' ? '#ff4b2b' : '#42e66a';
      ctx.fillRect(0, H / 2 - 58, W, 4);
      ctx.fillRect(0, H / 2 + 54, W, 4);

      const isBush = tr.segType === 'bushrun_escape';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '20px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(
        tr.mode === 'enter'
          ? isBush
            ? 'CANYON STAMPEDE!'
            : 'CANOPY AMBUSH!'
          : isBush
          ? 'STAMPEDE ESCAPED!'
          : 'AMBUSH CLEARED!',
        W / 2,
        H / 2 - 14
      );
      ctx.font = '10px "PressStart2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        tr.mode === 'enter'
          ? isBush
            ? `BUSH RUN  •  ESCAPE ${tr.targetVal || 240}M`
            : 'CLASSIC MODE  •  DODGE 8 DROP BEARS'
          : `RETURNING TO ${tr.levelName || 'STORY TRAIL'}`,
        W / 2,
        H / 2 + 22
      );
      ctx.restore();
    }

    renderHud(ctx) {
      // Each Story sub-state renders its own tailored HUD cleanly
    }

    /* =====================================================================
     * ANIMATED STORY OPENING CUTSCENE WITH SPEECH BUBBLES!
     * =================================================================== */
    _renderCutscene(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const assets = this.game.assets;
      const idx = this.cutsceneIndex;
      const t = this.cutsceneTime;
      const scene = INTRO_SCENES[idx] || INTRO_SCENES[0];

      // 1. Bright Sunlit Eucalyptus Forest Backdrop (`code bgv3.jpg`)
      const bgDay = assets.get('bgDay');
      if (bgDay) {
        ctx.drawImage(bgDay, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#79b856';
        ctx.fillRect(0, 0, W, H);
      }

      // Golden morning sunbeams & light warm vignette
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#fff5a8';
      ctx.beginPath();
      ctx.moveTo(110, 0);
      ctx.lineTo(245, 0);
      ctx.lineTo(90, 560);
      ctx.lineTo(-30, 560);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(360, 0);
      ctx.lineTo(480, 0);
      ctx.lineTo(350, 560);
      ctx.lineTo(240, 560);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Textured grassy clearing floor
      const groundY = 548;
      ctx.fillStyle = '#5e8c28';
      ctx.fillRect(0, groundY, W, 18);
      ctx.fillStyle = '#87bf3b';
      ctx.fillRect(0, groundY, W, 6);
      ctx.fillStyle = '#4d2b18';
      ctx.fillRect(0, groundY + 18, W, H - groundY - 18);

      // Picnic Stump in the middle of the clearing
      const stumpX = W / 2;
      ctx.fillStyle = '#4d2b16';
      ctx.fillRect(stumpX - 30, groundY - 36, 60, 38);
      ctx.fillStyle = '#9c6b3b';
      ctx.fillRect(stumpX - 32, groundY - 40, 64, 10);

      // Animate Hero & King Drop Bear & Golden Vegemite Jar per beat!
      const heroX = idx === 3 ? 168 + Math.min(24, t * 24) : 148;
      const heroBob = idx === 3 ? Math.abs(Math.sin(t * 10)) * 8 : Math.sin(t * 3) * 2;
      const heroSpr =
        idx === 3
          ? assets.get('runPlayerJump') || assets.get('playerRight')
          : idx === 1 || idx === 2
          ? assets.get('playerUp') || assets.get('playerIdle')
          : assets.get('playerIdle');

      if (heroSpr) {
        ctx.drawImage(heroSpr, Math.round(heroX - 44), Math.round(groundY - 102 - heroBob), 88, 106);
      }

      // King Drop Bear animation!
      const kingSpr = assets.get('runKingBear') || assets.get('bear');
      let jarX = stumpX;
      let jarY = groundY - 58;
      let showJar = true;

      if (idx === 1) {
        // Swooping down dramatically from the canopy!
        const dropProgress = Math.min(1, t * 2.2);
        const easeOut = 1 - Math.pow(1 - dropProgress, 3);
        const kx = 390;
        const ky = -80 + easeOut * (groundY - 76 + 80);
        // Dramatic shadow on ground
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(kx, groundY + 4, 48 * easeOut, 10 * easeOut, 0, 0, Math.PI * 2);
        ctx.fill();
        if (kingSpr) {
          ctx.drawImage(kingSpr, Math.round(kx - 76), Math.round(ky - 74), 152, 152);
        }
      } else if (idx === 2) {
        // Snatches the Golden Vegemite Jar & hovers menacingly!
        const hover = Math.sin(t * 6) * 8;
        const kx = 365 + Math.sin(t * 2.2) * 14;
        const ky = groundY - 132 + hover;
        jarX = kx - 48;
        jarY = ky + 16;
        if (kingSpr) {
          ctx.drawImage(kingSpr, Math.round(kx - 76), Math.round(ky - 74), 152, 152);
        }
      } else if (idx === 3) {
        // Blasting off into the eastern sky with the Jar!
        const fly = Math.min(1, t * 1.1);
        const kx = 385 + fly * 260;
        const ky = groundY - 150 - fly * 240;
        jarX = kx - 40;
        jarY = ky + 12;
        if (kx < W + 90 && kingSpr) {
          ctx.drawImage(kingSpr, Math.round(kx - 68), Math.round(ky - 68), 136, 136);
        } else {
          showJar = false;
        }
      }

      // Draw gleaming Golden Vegemite Jar!
      if (showJar) {
        const pulse = 0.5 + 0.5 * Math.sin(this.mapAnimTime * 7);
        ctx.save();
        ctx.fillStyle = `rgba(255, 224, 66, ${0.22 + pulse * 0.25})`;
        ctx.beginPath();
        ctx.arc(jarX, jarY, 28, 0, Math.PI * 2);
        ctx.fill();
        // Golden lid
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(jarX - 13, jarY - 20, 26, 8);
        ctx.strokeStyle = '#1b1108';
        ctx.lineWidth = 2;
        ctx.strokeRect(jarX - 13, jarY - 20, 26, 8);
        // Dark jar body with bright gold & red Vegemite label
        ctx.fillStyle = '#241409';
        ctx.fillRect(jarX - 15, jarY - 12, 30, 30);
        ctx.strokeRect(jarX - 15, jarY - 12, 30, 30);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(jarX - 13, jarY - 5, 26, 16);
        ctx.fillStyle = '#e52521';
        ctx.fillRect(jarX - 9, jarY - 2, 18, 9);
        ctx.restore();
      }

      // Top Story Chapter Ribbon + SKIP button
      ctx.fillStyle = 'rgba(20, 44, 24, 0.88)';
      ctx.fillRect(0, 0, W, 52);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(0, 50, W, 3);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '11px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText('STORY INTRO', 18, 26);

      // Step progress dots
      for (let d = 0; d < INTRO_SCENES.length; d++) {
        ctx.fillStyle = d === idx ? '#ffd22b' : d < idx ? '#42e66a' : 'rgba(255,255,255,0.28)';
        ctx.fillRect(195 + d * 20, 22, 12, 8);
      }

      this._drawRoundedButton(
        ctx,
        W - 118,
        10,
        102,
        32,
        '#2b4f34',
        '#ffffff',
        'SKIP [ESC]',
        '#ffffff',
        8,
        () => this._finishCutscene()
      );

      // Comic-Book SPEECH BUBBLE with pointed tail toward speaker!
      const bubX = 28;
      const bubY = 82;
      const bubW = W - 56;
      const bubH = 158;
      const tailX = scene.side === 'left' ? 148 : 395;

      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(10, 18, 12, 0.42)';
      this._roundRectPath(ctx, bubX + 5, bubY + 6, bubW, bubH, 16);
      ctx.fill();

      // Bubble body
      ctx.fillStyle = scene.bubbleColor;
      this._roundRectPath(ctx, bubX, bubY, bubW, bubH, 16);
      ctx.fill();
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Pointed comic speech tail
      ctx.beginPath();
      ctx.moveTo(tailX - 18, bubY + bubH - 2);
      ctx.lineTo(tailX, bubY + bubH + 28);
      ctx.lineTo(tailX + 18, bubY + bubH - 2);
      ctx.closePath();
      ctx.fillStyle = scene.bubbleColor;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tailX - 18, bubY + bubH);
      ctx.lineTo(tailX, bubY + bubH + 28);
      ctx.lineTo(tailX + 18, bubY + bubH);
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Speaker Name Pill
      ctx.fillStyle = scene.accent;
      this._roundRectPath(ctx, bubX + 16, bubY - 14, 188, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(scene.speaker, bubX + 110, bubY + 1);

      // Typewriter Dialogue Text
      const visibleText = scene.text.slice(0, Math.floor(this.cutsceneTyped));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '11px "PressStart2P", monospace';
      ctx.fillStyle = '#182419';
      this._drawLeftWrapped(ctx, visibleText, bubX + 20, bubY + 26, bubW - 40, 22);

      // Blinking Continue Prompt inside bubble corner
      const doneTyping = this.cutsceneTyped >= scene.text.length;
      if (doneTyping && Math.floor(this.mapAnimTime * 3) % 2 === 0) {
        ctx.textAlign = 'right';
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = scene.accent;
        ctx.fillText(
          idx === INTRO_SCENES.length - 1 ? 'START 1-1 ▶' : 'NEXT ▶',
          bubX + bubW - 18,
          bubY + bubH - 22
        );
      }
      ctx.restore();

      // Bottom Full-Width Continue CTA (so clicking anywhere advances smoothly!)
      this._drawRoundedButton(
        ctx,
        W / 2 - 155,
        H - 96,
        310,
        52,
        '#ffd22b',
        '#182419',
        idx === INTRO_SCENES.length - 1 ? 'START STAGE 1-1! [ENTER]' : 'CONTINUE [ENTER / CLICK]',
        '#182419',
        10,
        () => this._advanceCutscene()
      );

      // Clicking the bubble itself also advances!
      this.game.hitRegions.push({
        x: bubX,
        y: bubY,
        w: bubW,
        h: bubH,
        onClick: () => this._advanceCutscene()
      });

      this.game.effects.drawForeground(ctx);
    }

    /* =====================================================================
     * ANIMATED STORY ENDING SEQUENCE (5 ILLUSTRATED BEATS + FINALE CARD!)
     * =================================================================== */
    _drawStoryVegemiteJar(ctx, jarX, jarY, scale) {
      const sc = scale || 1;
      const pulse = 0.5 + 0.5 * Math.sin(this.mapAnimTime * 7);
      ctx.save();
      ctx.translate(Math.round(jarX), Math.round(jarY));
      ctx.scale(sc, sc);
      ctx.fillStyle = `rgba(255, 224, 66, ${0.24 + pulse * 0.24})`;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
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

    _renderEndingSequence(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const assets = this.game.assets;
      const idx = this.endingIndex;
      const t = this.endingTime;
      const scene = ENDING_SCENES[idx] || ENDING_SCENES[0];
      const charId = assets.getCharacterId ? assets.getCharacterId() : 'classic';
      const heroLabel =
        charId === 'ranger'
          ? 'OUTBACK RANGER'
          : charId === 'bigfoot'
          ? 'OUTBACK BIGFOOT'
          : 'BUSHWALKER';

      // ---------- SCENE-SPECIFIC ILLUSTRATED BACKDROPS & CAST ANIMATIONS ----------
      if (idx === 0 || idx === 1) {
        // BEAT 0 & 1: GOLDEN OUTBACK SUNRISE OVER THE ANCIENT GHOST GUM SUMMIT!
        const bgCit = assets.get('storyBgCitadel') || assets.get('bgDay');
        if (bgCit) ctx.drawImage(bgCit, 0, 0, W, H);
        // Warm rising dawn gradient melting the storm!
        const dawnGrad = ctx.createLinearGradient(0, 0, 0, H);
        dawnGrad.addColorStop(0, 'rgba(255, 190, 92, 0.56)');
        dawnGrad.addColorStop(0.55, 'rgba(255, 232, 148, 0.42)');
        dawnGrad.addColorStop(1, 'rgba(46, 98, 50, 0.25)');
        ctx.fillStyle = dawnGrad;
        ctx.fillRect(0, 0, W, H);

        // Radiant Outback Sun rising behind the Ghost Gum Summit!
        const sunY = idx === 0 ? Math.max(255, 360 - t * 48) : 245;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 240, 145, 0.32)';
        ctx.beginPath();
        ctx.arc(W * 0.5, sunY, 128 + Math.sin(t * 3) * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe570';
        ctx.beginPath();
        ctx.arc(W * 0.5, sunY, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Pale Ancient Ghost Gum Summit Bough Deck
        const groundY = 552;
        ctx.fillStyle = '#dfd5c3';
        ctx.fillRect(0, groundY, W, H - groundY);
        ctx.fillStyle = '#4e9638';
        ctx.fillRect(0, groundY - 4, W, 14);
        ctx.fillStyle = '#7ad456';
        ctx.fillRect(0, groundY - 4, W, 5);

        // Hero holding the Golden Vegemite Jar proudly!
        const heroX = 160;
        const heroBob = Math.abs(Math.sin(t * 5)) * 6;
        const heroSpr = assets.get('playerUp') || assets.get('playerIdle');
        if (heroSpr) {
          ctx.drawImage(heroSpr, Math.round(heroX - 46), Math.round(groundY - 108 - heroBob), 92, 110);
        }
        this._drawStoryVegemiteJar(ctx, heroX, groundY - 122 - heroBob, 1.05);

        // Defeated King Drop Bear!
        const kingSpr = assets.get('runKingBear') || assets.get('bear');
        if (idx === 0) {
          // Beat 0: Dizzy crownless King tumbles sheepishly onto the mossy edge!
          const kx = Math.min(435, 360 + t * 22);
          const wobble = Math.sin(t * 10) * 0.14;
          ctx.save();
          ctx.translate(kx, groundY - 62);
          ctx.rotate(wobble);
          if (kingSpr) ctx.drawImage(kingSpr, -64, -64, 128, 128);
          ctx.restore();
          // Orbiting dizzy stars above King's head!
          for (let s = 0; s < 3; s++) {
            const ang = t * 5 + (s * Math.PI * 2) / 3;
            ctx.fillStyle = '#ffd22b';
            ctx.font = '14px "PressStart2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('★', kx + Math.cos(ang) * 42, groundY - 134 + Math.sin(ang) * 10);
          }
        } else {
          // Beat 1: King sits sulking on a stump waving a tiny white surrender flag!
          const kx = 415;
          ctx.fillStyle = '#5c3418';
          ctx.fillRect(kx - 36, groundY - 36, 72, 36);
          if (kingSpr) ctx.drawImage(kingSpr, kx - 60, groundY - 150, 120, 122);
          // Waving white surrender flag!
          const flagWave = Math.sin(t * 8) * 8;
          ctx.strokeStyle = '#6b4220';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(kx - 46, groundY - 64);
          ctx.lineTo(kx - 58 + flagWave * 0.4, groundY - 150);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(kx - 58 + flagWave * 0.4, groundY - 150);
          ctx.lineTo(kx - 102 + flagWave, groundY - 138);
          ctx.lineTo(kx - 98 + flagWave * 0.8, groundY - 116);
          ctx.lineTo(kx - 55 + flagWave * 0.3, groundY - 124);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#1b1208';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (idx === 2) {
        // BEAT 2: GOLDEN EAGLE FLIGHT HOME OVER EUCALYPTUS VALLEY!
        const bgSky = assets.get('storyBgCanopy') || assets.get('bgDay');
        const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
        skyGrad.addColorStop(0, '#3aa6e8');
        skyGrad.addColorStop(0.55, '#9ce2ff');
        skyGrad.addColorStop(1, '#ffe59c');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, H);
        if (bgSky) {
          ctx.save();
          ctx.globalAlpha = 0.42;
          const scX = -((t * 95) % W);
          ctx.drawImage(bgSky, Math.round(scX), 260, W, H - 260);
          ctx.drawImage(bgSky, Math.round(scX + W), 260, W, H - 260);
          ctx.restore();
        }

        // Drifting fluffy sunlit morning clouds!
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        for (let c = 0; c < 6; c++) {
          const cx = W - (((t * (75 + c * 18) + c * 140) % (W + 220)) - 110);
          const cy = 240 + (c % 3) * 115;
          ctx.beginPath();
          ctx.arc(cx, cy, 34, 0, Math.PI * 2);
          ctx.arc(cx + 32, cy - 8, 42, 0, Math.PI * 2);
          ctx.arc(cx + 68, cy, 32, 0, Math.PI * 2);
          ctx.fill();
        }

        // Hero riding the Giant Golden Wedge-Tailed Eagle!
        const ex = W * 0.5 + Math.sin(t * 2.2) * 28;
        const ey = 428 + Math.sin(t * 4.4) * 16;
        const eagleSpr = Math.floor(t * 6) % 2 === 0 ? assets.get('runEagle1') : assets.get('runEagle2');
        const riderSpr =
          assets.get('runPlayerEagleRide') ||
          assets.get('runPlayerJump') ||
          assets.get('playerUp');

        // Sparkling wind trail behind Eagle!
        ctx.strokeStyle = 'rgba(255, 232, 120, 0.72)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ex - 70, ey + 10);
        ctx.lineTo(ex - 210, ey + 24 + Math.sin(t * 9) * 10);
        ctx.stroke();

        if (eagleSpr) ctx.drawImage(eagleSpr, Math.round(ex - 96), Math.round(ey - 54), 192, 128);
        if (riderSpr) ctx.drawImage(riderSpr, Math.round(ex - 36), Math.round(ey - 108), 76, 94);
        this._drawStoryVegemiteJar(ctx, ex + 36, ey - 72, 0.9);
      } else {
        // BEAT 3 & BEAT 4: SUNLIT GUMTREE MEADOW VEGEMITE FEAST & FINALE POSTCARD!
        const bgDay = assets.get('bgDay');
        if (bgDay) ctx.drawImage(bgDay, 0, 0, W, H);
        else {
          ctx.fillStyle = '#79b856';
          ctx.fillRect(0, 0, W, H);
        }

        // Golden afternoon sunbeams!
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#fff5a8';
        ctx.beginPath();
        ctx.moveTo(100, 0);
        ctx.lineTo(260, 0);
        ctx.lineTo(95, 580);
        ctx.lineTo(-40, 580);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Lush Meadow Ground
        const groundY = 556;
        ctx.fillStyle = '#5e8c28';
        ctx.fillRect(0, groundY, W, 18);
        ctx.fillStyle = '#87bf3b';
        ctx.fillRect(0, groundY, W, 6);
        ctx.fillStyle = '#4d2b18';
        ctx.fillRect(0, groundY + 18, W, H - groundY - 18);

        if (idx === 3) {
          // BEAT 3: FULL OUTBACK CAST CELEBRATING AROUND THE CAMPFIRE & PICNIC STUMP!
          // Soaring Golden Eagle overhead!
          const eagleX = ((t * 95) % (W + 220)) - 110;
          const eagleSpr = Math.floor(t * 6) % 2 === 0 ? assets.get('runEagle1') : assets.get('runEagle2');
          if (eagleSpr) ctx.drawImage(eagleSpr, Math.round(eagleX), 268 + Math.sin(t * 4) * 10, 118, 78);

          // Cozy Campfire in center-left!
          const fx = 235;
          ctx.fillStyle = '#5c3418';
          ctx.fillRect(fx - 26, groundY - 10, 52, 12);
          const fl = Math.sin(t * 16) * 5;
          ctx.fillStyle = '#ff6b2b';
          ctx.beginPath();
          ctx.moveTo(fx - 18, groundY - 8);
          ctx.quadraticCurveTo(fx, groundY - 58 + fl, fx + 18, groundY - 8);
          ctx.fill();
          ctx.fillStyle = '#ffd22b';
          ctx.beginPath();
          ctx.moveTo(fx - 10, groundY - 8);
          ctx.quadraticCurveTo(fx, groundY - 38 - fl, fx + 10, groundY - 8);
          ctx.fill();

          // Picnic Stump with Golden Vegemite Jar & golden toast!
          const sx = 326;
          ctx.fillStyle = '#4d2b16';
          ctx.fillRect(sx - 30, groundY - 38, 60, 40);
          ctx.fillStyle = '#9c6b3b';
          ctx.fillRect(sx - 34, groundY - 44, 68, 10);
          this._drawStoryVegemiteJar(ctx, sx, groundY - 62, 0.95);

          // Hero cheering!
          const heroBob = Math.abs(Math.sin(t * 7)) * 12;
          const heroSpr = assets.get('playerUp') || assets.get('playerIdle');
          if (heroSpr) ctx.drawImage(heroSpr, 98, Math.round(groundY - 108 - heroBob), 88, 108);

          // Dancing Koala!
          const koalaSpr = Math.floor(t * 5) % 2 === 0 ? assets.get('runKoalaDance1') : assets.get('runKoalaDance2');
          if (koalaSpr) ctx.drawImage(koalaSpr, 26, Math.round(groundY - 76 - Math.abs(Math.sin(t * 8)) * 8), 68, 76);

          // Billy & Paddy cheering happily!
          const chillSpr = Math.floor(t * 4) % 2 === 0 ? assets.get('runBearChill1') : assets.get('runBearChill2');
          if (chillSpr) ctx.drawImage(chillSpr, 376, Math.round(groundY - 88 - Math.abs(Math.sin(t * 5)) * 6), 88, 88);

          // Waving Billabong Platypus!
          const platSpr = Math.floor(t * 5) % 2 === 0 ? assets.get('runPlatypus1') : assets.get('runPlatypus2');
          if (platSpr) ctx.drawImage(platSpr, 472, Math.round(groundY - 66 - Math.abs(Math.sin(t * 6)) * 6), 80, 66);
        }
      }

      // Festive Confetti falling across Beats 3 & 4!
      if (idx >= 3) {
        for (let i = 0; i < this.endingConfetti.length; i++) {
          const cf = this.endingConfetti[i];
          ctx.save();
          ctx.translate(cf.x, cf.y);
          ctx.rotate(cf.rot);
          ctx.fillStyle = cf.color;
          ctx.fillRect(-cf.size / 2, -cf.size / 3, cf.size, cf.size * 0.65);
          ctx.restore();
        }
      }

      // ---------- TOP STORY FINALE RIBBON ----------
      ctx.fillStyle = 'rgba(20, 44, 24, 0.90)';
      ctx.fillRect(0, 0, W, 52);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(0, 50, W, 3);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '10px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText('STORY FINALE', 16, 26);

      for (let d = 0; d < ENDING_SCENES.length; d++) {
        ctx.fillStyle = d === idx ? '#ffd22b' : d < idx ? '#42e66a' : 'rgba(255,255,255,0.28)';
        ctx.fillRect(190 + d * 20, 22, 12, 8);
      }

      if (!scene.isFinaleCard) {
        this._drawRoundedButton(
          ctx,
          W - 118,
          10,
          102,
          32,
          '#2b4f34',
          '#ffffff',
          'SKIP [ESC]',
          '#ffffff',
          8,
          () => {
            this.endingIndex = ENDING_SCENES.length - 1;
            this.endingTime = 0;
            this.game.audio.playSfx('star');
          }
        );
      }

      // ---------- BEAT 4: ILLUSTRATED WORLD 1 COMPLETE FINALE POSTCARD! ----------
      if (scene.isFinaleCard) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 24, 14, 0.68)';
        ctx.fillRect(0, 53, W, H - 53);

        const cx = 28;
        const cy = 76;
        const cw = W - 56;
        const ch = 612;
        ctx.fillStyle = '#fbf3db';
        this._roundRectPath(ctx, cx, cy, cw, ch, 18);
        ctx.fill();
        ctx.strokeStyle = '#6b4220';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        this._roundRectPath(ctx, cx + 8, cy + 8, cw - 16, ch - 16, 12);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '20px "PressStart2P", monospace';
        ctx.fillStyle = '#1f6b32';
        ctx.fillText('WORLD 1 COMPLETE!', W / 2, cy + 46);

        ctx.font = '10px "PressStart2P", monospace';
        ctx.fillStyle = '#a85a12';
        ctx.fillText('EUCALYPTUS VALLEY IS SAVED!', W / 2, cy + 78);

        // Hero Portrait + Golden Vegemite Jar Centerpiece!
        const heroSpr = assets.get('playerUp') || assets.get('playerIdle');
        ctx.fillStyle = 'rgba(255, 210, 43, 0.25)';
        ctx.beginPath();
        ctx.arc(W / 2 - 42, cy + 162, 54, 0, Math.PI * 2);
        ctx.fill();
        if (heroSpr) {
          ctx.drawImage(heroSpr, Math.round(W / 2 - 84), Math.round(cy + 112), 84, 102);
        }
        this._drawStoryVegemiteJar(ctx, W / 2 + 54, cy + 164, 1.25);

        ctx.font = '10px "PressStart2P", monospace';
        ctx.fillStyle = '#2c5c2e';
        ctx.fillText(`CHAMPION: ${heroLabel}`, W / 2, cy + 236);

        // Stage 1-8 Stars & World 1 Overall Completion Stats!
        const bossStars = this.storyProgress.stars['1-8'] || [false, false, false];
        const totalStars = this._countTotalStars();
        const maxStars = this._getMaxTotalStars();
        const totalCleared = this.world.nodes.filter((n) => this.storyProgress.cleared[n.id]).length;
        const totalStages = this.world.nodes.length;

        ctx.font = '26px "PressStart2P", monospace';
        ctx.fillStyle = '#e69500';
        ctx.fillText(bossStars.map((s) => (s ? '★' : '☆')).join('  '), W / 2, cy + 282);

        ctx.fillStyle = '#efe2be';
        this._roundRectPath(ctx, cx + 30, cy + 312, cw - 60, 102, 10);
        ctx.fill();
        ctx.strokeStyle = '#c49843';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '10px "PressStart2P", monospace';
        ctx.fillStyle = '#1d331d';
        ctx.fillText(`WORLD 1 GUM STARS: ${totalStars} / ${maxStars}`, W / 2, cy + 340);
        ctx.fillText(`STAGES CLEARED: ${totalCleared} / ${totalStages}`, W / 2, cy + 368);
        ctx.fillStyle = '#7a4b16';
        ctx.fillText('GOLDEN VEGEMITE: RECLAIMED!', W / 2, cy + 396);

        // Heartwarming Thank-You & Credits
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = '#1f6b32';
        ctx.fillText('THANK YOU FOR PLAYING', W / 2, cy + 444);
        ctx.font = '11px "PressStart2P", monospace';
        ctx.fillStyle = '#6b4220';
        ctx.fillText('DROP BEAR SCARE 2.0!', W / 2, cy + 468);
        ctx.font = '7.5px "PressStart2P", monospace';
        ctx.fillStyle = '#4e5d48';
        ctx.fillText('STARRING: HERO, BILLY & PADDY, KOALA, PLATYPUS & GOLDEN EAGLE', W / 2, cy + 494);

        // Action Buttons: WORLD 1 MAP | REPLAY ENDING | MAIN MENU
        this._drawRoundedButton(
          ctx,
          cx + 26,
          cy + 522,
          cw - 52,
          44,
          '#28a745',
          '#144d22',
          'RETURN TO WORLD 1 MAP [ENTER]',
          '#ffffff',
          9.5,
          () => this._finishEndingSequence()
        );
        this._drawRoundedButton(
          ctx,
          cx + 26,
          cy + 572,
          224,
          30,
          '#ffd22b',
          '#6b4220',
          'REPLAY ENDING',
          '#1b1208',
          8,
          () => this._startEndingSequence()
        );
        this._drawRoundedButton(
          ctx,
          cx + cw - 250,
          cy + 572,
          224,
          30,
          '#ffffff',
          '#6b4220',
          'MAIN MENU',
          '#1b1208',
          8,
          () => {
            this.storyProgress.seenEnding = true;
            this._saveStoryProgress();
            this.game.returnToMenu();
          }
        );

        ctx.restore();
        this.game.effects.drawForeground(ctx);
        return;
      }

      // ---------- COMIC-BOOK SPEECH BUBBLE FOR BEATS 0..3 ----------
      const bubX = 28;
      const bubY = 76;
      const bubW = W - 56;
      const bubH = 152;
      const tailX = scene.side === 'left' ? 156 : 405;
      const speakerName = scene.speaker === 'HERO' ? heroLabel : scene.speaker;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 18, 12, 0.42)';
      this._roundRectPath(ctx, bubX + 5, bubY + 6, bubW, bubH, 16);
      ctx.fill();

      ctx.fillStyle = scene.bubbleColor;
      this._roundRectPath(ctx, bubX, bubY, bubW, bubH, 16);
      ctx.fill();
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Pointed speech tail
      ctx.beginPath();
      ctx.moveTo(tailX - 18, bubY + bubH - 2);
      ctx.lineTo(tailX, bubY + bubH + 26);
      ctx.lineTo(tailX + 18, bubY + bubH - 2);
      ctx.closePath();
      ctx.fillStyle = scene.bubbleColor;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tailX - 18, bubY + bubH);
      ctx.lineTo(tailX, bubY + bubH + 26);
      ctx.lineTo(tailX + 18, bubY + bubH);
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Speaker Name Pill
      ctx.fillStyle = scene.accent;
      this._roundRectPath(ctx, bubX + 16, bubY - 14, 210, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#182419';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(speakerName, bubX + 121, bubY + 1);

      // Typewriter Dialogue Text
      const visibleText = scene.text.slice(0, Math.floor(this.endingTyped));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '10.5px "PressStart2P", monospace';
      ctx.fillStyle = '#182419';
      this._drawLeftWrapped(ctx, visibleText, bubX + 20, bubY + 26, bubW - 40, 21);

      const doneTyping = this.endingTyped >= scene.text.length;
      if (doneTyping && Math.floor(this.mapAnimTime * 3) % 2 === 0) {
        ctx.textAlign = 'right';
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = scene.accent;
        ctx.fillText('NEXT ▶', bubX + bubW - 18, bubY + bubH - 20);
      }
      ctx.restore();

      // Bottom Continue Button + Clickable Speech Bubble
      this._drawRoundedButton(
        ctx,
        W / 2 - 155,
        H - 92,
        310,
        50,
        '#ffd22b',
        '#182419',
        idx === ENDING_SCENES.length - 2 ? 'VIEW FINALE CARD ▶' : 'CONTINUE [ENTER / CLICK]',
        '#182419',
        10,
        () => this._advanceEnding()
      );
      this.game.hitRegions.push({
        x: bubX,
        y: bubY,
        w: bubW,
        h: bubH,
        onClick: () => this._advanceEnding()
      });

      this.game.effects.drawForeground(ctx);
    }
    _renderOverworldMap(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const nodes = this.world.nodes;
      const selected = this._getNode(this.selectedNodeId);
      const isWide = W >= 820;
      const ribbonH = 54;

      // Compute map box:
      //  - Portrait / Desktop (576x720): classic top 576x446 map + bottom Stage Info Card.
      //  - Landscape Phone/Tablet (W >= 820): HUGE full-height unstretched map on LEFT + dedicated Level Select panel on RIGHT!
      const sidePanelW = isWide ? Math.min(410, Math.max(330, Math.round(W * 0.36))) : 0;
      let mapX = 0;
      let mapY = ribbonH;
      let mapW = 576;
      let mapH = 446;
      let mapScale = 1;
      if (isWide) {
        const availW = W - sidePanelW - 44;
        const availH = H - ribbonH - 26;
        mapScale = Math.min(availW / 576, availH / 446);
        mapW = Math.round(576 * mapScale);
        mapH = Math.round(446 * mapScale);
        const leftAreaW = W - sidePanelW - 14;
        mapX = Math.max(14, Math.round((leftAreaW - mapW) / 2));
        mapY = ribbonH + Math.round((H - ribbonH - mapH) / 2);
      }

      const toMapX = (origX) => mapX + origX * mapScale;
      const toMapY = (origY) => mapY + (origY - 54) * mapScale;

      // Rich Eucalyptus Valley backdrop behind the framed landscape workspace
      ctx.fillStyle = '#15331e';
      ctx.fillRect(0, 0, W, H);

      // 1. BRIGHT, VIBRANT RURAL AUSTRALIAN BUSH MAP (`assets/story/world1_map.jpg`) — 100% UNSTRETCHED!
      const mapImg = this.game.assets.get('storyMapBg');

      ctx.save();
      if (isWide) {
        this._roundRectPath(ctx, mapX, mapY, mapW, mapH, 14);
        ctx.clip();
      } else {
        ctx.beginPath();
        ctx.rect(mapX, mapY, mapW, mapH);
        ctx.clip();
      }

      if (mapImg) {
        ctx.drawImage(mapImg, mapX, mapY, mapW, mapH);
      } else {
        const grad = ctx.createLinearGradient(mapX, mapY, mapX + mapW, mapY + mapH);
        grad.addColorStop(0, '#80c957');
        grad.addColorStop(0.5, '#d9a452');
        grad.addColorStop(1, '#c94f34');
        ctx.fillStyle = grad;
        ctx.fillRect(mapX, mapY, mapW, mapH);
      }

      // 2. Subtle Lively Map Animations: Drifting sunlit clouds & sparkling turquoise Billabong water!
      const sparklePhase = this.mapAnimTime * 4;
      for (let i = 0; i < 6; i++) {
        const sx = toMapX(252 + ((i * 19) % 34));
        const sy = toMapY(215 + i * 38);
        const alpha = 0.25 + 0.65 * Math.abs(Math.sin(sparklePhase + i * 1.1));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, Math.round(8 * mapScale), Math.round(3 * mapScale));
        ctx.fillRect(sx + Math.round(2 * mapScale), sy - Math.round(2 * mapScale), Math.round(3 * mapScale), Math.round(7 * mapScale));
      }

      // Soft bright cloud wisps drifting gently overhead
      ctx.fillStyle = 'rgba(255, 253, 240, 0.22)';
      const c1 = mapX + (((this.mapAnimTime * 16) % (mapW + 160)) - 80);
      const c2 = mapX + (((this.mapAnimTime * 11 + 290) % (mapW + 180)) - 90);
      this._roundRectPath(ctx, c1, mapY + Math.round(22 * mapScale), Math.round(86 * mapScale), Math.round(20 * mapScale), 10);
      ctx.fill();
      this._roundRectPath(ctx, c2, mapY + Math.round(135 * mapScale), Math.round(104 * mapScale), Math.round(22 * mapScale), 11);
      ctx.fill();
      ctx.restore();

      if (isWide) {
        // Warm timber & gold frame around the full-height landscape map!
        this._roundRectPath(ctx, mapX, mapY, mapW, mapH, 14);
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // 3. Bright Warm Top Map Ribbon (Eucalyptus Green + Sun Gold!)
      ctx.fillStyle = '#1f5730';
      ctx.fillRect(0, 0, W, ribbonH);
      ctx.fillStyle = '#ffd22b';
      ctx.fillRect(0, ribbonH - 3, W, 3);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = isWide ? '16px "PressStart2P", monospace' : '12px "PressStart2P", monospace';
      ctx.fillStyle = '#fff9df';
      ctx.fillText('WORLD 1: EUCALYPTUS VALLEY', 16, 27);

      // Total Gum Stars Counter Badge (top-right, larger & crisp in landscape!)
      const totalStars = this._countTotalStars();
      const maxStars = this._getMaxTotalStars();
      const isPhoneUi = this.game && typeof this.game._isPhoneDevice === 'function' && this.game._isPhoneDevice();
      const starBadgeW = isWide ? 124 : 90;
      const starBadgeH = isWide ? 34 : 30;
      const starBadgeX = isPhoneUi ? W - starBadgeW - 14 : W - starBadgeW - 60;
      ctx.fillStyle = '#13381f';
      this._roundRectPath(ctx, starBadgeX, Math.round((ribbonH - starBadgeH) / 2) - 1, starBadgeW, starBadgeH, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = isWide ? '12px "PressStart2P", monospace' : '9px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`★ ${totalStars}/${maxStars}`, starBadgeX + starBadgeW / 2, 27);

      // 3b. In-Story CHARACTER SELECT PILL (Portrait: top-left over sky; Landscape: moved cleanly to Right Panel!)
      const chars = global.DBS.CHARACTERS || [];
      const activeCharId = this.game.assets.getCharacterId ? this.game.assets.getCharacterId() : 'classic';
      if (!isWide && chars.length > 1) {
        const csX = 10;
        const csY = 58;
        const csW = 344;
        const csH = 44;

        ctx.save();
        ctx.fillStyle = 'rgba(251, 243, 219, 0.94)';
        this._roundRectPath(ctx, csX, csY, csW, csH, 10);
        ctx.fill();
        ctx.strokeStyle = '#6b4220';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '6px "PressStart2P", monospace';
        ctx.fillStyle = '#6b4220';
        ctx.fillText('HERO', csX + 7, csY + csH / 2 + 1);

        const sGap = 5;
        const sStart = csX + 40;
        const sW = Math.floor((csW - 46 - sGap * Math.max(0, chars.length - 1)) / chars.length);
        const sH = 34;
        const sY = csY + 5;

        for (let ci = 0; ci < chars.length; ci++) {
          const ch = chars[ci];
          const sx = sStart + ci * (sW + sGap);
          const isUnlockedHero =
            !this.game.assets.isCharacterUnlocked || this.game.assets.isCharacterUnlocked(ch.id);
          const isSel = isUnlockedHero && ch.id === activeCharId;

          this._roundRectPath(ctx, sx, sY, sW, sH, 7);
          ctx.fillStyle = isSel ? '#1f5730' : isUnlockedHero ? '#e7d9b5' : '#cfc3a6';
          ctx.fill();
          ctx.strokeStyle = isSel ? ch.accent : isUnlockedHero ? '#a88c5d' : '#8a7c64';
          ctx.lineWidth = isSel ? 2.2 : 1.2;
          ctx.stroke();

          const prevSpr = this.game.assets.getRaw ? this.game.assets.getRaw(ch.previewKey) : null;
          if (prevSpr) {
            ctx.save();
            if (!isUnlockedHero) ctx.globalAlpha = 0.32;
            ctx.drawImage(prevSpr, sx + 4, sY + 2, 18, 30);
            ctx.restore();
          }

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '6px "PressStart2P", monospace';
          ctx.fillStyle = isSel ? '#fff9df' : isUnlockedHero ? '#4a351c' : '#706554';
          ctx.fillText(ch.name, sx + 24, sY + 13);

          ctx.font = '5.5px "PressStart2P", monospace';
          ctx.fillStyle = isSel ? ch.accent : isUnlockedHero ? '#7a6140' : '#8a4a38';
          ctx.fillText(isSel ? '★ ON' : isUnlockedHero ? 'PICK' : 'LOCKED', sx + 24, sY + 25);

          const chId = ch.id;
          this.game.hitRegions.push({
            x: sx,
            y: sY,
            w: sW,
            h: sH,
            onClick: () => {
              if (typeof this.game.selectCharacter === 'function') {
                this.game.selectCharacter(chId);
              } else if (typeof this.game.assets.setCharacter === 'function') {
                this.game.assets.setCharacter(chId);
              }
            }
          });
        }
        ctx.restore();
      }

      // 4. Painted Winding Outback Trails connecting the Landmarks (uniformly scaled to mapScale!)
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.world.paths.length; i++) {
        const edge = this.world.paths[i];
        const a = this._getNode(edge.from);
        const b = this._getNode(edge.to);
        if (!this._isNodeVisibleOnMap(a) || !this._isNodeVisibleOnMap(b)) continue;
        const pathUnlocked = this._isNodeUnlocked(a) && this._isNodeUnlocked(b);
        const ax = toMapX(a.x);
        const ay = toMapY(a.y);
        const bx = toMapX(b.x);
        const by = toMapY(b.y);
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2 + (i % 2 === 0 ? -12 * mapScale : 12 * mapScale);

        // Dark warm earth border
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(mx, my, bx, by);
        ctx.lineWidth = (edge.secret ? 7 : 10) * mapScale;
        ctx.setLineDash([]);
        ctx.strokeStyle = pathUnlocked
          ? edge.secret
            ? 'rgba(64, 24, 96, 0.75)'
            : 'rgba(72, 42, 18, 0.72)'
          : 'rgba(28, 32, 28, 0.45)';
        ctx.stroke();

        // Bright sunlit track fill (dimmed dashed trail for still-locked frontiers!)
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(mx, my, bx, by);
        ctx.lineWidth = (edge.secret ? 3.5 : 5.5) * mapScale;
        ctx.setLineDash(!pathUnlocked ? [5, 7] : edge.secret ? [6, 6] : edge.bonus ? [9, 5] : []);
        ctx.strokeStyle = !pathUnlocked
          ? 'rgba(170, 176, 165, 0.55)'
          : edge.secret
          ? '#e5b8ff'
          : edge.bonus
          ? '#ffe14d'
          : '#fff0c2';
        ctx.stroke();
      }
      ctx.restore();

      // 5. Crisp Mario-Style Landmark Pins (secret levels stay completely hidden until unlocked!)
      const pinScale = isWide ? Math.min(1.26, mapScale) : 1;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!this._isNodeVisibleOnMap(n)) continue;
        const nx = toMapX(n.x);
        const ny = toMapY(n.y);
        const isSel = n.id === this.selectedNodeId;
        const isUnlocked = this._isNodeUnlocked(n);
        const isPlayableNow = this._isNodePlayable(n);
        const cleared = !!this.storyProgress.cleared[n.id];
        const r = Math.round((n.type === 'boss' ? 21 : n.type === 'fortress' || n.type === 'bonus' ? 17 : 15) * pinScale);
        const pulse = 0.5 + 0.5 * Math.sin(this.mapAnimTime * 6 + i);

        ctx.save();

        // Soft shadow under pin
        ctx.fillStyle = 'rgba(20, 14, 8, 0.42)';
        ctx.beginPath();
        ctx.ellipse(nx, ny + r - 1, r * 0.95, 6 * pinScale, 0, 0, Math.PI * 2);
        ctx.fill();

        const isNonNormal = n.type !== 'standard';
        const isSpaceNode = n.id === '1-S';
        const isStarlightNode = n.id === '1-★';

        // Animated selection / playable / mystery ring (color-coded by level type!)
        if (isSel) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(nx, ny, r + 5 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isPlayableNow) {
          ctx.strokeStyle =
            n.type === 'boss'
              ? `rgba(255, 74, 74, ${0.65 + pulse * 0.35})`
              : isSpaceNode
              ? `rgba(210, 118, 255, ${0.65 + pulse * 0.35})`
              : isStarlightNode
              ? `rgba(74, 232, 255, ${0.65 + pulse * 0.35})`
              : n.type === 'bonus'
              ? `rgba(255, 146, 48, ${0.65 + pulse * 0.35})`
              : `rgba(255, 226, 74, ${0.55 + pulse * 0.45})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(nx, ny, r + 3 + pulse * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (n.requiresUnlock && !isUnlocked) {
          ctx.strokeStyle = `rgba(186, 120, 255, ${0.45 + pulse * 0.45})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(nx, ny, r + 3 + pulse * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Distinct vibrant pin fill per level type
        ctx.fillStyle = !isUnlocked
          ? isSpaceNode
            ? '#472087'
            : '#4a544d'
          : n.type === 'boss'
          ? '#d61f2c'
          : isSpaceNode
          ? '#a83bf2'
          : isStarlightNode
          ? '#18b6f2'
          : n.type === 'bonus'
          ? '#ff7b19'
          : n.type === 'secret'
          ? '#9b4dff'
          : n.type === 'fortress'
          ? '#d96b1f'
          : cleared
          ? '#2fd65b'
          : isPlayableNow
          ? '#ffd22b'
          : '#2f6e49';
        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fill();

        // Glossy top highlight crescent
        ctx.fillStyle = isUnlocked ? 'rgba(255, 255, 255, 0.30)' : 'rgba(255, 255, 255, 0.12)';
        ctx.beginPath();
        ctx.arc(nx - 3, ny - 4, r * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Crisp dark rim
        ctx.strokeStyle = cleared && isNonNormal ? '#2fd65b' : '#1b1208';
        ctx.lineWidth = cleared && isNonNormal ? 3.5 : 3;
        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.stroke();

        // Tiny crisp padlock badge at top-right of locked standard/bonus stages!
        if (!isUnlocked && !n.lockedCode) {
          const lx = nx + r - 3;
          const ly = ny - r + 1;
          ctx.strokeStyle = '#d4d9d5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(lx, ly - 2, 3.5, Math.PI, 0);
          ctx.stroke();
          ctx.fillStyle = '#252b27';
          ctx.fillRect(lx - 5, ly - 1, 10, 8);
          ctx.strokeStyle = '#ffd22b';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(lx - 5, ly - 1, 10, 8);
        }

        // Tiny Gold Crown above Boss Node 1-8!
        if (n.type === 'boss') {
          ctx.fillStyle = '#ffd22b';
          ctx.fillRect(nx - 9, ny - r - 9, 18, 8);
          ctx.fillRect(nx - 9, ny - r - 13, 4, 4);
          ctx.fillRect(nx - 2, ny - r - 14, 4, 5);
          ctx.fillRect(nx + 5, ny - r - 13, 4, 4);
          ctx.strokeStyle = '#1b1208';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(nx - 9, ny - r - 9, 18, 8);
        }

        // Tiny PLAY pill below playable nodes
        if (isPlayableNow && !isSel) {
          const pillW = isWide ? 48 : 40;
          const pillH = isWide ? 16 : 13;
          ctx.fillStyle = '#1b2919';
          this._roundRectPath(ctx, nx - pillW / 2, ny + r + 3, pillW, pillH, 4);
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = isWide ? '7.5px "PressStart2P", monospace' : '6px "PressStart2P", monospace';
          ctx.fillStyle =
            n.type === 'boss'
              ? '#ff6b6b'
              : isSpaceNode
              ? '#e2a8ff'
              : isStarlightNode
              ? '#7ef8ff'
              : n.type === 'bonus'
              ? '#ffb866'
              : '#ffd22b';
          ctx.fillText('PLAY', nx, ny + r + 3 + pillH / 2 + 0.5);
        }

        // Node Code Label
        const dispCode = !isUnlocked && n.lockedCode ? n.lockedCode : n.code;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = !isUnlocked && n.lockedCode
          ? isWide ? '14px "PressStart2P", monospace' : '12px "PressStart2P", monospace'
          : isWide ? '10.5px "PressStart2P", monospace' : '8px "PressStart2P", monospace';
        ctx.fillStyle =
          !isUnlocked && n.lockedCode
            ? '#ffd22b'
            : !isUnlocked
            ? '#c9d1cb'
            : n.type === 'boss'
            ? '#ffd22b'
            : isNonNormal
            ? '#ffffff'
            : isPlayableNow || cleared
            ? '#181208'
            : '#ffffff';
        ctx.fillText(dispCode, nx, ny + 1);
        ctx.restore();

        // Generous clickable/tappable Hit Region
        const hitR = isWide ? 34 : 26;
        const nodeId = n.id;
        this.game.hitRegions.push({
          x: nx - hitR,
          y: ny - hitR,
          w: hitR * 2,
          h: hitR * 2,
          onClick: () => {
            if (this.selectedNodeId === nodeId && isPlayableNow) {
              this._launchSelectedLevel();
            } else {
              this._selectNode(nodeId);
            }
          }
        });
      }

      // 6. Animated Bushwalker Character walking smoothly between Map Landmarks!
      const distToTarget = Math.hypot(selected.x - this.walkerX, selected.y - this.walkerY);
      const isWalking = distToTarget > 3;
      const pSpr = isWalking
        ? this.game.assets.getAnimFrame('runnerRun', this.mapAnimTime, 12, 'playerRight')
        : this.game.assets.get('playerIdle');
      const bob = Math.abs(Math.sin(this.mapAnimTime * (isWalking ? 14 : 5))) * (isWalking ? 5 : 3);
      if (pSpr) {
        const pw = Math.round(40 * pinScale);
        const ph = Math.round(46 * pinScale);
        ctx.save();
        ctx.translate(Math.round(toMapX(this.walkerX)), Math.round(toMapY(this.walkerY) - 26 * pinScale - bob));
        if (isWalking && this.walkerFacing < 0) ctx.scale(-1, 1);
        ctx.drawImage(pSpr, -pw / 2, -ph / 2, pw, ph);
        ctx.restore();
      }

      // 7. STAGE INFO & LEVEL SELECT UI:
      //    - Landscape (W >= 820): Dedicated Side Panel on RIGHT (Hero Picker + Stage Plaque + Big PLAY & MODES!)
      //    - Portrait / Desktop (576x720): Classic Warm Parchment Bottom Plaque!
      const selUnlocked = this._isNodeUnlocked(selected);
      const selPlayable = this._isNodePlayable(selected);
      const selCode = !selUnlocked && selected.lockedCode ? selected.lockedCode : selected.code;
      const selName = !selUnlocked && selected.lockedName ? selected.lockedName : selected.name;
      const nodeStars = this.storyProgress.stars[selected.id] || [false, false, false];
      let starStr = '';
      for (let s = 0; s < 3; s++) starStr += nodeStars[s] ? '★' : '☆';

      if (isWide) {
        const panelX = W - sidePanelW - 14;
        const panelY = mapY;
        const panelH = mapH;

        ctx.save();
        // Warm parchment side-panel container
        ctx.fillStyle = '#fbf3db';
        this._roundRectPath(ctx, panelX, panelY, sidePanelW, panelH, 16);
        ctx.fill();
        ctx.strokeStyle = '#6b4220';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        this._roundRectPath(ctx, panelX + 7, panelY + 7, sidePanelW - 14, panelH - 14, 11);
        ctx.stroke();

        // A. Hero Picker Section at Top of Right Panel (big, readable, clear of map!)
        let curY = panelY + 24;
        if (chars.length > 1) {
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '10px "PressStart2P", monospace';
          ctx.fillStyle = '#6b4220';
          ctx.fillText('SELECT HERO', panelX + 20, curY + 6);
          curY += 24;

          const sGap = 8;
          const sW = Math.floor((sidePanelW - 40 - sGap * (chars.length - 1)) / chars.length);
          const sH = 66;
          for (let ci = 0; ci < chars.length; ci++) {
            const ch = chars[ci];
            const sx = panelX + 20 + ci * (sW + sGap);
            const isUnlockedHero =
              !this.game.assets.isCharacterUnlocked || this.game.assets.isCharacterUnlocked(ch.id);
            const isSel = isUnlockedHero && ch.id === activeCharId;

            this._roundRectPath(ctx, sx, curY, sW, sH, 9);
            ctx.fillStyle = isSel ? '#1f5730' : isUnlockedHero ? '#e7d9b5' : '#cfc3a6';
            ctx.fill();
            ctx.strokeStyle = isSel ? ch.accent : isUnlockedHero ? '#a88c5d' : '#8a7c64';
            ctx.lineWidth = isSel ? 3 : 1.5;
            ctx.stroke();

            const prevSpr = this.game.assets.getRaw ? this.game.assets.getRaw(ch.previewKey) : null;
            if (prevSpr) {
              ctx.save();
              if (!isUnlockedHero) ctx.globalAlpha = 0.32;
              ctx.drawImage(prevSpr, Math.round(sx + sW / 2 - 14), curY + 5, 28, 36);
              ctx.restore();
            }

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '8.5px "PressStart2P", monospace';
            ctx.fillStyle = isSel ? '#fff9df' : isUnlockedHero ? '#3b2914' : '#706554';
            ctx.fillText(ch.name, sx + sW / 2, curY + 53);

            const chId = ch.id;
            this.game.hitRegions.push({
              x: sx,
              y: curY,
              w: sW,
              h: sH,
              onClick: () => {
                if (typeof this.game.selectCharacter === 'function') this.game.selectCharacter(chId);
                else if (typeof this.game.assets.setCharacter === 'function') this.game.assets.setCharacter(chId);
              }
            });
          }
          curY += sH + 18;
          ctx.fillStyle = 'rgba(217, 164, 65, 0.55)';
          ctx.fillRect(panelX + 20, curY, sidePanelW - 40, 2);
          curY += 22;
        }

        // B. Selected Stage Code, Bold Name & Big Gum Stars
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '14px "PressStart2P", monospace';
        ctx.fillStyle = '#6b4220';
        ctx.fillText(`STAGE ${selCode}`, panelX + sidePanelW / 2, curY + 8);
        curY += 36;

        // Crisp multi-line wrap for long stage names so text stays HUGE & readable!
        ctx.font = '16px "PressStart2P", monospace';
        ctx.fillStyle = '#1b311b';
        const words = String(selName || '').split(' ');
        const lines = [];
        let line = '';
        for (let wi = 0; wi < words.length; wi++) {
          const test = line ? `${line} ${words[wi]}` : words[wi];
          if (ctx.measureText(test).width > sidePanelW - 44 && line) {
            lines.push(line);
            line = words[wi];
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        for (let li = 0; li < Math.min(2, lines.length); li++) {
          ctx.fillText(lines[li], panelX + sidePanelW / 2, curY + li * 26);
        }
        curY += Math.max(1, Math.min(2, lines.length)) * 26 + 22;

        // Gleaming Big Gum Stars
        ctx.font = '28px "PressStart2P", monospace';
        ctx.fillStyle = '#d98c00';
        ctx.fillText(starStr, panelX + sidePanelW / 2, curY + 6);

        // C. Giant Action Buttons anchored cleanly to bottom of Right Panel!
        const btnW = sidePanelW - 40;
        const btnX = panelX + 20;
        const modesBtnH = 54;
        const modesBtnY = panelY + panelH - modesBtnH - 20;
        const playBtnH = 68;
        const playBtnY = modesBtnY - playBtnH - 14;

        if (selPlayable) {
          this._drawRoundedButton(
            ctx, btnX, playBtnY, btnW, playBtnH,
            '#28a745', '#144d22', `▶ PLAY ${selCode}`, '#ffffff', 15,
            () => this._launchSelectedLevel()
          );
        } else if (selected.requiresUnlock && !selUnlocked) {
          this._drawRoundedButton(
            ctx, btnX, playBtnY, btnW, playBtnH,
            '#4c2c85', '#26124d', 'FIND IN 1-3', '#ffd22b', 12,
            () => {
              if (this._isNodeUnlocked(this._getNode('1-3'))) this._selectNode('1-3');
              else this._launchSelectedLevel();
            }
          );
        } else if (selected.unlockAfter && !selUnlocked) {
          const prereq = this._getNode(selected.unlockAfter);
          const pCode = (prereq && prereq.code) || selected.unlockAfter;
          this._drawRoundedButton(
            ctx, btnX, playBtnY, btnW, playBtnH,
            '#4d5750', '#262e29', `CLEAR ${pCode} FIRST`, '#e3ebe5', 11.5,
            () => {
              if (prereq && this._isNodeUnlocked(prereq)) this._selectNode(prereq.id);
              else this._launchSelectedLevel();
            }
          );
        } else {
          this._drawRoundedButton(
            ctx, btnX, playBtnY, btnW, playBtnH,
            '#d9ccb0', '#7a684b', 'GO TO 1-1', '#3d3120', 12,
            () => this._selectNode('1-1')
          );
        }

        this._drawRoundedButton(
          ctx, btnX, modesBtnY, btnW, modesBtnH,
          '#ffffff', '#6b4220', 'MAIN MENU', '#1b1208', 12.5,
          () => this.game.returnToMenu()
        );

        ctx.restore();
        this.game.effects.drawForeground(ctx);
        return;
      }

      // Classic Portrait / Desktop Bottom Plaque (576x720 untouched!)
      ctx.fillStyle = '#1b3d24';
      ctx.fillRect(0, mapY + mapH, W, H - (mapY + mapH));
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(0, mapY + mapH, W, 3);

      const cardW = W - 28;
      const cardX = 14;
      const cardY = 522;
      const cardH = 176;

      ctx.save();
      ctx.fillStyle = '#fbf3db';
      this._roundRectPath(ctx, cardX, cardY, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = '#6b4220';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2;
      this._roundRectPath(ctx, cardX + 6, cardY + 6, cardW - 12, cardH - 12, 10);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '14px "PressStart2P", monospace';
      ctx.fillStyle = '#1d331d';
      ctx.fillText(`${selCode}  ${selName}`, cardX + 20, cardY + 46);

      ctx.textAlign = 'right';
      ctx.font = '17px "PressStart2P", monospace';
      ctx.fillStyle = '#d98c00';
      ctx.fillText(starStr, cardX + cardW - 20, cardY + 46);

      ctx.fillStyle = 'rgba(217, 164, 65, 0.45)';
      ctx.fillRect(cardX + 18, cardY + 78, cardW - 36, 2);

      const btnY = cardY + 102;
      const modesW = 142;
      const playW = cardW - 36 - modesW - 14;
      if (selPlayable) {
        this._drawRoundedButton(
          ctx,
          cardX + 18,
          btnY,
          playW,
          48,
          '#28a745',
          '#144d22',
          `PLAY ${selCode} [ENTER]`,
          '#ffffff',
          10.5,
          () => this._launchSelectedLevel()
        );
      } else if (selected.requiresUnlock && !selUnlocked) {
        this._drawRoundedButton(
          ctx,
          cardX + 18,
          btnY,
          playW,
          48,
          '#4c2c85',
          '#26124d',
          'SECRET • FIND IN 1-3',
          '#ffd22b',
          9,
          () => {
            if (this._isNodeUnlocked(this._getNode('1-3'))) this._selectNode('1-3');
            else this._launchSelectedLevel();
          }
        );
      } else if (selected.unlockAfter && !selUnlocked) {
        const prereq = this._getNode(selected.unlockAfter);
        const pCode = (prereq && prereq.code) || selected.unlockAfter;
        this._drawRoundedButton(
          ctx,
          cardX + 18,
          btnY,
          playW,
          48,
          '#4d5750',
          '#262e29',
          `LOCKED • CLEAR ${pCode} FIRST`,
          '#e3ebe5',
          9,
          () => {
            if (prereq && this._isNodeUnlocked(prereq)) this._selectNode(prereq.id);
            else this._launchSelectedLevel();
          }
        );
      } else {
        this._drawRoundedButton(
          ctx,
          cardX + 18,
          btnY,
          playW,
          48,
          '#d9ccb0',
          '#7a684b',
          'LOCKED (GO TO 1-1)',
          '#3d3120',
          9.5,
          () => this._selectNode('1-1')
        );
      }

      this._drawRoundedButton(
        ctx,
        cardX + cardW - 18 - modesW,
        btnY,
        modesW,
        48,
        '#ffffff',
        '#6b4220',
        'MODES',
        '#1b1208',
        9.5,
        () => this.game.returnToMenu()
      );

      ctx.restore();
      this.game.effects.drawForeground(ctx);
    }

    _renderEmbeddedSegment(ctx) {
      const W = this.cfg.WIDTH;
      const seg = this.activeSegment;
      if (seg && seg.type === 'bushrun_escape' && this.segmentRunner) {
        this.segmentRunner.renderWorld(ctx, false);
        const target = seg.targetDistance || 240;
        const meters = Math.min(target, Math.floor(this.segmentRunner.distance / 12));
        ctx.save();
        ctx.fillStyle = 'rgba(22, 10, 6, 0.78)';
        ctx.fillRect(0, 0, W, 56);
        ctx.fillStyle = '#ff9c3b';
        ctx.fillRect(0, 54, W, 2);

        // Progress bar along top header
        const prog = Math.max(0, Math.min(1, meters / target));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(116, 36, W - 232, 8);
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(116, 36, Math.round((W - 232) * prog), 8);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '11px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`STAMPEDE: ${meters}M / ${target}M`, W / 2, 18);
        ctx.restore();
        return;
      }

      this.game.drawStageBackground(ctx, 0, 1);
      this.game.drawSignEyes(ctx, 40, this.cfg.STAGES[0]);

      if (this.segmentPlayer) {
        this.segmentPlayer.display(ctx, this.game.assets);
      }
      for (let i = 0; i < this.segmentBears.length; i++) {
        this.segmentBears[i].display(ctx, this.game.assets);
      }
      this.game.effects.drawForeground(ctx);

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, W, 56);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(
        `AMBUSH: ${this.segmentPassed} / ${this.activeSegment.targetPasses} BEARS DODGED`,
        W / 2,
        20
      );
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = '#9ce8a8';
      ctx.fillText('STORY SEGMENT  •  CLASSIC SURVIVAL', W / 2, 42);
      ctx.restore();
    }

    _renderClearOverlay(ctx) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const res = this.clearResult;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 22, 14, 0.78)';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#fbf3db';
      this._roundRectPath(ctx, 42, 162, W - 84, 386, 16);
      ctx.fill();
      ctx.strokeStyle = '#6b4220';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2;
      this._roundRectPath(ctx, 50, 170, W - 100, 370, 12);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '24px "PressStart2P", monospace';
      ctx.fillStyle = '#1f6b32';
      ctx.fillText(res.isBonus ? 'VAULT CLEAR!' : 'STAGE CLEAR!', W / 2, 220);

      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = '#6b4220';
      ctx.fillText(res.node.code + '  ' + res.node.name, W / 2, 260);

      ctx.font = '34px "PressStart2P", monospace';
      const starLine = res.stars.map((s) => (s ? '★' : '☆')).join('  ');
      ctx.fillStyle = '#e69500';
      ctx.fillText(starLine, W / 2, 322);

      ctx.font = '11px "PressStart2P", monospace';
      ctx.fillStyle = '#1d331d';
      ctx.fillText(`GUM COINS: ${res.coins}`, W / 2, 372);
      ctx.fillStyle = '#4f6348';
      ctx.fillText(`BEARS KO'D: ${res.stomps}`, W / 2, 400);
      if (res.closeCalls > 0) {
        ctx.fillStyle = '#1e76b8';
        ctx.fillText(`CLOSE CALLS: ${res.closeCalls}`, W / 2, 428);
      }

      this._drawRoundedButton(
        ctx,
        W / 2 - 155,
        452,
        310,
        52,
        '#28a745',
        '#144d22',
        'WORLD 1 MAP [ENTER]',
        '#ffffff',
        10,
        () => this._returnToMapAfterClear(res.nextNode)
      );

      ctx.restore();
    }

    _drawRoundedButton(ctx, x, y, w, h, bg, border, label, textColor, fontSize, onClick) {
      ctx.save();
      ctx.fillStyle = bg;
      this._roundRectPath(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = border || '#182419';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${fontSize || 10}px "PressStart2P", monospace`;
      ctx.fillStyle = textColor || '#182419';
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
      ctx.restore();
      this.game.hitRegions.push({ x, y, w, h, onClick });
    }

    _roundRectPath(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    _drawLeftWrapped(ctx, text, x, startY, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      let y = startY;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, y);
          line = words[i];
          y += lineHeight;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, y);
    }
  }

  global.DBS.ModeRegistry.StoryMode = StoryMode;
})(window);
