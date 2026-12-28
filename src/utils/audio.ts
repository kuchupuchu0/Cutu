// Original warm romantic acoustic-pop ballad synthesizer & tactile UI SFX (Web Audio API)
import { AUDIO_DUCK_CONFIG, computeFadeVolume } from './motionMath';

interface ChordBar {
  bass: number;
  chord: number[];
  arp: number[];
  melody: Array<{ step: number; midi: number; len: number; vel?: number }>;
  groove?: boolean;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 8-bar original uplifting romantic chord progression in D major (Dmaj7 → A/C# → Bm7 → Gmaj7 → Dmaj7 → F#m7 → Em7 → Asus4/A)
const BPM = 92;
const EIGHTH_MS = Math.round((60 / BPM / 2) * 1000); // ~326ms per eighth note

const SONG_BARS: ChordBar[] = [
  // Bar 1: Dmaj7 (soft dreamy verse opening)
  {
    bass: 38,
    chord: [50, 57, 61, 66],
    arp: [57, 62, 66, 69, 66, 62, 57, 62],
    melody: [
      { step: 0, midi: 74, len: 3, vel: 0.9 },
      { step: 3, midi: 76, len: 2, vel: 0.72 },
      { step: 5, midi: 78, len: 3, vel: 0.85 },
    ],
    groove: false,
  },
  // Bar 2: A/C#
  {
    bass: 37,
    chord: [49, 57, 61, 64],
    arp: [57, 61, 64, 69, 64, 61, 57, 64],
    melody: [
      { step: 0, midi: 76, len: 3, vel: 0.82 },
      { step: 4, midi: 73, len: 2, vel: 0.68 },
      { step: 6, midi: 71, len: 2, vel: 0.72 },
    ],
    groove: false,
  },
  // Bar 3: Bm7
  {
    bass: 35,
    chord: [50, 54, 57, 62],
    arp: [54, 59, 62, 66, 62, 59, 54, 62],
    melody: [
      { step: 0, midi: 74, len: 3, vel: 0.86 },
      { step: 3, midi: 71, len: 2, vel: 0.68 },
      { step: 5, midi: 69, len: 3, vel: 0.76 },
    ],
    groove: true,
  },
  // Bar 4: Gmaj7
  {
    bass: 43,
    chord: [50, 55, 59, 66],
    arp: [55, 59, 62, 66, 62, 59, 55, 62],
    melody: [
      { step: 0, midi: 71, len: 2, vel: 0.8 },
      { step: 2, midi: 74, len: 2, vel: 0.78 },
      { step: 4, midi: 78, len: 4, vel: 0.92 },
    ],
    groove: true,
  },
  // Bar 5: Dmaj7 (chorus lift)
  {
    bass: 38,
    chord: [50, 57, 61, 66],
    arp: [57, 62, 66, 69, 73, 69, 66, 62],
    melody: [
      { step: 0, midi: 81, len: 3, vel: 0.95 },
      { step: 3, midi: 78, len: 2, vel: 0.82 },
      { step: 5, midi: 74, len: 3, vel: 0.85 },
    ],
    groove: true,
  },
  // Bar 6: F#m7
  {
    bass: 42,
    chord: [49, 54, 57, 64],
    arp: [54, 57, 61, 64, 61, 57, 54, 61],
    melody: [
      { step: 0, midi: 76, len: 3, vel: 0.88 },
      { step: 3, midi: 74, len: 2, vel: 0.76 },
      { step: 5, midi: 73, len: 3, vel: 0.82 },
    ],
    groove: true,
  },
  // Bar 7: Em7
  {
    bass: 40,
    chord: [50, 55, 59, 62],
    arp: [55, 59, 62, 67, 62, 59, 55, 62],
    melody: [
      { step: 0, midi: 74, len: 2, vel: 0.84 },
      { step: 2, midi: 76, len: 2, vel: 0.86 },
      { step: 4, midi: 78, len: 2, vel: 0.9 },
      { step: 6, midi: 74, len: 2, vel: 0.75 },
    ],
    groove: true,
  },
  // Bar 8: Asus4 -> A7 (warm turnaround)
  {
    bass: 45,
    chord: [50, 57, 61, 64],
    arp: [57, 62, 64, 69, 64, 61, 57, 64],
    melody: [
      { step: 0, midi: 74, len: 4, vel: 0.84 },
      { step: 4, midi: 73, len: 4, vel: 0.82 },
    ],
    groove: true,
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowPass: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private musicLowPass: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled: boolean = true;
  private loopTimer: number | null = null;
  private stepIdx: number = 0;
  private unlocked: boolean = false;
  private ambientWanted: boolean = false;
  private customMusicUrl: string | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private ducked: boolean = false;
  private duckFadeRaf: number = 0;
  private customCurrentVol: number = AUDIO_DUCK_CONFIG.customNormalVolume;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        const ctx = this.ensureContext(true);
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        if (this.ambientWanted && this.enabled) {
          this.startAmbient(true);
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true, once: true });
      window.addEventListener('keydown', unlock, { passive: true, once: true });

      window.addEventListener(
        'click',
        (ev) => {
          if (!this.enabled || !this.unlocked) return;
          const target = ev.target as HTMLElement | null;
          if (!target) return;
          const btn = target.closest('button, [role="button"], a');
          if (!btn || (btn as HTMLButtonElement).disabled) return;
          this.playClick();
        },
        { passive: true, capture: true },
      );
    }
  }

