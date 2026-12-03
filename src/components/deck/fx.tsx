"use client";

/**
 * Motion primitives for the story deck.
 *
 * Everything here is DOM/CSS/SVG driven (no WebGL, no canvas) because the share
 * export rasterises the card with html-to-image: a canvas layer would be missing
 * from the saved PNG. Each effect is a one-shot entrance plus, where it helps, a
 * slow ambient loop that the deck freezes while exporting.
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

export const SETTLE = { duration: 0.62, ease: [0.16, 1, 0.3, 1] } as const;
const SPRING = { type: "spring", stiffness: 200, damping: 24, mass: 0.8 } as const;

/* ------------------------------------------------------------ split reveal */

/** Words lift out of a blur, one behind the other. */
export function SplitText({
  text,
  className,
  delay = 0,
  step = 0.055,
  blur = 10,
  y = 18,
}: {
  text: string;
  className?: string;
  delay?: number;
  step?: number;
  blur?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  const words = useMemo(() => text.split(" "), [text]);
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom" aria-hidden="true">
          <motion.span
            className="inline-block will-change-transform"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y, filter: `blur(${blur}px)` }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={
              reduce
                ? { duration: 0 }
                : { delay: delay + i * step, duration: 0.66, ease: [0.16, 1, 0.3, 1] }
            }
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}

/* --------------------------------------------------------------- scramble */

