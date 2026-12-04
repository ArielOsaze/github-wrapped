/**
 * The soundtrack is synthesised in the browser instead of shipping an audio
 * file. It is therefore original work with nothing to license, which is the
 * only kind of music that is safe to autoplay inside a shareable Story.
 *
 * Two rules keep it from sounding like a loop under a loop:
 *
 * 1. Every beat of the deck carries its own chord progression, its own melodic
 *    motif and its own drum groove, so the track changes the way the story
 *    does. A chord changes on every bar, which means something is always moving.
 * 2. The music is cued by the animation. A list row that lands gets a tick a
 *    semitone higher than the one before it, a bar that fills gets a rising
 *    sweep, a gauge that closes gets a bell, and a card change gets a riser
 *    into a short vacuum and an impact. The score below is the same score the
 *    cues read, so nothing can drift out of the key.
 *
 * Everything melodic is built from chord tones only, which is why nothing ever
 * lands on a note that sounds wrong.
 */

const BPM = 122;
const BEAT = 60 / BPM;
export const STEP = BEAT / 4;

type Quality = "maj" | "min" | "add9" | "maj7" | "min7" | "dom7";

/** stacked from the root, so index 0-3 are chord tones and 4-7 are their octaves */
const QUALITY: Record<Quality, number[]> = {
  maj: [0, 4, 7, 12, 16, 19, 24, 28],
  min: [0, 3, 7, 12, 15, 19, 24, 27],
  add9: [0, 4, 7, 14, 12, 16, 19, 26],
  maj7: [0, 4, 7, 11, 12, 16, 19, 23],
  min7: [0, 3, 7, 10, 12, 15, 19, 22],
  dom7: [0, 4, 7, 10, 12, 16, 19, 22],
};

type Chord = { root: number; tones: number[] };
type Prog = { tonic: number; chords: [number, Quality][] };

/**
 * One home key for the whole deck. A different tonic per card is what makes
 * generated music sound like a demo of scales instead of a song, so every
 * progression below is diatonic to C and only the harmony, groove and density
 * change with the story.
 */
const HOME = 48;

/** four bars per beat of the deck, one chord to the bar */
const PROGS: Record<string, Prog> = {
  lift: { tonic: HOME, chords: [[0, "add9"], [7, "add9"], [9, "min7"], [5, "add9"]] },
  yearn: { tonic: HOME, chords: [[9, "min7"], [5, "add9"], [0, "add9"], [7, "add9"]] },
  drive: { tonic: HOME, chords: [[0, "add9"], [5, "add9"], [7, "add9"], [0, "maj"]] },
  night: { tonic: HOME, chords: [[2, "min7"], [7, "add9"], [0, "add9"], [9, "min7"]] },
  podium: { tonic: HOME, chords: [[5, "add9"], [9, "min7"], [0, "add9"], [7, "add9"]] },
  give: { tonic: HOME, chords: [[0, "add9"], [9, "min7"], [2, "min7"], [7, "dom7"]] },
  home: { tonic: HOME, chords: [[5, "add9"], [7, "dom7"], [0, "add9"], [0, "maj"]] },
  crown: { tonic: HOME, chords: [[0, "add9"], [7, "dom7"], [5, "add9"], [7, "dom7"]] },
};

type Groove = { kick: number[]; clap: number[]; hat: number[]; open?: number[] };

const GROOVES: Record<string, Groove> = {
  floor: { kick: [0, 4, 8, 12], clap: [4, 12], hat: [2, 6, 10, 14], open: [14] },
  drive: { kick: [0, 3, 8, 10], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [7, 15] },
  half: { kick: [0, 10], clap: [8], hat: [2, 6, 10, 14] },
  push: { kick: [0, 6, 8, 14], clap: [4, 12], hat: [2, 5, 8, 11, 14], open: [13] },
  skip: { kick: [0, 7, 10], clap: [4, 12], hat: [0, 2, 3, 6, 8, 10, 11, 14], open: [15] },
};

/** the C major scale, two octaves deep, indexed by scale degree minus one */
const DEGREE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];

/**
 * The hook. One tune, stated in scale degrees over four bars — a question in
 * bars 1-2 and an answer in bars 3-4 that comes home to the tonic. Degrees are
 * used rather than chord indices because a melody has to be singable to sound
 * like a song, and every note here is consonant with the chord under it.
 */
