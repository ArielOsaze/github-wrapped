"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";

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


  return (
    <div className="fixed inset-0 z-70 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label={t("picker.close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      <div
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
                  name="wrap-year"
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

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse">
          <button type="button" className="btn-primary flex-1" onClick={() => go(`year=${year}`)}>
            <PlayGlyph />
            {t("picker.confirm")}
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={() => go("demo=1")}>
            {t("picker.demo")}
          </button>
        </div>
      </div>
    </div>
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
