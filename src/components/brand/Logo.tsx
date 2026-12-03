import { Mark } from "./Mark";

/**
 * App lockup. The mark is a commit graph whose edges are bent into a circle, so
 * the same shape reads as history and as a reel being played back.
 */
export function Logo({
  size = 24,
  word = true,
  spin = true,
  className = "",
}: {
  size?: number;
  word?: boolean;
  spin?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark size={size} variant={size < 22 ? "compact" : "full"} spin={spin} />
      {word ? (
        <span
          className="display text-[1.05em] leading-none"
          style={{ fontVariationSettings: '"wdth" 106, "wght" 800' }}
        >
          github<span className="opacity-60">Wrap</span>
        </span>
      ) : null}
    </span>
  );
}