  private ensureContext(forceUnlock = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (forceUnlock) this.unlocked = true;
    if (!this.unlocked) return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.lowPass = this.ctx.createBiquadFilter();
      this.lowPass.type = 'lowpass';
      this.lowPass.frequency.value = 2400;
      this.lowPass.Q.value = 0.6;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.78;

      this.lowPass.connect(this.masterGain);

      // Dedicated ambient music bus so voice-note ducking smoothly lowers ONLY the background song
      this.musicLowPass = this.ctx.createBiquadFilter();
      this.musicLowPass.type = 'lowpass';
      this.musicLowPass.frequency.value = this.ducked
        ? AUDIO_DUCK_CONFIG.synthDuckedCutoffHz
        : AUDIO_DUCK_CONFIG.synthNormalCutoffHz;
      this.musicLowPass.Q.value = 0.55;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.ducked
        ? AUDIO_DUCK_CONFIG.synthDuckedGain
        : AUDIO_DUCK_CONFIG.synthNormalGain;

      this.musicLowPass.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Cached soft noise buffer for shaker / paper / whoosh
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Warm electric-piano / felt-key voice with gentle detuned bloom */
  private triggerKeys(
    freq: number,
    duration: number,
    volume: number,
    whenOffset = 0,
    shimmer = true,
    useMusicBus = false,
  ) {
    const ctx = this.ensureContext();
    const targetBus = useMusicBus ? this.musicLowPass : this.lowPass;
    if (!ctx || !targetBus) return;

    const start = ctx.currentTime + whenOffset;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(volume, start + 0.018);
    env.gain.exponentialRampToValueAtTime(volume * 0.42, start + Math.min(0.24, duration * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(targetBus);
    osc.start(start);
    osc.stop(start + duration + 0.06);

    if (shimmer) {
      const osc2 = ctx.createOscillator();
      const env2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.0022, start);

      env2.gain.setValueAtTime(0.0001, start);
      env2.gain.linearRampToValueAtTime(volume * 0.55, start + 0.028);
      env2.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.94);

      osc2.connect(env2);
      env2.connect(targetBus);
      osc2.start(start);
      osc2.stop(start + duration + 0.06);
    }
  }

  /** Soft warm pad swell underneath chorus & verse chords */
  private triggerPad(freq: number, duration: number, volume: number, useMusicBus = true) {
    const ctx = this.ensureContext();
    const targetBus = useMusicBus ? this.musicLowPass : this.lowPass;
    if (!ctx || !targetBus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.35);
    env.gain.linearRampToValueAtTime(volume * 0.72, now + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(targetBus);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  /** Delicate heartbeat kick & soft shaker for pop-ballad lift */
  private triggerSoftKick(volume = 0.055, useMusicBus = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(env);
    env.connect(useMusicBus && this.musicGain ? this.musicGain : ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private triggerShaker(volume = 0.014, useMusicBus = true) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(filter);
    filter.connect(env);
    env.connect(useMusicBus && this.musicGain ? this.musicGain : ctx.destination);
    src.start(now);
    src.stop(now + 0.065);
  }

  public setCustomMusic(dataUrl: string | null) {
    if (dataUrl === this.customMusicUrl) return;
    this.customMusicUrl = dataUrl;
    if (this.duckFadeRaf) {
      cancelAnimationFrame(this.duckFadeRaf);
      this.duckFadeRaf = 0;
    }
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
      this.customAudio = null;
    }
    this.customCurrentVol = this.ducked
      ? AUDIO_DUCK_CONFIG.customDuckedVolume
      : AUDIO_DUCK_CONFIG.customNormalVolume;
    if (typeof window !== 'undefined' && dataUrl) {
      const audio = new Audio(dataUrl);
      audio.loop = true;
      audio.volume = this.customCurrentVol;
      audio.preload = 'auto';
      this.customAudio = audio;
    }
    if (this.ambientWanted && this.enabled && this.unlocked) {
      this.stopAmbient();
      this.startAmbient(true);
    }
  }

  /**
   * Smoothly lowers background music while a voice note plays, keeping it alive
   * underneath, then gracefully swells it back to full warmth when finished.
   */
  public setMusicDuck(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    const durationMs = ducked
      ? AUDIO_DUCK_CONFIG.fadeDownMs
      : AUDIO_DUCK_CONFIG.fadeUpMs;
    const durationSec = durationMs / 1000;

    // 1) Smooth Web Audio synth gain + subtle warm low-pass softening
    if (this.ctx && this.musicGain && this.musicLowPass) {
      const now = this.ctx.currentTime;
      const targetGain = ducked
        ? AUDIO_DUCK_CONFIG.synthDuckedGain
        : AUDIO_DUCK_CONFIG.synthNormalGain;
      const targetCutoff = ducked
        ? AUDIO_DUCK_CONFIG.synthDuckedCutoffHz
        : AUDIO_DUCK_CONFIG.synthNormalCutoffHz;

      try {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
        this.musicGain.gain.linearRampToValueAtTime(targetGain, now + durationSec);

        this.musicLowPass.frequency.cancelScheduledValues(now);
        this.musicLowPass.frequency.setValueAtTime(this.musicLowPass.frequency.value, now);
        this.musicLowPass.frequency.linearRampToValueAtTime(targetCutoff, now + durationSec);
      } catch {
        this.musicGain.gain.value = targetGain;
        this.musicLowPass.frequency.value = targetCutoff;
      }
    }

    // 2) Smooth eased fade for uploaded custom background music track
    if (typeof window !== 'undefined') {
      if (this.duckFadeRaf) {
        cancelAnimationFrame(this.duckFadeRaf);
        this.duckFadeRaf = 0;
      }
      const startVol = this.customAudio ? this.customAudio.volume : this.customCurrentVol;
      const targetVol = ducked
        ? AUDIO_DUCK_CONFIG.customDuckedVolume
        : AUDIO_DUCK_CONFIG.customNormalVolume;
      const startMs = performance.now();

      const step = (nowMs: number) => {
        const elapsed = nowMs - startMs;
        const vol = computeFadeVolume(startVol, targetVol, elapsed, durationMs);
        this.customCurrentVol = vol;
        if (this.customAudio) {
          this.customAudio.volume = vol;
        }
        if (elapsed < durationMs) {
          this.duckFadeRaf = requestAnimationFrame(step);
        } else {
          this.customCurrentVol = targetVol;
          if (this.customAudio) {
            this.customAudio.volume = targetVol;
          }
          this.duckFadeRaf = 0;
        }
      };
      this.duckFadeRaf = requestAnimationFrame(step);
    }
  }

  public isMusicDucked(): boolean {
    return this.ducked;
  }

  public getMusicDuckState() {
    return {
      ducked: this.ducked,
      synthGain: this.musicGain
        ? Number(this.musicGain.gain.value.toFixed(3))
        : this.ducked
          ? AUDIO_DUCK_CONFIG.synthDuckedGain
          : AUDIO_DUCK_CONFIG.synthNormalGain,
      customVolume: Number(
        (this.customAudio ? this.customAudio.volume : this.customCurrentVol).toFixed(3),
      ),
    };
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) {
      this.stopAmbient();
    } else if (this.ambientWanted && this.unlocked) {
      this.startAmbient(true);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playTone(
    freq: number,
    duration = 0.65,
    volume = 0.04,
    type: OscillatorType = 'sine',
    forceUnlock = false,
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureContext(forceUnlock);
    if (!ctx || !this.lowPass) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.lowPass);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private scheduleNextEighth() {
    if (!this.enabled || !this.ambientWanted || !this.unlocked) {
      this.loopTimer = null;
      return;
    }

    const barIdx = Math.floor(this.stepIdx / 8) % SONG_BARS.length;
    const beatInBar = this.stepIdx % 8;
    const bar = SONG_BARS[barIdx];
    const barDur = (EIGHTH_MS * 8) / 1000;

    // Bar downbeat: bass + lush warm chord pad (routed to duckable music bus)
    if (beatInBar === 0) {
      this.triggerPad(midiToFreq(bar.bass), barDur * 1.05, 0.032, true);
      this.triggerPad(midiToFreq(bar.bass + 12), barDur * 0.96, 0.015, true);
      bar.chord.forEach((m, i) => {
        this.triggerKeys(midiToFreq(m), barDur * 0.92, 0.013, i * 0.028, false, true);
      });
    }

    // Soft acoustic arpeggio pluck on every eighth
    const arpNote = bar.arp[beatInBar % bar.arp.length];
    this.triggerKeys(
      midiToFreq(arpNote),
      0.72,
      beatInBar % 2 === 0 ? 0.016 : 0.01,
      0,
      false,
      true,
    );

    // Subtle heartbeat kick & shaker groove on emotional chorus bars
    if (bar.groove) {
      if (beatInBar === 0 || beatInBar === 4) {
        this.triggerSoftKick(0.048, true);
      }
      if (beatInBar === 2 || beatInBar === 6) {
        this.triggerShaker(0.015, true);
      }
    }

    // Expressive romantic vocal-style lead melody + gentle echo tail
    for (const mn of bar.melody) {
      if (mn.step === beatInBar) {
        const dur = (mn.len * EIGHTH_MS) / 1000 + 0.45;
        const vel = mn.vel ?? 0.84;
        this.triggerKeys(midiToFreq(mn.midi), dur, 0.036 * vel, 0, true, true);
        this.triggerKeys(midiToFreq(mn.midi), dur * 0.72, 0.008 * vel, 0.24, false, true);
      }
    }

    this.stepIdx += 1;
    this.loopTimer = window.setTimeout(() => this.scheduleNextEighth(), EIGHTH_MS);
  }

  public startAmbient(forceUnlock = false) {
    this.ambientWanted = true;
    if (forceUnlock) this.unlocked = true;
    if (!this.enabled || !this.unlocked) return;

    if (this.customAudio) {
      if (this.loopTimer !== null) {
        window.clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
      if (this.customAudio.paused) {
        this.customAudio.play().catch(() => {});
      }
      return;
    }

    if (this.loopTimer !== null) return;
    this.scheduleNextEighth();
  }

  public stopAmbient() {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.duckFadeRaf) {
      cancelAnimationFrame(this.duckFadeRaf);
      this.duckFadeRaf = 0;
    }
    if (this.customAudio && !this.customAudio.paused) {
      this.customAudio.pause();
    }
  }

  /** Crisp warm pop click for tactile interactive feedback */
  public playClick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.lowPass) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(gain);
    gain.connect(this.lowPass);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /** Gentle delicate stitch tick for the sewing hoop room */
  public playStitch() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.025);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playBloom() {
    if (!this.enabled) return;
    this.ensureContext(true);
    const notes = [62, 66, 69, 73, 74, 78, 81];
    notes.forEach((m, i) => {
      this.triggerKeys(midiToFreq(m), 1.65, 0.024, i * 0.065, true);
    });
  }

  public playChime() {
    if (!this.enabled) return;
    this.ensureContext(true);
    [69, 73, 78].forEach((m, i) => {
      this.triggerKeys(midiToFreq(m), 1.1, 0.028, i * 0.075, true);
    });
  }

  public playKnock() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    const now = ctx.currentTime;
    const playWoodHit = (offset: number, fStart: number, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(fStart, now + offset);
      osc.frequency.exponentialRampToValueAtTime(68, now + offset + 0.088);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    };
    playWoodHit(0, 195, 0.15);
    playWoodHit(0.032, 134, 0.09);
  }

  public playPageFlip() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.15);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.052, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playStamp() {
    if (!this.enabled) return;
    this.ensureContext(true);
    this.triggerSoftKick(0.16);
    setTimeout(() => {
      [62, 66, 69, 74, 78].forEach((m, i) => {
        this.triggerKeys(midiToFreq(m), 1.45, 0.028, i * 0.055, true);
      });
    }, 85);
  }

  public playBowRelease() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(275, now);
    osc.frequency.exponentialRampToValueAtTime(128, now + 0.28);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(920, now);
      flt.frequency.exponentialRampToValueAtTime(2900, now + 0.28);
      flt.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.07, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(flt);
      flt.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.32);
    }
  }

  public playWaxCrack() {
    if (!this.enabled) return;
    this.ensureContext(true);
    this.playTone(215, 0.08, 0.075, 'triangle', true);
    setTimeout(() => this.triggerKeys(midiToFreq(74), 0.9, 0.025, 0, true), 65);
    setTimeout(() => this.triggerKeys(midiToFreq(78), 1.25, 0.024, 0, true), 145);
  }

  public playPop() {
    if (!this.enabled) return;
    this.ensureContext(true);
    this.triggerKeys(midiToFreq(74), 0.42, 0.026, 0, true);
  }

  public playCelebration() {
    if (!this.enabled) return;
    this.ensureContext(true);
    [62, 66, 69, 74, 78, 81].forEach((m, i) => {
      this.triggerKeys(midiToFreq(m), 1.85, 0.032, i * 0.075, true);
    });
  }
}

export const soundEngine = new SoundEngine();