type Cell = { at: number; len: number; deg: number };
const HOOK: Cell[][] = [
  [
    { at: 0, len: 3, deg: 3 },
    { at: 4, len: 2, deg: 5 },
    { at: 6, len: 2, deg: 6 },
    { at: 8, len: 3, deg: 5 },
    { at: 12, len: 4, deg: 3 },
  ],
  [
    { at: 0, len: 3, deg: 2 },
    { at: 4, len: 2, deg: 3 },
    { at: 6, len: 6, deg: 2 },
  ],
  [
    { at: 0, len: 3, deg: 3 },
    { at: 4, len: 2, deg: 5 },
    { at: 6, len: 2, deg: 8 },
    { at: 8, len: 3, deg: 7 },
    { at: 12, len: 4, deg: 6 },
  ],
  [
    { at: 0, len: 6, deg: 1 },
    { at: 8, len: 2, deg: 7 },
    { at: 10, len: 6, deg: 1 },
  ],
];

/** the answering countermelody, played only where the hook is resting */
const ANSWER: Cell[] = [
  { at: 2, len: 2, deg: 5 },
  { at: 6, len: 2, deg: 7 },
  { at: 10, len: 2, deg: 8 },
  { at: 14, len: 2, deg: 7 },
];

/**
 * the story beat decides the music. `motif` is the hook's variation: 0 states
 * it bare, 1 answers it with the countermelody, 2 doubles it at the octave.
 */
const SCORES: Record<string, { prog: Prog; groove: Groove; motif: number }> = {
  intro: { prog: PROGS.yearn, groove: GROOVES.half, motif: 0 },
  commits: { prog: PROGS.lift, groove: GROOVES.floor, motif: 1 },
  language: { prog: PROGS.drive, groove: GROOVES.skip, motif: 1 },
  stack: { prog: PROGS.yearn, groove: GROOVES.push, motif: 0 },
  repo: { prog: PROGS.podium, groove: GROOVES.floor, motif: 2 },
  home: { prog: PROGS.home, groove: GROOVES.push, motif: 0 },
  streak: { prog: PROGS.drive, groove: GROOVES.drive, motif: 1 },
  hours: { prog: PROGS.night, groove: GROOVES.half, motif: 0 },
  night: { prog: PROGS.night, groove: GROOVES.skip, motif: 1 },
  lines: { prog: PROGS.podium, groove: GROOVES.push, motif: 2 },
  shipping: { prog: PROGS.home, groove: GROOVES.drive, motif: 1 },
  peers: { prog: PROGS.give, groove: GROOVES.half, motif: 1 },
  taste: { prog: PROGS.give, groove: GROOVES.skip, motif: 0 },
  born: { prog: PROGS.yearn, groove: GROOVES.half, motif: 1 },
  age: { prog: PROGS.give, groove: GROOVES.floor, motif: 2 },
  persona: { prog: PROGS.crown, groove: GROOVES.drive, motif: 2 },
  summary: { prog: PROGS.lift, groove: GROOVES.floor, motif: 2 },
};

const DEFAULT_SCORE = SCORES.commits;

