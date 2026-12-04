"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cue } from "@/lib/audio";
import { SpringBar } from "./fx";

/* ---------------------------------------------------------------- count up */

/**
 * The count writes its own digits instead of holding them in state.
 *
 * A number that re-renders React sixty times a second re-renders the whole beat
 * with it — the light field, every depth plane, the bars — and on a phone that
 * is most of the frame budget spent redrawing a tree that only needed one text
 * node changed. The easing, the rounding and the hit on arrival are unchanged.
 */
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
  const ref = useRef<HTMLSpanElement | null>(null);
  /* the caller builds the formatter inline, so the animation must not restart
     because a parent re-rendered and handed it a new function identity */
  const fmt = useRef(format);
  fmt.current = format;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = fmt.current(value);
      return;
    }
    const start = performance.now();
    /** the count stopping is the card's punchline, so it arrives with a hit */
    let struck = false;
    let shown = "";
    let raf = requestAnimationFrame(function tick(now: number) {
      const p = Math.min(1, (now - start) / duration);
      const text = fmt.current(p < 1 ? Math.round(value * (1 - Math.pow(1 - p, 4))) : value);
      if (text !== shown) {
        shown = text;
        el.textContent = text;
      }
      if (p < 1) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!struck) {
        struck = true;
        cue("impact");
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduce]);

  return (
    <span ref={ref} className={className}>
      {reduce ? format(value) : "0"}
    </span>
  );
}

/* ------------------------------------------------------- language bar rows */

