/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Zero-dependency Web Audio procedural sound engine for Zarafshon S4.
 * Synthesizes engine hum/RPM harmonics, tire drift screech, dual-tone horn,
 * turn signal click, gear shift swoosh, nitro hiss, and collision thud.
 */
export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private screechGain: GainNode | null = null;
  private nitroGain: GainNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenPhase = 0;
  private initialized = false;
  private masterVol = 0.75;
  private engineVol = 0.7;
  private sfxVol = 0.8;
  private muted = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.masterGain);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 54;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 108;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // White noise buffer for tire drift screech & nitro boost
      const bufferSize = this.ctx.sampleRate * 1.5;
      const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = noiseBuf;
      screechSrc.loop = true;
      const screechBand = this.ctx.createBiquadFilter();
      screechBand.type = 'bandpass';
      screechBand.frequency.value = 1350;
      screechBand.Q.value = 4.2;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      screechSrc.connect(screechBand);
      screechBand.connect(this.screechGain);
      this.screechGain.connect(this.sfxGain);
      screechSrc.start();

      const nitroSrc = this.ctx.createBufferSource();
      nitroSrc.buffer = noiseBuf;
      nitroSrc.loop = true;
      const nitroFilter = this.ctx.createBiquadFilter();
      nitroFilter.type = 'bandpass';
      nitroFilter.frequency.value = 680;
      nitroFilter.Q.value = 1.2;
      this.nitroGain = this.ctx.createGain();
      this.nitroGain.gain.value = 0;
      nitroSrc.connect(nitroFilter);
      nitroFilter.connect(this.nitroGain);
      this.nitroGain.connect(this.sfxGain);
      nitroSrc.start();

      // YPX Police siren oscillator (silent unless actively chasing)
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 660;
      const sirenFilt = this.ctx.createBiquadFilter();
      sirenFilt.type = 'lowpass';
      sirenFilt.frequency.value = 1800;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(sirenFilt);
      sirenFilt.connect(this.sirenGain);
      this.sirenGain.connect(this.sfxGain);
      this.sirenOsc.start();

      this.initialized = true;
    } catch {
      // gracefully ignore audio failure
    }
  }

  public setVolumes(master: number, engine: number, sfx: number, muted: boolean): void {
    this.masterVol = master;
    this.engineVol = engine;
    this.sfxVol = sfx;
    this.muted = muted;
    if (!this.ctx || !this.masterGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : master, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.04);
  }

  public update(
    engineOn: boolean,
    rpm: number,
    maxRpm: number,
    throttle: number,
    driftAmount: number,
    nitroActive: boolean,
    inMenu: boolean,
  ): void {
    if (!this.initialized || !this.ctx || !this.engineGain || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const rpmNorm = Math.max(0, Math.min(1.1, rpm / maxRpm));
    const baseFreq = 44 + rpmNorm * 145;
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.03);
    this.engineFilter.frequency.setTargetAtTime(190 + rpmNorm * 780 + throttle * 260, now, 0.05);

    const targetEng = engineOn ? (inMenu ? 0.03 : 0.075 + throttle * 0.095 + rpmNorm * 0.06) * this.engineVol : 0;
    this.engineGain.gain.setTargetAtTime(targetEng, now, 0.06);

    if (this.screechGain) {
      const targetScreech = inMenu ? 0 : Math.min(0.14, driftAmount * 0.14);
      this.screechGain.gain.setTargetAtTime(targetScreech, now, 0.04);
    }
    if (this.nitroGain) {
      const targetNitro = !inMenu && nitroActive ? 0.16 : 0;
      this.nitroGain.gain.setTargetAtTime(targetNitro, now, 0.05);
    }
  }

  public updateSiren(active: boolean, proximity01: number, dt: number): void {
    if (!this.initialized || !this.ctx || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted || proximity01 <= 0.02) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    this.sirenPhase += dt * 1.45;
    const sweep = 0.5 - 0.5 * Math.cos(this.sirenPhase * Math.PI * 2);
    const freq = 620 + sweep * 390;
    this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.04);
    const vol = Math.min(0.085, 0.015 + proximity01 * 0.065);
    this.sirenGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  public playHorn(): void {
    if (!this.initialized || !this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [392, 494]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1400;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  public playImpact(strength: number): void {
    if (!this.initialized || !this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    const amp = Math.min(0.32, Math.max(0.06, strength * 0.28));
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playClick(high = false): void {
    if (!this.initialized || !this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = high ? 640 : 420;
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.sirenOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}
