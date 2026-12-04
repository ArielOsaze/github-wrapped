"use client";

import { useT } from "@/components/LocaleProvider";
import { compact, formatDay, nf } from "@/lib/i18n";
import { hourLabel } from "@/lib/wrapped/activity";
import {
  Balance,
  ContribField,
  CountUp,
  Doorway,
  FieldLegend,
  HourDial,
  NightSky,
  PeerList,
  Pill,
  RepoFan,
  RatioBar,
  ShareBars,
  StatChips,
  WeekBars,
  YearRibbon,
  YearTicks,
} from "./visuals";
import type { Slide } from "./slides";
import { Logo } from "@/components/brand/Logo";
import { Mark } from "@/components/brand/Mark";
import {
  Arc,
  Aurora,
  Glare,
  KineticWords,
  Land,
  Layer,
  Plumes,
  Rings,
  Shockwave,
  SplitText,
} from "./fx";

const COPY: Record<Slide["kind"], string> = {
  intro: "intro",
  commits: "commits",
  language: "topLanguage",
  stack: "stack",
  repo: "topRepo",
  home: "home",
  streak: "streak",
  hours: "hours",
  night: "night",
  lines: "lines",
  shipping: "shipping",
  peers: "peers",
  taste: "taste",
  born: "born",
  age: "age",
  persona: "persona",
  summary: "summary",
};

/** the dictionary field naming how a coworker crossed your path */
const VIA = {
  pr: "viaPr",
  issue: "viaIssue",
  review: "viaReview",
  repo: "viaRepo",
} as const;

