"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { parseHandle } from "@/lib/wrapped/api";

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="currentColor">
      <path d="M4.5 2.8a.7.7 0 0 1 1.05-.6l6.1 3.7a.7.7 0 0 1 0 1.2l-6.1 3.7a.7.7 0 0 1-1.05-.6z" />
    </svg>
  );
}

/** The template sold plans here; what this product actually varies is the window. */
function YearPicker({ years, onClose }: { years: number[]; onClose: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const [year, setYear] = useState(years[0]);
  const [handle, setHandle] = useState("");
  const [bad, setBad] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const go = (query: string) => {
    onClose();
    router.push(`/wrap?${query}`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseHandle(handle);
    if (!parsed) {
      setBad(true);
      return;
    }
    go(`user=${encodeURIComponent(parsed)}&year=${year}`);
  };


  /* the sheet has to leave the tree it was opened from. the header carries a
     backdrop-filter, and a filtered ancestor becomes the containing block of
     position:fixed, which squeezed the whole picker into the header's 65px
     band: the card was cut off and its buttons unreachable */
  return createPortal(
    <div className="fixed inset-0 z-70">
      <button
        type="button"
        aria-label={t("picker.close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      {/* the picker runs taller than a short laptop window, and a centred flex
          child that overflows its box clips at both ends: the confirm button
          sat below the fold with nothing to reach it. the card gets its own
          scroller, and the backdrop keeps its own layer */}
      <div className="absolute inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
          <form
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pick-year"
            className="card relative w-full max-w-md p-5 sm:p-6"
          >
            <span className="eyebrow block text-[var(--muted)]">{t("picker.kicker")}</span>
            <h2 id="pick-year" className="display mt-2.5 text-[1.6rem]">
              {t("picker.title")}
            </h2>
            <p className="mt-1.5 text-[0.9rem] leading-relaxed text-[var(--muted)]">
              {t("picker.sub")}
            </p>

            <div className="mt-5">
              <label
                htmlFor="pick-handle"
                className="block text-[0.7rem] tracking-[0.12em] uppercase text-[var(--muted)]"
              >
                {t("picker.handleLabel")}
              </label>
              <input
                id="pick-handle"
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  setBad(false);
                }}
                placeholder={t("picker.handlePh")}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={bad}
                className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 font-mono text-[0.95rem] text-white outline-none transition-colors focus:border-white/45"
              />
              {bad ? (
                <p className="mt-2 text-[0.8rem] text-[#ff8f8f]">{t("picker.handleBad")}</p>
              ) : null}
            </div>

            <fieldset className="mt-5">
              <legend className="sr-only">{t("picker.label")}</legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {years.map((y) => (
                  <label
                    key={y}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border px-2 py-3.5 transition-colors ${
                      y === year
                        ? "border-white bg-white text-[var(--wrap-ink)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] hover:border-white/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="year"
                      value={y}
                      checked={y === year}
                      onChange={() => setYear(y)}
                      className="sr-only"
                    />
                    <span className="display tnum text-[1.35rem] leading-none">{y}</span>
                    <span className="text-[0.625rem] opacity-70">
                      {y === years[0] ? t("picker.live") : t("picker.done")}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <p className="mt-4 text-[0.78125rem] leading-relaxed text-[var(--muted)]">
              {t("picker.note")}
            </p>

            <p className="mt-4 text-[0.78125rem] leading-relaxed text-[var(--muted)]">
              {t("picker.limit")}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse">
              <button type="submit" className="btn-primary flex-1">
                <PlayGlyph />
                {t("picker.confirm")}
              </button>
              <button type="button" className="btn-ghost flex-1" onClick={() => go("demo=1")}>
                {t("picker.demo")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function StartButton({
  years,
  label,
  block = false,
}: {
  years: number[];
  label?: string;
  block?: boolean;
}) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`btn-primary ${block ? "w-full sm:w-auto" : ""}`}
        onClick={() => {
          // warm the route so the deck is already hydrating when the sheet closes
          router.prefetch("/wrap");
          setOpen(true);
        }}
      >
        <PlayGlyph />
        {label ?? t("nav.cta")}
      </button>
      {open ? <YearPicker years={years} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
