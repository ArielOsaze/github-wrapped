"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { buildSlides, type Slide } from "./slides";
import { StoryCard } from "./StoryCard";
import { ShareSheet } from "./ShareSheet";
import { cardBlob, saveBlob } from "./share";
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
  streak: 7400,
  hours: 7600,
  lines: 6800,
  shipping: 6800,
  taste: 6400,
  born: 6000,
  persona: 9200,
  summary: 0,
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
  const cardRef = useRef<HTMLDivElement | null>(null);
  /** during a crossfade both cards are mounted, and React clears the exiting
      one's ref after the new one has claimed it — only a mount may claim it */
  const attachCard = useCallback((node: HTMLDivElement | null) => {
    if (node) cardRef.current = node;
  }, []);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const track = useRef<Soundtrack | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const last = slides.length - 1;
  const slide = slides[index];
  const hold = HOLD[slide?.kind ?? "intro"];
  const still = busy !== null || sharing;

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, last)), [last]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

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

  /* the pointer leans the light field against the headline */
  useParallaxStage(stageRef, 1);
  /* and lights the room the card is standing in, which is what makes the cut
     between beats feel like a place rather than a full-screen image */
  const roomRef = useRef<HTMLDivElement | null>(null);
  usePointerLight(roomRef, 1);

  /* the track is synthesised, and a browser only lets it sound after a gesture:
     the context is created suspended, so a cold load that never hears one has
     to be armed by the first key or tap rather than started on mount */
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const s = createSoundtrack({ total: slides.length });
    if (!s) return;
    s.setVolume(0.5);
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
    if (armed) return;
    const arm = () => setArmed(true);
    window.addEventListener("keydown", arm);
    window.addEventListener("pointerdown", arm);
    return () => {
      window.removeEventListener("keydown", arm);
      window.removeEventListener("pointerdown", arm);
    };
  }, [armed]);

  useEffect(() => {
    track.current?.setSection(index, hold, slide?.kind);
  }, [index, hold, slide?.kind]);

  useEffect(() => {
    const s = track.current;
    if (!s || !armed) return;
    if (muted) s.stop();
    else s.start();
  }, [muted, armed]);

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
    if (paused || still || !hold || index >= last) return;
    const id = setTimeout(next, hold);
    return () => clearTimeout(id);
  }, [index, paused, still, hold, next, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const field = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (e.key === "Escape") {
        if (sharing) setSharing(false);
        else router.back();
        return;
      }
      if (sharing || field) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key.toLowerCase() === "m") {
        setMuted((m) => !m);
      } else if (e.key.toLowerCase() === "s") {
        openShare();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, router, sharing, openShare]);

  if (!slide) return null;

  const filename = `github-wrapped-${stats.year}-${slide.kind}.png`;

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

  return (
    <div
      ref={roomRef}
      className={`fixed inset-0 z-60 flex justify-center bg-[#05050a] ${still ? "deck-freezing" : ""}`}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        if (sharing) return;
        const start = drag.current;
        drag.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) next();
          else prev();
          return;
        }
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
          // tap: left edge rewinds, anywhere else advances
          if (e.clientX < window.innerWidth * 0.3) prev();
          else next();
        }
      }}
      onPointerDownCapture={() => setPaused(true)}
      onPointerUpCapture={() => setPaused(false)}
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
        {/* progress */}
        <div className="safe-top z-30 px-3">
          {/* the strip is a scrubber, not just a meter: a beat is one tap away,
              which is what makes a 13-card story feel handled rather than watched */}
          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.kind}
                type="button"
                onClick={() => setIndex(i)}
                onPointerUp={(e) => e.stopPropagation()}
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
                  className="absolute inset-0"
                  initial={
                    reduce ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.94, filter: "blur(10px)" }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 1 } : { opacity: 0, y: -16, scale: 0.965, filter: "blur(8px)" }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 320, damping: 26, mass: 0.7 }
                  }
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
              </AnimatePresence>
            </div>
          </Tilt>
        </div>

        {/* one balanced bar: the arrow at the left, share dead centre, and the
            download only on the last beat. no floating label above a button —
            the icon and its ring already say what it is for */}
        <div className="safe-bottom z-30 px-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (index === last) {
                  setIndex(0);
                  setPaused(false);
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
      />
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
