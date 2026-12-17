import { afterEach, expect, it, vi } from "vitest";
import { audioProfiles } from "../../src/game/audio-profiles.ts";
import { defaultSettings } from "../../src/game/save.ts";
import { productionStory } from "../../src/game/story.ts";
import { GameAudio } from "../../src/ui/audio.ts";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("binds all chapter profiles to declared playback contexts", () => {
  const declared = new Set([
    ...Array.from(
      productionStory.scenes.values(),
      (entry) => entry.environment?.audioProfile,
    ),
    ...Array.from(
      productionStory.dialogues.values(),
      (entry) => entry.audioProfile,
    ),
    ...Array.from(
      productionStory.cinematics.values(),
      (entry) => entry.audioProfile,
    ),
  ]);
  for (const id of Object.keys(audioProfiles)) {
    if (id !== "prototype")
      expect(declared.has(id as keyof typeof audioProfiles)).toBe(true);
  }
});

it("uses one scheduler per profile and releases retired gains and timers", () => {
  vi.useFakeTimers();
  const oscillator = vi.fn();
  const disconnect = vi.fn();
  const close = vi.fn(async () => {});
  class FakeGain {
    gain = {
      value: 1,
      setTargetAtTime: vi.fn(),
      setValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    };
    connect(target: FakeGain) {
      return target;
    }
    disconnect = disconnect;
  }
  class FakeAudioContext {
    currentTime = 0;
    state = "running";
    destination = new FakeGain();
    createGain() {
      return new FakeGain();
    }
    createOscillator() {
      oscillator();
      return Object.assign(new FakeGain(), {
        frequency: { value: 0 },
        start: vi.fn(),
        stop: vi.fn(),
      });
    }
    close = close;
  }
  vi.stubGlobal("AudioContext", FakeAudioContext);
  const audio = new GameAudio();
  audio.unlock(defaultSettings);
  audio.playing("prototype");
  audio.playing("prototype");
  expect(vi.getTimerCount()).toBe(1);
  expect(oscillator).toHaveBeenCalledTimes(1);
  audio.playing("video-call");
  expect(vi.getTimerCount()).toBe(2);
  audio.playing();
  vi.runOnlyPendingTimers();
  expect(vi.getTimerCount()).toBe(0);
  expect(disconnect).toHaveBeenCalledTimes(4);
  audio.playing("prototype");
  audio.destroy();
  expect(close).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});
