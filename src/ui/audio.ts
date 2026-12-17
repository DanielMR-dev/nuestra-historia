import { audioProfiles, soundCues } from "../game/audio-profiles.ts";
import type { AudioProfileId, SoundCue } from "../game/audio-profiles.ts";
import type { Settings } from "../game/save.ts";

interface Track {
  id: AudioProfileId;
  music: GainNode;
  ambience: GainNode;
  nextAt: number;
  step: number;
}

export class GameAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  private effects?: GainNode;
  private noise?: AudioBuffer;
  private track?: Track;
  private timer?: ReturnType<typeof setInterval>;
  private retired = new Map<ReturnType<typeof setTimeout>, Track>();

  unlock(settings: Settings) {
    if (!this.context) {
      try {
        const context = new AudioContext();
        this.context = context;
        this.master = context.createGain();
        this.music = context.createGain();
        this.effects = context.createGain();
        this.master.connect(context.destination);
        this.music.connect(this.master);
        this.effects.connect(this.master);
      } catch {
        return;
      }
    }
    this.update(settings);
    if (this.context.state === "suspended")
      void this.context.resume().catch(() => undefined);
  }

  update(settings: Settings) {
    const context = this.context;
    if (!context || !this.master || !this.music || !this.effects) return;
    for (const [bus, volume] of [
      [this.master, settings.master],
      [this.music, settings.music],
      [this.effects, settings.effects],
    ] as const)
      bus.gain.setTargetAtTime(volume, context.currentTime, 0.025);
  }

  playing(id?: AudioProfileId) {
    const context = this.context;
    if (!context || !this.music || !this.effects || id === this.track?.id)
      return;
    clearInterval(this.timer);
    this.timer = undefined;
    if (this.track) this.retire(this.track);
    this.track = undefined;
    if (!id) return;
    const music = context.createGain();
    const ambience = context.createGain();
    for (const [gain, bus] of [
      [music, this.music],
      [ambience, this.effects],
    ] as const) {
      gain.gain.value = 0;
      gain.connect(bus);
      gain.gain.setTargetAtTime(1, context.currentTime, 0.13);
    }
    this.track = {
      id,
      music,
      ambience,
      nextAt: context.currentTime + 0.06,
      step: 0,
    };
    this.timer = setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  private retire(track: Track) {
    for (const node of [track.music, track.ambience]) {
      node.gain.cancelScheduledValues(this.context?.currentTime ?? 0);
      node.gain.setTargetAtTime(0, this.context?.currentTime ?? 0, 0.11);
    }
    const timer = setTimeout(() => {
      track.music.disconnect();
      track.ambience.disconnect();
      this.retired.delete(timer);
    }, 680);
    this.retired.set(timer, track);
  }

  private schedule() {
    const track = this.track;
    const context = this.context;
    if (!track || context?.state !== "running") return;
    const { melody, root, pace, voice, ambience } = audioProfiles[track.id];
    track.nextAt = Math.max(track.nextAt, context.currentTime + 0.02);
    if (track.nextAt > context.currentTime + 0.16) return;
    const note = melody[track.step % melody.length];
    const downbeat = track.step % 4 === 0;
    if (note !== undefined && note >= 0) {
      this.tone(
        root * 2 ** (note / 12),
        pace * 0.9,
        track.music,
        downbeat ? 0.15 : 0.1,
        track.nextAt,
        voice,
      );
      if (downbeat && track.id !== "prototype")
        this.tone(
          root / 2,
          pace * 1.8,
          track.music,
          0.065,
          track.nextAt,
          "sine",
        );
    }
    if (ambience === "night" && downbeat) this.hush(track, 720, 0.65, 0.035);
    if (ambience === "gym" && track.step % 2 === 1)
      this.hush(track, 145, 0.23, 0.14);
    track.nextAt += pace;
    track.step++;
  }

  cue(id: SoundCue = "ui") {
    const context = this.context;
    if (context?.state !== "running" || !this.effects) return;
    for (const [index, frequency] of soundCues[id].entries()) {
      const duration =
        id === "fragment" ? 0.45 : id === "message" ? 0.12 : 0.23;
      this.tone(
        frequency,
        duration,
        this.effects,
        id === "message" ? 0.07 : 0.17,
        context.currentTime + index * 0.085,
        "sine",
      );
    }
  }

  private tone(
    hz: number,
    duration: number,
    bus: GainNode,
    volume: number,
    start: number,
    voice: OscillatorType,
  ) {
    const context = this.context;
    if (!context) return;
    const note = context.createOscillator();
    note.type = voice;
    note.frequency.value = hz;
    this.envelope(note, bus, volume, duration, start);
  }

  private hush(track: Track, hz: number, duration: number, volume: number) {
    const context = this.context;
    if (!context) return;
    if (!this.noise) {
      this.noise = context.createBuffer(
        1,
        context.sampleRate,
        context.sampleRate,
      );
      const samples = this.noise.getChannelData(0);
      let seed = 4517;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
    }
    const sound = context.createBufferSource();
    sound.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    this.envelope(
      sound,
      track.ambience,
      volume,
      duration,
      track.nextAt,
      filter,
    );
  }

  private envelope(
    source: AudioScheduledSourceNode,
    bus: GainNode,
    volume: number,
    duration: number,
    start: number,
    filter?: BiquadFilterNode,
  ) {
    const context = this.context;
    if (!context) return;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(
      volume,
      start + Math.min(duration / 3, 0.07),
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    if (filter) source.connect(filter).connect(envelope);
    else source.connect(envelope);
    envelope.connect(bus);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      filter?.disconnect();
    };
    source.start(start);
    source.stop(start + duration);
  }

  destroy() {
    clearInterval(this.timer);
    for (const [timer, track] of this.retired) {
      clearTimeout(timer);
      track.music.disconnect();
      track.ambience.disconnect();
    }
    this.retired.clear();
    this.track?.music.disconnect();
    this.track?.ambience.disconnect();
    this.track = undefined;
    this.noise = undefined;
    const context = this.context;
    this.context = undefined;
    this.master = this.music = this.effects = undefined;
    if (context) void context.close().catch(() => undefined);
  }
}
