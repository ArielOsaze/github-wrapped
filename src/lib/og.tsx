import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The link preview is the first card of the deck somebody sees without opening
 * it, so it is drawn here instead of screenshotted from the landing page: the
 * year as a contribution field, one claim, and the handle it belongs to when
 * there is one.
 *
 * Satori — the renderer behind ImageResponse — is a small flexbox engine: no
 * `inset`, no flex-wrap, and a child that overflows pushes the rest of the
 * column off the canvas. So the grid is forty weeks of four weekdays, the light
 * is a linear wash with explicit edges, and nothing inside is allowed to be
 * taller than the band it is given.
 *
 * It also reads TTF rather than the woff2 next/font emits, which is why Inter
 * ships in public/fonts beside the files the page itself uses.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

const WEEKS = 40;
const DAYS = 4;

/** one number per cell, the loud ones spread through the year rather than bunched */
const DENSITY: number[] = Array.from({ length: WEEKS * DAYS }, (_, i) => {
  const week = i % WEEKS;
  const day = Math.floor(i / WEEKS);
  const wave = Math.sin((week / WEEKS) * Math.PI * 2 + day * 0.9);
  const spark = (week * 7 + day * 13) % 5;
  const raw = wave * 2 + (spark === 0 ? 1.6 : spark === 3 ? -1.1 : 0);
  return Math.max(0, Math.min(4, Math.round(raw + 1.6)));
});

const CELL = ["#151a24", "#0e4429", "#006d32", "#26a641", "#39d353"];

export interface OgSpec {
  /** small line above the claim, usually the year or the product */
  kicker: string;
  title: string;
  sub: string;
  /** printed as a monospace chip when the preview belongs to a person */
  handle?: string;
}

type Loaded = { data: ArrayBuffer; name: string; weight: 400 | 700 | 800 };
let cached: Loaded[] | null = null;

/** the same grotesk the deck uses; a missing file means the renderer's own face */
function fonts(): Loaded[] {
  if (cached) return cached;
  const out: Loaded[] = [];
  for (const weight of [400, 700, 800] as const) {
    try {
      const raw = readFileSync(join(process.cwd(), "public", "fonts", `Inter-${weight}.ttf`));
      out.push({
        data: raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
        name: "Inter",
        weight,
      });
    } catch {
      /* the preview still renders, just in the fallback face */
    }
  }
  cached = out;
  return out;
}

export function ogImage(spec: OgSpec) {
  const loaded = fonts();
  return new ImageResponse(
    (
      <div
        style={{
          width: OG_SIZE.width,
          height: OG_SIZE.height,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#07070c",
          position: "relative",
          fontFamily: "Inter",
        }}
      >
        {/* the deck's opening pair from the lower-left, the commits card's heat
            from the upper-right */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            background:
              "linear-gradient(118deg, rgba(91,43,224,0.92) 0%, rgba(238,29,82,0.30) 36%, rgba(11,11,16,0) 68%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            background:
              "linear-gradient(292deg, rgba(255,93,59,0.34) 0%, rgba(255,31,111,0.10) 38%, rgba(0,0,0,0) 66%)",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
            <Mark />
            <div style={{ display: "flex", fontSize: 29, color: "#fff", fontWeight: 700 }}>
              GitHub Wrapped
            </div>
          </div>
          {spec.handle ? (
            <div
              style={{
                display: "flex",
                fontSize: 26,
                color: "rgba(255,255,255,0.92)",
                background: "rgba(0,0,0,0.34)",
                border: "2px solid rgba(255,255,255,0.24)",
                borderRadius: 999,
                padding: "10px 24px",
              }}
            >
              @{spec.handle}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            position: "relative",
            width: 1000,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 23,
              letterSpacing: 6,
              color: "rgba(255,255,255,0.80)",
              fontWeight: 700,
            }}
          >
            {spec.kicker.toUpperCase()}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 76,
              lineHeight: 1.05,
              color: "#ffffff",
              fontWeight: 800,
              letterSpacing: -2,
            }}
          >
            {spec.title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 29,
              color: "rgba(255,255,255,0.82)",
              lineHeight: 1.35,
            }}
          >
            {spec.sub}
          </div>
        </div>

        <div style={{ display: "flex", position: "relative" }}>
          <Graph />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: loaded.length ? loaded : undefined,
    },
  );
}

/** the contribution field: forty weeks of four weekdays, inside one band */
function Graph() {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {Array.from({ length: WEEKS }, (_, w) => (
        <div key={w} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {Array.from({ length: DAYS }, (_, d) => {
            const level = DENSITY[d * WEEKS + w];
            return (
              <div
                key={d}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 5,
                  background: CELL[level],
                  opacity: level === 0 ? 0.75 : 1,
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** the app mark: a commit loop, one ring and three nodes */
function Mark() {
  return (
    <svg width="50" height="50" viewBox="0 0 40 40" fill="none">
      <circle
        cx="20"
        cy="20"
        r="11"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray="18.68 4.4"
        transform="rotate(-90 20 20)"
      />
      <circle cx="20" cy="9" r="3.1" fill="#39d353" />
      <circle cx="29.5" cy="25.5" r="3.1" fill="#ffffff" />
      <circle cx="10.5" cy="25.5" r="3.1" fill="#ffffff" />
    </svg>
  );
}
