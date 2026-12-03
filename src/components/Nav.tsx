"use client";

import { LOCALES, type Locale } from "@/lib/i18n";
import { useT } from "@/components/LocaleProvider";
import { Logo } from "@/components/brand/Logo";
import { StartButton } from "@/components/Start";

function LangSwitch() {
  const { locale, setLocale, t } = useT();
  return (
    <div
      role="group"
      aria-label={t("nav.langAria")}
      className="flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5"
    >
      {LOCALES.map((l) => (
        <button
          key={l.id}
          type="button"
          aria-pressed={locale === l.id}
          onClick={() => setLocale(l.id as Locale)}
          className={`focus-ring rounded-full px-2.5 py-1.5 text-[0.75rem] font-semibold transition-colors ${
            locale === l.id
              ? "bg-white text-[var(--wrap-ink)]"
              : "text-[var(--muted)] hover:text-white"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function Nav({ years }: { years: number[] }) {
  const { t } = useT();
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[rgb(11_11_16/0.82)] backdrop-blur-xl">
      <div className="shell flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
        <a href="#top" className="focus-ring shrink-0 text-white">
          <Logo size={22} />
        </a>
        <nav aria-label="Section" className="hidden items-center gap-7 lg:flex">
          {[
            ["#beats", t("nav.beats")],
            ["#how", t("nav.how")],
            ["#privacy", t("nav.privacy")],
            ["#faq", t("nav.faq")],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="focus-ring text-[0.875rem] text-[var(--muted)] transition-colors hover:text-white"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <LangSwitch />
          <span className="hidden sm:block">
            <StartButton years={years} />
          </span>
        </div>
      </div>
    </header>
  );
}
