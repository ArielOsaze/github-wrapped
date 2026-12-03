"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SpringBar } from "./fx";

/* ---------------------------------------------------------------- count up */

export function CountUp({
  value,
  format,
  duration = 1100,
  className,
}: {
  value: number;
  format: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [from, setFrom] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (reduce) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setFrom(value * (1 - Math.pow(1 - p, 4)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [value, duration, reduce]);

  return <span className={className}>{format(reduce || from >= value ? value : Math.round(from))}</span>;
}

/* ------------------------------------------------------- language bar rows */

export function ShareBars({
  items,
  onLight = false,
}: {
  items: { name: string; share: number; color: string }[];
  onLight?: boolean;
}) {
  return (
    <ul className="mt-2 w-full space-y-3.5">
      {items.map((item, i) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[0.95rem] leading-none tracking-tight">
              {item.name}
            </span>
            <span
              className="tnum text-[0.8rem] leading-none opacity-70"
              style={{ color: onLight ? "#14141c" : undefined }}
            >
              {Math.round(item.share * 100)}%
            </span>
          </div>
          <motion.div
            className="mt-2 h-2.5 w-full"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.09 }}
          >
            <SpringBar share={item.share} color={item.color} delay={0.14 + i * 0.09} onLight={onLight} />
          </motion.div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------- 24 hour radial histogram */

export function HourDial({
  histogram,
  peak,
  labels,
  center,
  caption,
  maxWidth = 290,
}: {
  histogram: number[];
  peak: number;
  labels: string[];
  center: string;
  caption: string;
  maxWidth?: number;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...histogram);
  const R = 118;
  const inner = 74;

  const bars = useMemo(
    () =>
      histogram.map((n, h) => {
        const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const len = 10 + (n / max) * (R - inner);
        const x1 = 140 + Math.cos(angle) * inner;
        const y1 = 140 + Math.sin(angle) * inner;
        const x2 = 140 + Math.cos(angle) * (inner + len);
        const y2 = 140 + Math.sin(angle) * (inner + len);
        return { h, x1, y1, x2, y2, n };
      }),
    [histogram, max],
  );

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth }}>
      <svg viewBox="0 0 280 280" className="w-full" aria-hidden="true">
        {labels.map((text, i) => {
          if (!text) return null;
          const a = ((i * (24 / labels.length)) / 24) * Math.PI * 2 - Math.PI / 2;
          return (
            <text
              key={i}
              x={140 + Math.cos(a) * (R + 15)}
              y={140 + Math.sin(a) * (R + 15)}
              fill="currentColor"
              opacity="0.55"
              fontSize="11"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {text}
            </text>
          );
        })}
        <circle cx="140" cy="140" r={inner - 8} fill="rgb(0 0 0 / 0.18)" />
        <motion.circle
          cx="140"
          cy="140"
          r={inner - 8}
          fill="none"
          stroke="rgb(255 255 255 / 0.5)"
          strokeWidth="1.2"
          strokeDasharray={`${2 * Math.PI * (inner - 8)}`}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
        {!reduce && (
          <motion.line
            x1="140"
            y1="140"
            x2="140"
            y2={140 - (inner + 16)}
            stroke="rgb(255 255 255 / 0.55)"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: (peak / 24) * 360 - 90, opacity: [0, 1, 0.9] }}
            transition={{ duration: 1.35, delay: 0.3, ease: [0.32, 0, 0.16, 1] }}
            style={{ transformOrigin: "140px 140px" }}
          />
        )}
        {bars.map((b) => (
          <motion.line
            key={b.h}
            x1={b.x1}
            y1={b.y1}
            x2={b.x2}
            y2={b.y2}
            stroke={b.h === peak ? "#fff" : "rgb(255 255 255 / 0.45)"}
            strokeWidth={b.h === peak ? 8 : 5}
            strokeLinecap="round"
            initial={reduce ? false : { opacity: 0, pathLength: 0 }}
            animate={{ opacity: 1, pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.15 + b.h * 0.022, ease: "easeOut" }}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
        <div className="tnum display text-4xl leading-none">{center}</div>
        <div className="mt-1.5 font-mono text-[0.62rem] tracking-[0.14em] uppercase opacity-70">
          {caption}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- repo fan */

/**
 * The top repositories as a held stack of cards: each one leans out on its own
 * spring, so the beat reads as a podium instead of a single line of text.
 */
export function RepoFan({
  items,
  leader,
}: {
  items: { full: string; commits: number; language: string | null; color: string }[];
  leader: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...items.map((i) => i.commits));
  return (
    <ul className="mt-6 w-full space-y-2.5">
      {items.map((it, i) => (
        <motion.li
          key={it.full}
          className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white/12 px-3.5 py-3 ring-1 ring-inset ring-white/20 backdrop-blur-sm"
          style={{
            marginLeft: `${i * 10}px`,
            marginRight: `${(items.length - 1 - i) * 4}px`,
          }}
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 26, rotate: (i - 1) * 4 + 2 }}
          animate={{ opacity: 1, y: 0, rotate: (i - 1) * 0.9 }}
          transition={{ type: "spring", stiffness: 210, damping: 20, delay: 0.24 + i * 0.14 }}
        >
          <span className="display shrink-0 text-[1.05rem] leading-none opacity-55 tnum">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-mono text-[0.86rem] leading-tight">
              <span className="opacity-55">{it.full.split("/")[0]}/</span>
              <span className="font-semibold">{it.full.split("/").slice(1).join("/")}</span>
            </span>
            <span className="mt-1.5 flex items-center gap-2">
              <span className="h-[3px] w-9 shrink-0 rounded-full" style={{ background: it.color }} />
              <span className="truncate text-[0.7rem] opacity-65">{it.language ?? leader}</span>
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-2 self-center">
            <span className="tnum display text-[1.05rem] leading-none">{it.commits}</span>
            <span className="block h-[3px] w-12 overflow-hidden rounded-full bg-white/22">
              <motion.span
                className="block h-full rounded-full"
                style={{ background: it.color, boxShadow: `0 0 12px -2px ${it.color}` }}
                initial={reduce ? { width: `${Math.max(14, (it.commits / max) * 100)}%` } : { width: 0 }}
                animate={{ width: `${Math.max(14, (it.commits / max) * 100)}%` }}
                transition={{ type: "spring", stiffness: 190, damping: 18, delay: 0.4 + i * 0.14 }}
              />
            </span>
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------------- ratio bar */

/** Two-sided bar: added vs removed, kept vs retired. */
export function RatioBar({
  a,
  b,
  labelA,
  labelB,
  colorA = "#fff",
  delay = 0.5,
}: {
  a: number;
  b: number;
  labelA: string;
  labelB: string;
  colorA?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const total = Math.max(1, a + b);
  const pa = Math.max(6, (a / total) * 100);
  return (
    <div className="mt-6 w-full">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/20">
        <motion.div
          className="h-full"
          style={{ background: colorA, boxShadow: `0 0 18px -4px ${colorA}` }}
          initial={reduce ? { width: `${pa}%` } : { width: 0 }}
          animate={{ width: `${pa}%` }}
          transition={{ type: "spring", stiffness: 180, damping: 22, delay }}
        />
        <div className="h-full flex-1 bg-white/25" />
      </div>
      <div className="mt-2.5 flex items-center justify-between text-[0.72rem]">
        <span className="opacity-80">{labelA}</span>
        <span className="opacity-55">{labelB}</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- week bars */

export function WeekBars({
  histogram,
  labels,
  caption,
}: {
  histogram: number[];
  labels: readonly string[];
  caption: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...histogram);
  const lo = Math.min(...histogram);
  const peak = histogram.indexOf(max);
  /** spread across the observed range, otherwise an even week looks like a flat block */
  const pct = (n: number) => (max === lo ? 100 : Math.round(26 + (74 * (n - lo)) / (max - lo)));
  return (
    <div className="mt-6 w-full">
      <p className="eyebrow mb-2.5 opacity-65">{caption}</p>
      <div className="grid grid-cols-7 items-end gap-2">
        {histogram.map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className="flex h-14 w-full items-end">
              <motion.div
                className="w-full rounded-[4px]"
                style={{
                  background: i === peak ? "#fff" : "rgb(255 255 255 / 0.32)",
                  boxShadow: i === peak ? "0 0 20px -2px rgb(255 255 255 / 0.7)" : undefined,
                }}
                initial={reduce ? { height: `${pct(n)}%` } : { height: 0 }}
                animate={{ height: `${pct(n)}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.3 + i * 0.05 }}
              />
            </div>
            <span className="font-mono text-[0.6rem]" style={{ opacity: i === peak ? 1 : 0.55 }}>
              {labels[i]?.slice(0, 3)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- stat chips */

/** Small tiles that land in sequence: the beat gets supporting evidence. */
export function StatChips({
  items,
  delay = 0.5,
}: {
  items: { value: string; label: string }[];
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <ul className="mt-7 grid w-full grid-cols-3 gap-2">
      {items.map((s, i) => (
        <motion.li
          key={s.label}
          className="rounded-2xl bg-white/12 px-3 py-2.5 ring-1 ring-inset ring-white/20"
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 20, delay: delay + i * 0.1 }}
        >
          <span className="display tnum block text-[1.15rem] leading-none">{s.value}</span>
          <span className="mt-1.5 block text-[0.64rem] leading-tight opacity-70">{s.label}</span>
        </motion.li>
      ))}
    </ul>
  );
}

/* ----------------------------------------------------------- contrib field */

/**
 * The year as a field of cells: the shape of a year says more than its total,
 * and it gives a beat a hero object instead of another number. Built from the
 * same day histogram the streak maths uses.
 */
export function ContribField({
  weeks,
  max,
  color,
  still = false,
  cell = 11,
  gap = 3.4,
}: {
  weeks: number[][];
  max: number;
  color: string;
  still?: boolean;
  cell?: number;
  gap?: number;
}) {
  const reduce = useReducedMotion();
  const cols = weeks.length;
  const w = cols * (cell + gap) - gap;
  const h = 7 * (cell + gap) - gap;
  const fill = (n: number) => {
    if (n < 0) return "none";
    if (n === 0) return "rgb(255 255 255 / 0.13)";
    const step = Math.min(4, Math.ceil((n / Math.max(1, max)) * 4));
    return `color-mix(in oklab, ${color} ${step * 22 + 14}%, white)`;
  };
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      aria-hidden="true"
      style={{ maxWidth: `${Math.round(w * 1.28)}px` }}
    >
      {weeks.map((col, i) =>
        col.map((n, j) =>
          n < 0 ? null : (
            <motion.rect
              key={`${i}-${j}`}
              x={i * (cell + gap)}
              y={j * (cell + gap)}
              width={cell}
              height={cell}
              rx={cell * 0.3}
              fill={fill(n)}
              initial={reduce || still ? { opacity: 1 } : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                reduce || still
                  ? { duration: 0 }
                  : { duration: 0.34, delay: 0.24 + i * 0.011 + j * 0.012, ease: "easeOut" }
              }
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          ),
        ),
      )}
    </svg>
  );
}

/** five swatches so the field can be read without a legend sentence */
export function FieldLegend({ color, labels }: { color: string; labels: [string, string] }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <span className="text-[0.68rem] opacity-55">{labels[0]}</span>
      {[0, 1, 2, 3, 4].map((s) => (
        <span
          key={s}
          className="h-2.5 w-2.5 rounded-[3px]"
          style={{
            background:
              s === 0 ? "rgb(255 255 255 / 0.13)" : `color-mix(in oklab, ${color} ${s * 22 + 14}%, white)`,
          }}
        />
      ))}
      <span className="text-[0.68rem] opacity-55">{labels[1]}</span>
    </div>
  );
}

/* --------------------------------------------------------------- repo card bits */

export function RepoTag({ full }: { full: string }) {
  const [owner, ...rest] = full.split("/");
  return (
    <span className="font-mono text-[0.95rem] leading-snug tracking-tight">
      <span className="opacity-60">{owner}/</span>
      <span className="font-semibold">{rest.join("/")}</span>
    </span>
  );
}

export function Pill({
  children,
  tone = "glass",
}: {
  children: React.ReactNode;
  tone?: "glass" | "solid" | "outline";
}) {
  const base =
    "inline-flex items-center rounded-full px-3 py-1.5 text-[0.72rem] font-medium leading-none whitespace-nowrap";
  const tones = {
    glass: "bg-white/14 text-white ring-1 ring-inset ring-white/22 backdrop-blur-sm",
    solid: "bg-white text-black",
    outline: "text-white ring-1 ring-inset ring-white/40",
  } as const;
  return <span className={`${base} ${tones[tone]}`}>{children}</span>;
}
