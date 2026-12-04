"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWrapYears } from "@/components/useWrapYears";
import { useT } from "@/components/LocaleProvider";
import { nearestWrapYear } from "@/lib/years";
import { Loader } from "@/components/Loader";
import { Deck } from "@/components/deck/Deck";
import { GhClient, parseHandle } from "@/lib/wrapped/api";
import { harvest } from "@/lib/wrapped/harvest";
import { demoStats } from "@/lib/wrapped/demo";
import { errorKey } from "@/lib/wrapped/fail";
import type { HarvestProgress, WrappedStats } from "@/lib/wrapped/types";

type Phase =
  | { s: "loading"; year: number }
  | { s: "ask"; year: number }
  | { s: "ready"; stats: WrappedStats }
  | { s: "error"; key: string; year: number; login: string | null };

/**
 * The deck reads its whole state out of the query, so a navigation has to be
 * heard. `popstate` covers back and forward; same-route pushes do not fire it,
 * which left a typed username sitting on the ask screen with the URL already
 * changed behind it.
 */
const NAV_EVENT = "gw:location";

const subscribeLocation = (onStoreChange: () => void) => {
  const notify = () => onStoreChange();
  window.addEventListener("popstate", notify);
  window.addEventListener(NAV_EVENT, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(NAV_EVENT, notify);
  };
};
const readLocation = () => window.location.search;
const readNothing = () => "";

/** move the deck to a new query without waiting for a route change */
function goToWrap(query: string) {
  window.history.pushState(null, "", `/wrap?${query}`);
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function App() {
  const { t, L } = useT();
  const years = useWrapYears();
  // the query only exists in the browser, so the first paint keeps the prerendered shape
  const search = useSyncExternalStore(subscribeLocation, readLocation, readNothing);
  const urlRead = useSyncExternalStore(subscribeLocation, () => true, () => false);
  const p = new URLSearchParams(search);
  const year = nearestWrapYear(p.get("year"), years);
  const demo = p.get("demo") === "1";
  /* the account is typed, not authorised: everything the deck reads is public, so
     a username is the whole permission. `/api/auth/*` stays in the tree for anyone
     who self-hosts and wants the higher rate limit, but nothing in this UI sends
     anybody there. */
  const login = parseHandle(p.get("user") ?? "") ?? (p.get("user") ?? "").trim();
  const [phase, setPhase] = useState<Phase>({ s: "loading", year });
  const [progress, setProgress] = useState<HarvestProgress | null>(null);
  const runId = useRef(0);

  const run = useCallback(
    async (target: number, asDemo: boolean, handle: string, token: number) => {
      const alive = () => runId.current === token;
      setPhase({ s: "loading", year: target });
      setProgress(null);

      if (asDemo) {
        setPhase({ s: "ready", stats: demoStats(target) });
        return;
      }

      if (!handle) {
        setPhase({ s: "ask", year: target });
        return;
      }

      try {
        const stats = await harvest({
          client: new GhClient(),
          year: target,
          login: handle,
          onProgress: (p) => {
            if (alive()) setProgress(p);
          },
        });
        if (!alive()) return;
        if (!stats.repos.length) {
          /* an empty year and an empty meter look identical here, and only one of
             them is fixed by waiting. when the harvest stopped because GitHub ran
             out of gives, say that — "no commits this year" would tell somebody
             they were idle in a year they were only rate limited in */
          const left = stats.coverage.rateLimitRemaining;
          const drained = left !== null && left <= 3;
          setPhase({
            s: "error",
            key: drained ? "errors.rateLimit" : "errors.empty",
            year: target,
            login: handle,
          });
          return;
        }
        setPhase({ s: "ready", stats });
      } catch (err) {
        if (!alive()) return;
        setPhase({ s: "error", key: errorKey(err), year: target, login: handle });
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
      if (!left) void run(year, demo, login, token);
    });
    return () => {
      left = true;
      cancelAnimationFrame(raf);
    };
  }, [urlRead, year, demo, login, run]);

  const start = useCallback(
    (target: number, asDemo: boolean, handle: string) => {
      void run(target, asDemo, handle, ++runId.current);
    },
    [run],
  );

  if (phase.s === "loading") {
    return <Loader progress={progress} year={phase.year} />;
  }

  if (phase.s === "ask") {
    return (
      <Screen
        title={t("errors.noUser")}
        body={t("hero.note")}
        actions={<HandleForm year={phase.year} />}
      />
    );
  }

  if (phase.s === "error") {
    const vars = { year: phase.year, login: phase.login ?? "" };
    return (
      <Screen
        title={t(phase.key, vars)}
        body={L<string>("loading.tips")[0]}
        actions={
          <div className="mt-1 flex flex-wrap justify-center gap-3">
            {phase.login ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => start(phase.year, false, phase.login ?? "")}
              >
                {t("loading.retry")}
              </button>
            ) : (
              <HandleForm year={phase.year} />
            )}
            <button type="button" className="btn-ghost" onClick={() => start(phase.year, true, "")}>
              {t("errors.tryDemo")}
            </button>
          </div>
        }
      />
    );
  }

  return <Deck stats={phase.stats} />;
}

/**
 * The one field this app needs. It takes a username or a pasted profile link,
 * because people copy the link, and the year rides along so a retry lands on the
 * same window they picked.
 */
function HandleForm({ year }: { year: number }) {
  const { t } = useT();
  const [value, setValue] = useState("");
  const [bad, setBad] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const handle = parseHandle(value);
    if (!handle) {
      setBad(true);
      return;
    }
    goToWrap(`user=${encodeURIComponent(handle)}&year=${year}`);
  };

  return (
    <form onSubmit={submit} className="mt-1 flex w-full max-w-sm flex-col gap-2.5">
      <label className="text-left text-[0.78rem] tracking-[0.1em] uppercase text-[var(--muted)]">
        {t("picker.handleLabel")}
      </label>
      <div className="flex gap-2.5">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setBad(false);
          }}
          placeholder={t("picker.handlePh")}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={bad}
          className="min-w-0 flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 font-mono text-[0.95rem] text-white outline-none transition-colors focus:border-white/45"
        />
        <button type="submit" className="btn-primary shrink-0">
          {t("picker.confirm")}
        </button>
      </div>
      {bad ? <p className="text-left text-[0.8rem] text-[#ff8f8f]">{t("picker.handleBad")}</p> : null}
    </form>
  );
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
