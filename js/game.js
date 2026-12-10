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
      this.ctx =
        canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
        canvas.getContext('2d', { alpha: false }) ||
        canvas.getContext('2d');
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
      this.introStepCount = 0;
      this.introEyesTriggered = false;
      this.introSwoopTriggered = false;
      this.introReadyTriggered = false;
      this.utilityOpen = false;
      this.controlsOpen = false;
      this.settingsOpen = false;
      this.bushShopOpen = false;
      this.rotateOverlayOpen = false;
      this.portraitBypass = false;
      this.touchRailsVisible = false;
      this.pausedByControls = false;
      this.controlsMethod = 'keyboard';
      this.controlsModeTab = 'story';

      this.newBestThisRun = false;
      this.beatWorldRecordThisRun = false;

      this.saveData = this._loadSave();
      this.controlsMethod = this._resolveInitialControlMethod();
      this.hitRegions = [];
      this._lastFrameTs = 0;
      this._boundLoop = (ts) => this._loop(ts);
      this._rollingFrameMs = 16.6;
      this._lowFpsFrames = 0;
      this._highFpsFrames = 0;
      this._cachedMenuVig = null;
      this._cachedIntroVig = null;

      if (global.DBS.PERF) global.DBS.PERF.applyBodyClass();

      this._menuClickGuardUntil = 0;
      this._bindCanvasClicks();
      this._bindUiButtons();
      this._bindVisibilityLifecycle();
    }

    _bindVisibilityLifecycle() {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.state === STATE.GAME) {
            this.state = STATE.PAUSED;
            this.pausedByControls = false;
            this.audio.duckMusic(true);
            this._syncExternalHud();
          }
          if (this.audio && this.audio.tracks) {
            Object.values(this.audio.tracks).forEach((t) => {
              try {
                if (!t.paused) {
                  t._resumeOnVisible = true;
                  t.pause();
                }
              } catch (e) {}
            });
          }
        } else {
          this._lastFrameTs = performance.now();
          if (this.audio && !this.audio.musicMuted && this.audio.tracks) {
            Object.values(this.audio.tracks).forEach((t) => {
              if (t._resumeOnVisible) {
                t._resumeOnVisible = false;
                try {
                  const p = t.play();
                  if (p && typeof p.catch === 'function') p.catch(() => {});
                } catch (e) {}
              }
            });
          }
        }
      });
    }

    init() {
      this._syncCanvasViewport();
      this._updateControllerBadge();
      // Start the render loop immediately in STATE.LOADING so mobile NEVER shows a blank black screen on boot!
      this.state = STATE.LOADING;
      this._drawLoading(this.ctx, this.cfg.WIDTH, this.cfg.HEIGHT);
      this._lastFrameTs = 0;
      requestAnimationFrame(this._boundLoop);

      this.assets.loadAll().then(() => {
        this.state = STATE.INTRO;
        this.introTime = 0;
        this.introSlamTriggered = false;
        this.introStepCount = 0;
        this.introEyesTriggered = false;
        this.introSwoopTriggered = false;
        this.introReadyTriggered = false;
        // Start opening startup splash music right away (with seamless browser autoplay fallback)
        if (typeof this.audio.tryAutoplay === 'function') {
          this.audio.tryAutoplay('main');
        }
        this._syncExternalHud();
      });
    }

    getModeConfig() {
      return this.cfg.MODES[this.modeIndex];
    }

    getBestScore(modeId) {
      return (this.saveData.best && this.saveData.best[modeId]) || 0;
    }

    _resolveInitialControlMethod() {
      if (this.saveData && ['keyboard', 'touch', 'ps5'].includes(this.saveData.controlMethod)) {
        return this.saveData.controlMethod;
      }
      const isTouch =
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
        window.innerWidth <= 820;
      return isTouch ? 'touch' : 'keyboard';
    }

    _loadSave() {
      try {
        const raw = localStorage.getItem(this.cfg.STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return {
              best: parsed.best || {},
              totalCoins: Math.max(0, Number(parsed.totalCoins) || 0),
              touchVisible: parsed.touchVisible,
              controlMethod: parsed.controlMethod,
              adminUnlockAll: !!parsed.adminUnlockAll
            };
          }
        }
      } catch (e) {}
      return { best: {}, totalCoins: 0, adminUnlockAll: false };
    }

    _saveProgress() {
      try {
        localStorage.setItem(this.cfg.STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (e) {}
    }

    _bindCanvasClicks() {
      this.canvas.addEventListener('click', (e) => {
        if (this.utilityOpen) {
          this.setUtilityDrawer(false);
          return;
        }
        if (this.controlsOpen || this.settingsOpen || this.bushShopOpen || this.rotateOverlayOpen) return;
        if (performance.now() < (this._menuClickGuardUntil || 0)) return;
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

      // Smooth Virtual Analog Joystick
      if (ui.touchJoystick) {
        this.input.bindTouchJoystick(ui.touchJoystick, ui.touchJoystickKnob);
      }

      // Handheld Shoulder & Mode Action Buttons (Full Control Parity!)
      if (ui.touchShoulderPause) this.input.bindTouchButton(ui.touchShoulderPause, 'pause');
      if (ui.touchShoulderBack) this.input.bindTouchButton(ui.touchShoulderBack, 'back');
      if (ui.touchAct) this.input.bindTouchButton(ui.touchAct, 'confirm');
      if (ui.btnPlatJump) this.input.bindTouchButton(ui.btnPlatJump, 'jump');
      if (ui.btnPlatDuck) this.input.bindTouchButton(ui.btnPlatDuck, 'duck');
      if (ui.btnPlatDash) this.input.bindTouchButton(ui.btnPlatDash, 'dash');
      // Bush Run Arrow Keys (left) + Action Buttons (right)
      if (ui.touchRunArrowUp) this.input.bindTouchButton(ui.touchRunArrowUp, 'jump');
      if (ui.touchRunArrowDown) this.input.bindTouchButton(ui.touchRunArrowDown, 'duck');
      if (ui.touchRunArrowRight) this.input.bindTouchButton(ui.touchRunArrowRight, 'dash');
      if (ui.touchRunArrowLeft) this.input.bindTouchButton(ui.touchRunArrowLeft, 'left');
      if (ui.touchRunJump) this.input.bindTouchButton(ui.touchRunJump, 'jump');
      if (ui.touchRunDash) this.input.bindTouchButton(ui.touchRunDash, 'dash');
      if (ui.touchRunSlide) this.input.bindTouchButton(ui.touchRunSlide, 'duck');
      if (ui.touchVertDash) this.input.bindTouchButton(ui.touchVertDash, 'dash');
      if (ui.btnSummon) this.input.bindTouchButton(ui.btnSummon, 'summon');

      // Mobile Fullscreen + Landscape Orientation Lock Buttons
      if (ui.btnLockLandscape) {
        ui.btnLockLandscape.addEventListener('click', () => {
          ui.btnLockLandscape.blur();
          this.audio.unlock();
          this._requestLandscapeFullscreen(true);
        });
      }
      if (ui.btnPortraitContinue) {
        ui.btnPortraitContinue.addEventListener('click', () => {
          ui.btnPortraitContinue.blur();
          this.audio.unlock();
          this.portraitBypass = true;
          this._syncOrientationOverlay();
        });
      }
      if (ui.btnMobileFullscreen) {
        ui.btnMobileFullscreen.addEventListener('click', () => {
          ui.btnMobileFullscreen.blur();
          this.audio.unlock();
          this._toggleLandscapeFullscreen();
        });
      }

      window.addEventListener('resize', () => {
        this._syncCanvasViewport();
        this._syncOrientationOverlay();
      });
      window.addEventListener('orientationchange', () => {
        setTimeout(() => {
          this._syncCanvasViewport();
          this._syncOrientationOverlay();
        }, 120);
      });
      document.addEventListener('fullscreenchange', () => {
        this._syncFullscreenBtnLabel();
        this._syncCanvasViewport();
      });

      // Floating fixed corner utility drawer (on Phone UI during gameplay, ☰ directly pauses the game!)
      if (ui.btnUtilityToggle && ui.utilityDrawer) {
        ui.btnUtilityToggle.addEventListener('click', (e) => {
          e.stopPropagation();
          ui.btnUtilityToggle.blur();
          this.audio.unlock();
          if (this._isPhoneDevice()) {
            if (this.state === STATE.GAME || this.state === STATE.PAUSED) {
              this._togglePause();
            }
            return;
          }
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
          this.audio.toggleMute();
          this._syncAudioUi();
        });
      }

      if (ui.btnPause) {
        ui.btnPause.addEventListener('click', () => {
          ui.btnPause.blur();
          this.audio.unlock();
          if (this.state === STATE.PAUSED && this.pausedByControls) {
            // Convert auto-pause (from utility drawer) directly into full Pause menu with zero flicker
            this.pausedByControls = false;
            this.setUtilityDrawer(false);
            this.audio.playTone('ui');
            this._syncExternalHud();
          } else {
            this.setUtilityDrawer(false);
            this._togglePause();
          }
        });
      }

      if (ui.btnControls) {
        ui.btnControls.addEventListener('click', () => {
          ui.btnControls.blur();
          this.audio.unlock();
          this.toggleControlsModal();
          if (this.utilityOpen) this.setUtilityDrawer(false);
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
        const methodBtns = ui.controlsModal.querySelectorAll('[data-ctrl-method]');
        for (let i = 0; i < methodBtns.length; i++) {
          methodBtns[i].addEventListener('click', () => {
            methodBtns[i].blur();
            this._selectControlMethod(methodBtns[i].getAttribute('data-ctrl-method'), true);
            this.audio.playTone('ui');
          });
        }
        const modeTabs = ui.controlsModal.querySelectorAll('[data-ctrl-mode]');
        for (let i = 0; i < modeTabs.length; i++) {
          modeTabs[i].addEventListener('click', () => {
            modeTabs[i].blur();
            this._selectControlsMode(modeTabs[i].getAttribute('data-ctrl-mode'));
            this.audio.playTone('ui');
          });
        }
      }

      // Settings Icon Triggers (Top-Right FAB + Utility Drawer)
      const openSettingsHandler = (btn) => {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          btn.blur();
          this.audio.unlock();
          this.toggleSettingsModal();
          if (this.utilityOpen) this.setUtilityDrawer(false);
        });
      };
      openSettingsHandler(ui.btnSettingsFab);
      openSettingsHandler(ui.btnSettings);

      if (ui.btnSettingsClose) {
        ui.btnSettingsClose.addEventListener('click', () => {
          ui.btnSettingsClose.blur();
          this.setSettingsModal(false);
        });
      }

      if (ui.settingsModal) {
        ui.settingsModal.addEventListener('click', (e) => {
          if (e.target === ui.settingsModal) {
            this.setSettingsModal(false);
          }
        });
      }

      if (ui.btnBushShopClose) {
        ui.btnBushShopClose.addEventListener('click', () => {
          ui.btnBushShopClose.blur();
          this.setBushShopModal(false);
        });
      }

      if (ui.bushShopModal) {
        ui.bushShopModal.addEventListener('click', (e) => {
          if (e.target === ui.bushShopModal) {
            this.setBushShopModal(false);
          }
        });
      }

      if (ui.btnToggleMusic) {
        ui.btnToggleMusic.addEventListener('click', () => {
          ui.btnToggleMusic.blur();
          this.audio.unlock();
          this.audio.toggleMusicMute();
          this._syncAudioUi();
          this.audio.playTone('ui');
        });
      }

      if (ui.btnToggleSfx) {
        ui.btnToggleSfx.addEventListener('click', () => {
          ui.btnToggleSfx.blur();
          this.audio.unlock();
          this.audio.toggleSfxMute();
          this._syncAudioUi();
          this.audio.playTone('ui');
        });
      }

      if (ui.btnToggleGraphics) {
        ui.btnToggleGraphics.addEventListener('click', () => {
          ui.btnToggleGraphics.blur();
          this.audio.unlock();
          if (global.DBS.PERF) {
            global.DBS.PERF.cycleMode();
          }
          this._syncAudioUi();
          this.audio.playTone('ui');
        });
      }

      if (ui.codeForm && ui.codeInput) {
        ui.codeForm.addEventListener('submit', (e) => {
          e.preventDefault();
          this.audio.unlock();
          this._applySecretCode(ui.codeInput.value);
        });
      }

      if (ui.btnResetProgress) {
        ui.btnResetProgress.addEventListener('click', () => {
          ui.btnResetProgress.blur();
          this._setResetConfirmState(true);
          this.audio.playTone('ui');
        });
      }
      if (ui.btnResetCancel) {
        ui.btnResetCancel.addEventListener('click', () => {
          ui.btnResetCancel.blur();
          this._setResetConfirmState(false);
          this.audio.playTone('ui');
        });
      }
      if (ui.btnResetConfirm) {
        ui.btnResetConfirm.addEventListener('click', () => {
          ui.btnResetConfirm.blur();
          this.resetAllProgress();
        });
      }

      if (ui.btnTouchToggle && ui.touchRailLeft && ui.touchRailRight) {
        const isTouchDevice =
          'ontouchstart' in window ||
          (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
          window.innerWidth <= 820;

        const initialVisible =
          typeof this.saveData.touchVisible === 'boolean'
            ? this.saveData.touchVisible
            : isTouchDevice;

        this._applyTouchVisibility(initialVisible, false);
        ui.btnTouchToggle.addEventListener('click', () => {
          ui.btnTouchToggle.blur();
          this._applyTouchVisibility(!this.touchRailsVisible, true);
          if (this.controlsOpen) this._renderControlsBindings();
        });
      }

      this._syncOrientationOverlay();
      this._syncFullscreenBtnLabel();
      this._syncAudioUi();
    }

    _isTouchScreen() {
      return (
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
      );
    }

    _isPhoneDevice() {
      if (!this._isTouchScreen()) return false;
      const minDim = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
      return minDim <= 520;
    }

    _isMobileTouchScreen() {
      if (!this._isTouchScreen()) return false;
      const minDim = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
      return minDim <= 760;
    }

    /**
     * Dynamic Widescreen Logical Viewport for Landscape iPhones & Tablets!
     * Expands logical canvas width (576..1344 x 720) to match landscape aspect ratios
     * so menus, Story World Map, Story levels, and Bush Run fill the screen with ZERO stretching!
     * Classic & Overdrive stay at authentic 576x720 so Classic Mode gameplay is never altered.
     */
    _syncCanvasViewport() {
      const isPhone = this._isPhoneDevice();
      if (document.body && document.body.classList) {
        document.body.classList.toggle('is-phone-ui', isPhone);
      }

      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      const isTouchLandscape = this._isTouchScreen() && vw > vh && vw >= 560;
      const mode = this.getModeConfig();
      const isVerticalArcade =
        (this.state === STATE.GAME || this.state === STATE.PAUSED || this.state === STATE.OVER) &&
        mode &&
        (mode.id === 'classic' || mode.id === 'overdrive');

      let targetW = 576;
      if (isTouchLandscape && !isVerticalArcade) {
        const stageEl = this.canvas && this.canvas.parentElement;
        const rect = stageEl && stageEl.getBoundingClientRect ? stageEl.getBoundingClientRect() : null;
        const availW = Math.max(320, (rect && rect.width > 100 ? rect.width : vw) - 8);
        const availH = Math.max(240, (rect && rect.height > 100 ? rect.height : vh) - 8);
        const aspect = availW / availH;
        // Balanced widescreen width (576..1180 on phone so UI stays crisp & big; up to 1280 on tablets!)
        const maxWideW = isPhone ? 1160 : 1280;
        targetW = Math.max(576, Math.min(maxWideW, Math.round((this.cfg.HEIGHT * aspect) / 2) * 2));
      }

      const changed = this.cfg.WIDTH !== targetW || this.canvas.width !== targetW;
      if (changed) {
        this.cfg.WIDTH = targetW;
        this.canvas.width = targetW;
        this.canvas.height = this.cfg.HEIGHT;
        this._cachedMenuVig = null;
        if (this.activeController && typeof this.activeController.onViewportResize === 'function') {
          this.activeController.onViewportResize();
        }
      }
      if (this.canvas && this.canvas.style) {
        this.canvas.style.aspectRatio = `${this.cfg.WIDTH} / ${this.cfg.HEIGHT}`;
      }
      if (this.ui && this.ui.cabinetShell) {
        this.ui.cabinetShell.classList.toggle('is-widescreen', this.cfg.WIDTH > 640);
      }
    }

    _syncOrientationOverlay() {
      const ui = this.ui;
      if (!ui.rotateOverlay) return;
      const mode = this.getModeConfig();
      // Landscape lock applies ONLY to Story Mode on mobile phones!
      const inStoryMode =
        mode &&
        mode.id === 'story' &&
        (this.state === STATE.GAME || this.state === STATE.PAUSED || this.state === STATE.OVER);
      const isPortrait = (window.innerHeight || 0) > (window.innerWidth || 0);
      const shouldPrompt = inStoryMode && this._isMobileTouchScreen() && isPortrait && !this.portraitBypass;
      if (!isPortrait || !inStoryMode) {
        this.portraitBypass = false;
      }
      this.rotateOverlayOpen = shouldPrompt;
      ui.rotateOverlay.classList.toggle('is-hidden', !shouldPrompt);
      this._syncModalPauseState();
    }

    _syncFullscreenBtnLabel() {
      const btn = this.ui && this.ui.btnMobileFullscreen;
      if (!btn) return;
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      btn.textContent = isFs ? '✕' : '⛶';
      btn.setAttribute('aria-label', isFs ? 'Exit Fullscreen' : 'Enter Fullscreen');
    }

    _requestLandscapeFullscreen(hideOverlayIfSupported) {
      const docEl = document.documentElement;
      const req =
        (docEl && docEl.requestFullscreen && docEl.requestFullscreen.bind(docEl)) ||
        (docEl && docEl.webkitRequestFullscreen && docEl.webkitRequestFullscreen.bind(docEl));
      const lockLandscape = () => {
        try {
          if (window.screen && window.screen.orientation && typeof window.screen.orientation.lock === 'function') {
            window.screen.orientation.lock('landscape').catch(() => {});
          }
        } catch (e) {}
      };
      try {
        if (req) {
          const p = req();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              lockLandscape();
              this._syncFullscreenBtnLabel();
              setTimeout(() => this._syncOrientationOverlay(), 150);
            }).catch(() => {
              lockLandscape();
            });
            return;
          }
        }
      } catch (e) {}
      lockLandscape();
      if (hideOverlayIfSupported) {
        setTimeout(() => this._syncOrientationOverlay(), 150);
      }
    }

    _toggleLandscapeFullscreen() {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (isFs) {
        try {
          if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (e) {}
      } else {
        this._requestLandscapeFullscreen(false);
      }
    }

    _syncTouchOverlayState() {
      const ui = this.ui;
      const mode = this.getModeConfig();
      const hideForGamepad = !!(this.input && this.input.gamepadConnected);
      const anyUiOpen = !!(
        this.utilityOpen ||
        this.controlsOpen ||
        this.settingsOpen ||
        this.bushShopOpen ||
        this.rotateOverlayOpen
      );
      const controllerAllowsTouch =
        !this.activeController ||
        typeof this.activeController.shouldShowTouchControls !== 'function' ||
        this.activeController.shouldShowTouchControls();
      const hideForMenu = this.state !== STATE.GAME || !controllerAllowsTouch || anyUiOpen;
      const touchControlsLive = this.touchRailsVisible && !hideForGamepad && !hideForMenu;

      // Sync direct screen touch gesture mode for Classic / Overdrive ('vertical') & Bush Run ('runner')!
      if (this.input && typeof this.input.setTouchGestureMode === 'function') {
        let gestureMode = 'none';
        if (this.state === STATE.GAME && !anyUiOpen && mode) {
          if (mode.id === 'classic' || mode.id === 'overdrive') gestureMode = 'vertical';
          else if (mode.id === 'bushrun') gestureMode = 'runner';
        }
        this.input.setTouchGestureMode(gestureMode);
      }

      if (!touchControlsLive && (!this.input || this.input._touchGestureMode === 'none')) {
        if (this.input && typeof this.input.clearTouch === 'function') {
          this.input.clearTouch();
        }
      }
      if (ui.touchRailLeft) {
        ui.touchRailLeft.classList.toggle('is-hidden', !this.touchRailsVisible);
        ui.touchRailLeft.classList.toggle('is-gamepad-hidden', hideForGamepad);
        ui.touchRailLeft.classList.toggle('is-menu-hidden', hideForMenu);
      }
      if (ui.touchRailRight) {
        ui.touchRailRight.classList.toggle('is-hidden', !this.touchRailsVisible);
        ui.touchRailRight.classList.toggle('is-gamepad-hidden', hideForGamepad);
        ui.touchRailRight.classList.toggle('is-menu-hidden', hideForMenu);
      }
      if (ui.cabinetShell) {
        ui.cabinetShell.classList.toggle('has-touch-rails', this.touchRailsVisible);
        ui.cabinetShell.classList.toggle('is-touch-live', touchControlsLive);
      }
      // Phone UI: show top-right ☰ Pause button ONLY during active gameplay (Story stages + Classic/Overdrive/Bush Run!)
      if (ui.utilityAnchor) {
        const isPlayableNow =
          this.state === STATE.GAME &&
          !anyUiOpen &&
          (!mode || mode.id !== 'story' || controllerAllowsTouch);
        ui.utilityAnchor.classList.toggle('is-phone-hidden', !isPlayableNow);
      }
    }

    _applyTouchVisibility(visible, save) {
      const ui = this.ui;
      this.touchRailsVisible = !!visible;
      this._syncTouchOverlayState();
      if (ui.btnTouchToggle) {
        ui.btnTouchToggle.textContent = this.touchRailsVisible ? 'TOUCH PAD: ON' : 'TOUCH PAD: OFF';
      }
      if (save) {
        this.saveData.touchVisible = this.touchRailsVisible;
        this._saveProgress();
      }
    }

    _syncAudioUi() {
      const ui = this.ui;
      const musicMuted = !!this.audio.musicMuted;
      const sfxMuted = !!this.audio.sfxMuted;
      if (ui.btnToggleMusic) {
        ui.btnToggleMusic.textContent = musicMuted ? 'MUTED' : 'ON';
        ui.btnToggleMusic.classList.toggle('is-muted', musicMuted);
        ui.btnToggleMusic.setAttribute('aria-pressed', String(musicMuted));
      }
      if (ui.btnToggleSfx) {
        ui.btnToggleSfx.textContent = sfxMuted ? 'MUTED' : 'ON';
        ui.btnToggleSfx.classList.toggle('is-muted', sfxMuted);
        ui.btnToggleSfx.setAttribute('aria-pressed', String(sfxMuted));
      }
      if (ui.btnMute) {
        const allMuted = musicMuted && sfxMuted;
        ui.btnMute.textContent = allMuted ? 'AUDIO: OFF' : musicMuted || sfxMuted ? 'AUDIO: PARTIAL' : 'AUDIO: ON';
        ui.btnMute.setAttribute('aria-pressed', String(allMuted));
      }
      if (ui.btnToggleGraphics && global.DBS.PERF) {
        ui.btnToggleGraphics.textContent = global.DBS.PERF.getLabel();
        ui.btnToggleGraphics.classList.toggle('is-muted', global.DBS.PERF.isMobile);
      }
    }

    _setResetConfirmState(confirming) {
      const ui = this.ui;
      if (ui.resetActionRow) ui.resetActionRow.classList.toggle('is-hidden', !!confirming);
      if (ui.resetConfirmRow) ui.resetConfirmRow.classList.toggle('is-hidden', !confirming);
    }

    _applySecretCode(rawCode) {
      const code = String(rawCode || '').trim().toLowerCase();
      const statusEl = this.ui && this.ui.codeStatus;
      if (this.ui && this.ui.codeInput) {
        this.ui.codeInput.value = '';
        this.ui.codeInput.blur();
      }
      if (!code) {
        if (statusEl) {
          statusEl.textContent = 'ENTER A CODE FIRST.';
          statusEl.className = 'code-status is-error';
        }
        return false;
      }

      if (code === 'leoadmin') {
        // Unlock ALL Story Mode levels (including bonus & secret stages) + ALL Characters!
        this.saveData.adminUnlockAll = true;
        this._saveProgress();
        if (this.assets && typeof this.assets.unlockAllCharacters === 'function') {
          this.assets.unlockAllCharacters();
        }
        try {
          const raw = localStorage.getItem('dropbear_story_w1_v1');
          const prog = raw ? JSON.parse(raw) : {};
          const unlocked = prog.unlocked || {};
          const nodes = (global.DBS.WORLD_1 && global.DBS.WORLD_1.nodes) || [];
          for (let i = 0; i < nodes.length; i++) {
            unlocked[nodes[i].id] = true;
          }
          localStorage.setItem(
            'dropbear_story_w1_v1',
            JSON.stringify({
              cleared: prog.cleared || {},
              stars: prog.stars || {},
              unlocked,
              totalCoins: prog.totalCoins || 0,
              seenIntro: !!prog.seenIntro,
              seenEnding: !!prog.seenEnding,
              adminUnlockAll: true
            })
          );
        } catch (e) {}

        if (this.activeController && typeof this.activeController.unlockAllAdmin === 'function') {
          this.activeController.unlockAllAdmin();
        }
        this.audio.playSfx('star');
        if (statusEl) {
          statusEl.textContent = '★ LEOADMIN ACTIVE: ALL LEVELS & HEROES UNLOCKED!';
          statusEl.className = 'code-status is-success';
        }
        this.effects.showBanner('LEOADMIN UNLOCKED!', 'ALL LEVELS & HEROES AVAILABLE!', 2.5);
        return true;
      }

      this.audio.playTone('shieldBreak');
      if (statusEl) {
        statusEl.textContent = 'INVALID CODE.';
        statusEl.className = 'code-status is-error';
      }
      return false;
    }

    resetAllProgress() {
      // Wipe ALL progression, level unlocks, stars, coins, high scores, Bush Run shop/missions, admin unlock & hero unlocks!
      try {
        localStorage.removeItem(this.cfg.STORAGE_KEY);
        localStorage.removeItem('dropbear_story_w1_v1');
        localStorage.removeItem('dropbear_character_v1');
        localStorage.removeItem('dropbear_char_unlocks_v1');
        localStorage.removeItem('dropbear_bushrun_v1');
      } catch (e) {}
      if (global.DBS.BushRunMeta && typeof global.DBS.BushRunMeta.reset === 'function') {
        global.DBS.BushRunMeta.reset();
      }

      const preserveTouch = this.saveData.touchVisible;
      const preserveMethod = this.controlsMethod;
      this.saveData = {
        best: {},
        totalCoins: 0,
        touchVisible: preserveTouch,
        controlMethod: preserveMethod,
        adminUnlockAll: false
      };
      this.newBestThisRun = false;
      this.beatWorldRecordThisRun = false;

      if (this.assets && typeof this.assets.resetCharacterProgress === 'function') {
        this.assets.resetCharacterProgress();
      }
      if (this.activeController) {
        if (typeof this.activeController.reloadProgressFromStorage === 'function') {
          this.activeController.reloadProgressFromStorage();
        }
        // If mid-stage when wiping progress, return cleanly to Main Menu so no locked level stays open
        if (this.state === STATE.GAME || this.state === STATE.PAUSED || this.state === STATE.OVER) {
          this.pausedByControls = false;
          this.returnToMenu();
        }
      }

      this._setResetConfirmState(false);
      if (this.ui && this.ui.codeStatus) {
        this.ui.codeStatus.textContent = '';
        this.ui.codeStatus.className = 'code-status';
      }
      if (this.ui && this.ui.resetStatus) {
        this.ui.resetStatus.textContent = 'ALL PROGRESS, COINS & UNLOCKS CLEARED!';
        this.ui.resetStatus.className = 'code-status is-success';
      }
      this.audio.playTone('ui');
      this.effects.showBanner('PROGRESS CLEARED', 'FRESH START READY!', 2.0);
    }

    setUtilityDrawer(open) {
      const next = !!open;
      if (this.utilityOpen === next) return;
      this.utilityOpen = next;
      if (this.ui.utilityDrawer) {
        this.ui.utilityDrawer.classList.toggle('is-open', this.utilityOpen);
        this.ui.utilityDrawer.setAttribute('aria-hidden', String(!this.utilityOpen));
      }
      if (this.ui.btnUtilityToggle) {
        this.ui.btnUtilityToggle.setAttribute('aria-expanded', String(this.utilityOpen));
        this.ui.btnUtilityToggle.textContent = this.utilityOpen ? '✕' : '☰';
      }
      this._syncModalPauseState();
      this._syncTouchOverlayState();
    }

    _selectControlMethod(methodId, userInitiated) {
      const modal = this.ui && this.ui.controlsModal;
      const target = ['keyboard', 'touch', 'ps5'].includes(methodId) ? methodId : 'keyboard';
      this.controlsMethod = target;
      if (userInitiated) {
        this.saveData.controlMethod = target;
        this._saveProgress();
        // Automatically enable Touch Pad when selecting Phone/Tablet, or hide when switching to Keyboard/PS5!
        this._applyTouchVisibility(target === 'touch', true);
      }
      if (modal) {
        const btns = modal.querySelectorAll('[data-ctrl-method]');
        for (let i = 0; i < btns.length; i++) {
          const active = btns[i].getAttribute('data-ctrl-method') === target;
          btns[i].classList.toggle('is-active', active);
          btns[i].setAttribute('aria-selected', String(active));
        }
      }
      this._renderControlsBindings();
    }

    _selectControlsMode(modeId) {
      const modal = this.ui && this.ui.controlsModal;
      const target = ['story', 'bushrun', 'vertical'].includes(modeId) ? modeId : 'story';
      this.controlsModeTab = target;
      if (modal) {
        const tabs = modal.querySelectorAll('[data-ctrl-mode]');
        for (let i = 0; i < tabs.length; i++) {
          const active = tabs[i].getAttribute('data-ctrl-mode') === target;
          tabs[i].classList.toggle('is-active', active);
          tabs[i].setAttribute('aria-selected', String(active));
        }
      }
      this._renderControlsBindings();
    }

    _cycleControlsMethod(delta) {
      const order = ['keyboard', 'touch', 'ps5'];
      const cur = order.indexOf(this.controlsMethod || 'keyboard');
      const next = order[(cur + delta + order.length) % order.length];
      this._selectControlMethod(next, true);
      this.audio.playTone('ui');
    }

    _renderControlsBindings() {
      const listEl = this.ui && this.ui.ctrlBindingList;
      const statusEl = this.ui && this.ui.ctrlDeviceStatus;
      if (!listEl) return;

      const method = this.controlsMethod || 'keyboard';
      const mode = this.controlsModeTab || 'story';

      // Status Banner per Control Method
      if (statusEl) {
        statusEl.className = 'ctrl-device-status';
        statusEl.innerHTML = '';
        if (method === 'ps5') {
          const connected = !!this.input.gamepadConnected;
          const padLabel = connected
            ? `PS5 / CONTROLLER CONNECTED`
            : 'CONNECT PS5 DUALSENSE VIA USB OR BLUETOOTH';
          statusEl.classList.toggle('is-connected', connected);
          const span = document.createElement('span');
          span.textContent = padLabel;
          statusEl.appendChild(span);
        } else if (method === 'touch') {
          const touchOn = !!this.touchRailsVisible;
          const padAutoHide = !!(this.input && this.input.gamepadConnected);
          const span = document.createElement('span');
          span.textContent = padAutoHide
            ? 'CONTROLLER CONNECTED • TOUCH OVERLAY AUTO-HIDDEN'
            : touchOn
            ? 'PS5-STYLE TOUCH OVERLAY ACTIVE IN GAMEPLAY'
            : 'TOUCH OVERLAY HIDDEN';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ctrl-inline-btn' + (touchOn ? ' is-on' : '');
          btn.textContent = touchOn ? 'PAD: ON' : 'TURN ON';
          btn.addEventListener('click', () => {
            this._applyTouchVisibility(!touchOn, true);
            this._renderControlsBindings();
            this.audio.playTone('ui');
          });
          statusEl.appendChild(span);
          statusEl.appendChild(btn);
        } else {
          const span = document.createElement('span');
          span.textContent = 'DESKTOP KEYBOARD ACTIVE • PRESS [C] ANYTIME';
          statusEl.appendChild(span);
        }
      }

      const BINDINGS = {
        keyboard: {
          story: [
            ['MOVE / MAP', [['◀ ▶ ▲ ▼'], ['WASD']]],
            ['JUMP / WALL-KICK', [['SPACE'], ['▲'], ['W']]],
            ['DASH / AIR-DASH', [['SHIFT'], ['X'], ['2X ◀/▶']]],
            ['SLIDE / FAST-FALL', [['▼'], ['S']]],
            ['PAUSE / MUTE', [['P'], ['ESC'], ['M']]]
          ],
          bushrun: [
            ['JUMP / DOUBLE-JUMP', [['SPACE'], ['▲'], ['W']]],
            ['SLIDE / DROP', [['▼'], ['S']]],
            ['DASH / AIR-DASH', [['SHIFT'], ['X'], ['2X ▶']]],
            ['PAUSE / MUTE', [['P'], ['M']]]
          ],
          vertical: [
            ['MOVE LEFT / RIGHT', [['◀ ▶'], ['A D']]],
            ['MINI-DASH (OVERDRIVE)', [['2X ◀ / ▶']]],
            ['SUMMON BONUS', [['SPACE'], ['▲'], ['3']]],
            ['START / RETRY', [['ENTER'], ['2']]],
            ['MENU / PAUSE', [['ESC'], ['1'], ['P']]]
          ]
        },
        touch: {
          story: [
            ['MOVE / CLIMB', [['JOYSTICK', 'ps-bumper']]],
            ['JUMP / WALL-KICK', [['✕', 'ps-x']]],
            ['DASH / AIR-DASH', [['□', 'ps-sq'], ['2X FLICK', 'ps-bumper']]],
            ['SLIDE / FAST-FALL', [['○', 'ps-o'], ['STICK DOWN', 'ps-bumper']]],
            ['MENUS & MAP', [['TAP DIRECTLY', 'ps-bumper']]]
          ],
          bushrun: [
            ['JUMP / DOUBLE-JUMP', [['TAP SCREEN', 'ps-bumper'], ['SWIPE UP', 'ps-bumper']]],
            ['SLIDE / DROP-DOWN', [['SWIPE DOWN', 'ps-bumper']]],
            ['DASH / AIR-DASH', [['SWIPE RIGHT', 'ps-bumper'], ['2-FINGER TAP', 'ps-bumper']]],
            ['PAUSE', [['☰ TOP-RIGHT', 'ps-bumper']]]
          ],
          vertical: [
            ['MOVE LEFT / RIGHT', [['HOLD LEFT HALF', 'ps-bumper'], ['HOLD RIGHT HALF', 'ps-bumper']]],
            ['MINI-DASH (OVERDRIVE)', [['FAST 2X TAP L/R', 'ps-bumper']]],
            ['SUMMON BONUS', [['SWIPE UP', 'ps-bumper']]],
            ['PAUSE', [['☰ TOP-RIGHT', 'ps-bumper']]]
          ]
        },
        ps5: {
          story: [
            ['MOVE / MAP', [['L-STICK', 'ps-bumper'], ['D-PAD', 'ps-bumper']]],
            ['JUMP / WALL-KICK', [['✕', 'ps-x'], ['D-UP', 'ps-bumper']]],
            ['DASH / AIR-DASH', [['□', 'ps-sq'], ['R1', 'ps-bumper'], ['R2', 'ps-bumper']]],
            ['SLIDE / FAST-FALL', [['○', 'ps-o'], ['L2', 'ps-bumper'], ['D-DOWN', 'ps-bumper']]],
            ['PAUSE / CONTROLS', [['OPTIONS', 'ps-bumper'], ['TOUCHPAD', 'ps-bumper']]]
          ],
          bushrun: [
            ['JUMP / DOUBLE-JUMP', [['✕', 'ps-x'], ['D-UP', 'ps-bumper']]],
            ['SLIDE / DROP', [['○', 'ps-o'], ['L2', 'ps-bumper']]],
            ['DASH / AIR-DASH', [['□', 'ps-sq'], ['R1', 'ps-bumper'], ['R2', 'ps-bumper']]],
            ['PAUSE / BACK', [['OPTIONS', 'ps-bumper'], ['CREATE', 'ps-bumper']]]
          ],
          vertical: [
            ['MOVE LEFT / RIGHT', [['L-STICK', 'ps-bumper'], ['D-PAD', 'ps-bumper']]],
            ['MINI-DASH (OVERDRIVE)', [['2X FLICK', 'ps-bumper'], ['R1', 'ps-bumper']]],
            ['SUMMON BONUS', [['△', 'ps-tri'], ['□', 'ps-sq'], ['R2', 'ps-bumper']]],
            ['CONFIRM / BACK', [['✕', 'ps-x'], ['○', 'ps-o']]],
            ['PAUSE', [['OPTIONS', 'ps-bumper']]]
          ]
        }
      };

      const rows = (BINDINGS[method] && BINDINGS[method][mode]) || BINDINGS.keyboard.story;
      listEl.innerHTML = '';
      for (let i = 0; i < rows.length; i++) {
        const [label, keys] = rows[i];
        const li = document.createElement('li');
        const labelSpan = document.createElement('span');
        labelSpan.textContent = label;
        const keysSpan = document.createElement('span');
        keysSpan.className = 'ctrl-keys';
        for (let k = 0; k < keys.length; k++) {
          const kbd = document.createElement('kbd');
          kbd.textContent = keys[k][0];
          if (keys[k][1]) kbd.className = keys[k][1];
          keysSpan.appendChild(kbd);
        }
        li.appendChild(labelSpan);
        li.appendChild(keysSpan);
        listEl.appendChild(li);
      }
    }

    _syncModalPauseState() {
      const anyModalOpen =
        this.controlsOpen || this.settingsOpen || this.bushShopOpen || this.rotateOverlayOpen || this.utilityOpen;
      if (anyModalOpen && this.state === STATE.GAME) {
        this.state = STATE.PAUSED;
        this.pausedByControls = true;
        if (this.input && typeof this.input.clearTouch === 'function') this.input.clearTouch();
        this.audio.duckMusic(true);
        this._syncExternalHud();
      } else if (!anyModalOpen && this.pausedByControls && this.state === STATE.PAUSED) {
        this.pausedByControls = false;
        this.state = STATE.GAME;
        this.audio.duckMusic(false);
        this._syncExternalHud();
      }
    }

    setControlsModal(open) {
      if (this.controlsOpen === open) return;
      this.controlsOpen = open;
      if (open && this.settingsOpen) this.setSettingsModal(false);
      if (open && this.bushShopOpen) this.setBushShopModal(false);
      if (open && this.utilityOpen) this.setUtilityDrawer(false);

      if (open) {
        const mode = this.getModeConfig();
        const modeId = (mode && mode.id) || 'story';
        const defaultMode =
          modeId === 'story' ? 'story' : modeId === 'bushrun' ? 'bushrun' : 'vertical';
        // If user hasn't picked a control method yet & a PS5 controller is connected, spotlight PS5!
        if (!this.saveData.controlMethod && this.input.gamepadConnected) {
          this.controlsMethod = 'ps5';
        }
        this._selectControlMethod(this.controlsMethod, false);
        this._selectControlsMode(defaultMode);
      }

      if (this.ui.controlsModal) {
        this.ui.controlsModal.classList.toggle('is-open', open);
        this.ui.controlsModal.setAttribute('aria-hidden', String(!open));
      }
      if (this.ui.btnControls) {
        this.ui.btnControls.setAttribute('aria-expanded', String(open));
      }
      this._syncModalPauseState();
    }

    toggleControlsModal() {
      this.setControlsModal(!this.controlsOpen);
    }

    setSettingsModal(open) {
      if (this.settingsOpen === open) return;
      this.settingsOpen = open;
      if (open && this.controlsOpen) this.setControlsModal(false);
      if (open && this.bushShopOpen) this.setBushShopModal(false);
      if (open && this.utilityOpen) this.setUtilityDrawer(false);

      if (open) {
        this._syncAudioUi();
        this._setResetConfirmState(false);
        if (this.ui.codeStatus) {
          this.ui.codeStatus.textContent = this.saveData.adminUnlockAll
            ? '★ LEOADMIN ACTIVE: ALL LEVELS & HEROES UNLOCKED'
            : '';
          this.ui.codeStatus.className = this.saveData.adminUnlockAll
            ? 'code-status is-success'
            : 'code-status';
        }
        if (this.ui.resetStatus) {
          this.ui.resetStatus.textContent = '';
          this.ui.resetStatus.className = 'code-status';
        }
      } else if (this.ui && this.ui.codeInput) {
        this.ui.codeInput.blur();
      }

      if (this.ui.settingsModal) {
        this.ui.settingsModal.classList.toggle('is-open', open);
        this.ui.settingsModal.setAttribute('aria-hidden', String(!open));
      }
      if (this.ui.btnSettings) this.ui.btnSettings.setAttribute('aria-expanded', String(open));
      if (this.ui.btnSettingsFab) this.ui.btnSettingsFab.setAttribute('aria-expanded', String(open));
      this._syncModalPauseState();
    }

    toggleSettingsModal() {
      this.setSettingsModal(!this.settingsOpen);
    }

    setBushShopModal(open) {
      if (this.bushShopOpen === open) return;
      this.bushShopOpen = open;
      if (open && this.controlsOpen) this.setControlsModal(false);
      if (open && this.settingsOpen) this.setSettingsModal(false);
      if (open && this.utilityOpen) this.setUtilityDrawer(false);

      if (open) {
        this._renderBushShop();
        this.audio.playTone('ui');
      }
      if (this.ui.bushShopModal) {
        this.ui.bushShopModal.classList.toggle('is-open', open);
        this.ui.bushShopModal.setAttribute('aria-hidden', String(!open));
      }
      this._syncModalPauseState();
    }

    toggleBushShopModal() {
      this.setBushShopModal(!this.bushShopOpen);
    }

    _renderBushShop() {
      const Meta = global.DBS.BushRunMeta;
      const ui = this.ui;
      if (!Meta || !ui.shopUpgradeList) return;

      const meta = Meta.load();
      const mult = Meta.getPermanentMultiplier(meta);
      if (ui.shopCoinsLabel) ui.shopCoinsLabel.textContent = `BUSH COINS: ${meta.coinBank}`;
      if (ui.shopMultLabel) ui.shopMultLabel.textContent = `MULT: x${mult}`;

      // Active Mission Card
      if (ui.shopMissionBox) {
        const active = Meta.getActiveMission(meta);
        ui.shopMissionBox.innerHTML = '';
        if (active) {
          const pct = Math.round(Math.min(100, (active.current / Math.max(1, active.target)) * 100));
          const titleLine = document.createElement('div');
          titleLine.textContent = `★ ${active.label} (${active.current}/${active.target})`;
          const rewardLine = document.createElement('div');
          rewardLine.style.color = '#ffd22b';
          rewardLine.style.marginTop = '3px';
          rewardLine.textContent = `REWARD: +${active.reward} BUSH COINS & +1x SCORE MULT`;
          const prog = document.createElement('div');
          prog.className = 'shop-mission-prog';
          const fill = document.createElement('div');
          fill.className = 'shop-mission-fill';
          fill.style.width = `${pct}%`;
          prog.appendChild(fill);
          ui.shopMissionBox.appendChild(titleLine);
          ui.shopMissionBox.appendChild(rewardLine);
          ui.shopMissionBox.appendChild(prog);
        } else {
          const doneLine = document.createElement('div');
          doneLine.style.color = '#8effaa';
          doneLine.textContent = '★ ALL 12 OUTBACK MISSIONS COMPLETE! MAX x10 MULTIPLIER UNLOCKED!';
          ui.shopMissionBox.appendChild(doneLine);
        }
      }

      // 3-Item Tiered Outback Gear Upgrades List
      const catalog = Meta.getUpgradeCatalog();
      ui.shopUpgradeList.innerHTML = '';
      for (let i = 0; i < catalog.length; i++) {
        const spec = catalog[i];
        const curLv = Meta.getGearLevel(meta, spec.id);
        const curTier = Meta.getCurrentTierSpec(meta, spec.id);
        const nextTier = Meta.getNextTierSpec(meta, spec.id);
        const cost = nextTier ? nextTier.cost : null;
        const isMax = cost == null;
        const canAfford = !isMax && meta.coinBank >= cost;

        const row = document.createElement('div');
        row.className = isMax ? 'shop-item is-maxed' : 'shop-item';

        const left = document.createElement('div');
        left.className = 'shop-item-left';

        const img = document.createElement('img');
        img.className = 'shop-item-icon';
        img.src = spec.icon;
        img.alt = spec.name;

        const info = document.createElement('div');
        info.className = 'shop-item-info';

        const headRow = document.createElement('div');
        headRow.className = 'shop-item-head';

        const nameEl = document.createElement('div');
        nameEl.className = 'shop-item-name';
        nameEl.textContent = spec.name;

        const tierBadge = document.createElement('span');
        tierBadge.className = curLv > 0 ? 'shop-tier-badge is-owned' : 'shop-tier-badge';
        tierBadge.textContent = isMax
          ? 'MAX IV'
          : curLv > 0
          ? `TIER ${Meta.getRomanTier(curLv)}`
          : 'TIER 0';
        if (curLv > 0 && spec.accent) {
          tierBadge.style.borderColor = spec.accent;
          tierBadge.style.color = spec.accent;
        }

        headRow.appendChild(nameEl);
        headRow.appendChild(tierBadge);

        const activeEl = document.createElement('div');
        activeEl.className = 'shop-item-sub';
        if (curTier) {
          activeEl.textContent = `ACTIVE (${curTier.name}): ${curTier.short}`;
        } else {
          activeEl.textContent = spec.tagline;
        }

        const nextEl = document.createElement('div');
        nextEl.className = isMax ? 'shop-item-next is-max' : 'shop-item-next';
        if (nextTier) {
          nextEl.textContent = `NEXT TIER ${Meta.getRomanTier(nextTier.tier)} • ${nextTier.name}: ${nextTier.detail}`;
        } else {
          nextEl.textContent = '★ ALL 4 TIERS ACTIVE IN EVERY BUSH RUN!';
        }

        const pips = document.createElement('div');
        pips.className = 'shop-pips';
        for (let p = 1; p <= spec.maxLevel; p++) {
          const pip = document.createElement('span');
          pip.className = p <= curLv ? 'shop-pip is-filled' : 'shop-pip';
          if (p <= curLv && spec.accent) pip.style.background = spec.accent;
          pips.appendChild(pip);
        }

        info.appendChild(headRow);
        info.appendChild(activeEl);
        info.appendChild(nextEl);
        info.appendChild(pips);
        left.appendChild(img);
        left.appendChild(info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shop-buy-btn';
        if (isMax) {
          btn.textContent = 'MAXED';
          btn.disabled = true;
        } else {
          btn.textContent = `${cost} C`;
          btn.disabled = !canAfford;
          const upId = spec.id;
          btn.addEventListener('click', () => {
            btn.blur();
            const res = Meta.buyUpgrade(upId);
            if (res && res.ok) {
              if (this.activeController && typeof this.activeController.refreshMeta === 'function') {
                this.activeController.refreshMeta();
              }
              this.audio.playSfx('star');
              this._renderBushShop();
            }
          });
        }

        row.appendChild(left);
        row.appendChild(btn);
        ui.shopUpgradeList.appendChild(row);
      }
    }

    _advanceFromIntro() {
      this.audio.unlock();
      if (this.introTime < 1.55) {
        // First tap during intro fast-forwards straight to the ready Title Splash with full slam SFX!
        this.introTime = 1.75;
        if (!this.introSlamTriggered) {
          this.introSlamTriggered = true;
          this.introSwoopTriggered = true;
          this.introReadyTriggered = true;
          this.audio.playSfx('stomp', { rate: 0.85, volume: 0.65 });
          this.audio.playSfx('roar', { volume: 0.52 });
          this.effects.triggerShake(7, 0.2);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 235, '#ff4b2b', 18);
        }
        return;
      }
      this.audio.playTone('start');
      this.state = STATE.MENU;
      // Guard 280ms so the finger tap advancing from Intro NEVER leaks into a Main Menu button underneath!
      this._menuClickGuardUntil = performance.now() + 280;
      this.hitRegions.length = 0;
      this.audio.playMusic(this.getModeConfig().features.musicKey || 'main');
      this._syncExternalHud();
    }

    selectCharacter(id) {
      if (!this.assets || typeof this.assets.setCharacter !== 'function') return;
      if (typeof this.assets.isCharacterUnlocked === 'function' && !this.assets.isCharacterUnlocked(id)) {
        const ch = (global.DBS.CHARACTERS || []).find((c) => c.id === id);
        this.audio.playTone('ui');
        this.effects.showBanner(
          `LOCKED: ${(ch && ch.name) || id.toUpperCase()}`,
          (ch && ch.unlockHint) || 'PROGRESS TO UNLOCK!',
          2.0
        );
        return;
      }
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
      if (this.activeController && typeof this.activeController.onExit === 'function') {
        this.activeController.onExit();
      }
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
      let dirty = false;
      if (finalScore > prevBest) {
        this.saveData.best[mode.id] = finalScore;
        this.newBestThisRun = true;
        dirty = true;
      }
      // Bush Run coins are strictly isolated to Bush Run's own bank (never merged with Story / Arcade coins!)
      if (
        mode.id !== 'bushrun' &&
        this.activeController &&
        typeof this.activeController.coinsCollected === 'number' &&
        this.activeController.coinsCollected > 0
      ) {
        this.saveData.totalCoins = (this.saveData.totalCoins || 0) + this.activeController.coinsCollected;
        dirty = true;
      }
      if (dirty) this._saveProgress();

      // Arcade progression hero unlocks (score 50+ unlocks RANGER, 120+ unlocks BIGFOOT!)
      if (mode.id !== 'story' && this.assets && typeof this.assets.unlockCharacter === 'function') {
        if (finalScore >= 50 && this.assets.unlockCharacter('ranger')) {
          this.effects.showBanner('NEW HERO UNLOCKED!', 'RANGER IS NOW PLAYABLE!', 2.5);
        }
        if (finalScore >= 120 && this.assets.unlockCharacter('bigfoot')) {
          this.effects.showBanner('NEW HERO UNLOCKED!', 'BIGFOOT IS NOW PLAYABLE!', 2.5);
        }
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
        const inPlayableStage =
          !this.activeController ||
          typeof this.activeController.hasActiveStage !== 'function' ||
          this.activeController.hasActiveStage();
        const isManualPause = this.state === STATE.PAUSED && !this.pausedByControls;
        ui.btnPause.disabled = !(
          (this.state === STATE.GAME || this.state === STATE.PAUSED) &&
          inPlayableStage
        );
        ui.btnPause.textContent = isManualPause ? 'RESUME' : 'PAUSE';
      }

      // Swap translucent PS5 overlay layouts cleanly & enforce Story-only landscape lock!
      if (ui.cabinetShell) {
        const layout = mode.touchLayout || 'vertical';
        ui.cabinetShell.setAttribute('data-touch-layout', layout);
        ui.cabinetShell.setAttribute('data-mode-id', mode.id || 'story');
      }
      this._syncCanvasViewport();
      this._syncTouchOverlayState();
      this._syncOrientationOverlay();
    }

    _updateControllerBadge() {
      const wasConnected = !!this._lastPadConnected;
      const nowConnected = !!(this.input && this.input.gamepadConnected);
      if (nowConnected !== wasConnected) {
        this._lastPadConnected = nowConnected;
        this._syncTouchOverlayState();
        if (this.controlsOpen) this._renderControlsBindings();
      }
      if (!this.ui.padBadge) return;
      if (nowConnected) {
        const name = (this.input.gamepadName || '').toLowerCase();
        const isPs = name.includes('dualsense') || name.includes('sony') || name.includes('054c') || name.includes('wireless controller');
        this.ui.padBadge.textContent = isPs ? 'PS5 PAD' : 'PAD OK';
        this.ui.padBadge.classList.add('is-connected');
      } else {
        this.ui.padBadge.textContent = '';
        this.ui.padBadge.classList.remove('is-connected');
      }
    }

    _loop(ts) {
      requestAnimationFrame(this._boundLoop);
      if (document.hidden) {
        this._lastFrameTs = ts;
        return;
      }

      const elapsedMs = this._lastFrameTs > 0 ? ts - this._lastFrameTs : 16.67;
      const perf = global.DBS.PERF;
      // On 120Hz ProMotion PHONES (perf.cap60Hz === true), lock cleanly to 60 FPS so GPU & battery stay cool;
      // Desktops, laptops, and high-end tablets run completely unconstrained!
      if (perf && perf.cap60Hz && this._lastFrameTs > 0 && elapsedMs > 0 && elapsedMs < 14.8) {
        return;
      }

      this._lastFrameTs = ts;
      const dt = Math.min(Math.max(elapsedMs / 1000, 0.001), 0.05);

      // Mobile-only dynamic FPS watchdog: if a phone dips below ~43 FPS under thermal load,
      // gently trim non-essential ambient particles without ever affecting PC/tablet!
      if (perf && perf.isMobile && elapsedMs > 0 && elapsedMs < 120) {
        this._rollingFrameMs = this._rollingFrameMs * 0.9 + elapsedMs * 0.1;
        if (this._rollingFrameMs > 23.5) {
          this._lowFpsFrames++;
          this._highFpsFrames = 0;
          if (this._lowFpsFrames > 40 && !perf.lowFpsTrim) perf.lowFpsTrim = true;
        } else if (this._rollingFrameMs < 18.5) {
          this._highFpsFrames++;
          this._lowFpsFrames = 0;
          if (this._highFpsFrames > 90 && perf.lowFpsTrim) perf.lowFpsTrim = false;
        }
      }

      this.appTime += dt;
      const inp = this.input.update();

      if (inp.mutePressed) {
        this.audio.toggleMute();
        this._syncAudioUi();
      }

      if (this.bushShopOpen) {
        if (inp.pausePressed || inp.backPressed) {
          this.setBushShopModal(false);
        }
      } else if (this.settingsOpen) {
        if (inp.pausePressed || inp.backPressed) {
          this.setSettingsModal(false);
        }
      } else if (this.utilityOpen) {
        if (inp.pausePressed || inp.backPressed) {
          this.setUtilityDrawer(false);
        }
      } else if (inp.controlsPressed) {
        this.toggleControlsModal();
      } else if (this.controlsOpen && (inp.pausePressed || inp.backPressed)) {
        this.setControlsModal(false);
      } else if (this.controlsOpen && inp.leftPressed) {
        this._cycleControlsMethod(-1);
      } else if (this.controlsOpen && inp.rightPressed) {
        this._cycleControlsMethod(1);
      }

      this._updateControllerBadge();

      if (!this.controlsOpen && !this.settingsOpen && !this.bushShopOpen && !this.rotateOverlayOpen && !this.utilityOpen) {
        this._updateState(dt, inp);
      }

      // Reactive touch overlay sync (shows ONLY during active gameplay; auto-hides on Menus, Settings, World Map & Cutscenes!)
      const wantsTouchNow =
        this.state === STATE.GAME &&
        !this.utilityOpen &&
        !this.controlsOpen &&
        !this.settingsOpen &&
        !this.bushShopOpen &&
        !this.rotateOverlayOpen &&
        (!this.activeController ||
          typeof this.activeController.shouldShowTouchControls !== 'function' ||
          this.activeController.shouldShowTouchControls());
      if (wantsTouchNow !== this._lastTouchShown) {
        this._lastTouchShown = wantsTouchNow;
        this._syncTouchOverlayState();
      }

      this._render();
    }

    _updateState(dt, inp) {
      if (this.state === STATE.INTRO) {
        this.introTime += dt;
        // Synchronized Startup Intro SFX: hero footsteps, warning eyes, canopy drop-bear roar, title slam & ready chime!
        const stepTimes = [0.40, 0.68, 0.96];
        while (this.introStepCount < stepTimes.length && this.introTime >= stepTimes[this.introStepCount]) {
          this.introStepCount++;
          this.audio.playSfx('move', { rate: 1.0 + this.introStepCount * 0.05, volume: 0.24, allowPreUnlock: true });
        }
        if (this.introTime >= 0.48 && !this.introEyesTriggered) {
          this.introEyesTriggered = true;
          this.audio.playSfx('blip', { rate: 1.35, volume: 0.30, allowPreUnlock: true });
        }
        if (this.introTime >= 0.94 && !this.introSwoopTriggered) {
          this.introSwoopTriggered = true;
          this.audio.playSfx('rustle', { volume: 0.32, allowPreUnlock: true });
          this.audio.playSfx('roar', { volume: 0.50, allowPreUnlock: true });
        }
        // Trigger drop bear title-slam FX & impact SFX at 1.32s
        if (this.introTime >= 1.32 && !this.introSlamTriggered) {
          this.introSlamTriggered = true;
          this.audio.playSfx('stomp', { rate: 0.85, volume: 0.65, allowPreUnlock: true });
          this.audio.playSfx('crate', { rate: 0.78, volume: 0.45, allowPreUnlock: true });
          this.effects.triggerShake(9, 0.24);
          this.effects.triggerFlash('#ff4b2b', 0.25);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 240, '#ff4b2b', 20);
          this.effects.spawnBurst(this.cfg.WIDTH / 2, 240, '#ffd22b', 10);
        }
        if (this.introTime >= 1.62 && !this.introReadyTriggered) {
          this.introReadyTriggered = true;
          this.audio.playSfx('star', { rate: 1.05, volume: 0.44, allowPreUnlock: true });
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
          const isStoryStage =
            this.activeController &&
            typeof this.activeController.hasActiveStage === 'function' &&
            this.activeController.hasActiveStage();
          if (isStoryStage) this.returnToStoryMap();
          else this.returnToMenu();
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
        const isPlayableStage =
          typeof this.activeController.hasActiveStage !== 'function' ||
          this.activeController.hasActiveStage();
        if (inp.pausePressed || (inp.backPressed && isPlayableStage)) {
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

      const perf = global.DBS.PERF;
      const useFilters = !perf || perf.useCanvasFilters;
      ctx.save();
      ctx.globalAlpha = alpha;
      const drawCover = (im) => {
        if (W === 576 && H === 720) {
          ctx.drawImage(im, 0, 0, W, H);
          return;
        }
        const iw = im.naturalWidth || im.width || W;
        const ih = im.naturalHeight || im.height || H;
        const scale = Math.max(W / Math.max(1, iw), H / Math.max(1, ih));
        const dw = Math.ceil(iw * scale);
        const dh = Math.ceil(ih * scale);
        ctx.drawImage(im, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);
      };
      if (img) {
        if (!customBg && stage.fallbackFilter) {
          if (useFilters) {
            ctx.filter = stage.fallbackFilter;
            drawCover(img);
            ctx.filter = 'none';
          } else {
            drawCover(img);
            ctx.fillStyle = stage.ambientTint || 'rgba(180, 68, 22, 0.24)';
            ctx.fillRect(0, 0, W, H);
          }
        } else {
          drawCover(img);
        }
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
      const size = Math.round(eyes.baseSize + eyeg);
      const hue = Math.max(0, 80 - scoreValue);
      const col =
        mode.id === 'classic'
          ? `hsl(${hue}, 92%, 52%)`
          : stage && stage.eyeColor
          ? stage.eyeColor
          : `hsl(${hue}, 92%, 52%)`;
      const lx = Math.round(eyes.leftX);
      const rx = Math.round(eyes.rightX);
      const ey = Math.round(eyes.y);
      const useGlow = !global.DBS.PERF || global.DBS.PERF.useShadowGlow;

      ctx.save();
      ctx.fillStyle = col;
      if (useGlow) {
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.fillRect(lx, ey, size, size);
        ctx.fillRect(rx, ey, size, size);
      } else {
        ctx.globalAlpha = 0.32;
        ctx.fillRect(lx - 3, ey - 3, size + 6, size + 6);
        ctx.fillRect(rx - 3, ey - 3, size + 6, size + 6);
        ctx.globalAlpha = 1;
        ctx.fillRect(lx, ey, size, size);
        ctx.fillRect(rx, ey, size, size);
      }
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
        const modalCovering =
          this.pausedByControls &&
          (this.utilityOpen || this.controlsOpen || this.settingsOpen || this.bushShopOpen || this.rotateOverlayOpen);
        if (modalCovering) {
          ctx.fillStyle = 'rgba(4, 10, 6, 0.36)';
          ctx.fillRect(0, 0, W, H);
        } else {
          this._drawPausedOverlay(ctx, W, H);
        }
      } else if (this.state === STATE.OVER && this.activeController) {
        this._drawGameOver(ctx, W, H);
      }

      ctx.restore();
    }

    _drawLoading(ctx, W, H) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0e1f12');
      grad.addColorStop(1, '#071009');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ff3d1f';
      ctx.font = W >= 820 ? '30px "PressStart2P", monospace' : '22px "PressStart2P", monospace';
      ctx.fillText('DROP BEAR SCARE', W / 2, H / 2 - 42);
      ctx.fillStyle = '#ffd22b';
      ctx.font = W >= 820 ? '16px "PressStart2P", monospace' : '13px "PressStart2P", monospace';
      ctx.fillText('ENTERING THE BUSH...', W / 2, H / 2 + 6);
      const barW = Math.min(340, W - 80);
      const barH = 14;
      const barX = Math.round(W / 2 - barW / 2);
      const barY = Math.round(H / 2 + 38);
      const pct = this.assets && this.assets.totalCount > 0
        ? Math.min(1, (this.assets.loadedCount || 0) / Math.max(1, Math.min(26, this.assets.totalCount)))
        : 0.25;
      ctx.fillStyle = '#142918';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#42e66a';
      ctx.fillRect(barX + 2, barY + 2, Math.max(12, Math.round((barW - 4) * pct)), barH - 4);
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, barW, barH);
    }

    /**
     * Animated Startup Splash Screen (Press Button to Start)
     */
    _drawIntroSplash(ctx, W, H) {
      const t = this.introTime;

      // 1. Forest backdrop fading in smoothly from warm twilight (never pitch black!)
      const bgAlpha = Math.min(1, 0.28 + t / 0.55);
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

      // 2. Warning sign eyes snap open at t=0.45s! (Full glow on HIGH; fast 2-layer glow on MOBILE)
      if (t > 0.45) {
        const blink = t < 0.75 && Math.floor(t * 20) % 2 === 0;
        if (!blink) {
          const useGlow = !global.DBS.PERF || global.DBS.PERF.useShadowGlow;
          ctx.save();
          ctx.fillStyle = t > 1.32 ? '#ff2b1a' : '#ffe033';
          if (useGlow) {
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 10;
            ctx.fillRect(11, 426, 7, 7);
            ctx.fillRect(34, 426, 7, 7);
          } else {
            ctx.globalAlpha = 0.34;
            ctx.fillRect(8, 423, 13, 13);
            ctx.fillRect(31, 423, 13, 13);
            ctx.globalAlpha = 1;
            ctx.fillRect(11, 426, 7, 7);
            ctx.fillRect(34, 426, 7, 7);
          }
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
     *   1. HEADER  (y: 0..66)   : Iconic DROP BEAR SCARE title
     *   2. STORY   (y: 72..390) : Commanding animated World 1 panorama + bold golden CTA
     *   3. ARCADE  (y: 404..650): 3 tabs + live animated diorama preview + PLAY button
     *   4. FOOTER  (y: 658..706): Hero picker + CONTROLS + SETTINGS icon
     */
    _drawModeMenu(ctx, W, H) {
      const arcadeModes = this.cfg.MODES.slice(0, 3);
      const activeArcade = arcadeModes[this.arcadeIndex] || arcadeModes[0];
      const storyFocused = this.menuSection === 'story';
      const pulse = 0.5 + 0.5 * Math.sin(this.appTime * 5.2);

      // Darkened original forest backdrop + cached sleek vignette (zero per-frame gradient allocation!)
      this.drawStageBackground(ctx, 0, 1);
      if (!this._cachedMenuVig) {
        const vig = ctx.createLinearGradient(0, 0, 0, H);
        vig.addColorStop(0, 'rgba(6, 14, 9, 0.84)');
        vig.addColorStop(0.5, 'rgba(7, 16, 10, 0.70)');
        vig.addColorStop(1, 'rgba(5, 11, 7, 0.90)');
        this._cachedMenuVig = vig;
      }
      ctx.fillStyle = this._cachedMenuVig;
      ctx.fillRect(0, 0, W, H);

      this.effects.drawAmbient(ctx, this.cfg.STAGES[0]);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const isWide = W >= 820;

      // Header: Bold shaky retro title (larger & crisp in landscape!)
      const shakeX = (Math.random() - 0.5) * 2;
      ctx.font = isWide ? '34px "PressStart2P", monospace' : '26px "PressStart2P", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText('DROP BEAR SCARE', W / 2 + shakeX + 3, 38 + 3);
      ctx.fillStyle = '#ff3d1f';
      ctx.fillText('DROP BEAR SCARE', W / 2 + shakeX, 38);

      // ==================== HERO: STORY MODE ====================
      const outerPad = 24;
      const totalW = W - outerPad * 2;
      const colGap = 18;

      const cardX = isWide ? outerPad + Math.round(totalW * 0.54) + colGap : 24;
      const cardW = isWide ? totalW - Math.round(totalW * 0.54) - colGap : W - 48;
      const stCardX = isWide ? outerPad : 18;
      const stCardW = isWide ? Math.round(totalW * 0.54) : W - 36;
      const stY = 72;
      const stH = isWide ? 554 : 318; // Side-by-side 554px hero in landscape, 318px in portrait!

      if (storyFocused) {
        const useGlow = !global.DBS.PERF || global.DBS.PERF.useShadowGlow;
        ctx.save();
        if (useGlow) {
          ctx.shadowColor = 'rgba(255, 210, 43, 0.38)';
          ctx.shadowBlur = 20;
          this._roundRectPath(ctx, stCardX, stY, stCardW, stH, 13);
          ctx.fillStyle = 'rgba(14, 38, 32, 0.96)';
          ctx.fill();
        } else {
          this._roundRectPath(ctx, stCardX - 3, stY - 3, stCardW + 6, stH + 6, 16);
          ctx.strokeStyle = 'rgba(255, 210, 43, 0.32)';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.restore();
      }

      this._roundRectPath(ctx, stCardX, stY, stCardW, stH, 13);
      const stGrad = ctx.createLinearGradient(stCardX, stY, stCardX, stY + stH);
      stGrad.addColorStop(0, 'rgba(13, 38, 44, 0.96)');
      stGrad.addColorStop(1, 'rgba(10, 26, 20, 0.97)');
      ctx.fillStyle = stGrad;
      ctx.fill();
      ctx.strokeStyle = storyFocused ? '#ffd22b' : '#3d7a66';
      ctx.lineWidth = storyFocused ? 3 : 2;
      ctx.stroke();

      // Big, uncluttered, aspect-correct World 1 Panorama Window!
      const panX = stCardX + 12;
      const panY = stY + 12;
      const panW = stCardW - 24;
      const panH = isWide ? stH - 90 : 228;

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
      const stPillW = isWide ? 116 : 78;
      const stPillH = isWide ? 32 : 22;
      this._roundRectPath(ctx, panX + panW - stPillW - 10, panY + 10, stPillW, stPillH, 7);
      ctx.fillStyle = 'rgba(10, 22, 18, 0.84)';
      ctx.fill();
      ctx.strokeStyle = '#ffd22b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = isWide ? '12px "PressStart2P", monospace' : '8px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText(`★ ${totalStars}/${maxStars}`, panX + panW - stPillW / 2 - 10, panY + 10 + stPillH / 2 + 1);
      ctx.restore();

      this._roundRectPath(ctx, panX, panY, panW, panH, 9);
      ctx.strokeStyle = storyFocused ? '#ffd22b' : 'rgba(255, 210, 43, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Big Golden Hero Button (`▶ STORY MODE ◀`)
      const stBtnX = stCardX + 16;
      const stBtnW = stCardW - 32;
      const stBtnH = isWide ? 60 : 52;
      const stBtnY = isWide ? stY + stH - stBtnH - 12 : stY + 252;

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
      ctx.font = isWide ? '18px "PressStart2P", monospace' : '14.5px "PressStart2P", monospace';
      ctx.fillStyle = '#0c1208';
      ctx.fillText(storyFocused ? '▶ STORY MODE ◀' : 'STORY MODE', stBtnX + stBtnW / 2, stBtnY + stBtnH / 2 + 1);

      this.hitRegions.push({
        x: stCardX,
        y: stY,
        w: stCardW,
        h: stH,
        onClick: () => this.launchStoryCampaign()
      });

      // ==================== ARCADE MODES + LIVE DIORAMA ====================
      const tabY = isWide ? 72 : 404;
      const tabH = isWide ? 46 : 32;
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

        ctx.font = isWide ? '11.5px "PressStart2P", monospace' : '8.5px "PressStart2P", monospace';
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

      // Clean Showcase Card: Big Live Animated Preview + Single PLAY Button
      const arcCardY = isWide ? tabY + tabH + 10 : 444;
      const arcCardH = isWide ? stY + stH - arcCardY : 206;

      this._roundRectPath(ctx, cardX, arcCardY, cardW, arcCardH, 12);
      ctx.fillStyle = 'rgba(8, 16, 11, 0.92)';
      ctx.fill();
      ctx.strokeStyle = !storyFocused ? activeArcade.accent : '#2c4730';
      ctx.lineWidth = !storyFocused ? 2.5 : 1.5;
      ctx.stroke();

      // Big Uncluttered Live Animated Diorama Preview!
      const prevX = cardX + 12;
      const prevY = arcCardY + 10;
      const prevW = cardW - 24;
      const prevH = isWide ? arcCardH - 76 : 132;
      this._drawModePreviewScene(ctx, prevX, prevY, prevW, prevH, activeArcade);

      // Show Best Score pill tucked cleanly in top-right corner if player has a score
      const modeBest = this.getBestScore(activeArcade.id);
      if (modeBest > 0) {
        const bestLabel = `BEST ${modeBest}`;
        ctx.font = isWide ? '11px "PressStart2P", monospace' : '7.5px "PressStart2P", monospace';
        const pillW = Math.ceil(ctx.measureText(bestLabel).width) + (isWide ? 22 : 18);
        const pillH = isWide ? 28 : 20;
        this._roundRectPath(ctx, prevX + prevW - pillW - 8, prevY + 8, pillW, pillH, 6);
        ctx.fillStyle = 'rgba(8, 16, 11, 0.84)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 210, 43, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = activeArcade.accent;
        ctx.textAlign = 'center';
        ctx.fillText(bestLabel, prevX + prevW - pillW / 2 - 8, prevY + 8 + pillH / 2 + 1);
      }

      // Bush Run Home Screen Meta Pills (Multiplier & Coin Bank!)
      if (activeArcade.id === 'bushrun' && global.DBS.BushRunMeta) {
        const brMeta = global.DBS.BushRunMeta.load();
        const brMult = global.DBS.BushRunMeta.getPermanentMultiplier(brMeta);
        const metaText = `x${brMult} • ${brMeta.coinBank} C`;
        ctx.font = isWide ? '11px "PressStart2P", monospace' : '7px "PressStart2P", monospace';
        const mPillW = Math.ceil(ctx.measureText(metaText).width) + (isWide ? 20 : 16);
        const mPillH = isWide ? 28 : 20;
        this._roundRectPath(ctx, prevX + 8, prevY + 8, mPillW, mPillH, 6);
        ctx.fillStyle = 'rgba(8, 16, 11, 0.84)';
        ctx.fill();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#ffd22b';
        ctx.textAlign = 'center';
        ctx.fillText(metaText, prevX + 8 + mPillW / 2, prevY + 8 + mPillH / 2 + 1);
      }

      // Action Row: Bush Run shows [PLAY BUSH RUN] + [GEAR SHOP]; Classic & Overdrive keep single PLAY CTA!
      const playH = isWide ? 54 : 44;
      const playX = cardX + 16;
      const playY = arcCardY + arcCardH - playH - 12;

      if (activeArcade.id === 'bushrun') {
        const shopW = isWide ? 176 : 152;
        const rowGap = 10;
        const playW = cardW - 32 - shopW - rowGap;

        this._roundRectPath(ctx, playX, playY, playW, playH, 9);
        ctx.fillStyle = !storyFocused ? activeArcade.accent : 'rgba(24, 44, 30, 0.94)';
        ctx.fill();
        ctx.strokeStyle = !storyFocused ? '#ffffff' : activeArcade.accent;
        ctx.lineWidth = !storyFocused ? 2 : 1.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = isWide ? '13px "PressStart2P", monospace' : '11px "PressStart2P", monospace';
        ctx.fillStyle = !storyFocused ? '#080e08' : activeArcade.accent;
        ctx.fillText(!storyFocused ? '▶ BUSH RUN ◀' : 'PLAY BUSH RUN', playX + playW / 2, playY + playH / 2 + 1);

        // Gear Shop & Missions Button
        const shopX = playX + playW + rowGap;
        this._roundRectPath(ctx, shopX, playY, shopW, playH, 9);
        ctx.fillStyle = 'rgba(22, 42, 26, 0.96)';
        ctx.fill();
        ctx.strokeStyle = '#ffd22b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = isWide ? '11.5px "PressStart2P", monospace' : '8.5px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText('★ SHOP', shopX + shopW / 2, playY + playH / 2 + 1);

        // Hit regions: Diorama & Play button launch Bush Run; Gear Shop opens #bushShopModal!
        this.hitRegions.push({
          x: prevX,
          y: prevY,
          w: prevW,
          h: prevH,
          onClick: () => {
            this.selectModeByIndex(this.arcadeIndex);
            this.startNewGame();
          }
        });
        this.hitRegions.push({
          x: playX,
          y: playY,
          w: playW,
          h: playH,
          onClick: () => {
            this.selectModeByIndex(this.arcadeIndex);
            this.startNewGame();
          }
        });
        this.hitRegions.push({
          x: shopX,
          y: playY,
          w: shopW,
          h: playH,
          onClick: () => {
            this.selectModeByIndex(this.arcadeIndex);
            this.setBushShopModal(true);
          }
        });
      } else {
        const playW = cardW - 32;

        this._roundRectPath(ctx, playX, playY, playW, playH, 9);
        ctx.fillStyle = !storyFocused ? activeArcade.accent : 'rgba(24, 44, 30, 0.94)';
        ctx.fill();
        ctx.strokeStyle = !storyFocused ? '#ffffff' : activeArcade.accent;
        ctx.lineWidth = !storyFocused ? 2 : 1.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = isWide ? '14.5px "PressStart2P", monospace' : '12px "PressStart2P", monospace';
        ctx.fillStyle = !storyFocused ? '#080e08' : activeArcade.accent;
        const arcLabel = activeArcade.id === 'overdrive' ? 'OVERDRIVE' : activeArcade.name;
        ctx.fillText(!storyFocused ? `▶ PLAY ${arcLabel} ◀` : `PLAY ${arcLabel}`, playX + playW / 2, playY + playH / 2 + 1);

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
      }

      // ==================== CHARACTER SELECT BAR + CONTROLS + SETTINGS ICON ====================
      const chars = global.DBS.CHARACTERS || [];
      const activeCharId = this.assets.getCharacterId ? this.assets.getCharacterId() : 'classic';
      const footX = outerPad;
      const footW = totalW;
      const csX = footX;
      const csY = isWide ? 638 : 658;
      const csH = isWide ? 66 : 48;
      const csW = isWide ? Math.round(footW * 0.66) : 374;

      this._roundRectPath(ctx, csX, csY, csW, csH, 10);
      ctx.fillStyle = 'rgba(10, 20, 14, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#3c6343';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = isWide ? '10px "PressStart2P", monospace' : '6.5px "PressStart2P", monospace';
      ctx.fillStyle = '#9ec4a2';
      ctx.fillText('HERO', csX + (isWide ? 14 : 8), csY + csH / 2 + 1);

      const slotStartX = csX + (isWide ? 74 : 44);
      const slotGap = isWide ? 8 : 5;
      const slotW = Math.floor((csW - (isWide ? 84 : 50) - slotGap * Math.max(0, chars.length - 1)) / Math.max(1, chars.length));
      const slotH = isWide ? 52 : 36;
      const slotY = csY + Math.round((csH - slotH) / 2);

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const sx = slotStartX + i * (slotW + slotGap);
        const isUnlockedHero = !this.assets.isCharacterUnlocked || this.assets.isCharacterUnlocked(ch.id);
        const isSel = isUnlockedHero && ch.id === activeCharId;

        this._roundRectPath(ctx, sx, slotY, slotW, slotH, 7);
        ctx.fillStyle = isSel ? 'rgba(255, 210, 43, 0.20)' : isUnlockedHero ? 'rgba(22, 38, 27, 0.90)' : 'rgba(18, 22, 20, 0.86)';
        ctx.fill();
        ctx.strokeStyle = isSel ? ch.accent : isUnlockedHero ? '#2f4d36' : '#3a423d';
        ctx.lineWidth = isSel ? 2.4 : 1.2;
        ctx.stroke();

        // Live character mini-portrait
        const prevSpr = this.assets.getRaw ? this.assets.getRaw(ch.previewKey) : null;
        if (prevSpr) {
          ctx.save();
          if (!isUnlockedHero) ctx.globalAlpha = 0.28;
          ctx.drawImage(prevSpr, sx + (isWide ? 8 : 4), slotY + 3, isWide ? 28 : 18, slotH - 6);
          ctx.restore();
        }

        const txtX = sx + (isWide ? 42 : 25);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = isWide ? '9.5px "PressStart2P", monospace' : '6.3px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? '#ffffff' : isUnlockedHero ? '#9fb8a2' : '#6f7a73';
        ctx.fillText(ch.name, txtX, slotY + Math.round(slotH * 0.36));

        ctx.font = isWide ? '8px "PressStart2P", monospace' : '5.2px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? ch.accent : isUnlockedHero ? '#648269' : '#c97160';
        ctx.fillText(isSel ? '★ ON' : isUnlockedHero ? 'PICK' : 'LOCKED', txtX, slotY + Math.round(slotH * 0.72));

        const chId = ch.id;
        this.hitRegions.push({
          x: sx,
          y: slotY,
          w: slotW,
          h: slotH,
          onClick: () => this.selectCharacter(chId)
        });
      }

      // Compact Controls Button + Small Settings Gear Icon right next to it
      const setBtnW = isWide ? 60 : 40;
      const btnGap = isWide ? 10 : 6;
      const ctrlW = footW - csW - setBtnW - btnGap - (isWide ? 12 : 6);
      const ctrlH = isWide ? 56 : 38;
      const ctrlX = csX + csW + (isWide ? 12 : 6);
      const ctrlY = csY + Math.round((csH - ctrlH) / 2);

      this._roundRectPath(ctx, ctrlX, ctrlY, ctrlW, ctrlH, 10);
      ctx.fillStyle = 'rgba(14, 26, 18, 0.90)';
      ctx.fill();
      ctx.strokeStyle = '#3f6642';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = isWide ? '11.5px "PressStart2P", monospace' : '6.5px "PressStart2P", monospace';
      ctx.fillStyle = '#cce3cc';
      ctx.fillText('CONTROLS', ctrlX + ctrlW / 2, ctrlY + ctrlH / 2 + 1);

      this.hitRegions.push({
        x: ctrlX,
        y: ctrlY,
        w: ctrlW,
        h: ctrlH,
        onClick: () => this.setControlsModal(true)
      });

      const setX = ctrlX + ctrlW + btnGap;
      this._roundRectPath(ctx, setX, ctrlY, setBtnW, ctrlH, 10);
      ctx.fillStyle = 'rgba(20, 32, 22, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#6b5d24';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = isWide ? '26px system-ui, sans-serif' : '18px system-ui, sans-serif';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText('⚙', setX + setBtnW / 2, ctrlY + ctrlH / 2 + 1);

      this.hitRegions.push({
        x: setX,
        y: ctrlY,
        w: setBtnW,
        h: ctrlH,
        onClick: () => this.setSettingsModal(true)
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
        // Upgraded 16-Bit Bush Run Home Screen Diorama with Custom Outback Sunset Banner + Power-Ups + Chaser!
        const bannerImg = this.assets.get('runHomeBanner');
        if (bannerImg && bannerImg.naturalWidth > 0) {
          ctx.drawImage(bannerImg, x, y, w, h);
        } else {
          const grad = ctx.createLinearGradient(0, y, 0, y + h);
          grad.addColorStop(0, '#592852');
          grad.addColorStop(1, '#e8823c');
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, w, h);
        }

        // Seamless scrolling 16-bit Meadow ground strip along the bottom!
        const gY = y + h - 24;
        const gTile = this.assets.get('runGroundMeadow');
        if (gTile) {
          const tileW = 64;
          const off = -Math.floor((t * 145) % tileW);
          for (let gx = x + off; gx < x + w + tileW; gx += tileW) {
            ctx.drawImage(gTile, gx, gY - 3, tileW, 48);
          }
        } else {
          ctx.fillStyle = '#47311a';
          ctx.fillRect(x, gY, w, 24);
          ctx.fillStyle = '#6db332';
          ctx.fillRect(x, gY, w, 5);
        }

        // Bobbing Outback Power-Up Icons showcasing Bush Run's new arsenal!
        const pIcons = ['runPowerMagnet', 'runPowerEagle', 'runPowerMultiplier', 'runPowerBoots'];
        for (let pi = 0; pi < pIcons.length; pi++) {
          const pImg = this.assets.get(pIcons[pi]);
          if (!pImg) continue;
          const px = x + w - 150 + pi * 34;
          const py = y + 38 + Math.sin(t * 4.2 + pi * 1.1) * 4;
          ctx.drawImage(pImg, Math.round(px), Math.round(py), 26, 26);
        }

        // Spinning Gum Coin arc ahead of hero
        const coinImg = this.assets.getAnimFrame('coinSpin', t, 8, 'runCoinGum');
        const logX = x + w - ((t * 155) % (w + 110)) + 24;
        for (let ci = 0; ci < 3; ci++) {
          const cx = logX - 18 + ci * 24;
          const cy = gY - 46 - (ci === 1 ? 12 : 0) + Math.sin(t * 6 + ci) * 2;
          if (coinImg) ctx.drawImage(coinImg, Math.round(cx), Math.round(cy), 16, 16);
        }

        // Scrolling log obstacle
        const logImg = this.assets.get('runObstacleLog');
        if (logImg) {
          ctx.drawImage(logImg, Math.round(logX), gY - 26, 38, 26);
        } else {
          ctx.fillStyle = '#6b3e22';
          ctx.fillRect(Math.round(logX), gY - 22, 26, 22);
        }

        // Relentless Chaser Drop Bear bounding right behind the hero's heels!
        const walkBear = this.assets.getAnimFrame('runnerWalkBear', t, 10, 'runBearWalk1');
        if (walkBear) {
          const chHop = Math.abs(Math.sin(t * 12)) * 6;
          ctx.save();
          ctx.translate(x + 42, Math.round(gY - chHop));
          ctx.scale(-1, 1);
          ctx.drawImage(walkBear, -24, -44, 48, 46);
          ctx.fillStyle = '#ff3b30';
          ctx.fillRect(-12, -32, 4, 3);
          ctx.fillRect(-4, -32, 4, 3);
          ctx.restore();
        }

        // Real animated side-view selected hero jumping cleanly over log!
        const heroX = x + 112;
        const distToLog = Math.abs(logX - heroX);
        const jumpLift = distToLog < 72 ? Math.cos((distToLog / 72) * (Math.PI / 2)) * 46 : 0;
        const spr =
          jumpLift > 6
            ? this.assets.get('runPlayerJump') || this.assets.get('playerUp')
            : this.assets.getAnimFrame('runnerRun', t, 11, 'playerRight');
        if (spr) {
          ctx.drawImage(spr, heroX - 24, Math.round(gY - 52 - jumpLift), 46, 52);
        }

        // Swooping winged drop bear overhead
        const flyX = x + w - ((t * 175 + 220) % (w + 130)) + 30;
        const flyBear = this.assets.getAnimFrame('runnerFlyBear', t, 8, 'bear');
        if (flyBear) {
          ctx.drawImage(flyBear, Math.round(flyX - 28), Math.round(y + 22 + Math.sin(t * 6) * 5), 56, 36);
        }
      } else {
        // Vertical bush diorama (full sepia/hue filter on PC/Tablet; fast sunset wash on Mobile!)
        const bg = this.assets.get('bgDay');
        if (bg && bg.naturalWidth > 0) {
          const useFilters = !global.DBS.PERF || global.DBS.PERF.useCanvasFilters;
          const srcW = bg.naturalWidth;
          const srcH = Math.min(bg.naturalHeight, Math.round(srcW * (h / w)));
          const srcY = Math.round((bg.naturalHeight - srcH) * 0.72);
          if (mode.id === 'overdrive' && useFilters) {
            ctx.filter = 'sepia(0.32) hue-rotate(-20deg) saturate(1.4) brightness(0.75)';
            ctx.drawImage(bg, 0, srcY, srcW, srcH, x, y, w, h);
            ctx.filter = 'none';
          } else {
            ctx.drawImage(bg, 0, srcY, srcW, srcH, x, y, w, h);
            if (mode.id === 'overdrive') {
              ctx.fillStyle = 'rgba(195, 58, 18, 0.34)';
              ctx.fillRect(x, y, w, h);
            }
          }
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
      const bigRow = h >= 54;
      ctx.font = bigRow ? '10px "PressStart2P", monospace' : '7.5px "PressStart2P", monospace';
      ctx.fillStyle = '#9ec4a2';
      ctx.fillText('HERO', x + (bigRow ? 14 : 10), y + h / 2 + 1);

      const startX = x + (bigRow ? 74 : 48);
      const gap = bigRow ? 8 : 6;
      const slotW = Math.floor((w - (bigRow ? 86 : 56) - gap * Math.max(0, chars.length - 1)) / chars.length);
      const slotH = h - 10;
      const slotY = y + 5;

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const sx = startX + i * (slotW + gap);
        const isUnlockedHero = !this.assets.isCharacterUnlocked || this.assets.isCharacterUnlocked(ch.id);
        const isSel = isUnlockedHero && ch.id === activeId;

        this._roundRectPath(ctx, sx, slotY, slotW, slotH, 6);
        ctx.fillStyle = isSel ? 'rgba(255, 210, 43, 0.22)' : isUnlockedHero ? 'rgba(22, 38, 27, 0.90)' : 'rgba(18, 22, 20, 0.86)';
        ctx.fill();
        ctx.strokeStyle = isSel ? ch.accent : isUnlockedHero ? '#2f4d36' : '#3a423d';
        ctx.lineWidth = isSel ? 2.2 : 1.2;
        ctx.stroke();

        const prevSpr = this.assets.getRaw ? this.assets.getRaw(ch.previewKey) : null;
        if (prevSpr) {
          ctx.save();
          if (!isUnlockedHero) ctx.globalAlpha = 0.28;
          ctx.drawImage(prevSpr, sx + (bigRow ? 8 : 5), slotY + 2, bigRow ? 26 : 18, slotH - 4);
          ctx.restore();
        }

        const tx = sx + (bigRow ? 40 : 26);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = bigRow ? '9.5px "PressStart2P", monospace' : '6.8px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? '#ffffff' : isUnlockedHero ? '#9fb8a2' : '#6f7a73';
        ctx.fillText(ch.name, tx, slotY + slotH * 0.36);

        ctx.font = bigRow ? '7.5px "PressStart2P", monospace' : '5.5px "PressStart2P", monospace';
        ctx.fillStyle = isSel ? ch.accent : isUnlockedHero ? '#648269' : '#c97160';
        ctx.fillText(isSel ? '★ ON' : isUnlockedHero ? 'PICK' : 'LOCKED', tx, slotY + slotH * 0.72);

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
      const isWide = W >= 820;
      const bw = isWide ? 380 : 270;
      const bh = isWide ? 56 : 46;
      const gap = isWide ? 14 : 12;
      const bx = Math.round(W / 2 - bw / 2);
      const startY = isWide ? 226 : 260;

      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 8, 0.82)';
      ctx.fillRect(0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = isWide ? '38px "PressStart2P", monospace' : '32px "PressStart2P", monospace';
      ctx.fillStyle = '#ffd22b';
      ctx.fillText('PAUSED', W / 2, isWide ? 168 : 206);

      this._drawMenuButton(ctx, bx, startY, bw, bh, '#42e66a', 'RESUME', () => {
        this._togglePause();
      });

      const gearW = isWide ? 64 : 48;
      const row2Y = startY + bh + gap;
      this._drawMenuButton(ctx, bx, row2Y, bw - gearW - 10, bh, '#ffd22b', isWide ? 'CONTROLS' : 'CONTROLS [C]', () => {
        this.setControlsModal(true);
      });
      this._drawMenuButton(ctx, bx + bw - gearW, row2Y, gearW, bh, '#e0c050', '⚙', () => {
        this.setSettingsModal(true);
      });

      const row3Y = row2Y + bh + gap;
      const isStoryStage =
        this.activeController &&
        typeof this.activeController.hasActiveStage === 'function' &&
        this.activeController.hasActiveStage();
      if (isStoryStage) {
        const halfW = Math.floor((bw - 12) / 2);
        this._drawMenuButton(ctx, bx, row3Y, halfW, bh, '#5cd6ff', 'WORLD MAP', () => {
          this.returnToStoryMap();
        });
        this._drawMenuButton(ctx, bx + bw - halfW, row3Y, halfW, bh, '#ff4b2b', 'MAIN MENU', () => {
          this.returnToMenu();
        });
      } else {
        this._drawMenuButton(ctx, bx, row3Y, bw, bh, '#ff4b2b', 'MAIN MENU', () => {
          this.returnToMenu();
        });
      }

      // Live Character Select right inside Pause for Bush Run, Overdrive & Story Mode!
      if (mode && mode.id !== 'classic') {
        const pickerW = isWide ? 520 : 410;
        const pickerH = isWide ? 58 : 46;
        this._drawHeroPickerRow(ctx, Math.round(W / 2 - pickerW / 2), row3Y + bh + 18, pickerW, pickerH);
      }

      if (!isWide) {
        ctx.font = '9px "PressStart2P", monospace';
        ctx.fillStyle = '#c2d4c2';
        ctx.fillText('PRESS [P] / [ENTER] TO RESUME', W / 2, 520);
      }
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
      this.hitRegions.length = 0;
      this.pausedByControls = false;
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
      } else if (mode.id === 'bushrun') {
        // Bush Run Game Over: Run Earnings + Hero Switcher + [PLAY AGAIN] & [GEAR SHOP]!
        const runCoins = this.activeController ? (this.activeController.coinsCollected || 0) : 0;
        const brMeta = global.DBS.BushRunMeta ? global.DBS.BushRunMeta.load() : null;
        const brBank = brMeta ? brMeta.coinBank : runCoins;
        const brMult = brMeta ? global.DBS.BushRunMeta.getPermanentMultiplier(brMeta) : 1;

        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#ffd22b';
        ctx.fillText(`+${runCoins} BUSH COINS  •  BANK: ${brBank} C  •  x${brMult} MULT`, W / 2, 362);

        this._drawHeroPickerRow(ctx, W / 2 - 205, 376, 410, 42);

        this._drawMenuButton(ctx, W / 2 - 190, 426, 224, 44, '#ffd22b', 'PLAY AGAIN [2]', () => {
          this.startNewGame();
        });
        this._drawMenuButton(ctx, W / 2 + 44, 426, 146, 44, '#62ff7a', 'GEAR SHOP', () => {
          this.setBushShopModal(true);
        });

        this._drawMenuButton(ctx, W / 2 - 190, 478, 380, 38, '#ffffff', 'MODE SELECT [1]', () => {
          this.returnToMenu();
        });

        ctx.font = '8px "PressStart2P", monospace';
        ctx.fillStyle = '#a8baa8';
        ctx.fillText('ENTER = RETRY  •  GEAR SHOP FOR UPGRADES', W / 2, 528);
      } else if (mode.id !== 'classic') {
        // Overdrive Game Over: include 1-click HERO switcher right above Play Again!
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
      ctx.font =
        label === '⚙'
          ? h >= 52
            ? '24px system-ui, sans-serif'
            : '20px system-ui, sans-serif'
          : h >= 52
          ? '15px "PressStart2P", monospace'
          : '13px "PressStart2P", monospace';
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
      utilityAnchor: document.querySelector ? document.querySelector('.utility-anchor') : null,
      padBadge: document.getElementById('hudPadBadge'),
      btnUtilityToggle: document.getElementById('btnUtilityToggle'),
      utilityDrawer: document.getElementById('utilityDrawer'),
      btnMute: document.getElementById('btnMute'),
      btnPause: document.getElementById('btnPause'),
      btnControls: document.getElementById('btnControls'),
      btnControlsClose: document.getElementById('btnControlsClose'),
      controlsModal: document.getElementById('controlsModal'),
      ctrlDeviceStatus: document.getElementById('ctrlDeviceStatus'),
      ctrlBindingList: document.getElementById('ctrlBindingList'),
      btnSettingsFab: document.getElementById('btnSettingsFab'),
      btnSettings: document.getElementById('btnSettings'),
      btnSettingsClose: document.getElementById('btnSettingsClose'),
      settingsModal: document.getElementById('settingsModal'),
      btnToggleMusic: document.getElementById('btnToggleMusic'),
      btnToggleSfx: document.getElementById('btnToggleSfx'),
      btnToggleGraphics: document.getElementById('btnToggleGraphics'),
      codeForm: document.getElementById('codeForm'),
      codeInput: document.getElementById('codeInput'),
      btnCodeApply: document.getElementById('btnCodeApply'),
      codeStatus: document.getElementById('codeStatus'),
      resetActionRow: document.getElementById('resetActionRow'),
      resetConfirmRow: document.getElementById('resetConfirmRow'),
      btnResetProgress: document.getElementById('btnResetProgress'),
      btnResetConfirm: document.getElementById('btnResetConfirm'),
      btnResetCancel: document.getElementById('btnResetCancel'),
      resetStatus: document.getElementById('resetStatus'),
      bushShopModal: document.getElementById('bushShopModal'),
      btnBushShopClose: document.getElementById('btnBushShopClose'),
      shopCoinsLabel: document.getElementById('shopCoinsLabel'),
      shopMultLabel: document.getElementById('shopMultLabel'),
      shopMissionBox: document.getElementById('shopMissionBox'),
      shopUpgradeList: document.getElementById('shopUpgradeList'),
      btnTouchToggle: document.getElementById('btnTouchToggle'),
      cabinetShell: document.getElementById('cabinetShell'),
      rotateOverlay: document.getElementById('rotateOverlay'),
      btnLockLandscape: document.getElementById('btnLockLandscape'),
      btnPortraitContinue: document.getElementById('btnPortraitContinue'),
      touchRailLeft: document.getElementById('touchRailLeft'),
      touchRailRight: document.getElementById('touchRailRight'),
      touchShoulderPause: document.getElementById('touchShoulderPause'),
      touchShoulderBack: document.getElementById('touchShoulderBack'),
      btnMobileFullscreen: document.getElementById('btnMobileFullscreen'),
      touchJoystick: document.getElementById('touchJoystick'),
      touchJoystickKnob: document.getElementById('touchJoystickKnob'),
      touchRunArrowUp: document.getElementById('touchRunArrowUp'),
      touchRunArrowDown: document.getElementById('touchRunArrowDown'),
      touchRunArrowLeft: document.getElementById('touchRunArrowLeft'),
      touchRunArrowRight: document.getElementById('touchRunArrowRight'),
      touchAct: document.getElementById('touchAct'),
      btnPlatDuck: document.getElementById('touchPlatDuck'),
      btnPlatDash: document.getElementById('touchPlatDash'),
      btnPlatJump: document.getElementById('touchPlatJump'),
      touchRunDash: document.getElementById('touchRunDash'),
      touchRunSlide: document.getElementById('touchRunSlide'),
      touchRunJump: document.getElementById('touchRunJump'),
      touchVertDash: document.getElementById('touchVertDash'),
      btnSummon: document.getElementById('touchSummon')
    };

    const game = new DropBearGame(canvas, uiRefs);
    global.DBS.instance = game;
    game.init();
  });
})(window);
