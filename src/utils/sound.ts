class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTap() {
    this.playTone(620, 0.06, 'sine', 0.08, 0, 780);
  }

  playSelectElement() {
    this.playTone(440, 0.09, 'triangle', 0.1, 0, 660);
  }

  playBubbleMix() {
    const freqs = [280, 360, 320, 440, 390, 520, 480, 660];
    freqs.forEach((f, i) => {
      this.playTone(f, 0.09, 'sine', 0.09, i * 0.085, f * 1.45);
    });
  }

  playSynthesisSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.13, i * 0.075);
    });
  }

  playIsotopeFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.3, 'triangle', 0.14, i * 0.07);
      this.playTone(n * 1.5, 0.25, 'sine', 0.07, i * 0.07 + 0.03);
    });
  }

  playPerfectScoreFanfare() {
    const melody = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 659.25, d: 0.12, t: 0.11 },
      { f: 783.99, d: 0.12, t: 0.22 },
      { f: 1046.5, d: 0.28, t: 0.34 },
      { f: 783.99, d: 0.12, t: 0.56 },
      { f: 1046.5, d: 0.45, t: 0.68 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, m.d, 'square', 0.08, m.t);
      this.playTone(m.f * 2, m.d, 'sine', 0.06, m.t);
    });
  }

  playCoin() {
    this.playTone(987.77, 0.09, 'sine', 0.11, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.12, 0.07);
  }

  playUpgrade() {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'sawtooth', 0.06, i * 0.06);
    });
  }

  playError() {
    this.playTone(220, 0.14, 'sawtooth', 0.08, 0, 165);
    this.playTone(165, 0.18, 'sawtooth', 0.08, 0.12, 130);
  }

  playTimerAlarm() {
    // 気づきやすい「ピピピピッ！」4連アラーム音
    const times = [0, 0.14, 0.28, 0.42];
    times.forEach((t, idx) => {
      this.playTone(idx === 3 ? 1174.66 : 987.77, idx === 3 ? 0.28 : 0.1, 'square', 0.12, t);
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([180, 90, 180, 90, 260]);
      } catch {
        // ignore unsupported vibrate
      }
    }
  }
}

export const sound = new SoundEngine();
