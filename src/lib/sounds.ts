class SoundManager {
  private audioContext: AudioContext | null = null;
  private masterVolume = 1.0;
  private soundVolume = 1.0;
  private musicVolume = 0.7;
  private sounds: Map<string, AudioBuffer> = new Map();

  async init() {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  setVolumes(master: number, sound: number, music: number) {
    this.masterVolume = master;
    this.soundVolume = sound;
    this.musicVolume = music;
  }

  private createOscillatorSound(
    frequency: number,
    duration: number,
    type: OscillatorType = 'square',
    volume: number = 0.3,
    attack: number = 0.01,
    decay: number = 0.1
  ): Promise<void> {
    return new Promise((resolve) => {
      if (!this.audioContext) {
        resolve();
        return;
      }

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);

      const finalVolume = volume * this.soundVolume * this.masterVolume;

      gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(finalVolume, this.audioContext.currentTime + attack);
      gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + duration + decay);

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + duration + decay);

      setTimeout(() => resolve(), (duration + decay) * 1000);
    });
  }

  async playBlockBreak() {
    await this.init();
    await this.createOscillatorSound(150, 0.1, 'square', 0.2);
    await this.createOscillatorSound(100, 0.05, 'square', 0.15);
  }

  async playBlockPlace() {
    await this.init();
    await this.createOscillatorSound(300, 0.08, 'square', 0.2);
    await this.createOscillatorSound(400, 0.05, 'square', 0.15);
  }

  async playBlockHit(progress: number) {
    await this.init();
    const freq = 200 + progress * 100;
    await this.createOscillatorSound(freq, 0.05, 'square', 0.1);
  }

  async playPickup() {
    await this.init();
    await this.createOscillatorSound(500, 0.1, 'sine', 0.3);
    setTimeout(() => this.createOscillatorSound(700, 0.1, 'sine', 0.3), 50);
  }

  async playDrop() {
    await this.init();
    await this.createOscillatorSound(600, 0.08, 'sine', 0.25);
  }

  async playCraft() {
    await this.init();
    await this.createOscillatorSound(400, 0.1, 'triangle', 0.3);
    await this.createOscillatorSound(500, 0.1, 'triangle', 0.3);
    await this.createOscillatorSound(600, 0.15, 'triangle', 0.35);
  }

  async playButtonClick() {
    await this.init();
    await this.createOscillatorSound(600, 0.05, 'square', 0.15);
  }

  async playInventoryOpen() {
    await this.init();
    await this.createOscillatorSound(400, 0.1, 'sine', 0.2);
    await this.createOscillatorSound(500, 0.1, 'sine', 0.2);
  }

  async playInventoryClose() {
    await this.init();
    await this.createOscillatorSound(500, 0.1, 'sine', 0.2);
    await this.createOscillatorSound(400, 0.1, 'sine', 0.2);
  }

  async playError() {
    await this.init();
    await this.createOscillatorSound(200, 0.15, 'sawtooth', 0.2);
    await this.createOscillatorSound(150, 0.15, 'sawtooth', 0.2);
  }

  async playTeleport() {
    await this.init();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.createOscillatorSound(300 + i * 100, 0.1, 'sine', 0.2);
      }, i * 50);
    }
  }
}

export const soundManager = new SoundManager();
