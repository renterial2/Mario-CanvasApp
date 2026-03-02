// ============================================================
// Audio.ts – Web Audio API synthesizer for Mario SFX & music
// All audio is synthesised – no binary audio files required
// ============================================================

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicNodes: AudioNode[] = [];
  private musicTimeout: ReturnType<typeof setTimeout> | null = null;
  private musicPlaying = false;
  private musicIndex = 0;
  private masterGain: GainNode | null = null;
  private muted = false;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // ── Helper: play a frequency envelope ─────────────────────────────
  private playTone(
    freq: number | number[],
    duration: number,
    type: OscillatorType = 'square',
    gainEnv?: { attack?: number; decay?: number; sustain?: number; release?: number },
    startTime?: number,
  ): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = startTime ?? ctx.currentTime;
    const freqs = Array.isArray(freq) ? freq : [freq];

    freqs.forEach(f => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;

      const atk = gainEnv?.attack  ?? 0.005;
      const dec = gainEnv?.decay   ?? 0.1;
      const sus = gainEnv?.sustain ?? 0.3;
      const rel = gainEnv?.release ?? 0.1;

      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(1,   t0 + atk);
      gain.gain.linearRampToValueAtTime(sus, t0 + atk + dec);
      gain.gain.setValueAtTime(sus,           t0 + duration - rel);
      gain.gain.linearRampToValueAtTime(0,   t0 + duration);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + duration + 0.01);
    });
  }

  // ── SFX ───────────────────────────────────────────────────────────

  playJump(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(300, t0);
    osc.frequency.exponentialRampToValueAtTime(700, t0 + 0.12);
    gain.gain.setValueAtTime(0.4, t0);
    gain.gain.linearRampToValueAtTime(0, t0 + 0.15);
    osc.connect(gain); gain.connect(this.masterGain!);
    osc.start(t0); osc.stop(t0 + 0.16);
  }

  playCoin(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    [0, 0.07].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = i === 0 ? 988 : 1319;
      gain.gain.setValueAtTime(0.3, t0 + offset);
      gain.gain.linearRampToValueAtTime(0, t0 + offset + 0.1);
      osc.connect(gain); gain.connect(this.masterGain!);
      osc.start(t0 + offset); osc.stop(t0 + offset + 0.12);
    });
  }

  playBrickBreak(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.3));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(gain); gain.connect(this.masterGain!);
    src.start(t0);
  }

  playBlockHit(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, t0);
    osc.frequency.linearRampToValueAtTime(100, t0 + 0.05);
    gain.gain.setValueAtTime(0.4, t0);
    gain.gain.linearRampToValueAtTime(0, t0 + 0.1);
    osc.connect(gain); gain.connect(this.masterGain!);
    osc.start(t0); osc.stop(t0 + 0.11);
  }

  playPowerUp(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.1, 'square', { attack: 0.01, sustain: 0.4, release: 0.05 }, t0 + i * 0.1);
    });
  }

  playStomp(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, t0);
    osc.frequency.exponentialRampToValueAtTime(80, t0 + 0.1);
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.linearRampToValueAtTime(0, t0 + 0.12);
    osc.connect(gain); gain.connect(this.masterGain!);
    osc.start(t0); osc.stop(t0 + 0.13);
  }

  playDeath(): void {
    if (this.muted) return;
    this.stopMusic();
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    // Classic descending "dun dun dun da" Mario death jingle
    const seq = [
      { f: 494, d: 0.05 }, { f: 0, d: 0.05 },
      { f: 494, d: 0.05 }, { f: 0, d: 0.05 },
      { f: 494, d: 0.05 }, { f: 0, d: 0.12 },
      { f: 392, d: 0.15 }, { f: 0, d: 0.05 },
      { f: 494, d: 0.15 }, { f: 0, d: 0.05 },
      { f: 523, d: 0.15 }, { f: 0, d: 0.05 },
      { f: 494, d: 0.3  },
    ];
    let t = t0;
    seq.forEach(step => {
      if (step.f > 0) {
        this.playTone(step.f, step.d * 0.9, 'square', { attack: 0.01, sustain: 0.6, release: 0.05 }, t);
      }
      t += step.d;
    });
  }

  playFlagpole(): void {
    if (this.muted) return;
    this.stopMusic();
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const notes = [
      784, 659, 523, 392, 523, 659, 784,
      784, 784, 784,
    ];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.18, 'square', { attack: 0.01, sustain: 0.5, release: 0.05 }, t0 + i * 0.18);
    });
  }

  playLevelComplete(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime + 1.8; // after flagpole
    const melody = [
      523, 659, 784, 523, 659, 784,
      523, 784, 1047, 1047, 1047,
    ];
    melody.forEach((freq, i) => {
      this.playTone(freq, i < 9 ? 0.14 : 0.5, 'square',
        { attack: 0.01, sustain: 0.5, release: 0.05 }, t0 + i * 0.14);
    });
  }

  playGameOver(): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    const t0 = ctx.currentTime;
    const seq = [
      { f: 523, d: 0.25 }, { f: 494, d: 0.25 }, { f: 440, d: 0.25 },
      { f: 415, d: 0.5 },  { f: 349, d: 0.5 },
      { f: 392, d: 0.2 },  { f: 349, d: 0.5 },
      { f: 330, d: 1.0 },
    ];
    let t = t0;
    seq.forEach(s => {
      this.playTone(s.f, s.d * 0.9, 'square', { attack: 0.01, sustain: 0.5, release: 0.05 }, t);
      t += s.d;
    });
  }

  // ── Background music (overworld theme, synthesised) ──────────────

  // Note frequencies (Hz)
  private static readonly NOTE: Record<string, number> = {
    C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494,
    C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988,
    C6: 1047, D6: 1175, E6: 1319, F6: 1397, G6: 1568,
    R:  0,   // rest
  };

  // Simplified overworld theme melody (tempo ≈ 200 BPM → 1 beat = 0.3 s)
  private static readonly MELODY: Array<[string, number]> = [
    ['E5', 1], ['E5', 1], ['R', 1], ['E5', 1],
    ['R',  1], ['C5', 1], ['E5', 2],
    ['G5', 4], ['R',  4], ['G4', 4], ['R', 4],
    // Bar 2
    ['C5', 2], ['R',  2], ['G4', 2], ['R', 2],
    ['E4', 2], ['R',  2], ['A4', 2], ['R', 1],
    ['B4', 2], ['R',  1], ['A4', 1], ['Ab4'.replace('b',''), 2],
    // Bar 3 (simplified)
    ['G4', 2], ['E5', 2], ['G5', 2], ['A5', 2],
    ['F5', 1], ['G5', 1], ['R', 1], ['E5', 2],
    ['C5', 1], ['D5', 1], ['B4', 2], ['R', 2],
    // Repeat cue
    ['C5', 2], ['R',  2], ['G4', 2], ['R', 2],
    ['E4', 2], ['R',  2], ['A4', 2], ['R', 1],
    ['B4', 2], ['R',  1], ['Bb4'.replace('b',''), 2],
    ['G4', 2], ['E5', 2], ['G5', 2], ['A5', 2],
    ['F5', 1], ['G5', 1], ['R', 1], ['E5', 2],
    ['C5', 1], ['D5', 1], ['B4', 2], ['R', 2],
  ];

  private static readonly BEAT = 0.075; // seconds per 1/4-beat

  playMusic(): void {
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.scheduleMusicLoop();
  }

  private scheduleMusicLoop(): void {
    if (!this.musicPlaying) return;
    const ctx = this.getCtx();
    let t = ctx.currentTime + 0.05;
    const N = AudioManager.NOTE;
    const B = AudioManager.BEAT;

    AudioManager.MELODY.forEach(([noteName, beats]) => {
      const freq = N[noteName] ?? 0;
      if (freq > 0) {
        const dur = beats * B * 0.85;
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.005);
        gain.gain.setValueAtTime(0.18, t + dur - 0.01);
        gain.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(gain); gain.connect(this.masterGain!);
        osc.start(t); osc.stop(t + dur + 0.01);
        this.musicNodes.push(osc);
      }
      t += beats * B;
    });

    const totalDuration = AudioManager.MELODY.reduce((s, [, b]) => s + b, 0) * B * 1000;
    this.musicTimeout = setTimeout(() => {
      this.musicNodes = [];
      this.scheduleMusicLoop();
    }, totalDuration);
  }

  stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimeout) {
      clearTimeout(this.musicTimeout);
      this.musicTimeout = null;
    }
    this.musicNodes.forEach(n => {
      try { (n as OscillatorNode).stop(); } catch { /* ignore */ }
    });
    this.musicNodes = [];
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 0.3;
    }
    return this.muted;
  }

  isMuted(): boolean { return this.muted; }

  destroy(): void {
    this.stopMusic();
    this.ctx?.close();
    this.ctx = null;
  }
}
