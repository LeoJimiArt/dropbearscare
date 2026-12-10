/**
 * DROP BEAR SCARE 2.0 - Unified Input Manager
 * Simultaneous Keyboard, Phone/Touch, and Controller (Gamepad API) support.
 *
 * Includes:
 * - Double-tap mini-dash detection (Left/Right tap-tap on Keyboard, Touch Pad,
 *   or Gamepad D-pad / Left Stick flick-flick!)
 * - Vertical Dodge inputs (Left/Right/Summon) AND Side-Scroller inputs (Jump/Duck)
 * - Any-key / any-button detection for the animated Startup Splash Screen
 */
(function (global) {
  'use strict';

  class InputManager {
    constructor(canvas, onUserInteraction) {
      this.canvas = canvas;
      this.onUserInteraction = onUserInteraction || function () {};

      this.keys = Object.create(null);
      this.justPressedKeys = Object.create(null);

      // Double-tap tracker (works identically across keyboard, touch, gamepad)
      this._lastTapDir = 0;
      this._lastTapTime = 0;
      this._pendingMiniDashDir = 0;

      // Touch button virtual states (multi-touch reference-counted per action!)
      this.touch = {
        left: false,
        right: false,
        up: false,
        down: false,
        summon: false,
        jump: false,
        duck: false,
        dash: false,
        confirm: false,
        back: false,
        pause: false,
        joyX: 0,
        joyY: 0,
        dragging: false,
        dragTargetX: null,
        activePointerId: null
      };
      this._touchHoldSources = Object.create(null);
      this._touchResetters = [];
      this._touchGestureMode = 'none'; // 'none' | 'vertical' | 'runner'
      this._touchJumpTapUntil = 0;
      this.touchJustPressed = {
        left: false,
        right: false,
        up: false,
        down: false,
        confirm: false,
        back: false,
        pause: false,
        jump: false,
        dash: false,
        any: false
      };

      // Gamepad states
      this.gamepadConnected = false;
      this.gamepadName = '';
      this.prevPadButtons = [];
      this.prevAxisX = 0;
      this.prevAxisY = 0;

      this.lastDevice = this._detectTouchPrimary() ? 'touch' : 'keyboard';

      // Per-frame unified snapshot
      this.state = {
        moveX: 0,
        left: false,
        right: false,
        leftPressed: false,
        rightPressed: false,
        upPressed: false,
        upHeld: false,
        downPressed: false,
        summon: false,
        jumpPressed: false,
        jumpHeld: false,
        duckHeld: false,
        miniDashDir: 0, // -1 left mini-dash, +1 right mini-dash, 0 none
        dashPressed: false, // Dedicated one-button Dash (Shift / X / K / Gamepad RB/RT)
        confirmPressed: false,
        backPressed: false,
        pausePressed: false,
        mutePressed: false,
        controlsPressed: false,
        modePrevPressed: false,
        modeNextPressed: false,
        anyPressed: false,
        dragTargetX: null
      };

      this._bindKeyboard();
      this._bindGamepadEvents();
      this._bindCanvasTouch();
    }

    _detectTouchPrimary() {
      return (
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
      );
    }

    _registerDirectionTap(dir) {
      const now = performance.now();
      const windowMs = global.DBS.CONFIG.PLAYER.doubleTapWindowMs || 265;
      if (this._lastTapDir === dir && now - this._lastTapTime <= windowMs) {
        this._pendingMiniDashDir = dir;
        // Reset so a 3rd tap doesn't immediately chain another dash
        this._lastTapDir = 0;
        this._lastTapTime = 0;
      } else {
        this._lastTapDir = dir;
        this._lastTapTime = now;
      }
    }

    _isTypingTarget(el) {
      if (!el) return false;
      const tag = (el.tagName || '').toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
    }

    _bindKeyboard() {
      window.addEventListener(
        'keydown',
        (e) => {
          const code = e.code || e.key;
          if (this._isTypingTarget(e.target) || this._isTypingTarget(document.activeElement)) {
            // Let text inputs (e.g. Settings Enter Code) handle all typing cleanly!
            if (code === 'Escape') {
              this.justPressedKeys[code] = true;
            }
            return;
          }
          if (
            ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(code) ||
            ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)
          ) {
            e.preventDefault();
          }

          if (!this.keys[code]) {
            this.justPressedKeys[code] = true;
            this.justPressedKeys.__ANY__ = true;

            if (code === 'ArrowLeft' || code === 'KeyA') {
              this._registerDirectionTap(-1);
            } else if (code === 'ArrowRight' || code === 'KeyD') {
              this._registerDirectionTap(1);
            }
          }

          this.keys[code] = true;
          this.lastDevice = 'keyboard';
          this.onUserInteraction();
        },
        { passive: false }
      );

      window.addEventListener('keyup', (e) => {
        const code = e.code || e.key;
        this.keys[code] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = Object.create(null);
        this._clearAllTouch();
      });
    }

    setTouchGestureMode(mode) {
      const next = mode === 'vertical' || mode === 'runner' ? mode : 'none';
      if (this._touchGestureMode === next) return;
      this._touchGestureMode = next;
      this._clearAllTouch();
    }

    clearTouch() {
      this._clearAllTouch();
    }

    _clearAllTouch() {
      const actions = ['left', 'right', 'up', 'down', 'summon', 'jump', 'duck', 'dash', 'confirm', 'back', 'pause'];
      for (let i = 0; i < actions.length; i++) {
        this.touch[actions[i]] = false;
      }
      this._touchHoldSources = Object.create(null);
      this._touchJumpTapUntil = 0;
      this.touch.joyX = 0;
      this.touch.joyY = 0;
      this.touch.dragging = false;
      this.touch.activePointerId = null;
      this.touch.dragTargetX = null;
      if (this._touchResetters) {
        for (let i = 0; i < this._touchResetters.length; i++) {
          this._touchResetters[i]();
        }
      }
    }

    _setTouchSource(action, sourceKey, active) {
      if (!this._touchHoldSources[action]) {
        this._touchHoldSources[action] = new Set();
      }
      const set = this._touchHoldSources[action];
      const wasActive = this.touch[action];
      if (active) set.add(sourceKey);
      else set.delete(sourceKey);
      const isNowActive = set.size > 0;
      this.touch[action] = isNowActive;

      if (isNowActive && !wasActive) {
        this.touchJustPressed.any = true;
        if (action === 'left') {
          this.touchJustPressed.left = true;
          this._registerDirectionTap(-1);
        } else if (action === 'right') {
          this.touchJustPressed.right = true;
          this._registerDirectionTap(1);
        } else if (action === 'up') {
          this.touchJustPressed.up = true;
        } else if (action === 'down') {
          this.touchJustPressed.down = true;
        } else if (action === 'jump') {
          this.touchJustPressed.jump = true;
        } else if (action === 'dash') {
          this.touchJustPressed.dash = true;
        } else if (action === 'confirm') {
          this.touchJustPressed.confirm = true;
        } else if (action === 'back') {
          this.touchJustPressed.back = true;
        } else if (action === 'pause') {
          this.touchJustPressed.pause = true;
        }
      }
    }

    _bindGamepadEvents() {
      window.addEventListener('gamepadconnected', (e) => {
        this.gamepadConnected = true;
        this.gamepadName = (e.gamepad && e.gamepad.id) || 'Controller';
        this.lastDevice = 'gamepad';
        this.onUserInteraction();
      });

      window.addEventListener('gamepaddisconnected', () => {
        const pads = this._getActiveGamepads();
        this.gamepadConnected = pads.length > 0;
        this.gamepadName = pads[0] ? pads[0].id : '';
      });
    }

    _bindCanvasTouch() {
      if (!this.canvas) return;
      // Listen on the stage container (when available) so holding left/right margins in Landscape Classic/Overdrive works too!
      const surface = this.canvas.parentElement || this.canvas;
      const verticalPointers = new Map(); // pid -> { side: 'left'|'right', startX, startY, summoned, order }
      const runnerPointers = new Map();   // pid -> { startX, startY, committed: null|'jump'|'slide'|'dash', holdTimer }
      let pointerOrder = 0;

      const isUiControlTarget = (target) => {
        if (!target || typeof target.closest !== 'function') return false;
        return !!(
          target.closest('.utility-anchor') ||
          target.closest('.modal-backdrop') ||
          target.closest('.handheld-rail') ||
          target.closest('.rotate-overlay')
        );
      };

      const syncVerticalHolds = () => {
        // Most-recently-pressed side wins for super-crisp rapid thumb alternating!
        let activeSide = null;
        let maxOrder = -1;
        let anySummon = false;
        verticalPointers.forEach((p) => {
          if (p.order > maxOrder) {
            maxOrder = p.order;
            activeSide = p.side;
          }
          if (p.summoned) anySummon = true;
        });
        this._setTouchSource('left', 'gest:vert', activeSide === 'left');
        this._setTouchSource('right', 'gest:vert', activeSide === 'right');
        this._setTouchSource('summon', 'gest:vert', anySummon);
      };

      const clearGestureState = () => {
        verticalPointers.clear();
        runnerPointers.forEach((rp) => {
          if (rp.holdTimer) clearTimeout(rp.holdTimer);
        });
        runnerPointers.clear();
      };
      this._touchResetters.push(clearGestureState);

      const getSplitMidX = () => {
        const rect = this.canvas.getBoundingClientRect();
        if (rect && rect.width > 0) return rect.left + rect.width * 0.5;
        return (window.innerWidth || 600) * 0.5;
      };

      surface.addEventListener(
        'pointerdown',
        (e) => {
          if (isUiControlTarget(e.target)) return;
          this.onUserInteraction();
          if (e.pointerType !== 'touch') return;
          this.lastDevice = 'touch';
          const pid = e.pointerId != null ? e.pointerId : 'touch';

          if (this._touchGestureMode === 'vertical') {
            // Classic & Overdrive: Hold Left half / Hold Right half + Fast Double-Tap = Dash (Overdrive) + Swipe Up = Summon!
            // (_setTouchSource automatically registers each fresh press for Overdrive fast double-tap dash!)
            const side = e.clientX < getSplitMidX() ? 'left' : 'right';
            verticalPointers.set(pid, {
              side,
              startX: e.clientX,
              startY: e.clientY,
              summoned: false,
              order: ++pointerOrder
            });
            try {
              if (surface.setPointerCapture && e.pointerId != null) surface.setPointerCapture(e.pointerId);
            } catch (err) {}
            syncVerticalHolds();
            return;
          }

          if (this._touchGestureMode === 'runner') {
            // Bush Run: Tap / Swipe Up = Jump | Swipe Down = Slide / Fast-Fall / Drop | Swipe Right (or 2nd finger) = Dash!
            if (runnerPointers.size >= 1) {
              // Second simultaneous finger tap -> Instant Dash!
              this.touchJustPressed.dash = true;
              this._vibrateTap();
              runnerPointers.set(pid, {
                startX: e.clientX,
                startY: e.clientY,
                committed: 'dash',
                holdTimer: null
              });
              return;
            }
            const rp = {
              startX: e.clientX,
              startY: e.clientY,
              committed: null,
              holdTimer: null
            };
            // Holding finger still >105ms without swiping commits a full held Jump smoothly!
            rp.holdTimer = setTimeout(() => {
              rp.holdTimer = null;
              if (runnerPointers.has(pid) && rp.committed === null && this._touchGestureMode === 'runner') {
                rp.committed = 'jump';
                this._setTouchSource('jump', `gest:run:${pid}`, true);
              }
            }, 105);
            runnerPointers.set(pid, rp);
            try {
              if (surface.setPointerCapture && e.pointerId != null) surface.setPointerCapture(e.pointerId);
            } catch (err) {}
            return;
          }
        },
        { passive: true }
      );

      surface.addEventListener(
        'pointermove',
        (e) => {
          const pid = e.pointerId != null ? e.pointerId : 'touch';

          if (this._touchGestureMode === 'vertical' && verticalPointers.has(pid)) {
            const vp = verticalPointers.get(pid);
            const newSide = e.clientX < getSplitMidX() ? 'left' : 'right';
            if (newSide !== vp.side) {
              vp.side = newSide;
              vp.order = ++pointerOrder;
            }
            if (vp.startY - e.clientY > 34) {
              vp.summoned = true;
            }
            syncVerticalHolds();
            return;
          }

          if (this._touchGestureMode === 'runner' && runnerPointers.has(pid)) {
            const rp = runnerPointers.get(pid);
            const dx = e.clientX - rp.startX;
            const dy = e.clientY - rp.startY;
            if (rp.committed === null) {
              // Swipe Down -> Slide / Fast-Fall / Drop-Through!
              if (dy > 22 && dy >= Math.abs(dx) * 1.05) {
                if (rp.holdTimer) { clearTimeout(rp.holdTimer); rp.holdTimer = null; }
                rp.committed = 'slide';
                this._touchJumpTapUntil = 0;
                this.touchJustPressed.down = true;
                this._setTouchSource('duck', `gest:run:${pid}`, true);
                this._vibrateTap();
              } else if (dx > 28 && dx >= Math.abs(dy) * 1.1) {
                // Swipe Right -> Forward Dash / Air-Dash!
                if (rp.holdTimer) { clearTimeout(rp.holdTimer); rp.holdTimer = null; }
                rp.committed = 'dash';
                this.touchJustPressed.dash = true;
                this._vibrateTap();
              } else if (dy < -24 && Math.abs(dy) >= Math.abs(dx) * 1.05) {
                // Swipe Up -> Instant Jump!
                if (rp.holdTimer) { clearTimeout(rp.holdTimer); rp.holdTimer = null; }
                rp.committed = 'jump';
                this._touchJumpTapUntil = performance.now() + 240;
                this._setTouchSource('jump', `gest:run:${pid}`, true);
                this._vibrateTap();
              }
            } else if (rp.committed === 'jump' && dy > 32) {
              // Mid-air swipe down right after jump -> Instant Fast-Fall!
              rp.committed = 'slide';
              this._touchJumpTapUntil = 0;
              this._setTouchSource('jump', `gest:run:${pid}`, false);
              this.touchJustPressed.down = true;
              this._setTouchSource('duck', `gest:run:${pid}`, true);
            }
          }
        },
        { passive: true }
      );

      const endGesture = (e) => {
        const pid = e && e.pointerId != null ? e.pointerId : 'touch';

        if (verticalPointers.has(pid)) {
          verticalPointers.delete(pid);
          syncVerticalHolds();
        }

        if (runnerPointers.has(pid)) {
          const rp = runnerPointers.get(pid);
          if (rp.holdTimer) { clearTimeout(rp.holdTimer); rp.holdTimer = null; }
          if (rp.committed === null && this._touchGestureMode === 'runner') {
            // Crisp Tap -> Full Jump / Double-Jump! (brief jumpHeld grace gives full jump arc!)
            this.touchJustPressed.jump = true;
            this._touchJumpTapUntil = performance.now() + 230;
          }
          this._setTouchSource('jump', `gest:run:${pid}`, false);
          this._setTouchSource('duck', `gest:run:${pid}`, false);
          runnerPointers.delete(pid);
        }
      };

      surface.addEventListener('pointerup', endGesture);
      surface.addEventListener('pointercancel', endGesture);
      surface.addEventListener('lostpointercapture', endGesture);
    }

    bindTouchButton(el, action) {
      if (!el) return;
      const activePointers = new Set();
      const baseKey = `${action}:${el.id || Math.random().toString(36).slice(2, 7)}`;

      const press = (e) => {
        e.preventDefault();
        this.lastDevice = 'touch';
        this.onUserInteraction();
        const pid = e.pointerId != null ? e.pointerId : 'mouse';
        if (activePointers.size === 0) {
          el.classList.add('is-active');
          this._vibrateTap();
        }
        activePointers.add(pid);
        try {
          if (el.setPointerCapture && e.pointerId != null) el.setPointerCapture(e.pointerId);
        } catch (err) {}
        this._setTouchSource(action, `${baseKey}:${pid}`, true);
      };

      const release = (e) => {
        if (e) e.preventDefault();
        const pid = e && e.pointerId != null ? e.pointerId : 'mouse';
        activePointers.delete(pid);
        this._setTouchSource(action, `${baseKey}:${pid}`, false);
        if (activePointers.size === 0) {
          el.classList.remove('is-active');
        }
      };

      el.addEventListener('pointerdown', press, { passive: false });
      el.addEventListener('pointerup', release, { passive: false });
      el.addEventListener('pointercancel', release, { passive: false });
      el.addEventListener('lostpointercapture', release, { passive: false });
      this._touchResetters.push(() => {
        activePointers.clear();
        el.classList.remove('is-active');
      });
    }

    /**
     * Smooth 360° Virtual Analog Joystick with pointer capture & deadzone tuning!
     * Feeds smooth analog `touch.joyX` / `touch.joyY` PLUS crisp directional booleans (`left/right/up/down`).
     */
    bindTouchJoystick(baseEl, knobEl) {
      if (!baseEl) return;
      let activePid = null;
      const joyKey = `joy:${baseEl.id || 'main'}`;

      const applyStick = (nx, ny, dxPx, dyPx, active) => {
        // Clamp unit vector cleanly within circle
        const mag = Math.hypot(nx, ny);
        const clampedMag = Math.min(1, mag);
        const ux = mag > 0.0001 ? (nx / mag) * clampedMag : 0;
        const uy = mag > 0.0001 ? (ny / mag) * clampedMag : 0;

        // Smooth analog deadzone (0.16)
        const dead = 0.16;
        let outX = 0;
        let outY = 0;
        if (clampedMag > dead) {
          const scaled = (clampedMag - dead) / (1 - dead);
          outX = (ux / clampedMag) * scaled;
          outY = (uy / clampedMag) * scaled;
        }

        this.touch.joyX = active ? outX : 0;
        this.touch.joyY = active ? outY : 0;

        // Directional actuation: responsive horizontal (0.22), deliberate vertical (0.40) to prevent accidental crouch while running!
        const ax = Math.abs(outX);
        const ay = Math.abs(outY);
        const left = active && outX < -0.22 && ax >= ay * 0.42;
        const right = active && outX > 0.22 && ax >= ay * 0.42;
        const up = active && outY < -0.40 && ay >= ax * 0.52;
        const down = active && outY > 0.40 && ay >= ax * 0.52;

        this._setTouchSource('left', joyKey, left);
        this._setTouchSource('right', joyKey, right);
        this._setTouchSource('up', joyKey, up);
        this._setTouchSource('down', joyKey, down);

        baseEl.classList.toggle('is-active', !!active);
        baseEl.setAttribute('data-joy-left', left ? '1' : '0');
        baseEl.setAttribute('data-joy-right', right ? '1' : '0');
        baseEl.setAttribute('data-joy-up', up ? '1' : '0');
        baseEl.setAttribute('data-joy-down', down ? '1' : '0');
        if (knobEl) {
          knobEl.style.transform = `translate3d(${Math.round(dxPx)}px, ${Math.round(dyPx)}px, 0)`;
        }
      };

      const updateFromEvent = (e) => {
        const rect = baseEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const maxR = Math.min(rect.width, rect.height) * 0.34;
        const rawDx = e.clientX - cx;
        const rawDy = e.clientY - cy;
        const dist = Math.hypot(rawDx, rawDy);
        const clampDist = Math.min(maxR, dist);
        const dxPx = dist > 0.001 ? (rawDx / dist) * clampDist : 0;
        const dyPx = dist > 0.001 ? (rawDy / dist) * clampDist : 0;
        const nx = maxR > 0 ? dxPx / maxR : 0;
        const ny = maxR > 0 ? dyPx / maxR : 0;
        applyStick(nx, ny, dxPx, dyPx, true);
      };

      const resetStick = () => {
        activePid = null;
        applyStick(0, 0, 0, 0, false);
      };

      baseEl.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          this.lastDevice = 'touch';
          this.onUserInteraction();
          const pid = e.pointerId != null ? e.pointerId : 'mouse';
          if (activePid !== null && activePid !== pid) return;
          activePid = pid;
          try {
            if (baseEl.setPointerCapture && e.pointerId != null) baseEl.setPointerCapture(e.pointerId);
          } catch (err) {}
          this._vibrateTap();
          updateFromEvent(e);
        },
        { passive: false }
      );

      baseEl.addEventListener(
        'pointermove',
        (e) => {
          const pid = e.pointerId != null ? e.pointerId : 'mouse';
          if (activePid !== pid) return;
          e.preventDefault();
          updateFromEvent(e);
        },
        { passive: false }
      );

      const endStick = (e) => {
        const pid = e && e.pointerId != null ? e.pointerId : 'mouse';
        if (activePid !== pid) return;
        if (e) e.preventDefault();
        resetStick();
      };

      baseEl.addEventListener('pointerup', endStick, { passive: false });
      baseEl.addEventListener('pointercancel', endStick, { passive: false });
      baseEl.addEventListener('lostpointercapture', endStick, { passive: false });
      this._touchResetters.push(resetStick);
    }

    /**
     * Pro-grade 4-way / 8-way Thumb-Roll D-Pad with pointer capture!
     * Rolling your thumb across Left/Right/Up/Down transitions smoothly without lifting.
     */
    bindTouchDpad(dpadEl, armEls) {
      if (!dpadEl) return;
      const arms = armEls || {};
      const pointers = new Map(); // pointerId -> { left, right, up, down }
      const dpadKey = `dpad:${dpadEl.id || 'main'}`;

      const syncDpadVisuals = () => {
        const agg = { left: false, right: false, up: false, down: false };
        pointers.forEach((dirs) => {
          if (dirs.left) agg.left = true;
          if (dirs.right) agg.right = true;
          if (dirs.up) agg.up = true;
          if (dirs.down) agg.down = true;
        });
        const names = ['left', 'right', 'up', 'down'];
        for (let i = 0; i < names.length; i++) {
          const dir = names[i];
          this._setTouchSource(dir, dpadKey, agg[dir]);
          if (arms[dir]) arms[dir].classList.toggle('is-active', agg[dir]);
        }
      };

      const resolveDirs = (e, allowDirectArm) => {
        const rect = dpadEl.getBoundingClientRect();
        const dirs = { left: false, right: false, up: false, down: false };
        if (!rect.width || !rect.height) return dirs;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const nx = (e.clientX - cx) / (rect.width * 0.5);
        const ny = (e.clientY - cy) / (rect.height * 0.5);
        const dist = Math.hypot(nx, ny);

        // If tapped directly on a labeled arm button near center, respect that exact arm cleanly!
        if (allowDirectArm && dist < 0.28 && e.target && e.target.getAttribute) {
          const direct = e.target.getAttribute('data-dpad-dir');
          if (direct && direct in dirs) {
            dirs[direct] = true;
            return dirs;
          }
        }

        if (dist < 0.16) return dirs;

        // Crisp 4-way primary + comfortable diagonals (0.46 ratio avoids accidental vertical drift while running!)
        const ax = Math.abs(nx);
        const ay = Math.abs(ny);
        if (ax >= ay * 0.46 && ax > 0.18) {
          if (nx < 0) dirs.left = true;
          else dirs.right = true;
        }
        if (ay >= ax * 0.46 && ay > 0.18) {
          if (ny < 0) dirs.up = true;
          else dirs.down = true;
        }
        return dirs;
      };

      dpadEl.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          this.lastDevice = 'touch';
          this.onUserInteraction();
          const pid = e.pointerId != null ? e.pointerId : 'mouse';
          try {
            if (dpadEl.setPointerCapture && e.pointerId != null) dpadEl.setPointerCapture(e.pointerId);
          } catch (err) {}
          pointers.set(pid, resolveDirs(e, true));
          this._vibrateTap();
          syncDpadVisuals();
        },
        { passive: false }
      );

      dpadEl.addEventListener(
        'pointermove',
        (e) => {
          const pid = e.pointerId != null ? e.pointerId : 'mouse';
          if (!pointers.has(pid)) return;
          e.preventDefault();
          pointers.set(pid, resolveDirs(e, false));
          syncDpadVisuals();
        },
        { passive: false }
      );

      const endPointer = (e) => {
        const pid = e && e.pointerId != null ? e.pointerId : 'mouse';
        if (!pointers.has(pid)) return;
        e.preventDefault();
        pointers.delete(pid);
        syncDpadVisuals();
      };

      dpadEl.addEventListener('pointerup', endPointer, { passive: false });
      dpadEl.addEventListener('pointercancel', endPointer, { passive: false });
      dpadEl.addEventListener('lostpointercapture', endPointer, { passive: false });
      this._touchResetters.push(() => {
        pointers.clear();
        const names = ['left', 'right', 'up', 'down'];
        for (let i = 0; i < names.length; i++) {
          if (arms[names[i]]) arms[names[i]].classList.remove('is-active');
        }
      });
    }

    _vibrateTap() {
      try {
        if (navigator.vibrate) navigator.vibrate(10);
      } catch (e) {}
    }

    _getActiveGamepads() {
      if (!navigator.getGamepads) return [];
      const list = navigator.getGamepads();
      const active = [];
      for (let i = 0; i < list.length; i++) {
        if (list[i] && list[i].connected) active.push(list[i]);
      }
      return active;
    }

    _kDown(...codes) {
      for (let i = 0; i < codes.length; i++) {
        if (this.keys[codes[i]]) return true;
      }
      return false;
    }

    _kJust(...codes) {
      for (let i = 0; i < codes.length; i++) {
        if (this.justPressedKeys[codes[i]]) return true;
      }
      return false;
    }

    update() {
      const s = this.state;

      // 1. Keyboard
      const kbLeft = this._kDown('ArrowLeft', 'KeyA');
      const kbRight = this._kDown('ArrowRight', 'KeyD');
      const kbLeftJust = this._kJust('ArrowLeft', 'KeyA');
      const kbRightJust = this._kJust('ArrowRight', 'KeyD');
      const kbUpHeld = this._kDown('ArrowUp', 'KeyW');
      const kbUpJust = this._kJust('ArrowUp', 'KeyW');
      const kbDownJust = this._kJust('ArrowDown', 'KeyS');
      const kbSummon = this._kDown('Digit3', 'Numpad3', 'Space', 'ArrowUp', 'KeyW');
      const kbJumpHeld = this._kDown('Space', 'ArrowUp', 'KeyW', 'Digit3', 'Numpad3');
      const kbJumpJust = this._kJust('Space', 'ArrowUp', 'KeyW', 'Digit3', 'Numpad3');
      const kbDuckHeld = this._kDown('ArrowDown', 'KeyS');
      const kbDashJust = this._kJust('ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK');
      const kbConfirmJust = this._kJust('Digit2', 'Numpad2', 'Enter', 'Space');
      const kbBackJust = this._kJust('Digit1', 'Numpad1', 'Backspace');
      const kbPauseJust = this._kJust('Escape', 'KeyP');
      const kbMuteJust = this._kJust('KeyM');
      const kbControlsJust = this._kJust('KeyC', 'KeyH');
      const kbModePrevJust = this._kJust('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW');
      const kbModeNextJust = this._kJust('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS');
      const kbAnyJust = !!this.justPressedKeys.__ANY__;

      // 2. Gamepad
      let padMoveX = 0;
      let padLeft = false;
      let padRight = false;
      let padSummon = false;
      let padJumpHeld = false;
      let padJumpJust = false;
      let padDuckHeld = false;
      let padDashJust = false;
      let padConfirmJust = false;
      let padBackJust = false;
      let padPauseJust = false;
      let padControlsJust = false;
      let padModePrevJust = false;
      let padModeNextJust = false;
      let padLeftJust = false;
      let padRightJust = false;
      let padUpJust = false;
      let padUpHeld = false;
      let padDownJust = false;
      let padAnyJust = false;

      const pads = this._getActiveGamepads();
      if (pads.length > 0) {
        const pad = pads[0];
        this.gamepadConnected = true;
        this.gamepadName = pad.id || 'Controller';

        const btns = pad.buttons || [];
        const isDown = (idx) => !!(btns[idx] && (btns[idx].pressed || btns[idx].value > 0.5));
        const wasDown = (idx) => !!this.prevPadButtons[idx];
        const just = (idx) => isDown(idx) && !wasDown(idx);

        for (let i = 0; i < btns.length; i++) {
          if (just(i)) {
            padAnyJust = true;
            break;
          }
        }

        const axX = pad.axes && pad.axes.length > 0 ? pad.axes[0] : 0;
        const axY = pad.axes && pad.axes.length > 1 ? pad.axes[1] : 0;
        const deadzone = 0.22;

        if (Math.abs(axX) > deadzone) {
          padMoveX = ((Math.abs(axX) - deadzone) / (1 - deadzone)) * Math.sign(axX);
          padLeft = axX < -deadzone;
          padRight = axX > deadzone;
          this.lastDevice = 'gamepad';
        }

        // Stick flick & D-pad double-tap detection for mini-dash
        const stickLeftFlick = axX < -0.62 && this.prevAxisX >= -0.62;
        const stickRightFlick = axX > 0.62 && this.prevAxisX <= 0.62;
        const dpadLeftJust = just(14);
        const dpadRightJust = just(15);

        if (dpadLeftJust || stickLeftFlick) this._registerDirectionTap(-1);
        if (dpadRightJust || stickRightFlick) this._registerDirectionTap(1);

        if (isDown(14)) {
          padLeft = true;
          padMoveX = -1;
          this.lastDevice = 'gamepad';
        }
        if (isDown(15)) {
          padRight = true;
          padMoveX = 1;
          this.lastDevice = 'gamepad';
        }

        // Optimised for PS5 DualSense Standard Gamepad Mapping:
        //  0=✕ Cross (Jump/Confirm) | 1=○ Circle (Slide/Duck/Back) | 2=□ Square (Dash/Summon)
        //  3=△ Triangle (Summon)    | 4=L1, 5=R1, 7=R2 (Dash)      | 6=L2 (Slide/Duck)
        //  8=Create (Back)          | 9=Options (Pause)             | 17=Touchpad (Controls)
        padSummon = isDown(2) || isDown(3) || isDown(5) || isDown(7) || isDown(12);
        padJumpHeld = isDown(0) || isDown(12);
        padJumpJust = just(0) || just(12);
        padDuckHeld = isDown(1) || isDown(6) || isDown(13) || axY > 0.55;
        padDashJust = just(2) || just(4) || just(5) || just(7);
        padConfirmJust = just(0) || just(9);
        padBackJust = just(1) || just(8);
        padPauseJust = just(9);
        padControlsJust = just(17);

        const stickUpJust = axY < -0.55 && this.prevAxisY >= -0.55;
        const stickDownJust = axY > 0.55 && this.prevAxisY <= 0.55;

        padLeftJust = dpadLeftJust || stickLeftFlick;
        padRightJust = dpadRightJust || stickRightFlick;
        padUpJust = just(12) || stickUpJust;
        padUpHeld = isDown(12) || axY < -0.55;
        padDownJust = just(13) || stickDownJust;

        padModePrevJust = padLeftJust || padUpJust;
        padModeNextJust = padRightJust || padDownJust;

        if (padAnyJust) {
          this.lastDevice = 'gamepad';
          this.onUserInteraction();
        }

        this.prevPadButtons = btns.map((b) => !!(b && (b.pressed || b.value > 0.5)));
        this.prevAxisX = axX;
        this.prevAxisY = axY;
      } else {
        this.gamepadConnected = false;
      }

      // 3. Combine snapshot
      s.left = kbLeft || this.touch.left || padLeft;
      s.right = kbRight || this.touch.right || padRight;
      s.leftPressed = kbLeftJust || this.touchJustPressed.left || padLeftJust;
      s.rightPressed = kbRightJust || this.touchJustPressed.right || padRightJust;
      s.upPressed = kbUpJust || this.touchJustPressed.up || padUpJust;
      s.upHeld = kbUpHeld || this.touch.up || padUpHeld;
      s.downPressed = kbDownJust || this.touchJustPressed.down || padDownJust;

      let moveX = 0;
      if (kbLeft) moveX -= 1;
      if (kbRight) moveX += 1;
      if (moveX === 0) {
        if (Math.abs(this.touch.joyX || 0) > 0.01) {
          moveX = this.touch.joyX;
        } else {
          if (this.touch.left) moveX -= 1;
          if (this.touch.right) moveX += 1;
        }
      }
      if (moveX === 0 && padMoveX !== 0) moveX = padMoveX;
      s.moveX = Math.max(-1, Math.min(1, moveX));

      const tapJumpHeld = !this.touch.duck && performance.now() < (this._touchJumpTapUntil || 0);
      s.summon = kbSummon || this.touch.summon || padSummon;
      s.jumpHeld = kbJumpHeld || this.touch.jump || tapJumpHeld || padJumpHeld;
      s.jumpPressed = kbJumpJust || this.touchJustPressed.jump || padJumpJust;
      s.duckHeld = kbDuckHeld || this.touch.duck || this.touch.down || padDuckHeld;

      s.miniDashDir = this._pendingMiniDashDir;
      this._pendingMiniDashDir = 0;
      s.dashPressed = kbDashJust || this.touchJustPressed.dash || padDashJust;

      s.confirmPressed = kbConfirmJust || this.touchJustPressed.confirm || padConfirmJust;
      s.backPressed = kbBackJust || this.touchJustPressed.back || padBackJust;
      s.pausePressed = kbPauseJust || this.touchJustPressed.pause || padPauseJust;
      s.mutePressed = kbMuteJust;
      s.controlsPressed = kbControlsJust || padControlsJust;
      s.modePrevPressed = kbModePrevJust || this.touchJustPressed.left || this.touchJustPressed.up || padModePrevJust;
      s.modeNextPressed = kbModeNextJust || this.touchJustPressed.right || this.touchJustPressed.down || padModeNextJust;
      s.anyPressed = kbAnyJust || this.touchJustPressed.any || padAnyJust;
      s.dragTargetX = this.touch.dragging ? this.touch.dragTargetX : null;

      // Clear momentary latches
      this.justPressedKeys = Object.create(null);
      this.touchJustPressed.left = false;
      this.touchJustPressed.right = false;
      this.touchJustPressed.up = false;
      this.touchJustPressed.down = false;
      this.touchJustPressed.confirm = false;
      this.touchJustPressed.back = false;
      this.touchJustPressed.pause = false;
      this.touchJustPressed.jump = false;
      this.touchJustPressed.dash = false;
      this.touchJustPressed.any = false;

      return s;
    }

    vibrate(ms, gamepadMagnitude) {
      try {
        if (navigator.vibrate) navigator.vibrate(ms);
      } catch (e) {}

      try {
        const pads = this._getActiveGamepads();
        if (pads.length > 0 && pads[0].vibrationActuator && pads[0].vibrationActuator.playEffect) {
          pads[0].vibrationActuator
            .playEffect('dual-rumble', {
              startDelay: 0,
              duration: ms,
              weakMagnitude: gamepadMagnitude || 0.35,
              strongMagnitude: (gamepadMagnitude || 0.35) * 0.7
            })
            .catch(() => {});
        }
      } catch (e) {}
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.InputManager = InputManager;
})(window);
