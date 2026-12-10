/**
 * DROP BEAR SCARE 2.0 - Core Game Shell, Startup Animation & Mode Orchestrator
 *
 * State Machine:
 *   LOADING -> INTRO (Animated Startup Splash + Press Start) -> MENU (3-Mode Select)
 *           -> GAME (Pluggable Mode Controller) -> PAUSED / OVER
 */
(function (global) {
  'use strict';

  const STATE = {
    LOADING: -1,
    INTRO: 0,
    MENU: 1,
    GAME: 2,
    PAUSED: 3,
    OVER: 4
  };

  class DropBearGame {
    constructor(canvas, uiRefs) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = uiRefs || {};

      this.cfg = global.DBS.CONFIG;
      this.canvas.width = this.cfg.WIDTH;
      this.canvas.height = this.cfg.HEIGHT;

      this.assets = new global.DBS.AssetManager();
      this.audio = new global.DBS.AudioManager();
      this.effects = new global.DBS.EffectsManager();
      this.input = new global.DBS.InputManager(canvas, () => {
        this.audio.unlock();
      });

      this.state = STATE.LOADING;
      this.modeIndex = 3; // 0=Classic, 1=Overdrive, 2=Bush Run, 3=Story (featured top!)
      this.arcadeIndex = 0; // Active arcade tab (0..2)
      this.menuSection = 'story'; // 'story' (top) | 'arcade' (below)
      this.activeController = null;

      this.appTime = 0;
      this.introTime = 0;
      this.introSlamTriggered = false;
      this.utilityOpen = false;
      this.controlsOpen = false;
      this.pausedByControls = false;

      this.newBestThisRun = false;
      this.beatWorldRecordThisRun = false;

      this.saveData = this._loadSave();
      this.hitRegions = [];
      this._lastFrameTs = 0;

      this._bindCanvasClicks();
      this._bindUiButtons();
    }

    init() {
      this._updateControllerBadge();
      this.assets.loadAll().then(() => {
        this.state = STATE.INTRO;
        this.introTime = 0;
        this.introSlamTriggered = false;
        this._syncExternalHud();
        this._lastFrameTs = performance.now();
        requestAnimationFrame((ts) => this._loop(ts));
      });
    }

    getModeConfig() {
      return this.cfg.MODES[this.modeIndex];
    }

    getBestScore(modeId) {
      return (this.saveData.best && this.saveData.best[modeId]) || 0;
    }

    _loadSave() {
      try {
        const raw = localStorage.getItem(this.cfg.STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { best: parsed.best || {}, touchVisible: parsed.touchVisible };
          }
        }
      } catch (e) {}
      return { best: {} };
    }

    _saveProgress() {
      try {
        localStorage.setItem(this.cfg.STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (e) {}
    }

    _bindCanvasClicks() {
      this.canvas.addEventListener('click', (e) => {
        if (this.controlsOpen) return;
        this.audio.unlock();
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const gx = ((e.clientX - rect.left) / rect.width) * this.cfg.WIDTH;
        const gy = ((e.clientY - rect.top) / rect.height) * this.cfg.HEIGHT;

        for (let i = 0; i < this.hitRegions.length; i++) {
          const r = this.hitRegions[i];
          if (gx >= r.x && gx <= r.x + r.w && gy >= r.y && gy <= r.y + r.h) {
            r.onClick();
            return;
          }
        }

        // Clicking anywhere on the Intro screen advances/skips cleanly
        if (this.state === STATE.INTRO) {
          this._advanceFromIntro();
        }
      });
    }

    _bindUiButtons() {
      const ui = this.ui;
      if (ui.btnLeft) this.input.bindTouchButton(ui.btnLeft, 'left');
      if (ui.btnRight) this.input.bindTouchButton(ui.btnRight, 'right');
      if (ui.btnSummon) this.input.bindTouchButton(ui.btnSummon, 'summon');
      if (ui.btnJump) this.input.bindTouchButton(ui.btnJump, 'jump');
      if (ui.btnDuck) this.input.bindTouchButton(ui.btnDuck, 'duck');
      if (ui.btnPlatLeft) this.input.bindTouchButton(ui.btnPlatLeft, 'left');
      if (ui.btnPlatRight) this.input.bindTouchButton(ui.btnPlatRight, 'right');
      if (ui.btnPlatJump) this.input.bindTouchButton(ui.btnPlatJump, 'jump');
      if (ui.btnPlatDuck) this.input.bindTouchButton(ui.btnPlatDuck, 'duck');

      // Floating fixed corner utility drawer (zero layout impact!)
      if (ui.btnUtilityToggle && ui.utilityDrawer) {
        ui.btnUtilityToggle.addEventListener('click', (e) => {
          e.stopPropagation();
          ui.btnUtilityToggle.blur();
          this.audio.unlock();
          this.setUtilityDrawer(!this.utilityOpen);
        });

        document.addEventListener('click', (e) => {
          if (
            this.utilityOpen &&
            !ui.utilityDrawer.contains(e.target) &&
            e.target !== ui.btnUtilityToggle
          ) {
            this.setUtilityDrawer(false);
          }
        });
      }

      if (ui.btnMute) {
        ui.btnMute.addEventListener('click', () => {
          ui.btnMute.blur();
          this.audio.unlock();
          const muted = this.audio.toggleMute();
          ui.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
          ui.btnMute.setAttribute('aria-pressed', String(muted));
        });
      }

      if (ui.btnPause) {
        ui.btnPause.addEventListener('click', () => {
          ui.btnPause.blur();
          this.audio.unlock();
          this.setUtilityDrawer(false);
          this._togglePause();
        });
      }

      if (ui.btnControls) {
        ui.btnControls.addEventListener('click', () => {
          ui.btnControls.blur();
          this.audio.unlock();
          this.setUtilityDrawer(false);
          this.toggleControlsModal();
        });
      }

      if (ui.btnControlsClose) {
        ui.btnControlsClose.addEventListener('click', () => {
          ui.btnControlsClose.blur();
          this.setControlsModal(false);
        });
      }

      if (ui.controlsModal) {
        ui.controlsModal.addEventListener('click', (e) => {
          if (e.target === ui.controlsModal) {
            this.setControlsModal(false);
          }
        });
        const tabs = ui.controlsModal.querySelectorAll('[data-ctrl-tab]');
        for (let i = 0; i < tabs.length; i++) {
          tabs[i].addEventListener('click', () => {
            tabs[i].blur();
            this._selectControlsTab(tabs[i].getAttribute('data-ctrl-tab'));
            this.audio.playTone('ui');
          });
        }
      }

      if (ui.btnTouchToggle && ui.touchDeck) {
        const isTouchDevice =
          'ontouchstart' in window ||
          (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
          window.innerWidth <= 820;

        let visible =
          typeof this.saveData.touchVisible === 'boolean'
            ? this.saveData.touchVisible
            : isTouchDevice;

        const applyTouchVisibility = () => {
          ui.touchDeck.classList.toggle('is-hidden', !visible);
          ui.btnTouchToggle.textContent = visible ? 'TOUCH PAD: ON' : 'TOUCH PAD: OFF';
        };

        applyTouchVisibility();
        ui.btnTouchToggle.addEventListener('click', () => {
          ui.btnTouchToggle.blur();
          visible = !visible;
          this.saveData.touchVisible = visible;
          this._saveProgress();
          applyTouchVisibility();
        });
      }
    }

    setUtilityDrawer(open) {
      this.utilityOpen = !!open;
      if (this.ui.utilityDrawer) {
        this.ui.utilityDrawer.classList.toggle('is-open', this.utilityOpen);
        this.ui.utilityDrawer.setAttribute('aria-hidden', String(!this.utilityOpen));
      }
      if (this.ui.btnUtilityToggle) {
        this.ui.btnUtilityToggle.setAttribute('aria-expanded', String(this.utilityOpen));
        this.ui.btnUtilityToggle.textContent = this.utilityOpen ? '✕' : '☰';
      }
    }

    _selectControlsTab(tabId) {
      const modal = this.ui && this.ui.controlsModal;
      if (!modal) return;
      const target = tabId || 'story';
      this.controlsTabId = target;
      const tabs = modal.querySelectorAll('[data-ctrl-tab]');
      const panels = modal.querySelectorAll('[data-ctrl-panel]');
      for (let i = 0; i < tabs.length; i++) {
        const active = tabs[i].getAttribute('data-ctrl-tab') === target;
        tabs[i].classList.toggle('is-active', active);
        tabs[i].setAttribute('aria-selected', String(active));
      }
      for (let i = 0; i < panels.length; i++) {
        const active = panels[i].getAttribute('data-ctrl-panel') === target;
        panels[i].classList.toggle('is-active', active);
        panels[i].hidden = !active;
      }
    }

    _cycleControlsTab(delta) {
      const order = ['story', 'bushrun', 'vertical', 'gamepad'];
      const cur = order.indexOf(this.controlsTabId || 'story');
      const next = order[(cur + delta + order.length) % order.length];
      this._selectControlsTab(next);
      this.audio.playTone('ui');
    }

    setControlsModal(open) {
      if (this.controlsOpen === open) return;
      this.controlsOpen = open;

      if (open) {
        // Auto-select the tab matching the currently active mode (still freely switchable!)
        const modeId = this.activeModeId || 'story';
        const defaultTab =
          modeId === 'story' ? 'story' : modeId === 'bushrun' ? 'bushrun' : 'vertical';
        this._selectControlsTab(defaultTab);
      }

      if (this.ui.controlsModal) {
        this.ui.controlsModal.classList.toggle('is-open', open);
        this.ui.controlsModal.setAttribute('aria-hidden', String(!open));
      }
      if (this.ui.btnControls) {
        this.ui.btnControls.setAttribute('aria-expanded', String(open));
      }

      // Auto-pause if opened mid-game
      if (open && this.state === STATE.GAME) {
        this.state = STATE.PAUSED;
        this.pausedByControls = true;
        this.audio.duckMusic(true);
        this._syncExternalHud();
      } else if (!open && this.pausedByControls && this.state === STATE.PAUSED) {
        this.pausedByControls = false;
        this.state = STATE.GAME;
        this.audio.duckMusic(false);
        this._syncExternalHud();
      }
    }

    toggleControlsModal() {
      this.setControlsModal(!this.controlsOpen);
    }

    _advanceFromIntro() {
      this.audio.unlock();
      if (this.introTime < 1.55) {
        // First tap during intro fast-forwards straight to the ready Title Splash
        this.introTime = 1.75;
        if (!this.introSlamTriggered) {
          this.introSlamTriggered = true;
          this.effects.triggerShake(7, 0.2);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 235, '#ff4b2b', 18);
        }
        return;
      }
      this.audio.playTone('start');
      this.state = STATE.MENU;
      this.audio.playMusic(this.getModeConfig().features.musicKey || 'main');
      this._syncExternalHud();
    }

    selectCharacter(id) {
      if (!this.assets || typeof this.assets.setCharacter !== 'function') return;
      const prev = this.assets.getCharacterId();
      const next = this.assets.setCharacter(id);
      if (next !== prev) {
        this.audio.playTone('ui');
        const ch = this.assets.getCharacter();
        this.effects.showBanner(`HERO: ${ch.name}`, ch.subtitle, 1.5);
      }
    }

    selectMode(delta) {
      // Cycles the 3 Arcade modes (0..2) cleanly
      this.menuSection = 'arcade';
      this.arcadeIndex = (this.arcadeIndex + delta + 3) % 3;
      this.modeIndex = this.arcadeIndex;
      this._onModeChanged();
    }

    selectModeByIndex(idx) {
      if (idx < 0 || idx >= this.cfg.MODES.length) return;
      if (idx === 3) {
        this.menuSection = 'story';
        this.modeIndex = 3;
      } else {
        this.menuSection = 'arcade';
        this.arcadeIndex = idx;
        this.modeIndex = idx;
      }
      this._onModeChanged();
    }

    launchStoryCampaign() {
      this.menuSection = 'story';
      this.modeIndex = 3;
      this._syncExternalHud();
      this.startNewGame();
    }

    _onModeChanged() {
      this.audio.playTone('ui');
      const mode = this.getModeConfig();
      if (this.audio.unlocked) {
        this.audio.playMusic(mode.features.musicKey || 'main');
      }
      this._syncExternalHud();
    }

    startNewGame() {
      const modeCfg = this.getModeConfig();
      const ControllerClass = global.DBS.ModeRegistry[modeCfg.controller];
      if (!ControllerClass) {
        console.error('[DropBearScare] Missing mode controller:', modeCfg.controller);
        return;
      }

      this.newBestThisRun = false;
      this.beatWorldRecordThisRun = false;
      this.effects.reset();

      this.activeController = new ControllerClass(this, modeCfg);
      this.activeController.reset();

      this.state = STATE.GAME;
      this.hitRegions.length = 0;
      this.audio.unlock();
      this.audio.duckMusic(false);
      this.audio.playTone('start');
      this.audio.playMusic(modeCfg.features.musicKey || 'main');
      this._syncExternalHud();
    }

    returnToMenu() {
      if (this.activeController && this.activeController.campfireTrip && typeof this.activeController.campfireTrip.destroy === 'function') {
        this.activeController.campfireTrip.destroy();
      }
      this.state = STATE.MENU;
      this.hitRegions.length = 0;
      this.pausedByControls = false;
      this.audio.duckMusic(false);
      this.audio.playTone('ui');
      const mode = this.getModeConfig();
      this.audio.playMusic(mode.features.musicKey || 'main');
      this._syncExternalHud();
    }

    _togglePause() {
      if (this.state === STATE.GAME) {
        this.state = STATE.PAUSED;
        this.pausedByControls = false;
        this.audio.duckMusic(true);
        this.audio.playTone('ui');
        this._syncExternalHud();
      } else if (this.state === STATE.PAUSED) {
        this.state = STATE.GAME;
        this.pausedByControls = false;
        this.audio.duckMusic(false);
        this.audio.playTone('ui');
        this._syncExternalHud();
      }
    }

    triggerGameOver() {
      this.state = STATE.OVER;
      this.audio.playSfx('roar');
      this.audio.duckMusic(true);
      this.input.vibrate(220, 0.85);
      this.effects.triggerShake(14, 0.35);
      this.effects.triggerFlash('#ff2a2a', 0.55);

      const finalScore = this.activeController ? this.activeController.getDisplayScore() : 0;
      const mode = this.getModeConfig();
      const prevBest = this.getBestScore(mode.id);
      if (finalScore > prevBest) {
        this.saveData.best[mode.id] = finalScore;
        this.newBestThisRun = true;
        this._saveProgress();
      }
      if (mode.id !== 'bushrun' && finalScore > this.cfg.ORIGINAL_WORLD_RECORD) {
        this.beatWorldRecordThisRun = true;
      }
      this._syncExternalHud();
    }

    _syncExternalHud() {
      const ui = this.ui;
      const mode = this.getModeConfig();

      if (ui.modePill) {
        ui.modePill.textContent = this.state === STATE.INTRO ? '2.0' : mode.name;
        ui.modePill.style.borderColor = this.state === STATE.INTRO ? '#ff4b2b' : mode.accent;
        ui.modePill.style.color = this.state === STATE.INTRO ? '#ff4b2b' : mode.accent;
      }

      if (ui.btnPause) {
        ui.btnPause.disabled = !(this.state === STATE.GAME || this.state === STATE.PAUSED);
        ui.btnPause.textContent = this.state === STATE.PAUSED ? 'RESUME' : 'PAUSE';
      }

      // Swap mobile Touch Deck layout cleanly between Vertical, Runner, and Story Platformer
      if (ui.touchVertical && ui.touchRunner) {
        const layout = mode.touchLayout || 'vertical';
        ui.touchVertical.classList.toggle('is-hidden', layout !== 'vertical');
        ui.touchRunner.classList.toggle('is-hidden', layout !== 'runner');
        if (ui.touchPlatformer) {
          ui.touchPlatformer.classList.toggle('is-hidden', layout !== 'platformer');
        }
      }
    }

    _updateControllerBadge() {
      if (!this.ui.padBadge) return;
      if (this.input.gamepadConnected) {
        this.ui.padBadge.textContent = 'PAD OK';
        this.ui.padBadge.classList.add('is-connected');
      } else {
        this.ui.padBadge.textContent = '';
        this.ui.padBadge.classList.remove('is-connected');
      }
    }

    _loop(ts) {
      const rawDt = (ts - this._lastFrameTs) / 1000;
      this._lastFrameTs = ts;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.appTime += dt;
      const inp = this.input.update();

      if (inp.mutePressed) {
        const muted = this.audio.toggleMute();
        if (this.ui.btnMute) {
          this.ui.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
        }
      }

      if (inp.controlsPressed) {
        this.toggleControlsModal();
      } else if (this.controlsOpen && (inp.pausePressed || inp.backPressed)) {
        this.setControlsModal(false);
      } else if (this.controlsOpen && inp.leftPressed) {
        this._cycleControlsTab(-1);
      } else if (this.controlsOpen && inp.rightPressed) {
        this._cycleControlsTab(1);
      }

      this._updateControllerBadge();

      if (!this.controlsOpen) {
        this._updateState(dt, inp);
      }

      this._render();
      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }

    _updateState(dt, inp) {
      if (this.state === STATE.INTRO) {
        this.introTime += dt;
        // Trigger drop bear title-slam FX at 1.32s
        if (this.introTime >= 1.32 && !this.introSlamTriggered) {
          this.introSlamTriggered = true;
          this.effects.triggerShake(9, 0.24);
          this.effects.triggerFlash('#ff4b2b', 0.25);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 240, '#ff4b2b', 20);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 240, '#ffd22b', 10);
        }
        this.effects.update(dt, this.cfg.STAGES[0], true);

        if (inp.anyPressed || inp.confirmPressed) {
          this._advanceFromIntro();
        }
        return;
      }

      if (this.state === STATE.MENU) {
        if (inp.leftPressed) this.selectMode(-1);
        if (inp.rightPressed) this.selectMode(1);
        if (inp.downPressed && this.menuSection === 'story') {
          this.selectModeByIndex(this.arcadeIndex);
        } else if (inp.upPressed && this.menuSection === 'arcade') {
          this.selectModeByIndex(3);
        }
        if (inp.confirmPressed) this.startNewGame();
        this.effects.update(dt, this.cfg.STAGES[0], true);
        return;
      }

      if (this.state === STATE.PAUSED) {
        if (inp.pausePressed || inp.confirmPressed) {
          this._togglePause();
        } else if (inp.backPressed) {
          this.returnToMenu();
        }
        return;
      }

      if (this.state === STATE.OVER) {
        const st = this.activeController ? this.activeController.getCurrentStage() : this.cfg.STAGES[0];
        this.effects.update(dt, st, true);
        const isStoryStage =
          this.activeController &&
          typeof this.activeController.hasActiveStage === 'function' &&
          this.activeController.hasActiveStage();
        if (inp.confirmPressed) {
          if (isStoryStage) {
            if (this.activeController.canRetryFromCheckpoint()) this.retryStoryFromCheckpoint();
            else this.retryStoryStageStart();
          } else {
            this.startNewGame();
          }
        } else if (inp.backPressed) {
          if (isStoryStage) this.returnToStoryMap();
          else this.returnToMenu();
        }
        return;
      }

      if (this.state === STATE.GAME && this.activeController) {
        if (inp.pausePressed) {
          if (
            typeof this.activeController.handlePauseOrEscape === 'function' &&
            this.activeController.handlePauseOrEscape()
          ) {
            return;
          }
          this._togglePause();
          return;
        }
        this.activeController.update(dt, inp);
      }
    }

    /* =====================================================================
     * SHARED RENDER HELPERS (used by Intro, Menu & Mode Controllers)
     * =================================================================== */

    drawStageBackground(ctx, stageIdx, alpha) {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const stage = this.cfg.STAGES[stageIdx] || this.cfg.STAGES[0];
      const customBg = this.assets.get(stage.bgKey);
      const fallbackBg = this.assets.get('bgDay');
      const img = customBg || fallbackBg;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (img) {
        if (!customBg && stage.fallbackFilter) {
          ctx.filter = stage.fallbackFilter;
        }
        ctx.drawImage(img, 0, 0, W, H);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#1b3019';
        ctx.fillRect(0, 0, W, H);
      }

      if (stage.ambientTint) {
        ctx.fillStyle = stage.ambientTint;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    drawSignEyes(ctx, scoreValue, stage) {
      const eyes = this.cfg.SIGN_EYES;
      const mode = this.getModeConfig();
      const eyeg = Math.min(10, scoreValue / 25);
      const size = eyes.baseSize + eyeg;
      const hue = Math.max(0, 80 - scoreValue);

      ctx.save();
      ctx.fillStyle =
        mode.id === 'classic'
          ? `hsl(${hue}, 92%, 52%)`
          : stage && stage.eyeColor
          ? stage.eyeColor
          : `hsl(${hue}, 92%, 52%)`;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 8;
      ctx.fillRect(Math.round(eyes.leftX), Math.round(eyes.y), Math.round(size), Math.round(size));
      ctx.fillRect(Math.round(eyes.rightX), Math.round(eyes.y), Math.round(size), Math.round(size));
      ctx.restore();
    }

    /* =====================================================================
     * MAIN RENDER ROUTER
     * =================================================================== */

    _render() {
      const ctx = this.ctx;
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;

      ctx.imageSmoothingEnabled = false;
      this.hitRegions.length = 0;

      ctx.save();
      const shake = this.effects.getShakeOffset();
      ctx.translate(Math.round(shake.x), Math.round(shake.y));

      if (this.state === STATE.LOADING) {
        this._drawLoading(ctx, W, H);
      } else if (this.state === STATE.INTRO) {
        this._drawIntroSplash(ctx, W, H);
      } else if (this.state === STATE.MENU) {
        this._drawModeMenu(ctx, W, H);
      } else if (this.state === STATE.GAME && this.activeController) {
        this.activeController.renderWorld(ctx, false);
        this.activeController.renderHud(ctx);
      } else if (this.state === STATE.PAUSED && this.activeController) {
        this.activeController.renderWorld(ctx, true);
        this.activeController.renderHud(ctx);
        this._drawPausedOverlay(ctx, W, H);
      } else if (this.state === STATE.OVER && this.activeController) {
        this._drawGameOver(ctx, W, H);
      }

      ctx.restore();
    }

    _drawLoading(ctx, W, H) {
      ctx.fillStyle = '#0a120b';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd22b';
      ctx.font = '16px "PressStart2P", monospace';
      ctx.fillText('ENTERING THE BUSH...', W / 2, H / 2);
    }

    /**
     * Animated Startup Splash Screen (Press Button to Start)
     */
    _drawIntroSplash(ctx, W, H) {
      const t = this.introTime;

      // 1. Forest backdrop fading in from darkness
      const bgAlpha = Math.min(1, t / 0.6);
      ctx.fillStyle = '#050806';
      ctx.fillRect(0, 0, W, H);
      this.drawStageBackground(ctx, 0, bgAlpha);

      // Atmospheric dark gradient vignette
      const vig = ctx.createLinearGradient(0, 0, 0, H);
      vig.addColorStop(0, 'rgba(6, 14, 9, 0.78)');
      vig.addColorStop(0.55, 'rgba(6, 14, 9, 0.45)');
      vig.addColorStop(1, 'rgba(5, 10, 7, 0.85)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      this.effects.drawAmbient(ctx, this.cfg.STAGES[0]);

      // 2. Warning sign eyes snap open at t=0.45s!
      if (t > 0.45) {
        const blink = t < 0.75 && Math.floor(t * 20) % 2 === 0;
        if (!blink) {
          ctx.save();
          ctx.fillStyle = t > 1.32 ? '#ff2b1a' : '#ffe033';
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 10;
          ctx.fillRect(11, 426, 7, 7);
          ctx.fillRect(34, 426, 7, 7);
          ctx.restore();
        }
      }

      // 3. Player walks into frame (0.35s -> 1.15s), then looks up in shock!
      const walkProg = Math.max(0, Math.min(1, (t - 0.35) / 0.8));
      const easeOut = 1 - Math.pow(1 - walkProg, 3);
      const px = -40 + easeOut * (W / 2 + 40);
      const py = 626;
      const walkBob = walkProg < 1 ? Math.abs(Math.sin(t * 18)) * 6 : 0;

      const pSprite =
        walkProg < 1
          ? Math.floor(t * 10) % 2 === 0
            ? this.assets.get('playerRight')
            : this.assets.get('playerIdle')
          : t >= 1.25
          ? this.assets.get('playerUp')
          : this.assets.get('playerIdle');

      if (pSprite && t > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(px, py + 40, 26, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(pSprite, Math.round(px - 45), Math.round(py - 45 - walkBob), 90, 90);
      }

      // 4. Giant Drop Bear swoops in from canopy (0.95s -> 1.35s) and hovers menacingly!
      if (t > 0.92) {
        const diveProg = Math.min(1, (t - 0.92) / 0.4);
        const diveEase = 1 - Math.pow(1 - diveProg, 3);
        const hover = diveProg >= 1 ? Math.sin((t - 1.32) * 4.5) * 9 : 0;
        const bearY = -120 + diveEase * 270 + hover;
        const bearSize = 156;
        const backdrop = this.assets.get('backdrop');
        const bearImg = this.assets.get('bear');

        ctx.save();
        ctx.translate(W / 2, Math.round(bearY));
        if (backdrop) {
          ctx.globalAlpha = 0.85;
          ctx.drawImage(
            backdrop,
            -bearSize / 2,
            -bearSize / 2 + (Math.random() - 0.5) * 3,
            bearSize,
            bearSize
          );
          ctx.globalAlpha = 1;
        }
        if (bearImg) {
          ctx.drawImage(bearImg, -bearSize / 2, -bearSize / 2, bearSize, bearSize);
        }
        ctx.restore();
      }

      // 5. Title logo slams in at 1.32s!
      if (t >= 1.28) {
        const titleProg = Math.min(1, (t - 1.28) / 0.25);
        const scale = 1.45 - 0.45 * titleProg;
        const jitterX = t > 1.55 ? (Math.random() - 0.5) * 2.2 : 0;

        ctx.save();
        ctx.translate(W / 2 + jitterX, 286);
        ctx.scale(scale, scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = '34px "PressStart2P", monospace';
        ctx.fillStyle = '#000000';
        ctx.fillText('DROP BEAR', 4, -20 + 4);
        ctx.fillText('SCARE', 4, 24 + 4);

        ctx.fillStyle = '#ff3814';
        ctx.fillText('DROP BEAR', 0, -20);
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('SCARE', 0, 24);
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '11px "PressStart2P", monospace';
        ctx.fillStyle = '#b6e8a8';
        ctx.fillText('EDITION 2.0  •  AUSTRALIAN BUSH ARCADE', W / 2, 344);
      }

      // 6. Pulsing PRESS START arcade button (appears after intro slam)
      if (t >= 1.6) {
        const pulse = 0.5 + 0.5 * Math.sin((t - 1.6) * 5.2);
        const btnW = 310;
        const btnH = 58;
        const btnX = W / 2 - btnW / 2;
        const btnY = 434;

        ctx.save();
        ctx.fillStyle = '#ffd22b';
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + pulse * 0.22})`;
        ctx.fillRect(btnX + 4, btnY + 4, btnW - 8, btnH - 8);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(btnX, btnY, btnW, btnH);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px "PressStart2P", monospace';
        ctx.fillStyle = '#0a0f0a';
        ctx.fillText('PRESS TO START', W / 2, btnY + btnH / 2 + 1);

        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.font = '10px "PressStart2P", monospace';
        ctx.fillStyle = '#e7f5e4';
        ctx.fillText('KEY  •  TAP  •  CONTROLLER', W / 2, btnY + btnH + 24);
        ctx.restore();

        this.hitRegions.push({
          x: btnX,
          y: btnY,
          w: btnW,
          h: btnH,
          onClick: () => this._advanceFromIntro()
        });
      }

      // Credit footer
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#6db356';
      ctx.fillText('ORIGINAL GAME BY LEO KOLAS', W / 2, 696);

      this.effects.drawForeground(ctx);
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

    _getMaxStoryStars() {
      const nodes = global.DBS.WORLD_1 && Array.isArray(global.DBS.WORLD_1.nodes) ? global.DBS.WORLD_1.nodes : [];
      return (nodes.length || 11) * 3;
    }

    _getTotalStoryStars() {
      try {
        const raw = localStorage.getItem('dropbear_story_w1_v1');
        if (!raw) return 0;
        const data = JSON.parse(raw);
        let count = 0;
        const map = (data && data.stars) || {};
        const nodes = global.DBS.WORLD_1 && Array.isArray(global.DBS.WORLD_1.nodes) ? global.DBS.WORLD_1.nodes : null;
        if (nodes) {
          for (let i = 0; i < nodes.length; i++) {
            const arr = map[nodes[i].id];
            if (Array.isArray(arr)) {
              for (let s = 0; s < 3; s++) {
                if (arr[s]) count++;
              }
            }
          }
        } else {
          Object.values(map).forEach((arr) => {
            if (Array.isArray(arr)) count += arr.slice(0, 3).filter(Boolean).length;
          });
        }
        return count;
      } catch (e) {
        return 0;
      }
    }

    /**
     * Clean Visual-First Main Menu (576x720):
     *   1. HEADER  (y: 0..74)   : Iconic DROP BEAR SCARE title
     *   2. STORY   (y: 82..362) : Big uncluttered animated World 1 panorama + bold golden CTA
     *   3. ARCADE  (y: 382..652): 3 tabs + big live animated diorama preview + PLAY button
     *   4. FOOTER  (y: 668..698): Compact CONTROLS button
     */
    _drawModeMenu(ctx, W, H) {
      const arcadeModes = this.cfg.MODES.slice(0, 3);
      const activeArcade = arcadeModes[this.arcadeIndex] || arcadeModes[0];
      const storyFocused = this.menuSection === 'story';
      const pulse = 0.5 + 0.5 * Math.sin(this.appTime * 5.2);

      // Darkened original forest backdrop + sleek vignette
      this.drawStageBackground(ctx, 0, 1);
      const vig = ctx.createLinearGradient(0, 0, 0, H);
      vig.addColorStop(0, 'rgba(6, 14, 9, 0.84)');
      vig.addColorStop(0.5, 'rgba(7, 16, 10, 0.70)');
      vig.addColorStop(1, 'rgba(5, 11, 7, 0.90)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      this.effects.drawAmbient(ctx, this.cfg.STAGES[0]);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Header: Bold shaky retro title (y: 0..74)
      const shakeX = (Math.random() - 0.5) * 2;
      ctx.font = '26px "PressStart2P", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText('DROP BEAR SCARE', W / 2 + shakeX + 3, 42 + 3);
      ctx.fillStyle = '#ff3d1f';
      ctx.fillText('DROP BEAR SCARE', W / 2 + shakeX, 42);

      // ==================== HERO: STORY MODE (y: 82..362) ====================
      const cardX = 24;
      const cardW = W - 48; // 528px
      const stY = 82;
      const stH = 280; // ends y = 362

      if (storyFocused) {
        ctx.save();
        ctx.shadowColor = 'rgba(255, 210, 43, 0.38)';
        ctx.shadowBlur = 20;
        this._roundRectPath(ctx, cardX, stY, cardW, stH, 12);
        ctx.fillStyle = 'rgba(14, 38, 32, 0.96)';
        ctx.fill();
        ctx.restore();
      }

      this._roundRectPath(ctx, cardX, stY, cardW, stH, 12);
      const stGrad = ctx.createLinearGradient(cardX, stY, cardX, stY + stH);
      stGrad.addColorStop(0, 'rgba(13, 38, 44, 0.96)');
      stGrad.addColorStop(1, 'rgba(10, 26, 20, 0.97)');
      ctx.fillStyle = stGrad;
      ctx.fill();
      ctx.strokeStyle = storyFocused ? '#ffd22b' : '#3d7a66';
      ctx.lineWidth = storyFocused ? 3 : 2;
      ctx.stroke();

      // Big, uncluttered, aspect-correct World 1 Panorama Window!
      const panX = cardX + 12;
      const panY = stY + 12;
      const panW = cardW - 24; // 504px
      const panH = 194;

      ctx.save();
      this._roundRectPath(ctx, panX, panY, panW, panH, 9);
      ctx.clip();
      const mapThumb = this.assets.get('storyMapBg');
      if (mapThumb && mapThumb.naturalWidth > 0) {
        const srcW = mapThumb.naturalWidth;
        const srcH = Math.min(mapThumb.naturalHeight, Math.round(srcW * (panH / panW)));
        const maxDriftY = Math.max(0, mapThumb.naturalHeight - srcH);
        const srcY = Math.round(maxDriftY * (0.45 + 0.14 * Math.sin(this.appTime * 0.45)));
        ctx.drawImage(mapThumb, 0, srcY, srcW, srcH, panX, panY, panW, panH);
      } else {
        ctx.fillStyle = '#2d5c32';
        ctx.fillRect(panX, panY, panW, panH);
      }

      // Live animated sprites across the sunlit map panorama (Solo Golden Eagle soaring!)
      const isUp = Math.floor(this.appTime * 6) % 2 === 0;
      const eagleSpr = this.assets.get(isUp ? 'runEagle1' : 'runEagle2');
      if (eagleSpr) {
        const ex = panX + ((this.appTime * 68) % (panW + 120)) - 60;
        const ey = panY + 54 + Math.sin(this.appTime * 3.4) * 9;
        ctx.drawImage(eagleSpr, Math.round(ex - 32), Math.round(ey - 38), 64, 76);
      }
      const runnerSpr = this.assets.getAnimFrame('runnerRun', this.appTime, 10, 'playerRight');
      if (runnerSpr) {
        const rx = panX + 76 + Math.sin(this.appTime * 1.1) * 32;
        const ry = panY + panH - 64 + Math.abs(Math.sin(this.appTime * 5)) * -6;
        ctx.drawImage(runnerSpr, Math.round(rx), Math.round(ry), 42, 54);
      }
      const kingSpr = this.assets.get('runKingBear') || this.assets.get('bear');
      if (kingSpr) {
        const ky = panY + panH - 76 + Math.sin(this.appTime * 3) * 4;
        ctx.drawImage(kingSpr, panX + panW - 76, Math.round(ky), 60, 60);
      }

      // Compact Star Counter badge in top-right corner
      const totalStars = this._getTotalStoryStars();
      const maxStars = this._getMaxStoryStars();
      this._roundRectPath(ctx, panX + panW - 88, panY + 10, 78, 22, 6);
      ctx.fillStyle = 'rgba(10, 22, 18, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '8px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`★ ${totalStars}/${maxStars}`, panX + panW - 49, panY + 22);
      ctx.restore();

      this._roundRectPath(ctx, panX, panY, panW, panH, 9);
      ctx.strokeStyle = storyFocused ? '#ffd22b' : 'rgba(255, 210, 43, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Big Golden Hero Button (`▶ STORY MODE ◀`)
      const stBtnX = cardX + 16;
      const stBtnW = cardW - 32;
      const stBtnY = stY + 218;
      const stBtnH = 48;

      this._roundRectPath(ctx, stBtnX, stBtnY, stBtnW, stBtnH, 9);
      const btnGrad = ctx.createLinearGradient(stBtnX, stBtnY, stBtnX, stBtnY + stBtnH);
      if (storyFocused) {
        btnGrad.addColorStop(0, '#ffe45c');
        btnGrad.addColorStop(1, '#ff9c1a');
      } else {
        btnGrad.addColorStop(0, '#62e0ff');
        btnGrad.addColorStop(1, '#2ba8cc');
      }
      ctx.fillStyle = btnGrad;
      ctx.fill();

      // Animated shine sweep across hero button
      ctx.save();
      this._roundRectPath(ctx, stBtnX, stBtnY, stBtnW, stBtnH, 9);
      ctx.clip();
      const shineX = stBtnX - 80 + ((this.appTime * 200) % (stBtnW + 180));
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.14 + pulse * 0.14).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(shineX, stBtnY);
      ctx.lineTo(shineX + 44, stBtnY);
      ctx.lineTo(shineX + 18, stBtnY + stBtnH);
      ctx.lineTo(shineX - 26, stBtnY + stBtnH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      this._roundRectPath(ctx, stBtnX, stBtnY, stBtnW, stBtnH, 9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = storyFocused ? 2.5 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '14px "PressStart2P", monospace';
      ctx.fillStyle = '#0c1208';
      ctx.fillText(storyFocused ? '▶ STORY MODE ◀' : 'STORY MODE', W / 2, stBtnY + stBtnH / 2 + 1);

      this.hitRegions.push({
        x: cardX,
        y: stY,
        w: cardW,
        h: stH,
        onClick: () => this.launchStoryCampaign()
      });

      // ==================== ARCADE MODES + LIVE DIORAMA (y: 382..652) ====================
      const tabY = 382;
      const tabH = 34;
      const tabGap = 8;
      const tabW = Math.floor((cardW - tabGap * 2) / 3);

      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const m = arcadeModes[i];
        const tx = cardX + i * (tabW + tabGap);
        const isSelected = i === this.arcadeIndex;

        this._roundRectPath(ctx, tx, tabY, tabW, tabH, 8);
        ctx.fillStyle = isSelected && !storyFocused
          ? m.accent
          : isSelected
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(11, 21, 14, 0.88)';
        ctx.fill();
        ctx.strokeStyle = isSelected ? m.accent : '#2a452e';
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.stroke();

        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = isSelected && !storyFocused ? '#080e08' : '#cfe3d0';
        ctx.fillText(i === 1 ? 'OVERDRIVE' : m.name, tx + tabW / 2, tabY + tabH / 2 + 1);

        const idx = i;
        this.hitRegions.push({
          x: tx,
          y: tabY,
          w: tabW,
          h: tabH,
          onClick: () => this.selectModeByIndex(idx)
        });
      }

      // Clean Showcase Card: Big Live Animated Preview + Single PLAY Button (y: 424..652)
      const arcCardY = 424;
      const arcCardH = 228;

      this._roundRectPath(ctx, cardX, arcCardY, cardW, arcCardH, 12);
      ctx.fillStyle = 'rgba(8, 16, 11, 0.92)';
      ctx.fill();
      ctx.strokeStyle = !storyFocused ? activeArcade.accent : '#2c4730';
      ctx.lineWidth = !storyFocused ? 2.5 : 1.5;
      ctx.stroke();

      // Big Uncluttered Live Animated Diorama Preview!
      const prevX = cardX + 12;
      const prevY = arcCardY + 12;
      const prevW = cardW - 24; // 504px
      const prevH = 148;
      this._drawModePreviewScene(ctx, prevX, prevY, prevW, prevH, activeArcade);

      // Show Best Score pill tucked cleanly in corner only if player has a score
      const modeBest = this.getBestScore(activeArcade.id);
      if (modeBest > 0) {
        const bestLabel = `BEST ${modeBest}`;
        ctx.font = '7.5px "PressStart2P", monospace';
        const pillW = Math.ceil(ctx.measureText(bestLabel).width) + 18;
        this._roundRectPath(ctx, prevX + prevW - pillW - 8, prevY + 8, pillW, 20, 6);
        ctx.fillStyle = 'rgba(8, 16, 11, 0.80)';
        ctx.fill();
        ctx.fillStyle = activeArcade.accent;
        ctx.textAlign = 'center';
        ctx.fillText(bestLabel, prevX + prevW - pillW / 2 - 8, prevY + 19);
      }

      // Single Crisp Play Arcade Button
      const playW = cardW - 32;
      const playH = 44;
      const playX = cardX + 16;
      const playY = arcCardY + 172;

      this._roundRectPath(ctx, playX, playY, playW, playH, 9);
      ctx.fillStyle = !storyFocused ? activeArcade.accent : 'rgba(24, 44, 30, 0.94)';
      ctx.fill();
      ctx.strokeStyle = !storyFocused ? '#ffffff' : activeArcade.accent;
      ctx.lineWidth = !storyFocused ? 2 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '12px "PressStart2P", monospace';
      ctx.fillStyle = !storyFocused ? '#080e08' : activeArcade.accent;
      const arcLabel = activeArcade.id === 'overdrive' ? 'OVERDRIVE' : activeArcade.name;
      ctx.fillText(!storyFocused ? `▶ PLAY ${arcLabel} ◀` : `PLAY ${arcLabel}`, W / 2, playY + playH / 2 + 1);

      this.hitRegions.push({
        x: cardX,
        y: arcCardY,
        w: cardW,
        h: arcCardH,
        onClick: () => {
          this.selectModeByIndex(this.arcadeIndex);
          this.startNewGame();
        }
      });

      // ==================== CHARACTER SELECT BAR + CONTROLS BUTTON (y: 658..706) ====================
      const chars = global.DBS.CHARACTERS || [];
      const activeCharId = this.assets.getCharacterId ? this.assets.getCharacterId() : 'classic';
      const csX = cardX;
      const csY = 658;
      const csW = 406;
      const csH = 48;

      this._roundRectPath(ctx, csX, csY, csW, csH, 10);
      ctx.fillStyle = 'rgba(10, 20, 14, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#3c6343';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '7px "PressStart2P", monospace';
      ctx.fillStyle = '#9ec4a2';
      ctx.fillText('HERO', csX + 10, csY + csH / 2 + 1);

      const slotStartX = csX + 48;
      const slotGap = 6;
      const slotW = Math.floor((csW - 56 - slotGap * Math.max(0, chars.length - 1)) / Math.max(1, chars.length));
      const slotH = 36;
      const slotY = csY + 6;

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const sx = slotStartX + i * (slotW + slotGap);
        const isSel = ch.id === activeCharId;

        this._roundRectPath(ctx, sx, slotY, slotW, slotH, 7);
        ctx.fillStyle = isSel ? 'rgba(255, 210, 43, 0.20)' : 'rgba(22, 38, 27, 0.90)';
        ctx.fill();
        ctx.strokeStyle = isSel ? ch.accent : '#2f4d36';
        ctx.lineWidth = isSel ? 2.2 : 1.2;
        ctx.stroke();

        // Live character mini-portrait
        const prevSpr = this.assets.getRaw ? this.assets.getRaw(ch.previewKey) : null;
        if (prevSpr) {
          ctx.drawImage(prevSpr, sx + 5, slotY + 2, 20, 32);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '6.8px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? '#ffffff' : '#9fb8a2';
        ctx.fillText(ch.name, sx + 28, slotY + 14);

        ctx.font = '5.5px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? ch.accent : '#648269';
        ctx.fillText(isSel ? '★ ON' : 'PICK', sx + 28, slotY + 27);

        const chId = ch.id;
        this.hitRegions.push({
          x: sx,
          y: slotY,
          w: slotW,
          h: slotH,
          onClick: () => this.selectCharacter(chId)
        });
      }

      // Compact Controls Button on right (y: 663..701)
      const ctrlW = cardW - csW - 8;
      const ctrlH = 38;
      const ctrlX = csX + csW + 8;
      const ctrlY = 663;

      this._roundRectPath(ctx, ctrlX, ctrlY, ctrlW, ctrlH, 10);
      ctx.fillStyle = 'rgba(14, 26, 18, 0.90)';
      ctx.fill();
      ctx.strokeStyle = '#3f6642';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '6.8px "PressStart2P", monospace';
      ctx.fillStyle = '#cce3cc';
      ctx.fillText('CONTROLS [C]', ctrlX + ctrlW / 2, ctrlY + ctrlH / 2 + 1);

      this.hitRegions.push({
        x: ctrlX,
        y: ctrlY,
        w: ctrlW,
        h: ctrlH,
        onClick: () => this.setControlsModal(true)
      });
    }

    _drawLeftWrappedText(ctx, text, x, startY, maxWidth, lineHeight) {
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

    /**
     * Live mini animated diorama preview inside each mode card
     */
    _drawModePreviewScene(ctx, x, y, w, h, mode) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      const t = this.appTime;
      const bear = this.assets.get('bear');
      const backdrop = this.assets.get('backdrop');
      const pIdle = this.assets.get('playerIdle');
      const pRight = this.assets.get('playerRight');
      const pLeft = this.assets.get('playerLeft');

      if (mode.id === 'story') {
        // Mini Mario-Style World 1 Overworld Map Preview!
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, '#1f4529');
        grad.addColorStop(1, '#3b5c2d');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        const pts = [
          [x + 48, y + 84],
          [x + 128, y + 60],
          [x + 216, y + 74],
          [x + 306, y + 48],
          [x + 398, y + 64]
        ];
        ctx.strokeStyle = '#d6b67c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();

        for (let i = 0; i < pts.length; i++) {
          ctx.fillStyle = i === 0 ? '#ffd22b' : i === pts.length - 1 ? '#ff3824' : '#5cd6ff';
          ctx.beginPath();
          ctx.arc(pts[i][0], pts[i][1], i === pts.length - 1 ? 11 : 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#090e09';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Little player walking along the preview map path!
        const segFloat = (t * 0.65) % (pts.length - 1);
        const segIdx = Math.floor(segFloat);
        const frac = segFloat - segIdx;
        const wx = pts[segIdx][0] + (pts[segIdx + 1][0] - pts[segIdx][0]) * frac;
        const wy = pts[segIdx][1] + (pts[segIdx + 1][1] - pts[segIdx][1]) * frac;
        if (pIdle) {
          ctx.drawImage(pIdle, Math.round(wx - 16), Math.round(wy - 34), 32, 34);
        }

        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x + 8, y + 8, 178, 20);
        ctx.font = '8px "PressStart2P", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#5cd6ff';
        ctx.fillText('WORLD 1: 10 LEVELS', x + 14, y + 19);
      } else if (mode.id === 'bushrun') {
        // Side-scroller mini diorama using real side-view runner & hazard PNGs!
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, '#592852');
        grad.addColorStop(1, '#e8823c');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // Scrolling ground strip
        const gY = y + h - 22;
        ctx.fillStyle = '#47311a';
        ctx.fillRect(x, gY, w, 22);
        ctx.fillStyle = '#2e1d0d';
        ctx.fillRect(x, gY, w, 4);

        // Scrolling log obstacle
        const logX = x + w - ((t * 150) % (w + 90)) + 20;
        const logImg = this.assets.get('runObstacleLog');
        if (logImg) {
          ctx.drawImage(logImg, Math.round(logX), gY - 26, 36, 26);
        } else {
          ctx.fillStyle = '#6b3e22';
          ctx.fillRect(Math.round(logX), gY - 22, 26, 22);
        }

        // Real animated side-view runner jumping over log!
        const distToLog = Math.abs(logX - (x + 86));
        const jumpLift = distToLog < 68 ? Math.cos((distToLog / 68) * (Math.PI / 2)) * 46 : 0;
        const spr =
          jumpLift > 6
            ? this.assets.get('runPlayerJump') || this.assets.get('playerUp')
            : this.assets.getAnimFrame('runnerRun', t, 10, 'playerRight');
        if (spr) {
          ctx.drawImage(spr, x + 64, Math.round(gY - 50 - jumpLift), 48, 50);
        }

        // Real side-view swooping drop bear
        const flyX = x + w - ((t * 180 + 210) % (w + 120)) + 30;
        const flyBear = this.assets.getAnimFrame('runnerFlyBear', t, 8, 'bear');
        if (flyBear) {
          ctx.drawImage(flyBear, Math.round(flyX - 30), Math.round(y + 20 + Math.sin(t * 6) * 6), 60, 40);
        }
      } else {
        // Vertical bush diorama (aspect-correct cover-crop so trees never squash!)
        const bg = this.assets.get('bgDay');
        if (bg && bg.naturalWidth > 0) {
          if (mode.id === 'overdrive') {
            ctx.filter = 'sepia(0.32) hue-rotate(-20deg) saturate(1.4) brightness(0.75)';
          }
          const srcW = bg.naturalWidth;
          const srcH = Math.min(bg.naturalHeight, Math.round(srcW * (h / w)));
          const srcY = Math.round((bg.naturalHeight - srcH) * 0.72);
          ctx.drawImage(bg, 0, srcY, srcW, srcH, x, y, w, h);
          ctx.filter = 'none';
        }

        // Falling drop bear preview
        const dropY = y - 24 + ((t * 96) % (h + 52));
        const bearX = x + w * 0.34;
        if (backdrop) {
          ctx.globalAlpha = 0.8;
          ctx.drawImage(backdrop, bearX - 28, dropY - 28, 56, 56);
          ctx.globalAlpha = 1;
        }
        if (bear) {
          ctx.drawImage(bear, bearX - 28, dropY - 28, 56, 56);
        }

        // Player dodging below
        const px = x + w * 0.58 + Math.sin(t * 3.2) * 58;
        const movingRight = Math.cos(t * 3.2) > 0;
        const pSpr = movingRight ? pRight : pLeft;
        if (pSpr) {
          ctx.drawImage(pSpr, Math.round(px - 26), y + h - 56, 52, 52);
        }
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.restore();
    }

    _drawHeroPickerRow(ctx, x, y, w, h) {
      const chars = global.DBS.CHARACTERS || [];
      if (chars.length < 2) return;
      const activeId = this.assets && this.assets.getCharacterId ? this.assets.getCharacterId() : 'classic';

      ctx.save();
      this._roundRectPath(ctx, x, y, w, h, 9);
      ctx.fillStyle = 'rgba(10, 20, 14, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#3c6343';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '7.5px "PressStart2P", monospace';
      ctx.fillStyle = '#9ec4a2';
      ctx.fillText('HERO', x + 10, y + h / 2 + 1);

      const startX = x + 48;
      const gap = 6;
      const slotW = Math.floor((w - 56 - gap * Math.max(0, chars.length - 1)) / chars.length);
      const slotH = h - 10;
      const slotY = y + 5;

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const sx = startX + i * (slotW + gap);
        const isSel = ch.id === activeId;

        this._roundRectPath(ctx, sx, slotY, slotW, slotH, 6);
        ctx.fillStyle = isSel ? 'rgba(255, 210, 43, 0.22)' : 'rgba(22, 38, 27, 0.90)';
        ctx.fill();
        ctx.strokeStyle = isSel ? ch.accent : '#2f4d36';
        ctx.lineWidth = isSel ? 2.2 : 1.2;
        ctx.stroke();

        const prevSpr = this.assets.getRaw ? this.assets.getRaw(ch.previewKey) : null;
        if (prevSpr) {
          ctx.drawImage(prevSpr, sx + 5, slotY + 2, 18, slotH - 4);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '6.8px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? '#ffffff' : '#9fb8a2';
        ctx.fillText(ch.name, sx + 26, slotY + slotH * 0.38);

        ctx.font = '5.5px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? ch.accent : '#648269';
        ctx.fillText(isSel ? '★ ON' : 'PICK', sx + 26, slotY + slotH * 0.74);

        const chId = ch.id;
        this.hitRegions.push({
          x: sx,
          y: slotY,
          w: slotW,
          h: slotH,
          onClick: () => this.selectCharacter(chId)
        });
      }
      ctx.restore();
    }

    _drawPausedOverlay(ctx, W, H) {
      const mode = this.getModeConfig();
      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 8, 0.8)';
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '32px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText('PAUSED', W / 2, 206);

      this._drawMenuButton(ctx, W / 2 - 135, 260, 270, 46, '#42e66a', 'RESUME', () => {
        this._togglePause();
      });

      this._drawMenuButton(ctx, W / 2 - 135, 318, 270, 46, '#ffd22b', 'CONTROLS [C]', () => {
        this.setControlsModal(true);
      });

      this._drawMenuButton(ctx, W / 2 - 135, 376, 270, 46, '#ff4b2b', 'MAIN MENU', () => {
        this.returnToMenu();
      });

      // Live Character Select right inside Pause for Bush Run, Overdrive & Story Mode!
      if (mode && mode.id !== 'classic') {
        this._drawHeroPickerRow(ctx, W / 2 - 205, 442, 410, 46);
      }

      ctx.font = '9px "PressStart2P", monospace';
      ctx.fillStyle = '#c2d4c2';
      ctx.fillText('PRESS [P] / [ENTER] TO RESUME', W / 2, 520);
      ctx.restore();
    }

    retryStoryFromCheckpoint() {
      if (!this.activeController || typeof this.activeController.retryFromCheckpoint !== 'function') {
        this.startNewGame();
        return;
      }
      this.effects.reset();
      this.audio.duckMusic(false);
      this.state = STATE.GAME;
      this.activeController.retryFromCheckpoint();
      this._syncExternalHud();
    }

    retryStoryStageStart() {
      if (!this.activeController || typeof this.activeController.retryFromStageStart !== 'function') {
        this.startNewGame();
        return;
      }
      this.effects.reset();
      this.audio.duckMusic(false);
      this.state = STATE.GAME;
      this.activeController.retryFromStageStart();
      this._syncExternalHud();
    }

    returnToStoryMap() {
      if (!this.activeController || typeof this.activeController.returnToWorldMap !== 'function') {
        this.returnToMenu();
        return;
      }
      this.effects.reset();
      this.audio.duckMusic(false);
      this.state = STATE.GAME;
      this.activeController.returnToWorldMap();
      this._syncExternalHud();
    }

    _drawGameOver(ctx, W, H) {
      const mode = this.getModeConfig();
      const stage = this.activeController.getCurrentStage();
      const scoreVal = this.activeController.getDisplayScore();

      this.activeController.renderWorld(ctx, true);

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fillRect(0, 0, W, H);

      // Iconic original bright green translucent Game Over box in Classic; sleek dark arcade box in new modes
      ctx.fillStyle =
        mode.id === 'classic' ? 'rgba(0, 235, 45, 0.8)' : 'rgba(9, 18, 12, 0.9)';
      ctx.fillRect(0, 154, W, 386);

      ctx.fillStyle = mode.id === 'classic' ? '#09380c' : mode.accent;
      ctx.fillRect(0, 154, W, 4);
      ctx.fillRect(0, 536, W, 4);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '13px "PressStart2P", monospace';
      ctx.fillStyle = mode.id === 'classic' ? '#000000' : '#b8f2b0';
      ctx.fillText('PHEW! YOU DESERVE SOME FOOD', W / 2, 188);

      const jitter = (Math.random() - 0.5) * 2.5;
      ctx.font = '44px "PressStart2P", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText('GAME OVER', W / 2 + jitter + 3, 246 + 3);
      ctx.fillStyle = '#ff2914';
      ctx.fillText('GAME OVER', W / 2 + jitter, 246);

      ctx.font = '26px "PressStart2P", monospace';
      ctx.fillStyle = mode.id === 'classic' ? '#ff2914' : '#ffd22b';
      ctx.fillText(`SCORE: ${scoreVal}`, W / 2, 306);

      ctx.font = '11px "PressStart2P", monospace';
      if (this.beatWorldRecordThisRun) {
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('NEW WORLD RECORD!! (201+)', W / 2, 342);
      } else if (this.newBestThisRun) {
        ctx.fillStyle = mode.id === 'classic' ? '#000000' : '#42e66a';
        ctx.fillText(`NEW ${mode.name} BEST!`, W / 2, 342);
      } else {
        ctx.fillStyle = mode.id === 'classic' ? '#102610' : '#d5e2d5';
        ctx.fillText(`${mode.name} BEST: ${this.getBestScore(mode.id)}  •  ${stage.name}`, W / 2, 342);
      }

      const isStoryStage =
        this.activeController &&
        typeof this.activeController.hasActiveStage === 'function' &&
        this.activeController.hasActiveStage();

      if (isStoryStage && this.activeController.canRetryFromCheckpoint()) {
        const cpLabel = this.activeController.getCheckpointLabel();
        this._drawMenuButton(ctx, W / 2 - 175, 360, 350, 44, '#42e66a', cpLabel, () => {
          this.retryStoryFromCheckpoint();
        });
        this._drawMenuButton(ctx, W / 2 - 175, 412, 350, 40, '#ffd22b', 'RESTART STAGE', () => {
          this.retryStoryStageStart();
        });
        this._drawMenuButton(ctx, W / 2 - 175, 460, 350, 40, '#ffffff', 'WORLD 1 MAP [ESC]', () => {
          this.returnToStoryMap();
        });
        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#a8baa8';
        ctx.fillText('ENTER = CHECKPOINT   •   ESC = WORLD MAP', W / 2, 518);
      } else if (isStoryStage) {
        this._drawMenuButton(ctx, W / 2 - 165, 376, 330, 48, '#ffd22b', 'RETRY STAGE [ENTER]', () => {
          this.retryStoryStageStart();
        });
        this._drawMenuButton(ctx, W / 2 - 165, 438, 330, 48, '#ffffff', 'WORLD 1 MAP [ESC]', () => {
          this.returnToStoryMap();
        });
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = '#a8baa8';
        ctx.fillText('ENTER / SPACE = RETRY   •   ESC = WORLD MAP', W / 2, 512);
      } else if (mode.id !== 'classic') {
        // Bush Run & Overdrive Game Over: include 1-click HERO switcher right above Play Again!
        this._drawHeroPickerRow(ctx, W / 2 - 205, 356, 410, 44);

        this._drawMenuButton(ctx, W / 2 - 155, 408, 310, 44, '#ffd22b', 'PLAY AGAIN [2]', () => {
          this.startNewGame();
        });

        this._drawMenuButton(ctx, W / 2 - 155, 460, 310, 42, '#ffffff', 'MODE SELECT [1]', () => {
          this.returnToMenu();
        });

        ctx.font = '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#a8baa8';
        ctx.fillText('ENTER / SPACE = RETRY   •   1 = MODES', W / 2, 518);
      } else {
        this._drawMenuButton(ctx, W / 2 - 155, 376, 310, 48, '#ffd22b', 'PLAY AGAIN [2]', () => {
          this.startNewGame();
        });

        this._drawMenuButton(ctx, W / 2 - 155, 438, 310, 48, '#ffffff', 'MODE SELECT [1]', () => {
          this.returnToMenu();
        });

        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = mode.id === 'classic' ? '#082008' : '#a8baa8';
        ctx.fillText('ENTER / SPACE / A = RETRY   •   1 / B = MODES', W / 2, 512);
      }
      ctx.restore();
    }

    _drawMenuButton(ctx, x, y, w, h, bgColor, label, onClick) {
      ctx.save();
      ctx.fillStyle = bgColor;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#090e09';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      ctx.font = '13px "PressStart2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090e09';
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
      ctx.restore();

      this.hitRegions.push({ x, y, w, h, onClick });
    }

    _drawWrappedText(ctx, text, centerX, startY, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      let y = startY;
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, centerX, y);
          line = words[i];
          y += lineHeight;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, centerX, y);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;

    const uiRefs = {
      padBadge: document.getElementById('hudPadBadge'),
      btnUtilityToggle: document.getElementById('btnUtilityToggle'),
      utilityDrawer: document.getElementById('utilityDrawer'),
      btnMute: document.getElementById('btnMute'),
      btnPause: document.getElementById('btnPause'),
      btnControls: document.getElementById('btnControls'),
      btnControlsClose: document.getElementById('btnControlsClose'),
      controlsModal: document.getElementById('controlsModal'),
      btnTouchToggle: document.getElementById('btnTouchToggle'),
      touchDeck: document.getElementById('touchDeck'),
      touchVertical: document.getElementById('touchVertical'),
      touchRunner: document.getElementById('touchRunner'),
      touchPlatformer: document.getElementById('touchPlatformer'),
      btnLeft: document.getElementById('touchLeft'),
      btnRight: document.getElementById('touchRight'),
      btnSummon: document.getElementById('touchSummon'),
      btnDuck: document.getElementById('touchDuck'),
      btnJump: document.getElementById('touchJump'),
      btnPlatLeft: document.getElementById('touchPlatLeft'),
      btnPlatRight: document.getElementById('touchPlatRight'),
      btnPlatDuck: document.getElementById('touchPlatDuck'),
      btnPlatJump: document.getElementById('touchPlatJump')
    };

    const game = new DropBearGame(canvas, uiRefs);
    global.DBS.instance = game;
    game.init();
  });
})(window);
