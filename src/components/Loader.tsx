"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { useT } from "@/components/LocaleProvider";
import { Logo } from "@/components/brand/Logo";
import type { HarvestPhase, HarvestProgress } from "@/lib/wrapped/types";

const STEPS: Exclude<HarvestPhase, "idle" | "error">[] = [
  "identity",
  "repos",
  "commits",
  "detail",
  "social",
  "done",
];

export function Loader({
  progress,
  year,
}: {
  progress: HarvestProgress | null;
  year: number;
}) {
  const { t, L } = useT();
  const tips = L<string>("loading.tips");
  const [tip, setTip] = useState(0);

  useEffect(() => {
    if (tips.length < 2) return;
    const id = setInterval(() => setTip((i) => (i + 1) % tips.length), 4200);
    return () => clearInterval(id);
  }, [tips.length]);

  const active = progress?.phase ?? "identity";
  const cursor = STEPS.indexOf(active as (typeof STEPS)[number]);
  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-14">
      <Logo size={26} />
      <h1 className="display mt-9 text-center text-[clamp(1.6rem,4.6vw,2.4rem)]">
        {t("loading.title")}
        <span className="tnum block text-[0.62em] text-white/45">{year}</span>
      </h1>

      <div className="card mt-9 w-full max-w-md p-5 sm:p-6">
        <ol className="mono-list space-y-3.5">
          {STEPS.map((step, i) => {
            const state = cursor < 0 ? "pending" : i < cursor ? "done" : i === cursor ? "current" : "pending";
            return (
              <li key={step} className="flex items-center gap-3 text-[0.875rem]">
                <span
                  className="grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full"
                  style={{
                    background:
                      state === "done"
                        ? "#fff"
                        : state === "current"
                          ? "rgb(255 255 255 / 0.55)"
                          : "rgb(255 255 255 / 0.14)",
                  }}
                  aria-hidden="true"
                >
                  {state === "done" ? (
                    <svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="#0b0b10" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M2.4 6.2 4.6 8.4 9.6 3.4" />
                    </svg>
                  ) : null}
                </span>
                <span className={state === "pending" ? "text-white/40" : ""}>
                  {t(`loading.phases.${step}`)}
                </span>
                {state === "current" && progress?.current ? (
                  <span className="tnum ml-auto font-mono text-[0.72rem] text-white/50">
                    {progress.current}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-white/12">
          <motion.div
            className="h-full bg-white"
            animate={{ width: `${Math.max(4, pct)}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-4 text-[0.72rem] text-white/45">
          <span className="tnum font-mono">
            {progress?.requestsUsed ?? 0} {t("loading.calls")}
          </span>
          <Link href="/" className="focus-ring underline decoration-white/25 underline-offset-2">
            {t("loading.cancel")}
          </Link>
        </div>
      </div>

      <p className="mt-8 max-w-[42ch] text-center text-[0.8125rem] leading-relaxed text-white/40">
        {tips[tip % Math.max(1, tips.length)] ?? ""}
      </p>
    </div>
  );
}