export function scoreFor(kind: string) {
  return SCORES[kind] ?? DEFAULT_SCORE;
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export type HitKind =
  | "kick"
  | "clap"
  | "hat"
  | "openhat"
  | "crash"
  | "riser"
  | "bass"
  | "arp"
  | "pad"
  | "lead"
  | "sparkle"
  | "roll"
  | "flourish";

/**
 * `impact` is the hero number stopping, `shimmer` the confetti leaving, and
 * `finale` the last card resolving. Every one of them is built from the chord
 * sounding under it, which is what keeps an effect from reading as a UI click.
 */
export type CueName =
  | "tick"
  | "sweep"
  | "ding"
  | "pop"
  | "whoosh"
  | "impact"
  | "shimmer"
  | "finale";

/** the voices that swing; the low end, the downbeat and the build stay on the grid */
const SWUNG = new Set<HitKind>(["hat", "openhat", "arp", "lead", "sparkle"]);

export type ScoreEvent = {
  kind: HitKind;
  /** which bar of the progression this event belongs to */
  bar?: number;
  freq?: number;
  dur?: number;
  gain?: number;
  pan?: number;
};

export interface ScoreOptions {
  /** the beat's own score; defaults to the story's centre groove */
  score?: { prog: Prog; groove: Groove; motif: number };
  /** beats in the deck, so the last one can be treated as the finale */
  total?: number;
  /** how long this beat stays on screen, in ms — the riser is placed against it */
  holdMs?: number;
  /**
   * which bar of the progression this section opens on. The deck advances it by
   * one per card so the four-chord cycle is heard across the story instead of
   * restarting on every cut — a progression that never finishes is why a loop of
   * pleasant chords still reads as random.
   */
  barBase?: number;
}

/** 0 sparse, 1 full groove, 2 full groove plus 16ths, 3 finale */
export function tierFor(section: number, total: number): 0 | 1 | 2 | 3 {
  if (section === 0) return 0;
  if (total > 1 && section >= total - 1) return 3;
  if (section < 4) return 1;
  return 2;
}

function chordAt(prog: Prog, bar: number): Chord {
  const [offset, quality] = prog.chords[bar % prog.chords.length];
  return { root: prog.tonic + offset, tones: QUALITY[quality] };
}

/**
 * Everything that fires on one sixteenth of the grid, for one beat of the deck.
 * `step` counts sixteenths from the start of the current section.
 */
export function stepEvents(step: number, section: number, opts: ScoreOptions = {}): ScoreEvent[] {
  const total = opts.total ?? 17;
  const holdMs = opts.holdMs ?? 0;
  const { prog, groove, motif } = opts.score ?? DEFAULT_SCORE;
  const tier = tierFor(section, total);
  const bar = (opts.barBase ?? 0) + Math.floor(step / 16);
  const inBar = step % 16;
  const chord = chordAt(prog, bar);
  const out: ScoreEvent[] = [];
  const phrase = bar % HOOK.length;
  const hook = HOOK[phrase];
  const variation = motif % 3;
  /** a scale degree as a midi number, in the register the octave asks for */
  const degreeMidi = (d: number, octave: number) => prog.tonic + DEGREE[(d - 1) % DEGREE.length] + 12 * octave;
  const deg = (d: number, octave = 2) => midi(degreeMidi(d, octave));
  const held = hook.find((h) => inBar >= h.at && inBar < h.at + h.len);
  /** a semitone either way of the melody is the only clash worth avoiding */
  const rubs = (a: number, b: number) => {
    const d = Math.abs((((a - b) % 12) + 12) % 12);
    return d === 1 || d === 11;
  };

  /** the accent belongs to the card change, not to the top of a bar */
  const onCut = section > 0 && step === 0;
  const timeIn = step * STEP;
  const left = holdMs / 1000 - timeIn;

  // the vacuum right before a change: nothing but the riser tail survives it
  const inGap = holdMs > 0 && left > 0 && left < 0.28;
  if (inGap) return tier === 3 && step === 0 ? [flourish()] : [];

  // riser, placed so it lands on the last sixteenth before the cut
  if (holdMs > 1800 && left > 1.5 && left <= 1.5 + STEP) {
    out.push({ kind: "riser", dur: 1.5, freq: midi(chord.root + 24) });
  }

  // a roll gathers the last bar into the cut, so the change is earned
  if (tier >= 1 && left > 0 && left < BEAT && inBar % 2 === 0) {
    out.push({ kind: "roll", gain: 0.45 + (1 - left / BEAT) * 0.55 });
  }

  for (const at of groove.open ?? []) {
    if (inBar === at && tier >= 2) out.push({ kind: "openhat", gain: 0.05 });
  }

  // drums
  if (tier === 0) {
    if (inBar === 0 || inBar === 8) out.push({ kind: "kick", gain: 0.5 });
    if (inBar === 6 || inBar === 14) out.push({ kind: "hat", gain: 0.14 });
  } else {
    if (groove.kick.includes(inBar)) {
      out.push({ kind: "kick", gain: inBar === 0 ? 1 : 0.86 });
    }
    if (groove.clap.includes(inBar)) out.push({ kind: "clap" });
    if (groove.hat.includes(inBar)) {
      out.push({ kind: "hat", gain: inBar % 4 === 0 ? 0.18 : 0.26 });
    }
  }

  // the hit that opens a new beat
  if (onCut) {
    out.push({ kind: "crash" });
    for (let i = 0; i < 3; i++) {
      out.push({ kind: "sparkle", freq: midi(chord.root + chord.tones[i] + 24), gain: 0.032 - i * 0.006, pan: i % 2 ? 0.4 : -0.4 });
    }
  }
  if (tier === 3 && step === 0) out.push(flourish());

  // bass: locked to the kick — root on the downbeat, fifth on the push — and an
  // octave under the tune so the two never fight for the same register
  if (tier === 0) {
    if (inBar === 0 || inBar === 8) {
      out.push({ kind: "bass", freq: midi(chord.root - 12), dur: STEP * 5, gain: 0.7 });
    }
  } else {
    for (const k of groove.kick) {
      if (k !== inBar) continue;
      out.push({
        kind: "bass",
        freq: midi(chord.root - 12 + (k >= 10 ? 7 : 0)),
        dur: STEP * (k === 0 ? 3.4 : 1.8),
        gain: k === 0 ? 1 : 0.8,
      });
      break;
    }
    /* five semitones under the root is the dominant below it (G under C), which is
       a chord tone; seven would be the subdominant and is the one low note that
       turns a major triad to mud */
    if (inBar === 6 || inBar === 14) {
      out.push({ kind: "bass", freq: midi(chord.root - 5), dur: STEP * 1.4, gain: 0.55 });
    }
  }

  /**
   * the countermelody answers the tune, so it only speaks where the tune is
   * holding nothing, and it steps into the lead's octave on the doubled beats
   * instead of stacking a third line on top of them.
   */
  const answerOctave = variation === 2 ? 2 : 3;
  const answerCell = variation >= 1 && phrase % 2 === 1 && !held ? ANSWER.find((a) => a.at === inBar) ?? null : null;
  /** whatever the topline sings here, which the arp has to stay out of the way of */
  const sung = held ? degreeMidi(held.deg, 2) : answerCell ? degreeMidi(answerCell.deg, answerOctave) : -1;

  // arp: the engine of the groove. It runs in eighths under the tune rather than
  // only in the tune's rests — a hook this legato leaves no rests, and without a
  // moving middle the whole track collapses to one plucked line. Each note is a
  // chord tone that is not a semitone away from whatever the melody is holding.
  if (tier >= 1 && inBar % 2 === 0) {
    const cell = inBar / 2;
    const order = [0, 2, 4, 3, 1, 3, 5, 2];
    for (let pick = 0; pick < 4; pick++) {
      let note = chord.root + chord.tones[order[(cell + phrase + pick) % 8] % 4] + 24;
      // the arp is a middle voice: above A5 it stops being texture and starts
      // competing with the topline, so the note drops an octave instead
      if (note > 90) note -= 12;
      if (sung >= 0 && rubs(note, sung)) continue;
      out.push({
        kind: "arp",
        freq: midi(note),
        dur: STEP * 1.2,
        gain: tier >= 2 ? 0.5 : 0.36,
        pan: cell % 2 ? 0.32 : -0.32,
      });
      break;
    }
  }

  // the tune: one hook, restated every four bars, so the soundtrack is something
  // a listener can carry away instead of a fresh figure on every card
  if (tier === 0) {
    for (const c of hook) {
      if (c.at === inBar) {
        out.push({ kind: "lead", freq: deg(c.deg, 1), dur: STEP * c.len * 0.9, gain: 0.62 });
      }
    }
  } else {
    for (const c of hook) {
      if (c.at !== inBar) continue;
      out.push({
        kind: "lead",
        freq: deg(c.deg, 2),
        dur: STEP * c.len * 0.94,
        gain: tier >= 2 ? 1 : 0.85,
        pan: c.deg % 2 ? 0.08 : -0.08,
      });
      if (variation === 2) {
        out.push({
          kind: "lead",
          freq: deg(c.deg, 3),
          dur: STEP * c.len * 0.8,
          gain: 0.4,
          pan: c.deg % 2 ? -0.24 : 0.24,
        });
      }
    }
    if (answerCell) {
      out.push({
        kind: "lead",
        freq: deg(answerCell.deg, answerOctave),
        dur: STEP * answerCell.len * 1.4,
        gain: 0.62,
        pan: answerCell.deg % 2 ? 0.36 : -0.36,
      });
    }
  }

  // pad, once a bar, ducked by the kick so the loop pumps
  if (inBar === 0) {
    out.push({ kind: "pad", freq: 0, dur: STEP * 16, gain: tier === 0 ? 0.05 : 0.07, pan: 0 });
  }

  /**
   * Every event carries the bar it was written for. The scheduler runs a fifth
   * of a second ahead of the grid, so a voice that recomputed the chord at play
   * time would read the next bar's harmony at every bar line — the pad and the
   * crash were a bar ahead of the tune for exactly this reason.
   */
  return out.map((ev) => ({ ...ev, bar }));
}

function flourish(): ScoreEvent {
  return { kind: "flourish", freq: midi(PROGS.lift.tonic + 12), dur: 1.9 };
}

export interface Soundtrack {
  start: () => void;
  stop: () => void;
  /**
   * Park the mix where it is. A phone that loses the tab still owns the audio
   * session, so anything left running keeps playing over whatever the user
   * opened next. `resume` picks up on the same step, not from the top.
   */
  suspend: () => void;
  resume: () => void;
  /** tell the track which beat of the deck is now on screen, and for how long */
  setSection: (index: number, holdMs?: number, kind?: string) => void;
  /** fired by the animation itself: a row landing, a bar filling, a gauge closing */
  cue: (name: CueName, step?: number) => void;
  setVolume: (v: number) => void;
  /**
   * A live tap on the mastered mix, so a recording of the deck carries the same
   * music instead of a silent reel. Created on demand and reused.
   */
  stream: () => MediaStream | null;
  running: () => boolean;
  dispose: () => void;
}

export function createSoundtrack(opts: { total?: number } = {}): Soundtrack | null {
  const AudioCtor =
    typeof window === "undefined"
      ? null
      : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;

  const ctx = new AudioCtor();
  const total = opts.total ?? 17;

  const master = ctx.createGain();
  master.gain.value = 0;

  // gentle top-end tame so the saws never get harsh on a phone speaker
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 7200;
  tone.Q.value = 0.3;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 22;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;

  master.connect(tone).connect(comp).connect(ctx.destination);

  // one shared noise bed for every percussion hit
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  let timer: number | null = null;
  let step = 0;
  let nextTime = 0;
  let section = 0;
  let barBase = 0;
  let holdMs = 0;
  let score = scoreFor("commits");
  let volume = 0.22;
  let live = false;
  let parked = false;
  let recDest: MediaStreamAudioDestinationNode | null = null;

  /** stereo width without a second graph: pan is baked into two gains */
  function bus(pan = 0) {
    if (!ctx.createStereoPanner) return master;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(master);
    return p;
  }

  function toneVoice(
    freq: number,
    when: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    detune = 0,
    sweepTo = 0,
    pan = 0,
  ) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    osc.detune.value = detune;

    if (sweepTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), when + dur * 0.35);
    }

    const peak = Math.max(0.0001, gain);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(peak, when + Math.min(0.02, dur * 0.2));
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(amp).connect(bus(pan));
    osc.start(when);
    osc.stop(when + dur + 0.05);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
  }

  /** a plucked note with a body: the voice for toplines and cues */
  function pluck(freq: number, when: number, dur: number, gain: number, bright = 2600, pan = 0) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = "triangle";
    sub.type = "sine";
    osc.frequency.value = freq;
    sub.frequency.value = freq / 2;
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(bright, when);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, bright * 0.28), when + dur);
    lp.Q.value = 0.8;

    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), when + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(amp).connect(bus(pan));
    osc.start(when);
    sub.start(when);
    osc.stop(when + dur + 0.05);
    sub.stop(when + dur + 0.05);
    osc.onended = () => {
      osc.disconnect();
      sub.disconnect();
      lp.disconnect();
      amp.disconnect();
    };
  }

  function noiseHit(when: number, dur: number, gain: number, hz: number, hz2 = 0, q = 1, pan = 0) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = hz2 > 0 ? "bandpass" : "highpass";
    bp.frequency.setValueAtTime(hz, when);
    if (hz2 > 0) bp.frequency.exponentialRampToValueAtTime(Math.max(60, hz2), when + dur);
    bp.Q.value = q;

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(Math.max(0.0001, gain), when);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(bp).connect(amp).connect(bus(pan));
    src.start(when, Math.random() * 0.4);
    src.stop(when + dur + 0.02);
    src.onended = () => {
      src.disconnect();
      amp.disconnect();
    };
  }

  /** the pad is a detuned saw stack, ducked on every kick so the bar pumps */
  function padChord(when: number, dur: number, gain: number, root: number, tones: number[], kickEvery: boolean) {
    for (const tone of tones.slice(0, 4)) {
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = midi(root + tone);
        osc.detune.value = detune;

        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(900, when);
        lp.frequency.linearRampToValueAtTime(2100, when + dur * 0.5);

        const amp = ctx.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), when + 0.25);
        if (kickEvery) {
          for (let b = 0; b < 4; b++) {
            const at = when + b * BEAT;
            amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain * 0.42), at + 0.02);
            amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), at + BEAT * 0.62);
          }
        } else {
          amp.gain.setValueAtTime(Math.max(0.0001, gain), when + dur * 0.6);
        }
        amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        osc.connect(lp).connect(amp).connect(bus(detune > 0 ? 0.35 : -0.35));
        osc.start(when);
        osc.stop(when + dur + 0.05);
        osc.onended = () => {
          osc.disconnect();
          lp.disconnect();
          amp.disconnect();
        };
      }
    }
  }

  function play(ev: ScoreEvent, at: number) {
    const chord = chordAt(score.prog, ev.bar ?? barBase);
    const g = ev.gain ?? 1;
    switch (ev.kind) {
      case "kick": {
        toneVoice(120, at, 0.24, "sine", 0.42 * g, 0, 46);
        noiseHit(at, 0.03, 0.1 * g, 1800);
        break;
      }
      case "clap":
        noiseHit(at, 0.13, 0.16 * g, 1100, 0, 1);
        noiseHit(at + 0.012, 0.09, 0.1 * g, 1500, 0, 1);
        break;
      case "hat":
        noiseHit(at, 0.045, 0.2 * g, 6200, 0, 0.7, ev.pan ?? 0);
        break;
      case "openhat":
        noiseHit(at, 0.22, 0.06 * g, 5200, 0, 0.7, ev.pan ?? 0);
        break;
      case "roll": {
        // a straight 16th build: the last bar before a cut
        noiseHit(at, 0.05, 0.09 * g, 2600, 0, 1.2);
        break;
      }
      case "crash":
        noiseHit(at, 0.9, 0.08, 3200, 0, 0.4);
        toneVoice(midi(chord.root + 24), at, 0.5, "sine", 0.04);
        break;
      case "riser": {
        const dur = ev.dur ?? 1.5;
        noiseHit(at, dur, 0.085, 400, 6000, 2.4);
        toneVoice(ev.freq ?? midi(chord.root + 24), at, dur, "sine", 0.04, 0, (ev.freq ?? midi(chord.root + 24)) * 2);
        break;
      }
      case "bass":
        toneVoice(ev.freq ?? 60, at, ev.dur ?? STEP * 2, "sawtooth", 0.11 * g, 0);
        toneVoice((ev.freq ?? 60) / 2, at, ev.dur ?? STEP * 2, "sine", 0.2 * g);
        break;
      case "arp":
        pluck(ev.freq ?? 440, at, ev.dur ?? STEP, 0.05 * g, 3200, ev.pan ?? 0);
        break;
      case "lead":
        pluck(ev.freq ?? 440, at, ev.dur ?? STEP * 1.5, 0.075 * g, 4200, ev.pan ?? 0);
        break;
      case "sparkle":
        toneVoice(ev.freq ?? 880, at, 0.3, "sine", 0.04 * g, 0, 0, ev.pan ?? 0);
        break;
      case "pad":
        padChord(at, ev.dur ?? STEP * 16, ev.gain ?? 0.07, chord.root, chord.tones, tierFor(section, total) > 0);
        break;
      case "flourish": {
        const base = PROGS.lift;
        const run = [0, 4, 7, 12, 16, 19, 24, 28];
        for (let i = 0; i < run.length; i++) {
          pluck(midi(base.tonic + 24 + run[i]), at + i * 0.055, 0.5, 0.07 - i * 0.005, 4200, i % 2 ? 0.3 : -0.3);
        }
        noiseHit(at, 1.4, 0.12, 2600, 0, 0.4);
        toneVoice(96, at, 0.5, "sine", 0.34, 0, 42);
        break;
      }
    }
  }

  /** one-shot sounds the animation fires, always inside the beat it is on */
  function cueHit(name: CueName, n: number, at: number) {
    const chord = chordAt(score.prog, barBase + Math.floor(step / 16));
    const scale = [0, 2, 4, 5, 7, 9, 11, 12];
    switch (name) {
      case "tick": {
        const deg = scale[Math.min(7, n)];
        pluck(midi(chord.root + 24 + deg), at, 0.22, 0.05, 5200, n % 2 ? 0.35 : -0.35);
        noiseHit(at, 0.03, 0.03, 5200, 0, 1);
        break;
      }
      case "sweep":
        noiseHit(at, 0.34, 0.05, 500, 5400, 1.8, n % 2 ? 0.3 : -0.3);
        break;
      case "ding": {
        const f = midi(chord.root + 36);
        toneVoice(f, at, 0.9, "sine", 0.048);
        toneVoice(f * 1.5, at + 0.01, 0.6, "sine", 0.02);
        break;
      }
      case "pop": {
        toneVoice(140, at, 0.16, "sine", 0.16, 0, 54);
        for (let i = 0; i < 3; i++) {
          toneVoice(midi(chord.root + chord.tones[i] + 24), at + 0.02 + i * 0.03, 0.24, "sine", 0.03, 0, 0, i % 2 ? 0.4 : -0.4);
        }
        break;
      }
      case "whoosh":
        noiseHit(at, 0.42, 0.055, 4800, 500, 1.6);
        break;
      /* the count has stopped: this is the sentence the card exists to say, so it
         gets a body — a kick transient, a slap of air, and the chord opened up
         an octave over the tune. A tick here would be a spreadsheet. */
      case "impact": {
        toneVoice(126, at, 0.34, "sine", 0.26, 0, 44);
        noiseHit(at, 0.09, 0.065, 2600, 700, 0.9);
        for (let i = 0; i < 3; i++) {
          toneVoice(
            midi(chord.root + chord.tones[i] + 36),
            at + 0.015 + i * 0.022,
            0.8 - i * 0.14,
            "sine",
            0.038 - i * 0.009,
            0,
            0,
            i % 2 ? 0.38 : -0.38,
          );
        }
        break;
      }
      /* confetti: a short run climbing the chord, fanning out as it rises */
      case "shimmer": {
        const run = [0, 4, 7, 12, 16, 19];
        for (let i = 0; i < run.length; i++) {
          pluck(midi(chord.root + run[i] + 36), at + i * 0.042, 0.4, 0.026 - i * 0.003, 5600, (i - 2.5) * 0.2);
        }
        noiseHit(at, 0.5, 0.022, 5200, 9000, 0.7);
        break;
      }
      case "finale": {
        const one = chordAt(score.prog, 0);
        for (let i = 0; i < 4; i++) {
          pluck(midi(one.root + one.tones[i] + 24), at + i * 0.012, 1.5, 0.05, 3600, i % 2 ? 0.3 : -0.3);
        }
        noiseHit(at, 1.2, 0.07, 2800, 0, 0.5);
        break;
      }
    }
  }

  function tick() {
    /* schedule barely ahead of the clock. 0.2s of room is generous for a 40ms
       timer but it is also how late every card-opening downbeat could arrive —
       half a sixteenth after the card you are watching, which is the delay
       people hear as "lagunya telat". 0.09 keeps the grid honest and still
       cannot starve between two ticks. */
    const horizon = ctx.currentTime + 0.09;
    while (nextTime < horizon) {
      /* shuffle, not quantise: the upbeat of every beat lands a hair late, and a
         sixteenth between the beats a little less. Straight 16ths at 122 is what
         makes a synthesised loop play like a metronome with chords over it. */
      const drag = step % 4 === 2 ? STEP * 0.2 : step % 2 === 1 ? STEP * 0.1 : 0;
      for (const ev of stepEvents(step, section, { total, holdMs, score, barBase })) {
        play(ev, SWUNG.has(ev.kind) ? nextTime + drag : nextTime);
      }
      step++;
      nextTime += STEP;
    }
  }

  return {
    start() {
      if (live) {
        parked = false;
        void ctx.resume();
        return;
      }
      live = true;
      parked = false;
      void ctx.resume();
      nextTime = ctx.currentTime + 0.02;
      step = 0;
      /* a fade that starts at silence is not a fade, it is a delay: from 0.0001
         the exponential ramp spends most of its 0.7s below anything a room can
         hear, so the first card looked open and nothing had started. come in
         already audible and let the tail of the ramp be the soft part. */
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(0.0001, volume * 0.7), ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, volume),
        ctx.currentTime + 0.18,
      );
      timer = window.setInterval(tick, 40);
    },
    stop() {
      if (!live) return;
      live = false;
      parked = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    },
    suspend() {
      if (!live || parked) return;
      parked = true;
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
      // freezing the clock holds every already-scheduled hit, so nothing is
      // queued up to fire all at once when the deck comes back
      void ctx.suspend().catch(() => undefined);
    },
    resume() {
      if (!live || !parked) return;
      parked = false;
      void ctx.resume().catch(() => undefined);
      nextTime = Math.max(nextTime, ctx.currentTime + 0.05);
      timer = window.setInterval(tick, 40);
    },
    setSection(index, ms, kind) {
      const changed = index !== section;
      section = Math.max(0, index);
      holdMs = ms ?? 0;
      if (kind) score = scoreFor(kind);
      /* one chord per card: the harmony walks the cycle across the deck instead
         of restarting inside it, so the progression resolves on the finale
         (section 11 opens on the crown's dominant, the last card comes home) */
      barBase = score.prog.chords.length ? section % score.prog.chords.length : 0;
      // a new beat restarts the grid so the impact lands with the card
      if (changed && live) {
        step = 0;
        /* and it restarts it *now*. holding the scheduler's already-promised
           nextTime meant the card opened on the old card's leftover sixteenth,
           so every beat began up to a fifth of a second behind its own picture */
        nextTime = ctx.currentTime + 0.02;
      }
    },
    cue(name, n = 0) {
      if (!live || ctx.state !== "running") return;
      /* the animation decides when a row lands, the clock decides when a beat is.
         firing on the animation's own frame put every effect in the gaps between
         drums, which is the half of " efek suaranya ga sesuai" that nobody can
         name: the snap joins the next sixteenth instead, a few milliseconds late */
      const now = ctx.currentTime;
      const steps = Math.max(0, Math.ceil((now - nextTime) / STEP));
      cueHit(name, n, nextTime + steps * STEP);
    },
    setVolume(v: number) {
      volume = Math.max(0, Math.min(0.6, v));
      if (live) master.gain.setTargetAtTime(Math.max(0.0001, volume), ctx.currentTime, 0.12);
    },
    running: () => live && !parked && ctx.state === "running",
    stream() {
      const make = ctx.createMediaStreamDestination;
      if (!make) return null;
      if (!recDest) {
        recDest = make.call(ctx);
        // taken after the compressor so a reel carries the same mix as the room
        comp.connect(recDest);
      }
      return recDest.stream;
    },
    dispose() {
      if (timer !== null) window.clearInterval(timer);
      void ctx.close().catch(() => undefined);
    },
  };
}

/* --------------------------------------------------------------- cue bridge
 *
 * The visuals fire cues without prop drilling: the deck registers its track and
 * every component in the beat calls through here. Cues go quiet while a card is
 * being rasterised so an export never captures a sound that is not in the file.
 */

let track: Soundtrack | null = null;
let cuesOn = true;

export function registerTrack(next: Soundtrack | null) {
  track = next;
}

export function setCues(on: boolean) {
  cuesOn = on;
}

export function cue(name: CueName, step = 0) {
  if (track && cuesOn) track.cue(name, step);
}
