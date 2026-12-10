/**
 * DROP BEAR SCARE 2.0 - Audio Manager
 * Uses pooled HTMLAudioElement instances so all built-in AND new CC0 retro WAV
 * music tracks & SFX load reliably directly from file://index.html (zero CORS).
 *
 * Music Tracks:
 *  - 'main'      : levels by gumbell low.mp3 (Classic & Overdrive Daylight/Dusk)
 *  - 'intense'   : Tagirijus - 8 Bit Core.mp3 (Overdrive Night/Blood Moon & Bush Run)
 *  - 'overworld' : assets/audio/music_overworld.wav (Bright Australian Bush Map theme!)
 *  - 'story'     : assets/audio/music_story.wav (Upbeat Nintendo-style Story Adventure theme!)
 */
(function (global) {
  'use strict';

  const AUDIO_STORAGE_KEY = 'dropbear_audio_v1';

  class AudioManager {
    constructor() {
      const savedAudio = this._loadAudioPrefs();
      this.musicMuted = !!savedAudio.musicMuted;
      this.sfxMuted = !!savedAudio.sfxMuted;
      this.muted = this.musicMuted && this.sfxMuted;
      this.unlocked = false;
      this.currentTrackKey = null;

      this.tracks = {
        main: this._createTrack('levels by gumbell low.mp3', 0.48),
        intense: this._createTrack('Tagirijus - 8 Bit Core.mp3', 0.34),
        overworld: this._createTrack('assets/audio/music_overworld.m4a', 0.48),
        story: this._createTrack('assets/audio/music_story.m4a', 0.46),
        gorge: this._createTrack('assets/audio/music_gorge.m4a', 0.46),
        billabong: this._createTrack('assets/audio/music_billabong.m4a', 0.48),
        hollow: this._createTrack('assets/audio/music_hollow.m4a', 0.48),
        starlight: this._createTrack('assets/audio/music_starlight.m4a', 0.48),
        space: this._createTrack('assets/audio/music_space.m4a', 0.50),
        trip: this._createTrack('assets/audio/music_trip.m4a', 0.50),
        boss: this._createTrack('assets/audio/music_boss.m4a', 0.48)
      };
      this._fadeRaf = null;
      this._fadeInterval = null;
      this._ducked = false;

      // Mobile-optimized SFX specs: decoded into zero-latency Web Audio buffers over HTTP(S),
      // with lazy on-demand HTMLAudio fallback ONLY when running directly from file://!
      this._sfxSpecs = {
        move: { src: 'SFX_Jump_22.wav', size: 2, volume: 0.30, minGapMs: 42 },
        rustle: { src: 'treenoise.mp3', size: 2, volume: 0.14, minGapMs: 65 },
        roar: { src: 'bear1.m4a', size: 2, volume: 0.70, minGapMs: 120 },
        coin: { src: 'assets/audio/sfx_coin.wav', size: 3, volume: 0.36, minGapMs: 36 },
        stomp: { src: 'assets/audio/sfx_stomp.wav', size: 2, volume: 0.55, minGapMs: 45 },
        spring: { src: 'assets/audio/sfx_spring.wav', size: 2, volume: 0.48, minGapMs: 50 },
        crate: { src: 'assets/audio/sfx_crate.wav', size: 2, volume: 0.50, minGapMs: 50 },
        star: { src: 'assets/audio/sfx_star.wav', size: 2, volume: 0.52, minGapMs: 60 },
        dash: { src: 'assets/audio/sfx_dash.wav', size: 2, volume: 0.42, minGapMs: 50 },
        clear: { src: 'assets/audio/sfx_clear.wav', size: 1, volume: 0.58, minGapMs: 150 },
        blip: { src: 'assets/audio/sfx_blip.wav', size: 2, volume: 0.24, minGapMs: 40 }
      };
      this.pools = Object.create(null);
      this._sfxBuffers = Object.create(null);
      this._sfxLoading = Object.create(null);
      this._lastSfxTime = Object.create(null);
      this._canFetchBuffers =
        typeof global.fetch === 'function' &&
        (!global.location || global.location.protocol !== 'file:');
      this._isIOS =
        typeof navigator !== 'undefined' &&
        (/iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

      this.synthCtx = null;
      this._applyChannelMutes();
    }

    _loadAudioPrefs() {
      try {
        const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return {
              musicMuted: !!parsed.musicMuted,
              sfxMuted: !!parsed.sfxMuted
            };
          }
        }
      } catch (e) {}
      return { musicMuted: false, sfxMuted: false };
    }

    _saveAudioPrefs() {
      try {
        localStorage.setItem(
          AUDIO_STORAGE_KEY,
          JSON.stringify({ musicMuted: this.musicMuted, sfxMuted: this.sfxMuted })
        );
      } catch (e) {}
    }

    _applyChannelMutes() {
      this.muted = this.musicMuted && this.sfxMuted;
      Object.values(this.tracks).forEach((t) => {
        t.muted = this.musicMuted;
      });
      Object.values(this.pools).forEach((p) => {
        p.items.forEach((a) => {
          a.muted = this.sfxMuted;
        });
      });
    }

    _createTrack(src, volume) {
      // Lazy-loaded track: never downloads until actually played (saves ~35MB+ mobile boot!)
      const audio = new Audio();
      audio._lazySrc = src;
      audio._srcAssigned = false;
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = volume;
      audio._baseVolume = volume;
      return audio;
    }

    _ensureTrackLoaded(track) {
      if (!track || track._srcAssigned) return;
      track._srcAssigned = true;
      track.preload = 'auto';
      track.src = track._lazySrc;
    }

    _getOrCreatePool(key) {
      if (this.pools[key]) return this.pools[key];
      const spec = this._sfxSpecs[key];
      if (!spec) return null;
      const items = [];
      for (let i = 0; i < spec.size; i++) {
        const a = new Audio();
        a.src = spec.src;
        a.preload = 'auto';
        a.volume = spec.volume;
        a._baseVolume = spec.volume;
        a.muted = this.sfxMuted;
        items.push(a);
      }
      const pool = { items, index: 0, baseVolume: spec.volume };
      this.pools[key] = pool;
      return pool;
    }

    _ensureSynthCtx() {
      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx && !this.synthCtx) this.synthCtx = new AudioCtx();
      } catch (e) {}
      return this.synthCtx;
    }

    _loadWebAudioSfxBuffer(key) {
      if (!this._canFetchBuffers || this._sfxBuffers[key] || this._sfxLoading[key]) return;
      const spec = this._sfxSpecs[key];
      const ctx = this._ensureSynthCtx();
      if (!spec || !ctx || typeof ctx.decodeAudioData !== 'function') return;

      this._sfxLoading[key] = true;
      global
        .fetch(spec.src)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          if (!buf) return null;
          return new Promise((resolve) => {
            try {
              const p = ctx.decodeAudioData(
                buf,
                (decoded) => resolve(decoded),
                () => resolve(null)
              );
              if (p && typeof p.then === 'function') {
                p.then(resolve).catch(() => resolve(null));
              }
            } catch (e) {
              resolve(null);
            }
          });
        })
        .then((decoded) => {
          if (decoded) this._sfxBuffers[key] = decoded;
        })
        .catch(() => {})
        .finally(() => {
          this._sfxLoading[key] = false;
        });
    }

    _preloadAllWebAudioSfx() {
      if (!this._canFetchBuffers) return;
      const keys = Object.keys(this._sfxSpecs);
      for (let i = 0; i < keys.length; i++) {
        this._loadWebAudioSfxBuffer(keys[i]);
      }
    }

    unlock() {
      const ctx = this._ensureSynthCtx();
      if (ctx && ctx.state === 'suspended') {
        try {
          ctx.resume().catch(() => {});
        } catch (e) {}
      }
      this._preloadAllWebAudioSfx();

      if (this.unlocked) return;
      this.unlocked = true;

      if (!this.musicMuted && this.currentTrackKey) {
        this.playMusic(this.currentTrackKey, true);
      }
    }

    /**
     * Attempts to start music immediately on the startup splash screen.
     * If the browser holds autoplay until first user gesture, queues the track
     * and seamlessly starts it on the very first pointer/touch/key event!
     */
    tryAutoplay(key) {
      const target = this.tracks[key];
      if (!target) return;
      this.currentTrackKey = key;
      if (this.musicMuted) return;

      this._ensureSynthCtx();
      this._ensureTrackLoaded(target);

      target.muted = false;
      target.volume = target._baseVolume * (this._ducked ? 0.35 : 1.0);
      const p = target.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.unlocked = true;
          if (this.synthCtx && this.synthCtx.state === 'suspended') {
            this.synthCtx.resume().catch(() => {});
          }
          this._preloadAllWebAudioSfx();
        }).catch(() => {
          // Browser held autoplay until first interaction — unlock silently on first gesture!
          if (!this._autoplayGestureBound) {
            this._autoplayGestureBound = true;
            const resumeOnce = () => {
              window.removeEventListener('pointerdown', resumeOnce, true);
              window.removeEventListener('keydown', resumeOnce, true);
              window.removeEventListener('touchstart', resumeOnce, true);
              this._autoplayGestureBound = false;
              this.unlock();
            };
            window.addEventListener('pointerdown', resumeOnce, true);
            window.addEventListener('keydown', resumeOnce, true);
            window.addEventListener('touchstart', resumeOnce, true);
          }
        });
      } else {
        this.unlocked = true;
        this._preloadAllWebAudioSfx();
      }
    }

    setMusicMuted(muted) {
      this.musicMuted = !!muted;
      this._applyChannelMutes();
      this._saveAudioPrefs();
      if (this.musicMuted) {
        if (this._fadeInterval) {
          clearInterval(this._fadeInterval);
          this._fadeInterval = null;
        }
        Object.values(this.tracks).forEach((t) => {
          try {
            t.pause();
          } catch (e) {}
        });
      } else if (this.unlocked && this.currentTrackKey) {
        this.playMusic(this.currentTrackKey, true);
      }
      return this.musicMuted;
    }

    toggleMusicMute() {
      return this.setMusicMuted(!this.musicMuted);
    }

    setSfxMuted(muted) {
      this.sfxMuted = !!muted;
      this._applyChannelMutes();
      this._saveAudioPrefs();
      return this.sfxMuted;
    }

    toggleSfxMute() {
      return this.setSfxMuted(!this.sfxMuted);
    }

    setMuted(muted) {
      const m = !!muted;
      this.musicMuted = m;
      this.sfxMuted = m;
      this._applyChannelMutes();
      this._saveAudioPrefs();
      if (m) {
        Object.values(this.tracks).forEach((t) => {
          try {
            t.pause();
          } catch (e) {}
        });
      } else if (this.unlocked && this.currentTrackKey) {
        this.playMusic(this.currentTrackKey, true);
      }
    }

    toggleMute() {
      const next = !(this.musicMuted && this.sfxMuted);
      this.setMuted(next);
      return this.muted;
    }

    playMusic(key, forceResume) {
      const target = this.tracks[key];
      if (!target) return;

      if (this.currentTrackKey === key && !forceResume && !target.paused) return;

      if (this._fadeInterval) {
        clearInterval(this._fadeInterval);
        this._fadeInterval = null;
      }

      const prevKey = this.currentTrackKey;
      const prevTrack = prevKey && prevKey !== key ? this.tracks[prevKey] : null;
      this.currentTrackKey = key;

      // Immediately pause any tracks other than the incoming & outgoing crossfade pair
      Object.entries(this.tracks).forEach(([k, track]) => {
        if (k !== key && track !== prevTrack) {
          try {
            track.pause();
            track.currentTime = 0;
          } catch (e) {}
        }
      });

      if (this.musicMuted || !this.unlocked) {
        if (prevTrack) {
          try {
            prevTrack.pause();
            prevTrack.currentTime = 0;
          } catch (e) {}
        }
        return;
      }

      const duckMult = this._ducked ? 0.35 : 1.0;
      const targetVol = target._baseVolume * duckMult;
      this._ensureTrackLoaded(target);
      target.muted = this.musicMuted;

      // Silky 320ms crossfade on desktop/Android; instant zero-timer swap on iOS (where HTMLAudio volume is hardware-controlled)!
      if (prevTrack && !prevTrack.paused && !this._isIOS) {
        const startPrevVol = prevTrack.volume;
        target.volume = 0.01;
        const p = target.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});

        let step = 0;
        const steps = 10;
        this._fadeInterval = setInterval(() => {
          step++;
          const ratio = step / steps;
          try {
            prevTrack.volume = Math.max(0, startPrevVol * (1 - ratio));
            target.volume = Math.min(1, targetVol * ratio);
          } catch (e) {}
          if (step >= steps) {
            clearInterval(this._fadeInterval);
            this._fadeInterval = null;
            try {
              prevTrack.pause();
              prevTrack.currentTime = 0;
              prevTrack.volume = prevTrack._baseVolume;
              target.volume = target._baseVolume * (this._ducked ? 0.35 : 1.0);
            } catch (e) {}
          }
        }, 32);
      } else {
        if (prevTrack) {
          try {
            prevTrack.pause();
            prevTrack.currentTime = 0;
          } catch (e) {}
        }
        target.volume = targetVol;
        const p = target.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }

    duckMusic(ducked) {
      this._ducked = !!ducked;
      Object.values(this.tracks).forEach((track) => {
        track.volume = this._ducked ? track._baseVolume * 0.35 : track._baseVolume;
      });
    }

    playSfx(key, opts) {
      if (this.sfxMuted) return;
      if (!this.unlocked && !(opts && opts.allowPreUnlock)) return;
      const spec = this._sfxSpecs[key];
      if (!spec) return;

      // Debounce rapid-fire SFX so 20 overlapping coins/footsteps never spike mobile audio!
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const minGap = spec.minGapMs || 35;
      if (this._lastSfxTime[key] && nowMs - this._lastSfxTime[key] < minGap) {
        return;
      }
      this._lastSfxTime[key] = nowMs;

      const vol = opts && opts.volume != null ? opts.volume : spec.volume;
      const rate = opts && opts.rate != null ? opts.rate : 1.0;

      // FAST PATH (iOS / Mobile / Web): Zero-latency Web Audio API AudioBufferSourceNode!
      // Eliminates main-thread CoreAudio/HTMLAudioElement stalls completely!
      const buf = this._sfxBuffers[key];
      if (buf && this.synthCtx) {
        try {
          const ctx = this.synthCtx;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          const srcNode = ctx.createBufferSource();
          const gainNode = ctx.createGain();
          srcNode.buffer = buf;
          srcNode.playbackRate.value = Math.max(0.5, Math.min(2.0, rate));
          gainNode.gain.value = Math.max(0, Math.min(1, vol));
          srcNode.connect(gainNode);
          gainNode.connect(ctx.destination);
          srcNode.start(0);
          return;
        } catch (e) {}
      }

      // Kick off async Web Audio decode if running over HTTP(S)
      if (this._canFetchBuffers) {
        this._loadWebAudioSfxBuffer(key);
        // On iOS, never stall the main render thread with HTMLAudioElement SFX while Web Audio decodes!
        if (this._isIOS) return;
      }

      // Fallback for file:// (local index.html without HTTP server)
      const pool = this._getOrCreatePool(key);
      if (!pool) return;
      const audio = pool.items[pool.index];
      pool.index = (pool.index + 1) % pool.items.length;

      try {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = vol;
        audio.playbackRate = rate;
        audio.muted = this.sfxMuted;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!this.unlocked) this.unlocked = true;
          }).catch(() => {});
        }
      } catch (e) {}
    }

    playTone(type) {
      if (this.sfxMuted || !this.unlocked) return;
      // Prefer rich dedicated WAV SFX when mapped!
      if (type === 'dash') {
        this.playSfx('dash');
        return;
      }
      if (type === 'stageUp') {
        this.playSfx('star');
        return;
      }

      if (!this.synthCtx) return;
      try {
        const ctx = this.synthCtx;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'ui') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(780, now + 0.055);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (type === 'start') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(330, now);
          osc.frequency.setValueAtTime(440, now + 0.06);
          osc.frequency.setValueAtTime(660, now + 0.12);
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now);
          osc.stop(now + 0.23);
        } else if (type === 'closeCall') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(680, now);
          osc.frequency.exponentialRampToValueAtTime(1120, now + 0.12);
          gain.gain.setValueAtTime(0.085, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now);
          osc.stop(now + 0.15);
        } else if (type === 'shield') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.setValueAtTime(587, now + 0.06);
          osc.frequency.setValueAtTime(880, now + 0.12);
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.start(now);
          osc.stop(now + 0.25);
        } else if (type === 'shieldBreak') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.21);
        }
      } catch (e) {}
    }

    // Musical ascending pentatonic starlight chime for Starlight Stampede multi-colored coin chains!
    playStarNote(chainIndex, isRainbow) {
      if (this.sfxMuted || !this.unlocked || !this.synthCtx) return;
      try {
        const ctx = this.synthCtx;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
        const freq = scale[Math.min(scale.length - 1, Math.max(0, chainIndex % scale.length))];
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isRainbow ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        if (isRainbow) {
          osc.frequency.setValueAtTime(freq * 1.25, now + 0.045);
          osc.frequency.setValueAtTime(freq * 1.5, now + 0.09);
        } else {
          osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.09);
        }
        gain.gain.setValueAtTime(isRainbow ? 0.09 : 0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (isRainbow ? 0.19 : 0.12));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + (isRainbow ? 0.20 : 0.13));
      } catch (e) {}
    }

    // Surreal N64 cosmic warble chime for Rainbow Mushroom & 3D Campfire Visions!
    playTripChime(visionIdx) {
      if (this.sfxMuted || !this.unlocked || !this.synthCtx) return;
      try {
        const ctx = this.synthCtx;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const base = [392.0, 440.0, 523.25, 587.33, 659.25][(visionIdx || 0) % 5];
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 2.0, now + 0.34);
        lfo.frequency.setValueAtTime(14, now);
        lfoGain.gain.setValueAtTime(28, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.095, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.40);
        lfo.stop(now + 0.40);
      } catch (e) {}
    }
  }

  global.DBS = global.DBS || {};
  global.DBS.AudioManager = AudioManager;
})(window);