/** Letters roll through noise and lock left to right: the verdict beat. */
export function Scramble({
  text,
  className,
  duration = 820,
  delay = 0,
  frozen = false,
}: {
  text: string;
  className?: string;
  duration?: number;
  delay?: number;
  /** the export frame shows the settled word, never the noise */
  frozen?: boolean;
}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<string | null>(null);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (reduce || frozen) return;
    const pool = "abcdefghijklmnopqrstuvwxyz0123456789/{}[]<>#$%*";
    let start = 0;
    let cancelled = false;
    const tick = (now: number) => {
      if (cancelled) return;
      if (!start) start = now;
      const waited = now - start - delay * 1000;
      if (waited < 0) {
        raf.current = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min(1, waited / duration);
      const locked = Math.floor(p * text.length);
      let out = text.slice(0, locked);
      for (let i = locked; i < text.length; i++) {
        out += text[i] === " " ? " " : pool[(Math.random() * pool.length) | 0];
      }
      setShown(out);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setShown(text);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [text, duration, delay, reduce, frozen]);

  // the first paint is already noise, so the answer never flashes early
  const mask = useMemo(
    () =>
      text
        .split("")
        .map((ch, i) =>
          ch === " " ? " " : "abcdefghijklmnopqrstuvwxyz0123456789"[((ch.charCodeAt(0) * 7 + i * 13) % 36)],
        )
        .join(""),
    [text],
  );
  const value = reduce || frozen ? text : (shown ?? mask);

  return <span className={className}>{value}</span>;
}

/* ----------------------------------------------------------------- shiny */

/** A specular band keeps sliding across the label. */
export function ShinyText({
  children,
  className,
  duration = 4.2,
}: {
  children: React.ReactNode;
  className?: string;
  duration?: number;
}) {
  return (
    <span className={`shiny ${className ?? ""}`} style={{ ["--shiny-d" as string]: `${duration}s` }}>
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- aurora */

/**
 * Three slow light fields tinted by the slide colours. This is what makes a beat
 * feel lit rather than painted: the wash keeps moving under the grain.
 */
export function Aurora({
  a,
  b,
  className,
  intensity = 1,
  d = -26,
  variant = "field",
}: {
  a: string;
  b: string;
  className?: string;
  intensity?: number;
  d?: number;
  /** "field" is two soft edge lights, "band" is rings emitted from both edges */
  variant?: "field" | "band" | "both";
}) {
  return (
    <div
      className={`au-stage pointer-events-none absolute inset-0 overflow-hidden px ${className ?? ""}`}
      style={{
        ["--au-a" as string]: a,
        ["--au-b" as string]: b,
        ["--au-i" as string]: String(intensity),
        ["--d" as string]: String(d),
      }}
      aria-hidden="true"
    >
      {variant === "field" || variant === "both" ? (
        <>
          <span className="au-blob au-1" />
          <span className="au-blob au-2" />
          <span className="au-blob au-3" />
        </>
      ) : null}
      {variant === "band" || variant === "both" ? (
        <>
          <span className="au-band au-band-top" />
          <span className="au-band au-band-bottom" />
        </>
      ) : null}
      <span className="au-beam" />
      <span className="au-ray" />
      <span className="au-ray au-ray-2" />
    </div>
  );
}

/* ------------------------------------------------------------------- land */

/** The hero value lands with weight: it drops in, overshoots a hair, settles. */
export function Land({
  children,
  delay = 0.22,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`inline-block will-change-transform ${className ?? ""}`}
      initial={reduce ? { opacity: 1 } : { opacity: 0, y: "0.36em", scale: 0.82, filter: "blur(12px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 230, damping: 17, mass: 0.9, delay }}
    >
      {children}
    </motion.span>
  );
}

/* ---------------------------------------------------------------- plumes */

/** Light rising off the bottom edge, used on the count beats. */
export function Plumes({ tone = "#fff" }: { tone?: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 overflow-hidden" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="plume"
          style={{
            left: `${8 + i * 34}%`,
            background: `linear-gradient(to top, ${tone}00, ${tone}55, ${tone}00)`,
            width: i === 1 ? "46%" : "30%",
          }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: [0, 0.9, 0.5], y: [-40, -10, -6] }}
          transition={{ duration: 2.4 + i * 0.5, delay: 0.2 + i * 0.22, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- shockwave */

/** One ring expands out of the hero number as it lands. */
export function Shockwave({ color = "#fff", size = 340, delay = 0.12 }: { color?: string; size?: number; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            width: size,
            height: size,
            border: `1.5px solid ${color}`,
            boxShadow: `0 0 60px -12px ${color}`,
          }}
          initial={{ scale: 0.24, opacity: 0.75 }}
          animate={{ scale: 1.32, opacity: 0 }}
          transition={{ duration: 1.5, delay: delay + i * 0.24, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ glare */

/** A single sheen wipes across the card when the beat starts. */
export function Glare({ delay = 0.16 }: { delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <motion.span
      className="pointer-events-none absolute -inset-y-1/3 -left-1/2 w-1/2 rotate-12"
      style={{
        background:
          "linear-gradient(90deg, transparent, rgb(255 255 255 / 0.34), transparent)",
        filter: "blur(6px)",
      }}
      initial={{ x: "-40%", opacity: 0 }}
      animate={{ x: "260%", opacity: [0, 1, 0] }}
      transition={{ duration: 1.25, delay, ease: [0.42, 0, 0.2, 1] }}
      aria-hidden="true"
    />
  );
}

/* ------------------------------------------------------------------ rings */

/** Concentric rings that scale in behind a stat (taste / born beats). */
export function Rings({ color = "#fff", count = 3 }: { color?: string; count?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            width: 150 + i * 96,
            height: 150 + i * 96,
            border: `1px solid ${color}`,
            opacity: 0.16,
          }}
          initial={reduce ? { opacity: 0.16 } : { scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.16 }}
          transition={{ duration: 1.1, delay: 0.1 + i * 0.14, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------ trail lines */

/** Floating lines that drift like a commit graph, for the repo beat. */
export function TrailLines({ color = "#fff" }: { color?: string }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 300 300" className="pointer-events-none absolute inset-0 h-full w-full opacity-40" aria-hidden="true">
      {[0, 1, 2].map((i) => {
        const d = `M-20 ${86 + i * 62} C 70 ${40 + i * 62}, 150 ${150 + i * 44}, 320 ${72 + i * 58}`;
        return (
          <motion.path
            key={i}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.5"
            initial={reduce ? { pathLength: 1, opacity: 0.5 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.5 }}
            transition={{ duration: 1.9, delay: 0.12 + i * 0.2, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ tilt */

/** Desktop-only pointer lean. Touch never gets a transform it can't undo. */
export function Tilt({ children, strength = 7 }: { children: React.ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [t, setT] = useState("");

  useEffect(() => {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      setT(`perspective(1100px) rotateY(${px * strength}deg) rotateX(${-py * strength}deg)`);
    };
    const leave = () => setT("");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength, reduce]);

  return (
    <div
      ref={ref}
      className="h-full w-full transition-transform duration-300 ease-out"
      style={{ transform: t || undefined }}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- reveal */

/** Scroll entrance for the landing, so the page assembles as you read it. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 1 } : { opacity: 0, y: 22, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-12% 0px -8% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------- spring bar */

/** Bar that grows with a spring and carries a moving highlight. */
export function SpringBar({
  share,
  color,
  delay,
  onLight = false,
}: {
  share: number;
  color: string;
  delay: number;
  onLight?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-full w-full overflow-hidden rounded-full">
      <motion.div
        className="h-full rounded-full"
        style={{
          background: `linear-gradient(96deg, ${color}, ${onLight ? color : "#fff"} 180%)`,
          boxShadow: `0 0 18px -4px ${color}`,
        }}
        initial={reduce ? { width: `${Math.max(4, share * 100)}%` } : { width: 0 }}
        animate={{ width: `${Math.max(4, share * 100)}%` }}
        transition={reduce ? { duration: 0 } : { ...SPRING, delay }}
      />
      {!reduce && (
        <motion.span
          className="absolute inset-y-0 w-1/3 rounded-full"
          style={{ background: "linear-gradient(90deg, transparent, rgb(255 255 255 / 0.55), transparent)" }}
          initial={{ x: "-120%" }}
          animate={{ x: "420%" }}
          transition={{ duration: 1.5, delay: delay + 0.5, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- parallax */

/**
 * Publishes --px / --py (-1..1) on the element as the pointer moves inside it.
 * Layers read those vars through `.px`, so parallax never re-renders the beat.
 */
export function useParallaxStage(ref: RefObject<HTMLElement | null>, strength = 1) {
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!reduce && el && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let frame = 0;
      let px = 0;
      let py = 0;
      const flush = () => {
        frame = 0;
        el.style.setProperty("--px", (px * strength).toFixed(3));
        el.style.setProperty("--py", (py * strength).toFixed(3));
      };
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width - 0.5) * 2;
        py = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!frame) frame = requestAnimationFrame(flush);
      };
      const leave = () => {
        px = 0;
        py = 0;
        if (!frame) frame = requestAnimationFrame(flush);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        if (frame) cancelAnimationFrame(frame);
      };
    }
  }, [ref, strength, reduce]);
}

/** A depth plane inside a parallax stage. Higher d travels further. */
export function Layer({
  d = 12,
  className,
  children,
}: {
  d?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`px px-ease ${className ?? ""}`} style={{ ["--d" as string]: String(d) }}>
      {children}
    </div>
  );
}

/** Scroll-linked float for the landing: the section drifts as it passes. */
export function Float({
  children,
  shift = 44,
  className,
}: {
  children: React.ReactNode;
  shift?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [shift, -shift]);
  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { y }}>
      {children}
    </motion.div>
  );
}

/* ---------------------------------------------------------------- shards */

/**
 * Hard-edged fragments (slivers and chips, never dots) that burst out of a beat
 * the moment its number lands.
 */
export function Shards({
  colors = ["#fff"],
  count = 16,
  delay = 0.3,
  reach = 1,
}: {
  colors?: string[];
  count?: number;
  delay?: number;
  reach?: number;
}) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        i,
        angle: (i / count) * Math.PI * 2 + (i % 4) * 0.31,
        dist: (78 + (i % 6) * 34) * reach,
        w: 2.5 + (i % 3) * 2.5,
        h: 9 + (i % 4) * 8,
        spin: ((i * 61) % 300) - 150,
        chip: i % 3 === 0,
        color: colors[i % colors.length],
      })),
    [count, reach, colors],
  );
  if (reduce) return null;
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden="true">
      {bits.map((b) => (
        <motion.span
          key={b.i}
          className="absolute"
          style={{
            width: b.w,
            height: b.chip ? b.w * 2.4 : b.h,
            background: b.color,
            borderRadius: 1.5,
            clipPath: b.chip ? undefined : "polygon(50% 0, 100% 100%, 0 100%)",
          }}
          initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.5 }}
          animate={{
            x: Math.cos(b.angle) * b.dist,
            y: Math.sin(b.angle) * b.dist * 0.82,
            opacity: [0, 0.95, 0],
            rotate: b.spin,
            scale: [0.5, 1.15, 0.7],
          }}
          transition={{ duration: 1.4, delay: delay + (b.i % 6) * 0.04, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------ kinetic type */

/**
 * Poster type: words arrive one after another out of a hard mask, each with its
 * own tilt and weight contrast, so a headline is set like artwork.
 */
export function KineticWords({
  text,
  className,
  delay = 0.18,
  step = 0.075,
  contrast = true,
}: {
  text: string;
  className?: string;
  delay?: number;
  step?: number;
  contrast?: boolean;
}) {
  const reduce = useReducedMotion();
  const words = useMemo(() => text.split(" "), [text]);
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom" aria-hidden="true">
          <motion.span
            className="inline-block will-change-transform"
            style={
              contrast && i % 2 === 1
                ? { fontVariationSettings: '"wdth" 96, "wght" 700', opacity: 0.82 }
                : undefined
            }
            initial={reduce ? { opacity: 1 } : { y: "108%", rotate: i % 2 ? 3.5 : -3.5, opacity: 0 }}
            animate={{ y: "0%", rotate: 0, opacity: 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : { delay: delay + i * step, type: "spring", stiffness: 210, damping: 22, mass: 0.7 }
            }
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------- arc */

/** Radial gauge: the share of something, drawn as it lands. */
export function Arc({
  pct,
  color = "#fff",
  size = 168,
  stroke = 13,
  delay = 0.32,
  children,
}: {
  pct: number;
  color?: string;
  size?: number;
  stroke?: number;
  delay?: number;
  children?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = size / 2;
  const shown = Math.max(0, Math.min(100, pct));
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      {/* the glow lives in CSS: an SVG drop-shadow filter rasterises as a visible square */}
      <span
        className="pointer-events-none absolute rounded-full"
        style={{
          inset: -size * 0.12,
          background: `radial-gradient(circle at 50% 50%, ${color}, transparent 66%)`,
          opacity: 0.3,
          filter: "blur(18px)",
        }}
        aria-hidden="true"
      />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
        <circle cx={c} cy={c} r={r} fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth={stroke} />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          initial={reduce ? { pathLength: shown / 100 } : { pathLength: 0 }}
          animate={{ pathLength: shown / 100 }}
          transition={{ duration: 1.25, delay, ease: [0.16, 1, 0.3, 1] }}
        />
        {!reduce && (
          <motion.circle
            cx={c}
            cy={c - r}
            r={stroke / 2 - 1.5}
            fill="#fff"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: delay + 0.9 }}
            style={{ transformOrigin: `${c}px ${c}px`, rotate: `${(shown / 100) * 360}deg` }}
          />
        )}
      </svg>
      <span className="absolute inset-0 grid place-content-center text-center">{children}</span>
    </span>
  );
}

/* -------------------------------------------------------------- shared helpers */

/** Shared helper so beats and export see the same easing. */
export const settle = (delay = 0) => ({ ...SETTLE, delay });