const AGE_SPAN = {
  commit: "ticksCommit",
  repo: "ticksRepo",
} as const;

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
  handle,
  year,
}: {
  slide: Slide;
  index: number;
  total: number;
  preview?: boolean;
  /** export frame: settled values only, nothing mid-flight */
  frozen?: boolean;
  /** whose year this is, for the pill the acuan puts at the head of a card */
  handle?: string;
  year?: number;
}) {
  const { t, locale, L } = useT();
  const c = (field: string, vars?: Record<string, string | number>) =>
    t(`deck.${COPY[slide.kind]}.${field}`, vars);
  const n = nf(locale);
  const num = (v: number) => n.format(v);
  const stillShot = preview || frozen;
  const big = (v: number) =>
    stillShot ? <span className="tnum">{num(v)}</span> : <CountUp value={v} format={num} className="tnum" />;

  return (
    <article
      className="slide-stage grain relative flex aspect-9/16 w-full flex-col overflow-hidden rounded-3xl px-7 pt-7 pb-8 [container-type:inline-size] sm:px-9 sm:pt-8"
      style={{ ["--s-a" as string]: slide.a, ["--s-b" as string]: slide.b }}
    >
      <Aurora
        a={slide.a}
        b={slide.b}
        variant="both"
        intensity={slide.kind === "persona" || slide.kind === "intro" ? 1.3 : 1.08}
      />
      <Glare />
      {/* the specular rides under the text layer on purpose: a highlight that
          passes over the numbers makes them harder to read than it is worth */}
      {stillShot ? null : (
        <>
          <span className="sheen pointer-events-none absolute inset-0" aria-hidden="true" />
          {/* the same light, shown on the border: the card gets a side facing the
              cursor, which is what makes it read as an object in a room rather
              than a gradient with text on it */}
          <span className="rim pointer-events-none absolute inset-0" aria-hidden="true" />
        </>
      )}
      <div className="relative z-10 flex h-full flex-col">
        {/* every beat carries whose year it is, in plain type. a "KARTU TIGA
            3/17" slug is a dashboard tell, and the progress bar already
            carries the position */}
        {slide.kind === "intro" || slide.kind === "summary" ? null : (
          <Layer d={4} className="flex justify-center">
            <span className="inline-flex items-center gap-2.5">
              <Mark size={14} />
              <span className="font-mono text-[0.72rem] leading-none tracking-tight opacity-85">
                {handle ? `@${handle}` : `${index} / ${total}`}
              </span>
              {year ? (
                <>
                  <span className="h-3 w-px bg-white/22" aria-hidden="true" />
                  <span className="tnum font-mono text-[0.72rem] leading-none opacity-55">
                    {year}
                  </span>
                </>
              ) : null}
            </span>
          </Layer>
        )}

        {slide.kind === "intro" && (
          <IntroBody slide={slide} stillShot={stillShot} c={c} />
        )}

        {slide.kind === "commits" && (
          <BigNumber
            pulse="shock"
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
          />
        )}

        {slide.kind === "language" && (
          /* lead line, hero, one object, one footnote. Spreading four blocks
             evenly across a 9:16 card is what left the gaps the acuan never
             has, and the ring already says the percentage the sub line
             repeated */
          <div className="flex h-full flex-col justify-center gap-9 text-center">
            <Layer d={5}>
              <p data-caption className="lead mx-auto max-w-[24ch]">
                <SplitText text={c("line")} step={0.04} y={13} />
              </p>
            </Layer>
            <Layer d={14}>
              {/* the name stays white: a language colour on its own background is unreadable */}
              <p data-caption data-final={slide.lang} className={`display display-hero echo-type ${langSize(slide.lang)}`}>
                <Land delay={0.26}>{slide.lang}</Land>
              </p>
              <span
                className="mx-auto mt-4 block h-[5px] w-[74px] rounded-full"
                style={{ background: slide.color }}
                aria-hidden="true"
              />
            </Layer>
            <Layer d={10} className="mx-auto">
              <Arc pct={slide.pct} color="#fff" size={168} stroke={13}>
                <span className="display tnum text-[1.95rem] leading-none">{slide.pct}%</span>
                <span className="eyebrow mt-1.5 block opacity-75">{c("arc")}</span>
              </Arc>
            </Layer>
            {slide.second ? (
              <Layer d={6}>
                <p className="mx-auto flex items-center justify-center gap-2.5 text-[0.82rem] opacity-75">
                  <span
                    className="h-[3px] w-8 shrink-0 rounded-full"
                    style={{ background: slide.second.color }}
                  />
                  {c("second", { lang: slide.second.lang, pct: slide.second.pct })}
                </p>
              </Layer>
            ) : null}
          </div>
        )}

        {slide.kind === "stack" && (
          <div className="flex h-full flex-col justify-center gap-10">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-center text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                {c("line")}
              </h2>
              <p className="lead mx-auto mt-3 max-w-[32ch] text-center opacity-80">
                {c("sub")}
              </p>
            </Layer>
            <Layer d={9}>
              <ShareBars items={slide.items} />
            </Layer>
          </div>
        )}

        {slide.kind === "repo" && (
          /* headline, board and reading lines are one thought: a centred stack
             with small gaps. Spreading them over the card left a void between
             the podium and its own caption */
          <div className="flex h-full flex-col justify-center gap-7">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[20ch] text-center text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                <SplitText text={c("line")} step={0.04} y={12} />
              </h2>
            </Layer>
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

        {slide.kind === "home" && (
          /* the doors carry the ratio, the type carries the name: a beat about a
             second repository has to make the repository legible, not only its
             share, so the disc sizes do the comparing and the sentence below
             keeps the proof */
          <div className="flex h-full flex-col justify-center gap-7 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                <SplitText text={c("line")} step={0.04} y={12} />
              </h2>
            </Layer>
            <Layer d={12} className="mx-auto w-full">
              <Doorway
                first={slide.first}
                second={slide.commits}
                labelFirst={c("first")}
                labelSecond={c("second")}
                color={slide.color}
              />
            </Layer>
            <Layer d={7}>
              <p
                data-caption
                data-final={slide.full.split("/").slice(1).join("/")}
                className="mx-auto max-w-[26ch] font-mono text-[clamp(1.05rem,4.7cqw,1.45rem)] leading-tight tracking-tight"
              >
                <Land delay={0.2}>{slide.full.split("/").slice(1).join("/")}</Land>
              </p>
              <p className="mx-auto mt-2 max-w-[32ch] text-[0.78rem] leading-relaxed opacity-60">
                {slide.desc || c("noDesc")}
              </p>
              <p className="mx-auto mt-3 max-w-[33ch] text-[0.86rem] leading-relaxed opacity-85">
                {c("sub", { pct: Math.round(slide.share * 100) })}
              </p>
              <p className="mx-auto mt-2 max-w-[34ch] text-[0.74rem] leading-relaxed opacity-55">
                {c("detail", { n: num(slide.commits), first: num(slide.first) })}
                {slide.language ? ` ${c("lang", { lang: slide.language })}` : ""}
              </p>
            </Layer>
          </div>
        )}

        {slide.kind === "streak" && (
          <div className="flex h-full flex-col justify-center gap-9 text-center">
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
                monthTicks={[0, 3, 6, 9].map((m) => ({
                  /* the field is ~53 columns for 12 months, so a month is 4.3
                     weeks — m*13 runs past the end and the label disappears */
                  index: Math.round((m * 52) / 12),
                  label: slide.months[m].slice(0, 3),
                }))}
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
          /* the dial is the object of this beat, but at 252px it plus the week
             rhythm and the note ran past the bottom of a 9:16 card */
          <div className="flex h-full flex-col justify-center gap-6 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                {c("line", { hour: slide.peakLabel })}
              </h2>
              <p className="mx-auto mt-3 max-w-[32ch] text-[0.85rem] leading-relaxed opacity-75">
                {c("sub", { weekday: slide.weekdayName })}
              </p>
            </Layer>
            <Layer d={12} className="mx-auto">
              <HourDial
                histogram={slide.histogram}
                peak={slide.peak}
                labels={L<string>("deck.hours.ticks")}
                center={slide.peakLabel}
                caption={c("dial")}
                maxWidth="min(206px, 58cqw)"
                still={stillShot}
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

        {slide.kind === "night" && (
          /* the hours beat owns the clock, so this one gets a sky: the moon parks
             on the arc at the latest hour the timestamps can prove, and the three
             tiles below say how much of the year that habit cost */
          <div className="flex h-full flex-col justify-center gap-7 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[24ch] text-[clamp(1.45rem,5.9cqw,2rem)] leading-[1.06]">
                {slide.share >= 0.12
                  ? c("line", { pct: Math.round(slide.share * 100) })
                  : c("soft", { pct: Math.round(slide.share * 100) })}
              </h2>
            </Layer>
            <Layer d={12} className="mx-auto w-full">
              <NightSky
                lateHour={slide.lateHour}
                center={
                  slide.lateHour === null
                    ? num(slide.nights)
                    : hourLabel(slide.lateHour, locale)
                }
                caption={slide.lateHour === null ? c("chipNights") : c("arc")}
                ticks={L<string>("deck.night.ticks")}
                still={stillShot}
              />
            </Layer>
            <Layer d={7}>
              <StatChips
                items={[
                  { value: num(slide.deep), label: c("chipDeep") },
                  { value: num(slide.nights), label: c("chipNights") },
                  { value: num(slide.run), label: c("chipRun") },
                ]}
                delay={0.6}
              />
            </Layer>
            <Layer d={4} className="flex flex-col items-center gap-2">
              <p className="mx-auto max-w-[34ch] text-[0.85rem] leading-relaxed opacity-75">
                {slide.run >= 2 && slide.runStart
                  ? c("run", { run: slide.run, date: formatDay(slide.runStart, locale) })
                  : c("solo")}
              </p>
              {slide.lateHour !== null ? (
                <p className="mx-auto max-w-[34ch] text-[0.74rem] leading-relaxed opacity-55">
                  {c("late", { hour: hourLabel(slide.lateHour, locale) })}
                </p>
              ) : null}
              {slide.partial ? (
                <p className="mx-auto max-w-[36ch] text-[0.72rem] leading-relaxed opacity-45">
                  {c("note")}
                </p>
              ) : null}
            </Layer>
          </div>
        )}

        {slide.kind === "lines" && (
          <div className="flex h-full flex-col items-center justify-center gap-8 text-center">
            {slide.add === null || slide.del === null ? (
              <p className="mx-auto max-w-[30ch] text-[1.05rem] leading-relaxed opacity-85">{c("unknown")}</p>
            ) : (
              <>
                <Layer d={5}>
                  <h2 data-caption className="display mx-auto max-w-[20ch] text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                    {c("line")}
                  </h2>
                </Layer>
                {/* both numbers stay on the card at once: the beat is the pair, and
                    one of them alone is just another total */}
                <Layer d={10} className="flex w-full items-end justify-center gap-7">
                  <p className="display display-hero echo-type text-[clamp(2.1rem,9.4cqw,3.6rem)] leading-[0.86]">
                    +{compact(slide.add, locale)}
                  </p>
                  <p className="display text-[clamp(1.45rem,6.2cqw,2.3rem)] leading-[1] opacity-50">
                    &minus;{compact(slide.del, locale)}
                  </p>
                </Layer>
                <Layer d={6} className="w-full">
                  <Balance
                    add={slide.add}
                    del={slide.del}
                    labelA={c("ratioAdd")}
                    labelB={c("ratioDel")}
                    net={c("net", { n: compact(Math.abs(slide.add - slide.del), locale) })}
                    delay={0.6}
                  />
                </Layer>
                <p data-caption className="mx-auto max-w-[32ch] text-[0.9rem] leading-relaxed opacity-80">
                  {slide.cleaner
                    ? c("cleaner")
                    : Math.abs(slide.add - slide.del) <= 0.08 * Math.max(slide.add, slide.del)
                      ? c("equal")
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
          />
        )}

        {slide.kind === "peers" && (
          /* names, not a count of pull requests: the shipping beat already took
             the volume. The window is disclosed in the last line because the
             event feed is not a year of colleagues, and pretending it is would
             be the kind of number this deck keeps refusing to invent */
          <div className="flex h-full flex-col justify-center gap-8 text-center">
            <Layer d={5}>
              <h2 data-caption className="display mx-auto max-w-[22ch] text-[clamp(1.5rem,6cqw,2.1rem)] leading-[1.06]">
                <SplitText text={c("line")} step={0.04} y={12} />
              </h2>
              <p className="mx-auto mt-3 max-w-[32ch] text-[0.85rem] leading-relaxed opacity-75">
                {c("sub", { n: slide.people.length })}
              </p>
            </Layer>
            <Layer d={11} className="mx-auto w-full">
              <PeerList people={slide.people} viaLabel={(v) => c(VIA[v])} />
            </Layer>
            <Layer d={4}>
              <p className="mx-auto max-w-[38ch] text-[0.72rem] leading-relaxed opacity-50">
                {c("note")}
              </p>
            </Layer>
          </div>
        )}

        {slide.kind === "taste" && (
          <BigNumber
            pulse="rings"
            lead={c("line")}
            value={slide.given > 0 ? big(slide.given) : <span>{c("none")}</span>}
            unit={slide.given > 0 ? c("unit") : undefined}
            sub={c("sub", { earned: num(slide.earned) })}
            footnote={slide.top ? c("loud", { repo: slide.top.full }) : undefined}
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
          />
        )}

        {slide.kind === "age" && (
          /* an age borrowed from a comparison needs its receipts next to it: the
             volume that produced the reading, then the trail beneath it as where
             the work started, never as how good it is — two thousand commits in a
             half-year outnumbers a quiet decade and means something different */
          <BigNumber
            pulse="plume"
            lead={c("line")}
            value={big(slide.levelAge)}
            chars={String(slide.levelAge).length}
            unit={c("unit")}
            sub={c("stage", { stage: slide.stage })}
            footnote={c("note", {
              commits: num(slide.commits),
              repos: num(slide.repos),
              extra:
                slide.reviews > 0 || slide.merged > 0
                  ? c("noteExtra", { reviews: num(slide.reviews), merged: num(slide.merged) })
                  : "",
            })}
            after={
              <YearTicks
                years={slide.ticks}
                caption={
                  `${c(AGE_SPAN[slide.source], { n: num(slide.days), label: slide.joinedLabel })}` +
                  /* years the trail skipped are years the strip does not show, so
                     the card says so rather than looking like it miscounted */
                  (slide.quiet > 0
                    ? ` — ${c("quiet", { quiet: slide.quiet })}`
                    : "") +
                  `, ${t("deck.age.until", { year: slide.ticks[slide.ticks.length - 1] })}.`
                }
              />
            }
          />
        )}

        {slide.kind === "persona" && (
          <div className="flex h-full flex-col items-center justify-center gap-8 text-center">
            <Layer d={4}>
              <span data-caption data-final={c("line")} className="lead block">
                {c("line")}
              </span>
            </Layer>
            <Layer d={13}>
              <h2
                data-caption
                data-final={slide.name}
                className="display display-hero echo-type mx-auto max-w-[16ch] text-[clamp(2.3rem,11cqw,3.9rem)]"
              >
                <KineticWords text={slide.name} delay={0.2} step={0.09} />
              </h2>
            </Layer>
            <Layer d={7}>
              <p className="mx-auto max-w-[30ch] text-[1rem] leading-[1.5]">
                <SplitText text={slide.blurb} delay={0.62} step={0.028} y={12} />
              </p>
              <p className="lead mx-auto mt-4 max-w-[36ch] text-[0.85rem] opacity-75">
                {slide.why}
              </p>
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
    /* a title card, not a stat card: the lockup, the edition and the
       announcement sit centred in the frame and the headline is sized like the
       cover of something. Held to the bottom third it read as the last beat of
       the deck rather than the first, and the empty sky above it looked like
       copy that ran out. One ring burst opens the story, then the words land */
    <div className="flex h-full flex-col justify-center gap-10 text-center">
      {!stillShot ? <Shockwave color="rgb(255 255 255 / 0.5)" size={430} delay={0.18} /> : null}
      <Layer d={3} className="flex justify-center">
        <Logo size={26} spin={!stillShot} />
      </Layer>
      <Layer d={7}>
        <span className="eyebrow block opacity-70">{c("eyebrow", { year: slide.year })}</span>
        <h2
          data-caption
          data-final={title}
          className="display display-hero mt-5 text-[clamp(2.5rem,12.6cqw,4.2rem)] leading-[1.03]"
        >
          {stillShot ? title : <KineticWords text={title} delay={0.16} step={0.075} />}
        </h2>
        <p className="mx-auto mt-6 max-w-[24ch] text-[1.05rem] leading-relaxed opacity-80">
          {c("sub", { repos: slide.repos, days: slide.days })}
        </p>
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

/** a language name is the same problem: "TypeScript" at the number size runs out
    of the card. The preferred stop has to land near 42px at the 360px card the
    deck is built for — a clamp that only ever hits its floor is how the hero
    ended up smaller than the sentence above it */
const langSize = (name: string) =>
  name.length >= 10
    ? "text-[clamp(2.05rem,11.5cqw,3.4rem)]"
    : "text-[clamp(2.5rem,14cqw,4.4rem)]";

function BigNumber({
  lead,
  value,
  unit,
  sub,
  footnote,
  swatch,
  chars = 5,
  pulse,
  after,
}: {
  lead: string;
  value: React.ReactNode;
  chars?: number;
  unit?: string;
  sub?: string;
  footnote?: string;
  swatch?: string;
  pulse?: "shock" | "rings" | "plume";
  after?: React.ReactNode;
}) {
  const token = typeof value === "string" ? <span>{value}</span> : value;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 text-center">
      <Layer d={5}>
        <p data-caption data-final={lead} className="display mx-auto max-w-[24ch] text-[clamp(1.4rem,5.8cqw,2rem)] leading-[1.08] opacity-90">
          <SplitText text={lead} step={0.04} y={13} />
        </p>
      </Layer>
      <Layer d={9} className="relative flex flex-col items-center">
        {pulse === "shock" ? (
          <Shockwave color={swatch ?? "rgb(255 255 255 / 0.85)"} size={300} delay={0.34} />
        ) : null}
        {pulse === "rings" ? <Rings color={swatch ?? "#fff"} /> : null}
        {pulse === "plume" ? <Plumes tone={swatch ?? "#fff"} /> : null}
        <Land delay={0.16}>
          <span
            data-caption
            className={`display display-hero echo-type hero-tilt ${heroSize(chars)}`}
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
          <span data-caption className="display mt-3 text-[clamp(1rem,4.2cqw,1.4rem)] opacity-60">{unit}</span>
        ) : null}
      </Layer>
      {sub || footnote ? (
        /* the two supporting lines belong together — evenly spreading them turns
           one thought into two orphans */
        <div className="flex flex-col items-center gap-2.5">
          {sub ? <p className="max-w-[34ch] text-[0.95rem] leading-relaxed opacity-80">{sub}</p> : null}
          {footnote ? (
            <p className="max-w-[34ch] text-[0.8rem] leading-relaxed opacity-60">{footnote}</p>
          ) : null}
        </div>
      ) : null}
      {after ? <div className="w-full">{after}</div> : null}
    </div>
  );
}

/** the year's twelve months, warm to cool, so the ribbon reads as one spectrum */
const RIBBON_HUES = [
  "#ff4d5e",
  "#ff8a3d",
  "#ffd23d",
  "#8be36b",
  "#35e0b0",
  "#3ad4f2",
  "#4f9bff",
  "#7b7bff",
  "#b56bff",
  "#ef5fd0",
  "#ff6b9a",
  "#ff9db8",
];

/** four neon chips, black type: the recap reads as a sticker sheet, not a table */
const CHIP_HUES = ["#1df176", "#00e0ff", "#ffe93d", "#ff5ea8"];

function SummaryBody({ slide }: { slide: Extract<Slide, { kind: "summary" }> }) {
  const { t, locale } = useT();
  const n = nf(locale);
  const c = (field: string, vars?: Record<string, string | number>) =>
    t(`deck.summary.${field}`, vars);
  const chips = [
    `${n.format(slide.days)} ${c("statDays")}`,
    `${slide.repos} ${c("statRepos")}`,
    `${slide.streak} ${c("statStreak")}`,
    slide.language ? `${slide.language} ${slide.langPct}%` : "—",
  ];

  return (
    <div className="mt-6 flex h-full flex-col">
      {/* the card that gets posted says one thing loudly, then lets the colour do
          the rest: the total, the shape of the year, four chips, and who the year
          made you */}
      <Layer d={5}>
        <span className="eyebrow opacity-80">{c("eyebrow")}</span>
        <div className="mt-3.5 flex items-center gap-3.5">
          {/* plain img on purpose: next/image rewrites the src, which html-to-image cannot re-fetch cross-origin */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.avatar}
            alt=""
            width={52}
            height={52}
            className="h-13 w-13 shrink-0 rounded-full bg-white/20 object-cover ring-2 ring-white/60"
          />
          <div className="min-w-0">
            <h2 data-caption className="display display-hero line-clamp-2 text-[clamp(1.4rem,5.9cqw,2rem)] leading-[1.12] [overflow-wrap:break-word]">
              {c("title", { name: slide.name, year: slide.year })}
            </h2>
            <p className="mt-1 font-mono text-[0.78rem] opacity-75">@{slide.login}</p>
          </div>
        </div>
      </Layer>

      <Layer d={8} className="relative mt-7">
        <span className="rule" />
        {/* one ring, timed to the number: the finale earns a hit, not a shimmer */}
        <div className="relative">
          <Shockwave color="#fff" size={300} delay={0.5} />
          <p
            data-caption
            className="display tnum relative mt-5 text-[clamp(3.4rem,17cqw,5.4rem)] leading-[0.88]"
            style={{ textShadow: "0 0 44px rgb(255 255 255 / 0.35)" }}
          >
            {n.format(slide.commits)}
          </p>
        </div>
        <p className="mt-3 text-[0.9rem] leading-snug opacity-85">
          {c("headline", { days: slide.days })}
        </p>
      </Layer>

      <Layer d={11} className="mt-7">
        <YearRibbon
          counts={slide.monthCounts}
          names={slide.monthNames}
          peak={slide.peakMonth}
          hues={RIBBON_HUES}
          caption={c("shape")}
        />
      </Layer>

      <Layer d={14} className="mt-7 grid grid-cols-2 gap-x-2.5 gap-y-2.5 justify-items-start">
        {chips.map((chip, i) => (
          <span
            key={chip}
            className="inline-flex items-center rounded-full px-3 py-1.5 text-[0.72rem] font-semibold leading-none whitespace-nowrap"
            style={{ background: CHIP_HUES[i % CHIP_HUES.length], color: "#07110c" }}
          >
            {chip}
          </span>
        ))}
      </Layer>

      <Layer d={17} className="mt-auto pt-6">
        <p className="display text-[clamp(1.25rem,5.4cqw,1.75rem)] leading-[1.12]">
          {c("closing", { persona: slide.persona })}
        </p>
      </Layer>

      <p className="flex items-center gap-2 pt-5 text-[0.68rem] opacity-60">
        <Logo size={15} word={false} spin={false} />
        {c("caption")}
      </p>
    </div>
  );
}
