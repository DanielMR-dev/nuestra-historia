import type { Settings } from "../game/save.ts";

export class PrototypeAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  private effects?: GainNode;
  private timer?: number;
  private step = 0;

  unlock(settings: Settings) {
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return;
      }
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.music = this.context.createGain();
      this.music.connect(this.master);
      this.effects = this.context.createGain();
      this.effects.connect(this.master);
    }
    this.update(settings);
    if (this.context.state === "suspended")
      void this.context.resume().catch(() => undefined);
  }

  update(settings: Settings) {
    if (this.master && this.music && this.effects) {
      this.master.gain.value = settings.master;
      this.music.gain.value = settings.music;
      this.effects.gain.value = settings.effects;
    }
  }

  playing(active: boolean) {
    window.clearInterval(this.timer);
    this.timer = undefined;
    if (!active || !this.music) return;
    const notes = [261.63, 329.63, 392, 440, 349.23, 329.63, 293.66, 261.63];
    this.timer = window.setInterval(() => {
      this.tone(
        notes[this.step % notes.length] ?? 261.63,
        0.6,
        this.music,
        0.13,
      );
      this.step++;
    }, 850);
  }

  cue() {
    this.tone(659.25, 0.22, this.effects, 0.2);
  }

  private tone(
    hz: number,
    duration: number,
    bus: GainNode | undefined,
    volume: number,
  ) {
    const context = this.context;
    if (!context || !bus || !bus.gain.value || context.state !== "running")
      return;
    const start = context.currentTime;
    const note = context.createOscillator();
    const envelope = context.createGain();
    note.type = "sine";
    note.frequency.value = hz;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.04);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    note.connect(envelope).connect(bus);
    note.start(start);
    note.stop(start + duration);
    note.onended = () => {
      note.disconnect();
      envelope.disconnect();
    };
  }
}
