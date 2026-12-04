"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { buildSlides, type Slide } from "./slides";
import { StoryCard } from "./StoryCard";
import { ShareSheet } from "./ShareSheet";
import { cardBlob, saveBlob } from "./share";
import { canRecordReel, recordReel, type ReelBeat, type ReelHandle } from "./reel";
import { Tilt, usePointerLight, useParallaxStage } from "./fx";
import { createSoundtrack, cue, registerTrack, setCues, type Soundtrack } from "@/lib/audio";
import type { WrappedStats } from "@/lib/wrapped/types";

/** beats that need reading time hold longer */
const HOLD: Record<Slide["kind"], number> = {
  intro: 5200,
  commits: 6400,
  language: 6000,
  stack: 7800,
  repo: 6600,
  home: 6200,
  streak: 7400,
  hours: 7600,
  night: 6800,
  lines: 6800,
  shipping: 6800,
  peers: 6600,
  taste: 6400,
  born: 6000,
  age: 6400,
  persona: 9200,
  summary: 0,
};

/* A beat on film gets less time than a beat being read: the card has already
   been seen, and a reel that runs past a minute does not get watched. Seventeen
   of these land at ~45s, which is still a Story-length film. */
const REEL_MS: Record<Slide["kind"], number> = {
  intro: 3000,
  commits: 2400,
  language: 2400,
  stack: 2800,
  repo: 2400,
  home: 2400,
  streak: 2800,
  hours: 2800,
  night: 2600,
  lines: 2400,
  shipping: 2400,
  peers: 2600,
  taste: 2400,
  born: 2400,
  age: 2600,
  persona: 3200,
  summary: 3400,
};

