const motif = [0, 4, 7, 9, 5, 4, 2, 0];

export const audioProfiles = {
  prototype: {
    melody: motif,
    root: 261.63,
    pace: 0.85,
    voice: "sine",
    ambience: "none",
  },
  "chapter-01-intro": {
    melody: motif,
    root: 220,
    pace: 1.05,
    voice: "sine",
    ambience: "night",
  },
  "brazil-bedroom-night": {
    melody: [0, 4, 7, -1, 5, 4, 2, -1],
    root: 220,
    pace: 1.15,
    voice: "sine",
    ambience: "night",
  },
  "colombia-bedroom-night": {
    melody: [0, 4, 7, 9, 5, -1, 2, 0],
    root: 196,
    pace: 1.1,
    voice: "sine",
    ambience: "night",
  },
  "boxing-memory": {
    melody: [0, -1, 7, -1, 5, -1, 2, -1],
    root: 146.83,
    pace: 0.75,
    voice: "triangle",
    ambience: "gym",
  },
  "mutual-interest": {
    melody: motif,
    root: 246.94,
    pace: 0.86,
    voice: "sine",
    ambience: "none",
  },
  "video-call": {
    melody: [0, 4, 7, 9, -1, 4, 2, -1],
    root: 220,
    pace: 0.94,
    voice: "sine",
    ambience: "none",
  },
  "connection-fragment": {
    melody: [0, 4, 7, 12, 9, 7, 4, 0],
    root: 261.63,
    pace: 0.84,
    voice: "sine",
    ambience: "none",
  },
  "chapter-01-ending": {
    melody: motif,
    root: 207.65,
    pace: 1.26,
    voice: "sine",
    ambience: "night",
  },
} as const satisfies Record<
  string,
  {
    melody: readonly number[];
    root: number;
    pace: number;
    voice: OscillatorType;
    ambience: "none" | "night" | "gym";
  }
>;

export type AudioProfileId = keyof typeof audioProfiles;

export const soundCues = {
  ui: [659.25],
  notification: [587.33, 783.99],
  message: [495],
  connection: [440, 554.37, 659.25],
  fragment: [523.25, 659.25, 783.99, 1046.5],
} as const;

export type SoundCue = keyof typeof soundCues;
