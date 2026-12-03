/**
 * githubWrap mark.
 *
 * One gestalt, two readings: a commit graph (nodes joined by edges, one edge
 * taking a branch and merging back) bent into a circle so it also reads as a
 * film reel / spinning record. The loop is the "played back" part of the pitch.
 *
 * `compact` drops the inner branch for sizes under ~22px, where it turns to mush.
 */

interface MarkProps {
  size?: number;
  className?: string;
  variant?: "full" | "compact";
  spin?: boolean;
  title?: string;
}

export function Mark({
  size = 24,
  className,
  variant = "full",
  spin = false,
  title,
}: MarkProps) {
  const r = 11;
  const c = 2 * Math.PI * r;
  // three equal arcs with three equal gaps
  const dash = `${c / 3 - 4.4} 4.4`;
  const dots: [number, number][] = [
    [20, 20 - r],
    [20 + r * Math.cos(Math.PI / 6), 20 + r * Math.sin(Math.PI / 6)],
    [20 - r * Math.cos(Math.PI / 6), 20 + r * Math.sin(Math.PI / 6)],
  ];

  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      style={spin ? { animation: "reel-spin 14s linear infinite" } : undefined}
    >
      {title ? <title>{title}</title> : null}
      <circle
        cx="20"
        cy="20"
        r={r}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray={dash}
        transform="rotate(-90 20 20)"
      />
      {variant === "full" ? (
        <path
          d="M20 12.5a7.5 7.5 0 0 1 6.5 11.25"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.62"
        />
      ) : null}
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={variant === "full" ? 3.1 : 3.6} fill="currentColor" />
      ))}
    </svg>
  );
}

export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} spin />
      <span
        className="display text-[1.05em] leading-none"
        style={{ fontVariationSettings: '"wdth" 106, "wght" 800' }}
      >
        github<span className="opacity-60">Wrap</span>
      </span>
    </span>
  );
}
