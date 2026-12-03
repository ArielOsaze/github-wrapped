"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWrapYears } from "@/components/useWrapYears";
import { useT } from "@/components/LocaleProvider";
import { nearestWrapYear } from "@/lib/years";
import { Loader } from "@/components/Loader";
import { Deck } from "@/components/deck/Deck";
import { GhClient } from "@/lib/wrapped/api";
import { harvest } from "@/lib/wrapped/harvest";
import { demoStats } from "@/lib/wrapped/demo";
import { errorKey } from "@/lib/wrapped/fail";
import type { HarvestProgress, WrappedStats } from "@/lib/wrapped/types";

type Phase =
  | { s: "loading"; year: number }
  | { s: "connect"; year: number }
  | { s: "ready"; stats: WrappedStats }
  | { s: "error"; key: string; year: number };

const subscribeLocation = (onStoreChange: () => void) => {
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
};
const readLocation = () => window.location.search;
const readNothing = () => "";

export function App() {
  const { t, L } = useT();
  const years = useWrapYears();
  // the query only exists in the browser, so the first paint keeps the prerendered shape
  const search = useSyncExternalStore(subscribeLocation, readLocation, readNothing);
  const urlRead = useSyncExternalStore(subscribeLocation, () => true, () => false);
  const p = new URLSearchParams(search);
  const year = nearestWrapYear(p.get("year"), years);
  const demo = p.get("demo") === "1";
  const [phase, setPhase] = useState<Phase>({ s: "loading", year });
  const [progress, setProgress] = useState<HarvestProgress | null>(null);
  const runId = useRef(0);

  const run = useCallback(
    async (target: number, asDemo: boolean, token: number) => {
      const alive = () => runId.current === token;
      setPhase({ s: "loading", year: target });
      setProgress(null);

      if (asDemo) {
        setPhase({ s: "ready", stats: demoStats(target) });
        return;
      }

      const session = await fetch("/api/auth/session", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => null) as { connected?: boolean } | null;
      if (!alive()) return;
      if (!session?.connected) {
        setPhase({ s: "connect", year: target });
        return;
      }

      try {
        const stats = await harvest({
          client: new GhClient(),
          year: target,
          onProgress: (p) => {
            if (alive()) setProgress(p);
          },
        });
        if (!alive()) return;
        if (!stats.repos.length) {
          setPhase({ s: "error", key: "errors.empty", year: target });
          return;
        }
        setPhase({ s: "ready", stats });
      } catch (err) {
        if (!alive()) return;
        setPhase({ s: "error", key: errorKey(err), year: target });
      }
    },
    [],
  );

  useEffect(() => {
    if (!urlRead) return;
    // the token invalidates a superseded run, and left cancelled keeps an
    // unmount from writing state
    const token = ++runId.current;
    let left = false;
    const raf = requestAnimationFrame(() => {
      if (!left) void run(year, demo, token);
    });
    return () => {
      left = true;
      cancelAnimationFrame(raf);
    };
  }, [urlRead, year, demo, run]);

  const start = useCallback(
    (target: number, asDemo: boolean) => {
      void run(target, asDemo, ++runId.current);
    },
    [run],
  );

  if (phase.s === "loading") {
    return <Loader progress={progress} year={phase.year} />;
  }

  const connectHref = `/api/auth/github/start?return=${encodeURIComponent(
    `/wrap?year=${phase.s === "connect" || phase.s === "error" ? phase.year : year}`,
  )}`;

  if (phase.s === "connect") {
    return (
      <Screen
        title={t("errors.notConnected")}
        body={t("hero.note")}
        actions={
          <>
            <a className="btn-primary" href={connectHref}>
              {t("errors.connect")}
            </a>
            <button type="button" className="btn-ghost" onClick={() => start(year, true)}>
              {t("errors.tryDemo")}
            </button>
          </>
        }
      />
    );
  }

  if (phase.s === "error") {
    const vars = phase.key === "errors.empty" ? { year: phase.year } : undefined;
    return (
      <Screen
        title={t(phase.key, vars)}
        body={L<string>("loading.tips")[0]}
        actions={
          <>
            <button type="button" className="btn-primary" onClick={() => start(phase.year, false)}>
              {t("loading.retry")}
            </button>
            <button type="button" className="btn-ghost" onClick={() => start(phase.year, true)}>
              {t("errors.tryDemo")}
            </button>
          </>
        }
      />
    );
  }

  return <Deck stats={phase.stats} />;
}

function Screen({
  title,
  body,
  actions,
}: {
  title: string;
  body: string;
  actions: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="display max-w-[18ch] text-[clamp(1.55rem,4.6vw,2.35rem)]">{title}</h1>
      <p className="max-w-[48ch] text-[0.9375rem] leading-relaxed text-[var(--muted)]">{body}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>
    </div>
  );
}
