"use client";

import { useT } from "@/components/LocaleProvider";
import { compact, formatDay, nf } from "@/lib/i18n";
import {
  ContribField,
  CountUp,
  FieldLegend,
  HourDial,
  Pill,
  RepoFan,
  RatioBar,
  ShareBars,
  StatChips,
  WeekBars,
} from "./visuals";
import type { Slide } from "./slides";
import { Logo } from "@/components/brand/Logo";
import {
  Arc,
  Aurora,
  Glare,
  KineticWords,
  Land,
  Layer,
  Plumes,
  Rings,
  Scramble,
  Shards,
  Shockwave,
  SplitText,
  TrailLines,
} from "./fx";

const COPY: Record<Slide["kind"], string> = {
  intro: "intro",
  commits: "commits",
  language: "topLanguage",
  stack: "stack",
  repo: "topRepo",
  streak: "streak",
  hours: "hours",
  lines: "lines",
  shipping: "shipping",
  taste: "taste",
  born: "born",
  persona: "persona",
  summary: "summary",
};

/**
 * One beat of the deck. The card is a parallax stage: the light field travels
 * against the pointer, the headline and the hero value travel with it at their
 * own depth, so the beat reads as a set rather than a painted rectangle.
 */
export function StoryCard({
  slide,
  index,
  total,
  preview = false,
  frozen = false,
}: {
  slide: Slide;
  index: number;
  total: number;
  preview?: boolean;
  /** export frame: settled values only, nothing mid-flight */
  frozen?: boolean;
}) {
  const { t, locale, L } = useT();
  const c = (field: string, vars?: Record<string, string | number>) =>
    t(`deck.${COPY[slide.kind]}.${field}`, vars);
  const n = nf(locale);
  const num = (v: number) => n.format(v);
  const stillShot = preview || frozen;
  const big = (v: number) =>
    stillShot ? <span className="tnum">{num(v)}</span> : <CountUp value={v} format={num} className="tnum" />;
  const word = (text: string, delay = 0.26) =>
    stillShot ? <span>{text}</span> : <Scramble text={text} delay={delay} />;

  return (
    <article
      className="slide-stage grain relative flex aspect-9/16 w-full flex-col overflow-hidden rounded-3xl px-7 pt-7 pb-8 [container-type:inline-size] sm:px-9 sm:pt-8"
      style={{ ["--s-a" as string]: slide.a, ["--s-b" as string]: slide.b }}
    >
      <Aurora a={slide.a} b={slide.b} intensity={slide.kind === "persona" || slide.kind === "intro" ? 1.3 : 1} />
      <Glare />
      <div className="relative z-10 flex h-full flex-col">
        {slide.kind === "intro" || slide.kind === "summary" ? null : (
          <Layer d={4} className="flex items-start justify-between gap-4">
            <span className="eyebrow opacity-80">{c("eyebrow")}</span>
            <span className="tnum font-mono text-[0.68rem] opacity-55">
              {index}/{total}
            </span>
          </Layer>
        )}

        {slide.kind === "intro" && (
          <IntroBody slide={slide} stillShot={stillShot} c={c} />
        )}

        {slide.kind === "commits" && (
          <BigNumber
            pulse="shock"
            burst={[slide.a, "#fff", slide.b]}
            lead={c("line")}
            value={big(slide.value)}
            chars={num(slide.value).length}
            unit={c("unit")}
            sub={c("sub", { repos: slide.repos, year: slide.year })}
            footnote={
              slide.delta === null
                ? c("unknown")
                : slide.delta > 3
                  ? c("up", { pct: slide.delta })
                  : slide.delta < -3
                    ? c("down", { pct: Math.abs(slide.delta) })
                    : c("flat")
            }
            after={
              <Layer d={6}>
                <p className="mt-5 max-w-[36ch] text-[0.85rem] leading-relaxed opacity-70">
                  {c("perDay", { n: num(slide.perDay) })}
                </p>
              </Layer>
            }
            stillShot={stillShot}
          />
        )}

        {slide.kind === "language" && (
          <div className="flex h-full flex-col justify-center gap-8 text-center">
            <Layer d={5}>
              <p data-caption className="display mx-auto max-w-[22ch] text-[clamp(1.4rem,5.6cqw,1.95rem)] leading-[1.06] opacity-90">
                <SplitText text={c("line")} step={0.04} y={13} blur={8} />
              </p>
            </Layer>
            <Layer d={14}>
              {/* the name stays white: a language colour on its own background is unreadable */}
              <p data-caption className="display display-hero echo-type text-[clamp(2.3rem,11cqw,4.4rem)]">
                {word(slide.lang, 0.3)}
              </p>
              <span
                className="mx-auto mt-4 block h-[5px] w-[74px] rounded-full"
                style={{ background: slide.color }}
                aria-hidden="true"
              />
            </Layer>
            <Layer d={10} className="mx-auto">
              <Arc pct={slide.pct} color="#fff" size={150} stroke={12}>
                <span className="display tnum text-[1.75rem] leading-none">{slide.pct}%</span>
                <span className="eyebrow mt-1.5 block opacity-75">{c("arc")}</span>
              </Arc>
            </Layer>
            <Layer d={6}>
              <p className="mx-auto max-w-[32ch] text-[0.9rem] leading-relaxed opacity-85">
                {c("sub", { pct: slide.pct })}
              </p>
              {slide.second ? (
                <p className="mt-3 flex items-center justify-center gap-2.5 text-[0.78rem] opacity-70">
                  <span
                    className="h-[3px] w-8 shrink-0 rounded-full"
                    style={{ background: slide.second.color }}
                  />
                  {c("second", { lang: slide.second.lang, pct: slide.second.pct })}
                </p>
              ) : null}
            </Layer>
          </div>
        )}

        {slide.kind === "stack" && (
          <div className="flex h-full flex-col justify-center gap-9">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-center text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                {c("line")}
              </h2>
              <p className="mx-auto mt-3 max-w-[32ch] text-center text-[0.85rem] leading-relaxed opacity-75">
                {c("sub")}
              </p>
            </Layer>
            <Layer d={9}>
              <ShareBars items={slide.items} />
            </Layer>
          </div>
        )}

        {slide.kind === "repo" && (
          <div className="flex h-full flex-col justify-center gap-8">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[20ch] text-center text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                <SplitText text={c("line")} step={0.04} y={12} blur={7} />
              </h2>
            </Layer>
            <TrailLines />
            <Layer d={11}>
              <RepoFan items={slide.board} leader={c("noLang")} />
            </Layer>
            <Layer d={6}>
              <p className="mx-auto max-w-[34ch] text-center text-[0.92rem] leading-relaxed opacity-85">
                {c("sub", { n: num(slide.commits), repo: slide.full.split("/")[1] })}
              </p>
              <p className="mx-auto mt-3 max-w-[34ch] text-center text-[0.75rem] leading-relaxed opacity-55">
                {slide.fork ? t("deck.topRepo.fork") : t("deck.topRepo.detail")}
              </p>
            </Layer>
          </div>
        )}

        {slide.kind === "streak" && (
          <div className="flex h-full flex-col justify-center gap-7 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[24ch] text-[clamp(1.5rem,6.4cqw,2.2rem)] leading-[1.06]">
                {slide.streak >= 3
                  ? c("line", { n: slide.streak })
                  : c("short", { days: slide.days })}
              </h2>
            </Layer>
            <Layer d={12} className="mx-auto w-full">
              <ContribField
                weeks={slide.field}
                max={slide.maxDay}
                color={slide.a}
                still={stillShot}
              />
            </Layer>
            <Layer d={6} className="flex flex-col gap-4">
              <FieldLegend
                color={slide.a}
                labels={[c("legendLess"), c("legendMore")]}
              />
              <p className="mx-auto max-w-[34ch] text-[0.85rem] leading-relaxed opacity-75">
                {slide.streak > 0 && slide.start
                  ? c("sub", { date: formatDay(slide.start, locale) })
                  : c("none")}
              </p>
              <p className="text-[0.75rem] opacity-55">
                {c("month", { month: slide.months[slide.busiestMonth] })}
              </p>
            </Layer>
          </div>
        )}

        {slide.kind === "hours" && (
          <div className="flex h-full flex-col justify-center gap-7 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                {c("line", { hour: slide.peakLabel })}
              </h2>
              <p className="mx-auto mt-3 max-w-[32ch] text-[0.85rem] leading-relaxed opacity-75">
                {c("sub", { weekday: slide.weekdays[slide.weekday] })}
              </p>
            </Layer>
            <Layer d={12} className="mx-auto">
              <HourDial
                histogram={slide.histogram}
                peak={slide.peak}
                labels={L<string>("deck.hours.ticks")}
                center={slide.peakLabel}
                caption={c("dial")}
                maxWidth={252}
              />
            </Layer>
            <Layer d={7}>
              <WeekBars
                histogram={slide.weekdayHistogram}
                labels={slide.weekdays}
                caption={c("week")}
              />
            </Layer>
            <Layer d={4} className="flex flex-col items-center gap-2">
              <p className="max-w-[36ch] text-[0.72rem] leading-relaxed opacity-55">{c("note")}</p>
              {slide.partial ? (
                <Pill tone="outline">{t("deck.partial", { n: num(slide.sampled) })}</Pill>
              ) : null}
            </Layer>
          </div>
        )}

        {slide.kind === "lines" && (
          <div className="flex h-full flex-col items-center justify-center gap-7 text-center">
            {slide.add === null || slide.del === null ? (
              <p className="mx-auto max-w-[30ch] text-[1.05rem] leading-relaxed opacity-85">{c("unknown")}</p>
            ) : (
              <>
                <Layer d={10}>
                  <p className="display display-hero echo-type text-[clamp(2.3rem,10cqw,3.9rem)] leading-[0.86]">
                    +{compact(slide.add, locale)}
                  </p>
                  <p className="display mt-2 text-[clamp(1.5rem,6cqw,2.3rem)] leading-[1] opacity-55">
                    &minus;{compact(slide.del, locale)}
                  </p>
                </Layer>
                <Layer d={6}>
                  <RatioBar
                    a={slide.add}
                    b={slide.del}
                    labelA={c("ratioAdd")}
                    labelB={c("ratioDel")}
                    colorA={slide.a}
                    delay={0.62}
                  />
                </Layer>
                <p data-caption className="mx-auto max-w-[32ch] text-[0.9rem] leading-relaxed opacity-80">
                  {slide.cleaner
                    ? c("cleaner")
                    : c("sub", { net: compact(slide.add - slide.del, locale) })}
                </p>
              </>
            )}
          </div>
        )}

        {slide.kind === "shipping" && (
          <BigNumber
            pulse="shock"
            lead={slide.opened > 0 ? c("line", { opened: num(slide.opened) }) : c("quiet")}
            value={big(slide.opened)}
            unit={c("unit")}
            sub={c("sub", {
              merged: num(slide.merged),
              issues: num(slide.issues),
              reviews: num(slide.reviews),
            })}
            after={
              <StatChips
                items={[
                  { value: num(slide.merged), label: c("chipMerged") },
                  { value: `${slide.mergeRate}%`, label: c("arc") },
                  { value: num(slide.reviews), label: c("chipReviews") },
                ]}
              />
            }
            stillShot={stillShot}
          />
        )}

        {slide.kind === "taste" && (
          <BigNumber
            pulse="rings"
            burst={[slide.a, "#fff"]}
            lead={c("line")}
            value={slide.given > 0 ? big(slide.given) : <span>{c("none")}</span>}
            unit={slide.given > 0 ? c("unit") : undefined}
            sub={c("sub", { earned: num(slide.earned) })}
            footnote={slide.top ? c("loud", { repo: slide.top.full }) : undefined}
            stillShot={stillShot}
          />
        )}

        {slide.kind === "born" && (
          <BigNumber
            pulse="plume"
            lead={slide.created > 0 ? c("line", { n: num(slide.created) }) : c("none")}
            value={big(slide.created)}
            unit={c("unit")}
            sub={c("sub", { year: slide.year, kept: slide.kept })}
            after={
              slide.kept > 0 && slide.kept < slide.created ? (
                <RatioBar
                  a={slide.kept}
                  b={Math.max(0, slide.created - slide.kept)}
                  labelA={c("ratioKept")}
                  labelB={c("ratioRest")}
                  delay={0.66}
                />
              ) : null
            }
            stillShot={stillShot}
          />
        )}

        {slide.kind === "persona" && (
          <div className="flex h-full flex-col items-center justify-center gap-7 text-center">
            <Layer d={4}>
              <span data-caption data-final={c("line")} className="eyebrow opacity-70">
                {c("line")}
              </span>
            </Layer>
            <Layer d={13}>
              <h2
                data-caption
                data-final={slide.name}
                className="display display-hero echo-type mx-auto max-w-[16ch] text-[clamp(2.15rem,9.4cqw,3.6rem)]"
              >
                <KineticWords text={slide.name} delay={0.2} step={0.09} />
              </h2>
            </Layer>
            <Layer d={7}>
              <p className="mx-auto max-w-[30ch] text-[1rem] leading-[1.5]">
                <SplitText text={slide.blurb} delay={0.62} step={0.028} y={12} blur={7} />
              </p>
              <p className="mx-auto mt-4 max-w-[36ch] text-[0.85rem] leading-relaxed opacity-75">
                {slide.why}
              </p>
            </Layer>
            <Layer d={18} className="pointer-events-none absolute inset-0">
              <Shards colors={[slide.a, "#fff", slide.b]} count={15} delay={0.55} reach={1.15} />
            </Layer>
            {slide.runnerUp ? (
              <Layer d={5}>
                <Pill tone="outline">{t("deck.persona.runnerUp", { persona: slide.runnerUp })}</Pill>
              </Layer>
            ) : null}
          </div>
        )}

        {slide.kind === "summary" && <SummaryBody slide={slide} />}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ bodies */

function IntroBody({
  slide,
  c,
  stillShot,
}: {
  slide: Extract<Slide, { kind: "intro" }>;
  c: (field: string, vars?: Record<string, string | number>) => string;
  stillShot: boolean;
}) {
  const title = slide.name ? c("title", { name: slide.name }) : c("titleNoName");
  return (
    <div className="flex h-full flex-col justify-center gap-7">
      <Layer d={11}>
        <Logo size={30} word={false} spin={!stillShot} />
      </Layer>
      <Layer d={6}>
        <span className="eyebrow block opacity-70">{c("eyebrow", { year: slide.year })}</span>
        <h2
          data-caption
          data-final={title}
          className="display display-hero mt-4 text-[clamp(2rem,7.6cqw,2.9rem)]"
        >
          {stillShot ? title : <KineticWords text={title} delay={0.14} step={0.07} />}
        </h2>
        <p className="mt-4 text-[0.95rem] leading-relaxed opacity-80">
          {c("sub", { repos: slide.repos, days: slide.days })}
        </p>
      </Layer>
      <Layer d={20} className="pointer-events-none absolute inset-0">
        <Shards colors={[slide.a, "#fff", slide.b]} count={13} delay={0.45} reach={1.05} />
      </Layer>
    </div>
  );
}

/* ------------------------------------------------------------- hero number */

const HERO_SIZES = [
  [5, "text-[clamp(2.7rem,18cqw,6.4rem)]"],
  [8, "text-[clamp(2.4rem,15cqw,5.4rem)]"],
] as const;

/** the display token is one unbreakable word, so the size has to follow its length */
function heroSize(chars: number) {
  for (const [max, cls] of HERO_SIZES) if (chars <= max) return cls;
  return "text-[clamp(2rem,11cqw,4.1rem)]";
}

function BigNumber({
  lead,
  value,
  unit,
  sub,
  footnote,
  swatch,
  chars = 5,
  pulse,
  burst,
  after,
  stillShot = false,
}: {
  lead: string;
  value: React.ReactNode;
  chars?: number;
  unit?: string;
  sub?: string;
  footnote?: string;
  swatch?: string;
  pulse?: "shock" | "rings" | "plume";
  burst?: string[];
  after?: React.ReactNode;
  stillShot?: boolean;
}) {
  const token = typeof value === "string" ? <span>{value}</span> : value;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
      <Layer d={5}>
        <p data-caption data-final={lead} className="display mx-auto max-w-[24ch] text-[clamp(1.4rem,5.8cqw,2rem)] leading-[1.08] opacity-90">
          <SplitText text={lead} step={0.04} y={13} blur={8} />
        </p>
      </Layer>
      <Layer d={9} className="relative flex flex-col items-center">
        {pulse === "shock" ? (
          <Shockwave color={swatch ?? "rgb(255 255 255 / 0.85)"} size={300} delay={0.34} />
        ) : null}
        {pulse === "rings" ? <Rings color={swatch ?? "#fff"} /> : null}
        {pulse === "plume" ? <Plumes tone={swatch ?? "#fff"} /> : null}
        {burst && !stillShot ? (
          <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
            <Shards colors={burst} count={13} delay={0.34} reach={0.95} />
          </span>
        ) : null}
        <Land delay={0.16}>
          <span
            className={`display display-hero echo-type ${heroSize(chars)}`}
            style={
              swatch
                ? { color: swatch, textShadow: "0 2px 26px rgb(0 0 0 / 0.28)" }
                : undefined
            }
          >
            {token}
          </span>
        </Land>
        {unit ? (
          <span className="display mt-3 text-[clamp(1rem,4.2cqw,1.4rem)] opacity-60">{unit}</span>
        ) : null}
      </Layer>
      {sub ? (
        <p className="max-w-[34ch] text-[0.95rem] leading-relaxed opacity-80">{sub}</p>
      ) : null}
      {footnote ? (
        <p className="max-w-[34ch] text-[0.8rem] leading-relaxed opacity-60">{footnote}</p>
      ) : null}
      {after ? <div className="w-full">{after}</div> : null}
    </div>
  );
}

function SummaryBody({ slide }: { slide: Extract<Slide, { kind: "summary" }> }) {
  const { t, locale } = useT();
  const n = nf(locale);
  const c = (field: string, vars?: Record<string, string | number>) =>
    t(`deck.summary.${field}`, vars);
  const stats: [string, string][] = [
    [c("statCommits"), n.format(slide.commits)],
    [c("statRepos"), String(slide.repos)],
    [c("statDays"), String(slide.days)],
    [c("statStreak"), String(slide.streak)],
    [c("statLang"), slide.language ?? "—"],
    [c("statPersona"), slide.persona],
  ];

  return (
    <div className="mt-6 flex h-full flex-col">
      <span className="eyebrow opacity-70">{c("eyebrow")}</span>
      <Layer d={6}>
        <div className="mt-4 flex items-center gap-3.5">
          {/* plain img on purpose: next/image rewrites the src, which html-to-image cannot re-fetch cross-origin */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.avatar}
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-full bg-white/15 object-cover ring-1 ring-white/25"
          />
          <div className="min-w-0">
            <h2 data-caption className="display display-hero line-clamp-2 text-[clamp(1.5rem,6.2cqw,2.15rem)] [overflow-wrap:break-word]">
              {c("title", { name: slide.name, year: slide.year })}
            </h2>
            <p className="mt-1 font-mono text-[0.8rem] opacity-70">@{slide.login}</p>
          </div>
        </div>
      </Layer>
      <p className="mt-5 text-[0.85rem] leading-relaxed opacity-70">{c("sub")}</p>
      <Layer d={10} className="mt-auto">
        <span className="rule" />
        <dl className="grid grid-cols-2 gap-x-5 gap-y-6 pt-7">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[0.68rem] tracking-[0.12em] uppercase opacity-60">{label}</dt>
              <dd className="display tnum mt-1.5 line-clamp-2 text-[clamp(1.3rem,5.4cqw,1.7rem)] leading-[1.05] [overflow-wrap:break-word]">{value}</dd>
            </div>
          ))}
        </dl>
      </Layer>
      <p className="mt-auto flex items-center gap-2 pt-7 text-[0.7rem] opacity-55">
        <Logo size={15} word={false} spin={false} />
        {c("caption")}
      </p>
    </div>
  );
}
