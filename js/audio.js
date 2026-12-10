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
        overworld: this._createTrack('assets/audio/music_overworld.wav', 0.48),
        story: this._createTrack('assets/audio/music_story.wav', 0.46),
        gorge: this._createTrack('assets/audio/music_gorge.wav', 0.46),
        billabong: this._createTrack('assets/audio/music_billabong.wav', 0.48),
        hollow: this._createTrack('assets/audio/music_hollow.wav', 0.48),
        starlight: this._createTrack('assets/audio/music_starlight.wav', 0.48),
        space: this._createTrack('assets/audio/music_space.wav', 0.50),
        trip: this._createTrack('assets/audio/music_trip.wav', 0.50),
        boss: this._createTrack('assets/audio/music_boss.wav', 0.48)
      };
      this._fadeRaf = null;
      this._fadeInterval = null;
      this._ducked = false;

      // Pooled SFX (original built-in + new CC0 retro WAV sound effects!)
      this.pools = {
        move: this._createPool('SFX_Jump_22.wav', 4, 0.30),
        rustle: this._createPool('treenoise.mp3', 5, 0.14),
        roar: this._createPool('bear1.m4a', 2, 0.70),
        coin: this._createPool('assets/audio/sfx_coin.wav', 6, 0.36),
        stomp: this._createPool('assets/audio/sfx_stomp.wav', 4, 0.55),
        spring: this._createPool('assets/audio/sfx_spring.wav', 3, 0.48),
        crate: this._createPool('assets/audio/sfx_crate.wav', 3, 0.50),
        star: this._createPool('assets/audio/sfx_star.wav', 2, 0.52),
        dash: this._createPool('assets/audio/sfx_dash.wav', 3, 0.42),
        clear: this._createPool('assets/audio/sfx_clear.wav', 1, 0.58),
        blip: this._createPool('assets/audio/sfx_blip.wav', 5, 0.24)
      };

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
      const audio = new Audio();
      audio.src = src;
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = volume;
      audio._baseVolume = volume;
      return audio;
    }

    _createPool(src, size, volume) {
      const items = [];
      for (let i = 0; i < size; i++) {
        const a = new Audio();
        a.src = src;
        a.preload = 'auto';
        a.volume = volume;
        a._baseVolume = volume;
        items.push(a);
      }
      return { items, index: 0, baseVolume: volume };
    }

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;

      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx && !this.synthCtx) this.synthCtx = new AudioCtx();
        if (this.synthCtx && this.synthCtx.state === 'suspended') {
          this.synthCtx.resume().catch(() => {});
        }
      } catch (e) {}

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

      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx && !this.synthCtx) this.synthCtx = new AudioCtx();
      } catch (e) {}

      target.muted = false;
      target.volume = target._baseVolume * (this._ducked ? 0.35 : 1.0);
      const p = target.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.unlocked = true;
          if (this.synthCtx && this.synthCtx.state === 'suspended') {
            this.synthCtx.resume().catch(() => {});
          }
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
      target.muted = this.musicMuted;

      // Silky 320ms crossfade between tracks!
      if (prevTrack && !prevTrack.paused) {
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
      const pool = this.pools[key];
      if (!pool) return;

      const audio = pool.items[pool.index];
      pool.index = (pool.index + 1) % pool.items.length;

      try {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = opts && opts.volume != null ? opts.volume : pool.baseVolume;
        audio.playbackRate = opts && opts.rate != null ? opts.rate : 1.0;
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
