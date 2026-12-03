/**
 * The soundtrack is synthesised in the browser instead of shipping an audio
 * file. It is therefore original work with nothing to license, which is the
 * only kind of music that is safe to autoplay inside a shareable Story.
 *
 * Structure: a four-chord loop (Am9 - Fmaj7 - Cmaj9 - G6) at 100 BPM with a soft
 * pad, a root/fifth bass, and a pentatonic-anchored arp. Each card advances the
 * chord, so the music audibly turns as the deck does.
 */

const BPM = 100;
const BEAT = 60 / BPM;
const STEP = BEAT / 2;

type Chord = { root: number; tones: number[] };

const CHORDS: Chord[] = [
  { root: 45, tones: [57, 60, 64, 71] }, // A  A3 C4 E4 B4
  { root: 41, tones: [53, 57, 60, 64] }, // F  F3 A3 C4 E4
  { root: 48, tones: [60, 64, 67, 74] }, // C  C4 E4 G4 D5
  { root: 43, tones: [55, 59, 62, 64] }, // G  G3 B3 D4 E4
];

const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 3, 0];

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export interface Soundtrack {
  start: () => void;
  stop: () => void;
  setSection: (index: number) => void;
  setVolume: (v: number) => void;
  running: () => boolean;
  dispose: () => void;
}

export function createSoundtrack(): Soundtrack | null {
  const AudioCtor =
    typeof window === "undefined"
      ? null
      : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;

  const ctx = new AudioCtor();

  const master = ctx.createGain();
  master.gain.value = 0;

  const shelf = ctx.createBiquadFilter();
  shelf.type = "lowpass";
  shelf.frequency.value = 2600;
  shelf.Q.value = 0.4;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 24;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.008;
  comp.release.value = 0.25;

  master.connect(shelf).connect(comp).connect(ctx.destination);

  let timer: number | null = null;
  let step = 0;
  let nextTime = 0;
  let section = 0;
  let volume = 0.22;
  let live = false;

  function voice(
    freq: number,
    when: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    detune = 0,
    filterTo = 0,
  ) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;

    if (filterTo > 0) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(filterTo, when);
      lp.frequency.exponentialRampToValueAtTime(Math.max(220, filterTo * 0.35), when + dur);
      osc.connect(lp).connect(amp);
    } else {
      osc.connect(amp);
    }
    amp.connect(master);

    const peak = Math.max(0.0001, gain);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(peak, when + Math.min(0.06, dur * 0.25));
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.start(when);
    osc.stop(when + dur + 0.05);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
  }

  function scheduleStep(at: number, index: number) {
    const chord = CHORDS[section % CHORDS.length];
    const bar = Math.floor(index / 8);
    const inBar = index % 8;

    // pad, once per bar
    if (inBar === 0) {
      const dur = STEP * 8;
      for (const tone of chord.tones) {
        voice(midi(tone), at, dur, "triangle", 0.05, -6, 1400);
        voice(midi(tone), at, dur, "sine", 0.035, 7);
      }
    }

    // bass on 1 and 5
    if (inBar === 0 || inBar === 4) {
      const note = inBar === 0 ? chord.root : chord.root + 7;
      voice(midi(note), at, STEP * 2.4, "sine", 0.13);
    }

    // arp, thin out in the last bar of a section so transitions breathe
    const density = bar % 4 === 3 ? 2 : 1;
    if (inBar % density === 0) {
      const tone = chord.tones[ARP_PATTERN[inBar] % chord.tones.length] + 12;
      voice(midi(tone), at, STEP * 1.1, "triangle", 0.055, 3);
    }

    // a soft up-beat tick keeps the pulse without turning into a drum machine
    if (inBar === 6 && bar % 2 === 1) {
      voice(midi(chord.tones[2] + 24), at, STEP * 0.35, "sine", 0.02);
    }
  }

  function tick() {
    const horizon = ctx.currentTime + 0.25;
    while (nextTime < horizon) {
      scheduleStep(nextTime, step);
      step++;
      nextTime += STEP;
    }
  }

  return {
    start() {
      if (live) return;
      live = true;
      void ctx.resume();
      nextTime = ctx.currentTime + 0.12;
      step = 0;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), ctx.currentTime + 1.1);
      timer = window.setInterval(tick, 60);
    },
    stop() {
      if (!live) return;
      live = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    },
    setSection(index: number) {
      section = Math.max(0, index);
    },
    setVolume(v: number) {
      volume = Math.max(0, Math.min(0.6, v));
      if (live) master.gain.setTargetAtTime(Math.max(0.0001, volume), ctx.currentTime, 0.12);
    },
    running: () => live,
    dispose() {
      if (timer !== null) window.clearInterval(timer);
      void ctx.close().catch(() => undefined);
    },
  };
}
