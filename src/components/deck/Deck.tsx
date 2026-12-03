"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { buildSlides, type Slide } from "./slides";
import { StoryCard } from "./StoryCard";
import { ShareSheet } from "./ShareSheet";
import { cardBlob, saveBlob } from "./share";
import { Tilt, useParallaxStage } from "./fx";
import { createSoundtrack, type Soundtrack } from "@/lib/audio";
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
  const { t, locale, L } = useT();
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const track = useRef<Soundtrack | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const last = slides.length - 1;
  const tips = L<string>("loading.tips");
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

  /* the track is synthesised, so it starts on the first gesture that lands here */
  useEffect(() => {
    if (track.current) return;
    const boot = () => {
      if (track.current) return;
      const s = createSoundtrack();
      if (!s) return;
      s.setVolume(0.5);
      s.setSection(index);
      if (!muted) s.start();
      track.current = s;
    };
    boot();
    window.addEventListener("keydown", boot, { once: true });
    window.addEventListener("pointerdown", boot, { once: true });
    return () => {
      window.removeEventListener("keydown", boot);
      window.removeEventListener("pointerdown", boot);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    track.current?.setSection(index);
  }, [index]);

  useEffect(() => {
    const s = track.current;
    if (!s) return;
    if (muted) s.stop();
    else s.start();
  }, [muted]);

  useEffect(() => () => track.current?.dispose(), []);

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

  const filename = `githubwrap-${stats.year}-${slide.kind}.png`;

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

      <div className="relative flex h-full w-full max-w-[min(100%,calc(100dvh*9/16))] flex-col">
        {/* progress */}
        <div className="safe-top absolute inset-x-0 top-0 z-30 px-3">
          <div className="flex gap-1.5">
            {slides.map((s, i) => (
              <div key={s.kind} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                {i < index ? (
                  <div className="h-full w-full bg-white" />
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
              </div>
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
        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center px-3 pt-[74px] pb-[68px]">
          <Tilt strength={5}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${locale}-${index}`}
                ref={cardRef}
                initial={reduce ? { opacity: 1 } : { opacity: 0, y: 26, scale: 0.955, filter: "blur(12px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 1 } : { opacity: 0, y: -18, scale: 0.975, filter: "blur(7px)" }}
                transition={{ duration: reduce ? 0 : 0.46, ease: [0.16, 1, 0.3, 1] }}
                className="aspect-9/16 h-full max-w-full"
              >
                <StoryCard slide={slide} index={index + 1} total={slides.length} frozen={busy !== null} />
              </motion.div>
            </AnimatePresence>
          </Tilt>
        </div>

        {/* controls */}
        <div className="safe-bottom absolute inset-x-0 bottom-0 z-30 px-3 pb-3">
          {index === last ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                className="btn-primary"
                disabled={busy !== null}
                onClick={() => void saveCard()}
              >
                <DownloadIcon />
                {busy === "capture" ? t("deck.summary.copying") : t("deck.summary.download")}
              </button>
              <button type="button" className="btn-ghost text-white" onClick={openShare}>
                <ShareIcon />
                {t("deck.summary.share")}
              </button>
              <button
                type="button"
                className="btn-ghost text-white"
                onClick={() => {
                  setIndex(0);
                  setPaused(false);
                }}
              >
                {t("deck.restart")}
              </button>
            </div>
          ) : (
            <p className="text-center text-[0.72rem] text-white/50">{tips[index % tips.length]}</p>
          )}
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

function DownloadIcon() {
  return (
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
