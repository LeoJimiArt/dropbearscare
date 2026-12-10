/**
 * DROP BEAR SCARE 2.0 - Pluggable Mode Controller Base & Registry
 *
 * Allows completely distinct game modes (vertical canopy dodge, side-scrolling
 * endless runner, future boss/survival modes) to live in isolated modules with
 * their own physics, rendering, HUD, and Nano Banana asset slots.
 */
(function (global) {
  'use strict';

  class BaseMode {
    constructor(game, modeConfig) {
      this.game = game;
      this.mode = modeConfig;
      this.cfg = global.DBS.CONFIG;
      this.score = 0;
      this.stageIndex = modeConfig.features.startStageIndex || 0;
      this.prevStageIndex = this.stageIndex;
      this.stageFade = 1;
    }

    /** Called when a new run starts */
    reset() {
      this.score = 0;
      this.stageIndex = this.mode.features.startStageIndex || 0;
      this.prevStageIndex = this.stageIndex;
      this.stageFade = 1;
    }

    /** Called every frame while playing */
    update(dt, input) {}

    /** Renders the live world (also used as frozen backdrop on Pause / Game Over) */
    renderWorld(ctx, frozen) {}

    /** Renders mode-specific HUD overlays */
    renderHud(ctx) {}

    getDisplayScore() {
      return Math.round(this.score);
    }

    getCurrentStage() {
      return this.cfg.STAGES[this.stageIndex] || this.cfg.STAGES[0];
    }

    computeStageIndex(score, minIndex) {
      const stages = this.cfg.STAGES;
      let idx = minIndex || 0;
      for (let i = idx; i < stages.length; i++) {
        if (score >= stages[i].minScore) idx = i;
      }
      return idx;
    }
  }

  const ModeRegistry = Object.create(null);

  global.DBS = global.DBS || {};
  global.DBS.BaseMode = BaseMode;
  global.DBS.ModeRegistry = ModeRegistry;
})(window);
