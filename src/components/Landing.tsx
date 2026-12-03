"use client";

import { useMemo, useRef } from "react";
import { motion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { Logo } from "@/components/brand/Logo";
import { StartButton } from "@/components/Start";
import { StoryCard } from "@/components/deck/StoryCard";
import { buildSlides } from "@/components/deck/slides";
import { demoStats } from "@/lib/wrapped/demo";
import { languageColor } from "@/lib/wrapped/harvest";
import { Float, Layer, Reveal, ShinyText, SplitText, useParallaxStage } from "@/components/deck/fx";

interface Beat {
  n: string;
  title: string;
  body: string;
}
interface Step {
  n: string;
  title: string;
  body: string;
}
interface QA {
  q: string;
  a: string;
}

const RECOGNISED = [
  "TypeScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "Kotlin",
  "Swift",
  "C++",
  "C#",
  "PHP",
  "Ruby",
  "Dart",
  "Vue",
  "Svelte",
  "Zig",
  "Elixir",
  "Lua",
  "Shell",
];

export function Landing({ years }: { years: number[] }) {
  const { t, locale, L } = useT();
  const beats = L<Beat>("beats.items");
  const steps = L<Step>("how.steps");
  const points = L<string>("privacy.points");
  const faqs = L<QA>("faq.items");
  const marquee = L<string>("marquee.items");
  const heroRef = useRef<HTMLDivElement | null>(null);
  useParallaxStage(heroRef, 1);
  const personas = ["fullstack", "night-owl", "shipper", "architect", "maintainer", "explorer", "grinder", "collector"];

  // the gallery is a real render of the example deck, not a mockup
  const gallery = useMemo(() => {
    const slides = buildSlides(demoStats(2026), locale);
    return ["commits", "language", "hours"].map(
      (kind) => slides.find((s) => s.kind === kind) ?? slides[0],
    );
  }, [locale]);

  return (
    <>
      {/* ---------- nav lives in the page shell ---------- */}

      <section id="top" className="relative overflow-hidden">
        <Layer d={-34} className="pointer-events-none absolute inset-0">
          <div className="hero-glow absolute inset-0" aria-hidden="true" />
        </Layer>
        <Float shift={26}>
          <div ref={heroRef} className="shell relative pt-14 pb-12 lg:pt-24 lg:pb-20">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="eyebrow"
          >
            <ShinyText className="text-[var(--muted)]">{t("hero.badge")}</ShinyText>
          </motion.p>
          <Layer d={14}>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="display display-xl mt-6 max-w-5xl text-[clamp(2.85rem,8.2vw,7rem)]"
            >
            <SplitText text={t("hero.line1")} />
            <br />
            <span className="text-white/55">
              <SplitText text={t("hero.line2")} delay={0.24} y={22} blur={14} />
            </span>
          </motion.h1>
          </Layer>
          <Layer d={8}>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="mt-8 max-w-[60ch] text-[clamp(1rem,2vw,1.25rem)] leading-[1.55] text-[var(--muted)]"
            >
              {t("hero.sub")}
            </motion.p>
          </Layer>
          <Layer d={4}>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
              className="mt-10 flex flex-wrap items-center gap-3"
            >
            <StartButton years={years} label={t("hero.primary")} />
            <a href="/wrap?demo=1" className="focus-ring text-[0.9375rem] text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white">
                {t("hero.secondary")}
            </a>
            </motion.div>
          </Layer>
          <p className="mt-5 text-[0.8125rem] text-[var(--muted)]">{t("hero.note")}</p>
          <span className="mt-14 hidden items-center gap-2.5 text-[0.7rem] tracking-[0.16em] text-white/35 uppercase lg:flex">
            <svg viewBox="0 0 12 18" width="11" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="1" y="1" width="10" height="16" rx="5" />
              <circle cx="6" cy="6" r="1.6" fill="currentColor" stroke="none" />
            </svg>
            {t("hero.scroll")}
          </span>
        </div>
        </Float>
      </section>

      {/* ---------- marquee ---------- */}

      <div className="overflow-hidden border-y border-[var(--border)] py-3.5">
        <div className="marquee-track flex w-max gap-8 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-8" aria-hidden={copy === 1}>
              {marquee.map((item) => (
                <span key={item} className="flex items-center gap-8 text-[0.8125rem] text-[var(--muted)]">
                  {item}
                  <span className="h-3 w-px bg-white/22" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------- showcase ---------- */}

      <section id="beats" className="shell scroll-mt-20 py-20 lg:py-28">
        <span className="eyebrow text-[var(--muted)]">{t("beats.kicker")}</span>
        <h2 className="sec-title mt-4 max-w-3xl">{t("beats.title")}</h2>
        <p className="sec-sub">{t("beats.sub")}</p>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {beats.map((b, i) => (
            <Reveal key={b.n} delay={i * 0.06} className="h-full">
            <article className="lift card h-full p-5.5">
              <span className="display tnum text-[0.9rem] text-white/35">{b.n}</span>
              <h3 className="display mt-3 text-[1.125rem] leading-tight">{b.title}</h3>
              <p className="mt-2.5 text-[0.875rem] leading-[1.6] text-[var(--muted)]">{b.body}</p>
            </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- gallery ---------- */}

      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-20 lg:py-28">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="eyebrow text-[var(--muted)]">{t("gallery.kicker")}</span>
              <h2 className="sec-title mt-4 max-w-2xl">{t("gallery.title")}</h2>
              <p className="sec-sub">{t("gallery.sub")}</p>
            </div>
            <a
              href="/wrap?demo=1"
              className="focus-ring text-[0.9375rem] text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
            >
              {t("hero.secondary")}
            </a>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {gallery.map((slide, i) => (
              <Float key={slide.kind} shift={[30, 12, 44][i % 3]} className="mx-auto w-full max-w-[19rem]">
                <StoryCard slide={slide} index={0} total={13} preview />
              </Float>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- manifesto ---------- */}

      <section id="privacy" className="shell scroll-mt-20 py-20 lg:py-28">
        <div className="mx-auto max-w-4xl text-balance">
          <span className="eyebrow text-[var(--muted)]">{t("privacy.kicker")}</span>
          <p className="display mt-6 text-[clamp(1.7rem,4.2vw,3.1rem)] leading-[1.08]">
            {t("privacy.title")}
          </p>
          <ul className="mono-list mt-10 grid gap-3.5">
            {points.map((p) => (
              <li key={p} className="flex gap-3.5 text-[0.9375rem] leading-[1.6] text-[var(--muted)]">
                <svg viewBox="0 0 20 20" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-white" aria-hidden="true">
                  <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
                  <path d="M6 10.4l2.6 2.6L14 7.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[70ch] text-[0.8125rem] leading-relaxed text-white/45">
            {t("privacy.footnote")}
          </p>
        </div>
      </section>

      {/* ---------- how it works ---------- */}

      <section id="how" className="scroll-mt-20 border-y border-[var(--border)] bg-[var(--surface)] py-20 lg:py-28">
        <div className="shell">
          <span className="eyebrow text-[var(--muted)]">{t("how.kicker")}</span>
          <h2 className="sec-title mt-4 max-w-3xl">{t("how.title")}</h2>
          <ol className="mono-list mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n}>
                <span className="display tnum block text-[2.5rem] leading-none text-white/18">{s.n}</span>
                <h3 className="display mt-4 text-[1.0625rem]">{s.title}</h3>
                <p className="mt-2.5 text-[0.875rem] leading-[1.6] text-[var(--muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- recognised languages ---------- */}

      <section className="shell py-20 lg:py-24">
        <span className="eyebrow text-[var(--muted)]">{t("langs.kicker")}</span>
        <h2 className="sec-title mt-4 max-w-3xl">{t("langs.title")}</h2>
        <div className="mt-10 flex flex-wrap gap-2">
          {RECOGNISED.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-[0.8125rem]"
            >
              <span
                className="h-3.5 w-[3px] rounded-full"
                style={{ background: languageColor(name) }}
                aria-hidden="true"
              />
              {name}
            </span>
          ))}
        </div>
        <p className="mt-6 max-w-[60ch] text-[0.8125rem] text-[var(--muted)]">{t("stack.sub")}</p>
      </section>

      {/* ---------- archetypes ---------- */}

      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-20 lg:py-28">
        <div className="shell">
          <span className="eyebrow text-[var(--muted)]">{t("archetypes.kicker")}</span>
          <h2 className="sec-title mt-4 max-w-3xl">{t("archetypes.title")}</h2>
          <p className="sec-sub">{t("archetypes.sub")}</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {personas.map((id) => (
              <div key={id} className="card p-5">
                <h3 className="display text-[1.0625rem]">{t(`persona.${id}.name`)}</h3>
                <p className="mt-2 text-[0.8125rem] leading-[1.55] text-[var(--muted)]">
                  {t(`persona.${id}.blurb`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- year picker ---------- */}

      <section id="privacy" className="shell scroll-mt-20 py-20 lg:py-28">
        <div className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="eyebrow text-[var(--muted)]">{t("picker.kicker")}</span>
            <h2 className="sec-title mt-4">{t("picker.title")}</h2>
            <p className="sec-sub">{t("picker.sub")}</p>
          </div>
          <div className="flex flex-col justify-center gap-2.5">
            {years.map((y) => (
              <a
                key={y}
                href={`/wrap?year=${y}`}
                className="focus-ring flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3.5 transition-colors hover:border-white/35"
              >
                <span className="display tnum text-[1.25rem]">{y}</span>
                <span className="text-[0.75rem] text-[var(--muted)]">
                  {y === years[0] ? t("picker.live") : t("picker.done")}
                </span>
              </a>
            ))}
            <p className="mt-2 text-[0.75rem] leading-relaxed text-white/45">{t("picker.note")}</p>
          </div>
        </div>
      </section>

      {/* ---------- faq ---------- */}

      <section id="faq" className="shell scroll-mt-20 pb-20 lg:pb-28">
        <span className="eyebrow text-[var(--muted)]">{t("faq.kicker")}</span>
        <h2 className="sec-title mt-4">{t("faq.title")}</h2>
        <div className="mono-list mt-10 border-t border-[var(--border)]">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-[var(--border)]">
              <summary className="flex cursor-pointer items-start justify-between gap-6 py-5 text-[0.9375rem] font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-45" aria-hidden="true">
                  <path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-[72ch] pb-5 text-[0.875rem] leading-[1.65] text-[var(--muted)]">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- final ---------- */}

      <section className="border-t border-[var(--border)] bg-[var(--surface)] py-20 text-center lg:py-28">
        <div className="shell">
          <h2 className="display mx-auto max-w-3xl text-[clamp(2.1rem,5.4vw,4.2rem)] leading-[1.03]">
            {t("final.title")}
          </h2>
          <p className="mx-auto mt-6 max-w-[52ch] text-[clamp(0.95rem,1.8vw,1.125rem)] leading-relaxed text-[var(--muted)]">
            {t("final.sub")}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <StartButton years={years} label={t("final.primary")} />
            <a href="/wrap?demo=1" className="btn-ghost">
              {t("final.secondary")}
            </a>
          </div>
          <p className="mt-5 text-[0.8125rem] text-[var(--muted)]">{t("final.fine")}</p>
        </div>
      </section>
    </>
  );
}

export function SiteFooter() {
  const { t } = useT();

  return (
    <footer className="shell py-16 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <Logo size={24} />
          <p className="mt-5 max-w-[46ch] text-[0.875rem] leading-relaxed text-[var(--muted)]">
            {t("footer.tag")}
          </p>
          <p className="mt-6 flex max-w-[52ch] gap-3 text-[0.8125rem] leading-relaxed text-white/45">
            <svg viewBox="0 0 40 40" className="mt-0.5 h-9 w-9 shrink-0 text-white/50" aria-hidden="true">
              <circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeDasharray="18.7 4.4" transform="rotate(-90 20 20)" />
              <path d="M20 12.5a7.5 7.5 0 0 1 6.5 11.25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.62" />
              <circle cx="20" cy="9" r="3.1" fill="currentColor" />
              <circle cx="29.5" cy="25.5" r="3.1" fill="currentColor" />
              <circle cx="10.5" cy="25.5" r="3.1" fill="currentColor" />
            </svg>
            {t("footer.meaning")}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-3 text-[0.875rem] text-[var(--muted)] lg:items-end">
          <a href="#beats" className="focus-ring hover:text-white">{t("nav.beats")}</a>
          <a href="#how" className="focus-ring hover:text-white">{t("nav.how")}</a>
          <a href="#privacy" className="focus-ring hover:text-white">{t("nav.privacy")}</a>
          <a href="#faq" className="focus-ring hover:text-white">{t("nav.faq")}</a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            className="focus-ring hover:text-white"
          >
            {t("nav.signIn")}
          </a>
        </nav>
      </div>

      <p className="mt-14 text-[0.75rem] text-white/35">{t("footer.legal")}</p>
      <span
        aria-hidden="true"
        className="display pointer-events-none mt-8 block select-none text-center text-[clamp(3.2rem,15.5vw,13rem)] leading-[0.8] text-white/[0.06]"
      >
        github<span className="text-white/[0.035]">Wrap</span>
      </span>
    </footer>
  );
}