export function ShareBars({
  items,
  onLight = false,
}: {
  items: { name: string; share: number; color: string }[];
  onLight?: boolean;
}) {
  const reduce = useReducedMotion();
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
            initial={reduce ? { opacity: 1 } : { opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.5,
              delay: 0.1 + i * 0.09,
              onComplete: () => {
                if (!reduce) cue("tick", i);
              },
            }}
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
  still = false,
}: {
  histogram: number[];
  peak: number;
  labels: string[];
  center: string;
  caption: string;
  /** a fixed pixel dial overflows a small card, so callers pass a container unit */
  maxWidth?: number | string;
  /** export frame: the ring arrives already drawn instead of caught mid-sweep */
  still?: boolean;
}) {
  const reduce = useReducedMotion();
  const drawn = !reduce && !still;
  const max = Math.max(1, ...histogram);
  const R = 118;
  const inner = 74;

  /* An SVG coordinate that differs from the server's by one float step hydrates
     as an attribute mismatch, and React logs it as a broken tree. The dial is
     pure trigonometry, so it gets rounded to what it is going to draw anyway. */
  const px = (v: number) => Math.round(v * 1000) / 1000;

  const bars = useMemo(
    () =>
      histogram.map((n, h) => {
        const angle = (h / 24) * Math.PI * 2 - Math.PI / 2;
        /* the bars stop short of the ring so the tallest hour cannot collide
           with the clock label sitting outside it */
        const len = 10 + (n / max) * (R - inner - 13);
        const x1 = px(140 + Math.cos(angle) * inner);
        const y1 = px(140 + Math.sin(angle) * inner);
        const x2 = px(140 + Math.cos(angle) * (inner + len));
        const y2 = px(140 + Math.sin(angle) * (inner + len));
        return { h, x1, y1, x2, y2, n, len: px(len) };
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
              x={px(140 + Math.cos(a) * (R + 11))}
              y={px(140 + Math.sin(a) * (R + 11))}
              fill="currentColor"
              opacity="0.72"
              /* the dial renders ~0.74x at card size, so 11 landed on screen at
                 8px and the clock labels stopped being readable */
              fontSize="15"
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
          initial={drawn ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
        {drawn && (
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
            transition={{
              duration: 1.35,
              delay: 0.3,
              ease: [0.32, 0, 0.16, 1],
              onComplete: () => cue("sweep"),
            }}
            style={{ transformOrigin: "140px 140px" }}
          />
        )}
        {/* twenty-four hand-driven strokes became twenty-four timers; the draw
            is one keyframe now, offset by the hour it belongs to */}
        {bars.map((b) => (
          <line
            key={b.h}
            x1={b.x1}
            y1={b.y1}
            x2={b.x2}
            y2={b.y2}
            stroke={b.h === peak ? "#fff" : "rgb(255 255 255 / 0.45)"}
            strokeWidth={b.h === peak ? 8 : 5}
            strokeLinecap="round"
            strokeDasharray={drawn ? b.len : undefined}
            className={drawn ? "dial-bar" : undefined}
            style={{ ["--i" as string]: b.h, ["--len" as string]: b.len } as React.CSSProperties}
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
 * The top repositories as a podium: equal rows, ranked by weight, so the beat
 * reads as a standings board. The earlier staircase of offsets and tilts made
 * three tidy rows look like three careless ones.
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
  /* the owner is the same on every row of your own board, and repeating it
     three times is what pushed the repo names into an ellipsis */
  const owners = new Set(items.map((i) => i.full.split("/")[0]));
  const showOwner = owners.size > 1;
  return (
    <ul className="w-full space-y-2.5">
      {items.map((it, i) => {
        const w = Math.max(12, (it.commits / max) * 100);
        return (
        <motion.li
          key={it.full}
          className="flex items-center gap-3.5 rounded-2xl px-3.5 py-3 ring-1 ring-inset ring-white/18"
          style={{ background: i === 0 ? "rgb(255 255 255 / 0.15)" : "rgb(255 255 255 / 0.09)" }}
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 220,
            damping: 21,
            delay: 0.24 + i * 0.13,
            onComplete: () => {
              if (!reduce) cue("tick", i);
            },
          }}
        >
          <span
            className="display tnum w-7 shrink-0 text-center text-[1.15rem] leading-none"
            style={{ opacity: i === 0 ? 1 : 0.6 }}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-mono text-[0.84rem] leading-tight">
              {showOwner ? <span className="opacity-55">{it.full.split("/")[0]}/</span> : null}
              <span className="font-semibold">{it.full.split("/").slice(1).join("/")}</span>
            </span>
            {/* the row keeps its final width and the fill is uncovered by a clip:
                animating `width` laid out the whole standings board on every
                frame of the spring, which is the cheapest way to drop a phone
                to half speed */}
            <span className="mt-2 block h-[3px] w-full overflow-hidden rounded-full bg-white/18">
              <motion.span
                className="block h-full rounded-full bg-white/80"
                style={{ width: `${w}%` }}
                initial={reduce ? { clipPath: `inset(0 ${100 - w}% 0 0 round 999px)` } : { clipPath: "inset(0 100% 0 0 round 999px)" }}
                animate={{ clipPath: `inset(0 ${100 - w}% 0 0 round 999px)` }}
                transition={{ type: "spring", stiffness: 190, damping: 18, delay: 0.4 + i * 0.13 }}
              />
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="tnum display text-[1.05rem] leading-none">{it.commits}</span>
            {/* the language colour belongs on the swatch, not on the bar: a
                blue share-bar over a warm beat read as a stray UI accent */}
            <span className="flex items-center gap-1.5 text-[0.66rem] leading-none opacity-70">
              {it.color ? (
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-inset ring-white/30"
                  style={{ background: it.color }}
                />
              ) : null}
              <span className="max-w-[6.5rem] truncate">{it.language ?? leader}</span>
            </span>
          </span>
        </motion.li>
        );
      })}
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
          style={{
            width: `${pa}%`,
            background: colorA,
            boxShadow: `0 0 18px -4px ${colorA}`,
          }}
          initial={reduce ? { clipPath: `inset(0 ${100 - pa}% 0 0)` } : { clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: `inset(0 ${100 - pa}% 0 0)` }}
          transition={{
            type: "spring",
            stiffness: 180,
            damping: 22,
            delay,
            onComplete: () => {
              if (!reduce) cue("sweep");
            },
          }}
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

/* -------------------------------------------------------- diverging balance */

/**
 * Two hands, one spine. Added lines grow right, deleted lines grow left, so the
 * card shows which way the year pulled instead of two bars that both start from
 * the same edge and have to be compared by eye.
 */
export function Balance({
  add,
  del,
  labelA,
  labelB,
  net,
  delay = 0.5,
}: {
  add: number;
  del: number;
  labelA: string;
  labelB: string;
  net: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, add, del);
  const pct = (n: number) => `${Math.max(5, (n / max) * 100)}%`;
  const bar = (side: "l" | "r", n: number, color: string, hits: boolean) => ({
    className: `h-3.5 ${side === "r" ? "rounded-r-full" : "rounded-l-full"}`,
    style: { width: pct(n), background: color },
    initial: reduce
      ? { clipPath: "inset(0 0 0 0)" }
      : { clipPath: side === "r" ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" },
    animate: { clipPath: "inset(0 0 0 0)" },
    transition: {
      type: "spring" as const,
      stiffness: 170,
      damping: 22,
      delay: side === "r" ? delay : delay + 0.2,
      onComplete: () => {
        if (hits && !reduce) cue("sweep");
      },
    },
  });
  return (
    <div className="mt-7 w-full">
      <div className="grid grid-cols-2 text-[0.72rem] leading-none">
        <span className="opacity-60">{labelB}</span>
        <span className="text-right opacity-85">{labelA}</span>
      </div>
      <div className="relative mt-3 space-y-2.5">
        {/* the spine is the one part of this card that has to survive the export
            untouched, so it is a plain rule rather than an animated stroke */}
        <span
          className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/45"
          aria-hidden="true"
        />
        <div className="flex">
          <div className="w-1/2" />
          <div className="flex w-1/2 justify-start">
            <motion.div {...bar("r", add, "#fff", true)} />
          </div>
        </div>
        <div className="flex">
          <div className="flex w-1/2 justify-end">
            <motion.div {...bar("l", del, "rgb(255 255 255 / 0.42)", false)} />
          </div>
          <div className="w-1/2" />
        </div>
      </div>
      <p className="tnum mt-3.5 text-center font-mono text-[0.72rem] opacity-60">{net}</p>
    </div>
  );
}

/* ------------------------------------------------------------- two doorways */

/**
 * The two busiest repositories as doorways sized by what went through them. Area
 * rather than height, because the beat is about how close the second home came and
 * a bar chart of two bars says that badly.
 */
export function Doorway({
  first,
  second,
  labelFirst,
  labelSecond,
  color,
  delay = 0.42,
}: {
  first: number;
  second: number;
  labelFirst: string;
  labelSecond: string;
  color: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const size = (n: number) => Math.round(74 + Math.sqrt(Math.min(1, n / Math.max(1, first))) * 56);
  const door = (n: number, label: string, hot: boolean) => (
    <div className="flex flex-col items-center gap-2.5">
      <motion.div
        className="grid place-content-center rounded-[1.6rem_1.6rem_0.55rem_0.55rem] ring-1 ring-inset"
        style={{
          width: size(n),
          height: size(n) * 1.22,
          background: hot ? color : "rgb(255 255 255 / 0.13)",
          boxShadow: hot ? `0 14px 40px -16px ${color}` : undefined,
          color: hot ? "rgba(6,10,16,0.86)" : undefined,
        }}
        initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          type: "spring",
          stiffness: 210,
          damping: 20,
          delay: hot ? delay + 0.16 : delay,
          onComplete: () => {
            if (!reduce && hot) cue("tick", 3);
          },
        }}
      >
        <span className="display tnum text-[1.5rem] leading-none">{n}</span>
      </motion.div>
      <span
        className="font-mono text-[0.62rem] uppercase tracking-[0.14em]"
        style={{ opacity: hot ? 0.95 : 0.55 }}
      >
        {label}
      </span>
    </div>
  );
  return (
    <div className="mt-2 flex w-full items-end justify-center gap-6">
      {door(first, labelFirst, false)}
      {door(second, labelSecond, true)}
    </div>
  );
}

/* ------------------------------------------------------------------ night sky */

/**
 * The night as a sky rather than another clock: a horizon, the arc the commits
 * travelled along, and the moon parked at the latest hour the data can prove. The
 * hours beat already owns the dial, and two dials in one deck is why the deck was
 * read as repetitive.
 */
export function NightSky({
  lateHour,
  center,
  caption,
  still = false,
  ticks,
}: {
  lateHour: number | null;
  center: string;
  caption: string;
  still?: boolean;
  /** the hours the arc spans, first and last, printed at the two ends */
  ticks: string[];
}) {
  const reduce = useReducedMotion();
  const drawn = !reduce && !still;
  const R = 104;
  const CX = 130;
  const CY = 128;
  /* 22:00 sits on the left horizon and 05:00 on the right, so the moon walks the
     arc the way the night actually passes: down at one end, up at the other */
  const at = (hour: number) => {
    const t = (((hour - 22 + 24) % 24) + 0.0000001) / 7;
    const theta = Math.PI * (1 - Math.min(1, t));
    return { x: Math.round((CX + Math.cos(theta) * R) * 1000) / 1000, y: Math.round((CY - Math.sin(theta) * R) * 1000) / 1000 };
  };
  const moon = lateHour === null ? null : at(lateHour);
  const arc = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;
  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: "min(258px, 74cqw)" }}>
      <svg viewBox="0 0 260 150" className="w-full" aria-hidden="true">
        <path d={`${arc} Z`} fill="rgb(255 255 255 / 0.07)" />
        {[
          [38, 34],
          [72, 18],
          [196, 26],
          [228, 52],
          [156, 12],
          [110, 26],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.7 : 1.1} fill="#fff" opacity="0.5" />
        ))}
        <motion.path
          d={arc}
          fill="none"
          stroke="rgb(255 255 255 / 0.55)"
          strokeWidth="1.6"
          strokeDasharray="2 5"
          initial={drawn ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
        />
        <line x1="8" y1={CY} x2="252" y2={CY} stroke="rgb(255 255 255 / 0.35)" strokeWidth="1.4" />
        {moon ? (
          <motion.g
            initial={drawn ? { opacity: 0, scale: 0.4 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 190,
              damping: 16,
              delay: drawn ? 0.72 : 0,
              onComplete: () => {
                if (drawn) cue("ding");
              },
            }}
            style={{ transformOrigin: `${moon.x}px ${moon.y}px` }}
          >
            <circle cx={moon.x} cy={moon.y} r="21" fill="rgb(255 255 255 / 0.16)" />
            <circle cx={moon.x} cy={moon.y} r="13" fill="#fff" />
            <circle cx={moon.x + 6.5} cy={moon.y - 3} r="11" fill="rgb(20 22 46 / 0.92)" />
          </motion.g>
        ) : null}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center">
        <div className="tnum display text-[1.5rem] leading-none">{center}</div>
        <div className="mt-1 font-mono text-[0.6rem] uppercase tracking-[0.14em] opacity-70">
          {caption}
        </div>
      </div>
      <div className="tnum absolute bottom-[-1.15rem] left-0 right-0 flex justify-between font-mono text-[0.62rem] opacity-55">
        <span>{ticks[0]}</span>
        <span>{ticks[1]}</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- peer rows */

/**
 * The people who show up beside your name. A monogram rather than an avatar: the
 * card has to rasterise in the browser that renders it, and a GitHub image host
 * that does not send CORS headers would leave five empty circles in the export.
 */
export function PeerList({
  people,
  viaLabel,
  delay = 0.34,
}: {
  people: { login: string; hits: number; via: "pr" | "issue" | "review" | "repo" }[];
  viaLabel: (via: "pr" | "issue" | "review" | "repo") => string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...people.map((p) => p.hits));
  return (
    <ul className="mt-2 w-full space-y-2">
      {people.map((p, i) => (
        <motion.li
          key={p.login}
          className="flex items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 ring-1 ring-inset ring-white/16"
          initial={reduce ? { opacity: 1 } : { opacity: 0, x: i % 2 ? 24 : -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            type: "spring",
            stiffness: 230,
            damping: 21,
            delay: delay + i * 0.1,
            onComplete: () => {
              if (!reduce) cue("tick", i);
            },
          }}
        >
          <span className="display grid h-9 w-9 shrink-0 place-content-center rounded-full bg-white/85 text-[0.95rem] leading-none text-[#12121a]">
            {p.login.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-mono text-[0.86rem] leading-tight">@{p.login}</span>
            <span className="mt-1 block text-[0.66rem] leading-none opacity-60">{viaLabel(p.via)}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1">
            <span className="tnum display text-[1.05rem] leading-none">{p.hits}</span>
            <span className="block h-[3px] w-10 overflow-hidden rounded-full bg-white/20">
              <motion.span
                className="block h-full rounded-full bg-white/85"
                style={{ width: `${Math.max(14, (p.hits / max) * 100)}%` }}
                initial={reduce ? { clipPath: "inset(0 0 0 0)" } : { clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0 0 0)" }}
                transition={{ type: "spring", stiffness: 190, damping: 20, delay: delay + 0.2 + i * 0.1 }}
              />
            </span>
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------- year ticks */

/**
 * The span rather than the count: a mark for every calendar year the history
 * covers, with the two ends carrying their year. A long history is thinned to
 * fourteen marks so the strip still reads as years, and only the spine animates
 * — the marks are static boxes.
 */
export function YearTicks({
  years,
  caption,
  delay = 0.5,
}: {
  years: number[];
  caption: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const step = Math.max(1, Math.ceil(years.length / 14));
  const shown = years.filter((_, i) => i % step === 0 || i === years.length - 1);
  return (
    <div className="mt-6 w-full">
      <div className="relative h-[18px]">
        <motion.div
          className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/30"
          initial={reduce ? { clipPath: "inset(0 0 0 0)" } : { clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0 0 0)" }}
          transition={{
            duration: reduce ? 0 : 0.9,
            ease: [0.16, 1, 0.3, 1],
            delay,
            onComplete: () => {
              if (!reduce) cue("sweep");
            },
          }}
        />
        <div className="absolute inset-0 flex items-center justify-between">
          {shown.map((y, i) => (
            <span
              key={y}
              aria-hidden="true"
              className={i === 0 || i === shown.length - 1 ? "w-[3px] rounded-full bg-white" : "w-px bg-white/55"}
              style={{ height: i === 0 || i === shown.length - 1 ? 18 : 10 }}
            />
          ))}
        </div>
      </div>
      <div className="tnum mt-2 flex items-center justify-between font-mono text-[0.68rem] opacity-75">
        <span>{shown[0]}</span>
        <span>{shown[shown.length - 1]}</span>
      </div>
      <p className="mt-2.5 text-[0.74rem] leading-relaxed opacity-60">{caption}</p>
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
              {/* the week keeps its final height and rises into it: `height`
                  laid the whole grid out on every frame of the spring */}
              <motion.div
                className="w-full rounded-[4px]"
                style={{
                  height: `${pct(n)}%`,
                  transformOrigin: "bottom center",
                  background: i === peak ? "#fff" : "rgb(255 255 255 / 0.32)",
                  boxShadow: i === peak ? "0 0 20px -2px rgb(255 255 255 / 0.7)" : undefined,
                }}
                initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 200,
                  damping: 18,
                  delay: 0.3 + i * 0.05,
                  onComplete: () => {
                    if (!reduce) cue("tick", i);
                  },
                }}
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
          transition={{
            type: "spring",
            stiffness: 240,
            damping: 20,
            delay: delay + i * 0.1,
            onComplete: () => {
              if (!reduce) cue("tick", i);
            },
          }}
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
/**
 * One ramp for the field and its legend. The old ramp mixed every level toward
 * white, so on a warm slide all five swatches collapsed into one pink glow and
 * the graph stopped being readable. This keeps the hue and moves dim → hot.
 */
export function fieldShade(color: string, step: number): string {
  if (step <= 0) return "rgb(255 255 255 / 0.10)";
  if (step === 1) return `color-mix(in oklab, ${color} 42%, rgb(255 255 255 / 0.12))`;
  if (step === 2) return `color-mix(in oklab, ${color} 72%, rgb(255 255 255 / 0.14))`;
  if (step === 3) return color;
  return `color-mix(in oklab, ${color} 58%, white)`;
}

export function ContribField({
  weeks,
  max,
  color,
  still = false,
  cell = 11,
  gap = 3.4,
  monthTicks = [],
}: {
  weeks: number[][];
  max: number;
  color: string;
  still?: boolean;
  cell?: number;
  gap?: number;
  /** week index + name, drawn as HTML so the labels stay readable at card size */
  monthTicks?: { index: number; label: string }[];
}) {
  const reduce = useReducedMotion();
  const cols = weeks.length;
  /* the field draws left to right, so the music travels across it with the cells */
  useEffect(() => {
    if (reduce || still) return;
    const id = window.setTimeout(() => cue("sweep"), (0.24 + cols * 0.011) * 1000);
    return () => window.clearTimeout(id);
  }, [cols, reduce, still]);
  const w = cols * (cell + gap) - gap;
  const h = 7 * (cell + gap) - gap;
  const fill = (n: number) =>
    n < 0 ? "none" : fieldShade(color, n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(1, max)) * 4)));
  return (
    /* the field needs its own surface: cells tinted straight onto a saturated
       gradient lose every level distinction, which is what made this read as
       noise instead of a year of work */
    <div className="mx-auto w-full max-w-[330px] rounded-2xl bg-black/30 px-3 pt-2.5 pb-3 ring-1 ring-inset ring-white/12">
      {monthTicks.length ? (
        <div className="relative mb-1.5 h-[0.9rem]">
          {monthTicks.map((m) => (
            <span
              key={m.label}
              className="absolute top-0 font-mono text-[0.6rem] uppercase tracking-[0.12em] whitespace-nowrap opacity-45"
              style={{ left: `${((m.index * (cell + gap)) / w) * 100}%` }}
            >
              {m.label}
            </span>
          ))}
        </div>
      ) : null}
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" aria-hidden="true">
        {/* A year is three hundred and seventy-one cells. Driving each one from
            JavaScript meant three hundred and seventy-one style writes per
            frame, and the beat that has the most to look at was the beat that
            stuttered. The stagger now lives in one keyframe and a delay
            variable, so the wave is the same and the main thread is free. */}
        {weeks.map((col, i) =>
          col.map((n, j) =>
            n < 0 ? null : (
              <rect
                key={`${i}-${j}`}
                x={i * (cell + gap)}
                y={j * (cell + gap)}
                width={cell}
                height={cell}
                rx={cell * 0.22}
                fill={fill(n)}
                className={reduce || still ? undefined : "field-cell"}
                style={{ ["--i" as string]: 240 + i * 11 + j * 12 } as React.CSSProperties}
              />
            ),
          )
        )}
      </svg>
    </div>
  );
}

/** five swatches so the field can be read without a legend sentence */
export function FieldLegend({ color, labels }: { color: string; labels: [string, string] }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <span className="text-[0.68rem] opacity-55">{labels[0]}</span>
      {[0, 1, 2, 3, 4].map((s) => (
        <span key={s} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: fieldShade(color, s) }} />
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

/* ------------------------------------------------------------- year ribbon */

/**
 * Twelve months as one silhouette. The final card needs an object that belongs
 * to nobody else in the deck, and the shape of a year — when it got loud, when
 * it went quiet — is the only thing a list of totals cannot say.
 */
export function YearRibbon({
  counts,
  names,
  peak,
  hues,
  caption,
  delay = 0.42,
}: {
  counts: number[];
  names: readonly string[];
  peak: number;
  /** one colour per month; the peak goes white so the loudest month still wins */
  hues: readonly string[];
  caption: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...counts);
  const lo = Math.min(...counts);
  /** an even year still has to show its months, so a flat year draws flat-full */
  const pct = (n: number) => (max === lo ? 100 : Math.round(14 + (86 * (n - lo)) / (max - lo)));
  return (
    <figure className="mt-6 w-full">
      <figcaption className="eyebrow mb-2.5 opacity-65">{caption}</figcaption>
      <div className="grid grid-cols-12 items-end gap-[0.28rem]">
        {counts.map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className="flex h-16 w-full items-end">
              <motion.div
                className="w-full rounded-[3px]"
                style={{
                  height: `${pct(n)}%`,
                  transformOrigin: "bottom center",
                  background: i === peak ? "#fff" : hues[i % hues.length],
                  boxShadow: i === peak ? "0 0 22px -2px rgb(255 255 255 / 0.85)" : undefined,
                }}
                initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 210,
                  damping: 19,
                  delay: delay + i * 0.032,
                  // twelve ticks over half a second is a rattling bin, not a beat
                  onComplete: () => {
                    if (i === peak && !reduce) cue("sweep");
                  },
                }}
              />
            </div>
            <span
              className="font-mono text-[0.56rem] leading-none"
              style={{ opacity: i === peak ? 1 : 0.55 }}
            >
              {names[i]?.slice(0, 3)}
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}
