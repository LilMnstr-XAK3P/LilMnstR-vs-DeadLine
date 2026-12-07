// Pure Web Audio API Retro Sound Effects & Optional Chiptune BGM

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmMode = 'campus'; // 'campus' | 'finals' | 'boss'
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBgm();
    return this.muted;
  }

  toggleBgm() {
    this.bgmMuted = !this.bgmMuted;
    if (this.bgmMuted) {
      this.stopBgm();
    } else if (!this.muted) {
      this.startBgm(this.bgmMode);
    }
    return this.bgmMuted;
  }

  _tone(type, freqStart, freqEnd, duration, gainVal = 0.14, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, gainVal = 0.1, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playJump() {
    this.unlock();
    this._tone('square', 240, 560, 0.14, 0.11);
  }

  playBounce() {
    this.unlock();
    this._tone('sine', 180, 740, 0.22, 0.18);
    this._tone('triangle', 320, 920, 0.18, 0.1, 0.04);
  }

  playFastGreen() {
    this.unlock();
    this._tone('sawtooth', 320, 880, 0.14, 0.08);
    this._noise(0.1, 0.05);
  }

  playElevatorDing() {
    this.unlock();
    this._tone('sine', 880, 880, 0.25, 0.12);
    this._tone('sine', 1174.66, 1174.66, 0.35, 0.12, 0.12);
  }

  playDoorWarp() {
    this.unlock();
    this._tone('triangle', 300, 620, 0.16, 0.12);
    this._tone('triangle', 620, 900, 0.18, 0.11, 0.1);
  }

  playMouseSlide() {
    this.unlock();
    this._tone('triangle', 520, 260, 0.12, 0.12);
    this._noise(0.09, 0.05, 0.02);
  }

  playLaser() {
    this.unlock();
    this._tone('sawtooth', 980, 420, 0.18, 0.1);
    this._tone('sine', 1480, 860, 0.16, 0.06);
  }

  playLasso() {
    this.unlock();
    this._tone('triangle', 260, 780, 0.1, 0.12);
    this._tone('square', 780, 420, 0.12, 0.09, 0.07);
  }

  playBugStomp() {
    this.unlock();
    this._tone('square', 440, 140, 0.1, 0.14);
    this._tone('square', 660, 980, 0.1, 0.11, 0.06);
  }

  playBotZap() {
    this.unlock();
    this._tone('sawtooth', 760, 120, 0.22, 0.13);
    this._noise(0.16, 0.1, 0.03);
  }

  playArmoredClank() {
    this.unlock();
    this._tone('triangle', 920, 610, 0.09, 0.15);
    this._tone('square', 410, 280, 0.12, 0.1, 0.03);
  }

  playTuxTransform() {
    this.unlock();
    const notes = [330, 440, 554, 659, 880];
    notes.forEach((n, i) => {
      this._tone('square', n, n * 1.03, 0.12, 0.11, i * 0.065);
    });
  }

  playPowerPickup() {
    this.unlock();
    [523, 659, 784, 1046].forEach((n, i) => {
      this._tone('triangle', n, n, 0.14, 0.13, i * 0.06);
    });
  }

  playWindowPlace() {
    this.unlock();
    this._tone('square', 520, 780, 0.08, 0.1);
    this._tone('sine', 1040, 1040, 0.08, 0.08, 0.05);
  }

  playWindowClose() {
    this.unlock();
    this._tone('square', 480, 220, 0.09, 0.07);
  }

  playSplash() {
    this.unlock();
    this._noise(0.16, 0.09);
    this._tone('sine', 280, 160, 0.16, 0.08);
  }

  playErrorBeep() {
    this.unlock();
    this._tone('square', 185, 185, 0.12, 0.1);
    this._tone('square', 145, 145, 0.18, 0.1, 0.11);
  }

  playHurt() {
    this.unlock();
    this._tone('sawtooth', 320, 95, 0.24, 0.16);
    this._noise(0.12, 0.08);
  }

  playCheckpoint() {
    this.unlock();
    [587, 740, 880, 1175].forEach((n, i) => {
      this._tone('sine', n, n, 0.18, 0.12, i * 0.07);
    });
  }

  playDeadlineHit() {
    this.unlock();
    this._tone('sawtooth', 160, 70, 0.22, 0.18);
    this._tone('square', 640, 220, 0.15, 0.12, 0.03);
    this._noise(0.14, 0.1);
  }

  playDeadlineShoot() {
    this.unlock();
    this._tone('sawtooth', 420, 180, 0.15, 0.1);
  }

  playDeathGlitch() {
    this.unlock();
    const freqs = [500, 220, 610, 140, 90];
    freqs.forEach((f, i) => {
      this._tone('sawtooth', f, f * 0.7, 0.14, 0.14, i * 0.09);
    });
    this._noise(0.35, 0.1, 0.15);
  }

  playVictoryFanfare() {
    this.unlock();
    const melody = [
      [523.25, 0.0, 0.14],
      [659.25, 0.14, 0.14],
      [783.99, 0.28, 0.14],
      [1046.5, 0.44, 0.28],
      [783.99, 0.72, 0.14],
      [1046.5, 0.88, 0.5],
    ];
    for (const [f, d, len] of melody) {
      this._tone('square', f, f, len, 0.11, d);
      this._tone('triangle', f / 2, f / 2, len, 0.09, d);
    }
  }

  playTalkBlip(pitch = 420) {
    if (this.muted || !this.ctx) return;
    this._tone('triangle', pitch, pitch * 1.08, 0.045, 0.055);
  }

  startBgm(mode = 'campus') {
    this.bgmMode = mode;
    if (this.muted || this.bgmMuted) return;
    this.stopBgm();
    this.bgmStep = 0;

    const tempoMs = mode === 'boss' ? 145 : mode === 'finals' ? 165 : 210;
    const patterns = {
      campus: [261.6, 329.6, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0, 261.6, 329.6, 392.0, 523.3, 493.9, 440.0, 392.0, 329.6],
      finals: [220.0, 261.6, 329.6, 293.7, 220.0, 329.6, 349.2, 329.6, 196.0, 246.9, 293.7, 349.2, 329.6, 293.7, 261.6, 246.9],
      boss:   [146.8, 146.8, 220.0, 207.7, 196.0, 174.6, 146.8, 174.6, 164.8, 164.8, 246.9, 233.1, 220.0, 196.0, 164.8, 196.0],
    };
    const bassPatterns = {
      campus: [130.8, 130.8, 146.8, 196.0],
      finals: [110.0, 110.0, 98.0, 130.8],
      boss:   [73.4, 73.4, 82.4, 87.3],
    };

    this.bgmTimer = setInterval(() => {
      if (this.muted || this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
      const notes = patterns[this.bgmMode] || patterns.campus;
      const bass = bassPatterns[this.bgmMode] || bassPatterns.campus;
      const idx = this.bgmStep % notes.length;
      const note = notes[idx];
      this._tone('triangle', note, note, tempoMs / 1200, 0.032);
      if (idx % 4 === 0) {
        const b = bass[Math.floor(idx / 4) % bass.length];
        this._tone('square', b, b, tempoMs / 750, 0.022);
      }
      this.bgmStep++;
    }, tempoMs);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