export function Deck({ stats }: { stats: WrappedStats }) {
  const { t, locale } = useT();
  const router = useRouter();
  const reduce = useReducedMotion();
  const slides = useMemo(() => buildSlides(stats, locale), [stats, locale]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "capture">(null);
  const [sharing, setSharing] = useState(false);
  const [caption, setCaption] = useState("");
  const [reel, setReel] = useState<
    null | { phase: "render"; step: number; total: number } | { phase: "film"; pct: number }
  >(null);
  const abort = useRef<ReelHandle | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  /** during a crossfade both cards are mounted, and React clears the exiting
      one's ref after the new one has claimed it — only a mount may claim it */
  const attachCard = useCallback((node: HTMLDivElement | null) => {
    if (node) cardRef.current = node;
  }, []);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const track = useRef<Soundtrack | null>(null);
  /* A story deck is scrolled, the way every other story someone reads on a
     phone: down for the next beat, up for the one before. The touch is tracked
     as one gesture — it claims the pointer only once the finger is clearly
     moving vertically, so a tap on a control stays a tap; the card rides the
     drag so the screen answers the hand; and every way a pointer can end — up,
     cancel, lost capture, a second finger — hands the clock back. A wheel or a
     trackpad flick does the same job on a laptop. Once the reader has driven it
     themselves, the deck stops driving them: autoplay is a preview, not a
     promise to keep moving under somebody who is scrolling. */
  const drag = useRef<{ id: number; x: number; y: number; t: number; taken: boolean } | null>(null);
  const wheel = useRef<{ sum: number; lock: number }>({ sum: 0, lock: 0 });
  const [manual, setManual] = useState(false);
  const pull = useMotionValue(0);
  const pullY = useSpring(pull, { stiffness: 480, damping: 40, mass: 0.6 });
  const last = slides.length - 1;
  const slide = slides[index];
  const hold = HOLD[slide?.kind ?? "intro"];
  /* a reel is an export too: it freezes every card, holds the autoplay back so
     it cannot move the arrangement out from under the camera, and keeps the
     animation cues out of the file */
  const still = busy !== null || sharing || reel !== null;

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, last)), [last]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  /** one place decides whether a finished touch was a scroll, a flick or a tap */
  const endDrag = useCallback(
    (e: { pointerId: number; clientX: number; clientY: number }, commit: boolean) => {
      const d = drag.current;
      drag.current = null;
      pull.set(0);
      setPaused(false);
      if (!d || d.id !== e.pointerId || !commit || still) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      const ms = Math.max(1, performance.now() - d.t);
      const vertical = Math.abs(dy) > Math.abs(dx);
      // a long pull or a short fast one: phones are flicked, not pushed
      if (vertical && (Math.abs(dy) > 52 || (Math.abs(dy) / ms > 0.5 && Math.abs(dy) > 24))) {
        setManual(true);
        if (dy < 0) next();
        else prev();
        return;
      }
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        // tap: left edge rewinds, anywhere else advances
        setManual(true);
        if (e.clientX < window.innerWidth * 0.3) prev();
        else next();
      }
    },
    [pull, next, prev, still],
  );

  /** the beat's own headline is the caption, so the post says what the card says */
  const openShare = useCallback(() => {
    const nodes = cardRef.current?.querySelectorAll("[data-caption]") ?? [];
    // data-final carries the settled word on beats whose letters are still rolling
    const read = (el: Element) =>
      (el.getAttribute("data-final") ?? el.textContent ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    const head = [...nodes].map(read).filter(Boolean).join(" ");
    setCaption([head, t("deck.share.captionTail")].filter(Boolean).join(" "));
    setSharing(true);
  }, [t]);

  /** cancelling mid-render has to hand the frozen state back, not just stop */
  const cancelReel = useCallback(() => {
    if (abort.current) abort.current.cancelled = true;
    setBusy(null);
    setReel(null);
  }, []);

  /* the pointer leans the light field against the headline */
  useParallaxStage(stageRef, 1);
  /* and lights the room the card is standing in, which is what makes the cut
     between beats feel like a place rather than a full-screen image */
  const roomRef = useRef<HTMLDivElement | null>(null);
  usePointerLight(roomRef, 1);

  /* the track is synthesised, and a browser only lets it sound after a gesture.
     the tap that opened the deck already counts — the deck is here because
     somebody pressed something — so the page reads the activation the browser
     already has instead of waiting for a second one inside the deck, which is
     why the first cards used to run silent. a cold load with no gesture at all
     still arms on the first key or touch. */
  const [touched, setTouched] = useState(false);
  const armed =
    touched ||
    !!(
      typeof navigator !== "undefined" &&
      (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
        ?.hasBeenActive
    );

  useEffect(() => {
    const arm = () => setTouched(true);
    window.addEventListener("keydown", arm);
    window.addEventListener("pointerdown", arm);
    return () => {
      window.removeEventListener("keydown", arm);
      window.removeEventListener("pointerdown", arm);
    };
  }, []);

  useEffect(() => {
    const s = createSoundtrack({ total: slides.length });
    if (!s) return;
    /* the track plays under a story someone is watching, not as a soundtrack on
       its own. 0.5 put the drums over the room, and every animation cue landed on
       top of that — the mix read as loud and the effects as unrelated noise */
    s.setVolume(0.3);
    track.current = s;
    registerTrack(s);
    return () => {
      registerTrack(null);
      s.dispose();
      track.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    track.current?.setSection(index, hold, slide?.kind);
  }, [index, hold, slide?.kind]);

  useEffect(() => {
    const s = track.current;
    if (!s || !armed) return;
    if (muted) s.stop();
    else s.start();
  }, [muted, armed]);

  /* A phone keeps the audio session when the tab goes away, so the soundtrack
     would carry on over whatever the user opened next. Parking the context
     holds its clock rather than its place: coming back continues the bar that
     was playing instead of starting the deck again. */
  useEffect(() => {
    const settle = () => {
      const s = track.current;
      if (!s) return;
      if (document.visibilityState === "hidden") s.suspend();
      else if (armed && !muted) s.resume();
    };
    document.addEventListener("visibilitychange", settle);
    window.addEventListener("pagehide", settle);
    return () => {
      document.removeEventListener("visibilitychange", settle);
      window.removeEventListener("pagehide", settle);
    };
  }, [armed, muted]);

  /* an export frame is silent: the cues belong to the live deck, not the PNG */
  useEffect(() => {
    setCues(!still);
  }, [still]);

  /* the closing beat is an ending, so the track resolves instead of cutting */
  useEffect(() => {
    if (index !== last || !armed || muted) return;
    const id = window.setTimeout(() => cue("finale"), 480);
    return () => window.clearTimeout(id);
  }, [index, last, armed, muted]);

  useEffect(() => {
    if (paused || still || manual || !hold || index >= last) return;
    const id = setTimeout(next, hold);
    return () => clearTimeout(id);
  }, [index, paused, still, manual, hold, next, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const field = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (e.key === "Escape") {
        if (reel) cancelReel();
        else if (sharing) setSharing(false);
        else router.back();
        return;
      }
      if (sharing || reel || field) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        setManual(true);
        next();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setManual(true);
        prev();
      } else if (e.key.toLowerCase() === "m") {
        setMuted((m) => !m);
      } else if (e.key.toLowerCase() === "s") {
        openShare();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, router, sharing, openShare, reel, cancelReel]);

  /* A mouse wheel and a trackpad are the phone thumb on a laptop. One beat per
     gesture: a single notch is ~100px, so the threshold turns a notch into a
     card without a heavy scroll running through the whole story, and the lock
     is the cooldown that keeps a fast flick from skipping three beats at once. */
  useEffect(() => {
    const room = roomRef.current;
    if (!room) return;
    const onWheel = (e: WheelEvent) => {
      if (still) return;
      if ((e.target as HTMLElement).closest("[data-no-swipe]")) return;
      const state = wheel.current;
      const now = performance.now();
      if (now < state.lock) {
        e.preventDefault();
        return;
      }
      // a wheel that reverses mid-gesture is the reader changing their mind
      if (state.sum && Math.sign(e.deltaY) !== Math.sign(state.sum)) state.sum = 0;
      state.sum += e.deltaY;
      if (Math.abs(state.sum) < 78) {
        e.preventDefault();
        return;
      }
      const dir = state.sum > 0 ? 1 : -1;
      state.sum = 0;
      state.lock = now + 420;
      setManual(true);
      setPaused(false);
      if (dir > 0) next();
      else prev();
      e.preventDefault();
    };
    room.addEventListener("wheel", onWheel, { passive: false });
    return () => room.removeEventListener("wheel", onWheel);
  }, [next, prev, still]);

  if (!slide) return null;

  const filename = `github-wrapped-${stats.year}-${slide.kind}.png`;
  const reelProgress = !reel ? 0 : reel.phase === "render" ? reel.step / reel.total : reel.pct;

  const capture = async (): Promise<Blob | null> => {
    const node = cardRef.current;
    if (!node) return null;
    setBusy("capture");
    setPaused(true);
    // two frames so the frozen card is on screen before it is rasterised
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    const blob = await cardBlob(node);
    setBusy(null);
    setPaused(false);
    return blob;
  };

  const saveCard = async () => {
    const blob = await capture();
    if (blob) saveBlob(blob, filename);
  };

  /* --------------------------------------------------------------- the reel */

  /** a frozen card is on screen once the freeze class has painted */
  const settle = () =>
    new Promise<void>((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(done, 90))),
    );

  const makeReel = async () => {
    if (reel) return;
    const total = slides.length;
    const handle: ReelHandle = { cancelled: false };
    const from = index;
    abort.current = handle;
    setSharing(false);

    // pass one: the seventeen cards, rasterised at story resolution one after
    // the other, exactly as the PNG export does it for a single card
    setReel({ phase: "render", step: 0, total });
    const beats: ReelBeat[] = [];
    setBusy("capture");
    for (let i = 0; i < total; i++) {
      if (handle.cancelled) break;
      setIndex(i);
      await settle();
      const node = cardRef.current;
      const blob = node ? await cardBlob(node) : null;
      if (blob) beats.push({ blob, ms: REEL_MS[slides[i].kind] });
      setReel({ phase: "render", step: i + 1, total });
    }
    setBusy(null);
    if (handle.cancelled || beats.length !== total) {
      abort.current = null;
      setReel(null);
      setIndex(from);
      return;
    }

    // pass two: the camera, running in real time against the same clock the
    // recorder reads, so the film is as long as it looks
    setReel({ phase: "film", pct: 0 });
    /* a reel is posted where people are not, so its mix is cut for a phone
       speaker held at arm's length rather than for the room it was filmed in */
    if (!muted) track.current?.setVolume(0.42);
    let mark = -1;
    const out = await recordReel({
      beats,
      audio: muted ? null : (track.current?.stream() ?? null),
      reduce: !!reduce,
      handle,
      onBeat: (i) => track.current?.setSection(i, REEL_MS[slides[i].kind], slides[i].kind),
      onProgress: (ms, all) => {
        const p = Math.round((ms / all) * 24) / 24;
        if (p === mark) return;
        mark = p;
        setReel({ phase: "film", pct: p });
      },
    });
    abort.current = null;
    setReel(null);
    setIndex(from);
    track.current?.setVolume(0.3);
    if (out && typeof out !== "string") saveBlob(out.blob, `github-wrapped-${stats.year}-reel.${out.ext}`);
  };

  return (
    <div
      ref={roomRef}
      className={`fixed inset-0 z-60 flex justify-center bg-[#05050a] ${still ? "deck-freezing" : ""}`}
      /* the page itself never scrolls — every beat is a card, not a position in a
         document — so a vertical drag is always ours. the sheet is the one panel
         that may need a finger-scroll, and it owns the screen while it is open,
         so the stage gives the gesture back to it. */
      style={{ touchAction: sharing ? "auto" : "none" }}
      onPointerDown={(e) => {
        if (still) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if ((e.target as HTMLElement).closest("[data-no-swipe]")) return;
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          t: performance.now(),
          taken: false,
        };
        setPaused(true);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.taken) {
          // vertical intent only: a wobble on a tap and a sideways attempt stay gestures the card never moves
          if (Math.abs(dy) < 9 || Math.abs(dy) <= Math.abs(dx)) return;
          d.taken = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        // damped and bounded, so an over-drag at either end feels heavy rather than broken
        pull.set(Math.max(-90, Math.min(90, dy * 0.32)));
      }}
      onPointerUp={(e) => endDrag(e, true)}
      onPointerCancel={(e) => endDrag(e, false)}
      onLostPointerCapture={(e) => {
        if (drag.current?.taken) endDrag(e, false);
      }}
    >
      {/* the beat bleeds past the card, like a story that fills the screen */}
      <AnimatePresence>
        <motion.div
          key={`${slide.kind}-${index}`}
          className="deck-aura pointer-events-none absolute inset-0"
          style={{ ["--au-a" as string]: slide.a, ["--au-b" as string]: slide.b }}
          initial={{ opacity: 0 }}
          animate={{ opacity: still ? 0.7 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.9, ease: "easeInOut" }}
          aria-hidden="true"
        />
      </AnimatePresence>

      {/* a wide, dim field on the backdrop that gathers under the cursor, in the
          beat's own two hues. The card is rasterised on its own, so this light is
          part of the room and never part of the exported PNG. */}
      <div
        className="deck-spot pointer-events-none absolute inset-0"
        style={{ ["--au-a" as string]: slide.a, ["--au-b" as string]: slide.b }}
        aria-hidden="true"
      />

      {/* the change lands with a bloom, so a new beat feels hit, not swapped in */}
      <AnimatePresence>
        <motion.div
          key={`flash-${index}`}
          className="deck-flash pointer-events-none absolute inset-0 z-20"
          style={{ ["--fl-a" as string]: slide.a, ["--fl-b" as string]: slide.b }}
          initial={{ opacity: reduce ? 0 : 0.9 }}
          animate={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.55, ease: "easeOut" }}
          aria-hidden="true"
        />
      </AnimatePresence>

      {/* three rows, so the chrome bands are measured instead of guessed: an
          absolutely positioned bar can grow taller than the padding reserved
          for it and start sitting on top of the card */}
      <div className="relative grid h-full w-full max-w-[min(100%,calc(100dvh*9/16))] grid-rows-[auto_minmax(0,1fr)_auto]">
        {/* progress — the band is marked out of the gesture so a tap on a control
            is only a tap: it never rewinds the deck behind the finger */}
        <div className="safe-top z-30 px-3" data-no-swipe="">
          {/* the strip is a scrubber, not just a meter: a beat is one tap away,
              which is what makes a 17-card story feel handled rather than watched */}
          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.kind}
                type="button"
                onClick={() => {
                  setManual(true);
                  setIndex(i);
                }}
                aria-label={t("deck.progressAria", { current: i + 1, total: slides.length })}
                aria-current={i === index ? "step" : undefined}
                className="group flex h-4 flex-1 cursor-pointer items-center"
              >
                <span
                  className={`h-[3px] w-full overflow-hidden rounded-full transition-colors ${
                    i === index ? "bg-white/45" : "bg-white/25 group-hover:bg-white/50"
                  }`}
                >
                  {i < index ? (
                    <span className="block h-full w-full bg-white" />
                  ) : i === index ? (
                    <span
                      key={`run-${index}`}
                      className="seg-fill block h-full w-full bg-white"
                      style={{
                        animationDuration: `${hold || 1}ms`,
                        animationPlayState: paused || still ? "paused" : "running",
                      }}
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>

          {/* a truncated harvest still prints a number, and a number read halfway is
              the one wrong answer a wrap is allowed to give. it sits outside the card
              so the exported PNG keeps its claim and the viewer keeps the warning. */}
          {stats.coverage.reposSkipped > 0 ? (
            <p className="mt-2 rounded-lg bg-black/40 px-2.5 py-1.5 text-[0.68rem] leading-snug text-white/85 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
              {t("deck.partialRead", { count: stats.coverage.reposSkipped })}
            </p>
          ) : null}

          <div className="mt-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm"
              aria-label={t("deck.closeAria")}
            >
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
            <span className="tnum font-mono text-[0.7rem] text-white/80">
              {t("deck.progressAria", { current: index + 1, total: slides.length })}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (sharing ? setSharing(false) : openShare())}
                className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm"
                aria-label={t("deck.share.title")}
                aria-pressed={sharing}
              >
                <ShareIcon />
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm"
                aria-label={muted ? t("deck.muteOff") : t("deck.muteOn")}
                aria-pressed={!muted}
              >
                {muted ? <MuteIcon /> : <SoundIcon />}
              </button>
            </div>
          </div>
        </div>

        {/* card — height drives the frame, the chrome bands stay clear of it */}
        <div ref={stageRef} className="flex min-h-0 items-center justify-center px-3 py-2.5">
          <Tilt strength={3}>
            {/* the sizer owns the box and the cards sit absolutely inside it, so
                a change can crossfade. with mode="wait" the old card had to
                finish leaving before the new one arrived: 470ms of every
                transition showed an empty stage, which is the moment a story
                stops looking produced */}
            <div className="relative mx-auto aspect-9/16 h-full max-w-full">
              <AnimatePresence initial={false}>
                <motion.div
                  key={`${locale}-${index}`}
                  ref={attachCard}
                  className="absolute inset-0 will-change-transform"
                  /* the next beat comes up from under the reader's thumb and the
                     one before recedes upward behind it, so a scroll reads as a
                     page turning rather than a slideshow cutting. The hand used to
                     defocus through the change; blurring the whole light field and
                     grain twice per frame at phone resolution is what made the
                     deck stutter, so the depth is in the movement instead.
                     The push lives on this outer box and the finger-drag on the
                     inner one: sharing a single `y` would make the spring that
                     carries the card home fight the exit animation for the same
                     value, and the outgoing card would stall rather than recede. */
                  initial={
                    reduce || still
                      ? { opacity: 1 }
                      : { opacity: 0, y: 64, scale: 1.06 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 1 } : { opacity: 0, y: -54, scale: 0.86 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 300, damping: 26, mass: 0.8 }
                  }
                >
                  <motion.div
                    className="h-full w-full"
                    /* the card rides the finger while a scroll is live, then springs
                       home. a deck that only moves after the lift reads dead under a
                       thumb, which is the other half of what "swipe-nya rusak" means */
                    style={{ y: pullY }}
                  >
                    <StoryCard
                      slide={slide}
                      index={index + 1}
                      total={slides.length}
                      frozen={busy !== null}
                      handle={stats.identity.login}
                      year={stats.year}
                    />
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>
          </Tilt>
        </div>

        {/* a story that scrolls needs to be seen scrolling. one word on the first
            beat, drifting with the direction, and it is gone the moment the reader
            takes the wheel themselves */}
        {index === 0 && !manual && !still ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-24 z-30 flex justify-center">
            <span className="hint-drift inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[0.7rem] font-medium tracking-wide text-white/85 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
              {t("deck.scrollHint")}
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <path
                  d="M12 5v13m0 0-5-5m5 5 5-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        ) : null}

        {/* one balanced bar: the arrow at the left, share dead centre, and the
            download only on the last beat. no floating label above a button —
            the icon and its ring already say what the button is for */}
        <div className="safe-bottom z-30 px-4" data-no-swipe="">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (index === last) {
                  setIndex(0);
                  setPaused(false);
                  // a replay is the deck telling the story again, so it drives
                  setManual(false);
                } else {
                  next();
                }
              }}
              aria-label={index === last ? t("deck.restart") : t("deck.nextAria")}
              className="focus-ring flex h-11 w-11 justify-self-start items-center justify-center rounded-full bg-black/40 text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm transition-transform duration-200 hover:scale-105"
            >
              {index === last ? <ReplayIcon /> : <NextIcon />}
            </button>

            <button type="button" className="btn-ghost text-white" onClick={openShare}>
              <ShareIcon />
              {t("deck.summary.share")}
            </button>

            {index === last ? (
              <button
                type="button"
                className={`btn-primary justify-self-end ${busy === null ? "cta-pulse" : ""}`}
                disabled={busy !== null}
                onClick={() => void saveCard()}
              >
                <DownloadIcon />
                {busy === "capture" ? t("deck.summary.copying") : t("deck.summary.download")}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        getBlob={capture}
        filename={filename}
        caption={caption}
        link={`${typeof window === "undefined" ? "" : window.location.origin}/?ref=share`}
        onReel={() => void makeReel()}
        reelReady={canRecordReel()}
      />

      {/* the reel is filmed off the rendered cards, so this panel can sit over
          the deck for the whole pass instead of pretending to watch it */}
      <AnimatePresence>
        {reel ? (
          <motion.div
            className="fixed inset-0 z-80 grid place-items-center bg-black/82 px-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22 }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("deck.reel.title")}
              initial={reduce ? { opacity: 1 } : { y: 20, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { y: 14, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[21rem] rounded-3xl border border-white/14 bg-[#0f0f16]/95 p-6 text-center"
            >
              <h3 className="display text-[1.2rem]">{t("deck.reel.title")}</h3>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-white/60">
                {reel.phase === "render"
                  ? t("deck.reel.render", { current: reel.step, total: reel.total })
                  : t("deck.reel.film")}
              </p>
              <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full w-full origin-left rounded-full bg-white transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${reelProgress})` }}
                />
              </div>
              <button type="button" onClick={cancelReel} className="btn-ghost mt-5 w-full text-white">
                {t("deck.reel.cancel")}
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- icons */

function SoundIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8v4h2.6L10 14.6V5.4L6.6 8z" />
      <path d="M13 7.4a3.6 3.6 0 0 1 0 5.2M15.2 5.4a6.6 6.6 0 0 1 0 9.2" />
    </svg>
  );
}

function MuteIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8v4h2.6L10 14.6V5.4L6.6 8z" />
      <path d="M13.4 8l3.2 4M16.6 8l-3.2 4" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2.6v10.8M4.4 9.6L8 13.2l3.6-3.6" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.2 8a5.2 5.2 0 1 1-1.6-3.75" />
      <path d="M13.4 2.4v2.6h-2.6" />
    </svg>
  );
}

function DownloadIcon() {  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2v8M4.6 7.2L8 10.6l3.4-3.4M2.8 13h10.4" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 10V2.6M5 5.2L8 2.2l3 3" />
      <path d="M3 8.6v3.8a.8.8 0 0 0 .8.8h8.4a.8.8 0 0 0 .8-.8V8.6" />
    </svg>
  );
}
