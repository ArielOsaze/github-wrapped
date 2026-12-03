"use client";

import { useMemo, useRef } from "react";
import { motion } from "motion/react";
import { useT } from "@/components/LocaleProvider";
import { Logo } from "@/components/brand/Logo";
import { StartButton } from "@/components/Start";
import { StoryCard } from "@/components/deck/StoryCard";
import { buildSlides } from "@/components/deck/slides";
import { demoStats } from "@/lib/wrapped/demo";
import { Layer, LitCard, SplitText, useParallaxStage, usePointerLight } from "@/components/deck/fx";

interface QA {
  q: string;
  a: string;
}

export function Landing({ years }: { years: number[] }) {
  const { t, locale, L } = useT();
  // three questions is the whole objection list; more becomes a document
  const faqs = L<QA>("faq.items").slice(0, 3);
  const stageRef = useRef<HTMLElement | null>(null);
  useParallaxStage(stageRef, 1);
  usePointerLight(stageRef, 1);

  // the gallery is a real render of the example deck, not a mockup
  const gallery = useMemo(() => {
    const stats = demoStats(2026);
    const slides = buildSlides(stats, locale);
    return {
      handle: stats.identity.login,
      cards: ["commits", "language", "hours"].map((kind) => {
        const i = Math.max(0, slides.findIndex((s) => s.kind === kind));
        return { slide: slides[i], n: i + 1, total: slides.length };
      }),
    };
  }, [locale]);

  return (
    <>
      {/* ---------- hero: one promise, one action ---------- */}

      <section id="top" ref={stageRef} className="relative overflow-hidden">
        <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        {/* the cursor lights the hero instead of dragging it across the page. The
            ambient field keeps drifting underneath, so the section is never flat,
            and the layers above travel a few pixels at most — the headline should
            feel dimensional, not like it has to be held still */}
        <div className="hero-spot pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="shell relative pt-16 pb-14 text-center lg:pt-28 lg:pb-24">
          <Layer d={5}>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="display display-xl mx-auto mt-6 max-w-[20ch] text-[clamp(2.6rem,7vw,5.6rem)]"
            >
              <SplitText text={t("hero.line1")} />
              <br />
              <span className="text-white/70">
                <SplitText text={t("hero.line2")} delay={0.24} y={22} />
              </span>
            </motion.h1>
          </Layer>
          <Layer d={3}>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="mx-auto mt-8 max-w-[52ch] text-[clamp(1rem,2vw,1.2rem)] leading-[1.55] text-[var(--muted)]"
            >
              {t("hero.sub")}
            </motion.p>
          </Layer>
          <Layer d={1.5}>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              <StartButton years={years} label={t("hero.primary")} />
              <a
                href="/wrap?demo=1"
                className="focus-ring text-[0.9375rem] text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
              >
                {t("hero.secondary")}
              </a>
            </motion.div>
          </Layer>
        </div>
      </section>

      {/* ---------- the cards themselves ---------- */}

      <section
        id="cards"
        className="scroll-mt-20 border-y border-[var(--border)] bg-[var(--surface)] py-24 lg:py-32"
      >
        <div className="shell">
          <span className="eyebrow text-[var(--muted)]">{t("gallery.kicker")}</span>
          <h2 className="sec-title mt-4 max-w-[24ch]">{t("gallery.title")}</h2>
          {/* three curated beats, not the whole deck: a nine-card wall of 9:16
              previews shrinks each one past the point where the type is legible */}
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.cards.map((g, i) => (
              <LitCard key={g.slide.kind} lean={[1.9, 1.4, 2.2][i % 3]} className="rounded-3xl">
                <StoryCard slide={g.slide} index={g.n} total={g.total} handle={gallery.handle} preview />
              </LitCard>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- questions, with the one reassurance the page needs ---------- */}

      <section id="faq" className="shell scroll-mt-20 pt-20 pb-24 lg:pt-24 lg:pb-32">
        <span className="eyebrow text-[var(--muted)]">{t("faq.kicker")}</span>
        <h2 className="sec-title mt-4">{t("faq.title")}</h2>
        {/* one plain line where the three check-mark pills used to be: the pills
            said nothing the sentence above does not already say, and a row of
            rounded chips with icons is the tell this page should not have */}
        <p id="privacy" className="scroll-mt-20 mt-6 max-w-[62ch] text-[0.9375rem] leading-relaxed text-[var(--muted)]">
          {t("hero.note")}
        </p>
        <div className="mono-list mt-12 border-t border-[var(--border)]">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-[var(--border)] transition-colors hover:bg-white/[0.035]">
              <summary className="flex cursor-pointer items-start justify-between gap-6 py-5 pr-2 text-[0.9375rem] font-semibold transition-colors marker:content-none hover:text-white [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg
                  viewBox="0 0 16 16"
                  className="mt-1 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  <path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-[72ch] pb-5 text-[0.875rem] leading-[1.65] text-[var(--muted)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- closing ---------- */}

      <section className="border-t border-[var(--border)] bg-[var(--surface)] py-24 text-center lg:py-28">
        <div className="shell">
          <h2 className="display mx-auto max-w-[20ch] text-[clamp(2.1rem,5.4vw,4.2rem)] leading-[1.03]">
            {t("final.title")}
          </h2>
          <p className="mx-auto mt-6 max-w-[46ch] text-[clamp(0.95rem,1.8vw,1.125rem)] leading-relaxed text-[var(--muted)]">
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
      <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr] sm:items-start">
        <div>
          <Logo size={24} />
          <p className="mt-5 max-w-[44ch] text-[0.875rem] leading-relaxed text-[var(--muted)]">
            {t("footer.tag")}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-3 text-[0.875rem] text-[var(--muted)] sm:items-end">
          <a href="#cards" className="focus-ring hover:text-white">
            {t("nav.cards")}
          </a>
          <a href="#privacy" className="focus-ring hover:text-white">
            {t("nav.privacy")}
          </a>
          <a href="#faq" className="focus-ring hover:text-white">
            {t("nav.faq")}
          </a>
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

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-[var(--border)] pt-6 text-[0.75rem] text-white/35">
        <p className="max-w-[62ch]">{t("footer.legal")}</p>
        <p className="eyebrow text-white/55">{t("footer.powered")}</p>
      </div>
    </footer>
  );
}
