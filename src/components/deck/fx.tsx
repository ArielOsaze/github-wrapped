"use client";

/**
 * Motion primitives for the story deck.
 *
 * Everything here is DOM/CSS/SVG driven (no WebGL, no canvas) because the share
 * export rasterises the card with html-to-image: a canvas layer would be missing
 * from the saved PNG. Each effect is a one-shot entrance plus, where it helps, a
 * slow ambient loop that the deck freezes while exporting.
 */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cue } from "@/lib/audio";

export const SETTLE = { duration: 0.62, ease: [0.16, 1, 0.3, 1] } as const;
const SPRING = { type: "spring", stiffness: 200, damping: 24, mass: 0.8 } as const;

/* ------------------------------------------------------------ split reveal */

/** Words lift into place, one behind the other. */
export function SplitText({
  text,
  className,
  delay = 0,
  step = 0.055,
  y = 18,
}: {
  text: string;
  className?: string;
  delay?: number;
  step?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  const words = useMemo(() => text.split(" "), [text]);
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span
          key={`${w}-${i}`}
          className="inline-block -mb-[0.2em] overflow-hidden pb-[0.2em] align-bottom"
          aria-hidden="true"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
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
  d = -12,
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
      className={`au-stage pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}
      style={{
        ["--au-a" as string]: a,
        ["--au-b" as string]: b,
        ["--au-i" as string]: String(intensity),
      }}
      aria-hidden="true"
    >
      {/* the clip box stays pinned to the card and only the light inside it
          travels; translating the box itself uncovers the base and reads as a
          black strip along the edge once the pointer reaches the side. The box
          is oversized so a full-strength lean never pulls a field off an edge. */}
      <div
        className="px absolute -inset-[26%]"
        style={{ ["--d" as string]: String(d) }}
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
      </div>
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
      transition={
        reduce
          ? { duration: 0 }
          : {
              type: "spring",
              stiffness: 230,
              damping: 17,
              mass: 0.9,
              delay,
              // a word arriving is a tick, not a kick: several of these land on
              // one card, and a low thud each time turned the copy into drums
              onComplete: () => cue("tick", 3),
            }
      }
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

/**
 * One ring expands out of the hero number as it lands.
 *
 * The halo used to be a 60px box-shadow, which the browser had to re-blur at
 * every step of the expansion. Drawn as a stop in the ring's own gradient it
 * costs one paint, travels with the ring, and reads softer than the shadow did.
 */
export function Shockwave({ color = "#fff", size = 340, delay = 0.12 }: { color?: string; size?: number; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="absolute rounded-full will-change-transform"
          style={{
            width: size,
            height: size,
            border: `1.5px solid ${color}`,
            background: `radial-gradient(circle at 50% 50%, transparent 70%, color-mix(in srgb, ${color} 46%, transparent) 86%, transparent 99%)`,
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

/**
 * A single sheen wipes across the card when the beat starts. It is the only
 * streak a beat gets: the repeating beam and rays that used to ride underneath
 * it kept moving while the number was still being read, and a card that shimmers
 * for its whole six seconds looks like an ad, not a print.
 *
 * The strip is wider with a longer ramp instead of a blur: the blur had to be
 * recomputed on every frame of the wipe, and a gradient that fades through
 * three stops lands on the same look for one raster.
 */
export function Glare({ delay = 0.16 }: { delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <motion.span
      className="pointer-events-none absolute -inset-y-[14%] -left-3/5 w-2/5 rotate-12 will-change-transform"
      style={{
        background:
          "linear-gradient(90deg, transparent 0%, rgb(255 255 255 / 0.06) 26%, rgb(255 255 255 / 0.24) 50%, rgb(255 255 255 / 0.06) 74%, transparent 100%)",
      }}
      initial={{ x: "-40%", opacity: 0 }}
      animate={{ x: "260%", opacity: [0, 1, 0] }}
      transition={{ duration: 1.4, delay, ease: [0.36, 0, 0.16, 1] }}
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

/* ------------------------------------------------------------------ tilt */

/**
 * Desktop-only pointer lean. The lean is damped in a rAF loop instead of being
 * written straight from the event: a raw transform per pointermove either
 * re-renders React on every pixel or, if a CSS transition is used to smooth
 * it, rubber-bands half a second behind the cursor. The rect is measured from
 * the untransformed parent, because measuring a tilted box feeds its own skew
 * back into the next reading and the card starts to wander.
 */
export function Tilt({ children, strength = 3 }: { children: React.ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current;
    if (!el) return;
    const host = el.parentElement ?? el;
    const want = { x: 0, y: 0, mx: 0.5, my: 0.5, s: 0, near: 0 };
    /* the light is smoothed on the same clock as the tilt: a specular that
       arrives instantly while the card is still leaning makes the highlight
       look painted on, which is most of what made this feel cheap */
    const now = { x: 0, y: 0, mx: 0.5, my: 0.5, s: 0, near: 0 };
    let frame = 0;

    const ease = (k: keyof typeof want, target: number, f: number) => {
      const d = target - now[k];
      now[k] = Math.abs(d) < 0.0008 ? target : now[k] + d * f;
      return now[k];
    };

    const step = () => {
      const f = 0.22;
      const x = ease("x", want.x, f);
      const y = ease("y", want.y, f);
      const mx = ease("mx", want.mx, 0.16);
      const my = ease("my", want.my, 0.16);
      const s = ease("s", want.s, 0.18);
      const near = ease("near", want.near, 0.12);
      const settled =
        x === want.x && y === want.y && mx === want.mx && my === want.my && s === want.s && near === want.near;
      frame = settled ? 0 : requestAnimationFrame(step);
      el.style.transform =
        `perspective(1600px) rotateY(${(x * strength).toFixed(3)}deg)` +
        ` rotateX(${(-y * strength).toFixed(3)}deg) scale(${(1 + s * 0.005).toFixed(4)})`;
      el.style.setProperty("--mx", mx.toFixed(3));
      el.style.setProperty("--my", my.toFixed(3));
      /* the brightness of the card is the distance to the cursor, so the beat
         dims as the pointer walks away instead of holding one pose until the
         cursor leaves the stage entirely */
      el.style.setProperty("--sheen", near.toFixed(3));
    };

    const move = (e: PointerEvent) => {
      /* the pointer is clamped to the card, so the lean stops growing once the
         cursor leaves it — a card that keeps rotating toward empty page reads as
         a broken magnet rather than a lit object */
      const inner = el.firstElementChild;
      const c = inner ? inner.getBoundingClientRect() : host.getBoundingClientRect();
      const mx = Math.min(1, Math.max(0, (e.clientX - c.left) / c.width));
      const my = Math.min(1, Math.max(0, (e.clientY - c.top) / c.height));
      /* distance measured in card widths: 0 anywhere inside the card, and one
         card width per unit outside it, so the falloff is the same shape on a
         phone and on a desktop stage */
      const dx = Math.max(0, c.left - e.clientX, e.clientX - c.right) / c.width;
      const dy = Math.max(0, c.top - e.clientY, e.clientY - c.bottom) / c.height;
      const near = 1 / (1 + Math.hypot(dx, dy) * 2.1);
      want.x = (mx - 0.5) * 2 * near;
      want.y = (my - 0.5) * 2 * near;
      want.mx = mx;
      want.my = my;
      want.near = near;
      want.s = 1;
      if (!frame) frame = requestAnimationFrame(step);
    };

    const leave = () => {
      want.x = 0;
      want.y = 0;
      want.mx = 0.5;
      want.my = 0.5;
      want.s = 0;
      want.near = 0;
      if (!frame) frame = requestAnimationFrame(step);
    };

    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
      el.style.transform = "";
      el.style.setProperty("--sheen", "0");
    };
  }, [strength, reduce]);

  return (
    <div ref={ref} className="h-full w-full transform-gpu will-change-transform" style={{ ["--sheen" as string]: "0" }}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------- spring bar */

/**
 * Bar that grows with a spring and carries a moving highlight.
 *
 * The fill is laid out at its final width and then uncovered by a clip. Growing
 * `width` instead re-laid out the row it sits in on every frame of the spring,
 * and five of those arriving together is how a language beat cost a phone more
 * time than the light field behind it.
 */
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
  const w = Math.max(4, share * 100);
  const shown = `inset(0 ${(100 - w).toFixed(2)}% 0 0 round 999px)`;
  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-full"
      style={{ background: onLight ? "rgb(0 0 0 / 0.1)" : "rgb(255 255 255 / 0.12)" }}
    >
      <motion.div
        className="relative h-full overflow-hidden rounded-full"
        style={{
          width: `${w}%`,
          background: `linear-gradient(96deg, ${color}, ${onLight ? color : "#fff"} 180%)`,
          boxShadow: `0 0 18px -4px ${color}`,
        }}
        initial={reduce ? { clipPath: shown } : { clipPath: "inset(0 100% 0 0 round 999px)" }}
        animate={{ clipPath: shown }}
        transition={
          reduce ? { duration: 0 } : { ...SPRING, delay, onComplete: () => cue("sweep") }
        }
      >
        {/* the shine lives inside the filled part: travelling over the empty
            track read as a loose grey pill that had nothing to do with the bar */}
        {!reduce && (
          <motion.span
            className="absolute inset-y-0 w-1/2 rounded-full"
            style={{ background: "linear-gradient(90deg, transparent, rgb(255 255 255 / 0.5), transparent)" }}
            initial={{ x: "-160%" }}
            animate={{ x: "260%" }}
            transition={{ duration: 1.1, delay: delay + 0.45, ease: "easeInOut" }}
          />
        )}
      </motion.div>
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

/* ------------------------------------------------------------ pointer light */

/**
 * Publishes `--lx` / `--ly` (0..1 across the element), `--rx` / `--ry` (-1..1)
 * and `--lit` (0..1 while the cursor is inside) so a surface can be lit where the
 * pointer is instead of pushed around by it.
 *
 * The easing is the effect: a gradient that snaps to every reported position
 * reads as a decal being dragged, while one that catches up to the cursor reads
 * as light. The coordinates keep easing after the pointer stops so the highlight
 * settles instead of freezing mid-glide, and `--lit` falls back to 0 on leave —
 * which is also what keeps a saved PNG free of a light that came from a cursor.
 */
export function usePointerLight(ref: RefObject<HTMLElement | null>, gain = 1) {
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (reduce || !el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const want = { x: 0.5, y: 0.42, a: 0 };
    const now = { x: 0.5, y: 0.42, a: 0 };
    let frame = 0;

    const step = () => {
      frame = 0;
      let moving = false;
      for (const k of ["x", "y", "a"] as const) {
        const d = want[k] - now[k];
        if (Math.abs(d) > 0.0015) {
          now[k] += d * (k === "a" ? 0.1 : 0.15);
          moving = true;
        } else {
          now[k] = want[k];
        }
      }
      el.style.setProperty("--lx", now.x.toFixed(3));
      el.style.setProperty("--ly", now.y.toFixed(3));
      el.style.setProperty("--rx", ((now.x - 0.5) * 2).toFixed(3));
      el.style.setProperty("--ry", ((now.y - 0.5) * 2).toFixed(3));
      el.style.setProperty("--lit", (now.a * gain).toFixed(3));
      if (moving) frame = requestAnimationFrame(step);
    };

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      want.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      want.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      want.a = 1;
      if (!frame) frame = requestAnimationFrame(step);
    };

    const leave = () => {
      want.a = 0;
      if (!frame) frame = requestAnimationFrame(step);
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
      el.style.setProperty("--lit", "0");
    };
  }, [ref, gain, reduce]);
}

/**
 * A landing surface that takes the pointer light: the edge toward the cursor
 * brightens, the card leans about a degree and a half, and it lifts a few pixels.
 * The lean reads the eased `--rx` / `--ry`, so no CSS transition belongs on the
 * transform — easing an already eased value is what makes a card lag its cursor.
 */
export function LitCard({
  children,
  className,
  lean = 1.7,
  lift = 3,
}: {
  children: React.ReactNode;
  className?: string;
  lean?: number;
  lift?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePointerLight(ref);
  return (
    <div
      ref={ref}
      className={`lit ${className ?? ""}`}
      style={
        {
          ["--lean" as string]: `${lean}deg`,
          ["--lift" as string]: `${lift}px`,
          transform:
            "perspective(1100px) rotateY(calc(var(--rx, 0) * var(--lean)))" +
            " rotateX(calc(var(--ry, 0) * var(--lean) * -1))" +
            " translate3d(0, calc(var(--lit, 0) * var(--lift) * -1), 0)",
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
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

  /* the poster headline is the loudest type on the card, so it arrives on air
     instead of in silence the way body copy does */
  useEffect(() => {
    if (reduce) return;
    const id = window.setTimeout(() => cue("sweep"), delay * 1000);
    return () => window.clearTimeout(id);
  }, [delay, reduce]);

  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span
          key={`${w}-${i}`}
          className="inline-block -mb-[0.2em] overflow-hidden pb-[0.2em] align-bottom"
          aria-hidden="true"
        >
          <motion.span
            className="inline-block will-change-transform"
            style={
              contrast && i % 2 === 1
                ? { fontWeight: 600, opacity: 0.82 }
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
          transition={{
            duration: 1.25,
            delay,
            ease: [0.16, 1, 0.3, 1],
            onComplete: () => {
              if (!reduce) cue("ding");
            },
          }}
        />
        {!reduce && (
          /* the gauge's own frame starts at three o'clock and the svg is rotated
             -90 by the class above, so the angle is read here without any
             pre-rotation: a CSS transform on this circle would not orbit the
             centre in Chrome, and html-to-image would rasterise it wrong too */
          <motion.circle
            r={stroke / 2 - 1.5}
            fill="#fff"
            cx={c + r * Math.cos((shown / 100) * Math.PI * 2)}
            cy={c + r * Math.sin((shown / 100) * Math.PI * 2)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: delay + 0.9 }}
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
